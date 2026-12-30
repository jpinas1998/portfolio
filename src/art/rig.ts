import { Grid } from './grid';
import { poseOf, type AnimationId, type Face, type Pose } from './poses';
import { SKINS, type HatId, type Outfit, type SkinId } from './skins';

const SIZE = { width: 60, height: 62, originX: 30, originY: 52 } as const;
const THIGH = 6;
const SHIN = 5;
const TORSO = 10;
const UPPER_ARM = 6;
const FOREARM = 6;

export interface Joints {
  /** Hands relative to the feet: where a bar or a rope goes. */
  handFront: { x: number; y: number };
  handBack: { x: number; y: number };
}

export interface Figure extends Joints {
  grid: Grid;
}

interface Bone {
  x: number;
  y: number;
}

const along = (from: Bone, angle: number, length: number): Bone => ({
  x: from.x + Math.sin((angle * Math.PI) / 180) * length,
  y: from.y + Math.cos((angle * Math.PI) / 180) * length,
});

interface Limb {
  start: Bone;
  middle: Bone;
  end: Bone;
}

const limb = (start: Bone, [upper, lower]: readonly [number, number], first: number, second: number): Limb => {
  const middle = along(start, upper, first);
  return { start, middle, end: along(middle, lower, second) };
};

const HEAD = '..hhhhhhh../.hhHHhhhhh./hhHhhhhhhhh/hhhhhhhhhhh/hhhhsssssh./hhhsssssss./.hsssssssss/.sSsssssss./.sSbssssss./..bbbssbb../...bbbbb...';
const LONG_HAIR = 'hh......./hhh....../hhh....../hhh....../hhhh...../.hhh...../..hh.....';

/** Eyes and mouth, over the head stamp: `e` is dark, `w` white and `m` the mouth. */
const FACES: Record<Face, string> = {
  calm: '...../e..e./e..e./...../.mm..',
  blink: '...../...../e..e./...../.mm..',
  effort: 'e...e/.e.e./e..e./...../mmmm.',
  happy: '...../e..e./e..e./mwwm./.mm..',
  hurt: 'e...e/.e.e./e...e/.mm../m..m.',
  talk: '...../e..e./e..e./.mm../.mm..',
};

function drawLeg(g: Grid, { start, middle, end }: Limb, o: Outfit, back: boolean): void {
  const cloth = back ? o.pantsShade : o.pants;
  const skin = back ? o.shade : o.skin;
  g.line(middle.x, middle.y, end.x, end.y, o.long ? cloth : skin, 3);
  g.line(start.x, start.y, middle.x, middle.y, cloth, 4);
  // The shoe points forward, or up when the leg is stretched behind.
  const slope = end.y - middle.y < SHIN * 0.35;
  if (slope) {
    g.rect(end.x - 1, end.y - 2, 3, 4, o.shoe);
    g.rect(end.x - (end.x < middle.x ? 2 : -2), end.y - 2, 1, 4, o.sole);
  } else {
    g.rect(end.x - 2, end.y - 1, 5, 2, o.shoe);
    g.rect(end.x - 2, end.y + 1, 6, 1, o.sole);
  }
}

function drawArm(g: Grid, { start, middle, end }: Limb, o: Outfit, back: boolean): void {
  const sleeve = o.coat && back ? o.shirtShade : (o.coat ?? (back ? o.shirtShade : o.shirt));
  const skin = back ? o.shade : o.skin;
  g.line(middle.x, middle.y, end.x, end.y, o.long === 'all' ? sleeve : skin, 2);
  g.line(start.x, start.y, middle.x, middle.y, o.long === 'all' ? sleeve : skin, 3);
  g.line(start.x, start.y, (start.x + middle.x) / 2, (start.y + middle.y) / 2, sleeve, 4);
  g.rect(end.x - 1, end.y - 1, 3, 3, skin);
}

function drawTorso(g: Grid, hip: Bone, shoulder: Bone, o: Outfit): void {
  const dx = (shoulder.x - hip.x) / TORSO;
  const dy = (shoulder.y - hip.y) / TORSO;
  // Across the body, from back to front.
  const at = (up: number, side: number): [number, number] => [hip.x + dx * up - dy * side, hip.y + dy * up + dx * side];
  const main = o.coat ?? o.shirt;
  g.poly([at(-1, -4), at(-1, 4), at(TORSO, 5), at(TORSO, -5)], main);
  g.poly([at(-1, -4), at(-1, -1.5), at(TORSO, -2.5), at(TORSO, -5)], o.shirtShade);
  if (o.coat) {
    g.poly([at(-5, -4), at(-5, 1), at(0, 1), at(0, -4)], main);
    g.poly([at(0, 1), at(0, 3), at(TORSO, 4), at(TORSO, 1)], o.shirt);
  }
  if (o.band) {
    g.poly([at(3, -4), at(3, 4), at(5, 4.4), at(5, -4.4)], o.band);
    g.poly([at(5, 1), at(5, 2.6), at(TORSO, 3.2), at(TORSO, 1.4)], o.band);
  }
  if (o.logo) {
    const [x, y] = at(6, 1.4);
    g.rects(o.logo, [x - 2, y, 5, 1], [x - 2, y - 1, 1, 3], [x + 2, y - 1, 1, 3]);
  }
}

