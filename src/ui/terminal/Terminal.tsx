import { useEffect, useRef, useState, type FormEvent } from 'react';
import { browserStorage, SaveFile } from '../../game/save';
import { ACHIEVEMENT_IDS } from '../../game/score';
import { useCopy, useLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { runCommand } from './commands';

export interface TerminalProps {
  onClose(): void;
  onCv(): void;
  /** The name of a chapter, or of the quick course. */
  onPlay(chapter: string): void;
  onSudo?(): void;
  onKey?(): void;
}

/** From the home page there is no game to tell: the achievement waits in the saved progress. */
function rememberSudo(): void {
  const save = new SaveFile(browserStorage(), ACHIEVEMENT_IDS);
  save.data.sudo = true;
  save.write();
}

export default function Terminal({ onClose, onCv, onPlay, onSudo = rememberSudo, onKey }: TerminalProps) {
  const lang = useLang();
  const tr = useCopy();
  const [log, setLog] = useState<{ command?: string; lines: string[] }[]>([]);
  const [past, setPast] = useState<{ commands: string[]; at: number }>({ commands: [], at: 0 });
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    // In braces: it can return a promise, and React would call it as a cleanup.
    end.current?.scrollIntoView({ block: 'end' });
  }, [log]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const { lines, effect } = runCommand(text, lang);
    setLog((before) => (effect?.kind === 'clear' ? [] : [...before, { command: text, lines }]));
    if (text.trim()) setPast(({ commands }) => ({ commands: [...commands, text], at: commands.length + 1 }));
    setText('');
    if (effect?.kind === 'close') onClose();
    if (effect?.kind === 'sudo') onSudo();
    if (effect?.kind === 'cv') onCv();
    if (effect?.kind === 'play') onPlay(effect.chapter);
  };

  const recall = (step: -1 | 1) => {
    const at = Math.max(0, Math.min(past.commands.length, past.at + step));
    setPast({ ...past, at });
    setText(past.commands[at] ?? '');
  };

  return (
    <>
      <div className="terminal-log" role="log">
        <p>{tr(ui.terminalHint)}</p>
        {log.map(({ command, lines }, index) => (
          <div key={index}>
            <p className="terminal-command">$ {command}</p>
            <pre>{lines.join('\n')}</pre>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={submit}>
        <span aria-hidden="true">$</span>
        <input
          ref={input}
          value={text}
          aria-label={tr(ui.terminalHint)}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => {
            setText(event.target.value);
            onKey?.();
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            recall(event.key === 'ArrowUp' ? -1 : 1);
          }}
        />
        <button type="submit" className="button">
          {tr(ui.run)}
        </button>
      </form>
    </>
  );
}
