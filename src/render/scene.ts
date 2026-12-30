import { INK } from '../art/grid';
import { drawMedal } from '../art/items';
import { drawPlate, FAMILY_COLORS } from '../art/plate';
import type { SkinId } from '../art/skins';
import { HOME_THEME, themeOf } from '../art/themes';
import { SKILLS, type SkillId } from '../content/skills';
import type { Camera } from '../engine/camera';
import type { Particles } from '../engine/particles';
import { computeViewport, type Viewport } from '../engine/viewport';
import { POPUP_TIME } from '../game/scoreboard';
import type { Coming } from '../game/course';
import type { World } from '../game/world';
import { say, type Lang } from '../i18n/text';
import { Backdrop } from './backdrop';
import { Brush } from './brush';
import { drawCue, type CueBox } from './cue';
import { HeroPainter } from './hero';
import { drawBarriers, drawStops } from './stops';
import { drawArch, drawBlocks, drawEnemies, drawSwarm } from './things';

export interface SceneView {
  world: World;
  camera: Camera;
  particles: Particles;
  skin: SkinId;
  lang: Lang;
  /** What is loaded on the bar. */
  skills: readonly SkillId[];
  /** The next chapter, on the other side of the arch. */
  coming?: Coming | null;
  /** How much is left of the last scene that was captured. */
  fade?: number;
  /** Only the box and the character with the material: for the home page and the picture to share. */
  quiet?: boolean;
}

/** Share of the screen for the floor: the text of the stop goes there. */
const FLOOR_SHARE = 0.24;
/** What the player can reach, in art pixels, has to fit under the scoreboard, in CSS pixels. */
const REACH = 124;
const SCOREBOARD = 54;
const POPUP_COLORS = { good: '#fd7', bad: '#f99' } as const;

