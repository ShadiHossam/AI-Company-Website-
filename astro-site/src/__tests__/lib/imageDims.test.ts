import { describe, it, expect, vi, afterEach } from 'vitest';
import { parseDims, addImageDimensions } from '../../lib/imageDims';

const hex = (s: string) => Uint8Array.from(s.replace(/\s/g, '').match(/../g)!.map((b) => parseInt(b, 16)));

// First 32 bytes of a real 1200x801 lossy WebP from the blog-images bucket.
const WEBP_1200x801 = hex('52494646 70d50000 57454250 56503820 64d50000 90b1059d 012ab004 21033e6d');

describe('parseDims', () => {
  it('reads a VP8 WebP header', () => {
    expect(parseDims(WEBP_1200x801)).toEqual({ width: 1200, height: 801 });
  });

  it('reads a PNG IHDR', () => {
    const png = hex('89504e47 0d0a1a0a 0000000d 49484452 00000320 00000258');
    expect(parseDims(png)).toEqual({ width: 800, height: 600 });
  });

  it('returns null for unknown data', () => {
    expect(parseDims(new Uint8Array(40))).toBeNull();
  });
});

describe('addImageDimensions', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('adds the probed size to a bare image and leaves sized ones alone', async () => {
    const fetchMock = vi.fn(async () => new Response(WEBP_1200x801, { status: 206 }));
    vi.stubGlobal('fetch', fetchMock);
    const out = await addImageDimensions(
      '<img src="https://cdn.example/a.webp" alt="a"><img src="https://cdn.example/b.webp" width="10" height="5" alt="b">',
    );
    expect(out).toContain('width="1200" height="801" src="https://cdn.example/a.webp"');
    expect(out).toContain('width="10" height="5" alt="b"');
    expect(out.match(/loading="lazy"/g)).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('leaves the tag without a size when the probe fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));
    const out = await addImageDimensions('<img src="https://cdn.example/broken.webp" alt="x">');
    expect(out).not.toContain('width=');
  });
});
