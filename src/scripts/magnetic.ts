import { finePointer, motionAllowed } from './prefs';

/** CTAs lean towards the pointer — a physical button that wants to be pressed. */
export function initMagnetic() {
  if (!finePointer() || !motionAllowed()) return;
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const strength = 0.28;
    let rect: DOMRect | null = null;
    el.addEventListener('pointerenter', () => (rect = el.getBoundingClientRect()));
    el.addEventListener('pointermove', (e) => {
      if (!rect) rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      el.style.translate = `${dx * strength}px ${dy * strength * 1.2}px`;
    });
    el.addEventListener('pointerleave', () => {
      rect = null;
      el.style.transition = 'translate .7s cubic-bezier(.34,1.56,.64,1), transform .35s, box-shadow .35s, background-color .3s';
      el.style.translate = '0px 0px';
      setTimeout(() => (el.style.transition = ''), 700);
    });
  });
}
