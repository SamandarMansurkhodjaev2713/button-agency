/**
 * Cross-document View Transitions with a "press" reveal: the next page grows as a circle from the
 * point where the visitor clicked. Native API (Chrome/Edge/Safari 18.2+); other browsers navigate normally.
 */
const KEY = 'button-vt';

export function initTransitions() {
  document.addEventListener(
    'pointerdown',
    (e) => {
      const a = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a) return;
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ x: (e.clientX / innerWidth) * 100, y: (e.clientY / innerHeight) * 100 }));
      } catch {}
    },
    { passive: true },
  );

  addEventListener('pagereveal', ((e: any) => {
    if (!e.viewTransition) return;
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const { x, y } = JSON.parse(raw);
        document.documentElement.style.setProperty('--vt-x', `${x}%`);
        document.documentElement.style.setProperty('--vt-y', `${y}%`);
        sessionStorage.removeItem(KEY);
      }
    } catch {}
  }) as EventListener);
}
