const html = document.documentElement;
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

export const motionAllowed = () => !mq.matches && !html.classList.contains('motion-off');

type Listener = (allowed: boolean) => void;
const listeners = new Set<Listener>();
export const onMotionChange = (fn: Listener) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const emit = () => listeners.forEach((fn) => fn(motionAllowed()));
mq.addEventListener?.('change', emit);

export function initMotionToggle() {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]');
  const sync = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(html.classList.contains('motion-off'))));
  sync();
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      html.classList.toggle('motion-off');
      try {
        localStorage.setItem('button-motion', html.classList.contains('motion-off') ? 'off' : 'on');
      } catch {}
      sync();
      emit();
    }),
  );
}

export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
