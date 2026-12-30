import { useCopy, useLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';

/** How far the best time is, with its sign and in words: the colour only underlines it. */
export function Gap({ seconds }: { seconds: number }) {
  const tr = useCopy();
  const lang = useLang();
  const tenths = Math.round(seconds * 10) / 10;
  const figure = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, signDisplay: 'exceptZero' }).format(tenths);
  return (
    <span className="gap" data-ahead={tenths <= 0}>
      {tenths ? (
        <>
          {figure} s, {tr(tenths < 0 ? ui.faster : ui.slower)} <span className="gap-than">{tr(ui.thanBest)}</span>
        </>
      ) : (
        tr(ui.likeBest)
      )}
    </span>
  );
}
