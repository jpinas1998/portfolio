/**
 * A pose is a row of numbers, in this order. Angles in degrees: 0 hangs down, 90 points forward and 180 up. Forearms
 * and shins are absolute too, so a pose reads the same whatever the limb above does. `front` limbs are the ones closer
 * to the viewer: with the chest turned to the right, they hang from the left side of the body.
 */
export type Pose = readonly [
  lean: number,
  headX: number,
  headY: number,
  upperArmFront: number,
  forearmFront: number,
  upperArmBack: number,
  forearmBack: number,
  thighFront: number,
  shinFront: number,
  thighBack: number,
  shinBack: number,
  /** Pixels off the floor. The lowest limb touches it by itself. */
  lift: number,
  face: Face,
];

export type Face = 'calm' | 'blink' | 'effort' | 'happy' | 'hurt' | 'talk';

type Keys = readonly (readonly [moment: number, pose: Pose])[];

/** Eased movement through its keys. */
const through = (keys: Keys) => (t: number): Pose => {
  const next = keys.findIndex(([moment]) => moment > t);
  if (next < 1) return keys[next ? keys.length - 1 : 0][1];
  const [[from, a], [to, b]] = [keys[next - 1], keys[next]];
  const k = (t - from) / (to - from);
  const eased = k * k * (3 - 2 * k);
  return a.map((value, at) => (typeof value === 'number' ? value + ((b[at] as number) - value) * eased : (k < 0.5 ? a : b)[at])) as unknown as Pose;
};

const wave = (t: number): number => Math.sin(t * Math.PI * 2);

function running(t: number): Pose {
  const swing = wave(t);
  const rush = wave(t + 0.25);
  const [front, back] = [44 * swing + 8, 8 - 44 * swing];
  const bend = (push: number) => -14 - 78 * Math.max(0, push);
  return [13, 1, 0, -52 * swing - 6, -52 * swing + 74, 52 * swing - 6, 52 * swing + 74, front, front + bend(rush), back, back + bend(-rush), 2.4 * Math.abs(swing), 'calm'];
}

/** Bar on the floor, first pull, full extension, catch in a squat and stand. Seen from the front. */
const snatch: Keys = [
  [0, [0, 0, 2, -30, -14, 30, 14, -74, 26, 74, -26, 0, 'calm']],
  [0.3, [0, 0, 1, -30, -12, 30, 12, -46, 14, 46, -14, 0, 'effort']],
  [0.5, [0, 0, -1, -78, -18, 78, 18, -10, -4, 10, 4, 2, 'effort']],
  [0.64, [0, 0, 1, -142, -162, 142, 162, -80, 30, 80, -30, 0, 'effort']],
  [0.76, [0, 0, 1, -146, -160, 146, 160, -72, 26, 72, -26, 0, 'effort']],
  [1, [0, 0, 0, -148, -162, 148, 162, -14, -6, 14, 6, 0, 'happy']],
];

const burpee: Keys = [
  [0, [0, 0, 0, -9, 12, 10, 26, -7, -8, 8, 0, 0, 'calm']],
  [0.18, [46, 1, 1, 24, 14, 30, 18, 84, -40, 70, -46, 0, 'effort']],
  [0.36, [82, 1, 3, 2, 2, 8, 6, -84, -86, -80, -84, 0, 'effort']],
  [0.5, [88, 1, 3, -52, 40, -46, 44, -84, -86, -80, -84, 0, 'effort']],
  [0.64, [82, 1, 3, 2, 2, 8, 6, -84, -86, -80, -84, 0, 'effort']],
  [0.78, [40, 1, 1, -20, 10, -30, 0, 84, -36, 74, -42, 0, 'effort']],
  [0.92, [0, 0, 0, 168, 176, 186, 180, 4, -8, -8, -18, 10, 'happy']],
  [1, [0, 0, 0, 150, 170, 160, 176, 12, -8, -4, -20, 3, 'happy']],
];

