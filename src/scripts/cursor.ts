import { finePointer, motionAllowed } from './prefs';

/**
 * Custom cursor for fine pointers: a small red dot that trails the pointer and swells into a
 * labelled disc over [data-cursor] targets ("Open", "Read"…). The native cursor stays visible —
 * this is an accent, not a replacement — and it only animates while the pointer moves.
 */
export function initCursor() {
  if (!finePointer() || !motionAllowed()) return;
  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<span class="cursor__label"></span>';
  document.body.append(el);
  const label = el.firstElementChild as HTMLElement;

  let x = -100,
    y = -100,
    tx = -100,
    ty = -100,
    raf = 0,
    shown = false,
    target: Element | null = null;
  const loop = () => {
    x += (tx - x) * 0.2;
    y += (ty - y) * 0.2;
    el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(loop) : 0;
  };
  const setTarget = (t: Element | null) => {
    if (t === target) return;
    target = t;
    const text = (t as HTMLElement | null)?.dataset.cursor;
    if (text) label.textContent = text;
    el.classList.toggle('is-label', !!text);
  };
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) {
        shown = true;
        x = tx;
        y = ty;
        el.classList.add('is-on');
      }
      setTarget((e.target as Element | null)?.closest?.('[data-cursor]') ?? null);
      if (!raf) raf = requestAnimationFrame(loop);
    },
    { passive: true },
  );
  // content moves under a still pointer while scrolling: re-check what is below it
  addEventListener(
    'scroll',
    () => {
      if (shown) setTarget(document.elementFromPoint(tx, ty)?.closest('[data-cursor]') ?? null);
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => {
    shown = false;
    el.classList.remove('is-on');
  });
  addEventListener('pointerdown', () => el.classList.add('is-down'));
  addEventListener('pointerup', () => el.classList.remove('is-down'));
}
