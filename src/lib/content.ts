import { getCollection, type CollectionEntry } from 'astro:content';
import { execFileSync } from 'node:child_process';
import { Marked, type Tokens } from 'marked';
import type { Locale } from '~/i18n/locales';
import { localiseHref } from '~/i18n/locales';

type Coll = 'services' | 'industries' | 'cases' | 'insights';

const split = (id: string) => {
  const [lang, ...rest] = id.split('/');
  return { lang: lang as Locale, slug: rest.join('/') };
};

export const slugOf = (e: { id: string }) => split(e.id).slug;
export const langOf = (e: { id: string }) => split(e.id).lang;

async function byLang<C extends Coll>(coll: C, lang: Locale) {
  const all = (await getCollection(coll)) as CollectionEntry<C>[];
  return all.filter((e) => langOf(e) === lang);
}

const byOrder = (a: { data: { order: number } }, b: { data: { order: number } }) => a.data.order - b.data.order;

export const getServices = async (lang: Locale) => (await byLang('services', lang)).sort(byOrder);
export const getIndustries = async (lang: Locale) => (await byLang('industries', lang)).sort(byOrder);
export const getCases = async (lang: Locale) => (await byLang('cases', lang)).sort(byOrder);
export const getInsights = async (lang: Locale) =>
  (await byLang('insights', lang)).sort((a, b) => +b.data.published - +a.data.published);

export async function getEntry<C extends Coll>(coll: C, lang: Locale, slug: string) {
  return (await byLang(coll, lang)).find((e) => slugOf(e) === slug);
}

export const pickBySlugs = <T extends { id: string }>(items: T[], slugs: string[]) =>
  slugs.map((s) => items.find((i) => slugOf(i) === s)).filter((x): x is T => Boolean(x));

/** Slugs present in every locale — pages are only generated when all three translations exist. */
export async function completeSlugs(coll: Coll) {
  const all = await getCollection(coll);
  const counts = new Map<string, number>();
  for (const e of all) counts.set(slugOf(e), (counts.get(slugOf(e)) ?? 0) + 1);
  return [...counts].filter(([, n]) => n === 3).map(([s]) => s);
}

/* ── last modified from git (accurate lastmod for sitemaps & dateModified) ── */
const gitCache = new Map<string, string | null>();
export function gitLastModified(filePath?: string): string | null {
  if (!filePath) return null;
  if (gitCache.has(filePath)) return gitCache.get(filePath)!;
  let out: string | null = null;
  try {
    out = execFileSync('git', ['log', '-1', '--format=%cI', '--', filePath], { encoding: 'utf8' }).trim() || null;
  } catch {
    out = null;
  }
  gitCache.set(filePath, out);
  return out;
}

/* ── markdown → HTML with localised links, anchored headings and a TOC ── */
export type TocItem = { id: string; text: string; depth: number };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[«»“”"'’‘.,:;!?()\[\]{}]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);

const translit: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};
const toLatin = (s: string) => s.replace(/[а-яё]/g, (ch) => translit[ch] ?? ch);

export function renderMarkdown(md: string, lang: Locale) {
  const toc: TocItem[] = [];
  const used = new Set<string>();
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading(this: any, token: Tokens.Heading) {
        const text = this.parser.parseInline(token.tokens);
        let id = toLatin(slugify(token.text)).replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'section';
        while (used.has(id)) id += '-2';
        used.add(id);
        const depth = Math.max(2, token.depth);
        if (depth <= 3) toc.push({ id, text: token.text.replace(/[*_`]/g, ''), depth });
        return `<h${depth} id="${id}">${text}</h${depth}>\n`;
      },
      link(this: any, token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        const href = localiseHref(lang, token.href);
        const external = /^https?:/.test(href);
        return `<a href="${href}"${external ? ' rel="noopener" target="_blank"' : ''}>${text}</a>`;
      },
      table(this: any, token: Tokens.Table) {
        const head = token.header.map((c) => `<th scope="col">${this.parser.parseInline(c.tokens)}</th>`).join('');
        // data-th: on phones each row is laid out as a card and every cell names its column
        const labels = token.header.map((c) => c.text.replace(/[*_`"<>&]/g, ''));
        const rows = token.rows
          .map((r) => `<tr>${r.map((c, i) => `<td data-th="${labels[i] ?? ''}">${this.parser.parseInline(c.tokens)}</td>`).join('')}</tr>`)
          .join('');
        return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
      },
    },
  });
  const html = marked.parse(md ?? '', { async: false }) as string;
  const words = (md ?? '').split(/\s+/).filter(Boolean).length;
  return { html, toc, words, minutes: Math.max(2, Math.round(words / 190)) };
}

/** Plain text of markdown (for llms-full.txt and descriptions). */
export const mdToText = (md: string) =>
  md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*_`>|]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