/** Draws a world. It keeps no game state: with the same world and the same moment, the same picture. */
export class SceneRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly calm: boolean;
  private readonly brush: Brush;
  private readonly backdrops = new Map<string, Backdrop>();
  private hero: HeroPainter;
  private readonly last = document.createElement('canvas');
  /** What the gauge of the workout takes right now. */
  cue: CueBox | null = null;
  /** Keys are drawn as the buttons of the screen. */
  private readonly touch = matchMedia('(pointer: coarse)').matches;

  constructor(canvas: HTMLCanvasElement, calm: boolean) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('This browser has no 2D canvas');
    this.canvas = canvas;
    this.calm = calm;
    this.brush = new Brush(context, computeViewport(1, 1, 1));
    this.hero = new HeroPainter(this.brush, calm);
  }

  get viewport(): Viewport {
    return this.brush.viewport;
  }

  /** Art pixels from the top of the screen to the floor. */
  get groundY(): number {
    return this.brush.groundY;
  }

  resize(cssWidth: number, cssHeight: number, ratio: number): Viewport {
    const viewport = computeViewport(cssWidth, cssHeight, ratio);
    // Setting the size wipes the canvas, even if it is the same one.
    if (this.canvas.width !== viewport.width) this.canvas.width = viewport.width;
    if (this.canvas.height !== viewport.height) this.canvas.height = viewport.height;
    const { viewHeight, cssScale } = viewport;
    // On a low screen the floor gives way, down to a point.
    const wanted = Math.min(viewHeight * 0.85, REACH + SCOREBOARD / cssScale);
    this.brush.resize(viewport, Math.round(Math.max(viewHeight * (1 - FLOOR_SHARE), wanted)), ratio);
    return viewport;
  }

  toScreen(x: number, y: number, camera: Camera): { x: number; y: number } {
    const { cssScale } = this.viewport;
    return { x: (x - camera.x) * cssScale, y: (this.groundY + y) * cssScale };
  }

  /** Keeps the scene as it is, to fade it out over the next one. */
  capture(): void {
    this.last.width = this.canvas.width;
    this.last.height = this.canvas.height;
    this.last.getContext('2d')?.drawImage(this.canvas, 0, 0);
  }

  /** Painted when somebody is about to get there, and forgotten when they are far away. */
  private backdropOf({ level: { chapter } }: World): Backdrop {
    const theme = themeOf(chapter.theme);
    // Until its theme arrives, it is another place.
    const place = `${chapter.id}/${Boolean(theme)}`;
    const known = this.backdrops.get(place);
    if (known) return known;
    if (this.backdrops.size > 1) {
      this.backdrops.delete([...this.backdrops.keys()][0]);
      this.brush.forget();
    }
    const backdrop = new Backdrop(theme ?? HOME_THEME, chapter.id);
    this.backdrops.set(place, backdrop);
    return backdrop;
  }

  /** Everything but whoever plays. */
  private drawPlace(world: World, cameraX: number, camera: Camera, { skills, quiet = false }: SceneView): Backdrop {
    const { brush, calm, hero } = this;
    const backdrop = this.backdropOf(world);
    const scenery = { brush, world, skills, tones: backdrop.theme.blocks, calm, quiet };
    brush.look(cameraX, camera);
    backdrop.drawFar(brush, cameraX, world.time, calm);
    backdrop.drawFloor(brush);
    drawStops(scenery);
    if (quiet) return backdrop;
    drawBarriers(scenery);
    drawBlocks(scenery);
    hero.drawGuide(world);
    drawEnemies(scenery);
    drawSwarm(scenery);
    return backdrop;
  }

  /** From the arch on it is already the next chapter: nothing is cut, one runs into it. */
  private drawComing({ world, arch, shift }: Coming, cameraX: number, view: SceneView): void {
    const { brush } = this;
    const { context, viewport } = brush;
    const backdrop = this.backdropOf(world);
    const seam = brush.screenX(arch);
    if (seam < viewport.width) {
      context.save();
      context.beginPath();
      context.rect(Math.max(0, seam), 0, viewport.width, viewport.height);
      context.clip();
      this.drawPlace(world, cameraX - shift, view.camera, view);
      backdrop.drawFront(brush, cameraX - shift);
      context.restore();
      brush.look(cameraX, view.camera);
    }
    const { chapter } = world.level;
    drawArch(brush, arch, (chapter.since ?? '').slice(0, 4), say(chapter.name, view.lang));
  }

  /** `alpha` is how far this frame is between the last two steps of the physics. */
  draw(view: SceneView, alpha: number): void {
    const { world, camera, particles, skin, lang, skills, coming, fade = 0, quiet = false } = view;
    const { brush, hero } = this;
    const cameraX = camera.previousX + (camera.x - camera.previousX) * alpha;
    const backdrop = this.drawPlace(world, cameraX, camera, view);
    backdrop.drawFront(brush, cameraX);
    if (coming) this.drawComing(coming, cameraX, view);
    hero.drawGhost(world, skin);
    hero.draw(world, skin, skills, alpha);
    this.drawParticles(particles);
    if (!quiet) {
      this.cue = drawCue(brush, world, this.touch, lang);
      this.drawPopups(world, lang);
    }
    if (fade <= 0) return;
    brush.context.globalAlpha = fade;
    brush.context.drawImage(this.last, 0, 0);
    brush.context.globalAlpha = 1;
  }

  private drawParticles({ items }: Particles): void {
    for (const { x, y, size, color, life, span } of items) {
      const side = life < span * 0.35 ? Math.max(1, size - 1) : size;
      this.brush.rect(x - size / 2, y - size / 2, side, side, color);
    }
  }

  private drawPopups(world: World, lang: Lang): void {
    const { brush } = this;
    const size = brush.letters(8, 17, 26);
    for (const { x, y, text, prize, tone, age } of world.score.popups) {
      const t = age / POPUP_TIME;
      const top = y - 20 * (1 - (1 - t) ** 3);
      const alpha = Math.min(1, (1 - t) * 3);
      if (text) brush.text(say(text, lang), x, top, { size, color: POPUP_COLORS[tone], outline: INK, alpha });
      if (prize === 'medal') brush.draw(prize, drawMedal, x, top, 1, alpha);
      else if (prize) {
        const { family, mark } = SKILLS[prize];
        brush.draw(family, () => drawPlate(family), x, top, 1, alpha);
        brush.text(mark, x + 0.5, top + 0.6, { size: Math.round(brush.scale * (mark.length > 2 ? 5.6 : 7.4)), color: FAMILY_COLORS[family].ink, alpha });
      }
    }
  }
}
