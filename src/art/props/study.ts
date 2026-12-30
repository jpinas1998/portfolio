import { card, envelope, lines, screen, type Prop } from './kit';
import * as C from './palette';

/** Drawings of the projects at ITMX and Havana, the studies and the generic crate. */
export const STUDY = {
  'carbon-meter': {
    paint: (g) => {
      g.rects(C.steelDark, [-3, -12, 6, 12], [-14, -3, 28, 3]);
      g.disc(0, -31, 21, C.steelDark);
      g.disc(0, -31, 19, C.white);
      for (let step = 0; step < 145; step += 1) {
        const at = ((step - 162) * Math.PI) / 180;
        const color = [C.lime, C.lime, C.lime, C.amber, C.red][Math.floor(step / 30)];
        if (step % 30 < 25) g.line(Math.cos(at) * 13, -29 + Math.sin(at) * 13, Math.cos(at) * 16, -29 + Math.sin(at) * 16, color, 2);
      }
      // The needle leans to the green side.
      g.line(0, -28, -9, -36, C.night, 2);
      g.disc(0, -28, 2, C.night);
      g.poly([[-6, -17], [0, -23], [7, -23], [6, -17], [0, -14]], C.green);
      g.line(-6, -14, 4, -21, C.lime);
    },
  },
  'automation-arm': {
    frames: 2,
    paint: (g, f) => {
      const lift = f * 2;
      g.rect(-26, -8, 24, 8, C.steelDark, C.steel, 2);
      g.line(-14, -10, -20, -32, C.orange, 7);
      g.line(-20, -32, 6, -46 - lift, C.orange, 6);
      g.line(6, -46 - lift, 14, -34 - lift, C.steel, 4);
      g.disc(-14, -10, 4, C.night);
      g.disc(-20, -32, 4, C.night);
      g.disc(6, -46 - lift, 3, C.night);
      g.rects(C.steelDark, [9, -34 - lift, 12, 2], [9, -34 - lift, 2, 6], [19, -34 - lift, 2, 6]);
      card(g, 8, -31 - lift, C.sky);
      g.rects(C.wood, [2, -6, 26, 6]);
      card(g, 8, -16, C.lime);
    },
  },
  'package-shelf': {
    paint: (g) => {
      g.rects(C.woodDark, [-27, -52, 3, 52], [24, -52, 3, 52]);
      for (const y of [-52, -36, -19, -3]) g.rects(C.wood, [-27, y, 54, 3]);
      for (const x of [-21, -5, 11]) envelope(g, x, -43, C.red);
      for (const x of [-21, -5]) envelope(g, x, -26, C.blue);
      // The shared one, in the middle of everything.
      g.rect(9, -31, 14, 12, C.amber);
      g.stamp(12, -29, '.kkkk./k..k.k/k.kk.k/k.kkk./.kk...', { k: C.night });
      g.rects(C.orange, [-22, -14, 20, 11]);
      g.rects(C.paper, [-14, -14, 4, 11]);
      g.rects(C.lime, [3, -12, 18, 9]);
      g.rects(C.paper, [10, -12, 4, 9]);
    },
  },
  blackboard: {
    paint: (g) => {
      g.line(-18, 0, -12, -20, C.woodDark, 3);
      g.line(18, 0, 12, -20, C.woodDark, 3);
      g.rect(-29, -52, 58, 37, C.wood);
      g.rect(-26, -49, 52, 31, '#254');
      g.rects(C.woodLight, [-29, -52, 58, 1], [-10, -16, 14, 2]);
      const chalk = '#eee';
      g.stamp(-23, -46, '...kk/..k../..k../..k../..k../..k../..k../..k../..k../kk...', { k: chalk });
      g.stamp(-16, -42, 'k..k/.kk./.kk./k..k', { k: chalk });
      g.stamp(-11, -45, 'kk./..k/.k./kkk', { k: chalk });
      g.stamp(-6, -42, '..k./.kkk/k..k/.kkk', { k: chalk });
      g.rects(chalk, [3, -45, 1, 24], [3, -22, 21, 1]);
      let previous = -24;
      for (let x = 0; x < 20; x += 1) {
        const y = -24 - Math.round(17 * Math.exp(-((x - 10) ** 2) / 22));
        g.line(4 + x, previous, 4 + x, y, C.amber);
        previous = y;
      }
      lines(g, -23, -31, 18, 3, '#9cb');
    },
  },
  'pcr-lab': {
    paint: (g) => {
      g.rects(C.steelDark, [-27, -14, 3, 14], [24, -14, 3, 14]);
      g.rect(-29, -17, 58, 4, C.white);
      g.rect(-29, -14, 58, 1, C.steel);
      g.rect(-27, -34, 23, 17, C.paper);
      g.rects(C.steel, [-27, -34, 23, 3], [-27, -19, 23, 2]);
      screen(g, -24, -29, 12, 8);
      g.rects(C.lime, [-22, -25, 2, 2], [-20, -27, 2, 4], [-18, -26, 2, 3], [-16, -28, 2, 5]);
      const tubes = [C.red, C.sky, C.amber, C.lime];
      tubes.forEach((color, index) => {
        g.rect(1 + index * 6, -31, 4, 13, C.skyPale);
        g.rect(1 + index * 6, -25, 4, 7, color);
        g.rect(index * 6, -32, 6, 2, C.steelDark);
      });
      g.rect(-1, -23, 26, 2, C.steelDark);
      for (let y = 0; y < 18; y += 1) {
        const wave = Math.sin(y * 0.55) * 5;
        if (y % 3 === 0) g.line(12 - wave, -54 + y, 12 + wave, -54 + y, C.steel);
        g.rect(11 + wave, -54 + y, 2, 1, C.red);
        g.rect(11 - wave, -54 + y, 2, 1, C.blue);
      }
    },
  },
  'queue-gate': {
    paint: (g) => {
      g.rects(C.steelDark, [-28, -2, 57, 2], [16, -42, 3, 40]);
      screen(g, 6, -53, 24, 16);
      g.stamp(10, -49, '.k..kkk.kkk/kk....k.k../.k..kkk.kkk/.k..k.....k/kkk.kkk.kkk', { k: C.amber });
      g.rects(C.red, [2, -24, 14, 3]);
      const people: [number, string, string][] = [[-24, C.sky, '#ea8'], [-14, C.amber, '#853'], [-4, C.lime, '#da6']];
      for (const [x, shirt, skin] of people) {
        g.rects(C.night, [x - 2, -8, 2, 6], [x + 1, -8, 2, 6]);
        g.rect(x - 3, -18, 7, 10, shirt);
        g.disc(x, -22, 3, skin);
        g.rects(C.night, [x - 3, -26, 7, 2]);
        g.rects(C.white, [x - 1, -22, 5, 2]);
      }
    },
  },
  diploma: {
    paint: (g) => {
      g.rects(C.woodDark, [-20, -8, 3, 8], [17, -8, 3, 8]);
      g.rect(-28, -44, 56, 37, C.gold, C.amber, 2);
      g.rect(-24, -40, 48, 29, C.paper);
      lines(g, -14, -31, 28, 3, C.steelDark);
      g.rect(-10, -36, 20, 2, C.navy);
      g.disc(15, -18, 4, C.red);
      g.rects(C.red, [12, -15, 2, 5], [16, -15, 2, 5]);
      // Mortarboard on the frame.
      g.poly([[-16, -52], [0, -58], [16, -52], [0, -46]], C.night);
      g.rect(-8, -50, 17, 6, C.night);
      g.line(0, -52, 13, -50, C.amber);
      g.rect(12, -50, 2, 7, C.amber);
    },
  },
  certificate: {
    paint: (g) => {
      g.rects(C.steelDark, [-2, -16, 4, 16], [-12, -3, 24, 3]);
      g.poly([[-14, -20], [-4, -20], [-8, -4], [-12, -9], [-17, -7]], C.blue);
      g.poly([[4, -20], [14, -20], [17, -7], [12, -9], [8, -4]], C.blue);
      for (let ray = 0; ray < 12; ray += 1) {
        const angle = (ray * Math.PI) / 6;
        g.disc(Math.cos(angle) * 17, -34 + Math.sin(angle) * 17, 4, C.gold);
      }
      g.disc(0, -34, 17, C.amber);
      g.disc(0, -34, 13, C.night);
      // Columns: the database it is about stores by columns.
      g.rects(C.amber, [-8, -41, 3, 14], [-4, -41, 3, 14], [0, -41, 3, 14], [4, -36, 3, 4]);
    },
  },
  podium: {
    paint: (g) => {
      g.rect(-29, -17, 20, 17, C.steel);
      g.rect(-10, -27, 20, 27, C.amber);
      g.rect(9, -12, 20, 12, C.orange);
      g.rects('#fff6', [-29, -17, 20, 2], [-10, -27, 20, 2], [9, -12, 20, 2]);
      g.stamp(-21, -11, 'kkk/..k/kkk/k../kkk', { k: C.night });
      g.stamp(-2, -19, '.kk./kkk./.kk./.kk./.kk./kkkk', { k: C.night });
      g.stamp(17, -8, 'kkk/..k/.kk/..k/kkk', { k: C.night });
      g.poly([[-7, -50], [8, -50], [5, -38], [-4, -38]], C.gold);
      g.poly([[-7, -50], [2, -50], [1, -38], [-4, -38]], '#fc4');
      g.rects(C.gold, [-10, -48, 3, 6], [8, -48, 3, 6], [-1, -38, 3, 6], [-5, -32, 11, 5]);
      g.stamp(-3, -47, '..w../wwwww/.www./.w.w.', { w: C.white });
    },
  },
  /** For a station without a drawing of its own. */
  crate: {
    paint: (g) => {
      g.rect(-22, -34, 44, 34, C.wood);
      g.rects(C.woodLight, [-22, -34, 44, 2]);
      for (let y = -26; y < 0; y += 9) g.rect(-22, y, 44, 1, C.woodDark);
      g.line(-18, -3, 17, -31, C.woodDark, 5);
      g.line(-18, -4, 17, -32, C.wood, 3);
      g.rects(C.woodDark, [-22, -34, 4, 34], [18, -34, 4, 34], [-22, -3, 44, 3]);
      g.disc(0, -17, 8, C.amber);
      g.disc(0, -17, 4, C.night);
      g.disc(0, -17, 2, C.amber);
    },
  },
} as const satisfies Record<string, Prop>;
