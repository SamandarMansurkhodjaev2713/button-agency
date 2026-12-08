export const locales = ['ru', 'uz', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'ru';

export const localeMeta: Record<Locale, { htmlLang: string; hreflang: string; og: string; label: string; name: string }> = {
  ru: { htmlLang: 'ru', hreflang: 'ru', og: 'ru_RU', label: 'RU', name: 'Русский' },
  uz: { htmlLang: 'uz-Latn', hreflang: 'uz', og: 'uz_UZ', label: 'UZ', name: 'O‘zbekcha' },
  en: { htmlLang: 'en', hreflang: 'en', og: 'en_GB', label: 'EN', name: 'English' },
};

export const isLocale = (v: unknown): v is Locale => typeof v === 'string' && (locales as readonly string[]).includes(v);

export const localeParams = () => locales.map((lang) => ({ params: { lang } }));

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const withSlashes = (p: string) => {
  let out = p.startsWith('/') ? p : `/${p}`;
  if (!out.endsWith('/') && !/\.[a-z0-9]+$/i.test(out) && !out.includes('#')) out += '/';
  return out.replace(/\/{2,}/g, '/');
};

/** Base-aware path for non-localised assets and routes:  url('/og.png') → /button-agency/og.png */
export const url = (path = '/') => `${BASE}${withSlashes(path)}`.replace(/\/{2,}/g, '/');

/** Localised route:  lp('ru', '/services/smm/') → /button-agency/ru/services/smm/ */
export const lp = (lang: Locale, path = '/') => url(`/${lang}${withSlashes(path)}`);

/** Absolute URL for canonical / hreflang / JSON-LD. */
export const abs = (path: string, site: URL | string) => new URL(path, site).href;

/** Strip base + locale from a pathname → the locale-neutral route ("/services/smm/"). */
export const neutralPath = (pathname: string) => {
  let p = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  p = p.replace(/^\/(ru|uz|en)(?=\/|$)/, '');
  return withSlashes(p || '/');
};

/** Rewrite locale-less internal links inside rendered markdown: href="/services/x/" → localised. */
export const localiseHref = (lang: Locale, href: string) => {
  if (/^(https?:|mailto:|tel:|#)/.test(href)) return href;
  // already base-prefixed (only meaningful when the site lives in a sub-folder)
  if (BASE && href.startsWith(BASE + '/')) return href;
  // already localised: just add the base
  if (locales.some((l) => href.startsWith(`/${l}/`))) return url(href);
  return lp(lang, href);
};
