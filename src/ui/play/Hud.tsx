import type { Chapter } from '../../content';
import { BAR_KG } from '../../content/skills';
import type { Game } from '../../game/game';
import type { GameState } from '../../game/game-state';
import { timeCap } from '../../game/score';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { Icon } from '../parts/Icon';
import { clock } from './clock';
import { HudButton } from './HudButton';
import { Progress } from './Progress';
import '../../styles/hud.css';

interface HudProps {
  game: Game;
  state: GameState;
  chapter: Chapter;
  onCv(): void;
  onPause(): void;
}

export function Hud({ game, state, chapter, onCv, onPause }: HudProps) {
  const tr = useCopy();
  const { sound, results, seconds } = state;
  const { supported } = game.audio;
  const soundLabel = tr(!supported ? ui.soundMissing : sound.muted ? ui.soundOn : ui.soundOff);
  const cap = timeCap(results.length, game.quick);
  return (
    <header className="hud">
      <div className="hud-progress">
        <Progress stops={game.course.stops} state={state} />
        <p>
          <strong>{results.filter((result) => !result).length}</strong> {tr(ui.toGo)}
        </p>
      </div>
      <p className="hud-chapter">
        <strong>{tr(chapter.name)}</strong> <span>{tr(chapter.role)}</span> <span>{tr(chapter.period)}</span>
      </p>
      <p className="hud-clock" data-late={seconds >= cap} aria-label={`${tr(ui.time)}: ${clock(seconds)} / ${clock(cap)}`}>
        {clock(seconds)} <small>/ {clock(cap)}</small>
      </p>
      <p className="hud-weight" aria-label={`${tr(ui.weight)}: ${state.kg} kg`}>
        <i data-load={Math.min(2, Math.ceil((state.kg - BAR_KG) / 100))} aria-hidden="true" />
        {state.kg} kg
      </p>
      <div className="hud-buttons">
        <HudButton onClick={onCv}>{tr(ui.cv)}</HudButton>
        <HudButton
          aria-label={soundLabel}
          title={soundLabel}
          disabled={!supported}
          onClick={() => game.setSound({ muted: !sound.muted })}
        >
          <Icon name={sound.muted || !supported ? 'muted' : 'sound'} />
        </HudButton>
        <HudButton aria-label={tr(ui.pause)} title={tr(ui.pause)} onClick={onPause}>
          <Icon name="pause" />
        </HudButton>
      </div>
    </header>
  );
}
