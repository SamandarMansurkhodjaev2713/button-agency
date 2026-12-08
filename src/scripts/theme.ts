import { liteFx } from './prefs';
import { getScroll, onScroll } from './smooth';

/**
 * Whichever [data-section-theme] sits under the fixed header sets html[data-page-theme]
 * so the header (and browser UI colour) match it. Sections can be held in place while the next
 * one slides over them, so the answer is "the last section in the document whose top edge has
 * passed the header line" — later sections always paint above earlier ones.
 */
export function initTheme() {
  const sections = [...document.querySelectorAll<HTMLElement>('main [data-section-theme], footer[data-section-theme]')];
  if (!sections.length) return;
  const html = document.documentElement;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const colors: Record<string, string> = { ink: '#0b0b0d', coal: '#151417', red: '#ff1a50' };
  const LINE = 36;
  const set = (theme: string) => {
    if (html.dataset.pageTheme !== theme) {
      html.dataset.pageTheme = theme;
      meta?.setAttribute('content', colors[theme] ?? colors.ink);
    }
  };
  if (liteFx()) {
    // phones: nothing is held or pinned, so section positions are plain document offsets —
    // measure them when the page reflows, not on every scroll frame
    let spans: [number, number][] = [];
    const measure = () => {
      const sy = window.scrollY;
      spans = sections.map((s) => {
        const r = s.getBoundingClientRect();
        return [r.top + sy, r.bottom + sy];
      });
    };
    const update = (y: number = getScroll()) => {
      let theme = sections[0].dataset.sectionTheme!;
      for (let i = 0; i < sections.length; i++) if (spans[i][0] - y <= LINE && spans[i][1] - y > LINE) theme = sections[i].dataset.sectionTheme!;
      set(theme);
    };
    let queued = false;
    const refresh = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        measure();
        update();
      });
    };
    measure();
    onScroll((y) => update(y));
    new ResizeObserver(refresh).observe(document.body);
    addEventListener('resize', refresh, { passive: true });
    return;
  }
  const update = () => {
    let theme = sections[0].dataset.sectionTheme!;
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= LINE && r.bottom > LINE) theme = s.dataset.sectionTheme!;
    }
    set(theme);
  };
  onScroll(update);
  addEventListener('resize', update, { passive: true });
}
