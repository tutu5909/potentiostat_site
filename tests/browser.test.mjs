// Testy w prawdziwej przeglądarce (Playwright + Chromium) na gotowym dist/.
// Uruchom: npm run build && npm run test:browser
// Chromium: lokalnie ten z Playwright (`npx playwright install chromium`),
// albo wskaż własny przez CHROMIUM_PATH.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const DIST = new URL('../dist/', import.meta.url).pathname;
if (!existsSync(join(DIST, 'index.html'))) throw new Error('Brak dist/index.html: uruchom najpierw npm run build');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.txt': 'text/plain', '.xml': 'application/xml' };
let server, base, browser;

before(async () => {
  server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(DIST, p));
    if (!f.startsWith(DIST) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' });
    res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
});
after(async () => { await browser?.close(); server?.close(); });

const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const PAGES = { pl: '/', en: '/en/' };

async function open(ctxOpts, path, extra = {}) {
  const ctx = await browser.newContext({ ...ctxOpts, ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + path, { waitUntil: 'load' });
  return { ctx, page, errors };
}
/** Przewija całą stronę krokami (uruchamia obserwatory i leniwe ładowanie). */
async function scrollThrough(page, step = 0.5, wait = 60) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = await page.evaluate(() => innerHeight);
  for (let y = 0; y <= h; y += vh * step) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(wait);
  }
}

