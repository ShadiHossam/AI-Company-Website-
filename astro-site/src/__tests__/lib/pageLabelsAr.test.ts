import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { INDUSTRY_SERVICE_RELATIONS, TOPIC_CLUSTERS } from '../../data/pageRelations';
import { PAGE_LABELS_AR } from '../../data/pageLabelsAr';

const paths = new Set([
  ...INDUSTRY_SERVICE_RELATIONS.flatMap((r) => [r.industry.path, ...r.services.map((s) => s.path)]),
  ...TOPIC_CLUSTERS.flatMap((c) => c.pages.map((p) => p.path)),
]);

describe('PAGE_LABELS_AR', () => {
  it('has an Arabic name and an Arabic page for every related page', () => {
    const missing = [...paths].filter((p) => !PAGE_LABELS_AR[p]);
    const noPage = [...paths].filter(
      (p) => !existsSync(`src/pages/ar${p}.astro`) && !existsSync(`src/pages/ar${p}/index.astro`),
    );
    expect({ missing, noPage }).toEqual({ missing: [], noPage: [] });
  });
});