const boxjump: Keys = [
  [0, [0, 0, 0, -9, 12, 10, 26, -7, -8, 8, 0, 0, 'calm']],
  [0.2, [34, 0, 1, -60, -40, -70, -50, 66, -36, 56, -44, 0, 'effort']],
  [0.45, [8, 0, 0, 150, 164, 136, 156, 70, -30, 40, -50, 12, 'effort']],
  [0.7, [20, 0, 0, 70, 90, 50, 80, 78, -20, 70, -30, 4, 'effort']],
  [1, [0, 0, 0, 16, 40, -20, 4, -7, -8, 8, 0, 0, 'calm']],
];

/** Bar behind the neck, down below parallel and up again. Seen from the front. */
const squat: Keys = [
  [0, [0, 0, 0, -62, -158, 62, 158, -10, -4, 10, 4, 0, 'calm']],
  [0.5, [0, 0, 2, -66, -156, 66, 156, -86, 34, 86, -34, 0, 'effort']],
  [0.75, [0, 0, 1, -62, -158, 62, 158, -48, 16, 48, -16, 0, 'effort']],
  [1, [0, 0, 0, -62, -158, 62, 158, -10, -4, 10, 4, 0, 'happy']],
];

/** Holds the worm on the shoulder, drops with the rest of the team and drives it up. */
const worm: Keys = [
  [0, [0, 0, 1, 96, 172, 104, 176, -7, -8, 8, 0, 0, 'calm']],
  [0.55, [4, 0, 1, 94, 172, 102, 176, 6, -14, 14, -8, 0, 'calm']],
  [0.78, [20, 0, 2, 92, 170, 100, 174, 84, -34, 66, -44, 0, 'effort']],
  [0.92, [0, 0, 0, 158, 176, 166, 178, -4, -6, 6, 0, 3, 'happy']],
  [1, [0, 0, 1, 96, 172, 104, 176, -7, -8, 8, 0, 0, 'calm']],
];

/** Down with the ball at the chest, and up to let it go. */
const throwing: Keys = [
  [0, [0, 0, 0, 38, 130, 48, 138, -7, -8, 8, 0, 0, 'calm']],
  [0.5, [22, 1, 1, 56, 138, 66, 146, 84, -30, 70, -38, 0, 'effort']],
  [0.62, [0, 0, 0, 142, 158, 134, 152, -4, -6, 6, 0, 6, 'effort']],
  [0.85, [-4, 0, 0, 120, 150, 112, 142, -7, -8, 8, 0, 0, 'happy']],
  [1, [0, 0, 0, 38, 130, 48, 138, -7, -8, 8, 0, 0, 'calm']],
];

/** Arms on the posts and all the weight on the legs. */
function pushing(t: number): Pose {
  const swing = wave(t);
  const thigh = (side: number) => 34 + 40 * side;
  const shin = (side: number) => -38 + 30 * side;
  return [48, 2, 2, 76, 84, 84, 92, thigh(swing), shin(swing), thigh(-swing), shin(-swing), 0, 'effort'];
}

/** From the floor to the hip, a pull under the bar and up with it on the shoulders. */
const clean: Keys = [
  [0, [0, 0, 2, -30, -14, 30, 14, -74, 26, 74, -26, 0, 'calm']],
  [0.3, [0, 0, 1, -28, -12, 28, 12, -52, 16, 52, -16, 0, 'calm']],
  [0.5, [0, 0, -1, -74, -24, 74, 24, -10, -4, 10, 4, 3, 'effort']],
  [0.74, [0, 0, 1, -92, -34, 92, 34, -30, 8, 30, -8, 0, 'effort']],
  [0.84, [0, 0, 2, -52, -150, 52, 150, -82, 32, 82, -32, 0, 'effort']],
  [1, [0, 0, 0, -50, -152, 50, 152, -12, -5, 12, 5, 0, 'happy']],
];

const deadlift: Keys = [
  [0, [0, 0, 3, -22, -10, 22, 10, -80, 30, 80, -30, 0, 'calm']],
  [0.5, [0, 0, 2, -20, -10, 20, 10, -56, 18, 56, -18, 0, 'effort']],
  [0.72, [0, 0, 0, -18, -8, 18, 8, -10, -4, 10, 4, 0, 'effort']],
  [1, [0, 0, 3, -22, -10, 22, 10, -80, 30, 80, -30, 0, 'happy']],
];

