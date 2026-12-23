// Sprawdza gotową stronę w dist/ (najpierw: npm run build).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const read = (p) => readFileSync(new URL(p, dist), 'utf8');
const SITE = 'https://potentiostat.wavecross.eu';

if (!existsSync(new URL('index.html', dist))) {
  throw new Error('Brak dist/index.html: uruchom najpierw npm run build');
}

const pages = { pl: read('index.html'), en: read('en/index.html') };
const jsonLd = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

test('pliki dla GitHub Pages: CNAME, robots, sitemap, 404, og.png, favicon', () => {
  assert.equal(read('CNAME').trim(), 'potentiostat.wavecross.eu');
  assert.match(read('robots.txt'), /Sitemap: https:\/\/potentiostat\.wavecross\.eu\/sitemap\.xml/);
  for (const f of ['404.html', 'og.png', 'favicon.svg']) assert.ok(existsSync(new URL(f, dist)), f);
});

test('sitemap.xml ma obie wersje językowe z hreflang', () => {
  const xml = read('sitemap.xml');
  assert.match(xml, new RegExp(`<loc>${SITE}/</loc>`));
  assert.match(xml, new RegExp(`<loc>${SITE}/en/</loc>`));
  assert.match(xml, /hreflang="x-default"/);
});

test('katalog komponentów (/dev/) nie trafia na produkcję ani do sitemap', () => {
  assert.ok(!existsSync(new URL('dev/', dist)), 'dist/dev/ istnieje');
  assert.doesNotMatch(read('sitemap.xml'), /\/dev\//);
});

for (const [lang, html] of Object.entries(pages)) {
  test(`${lang}: SEO w <head>`, () => {
    assert.match(html, new RegExp(`<html lang="${lang}"`));
    assert.match(html, /<title>[^<]{20,70}<\/title>/);
    const desc = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(desc.length >= 70 && desc.length <= 160, `description ${desc.length} znaków`);
    assert.match(html, /<link rel="canonical" href="https:\/\/potentiostat\.wavecross\.eu\/(en\/)?"/);
    assert.match(html, /hreflang="pl"/);
    assert.match(html, /hreflang="en"/);
    for (const p of ['og:title', 'og:description', 'og:image', 'og:url', 'og:locale']) {
      assert.match(html, new RegExp(`property="${p}"`), p);
    }
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'jeden <h1>');
  });

  test(`${lang}: nagłówki pod frazę „low cost / tani potencjostat EIS”`, () => {
    // H1 ma dwa tony (dwa <span>), więc porównujemy sam tekst bez znaczników
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').toLowerCase();
    if (lang === 'pl') assert.match(h1, /tani potencjostat z eis/);
    else assert.match(h1, /low-cost potentiostat with eis/);
  });

  test(`${lang}: schema.org/Product z ceną końcową`, () => {
    const p = jsonLd(html);
    assert.equal(p['@type'], 'Product');
    assert.equal(p.offers.lowPrice, 350);
    assert.equal(p.offers.priceCurrency, 'EUR');
    assert.doesNotMatch(JSON.stringify(p), /net(to)?\b/i, 'bez „netto” / „net” w schema.org');
  });

  test(`${lang}: bez „netto” / „net” przy cenie i z dopiskiem o zwolnieniu z VAT`, () => {
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(text, /netto/i);
    assert.doesNotMatch(text, /€\s*350\s+net|350 €\s+net/i);
    if (lang === 'pl') assert.match(text, /Cena końcowa – sprzedawca zwolniony z VAT/);
    else assert.match(text, /Final price – seller is VAT-exempt/);
  });

  test(`${lang}: przyciski demo, aplikacji i listy zainteresowanych`, () => {
    assert.match(html, /href="https:\/\/app\.potentiostat\.wavecross\.eu\/\?demo"/);
    assert.match(html, /href="https:\/\/app\.potentiostat\.wavecross\.eu\/"/);
    assert.match(html, /href="mailto:potentiostat@wavecross\.eu\?subject=/);
    assert.match(html, /© Miłosz Krzyżewski/);
  });

  test(`${lang}: skrypt przekierowania jest pierwszym skryptem w <head>`, () => {
    const head = html.slice(0, html.indexOf('</head>'));
    const firstScript = head.indexOf('<script');
    assert.ok(firstScript > 0 && firstScript < head.indexOf('<title>'), 'przed <title>');
    assert.match(head.slice(firstScript, firstScript + 400), /appRedirectTarget/);
  });
}

test('Techniki, EIS: osie w tej samej skali, półokrąg na ok. 80 % szerokości pola, końce na osi Z′', () => {
  for (const [lang, html] of Object.entries(pages)) {
    const D = JSON.parse(html.match(/<script[^>]*id="tech-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
    const r = D.items.find((it) => it.code === 'EIS').resp;
    const xs = r.filter((_, i) => i % 2 === 0), ys = r.filter((_, i) => i % 2 === 1);
    const d = (Math.max(...xs) - Math.min(...xs)) * D.P.w; // średnica w jednostkach viewBox
    const h = Math.max(...ys) * D.P.h; // wysokość = promień, jeśli skala osi jest równa
    assert.ok(Math.abs(d / D.P.w - 0.8) <= 0.02, `${lang}: półokrąg zajmuje ${((100 * d) / D.P.w).toFixed(1)} % szerokości pola`);
    assert.ok(Math.abs(h / (d / 2) - 1) <= 0.02, `${lang}: wysokość ${h.toFixed(1)} przy promieniu ${(d / 2).toFixed(1)}, czyli osie w różnej skali`);
    assert.ok(ys[0] * D.P.h < 0.5 && ys.at(-1) * D.P.h < 0.5, `${lang}: końce półokręgu nie leżą na osi Z′`);
  }
});

test('404.html ma przekierowanie i noindex', () => {
  const html = read('404.html');
  assert.match(html, /appRedirectTarget/);
  assert.match(html, /<meta name="robots" content="noindex"/);
});
