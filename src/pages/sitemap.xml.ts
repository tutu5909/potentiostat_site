// sitemap.xml z obiema wersjami językowymi i odnośnikami hreflang.
import { SITE_URL } from '../config';

const LANGS = [
  { hreflang: 'pl', path: '/' },
  { hreflang: 'en', path: '/en/' },
];

export function GET() {
  const abs = (p: string) => new URL(p, SITE_URL).href;
  const alternates = [
    ...LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${abs(l.path)}"/>`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${abs('/')}"/>`,
  ].join('\n');
  const urls = LANGS.map((l) => `  <url>\n    <loc>${abs(l.path)}</loc>\n${alternates}\n  </url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
