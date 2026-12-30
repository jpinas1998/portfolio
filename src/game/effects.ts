import type { EffectId, GameAudio } from '../audio';
import type { Camera } from '../engine/camera';
import type { Burst, Particles } from '../engine/particles';
import type { GameEvent, GameEventType } from './events';
import type { Stance } from './exercises/registry';

const DUST = ['#d9d2c0', '#b9b09a'] as const;
const CHALK = ['#ffffff', '#dfe8e4'] as const;
const GOLD = ['#ffd166', '#ffb000', '#fff3c4'] as const;
const PARTY = ['#e5484d', '#3d7be0', '#ffcf33', '#2fa36b', '#ffffff'] as const;
const BUG = ['#c93a3e', '#7a1f2b', '#ffb3a7'] as const;

const SPARKS = ['#fd8', '#fa0', '#fff'] as const;
const METAL = ['#678', '#455', '#3b7'] as const;

const SOUNDS: Partial<Record<GameEventType, EffectId>> = {
  jump: 'jump',
  land: 'land',
  hurt: 'hurt',
  'no-rep': 'no-rep',
  secret: 'secret',
  stomp: 'stomp',
  'legacy-warning': 'warning',
  'legacy-land': 'thud',
  trip: 'thud',
  round: 'warning',
  blow: 'monolith-hit',
  collapse: 'monolith-broken',
  'exercise-start': 'cue',
  rep: 'rep',
  finish: 'finish',
};

/** What is heard of the equipment, at every turn of the rope and at every repetition. */
const EQUIPMENT: Record<Stance, { effort: EffectId; rep?: EffectId; last?: EffectId }> = {
  rope: { effort: 'rope' },
  squat: { effort: 'effort', rep: 'lift' },
  push: { effort: 'effort', rep: 'slide' },
  worm: { effort: 'key', rep: 'thud' },
  throw: { effort: 'effort', rep: 'monolith-hit', last: 'monolith-broken' },
  boxjump: { effort: 'effort', rep: 'thud' },
  burpee: { effort: 'effort' },
  snatch: { effort: 'effort', rep: 'lift' },
  clean: { effort: 'effort', rep: 'lift' },
  deadlift: { effort: 'effort', rep: 'thud' },
  jerk: { effort: 'effort', rep: 'lift', last: 'thud' },
  carry: { effort: 'effort' },
  bike: { effort: 'rope' },
  climb: { effort: 'effort' },
  jack: { effort: 'rope' },
  rings: { effort: 'rope', rep: 'lift' },
  handstand: { effort: 'effort' },
  sort: { effort: 'key', rep: 'slide' },
  type: { effort: 'key', rep: 'key', last: 'monolith-broken' },
  copy: { effort: 'key', rep: 'thud' },
};

const SHAKES: Partial<Record<GameEventType, number>> = { hurt: 0.4, 'legacy-land': 0.35, trip: 0.5, rep: 0.2, round: 0.3, blow: 0.45, collapse: 1 };

type BurstStyle = Omit<Burst, 'x' | 'y'>;

const BURSTS: Partial<Record<GameEventType, BurstStyle>> = {
  jump: { count: 5, colors: DUST, speed: 34, spread: Math.PI, life: 0.3, gravity: 60 },
  land: { count: 6, colors: DUST, speed: 40, spread: Math.PI, life: 0.3, gravity: 60 },
  hurt: { count: 12, colors: BUG, speed: 90 },
  swat: { count: 12, colors: BUG, speed: 120, life: 0.4 },
  stomp: { count: 18, colors: BUG, speed: 110, life: 0.55 },
  trip: { count: 30, colors: BUG, speed: 130, spread: Math.PI, life: 0.7, gravity: 160 },
  blow: { count: 16, colors: SPARKS, speed: 130, life: 0.5, gravity: 200 },
  collapse: { count: 90, colors: [...SPARKS, ...METAL], speed: 240, life: 1.3, gravity: 220, size: 4 },
  secret: { count: 60, colors: PARTY, speed: 190, life: 1.4, gravity: 180, size: 3 },
  rep: { count: 14, colors: CHALK, speed: 80, spread: Math.PI, life: 0.6, gravity: 90 },
  'legacy-land': { count: 16, colors: DUST, speed: 90, spread: Math.PI },
  finish: { count: 90, colors: PARTY, speed: 230, life: 1.8, gravity: 170, size: 3 },
};

/** The last repetition of a stop. */
const LAST_REP: BurstStyle = { count: 40, colors: GOLD, speed: 170, spread: Math.PI, life: 0.8, gravity: 160, size: 3 };

/** Every five in a row the notes climb a scale; after two octaves they stay there. */
const PENTATONIC = [0, 2, 4, 7, 9];
const climb = (streak: number): number => {
  const note = Math.min(streak, 10);
  return PENTATONIC[note % 5] + 12 * Math.floor(note / 5);
};

/** Turns what happens in the world into sound, particles and camera shakes. */
export function playEffects(event: GameEvent, streak: number, audio: GameAudio, particles: Particles, camera: Camera): void {
  const { type, x, y } = event;
  if (type === 'step') audio.play('step', { surface: event.surface });
  if (type === 'leave') audio.play('whoosh');
  if (type === 'spring') audio.play('jump', { pitch: 7 });
  if (type === 'effort' || type === 'rep') {
    const { [type]: equipment, last } = EQUIPMENT[event.stance];
    const sound = event.done && last ? last : equipment;
    if (sound) audio.play(sound);
    if (event.done) particles.burst({ x, y: y - 20, ...LAST_REP });
  }
  if (type === 'secret') audio.play('crate');
  const sound = SOUNDS[type];
  if (sound) audio.play(sound, type === 'rep' || type === 'stomp' ? { pitch: climb(streak) } : undefined);
  const shake = SHAKES[type];
  if (shake) camera.shake(shake);
  const burst = BURSTS[type];
  if (burst) particles.burst({ x, y, ...burst });
}
