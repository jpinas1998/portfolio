import type { Action } from '../../engine/input';
import type { Random } from '../../engine/random';
import { t, type Text } from '../../i18n/text';
import { BalanceExercise } from './balance';
import { ChargeExercise } from './charge';
import { ChooseExercise, type Choice } from './choose';
import { MashExercise } from './mash';
import { SequenceExercise } from './sequence';
import { TimingExercise } from './timing';
import { TurnsExercise } from './turns';
import type { Exercise } from './types';

/** Movement the character performs, drawn in `src/art/poses`, with the equipment of `src/render/gear`. */
export type Stance =
  | 'rope'
  | 'squat'
  | 'push'
  | 'worm'
  | 'throw'
  | 'boxjump'
  | 'burpee'
  | 'snatch'
  | 'clean'
  | 'deadlift'
  | 'jerk'
  | 'carry'
  | 'bike'
  | 'climb'
  | 'jack'
  | 'rings'
  | 'handstand'
  | 'sort'
  | 'type'
  | 'copy';

/** Two stops in a row never play the same way. */
export type Control = 'rhythm' | 'hold' | 'turns' | 'series' | 'mash' | 'balance' | 'choose';

export interface ExerciseDefinition {
  name: Text;
  /** Seven words at most, for a player who has never set foot in a box. `{act}` and the like are shown as keys. */
  hint: Text;
  stance: Stance;
  control: Control;
  /** The ones it listens to. Those left over do the same as the main one. */
  keys: readonly Action[];
  /** Floor it takes in front of the character. */
  room?: number;
  /** Where the character is after some repetitions, from the spot where it started. */
  path?(progress: number, motion: number): readonly [x: number, y: number];
  /** It ends up in the air: it comes down by itself. */
  aloft?: boolean;
  /** Only for the station that asks for it: it is never handed out. */
  special?: boolean;
  create(random: Random): Exercise;
}

const HOLD = t('Hold {act}, let go in the green', 'Mantén {act}, suelta en lo verde');
const MASH = t('Press {act} very fast', 'Pulsa {act} muy rápido');
const GREEN = t('Press {act} in the green', 'Pulsa {act} en lo verde');
const BALANCE = t('Keep your balance: {left} {right}', 'Mantén el equilibrio: {left} {right}');

/** The boxes of the box jumps, from the spot of the exercise: where each one starts and how tall it is. */
export const BOXES = { first: 18, w: 26, heights: [14, 26, 38] } as const;

function boxPath(progress: number): readonly [number, number] {
  const at = Math.min(Math.floor(progress), BOXES.heights.length - 1);
  const spot = (box: number) => (box ? BOXES.first + BOXES.w * (box - 0.5) : 0);
  const height = (box: number) => BOXES.heights[box - 1] ?? 0;
  const part = Math.min(1, progress - at);
  const arc = Math.sin(part * Math.PI) * 16;
  return [spot(at) + (spot(at + 1) - spot(at)) * part, -(height(at) + (height(at + 1) - height(at)) * part + arc)];
}

/** So many pixels forward, or up, by the last repetition. */
const forward = (pixels: number, reps: number) => ({ room: pixels, path: (progress: number) => [(progress / reps) * pixels, 0] as const });

const LETTERS = [t('Document', 'Documento'), t('Advert', 'Publicidad')] as const;

/** Always some of each. */
const letters = (random: Random): Choice[] => {
  const first = random() < 0.5 ? 0 : 1;
  const second = random() < 0.5 ? 0 : 1;
  return ([first, second, 1 - first, 1 - second] as (0 | 1)[]).map((answer) => ({ options: LETTERS, answer }));
};

/** What the program says when it is finished, and the line that does not go there yet. */
export const PROGRAM = ['data = load()', 'data = clean(data)', 'save(data)'] as const;
const DISTRACTORS = [PROGRAM[2], PROGRAM[0], PROGRAM[1]] as const;

