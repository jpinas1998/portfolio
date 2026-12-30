import { Grid, INK } from './grid';

const BUG = '....rrrrrr..hhh.../..rroorrrrrhhhhh../.rrrrrrdrrrhwwhww./.rrdrrrrrrrhwkhwk./rrrrrrrrdrrhhhhhh./rrrrdrrrrrrhhkkh../.rrrrrrrrrr.hhh...';
const LEGS = ['..k..k...k..k...../.k..k.....k..k....', '...k..k..k.k....../...k...k.k...k....', '..k...k.k...k...../..k..k...k.k......', '...k.k....k.k...../..k...k..k...k....'];

/** Always facing right. */
export function drawBug(frame: number): Grid {
  const g = new Grid(22, 15, 10, 13);
  g.stamp(-9, -10, BUG, { r: '#d34', o: '#f88', d: '#713', h: '#324', w: '#fff', k: INK });
  g.stamp(5 - (frame % 2), -12, frame % 2 ? '.kk/kk.' : 'k.k/.k.', { k: INK });
  g.stamp(-9, -2, LEGS[frame % 4], { k: INK });
  return g.outline();
}

/** Curled up into a ball, a quarter of a turn each frame. */
export function drawCurledBug(frame: number): Grid {
  const g = new Grid(18, 18, 9, 16);
  g.disc(0, -7, 7, '#d34');
  g.disc(0, -7, 3, '#713');
  const [x, y] = [[4, 0], [0, 4], [-4, 0], [0, -4]][frame % 4];
  g.disc(x, y - 7, 2, '#324');
  g.rects('#f88', [-y - 1, x - 8, 2, 2]);
  return g.outline();
}

/** On the back of a bug, up and down. */
export function drawWings(frame: number): Grid {
  const g = new Grid(22, 14, 11, 12);
  for (const x of [-5, 2]) g.ellipse(x, frame % 2 ? -2 : -5, 4, frame % 2 ? 2 : 5, '#cef');
  return g.outline('#589');
}

/** All of the bugs of a legacy project in one. Facing right. */
export function drawGiantBug(frame: number): Grid {
  const g = new Grid(46, 36, 24, 33);
  for (const [index, x] of [-14, -5, 5].entries()) g.line(x, -7, x + ((frame + index) % 2 ? 4 : -4), -1, INK, 3);
  g.ellipse(-4, -15, 17, 11, '#d34');
  g.ellipse(-8, -21, 8, 3, '#f88');
  g.rects('#713', [-15, -17, 5, 5], [-4, -12, 6, 5], [-3, -24, 4, 4]);
  g.disc(13, -13, 7, '#324');
  g.rects('#fff', [11, -17, 4, 5], [17, -17, 3, 5]);
  g.rects(INK, [13, -15, 2, 3], [18, -15, 2, 3]);
  g.line(10, -19, 15, -17, '#fa0', 2);
  g.rect(12, -10, 7, 3, '#fff');
  g.rects('#324', [14, -10, 1, 3], [16, -10, 1, 3]);
  return g.outline();
}

/** A small round trampoline: it sinks while somebody is on it. */
export function drawSpring(down: boolean): Grid {
  const g = new Grid(30, 14, 15, 12);
  const top = down ? -4 : -8;
  g.rects('#889', [-11, top, 2, -top], [9, top, 2, -top], [-1, top, 2, -top]);
  g.rect(-13, top - 1, 26, 3, '#fa0', '#fd7');
  g.rect(-10, top - (down ? 0 : 2), 20, 2, '#344');
  return g.outline();
}

export function drawSquashedBug(): Grid {
  const g = new Grid(26, 8, 13, 6);
  g.ellipse(0, -1, 10, 2, '#d34');
  g.rects('#713', [-6, -1, 3, 1], [2, -2, 3, 1]);
  g.stamp(6, -4, 'k.k/.k./k.k', { k: '#fff' });
  return g.outline();
}

const HEMS = ['wwww.wwwwwww.wwww/.ww...wwwww...ww.', '.wwwww.www.wwwww./..www.......www..'];

/** Solid it can be hit; hollow it is not there. The shape says it, not only the colour. */
export function drawGhost(solid: boolean, frame: number): Grid {
  const g = new Grid(20, 20, 10, 18);
  g.disc(0, -9, 8, '#edf');
  g.rect(-8, -9, 17, 6, '#edf');
  g.stamp(-8, -3, HEMS[frame % 2], { w: '#edf' });
  g.rects('#326', [-4, -13, 2, 3], [3, -13, 2, 3]);
  g.stamp(-4, -8, 'k..k..k/.kk.kk.', { k: '#326' });
  if (solid) {
    g.rects('#bae', [-8, -10, 2, 8], [-7, -4, 13, 1]);
    g.rects('#f78', [-6, -9, 2, 1], [5, -9, 2, 1]);
    return g.outline();
  }
  // Dashes instead of a continuous line.
  const edge = new Grid(20, 20, 10, 18);
  const body = g.data.slice();
  g.outline().data.forEach((value, at) => {
    const [x, y] = [at % 20, Math.floor(at / 20)];
    if (value !== body[at] && (x + y * 2) % 5 < 3) edge.dot(x - 10, y - 18, '#eee');
  });
  edge.rects('#eee', [-4, -13, 2, 3], [3, -13, 2, 3], [-2, -8, 5, 1]);
  return edge;
}

