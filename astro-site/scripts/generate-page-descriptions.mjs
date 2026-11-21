#!/usr/bin/env node
/**
 * Writes src/data/pageDescriptions.generated.ts: route -> title and meta
 * description for every static page, read from the `title=`/`description=` props each page passes to its
 * layout. llms.txt uses it to give each URL a one-line summary.
 *
 * A plain generated map, for the same reason routes.generated.ts is one: a glob
 * of page modules would drag every page's styles into whatever imports it.
 *
 * Handles the forms the pages actually use:
 *   description="..."            description={"..."}
 *   description={metaDescription}   with `const metaDescription = '...'`
 *   description={tool.metaDescription} with getAutomationTool('<slug>')
 * Anything else is skipped and llms.txt falls back to the page title.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectRoutes } from './generate-routes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..');
const PAGES = join(ROOT, 'src', 'pages');
const OUT = join(ROOT, 'src', 'data', 'pageDescriptions.generated.ts');

const STR = String.raw`(['"\x60])((?:\\.|(?!\1)[^\\])*)\1`;
const unescape = (s) => s.replace(/\\(.)/g, '$1');
const clean = (s) => unescape(s).replace(/\s+/g, ' ').trim();

function fileFor(route) {
  const base = route === '/' ? '/index' : route;
  for (const p of [`${base}.astro`, `${base}/index.astro`]) {
    const f = join(PAGES, p);
    if (existsSync(f)) return f;
  }
  return null;
}

let toolsSrc = null;
function toolField(slug, field) {
  toolsSrc ??= readFileSync(join(ROOT, 'src', 'data', 'automationTools.ts'), 'utf8');
  const at = toolsSrc.search(new RegExp(`slug:\\s*['"]${slug}['"]`));
  if (at < 0) return null;
  const m = new RegExp(`\\b${field}:\\s*${STR}`).exec(toolsSrc.slice(at));
  return m && !m[2].includes('${') ? clean(m[2]) : null;
}

/** Value of a layout prop (`description` or `title`) as written in a page. */
export function propValue(src, prop) {
  // Literal string prop.
  let m = new RegExp(String.raw`\s${prop}=(?:\{\s*)?${STR}`).exec(src);
  if (m && !m[2].includes('${')) return clean(m[2]);

  // Identifier prop.
  m = new RegExp(String.raw`\s${prop}=\{\s*([A-Za-z_$][\w$.]*)\s*\}`).exec(src);
  if (!m) return null;
  const ref = m[1];
  if (ref.startsWith('tool.')) {
    const t = /getAutomationTool\(\s*['"]([^'"]+)['"]\s*\)/.exec(src);
    return t ? toolField(t[1], ref.slice(5)) : null;
  }
  if (!ref.includes('.')) {
    const c = new RegExp(String.raw`(?:const|let)\s+${ref.replace(/\$/g, '\\$')}\s*(?::\s*string\s*)?=\s*${STR}\s*;?\s*$`, 'm').exec(src);
    if (c && !c[2].includes('${')) return clean(c[2]);
  }
  return null;
}

export function collectDescriptions() {
  const out = {};
  for (const route of collectRoutes()) {
    const file = fileFor(route);
    if (!file) continue;
    const src = readFileSync(file, 'utf8');
    const description = propValue(src, 'description');
    const title = propValue(src, 'title')?.replace(/\s*[|·–-]\s*Lenoo AI\s*$/, '');
    if (description || title) out[route] = { title: title ?? null, description: description ?? null };
  }
  return out;
}

const descriptions = collectDescriptions();
const next = `// GENERATED FILE — do not edit by hand.
// Run \`node scripts/generate-page-descriptions.mjs\` (or \`npm run build\`).
//
// Route -> title and meta description for static pages, used by llms.txt.

export const PAGE_DESCRIPTIONS: Readonly<Record<string, { title: string | null; description: string | null }>> = ${JSON.stringify(descriptions, null, 2)};
`;
const prev = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
if (prev !== next) writeFileSync(OUT, next);
console.log(`pageDescriptions.generated.ts: ${Object.keys(descriptions).length} of ${collectRoutes().length} routes found`);
