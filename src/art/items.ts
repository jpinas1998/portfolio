import type { BlockTones } from './blocks';
import { Grid, INK } from './grid';

export function drawMedal(): Grid {
  const g = new Grid(20, 24, 10, 14);
  g.poly([[-6, -12], [-2, -12], [2, -3], [-2, -3]], '#d33');
  g.poly([[2, -12], [6, -12], [2, -3], [-2, -3]], '#26c');
  g.disc(0, 2, 5, '#c80');
  g.disc(0, 2, 4, '#fb2');
  g.stamp(-2, 0, '..w../wwwww/.www./.w.w.', { w: '#fec' });
  return g.outline();
}

const QUESTION = '.wwww./ww..ww/....ww/...ww./..ww../....../..ww..';
const STAR = '...ww.../...ww.../wwwwwwww/.wwwwww./..wwww../.www.ww./.w....w.';

/** Nobody knows what is inside until it is hit. */
export function drawCrate(open: boolean): Grid {
  const g = new Grid(24, 24, 1, 1);
  g.bevel(0, 0, 22, 22, open ? ['#fa0', '#fd7', '#b60'] : ['#74d', '#a8e', '#429']);
  g.rects(INK, [3, 3, 1, 1], [18, 3, 1, 1], [3, 18, 1, 1], [18, 18, 1, 1]);
  g.stamp(open ? 7 : 8, 8, open ? STAR : QUESTION, { w: open ? '#320' : '#fd7' });
  return g.outline();
}

/** Taller than any screen. */
export const DOOR_HEIGHT = 620;

/** A roller shutter with its padlock or, once open, just the frame. */
export function drawDoor(open: boolean, { metal, metalLight, metalDark }: BlockTones): Grid {
  const g = new Grid(20, DOOR_HEIGHT + 2, 3, DOOR_HEIGHT + 1);
  if (open) {
    g.rects(metalDark, [0, -DOOR_HEIGHT, 3, DOOR_HEIGHT], [11, -DOOR_HEIGHT, 3, DOOR_HEIGHT]);
    g.rects('#3b7', [0, -44, 3, 14], [11, -44, 3, 14]);
    return g.outline();
  }
  g.rect(0, -DOOR_HEIGHT, 14, DOOR_HEIGHT, metal);
  for (let y = -DOOR_HEIGHT; y < 0; y += 6) {
    g.rect(0, y, 14, 1, metalLight);
    g.rect(0, y + 5, 14, 1, metalDark);
  }
  g.rect(0, -14, 14, 14, '#fb2');
  for (let x = -12; x < 14; x += 7) g.line(x, -1, x + 13, -14, '#222', 3);
  // Padlock at eye level: says "closed" without relying on the colour.
  g.rect(1, -44, 12, 14, '#223');
  g.rects('#fb2', [4, -38, 6, 5], [5, -41, 1, 3], [8, -41, 1, 3], [5, -42, 4, 1]);
  g.rect(7, -36, 1, 2, '#223');
  return g.outline();
}

export function drawArrow(direction: 'left' | 'right' | 'up' | 'down', color: string): Grid {
  const g = new Grid(17, 17, 8, 8);
  const turn = ([x, y]: [number, number]): [number, number] =>
    direction === 'right' ? [x, y] : direction === 'left' ? [-x, y] : direction === 'up' ? [y, -x] : [y, x];
  const arrow: [number, number][] = [[-5, -2], [0, -2], [0, -6], [6, 0], [0, 6], [0, 2], [-5, 2]];
  g.poly(arrow.map(turn), color);
  return g.outline();
}

/** The round button of a touch screen. */
export function drawRing(color: string): Grid {
  const g = new Grid(17, 17, 8, 8);
  g.disc(0, 0, 6, color);
  g.disc(0, 0, 3, INK);
  g.disc(0, 0, 1, color);
  return g.outline();
}

export function drawBall(): Grid {
  const g = new Grid(16, 16, 8, 8);
  g.disc(0, 0, 6, '#b33');
  g.disc(-1, -1, 4, '#d55');
  g.line(-6, 0, 6, 0, '#fd7');
  return g.outline();
}

