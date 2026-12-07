import { finePointer, motionAllowed, onMotionChange } from './prefs';

/**
 * Custom cursor for fine pointers. Two parts: a dot that sits exactly on the pointer (no lag —
 * it is the real hit point) and a ring that trails it and stretches along the direction of travel.
 * The ring opens over anything pressable, becomes a labelled red disc over [data-cursor] targets
 * ("Open", "Read"…), turns into a caret in text fields, and answers every click with a pulse —
 * the brand is a button, so pressing has to feel like something.
 *
 * The native cursor is hidden only after the first real mouse move, and comes back the moment
 * the visitor turns motion off or switches to touch.
 */
const PRESSABLE = 'a, button, [role="button"], summary, label, select, input[type="checkbox"], input[type="radio"], input[type="submit"], [data-press]';
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="range"]), textarea, [contenteditable="true"]';

export function initCursor() {
  if (!finePointer()) return;
  const html = document.documentElement;
  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<div class="cursor__ring"><i></i></div><div class="cursor__disc"><span class="cursor__label"></span></div><div class="cursor__dot"><i></i></div>';
  const [ring, disc, dot] = el.children as unknown as HTMLElement[];
  const label = disc.firstElementChild as HTMLElement;
  // the menu and the lead dialog live in the top layer; the cursor has to be able to climb above them
  const canTop = typeof el.showPopover === 'function';
  if (canTop) el.setAttribute('popover', 'manual');
  document.body.append(el);
  const raise = () => {
    if (!canTop) return;
    try {
      if (el.matches(':popover-open')) el.hidePopover();
      el.showPopover();
    } catch {}
  };
  raise();

  let x = -100,
    y = -100,
    tx = -100,
    ty = -100,
    raf = 0,
    shown = false,
    enabled = motionAllowed(),
    state = '',
    layer: Element | null = null;

  const loop = () => {
    const dx = tx - x;
    const dy = ty - y;
    x += dx * 0.2;
    y += dy * 0.2;
    // stretch along the travel direction; settles back to a circle as the ring catches up
    const speed = Math.hypot(dx, dy);
    const s = state ? 0 : Math.min(speed / 260, 0.34);
    const a = s > 0.01 ? Math.atan2(dy, dx) : 0;
    ring.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${a.toFixed(3)}rad) scale(${(1 + s).toFixed(3)},${(1 - s * 0.6).toFixed(3)})`;
    disc.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    raf = speed > 0.2 ? requestAnimationFrame(loop) : 0;
  };

  const read = (t: Element | null) => {
    const hit = t?.closest?.('[data-cursor]') as HTMLElement | null;
    const text = hit?.dataset.cursor;
    const next = text ? 'label' : t?.closest?.(TEXT) ? 'text' : t?.closest?.(PRESSABLE) ? 'link' : '';
    if (text && label.textContent !== text) label.textContent = text;
    if (next !== state) {
      if (state) el.classList.remove(`is-${state}`);
      if (next) el.classList.add(`is-${next}`);
      state = next;
    }
    el.classList.toggle('is-red', !!t?.closest?.('[data-theme="red"]'));
    const top = t?.closest?.('dialog, [popover]') ?? null;
    if (top !== layer) {
      layer = top;
      if (top) raise();
    }
  };

  const hide = () => {
    shown = false;
    el.classList.remove('is-on');
    html.classList.remove('has-cursor');
  };

  addEventListener(
    'pointermove',
    (e) => {
      if (!enabled) return;
      if (e.pointerType !== 'mouse') {
        if (shown) hide();
        return;
      }
      tx = e.clientX;
      ty = e.clientY;
      dot.style.transform = `translate3d(${tx}px,${ty}px,0)`;
      if (!shown) {
        shown = true;
        x = tx;
        y = ty;
        el.classList.add('is-on');
        html.classList.add('has-cursor');
      }
      read(e.target as Element | null);
      if (!raf) raf = requestAnimationFrame(loop);
    },
    { passive: true },
  );
  // content moves under a still pointer while scrolling: re-check what is below it
  addEventListener(
    'scroll',
    () => {
      if (shown) read(document.elementFromPoint(tx, ty));
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', hide);
  addEventListener('blur', hide);
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') el.classList.add('is-down');
  });
  addEventListener('pointerup', () => {
    if (!el.classList.contains('is-down')) return;
    el.classList.remove('is-down', 'is-pulse');
    void ring.offsetWidth; // restart the pulse
    el.classList.add('is-pulse');
  });
  onMotionChange((allowed) => {
    enabled = allowed;
    if (!allowed) hide();
  });
}
