import { motionAllowed } from './prefs';
import { ensure, onMeasure, track, type Box } from './geom';
import { getScroll, onScroll } from './smooth';

/**
 * Scroll-linked progress for a handful of elements. Each [data-progress] element receives
 * --p (0 → 1) as it travels through the viewport; CSS does the rest (parallax, fills, pinned tracks).
 * Positions come from geometry measured once per reflow (see geom.ts), so a scroll frame reads
 * nothing from the layout: it is arithmetic and a few style writes for the elements near the
 * viewport. An idle page runs no per-frame JavaScript.
 */
type Item = {
  el: HTMLElement;
  mode: string;
  last: number;
  visible: boolean;
  prev: HTMLElement | null;
  steps: HTMLElement[];
  active: number;
  state: number;
  /** where the element sits in the document flow (shared, measured on reflow) */
  box: Box;
  /** position in the current frame */
  rt: number;
  rh: number;
};

/** the rendered element before `el` (components leave <script>/<style> tags between sections) */
function prevSection(el: HTMLElement) {
  let p = el.previousElementSibling as HTMLElement | null;
  while (p && (p.tagName === 'SCRIPT' || p.tagName === 'STYLE' || !p.offsetHeight)) p = p.previousElementSibling as HTMLElement | null;
  return p;
}

export function initScrollFx() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-progress]')];
  if (!els.length) return;
  const items: Item[] = els.map((el) => ({
    el,
    mode: el.dataset.progress || 'view',
    last: -1,
    visible: false,
    // "cover": the section slides over the one before it, which recedes (--cover on it)
    prev: el.dataset.progress === 'cover' ? prevSection(el) : null,
    steps: el.dataset.progress === 'pin' ? [...el.querySelectorAll<HTMLElement>('[data-step]')] : [],
    active: -1,
    state: -1,
    box: track(el),
    rt: 0,
    rh: 0,
  }));

  const list = items;

  // "cover" transitions: the section before a cover section is held in place (sticky at its
  // last screen) while the new one arrives over it. --h lets CSS compute the sticky offset;
  // a dim layer is added so the held section can sink into the dark.
  const moving = motionAllowed();
  const covers = items.filter((i) => i.mode === 'cover' && i.prev && i.prev.offsetHeight > 0);
  if (moving && covers.length) {
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) (e.target as HTMLElement).style.setProperty('--h', `${(e.target as HTMLElement).offsetHeight}px`);
    });
    for (const it of covers) {
      const prev = it.prev!;
      prev.dataset.hold = it.el.dataset.enter || 'sheet';
      // a dark section arriving over a dark one: the held section overheats to red first
      if (it.el.hasAttribute('data-flood')) prev.dataset.holdFlood = '';
      const dim = document.createElement('i');
      dim.className = 'hold-dim';
      dim.setAttribute('aria-hidden', 'true');
      prev.append(dim);
      ro.observe(prev);
    }
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const it = list.find((i) => i.el === e.target);
        if (it) it.visible = e.isIntersecting;
      }
      kick();
    },
    { rootMargin: '20% 0px 20% 0px' },
  );
  list.forEach((i) => io.observe(i.el));

  // scroll callbacks already run in the frame (Lenis inside rAF, native scroll before rAF),
  // so compute synchronously there; other triggers are coalesced into the next frame
  let queued = false;
  const kick = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      compute();
    });
  };

  const EPS = 0.0005;
  const compute = (sy: number = getScroll()) => {
    const vh = innerHeight;
    ensure();
    for (const it of list) {
      // cover sections are always computed: their neighbours' state must be right after a jump
      if (!it.visible && it.mode !== 'cover') {
        it.rt = NaN;
        continue;
      }
      it.rt = it.box.top - sy;
      it.rh = it.box.height;
    }
    for (const it of list) {
      if (Number.isNaN(it.rt)) continue;
      const top = it.rt;
      let p: number;
      const total = it.rh - vh;
      if (it.mode === 'cover') {
        // 0 when the top enters at the bottom, 1 when it reaches the top of the viewport
        p = (vh - top) / vh;
        // 0 not yet · 1 arriving · 2 arrived · 3 far past (the held section can be let go)
        const state = p <= 0 ? 0 : p < 1 ? 1 : p < 1.6 ? 2 : 3;
        if (state !== it.state) {
          it.state = state;
          it.el.toggleAttribute('data-entered', state >= 2);
          it.prev?.toggleAttribute('data-covering', state === 1 || state === 2);
          it.prev?.toggleAttribute('data-covered', state === 3);
        }
      } else if (it.mode === 'pin' && total > 0) {
        // sticky track: 0 when top hits viewport top, 1 when bottom hits viewport bottom
        p = -top / total;
      } else if (it.mode === 'enter' || it.mode === 'pin') {
        // (a "pin" that is not pinned on this screen, e.g. phones, reveals like "enter")
        // 0 when top enters bottom of viewport, 1 when top reaches 35% from top
        p = (vh - top) / (vh * 0.65);
      } else {
        // view: 0 entering bottom, 1 leaving top
        p = (vh - top) / (vh + it.rh);
      }
      p = Math.max(0, Math.min(1, p));
      if (Math.abs(p - it.last) > EPS || ((p === 0 || p === 1) && p !== it.last)) {
        if (it.mode === 'cover') {
          it.el.style.setProperty('--c', p.toFixed(4));
          it.prev?.style.setProperty('--cover', p.toFixed(4));
        } else it.el.style.setProperty('--p', p.toFixed(4));
        it.last = p;
        if (it.steps.length) steps(it, p);
      }
    }
  };

  // pinned step sequences: each [data-step] gets --sp (0 → 1 across its own slot)
  const steps = (it: Item, p: number) => {
    const n = it.steps.length;
    const s = Math.min(n - 0.0001, p * n);
    it.steps.forEach((st, i) => st.style.setProperty('--sp', Math.max(0, Math.min(1, s - i)).toFixed(3)));
    const a = Math.floor(s);
    if (a !== it.active) {
      it.active = a;
      it.el.dataset.active = String(a);
      it.steps.forEach((st, i) => st.classList.toggle('is-active', i === a));
    }
  };

  if (!motionAllowed()) {
    items.forEach((it) => {
      it.el.style.setProperty('--p', it.mode === 'pin' ? '0' : '1');
      it.el.style.setProperty('--c', '1');
    });
    // pinned tracks still need progress for horizontal scroll to be reachable
    if (!items.some((i) => i.mode === 'pin')) return;
  }
  onScroll((y) => compute(y));
  onMeasure(() => compute());
}
