import { describe, expect, it } from 'vitest';
import { withInLanguage } from '../../lib/schemaLang';

describe('withInLanguage', () => {
  it('adds the language to page-level nodes', () => {
    expect(withInLanguage({ '@type': 'WebPage', name: 'x' }, 'en-AE')).toEqual({
      '@type': 'WebPage',
      name: 'x',
      inLanguage: 'en-AE',
    });
  });

  it('keeps a language the page already set', () => {
    expect(withInLanguage({ '@type': 'BlogPosting', inLanguage: 'ar' }, 'en-AE').inLanguage).toBe('ar');
  });

  it('leaves types that do not take inLanguage alone', () => {
    const org = { '@type': 'Organization', name: 'Lenoo AI' };
    expect(withInLanguage(org, 'ar')).toEqual(org);
    expect(withInLanguage({ '@type': 'BreadcrumbList' }, 'ar')).not.toHaveProperty('inLanguage');
  });

  it('walks arrays, @graph and multi-type nodes', () => {
    const out = withInLanguage(
      [
        { '@context': 'https://schema.org', '@graph': [{ '@type': 'FAQPage' }, { '@type': 'Service' }] },
        { '@type': ['WebPage', 'ItemPage'] },
      ],
      'ar',
    ) as any[];
    expect(out[0]['@graph'][0].inLanguage).toBe('ar');
    expect(out[0]['@graph'][1]).not.toHaveProperty('inLanguage');
    expect(out[1].inLanguage).toBe('ar');
  });
});
