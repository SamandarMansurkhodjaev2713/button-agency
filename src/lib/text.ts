/**
 * Split a short HTML string (plain text with optional <em>/<b> wrappers) into masked words for
 * reveal animations. Server-side only — the DOM ships pre-split, so there is no JS layout work,
 * no flash, and screen readers get the same sentence (spans are inline, text is untouched).
 */
export function splitWords(html: string, start = 0): { html: string; count: number } {
  let i = start;
  const parts = html.split(/(<\/?(?:em|b|strong)>)/g);
  const out: string[] = [];
  for (const part of parts) {
    if (/^<\/?(?:em|b|strong)>$/.test(part)) {
      out.push(part);
      continue;
    }
    const tokens = part.split(/(\s+)/);
    for (const tok of tokens) {
      if (!tok) continue;
      if (/^\s+$/.test(tok)) {
        out.push(' ');
        continue;
      }
      out.push(`<span class="w"><span style="--i:${i}">${tok}</span></span>`);
      i++;
    }
  }
  return { html: out.join(''), count: i - start };
}

/** Split several lines; each line becomes a block-level span. */
export function splitLines(lines: string[]) {
  let idx = 0;
  return lines
    .map((line) => {
      const r = splitWords(line, idx);
      idx += r.count;
      return `<span class="line">${r.html}</span>`;
    })
    .join(' ');
}

export const stripTags = (s: string) => s.replace(/<[^>]+>/g, '');

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const fmtDate = (d: Date, lang: string) =>
  new Intl.DateTimeFormat(lang === 'uz' ? 'uz-Latn-UZ' : lang === 'en' ? 'en-GB' : 'ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
