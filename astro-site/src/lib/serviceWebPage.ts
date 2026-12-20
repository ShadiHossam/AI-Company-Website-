/**
 * Extra bits for the SEO-team service pages (src/data/service-content/*.json),
 * from Package 4 (18 December 2026):
 * - a WebSite + WebPage JSON-LD graph with dates and speakable, which sits next
 *   to each page's own Organization/Service/FAQPage/BreadcrumbList nodes;
 * - the "Last updated" line shown as the first line of the page body.
 *
 * Both read datePublished/dateModified from the page's JSON. When the page text
 * changes, update dateModified there and both follow.
 */
const BASE = 'https://lenooai.com';

interface ServicePageContent {
  canonical: string;
  seoTitle: string;
  datePublished: string;
  dateModified: string;
}

export function serviceWebPageLd(page: ServicePageContent) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${BASE}/#website`,
        url: BASE,
        name: 'Lenoo AI',
        publisher: { '@id': `${BASE}/#organization` },
      },
      {
        '@type': 'WebPage',
        '@id': `${page.canonical}#webpage`,
        url: page.canonical,
        name: page.seoTitle,
        dateModified: page.dateModified,
        isPartOf: { '@id': `${BASE}/#website` },
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.leno-summary'] },
        datePublished: page.datePublished,
      },
    ],
  };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-12-17" -> "17 December 2026" */
function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function updatedLineHtml(page: ServicePageContent): string {
  return `<p class="leno-updated"><em>Last updated: <time datetime="${page.dateModified}">${longDate(page.dateModified)}</time> · By <a href="/about">the Lenoo AI team</a>, Dubai</em></p>\n`;
}
