import type { Chapter, Station } from '../content/types';
import { EXERCISE_IDS, exerciseOf, type ExerciseId } from './exercises/registry';
import { meetings, type Encounter } from './level/encounters';

/** A station of the CV in the game: to read it, its movement has to be done. */
export interface Stop {
  /** What saved progress remembers. */
  key: string;
  /** Position of its chapter in the game, and its own in the chapter. */
  level: number;
  index: number;
  chapter: Chapter;
  station: Station;
  exercise: ExerciseId;
  /** What is met on the way to it. */
  encounter: Encounter | null;
}

const EASY_TO_HAND_OUT = EXERCISE_IDS.filter((id) => !exerciseOf(id).special);

/** Movements for the stations that did not choose one: nothing repeats while there are some left, and the way of playing always changes. */
function assign(stations: readonly Station[]): ExerciseId[] {
  const uses = new Map<ExerciseId, number>();
  const count = (id: ExerciseId) => uses.set(id, (uses.get(id) ?? 0) + 1);
  for (const { exercise } of stations) if (exercise) count(exercise);
  const chosen: ExerciseId[] = [];
  stations.forEach(({ exercise }, index) => {
    const next = stations[index + 1]?.exercise;
    const around = [chosen[index - 1], next].map((id) => id && exerciseOf(id).control);
    const byUse = [...EASY_TO_HAND_OUT].sort((a, b) => (uses.get(a) ?? 0) - (uses.get(b) ?? 0));
    const id = exercise ?? byUse.find((candidate) => !around.includes(exerciseOf(candidate).control)) ?? byUse[0];
    if (!exercise) count(id);
    chosen.push(id);
  });
  return chosen;
}

/** Every stop of the game, in order. */
export function buildCircuit(levels: readonly Chapter[]): readonly Stop[] {
  const places = levels.flatMap((chapter, level) => chapter.stations.map((station, index) => ({ chapter, level, station, index })));
  const exercises = assign(places.map(({ station }) => station));
  const encounters = meetings(places.length);
  return places.map((place, at) => ({
    ...place,
    key: `${place.chapter.id}/${place.station.id}`,
    exercise: exercises[at],
    encounter: encounters[at],
  }));
}
