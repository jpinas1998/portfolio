import { bank, every, pine, ridge, scatter, type Actor, layer, type Theme } from './kit';

function rotor(x: number, y: number, blade: number, pace: number, color: string): Actor {
  const size = blade * 2 + 4;
  return {
    x,
    y,
    frames: 16,
    pace,
    size: [size, size, blade + 2, blade + 2],
    paint: (g, frame) => {
      for (let arm = 0; arm < 3; arm += 1) {
        const angle = ((arm / 3 + frame / 48) * Math.PI * 2) - Math.PI / 2;
        const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
        g.line(0, 0, dx * blade, dy * blade, color, blade > 26 ? 2 : 1);
        g.line(0, 0, dx * blade * 0.5 - dy, dy * blade * 0.5 + dx, color, blade > 26 ? 3 : 2);
      }
      g.disc(0, 0, 2, '#fff');
    },
  };
}

export const forest: Theme = {
  sky: ['#479', '#69a', '#8aa', '#abb', '#bca', '#eca', '#fec'],
  blocks: { metal: '#788', metalLight: '#bcc', metalDark: '#455' },
  layers: [
    layer(0.05, 480, 280, (g) => {
      bank(g, -196, 44, 4, '#689', '#58a');
      bank(g, -112, 30, 2, '#ddc', '#bcc');
      g.disc(330, -96, 17, '#ffd');
      ridge(g, -92, 26, 2, '#bcc', 1.1);
      ridge(g, -70, 18, 5, '#abb', 0.7);
      for (const y of [-60, -52]) g.dither(0, y, g.width, 4, '#edc');
      for (const [x, y, w] of [[30, -138, 80], [170, -160, 100], [380, -146, 90], [260, -128, 60]]) {
        g.rect(x, y, w, 2, '#fdc');
        g.rect(x + 12, y + 2, w - 30, 2, '#eca');
      }
    }),
    layer(0.16, 440, 180, (g) => {
      for (const [x, top, thick] of [[70, -138, 4], [205, -112, 3], [330, -146, 4]]) {
        g.poly([[x - thick / 2, top], [x + thick / 2, top], [x + thick, 0], [x - thick, 0]], '#eee');
        g.poly([[x, top], [x + thick / 2, top], [x + thick, 0], [x + 1, 0]], '#ccc');
        g.rect(x - 3, top - 3, 9, 5, '#ffe');
      }
      ridge(g, -46, 14, 3, '#7a9');
      ridge(g, -34, 8, 1, '#799');
    }, { actors: [rotor(70, -141, 34, 11, '#ffe'), rotor(205, -115, 25, 14, '#eee'), rotor(330, -149, 36, 9, '#ffe')] }),
    layer(0.32, 420, 110, (g, random) => {
      every(g, 13, (x) => pine(g, x + random() * 6, 50 + random() * 32, '#588'));
      for (let row = 0; row < 16; row += 1) if (row % 2 || row < 7) g.dither(0, -row, g.width, 1, '#acc');
    }),
    layer(0.58, 560, 190, (g, random) => {
      for (const [x, tall] of [[24, 118], [62, 84], [148, 134], [186, 72], [262, 104], [338, 146], [372, 90], [452, 112], [506, 78]]) {
        pine(g, x, tall, '#365', '#477');
      }
      every(g, 22, (x) => {
        const y = -3 - random() * 5;
        g.disc(x + random() * 12, y, 7, '#254');
        g.disc(x + 6 + random() * 9, y + 2, 5, '#376');
      });
      for (const x of [108, 300, 420]) {
        g.rects('#fdb', [x + 3, -5, 2, 5], [x + 11, -3, 2, 3]);
        g.rects('#b54', [x, -8, 8, 3], [x + 1, -9, 6, 1], [x + 9, -5, 6, 2]);
        g.rects('#eec', [x + 2, -8, 1, 1], [x + 5, -7, 1, 1]);
      }
    }),
    layer(0.22, 480, 210, (g) => {
      g.poly([[330, -200], [366, -200], [250, 0], [190, 0]], '#fec2');
      g.poly([[390, -200], [412, -200], [330, 0], [290, 0]], '#fec1');
      g.poly([[130, -200], [160, -200], [60, 0], [10, 0]], '#fec1');
    }),
  ],
  ground: [[200, '#54402f'], [10, '#474'], [5, '#6a5'], [1, '#9c7']],
  floor: (g, random) => {
    scatter(g, random, 120, 14, 100, ['#654', '#432'], 6);
    every(g, 11, (x, index) => g.rect(x, 10, 6, 1 + (index % 4), '#474'));
    for (const [x, y] of [[38, 26], [96, 44], [171, 22], [222, 52]]) {
      g.ellipse(x, y, 6, 3, '#766');
      g.rect(x - 4, y - 3, 7, 1, '#987');
    }
  },
  front: (g, random) => {
    every(g, 34, (x) => {
      for (let leaf = -3; leaf <= 3; leaf += 1) g.line(x + 14, 26, x + 14 + leaf * 6, -9 - random() * 7 + Math.abs(leaf) * 5, '#344', 2);
    });
  },
};
