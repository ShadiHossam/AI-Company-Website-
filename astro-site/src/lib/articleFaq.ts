// Post-processes a rendered article body (EN or AR) after sanitizing:
//  - numbers the questions in the FAQ section,
//  - builds FAQPage JSON-LD from the same questions and answers,
//  - reports whether the body already ends with a call to action, so the
//    page template can skip its own CTA band instead of stacking two.
//
// Article bodies come from marked, so top-level blocks are well-formed
// elements. FAQ questions are written either as `### Question?` headings or as
// a paragraph that opens with `**Question?**` (answer on the same paragraph or
// the next ones). Both are handled.

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ArticleFaqResult {
  html: string;
  faq: FaqItem[];
  faqSchema: object | null;
  endsWithCta: boolean;
}

// The headings used for FAQ sections across the corpus. Anchored to the whole
// heading so a section like "The questions to ask a vendor" is not mistaken
// for an FAQ.
const FAQ_HEADING =
  /^\s*(?:(?:faqs?|frequently asked questions)(?:\s*[:\-–]\s*.+|\s+(?:about|on|for)\s+.+)?|(?:الأسئلة الشائعة|أسئلة شائعة|أسئلة متكررة|الأسئلة المتكررة)(?:\s+(?:عن|حول|في)\s+.+|\s*[:\-–]\s*.+|\s*\(faq\))?|أسئلة يطرحها العملاء|faq الأسئلة الشائعة)\s*$/i;

// A block that asks the reader to book, call or get in touch.
const CTA_PATTERN =
  /(\/contact\b|calendly\.com|data-action="openModal|احجز|book (a|your)\b|schedule a (free|call)|free (15|30|45)[- ]minute|free (strategy|consultation|audit)|استشارة مجانية|مكالمة مجانية|تواصل(وا)? معنا|get in touch|talk to (us|our|an advisor))/i;

// Existing manual numbering on a question ("3. ", "3) ", "Q3: ", "Question 3: ").
const EXISTING_NUMBER = /^\s*(?:(?:q|question|س|سؤال)\s*\d*\s*[:.)-]\s*|\d+\s*[.)-]\s+|[٠-٩]+\s*[.)-]\s+)/i;

export interface Block {
  tag: string;
  html: string;
  start: number;
  end: number;
}

