import type { APIRoute } from 'astro';
import { abs, localeParams, lp, localeMeta, type Locale } from '~/i18n/locales';
import { t } from '~/i18n/ui';
import { getInsights, slugOf } from '~/lib/content';

export const getStaticPaths = localeParams;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ params, site }) => {
  const lang = params.lang as Locale;
  const d = t(lang);
  const items = await getInsights(lang);
  const self = abs(lp(lang, '/insights/rss.xml'), site!);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(`BUTTON — ${d.insightsHub.h1}`)}</title>
  <link>${abs(lp(lang, '/insights/'), site!)}</link>
  <description>${esc(d.insightsHub.description)}</description>
  <language>${localeMeta[lang].hreflang}</language>
  <atom:link href="${self}" rel="self" type="application/rss+xml"/>
${items
  .map((a) => {
    const link = abs(lp(lang, `/insights/${slugOf(a)}/`), site!);
    return `  <item>
    <title>${esc(a.data.h1)}</title>
    <link>${link}</link>
    <guid isPermaLink="true">${link}</guid>
    <pubDate>${a.data.published.toUTCString()}</pubDate>
    <category>${esc(a.data.category)}</category>
    <description>${esc(a.data.lead)}</description>
  </item>`;
  })
  .join('\n')}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
