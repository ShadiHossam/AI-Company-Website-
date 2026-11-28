import { splitTakeaways, type Takeaways } from './takeaways';

/**
 * Cuts a rendered article body into the pieces the article layout places
 * separately: the takeaway card, the intro, the table of contents, and the
 * sections either side of the inline CTA. Doing this on the server (rather than
 * moving nodes in the browser, as the page used to) means the reader never sees
 * the layout jump after load.
 */

export interface TocEntry {
  id: string;
  /** Heading text as HTML (entities kept encoded). */
  html: string;
}

export interface PreparedBody {
  takeaways: Takeaways | null;
  /** Everything before the first section heading. */
  intro: string;
  /** From the first h2 up to (not including) the second. */
  head: string;
  /** From the second h2 on. Empty when the body has fewer than two sections. */
  tail: string;
  toc: TocEntry[];
  words: number;
}

const stripTags = (html: string) => html.replace(/<[^>]+>/g, ' ');

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&[a-z0-9#]+;/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function prepareArticleBody(html: string): PreparedBody {
  const { takeaways, html: rest } = splitTakeaways(html);

  const toc: TocEntry[] = [];
  const used = new Set<string>();
  const withIds = rest.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi, (_m, attrs: string, inner: string) => {
    const existing = /\bid="([^"]+)"/.exec(attrs)?.[1];
    let id = existing ?? (slugify(stripTags(inner)) || `section-${toc.length + 1}`);
    if (!existing) {
      const base = id;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    }
    used.add(id);
    toc.push({ id, html: stripTags(inner).replace(/\s+/g, ' ').trim() });
    return existing ? `<h2${attrs}>${inner}</h2>` : `<h2${attrs} id="${id}">${inner}</h2>`;
  });

  const starts = [...withIds.matchAll(/<h2\b/gi)].map((m) => m.index!);
  const first = starts[0] ?? withIds.length;
  const second = starts[1] ?? withIds.length;

  const takeawayText = takeaways ? takeaways.items.map((i) => `${i.title ?? ''} ${i.body}`).join(' ') : '';
  const words = stripTags(withIds + ' ' + takeawayText).split(/\s+/).filter(Boolean).length;

  return {
    takeaways,
    intro: withIds.slice(0, first),
    head: withIds.slice(first, second),
    tail: withIds.slice(second),
    toc,
    words,
  };
}
