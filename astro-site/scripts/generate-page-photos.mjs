#!/usr/bin/env node
/**
 * Writes src/data/pagePhotos.generated.ts: English page path -> the photo in
 * that page's own hero. RelatedPages.astro shows it on the card that links to
 * the page, so a card always previews the page behind it. Arabic pages use the
 * photo of their English twin.
 *
 * Only pages named in src/data/pageRelations.ts are written. The build stops
 * if one of them has no photo, because its card would be blank.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src', 'data', 'pagePhotos.generated.ts');

const relations = readFileSync(join(ROOT, 'src', 'data', 'pageRelations.ts'), 'utf8');
const paths = [...new Set([...relations.matchAll(/path:\s*'([^']+)'/g)].map((m) => m[1]))].sort();

const photos = {};
const missing = [];
for (const path of paths) {
  const file = [`${path}.astro`, `${path}/index.astro`].map((p) => join(ROOT, 'src', 'pages', p)).find(existsSync);
  if (!file) continue; // Pending page: it has no card yet.
  const image = /<PageHero\b[^>]*?\bimage=\{\{([\s\S]*?)\}\}/.exec(readFileSync(file, 'utf8'))?.[1];
  const src = image && /\bsrc:\s*(["'])(.*?)\1/.exec(image)?.[2];
  if (!src) {
    missing.push(path);
    continue;
  }
  const position = /\bposition:\s*(["'])(.*?)\1/.exec(image)?.[2];
  photos[path] = position ? { src, position } : { src };
}
if (missing.length > 0) throw new Error(`No hero photo found for: ${missing.join(', ')}`);

const next = `// GENERATED FILE — do not edit by hand.
// Run \`node scripts/generate-page-photos.mjs\` (or \`npm run build\`).
//
// English page path -> its hero photo, used on related-page cards.

export const PAGE_PHOTOS: Readonly<Record<string, { src: string; position?: string }>> = ${JSON.stringify(photos, null, 2)};
`;
if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== next) writeFileSync(OUT, next);
console.log(`pagePhotos.generated.ts: ${Object.keys(photos).length} photos`);