/** What comes in the mail: a document with its seal, or an advert that shouts. */
export function drawLetter(kind: 'document' | 'advert'): Grid {
  const g = new Grid(18, 16, 9, 8);
  if (kind === 'document') {
    g.rect(-6, -7, 12, 13, '#fff');
    g.rects('#89a', [-4, -5, 8, 1], [-4, -3, 6, 1], [-4, -1, 8, 1]);
    g.disc(2, 3, 2, '#26c');
  } else {
    g.rect(-7, -5, 14, 10, '#fb2');
    g.stamp(-5, -3, '%..%%..%/%%..%%.%/%.%.%%%./%..%%..%', { '%': '#c33' });
  }
  return g.outline();
}

export function drawBasket(kind: 'document' | 'advert'): Grid {
  const g = new Grid(28, 28, 14, 26);
  const color = kind === 'document' ? '#26c' : '#c33';
  g.poly([[-11, -15], [11, -15], [9, 0], [-9, 0]], color);
  g.rects('#fff5', [-11, -15, 22, 2]);
  for (const x of [-6, 0, 6]) g.rect(x, -11, 1, 9, '#0004');
  g.rect(-5, -11, 10, 8, '#fff');
  if (kind === 'document') g.rects('#26c', [-3, -9, 6, 1], [-3, -7, 4, 1], [-3, -5, 6, 1]);
  else g.rects('#c33', [-1, -10, 2, 4], [-1, -5, 2, 1]);
  return g.outline();
}

/** An exercise bike: what turns are its pedals. */
export function drawBike(turn: number): Grid {
  const g = new Grid(56, 40, 24, 38);
  g.disc(16, -10, 10, '#345');
  g.disc(16, -10, 8, '#89a');
  g.disc(16, -10, 2, '#345');
  const spoke = turn * Math.PI;
  g.line(16 - Math.cos(spoke) * 7, -10 - Math.sin(spoke) * 7, 16 + Math.cos(spoke) * 7, -10 + Math.sin(spoke) * 7, '#345');
  g.line(-6, -14, 14, -10, '#d33', 3);
  g.line(-6, -14, -8, -20, '#345', 2);
  g.rect(-13, -22, 11, 3, '#223');
  g.line(14, -10, 11, -29, '#d33', 3);
  g.rect(8, -31, 8, 2, '#223');
  g.line(-6, -14, -12, -1, '#345', 3);
  g.rects('#223', [-18, -2, 14, 2], [10, -2, 14, 2]);
  g.disc(1, -10, 3, '#fb2');
  return g.outline();
}

/** A desk and its screen, with as many lines of the program as were got right. */
export function drawDesk(lines: number): Grid {
  const g = new Grid(66, 60, 6, 58);
  g.rects('#643', [0, -20, 54, 3], [3, -17, 3, 17], [48, -17, 3, 17]);
  g.rect(8, -52, 42, 28, '#223');
  g.rects('#223', [26, -24, 6, 4], [20, -21, 18, 1]);
  g.rect(2, -23, 13, 2, '#89a');
  if (lines < 3) {
    g.rect(10, -50, 38, 24, '#122');
    const widths = [[8, 4, 12], [8, 4, 10, 6], [10, 6]];
    widths.slice(0, lines).forEach((words, row) => {
      let x = 13;
      words.forEach((wide, word) => {
        g.rect(x, -46 + row * 6, wide, 3, ['#4af', '#fff', '#3b7', '#fb2'][word]);
        x += wide + 2;
      });
    });
    g.rect(13, -46 + lines * 6, 3, 4, '#fa0');
    return g.outline();
  }
  g.rect(10, -50, 38, 24, '#eff');
  g.rect(10, -50, 38, 5, '#26c');
  g.rects('#fff', [12, -48, 2, 1], [15, -48, 2, 1]);
  g.rects('#3b7', [13, -42, 14, 13]);
  g.rects('#9bc', [30, -42, 15, 2], [30, -38, 11, 2], [30, -34, 15, 2]);
  g.stamp(16, -39, '......w/.....ww/w...ww./ww.ww../.www.../..w....', { w: '#fff' });
  return g.outline();
}
