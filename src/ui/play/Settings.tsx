import { SKINS, type SkinId } from '../../art/skins';
import type { Game } from '../../game/game';
import type { GameState } from '../../game/game-state';
import { ACHIEVEMENTS, unlockedSkins } from '../../game/score';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { QUICK } from '../../content';
import { LangLink } from '../parts/LangLink';
import { Portrait } from './Portrait';

const playable = (Object.keys(SKINS) as SkinId[]).filter((id) => SKINS[id].playable);

export function Settings({ game, state }: { game: Game; state: GameState }) {
  const tr = useCopy();
  const { sound, skin } = state;
  const unlocked = unlockedSkins(game.save.data);
  const howToUnlock = (id: SkinId) => Object.values(ACHIEVEMENTS).find((achievement) => achievement.skin === id)?.how ?? ui.locked;
  return (
    <div className="settings">
      <fieldset>
        <legend>{tr(ui.sound)}</legend>
        {!game.audio.supported && <p>{tr(ui.soundMissing)}</p>}
        <button type="button" className="button" disabled={!game.audio.supported} onClick={() => game.setSound({ muted: !sound.muted })}>
          {tr(sound.muted ? ui.soundOn : ui.soundOff)}
        </button>
        {(['music', 'effects'] as const).map((channel) => (
          <label key={channel}>
            {tr(ui[channel])}
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              disabled={!game.audio.supported}
              value={Math.round(sound[channel] * 100)}
              onChange={(event) => game.setSound({ [channel]: Number(event.target.value) / 100 })}
            />
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>{tr(ui.character)}</legend>
        <div className="choices">
          {playable.map((id) => {
            const locked = !unlocked.includes(id);
            return (
              <label key={id} className="choice">
                <Portrait skin={id} locked={locked} />
                <span>
                  <input type="radio" name="skin" checked={skin === id} disabled={locked} onChange={() => game.setSkin(id)} />
                  {tr(SKINS[id].name)}
                </span>
                {locked && <small>{tr(howToUnlock(id))}</small>}
              </label>
            );
          })}
        </div>
      </fieldset>
      <section>
        <h3>{tr(ui.language)}</h3>
        <LangLink route={{ view: 'play', chapter: game.quick ? QUICK : game.levels[state.level].id }} className="button" />
      </section>
    </div>
  );
}
