import { describe, expect, it } from 'vitest';
import { articleExtraSchema } from '../../lib/articleExtraSchema';

describe('articleExtraSchema', () => {
  it('returns the graph with the dates of the post itself', () => {
    const graph = articleExtraSchema('ar', '24h-window-and-pricing', new Date('2026-02-23'), new Date('2027-01-04T09:00:00Z')) as any;
    const page = graph['@graph'].find((n: any) => n['@type'] === 'WebPage');
    expect(page.datePublished).toBe('2026-02-23');
    expect(page.dateModified).toBe('2027-01-04');
  });

  it('returns nothing for every other post', () => {
    expect(articleExtraSchema('en', '24h-window-and-pricing', new Date())).toBeUndefined();
    expect(articleExtraSchema('ar', 'another-post', new Date())).toBeUndefined();
  });
});
