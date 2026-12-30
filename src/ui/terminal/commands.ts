import { chapters, levels, QUICK, uniqueSkills } from '../../content';
import { profile } from '../../content/profile';
import { SKILLS } from '../../content/skills';
import { say, t, type Lang } from '../../i18n/text';

export type Effect = { kind: 'play'; chapter: string } | { kind: 'cv' } | { kind: 'clear' } | { kind: 'close' } | { kind: 'sudo' };

export interface Answer {
  lines: string[];
  effect?: Effect;
}

const HELP = t(
  'help            this list\nwhoami          who is behind this\nls              chapters and projects\ncat <project>   what it was and what I used\nplay <chapter>  jump straight into it\nplay quick      only the highlights\ncv              the written version\ncontact         how to reach me\nclear           wipe the board\nexit            close the terminal',
  'help             esta lista\nwhoami           quién hay detrás\nls               capítulos y proyectos\ncat <proyecto>   qué era y cómo lo hice\nplay <capítulo>  ir directo a jugarlo\nplay quick       solo lo principal\ncv               la versión escrita\ncontact          cómo hablar conmigo\nclear            borrar la pizarra\nexit             cerrar la terminal',
);

export const COMMANDS = ['help', 'whoami', 'ls', 'cat', 'play', 'cv', 'contact', 'clear', 'exit', 'sudo'] as const;

/** Letters to change, add or remove to get from one word to the other. */
export function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]));
    }
    row = next;
  }
  return row[b.length];
}

const closest = (word: string, options: readonly string[]): string | undefined => {
  const best = [...options].sort((a, b) => distance(word, a) - distance(word, b))[0];
  return best && distance(word, best) <= Math.max(1, Math.floor(best.length / 2)) ? best : undefined;
};

const normal = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

function notFound(lang: Lang, what: string, options: readonly string[], prefix = ''): Answer {
  const near = closest(what, options);
  const no = say(t(`No rep: "${what}" is not here.`, `No rep: «${what}» no está aquí.`), lang);
  const hint = near ? say(t(`Did you mean "${prefix}${near}"?`, `¿Querías decir «${prefix}${near}»?`), lang) : say(t('Try "help".', 'Prueba con «help».'), lang);
  return { lines: [no, hint] };
}

function list(lang: Lang): Answer {
  return {
    lines: chapters.flatMap(({ id, period, stations }) => [`${id}/  ${say(period, lang)}`, ...stations.map((station) => `    ${station.id}`)]),
  };
}

function show(lang: Lang, target: string): Answer {
  const everything = chapters.flatMap((chapter) => chapter.stations);
  const station = everything.find(({ id, name }) => id === target || normal(say(name, lang)) === target);
  if (station) {
    return {
      lines: [
        `# ${say(station.name, lang)}`,
        say(station.summary, lang),
        ...station.details.map((detail) => `- ${say(detail, lang)}`),
        ...(station.stack?.length ? [`[${station.stack.map((id) => say(SKILLS[id].name, lang)).join(', ')}]`] : []),
      ],
    };
  }
  const chapter = chapters.find(({ id }) => id === target);
  if (!chapter) return notFound(lang, target, [...everything.map(({ id }) => id), ...chapters.map(({ id }) => id)], 'cat ');
  const skills = uniqueSkills(chapter.stations).map((id) => say(SKILLS[id].name, lang));
  return {
    lines: [
      `# ${say(chapter.name, lang)}, ${say(chapter.period, lang)}`,
      say(chapter.summary, lang),
      ...chapter.stations.map(({ id, summary }) => `- ${id}: ${say(summary, lang)}`),
      ...(skills.length ? [`[${skills.join(', ')}]`] : []),
    ],
  };
}

const usage = (lang: Lang, name: string, sample: string): Answer => ({ lines: [`${say(t('Usage', 'Uso'), lang)}: ${name} ${sample}`] });

export function runCommand(input: string, lang: Lang): Answer {
  const [name = '', ...rest] = normal(input).split(/\s+/);
  const target = rest.join(' ').replace(/^\/|\/$/g, '');
  switch (name) {
    case '':
      return { lines: [] };
    case 'help':
      return { lines: say(HELP, lang).split('\n') };
    case 'whoami':
      return { lines: [profile.name, say(profile.title, lang), say(profile.location, lang), say(profile.summary, lang)] };
    case 'ls':
      return list(lang);
    case 'cat':
      return target ? show(lang, target) : usage(lang, 'cat', chapters[0].stations[0].id);
    case 'play': {
      const names = [...levels.map(({ id }) => id), QUICK];
      const chapter = target ? (levels.find(({ name: title }) => normal(say(title, lang)) === target)?.id ?? names.find((id) => id === target)) : names[0];
      if (!chapter) return notFound(lang, target, names, 'play ');
      return { lines: [say(t('3, 2, 1… go!', '3, 2, 1… ¡tiempo!'), lang)], effect: { kind: 'play', chapter } };
    }
    case 'cv':
      return { lines: [say(t('Opening the written version…', 'Abriendo la versión escrita…'), lang)], effect: { kind: 'cv' } };
    case 'contact':
      return { lines: [profile.email, profile.linkedin, profile.github] };
    case 'clear':
      return { lines: [], effect: { kind: 'clear' } };
    case 'exit':
      return { lines: [], effect: { kind: 'close' } };
    case 'sudo':
      if (target === 'hire joaquin') {
        return {
          lines: [say(t('Permission granted. Good decision.', 'Permiso concedido. Buena decisión.'), lang), profile.email],
          effect: { kind: 'sudo' },
        };
      }
      return { lines: [say(t('Only one thing needs sudo here: "sudo hire joaquin".', 'Aquí solo una cosa pide sudo: «sudo hire joaquin».'), lang)] };
    default:
      return notFound(lang, name, COMMANDS);
  }
}
