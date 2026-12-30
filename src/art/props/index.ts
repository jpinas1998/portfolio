import { Grid } from '../grid';
import type { Prop } from './kit';
import { STUDY } from './study';
import { WORK } from './work';

/** Every drawing a station can choose. A new one is one more entry in `work.ts` or `study.ts`. */
export const PROPS = { ...WORK, ...STUDY } as const satisfies Record<string, Prop>;

export type PropId = keyof typeof PROPS;
export const DEFAULT_PROP: PropId = 'crate';

export function drawProp(id: PropId, frame: number): Grid {
  const g = new Grid(68, 66, 33, 63);
  PROPS[id].paint(g, frame);
  return g.outline();
}

export function propFrames(id: PropId): number {
  const prop: Prop = PROPS[id];
  return prop.frames ?? 1;
}
