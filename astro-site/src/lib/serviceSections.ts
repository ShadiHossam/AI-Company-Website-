/**
 * Lays out an SEO-approved service page body (src/data/service-content/*.json)
 * as full-width service page sections instead of one article column.
 *
 * It only groups and wraps the blocks of the approved HTML. It never edits, adds
 * or drops a word: serviceSections.test.ts compares the text before and after.
 * Two blocks move to the end of the page, after the FAQ: References and the CTA.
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

const isP = (b: Block) => b.tag === 'p';
const isList = (b: Block) => b.tag === 'ul' || b.tag === 'ol';
const isIx = (b: Block) => b.cls.split(' ').includes('leno-ix');
const join = (bs: Block[]) => bs.map((b) => b.html).join('\n');

function listItems(html: string): string[] {
  return html.match(/<li\b[^>]*>[\s\S]*?<\/li>/g) ?? [];
}

/** Adds the layout classes to a list; its items stay as they are. */
function renderList(b: Block): string {
  const items = listItems(b.html);
  const titled = items.length > 0 && items.every((li) => /^<li\b[^>]*>\s*<strong>/.test(li));
  const tips = titled && items.every((li) => /<strong>(Tip|Warning):<\/strong>/.test(li));
  let kind = 'svc-rows';
  let html = b.html;
  if (tips) {
    kind = 'svc-tips';
    html = html.replace(/<li>(\s*<strong>Warning:)/g, '<li class="is-warning">$1');
  } else if (titled) {
    kind = 'svc-cards';
  }
  return html.replace(/^<(ul|ol)\b/, `<$1 class="${kind} svc-n${items.length}"`);
}

function renderBlock(b: Block): string {
  if (isList(b)) return renderList(b);
  if (isP(b)) return `<div class="svc-text">${b.html}</div>`;
  return b.html;
}

/** Body blocks in order; neighbouring paragraphs share one text column. */
function renderBody(blocks: Block[]): string {
  const out: string[] = [];
  for (let i = 0; i < blocks.length; i += 1) {
    if (!isP(blocks[i])) {
      out.push(renderBlock(blocks[i]));
      continue;
    }
    const run = [blocks[i]];
    while (i + 1 < blocks.length && isP(blocks[i + 1])) run.push(blocks[(i += 1)]);
    out.push(`<div class="svc-text">${join(run)}</div>`);
  }
  return out.join('\n');
}

interface Group {
  heading: Block;
  blocks: Block[];
}

/** h3 groups: short text ones become a card grid, the rest become split panels. */
function renderGroups(groups: Group[]): string {
  const textOnly = groups.length > 1 && groups.every((g) => g.blocks.every(isP));
  if (textOnly) {
    const cards = groups.map((g) => `<div class="svc-card">${g.heading.html}\n${join(g.blocks)}</div>`).join('\n');
    return `<div class="svc-cards svc-n${groups.length}">${cards}</div>`;
  }
  return groups
    .map((g) => {
      const at = g.blocks.findIndex((b) => !isP(b));
      const lead = at === -1 ? [] : g.blocks.slice(0, at);
      const rest = at === -1 ? g.blocks : g.blocks.slice(at);
      return `<div class="svc-panel"><div class="svc-panel-head">${g.heading.html}\n${join(lead)}</div><div class="svc-panel-body">${rest
        .map((b) => (isList(b) ? renderList(b) : b.html))
        .join('\n')}</div></div>`;
    })
    .join('\n');
}

function renderSection(h2: Block, blocks: Block[], photo?: ServicePhoto): string {
  const firstH3 = blocks.findIndex((b) => b.tag === 'h3');
  const own = firstH3 === -1 ? blocks : blocks.slice(0, firstH3);
  const groups: Group[] = [];
  let tail: Block[] = [];
  if (firstH3 !== -1) {
    for (const b of blocks.slice(firstH3)) {
      if (b.tag === 'h3') groups.push({ heading: b, blocks: [] });
      else groups[groups.length - 1].blocks.push(b);
    }
    // Button rows and tables that close the section belong to the section, not to
    // the last card, together with the paragraph that introduces them.
    const last = groups[groups.length - 1];
    const cardLike = groups.length > 2;
    let cut = last.blocks.length;
    if (cardLike) cut = Math.min(1, cut);
    else while (cut > 1 && last.blocks[cut - 1].cls === 'leno-btnbox') cut -= 1;
    tail = last.blocks.splice(cut);
  }

  const firstOther = own.findIndex((b) => !isP(b));
  const lead = firstOther === -1 ? own : own.slice(0, firstOther);
  let rest = firstOther === -1 ? [] : own.slice(firstOther);

  let head: string;
  if (photo) {
    const src = photo.src.replace(/&/g, '&amp;');
    head = `<div class="svc-split"><div>${h2.html}\n${join(lead)}</div><div class="svc-photo"><img src="${src}" alt="${photo.alt}" width="900" height="675" loading="lazy" decoding="async"/></div></div>`;
  } else if (rest.length > 0 && isIx(rest[0])) {
    head = `<div class="svc-split"><div>${h2.html}\n${join(lead)}</div>${rest[0].html}</div>`;
    rest = rest.slice(1);
  } else if (lead.length > 1 || (rest.length === 0 && groups.length === 0)) {
    head = `<div class="svc-split svc-split-text"><div>${h2.html}</div><div>${join(lead)}</div></div>`;
  } else {
    head = `<div class="svc-head">${h2.html}\n${join(lead)}</div>`;
  }

  return [head, renderBody(rest), renderGroups(groups), renderBody(tail)].filter(Boolean).join('\n');
}

const wrap = (inner: string, cls = '') =>
  `<section class="svc-section${cls ? ` ${cls}` : ''}"><div class="container">${inner}</div></section>`;

export function layoutServiceBody(html: string, photo?: ServicePhoto): ServiceLayout {
  const blocks = topLevelBlocks(html);
  const intro: Block[] = [];
  const sections: { h2: Block; blocks: Block[] }[] = [];
  let cta = '';
  for (const b of blocks) {
    if (b.cls === 'leno-cta') cta = b.html;
    else if (b.tag === 'h2') sections.push({ h2: b, blocks: [] });
    else if (sections.length === 0) intro.push(b);
    else sections[sections.length - 1].blocks.push(b);
  }

  const media = intro.filter((b) => isIx(b) || b.tag === 'img');
  const copy = intro.filter((b) => !media.includes(b));
  const out = [wrap(`<div class="svc-split svc-intro"><div>${join(copy)}</div><div>${join(media)}</div></div>`)];

  let references = '';
  let shown = 0;
  for (const s of sections) {
    if (/>\s*References\s*</.test(s.h2.html)) {
      references = `<section class="svc-section svc-refs"><div class="container">${s.h2.html}\n${join(s.blocks)}</div></section>`;
      continue;
    }
    out.push(wrap(renderSection(s.h2, s.blocks, shown === 0 ? photo : undefined), shown % 2 === 0 ? 'is-soft' : ''));
    shown += 1;
  }

  return {
    main: out.join('\n'),
    references,
    cta: cta && `<section class="svc-cta"><div class="container">${cta}</div></section>`,
  };
}
