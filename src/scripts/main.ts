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
  const hdr = document.querySelector<HTMLElement>('[data-header]');
  // page metrics are read when the page reflows, never inside the scroll handler
  let max = 0,
    threshold = 480,
    sp = -1;
  const measure = () => {
    max = document.documentElement.scrollHeight - innerHeight;
    threshold = hero ? Math.min(hero.offsetHeight, innerHeight) * 0.6 : 480;
  };
  measure();
  let queued = false;
  const refresh = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      measure();
    });
  };
  new ResizeObserver(refresh).observe(document.body);
  addEventListener('resize', refresh, { passive: true });
  onScroll((y) => {
    html.classList.toggle('is-scrolled', y > 40);
    const down = y > last + 4;
    const up = y < last - 4;
    // scrolling down folds the header to brand dot + actions; scrolling up unfolds it
    if (y > 320 && down) html.classList.add('hdr-min');
    else if (up || y < 320) html.classList.remove('hdr-min');
    last = y;
    const p = max > 0 ? Math.round(Math.min(1, Math.max(0, y / max)) * 200) / 200 : 0;
    if (p !== sp) {
      sp = p;
      hdr?.style.setProperty('--sp', String(p));
    }
    const nearEnd = y > max - 220;
    html.classList.toggle('show-mbar', y > threshold && !nearEnd);
  });
  initMobileBar();
  document.querySelectorAll<HTMLAnchorElement>('[data-scroll-top]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      scrollTo(0);
      (document.getElementById('main') as HTMLElement | null)?.focus({ preventScroll: true });
    }),
  );
}

/**
 * The phone action bar must never sit on top of what it offers: it steps aside while the closing
 * band, a lead form or the footer (which carries the same contacts) is on screen, and while the
 * keyboard is open.
 */
function initMobileBar() {
  if (!document.querySelector('[data-mobile-bar]')) return;
  const forms = document.querySelectorAll<HTMLElement>('#brief, #lead-form, [data-lead-form], [data-footer]');
  const seen = new Set<Element>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
      html.classList.toggle('mbar-form', seen.size > 0);
    },
    { rootMargin: '-12% 0px -12% 0px' },
  );
  forms.forEach((f) => io.observe(f));
  const typing = (e: Event) => (e.target as HTMLElement | null)?.matches?.('input:not([type="checkbox"]):not([type="radio"]), textarea, select');
  document.addEventListener('focusin', (e) => typing(e) && html.classList.add('mbar-typing'));
  document.addEventListener('focusout', () => html.classList.remove('mbar-typing'));
}

/** The pill in the header nav: rests on the current page, follows the pointer and keyboard focus. */
function initNavPill() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!nav) return;
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a')];
  const current = links.find((a) => a.getAttribute('aria-current') === 'page') ?? null;
  const place = (a: HTMLAnchorElement | null, hot: boolean) => {
    links.forEach((l) => l.toggleAttribute('data-on', hot && l === a));
    nav.toggleAttribute('data-hot', hot && !!a);
    if (!a) return nav.removeAttribute('data-ind');
    const box = nav.getBoundingClientRect();
    const r = a.getBoundingClientRect();
    if (!box.width) return;
    nav.style.setProperty('--x', `${r.left - box.left}px`);
    nav.style.setProperty('--w', `${r.width}px`);
    if (!nav.hasAttribute('data-ind')) {
      void nav.offsetWidth; // land in place first, then fade in (no slide from the corner)
      nav.setAttribute('data-ind', '');
    }
  };
  const rest = () => place(current, false);
  links.forEach((a) => {
    a.addEventListener('pointerenter', () => place(a, true));
    a.addEventListener('focus', () => place(a, true));
  });
  nav.addEventListener('pointerleave', rest);
  nav.addEventListener('focusout', (e) => {
    if (!nav.contains(e.relatedTarget as Node | null)) rest();
  });
  rest();
  document.fonts?.ready.then(rest);
  addEventListener('resize', rest, { passive: true });
}

/** Full-screen menu: section panels follow hover and focus; Tashkent time ticks while it is open. */
function initMenu() {
  const menu = document.getElementById('site-menu') as (HTMLElement & { hidePopover?: () => void }) | null;
  if (!menu) return;
  // close when one of its links is used (same-page anchors, lead dialog)
  menu.querySelectorAll('a, [data-lead]').forEach((el) => el.addEventListener('click', () => menu.hidePopover?.()));

  const items = [...menu.querySelectorAll<HTMLElement>('[data-menu-item]')];
  const initial = items.find((li) => li.hasAttribute('data-on')) ?? items[0];
  const open = (li: HTMLElement) => items.forEach((x) => x.toggleAttribute('data-on', x === li));
  items.forEach((li) => {
    li.addEventListener('pointerenter', () => open(li));
    li.addEventListener('focusin', () => open(li));
  });

  const clock = menu.querySelector<HTMLElement>('[data-clock]');
  const out = clock?.querySelector<HTMLElement>('[data-clock-time]');
  let timer = 0;
  const tick = () => {
    if (!clock || !out) return;
    try {
      out.textContent = new Intl.DateTimeFormat(clock.dataset.clock, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Tashkent' }).format(new Date());
      clock.hidden = false;
    } catch {}
  };
  menu.addEventListener('toggle', (e) => {
    clearInterval(timer);
    if ((e as ToggleEvent).newState === 'open') {
      tick();
      timer = window.setInterval(tick, 15000);
    } else if (initial) open(initial);
  });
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
  initNavPill();
  initMenu();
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
