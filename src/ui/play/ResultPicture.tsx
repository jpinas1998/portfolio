import { useEffect, useState } from 'react';
import { profile, SITE_URL } from '../../content/profile';
import { drawResult, PICTURE, type Score } from '../../render/result';
import { useCopy, useLang } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import { routePath } from '../router';

const FILE = 'joaquin-pina-wod.png';

export interface Outcome extends Pick<Score, 'skin' | 'skills'> {
  /** Without one, the course is not finished and there is no picture. */
  level: string | null;
  figures: Score['figures'];
}

interface Picture {
  file: File;
  url: string;
}

/** It is made here, and it does not leave the browser until whoever played shares it. `undefined` while it is being drawn. */
function usePicture({ level, figures, skin, skills }: Outcome): Picture | null | undefined {
  const tr = useCopy();
  const lang = useLang();
  const [picture, setPicture] = useState<Picture | null>();
  const what = level && JSON.stringify({ title: tr(ui.shareText), name: profile.name, level, figures, address: new URL(SITE_URL).host, skin, skills, lang } satisfies Score);
  useEffect(() => {
    if (!what) return;
    let gone = false;
    let url = '';
    drawResult(JSON.parse(what) as Score).then(
      (blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setPicture({ url, file: new File([blob], FILE, { type: blob.type }) });
      },
      // The result can be read all the same.
      () => !gone && setPicture(null),
    );
    return () => {
      gone = true;
      setPicture(undefined);
      URL.revokeObjectURL(url);
    };
  }, [what]);
  return what ? picture : null;
}

/** The picture of the result, and the ways to show it to somebody. */
export function ResultPicture(outcome: Outcome) {
  const tr = useCopy();
  const lang = useLang();
  const picture = usePicture(outcome);
  const [copied, setCopied] = useState(false);
  const { level, figures } = outcome;
  const result = [level, ...figures.map(([, value]) => value)].filter(Boolean).join(', ');
  const url = SITE_URL + routePath({ lang, view: 'home' });

  const share = async () => {
    const text = `${tr(ui.shareText)} ${profile.name}: ${result}.`;
    const files = picture ? [picture.file] : [];
    try {
      if (files.length && navigator.canShare?.({ files })) await navigator.share({ text: `${text} ${url}`, files });
      else if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setCopied(true);
      }
    } catch {
      // Closing the share sheet is not an error.
    }
  };

  return (
    <figure className="finish-picture">
      {picture === undefined && <div aria-hidden="true" />}
      {picture && <img src={picture.url} width={PICTURE.width} height={PICTURE.height} alt={`${tr(ui.pictureOf)} ${result}`} />}
      <figcaption className="actions">
        <button type="button" className="button" onClick={() => void share()}>
          {tr(copied ? ui.shared : ui.share)}
        </button>
        {picture && (
          <a className="button" href={picture.url} download={FILE}>
            {tr(ui.saveImage)}
          </a>
        )}
        <a className="button" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
          {tr(ui.publish)}
        </a>
      </figcaption>
    </figure>
  );
}
