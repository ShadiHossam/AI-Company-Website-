/**
 * Lays out an SEO-approved service page body (src/data/service-content/*.json)
 * as full-width service page sections instead of one article column.
 *
 * It only groups and wraps the blocks of the approved HTML. It never edits, adds
 * or drops a word: serviceSections.test.ts compares the text before and after.
 *
 * The layout follows what a block means, not only its tag:
 * - steps:  things that happen in order, on a connected line
 * - cards:  things you can buy or choose
 * - defs:   rules, factors and requirements, as a plain list beside its heading
 * - tables: full width, with the paragraph that explains them attached below
 * PAGES holds the choices a tag cannot tell us, per page and section.
 *
 * References and the CTA move to the end of the page, after the FAQ, and a few
 * interactive blocks move to the section that covers the same subject.
 */
export interface ServicePhoto {
  src: string;
  alt: string;
}

interface Block {
  tag: string;
  cls: string;
  html: string;
}

export interface ServiceLayout {
  /** Sections shown before the FAQ. */
  main: string;
  /** References, shown after the FAQ. */
  references: string;
  /** Closing call to action, last on the page. */
  cta: string;
}

const VOID = new Set(['img', 'br', 'input', 'hr']);

/** Splits HTML into its top-level elements. The input is our own well-formed copy. */
export function topLevelBlocks(html: string): Block[] {
  const blocks: Block[] = [];
  const re = /<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/gi;
  let depth = 0;
  let start = 0;
  let tag = '';
  let cls = '';
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const name = m[2].toLowerCase();
    const isVoid = VOID.has(name) || m[3].endsWith('/');
    if (m[1]) {
      depth -= 1;
    } else {
      if (depth === 0) {
        start = m.index;
        tag = name;
        cls = /\bclass="([^"]*)"/.exec(m[3])?.[1] ?? '';
      }
      if (!isVoid) depth += 1;
    }
    if (depth === 0) blocks.push({ tag, cls, html: html.slice(start, re.lastIndex) });
  }
  return blocks;
}

type ListKind = 'steps' | 'cards';

interface PagePlan {
  /** Lists that are steps or cards. Every other list is a plain "defs" list. */
  lists: Record<string, ListKind>;
  /** Interactive block id -> id of the section that covers the same subject. */
  move?: Record<string, string>;
}

/** Keyed by the page path (the `canonical` field without the domain). */
const PAGES: Record<string, PagePlan> = {
  '/pricing/ai-automation-cost': {
    lists: { 'sec-5': 'cards', 'sec-7': 'steps' },
    move: { 'ix-compare-ai-automation-quotes': 'sec-6' },
  },
  '/services/ai-automation': { lists: { 'sec-3': 'steps', 'sec-5': 'steps' } },
  '/services/ai-automation/dubai': { lists: { 'sec-5': 'steps', 'sec-6': 'steps' } },
  '/services/ai-chatbot-development': { lists: { 'sec-4': 'cards', 'sec-9': 'steps' } },
  '/services/ai-strategy': { lists: { 'sec-1': 'cards', 'sec-3': 'cards', 'sec-4': 'steps' } },
  '/services/arabic-ai/chatbots': {
    lists: { 'sec-2': 'cards', 'sec-4': 'steps' },
    move: { 'ix-arabic-chatbot-testing': 'sec-4' },
  },
  '/services/custom-ai-development': {
    lists: { 'sec-1': 'cards', 'sec-4': 'cards', 'sec-6': 'steps' },
    move: { 'ix-choose-ai-development-company': 'sec-5' },
  },
  '/services/whatsapp-ai-automation': {
    lists: { 'sec-1': 'cards', 'sec-2': 'cards', 'sec-4': 'steps' },
    move: { 'ix-whatsapp-conversation-flow': 'sec-4' },
  },
  '/services/whatsapp-ai-automation/business-api': { lists: { 'sec-7': 'cards', 'sec-8': 'steps' } },
};

const isP = (b?: Block) => b?.tag === 'p';
const isList = (b?: Block) => b?.tag === 'ul' || b?.tag === 'ol';
const isIx = (b?: Block) => !!b && b.cls.split(' ').includes('leno-ix');
const isTable = (b?: Block) => b?.cls === 'leno-scroll';
const isButtons = (b?: Block) => b?.cls === 'leno-btnbox';
const join = (bs: Block[]) => bs.map((b) => b.html).join('\n');
const idOf = (b: Block) => /\bid="([^"]*)"/.exec(b.html)?.[1] ?? '';

