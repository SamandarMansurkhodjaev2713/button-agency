import { abs, lp, type Locale } from '~/i18n/locales';
import { t } from '~/i18n/ui';
import type { Crumb } from './schema';

/** Breadcrumb trail that always starts at the localized home page. */
export function trail(lang: Locale, items: { name: string; path: string }[]): Crumb[] {
  return [{ name: t(lang).breadcrumbHome, href: lp(lang, '/') }, ...items.map((i) => ({ name: i.name, href: lp(lang, i.path) }))];
}

export const pageUrl = (lang: Locale, path: string, site: URL) => abs(lp(lang, path), site);

/** ISO date (YYYY-MM-DD) or full ISO string → ISO string, null-safe. */
export const iso = (d?: Date | string | null) => (d ? (d instanceof Date ? d.toISOString() : d) : null);
