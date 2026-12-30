import { drawBox } from '../art/blocks';
import { drawMonolith, drawService } from '../art/foes';
import { drawBall, drawBasket, drawBike, drawDesk, drawLetter } from '../art/items';
import { drawBarbell } from '../art/plate';
import { frameAt, loopFrame } from '../art/poses';
import { DEFAULT_PROP, drawProp } from '../art/props';
import { drawFigure, type Figure } from '../art/rig';
import type { SkinId } from '../art/skins';
import type { SkillId } from '../content/skills';
import type { Boss } from '../game/entities/boss';
import { BOXES, exerciseOf, type Stance } from '../game/exercises/registry';
import { ChooseExercise } from '../game/exercises/choose';
import type { Exercise } from '../game/exercises/types';
import type { Spot } from '../game/level/build';
import { drawBossGear } from './boss';
import type { Brush } from './brush';

/** The equipment of a stop, in use or waiting for somebody. */
export interface Gear {
  brush: Brush;
  spot: Spot;
  /** Where the character is, or would be. */
  x: number;
  y: number;
  /** The character, only while it is training: then it holds the equipment. */
  figure: Figure | null;
  /** Phase of the movement, from 0 to 1. */
  moment: number;
  /** Repetitions already done here. */
  done: number;
  time: number;
  exercise?: Exercise | null;
  skills: readonly SkillId[];
  boss: Boss | null;
  /** Position of the round, and seconds since it came. */
  round: number;
  here: number;
  calm: boolean;
}

interface Look {
  behind?(gear: Gear): void;
  front?(gear: Gear): void;
}

const load = (brush: Brush, skills: readonly SkillId[], x: number, y: number): void =>
  brush.draw(`bar/${skills.join()}`, () => drawBarbell(skills), x, y);

const handsY = ({ handFront, handBack }: Figure): number => Math.round((handFront.y + handBack.y) / 2);

/** Two turns of the rope in a single jump: slow until the feet leave the floor, and then twice under them. */
const ropeAt = (moment: number): number => (moment > 0.68 && moment < 0.86 ? 0.8 + (moment - 0.68) / 0.18 : 0.8 + (((moment - 0.86 + 1) % 1) / 0.82)) % 1;

/** From hand to hand, under the feet at 0.8 of the turn. */
function drawRope({ brush, x, moment, figure }: Gear): void {
  if (!figure) return;
  const { handFront: a, handBack: b } = figure;
  const middle = -22 + Math.cos((ropeAt(moment) - 0.8) * Math.PI * 2) * 25;
  for (let at = 0; at <= 1; at += 0.01) {
    const bulge = Math.sin(at * Math.PI);
    const y = (a.y + (b.y - a.y) * at) * (1 - bulge) + middle * bulge;
    brush.rect(Math.round(x + a.x + (b.x - a.x) * at - Math.cos(at * Math.PI) * 9 * bulge), Math.round(y), 1, 1, '#fa0');
  }
}

const behindTheBack = (moment: number): boolean => Math.sin((ropeAt(moment) - 0.8) * Math.PI * 2) > 0;

const TEAM: readonly SkinId[] = ['technician', 'loader', 'ranger'];
const TEAM_GAP = 30;

/** Three more under the same worm. They go down together, and so does whoever plays. */
export function drawTeam({ brush, moment, figure, time }: Gear, from: number, doing: 'worm' | 'run' | 'victory' = 'worm'): void {
  TEAM.forEach((skin, index) => {
    const x = from + (index + 1) * TEAM_GAP;
    const animation = doing === 'worm' && !figure ? 'idle' : doing;
    const at = animation === 'run' ? frameAt('run', (x / 62) % 1) : animation === 'worm' ? frameAt('worm', moment) : loopFrame(animation, time + index / 4);
    brush.shadow(x, 8);
    brush.draw(`${skin}/${animation}/${at}/false/`, () => drawFigure(skin, animation, at).grid, x, 0);
  });
}

/** On the shoulders or, with nobody under it, on the floor. */
export function drawWorm({ brush, figure }: Pick<Gear, 'brush' | 'figure'>, at: number): void {
  const y = figure ? handsY(figure) - 5 : -10;
  const [from, to] = [at - 14, at + TEAM.length * TEAM_GAP + 14];
  brush.rect(from - 1, y - 1, to - from + 2, 12, '#122');
  brush.rect(from, y, to - from, 10, '#364');
  brush.rect(from, y, to - from, 2, '#5a8');
  for (let x = from + 16; x < to - 8; x += TEAM_GAP) brush.rect(x, y, 4, 10, '#fa0');
}

