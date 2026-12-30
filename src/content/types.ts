import type { Copy, Text } from '../i18n/text';
import type { ExerciseId } from '../game/exercises/registry';
import type { PropId } from '../art/props';
import type { SkinId } from '../art/skins';
import type { ThemeId } from '../art/themes';
import type { SkillId } from './skills';

/** The address of the quick course, `/play/quick`: no chapter can be called that. */
export const QUICK = 'quick';

/** One project, job or credential: a stop in the game and an entry in the CV. */
export interface Station {
  /** Used in saved progress: do not rename it once published. */
  id: string;
  name: Copy;
  /** One line of fourteen words at most: it is what a player reads while training. */
  summary: Text;
  details: Text[];
  /** Results worth a glance: figures, scale, awards. */
  wins?: Copy[];
  /** Technologies, only if they were really used here. Each one is a plate for the bar; without any, a medal. */
  stack?: SkillId[];
  links?: { label: Copy; href: string }[];
  /** For chapters that gather several jobs. The CV shows them next to the station. */
  org?: Copy;
  role?: Text;
  place?: Text;
  period?: Text;
  /** Drawing in the world, from `src/art/props`. Default: a plain crate. */
  prop?: PropId;
  /** One of the few that somebody in a hurry should see: it is in the quick course. */
  highlight?: boolean;
  /** Movement to do to read it, from `src/game/exercises`. Default: one that nobody else uses. */
  exercise?: ExerciseId;
}

export interface Chapter {
  /** Used in the address (`/play/<id>`) and in saved progress: do not rename it once published. */
  id: string;
  /** Decides the heading it goes under in the CV. */
  kind: 'skills' | 'work' | 'education';
  name: Copy;
  role: Text;
  period: Text;
  /** When it started, `2024-11` or just `2018`: the game goes from the oldest to today. Only the skills do without it. */
  since?: string;
  summary: Text;
  stations: Station[];
  /** Name of the workout on the whiteboard. */
  wod?: Text;
  /** Everything below has a default: a new chapter can be published without choosing any of it. */
  theme?: ThemeId;
  /** Who cheers there. */
  guide?: SkinId;
  /** `false` keeps the chapter in the CV only. */
  inGame?: boolean;
  /** A draft shows up in `npm run dev` and is never published. */
  draft?: boolean;
}

/** File name order is chapter order: `15-new-job.ts` goes between `10-…` and `20-…`. */
export const defineChapter = (chapter: Chapter): Chapter => chapter;
