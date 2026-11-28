import { describe, it, expect } from 'vitest';
import { buildArticleListSchema, extractArticleList } from '../../lib/articleLists';
import { ARTICLE_LISTS, type ArticleListEntry } from '../../data/articleLists';
import { htmlToText } from '../../lib/articleFaq';

const URL = 'https://lenooai.com/blog/x';
const IMG = 'https://lenooai.com/i.jpg';

const howto: ArticleListEntry = { type: 'howto', source: 'ol', heading: 'How to set it up' };

describe('articleLists', () => {
  it('builds HowTo steps verbatim from the numbered list under the heading', () => {
    const html = `<h2>How to set it up</h2><p>Intro</p><ol><li><strong>Pick a number.</strong> Use the main line.</li><li>Test it twice.</li><li>Go live.</li></ol><h2>Other</h2><ol><li>no</li></ol>`;
    const s: any = buildArticleListSchema(howto, html, URL, IMG);
    expect(s['@type']).toBe('HowTo');
    expect(s['@id']).toBe(`${URL}#howto`);
    expect(s.name).toBe('How to set it up');
    expect(s.image).toBe(IMG);
    expect(s.step).toEqual([
      { '@type': 'HowToStep', position: 1, name: 'Pick a number', text: 'Pick a number. Use the main line.' },
      { '@type': 'HowToStep', position: 2, name: 'Test it twice.', text: 'Test it twice.' },
      { '@type': 'HowToStep', position: 3, name: 'Go live.', text: 'Go live.' },
    ]);
    for (const st of s.step) expect(htmlToText(html)).toContain(st.text);
  });

  it('builds an ItemList from a table first column', () => {
    const html = `<h2>Types</h2><table><thead><tr><th>Type</th><th>Use</th></tr></thead><tbody><tr><td>Rule-based</td><td>FAQ</td></tr><tr><td>Hybrid</td><td>Mix</td></tr><tr><td>Voice</td><td>Calls</td></tr></tbody></table>`;
    const s: any = buildArticleListSchema({ type: 'itemlist', source: 'table', heading: 'Types' }, html, URL, IMG);
    expect(s['@type']).toBe('ItemList');
    expect(s['@id']).toBe(`${URL}#itemlist`);
    expect(s.numberOfItems).toBe(3);
    expect(s.itemListElement.map((i: any) => i.name)).toEqual(['Rule-based', 'Hybrid', 'Voice']);
    expect(s.itemListElement[2].position).toBe(3);
  });

  it('merges every numbered list in a section for section-ol', () => {
    const html = `<h2>Q</h2><p>a</p><ol><li>one</li><li>two</li></ol><p>b</p><ol start="3"><li>three</li></ol>`;
    const s: any = buildArticleListSchema({ type: 'itemlist', source: 'section-ol', heading: 'Q' }, html, URL, IMG);
    expect(s.numberOfItems).toBe(3);
  });

  it('emits nothing when the heading or list is gone or too short', () => {
    expect(extractArticleList('<h2>Else</h2><ol><li>a</li><li>b</li><li>c</li></ol>', howto)).toBeNull();
    expect(extractArticleList('<h2>How to set it up</h2><ol><li>a</li><li>b</li></ol>', howto)).toBeNull();
    expect(extractArticleList('<h2>How to set it up</h2><ul><li>a</li><li>b</li><li>c</li></ul>', howto)).toBeNull();
  });

  it('every configured entry is keyed by lang:slug and has a heading', () => {
    for (const [k, v] of Object.entries(ARTICLE_LISTS)) {
      expect(k).toMatch(/^(en|ar):[a-z0-9\-/]+$/);
      expect(v.heading.length).toBeGreaterThan(3);
    }
  });
});
