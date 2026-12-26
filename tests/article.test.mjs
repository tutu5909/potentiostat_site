// Artykuł o EIS w gotowym dist/ (najpierw: npm run build): SEO, źródła, odnośniki. Wykres: tests/browser.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const read = (p) => readFileSync(new URL(p, dist), 'utf8');
if (!existsSync(new URL('index.html', dist))) throw new Error('Brak dist/index.html: uruchom najpierw npm run build');
const SITE = 'https://potentiostat.wavecross.eu';
const PATHS = { pl: '/co-to-jest-eis/', en: '/en/what-is-eis/' };
const HOME = { pl: '/', en: '/en/' };
const pages = { pl: read('co-to-jest-eis/index.html'), en: read('en/what-is-eis/index.html') };
const homes = { pl: read('index.html'), en: read('en/index.html') };
const main = (html) => html.match(/<main[\s\S]*<\/main>/)[0];

for (const [lang, html] of Object.entries(pages)) {
  test(`artykuł ${lang}: <head> – tytuł, opis, canonical, hreflang, Open Graph`, () => {
    assert.match(html, new RegExp(`<html lang="${lang}"`));
    assert.match(html, /<title>[^<]{20,70}<\/title>/);
    const desc = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(desc.length >= 70 && desc.length <= 160, `description ${desc.length} znaków`);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}${PATHS[lang]}"`));
    for (const [l, p] of [['pl', PATHS.pl], ['en', PATHS.en], ['x-default', PATHS.pl]]) assert.ok(html.includes(`hreflang="${l}" href="${SITE}${p}"`), l);
    assert.match(html, /property="og:type" content="article"/);
    assert.ok(html.includes(`property="og:image" content="${SITE}/og-eis-${lang}.png"`));
    assert.ok(existsSync(new URL(`og-eis-${lang}.png`, dist)));
  });

  test(`artykuł ${lang}: schema.org/Article ze źródłami, bez ceny i oferty`, () => {
    const a = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(a['@type'], 'Article');
    assert.equal(a.url, SITE + PATHS[lang]);
    assert.equal(a.inLanguage, lang);
    assert.ok(a.headline.length <= 110);
    assert.match(a.datePublished, /^\d{4}-\d\d-\d\d$/);
    assert.equal(a.author.name, 'Miłosz Krzyżewski');
    assert.ok(a.citation.length >= 5 && a.citation.every((c) => /^https:\/\/doi\.org\/10\.\d+\//.test(c.sameAs)));
    assert.equal(a.offers, undefined);
  });

  test(`artykuł ${lang}: każde źródło ma DOI i jest cytowane, każdy odnośnik ma swoje źródło`, () => {
    const listed = [...html.matchAll(/<li id="src-(\d+)">([\s\S]*?)<\/li>/g)];
    for (const [, n, li] of listed) assert.match(li, /href="https:\/\/doi\.org\/10\.\d+\/[^"]+"/, `źródło ${n}`);
    const cited = new Set([...html.matchAll(/href="#src-(\d+)"/g)].map((m) => m[1]));
    assert.deepEqual([...cited].sort(), listed.map((m) => m[1]).sort());
  });

  test(`artykuł ${lang}: jeden odnośnik do demo, bez ceny; podpis o symulacji`, () => {
    const demo = [...html.matchAll(/href="https:\/\/app\.potentiostat\.wavecross\.eu\/\?demo"/g)];
    assert.equal(demo.length, 1);
    assert.ok(demo[0].index > html.indexOf('id="src-1"'), 'demo na końcu');
    assert.doesNotMatch(html, /€|planowana cena|planned price|\b450\b/);
    assert.match(main(html), lang === 'pl' ? /Symulacja, nie pomiar/ : /A simulation, not a measurement/);
  });

  test(`artykuł ${lang}: odnośniki w obie strony ze stroną główną, przełącznik języka zostaje na artykule`, () => {
    assert.match(main(html), new RegExp(`<a href="${HOME[lang]}"`));
    assert.ok(main(homes[lang]).includes(`href="${PATHS[lang]}#randles"`));
    assert.ok(homes[lang].includes(`<a class="foot-link" href="${PATHS[lang]}"`));
    const other = lang === 'pl' ? 'en' : 'pl';
    assert.match(html, new RegExp(`class="seg-item" href="${PATHS[other]}"`));
  });
}

test('sitemap.xml: obie wersje artykułu z hreflang', () => {
  const xml = read('sitemap.xml');
  assert.equal((xml.match(/<url>/g) || []).length, 4);
  for (const p of Object.values(PATHS)) {
    const url = xml.split('<url>').find((u) => u.includes(`<loc>${SITE}${p}</loc>`));
    assert.ok(url, p);
    for (const q of Object.values(PATHS)) assert.ok(url.includes(`href="${SITE}${q}"`));
  }
});
