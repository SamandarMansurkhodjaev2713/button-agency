#!/usr/bin/env node
/**
 * Technical SEO audit of the built site (dist/). Zero dependencies; run after `astro build`:
 *   npm run build && npm run test:seo
 * Fails (exit 1) on errors; prints warnings. Checks, per HTML page:
 *   - <html lang>, exactly one <title> and meta description (length + uniqueness)
 *   - exactly one <h1>
 *   - absolute self-canonical (unless noindex)
 *   - hreflang set: self-reference, x-default, every target exists and links back (reciprocity)
 *   - JSON-LD parses; BreadcrumbList on inner pages
 *   - every internal link / asset resolves to a file in dist
 *   - every <img> has an alt attribute
 * and for sitemap.xml: every <loc> exists and is the canonical of its page.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const dist = resolve(import.meta.dirname, '../dist');
if (!existsSync(dist)) {
  console.error('dist/ not found — run `npm run build` first.');
  process.exit(1);
}

// infer site + base from the built sitemap (keeps the audit in sync with astro.config)
const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
const firstLoc = new URL(sitemap.match(/<loc>([^<]+)<\/loc>/)[1]);
const origin = firstLoc.origin;
const base = firstLoc.pathname.replace(/\/$/, ''); // e.g. /button-agency

const errors = [];
const warns = [];
const err = (f, m) => errors.push(`${f}: ${m}`);
const warn = (f, m) => warns.push(`${f}: ${m}`);

const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const files = walk(dist);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const skip = (rel) => rel.startsWith('brief/') || rel === 'fps.html' || /^(google[0-9a-f]+|yandex_[0-9a-f]+)\.html$/.test(rel); // search-console verification files are not pages

const pageUrl = (rel) => `${origin}${base}/${rel.replace(/index\.html$/, '')}`;
const fileFor = (u) => {
  const p = decodeURIComponent(new URL(u, origin).pathname);
  if (!p.startsWith(base + '/') && p !== base) return null;
  let r = p.slice(base.length) || '/';
  if (r.endsWith('/')) r += 'index.html';
  return join(dist, r);
};

const attr = (tag, name) => tag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1] ?? tag.match(new RegExp(`${name}\\s*=\\s*([^\\s>]+)`, 'i'))?.[1];
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

const pages = new Map(); // url -> info
const titles = new Map();
const descs = new Map();

for (const file of htmlFiles) {
  const rel = relative(dist, file);
  if (skip(rel)) continue;
  const html = readFileSync(file, 'utf8');
  const url = pageUrl(rel);
  const is404 = rel === '404.html';
  const noindex = /<meta[^>]+name="robots"[^>]+noindex/i.test(html);

  if (!/<html[^>]+lang="[a-z]{2}/i.test(html)) err(rel, 'missing <html lang>');
  const t = [...html.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => unescape(m[1]));
  if (t.length !== 1) err(rel, `${t.length} <title> tags`);
  const title = t[0] ?? '';
  if (title.length > 70) warn(rel, `title ${title.length} chars: "${title}"`);
  if (title.length < 20) warn(rel, `short title: "${title}"`);
  const dm = html.match(/<meta name="description" content="([^"]*)"/);
  const desc = dm ? unescape(dm[1]) : '';
  if (!desc) err(rel, 'missing meta description');
  else if (desc.length < 70 || desc.length > 175) warn(rel, `description ${desc.length} chars`);

  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1 && !is404) err(rel, `${h1} <h1>`);

  const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!noindex) {
    if (!canon) err(rel, 'missing canonical');
    else if (canon !== url) err(rel, `canonical ${canon} ≠ ${url}`);
    if (title) (titles.get(title) ?? titles.set(title, []).get(title)).push(rel);
    if (desc) (descs.get(desc) ?? descs.set(desc, []).get(desc)).push(rel);
  }

  const alts = Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  if (!noindex) {
    if (!Object.values(alts).includes(url)) err(rel, 'hreflang set has no self-reference');
    if (!alts['x-default']) err(rel, 'no x-default hreflang');
  }

  // JSON-LD
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const types = [];
  for (const b of blocks) {
    try {
      const j = JSON.parse(b);
      for (const n of j['@graph'] ?? [j]) types.push(...[].concat(n['@type']));
    } catch (e) {
      err(rel, `JSON-LD does not parse: ${e.message}`);
    }
  }
  if (!noindex && !blocks.length) err(rel, 'no JSON-LD');
  const depth = rel.split('/').length;
  if (!noindex && depth > 2 && !types.includes('BreadcrumbList')) err(rel, 'inner page without BreadcrumbList');

  // links & assets
  for (const m of html.matchAll(/<(a|link|img|script|source|video)\b[^>]*>/gi)) {
    const tag = m[0];
    const kind = m[1].toLowerCase();
    if (kind === 'img' && !/\salt(\s|=|>|\/)/i.test(tag)) err(rel, `<img> without alt: ${tag.slice(0, 80)}`);
    let href = attr(tag, kind === 'a' || kind === 'link' ? 'href' : 'src');
    if (kind === 'video') href = attr(tag, 'poster');
    if (!href || /^(mailto:|tel:|#|data:|javascript:)/.test(href)) continue;
    if (kind === 'link' && /preconnect|dns-prefetch/.test(tag)) continue;
    let abs;
    try {
      abs = new URL(unescape(href), url);
    } catch {
      err(rel, `bad URL ${href}`);
      continue;
    }
    if (abs.origin !== origin) continue;
    const target = fileFor(abs.href);
    if (!target) continue;
    if (!existsSync(target)) err(rel, `broken internal ${kind}: ${href}`);
  }

  pages.set(url, { rel, alts, noindex });
}

// hreflang reciprocity
for (const [url, p] of pages) {
  if (p.noindex) continue;
  for (const [lang, target] of Object.entries(p.alts)) {
    if (lang === 'x-default' || target === url) continue;
    const other = pages.get(target);
    if (!other) {
      err(p.rel, `hreflang ${lang} → missing page ${target}`);
      continue;
    }
    if (!Object.values(other.alts).includes(url)) err(p.rel, `hreflang ${lang} → ${target} does not link back`);
  }
}

for (const [t, fs] of titles) if (fs.length > 1) err(fs.join(', '), `duplicate title "${t}"`);
for (const [d, fs] of descs) if (fs.length > 1) err(fs.join(', '), `duplicate description "${d.slice(0, 60)}…"`);

// sitemap
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const loc of locs) {
  const f = fileFor(loc);
  if (!f || !existsSync(f)) err('sitemap.xml', `loc without page: ${loc}`);
  else if (!pages.has(loc)) err('sitemap.xml', `loc is not a canonical page: ${loc}`);
}
const indexable = [...pages].filter(([, p]) => !p.noindex).map(([u]) => u);
for (const u of indexable) if (!locs.includes(u)) warn('sitemap.xml', `indexable page not in sitemap: ${u}`);

for (const f of ['robots.txt', 'llms.txt', 'llms-full.txt', 'site-index.json']) if (!existsSync(join(dist, f))) err(f, 'missing');

console.log(`Audited ${pages.size} pages, ${locs.length} sitemap URLs.`);
if (warns.length) console.log(`\n${warns.length} warning(s):\n  ` + warns.join('\n  '));
if (errors.length) {
  console.log(`\n${errors.length} error(s):\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log('\nNo errors.');
