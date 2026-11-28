// HowTo and ItemList JSON-LD for the few articles whose spine is a numbered
// procedure or a list of named alternatives.
//
// Which articles qualify is a decision made by reading them, recorded in
// data/articleLists.ts. Everything that goes into the markup is lifted
// verbatim from the rendered body (heading, list items, table cells), so the
// schema can never claim a step the reader cannot see on the page. If an
// article is edited and its heading or list disappears, the entry quietly
// produces nothing instead of publishing stale markup.
//
// Article, BreadcrumbList and FAQPage are emitted elsewhere (ArticleLayout,
// lib/articleFaq) and are deliberately not repeated here.

import { htmlToText, topLevelBlocks, type Block } from './articleFaq';
import { ARTICLE_LISTS, type ArticleListEntry } from '../data/articleLists';

export type ListNode = { name: string; text: string };

export function articleListEntry(lang: 'en' | 'ar', slug: string): ArticleListEntry | undefined {
  return ARTICLE_LISTS[`${lang}:${slug}`];
}

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/** The inner HTML of a block, without its own open and close tags. */
function inner(b: Block): string {
  return b.html.replace(/^<[^>]+>/, '').replace(/<\/[a-z0-9]+>\s*$/i, '');
}

/** Name = the bold lead of an item when it has one, otherwise the whole item. */
function liNode(liHtml: string): ListNode | null {
  const body = inner({ tag: 'li', html: liHtml, start: 0, end: 0 });
  const text = htmlToText(body);
  if (!text) return null;
  const lead = body.match(/^\s*(?:<p[^>]*>\s*)?<(strong|b)>([\s\S]*?)<\/\1>/i);
  // Trailing sentence punctuation is dropped from the name only; the text keeps it.
  const name = (lead ? htmlToText(lead[2]) : '').replace(/[.:،؛]+$/, '').trim();
  return { name: name || text, text };
}

function listItems(listHtml: string): ListNode[] {
  return topLevelBlocks(inner({ tag: 'ol', html: listHtml, start: 0, end: 0 }))
    .filter((b) => b.tag === 'li')
    .map((b) => liNode(b.html))
    .filter((n): n is ListNode => !!n);
}

function tableFirstColumn(tableHtml: string): ListNode[] {
  const rows = [...tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  const out: ListNode[] = [];
  for (const [, row] of rows) {
    const cell = row.match(/<td[^>]*>([\s\S]*?)<\/td>/i); // header rows use <th>
    const text = cell ? htmlToText(cell[1]) : '';
    if (text) out.push({ name: text, text });
  }
  return out;
}

export interface ExtractedList {
  heading: string;
  items: ListNode[];
}

/** Pulls the configured list out of a rendered article body, or null if it is not there. */
export function extractArticleList(html: string, entry: ArticleListEntry): ExtractedList | null {
  const blocks = topLevelBlocks(html);
  const target = norm(entry.heading);

  let items: ListNode[] = [];
  let heading = entry.heading;

  if (entry.source === 'h2s') {
    // The items are the headings themselves ("The first sign: ...").
    const pattern = new RegExp(entry.heading);
    items = blocks
      .filter((b) => b.tag === 'h2' && pattern.test(norm(htmlToText(b.html))))
      .map((b) => norm(htmlToText(b.html)))
      .map((t) => ({ name: t, text: t }));
    heading = entry.name ?? entry.heading;
  } else {
    const at = blocks.findIndex((b) => /^h[23]$/.test(b.tag) && norm(htmlToText(b.html)) === target);
    if (at === -1) return null;
    const level = Number(blocks[at].tag[1]);
    let end = blocks.length;
    for (let i = at + 1; i < blocks.length; i++) {
      const m = blocks[i].tag.match(/^h([1-6])$/);
      if (m && Number(m[1]) <= level) { end = i; break; }
    }
    const section = blocks.slice(at + 1, end);
    if (entry.source === 'table') {
      const t = section.find((b) => b.tag === 'table');
      if (t) items = tableFirstColumn(t.html);
    } else {
      const lists = section.filter((b) => b.tag === 'ol');
      const chosen = entry.source === 'section-ol' ? lists : lists.slice(0, 1);
      items = chosen.flatMap((l) => listItems(l.html));
    }
  }

  return items.length >= 3 ? { heading, items } : null;
}

export function buildArticleListSchema(
  entry: ArticleListEntry,
  html: string,
  articleUrl: string,
  imageUrl: string,
): object | null {
  const found = extractArticleList(html, entry);
  if (!found) return null;
  const { heading, items } = found;

  if (entry.type === 'howto') {
    return {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      '@id': `${articleUrl}#howto`,
      name: heading,
      image: imageUrl,
      step: items.map((it, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: it.name,
        text: it.text,
      })),
    };
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${articleUrl}#itemlist`,
    name: heading,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
    })),
  };
}
