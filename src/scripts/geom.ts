/**
 * Document-flow geometry, measured once per reflow and shared by every scroll-linked effect.
 * Reading a rect inside a scroll handler forces the browser to recalculate style and layout in
 * the middle of the frame — with several handlers that is several layouts per frame, which is
 * what made phones stutter. Here each tracked element gets its document offset and height when
 * the page reflows (resize, fonts, an accordion opening); while scrolling, positions are plain
 * arithmetic: top on screen = box.top − scrollY.
 * Held and sticky blocks are measured where the flow puts them (html.fx-measure releases them
 * for the duration of the read), so the numbers do not depend on the scroll position.
 */
export type Box = { top: number; height: number };

const boxes = new Map<HTMLElement, Box>();
const subs = new Set<() => void>();
const html = document.documentElement;
let dirty = true;
let wired = false;
let queued = false;

function measure() {
  dirty = false;
  html.classList.add('fx-measure');
  const sy = window.scrollY;
  for (const [el, box] of boxes) {
    const r = el.getBoundingClientRect();
    box.top = r.top + sy;
    box.height = r.height;
  }
  html.classList.remove('fx-measure');
}

function invalidate() {
  dirty = true;
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    ensure();
    subs.forEach((fn) => fn());
  });
}

function wire() {
  if (wired) return;
  wired = true;
  const ro = new ResizeObserver(invalidate);
  const main = document.getElementById('main');
  if (main) ro.observe(main);
  ro.observe(document.body);
  addEventListener('resize', invalidate, { passive: true });
  addEventListener('load', invalidate, { once: true });
  document.fonts?.ready.then(invalidate);
}

/** Start tracking an element; the returned box is updated in place on every re-measure. */
export function track(el: HTMLElement): Box {
  let box = boxes.get(el);
  if (!box) {
    box = { top: 0, height: 0 };
    boxes.set(el, box);
    dirty = true;
    wire();
  }
  return box;
}

/** Call before using boxes: measures if something changed since the last time. */
export function ensure() {
  if (dirty) measure();
}

/** Runs after each re-measure (the page reflowed): recompute whatever depends on positions. */
export function onMeasure(fn: () => void) {
  subs.add(fn);
}
