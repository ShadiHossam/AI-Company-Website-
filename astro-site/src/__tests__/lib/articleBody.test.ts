import { describe, it, expect } from 'vitest';
import { marked } from 'marked';
import { prepareArticleBody } from '../../lib/articleBody';
import { rankRelated } from '../../lib/relatedPosts';

describe('prepareArticleBody', () => {
  const html = marked(`Intro one.\n\n## Key Takeaways\n\n- **A:** b\n\n## First Part\n\nText.\n\n## Second & Last\n\nMore.\n\n## First Part\n\nDup.`) as string;
  const body = prepareArticleBody(html);

  it('splits intro, head and tail around the first two sections', () => {
    expect(body.intro).toContain('Intro one.');
    expect(body.intro).not.toContain('<h2');
    expect(body.head).toMatch(/^<h2[^>]*>First Part<\/h2>/);
    expect(body.head).not.toContain('Second');
    expect(body.tail).toMatch(/^<h2[^>]*>Second &amp; Last<\/h2>/);
  });

  it('builds a contents list with unique ids and drops the takeaway heading', () => {
    expect(body.toc.map((t) => t.id)).toEqual(['first-part', 'second-last', 'first-part-2']);
    expect(body.head).toContain('id="first-part"');
    expect(body.takeaways?.items).toHaveLength(1);
  });

  it('gives Arabic headings readable ids', () => {
    const ar = prepareArticleBody(marked('## ما هو الوكيل الذكي؟\n\nنص') as string);
    expect(ar.toc[0].id).toBe('ما-هو-الوكيل-الذكي');
  });
});

describe('rankRelated', () => {
  const now = new Date().toISOString();
  const c = (slug: string, title: string, category = 'Other', og_image: string | null = null) => ({ slug, title, category, og_image, pub_date: now });

  it('prefers shared title words, then category, and never returns the post itself', () => {
    const out = rankRelated(
      { slug: 'me', title: 'WhatsApp chatbot pricing in Dubai', category: 'Pricing' },
      [c('me', 'Self'), c('a', 'Restaurant marketing tips'), c('b', 'Budgeting an AI audit', 'Pricing'), c('c', 'WhatsApp chatbot setup guide')],
      3,
    );
    expect(out.map((r) => r.slug)).toEqual(['c', 'b', 'a']);
  });

  it('drops the generic social card and uses the Arabic title on Arabic pages', () => {
    const [r] = rankRelated({ slug: 'x', title: 't', category: 'P' }, [{ ...c('y', 'T', 'P', '/assets/og-blog.jpg'), ar_title: 'عنوان' }], 1, 'ar');
    expect(r.image).toBeUndefined();
    expect(r.title).toBe('عنوان');
  });
});
