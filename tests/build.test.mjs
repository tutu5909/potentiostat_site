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

  test(`${lang}: schema.org/Product z ceną końcową: Offer z price, bez „od”`, () => {
    const p = jsonLd(html);
    assert.equal(p['@type'], 'Product');
    assert.equal(p.offers['@type'], 'Offer');
    assert.equal(p.offers.price, 450);
    assert.equal(p.offers.priceCurrency, 'EUR');
    // sprzedaż nie ruszyła: oferta nie może sugerować dostępności od ręki
    assert.equal(p.offers.availability, 'https://schema.org/OutOfStock');
    assert.doesNotMatch(JSON.stringify(p), /InStock|PreOrder|InStoreOnly|OnlineOnly|LimitedAvailability|deliveryLeadTime|shippingDetails/);
    assert.equal(p.offers.lowPrice, undefined, 'lowPrice to AggregateOffer („od”)');
    assert.match(p.offers.description, lang === 'pl' ? /^Planowana cena\. Cena końcowa – sprzedawca zwolniony z VAT$/ : /^Planned price\. Final price – seller is VAT-exempt$/);
    assert.doesNotMatch(JSON.stringify(p), /net(to)?\b/i, 'bez „netto” / „net” w schema.org');
    assert.doesNotMatch(JSON.stringify(p), /USB-C cable|kabel USB-C/, 'kabla USB-C nie ma w zestawie');
  });

  // ── cena: wszędzie „450 €” z dopiskiem „planowana cena”, nigdzie „od 450 €” ──
  const N = '\u202f';
  const amount = lang === 'pl' ? `450${N}€` : '€450';
  const planned = lang === 'pl' ? 'planowana cena' : 'planned price';
  const priceText = `${amount} (${planned})`;
  // w tabeli porównania obok cen bez VAT: „planowana cena końcowa” / „planned final price”
  const plannedAny = lang === 'pl' ? /planowana cena/ : /planned (final )?price/;
  test(`${lang}: cena „${priceText}” w meta, og:image:alt i na stronie; bez „od” / „from”`, () => {
    const attr = (re) => html.match(re)?.[1];
    assert.ok(attr(/<meta name="description" content="([^"]+)"/).endsWith(`, ${priceText}.`), 'meta description');
    assert.ok(attr(/<meta property="og:description" content="([^"]+)"/).endsWith(`, ${priceText}.`), 'og:description');
    assert.ok(attr(/<meta property="og:image:alt" content="([^"]+)"/).endsWith(`, ${priceText}`), 'og:image:alt');
    assert.doesNotMatch(html, lang === 'pl' ? /\bod\s+450/ : /\bfrom\s+€\s*450/, 'cena „od”');
    // każde wystąpienie kwoty w tekście strony (hero, Cena, karta sceny, pasek, porównanie) ma zaraz po sobie dopisek
    // (bez \s: w JS obejmuje też wąską twardą spację między kwotą a €)
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<head>[\s\S]*?<\/head>/, '').replace(/<[^>]+>/g, ' ').replace(/[ \t\r\n]+/g, ' ');
    const hits = [...text.matchAll(new RegExp(amount, 'g'))].map((m) => text.slice(m.index, m.index + amount.length + 30));
    assert.ok(hits.length >= 6, `kwota tylko ${hits.length} razy`);
    for (const h of hits) assert.match(h, plannedAny, `kwota bez dopisku: „${h}”`);
    // kwota i dopisek w znacznikach, które czyta og.png (scripts/make-og.mjs) i które widać na stronie
    assert.match(html, new RegExp(`<span class="h2-price">${amount} <span class="price-plan">${planned}</span></span>`));
    assert.match(html, new RegExp(`<span class="price-tag">${amount}</span> <span class="price-plan">\\(${planned}\\)</span>`));
    assert.match(html, new RegExp(`<p class="sticky-price"><b>${amount}</b><span>${planned}</span></p>`));
  });

  test(`${lang}: zestaw bez kabla USB-C, z dopiskiem o kablu do danych pod listą i w FAQ`, () => {
    const h2 = html.match(/<h2 id="price-h">([\s\S]*?)<span/)[1].trim();
    assert.equal(h2, lang === 'pl' ? 'Zestaw' : 'The kit');
    const kit = html.match(/<ol class="kit">([\s\S]*?)<\/ol>/)[1];
    assert.doesNotMatch(kit, /USB/, 'kabel USB-C na liście zestawu');
    assert.equal((kit.match(/<li>/g) || []).length, 3);
    const cable = lang === 'pl' ? 'Potrzebujesz kabla USB-C do przesyłania danych, nie tylko do ładowania.' : 'You need a USB-C data cable, not a charge-only one.';
    const notes = html.match(/<div class="kit-notes">([\s\S]*?)<\/div>/)[1];
    assert.ok(notes.includes(`<p class="note">${cable}</p>`), 'dopisek pod zestawem');
    const faq = html.match(/<section id="faq"[\s\S]*?<\/section>/)[0];
    assert.ok(faq.includes(cable), 'to samo zdanie w FAQ');
    assert.match(faq, lang === 'pl' ? /Czy kabel USB-C jest w(\s|\u00a0)zestawie\?/ : /Is a USB-C cable included\?/);
  });

  test(`${lang}: FAQ – VAT i cło poza UE, wyrób medyczny; „Jakie elektrody pasują?” dalej otwiera pytanie o elektrody`, () => {
    const faq = html.match(/<section id="faq"[\s\S]*?<\/section>/)[0].replace(/\u00a0/g, ' ');
    if (lang === 'pl') {
      assert.match(faq, /Sprzedawca jest zwolniony z VAT|sprzedawca jest zwolniony z VAT/);
      assert.match(faq, /Poza UE kupujący może zapłacić cło i podatek importowy w swoim kraju\. Wysyłka jest płatna osobno\./);
      assert.doesNotMatch(faq, /nic do niej nie dochodzi|poza ewentualną wysyłką/);
      assert.match(faq, /Czy to wyrób medyczny\?[\s\S]*?Nie\. Służy do badań i nauki, nie do diagnostyki\./);
    } else {
      assert.match(faq, /the seller is VAT-exempt/);
      assert.match(faq, /Outside the EU, the buyer may pay customs duty and import tax in their country\. Shipping is extra\./);
      assert.doesNotMatch(faq, /nothing is added|except shipping/);
      assert.match(faq, /Is it a medical device\?[\s\S]*?No\. It is meant for research and education, not for diagnostics\./);
    }
    const q3 = faq.match(/id="faq-3"[\s\S]*?<span[^>]*class="faq-q"[^>]*>([^<]+)</)?.[1];
    assert.match(q3 ?? '', lang === 'pl' ? /^Jakie elektrody pasują\?/ : /^Which electrodes fit\?/, 'link z Ceny (#faq-3) prowadzi do pytania o elektrody');
  });

  test(`${lang}: przy modelu w Cenie podpis „render bez obudowy”`, () => {
    const fig = html.match(/<figure class="price-fig desktop-only">([\s\S]*?)<\/figure>/)?.[1];
    assert.ok(fig, 'brak figury z modelem w Cenie');
    assert.match(fig, /class="stage stage-price price-model/);
    assert.match(fig, new RegExp(`<figcaption class="price-cap">${lang === 'pl' ? 'Render płytki bez obudowy\\.' : 'Board render without the enclosure\\.'}</figcaption>`));
  });

  test(`${lang}: porównanie – GX112 w tabeli, a nagłówek „najtańszy z EIS” zgadza się z tabelą`, () => {
    const table = html.match(/<table class="dt cmp">[\s\S]*?<\/table>/)[0];
    const cells = (row) => [...table.match(new RegExp(`<th scope="row">${row}</th>([\\s\\S]*?)</tr>`))[1].matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map((m) => m[1]);
    const names = [...table.matchAll(/<th scope="col"[^>]*>([^<]+)/g)].map((m) => m[1]);
    const price = cells(lang === 'pl' ? 'Cena' : 'Price');
    const eis = cells('EIS');
    const gx = names.indexOf('GalvanoPlot GX112');
    assert.ok(gx > 0, 'brak kolumny GX112');
    assert.match(price[gx], lang === 'pl' ? /^950\s?€/ : /^€950/);
    assert.match(eis[gx], /200\s?kHz/);
    // cena w € (USD przeliczone kursem z comparison.ts, 1 € = 1,0704 USD)
    // pierwsza liczba w komórce („450 € (…)”, „2100 USD (zestaw: …)”, „$2,100 (kit: …)”), bez separatorów tysięcy
    const eur = (c) => { const v = Number(c.match(/\d[\d,\u202f]*/)[0].replace(/[,\u202f]/g, '')); return /USD|\$/.test(c) ? v / 1.0704 : v; };
    const withEis = names.map((n, i) => ({ n, p: eur(price[i]), eis: /^(tak|yes)/.test(eis[i]) })).filter((d) => d.eis);
    const cheapest = withEis.reduce((a, b) => (b.p < a.p ? b : a));
    assert.equal(cheapest.n, names[0], `najtańszy z EIS: ${cheapest.n} (${cheapest.p} €)`);
    assert.match(html, lang === 'pl' ? /<h2[^>]*>Najtańszy\sz\sEIS\sw\stym\szestawieniu<\/h2>/ : /<h2[^>]*>[^<]*cheapest[^<]*EIS[^<]*<\/h2>/i);
    // na osiach GX112 nie ma (podpisy na osi prądu nachodziłyby na siebie), ale jego źródła są pod wykresem
    const axes = html.match(/data-axes[\s\S]*?<figcaption/)[0];
    assert.doesNotMatch(axes, /GX112/);
    assert.match(html, /galvanoplot\.com\/store\/product\/gx112/);
  });

  test(`${lang}: przy każdym przycisku listy zainteresowanych zgoda RODO z linkiem do #privacy`, () => {
    const consent = lang === 'pl'
      ? 'Pisząc, zgadzasz się na maile o potencjostacie. Administrator: Miłosz Krzyżewski. Zgodę możesz cofnąć w każdej chwili.'
      : 'By writing, you agree to receive e-mails about the potentiostat. Data controller: Miłosz Krzyżewski. You can withdraw your consent at any time.';
    const link = lang === 'pl' ? 'Szczegóły' : 'Details';
    const h = html.replace(/\u00a0/g, ' ');
    // przyciski listy: Cena (lista-cena) i karta obok modelu (lista-karta)
    for (const [btn, block] of [['lista-cena', /<section id="price"[\s\S]*?<\/section>/], ['lista-karta', /<div class="scene-buy">[\s\S]*?<\/div>\s*<\/div>/]]) {
      const b = h.match(block)?.[0];
      assert.ok(b && b.includes(btn), `${btn}: brak bloku z przyciskiem`);
      assert.ok(b.includes(`${consent} <a href="#privacy">${link}</a>`), `${btn}: brak zgody RODO przy przycisku`);
    }
    assert.equal(h.split(consent).length - 1, 2, 'zgoda ma stać dokładnie przy dwóch przyciskach');
    assert.match(html, /id="privacy"/);
  });

  test(`${lang}: bez „netto” / „net” przy cenie i z dopiskiem o zwolnieniu z VAT`, () => {
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(text, /netto/i);
    assert.doesNotMatch(text, /€\s*450\s+net|450 €\s+net/i);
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
