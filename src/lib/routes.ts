/**
 * The site map as data: every indexable URL, its kind, per-locale title/description/H1 and an
 * honest lastmod. sitemap.xml, llms.txt, llms-full.txt, site-index.json and the RSS feeds all read
 * from here, so a new markdown file shows up everywhere at once.
 *
 * lastmod comes from git (the last commit that touched the source file). When git has no answer
 * (uncommitted file, shallow clone) the content's own `updated`/`published` date is used, and if
 * there is none the field is omitted — a guessed lastmod is worse than none.
 */
import type { CollectionEntry } from 'astro:content';
import { locales, type Locale } from '~/i18n/locales';
import { t } from '~/i18n/ui';
import { getCases, getEntry, getIndustries, getInsights, getServices, gitLastModified, completeSlugs, slugOf } from '~/lib/content';

export type Kind = 'home' | 'hub' | 'service' | 'industry' | 'case' | 'article' | 'about' | 'contacts' | 'legal';
export type Meta = { title: string; description: string; h1: string };
export type Route = {
  path: string; // locale-neutral, e.g. /services/smm/
  kind: Kind;
  lastmod: string | null;
  priority: number;
  meta: Record<Locale, Meta>;
  /** collection entry per locale (for llms-full / RSS) */
  entries?: Record<Locale, CollectionEntry<'services' | 'industries' | 'cases' | 'insights'>>;
};

const pageFile = (p: string) => `src/pages/[lang]/${p}`;
const iso = (d?: Date) => (d ? d.toISOString() : null);
const latest = (...xs: (string | null | undefined)[]) =>
  xs.filter((x): x is string => Boolean(x)).sort().at(-1) ?? null;

const fromDict = (pick: (d: ReturnType<typeof t>) => Meta) =>
  Object.fromEntries(locales.map((l) => [l, pick(t(l))])) as Record<Locale, Meta>;

async function collectionRoutes(
  coll: 'services' | 'industries' | 'cases' | 'insights',
  base: string,
  kind: Kind,
  priority: number,
): Promise<Route[]> {
  const slugs = await completeSlugs(coll);
  const out: Route[] = [];
  for (const slug of slugs) {
    const entries = Object.fromEntries(
      await Promise.all(locales.map(async (l) => [l, (await getEntry(coll, l, slug))!] as const)),
    ) as Route['entries'] & {};
    const dates = locales.map((l) => {
      const e = entries[l] as { filePath?: string; data: { updated?: Date; published?: Date } };
      return gitLastModified(e.filePath) ?? iso(e.data.updated) ?? iso(e.data.published);
    });
    out.push({
      path: `${base}${slug}/`,
      kind,
      priority,
      lastmod: latest(...dates),
      entries,
      meta: Object.fromEntries(
        locales.map((l) => {
          const d = entries[l].data as { title: string; description: string; h1: string };
          return [l, { title: d.title, description: d.description, h1: d.h1 }];
        }),
      ) as Record<Locale, Meta>,
    });
  }
  // keep the editorial order of the hub pages
  const order = new Map((await orderOf(coll)).map((s, i) => [s, i]));
  return out.sort((a, b) => (order.get(slugFromPath(a.path)) ?? 0) - (order.get(slugFromPath(b.path)) ?? 0));
}

const slugFromPath = (p: string) => p.split('/').filter(Boolean).at(-1)!;
async function orderOf(coll: 'services' | 'industries' | 'cases' | 'insights') {
  const list = coll === 'services' ? await getServices('ru') : coll === 'industries' ? await getIndustries('ru') : coll === 'cases' ? await getCases('ru') : await getInsights('ru');
  return list.map(slugOf);
}

let cache: Promise<Route[]> | null = null;
export const getRoutes = () => (cache ??= build());

async function build(): Promise<Route[]> {
  const [services, industries, cases, insights] = await Promise.all([
    collectionRoutes('services', '/services/', 'service', 0.9),
    collectionRoutes('industries', '/industries/', 'industry', 0.7),
    collectionRoutes('cases', '/work/', 'case', 0.7),
    collectionRoutes('insights', '/insights/', 'article', 0.6),
  ]);
  const newest = (rs: Route[]) => latest(...rs.map((r) => r.lastmod));
  const git = (f: string) => gitLastModified(pageFile(f));
  const all = [...services, ...industries, ...cases, ...insights];

  return [
    { path: '/', kind: 'home', priority: 1, lastmod: latest(git('index.astro'), newest(all)), meta: fromDict((d) => ({ title: d.home.title, description: d.home.description, h1: d.home.h1Lines.join(' ').replace(/<[^>]+>/g, '') })) },
    { path: '/services/', kind: 'hub', priority: 0.9, lastmod: latest(git('services/index.astro'), newest(services)), meta: fromDict((d) => d.servicesHub) },
    ...services,
    { path: '/industries/', kind: 'hub', priority: 0.7, lastmod: latest(git('industries/index.astro'), newest(industries)), meta: fromDict((d) => d.industriesHub) },
    ...industries,
    { path: '/work/', kind: 'hub', priority: 0.8, lastmod: latest(git('work/index.astro'), newest(cases)), meta: fromDict((d) => d.workHub) },
    ...cases,
    { path: '/insights/', kind: 'hub', priority: 0.6, lastmod: latest(git('insights/index.astro'), newest(insights)), meta: fromDict((d) => d.insightsHub) },
    ...insights,
    { path: '/about/', kind: 'about', priority: 0.6, lastmod: git('about.astro'), meta: fromDict((d) => d.about) },
    { path: '/contacts/', kind: 'contacts', priority: 0.8, lastmod: git('contacts.astro'), meta: fromDict((d) => d.contacts) },
    { path: '/privacy/', kind: 'legal', priority: 0.2, lastmod: git('privacy.astro'), meta: fromDict((d) => d.privacy) },
  ];
}
