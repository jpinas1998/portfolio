import type { Game } from '../../game/game';
import type { GameState } from '../../game/game-state';
import { TerminalPanel } from '../terminal/TerminalPanel';
import type { PanelControl } from '../use-panel';
import { Finish } from './Finish';
import { PauseMenu } from './PauseMenu';
import { StationPanel } from './StationPanel';

export type OpenPanel =
  | { kind: 'pause' }
  /** Opened from another panel, closing it goes back there. */
  | { kind: 'station'; level: number; index: number; from?: 'pause' | 'finish' }
  | { kind: 'finish' }
  | { kind: 'terminal' };

interface PanelsProps extends PanelControl<OpenPanel> {
  game: Game;
  state: GameState;
  onCv(): void;
  onHome(): void;
  /** By its name: a chapter of the whole circuit, the whole circuit or the quick course. */
  onPlay(chapter: string): void;
}

/** What opens over the game. Nobody needs it to start playing, so it is downloaded with the game already moving. */
export default function Panels({ game, state, panel, open, close, onCv, onHome, onPlay }: PanelsProps) {
  return (
    <>
      {panel?.kind === 'station' && (
        <StationPanel
          key={`${panel.level}-${panel.index}`}
          game={game}
          chapter={game.levels[panel.level]}
          index={panel.index}
          onMove={(index) => open({ ...panel, index })}
          onClose={() => (panel.from ? open({ kind: panel.from }) : close())}
        />
      )}
      {panel?.kind === 'pause' && (
        <PauseMenu
          game={game}
          state={state}
          onClose={() => close()}
          onCv={onCv}
          onLeave={onHome}
          onChapter={(level) => close(() => game.choose(level))}
          onStation={(level, index) => open({ kind: 'station', level, index, from: 'pause' })}
        />
      )}
      {panel?.kind === 'finish' && (
        <Finish
          game={game}
          onClose={() => close()}
          onRestart={() => close(() => game.restart())}
          onWhole={() => onPlay('')}
          onCv={onCv}
          onStation={(level, index) => open({ kind: 'station', level, index, from: 'finish' })}
        />
      )}
      {panel?.kind === 'terminal' && (
        <TerminalPanel
          onClose={() => close()}
          onCv={onCv}
          onPlay={onPlay}
          onSudo={() => game.hireWithSudo()}
          onKey={() => game.play('key')}
        />
      )}
    </>
  );
}