type Boxes = readonly (readonly [x: number, y: number, w: number, h: number])[];

/** From the corner of the head: what goes in the colour of the hat and its detail. */
const HATS: Record<HatId, readonly [main: Boxes, detail: Boxes]> = {
  headband: [[[0, 3, 11, 2]], [[-1, 4, 2, 4]]],
  cap: [[[1, -1, 9, 2], [0, 1, 11, 3]], [[6, 3, 9, 1], [4, 0, 3, 2]]],
  beanie: [[[2, -2, 7, 1], [1, -1, 9, 2], [0, 1, 11, 2]], [[0, 3, 11, 1], [3, -1, 1, 4], [6, -1, 1, 4]]],
  ranger: [[[2, -3, 7, 2], [1, -1, 9, 3], [-3, 3, 17, 1]], [[1, 2, 9, 1]]],
  'hard-hat': [[[2, -2, 7, 1], [1, -1, 9, 2], [0, 1, 11, 2], [0, 3, 13, 1]], [[0, 2, 2, 1], [1, 4, 9, 1], [5, -2, 1, 4]]],
};

function drawHead(g: Grid, neck: Bone, o: Outfit, face: Face): void {
  const x = Math.round(neck.x) - 5;
  const y = Math.round(neck.y) - 11;
  g.rect(neck.x - 1, neck.y - 1, 3, 2, o.shade);
  if (o.longHair) g.stamp(x - 1, y + 4, LONG_HAIR, { h: o.hair });
  g.stamp(x, y, HEAD, { h: o.hair, H: o.hairLight, s: o.skin, S: o.shade, b: o.beard ?? o.skin });
  if (!o.beard) g.rect(x + 3, y + 10, 5, 1, o.shade);
  if (o.glasses) {
    g.rects('#eff', [x + 4, y + 6, 3, 2], [x + 8, y + 6, 3, 2]);
    g.rects('#642', [x + 1, y + 6, 3, 1], [x + 7, y + 6, 1, 1], [x + 4, y + 8, 3, 1], [x + 8, y + 8, 3, 1]);
  }
  g.stamp(x + 5, y + 5, FACES[face], { e: '#211', w: '#fff', m: o.beard ? '#632' : '#853' });
  if (!o.hat) return;
  const [hat, ...colors] = o.hat;
  HATS[hat].forEach((boxes, part) => boxes.forEach(([dx, dy, w, h]) => g.rect(x + dx, y + dy, w, h, colors[part])));
}

const lowest = (limbs: readonly Limb[], arms: readonly Limb[]): number =>
  Math.max(...limbs.map(({ end }) => end.y + 2), ...arms.map(({ end }) => end.y + 2));

function assemble([lean, headX, headY, armA, armB, armC, armD, legA, legB, legC, legD, lift]: Pose) {
  const build = (hip: Bone) => {
    const shoulder = along(hip, 180 - lean, TORSO);
    const socket = along(hip, 180 - lean, TORSO - 2);
    return {
      hip,
      neck: { x: shoulder.x + headX, y: shoulder.y + headY },
      shoulder,
      legFront: limb({ x: hip.x - 1.5, y: hip.y }, [legA, legB], THIGH, SHIN),
      legBack: limb({ x: hip.x + 1.5, y: hip.y }, [legC, legD], THIGH, SHIN),
      armFront: limb({ x: socket.x - 3, y: socket.y }, [armA, armB], UPPER_ARM, FOREARM),
      armBack: limb({ x: socket.x + 3, y: socket.y }, [armC, armD], UPPER_ARM, FOREARM),
    };
  };
  const draft = build({ x: 0, y: 0 });
  const floor = lowest([draft.legFront, draft.legBack], [draft.armFront, draft.armBack]);
  return build({ x: -Math.sin((lean * Math.PI) / 180) * TORSO * 0.45, y: -floor - lift });
}

/** One frame of an animation: skeleton, pixels and contour, always facing right. */
export function drawFigure(skin: SkinId, animation: AnimationId, frame: number): Figure {
  const outfit: Outfit = SKINS[skin].outfit;
  const pose = poseOf(animation, frame);
  const body = assemble(pose);
  const g = new Grid(SIZE.width, SIZE.height, SIZE.originX, SIZE.originY);
  drawArm(g, body.armBack, outfit, true);
  drawLeg(g, body.legBack, outfit, true);
  drawLeg(g, body.legFront, outfit, false);
  drawTorso(g, body.hip, body.shoulder, outfit);
  // A raised arm goes behind the head: the face is never covered.
  const raised = body.armFront.end.y < body.shoulder.y;
  if (raised) drawArm(g, body.armFront, outfit, false);
  drawHead(g, body.neck, outfit, pose[12]);
  if (!raised) drawArm(g, body.armFront, outfit, false);
  g.outline();
  const hand = ({ end }: Limb) => ({ x: Math.round(end.x), y: Math.round(end.y) });
  // On its hands: the same figure turned over, standing on what was its top.
  const over = animation === 'handstand';
  return { grid: over ? g.flipped(Math.min(hand(body.armFront).y, hand(body.armBack).y) - 3) : g, handFront: hand(body.armFront), handBack: hand(body.armBack) };
}
