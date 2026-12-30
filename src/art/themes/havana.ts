import type { Random } from '../../engine/random';
import type { Grid } from '../grid';
import { bank, cloud, every, scatter, layer, type Theme } from './kit';

const SEA = ['#378', '#69a', '#fd9'] as const;

/** A tired and beautiful colonial façade: arcade, balconies and shutters. */
function facade(g: Grid, x: number, wide: number, floors: number, [wall, shade, trim]: readonly string[], random: Random): void {
  const tall = 34 + floors * 27;
  g.rect(x, -tall, wide, tall, wall);
  g.rect(x + wide - 5, -tall, 5, tall, shade);
  g.rects(trim, [x - 2, -tall - 3, wide + 4, 4], [x, -34, wide, 2]);
  const bays = Math.floor(wide / 17);
  const gap = wide / bays;
  for (let bay = 0; bay < bays; bay += 1) {
    const at = Math.round(x + bay * gap + gap / 2);
    g.rect(at - 5, -24, 11, 24, '#535');
    g.disc(at, -24, 5, '#535');
    for (let floor = 0; floor < floors; floor += 1) {
      const y = -tall + 9 + floor * 27;
      const lit = random() < 0.3;
      g.rect(at - 5, y - 1, 11, 17, trim);
      g.rect(at - 3, y, 7, 15, lit ? '#fd9' : '#646');
      g.rects(shade, [at - 5, y, 2, 15], [at + 4, y, 2, 15]);
      g.rect(at - 7, y + 15, 15, 2, trim);
      for (let rail = -6; rail <= 6; rail += 3) g.rect(at + rail, y + 10, 1, 5, '#546');
      g.rect(at - 7, y + 10, 15, 1, '#546');
    }
  }
}

function classicCar(g: Grid, x: number, body: string, light: string): void {
  g.poly([[x + 16, -16], [x + 22, -25], [x + 43, -25], [x + 50, -16]], light);
  g.rects('#546', [x + 23, -23, 9, 7], [x + 34, -23, 9, 7]);
  g.rect(x + 1, -17, 66, 9, body);
  g.rects(body, [x, -14, 69, 6], [x, -20, 7, 5]);
  g.rects(light, [x + 2, -13, 62, 1]);
  g.rects('#edc', [x - 1, -8, 71, 2], [x + 65, -14, 4, 4]);
  for (const wheel of [14, 54]) {
    g.disc(x + wheel, -5, 5, '#324');
    g.disc(x + wheel, -5, 3, '#edc');
    g.disc(x + wheel, -5, 1, '#868');
  }
}

function palm(g: Grid, x: number, height: number): void {
  const trunk = '#745';
  for (let y = 0; y < height; y += 1) g.rect(x + Math.sin((y / height) * 1.6) * 7, -y, 4, 1, y % 5 ? trunk : '#966');
  const top = x + 9;
  for (const [dx, dy, bend] of [[-26, 6, -8], [-20, -10, -8], [-8, -16, -4], [12, -15, -3], [24, -8, -8], [28, 8, -9]]) {
    g.line(top, -height, top + dx * 0.55, -height + dy * 0.6 + bend, '#474', 3);
    g.line(top + dx * 0.55, -height + dy * 0.6 + bend, top + dx, -height + dy + 6, '#364', 3);
  }
  g.disc(top, -height + 2, 3, '#864');
}

const STAR = '..w../..w../wwwww/.www./.w.w.';

/** Five stripes, a red triangle at the hoist and one white star. */
function cubanFlag(g: Grid, frame: number): void {
  const [w, h] = [45, 25];
  const flat = Array.from({ length: h }, (_, y) => {
    const point = Math.round(21 * (1 - Math.abs(y - 12) / 12.5));
    return Array.from({ length: w }, (_, x) => (x < point ? '#c11' : Math.floor(y / 5) % 2 ? '#fff' : '#139'));
  });
  STAR.split('/').forEach((row, y) => [...row].forEach((cell, x) => cell === 'w' && (flat[y + 10][x + 4] = '#fff')));
  for (let x = 0; x < w; x += 1) {
    const phase = (x / 22 - frame / 8) * Math.PI * 2;
    const shift = Math.round(Math.sin(phase) * 2.4 * (x / w));
    for (let y = 0; y < h; y += 1) g.dot(x, y + shift, flat[y][x]);
    if (Math.cos(phase) < -0.4) g.rect(x, shift, 1, h, '#0003');
  }
}

