import type { Random } from '../../engine/random';
import type { Grid } from '../grid';
import { BOX, bank, every, pick, scatter, type Actor, layer, type Theme } from './kit';

const LIGHTS = ['#fd7', '#fb6', '#fea', '#8ce'];

function tower(g: Grid, x: number, wide: number, tall: number, body: string, edge: string, random: Random, lit: number): void {
  g.rect(x, -tall, wide, tall, body);
  g.rects(edge, [x, -tall, wide, 1], [x, -tall, 1, tall]);
  for (let y = -tall + 6; y < -8; y += 7) {
    for (let at = x + 4; at < x + wide - 4; at += 6) {
      if (random() < lit) g.rect(at, y, 3, 4, pick(random, LIGHTS));
      else g.rect(at, y, 3, 4, edge);
    }
  }
}

function waterTank(g: Grid, x: number, y: number): void {
  g.rects('#325', [x - 9, y - 12, 2, 12], [x + 8, y - 12, 2, 12], [x - 1, y - 12, 2, 12]);
  g.rect(x - 11, y - 34, 23, 23, '#436');
  for (let line = x - 8; line < x + 11; line += 5) g.rect(line, y - 34, 1, 23, '#335');
  g.poly([[x - 13, y - 34], [x, y - 44], [x + 14, y - 34]], '#335');
}

/** Slow and gentle: one light that breathes, never a flash. */
const beacon = (x: number, y: number): Actor => ({
  x,
  y,
  frames: 6,
  pace: 1.5,
  size: [9, 9, 4, 4],
  paint: (g, frame) => {
    g.disc(0, 0, 3, ['#f555', '#f554', '#f552', '#f551', '#f552', '#f554'][frame]);
    g.disc(0, 0, 1, frame === 3 ? '#a44' : '#f66');
  },
});

export const rooftop: Theme = {
  sky: ['#012', '#114', '#225', '#337', '#648'],
  blocks: { metal: '#67a', metalLight: '#abe', metalDark: '#447' },
  layers: [
    layer(0.02, 620, 280, (g, random) => {
      for (let star = 0; star < 190; star += 1) {
        const bright = random() < 0.16;
        const [x, y] = [random() * 616, -95 - random() * 160];
        g.rect(x, y, 1, 1, bright ? '#fff' : '#9ad');
        if (bright) g.rects('#9ad', [x - 1, y, 1, 1], [x + 1, y, 1, 1], [x, y - 1, 1, 1], [x, y + 1, 1, 1]);
      }
      bank(g, -192, 50, 3, '#124', '#114');
      bank(g, -92, 34, 7, '#326', '#226');
      g.disc(170, -138, 21, '#fec2');
      g.disc(170, -138, 16, '#fec');
      g.disc(164, -142, 4, '#eca');
      g.disc(175, -133, 3, '#eca');
    }),
    layer(0.1, 480, 130, (g, random) => {
      every(g, 26, (x) => tower(g, x, 24, 62 + Math.floor(random() * 46), '#337', '#438', random, 0.24));
      g.rects('#337', [122, -128, 2, 40], [330, -122, 2, 30]);
    }),
    layer(0.28, 560, 150, (g, random) => {
      const row: [number, number, number][] = [[8, 58, 92], [72, 40, 66], [120, 66, 112], [194, 48, 78], [250, 60, 98], [318, 44, 70], [370, 72, 118], [450, 46, 84], [504, 50, 64]];
      for (const [x, wide, tall] of row) tower(g, x, wide, tall, '#225', '#326', random, 0.34);
      waterTank(g, 34, -92);
      waterTank(g, 282, -98);
      // Neon signs of the neighbourhood.
      g.rect(126, -103, 54, 21, '#114');
      g.stamp(136, -98, BOX, { k: '#f7a' }, 3, 2);
      g.rects('#f7a6', [126, -103, 54, 1], [126, -83, 54, 1]);
      g.rect(402, -108, 9, 48, '#114');
      g.stamp(404, -104, 'ccccc/c..../c.ccc/c...c/ccccc//c...c/.c.c./..c../..c../..c..//c...c/cc.cc/c.c.c/c...c/c...c', { c: '#6de' });
      g.rects('#225', [406, -140, 2, 24]);
    }, { actors: [beacon(407, -142)] }),
    layer(0.56, 520, 110, (g) => {
      const post = '#448';
      for (const x of [10, 140, 270, 400]) {
        g.rect(x, -84, 3, 84, post);
        for (let step = 0; step < 130; step += 1) {
          const y = -82 + Math.round((1 - ((step - 65) / 65) ** 2) * 17);
          const at = (x + 1 + step) % g.width;
          g.rect(at, y, 1, 1, '#559');
          if (step % 16 === 8) {
            g.disc(at, y + 3, 4, '#fd82');
            g.rect(at - 1, y + 1, 3, 4, '#fd9');
          }
        }
      }
      g.rects('#336', [40, -28, 46, 28], [186, -22, 34, 22]);
      g.rects('#548', [40, -28, 46, 2], [186, -22, 34, 2]);
      g.disc(70, -14, 8, '#225');
      for (const x of [108, 240, 350, 470]) {
        g.rect(x - 6, -10, 13, 10, '#646');
        for (let leaf = -3; leaf <= 3; leaf += 1) g.line(x, -10, x + leaf * 4, -26 + Math.abs(leaf) * 3, '#477', 2);
      }
      g.rects('#448', [300, -36, 3, 36], [334, -36, 3, 36], [294, -34, 50, 2]);
      g.rects('#746', [296, -42, 5, 18], [337, -42, 5, 18]);
      g.rects('#479', [290, -40, 5, 14], [343, -40, 5, 14]);
      g.rect(0, -13, g.width, 13, '#335');
      g.rect(0, -14, g.width, 2, '#559');
    }),
  ],
  ground: [[200, '#2a2650'], [23, '#223'], [22, '#336'], [14, '#223'], [12, '#4d4a80'], [2, '#88c']],
  floor: (g, random) => {
    every(g, 32, (x) => g.rect(x, 2, 1, 10, '#436'));
    for (let row = 0; row < 12; row += 1) {
      const y = 23 + row * 7;
      g.rect(0, y + 6, g.width, 1, '#223');
      every(g, 16, (x) => g.rect(x, y, 1, 6, '#223'), row % 2 ? 8 : 0);
    }
    scatter(g, random, 50, 24, 100, ['#336'], 9);
  },
  front: (g) => {
    const dark = '#112';
    every(g, 160, (x) => {
      g.rects(dark, [x + 8, 2, 50, 24], [x + 16, -8, 12, 12], [x + 100, 8, 44, 18]);
      g.rect(x + 14, -10, 16, 3, dark);
      g.line(x + 120, 8, x + 120, -14, dark, 2);
      g.line(x + 112, -14, x + 128, -14, dark, 2);
    });
  },
};
