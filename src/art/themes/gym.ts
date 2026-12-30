import type { Grid } from '../grid';
import { BOX, every, pick, scatter, layer, type Theme } from './kit';

const WALL = '#a4735d';
const FRAME = '#544';

function factoryWindow(g: Grid, x: number): void {
  g.rect(x - 3, -157, 92, 101, FRAME);
  g.rect(x, -154, 86, 95, '#d5ecec');
  g.rect(x, -120, 86, 34, '#ecedd6');
  g.rect(x, -92, 86, 33, '#fbe5b6');
  // The neighbourhood outside, washed out by the light.
  g.rects('#bcc', [x + 6, -86, 18, 27], [x + 24, -76, 14, 17], [x + 46, -94, 13, 35], [x + 60, -80, 22, 21]);
  g.rects('#abb', [x + 14, -72, 26, 13], [x + 56, -68, 30, 9]);
  for (let pane = 1; pane < 4; pane += 1) g.rect(x + pane * 21.5 - 1, -154, 2, 95, FRAME);
  for (const y of [-124, -92]) g.rect(x, y, 86, 2, FRAME);
  g.rects('#fff8', [x + 4, -150, 3, 20], [x + 9, -150, 2, 20], [x + 47, -118, 3, 20]);
  g.rect(x - 6, -57, 98, 4, '#c97');
}

function rig(g: Grid, x: number): void {
  const steel = '#544';
  for (const post of [0, 62, 124]) {
    g.rect(x + post, -112, 5, 112, steel);
    g.rect(x + post, -112, 1, 112, '#766');
    for (let y = -104; y < -6; y += 8) g.rect(x + post + 2, y, 1, 2, '#432');
  }
  g.rect(x, -112, 129, 5, steel, '#867');
  g.rect(x, -84, 129, 3, steel);
  for (const ring of [22, 36]) {
    g.rect(x + ring, -107, 1, 38, '#ca8');
    g.disc(x + ring, -65, 4, '#ea8');
    g.disc(x + ring, -65, 2, '#864');
  }
  g.rect(x + 92, -107, 3, 100, '#ca7');
  for (let y = -104; y < -10; y += 5) g.rect(x + 92, y, 3, 1, '#976');
}

function plateTree(g: Grid, x: number): void {
  g.rect(x - 1, -46, 3, 46, '#544');
  g.rect(x - 14, -3, 29, 3, '#544');
  const rows: [number, string, number][] = [[-9, '#844', 11], [-24, '#468', 9], [-37, '#b84', 7]];
  for (const [y, color, half] of rows) {
    g.rects(color, [x - half - 4, y - 5, 5, 10], [x + half, y - 5, 5, 10]);
    g.rect(x - half, y - 1, half * 2, 2, '#766');
  }
}

function whiteboard(g: Grid, x: number): void {
  g.rect(x, -64, 58, 38, '#766');
  g.rect(x + 2, -62, 54, 34, '#ddc');
  g.stamp(x + 6, -58, 'k...k.kkk.kk./k.k.k.k.k.k.k/kk.kk.kkk.kk.', { k: '#a44' });
  [12, 30, 22, 34, 18].forEach((wide, row) => g.rect(x + 6, -50 + row * 4, wide, 1, '#788'));
  g.rects('#544', [x + 8, -26, 2, 26], [x + 48, -26, 2, 26]);
}

function wallBalls(g: Grid, x: number): void {
  for (const y of [-14, -34]) {
    g.rect(x, y + 6, 52, 2, '#544');
    for (let ball = 0; ball < 4; ball += 1) {
      const color = ['#544', '#844', '#468', '#675'][(ball + (y === -14 ? 1 : 0)) % 4];
      g.disc(x + 7 + ball * 13, y, 5, color);
      g.rect(x + 3 + ball * 13, y, 9, 1, '#ca8');
    }
  }
  g.rects('#544', [x, -40, 2, 40], [x + 50, -40, 2, 40]);
}

export const gym: Theme = {
  sky: [WALL, WALL],
  blocks: { metal: '#678', metalLight: '#9cb', metalDark: '#455' },
  layers: [
    layer(0.25, 384, 600, (g, random) => {
      g.rect(0, -600, g.width, 600, WALL);
      for (let row = 0; row < 100; row += 1) {
        for (let x = row % 2 ? -8 : 0; x < g.width; x += 16) {
          if (random() < 0.3) g.rect(x, -600 + row * 6, 15, 5, pick(random, ['#ad7c66', '#9a6a55', '#b18168']));
        }
        g.rect(0, -595 + row * 6, g.width, 1, '#946552');
      }
      every(g, 192, (x) => factoryWindow(g, x + 22));
      // The box's own colours, painted on the wall.
      g.rect(0, -36, g.width, 36, '#4a3b3c');
      g.rect(0, -38, g.width, 2, '#da3');
      const [x, y] = [150, -112];
      g.rects('#da3', [x - 16, y, 33, 3], [x - 14, y - 11, 5, 25], [x + 10, y - 11, 5, 25], [x - 20, y - 7, 4, 17], [x + 17, y - 7, 4, 17]);
      g.stamp(x - 10, y + 20, BOX, { k: '#da3' }, 2);
      // Clock over the other gap.
      g.disc(342, -132, 14, FRAME);
      g.disc(342, -132, 12, '#edc');
      g.rects(FRAME, [342, -140, 1, 9], [342, -132, 6, 1]);
      g.rect(0, -186, g.width, 9, '#544');
      g.rect(0, -188, g.width, 2, '#665');
      every(g, 24, (at) => g.line(at, -178, at + 12, -187, '#665', 2));
      every(g, 96, (at) => {
        g.rect(at, -177, 1, 14, '#432');
        g.poly([[at - 9, -154], [at - 4, -163], [at + 5, -163], [at + 10, -154]], '#454');
        g.rect(at - 7, -154, 15, 2, '#fec');
      }, 60);
    }),
    layer(0.45, 560, 130, (g) => {
      rig(g, 20);
      plateTree(g, 184);
      whiteboard(g, 222);
      wallBalls(g, 306);
      rig(g, 386);
      plateTree(g, 540);
      g.rects('#864', [70, -20, 26, 20], [74, -34, 20, 14]);
      g.rects('#a86', [70, -20, 26, 2], [74, -34, 20, 2]);
    }),
    layer(0.25, 192, 160, (g) => {
      g.poly([[24, -152], [62, -152], [128, 0], [66, 0]], '#fec2');
      g.poly([[68, -152], [106, -152], [176, 0], [134, 0]], '#fec2');
    }),
  ],
  ground: [[200, '#2b3036'], [13, '#222'], [12, '#3b4249'], [2, '#567']],
  floor: (g, random) => {
    scatter(g, random, 90, 3, 12, ['#455', '#566', '#2b3036']);
    scatter(g, random, 130, 14, 100, ['#3b4249', '#222']);
    every(g, 64, (x) => g.rect(x, 0, 1, 12, '#2b3036'));
  },
  front: (g) => {
    const dark = '#112';
    every(g, 160, (x) => {
      g.disc(x + 20, 0, 15, dark);
      g.disc(x + 46, 4, 15, dark);
      g.disc(x + 104, -6, 9, dark);
      g.rects(dark, [x + 99, -19, 11, 3], [x + 98, -18, 2, 8], [x + 109, -18, 2, 8]);
    });
  },
};