export const havana: Theme = {
  sky: ['#436', '#637', '#947', '#b57', '#f66', '#f75', '#fa5', '#fd8'],
  blocks: { metal: '#689', metalLight: '#acc', metalDark: '#365' },
  layers: [
    layer(0.02, 640, 280, (g) => {
      bank(g, -190, 70, 6, '#537', '#536');
      bank(g, -52, 38, 2, '#f96', '#e77');
      g.disc(236, -62, 38, '#fc76');
      g.disc(236, -62, 30, '#fea');
      g.disc(236, -62, 26, '#ffd');
      cloud(g, 90, -146, 13, '#f97', '#d67');
      cloud(g, 402, -166, 15, '#f88', '#b47');
      cloud(g, 560, -128, 11, '#fa7', '#d67');
      for (const [x, y, w] of [[150, -112, 90], [300, -124, 120], [470, -98, 110], [20, -100, 70]]) g.rects('#ec8', [x, y, w, 2], [x + 16, y + 2, w - 40, 1]);
      g.rect(0, -42, g.width, 42, SEA[0]);
      g.rect(0, -42, g.width, 1, '#fc9');
      for (let row = 0; row < 14; row += 1) {
        const half = 30 - Math.abs(row - 2) * 1.2;
        g.rect(236 - half + (row % 3) * 5, -40 + row * 3, half * 2 - (row % 4) * 7, 1, '#fd9');
      }
      every(g, 37, (x, index) => g.rects(SEA[1], [x, -34 + (index % 4) * 7, 16, 1], [x + 12, -30 + (index % 3) * 9, 9, 1]));
    }),
    layer(0.09, 700, 130, (g) => {
      // El Morro, with its lighthouse.
      g.poly([[380, -30], [400, -52], [452, -58], [512, -56], [548, -42], [572, -30]], '#746');
      g.rects('#857', [404, -62, 118, 10], [440, -68, 52, 14]);
      g.poly([[461, -66], [464, -108], [474, -108], [477, -66]], '#eca');
      g.poly([[470, -66], [470, -108], [474, -108], [477, -66]], '#c99');
      g.rects('#746', [462, -111, 14, 3], [465, -119, 8, 8]);
      g.rects('#fec', [466, -117, 6, 5]);
      g.rect(380, -31, 196, 2, '#536');
    }),
    layer(0.36, 760, 170, (g, random) => {
      const tones = [
        ['#d87', '#b67', '#fdb'],
        ['#eb7', '#c85', '#fdb'],
        ['#8ba', '#689', '#dcd'],
        ['#d9a', '#a79', '#dcd'],
        ['#9ad', '#779', '#dcd'],
        ['#ea6', '#b76', '#fdb'],
      ];
      const row: [number, number, number][] = [[6, 52, 3], [60, 36, 2], [98, 54, 4], [154, 38, 3], [330, 54, 3], [386, 37, 4], [425, 54, 2], [481, 52, 3], [535, 36, 2], [704, 50, 3]];
      row.forEach(([x, wide, floors], index) => facade(g, x, wide, floors, tones[index % tones.length], random));
    }),
    layer(0.6, 640, 170, (g) => {
      // The avenue between the houses and the seawall.
      g.rect(0, -17, g.width, 17, '#757');
      g.rect(0, -17, g.width, 2, '#b88');
      every(g, 40, (x) => g.rect(x, -10, 18, 1, '#a78'));
      classicCar(g, 30, '#c67', '#ea8');
      palm(g, 128, 104);
      classicCar(g, 330, '#599', '#bcc');
      palm(g, 436, 92);
      classicCar(g, 520, '#b84', '#ec9');
      g.rect(226, -140, 2, 140, '#868');
      g.disc(226, -141, 2, '#fd8');
      for (const x of [290, 612]) {
        g.rects('#546', [x, -78, 2, 78], [x - 7, -80, 16, 2]);
        g.disc(x - 6, -84, 3, '#fec');
        g.disc(x + 7, -84, 3, '#fec');
      }
    }, { actors: [{ x: 228, y: -136, frames: 8, pace: 9, size: [48, 34, 0, 4], paint: cubanFlag }] }),
  ],
  ground: [[200, '#a77'], [16, '#755'], [14, '#db9'], [2, '#fdb']],
  floor: (g, random) => {
    // The seawall itself, worn by the salt.
    every(g, 43, (x, index) => g.rects('#8663', [x, 2, 1, 12], [x + (index % 2) * 20, 16, 1, 30], [x + 12, 46, 1, 34]));
    g.rects('#766', [0, 46, g.width, 1], [0, 80, g.width, 1]);
    scatter(g, random, 90, 3, 14, ['#c97', '#eca'], 4);
    scatter(g, random, 120, 18, 100, ['#b87', '#966', '#867'], 6);
  },
  front: (g) => {
    const dark = '#435';
    every(g, 80, (x, index) => {
      g.ellipse(x + 26, 18, 26, 13 + (index % 2) * 5, dark);
      g.ellipse(x + 60, 22, 18, 11, '#544');
      g.rects('#646', [x + 14, 8 - (index % 2) * 5, 13, 2], [x + 52, 13, 9, 1]);
    });
  },
};
