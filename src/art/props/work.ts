import type { Grid } from '../grid';
import { envelope, frame, lines, screen, type Prop } from './kit';
import * as C from './palette';

/** Drawings of the projects at the box, Etreew and KODS. Base at y = 0, centred on x = 0. */
export const WORK = {
  workstation: {
    frames: 2,
    paint: (g, f) => {
      g.rects(C.woodDark, [-26, -16, 3, 16], [23, -16, 3, 16]);
      g.rect(-28, -19, 57, 4, C.wood, C.woodLight);
      screen(g, -24, -45, 25, 20);
      screen(g, 3, -41, 21, 16);
      // A program with its indentation, and a cursor that blinks.
      g.rects(C.amber, [-21, -42, 6, 1], [-21, -30, 5, 1]);
      g.rects(C.sky, [-13, -42, 9, 1], [-18, -39, 7, 1], [-18, -33, 10, 1]);
      g.rects(C.lime, [-15, -36, 11, 1], [-9, -39, 5, 1], [6, -38, 12, 1], [6, -35, 8, 1], [6, -32, 10, 1]);
      if (f) g.rect(-14, -31, 2, 2, C.white);
      g.rects(C.steelDark, [-13, -25, 3, 6], [-17, -20, 11, 1], [12, -25, 3, 6], [8, -20, 11, 1]);
      g.rects(C.paper, [-8, -21, 12, 2]);
      g.rects(C.red, [20, -24, 5, 5]);
      g.rect(25, -23, 2, 3, C.red);
    },
  },
  'server-rack': {
    frames: 2,
    paint: (g, f) => {
      g.rect(-24, -50, 26, 50, C.night);
      g.rects(C.steelDark, [-24, -50, 26, 2], [-24, -50, 2, 50], [0, -50, 2, 50]);
      for (let row = 0; row < 7; row += 1) {
        const y = -46 + row * 6;
        g.rect(-21, y, 20, 5, C.steelDark, C.steel);
        g.rects((row + f) % 3 ? C.lime : C.amber, [-19, y + 2, 2, 1], [-15, y + 2, 2, 1]);
        g.rect(-9, y + 2, 6, 1, C.night);
      }
      const drum = (x: number, y: number, color: string, light: string) => {
        g.rect(x - 8, y - 6, 17, 7, color);
        g.ellipse(x, y + 1, 8, 2, color);
        g.ellipse(x, y - 6, 8, 2, light);
      };
      drum(16, -3, C.blueDark, C.blue);
      drum(16, -13, C.blueDark, C.blue);
      drum(16, -23, C.blueDark, C.sky);
    },
  },
  'cloud-sled': {
    paint: (g) => {
      g.rects(C.steelDark, [-28, -4, 56, 3], [-20, -30, 3, 27], [17, -30, 3, 27]);
      g.rects(C.steel, [-28, -4, 56, 1], [-20, -30, 1, 27], [17, -30, 1, 27]);
      g.rects(C.night, [-30, -2, 8, 2], [22, -2, 8, 2]);
      g.rects(C.amber, [-12, -10, 24, 3], [-10, -14, 20, 3]);
      g.rects(C.red, [-12, -7, 24, 3]);
      // The load is a cloud, and it weighs.
      g.disc(-12, -33, 8, C.white);
      g.disc(0, -40, 11, C.white);
      g.disc(13, -34, 8, C.white);
      g.rect(-20, -32, 41, 8, C.white);
      g.rects(C.skyPale, [-19, -26, 39, 2], [-14, -28, 28, 1]);
      g.poly([[0, -45], [8, -37], [3, -37], [3, -30], [-3, -30], [-3, -37], [-8, -37]], C.blue);
    },
  },
  'solar-array': {
    paint: (g) => {
      g.rects(C.steelDark, [-18, -14, 3, 14], [10, -14, 3, 14]);
      g.poly([[-28, -14], [-18, -42], [24, -42], [14, -14]], C.paper);
      g.poly([[-26, -15], [-17, -40], [22, -40], [13, -15]], C.blueDark);
      for (let step = 1; step < 4; step += 1) g.line(-26 + step * 9.8, -15, -17 + step * 9.8, -40, C.blue);
      g.line(-23, -23, 16, -23, C.blue);
      g.line(-20, -32, 19, -32, C.blue);
      g.poly([[-13, -17], [-5, -39], [1, -39], [-7, -17]], '#7bf6');
      g.rect(17, -22, 12, 22, C.paper);
      g.rects(C.lime, [19, -7, 8, 5], [19, -13, 8, 5]);
      g.rect(20, -24, 6, 2, C.steel);
      g.stamp(21, -21, '..kk/.kk./kkkk/..kk/.kk.', { k: C.amber });
    },
  },
  'migration-ship': {
    paint: (g) => {
      const colors = [C.red, C.amber, C.lime, C.sky, C.blue, C.orange];
      colors.forEach((color, index) => {
        const x = -14 + (index % 3) * 11;
        const y = index < 3 ? -20 : -29;
        g.rect(x, y, 10, 8, color);
        g.rects('#0003', [x + 2, y + 1, 1, 6], [x + 5, y + 1, 1, 6], [x + 8, y + 1, 1, 6]);
      });
      g.rects(C.white, [-26, -31, 10, 20]);
      g.rects(C.navy, [-24, -28, 3, 3], [-20, -28, 3, 3]);
      g.rects(C.red, [-24, -38, 5, 7]);
      g.poly([[-29, -12], [28, -12], [20, 0], [-23, 0]], C.navy);
      g.rect(-28, -12, 55, 2, C.white);
      g.rects(C.sky, [-30, -2, 8, 2], [-18, -1, 10, 1], [14, -2, 10, 2], [24, -1, 6, 1]);
    },
  },
  'browser-wall': {
    paint: (g) => {
      g.rects(C.steelDark, [-19, -10, 3, 10], [16, -10, 3, 10], [-1, -34, 3, 34]);
      const site = (x: number, y: number, color: string) => {
        frame(g, x, y, 27, 21, C.steelDark, C.paper);
        g.rect(x + 1, y + 1, 25, 4, C.steel);
        [C.red, C.amber, C.lime].forEach((light, index) => g.rect(x + 2 + index * 3, y + 2, 2, 2, light));
        g.rect(x + 3, y + 7, 21, 6, color);
        lines(g, x + 3, y + 15, 13, 2, C.steel);
        g.rect(x + 19, y + 15, 5, 3, color);
      };
      site(-13, -52, C.lime);
      site(-29, -29, C.amber);
      site(2, -29, C.blue);
    },
  },
  'document-press': {
    frames: 2,
    paint: (g, f) => {
      g.rects(C.steelDark, [-26, -4, 52, 4], [-24, -44, 5, 40], [19, -44, 5, 40]);
      g.rects(C.steel, [-24, -44, 2, 40], [19, -44, 2, 40]);
      g.rect(-26, -50, 52, 9, C.red, C.redLight, 2);
      const y = f ? -30 : -27;
      g.rect(-3, -41, 6, 41 + y, C.steel);
      g.rect(-15, y, 30, 7, C.steelDark, C.steel, 2);
      g.poly([[-13, -5], [-9, -18], [14, -18], [10, -5]], C.paper);
      lines(g, -7, -15, 12, 3, C.steel);
      // The seal: the document is valid.
      g.disc(6, -9, 3, C.lime);
      g.stamp(4, -10, '...w/w.w./.w..', { w: C.white });
    },
  },
  'mail-sorter': {
    paint: (g) => {
      g.poly([[-9, -50], [9, -50], [5, -38], [-5, -38]], C.steel);
      g.rects(C.steelDark, [-3, -38, 6, 6]);
      g.rect(-24, -32, 48, 5, C.steelDark, C.steel);
      const bins: [number, string][] = [[-26, C.red], [-8, C.amber], [10, C.lime]];
      for (const [x, color] of bins) {
        g.rect(x + 6, -27, 4, 6, C.steelDark);
        envelope(g, x + 2, -19, C.steel);
        g.rect(x, -13, 16, 13, color);
        g.rects('#0003', [x, -3, 16, 3], [x + 13, -13, 3, 13]);
        g.rect(x + 4, -9, 8, 3, C.paper);
      }
      envelope(g, -5, -58, C.steel);
    },
  },
  'ml-scale': {
    paint: (g) => {
      g.rects(C.steelDark, [-10, -3, 20, 3], [-2, -42, 4, 39]);
      g.line(-24, -34, 24, -42, C.steel, 3);
      g.disc(0, -39, 3, C.amber);
      g.line(-23, -33, -23, -20, C.steelDark);
      g.line(23, -41, 23, -28, C.steelDark);
      g.poly([[-32, -20], [-14, -20], [-17, -15], [-29, -15]], C.steel);
      g.poly([[14, -28], [32, -28], [29, -23], [17, -23]], C.steel);
      // A truck against its price.
      g.rects(C.red, [-31, -28, 11, 7]);
      g.rects(C.white, [-20, -26, 5, 5]);
      for (let coin = 0; coin < 4; coin += 1) g.rects(coin % 2 ? C.gold : C.amber, [18, -31 - coin * 2, 10, 2]);
      frame(g, -11, -26, 22, 15, C.steelDark, C.night);
      g.line(-8, -15, -3, -19, C.lime);
      g.line(-3, -19, 2, -17, C.lime);
      g.line(2, -17, 8, -23, C.lime);
    },
  },
  'report-tower': {
    paint: (g) => {
      for (let sheet = 0; sheet < 6; sheet += 1) {
        const x = -25 + (sheet % 2) * 2;
        g.rect(x, -4 - sheet * 4, 24, 4, sheet % 2 ? C.paper : C.white);
        g.rect(x, -1 - sheet * 4, 24, 1, C.steel);
      }
      g.rects(C.steelDark, [12, -20, 3, 20], [4, -2, 19, 2]);
      frame(g, -4, -52, 34, 33, C.steelDark, C.white);
      const bars = [6, 11, 9, 17, 22];
      bars.forEach((tall, index) => g.rect(index * 5.5, -23 - tall, 4, tall, [C.sky, C.blue, C.lime, C.amber, C.red][index]));
      g.rect(-1, -23, 28, 1, C.steelDark);
    },
  },
  'release-crane': {
    frames: 2,
    paint: (g, f) => {
      g.rects(C.steelDark, [-28, -3, 18, 3]);
      g.rects(C.amber, [-22, -52, 6, 49]);
      for (let y = -48; y < -4; y += 7) g.line(-22, y, -17, y + 5, C.gold);
      g.rects(C.amber, [-28, -54, 54, 5]);
      for (let x = -14; x < 24; x += 6) g.line(x, -54, x + 4, -50, C.gold);
      g.rect(-28, -49, 8, 6, C.steelDark);
      const drop = f ? 2 : 0;
      g.rect(14, -49, 1, 10 + drop, C.night);
      cube(g, 9, -39 + drop, C.lime);
      cube(g, -6, -10, C.sky);
      cube(g, 6, -10, C.red);
      cube(g, 18, -10, C.blue);
      cube(g, 0, -20, C.orange);
      cube(g, 12, -20, C.paper);
    },
  },
} as const satisfies Record<string, Prop>;

function cube(g: Grid, x: number, y: number, color: string): void {
  g.rect(x, y, 11, 10, color);
  g.rects('#fff6', [x, y, 11, 1], [x, y, 1, 10]);
  g.rects('#0003', [x + 3, y + 3, 1, 5], [x + 6, y + 3, 1, 5], [x + 9, y + 1, 2, 9]);
}
