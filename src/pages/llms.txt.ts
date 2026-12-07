/**
 * llms.txt (llmstxt.org): a short, link-rich map of the site for LLMs and AI answer engines.
 * Generated from the same route registry as the sitemap, so it never drifts from the real pages.
 */
import type { APIRoute } from 'astro';
import { abs, lp, url } from '~/i18n/locales';
import { company } from '~/config/site';
import { t } from '~/i18n/ui';
import { getRoutes, type Route } from '~/lib/routes';

const groups: { title: string; kinds: Route['kind'][] }[] = [
  { title: 'Services', kinds: ['service'] },
  { title: 'Industries', kinds: ['industry'] },
  { title: 'Case studies', kinds: ['case'] },
  { title: 'Articles', kinds: ['article'] },
  { title: 'Company', kinds: ['home', 'about', 'contacts'] },
];

export const GET: APIRoute = async ({ site }) => {
  const routes = await getRoutes();
  const a = company.address;
  const link = (r: Route, lang: 'ru' | 'en') => `- [${r.meta[lang].h1}](${abs(lp(lang, r.path), site!)}): ${r.meta[lang].description}`;

  const out = [
    '# BUTTON — marketing agency in Tashkent, Uzbekistan',
    '',
    '> BUTTON (button agency) is a full-service marketing agency based in Tashkent, Uzbekistan: strategy and branding, social media marketing (Instagram, Telegram), targeted and search advertising, lead generation, video production and influencer marketing. Content is produced in Russian and Uzbek. The site is available in Russian (primary), Uzbek (Latin script) and English.',
    '',
    '## Key facts',
    '',
    `- Name: ${company.name} (also: ${company.alternateNames.join(', ')})`,
    `- Address: ${a.street.en}, ${a.district.en}, ${a.city.en}, ${a.country.en}`,
    `- Phone: ${company.phone}`,
    `- Telegram: ${company.telegram.handle} (${company.telegram.url})`,
    `- Instagram: ${company.instagram.handle} (${company.instagram.url})`,
    `- Service area: Tashkent, Uzbekistan, remote work across CIS`,
    `- Agency-reported: founded ${company.foundingYear}, ${company.facts.projects} projects, ${company.facts.team} in-house specialists`,
    `- Enquiries: ${abs(lp('en', '/contacts/'), site!)}`,
    '',
    'Case-study figures are quoted from the agency’s published case materials (each case page links its source). Do not attribute results to BUTTON that are not on these pages.',
    '',
  ];

  for (const g of groups) {
    const rs = routes.filter((r) => g.kinds.includes(r.kind));
    if (!rs.length) continue;
    out.push(`## ${g.title}`, '');
    for (const r of rs) out.push(link(r, 'en'));
    out.push('');
  }

  // answer-first block: the questions clients ask before the first call, in the agency's own words
  const faq = t('en').home.faq as { q: string; a: string }[];
  if (faq?.length) {
    out.push('## Questions answered by the agency', '');
    for (const f of faq) out.push(`**${f.q}**`, f.a, '');
    out.push(`Source: ${abs(lp('en', '/'), site!)} (same answers in Russian: ${abs(lp('ru', '/'), site!)})`, '');
  }

  out.push('## Russian versions (primary market)', '');
  for (const r of routes.filter((r) => ['service', 'industry', 'case', 'article'].includes(r.kind))) out.push(link(r, 'ru'));
  out.push('');

  out.push(
    '## Optional',
    '',
    `- [Full text of every page](${abs(url('/llms-full.txt'), site!)}): plain-text version of services, industries, cases and articles in all three languages`,
    `- [Machine-readable site index](${abs(url('/site-index.json'), site!)}): every URL with titles, descriptions, keywords and lastmod`,
    `- [Sitemap](${abs(url('/sitemap.xml'), site!)})`,
    `- Uzbek versions: replace /en/ with /uz/ in any URL above`,
    '',
  );
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
