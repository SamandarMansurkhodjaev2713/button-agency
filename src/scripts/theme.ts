import { onScroll } from './smooth';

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
  const update = () => {
    let theme = sections[0].dataset.sectionTheme!;
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= LINE && r.bottom > LINE) theme = s.dataset.sectionTheme!;
    }
    if (html.dataset.pageTheme !== theme) {
      html.dataset.pageTheme = theme;
      meta?.setAttribute('content', colors[theme] ?? colors.ink);
    }
  };
  onScroll(update);
  addEventListener('resize', update, { passive: true });
}
