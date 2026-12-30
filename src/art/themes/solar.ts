import type { Grid } from '../grid';
import { bank, cloud, every, ridge, scatter, layer, type Theme } from './kit';

const PANEL = '#369';

function pylon(g: Grid, x: number, height: number, color: string): void {
  g.line(x - 9, -30, x - 2, -height, color, 2);
  g.line(x + 9, -30, x + 2, -height, color, 2);
  for (let y = -34; y > -height + 8; y -= 12) {
    const half = 9 * (1 - (-y - 30) / (height - 30)) + 2;
    g.line(x - half, y, x + half - 2, y - 12, color);
    g.line(x + half, y, x - half + 2, y - 12, color);
  }
  for (const [y, half] of [[-height + 6, 15], [-height + 18, 19]]) g.rect(x - half, y, half * 2 + 1, 2, color);
}

function table(g: Grid, x: number): void {
  g.rects('#799', [x + 14, -20, 3, 22], [x + 62, -20, 3, 22]);
  g.poly([[x, -18], [x + 14, -52], [x + 86, -52], [x + 72, -18]], '#dcd');
  g.poly([[x + 2, -19], [x + 15, -50], [x + 84, -50], [x + 71, -19]], PANEL);
  for (let step = 1; step < 6; step += 1) g.line(x + 2 + step * 11.5, -19, x + 15 + step * 11.5, -50, '#68c');
  for (const [dx, y] of [[6.5, -30], [11, -40]]) g.line(x + dx, y, x + dx + 69, y, '#68c');
  g.poly([[x + 22, -21], [x + 34, -49], [x + 44, -49], [x + 32, -21]], '#9ce5');
}

export const solar: Theme = {
  sky: ['#4ad', '#6be', '#8ce', '#ade', '#cef', '#eee'],
  blocks: { metal: '#69a', metalLight: '#cdd', metalDark: '#567' },
  layers: [
    layer(0.04, 520, 280, (g) => {
      bank(g, -198, 62, 3, '#6be', '#5ae');
      bank(g, -72, 40, 1, '#fff', '#dee');
      cloud(g, 70, -128, 15, '#fff', '#dee');
      cloud(g, 205, -156, 10, '#fff', '#dee');
      cloud(g, 318, -116, 18, '#fff', '#dee');
      cloud(g, 452, -148, 12, '#fff', '#dee');
      cloud(g, 150, -200, 9, '#fff', '#dee');
      cloud(g, 390, -204, 11, '#fff', '#dee');
    }, { drift: 2.4 }),
    layer(0.12, 480, 110, (g) => {
      ridge(g, -66, 20, 1, '#acc');
      ridge(g, -50, 14, 4, '#8ba');
    }),
    layer(0.28, 480, 140, (g) => {
      const towers = [60, 220, 380];
      for (const x of towers) pylon(g, x, 126, '#8aa');
      towers.forEach((x) => {
        for (const [dx, y] of [[-15, -119], [15, -119], [-19, -107], [19, -107]]) {
          for (let step = 0; step < 160; step += 1) {
            const sag = Math.round(((step - 80) ** 2 / 6400 - 1) * -9);
            g.rect((x + dx + step) % g.width, y + sag, 1, 1, '#8aa9');
          }
        }
      });
      ridge(g, -38, 9, 2, '#8b6');
      // The solar farm, rows of panels up the hill.
      for (let row = 0; row < 4; row += 1) {
        every(g, 20 - row * 2, (x) => {
          g.poly([[x, -3 - row * 8], [x + 4, -9 - row * 8], [x + 15 - row, -9 - row * 8], [x + 11 - row, -3 - row * 8]], row % 2 ? '#67a' : '#479');
          g.line(x + 4, -9 - row * 8, x + 14 - row, -9 - row * 8, '#acd');
        }, row * 5);
      }
    }),
    layer(0.55, 520, 80, (g) => {
      table(g, 14);
      table(g, 118);
      g.rects('#ded', [232, -44, 36, 44]);
      g.rects('#bcc', [232, -44, 36, 3], [264, -44, 4, 44]);
      g.rects('#8aa', [238, -34, 11, 34], [253, -36, 8, 6]);
      g.stamp(240, -28, '..yy/.yy./yyyy/..yy/.yy.', { y: '#da3' });
      table(g, 300);
      table(g, 404);
      ridge(g, -7, 3, 3, '#6a5');
    }),
  ],
  ground: [[200, '#7a5532'], [9, '#694'], [4, '#8c5'], [1, '#ad7']],
  floor: (g, random) => {
    scatter(g, random, 120, 14, 100, ['#864', '#642'], 5);
    every(g, 9, (x, index) => g.rect(x, 9, 5, 1 + (index % 3), '#694'));
    scatter(g, random, 22, 24, 90, ['#a86', '#b96'], 6);
  },
  front: (g, random) => {
    every(g, 5, (x) => g.line(x, 26, x + random() * 6 - 3, 4 - random() * 13, '#462', 2));
    every(g, 53, (x, index) => {
      g.line(x + 20, 26, x + 21, -4, '#583');
      g.disc(x + 21, -6, 2, index % 2 ? '#fd7' : '#fff');
      g.dot(x + 21, -6, index % 2 ? '#c80' : '#fb2');
    });
  },
};
