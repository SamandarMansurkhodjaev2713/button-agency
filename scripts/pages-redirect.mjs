// Turns a built site into redirect stubs for the old GitHub Pages address: every page there
// forwards to the same path on the production domain (meta refresh + canonical, which search
// engines treat as a permanent move), and unknown paths are forwarded by the 404 page.
// usage: node scripts/pages-redirect.mjs <built-dist> <out-dir> <https://domain> <old-base>
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';

const [src, out, domain, oldBase = '/button-agency'] = process.argv.slice(2);
if (!src || !out || !domain) throw new Error('usage: pages-redirect.mjs <dist> <out> <domain> [old-base]');
const origin = domain.replace(/\/$/, '');

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const page = (to) => `<!doctype html>
<html><head><meta charset="utf-8">
<title>BUTTON</title>
<link rel="canonical" href="${to}">
<meta http-equiv="refresh" content="0; url=${to}">
<script>location.replace(${JSON.stringify(to)} + location.search + location.hash)</script>
</head><body><a href="${to}">${to}</a></body></html>
`;

let n = 0;
for (const file of walk(src)) {
  if (!file.endsWith('.html')) continue;
  const rel = relative(src, file).split('\\').join('/');
  if (rel === '404.html') continue;
  const path = '/' + rel.replace(/index\.html$/, '');
  const target = join(out, rel);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, page(origin + path));
  n++;
}
// any other old address: keep the path, drop the old base
writeFileSync(
  join(out, '404.html'),
  `<!doctype html><html><head><meta charset="utf-8"><title>BUTTON</title>
<script>location.replace(${JSON.stringify(origin)} + (location.pathname.replace(${JSON.stringify(oldBase)}, '') || '/') + location.search + location.hash)</script>
</head><body><a href="${origin}/">${origin}/</a></body></html>
`,
);
writeFileSync(join(out, '.nojekyll'), '');
console.log(`${n} redirect stubs → ${origin}`);
