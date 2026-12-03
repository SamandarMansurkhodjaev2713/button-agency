#!/usr/bin/env node
/**
 * Pings IndexNow (Bing, Yandex, Seznam, Naver …) with the site's URLs after a deploy.
 *   node scripts/indexnow.mjs              # every URL in dist/sitemap.xml
 *   node scripts/indexnow.mjs --dry-run    # print what would be sent
 *   node scripts/indexnow.mjs --since=HEAD~1   # only pages whose source changed since a git ref
 *
 * The key is public by design; the matching file is public/<key>.txt (deployed next to the site).
 * Only submit after the new version is actually live — IndexNow crawlers fetch immediately.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const key = readFileSync(resolve(root, 'src/config/site.ts'), 'utf8').match(/indexNowKey = '([a-f0-9]+)'/)[1];
const sitemap = readFileSync(resolve(root, 'dist/sitemap.xml'), 'utf8');
let urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const first = new URL(urls[0]);
const base = first.pathname.replace(/\/$/, '');

if (args.since) {
  const changed = execFileSync('git', ['diff', '--name-only', args.since, 'HEAD'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  const global = changed.some((f) => /^(src\/(components|layouts|styles|i18n|config|lib)|astro\.config)/.test(f));
  if (!global) {
    const slugs = changed.map((f) => f.match(/^src\/content\/(services|industries|cases|insights)\/[a-z]+\/([a-z0-9-]+)\.md$/)).filter(Boolean);
    const dirs = { services: 'services', industries: 'industries', cases: 'work', insights: 'insights' };
    const wanted = new Set(slugs.map((m) => `/${dirs[m[1]]}/${m[2]}/`));
    urls = urls.filter((u) => [...wanted].some((w) => u.endsWith(w)));
  }
}

if (!urls.length) {
  console.log('Nothing to submit.');
  process.exit(0);
}
const body = { host: first.host, key, keyLocation: `${first.origin}${base}/${key}.txt`, urlList: urls.slice(0, 10000) };
if ('dry-run' in args) {
  console.log(JSON.stringify(body, null, 2));
  process.exit(0);
}
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body),
});
console.log(`IndexNow: ${res.status} ${res.statusText} — ${urls.length} URL(s)`);
if (res.status >= 400) process.exit(1);
