import { SKINS, type SkinId } from '../art/skins';
import { GameAudio, songForTheme, type EffectId, type SoundSettings } from '../audio';
import { levels, quickLevels, type Chapter } from '../content';
import { barbellKg, type SkillId } from '../content/skills';
import { Camera } from '../engine/camera';
import { Input } from '../engine/input';
import { Particles } from '../engine/particles';
import type { Lang } from '../i18n/text';
import { Awards } from './awards';
import { buildCircuit, type Stop } from './circuit';
import { Course } from './course';
import { playEffects } from './effects';
import type { GameEvent, GameEventType } from './events';
import { initialState, progressOf, type GameOptions, type GameState, type PauseReason } from './game-state';
import type { SaveFile } from './save';
import { SAVE_KEY } from './save-key';
import { tally } from './score';
import { Stage } from './stage';
import { Store } from './store';
import { Timers } from './timers';
import type { World } from './world';

/** Seconds that a place takes to fade into another one that is not next to it. */
const FADE = 0.35;
const SAVE_EVERY = 5;
/** When the boss falls, the world slows down so much and for so many seconds. */
const SLOW = { pace: 0.3, time: 0.6 } as const;
/** They happen all the time and can never earn anything. */
const QUIET: ReadonlySet<GameEventType> = new Set(['step', 'jump', 'land', 'bump', 'effort']);

/** The game in the browser: the circuit being played, what it sounds and looks like, and what is remembered. */
export class Game {
  readonly store: Store<GameState>;
  readonly input = new Input();
  readonly save: SaveFile;
  readonly audio: GameAudio;
  readonly camera: Camera;
  readonly particles: Particles;
  readonly stage: Stage;
  readonly course: Course;
  /** The chapters of the course being played. */
  readonly levels: readonly Chapter[];
  /** All the stops there are, also in the quick course: achievements are about them. */
  readonly circuit: readonly Stop[] = buildCircuit(levels);
  /** What is left of the last scene, over this one: from 1 to 0. */
  fade = 0;
  private readonly options: GameOptions;
  private readonly pauses = new Set<PauseReason>();
  readonly timers = new Timers();
  private readonly awards: Awards;
  private readonly listening = new AbortController();
  private readonly detachInput: () => void;
  private skills: SkillId[] = [];
  /** Playing time of the other stops. */
  private elsewhere = 0;
  private lang: Lang;
  private sinceSave = 0;
  private slowed = 0;

  constructor(canvas: HTMLCanvasElement, options: GameOptions) {
    const { save, calm } = options;
    this.options = options;
    this.levels = options.quick ? quickLevels : levels;
    this.save = save;
    this.lang = options.lang;
    this.audio = new GameAudio(save.data.sound);
    this.camera = new Camera(calm);
    this.particles = new Particles(calm);
    this.store = new Store(initialState(save.data));
    this.course = new Course({ levels: this.levels, save, level: options.level, calm, emit: (event) => this.handle(event) });
    this.stage = new Stage(canvas, calm, {
      step: (dt) => this.step(dt),
      draw: (alpha) => this.draw(alpha),
      resized: () => this.snapCamera(),
    });
    this.awards = new Awards(this);
    this.arrive();
    this.detachInput = this.input.attach(window);
    this.listen();
    this.awards.check();
    this.applyPauses();
  }

  get quick(): boolean {
    return Boolean(this.options.quick);
  }

  get world(): World {
    return this.course.world;
  }

  private listen(): void {
    const { signal } = this.listening;
    // Browsers only allow sound after a gesture, and the first one may be a key.
    for (const gesture of ['pointerdown', 'keydown'] as const) {
      window.addEventListener(gesture, () => this.audio.unlock(), { signal, capture: true });
    }
    const away = (gone: boolean) => {
      if (gone && !this.pauses.has('covered')) this.options.onAway();
      this.setPause('away', gone);
      if (gone) this.save.write();
    };
    window.addEventListener('blur', () => away(true), { signal });
    window.addEventListener('focus', () => away(false), { signal });
    document.addEventListener('visibilitychange', () => away(document.hidden), { signal });
    window.addEventListener('pagehide', () => this.save.write(), { signal });
    window.addEventListener('storage', ({ key }) => key === SAVE_KEY && this.reload(), { signal });
  }

  /** Another tab played on: this one picks up what that one saved. */
  private reload(): void {
    this.save.reload();
    const { sound, skin } = this.save.data;
    this.audio.configure({ ...sound });
    this.store.set({ sound: { ...sound }, skin });
    this.course.visit(this.course.stop.level);
    this.arrive();
  }

  /** Something other than playing on brought us here, or it changed what is saved. */
  private arrive(): void {
    this.fade = 0;
    this.particles.clear();
    this.changed();
    this.snapCamera();
    this.stage.redraw();
  }

  /** Saved progress is not what it was. */
  private changed(): void {
    const { course, save } = this;
    const total = tally(save.view, course.stops);
    this.skills = total.skills;
    this.elsewhere = total.time - this.world.run.time;
    this.audio.setSong(songForTheme(this.world.level.chapter.theme));
    this.store.set({ results: course.results, kg: barbellKg(this.skills), revision: this.store.get().revision + 1 });
    this.sync();
  }

  /** The address asks for a chapter: nothing that was done is lost. */
  visit(level: number): void {
    this.course.visit(level);
    this.arrive();
    this.options.onChapter(this.course.stop.chapter.id);
  }

