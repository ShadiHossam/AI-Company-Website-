// Extra JSON-LD supplied by the SEO team for single blog posts, added next to
// what ArticleLayout already outputs. Keyed by `${lang}:${slug}`.
import arWindowPricing from '../data/article-schema/ar-24h-window-and-pricing-extra.json';

type Graph = { '@context': string; '@graph': Record<string, unknown>[] };

const EXTRA: Record<string, Graph> = {
  'ar:24h-window-and-pricing': arWindowPricing as Graph,
};

/**
 * The post's extra graph, or undefined. The WebPage dates follow the post, so
 * they always match the date under the headline and the BlogPosting schema.
 */
export function articleExtraSchema(lang: 'en' | 'ar', slug: string, published: Date, updated?: Date): object | undefined {
  const graph = EXTRA[`${lang}:${slug}`];
  if (!graph) return undefined;
  const day = (d: Date) => d.toISOString().slice(0, 10);
  return {
    ...graph,
    '@graph': graph['@graph'].map((node) =>
      node['@type'] === 'WebPage'
        ? { ...node, datePublished: day(published), dateModified: day(updated ?? published) }
        : node,
    ),
  };
}
