import { Grid } from './grid';

/** Colours of the structures in each scenario; the shapes are always the same, so they are learnt once. */
export interface BlockTones {
  metal: string;
  metalLight: string;
  metalDark: string;
}

/** Wooden box for box jumps: plywood, finger joints and the hole to carry it. */
export function drawBox(w: number, h: number): Grid {
  const g = new Grid(w + 2, h + 2, 1, 1);
  g.rect(0, 0, w, h, '#c95', '#ec8', 3);
  g.rect(0, h - 2, w, 2, '#963');
  g.rects('#963', [0, 0, 1, h], [w - 1, 0, 1, h]);
  for (let y = 5; y < h - 2; y += 6) g.rects('#b74', [1, y, 3, 3], [w - 4, y, 3, 3]);
  for (let y = 9; y < h - 3; y += 9) g.rect(6, y, w - 14, 1, '#b84');
  g.rect(w / 2 - 5, Math.min(h - 7, 7), 10, 3, '#531', '#320');
  return g.outline();
}
