import { describe, expect, it } from 'vitest';
import { levels } from '../../content';
import { profile } from '../../content/profile';
import { LANGS } from '../../i18n/text';
import { COMMANDS, distance, runCommand } from './commands';

describe.each(LANGS)('terminal in %s', (lang) => {
  const run = (input: string) => runCommand(input, lang);

  it('explains every command but the secret one', () => {
    const help = run('help').lines.join('\n');
    for (const command of COMMANDS) expect(help.includes(command)).toBe(command !== 'sudo');
  });

  it('answers who it is and lists every chapter', () => {
    expect(run('whoami').lines).toContain(profile.name);
    const list = run('ls').lines.join('\n');
    for (const { id, stations } of levels) {
      expect(list).toContain(id);
      for (const station of stations) expect(list).toContain(station.id);
    }
  });

  it('reads projects and chapters, with or without capitals and slashes', () => {
    expect(run('cat voltia').lines.join(' ')).toContain('Vue.js');
    expect(run('CAT Voltia').lines).toEqual(run('cat voltia').lines);
    expect(run('cat kods/').lines[0]).toContain('KODS');
  });

  it('plays, opens the CV and gets hired', () => {
    expect(run('play etreew').effect).toEqual({ kind: 'play', chapter: 'etreew' });
    expect(run('play').effect).toEqual({ kind: 'play', chapter: levels[0].id });
    expect(run('cv').effect).toEqual({ kind: 'cv' });
    expect(run('sudo hire joaquin').effect).toEqual({ kind: 'sudo' });
    expect(run('sudo hire Joaquín').effect).toEqual({ kind: 'sudo' });
    expect(run('sudo rm -rf /').effect).toBeUndefined();
  });

  it('suggests the closest thing when it does not know a word', () => {
    expect(run('hlep').lines[1]).toContain('help');
    expect(run('play etrew').lines[1]).toContain('play etreew');
    expect(run('cat volta').lines[1]).toContain('cat voltia');
    expect(run('xylophone').lines[1]).toContain('help');
  });

  it('says nothing to an empty line', () => {
    expect(run('   ')).toEqual({ lines: [] });
  });
});

it('measures how far two words are', () => {
  expect([distance('kods', 'kods'), distance('kosd', 'kods'), distance('', 'abc')]).toEqual([0, 2, 3]);
});