/** Bar on the shoulders, a dip and up it goes. */
const jerk: Keys = [
  [0, [0, 0, 0, -50, -152, 50, 152, -12, -5, 12, 5, 0, 'effort']],
  [0.4, [0, 0, 1, -52, -150, 52, 150, -46, 16, 46, -16, 0, 'effort']],
  [0.75, [0, 0, 0, -120, -166, 120, 166, -14, -6, 14, 6, 3, 'effort']],
  [1, [0, 0, 0, -150, -164, 150, 164, -18, -8, 18, 8, 0, 'happy']],
];

/** Hangs from the rings, swings back and forth, and ends up over them. */
const rings: Keys = [
  [0, [0, 0, 2, -168, -176, 168, 176, -4, -10, 4, -10, 0, 'calm']],
  [0.35, [-14, 0, 2, -160, -174, 172, 178, -24, -50, -16, -44, 1, 'calm']],
  [0.68, [16, 0, 2, -176, -170, 156, 170, 52, 40, 60, 46, 2, 'effort']],
  [0.8, [6, 0, 0, -34, -4, 34, 4, 20, 0, 26, 4, 0, 'effort']],
  [1, [0, 0, 0, -26, -4, 26, 4, -4, -6, 4, 0, 0, 'happy']],
];

const sorting: Keys = [
  [0, [0, 0, 0, 38, 104, 48, 112, -7, -8, 8, 0, 0, 'calm']],
  [0.3, [14, 1, 0, 98, 104, 104, 110, -14, -10, 26, -4, 0, 'effort']],
  [1, [0, 0, 0, 38, 104, 48, 112, -7, -8, 8, 0, 0, 'happy']],
];

/** Whoever is copied, and whoever copies: arms and feet off the floor. */
const copying: Keys = [
  [0, [0, 0, 0, -20, 20, 24, 40, -8, -8, 10, 0, 0, 'calm']],
  [0.5, [0, 0, 0, -150, -165, 150, 165, -36, -8, 36, 8, 14, 'happy']],
  [1, [0, 0, 0, -20, 20, 24, 40, -8, -8, 10, 0, 0, 'happy']],
];

/** A weight in each hand and short steps. */
function carrying(t: number): Pose {
  const swing = 22 * wave(t);
  return [3, 0, 0, -8, -2, 8, 2, swing, swing - 12, -swing, -swing - 12, Math.abs(wave(t)), 'effort'];
}

function pedalling(t: number): Pose {
  const leg = (at: number): [number, number] => [58 + 26 * wave(at), -14 + 24 * wave(at + 0.2)];
  return [38, 1, 1, 58, 74, 64, 80, ...leg(t), ...leg(t + 0.5), 10, 'effort'];
}

/** Hand over hand, with the rope between the feet. */
function climbing(t: number): Pose {
  const pull = wave(t);
  return [4, 0, 1, 150 + 26 * pull, 172, 150 - 26 * pull, 172, 62 + 14 * pull, -44, 54 + 14 * pull, -50, 0, 'effort'];
}

function opening(t: number): Pose {
  const wide = (1 - Math.cos(t * Math.PI * 4)) / 2;
  return [0, 0, 0, -12 - 146 * wide, -8 - 156 * wide, 12 + 146 * wide, 8 + 156 * wide, -6 - 26 * wide, -4 - 22 * wide, 6 + 26 * wide, 4 + 22 * wide, 5 * Math.abs(wave(t * 2)), 'effort'];
}

/** Drawn on its feet, and turned over afterwards. */
function upsideDown(t: number): Pose {
  const step = 10 * wave(t);
  return [0, 0, 0, -172 + step, -178, 172 + step, 178, 10 + step, -6 + step, -8 + step, 10 + step, 0, 'effort'];
}

const typing = (t: number): Pose => [8, 1, 1, 56 + 8 * wave(t * 3), 92, 64 - 8 * wave(t * 3), 98, -7, -8, 8, 0, 0, t ? 'happy' : 'calm'];

/** Wrists in at the hips and the feet just off the floor: small hops, as in real double-unders. */
function skipping(t: number): Pose {
  // Peaks when the rope passes under the feet, near 0.8 of the turn.
  const hop = Math.max(0, wave(t - 0.55));
  const flick = 12 * wave(t);
  return [0, 0, 0, -40, flick - 62, 40, flick + 62, 14 - 8 * hop, 10 * hop - 14, 4 - 6 * hop, 10 * hop - 20, hop * 8, hop > 0.6 ? 'effort' : 'calm'];
}