/** Splits HTML into its top-level elements (text between them is ignored). */
export function topLevelBlocks(html: string): Block[] {
  const blocks: Block[] = [];
  const openRe = /<([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(\/?)>/g;
  let i = 0;
  while (i < html.length) {
    openRe.lastIndex = i;
    const m = openRe.exec(html);
    if (!m) break;
    const tag = m[1].toLowerCase();
    const start = m.index;
    const voidTag = m[2] === '/' || /^(br|hr|img)$/.test(tag);
    if (voidTag) {
      const end = openRe.lastIndex;
      blocks.push({ tag, html: html.slice(start, end), start, end });
      i = end;
      continue;
    }
    // Find the matching close tag, counting nested tags of the same name.
    const tagRe = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    tagRe.lastIndex = openRe.lastIndex;
    let depth = 1;
    let end = html.length;
    let t: RegExpExecArray | null;
    while ((t = tagRe.exec(html))) {
      depth += t[1] ? -1 : 1;
      if (depth === 0) {
        end = tagRe.lastIndex;
        break;
      }
    }
    blocks.push({ tag, html: html.slice(start, end), start, end });
    i = end;
  }
  return blocks;
}

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ',
};

export function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|li|h\d|tr|div)>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (ent, name: string) => {
      const n = name.toLowerCase();
      if (n in ENTITIES) return ENTITIES[n];
      if (n.startsWith('#x')) return String.fromCodePoint(parseInt(n.slice(2), 16));
      if (n.startsWith('#')) return String.fromCodePoint(parseInt(n.slice(1), 10));
      return ent;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

export function isCtaBlock(html: string): boolean {
  if (/^<h\d/i.test(html)) return false;
  return CTA_PATTERN.test(html) && htmlToText(html).length < 600;
}

/** Strips an existing "3. " / "Q3: " prefix from the start of an element's inner HTML. */
function stripExistingNumber(inner: string): string {
  const lead = inner.match(/^(\s*(?:<[^>]+>\s*)*)/)?.[1] ?? '';
  const rest = inner.slice(lead.length);
  return lead + rest.replace(EXISTING_NUMBER, '');
}

const numBadge = (n: number) => `<span class="faq-num" aria-hidden="true">${n}</span>`;

export function processArticleFaq(html: string): ArticleFaqResult {
  const blocks = topLevelBlocks(html);

  const lastContent = [...blocks].reverse().find((b) => b.tag !== 'hr' && htmlToText(b.html) !== '');
  const endsWithCta = lastContent ? isCtaBlock(lastContent.html) : false;

  const h2Index = blocks.findIndex((b) => b.tag === 'h2' && FAQ_HEADING.test(htmlToText(b.html)));
  if (h2Index === -1) return { html, faq: [], faqSchema: null, endsWithCta };

  let sectionEnd = blocks.findIndex((b, idx) => idx > h2Index && b.tag === 'h2');
  if (sectionEnd === -1) sectionEnd = blocks.length;
  const section = blocks.slice(h2Index + 1, sectionEnd);

  const useHeadings = section.some((b) => b.tag === 'h3');
  const isBoldQuestion = (b: Block) => {
    if (b.tag !== 'p') return false;
    const m = b.html.match(/^<p[^>]*>\s*<(strong|b)>([\s\S]*?)<\/\1>/i);
    return !!m && /[?؟]\s*[:.]?\s*$/.test(htmlToText(m[2]));
  };
  const isQuestion = (b: Block) => (useHeadings ? b.tag === 'h3' : isBoldQuestion(b));

  const replacements: { start: number; end: number; html: string }[] = [];
  const faq: FaqItem[] = [];
  let n = 0;

  for (let i = 0; i < section.length; i++) {
    const b = section[i];
    if (!isQuestion(b)) continue;
    n++;

    let question: string;
    let inlineAnswer = '';
    let newHtml: string;

    if (useHeadings) {
      const m = b.html.match(/^<h3([^>]*)>([\s\S]*)<\/h3>$/i)!;
      const inner = stripExistingNumber(m[2]);
      question = htmlToText(inner);
      const attrs = /class="/.test(m[1])
        ? m[1].replace(/class="/, 'class="faq-q ')
        : `${m[1]} class="faq-q"`;
      newHtml = `<h3${attrs}>${numBadge(n)}<span class="faq-q-text">${inner}</span></h3>`;
    } else {
      const m = b.html.match(/^<p([^>]*)>(\s*)<(strong|b)>([\s\S]*?)<\/\3>([\s\S]*)<\/p>$/i)!;
      const inner = stripExistingNumber(m[4]);
      question = htmlToText(inner);
      inlineAnswer = m[5].replace(/^\s*(<br\s*\/?>\s*)*/i, '');
      const attrs = /class="/.test(m[1])
        ? m[1].replace(/class="/, 'class="faq-q ')
        : `${m[1]} class="faq-q"`;
      newHtml = `<p${attrs}>${m[2]}<strong>${numBadge(n)}<span class="faq-q-text">${inner}</span></strong>${m[5]}</p>`;
    }
    replacements.push({ start: b.start, end: b.end, html: newHtml });

    // The answer runs until the next question. CTA paragraphs that close the
    // article are not part of the answer, so they stay out of the schema.
    const parts: string[] = [];
    if (htmlToText(inlineAnswer)) parts.push(htmlToText(inlineAnswer));
    for (let j = i + 1; j < section.length && !isQuestion(section[j]); j++) {
      if (isCtaBlock(section[j].html)) continue;
      const t = htmlToText(section[j].html);
      if (t) parts.push(t);
    }
    const answer = parts.join(' ').trim();
    if (question && answer) faq.push({ question, answer });
  }

  if (replacements.length === 0) return { html, faq: [], faqSchema: null, endsWithCta };

  const h2 = blocks[h2Index];
  replacements.unshift({
    start: h2.start,
    end: h2.end,
    html: h2.html.replace(/^<h2([^>]*)>/i, (_s, attrs: string) =>
      /class="/.test(attrs) ? `<h2${attrs.replace(/class="/, 'class="faq-heading ')}>` : `<h2${attrs} class="faq-heading">`,
    ),
  });

  let out = '';
  let pos = 0;
  for (const r of replacements) {
    out += html.slice(pos, r.start) + r.html;
    pos = r.end;
  }
  out += html.slice(pos);

  const faqSchema = faq.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faq.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      }
    : null;

  return { html: out, faq, faqSchema, endsWithCta };
}