// ── struktura nagłówków ──
for (const [lang, path] of Object.entries(PAGES)) {
  test(`${lang}: jeden H1, każda sekcja ma H2, bez przeskoków poziomów`, async () => {
    const { ctx, page } = await open(DESKTOP, path);
    const r = await page.evaluate(() => {
      const hs = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((h) => ({ l: +h.tagName[1], t: h.textContent.trim() }));
      const secs = [...document.querySelectorAll('main section')].map((s) => ({ id: s.id || s.className, h1: !!s.querySelector('h1'), h2: !!s.querySelector('h2') }));
      return { hs, secs };
    });
    await ctx.close();
    assert.equal(r.hs.filter((h) => h.l === 1).length, 1, 'dokładnie jeden H1');
    assert.equal(r.hs[0].l, 1, 'pierwszy nagłówek to H1');
    for (const s of r.secs) assert.ok(s.h1 || s.h2, `sekcja ${s.id} bez H2`);
    for (let i = 1; i < r.hs.length; i++) {
      assert.ok(r.hs[i].l <= r.hs[i - 1].l + 1, `przeskok: „${r.hs[i - 1].t}” (h${r.hs[i - 1].l}) → „${r.hs[i].t}” (h${r.hs[i].l})`);
    }
  });

  // ── budżet słów ──
  test(`${lang}: najwyżej 450 widocznych słów (bez FAQ, tabel, listy źródeł, stopki i zwiniętych bloków)`, async () => {
    const { ctx, page } = await open(DESKTOP, path);
    const n = await page.evaluate(() => {
      // lista źródeł razem z jej dopiskiem (data sprawdzenia, kurs walut) to drobny druk, nie treść do czytania
      const skip = '#faq, table, .sources, .sources-meta, footer, svg, [aria-hidden="true"], .sr-only, script, details:not([open]) > :not(summary)';
      const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
      let words = 0;
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const el = t.parentElement;
        if (!el || el.closest(skip) || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        words += (t.textContent.match(/[\p{L}\p{N}][\p{L}\p{N}.,'’\-–]*/gu) ?? []).length;
      }
      return words;
    });
    await ctx.close();
    console.log(`  ${lang}: ${n} słów`);
    assert.ok(n <= 450, `${n} słów > 450`);
  });
}

// ── bez JS i przy „ogranicz ruch” cała treść jest widoczna ──
for (const [name, extra] of [['bez JS', { javaScriptEnabled: false }], ['ogranicz ruch', { reducedMotion: 'reduce' }]]) {
  for (const vp of [['komputer', DESKTOP], ['telefon', PHONE]]) {
    test(`${name}, ${vp[0]}: nagłówki, akapity, przyciski i rendery płytki są widoczne`, async () => {
      const { ctx, page, errors } = await open(vp[1], '/', extra);
      await scrollThrough(page, 0.8, 40);
      const visible = (inScene) => {
        const out = [];
        const sel = 'main h1, main h2, main h3, main .lead, main .hero-lead, main .btn-primary, main .stage-img, main .tech-grid li, main .numbers dd, main .axes, main .scene-price';
        for (const el of document.querySelectorAll(sel)) {
          if (el.closest('.desktop-only, .phone-only') && getComputedStyle(el.closest('.desktop-only, .phone-only')).display === 'none') continue;
          // scena boczna celowo gaśnie od sekcji Cena – sprawdzana osobno, obok „Co to jest”
          if (!!el.closest('.scene') !== inScene) continue;
          const cs = getComputedStyle(el);
          const clipped = cs.clipPath !== 'none' && /100%/.test(cs.clipPath);
          if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || clipped) out.push(el.tagName + '.' + el.className);
        }
        return out;
      };
      const bad = await page.evaluate(visible, false);
      await page.evaluate(() => document.getElementById('about').scrollIntoView());
      await page.waitForTimeout(500);
      bad.push(...(await page.evaluate(visible, true)));
      await ctx.close();
      assert.deepEqual(errors, []);
      assert.deepEqual(bad, [], 'niewidoczne elementy');
    });
  }
}

// ── dostępność: axe-core w obu motywach ──
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
for (const scheme of ['light', 'dark']) {
  for (const [lang, path] of Object.entries(PAGES)) {
    test(`${lang}, motyw ${scheme}: axe-core bez błędów`, async () => {
      const { ctx, page } = await open(DESKTOP, path, { colorScheme: scheme, reducedMotion: 'reduce' });
      await page.addScriptTag({ content: axeSrc });
      const v = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations
        .map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`));
      await ctx.close();
      assert.deepEqual(v, []);
    });
  }
}

// ── stabilność układu ──
for (const vp of [['komputer', DESKTOP], ['telefon', PHONE]]) {
  test(`${vp[0]}: CLS < 0,02 przy przewinięciu całej strony`, async () => {
    const { ctx, page, errors } = await open(vp[1], '/');
    await page.evaluate(() => {
      window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.waitForTimeout(1500);
    await scrollThrough(page, 0.5, 80);
    await page.waitForTimeout(400);
    const cls = await page.evaluate(() => window.__cls);
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.ok(cls < 0.02, `CLS ${cls.toFixed(4)}`);
  });

  // ── jeden przycisk w kolorze akcentu na ekranie ──
  test(`${vp[0]}: na każdym ekranie najwyżej jeden przycisk w kolorze akcentu, na pierwszym dokładnie jeden`, async () => {
    const { ctx, page } = await open(vp[1], '/');
    await page.waitForTimeout(600);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    const vh = await page.evaluate(() => innerHeight);
    const counts = [];
    for (let y = 0; y <= h; y += vh / 3) {
      await page.evaluate((y) => scrollTo(0, y), y);
      await page.waitForTimeout(450);
      counts.push(await page.evaluate(() => {
        const accent = getComputedStyle(document.querySelector('.btn-primary')).backgroundColor;
        return [...document.querySelectorAll('a, button')].filter((el) => {
          if (getComputedStyle(el).backgroundColor !== accent || !el.checkVisibility({ visibilityProperty: true })) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.bottom > 0 && r.top < innerHeight - 1;
        }).length;
      }));
    }
    await ctx.close();
    assert.equal(counts[0], 1, 'pierwszy ekran');
    counts.forEach((c, i) => assert.ok(c <= 1, `ekran ${i} (y = ${Math.round((i * vh) / 3)} px): ${c} przyciski w kolorze akcentu`));
  });
}

// ── treść nigdy nie nachodzi na model, scenę boczną ani dolny pasek ──
// Model rysuje się tylko w prostokątach, które stage.ts odkłada po każdej klatce
// (fx.stageClips). Ekran oscyloskopu w Technikach to część sceny (zastępuje model).
const overlapProbe = () => {
  const vis = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const box = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
  const onScreen = (r) => r.b > 0 && r.t < innerHeight && r.r > r.l && r.b > r.t;
  const areas = [];
  for (const c of document.querySelector('[data-stage-fx]')?.stageClips ?? []) areas.push(['model', c]);
  const scene = document.querySelector('.scene');
  const card = scene?.querySelector('.scene-card');
  if (card && vis(scene) && parseFloat(getComputedStyle(scene).opacity) > 0.01) areas.push(['karta', box(card.getBoundingClientRect())]);
  for (const img of document.querySelectorAll('.price-model .stage-img')) if (vis(img)) areas.push(['finał', box(img.getBoundingClientRect())]);
  const bar = document.querySelector('[data-sticky-cta]');
  const barOn = !!bar && bar.classList.contains('is-on') && vis(bar);
  const sel = 'main h1, main h2, main h3, main p, main li, main dt, main dd, main table, main figure, main summary, main .btn';
  const out = [];
  const strip = document.querySelector('.stage-strip');
  for (const e of document.querySelectorAll(sel)) {
    if (e.closest('.scene, .stage, .tech-plots') || !vis(e)) continue;
    const r = box(e.getBoundingClientRect());
    if (!onScreen(r)) continue;
    // pod przypiętym pasem Budowy (telefon) treść jest zasłonięta jego tłem, jak pod nagłówkiem
    const sr = strip && strip.getBoundingClientRect();
    if (sr && sr.height && r.b <= sr.bottom + 1 && r.t >= sr.top - 1) continue;
    for (const [name, a] of areas) {
      if (name === 'model' && sr && sr.height && Math.abs(a.t - Math.max(sr.top, 0)) < 80 && Math.abs(a.b - sr.bottom) < 2) continue;
      if (hit(r, a)) out.push(`${name} ↔ ${e.tagName}.${e.className}: ${(e.textContent || '').trim().slice(0, 40)}`);
    }
    if (barOn && e.matches('.btn-primary') && hit(r, box(bar.getBoundingClientRect()))) out.push(`pasek ↔ ${e.textContent.trim()}`);
  }
  return { out, areas: areas.length };
};
for (const [vpName, vp] of [['komputer', DESKTOP], ['komputer 1280', { viewport: { width: 1280, height: 720 } }], ['telefon', PHONE]]) {
  for (const mode of ['gl', 'frames']) {
    test(`${vpName}, ${mode}: treść nie nachodzi na model, scenę boczną ani dolny pasek (12 pozycji scrolla)`, async () => {
      const ctx = await browser.newContext(vp);
      await ctx.addInitScript((m) => { try { localStorage.setItem('stage', m); } catch {} }, mode);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + '/', { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      const bad = [];
      let areas = 0;
      for (let k = 0; k < 12; k++) {
        const y = Math.round((h * k) / 11);
        await page.evaluate((y) => scrollTo(0, y), y);
        await page.waitForTimeout(500);
        const r = await page.evaluate(overlapProbe);
        areas += r.areas;
        bad.push(...r.out.map((o) => `y = ${y}: ${o}`));
      }
      // koniec strony: dolny pasek nie zasłania treści (chowa się w stopce)
      const barAtEnd = await page.evaluate(() => document.querySelector('[data-sticky-cta]')?.classList.contains('is-on') ?? false);
      await ctx.close();
      assert.deepEqual(errors, []);
      assert.ok(areas > 0, 'model ani scena nie były rysowane – test niczego nie sprawdził');
      assert.equal(barAtEnd, false, 'dolny pasek widoczny na końcu strony');
      assert.deepEqual(bad, []);
    });
  }
}

// ── dolny pasek na telefonie ──
test('telefon: dolny pasek 56–64 px, pojawia się po zjechaniu z hero, chowa się w Cenie i w stopce, wraca w długim FAQ', async () => {
  const { ctx, page, errors } = await open(PHONE, '/');
  await page.waitForTimeout(600);
  const at = async (y) => {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(450);
    return page.evaluate(() => {
      const b = document.querySelector('[data-sticky-cta]');
      return { on: b.classList.contains('is-on'), h: Math.round(b.getBoundingClientRect().height) };
    });
  };
  const top = (id) => page.evaluate((id) => document.getElementById(id).getBoundingClientRect().top + scrollY, id);
  const hero = await at(0);
  const tech = await at(await top('tech'));
  const price = await at(await top('price'));
  // FAQ: zwinięte mieści się na jednym ekranie razem ze stopką, więc pasek słusznie się nie pokazuje;
  // z rozwiniętą najdłuższą odpowiedzią (akordeon otwiera jedną naraz) pasek wraca, o ile stopka jest jeszcze poza ekranem
  await page.evaluate(() => {
    const ds = [...document.querySelectorAll('#faq details')];
    ds.reduce((a, d) => (d.textContent.length > a.textContent.length ? d : a)).open = true;
  });
  await page.waitForTimeout(400);
  const faq = await at((await top('faq')) + 2);
  const footFar = await page.evaluate(() => document.querySelector('.colophon').getBoundingClientRect().top > innerHeight + 120);
  const end = await at(await page.evaluate(() => document.documentElement.scrollHeight));
  await ctx.close();
  assert.deepEqual(errors, []);
  assert.equal(hero.on, false, 'w hero widać przycisk z hero, pasek ukryty');
  assert.equal(tech.on, true, 'po zjechaniu z hero pasek widoczny');
  assert.ok(tech.h >= 56 && tech.h <= 64, `wysokość paska ${tech.h} px (56–64 px bez safe-area)`);
  assert.equal(price.on, false, 'w sekcji Cena pasek ukryty');
  assert.equal(faq.on, footFar, footFar ? 'w FAQ (stopka poza ekranem) pasek wraca' : 'w FAQ ze stopką na ekranie pasek ukryty');
  assert.equal(end.on, false, 'w stopce pasek ukryty');
});

// ── typografia: dwa kroje, Monaspace tylko w odczycie i w kodzie ──
for (const [lang, path] of Object.entries(PAGES)) {
  test(`${lang}: Fala Mono (Monaspace) tylko w odczytach przy wykresach i w kodzie; cyfry Mona Sans zwykłe; jednostki nie wpadają w wersaliki`, async () => {
    const { ctx, page, errors } = await open(DESKTOP, path);
    const r = await page.evaluate(() => {
      const mono = [], upper = [], tab = [], fams = new Set();
      // jednostka po liczbie, ± albo przecinku; zła, jeśli wersaliki ją zmieniają (mA → MA, kHz → KHZ, s → S)
      const unit = /(?:\d|±|,)[\s\u202f\u00a0]*(?:[kmµunpM]?(?:Hz|V|A|Ω|W|B|s)|Hz)(?!\p{L})/gu;
      for (const el of document.querySelectorAll('body *')) {
        const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
        if (!text.trim()) continue;
        const cs = getComputedStyle(el);
        fams.add(cs.fontFamily.split(',')[0].replace(/"/g, '').trim());
        if (/^"?Fala Mono/.test(cs.fontFamily) && !el.closest('.readout, .tech-ro, code, pre, kbd, samp')) mono.push(`${el.tagName}.${el.className}`);
        // cyfry tabelaryczne Mona Sans (przekreślone zero, „1” ze stopką) nigdzie: decyzja z punktu kontrolnego
        if (/^"?Fala Sans/.test(cs.fontFamily) && /\d/.test(text) && (/tabular-nums/.test(cs.fontVariantNumeric) || /tnum/.test(cs.fontFeatureSettings))) tab.push(`${el.tagName}.${el.className}: ${text.trim().slice(0, 30)}`);
        if (cs.textTransform === 'uppercase') for (const m of text.matchAll(unit)) if (m[0] !== m[0].toUpperCase()) upper.push(text.trim());
      }
      return { mono, upper, tab, fams: [...fams] };
    });
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(r.mono, [], 'Fala Mono poza odczytami i <code>');
    assert.deepEqual(r.tab, [], 'cyfry tabelaryczne w Fala Sans');
    assert.deepEqual(r.upper, [], 'jednostki w tekście pisanym wersalikami');
    assert.deepEqual(r.fams.filter((f) => !/^Fala (Sans|Mono)$/.test(f)), [], 'kroje inne niż Fala Sans / Fala Mono');
  });
}

// ── efekt „odczytu” w Specyfikacji: pole ma od początku szerokość wyniku, nic obok nie drga ──
test('Specyfikacja: efekt „odczytu” nie przesuwa znaków ani pola (cyfry zwykłe, bez stałej szerokości)', async () => {
  const { ctx, page, errors } = await open(DESKTOP, '/');
  const r = await page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    const dds = [...document.querySelectorAll('[data-meter] [data-value]')];
    const chars = (dd) => {
      const box = dd.getBoundingClientRect(), out = [], range = document.createRange();
      const walk = document.createTreeWalker(dd, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode(); t; t = walk.nextNode()) {
        if (t.parentElement.closest('.meter-fx')) continue;
        for (let i = 0; i < t.data.length; i++) {
          if (/\s/.test(t.data[i])) continue;
          range.setStart(t, i); range.setEnd(t, i + 1);
          out.push({ ch: t.data[i], l: range.getBoundingClientRect().left - box.left });
        }
      }
      return out;
    };
    const before = dds.map((dd) => ({ w: dd.getBoundingClientRect().width, chars: chars(dd) }));
    document.querySelector('[data-meter]').scrollIntoView({ block: 'center' });
    const t0 = performance.now();
    while (!document.querySelector('.meter-fx') && performance.now() - t0 < 3000) await frame();
    await frame();
    const mid = dds.map((dd) => ({
      w: dd.getBoundingClientRect().width,
      spans: [...dd.querySelectorAll('.meter-fx > span')].map((s) => ({ t: s.textContent, l: parseFloat(s.style.left), random: s.classList.contains('is-random') })),
    }));
    await new Promise((res) => setTimeout(res, 700));
    return { before, mid, left: document.querySelectorAll('.meter-fx, .is-settling').length };
  });
  await ctx.close();
  assert.deepEqual(errors, []);
  assert.ok(r.mid.some((m) => m.spans.some((s) => s.random)), 'efekt nie wystartował');
  r.mid.forEach((m, i) => {
    const b = r.before[i];
    assert.ok(Math.abs(m.w - b.w) < 0.5, `pole ${i}: szerokość ${m.w} ≠ ${b.w}`);
    assert.equal(m.spans.length, b.chars.length, `pole ${i}: liczba znaków`);
    m.spans.forEach((s, j) => {
      assert.ok(Math.abs(s.l - b.chars[j].l) < 0.5, `pole ${i}, znak ${j} („${b.chars[j].ch}”): ${s.l} ≠ ${b.chars[j].l}`);
      if (!/\d/.test(b.chars[j].ch)) assert.equal(s.t, b.chars[j].ch, `pole ${i}: znak niebędący cyfrą zmienił się`);
    });
  });
  assert.equal(r.left, 0, 'nakładka została po efekcie');
});

// ── strona nie jest szersza od ekranu (inaczej telefon pomniejsza cały widok) ──
for (const [lang, path] of Object.entries(PAGES)) {
  test(`${lang}: telefon 360 i 390 px, tablet 820 px – bez przewijania w poziomie, żaden tekst nie wychodzi za okno`, async () => {
    for (const width of [360, 390, 820]) {
      const { ctx, page, errors } = await open({ ...PHONE, viewport: { width, height: 844 } }, path);
      await page.waitForTimeout(300);
      const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      // tekst poza oknem nie daje przewijania (strona przycina w poziomie), więc liczymy prostokąty linii;
      // bloki rozwinięte (akordeon z name otwiera jedną pozycję naraz: kolejno), podpowiedzi na osiach z fokusem
      const clipped = await page.evaluate(async () => {
        const bad = new Set();
        const scroller = (el) => { for (let e = el.parentElement; e; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false; };
        const out = (q) => q.width > 0 && (q.left < -0.5 || q.right > innerWidth + 0.5);
        const check = () => {
          const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n = tw.nextNode(); n; n = tw.nextNode()) {
            const el = n.parentElement;
            if (!n.textContent.trim() || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || el.closest('.sr-only, .skip') || scroller(el)) continue;
            const r = document.createRange(); r.selectNodeContents(n);
            for (const q of r.getClientRects()) if (out(q)) bad.add(`${el.tagName}.${el.className}: ${n.textContent.trim().slice(0, 40)}`);
          }
        };
        const groups = new Map();
        for (const d of document.querySelectorAll('details')) { const k = d.getAttribute('name') ?? d; groups.set(k, [...(groups.get(k) ?? []), d]); }
        const rounds = Math.max(1, ...[...groups.values()].map((g) => g.length));
        for (let i = 0; i < rounds; i++) {
          for (const g of groups.values()) if (g[i]) g[i].open = true;
          await new Promise((r) => setTimeout(r, 350));
          check();
        }
        for (const mk of document.querySelectorAll('.mk')) {
          mk.querySelector('.mk-dot').focus();
          if (out(mk.querySelector('.mk-tip').getBoundingClientRect())) bad.add(`podpowiedź: ${mk.querySelector('.mk-name').textContent.trim()}`);
        }
        return [...bad];
      });
      await ctx.close();
      assert.deepEqual(errors, []);
      assert.equal(w[0], width, `${width} px: szerokość strony ${w[0]} px (okno ${w[1]} px)`);
      assert.deepEqual(clipped, [], `${width} px: tekst poza oknem`);
    }
  });
}

// ── nawigacja ──
test('nawigacja: najwyżej 5 pozycji, „Przejdź do treści” działa, menu na telefonie zamyka Esc i oddaje fokus', async () => {
  let { ctx, page, errors } = await open(DESKTOP, '/');
  const items = await page.locator('[data-nav] a').count();
  assert.ok(items >= 3 && items <= 5, `${items} pozycji w nawigacji`);
  await page.keyboard.press('Tab');
  const skip = await page.evaluate(() => ({ cls: document.activeElement.className, href: document.activeElement.getAttribute('href'), visible: document.activeElement.getBoundingClientRect().top >= 0 }));
  assert.match(skip.cls, /\bskip\b/, 'pierwszy Tab: link „Przejdź do treści”');
  assert.ok(skip.visible, 'link „Przejdź do treści” widoczny przy fokusie');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => !!document.activeElement.closest('main')), 'po „Przejdź do treści” następny Tab jest w treści');
  await ctx.close();
  assert.deepEqual(errors, []);

  ({ ctx, page, errors } = await open(PHONE, '/'));
  const open_ = () => page.evaluate(() => document.querySelector('[data-menu]').matches(':popover-open'));
  await page.locator('[data-menu-btn]').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  assert.equal(await open_(), true, 'menu otwarte');
  assert.equal(await page.locator('[data-menu-btn]').getAttribute('aria-expanded'), 'true');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), 'hidden', 'tło się nie przewija');
  const big = await page.evaluate(() => [...document.querySelectorAll('.menu-link')].every((a) => a.getBoundingClientRect().height >= 48));
  assert.ok(big, 'pozycje menu mają co najmniej 48 px');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  assert.equal(await open_(), false, 'Esc zamyka menu');
  assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-menu-btn')), true, 'fokus wraca na przycisk menu');
  assert.equal(await page.locator('[data-menu-btn]').getAttribute('aria-expanded'), 'false');
  // kliknięcie pozycji menu przewija do sekcji i zamyka menu
  await page.locator('[data-menu-btn]').click();
  await page.waitForTimeout(250);
  await page.locator('.menu-link').nth(2).click();
  await page.waitForTimeout(600);
  assert.equal(await open_(), false, 'kliknięcie pozycji zamyka menu');
  assert.ok(await page.evaluate(() => scrollY > 500), 'strona przewinięta do sekcji');
  await ctx.close();
  assert.deepEqual(errors, []);
});

// ── budżety plików ──
test('JS bez three.js ≤ 120 KB gzip, model GLB ≤ 2 MB, klatki ≤ 1 MB', () => {
  const dir = join(DIST, '_astro');
  let js = 0;
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const src = readFileSync(join(dir, f));
    if (/WebGLRenderer|three\.module/.test(src.toString('latin1').slice(0, 400000)) && f.startsWith('stage-gl')) continue;
    js += gzipSync(src).length;
  }
  assert.ok(js <= 120 * 1024, `JS ${(js / 1024).toFixed(1)} KB gzip`);
  const glb = statSync(join(DIST, 'models/board.glb')).size;
  assert.ok(glb <= 2 * 1024 * 1024, `GLB ${(glb / 1024).toFixed(0)} KB`);
  const frames = readdirSync(join(DIST, 'frames')).reduce((s, f) => s + statSync(join(DIST, 'frames', f)).size, 0);
  assert.ok(frames <= 1024 * 1024, `klatki ${(frames / 1024).toFixed(0)} KB`);
});
