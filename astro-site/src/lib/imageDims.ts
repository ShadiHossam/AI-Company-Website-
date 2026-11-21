/**
 * Adds width/height to article body images that were written without them.
 *
 * Most blog_posts bodies already carry `<img width height>`, but posts whose
 * inline images were written as plain markdown (`![alt](url "title")`) render
 * as bare `<img>` tags. A bare image reserves no space until it loads, so the
 * text below it jumps (CLS). The 2026-11-18 audit found 210 pages like this.
 *
 * The size is read from the file header with a small ranged request, so it is
 * the image's real intrinsic size rather than a guess. Results are cached per
 * process; a failed probe is retried after RETRY_FAILED_MS.
 *
 * A render never waits more than RENDER_BUDGET_MS for probes. Cold files in
 * Supabase Storage can take several seconds to answer, and holding the whole
 * page for that would cost far more than the layout shift it saves. A slow
 * probe keeps running in the background, so the next render of the page (and
 * every other page using that image) gets the size from the cache.
 */

type Dims = { width: number; height: number } | null;

const cache = new Map<string, Promise<Dims>>();
/** Probes that have finished, so a render can use them without awaiting. */
const settled = new Map<string, Dims>();
const MAX_CACHE = 5000;
const HEADER_BYTES = 65535;
const TIMEOUT_MS = 10000;
const RENDER_BUDGET_MS = 400;
/** A failed probe (timeout, 5xx) is retried after this long, not cached forever. */
const RETRY_FAILED_MS = 10 * 60 * 1000;

/** Parses width/height from the start of a WebP, PNG, GIF or JPEG file. */
export function parseDims(buf: Uint8Array): Dims {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const ascii = (o: number, n: number) => String.fromCharCode(...buf.subarray(o, o + n));

  // WebP: RIFF....WEBP then a VP8 / VP8L / VP8X chunk.
  if (buf.length >= 30 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    const chunk = ascii(12, 4);
    if (chunk === 'VP8 ') {
      return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
    }
    if (chunk === 'VP8L') {
      const b = dv.getUint32(21, true);
      return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
    }
    if (chunk === 'VP8X') {
      const w = buf[24] | (buf[25] << 8) | (buf[26] << 16);
      const h = buf[27] | (buf[28] << 8) | (buf[29] << 16);
      return { width: w + 1, height: h + 1 };
    }
    return null;
  }

  // PNG: IHDR is always the first chunk.
  if (buf.length >= 24 && buf[0] === 0x89 && ascii(1, 3) === 'PNG') {
    return { width: dv.getUint32(16), height: dv.getUint32(20) };
  }

  // GIF
  if (buf.length >= 10 && ascii(0, 3) === 'GIF') {
    return { width: dv.getUint16(6, true), height: dv.getUint16(8, true) };
  }

  // JPEG: walk segments to the first SOFn marker.
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let o = 2;
    while (o + 9 < buf.length) {
      if (buf[o] !== 0xff) { o++; continue; }
      const marker = buf[o + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { o += 2; continue; }
      const len = dv.getUint16(o + 2);
      const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof) return { width: dv.getUint16(o + 7), height: dv.getUint16(o + 5) };
      o += 2 + len;
    }
  }
  return null;
}

async function probe(url: string): Promise<Dims> {
  try {
    const res = await fetch(url, {
      headers: { Range: `bytes=0-${HEADER_BYTES}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    // Read only what we need, even if the server ignores Range.
    const reader = res.body?.getReader();
    if (!reader) return null;
    const parts: Uint8Array[] = [];
    let total = 0;
    while (total < HEADER_BYTES) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      parts.push(value);
      total += value.length;
    }
    reader.cancel().catch(() => {});
    const buf = new Uint8Array(total);
    let off = 0;
    for (const p of parts) { buf.set(p, off); off += p.length; }
    const dims = parseDims(buf);
    return dims && dims.width > 0 && dims.height > 0 ? dims : null;
  } catch {
    return null;
  }
}

function getDims(url: string): Promise<Dims> {
  let hit = cache.get(url);
  if (!hit) {
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value!);
    hit = probe(url);
    cache.set(url, hit);
    hit.then((d) => {
      if (d) {
        settled.set(url, d);
        if (settled.size > MAX_CACHE) settled.delete(settled.keys().next().value!);
      } else {
        setTimeout(() => cache.delete(url), RETRY_FAILED_MS).unref?.();
      }
    });
  }
  return hit;
}

const IMG_TAG = /<img\b[^>]*>/gi;
const attr = (tag: string, name: string) =>
  new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag);

/**
 * Returns `html` with width/height added to every absolute-URL <img> that has
 * neither. Body images also get loading="lazy" and decoding="async" when they
 * don't set their own, since none of them is above the fold.
 */
export async function addImageDimensions(html: string): Promise<string> {
  const tags = html.match(IMG_TAG);
  if (!tags) return html;

  const unique = [...new Set(tags)];
  const srcOf = (tag: string) => {
    if (attr(tag, 'width') || attr(tag, 'height')) return null;
    const src = attr(tag, 'src');
    const url = src ? (src[2] ?? src[3]).replace(/&amp;/g, '&') : '';
    return /^https?:\/\//i.test(url) ? url : null;
  };

  // Start (or reuse) every probe, then wait a bounded time for them.
  const pending = unique.map(srcOf).filter((u): u is string => !!u && !settled.has(u)).map(getDims);
  if (pending.length) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      Promise.all(pending),
      new Promise((r) => { timer = setTimeout(r, RENDER_BUDGET_MS); }),
    ]);
    clearTimeout(timer);
    // Let the .then() above record anything that just resolved.
    await Promise.resolve();
  }

  const map = new Map(
    unique.map((tag) => {
      let out = tag;
      const url = srcOf(tag);
      const dims = url ? settled.get(url) : undefined;
      if (dims) out = out.replace(/^<img\b/i, `<img width="${dims.width}" height="${dims.height}"`);
      if (!attr(out, 'loading')) out = out.replace(/^<img\b/i, '<img loading="lazy"');
      if (!attr(out, 'decoding')) out = out.replace(/^<img\b/i, '<img decoding="async"');
      return [tag, out] as const;
    }),
  );
  return html.replace(IMG_TAG, (tag) => map.get(tag) ?? tag);
}
