import { ensure, onMeasure, track } from './geom';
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
  // flow positions answer this even for held sections: a held block stays on screen exactly
  // until the next block's top edge reaches the line, which is when its flow box ends there too
  const boxes = sections.map((s) => track(s));
  const update = (y: number = getScroll()) => {
    ensure();
    let theme = sections[0].dataset.sectionTheme!;
    for (let i = 0; i < sections.length; i++) {
      const top = boxes[i].top - y;
      if (top <= LINE && top + boxes[i].height > LINE) theme = sections[i].dataset.sectionTheme!;
    }
    set(theme);
  };
  onScroll((y) => update(y));
  onMeasure(() => update());
}
