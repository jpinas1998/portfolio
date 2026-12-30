import { useEffect, useState } from 'react';
import { readPhone } from '../../content/profile';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';

/** The number is not in the page until somebody asks for it, and without JavaScript there is no button. */
export function Phone({ className }: { className?: string }) {
  const tr = useCopy();
  const [ready, setReady] = useState(false);
  const [phone, setPhone] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- it has to differ from the HTML made when building
  useEffect(() => setReady(true), []);
  if (!ready) return null;
  if (phone) return <a href={`tel:${phone.replaceAll(' ', '')}`}>{phone}</a>;
  return (
    <button type="button" className={className} onClick={() => setPhone(readPhone())}>
      {tr(ui.showPhone)}
    </button>
  );
}
