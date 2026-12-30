import { isSkinId, type SkinId } from '../art/skins';
import { SAVE_KEY } from './save-key';
import type { AchievementId } from './score';

/** The first version of the site kept a single flag. It is read and never deleted. */
export const V1_SECRET_KEY = 'jpinas-portfolio-secret-completed';
const VERSION = 3;
/** The game was another one: its levels are gone, but whoever played it keeps what they earned. */
const LONG_LEVELS = 2;

export type Result = 'done' | 'scaled';

export interface StopRun {
  /** Without one, the stop is still to be done. */
  result: Result | null;
  time: number;
  reps: number;
  noReps: number;
  /** Where the character was every tenth of a second on the way, and the clock at each repetition: enough to see it again. */
  path: number[];
  marks: number[];
}

/** What is remembered of a course. There are two: the whole circuit and the quick one. */
export interface Race {
  /** Last chapter visited. */
  chapter: string | null;
  /** By the key of the stop: `chapter/station`. */
  stops: Record<string, StopRun>;
  /** Played in one go, with no chapter repeated: only then can it be the best time. */
  whole: boolean;
  /** With the stops it was made on: with others, it is another race. */
  best: { time: number; course: string; stops: Record<string, StopRun> } | null;
}

export interface Save extends Race {
  version: typeof VERSION;
  quick: Race;
  /** Stations read, by chapter. */
  read: Record<string, string[]>;
  /** Movements done some other time: nobody has to show them again. */
  known: string[];
  bestStreak: number;
  bugs: number;
  secret: boolean;
  sudo: boolean;
  pr: boolean;
  achievements: AchievementId[];
  skin: SkinId;
  sound: { muted: boolean; music: number; effects: number };
}

export const emptyRun = (): StopRun => ({ result: null, time: 0, reps: 0, noReps: 0, path: [], marks: [] });
const emptyRace = (): Race => ({ chapter: null, stops: {}, whole: true, best: null });

export const emptySave = (): Save => ({
  version: VERSION,
  ...emptyRace(),
  quick: emptyRace(),
  read: {},
  known: [],
  bestStreak: 0,
  bugs: 0,
  secret: false,
  sudo: false,
  pr: false,
  achievements: [],
  skin: 'joaquin',
  sound: { muted: false, music: 0.7, effects: 0.8 },
});

type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);
const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0);
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
/** One that is damaged spoils the rest: they only make sense together. */
const numbers = (value: unknown): number[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'number' && Number.isFinite(item)) ? value : [];
const volume = (value: unknown, fallback: number): number =>
  typeof value === 'number' && value >= 0 && value <= 1 ? value : fallback;

function readRun(value: unknown): StopRun {
  if (!isObject(value)) return emptyRun();
  return {
    result: value.result === 'done' || value.result === 'scaled' ? value.result : null,
    time: count(value.time),
    reps: Math.floor(count(value.reps)),
    noReps: Math.floor(count(value.noReps)),
    path: numbers(value.path),
    marks: numbers(value.marks),
  };
}

const mapValues = <T>(value: unknown, read: (item: unknown) => T): Record<string, T> =>
  isObject(value) ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, read(item)])) : {};

function readBest(value: unknown): Race['best'] {
  if (!isObject(value) || typeof value.course !== 'string' || !count(value.time)) return null;
  return { time: count(value.time), course: value.course, stops: mapValues(value.stops, readRun) };
}

function readRace(value: unknown): Race {
  if (!isObject(value)) return emptyRace();
  return {
    chapter: typeof value.chapter === 'string' ? value.chapter : null,
    stops: mapValues(value.stops, readRun),
    whole: value.whole !== false,
    best: readBest(value.best),
  };
}

/** Whatever is damaged goes back to its default and the rest is kept. */
export function parseSave(text: string | null, knownAchievements: readonly AchievementId[]): Save {
  const save = emptySave();
  let data: unknown;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    return save;
  }
  if (!isObject(data) || (data.version !== VERSION && data.version !== LONG_LEVELS)) return save;
  const played = data.version === VERSION;
  const sound = isObject(data.sound) ? data.sound : {};
  return {
    ...save,
    ...(played && {
      ...readRace(data),
      quick: readRace(data.quick),
      known: strings(data.known),
    }),
    read: mapValues(data.read, strings),
    bestStreak: Math.floor(count(data.bestStreak)),
    bugs: Math.floor(count(data.bugs)),
    secret: data.secret === true,
    sudo: data.sudo === true,
    pr: data.pr === true,
    achievements: knownAchievements.filter((id) => strings(data.achievements).includes(id)),
    skin: isSkinId(data.skin) ? data.skin : save.skin,
    sound: {
      muted: sound.muted === true,
      music: volume(sound.music, save.sound.music),
      effects: volume(sound.effects, save.sound.effects),
    },
  };
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

/** Without storage, or with a full one, the game goes on: it just does not remember. */
export class SaveFile {
  data: Save;
  private readonly quick: boolean;
  private readonly storage: Storage | null;
  private readonly knownAchievements: readonly AchievementId[];
  /** What this tab last read or wrote: with nothing new, it must not undo what another tab saved. */
  private written = '';

  /** `quick`: it is the quick course that is being played, and the other one stays as it was. */
  constructor(storage: Storage | null, knownAchievements: readonly AchievementId[], quick = false) {
    this.quick = quick;
    this.storage = storage;
    this.knownAchievements = knownAchievements;
    this.data = this.read();
    if (this.get(V1_SECRET_KEY) === 'true') this.data.secret = true;
  }

  /** The course being played. */
  get race(): Race {
    return this.quick ? this.data.quick : this.data;
  }

  /** Everything, as seen from the course being played. */
  get view(): Save {
    return this.quick ? { ...this.data, ...this.data.quick } : this.data;
  }

  private read(): Save {
    const save = parseSave(this.get(SAVE_KEY), this.knownAchievements);
    this.written = JSON.stringify(save);
    return save;
  }

  /** Another tab saved something newer. */
  reload(): void {
    this.data = this.read();
  }

  private get(key: string): string | null {
    try {
      return this.storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  write(): void {
    const text = JSON.stringify(this.data);
    if (text === this.written) return;
    try {
      this.storage?.setItem(SAVE_KEY, text);
      this.written = text;
    } catch {
      // Nothing to do: playing matters more than remembering.
    }
  }

  stop(key: string): StopRun {
    return (this.race.stops[key] ??= emptyRun());
  }

  /** `true` the first time. */
  markRead(chapterId: string, stationId: string): boolean {
    const read = (this.data.read[chapterId] ??= []);
    if (read.includes(stationId)) return false;
    read.push(stationId);
    return true;
  }

  learn(exercise: string): void {
    if (!this.data.known.includes(exercise)) this.data.known.push(exercise);
  }

  /** Those stops are played again. What was read, earned or beaten stays. */
  forget(keys: readonly string[]): void {
    for (const key of keys) delete this.race.stops[key];
    this.race.whole = false;
  }

  /** Starting over clears time, repetitions and what the bar carries. */
  restart(): void {
    Object.assign(this.race, { stops: {}, whole: true, chapter: null });
  }
}

export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
