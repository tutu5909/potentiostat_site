// Statystyki GoatCountera (README: „Statystyki odwiedzin”): warunki ładowania skryptu
// (src/scripts/stats-loader.js) i to, co trafia do dist/ (najpierw: npm run build).
// Zachowanie w przeglądarce (zapytania, zdarzenia, adblock) sprawdza tests/browser.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const ctx = {};
vm.runInNewContext(readFileSync(new URL('../src/scripts/stats-loader.js', import.meta.url), 'utf8'), ctx);
const HOST = 'potentiostat.wavecross.eu';
const ok = () => null;
const allowed = (hostname, toApp = false, read = ok) => ctx.statsAllowed({ hostname }, HOST, toApp, read);

test('statystyki liczą tylko produkcyjną domenę', () => {
  assert.equal(allowed(HOST), true);
  for (const h of ['127.0.0.1', 'localhost', 'tutu5909.github.io', 'app.potentiostat.wavecross.eu', `www.${HOST}`]) {
    assert.equal(allowed(h), false, h);
  }
  assert.equal(ctx.statsAllowed({ hostname: HOST }, '', false, ok), false, 'pusta domena w konfiguracji');
});

test('wejście przekierowane do aplikacji nie jest liczone', () => {
  assert.equal(allowed(HOST, true), false);
});

test('zablokowany localStorage: bez statystyk zamiast błędu w count.js', () => {
  assert.equal(allowed(HOST, false, () => { throw new Error('SecurityError'); }), false);
});

const dist = new URL('../dist/', import.meta.url);
const read = (p) => readFileSync(new URL(p, dist), 'utf8');
if (!existsSync(new URL('index.html', dist))) throw new Error('Brak dist/index.html: uruchom najpierw npm run build');
const pages = { pl: read('index.html'), en: read('en/index.html') };

const COUNT_SHA256 = '792b7abd26c1fb6ae62906833e09a301251e2641816e69e4f95aba518f3fe3f0';
test('count.js leży u nas i jest niezmienioną kopią z gc.zgo.at (licencja ISC)', () => {
  const buf = readFileSync(new URL('js/count.js', dist));
  assert.match(buf.toString('utf8'), /^\/\/ GoatCounter: https:\/\/www\.goatcounter\.com\n\/\/ This file is released under the ISC license/);
  assert.equal(createHash('sha256').update(buf).digest('hex'), COUNT_SHA256, 'zmieniony count.js: zaktualizuj sumę tu i w README');
});

for (const [lang, html] of Object.entries(pages)) {
  test(`${lang}: skrypt statystyk na końcu <body>, z naszego serwera, tylko dla produkcyjnej domeny`, () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    const loader = scripts.find((s) => s.includes('statsAllowed'));
    assert.ok(loader, 'brak skryptu statystyk');
    // ostatni element <body>, po całej treści (moduł strony Astro dopisuje za </html>, ale on i tak czeka na koniec parsowania)
    assert.ok(html.includes(`<script>${loader}</script></body>`), 'skrypt statystyk nie jest ostatni w <body>');
    assert.match(loader, /statsAllowed\(location,"potentiostat\.wavecross\.eu"/);
    assert.match(loader, /s\.src='\/js\/count\.js'/);
    assert.match(loader, /s\.async=true/);
    assert.match(loader, /"https:\/\/potentiostat\.goatcounter\.com\/count"/);
    assert.doesNotMatch(html, /gc\.zgo\.at|<script[^>]+src="[^"]*count\.js/, 'count.js ładuje się z cudzego serwera albo synchronicznie');
    assert.doesNotMatch(html, /visit_count|goatcounter\.com\/counter/, 'publiczny licznik na stronie');
  });

  test(`${lang}: przekierowanie do aplikacji oznacza wejście, którego nie liczymy`, () => {
    assert.match(html, /if\(t\)\{document\.documentElement\.setAttribute\('data-to-app',''\);window\.location\.replace\(t\);\}/);
  });

  test(`${lang}: zdarzenia przy przyciskach i linkach do aplikacji`, () => {
    const names = [...html.matchAll(/data-goatcounter-click="([^"]+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(names, ['aplikacja', 'aplikacja', 'aplikacja', 'demo-cena', 'demo-hero', 'demo-nav', 'demo-nav', 'demo-pasek', 'demo-porownanie', 'lista-cena', 'lista-karta']);
    const titles = [...html.matchAll(/data-goatcounter-title="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(titles.length, names.length, 'każde zdarzenie ma czytelny tytuł');
    for (const t of titles) assert.ok(t.endsWith(` · ${lang.toUpperCase()}`), t);
  });
}

test('teksty o prywatności: bez „niczego nie zapisuje”, z sekcją Prywatność w stopce (statystyki i lista zainteresowanych)', () => {
  assert.doesNotMatch(pages.pl, /niczego nie zapisuje/);
  assert.doesNotMatch(pages.en, /stores nothing/);
  assert.match(pages.pl, /Otwiera program pocztowy\.</);
  assert.match(pages.en, /Opens your e-mail program\.</);
  for (const [lang, html] of Object.entries(pages)) {
    const m = html.match(/<div class="colophon-privacy" id="privacy">([\s\S]*?)<\/div>/);
    assert.ok(m, `${lang}: brak sekcji prywatności w stopce`);
    assert.match(m[1], /GoatCounter/);
    assert.match(m[1], /href="https:\/\/www\.goatcounter\.com\/help\/privacy"/);
    assert.match(m[1], /href="mailto:potentiostat@wavecross\.eu"/);
    assert.match(m[1], lang === 'pl' ? /ciasteczek/ : /cookies/);
    // lista zainteresowanych (RODO art. 13): akapit stoi poza warunkiem GOATCOUNTER_CODE (Footer.astro), więc zostaje też bez statystyk
    const list = m[1].replace(/\u00a0/g, ' ').match(/<dd>((?:Administratorem|The data controller)[^<]*)<\/dd>/)?.[1];
    assert.ok(list, `${lang}: brak akapitu RODO o liście zainteresowanych`);
    const must = lang === 'pl'
      ? [/^Administratorem danych z listy zainteresowanych jest Miłosz Krzyżewski, potentiostat@wavecross\.eu\./, /art\. 6 ust\. 1 lit\. a RODO/,
         /dobrowolne/, /najdłużej 2 lata od zapisu/, /dostawca poczty \(Hostido\)/, /cofnąć zgodę \(nie wpływa to na to, co zrobiliśmy wcześniej\)/,
         /dostęp do danych, ich poprawienie, usunięcie, ograniczenie przetwarzania lub przeniesienie/, /skargę do Prezesa UODO/, /Nie podejmujemy automatycznych decyzji i nie profilujemy\.$/]
      : [/^The data controller for the interest list is Miłosz Krzyżewski, potentiostat@wavecross\.eu\./, /Art\. 6\(1\)\(a\) GDPR/,
         /voluntary/, /no longer than 2 years from sign-up/, /e-mail provider \(Hostido\)/, /withdraw your consent at any time \(this does not affect anything we did before\)/,
         /access to your data, its rectification, erasure, restriction of processing or portability/, /President of the Personal Data Protection Office \(UODO\), Poland/, /We do not make automated decisions and do not profile\.$/];
    for (const re of must) assert.match(list, re, `${lang}: ${re}`);
    // stara, krótka wersja zniknęła
    assert.doesNotMatch(m[1], /usuwamy je na prośbę|delete them on request/);
  }
});

test('404 i inne strony bez statystyk', () => {
  const nf = read('404.html');
  assert.doesNotMatch(nf, /statsAllowed|count\.js/);
});
