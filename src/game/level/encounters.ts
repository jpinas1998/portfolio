import type { Gait } from '../entities/enemies';

/** What can be met between two stops. */
export type Role = Gait | 'flaky' | 'legacy' | 'spring' | 'crate';

/** Who, how far from the start of the run and what it waits for. For a ghost, where in its coming and going it is. */
export type Cast = readonly [who: Role, x: number, wait?: number];

/** One run, a couple of seconds long. The first of its cast is the one it is about. */
export type Encounter = readonly Cast[];

/** Another run is one more line here. They get harder, and the last ones mix what was in the first. */
export const ENCOUNTERS: readonly Encounter[] = [
  [['walk', 115], ['walk', 205]],
  [['roll', 205]],
  [['fly', 135], ['fly', 205, 0.9]],
  [['walk', 115], ['walk', 159], ['walk', 203]],
  [['flaky', 120], ['flaky', 205, 2.1]],
  [['hop', 140], ['hop', 205, 0.3]],
  [['drop', 150], ['drop', 60, 0.35], ['drop', 205, 0.45]],
  [['spring', 85], ['walk', 125], ['walk', 148], ['walk', 171]],
  [['legacy', 95], ['walk', 145], ['legacy', 190]],
  [['chase', 0], ['walk', 160]],
  [['roll', 205], ['roll', 205, 0.8]],
  [['hop', 122], ['hop', 164, 0.2], ['hop', 206, 0.4]],
  [['fly', 120], ['walk', 175], ['fly', 205, 0.9]],
  [['drop', 140], ['drop', 60, 0.35], ['roll', 205, 0.7]],
  [['flaky', 110], ['walk', 165], ['flaky', 205, 2.1]],
  [['spring', 80], ['fly', 150], ['walk', 160], ['fly', 200, 0.5]],
  [['hop', 140], ['roll', 205, 0.6]],
  [['legacy', 95], ['drop', 180, 0.5], ['legacy', 190]],
];

/** The very last run: the giant again, and the mystery crate, which an ordinary jump can hit. */
export const FINALE: Encounter = [['chase', 0], ['crate', 110], ['walk', 200]];

const leadOf = (encounter?: Encounter | null): Role | undefined => encounter?.[0][0];

/** What is met on the way to each stop: nothing to the first one, and then nothing twice while there is something left. */
export function meetings(stops: number): (Encounter | null)[] {
  const chosen: (Encounter | null)[] = [null];
  const uses = (encounter: Encounter) => chosen.filter((other) => other === encounter).length;
  while (chosen.length < stops - 1) {
    const around = [leadOf(chosen.at(-1)), chosen.length === stops - 2 ? leadOf(FINALE) : undefined];
    const byUse = [...ENCOUNTERS].sort((a, b) => uses(a) - uses(b));
    chosen.push(byUse.find((encounter) => !around.includes(leadOf(encounter)))!);
  }
  return stops > 1 ? [...chosen, FINALE] : chosen;
}