function breathing(t: number): Pose {
  const breath = wave(t * 2);
  return [0, 0, breath > 0.3 ? 1 : 0, -9 - breath * 4, 12 + breath * 4, 10 + breath * 3, 26, -7, -8, 8, 0, 0, t > 0.9 ? 'blink' : 'calm'];
}

function cheering(t: number): Pose {
  const jump = Math.max(0, wave(t));
  return [0, 0, 0, -138 - jump * 16, -164, 138 + jump * 16, 164, -12 - jump * 8, -14 - jump * 30, 12 + jump * 20, -4 - jump * 24, jump * 8, 'happy'];
}

const talking = (t: number): Pose =>
  [0, 0, wave(t) > 0.4 ? 1 : 0, -10, 8, 58 + wave(t) * 14, 126 + wave(t) * 24, -7, -8, 8, 0, 0, Math.floor(t * 8) % 2 ? 'talk' : 'calm'];

interface Animation {
  /** Drawings it is cut into. */
  frames: number;
  at(t: number): Pose;
  /** Seconds for a whole turn. Exercises have none: their own progress moves them. */
  time?: number;
  /** It ends where it starts, and goes on. */
  round?: boolean;
}

const still = (...pose: Pose): Animation => ({ frames: 1, at: () => pose });

export const ANIMATIONS = {
  idle: { frames: 12, at: breathing, time: 3.2 },
  run: { frames: 8, at: running, time: 0.52 },
  jump: still(6, 0, 0, -54, -24, 140, 160, -14, -46, 66, -24, 0, 'effort'),
  fall: still(-4, 0, 0, -108, -146, 108, 146, -16, -48, 34, -4, 0, 'calm'),
  land: still(22, 0, 2, 40, 60, -50, -26, 64, -28, 30, -52, 0, 'effort'),
  hurt: still(-26, -1, 0, 96, 120, 60, 92, 48, 30, 18, -4, 2, 'hurt'),
  victory: { frames: 6, at: cheering, time: 0.7 },
  talk: { frames: 8, at: talking, time: 1.6 },
  rope: { frames: 12, at: skipping, round: true },
  push: { frames: 10, at: pushing, round: true },
  squat: { frames: 16, at: through(squat) },
  worm: { frames: 18, at: through(worm) },
  throw: { frames: 18, at: through(throwing) },
  burpee: { frames: 20, at: through(burpee) },
  snatch: { frames: 24, at: through(snatch) },
  boxjump: { frames: 14, at: through(boxjump) },
  clean: { frames: 22, at: through(clean) },
  deadlift: { frames: 16, at: through(deadlift) },
  jerk: { frames: 14, at: through(jerk) },
  rings: { frames: 18, at: through(rings) },
  sort: { frames: 10, at: through(sorting) },
  copy: { frames: 12, at: through(copying) },
  carry: { frames: 10, at: carrying, round: true },
  bike: { frames: 12, at: pedalling, round: true },
  climb: { frames: 10, at: climbing, round: true },
  jack: { frames: 12, at: opening, round: true },
  handstand: { frames: 10, at: upsideDown, round: true },
  type: { frames: 8, at: typing, round: true },
} as const satisfies Record<string, Animation>;

export type AnimationId = keyof typeof ANIMATIONS;
export const ANIMATION_IDS = Object.keys(ANIMATIONS) as AnimationId[];

export function frameAt(id: AnimationId, t: number): number {
  const { frames } = ANIMATIONS[id];
  return Math.max(0, Math.min(frames - 1, Math.floor((t % 1) * frames)));
}

/** Frame for a clock that keeps running. */
export function loopFrame(id: AnimationId, seconds: number): number {
  const { time }: Animation = ANIMATIONS[id];
  return frameAt(id, time ? seconds / time : 0);
}

/** The pose a frame stands for. One-way movements use both ends; loops do not repeat the first. */
export function poseOf(id: AnimationId, frame: number): Pose {
  const { frames, time, round, at }: Animation = ANIMATIONS[id];
  const last = time || round ? frames : frames - 1;
  return at(frames === 1 ? 0 : frame / last);
}
