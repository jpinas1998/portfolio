import type { ComponentProps, MouseEvent } from 'react';

/** After a click the keys go back to the game; whoever uses the keyboard keeps the focus here. */
export function HudButton({ onClick, className = '', ...rest }: ComponentProps<'button'>) {
  const click = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail > 0) event.currentTarget.blur();
    onClick?.(event);
  };
  return <button type="button" className={`hud-button ${className}`} onClick={click} {...rest} />;
}