export type LegacyMood = 'asleep' | 'alert' | 'falling';

/** An old tape computer: its reels are its eyes. */
export function drawLegacy(mood: LegacyMood): Grid {
  const g = new Grid(30, 30, 15, 28);
  g.bevel(-13, -26, 26, 26, ['#898', '#bca', '#566']);
  g.rect(-10, -22, 20, 11, '#333');
  for (const x of [-5, 5]) {
    g.disc(x, -17, 4, '#edc');
    if (mood === 'asleep') g.rect(x - 3, -17, 7, 1, '#333');
    else {
      g.disc(x, -16, 1, '#b33');
      g.line(x - 4, x < 0 ? -21 : -19, x + 4, x < 0 ? -19 : -21, '#333', 2);
    }
  }
  if (mood === 'falling') {
    g.rect(-6, -9, 12, 5, '#333');
    g.rects('#fff', [-5, -9, 2, 2], [-1, -9, 2, 2], [3, -9, 2, 2]);
  } else g.rects('#333', [-5, -7, 10, 1], ...([-7, 5] as const).map((x) => [x, mood === 'alert' ? -6 : -7, 2, 1] as const));
  g.rects('#fa0', [-10, -4, 2, 1], [-7, -4, 2, 1]);
  return g.outline();
}

/** One huge machine with everything inside. Every hit opens a crack in it. `dizzy`: it does not see straight. */
export function drawMonolith(hits: number, dizzy = hits > 1): Grid {
  const [half, top] = [25, -62];
  const g = new Grid(56, 66, 28, 64);
  g.bevel(-half, top, half * 2, -top, ['#455', '#678', '#234'], 4);
  g.rect(-half + 6, top + 7, half * 2 - 13, 16, '#122');
  for (const x of [-9, 9]) {
    if (dizzy) {
      g.line(x - 3, top + 11, x + 3, top + 18, '#fc4', 2);
      g.line(x + 3, top + 11, x - 3, top + 18, '#fc4', 2);
    } else {
      g.rect(x - 5, top + 11, 10, 8, '#f44');
      g.rects('#fd9', [x - 2, top + 13, 4, 4]);
      g.line(x - 6, x < 0 ? top + 9 : top + 13, x + 6, x < 0 ? top + 13 : top + 9, '#122', 4);
    }
  }
  g.rect(-13, top + 28, 26, 5, '#122');
  for (let x = -12; x < 12; x += 5) g.rect(x, top + 28, 3, 2, '#fff');
  for (let y = top + 41; y < -5; y += 5) {
    g.rect(-half + 6, y, half * 2 - 13, 3, '#344');
    g.rects('#fa0', [-half + 8, y + 1, 2, 1]);
    g.rects('#3b7', [-half + 12, y + 1, 2, 1]);
  }
  const cracks: [number, number][][] = [[[-16, 0], [-12, 6], [-17, 12], [-11, 20], [-14, 27]], [[17, 0], [13, 8], [18, 14], [12, 23], [15, 31]], [[-24, 34], [-16, 38], [-12, 33], [-4, 40]]];
  cracks.slice(0, hits).forEach((path) => {
    path.slice(1).forEach(([x, y], index) => {
      const [px, py] = path[index];
      g.line(px, top + py, x, top + y, '#fd8', 3);
      g.line(px, top + py, x, top + y, '#112', 1);
    });
  });
  return g.outline();
}

const SERVICE_COLORS = ['#3b7', '#fa0', '#4af', '#f75', '#c8f', '#fd7'];

/** What was inside the monolith: small, independent and happy about it. */
export function drawService(index: number, frame: number): Grid {
  const g = new Grid(16, 18, 8, 16);
  g.rect(-5, -13, 11, 10, SERVICE_COLORS[index % SERVICE_COLORS.length]);
  g.rects('#fff8', [-5, -13, 11, 1], [-5, -13, 1, 10]);
  g.rects(INK, [-2, -10, 1, 3], [3, -10, 1, 3], [-1, -6, 4, 1]);
  g.rects(INK, [-3 - (frame % 2), -3, 2, 3], [3 + (frame % 2), -3, 2, 3]);
  return g.outline();
}
