import { t, type Text } from '../i18n/text';
import { uniqueSkills } from '../content/skill-list';
import type { SkillId } from '../content/skills';
import type { SkinId } from '../art/skins';
import type { Stop } from './circuit';
import type { Save, StopRun } from './save';

/** Repetitions each thing is worth, before the multiplier. */
export const REPS = { stomp: 2, rep: 5, secret: 25 } as const;

export const UNBROKEN = 5;
const BUGS_TO_EXTERMINATE = 20;
/** Seconds a stop should take: twenty stops make two minutes. */
const GAMES_PACE = 6;
/** Four stops make half a minute: the boss weighs more among so few. */
const QUICK_PACE = 7.5;
/** What the level right below allows over the time cap. */
const RX_PLUS = 1.25;

/** The streak multiplies: x2 from 5 in a row, x3 from 10 and x4 from 15. */
export const multiplierFor = (streak: number): number => Math.min(4, 1 + Math.floor(streak / UNBROKEN));

/** Going over it loses nothing: it is what the clock is measured against. */
export const timeCap = (stops: number, quick = false): number => stops * (quick ? QUICK_PACE : GAMES_PACE);

export type FinalLevel = 'scaled' | 'rx' | 'rx-plus' | 'games';

export const FINAL_LEVELS: Record<FinalLevel, { name: string; note: Text }> = {
  scaled: { name: 'Scaled', note: t('Everyone starts here. Try the workouts you skipped.', 'Todo el mundo empieza aquí. Prueba los ejercicios que omitiste.') },
  rx: { name: 'RX', note: t('Every workout as prescribed. Now, faster.', 'Todas las pruebas tal como estaban escritas. Ahora, más rápido.') },
  'rx-plus': { name: 'RX+', note: t('Nothing skipped and almost under the time cap.', 'Sin omitir nada y casi dentro del tiempo límite.') },
  games: { name: 'Games', note: t('Everything done under the time cap. Podium.', 'Todo hecho dentro del tiempo límite. Al podio.') },
};

export interface Tally {
  stops: { finished: number; scaled: number; total: number };
  time: number;
  reps: number;
  noReps: number;
  /** What the bar carries: the technologies of the stops that were done. */
  skills: SkillId[];
  skillTotal: number;
  medals: number;
  medalTotal: number;
  read: number;
}

export const isRead = (save: Save, { chapter, station }: Pick<Stop, 'chapter' | 'station'>): boolean =>
  Boolean(save.read[chapter.id]?.includes(station.id));

const skillsOf = (stops: readonly Stop[]): SkillId[] => uniqueSkills(stops.map(({ station }) => station));

/** Totals over the stops that exist today: progress in one that is gone is ignored, not lost. */
export function tally(save: Save, circuit: readonly Stop[]): Tally {
  const runs = circuit.flatMap(({ key }) => save.stops[key] ?? []);
  const done = circuit.filter(({ key }) => save.stops[key]?.result === 'done');
  const sum = (key: 'time' | 'reps' | 'noReps') => runs.reduce((total: number, run: StopRun) => total + run[key], 0);
  const withMedal = (stops: readonly Stop[]) => stops.filter(({ station }) => !station.stack?.length).length;
  return {
    stops: { finished: runs.filter(({ result }) => result).length, scaled: runs.filter(({ result }) => result === 'scaled').length, total: circuit.length },
    time: sum('time'),
    reps: sum('reps'),
    noReps: sum('noReps'),
    skills: skillsOf(done),
    skillTotal: skillsOf(circuit).length,
    medals: withMedal(done),
    medalTotal: withMedal(circuit),
    read: circuit.filter((stop) => isRead(save, stop)).length,
  };
}

/** There is no final score until every stop is finished. */
export function finalLevel(save: Save, circuit: readonly Stop[], quick = false): FinalLevel | null {
  const { stops, time } = tally(save, circuit);
  if (stops.finished < stops.total) return null;
  if (stops.scaled) return 'scaled';
  const cap = timeCap(stops.total, quick);
  return time < cap ? 'games' : time < cap * RX_PLUS ? 'rx-plus' : 'rx';
}

interface AchievementDefinition {
  name: Text;
  how: Text;
  /** Look it unlocks. */
  skin?: SkinId;
  /** Movement it depends on: with no stop for it, nobody could earn it and it is not shown. */
  needs?: string;
  earned(save: Save, total: Tally, circuit: readonly Stop[]): boolean;
}

/** In either of the two courses. */
const didIt = ({ stops, quick }: Save, circuit: readonly Stop[], exercise: string): boolean =>
  circuit.some(({ key, exercise: own }) => own === exercise && [stops, quick.stops].some((runs) => runs[key]?.result === 'done'));

