import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';

export function Flag() {
  const tr = useCopy();
  return (
    <svg className="flag" viewBox="0 0 30 15" role="img" aria-label={tr(ui.flag)}>
      <path fill="#fff" d="M0 0h30v15H0z" />
      <path fill="#0a3a8f" d="M0 0h30v3H0zm0 6h30v3H0zm0 6h30v3H0z" />
      <path fill="#cf142b" d="m0 0 13 7.5L0 15z" />
      <path fill="#fff" d="m4.3 4.7.7 2h2l-1.6 1.2.6 2-1.7-1.2-1.7 1.2.6-2L1.600 6.700h2z" />
    </svg>
  );
}
