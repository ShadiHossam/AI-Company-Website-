import { describe, it, expect, vi } from 'vitest';

// The real list is empty between staged rollouts; pin a fixture so the
// pending-page filtering stays covered.
vi.mock('../../data/pendingPages', () => ({ PENDING_PAGES: ['/industries/pharmacies'] }));

import { isPageLive, getRelatedLinks } from '../../lib/internalLinks';
import type { IndustryServiceRelation, TopicCluster } from '../../data/pageRelations';

describe('isPageLive', () => {
  it('returns true for a path not in the pending list', () => {
    expect(isPageLive('/industries/retail')).toBe(true);
  });

  it('returns false for a path in the pending list', () => {
    expect(isPageLive('/industries/pharmacies')).toBe(false);
  });

  it('normalizes a trailing slash before comparing', () => {
    expect(isPageLive('/industries/pharmacies/')).toBe(false);
  });

  it('treats the root path "/" as live without stripping it to empty', () => {
    expect(isPageLive('/')).toBe(true);
  });
});

const testRelations: IndustryServiceRelation[] = [
  {
    industry: { path: '/industries/retail', label: 'Retail' },
    services: [{ path: '/services/ai-agents/customer-support', label: 'AI Customer Support Agents' }],
  },
];

describe('getRelatedLinks', () => {
  it('returns the related services for an industry page (forward lookup)', () => {
    const result = getRelatedLinks('/industries/retail', testRelations);
    expect(result).toEqual({
      heading: 'Related Services',
      links: [{ path: '/services/ai-agents/customer-support', label: 'AI Customer Support Agents' }],
    });
  });

  it('returns the related industries for a service page (reverse lookup)', () => {
    const result = getRelatedLinks('/services/ai-agents/customer-support', testRelations);
    expect(result).toEqual({
      heading: 'Related Industries',
      links: [{ path: '/industries/retail', label: 'Retail' }],
    });
  });

  it('returns null for a page with no relation either direction', () => {
    expect(getRelatedLinks('/about', testRelations)).toBeNull();
  });

  it('normalizes a trailing slash before matching', () => {
    const result = getRelatedLinks('/industries/retail/', testRelations);
    expect(result?.heading).toBe('Related Services');
  });

  const clusters: TopicCluster[] = [
    { pages: [
      { path: '/guides', label: 'Guides' },
      { path: '/guides/a', label: 'A' },
      { path: '/guides/b', label: 'B' },
    ]},
  ];

  it('falls back to topic-cluster siblings, excluding the current page', () => {
    expect(getRelatedLinks('/guides/a', testRelations, clusters)).toEqual({
      heading: 'More on This Topic',
      links: [{ path: '/guides', label: 'Guides' }, { path: '/guides/b', label: 'B' }],
    });
  });

  it('prefers an industry/service relation over a cluster', () => {
    const withRetail: TopicCluster[] = [{ pages: [{ path: '/industries/retail', label: 'Retail' }, { path: '/x', label: 'X' }] }];
    expect(getRelatedLinks('/industries/retail', testRelations, withRetail)?.heading).toBe('Related Services');
  });
});
