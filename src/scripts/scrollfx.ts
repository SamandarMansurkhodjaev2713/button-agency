import { motionAllowed } from './prefs';
import { onTick } from './smooth';

/**
 * Scroll-linked progress for a handful of elements. Each [data-progress] element receives
 * --p (0 → 1) as it travels through the viewport; CSS does the rest (parallax, fills, pinned tracks).
 * Only elements near the viewport are measured each frame.
 */
type Item = { el: HTMLElement; mode: string; last: number; visible: boolean };

export function initScrollFx() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-progress]')];
  if (!els.length) return;
  const items: Item[] = els.map((el) => ({ el, mode: el.dataset.progress || 'view', last: -1, visible: false }));

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const it = items.find((i) => i.el === e.target);
        if (it) it.visible = e.isIntersecting;
      }
    },
    { rootMargin: '20% 0px 20% 0px' },
  );
  items.forEach((i) => io.observe(i.el));

  const compute = () => {
    const vh = innerHeight;
    for (const it of items) {
      if (!it.visible) continue;
      const r = it.el.getBoundingClientRect();
      let p: number;
      if (it.mode === 'pin') {
        // sticky track: 0 when top hits viewport top, 1 when bottom hits viewport bottom
        const total = r.height - vh;
        p = total > 0 ? -r.top / total : 0;
      } else if (it.mode === 'enter') {
        // 0 when top enters bottom of viewport, 1 when top reaches 35% from top
        p = (vh - r.top) / (vh * 0.65);
      } else {
        // view: 0 entering bottom, 1 leaving top
        p = (vh - r.top) / (vh + r.height);
      }
      p = Math.max(0, Math.min(1, p));
      if (Math.abs(p - it.last) > 0.0005) {
        it.el.style.setProperty('--p', p.toFixed(4));
        it.last = p;
      }
    }
  };

  if (!motionAllowed()) {
    items.forEach((it) => it.el.style.setProperty('--p', it.mode === 'pin' ? '0' : '1'));
    // pinned tracks still need progress for horizontal scroll to be reachable
    if (items.some((i) => i.mode === 'pin')) onTick(compute);
    return;
  }
  onTick(compute);
}
