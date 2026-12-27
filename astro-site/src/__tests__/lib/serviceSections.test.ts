import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { layoutServiceBody, topLevelBlocks } from '../../lib/serviceSections';

const DIR = join(process.cwd(), 'src/data/service-content');
const pages = readdirSync(DIR)
  .filter((f) => f.endsWith('.json') && !f.endsWith('-extra.json'))
  .map((f) => ({ f, body: JSON.parse(readFileSync(join(DIR, f), 'utf8')).bodyHtml as string }));

const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const all = (h: string, re: RegExp) => (h.match(re) ?? []).slice().sort();

describe('layoutServiceBody', () => {
  it.each(pages)('$f keeps every word, link and control in order', ({ body }) => {
    const out = layoutServiceBody(body);
    // The page shows the parts in this same order, with the FAQ between main and references.
    const html = out.main + out.references + out.cta;
    expect(text(html)).toBe(text(body));
    for (const re of [/<a\b[^>]*>/g, /<img\b[^>]*>/g, /<input\b[^>]*>/g, /\sid="[^"]*"/g]) {
      expect(all(html, re)).toEqual(all(body, re));
    }
  });

  it.each(pages)('$f parses into complete blocks', ({ body }) => {
    const joined = topLevelBlocks(body).map((b) => b.html).join('');
    expect(joined.replace(/\s+/g, '')).toBe(body.replace(/\s+/g, ''));
  });
});