  /** Somebody chose a chapter: if it is finished, it is played again. */
  choose(level: number): void {
    this.course.choose(level);
    this.save.write();
    this.arrive();
    this.options.onChapter(this.course.stop.chapter.id);
  }

  restart(): void {
    this.course.restart();
    this.save.write();
    this.arrive();
    this.options.onChapter(this.course.stop.chapter.id);
  }

  private step(dt: number): void {
    const { course, input, camera, particles } = this;
    this.fade = Math.max(0, this.fade - dt / FADE);
    if (this.slowed > 0) {
      this.slowed -= dt;
      dt *= SLOW.pace;
    }
    course.step(dt, input);
    // `M`, panels and so on may change the input in the middle of a step: only now it is spent.
    input.endStep();
    const { player, level } = this.world;
    camera.follow(player.x, this.stage.renderer.viewport.viewWidth, level.width, dt, this.world.phase !== 'run' && this.world.phase !== 'leave');
    particles.update(dt);
    this.sinceSave += dt;
    if (this.sinceSave < SAVE_EVERY) return;
    this.sinceSave = 0;
    this.save.write();
  }

  private draw(alpha: number): void {
    const { world, camera, particles, skills, lang, fade, course } = this;
    this.stage.renderer.draw({ world, camera, particles, skills, lang, fade, coming: course.coming, skin: this.save.data.skin }, alpha);
    this.sync();
  }

  private snapCamera(): void {
    this.camera.snap(this.world.player.x, this.stage.renderer.viewport.viewWidth, this.world.level.width);
  }

  private sync(): void {
    const { world, course } = this;
    this.store.set({
      ...progressOf(course),
      seconds: Math.floor(this.elsewhere + world.run.time),
      gap: course.gap,
      still: this.store.get().still && world.player.vx === 0 && !world.exercise,
    });
    // Fewer instruments only while there is something to read, and all of them for the boss.
    this.audio.setIntensity(this.store.get().still || world.phase === 'read' ? 0 : world.exercise && world.boss ? 2 : 1);
  }

  private handle(event: GameEvent): void {
    const { world, save } = this;
    playEffects(event, world.score.streak, this.audio, this.particles, this.camera);
    if (QUIET.has(event.type)) return;
    save.data.bestStreak = Math.max(save.data.bestStreak, world.score.streak);
    if (event.type === 'swat' || (event.type === 'stomp' && event.enemy === 'bug')) save.data.bugs += 1;
    if (event.type === 'secret') save.data.secret = true;
    if (event.type === 'collapse' && !this.options.calm) this.slowed = SLOW.time;
    if (event.type === 'stop') {
      this.changed();
      this.save.write();
    }
    if (event.type === 'move') this.moveOn(event);
    if (event.type === 'leave' && this.course.coming) this.audio.setSong(songForTheme(this.course.coming.world.level.chapter.theme));
    if (event.type === 'finish') this.save.write();
    if (event.type === 'result') this.options.onFinish();
    this.awards.check();
  }

  /** The next stop starts. Along the way nothing is cut: a new chapter only counts its places from another point. */
  private moveOn({ chapter, jump }: Extract<GameEvent, { type: 'move' }>): void {
    if (jump) {
      if (!this.options.calm) {
        this.stage.renderer.capture();
        this.fade = 1;
      }
      this.snapCamera();
    }
    const { coming } = this.course;
    if (coming) this.camera.shift(-coming.shift);
    if (chapter || jump) this.particles.clear();
    this.changed();
    this.save.write();
    if (chapter) this.options.onChapter(this.course.stop.chapter.id);
  }

  // What the interface can ask for ---------------------------------------------------------------------------------

  setPause(reason: PauseReason, on: boolean): void {
    if (on === this.pauses.has(reason)) return;
    if (on) this.pauses.add(reason);
    else this.pauses.delete(reason);
    this.applyPauses();
  }

  private applyPauses(): void {
    const paused = this.pauses.size > 0;
    // With the CV on top, neither the final panel nor the next chapter may show up.
    this.timers.hold(this.pauses.has('covered'));
    this.input.enabled = !paused;
    if (paused) {
      this.input.releaseAll();
      this.stage.stop();
    } else this.stage.start();
    this.audio.duck(this.pauses.has('panel'));
    if ([...this.pauses].some((reason) => reason !== 'panel')) this.audio.suspend();
    else this.audio.resume();
  }

  skip(): void {
    this.world.skip();
  }

  goOn(): void {
    this.world.goOn();
  }

  markRead(chapterId: string, stationId: string): void {
    if (!this.save.markRead(chapterId, stationId)) return;
    this.save.write();
    this.store.set({ revision: this.store.get().revision + 1 });
    this.awards.check();
  }

  hireWithSudo(): void {
    this.save.data.sudo = true;
    this.awards.check();
  }

  setSound(patch: Partial<SoundSettings>): void {
    Object.assign(this.save.data.sound, patch);
    this.audio.unlock();
    this.audio.configure({ ...this.save.data.sound });
    this.store.set({ sound: { ...this.save.data.sound } });
    this.save.write();
  }

  setSkin(skin: SkinId): void {
    if (!SKINS[skin].playable) return;
    this.save.data.skin = skin;
    this.store.set({ skin });
    this.save.write();
    this.stage.redraw();
  }

  setLang(lang: Lang): void {
    this.lang = lang;
    this.stage.redraw();
  }

  play(effect: EffectId): void {
    this.audio.play(effect);
  }

  dispose(): void {
    this.listening.abort();
    this.detachInput();
    this.timers.dispose();
    this.save.write();
    this.stage.dispose();
    this.audio.dispose();
  }
}
