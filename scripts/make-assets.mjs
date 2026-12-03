#!/usr/bin/env node
/**
 * Renders the static brand assets with the real typeface (Onest) through headless Chromium:
 *   public/og/{ru,uz,en}.png        1200×630  social / OG cards ("attention map" style, like the hero)
 *   public/og.png                   1200×630  language-neutral fallback
 *   public/assets/logo-square.png   512×512   Organization logo for JSON-LD / Google
 *   public/apple-touch-icon.png     180×180
 *   public/favicon-32.png           32×32
 *
 * Run once after changing brand copy:  node scripts/make-assets.mjs
 * Needs a Chromium binary: set CHROME_BIN, or have Playwright's headless shell / Google Chrome installed.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const font = (f) => `data:font/woff2;base64,${readFileSync(join(root, 'src/assets/fonts', f)).toString('base64')}`;
const wordmark = `data:image/png;base64,${readFileSync(join(root, 'src/assets/brand/wordmark.png')).toString('base64')}`;

function findChrome() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  const pw = join(homedir(), 'Library/Caches/ms-playwright');
  if (existsSync(pw)) {
    for (const d of readdirSync(pw).filter((d) => d.startsWith('chromium_headless_shell')).sort().reverse()) {
      for (const sub of readdirSync(join(pw, d))) {
        const bin = join(pw, d, sub, 'chrome-headless-shell');
        if (existsSync(bin)) return bin;
      }
    }
  }
  for (const p of ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome']) if (existsSync(p)) return p;
  throw new Error('No Chromium found. Set CHROME_BIN.');
}
const chrome = findChrome();
const tmp = mkdtempSync(join(tmpdir(), 'button-assets-'));

const css = `
@font-face{font-family:Onest;src:url(${font('onest-latin.woff2')}) format('woff2');font-weight:100 900;unicode-range:U+0000-024F,U+2000-206F,U+20AC,U+2122;}
@font-face{font-family:Onest;src:url(${font('onest-cyrillic.woff2')}) format('woff2');font-weight:100 900;unicode-range:U+0400-04FF;}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;overflow:hidden}
body{font-family:Onest,system-ui,sans-serif;background:#f1eee7;color:#0d0d0f;-webkit-font-smoothing:antialiased}
.dot{border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff5a7f,#ff003c 45%,#b8002f);box-shadow:inset 0 -6px 10px rgb(0 0 0/.22),0 8px 22px rgb(228 0 58/.35)}
.word{background:#0d0d0f;-webkit-mask:url(${wordmark}) center/contain no-repeat;aspect-ratio:600/278}
`;

/** contour heat map, same idea as src/scripts/attention.ts but rendered once on a 2D canvas */
const heatScript = (peaks) => `
<script>
const c=document.querySelector('canvas'),W=c.width=innerWidth*2,H=c.height=innerHeight*2,x=c.getContext('2d');
const img=x.createImageData(W,H),P=${JSON.stringify(peaks)};
const n=(a,b)=>Math.sin(a*1.7+b*0.9)*0.5+Math.sin(a*0.6-b*1.3+1.7)*0.5;
const f=new Float32Array(W*H);
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/W,v=j/H;let h=0.05+0.07*n(u*3.2,v*3.2)+0.035*n(u*8+3,v*8);
for(const p of P){const dx=(u-p[0])*${'innerWidth/innerHeight'}/p[3],dy=(v-p[1]);h+=p[2]*Math.exp(-(dx*dx+dy*dy)/(p[4]*p[4]));}
f[j*W+i]=h;}
const band=(h)=>Math.max(0,Math.min(9,Math.floor(h*10)));
const paper=[241,238,231],red=[255,0,60];
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,b=band(f[k]),t=Math.min(0.55,b/9*0.62);
let col=paper.map((p,q)=>p+(red[q]-p)*t);
const L=(h)=>Math.floor(h*24),l=L(f[k]);const e=(i<W-1&&L(f[k+1])!==l)||(j<H-1&&L(f[k+W])!==l);
if(e)col=col.map((p)=>p*(b>0?0.84:0.9));
img.data.set([col[0],col[1],col[2],255],k*4);}
x.putImageData(img,0,0);
</script>`;

