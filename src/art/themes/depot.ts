import type { Grid } from '../grid';
import { bank, cloud, every, scatter, layer, type Theme } from './kit';

const WINDOW = '#fd7';

function warehouse(g: Grid, x: number, wide: number, tall: number, body: string, dark: string): void {
  g.rect(x, -tall, wide, tall, body);
  for (let line = x + 5; line < x + wide; line += 6) g.rect(line, -tall, 1, tall - 34, dark);
  g.rect(x - 3, -tall - 4, wide + 6, 5, dark);
  g.rect(x, -tall + 1, wide, 2, '#c78');
  for (let door = 0; door * 46 + 40 < wide; door += 1) {
    const at = x + 9 + door * 46;
    g.rect(at - 2, -36, 34, 36, dark);
    g.rect(at, -34, 30, 34, '#b88');
    for (let y = -30; y < 0; y += 5) g.rect(at, y, 30, 1, '#967');
    g.rect(at + 11, -46, 8, 7, dark);
    g.rect(at + 14, -44, 2, 4, WINDOW);
    g.poly([[at + 5, -38], [at + 25, -38], [at + 30, -30], [at, -30]], '#fd93');
    g.rect(at + 10, -39, 10, 2, WINDOW);
  }
}

function truck(g: Grid, x: number, body: string, stripe: string): void {
  g.rect(x, -52, 82, 40, body, '#ec9', 2);
  g.rects(stripe, [x, -36, 82, 6]);
  for (let line = x + 10; line < x + 80; line += 12) g.rect(line, -50, 1, 37, '#0001');
  g.rect(x + 86, -42, 25, 32, stripe);
  g.poly([[x + 90, -42], [x + 104, -42], [x + 111, -28], [x + 90, -28]], '#ec8');
  g.rect(x + 109, -18, 4, 5, WINDOW);
  g.rect(x, -12, 112, 4, '#435');
  for (const wheel of [12, 26, 68, 94]) {
    g.disc(x + wheel, -5, 5, '#324');
    g.disc(x + wheel, -5, 2, '#867');
  }
}

function lamp(g: Grid, x: number): void {
  g.rect(x, -92, 2, 92, '#435');
  g.rect(x, -93, 16, 2, '#435');
  g.rect(x + 9, -91, 8, 2, '#fec');
  g.poly([[x + 9, -89], [x + 17, -89], [x + 34, 0], [x - 8, 0]], '#fd82');
}

export const depot: Theme = {
  sky: ['#325', '#436', '#637', '#947', '#c67', '#e86', '#fb6', '#fd9'],
  blocks: { metal: '#779', metalLight: '#ccc', metalDark: '#546' },
  layers: [
    layer(0.03, 640, 280, (g) => {
      bank(g, -194, 54, 2, '#536', '#436');
      bank(g, -92, 34, 5, '#d76', '#b57');
      g.disc(210, -74, 27, '#fec');
      g.disc(210, -74, 23, '#fed');
      for (const [x, y, w] of [[40, -118, 90], [150, -96, 130], [330, -132, 110], [470, -104, 120], [250, -160, 80], [560, -168, 70]]) {
        g.rect(x, y, w, 3, '#e86');
        g.rect(x + 14, y - 3, w - 34, 3, '#e773');
        g.rect(x + 10, y + 3, w - 18, 2, '#fa7');
      }
      cloud(g, 400, -190, 10, '#b67', '#847');
    }, { drift: 1.2 }),
    layer(0.12, 420, 120, (g) => {
      const far = '#957';
      every(g, 38, (x, index) => g.rect(x, -48 - ((index * 13) % 37), 34, 90, far));
      g.rects(far, [70, -104, 7, 60], [84, -98, 7, 60], [300, -96, 3, 50], [318, -96, 3, 50], [292, -112, 38, 18]);
      g.poly([[292, -112], [311, -122], [330, -112]], far);
    }),
    layer(0.3, 520, 120, (g) => {
      warehouse(g, 10, 240, 88, '#757', '#646');
      warehouse(g, 286, 196, 72, '#746', '#535');
      g.rects('#857', [60, -98, 24, 8], [150, -100, 16, 10]);
      g.stamp(104, -78, 'kkk.k.k.k.k/..k.k.k.k.k/kkk.kkk.kkk/k.....k.k.k/kkk...k.k.k', { k: WINDOW }, 2);
    }),
    layer(0.58, 560, 100, (g) => {
      truck(g, 20, '#b67', '#746');
      lamp(g, 160);
      for (let stack = 0; stack < 3; stack += 1) {
        for (let row = 0; row < 3 - stack; row += 1) {
          g.rect(200 + stack * 20 + row * 2, -13 - row * 13, 18, 12, '#966');
          g.rects('#c97', [200 + stack * 20 + row * 2, -13 - row * 13, 18, 2]);
        }
      }
      truck(g, 300, '#868', '#548');
      lamp(g, 440);
      // A forklift taking a break.
      g.rects('#c85', [478, -20, 26, 14]);
      g.rects('#646', [480, -40, 2, 20], [500, -40, 2, 20], [478, -42, 26, 3], [508, -46, 3, 44], [508, -5, 16, 2]);
      g.disc(484, -4, 4, '#324');
      g.disc(500, -4, 4, '#324');
      g.rects('#966', [512, -17, 12, 12]);
    }),
  ],
  ground: [[200, '#4c3f5a'], [22, '#324'], [21, '#4c3f5a'], [15, '#324'], [13, '#75647d'], [2, '#b9a']],
  floor: (g, random) => {
    every(g, 64, (x) => g.rect(x, 2, 1, 11, '#546'));
    // Edge of the dock.
    every(g, 16, (x) => g.poly([[x, 21], [x + 6, 15], [x + 14, 15], [x + 8, 21]], '#d94'));
    scatter(g, random, 90, 24, 100, ['#546', '#435'], 5);
  },
  front: (g) => {
    const dark = '#223';
    every(g, 160, (x) => {
      g.poly([[x + 20, 26], [x + 28, -12], [x + 34, -12], [x + 42, 26]], dark);
      g.rect(x + 25, -2, 12, 4, '#853');
      g.rects(dark, [x + 78, 0, 60, 26], [x + 84, -9, 34, 10]);
    });
  },
};
