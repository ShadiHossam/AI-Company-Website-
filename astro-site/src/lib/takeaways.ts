/**
 * Every article body opens with a short intro, then a "Key Takeaways" (or
 * "أهم النقاط") heading and a bullet list. The article page lifts that list out
 * of the body and renders it as a card above the intro, so readers see the
 * summary first.
 *
 * Works on the sanitised HTML that marked produced, not on markdown, so it runs
 * after the link-pruning steps and never sees anything they removed.
 */

export interface TakeawayItem {
  /** Bold lead-in of the bullet, as HTML, without its trailing colon. Absent for a plain bullet. */
  title?: string;
  /** The rest of the bullet, as HTML. */
  body: string;
}

export interface Takeaways {
  heading: string;
  items: TakeawayItem[];
}

export interface SplitBody {
  takeaways: Takeaways | null;
  /** Body HTML with the takeaway heading and list removed. Unchanged when none was found. */
  html: string;
}

// Headings the writers have used for the summary section, lower-cased.
const HEADINGS = new Set([
  'key takeaways', 'key takeaway', 'what to know', 'the short version', 'in brief', 'key points',
  'أهم النقاط', 'باختصار', 'ما تحتاج معرفته', 'الخلاصة', 'النقاط الرئيسية',
]);

const stripTags = (html: string) => html.replace(/<[^>]+>/g, '');

function decode(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ');
}

function parseItem(inner: string): TakeawayItem {
  // marked wraps loose-list items in <p>; unwrap a single paragraph.
  let html = inner.trim().replace(/^<p>([\s\S]*)<\/p>$/, '$1').trim();
  const lead = html.match(/^<strong>([\s\S]*?)<\/strong>\s*([\s\S]*)$/);
  if (!lead) return { body: html };

  let title = lead[1].trim();
  let body = lead[2].trim();
  // "**Claim:** text" keeps the colon inside the bold; "**Claim**: text" outside.
  title = title.replace(/[:：]\s*$/, '');
  body = body.replace(/^[:：]\s*/, '');
  if (!body) return { body: title };
  return { title, body };
}

/**
 * Finds the first <h2> in the body. When it is a takeaway heading followed by a
 * <ul>, returns the parsed list and the body without that section.
 */
export function splitTakeaways(html: string): SplitBody {
  const h2 = /<h2\b[^>]*>([\s\S]*?)<\/h2>\s*/i.exec(html);
  if (!h2) return { takeaways: null, html };

  const heading = decode(stripTags(h2[1])).trim();
  if (!HEADINGS.has(heading.toLowerCase())) return { takeaways: null, html };

  const afterHeading = html.slice(h2.index + h2[0].length);
  const list = /^<ul>([\s\S]*?)<\/ul>\s*/i.exec(afterHeading);
  if (!list) return { takeaways: null, html };

  const items = [...list[1].matchAll(/<li>([\s\S]*?)<\/li>/gi)]
    .map((m) => parseItem(m[1]))
    .filter((i) => stripTags(i.body).trim() !== '');
  if (items.length === 0) return { takeaways: null, html };

  return {
    takeaways: { heading, items },
    html: html.slice(0, h2.index) + afterHeading.slice(list[0].length),
  };
}