const achievementList = {
  'first-rep': {
    name: t('First rep', 'Primera repetición'),
    how: t('Finish a workout', 'Termina una prueba'),
    earned: ({ stops, quick }) => [...Object.values(stops), ...Object.values(quick.stops)].some(({ result }) => result === 'done'),
  },
  reader: {
    name: t('Reader', 'Lector'),
    how: t('Read every project', 'Lee todos los proyectos'),
    skin: 'professor',
    earned: (_, total) => total.read === total.stops.total,
  },
  'loaded-bar': {
    name: t('Loaded bar', 'Barra cargada'),
    how: t('Load every technology on the bar', 'Carga en la barra todas las tecnologías'),
    earned: (_, total) => total.skills.length === total.skillTotal,
  },
  monolith: {
    name: t('From monolith to microservices', 'De monolito a microservicios'),
    how: t('Break the Monolith with the ball', 'Rompe el Monolito con el balón'),
    skin: 'hard-hat',
    needs: 'wall-ball',
    earned: (save, _, circuit) => didIt(save, circuit, 'wall-ball'),
  },
  boss: {
    name: t('Final boss', 'Jefe final'),
    how: t('Bring down the last Monolith', 'Derriba el último Monolito'),
    needs: 'boss',
    // Whoever saved that stop before there was a boss has no repetitions written down, and has not fought it.
    earned: ({ stops, quick }, _, circuit) =>
      circuit.some(({ key, exercise }) => exercise === 'boss' && [stops, quick.stops].some((runs) => runs[key]?.result === 'done' && runs[key].marks.length)),
  },
  exterminator: {
    name: t('Exterminator', 'Exterminador'),
    how: t(`Squash ${BUGS_TO_EXTERMINATE} bugs`, `Elimina ${BUGS_TO_EXTERMINATE} bugs`),
    earned: (save) => save.bugs >= BUGS_TO_EXTERMINATE,
  },
  unbroken: {
    name: t('Unbroken', 'Unbroken'),
    how: t(`A streak of ${UNBROKEN}`, `Una racha de ${UNBROKEN}`),
    earned: (save) => save.bestStreak >= UNBROKEN,
  },
  flawless: {
    name: t('Zero downtime', 'Sin fallo'),
    how: t('Finish a whole chapter without a no rep', 'Termina un capítulo entero sin ningún «no rep»'),
    skin: 'lab-coat',
    earned: (save, _, circuit) =>
      circuit.some(({ level }) =>
        circuit.filter((stop) => stop.level === level).every(({ key }) => save.stops[key]?.result === 'done' && !save.stops[key].noReps),
      ),
  },
  'time-cap': {
    name: t('Under the time cap', 'Bajo el time cap'),
    how: t('Finish with the Games level', 'Termina con el nivel Games'),
    earned: (save, _, circuit) => finalLevel(save, circuit) === 'games',
  },
  pr: {
    name: t('Personal record', 'Récord personal'),
    how: t('Lift the one rep max', 'Levanta la repetición máxima'),
    needs: 'one-rep-max',
    earned: (save, _, circuit) => save.pr || didIt(save, circuit, 'one-rep-max'),
  },
  secret: {
    name: t('Mystery crate', 'Caja misteriosa'),
    how: t('Hit it from below on the last stretch', 'Golpéala desde abajo en la última carrera'),
    earned: (save) => save.secret,
  },
  sudo: {
    name: t('sudo', 'sudo'),
    how: t('Ask the terminal the right thing', 'Pídele lo correcto a la terminal'),
    earned: (save) => save.sudo,
  },
} as const satisfies Record<string, AchievementDefinition>;

export type AchievementId = keyof typeof achievementList | 'all';

const others = Object.keys(achievementList) as (keyof typeof achievementList)[];

export const ACHIEVEMENTS: Record<AchievementId, { name: Text; how: Text; skin?: SkinId; needs?: string }> = {
  ...achievementList,
  all: { name: t('Full send', 'A por todas'), how: t('Every other achievement', 'Todos los demás logros'), skin: 'gold' },
};

export const ACHIEVEMENT_IDS = Object.keys(ACHIEVEMENTS) as AchievementId[];

/** The ones that can be earned in this circuit, or already were. */
export const achievementsFor = (save: Save, circuit: readonly Stop[]): AchievementId[] =>
  ACHIEVEMENT_IDS.filter((id) => {
    const { needs } = ACHIEVEMENTS[id];
    return !needs || save.achievements.includes(id) || circuit.some(({ exercise }) => exercise === needs);
  });

/** The ones just earned. An achievement is never lost, even if its run is reset. */
export function newAchievements(save: Save, circuit: readonly Stop[]): AchievementId[] {
  const total = tally(save, circuit);
  const fresh: AchievementId[] = others.filter((id) => {
    const definition: AchievementDefinition = achievementList[id];
    return !save.achievements.includes(id) && definition.earned(save, total, circuit);
  });
  const have = new Set([...save.achievements, ...fresh]);
  if (!have.has('all') && achievementsFor(save, circuit).every((id) => id === 'all' || have.has(id))) fresh.push('all');
  return fresh;
}

export const unlockedSkins = (save: Save): SkinId[] => [
  'joaquin',
  ...save.achievements.flatMap((id) => ACHIEVEMENTS[id].skin ?? []),
];
