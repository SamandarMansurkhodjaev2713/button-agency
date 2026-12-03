/**
 * sitemap.xml with hreflang alternates (Google: "sitemap" method of localized versions) and
 * git-based lastmod. Every locale URL lists all three locales plus x-default.
 * /brief/ (the paid-traffic landing) is intentionally left out: it duplicates service intent.
 */
import type { APIRoute } from 'astro';
import { abs, locales, localeMeta, lp, url } from '~/i18n/locales';
import { getRoutes } from '~/lib/routes';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const GET: APIRoute = async ({ site }) => {
  const routes = await getRoutes();
  const gateway = abs(url('/'), site!);
  const blocks: string[] = [];

  const alternates = (path: string) => {
    const xdef = path === '/' ? gateway : abs(lp('ru', path), site!);
    return [
      ...locales.map((l) => `    <xhtml:link rel="alternate" hreflang="${localeMeta[l].hreflang}" href="${esc(abs(lp(l, path), site!))}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(xdef)}"/>`,
    ].join('\n');
  };

  // the language gateway at the root belongs to the home cluster
  const home = routes.find((r) => r.path === '/');
  blocks.push(
    `  <url>\n    <loc>${esc(gateway)}</loc>\n${home?.lastmod ? `    <lastmod>${home.lastmod}</lastmod>\n` : ''}${alternates('/')}\n  </url>`,
  );

  for (const r of routes) {
    for (const l of locales) {
      blocks.push(
        [
          '  <url>',
          `    <loc>${esc(abs(lp(l, r.path), site!))}</loc>`,
          r.lastmod ? `    <lastmod>${r.lastmod}</lastmod>` : null,
          alternates(r.path),
          '  </url>',
        ]
          .filter(Boolean)
          .join('\n'),
      );
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${blocks.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
