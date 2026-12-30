import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { layoutServiceBody, topLevelBlocks } from '../../lib/serviceSections';

const DIR = join(process.cwd(), 'src/data/service-content');
const pages = readdirSync(DIR)
  .filter((f) => f.endsWith('.json') && !f.endsWith('-extra.json'))
  .map((f) => ({ f, ...(JSON.parse(readFileSync(join(DIR, f), 'utf8')) as { bodyHtml: string; canonical: string }) }));

const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const all = (h: string, re: RegExp) => (h.match(re) ?? []).slice().sort();

describe('layoutServiceBody', () => {
  it.each(pages)('$f keeps every word, link and control', ({ bodyHtml: body, canonical }) => {
    const out = layoutServiceBody(body, new URL(canonical).pathname);
    const html = out.main + out.references + out.cta;
    // Interactive blocks may move to the section on the same subject; everything else keeps its order.
    const isIx = (b: { cls: string }) => b.cls === 'leno-ix';
    const words = (h: string) => text(h).split(' ').sort();
    expect(words(html)).toEqual(words(body));
    const noIx = (h: string) => topLevelBlocks(body).filter(isIx).reduce((acc, b) => acc.replace(b.html, ''), h);
    expect(text(noIx(html))).toBe(text(noIx(body)));
    for (const re of [/<a\b[^>]*>/g, /<img\b[^>]*>/g, /<input\b[^>]*>/g, /\sid="[^"]*"/g]) {
      expect(all(html, re)).toEqual(all(body, re));
    }
  });

  it.each(pages)('$f parses into complete blocks', ({ bodyHtml: body }) => {
    const joined = topLevelBlocks(body).map((b) => b.html).join('');
    expect(joined.replace(/\s+/g, '')).toBe(body.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ''));
  });
});