/** Adds the layout classes to a list; its items stay as they are. */
function renderList(b: Block, kind?: ListKind): string {
  const items = b.html.match(/<li\b[^>]*>[\s\S]*?<\/li>/g) ?? [];
  const titled = items.length > 0 && items.every((li) => /^<li\b[^>]*>\s*<strong>/.test(li));
  const tips = titled && items.every((li) => /<strong>(Tip|Warning):<\/strong>/.test(li));
  let cls: string = kind ?? (titled ? 'defs' : 'rows');
  let html = b.html;
  if (tips) {
    cls = 'tips';
    html = html.replace(/<li>(\s*<strong>Warning:)/g, '<li class="is-warning">$1');
  }
  return html.replace(/^<(ul|ol)\b/, `<$1 class="svc-${cls} svc-n${items.length}"`);
}

/** Text on the start side, what it introduces beside it, what comments on it under the text. */
function rail(text: string, main: string, note: string): string {
  return `<div class="svc-rail"><div class="svc-rail-text">${text}</div><div class="svc-rail-main">${main}</div>${
    note && `<div class="svc-rail-note">${note}</div>`
  }</div>`;
}

/** Paragraphs and buttons that directly follow a block. */
function takeNote(blocks: Block[], from: number): Block[] {
  const note: Block[] = [];
  let i = from;
  while (isP(blocks[i])) note.push(blocks[i++]);
  // A paragraph that introduces the next list, table or tool belongs to that block.
  if (blocks[i] && !isButtons(blocks[i])) while (note.length && /:\s*<\/p>$/.test(note[note.length - 1].html)) note.pop();
  if (note.length === i - from && isButtons(blocks[i])) note.push(blocks[i]);
  return note;
}

/** Lays out blocks in order. `opening` is the section heading that starts the first row. */
function renderFlow(blocks: Block[], kind: ListKind | undefined, opening = ''): string {
  const out: string[] = [];
  let i = 0;
  let head = opening;
  while (i < blocks.length || head) {
    const text: Block[] = [];
    while (isP(blocks[i])) text.push(blocks[i++]);
    // Buttons after plain text stay under that text.
    if (head && text.length > 0 && isButtons(blocks[i])) text.push(blocks[i++]);
    const main = blocks[i];
    const top = head
      ? `<div class="svc-top"><div>${head}</div><div>${join(text)}</div></div>`
      : text.length > 0 && `<div class="svc-note">${join(text)}</div>`;

    if (!main) {
      if (top) out.push(top);
      break;
    }
    i += 1;
    if (isButtons(main)) {
      if (top) out.push(top);
      out.push(main.html);
    } else if (isIx(main) || (isList(main) && !kind)) {
      const note = takeNote(blocks, i);
      i += note.length;
      const html = isList(main) ? renderList(main) : main.html;
      // A checklist followed by the same points as a list: list beside it, under the text.
      if (isIx(main) && note.length === 0 && isList(blocks[i]) && !kind && (head || text.length > 0)) {
        out.push(rail(`${head}\n${join(text)}`, html, renderList(blocks[i])));
        i += 1;
        head = '';
        continue;
      }
      // "...these three:" must lead into its list, so what comments on the list goes under the list.
      const leadsIn = /:\s*<\/p>$/.test(text[text.length - 1]?.html ?? '');
      if (head || text.length > 0) {
        const under = leadsIn && note.length > 0 ? `<div class="svc-note">${join(note)}</div>` : '';
        out.push(rail(`${head}\n${join(text)}`, `${html}${under}`, leadsIn ? '' : join(note)));
      }
      else out.push(html, note.length > 0 ? `<div class="svc-note">${join(note)}</div>` : '');
    } else {
      const note = takeNote(blocks, i);
      i += note.length;
      if (top) out.push(top);
      const html = isList(main) ? renderList(main, kind) : main.html;
      const foot = note.length > 0 ? `<div class="svc-note">${join(note)}</div>` : '';
      out.push(isTable(main) ? `<div class="svc-figure">${html}${foot}</div>` : `${html}\n${foot}`);
    }
    head = '';
  }
  return out.filter(Boolean).join('\n');
}

interface Group {
  heading: Block;
  blocks: Block[];
}

