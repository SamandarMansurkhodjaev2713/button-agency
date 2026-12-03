/**
 * site-index.json — the machine-readable contract for tooling, primarily the future
 * AI Visibility Agent: every URL with its kind, locale variants, titles, descriptions,
 * target keywords (the internal keyword map from content front-matter) and lastmod,
 * plus the canonical entity facts (NAP) that answers about BUTTON should match.
 *
 * Version the shape (schemaVersion) — the agent should refuse unknown major versions.
 */
import type { APIRoute } from 'astro';
import { abs, locales, lp, url } from '~/i18n/locales';
import { company } from '~/config/site';
import { getRoutes } from '~/lib/routes';

export const GET: APIRoute = async ({ site }) => {
  const routes = await getRoutes();
  const a = company.address;
  const data = {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    site: abs(url('/'), site!),
    locales,
    defaultLocale: 'ru',
    entity: {
      name: company.name,
      alternateNames: company.alternateNames,
      type: 'LocalBusiness / marketing agency',
      phone: company.phone,
      email: company.email ?? null,
      address: { street: a.street, district: a.district, city: a.city, country: a.country, postalCode: a.postalCode ?? null, geo: a.geo ?? null },
      sameAs: company.sameAs,
      areaServed: company.areaServed,
      /** Claims the agency publishes but that still need documentary confirmation (see docs/data-request.md). */
      unverifiedClaims: { foundingYear: company.foundingYear, projects: company.facts.projects, team: company.facts.team, priceFrom: company.priceFrom },
    },
    endpoints: {
      sitemap: abs(url('/sitemap.xml'), site!),
      llms: abs(url('/llms.txt'), site!),
      llmsFull: abs(url('/llms-full.txt'), site!),
      rss: Object.fromEntries(locales.map((l) => [l, abs(lp(l, '/insights/rss.xml'), site!)])),
    },
    pages: routes.map((r) => ({
      path: r.path,
      kind: r.kind,
      priority: r.priority,
      lastmod: r.lastmod,
      urls: Object.fromEntries(locales.map((l) => [l, abs(lp(l, r.path), site!)])),
      meta: r.meta,
      keywords: r.entries
        ? Object.fromEntries(locales.map((l) => [l, (r.entries![l].data as { keywords: string[] }).keywords]))
        : null,
      faq: r.entries
        ? Object.fromEntries(locales.map((l) => [l, ((r.entries![l].data as { faq?: { q: string }[] }).faq ?? []).map((f) => f.q)]))
        : null,
    })),
  };
  return new Response(JSON.stringify(data, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
