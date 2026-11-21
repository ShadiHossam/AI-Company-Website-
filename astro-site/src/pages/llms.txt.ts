import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { GET as pageSitemap } from './page-sitemap.xml';
import { GET as postSitemap } from './post-sitemap.xml';
import { PAGE_DESCRIPTIONS } from '../data/pageDescriptions.generated';
import { getSupabaseAdmin } from '../lib/supabase';
import { POST_SECTIONS } from '../lib/postPaths';
import { todayInDubai } from '../lib/scheduledPosts';

export const prerender = false;

const BASE = 'https://lenooai.com';

// Staging must not advertise itself to AI crawlers any more than to search
// crawlers, so it serves the same "nothing here" answer robots.txt gives.
const isStaging = import.meta.env.IS_STAGING === 'true';

/**
 * llms.txt lists every URL in /sitemap.xml, grouped, each with a one-line
 * description taken from the page's meta description.
 *
 * It used to be built from the static route table alone, so it listed about
 * 130 of 869 sitemap URLs: no blog posts, no /abu-dhabi posts and no Arabic
 * pages. It now reads the URL list out of the two child sitemaps themselves,
 * so the two can never disagree, and any URL no section claims still lands
 * under "Other pages".
 */

/** '/services/ai-agents/voice-agents' -> 'Voice Agents' (fallback only). */
function titleFromRoute(route: string): string {
  const last = route.split('/').filter(Boolean).pop() ?? 'Home';
  return last
    .split('-')
    .map((w) => (w.length <= 3 && w !== 'ai' ? w : w[0].toUpperCase() + w.slice(1)))
    .join(' ')
    .replace(/\bAi\b/g, 'AI')
    .replace(/\bUae\b/g, 'UAE')
    .replace(/\bMsp\b/g, 'MSP')
    .replace(/\bHr\b/g, 'HR')
    .replace(/\bSeo\b/g, 'SEO')
    .replace(/\bGpt\b/g, 'GPT');
}

const oneLine = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
const linkText = (s: string) => oneLine(s).replace(/([[\]])/g, '\\$1');

type Entry = { title: string; description: string };

const SECTIONS: { key: string; heading: string; match: (p: string) => boolean }[] = [
  { key: 'main', heading: 'Main', match: (p) => p === '/' || /^\/(about|contact|careers|services|industries|blog|privacy|terms)$/.test(p) },
  { key: 'services', heading: 'Services', match: (p) => p.startsWith('/services/') },
  { key: 'industries', heading: 'Industries', match: (p) => p.startsWith('/industries/') },
  { key: 'pricing', heading: 'Pricing', match: (p) => p.startsWith('/pricing/') },
  { key: 'blog', heading: 'Blog', match: (p) => p.startsWith('/blog/') },
  { key: 'abu-dhabi', heading: 'Abu Dhabi', match: (p) => p === '/abu-dhabi' || p.startsWith('/abu-dhabi/') },
  { key: 'ar-pages', heading: 'Arabic: pages', match: (p) => (p === '/ar' || p.startsWith('/ar/')) && !p.startsWith('/ar/blog/') && !p.startsWith('/ar/abu-dhabi') },
  { key: 'ar-blog', heading: 'Arabic: blog', match: (p) => p.startsWith('/ar/blog/') },
  { key: 'ar-abu-dhabi', heading: 'Arabic: Abu Dhabi', match: (p) => p === '/ar/abu-dhabi' || p.startsWith('/ar/abu-dhabi/') },
];

const HUBS: Record<string, Entry> = {
  '/abu-dhabi': { title: 'Abu Dhabi', description: 'Guides on AI chatbots, automation and customer service for businesses in Abu Dhabi.' },
  '/ar/abu-dhabi': { title: 'أبوظبي', description: 'أدلة حول روبوتات المحادثة والأتمتة وخدمة العملاء بالذكاء الاصطناعي للشركات في أبوظبي.' },
};

async function sitemapPaths(handler: APIRoute): Promise<string[] | null> {
  const res = await handler({} as never);
  if (!(res instanceof Response) || !res.ok) return null;
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(BASE, '') || '/');
}

/** Slug of the blog_posts row behind a post URL, or null for a static page. */
function slugOf(path: string): string | null {
  const p = path.replace(/^\/ar(?=\/)/, '');
  if (p.startsWith('/blog/')) return p.slice('/blog/'.length);
  for (const s of POST_SECTIONS) if (p.startsWith(`/${s}/`)) return p.slice(1);
  return null;
}

