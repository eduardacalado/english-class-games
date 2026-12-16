import { useEffect, useRef } from 'react';

export function useHeartAnimation(filled: boolean) {
  const heart = useRef<SVGSVGElement>(null);
  const wasFilled = useRef(filled);

  useEffect(() => {
    if (wasFilled.current === filled) return;
    wasFilled.current = filled;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const peak = filled ? 1.2 : 0.82;
    const animation = heart.current?.animate([
      { transform: 'scale(1)' }, { transform: `scale(${peak})` }, { transform: 'scale(1)' },
    ], { duration: 300, easing: 'ease-out' });
    return () => animation?.cancel();
  }, [filled]);

  return heart;
}

export function useBackpackPanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const showBackpack = () => dialog.current?.showModal();
  const closeBackpack = () => dialog.current?.close();
  const restoreFocus = () => trigger.current?.focus({ preventScroll: true });
  return { dialog, trigger, showBackpack, closeBackpack, restoreFocus };
}
