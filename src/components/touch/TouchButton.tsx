import type { ReactNode } from 'react';

/**
 * A button that also works while other fingers are on the screen, where browsers send no click.
 * The click that would follow is cancelled, because by then something else may be under the finger.
 */
export function TouchButton({ className, onPress, children }: { className: string; onPress: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={onPress}
      onTouchEnd={(event) => {
        event.preventDefault();
        onPress();
      }}
    >
      {children}
    </button>
  );
}
