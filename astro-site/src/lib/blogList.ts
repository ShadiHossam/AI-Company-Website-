import { getSupabaseAdmin } from './supabase';
import { todayInDubai } from './scheduledPosts';

export interface BlogListRow {
  id: string;
  title: string;
  ar_title: string | null;
  description: string;
  ar_description: string | null;
  slug: string;
  category: string;
  pub_date: string;
  author_name: string;
  og_image: string;
}

// /blog and /ar/blog both list every published post and then filter/paginate in
// memory. Every ?page=/?category=/?q= variant used to re-run that full query, so
// a crawler walking the variants hit the database once per URL. One shared list,
// cached for 2 minutes, serves both indexes.
// Once the 2 minutes are up, the old list is still served at once while a
// single background refresh runs, so a visitor never waits on the database
// unless there is no list at all (first request after the app starts).
// Returns null when the database can't be read and there is no earlier list.
let cache: { rows: BlogListRow[]; exp: number } | null = null;
let inflight: Promise<BlogListRow[] | null> | null = null;
const TTL = 120_000;

async function refresh(): Promise<BlogListRow[] | null> {
  const now = Date.now();
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('blog_posts')
      .select('id, title, ar_title, description, ar_description, slug, category, pub_date, author_name, og_image')
      .eq('status', 'published')
      .lte('pub_date', todayInDubai())
      .is('deleted_at', null)
      .order('pub_date', { ascending: false });
    if (error || !data) throw new Error(error?.message ?? 'no data');
    cache = { rows: data as BlogListRow[], exp: now + TTL };
    return cache.rows;
  } catch (err) {
    console.error('[blogList] read failed:', err);
    if (cache) {
      // Keep serving the last good list, and retry in 5s.
      cache.exp = now + 5_000;
      return cache.rows;
    }
    return null;
  }
}

function startRefresh(): Promise<BlogListRow[] | null> {
  if (!inflight) {
    inflight = refresh().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

export async function getPublishedPostList(): Promise<BlogListRow[] | null> {
  if (cache) {
    if (Date.now() >= cache.exp) void startRefresh();
    return cache.rows;
  }
  return startRefresh();
}

export function __resetBlogListForTest() {
  cache = null;
  inflight = null;
}
