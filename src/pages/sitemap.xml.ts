// sitemap.xml: każda strona w obu wersjach językowych, z odnośnikami hreflang.
import { SITE_URL } from '../config';
import { ARTICLE_PATHS } from '../i18n/eis';

const PAGES = [{ pl: '/', en: '/en/' }, ARTICLE_PATHS];

export function GET() {
  const abs = (p: string) => new URL(p, SITE_URL).href;
  const urls = PAGES.flatMap((page) => {
    const alternates = [['pl', page.pl], ['en', page.en], ['x-default', page.pl]]
      .map(([hreflang, path]) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${abs(path)}"/>`).join('\n');
    return [page.pl, page.en].map((path) => `  <url>\n    <loc>${abs(path)}</loc>\n${alternates}\n  </url>`);
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
