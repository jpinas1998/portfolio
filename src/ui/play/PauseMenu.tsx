import { useState } from 'react';
import type { Game } from '../../game/game';
import type { GameState } from '../../game/game-state';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Panel } from '../parts/Panel';
import { Achievements } from './Achievements';
import { Controls } from './Controls';
import { MapTab } from './MapTab';
import { Settings } from './Settings';
import '../../styles/pause.css';

interface PauseMenuProps {
  game: Game;
  state: GameState;
  onClose(): void;
  onCv(): void;
  onLeave(): void;
  onChapter(level: number): void;
  onStation(level: number, index: number): void;
}

const TABS = ['map', 'settings', 'achievements', 'controls'] as const;

export function PauseMenu({ game, state, onClose, onCv, onLeave, onChapter, onStation }: PauseMenuProps) {
  const tr = useCopy();
  const [tab, setTab] = useState<(typeof TABS)[number]>('map');
  return (
    <Panel title={tr(ui.paused)} onClose={onClose} closeLabel={tr(ui.resume)} className="pause-panel">
      <div className="tabs" role="tablist">
        {TABS.map((id) => (
          <button
            key={id}
            id={`tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls="tab-panel"
            onClick={() => setTab(id)}
          >
            {tr(ui[id])}
          </button>
        ))}
      </div>
      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="tab-panel" tabIndex={0}>
        {tab === 'map' && <MapTab game={game} current={state.level} onChapter={onChapter} onStation={onStation} />}
        {tab === 'settings' && <Settings game={game} state={state} />}
        {tab === 'achievements' && <Achievements game={game} />}
        {tab === 'controls' && <Controls />}
      </div>
      <p className="actions">
        <button type="button" className="button" onClick={onCv}>
          {tr(ui.readCv)}
        </button>
        <button type="button" className="button" onClick={onLeave}>
          {tr(ui.leave)}
        </button>
      </p>
    </Panel>
  );
}