/** Sub-headed parts: services as cards, short parts side by side, tools and wide tables in full rows. */
function renderGroups(groups: Group[]): string {
  if (groups.length > 2 && groups.every((g) => g.blocks.every(isP))) {
    const cards = groups.map((g) => `<div class="svc-card">${g.heading.html}\n${join(g.blocks)}</div>`).join('\n');
    return `<div class="svc-cards svc-n${groups.length}">${cards}</div>`;
  }
  const wide = (g: Group) => g.blocks.some((b) => isIx(b) || (isTable(b) && (b.html.match(/<th\b/g) ?? []).length > 2));
  const out: string[] = [];
  let pair: Group[] = [];
  const flush = () => {
    if (pair.length === 1) out.push(`<div class="svc-part">${renderPart(pair[0])}</div>`);
    else if (pair.length > 1) {
      out.push(
        `<div class="svc-parts svc-n${pair.length}">${pair
          .map((g) => `<div>${g.heading.html}\n${g.blocks.map((b) => (isList(b) ? renderList(b) : b.html)).join('\n')}</div>`)
          .join('\n')}</div>`,
      );
    }
    pair = [];
  };
  for (const g of groups) {
    if (wide(g)) {
      flush();
      out.push(`<div class="svc-part">${renderPart(g)}</div>`);
    } else pair.push(g);
  }
  flush();
  return out.join('\n');
}

function renderPart(g: Group): string {
  return renderFlow(g.blocks, undefined, g.heading.html);
}

function renderSection(h2: Block, blocks: Block[], kind?: ListKind, photo?: ServicePhoto): string {
  const firstH3 = blocks.findIndex((b) => b.tag === 'h3');
  const own = firstH3 === -1 ? blocks : blocks.slice(0, firstH3);
  const groups: Group[] = [];
  let tail: Block[] = [];
  if (firstH3 !== -1) {
    for (const b of blocks.slice(firstH3)) {
      if (b.tag === 'h3') groups.push({ heading: b, blocks: [] });
      else groups[groups.length - 1].blocks.push(b);
    }
    // What closes the section belongs to the section, not to its last part.
    const last = groups[groups.length - 1].blocks;
    if (groups.length > 2 && groups.slice(0, -1).every((g) => g.blocks.every(isP))) tail = last.splice(1);
    else if (isButtons(last[last.length - 1])) tail = last.splice(-1);
  }

  const parts: string[] = [];
  if (photo) {
    const lead: Block[] = [];
    while (isP(own[lead.length])) lead.push(own[lead.length]);
    const src = photo.src.replace(/&/g, '&amp;');
    parts.push(
      `<div class="svc-photo-row"><div>${h2.html}\n${join(lead)}</div><div class="svc-photo"><img src="${src}" alt="${photo.alt}" width="900" height="675" loading="lazy" decoding="async"/></div></div>`,
      renderFlow(own.slice(lead.length), kind),
    );
  } else {
    parts.push(renderFlow(own, kind, h2.html));
  }
  parts.push(renderGroups(groups), renderFlow(tail, kind));
  return parts.filter(Boolean).join('\n');
}

const wrap = (inner: string, cls = '') =>
  `<section class="svc-section${cls ? ` ${cls}` : ''}"><div class="container">${inner}</div></section>`;

export function layoutServiceBody(html: string, path: string, photo?: ServicePhoto): ServiceLayout {
  const plan = PAGES[path] ?? { lists: {} };
  const intro: Block[] = [];
  const sections: { id: string; h2: Block; blocks: Block[] }[] = [];
  let cta = '';
  for (const b of topLevelBlocks(html)) {
    if (b.cls === 'leno-cta') cta = b.html;
    else if (b.tag === 'h2') sections.push({ id: idOf(b), h2: b, blocks: [] });
    else if (sections.length === 0) intro.push(b);
    else sections[sections.length - 1].blocks.push(b);
  }

  for (const [ix, to] of Object.entries(plan.move ?? {})) {
    const from = sections.find((s) => s.blocks.some((b) => isIx(b) && idOf(b) === ix));
    const target = sections.find((s) => s.id === to);
    if (!from || !target) continue;
    const [block] = from.blocks.splice(from.blocks.findIndex((b) => idOf(b) === ix), 1);
    const at = target.blocks.findIndex((b) => !isP(b));
    target.blocks.splice(at === -1 ? target.blocks.length : at, 0, block);
  }

  const media = intro.filter((b) => isIx(b) || b.tag === 'img');
  const copy = intro.filter((b) => !media.includes(b));
  const out = [wrap(rail(join(copy), join(media), ''), 'svc-intro')];

  let references = '';
  let shown = 0;
  for (const s of sections) {
    if (/>\s*References\s*</.test(s.h2.html)) {
      references = `<section class="svc-section svc-refs"><div class="container">${s.h2.html}\n${join(s.blocks)}</div></section>`;
      continue;
    }
    out.push(
      wrap(renderSection(s.h2, s.blocks, plan.lists[s.id], shown === 0 ? photo : undefined), shown % 2 === 0 ? 'is-soft' : ''),
    );
    shown += 1;
  }

  return {
    main: out.join('\n'),
    references,
    cta: cta && `<section class="svc-cta"><div class="container">${cta}</div></section>`,
  };
}