/** The ball goes from the hands to the face of the Monolith and comes back. */
function drawThrow({ brush, spot, x, moment, figure }: Gear): void {
  const hands = figure ? { x: x + (figure.handFront.x + figure.handBack.x) / 2 + 3, y: handsY(figure) - 4 } : { x: spot.x + 14, y: -6 };
  const flight = Math.max(0, (moment - 0.56) / 0.44);
  const there = 1 - Math.abs(1 - flight * 2);
  const [toX, toY] = [spot.x + 38, -44];
  brush.draw('ball', drawBall, hands.x + (toX - hands.x) * there, hands.y + (toY - hands.y) * there - Math.sin(there * Math.PI) * 14);
}

function drawTarget({ brush, spot, moment, done, time }: Gear): void {
  const x = spot.x + 66;
  // The last ball has to get there before it falls apart.
  const flying = moment > 0.5 && moment <= 0.78;
  const hits = flying ? done - 1 : done;
  if (hits < 3) {
    brush.shadow(x, 26);
    brush.draw(`monolith/${hits}`, () => drawMonolith(hits), x + (moment > 0.76 && moment < 0.9 ? 2 : 0), 0);
    return;
  }
  for (let index = 0; index < 5; index += 1) {
    const frame = Math.floor(time * 6 + index) % 2;
    brush.draw(`service/${index}/${frame}`, () => drawService(index, frame), spot.x + 34 + index * 15, -Math.abs(Math.sin(time * 5 + index)) * 9);
  }
}

function drawBoxes({ brush, spot }: Gear): void {
  const { first, w, heights } = BOXES;
  heights.forEach((h, index) => {
    const x = spot.x + first + index * w;
    brush.draw(`box/${w}/${h}`, () => drawBox(w, h), x, -h);
  });
}

/** The project itself goes on the sled. */
function drawSled({ brush, spot, x }: Gear): void {
  const prop = spot.stop.station.prop ?? DEFAULT_PROP;
  brush.shadow(x + 38, 28);
  brush.draw(`prop/${prop}/0`, () => drawProp(prop, 0), x + 38, 0);
}

function drawRack({ brush, spot }: Gear): void {
  for (const x of [spot.x - 21, spot.x + 18]) {
    brush.rect(x - 1, -33, 5, 33, '#122');
    brush.rect(x, -32, 3, 32, '#889');
    brush.rect(x, -26, 5, 2, '#fa0');
  }
}

/** From the floor to the shoulders or overhead: the bar goes where the hands are. */
export const lifted: Look = {
  front: ({ brush, skills, x, figure }) => load(brush, skills, x, figure ? Math.min(-11, handsY(figure)) : -11),
};

/** One in each hand, a bit heavier than it looks. */
function drawWeights({ brush, spot, x, figure, moment }: Gear): void {
  const hands = figure ? [figure.handBack, figure.handFront] : [{ x: -9, y: -10 }, { x: 9, y: -10 }];
  hands.forEach((hand, index) => {
    const left = (figure ? x : spot.x) + hand.x + Math.round(Math.sin(moment * Math.PI * 2 + index)) - 5;
    brush.rect(left - 1, hand.y, 12, 12, '#122');
    brush.rect(left, hand.y + 1, 10, 10, index ? '#c84' : '#a63');
    brush.rect(left, hand.y + 5, 10, 2, '#fd7');
  });
}

const BASKETS = { document: 34, advert: 62 } as const;
type Letter = keyof typeof BASKETS;

function drawLetters({ brush, spot, x, figure, moment, exercise }: Gear): void {
  if (!figure || !(exercise instanceof ChooseExercise)) return;
  const kind: Letter = exercise.choices[exercise.at].answer ? 'advert' : 'document';
  const hands = { x: x + figure.handFront.x + 5, y: handsY(figure) - 3 };
  const [toX, toY] = [spot.x + BASKETS[kind], -14];
  brush.draw(`letter/${kind}`, () => drawLetter(kind), hands.x + (toX - hands.x) * moment, hands.y + (toY - hands.y) * moment - Math.sin(moment * Math.PI) * 30);
}

