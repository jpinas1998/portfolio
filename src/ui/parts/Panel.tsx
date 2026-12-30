import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useCopy } from '../../i18n/lang';
import { ui } from '../../i18n/ui';
import '../../styles/panel.css';

interface PanelProps {
  title: string;
  onClose(): void;
  children: ReactNode;
  className?: string;
  /** Text of the button that closes it, when closing means something more. */
  closeLabel?: string;
}

/** The whiteboard of the box. The browser keeps the focus inside and closes it with Escape. */
export function Panel({ title, onClose, children, className = '', closeLabel }: PanelProps) {
  const tr = useCopy();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  // Before the effects of what is inside, which may want to scroll.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={`panel board ${className}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        // The key that opened it may still be down, and the focus is now on the button that closes it.
        if (event.repeat && event.key === 'Enter') event.preventDefault();
      }}
    >
      <div className="panel-body">
        <header className="panel-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="button" onClick={onClose}>
            {closeLabel ?? tr(ui.close)}
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
