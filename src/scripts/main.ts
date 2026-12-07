/**
 * Client runtime. Everything here is progressive enhancement: the HTML is complete without it.
 * Budget: one small bundle shared by all pages; the WebGL hero is a separate lazy chunk.
 */
import { initSmooth, onScroll, scrollTo } from './smooth';
import { initReveal } from './reveal';
import { initTheme } from './theme';
import { initMagnetic } from './magnetic';
import { initLead } from './lead';
import { initTransitions } from './transitions';
import { initMotionToggle, motionAllowed } from './prefs';
import { initCounters } from './counters';
import { initAnalytics } from './analytics';
import { initScrollFx } from './scrollfx';
import { initCursor } from './cursor';

const html = document.documentElement;

function initHeader() {
  let last = 0;
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  onScroll((y) => {
    html.classList.toggle('is-scrolled', y > 40);
    const down = y > last + 4;
    const up = y < last - 4;
    if (y > 320 && down && !document.querySelector('#site-menu:popover-open')) html.classList.add('hdr-hidden');
    else if (up || y < 320) html.classList.remove('hdr-hidden');
    last = y;
    const threshold = hero ? hero.offsetHeight * 0.6 : 480;
    const nearEnd = y + innerHeight > document.documentElement.scrollHeight - 220;
    html.classList.toggle('show-mbar', y > threshold && !nearEnd);
  });
  document.querySelectorAll<HTMLAnchorElement>('[data-scroll-top]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      scrollTo(0);
      (document.getElementById('main') as HTMLElement | null)?.focus({ preventScroll: true });
    }),
  );
  // close the popover menu when one of its links is used (same-page anchors)
  const menu = document.getElementById('site-menu') as (HTMLElement & { hidePopover?: () => void }) | null;
  menu?.querySelectorAll('a, [data-lead]').forEach((el) => el.addEventListener('click', () => menu.hidePopover?.()));
}

function initLangMemory() {
  document.querySelectorAll<HTMLAnchorElement>('[data-lang-switch]').forEach((a) =>
    a.addEventListener('click', () => {
      try {
        localStorage.setItem('button-lang', a.dataset.langSwitch!);
      } catch {}
    }),
  );
}

async function initPageModules() {
  if (document.querySelector('[data-attention]')) {
    const run = () => import('./attention').then((m) => m.initAttention());
    if ('requestIdleCallback' in window) (window as any).requestIdleCallback(run, { timeout: 600 });
    else setTimeout(run, 300);
  }
  if (document.querySelector('[data-goals]')) import('./goals').then((m) => m.initGoals());
  if (document.querySelector('[data-filter]')) import('./filter').then((m) => m.initFilter());
  initEagerTracks();
}

/**
 * Marquee logos move in sideways, which native lazy-loading does not anticipate (tiles arrive
 * blank). Keep them lazy for first paint, then load the whole track once it nears the viewport.
 */
function initEagerTracks() {
  const tracks = document.querySelectorAll<HTMLElement>('[data-eager-near]');
  if (!tracks.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => (img.loading = 'eager'));
        io.unobserve(e.target);
      }
    },
    { rootMargin: '800px 0px' },
  );
  tracks.forEach((t) => io.observe(t));
}

function boot() {
  initMotionToggle();
  initSmooth(motionAllowed());
  initHeader();
  initTheme();
  initReveal();
  initScrollFx();
  initCounters();
  initMagnetic();
  initCursor();
  initLead();
  initTransitions();
  initLangMemory();
  initAnalytics();
  initPageModules();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
