/**
 * Analytics stays dormant until IDs are set in src/config/site.ts, and loads only on the production
 * host (see analytics.host) — local builds and previews never send data.
 * Tags load after the page is idle (or first interaction) so they never compete with LCP/INP.
 * Conversion events:
 *   dataLayer: { event: 'generate_lead', lead_source, lead_context, lead_id }
 *   dataLayer: { event: 'contact_click', channel: 'phone' | 'telegram' | 'instagram' | 'email', page }
 *   dataLayer: { event: 'lead_submit' } (the name the previous site used)
 *   Meta Pixel: Lead · Yandex Metrika: reachGoal('lead')
 */
type Cfg = { gtm?: string; ga4?: string; ads?: string; pixels?: string[]; ym?: string };
declare global {
  interface Window {
    __buttonAnalytics?: Cfg;
    dataLayer: unknown[];
    fbq?: (...a: unknown[]) => void;
    ym?: (...a: unknown[]) => void;
    gtag?: (...a: unknown[]) => void;
  }
}

const load = (src: string) => {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
};

let loaded = false;
function inject(cfg: Cfg) {
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  if (cfg.gtm) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    load(`https://www.googletagmanager.com/gtm.js?id=${cfg.gtm}`);
  }
  // gtag.js for GA4 and/or Google Ads (the Ads tag also runs next to GTM: it was set up directly)
  const gtagIds = [cfg.gtm ? '' : cfg.ga4, cfg.ads].filter(Boolean) as string[];
  if (gtagIds.length) {
    window.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    gtagIds.forEach((id) => window.gtag!('config', id));
    load(`https://www.googletagmanager.com/gtag/js?id=${gtagIds[0]}`);
  }
  if (cfg.pixels?.length) {
    const f: any = function (...args: unknown[]) {
      f.callMethod ? f.callMethod(...args) : f.queue.push(args);
    };
    f.queue = [];
    f.loaded = true;
    f.version = '2.0';
    window.fbq = f;
    load('https://connect.facebook.net/en_US/fbevents.js');
    cfg.pixels.forEach((id) => f('init', id));
    f('track', 'PageView');
  }
  if (cfg.ym) {
    const id = Number(cfg.ym);
    const ym: any = function (...args: unknown[]) {
      (ym.a = ym.a || []).push(args);
    };
    ym.l = Date.now();
    window.ym = ym;
    load('https://mc.yandex.ru/metrika/tag.js');
    ym(id, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  }
}

/** Phone / messenger clicks are leads too — count them even before tags load (dataLayer queues). */
function trackContacts() {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a) return;
    const h = a.getAttribute('href') || '';
    const channel = h.startsWith('tel:') ? 'phone' : /t\.me\//.test(h) ? 'telegram' : /instagram\.com/.test(h) ? 'instagram' : h.startsWith('mailto:') ? 'email' : null;
    if (!channel) return;
    window.dataLayer.push({ event: 'contact_click', channel, page: location.pathname });
    if (channel !== 'instagram') {
      const ym = window.__buttonAnalytics?.ym;
      if (ym) window.ym?.(Number(ym), 'reachGoal', `contact_${channel}`);
      window.fbq?.('track', 'Contact');
    }
  });
}

export function initAnalytics() {
  const cfg = window.__buttonAnalytics;
  window.dataLayer = window.dataLayer || [];
  trackContacts();
  if (!cfg) return;
  const go = () => inject(cfg);
  ['pointerdown', 'keydown', 'scroll'].forEach((ev) => addEventListener(ev, go, { once: true, passive: true }));
  if ('requestIdleCallback' in window) (window as any).requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 3000);
}

export function trackLead(lead: { id: string; created: boolean; source: string; context?: string }) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'generate_lead', lead_source: lead.source, lead_context: lead.context || undefined, lead_id: lead.id });
  window.dataLayer.push({ event: 'lead_submit' });
  if (!lead.created) return;
  try {
    const k = `button-lead:${lead.id}`;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, '1');
  } catch {}
  window.fbq?.('track', 'Lead');
  const ym = window.__buttonAnalytics?.ym;
  if (ym) window.ym?.(Number(ym), 'reachGoal', 'lead');
}