const program = (random: Random): Choice[] =>
  PROGRAM.map((line, index) => {
    const answer = random() < 0.5 ? 0 : 1;
    return { options: answer ? [DISTRACTORS[index], line] : [line, DISTRACTORS[index]], answer };
  });

/** A new movement is one more entry here; stations pick it by its name. */
export const EXERCISES = {
  'double-unders': {
    name: t('Double-unders', 'Dobles saltos'),
    hint: t('Two quick presses: {act} {act}', 'Dos toques seguidos: {act} {act}'),
    stance: 'rope',
    control: 'rhythm',
    keys: ['act'],
    create: () => new TimingExercise({ total: 3, turn: 1.1, zones: [[0.56, 0.92], [0.56, 0.92]] }),
  },
  squat: {
    name: t('Squats', 'Sentadillas'),
    hint: t('Hold {down}, let go in the green', 'Mantén {down}, suelta en lo verde'),
    stance: 'squat',
    control: 'hold',
    keys: ['down'],
    create: () => new ChargeExercise({ total: 3, key: 'down' }),
  },
  sled: {
    name: t('Sled push', 'Empuje de trineo'),
    hint: t('Alternate {right} and {act}', 'Alterna {right} y {act}'),
    stance: 'push',
    control: 'turns',
    keys: ['right', 'act'],
    ...forward(52, 4),
    create: () => new TurnsExercise(4, ['right', 'act']),
  },
  worm: {
    name: t('Team worm', 'Gusano en equipo'),
    hint: t('Go down with the team: {act}', 'Baja con el equipo: {act}'),
    stance: 'worm',
    control: 'rhythm',
    keys: ['act'],
    room: 72,
    create: () => new TimingExercise({ total: 4, turn: 0.88, beats: 3 }),
  },
  'wall-ball': {
    name: t('Ball at the Monolith', 'Balón contra el Monolito'),
    hint: HOLD,
    stance: 'throw',
    control: 'hold',
    keys: ['act'],
    room: 76,
    special: true,
    create: () => new ChargeExercise({ total: 3, lift: 0.42 }),
  },
  'box-jumps': {
    name: t('Three boxes', 'Tres cajones'),
    hint: t('Repeat the arrows', 'Repite las flechas'),
    stance: 'boxjump',
    control: 'series',
    keys: ['left', 'right', 'jump'],
    room: BOXES.first + BOXES.w * BOXES.heights.length - 24,
    path: boxPath,
    create: (random) => new SequenceExercise({ steps: [2, 2, 3] }, random),
  },
  burpees: {
    name: t('Burpees', 'Burpees'),
    hint: MASH,
    stance: 'burpee',
    control: 'mash',
    keys: ['act'],
    create: () => new MashExercise(4),
  },
  snatch: {
    name: t('Snatches', 'Arrancadas'),
    hint: HOLD,
    stance: 'snatch',
    control: 'hold',
    keys: ['act'],
    create: () => new ChargeExercise({ total: 3 }),
  },
  clean: {
    name: t('Cleans', 'Cargadas'),
    hint: t('Press {act} on each mark', 'Pulsa {act} en cada marca'),
    stance: 'clean',
    control: 'rhythm',
    keys: ['act'],
    create: () => new TimingExercise({ total: 3, turn: 1.12, zones: [[0.3, 0.48], [0.74, 0.92]], waits: true }),
  },
  sort: {
    name: t('Sorting the mail', 'Clasificar el correo'),
    hint: t('Document {left}, advert {right}', 'Documento {left}, publicidad {right}'),
    stance: 'sort',
    control: 'choose',
    keys: ['left', 'right'],
    room: 40,
    special: true,
    create: (random) => new ChooseExercise(letters(random)),
  },
  deadlift: {
    name: t('Deadlifts', 'Peso muerto'),
    hint: t('Hold {act}: the green moves', 'Mantén {act}: lo verde cambia'),
    stance: 'deadlift',
    control: 'hold',
    keys: ['act'],
    create: () => new ChargeExercise({ total: 3, fill: 0.85, tops: [0.74, 0.96, 0.6] }),
  },
  'farmer-walk': {
    name: t('Farmer walk', 'Paseo del granjero'),
    hint: BALANCE,
    stance: 'carry',
    control: 'balance',
    keys: ['left', 'right'],
    ...forward(56, 4),
    create: (random) => new BalanceExercise(4, random),
  },
  bike: {
    name: t('Bike sprint', 'Esprint en bici'),
    hint: t('Pedal: {left} and {act}', 'Pedalea: {left} y {act}'),
    stance: 'bike',
    control: 'turns',
    keys: ['left', 'act'],
    create: () => new TurnsExercise(4, ['left', 'act']),
  },
  code: {
    name: t('Write the program', 'Escribe el programa'),
    hint: t('Load, clean, save: {left} or {right}', 'Cargar, limpiar, guardar: {left} o {right}'),
    stance: 'type',
    control: 'choose',
    keys: ['left', 'right'],
    room: 44,
    special: true,
    create: (random) => new ChooseExercise(program(random)),
  },
  'rope-climb': {
    name: t('Rope climb', 'Subir la cuerda'),
    hint: t('Press {jump} very fast', 'Pulsa {jump} muy rápido'),
    stance: 'climb',
    control: 'mash',
    keys: ['jump'],
    path: (progress) => [0, (-progress / 4) * 46],
    aloft: true,
    create: () => new MashExercise(4, 'jump'),
  },
  class: {
    name: t('The class follows you', 'La clase te sigue'),
    hint: t('Learn the arrows and repeat them', 'Memoriza las flechas y repítelas'),
    stance: 'copy',
    control: 'series',
    keys: ['left', 'right', 'jump'],
    room: 62,
    create: (random) => new SequenceExercise({ steps: [2, 3], memory: true }, random),
  },
  handstand: {
    name: t('Handstand walk', 'Caminar haciendo el pino'),
    hint: BALANCE,
    stance: 'handstand',
    control: 'balance',
    keys: ['left', 'right'],
    ...forward(48, 4),
    create: (random) => new BalanceExercise(4, random),
  },
  'jumping-jacks': {
    name: t('Jumping jacks', 'Saltos de tijera'),
    hint: t('Alternate {left} and {act}', 'Alterna {left} y {act}'),
    stance: 'jack',
    control: 'turns',
    keys: ['left', 'act'],
    create: () => new TurnsExercise(4, ['left', 'act']),
  },
  rings: {
    name: t('Ring muscle-ups', 'Anillas'),
    hint: GREEN,
    stance: 'rings',
    control: 'rhythm',
    keys: ['act'],
    path: (_, motion) => [0, -34 * Math.min(1, Math.max(0, (motion - 0.68) / 0.12), Math.max(0, (1 - motion) / 0.1))],
    aloft: true,
    create: () => new TimingExercise({ total: 3, turn: 1, waits: true }),
  },
  'one-rep-max': {
    name: t('One rep max', 'Repetición máxima'),
    hint: t('Give it all: {act} very fast', '¡Dalo todo! {act} muy rápido'),
    stance: 'jerk',
    control: 'mash',
    keys: ['act'],
    special: true,
    create: () => new MashExercise(3),
  },
  /** The last stop of a chapter that has one. This is how it starts: the rest of it is in `rounds.ts`. */
  boss: {
    name: t('The last Monolith', 'El último Monolito'),
    hint: t('Four rounds with all you know', 'Cuatro rondas con todo lo aprendido'),
    stance: 'copy',
    control: 'series',
    keys: ['left', 'right', 'jump'],
    room: 120,
    special: true,
    create: (random) => new SequenceExercise({ steps: [3] }, random),
  },
} as const satisfies Record<string, ExerciseDefinition>;

export type ExerciseId = keyof typeof EXERCISES;
export const EXERCISE_IDS = Object.keys(EXERCISES) as ExerciseId[];
export const exerciseOf = (id: ExerciseId): ExerciseDefinition => EXERCISES[id];
