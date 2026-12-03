/**
 * Whichever [data-section-theme] sits under the fixed header sets html[data-page-theme]
 * so the header (and browser UI colour) match it.
 */
export function initTheme() {
  const sections = [...document.querySelectorAll<HTMLElement>('main [data-section-theme], footer[data-section-theme]')];
  if (!sections.length || !('IntersectionObserver' in window)) return;
  const html = document.documentElement;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const colors: Record<string, string> = { paper: '#f1eee7', ink: '#0d0d0f', red: '#e4003a' };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const theme = (e.target as HTMLElement).dataset.sectionTheme!;
        if (html.dataset.pageTheme !== theme) {
          html.dataset.pageTheme = theme;
          meta?.setAttribute('content', colors[theme] ?? colors.paper);
        }
      }
    },
    { rootMargin: '-36px 0px -96% 0px', threshold: 0 },
  );
  sections.forEach((s) => io.observe(s));
}
