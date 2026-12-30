import { t } from '../../i18n/text';
import { MashExercise } from './mash';
import { EXERCISES, exerciseOf, type ExerciseDefinition, type ExerciseId } from './registry';
import { TimingExercise } from './timing';
import { TurnsExercise } from './turns';

/** A movement inside another one. Whoever already knows it is not shown how it goes. */
export interface Round extends ExerciseDefinition {
  id: ExerciseId;
  /** Pixels from the character to the boss. */
  reach?: number;
}

/** The movements made of others, one after another. All the rest are a single round of themselves. */
const ROUNDS: Partial<Record<ExerciseId, readonly Round[]>> = {
  boss: [
    { ...EXERCISES.boss, id: 'class', name: t('Dodge it!', '¡Esquívalo!'), hint: t('Dodge: repeat the arrows', 'Esquiva: repite las flechas'), reach: 96 },
    { ...EXERCISES.sled, id: 'sled', name: t('Push it back!', '¡Empújalo!'), create: () => new TurnsExercise(2, EXERCISES.sled.keys), reach: 66 },
    { ...EXERCISES['one-rep-max'], id: 'one-rep-max', name: t('Lift it!', '¡Levántala!'), create: () => new MashExercise(2), reach: 98 },
    {
      ...EXERCISES.worm,
      id: 'worm',
      name: t('All together!', '¡Todos a una!'),
      hint: t('Hit it with the team: {act}', 'Golpea con el equipo: {act}'),
      create: () => new TimingExercise({ total: 2, turn: 0.88, beats: 3 }),
      reach: 132,
    },
  ],
};

export const roundsOf = (id: ExerciseId): readonly Round[] => ROUNDS[id] ?? [{ ...exerciseOf(id), id }];

/** What there is to do in one of its rounds. */
export const roundAt = (id: ExerciseId, round: number): Round => {
  const rounds = roundsOf(id);
  return rounds[Math.min(round, rounds.length - 1)];
};

export const hasRounds = (id: ExerciseId): boolean => id in ROUNDS;

/** How far from its place it ends. */
export const endOf = (id: ExerciseId): number => roundsOf(id).reduce((sum, { path, create }) => sum + (path?.(create(Math.random).total, 0)[0] ?? 0), 0);

/** Repetitions of all its rounds. */
export const repsOf = (id: ExerciseId): number => roundsOf(id).reduce((sum, { create }) => sum + create(Math.random).total, 0);