const CLASS: readonly SkinId[] = ['student', 'technician'];

/** They do what they see, a moment later. */
function drawClass({ brush, spot, figure, moment, time, exercise }: Gear): void {
  CLASS.forEach((skin, index) => {
    const late = Math.max(0, moment - (index + 1) * 0.12);
    const [animation, frame] = figure && late ? (['copy', frameAt('copy', late)] as const) : (['idle', loopFrame('idle', time + index)] as const);
    const x = spot.x + 32 + index * 28 + (exercise?.aside ?? 0);
    brush.shadow(x, 8);
    brush.draw(`${skin}/${animation}/${frame}/false/`, () => drawFigure(skin, animation, frame).grid, x, 0);
  });
}

function drawRings({ brush, spot, x, y, figure }: Gear): void {
  for (const post of [-27, 23]) brush.rect(spot.x + post, -108, 4, 108, '#344');
  brush.rect(spot.x - 27, -110, 54, 4, '#455');
  const hands = figure ? [figure.handBack, figure.handFront] : [{ x: -8, y: -50 }, { x: 8, y: -50 }];
  for (const hand of hands) {
    const [left, top] = figure ? [x + hand.x, y + hand.y] : [spot.x + hand.x, hand.y];
    brush.rect(left, -106, 1, top + 102, '#dc9');
    brush.rect(left - 3, top - 4, 7, 7, '#122');
    brush.rect(left - 2, top - 3, 5, 5, '#ea8');
    brush.rect(left - 1, top - 2, 3, 3, '#864');
  }
}

const LOOKS: Record<Stance, Look> = {
  rope: {
    behind(gear) {
      if (gear.figure && behindTheBack(gear.moment)) drawRope(gear);
      if (!gear.figure) for (const [dx, y, w] of [[-9, -2, 18], [-11, -4, 22], [-7, -6, 14]]) gear.brush.rect(gear.x + dx, y, w, 1, '#fa0');
    },
    front(gear) {
      if (!behindTheBack(gear.moment)) drawRope(gear);
    },
  },
  squat: {
    behind(gear) {
      drawRack(gear);
      load(gear.brush, gear.skills, gear.x, gear.figure ? handsY(gear.figure) : -28);
    },
  },
  push: { front: drawSled },
  worm: {
    behind: (gear) => drawTeam(gear, gear.spot.x),
    front: (gear) => drawWorm(gear, gear.spot.x),
  },
  throw: { behind: drawTarget, front: drawThrow },
  boxjump: { behind: drawBoxes },
  burpee: {
    behind: ({ brush, spot }) => brush.rect(spot.x - 26, -2, 52, 2, '#d33'),
  },
  snatch: lifted,
  clean: lifted,
  deadlift: lifted,
  jerk: lifted,
  carry: { front: drawWeights },
  bike: { behind: ({ brush, spot, moment }) => brush.draw(`bike/${Math.floor(moment * 8)}`, () => drawBike(Math.floor(moment * 8) / 8), spot.x, 0) },
  climb: {
    behind({ brush, spot }) {
      brush.rect(spot.x + 3, -brush.groundY, 3, brush.groundY, '#864');
      for (let y = 6; y < brush.groundY; y += 5) brush.rect(spot.x + 3, -y, 3, 1, '#db8');
    },
  },
  jack: {},
  rings: { behind: drawRings },
  handstand: { behind: ({ brush, spot }) => brush.rect(spot.x - 24, -3, 98, 3, '#36c') },
  sort: {
    behind({ brush, spot }) {
      for (const kind of ['document', 'advert'] as const) brush.draw(`basket/${kind}`, () => drawBasket(kind), spot.x + BASKETS[kind], 0);
    },
    front: drawLetters,
  },
  type: { behind: ({ brush, spot, done }) => brush.draw(`desk/${done}`, () => drawDesk(done), spot.x + 12, 0) },
  copy: { behind: drawClass },
};

/** These two bring the project with them, or have it on top. */
export const bringsProp = (spot: Spot): boolean => exerciseOf(spot.stop.exercise).stance === 'push';

export function drawGear(gear: Gear, side: keyof Look): void {
  if (gear.boss) drawBossGear(gear, gear.boss, side);
  else LOOKS[exerciseOf(gear.spot.stop.exercise).stance][side]?.(gear);
}
