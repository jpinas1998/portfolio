import { compileSong } from './notation';
import gym from './songs/gym';
import type { Score, Song, SongId } from './types';

/** The first song comes with the game, and the rest while it is being played. */
const files = import.meta.glob<{ default: Song }>(['./songs/*.ts', '!./songs/gym.ts']);
const later = Object.fromEntries(Object.entries(files).map(([path, bring]) => [path.slice('./songs/'.length, -'.ts'.length), bring]));

/** Every file in `songs/`, by file name. */
export const SONG_IDS = ['gym', ...Object.keys(later)] as SongId[];

const songs = new Map<SongId, Song>([['gym', gym]]);
const scores = new Map<SongId, Score>();

/** Undefined until its file arrives. */
export const songOf = (id: SongId): Song | undefined => songs.get(id);

export async function bringSong(id: SongId): Promise<void> {
  if (!songs.has(id)) songs.set(id, (await later[id]()).default);
}

/** If one does not arrive, it is asked for again when it is its turn. */
export const bringSongs = async (): Promise<void> => void (await Promise.allSettled(SONG_IDS.map(bringSong)));

/** Compiling takes a moment, so each song waits until it is first needed. */
export function scoreOf(id: SongId): Score | null {
  const song = songs.get(id);
  if (!song) return null;
  const score = scores.get(id) ?? compileSong(song);
  scores.set(id, score);
  return score;
}

/** A song is named after the scenery it belongs to. A scenery without one borrows the song of the box. */
export const songForTheme = (theme: string | undefined): SongId => SONG_IDS.find((id) => id === theme) ?? 'gym';
