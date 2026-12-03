import { motionAllowed } from './prefs';

/** Count up numeric parts of [data-count] when they enter the viewport ("700+", "40+", "2019"). */
export function initCounters() {
  const els = document.querySelectorAll<HTMLElement>('[data-count]');
  if (!els.length || !motionAllowed() || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const el = e.target as HTMLElement;
        const final = el.textContent ?? '';
        const m = final.match(/(\d[\d\s,.]*)/);
        if (!m) continue;
        const raw = m[1];
        const target = parseFloat(raw.replace(/[\s,]/g, '').replace(',', '.'));
        if (!isFinite(target) || target === 0) continue;
        const isYear = target > 1900 && target < 2100;
        const from = isYear ? target - 12 : 0;
        const decimals = (raw.split(/[.,]/)[1] || '').length;
        const t0 = performance.now();
        const dur = 1400;
        const step = (t: number) => {
          const p = Math.min(1, (t - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 4);
          const v = from + (target - from) * eased;
          const txt = decimals ? v.toFixed(decimals).replace('.', raw.includes(',') ? ',' : '.') : Math.round(v).toString();
          el.textContent = final.replace(raw, txt);
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = final;
        };
        requestAnimationFrame(step);
      }
    },
    { threshold: 0.6 },
  );
  els.forEach((el) => io.observe(el));
}
