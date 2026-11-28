/**
 * Adds `inLanguage` to the page-level nodes of a JSON-LD payload.
 *
 * Arabic pages set it by hand on most nodes and English pages almost never
 * did, so Google got an explicit language for one half of each hreflang pair
 * and had to guess for the other. Both base layouts run their ld+json through
 * this, which fills the gap everywhere without touching each page.
 *
 * Only schema.org types that accept `inLanguage` (CreativeWork and its page
 * types) are touched. Organization, LocalBusiness, BreadcrumbList, Service and
 * Person nodes are left alone, and a value a page already set always wins.
 */
const TYPES_WITH_LANGUAGE = new Set([
  'WebPage',
  'AboutPage',
  'ContactPage',
  'CollectionPage',
  'FAQPage',
  'ItemPage',
  'QAPage',
  'WebSite',
  'Article',
  'BlogPosting',
  'NewsArticle',
  'TechArticle',
  'HowTo',
]);

function takesLanguage(node: Record<string, unknown>): boolean {
  const type = node['@type'];
  const types = Array.isArray(type) ? type : [type];
  return types.some((t) => typeof t === 'string' && TYPES_WITH_LANGUAGE.has(t));
}

export function withInLanguage<T>(data: T, lang: string): T {
  if (Array.isArray(data)) return data.map((item) => withInLanguage(item, lang)) as T;
  if (!data || typeof data !== 'object') return data;
  const node = data as Record<string, unknown>;
  const out: Record<string, unknown> = { ...node };
  if (Array.isArray(node['@graph'])) out['@graph'] = withInLanguage(node['@graph'], lang);
  if (takesLanguage(node) && out.inLanguage === undefined) out.inLanguage = lang;
  return out as T;
}
