/** Builds a srcset for the photo CDNs that resize on a `w` query param. */
export function photoSrcset(src: string, widths: number[]): string | undefined {
  if (!URL.canParse(src)) return undefined;
  const base = new URL(src);
  const params: Record<string, string> | undefined = {
    'images.unsplash.com': { fit: 'crop', auto: 'format', q: '70' },
    'images.pexels.com': { auto: 'compress', cs: 'tinysrgb' },
  }[base.hostname];
  if (!params) return undefined;
  return widths
    .map((w) => {
      const u = new URL(base);
      u.searchParams.delete('h');
      u.searchParams.set('w', String(w));
      for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
      return `${u} ${w}w`;
    })
    .join(', ');
}
