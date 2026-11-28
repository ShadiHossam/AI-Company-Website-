/**
 * Picks "related articles" for a post. The old pick was the first three rows of
 * the same category in whatever order Postgres returned them, so a post about
 * WhatsApp pricing could be "related" to one about clinic receptionists while a
 * near-identical guide went unlinked. This ranks candidates by shared title
 * words first, category second, and freshness last.
 */

export interface RelatedCandidate {
  slug: string;
  title: string;
  ar_title?: string | null;
  category: string;
  og_image?: string | null;
  og_image_alt?: string | null;
  pub_date?: string | null;
}

export interface RelatedPost {
  title: string;
  slug: string;
  category: string;
  image?: string;
  imageAlt?: string;
  date?: string;
}

// Words that appear in most titles on this site and say nothing about the topic.
const STOP = new Set([
  'the', 'and', 'for', 'how', 'what', 'why', 'when', 'with', 'your', 'you', 'from', 'into', 'that', 'this',
  'are', 'does', 'can', 'its', 'not', 'vs', 'guide', 'uae', 'dubai', 'abu', 'dhabi', 'business', 'businesses',
  'company', 'companies', 'sme', 'smes', '2025', '2026', 'cost', 'costs',
  'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'كيف', 'ما', 'ماذا', 'هل', 'لماذا', 'دليل', 'الإمارات', 'الامارات',
  'دبي', 'ظبي', 'أبوظبي', 'شركتك', 'للشركات', 'الشركات', 'أو', 'و',
]);

const GENERIC_IMAGE = '/assets/og-blog.jpg';

export function titleTokens(...titles: (string | null | undefined)[]): Set<string> {
  const out = new Set<string>();
  for (const t of titles) {
    if (!t) continue;
    for (const w of t.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
      if (w.length >= 3 && !STOP.has(w)) out.add(w);
    }
  }
  return out;
}

export function rankRelated(
  current: { slug: string; title: string; arTitle?: string | null; category: string },
  candidates: RelatedCandidate[],
  limit: number,
  lang: 'en' | 'ar' = 'en',
): RelatedPost[] {
  const mine = titleTokens(current.title, current.arTitle);
  const seen = new Set<string>([current.slug]);
  const now = Date.now();

  const scored = candidates
    .filter((c) => {
      if (seen.has(c.slug)) return false;
      seen.add(c.slug);
      return true;
    })
    .map((c) => {
      let shared = 0;
      for (const w of titleTokens(c.title, c.ar_title)) if (mine.has(w)) shared++;
      const ageDays = c.pub_date ? (now - new Date(c.pub_date).getTime()) / 86_400_000 : 365;
      const hasImage = !!c.og_image && c.og_image !== GENERIC_IMAGE;
      const score =
        shared * 2 +
        (c.category === current.category ? 2.5 : 0) +
        (hasImage ? 0.5 : 0) +
        Math.max(0, 1 - ageDays / 365); // up to +1 for posts from the last year
      return { c, score, hasImage };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ c, hasImage }) => {
    const title = lang === 'ar' ? (c.ar_title ?? c.title) : c.title;
    return {
      title,
      slug: c.slug,
      category: c.category,
      image: hasImage ? c.og_image! : undefined,
      imageAlt: c.og_image_alt ?? title,
      date: c.pub_date ?? undefined,
    };
  });
}