const og = ({ lang, kicker, l1, l2, line }) => `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${css}
body{width:1200px;height:630px;position:relative}
canvas{position:absolute;inset:0;width:100%;height:100%}
.wrap{position:absolute;inset:0;padding:64px 72px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:14px}
.brand .dot{width:34px;height:34px}.brand .word{width:132px}
.k{margin-top:auto;font-size:26px;font-weight:500;letter-spacing:-.01em;color:#3b3a3f}
h1{margin-top:14px;font-size:118px;font-weight:600;letter-spacing:-.055em;line-height:.92}
h1 em{font-style:normal}
.line{margin-top:30px;font-size:24px;font-weight:500;color:#3b3a3f}
</style><body><canvas></canvas><div class="wrap">
<div class="brand"><span class="dot"></span><span class="word"></span></div>
<p class="k">${kicker}</p><h1>${l1}<br><em>${l2}</em></h1><p class="line">${line}</p></div>
${heatScript([[0.22, 0.66, 0.55, 2.2, 0.2], [0.62, 0.8, 0.42, 1.6, 0.16], [0.85, 0.3, 0.25, 1.2, 0.18]])}</body></html>`;

const logo = (size, pad) => `<!doctype html><meta charset="utf-8"><style>${css}
body{width:${size}px;height:${size}px;display:grid;place-items:center}
.m{display:flex;align-items:center;gap:${size * 0.04}px}
.m .dot{width:${size * 0.2}px;height:${size * 0.2}px}.m .word{width:${size * (1 - pad * 2) - size * 0.24}px}
</style><body><div class="m"><span class="dot"></span><span class="word"></span></div></body>`;

const icon = (size) => `<!doctype html><meta charset="utf-8"><style>${css}
body{width:${size}px;height:${size}px;display:grid;place-items:center;background:#f1eee7}
.dot{width:${size * 0.66}px;height:${size * 0.66}px;box-shadow:inset 0 -${size * 0.05}px ${size * 0.08}px rgb(0 0 0/.22)}
</style><body><span class="dot"></span></body>`;

const copy = {
  ru: { kicker: 'Маркетинговое агентство полного цикла в Ташкенте', l1: 'Маркетинг', l2: 'с характером.', line: 'Стратегия · Брендинг · SMM · Реклама · Видеопродакшн' },
  uz: { kicker: 'Toshkentdagi to‘liq siklli marketing agentligi', l1: 'O‘ziga xos', l2: 'marketing.', line: 'Strategiya · Brending · SMM · Reklama · Video prodakshn' },
  en: { kicker: 'Full-service marketing agency in Tashkent', l1: 'Marketing', l2: 'with character.', line: 'Strategy · Branding · Social media · Advertising · Video production' },
};

function shot(name, html, w, h, out) {
  const file = join(tmp, `${name}.html`);
  writeFileSync(file, html);
  mkdirSync(resolve(out, '..'), { recursive: true });
  execFileSync(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`, '--virtual-time-budget=4000', `--screenshot=${out}`, `file://${file}`], { stdio: 'pipe' });
  console.log('✓', out.replace(root + '/', ''));
}

for (const [lang, c] of Object.entries(copy)) shot(`og-${lang}`, og({ lang, ...c }), 1200, 630, join(root, `public/og/${lang}.png`));
shot('og', og({ lang: 'en', ...copy.en }), 1200, 630, join(root, 'public/og.png'));
shot('logo', logo(512, 0.1), 512, 512, join(root, 'public/assets/logo-square.png'));
shot('touch', icon(180), 180, 180, join(root, 'public/apple-touch-icon.png'));
shot('fav32', icon(32), 32, 32, join(root, 'public/favicon-32.png'));