type PostRow = {
  slug: string;
  title: string | null;
  description: string | null;
  meta_description: string | null;
  ar_title: string | null;
  ar_description: string | null;
  ar_meta_description: string | null;
};

const text = (body: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...extra } });

export const GET: APIRoute = async () => {
  if (isStaging) return text('# Staging mirror. Not for indexing or training.\n');

  const [pages, posts] = await Promise.all([sitemapPaths(pageSitemap), sitemapPaths(postSitemap)]);
  // Never cache a shrunken file: a missing post sitemap would drop 700 URLs.
  if (!pages || !posts) return text('Temporarily unavailable', 503, { 'Retry-After': '120', 'Cache-Control': 'no-store' });

  const rows = new Map<string, PostRow>();
  try {
    // Same filters as post-sitemap.xml. Paged, because PostgREST caps a
    // response at 1,000 rows and the table is past that.
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await getSupabaseAdmin()
        .from('blog_posts')
        .select('slug, title, description, meta_description, ar_title, ar_description, ar_meta_description')
        .eq('status', 'published')
        .lte('pub_date', todayInDubai())
        .is('deleted_at', null)
        .order('slug')
        .range(from, from + PAGE - 1);
      if (error || !data) break;
      for (const r of data as PostRow[]) rows.set(r.slug, r);
      if (data.length < PAGE) break;
    }
  } catch {
    // Descriptions are a nice-to-have; the URL list is what matters.
  }
  const collection = new Map<string, { title: string; description: string }>();
  try {
    for (const p of await getCollection('blog')) collection.set(p.id, { title: p.data.title, description: p.data.description });
  } catch {
    // No content collection available
  }

  const entryFor = (path: string): Entry => {
    if (HUBS[path]) return HUBS[path];
    const page = PAGE_DESCRIPTIONS[path];
    if (page) return { title: page.title ?? titleFromRoute(path), description: page.description ?? '' };
    const slug = slugOf(path);
    const row = slug ? rows.get(slug) : undefined;
    if (row) {
      const ar = path.startsWith('/ar/');
      return ar
        ? { title: row.ar_title ?? row.title ?? titleFromRoute(path), description: row.ar_meta_description ?? row.ar_description ?? row.meta_description ?? row.description ?? '' }
        : { title: row.title ?? titleFromRoute(path), description: row.meta_description ?? row.description ?? '' };
    }
    const local = slug ? collection.get(slug) : undefined;
    if (local) return local;
    if (path === '/blog') return { title: 'Blog', description: 'Guides on applying AI in UAE businesses.' };
    if (path === '/ar/blog') return { title: 'المدونة', description: 'أدلة عملية حول استخدام الذكاء الاصطناعي في الشركات الإماراتية.' };
    return { title: path === '/' ? 'Lenoo AI' : titleFromRoute(path), description: '' };
  };

  const grouped = new Map<string, string[]>();
  const other: string[] = [];
  const seen = new Set<string>();
  for (const path of [...pages, ...posts]) {
    if (seen.has(path)) continue;
    seen.add(path);
    const { title, description } = entryFor(path);
    const line = `- [${linkText(title)}](${BASE}${path})${description ? `: ${oneLine(description)}` : ''}`;
    const section = SECTIONS.find((s) => s.match(path));
    if (!section) other.push(line);
    else {
      if (!grouped.has(section.key)) grouped.set(section.key, []);
      grouped.get(section.key)!.push(line);
    }
  }

  const body = [
    ...SECTIONS.filter((s) => grouped.has(s.key)).map((s) => `## ${s.heading}\n\n${grouped.get(s.key)!.join('\n')}`),
    ...(other.length ? [`## Other pages\n\n${other.join('\n')}`] : []),
  ].join('\n\n');

  const txt = `# Lenoo AI

> An AI agency in Dubai building custom AI systems, agents, automation, and
> internal tools for businesses across the UAE. Every project is backed by a
> 100% refund guarantee.

Lenoo AI works with UAE companies on AI strategy, agent and chatbot builds,
workflow automation, Arabic-language AI, and staff training. The site is
published in English at lenooai.com and in Arabic under /ar.

Contact: info@lenooai.com

This file lists every URL in the sitemap (${seen.size} in total), grouped by section.

${body}

## Optional

- [Sitemap](${BASE}/sitemap.xml): every indexable URL with language alternates
`;

  return text(txt, 200, { 'Cache-Control': 's-maxage=3600, stale-while-revalidate=86400' });
};
