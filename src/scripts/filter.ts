/** Client-side filter for hub pages (all items are in the HTML; filtering only hides). */
export function initFilter() {
  document.querySelectorAll<HTMLElement>('[data-filter]').forEach((root) => {
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-filter-value]')];
    const target = document.querySelector<HTMLElement>(root.dataset.filter!);
    if (!target) return;
    const items = [...target.querySelectorAll<HTMLElement>('[data-tags]')];
    buttons.forEach((b) =>
      b.addEventListener('click', () => {
        const v = b.dataset.filterValue!;
        buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        items.forEach((it) => {
          const show = v === '*' || it.dataset.tags!.split(' ').includes(v);
          it.hidden = !show;
        });
      }),
    );
  });
}
