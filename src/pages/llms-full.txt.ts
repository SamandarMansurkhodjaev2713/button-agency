/**
 * llms-full.txt — the readable text of every content page in all three languages, structured as
 * Markdown. Lets AI systems ground answers about BUTTON in the site's own words (with URLs to cite).
 */
import type { APIRoute } from 'astro';
import { abs, locales, lp, type Locale } from '~/i18n/locales';
import { t } from '~/i18n/ui';
import { mdToText } from '~/lib/content';
import { getRoutes, type Route } from '~/lib/routes';

const langName: Record<Locale, string> = { ru: 'Русский', uz: 'Oʻzbekcha', en: 'English' };

function section(r: Route, lang: Locale, site: URL): string {
  const d = t(lang);
  const e = r.entries![lang] as { data: Record<string, any>; body?: string };
  const x = e.data;
  const out: string[] = [`## ${x.h1}`, '', `URL: ${abs(lp(lang, r.path), site)}`];
  if (r.lastmod) out.push(`Updated: ${r.lastmod.slice(0, 10)}`);
  out.push('');
  if (x.lead) out.push(x.lead, '');
  else if (x.summary) out.push(x.summary, '');

  const list = (title: string, items?: (string | { title: string; text: string })[]) => {
    if (!items?.length) return;
    out.push(`### ${title}`, '');
    for (const i of items) out.push(typeof i === 'string' ? `- ${i}` : `- ${i.title}: ${i.text}`);
    out.push('');
  };

  if (r.kind === 'service') {
    list(d.service.facts, x.facts.map((f: any) => `${f.label}: ${f.value}`));
    list(d.service.includes, x.includes);
    list(d.service.fit, x.fit);
    list(d.service.process, x.process);
    list(d.service.results, x.results);
    list(d.service.cooperation, x.cooperation);
  }
  if (r.kind === 'industry') {
    list(d.industry.challenges, x.challenges);
    list(d.industry.approach, x.approach);
    list(d.industry.kpis, x.kpis);
  }
  if (r.kind === 'case') {
    out.push(`${d.caseStudy.client}: ${x.client}${x.year ? ` · ${d.caseStudy.year}: ${x.year}` : ''}`, '');
    out.push(`### ${d.caseStudy.task}`, '', x.task, '', `### ${d.caseStudy.approach}`, '', x.approach, '', `### ${d.caseStudy.result}`, '', x.result, '');
    list(d.caseStudy.results, x.stats.map((s: any) => `${s.value} — ${s.label}`));
    out.push(`${d.caseStudy.source}: ${x.source.label} (${x.source.url})`, '');
  }
  if (r.kind === 'article') list(d.article.takeaways, x.takeaways);

  const body = mdToText(e.body ?? '');
  if (body) out.push(body, '');
  if (x.faq?.length) {
    out.push(`### FAQ`, '');
    for (const f of x.faq) out.push(`**${f.q}**`, f.a, '');
  }
  return out.join('\n');
}

export const GET: APIRoute = async ({ site }) => {
  const routes = (await getRoutes()).filter((r) => r.entries);
  const parts = [
    '# BUTTON — full site text',
    '',
    '> Marketing agency in Tashkent, Uzbekistan. Every section below is the text of a public page; cite the URL given under each heading.',
    '',
  ];
  for (const lang of locales) {
    parts.push(`# ${langName[lang]}`, '');
    for (const r of routes) parts.push(section(r, lang, site!));
  }
  return new Response(parts.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
