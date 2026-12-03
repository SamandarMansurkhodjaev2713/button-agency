import Lenis from 'lenis';

type ScrollFn = (y: number, velocity: number) => void;
const subs = new Set<ScrollFn>();
let lenis: Lenis | null = null;
let y = window.scrollY;
let velocity = 0;
let raf = 0;

export const onScroll = (fn: ScrollFn) => {
  subs.add(fn);
  fn(y, 0);
  return () => subs.delete(fn);
};
export const getScroll = () => y;
export const getVelocity = () => velocity;
export const getLenis = () => lenis;

const notify = () => subs.forEach((fn) => fn(y, velocity));

/** rAF tick subscribers (used by scroll-linked effects); only runs while something listens. */
type TickFn = (t: number) => void;
const ticks = new Set<TickFn>();
export const onTick = (fn: TickFn) => {
  ticks.add(fn);
  start();
  return () => ticks.delete(fn);
};

// The loop sleeps once Lenis has settled and nobody needs ticks, so an idle page renders no frames.
// Any input that can start a scroll wakes it again.
let idle = 0;
function loop(t: number) {
  lenis?.raf(t);
  ticks.forEach((fn) => fn(t));
  idle = lenis?.isScrolling || ticks.size ? 0 : idle + 1;
  raf = idle > 30 ? 0 : requestAnimationFrame(loop);
}
function start() {
  idle = 0;
  if (!raf) raf = requestAnimationFrame(loop);
}

export function initSmooth(enabled: boolean) {
  if (enabled && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true, syncTouch: false });
    lenis.on('scroll', (e: Lenis) => {
      y = e.scroll;
      velocity = e.velocity;
      notify();
    });
    start();
    for (const type of ['wheel', 'keydown', 'pointerdown', 'touchstart', 'scroll'] as const)
      addEventListener(type, start, { passive: true, capture: true });
    // anchor links go through Lenis for consistent easing
    document.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest?.('a[href*="#"]') as HTMLAnchorElement | null;
      if (!a || a.hasAttribute('data-lead') || a.hasAttribute('data-scroll-top')) return;
      const u = new URL(a.href);
      if (u.pathname !== location.pathname || !u.hash || u.hash === '#') return;
      const target = document.getElementById(decodeURIComponent(u.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      lenis!.scrollTo(target, { offset: -80 });
      start();
      history.replaceState(null, '', u.hash);
    });
  } else {
    addEventListener(
      'scroll',
      () => {
        const ny = window.scrollY;
        velocity = ny - y;
        y = ny;
        notify();
      },
      { passive: true },
    );
  }
}

export function scrollTo(target: number | HTMLElement) {
  if (lenis) {
    lenis.scrollTo(target as any, { offset: typeof target === 'number' ? 0 : -80 });
    start();
  }
  else if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' });
  else target.scrollIntoView({ behavior: 'smooth' });
}

export const stopScroll = () => lenis?.stop();
export const startScroll = () => {
  lenis?.start();
  start();
};
