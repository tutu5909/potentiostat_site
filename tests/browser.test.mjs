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
after(async () => { await browser?.close(); await real?.close(); server?.close(); });

// Playwright uruchamia Chromium z ukrytymi paskami przewijania (--hide-scrollbars): okno ma wtedy pełne innerWidth.
// W Windows i Linuksie pasek zajmuje 15–17 px, a 100vw dalej liczy go do szerokości. Tak wyglądają te strony
// u ludzi, więc testy szerokości i kadru mają też wersję z prawdziwym paskiem (druga przeglądarka, uruchamiana raz).
let real;
const realScrollbars = async () => (real ??= await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  ignoreDefaultArgs: ['--hide-scrollbars'],
}));

const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const PAGES = { pl: '/', en: '/en/' };
// artykuł o EIS: te same reguły strony co na głównej (bez budżetu słów i bez sceny z modelem)
const ARTICLES = { 'artykuł pl': '/co-to-jest-eis/', 'artykuł en': '/en/what-is-eis/' };
const ALL = { ...PAGES, ...ARTICLES };

async function open(ctxOpts, path, extra = {}) {
  const ctx = await browser.newContext({ ...ctxOpts, ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + path, { waitUntil: 'load' });
  return { ctx, page, errors };
}
/**
 * Czeka, aż scena dogoni scroll: tryb WebGL ma wczytany model, a kamera i przenikanie modelu stoją na celu
 * (stageNow().settled). Na CI WebGL liczy procesor (nie ma karty graficznej): klatka z modelem z KiCada trwa
 * tam kilkaset ms, a wygładzanie posuwa się najwyżej o 100 ms na klatkę, więc stały czas oczekiwania nie
 * wystarcza. Limit 15 s to wiele razy dłużej niż potrzeba nawet tam; po nim test pada z opisem stanu sceny.
 */
async function settleStage(page, timeout = 15_000) {
  // dwie klatki: zdarzenie scroll i to, co od niego zależy (Techniki, scena), są już obsłużone
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  try {
    await page.waitForFunction(() => {
      const fx = document.querySelector('[data-stage-fx]');
      return document.documentElement.classList.contains('stage-done') && (fx?.stageNow?.().settled ?? true);
    }, null, { timeout, polling: 'raf' });
  } catch {
    const s = await page.evaluate(() => ({ y: Math.round(scrollY), done: document.documentElement.classList.contains('stage-done'), ...document.querySelector('[data-stage-fx]')?.stageNow?.() }));
    throw new Error(`scena nie dogoniła scrollu w ${timeout / 1000} s: ${JSON.stringify(s)}`);
  }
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
for (const [lang, path] of Object.entries(ALL)) {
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

}

// ── budżet słów ──
for (const [lang, path] of Object.entries(PAGES)) {
  test(`${lang}: najwyżej 450 widocznych słów (bez FAQ, tabel, listy źródeł, zgody RODO, stopki i zwiniętych bloków)`, async () => {
    const { ctx, page } = await open(DESKTOP, path);
    const n = await page.evaluate(() => {
      // lista źródeł razem z jej dopiskiem (data sprawdzenia, kurs walut) to drobny druk, nie treść do czytania;
      // zgoda RODO przy przyciskach listy (.consent) to tekst prawny, jak stopka
      const skip = '#faq, table, .sources, .sources-meta, .consent, footer, svg, [aria-hidden="true"], .sr-only, script, details:not([open]) > :not(summary)';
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
  for (const [lang, path] of Object.entries(ALL)) {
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
  // obrazek przycięty przez clip-path: inset(…): finał w Cenie kończy się nad podpisem pod płytką
  const clipped = (e) => {
    const r = e.getBoundingClientRect();
    const m = getComputedStyle(e).clipPath.match(/^inset\(([^)]*)\)/);
    if (!m) return box(r);
    const [t, rr = t, b = t, l = rr] = m[1].trim().split(/\s+/).map((v, i) => (v.endsWith('%') ? (parseFloat(v) / 100) * (i % 2 ? r.width : r.height) : parseFloat(v)));
    return { l: r.left + l, t: r.top + t, r: r.right - rr, b: r.bottom - b };
  };
  const areas = [];
  for (const c of document.querySelector('[data-stage-fx]')?.stageClips ?? []) areas.push(['model', c]);
  const scene = document.querySelector('.scene');
  const card = scene?.querySelector('.scene-card');
  if (card && vis(scene) && parseFloat(getComputedStyle(scene).opacity) > 0.01) areas.push(['karta', box(card.getBoundingClientRect())]);
  for (const img of document.querySelectorAll('.price-model .stage-img')) if (vis(img)) areas.push(['finał', clipped(img)]);
  const bar = document.querySelector('[data-sticky-cta]');
  const barOn = !!bar && bar.classList.contains('is-on') && vis(bar);
  const sel = 'main h1, main h2, main h3, main p, main li, main dt, main dd, main table, main figure, main figcaption, main summary, main .btn';
  const out = [];
  const strip = document.querySelector('.stage-strip');
  for (const e of document.querySelectorAll(sel)) {
    // figura z modelem w Cenie to jego rama, nie treść; jej podpis (figcaption) jest sprawdzany jak reszta
    if (e.closest('.scene, .stage, .tech-plots') || e.querySelector('.stage') || !vis(e)) continue;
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
      await settleStage(page);
      const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      const bad = [];
      let areas = 0;
      for (let k = 0; k < 12; k++) {
        const y = Math.round((h * k) / 11);
        await page.evaluate((y) => scrollTo(0, y), y);
        await settleStage(page);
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

// ── kadr modelu: płytka nigdy nie jest ucięta krawędzią płótna ──
// Wyjątek: celowe zbliżenie na AD5941 w Technikach. Zrzut z modelem i bez niego (ukryte płótno,
// klatka i statyczne rendery): różnica to piksele modelu. Ich obrys leży co najmniej 2 px wewnątrz
// obszaru, w którym model może się narysować: wycinka (stageClips) i okna, w trybie klatek także
// kwadratu klatki; finał w Cenie w trybie klatek to obrazek, więc tam: kwadrat object-fit: contain.
const SHOT_IDS = [...readFileSync(new URL('../src/data/shots.ts', import.meta.url), 'utf8').matchAll(/\{ id: '(\w+)'/g)].map((m) => m[1]);
const LAYERS = '[data-stage-canvas], [data-stage-frame], .stage-img';
async function modelBox(page) {
  // na obu zrzutach tylko warstwy modelu na tle strony: treść, która się rusza (np. odczyt na Rys. 1), nie myli różnicy
  const only = (model) => page.evaluate(([model, sel]) => {
    let st = document.getElementById('test-only-model');
    if (!st) {
      for (const e of document.querySelectorAll(sel)) if (e.checkVisibility({ visibilityProperty: true })) e.dataset.testModel = '';
      st = Object.assign(document.createElement('style'), { id: 'test-only-model' });
      document.head.append(st);
    }
    if (model === null) {
      st.remove();
      for (const e of document.querySelectorAll('[data-test-model]')) delete e.dataset.testModel;
      return;
    }
    st.textContent = `body * { visibility: hidden !important; } [data-test-model] { visibility: ${model ? 'visible' : 'hidden'} !important; }`;
  }, [model, LAYERS]);
  await only(true);
  await page.waitForTimeout(60);
  const a = await page.screenshot();
  await only(false);
  await page.waitForTimeout(60);
  const b = await page.screenshot();
  await only(null);
  return page.evaluate(async ([a, b]) => {
    const load = async (s) => {
      const i = new Image();
      i.src = 'data:image/png;base64,' + s;
      await i.decode();
      const c = new OffscreenCanvas(i.width, i.height).getContext('2d');
      c.drawImage(i, 0, 0);
      return c.getImageData(0, 0, i.width, i.height);
    };
    const [A, B] = await Promise.all([load(a), load(b)]);
    let l = Infinity, t = Infinity, r = -1, bt = -1;
    for (let y = 0; y < A.height; y++) for (let x = 0; x < A.width; x++) {
      const i = (y * A.width + x) * 4;
      if (Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2])) <= 16) continue;
      if (x < l) l = x;
      if (x > r) r = x;
      if (y < t) t = y;
      if (y > bt) bt = y;
    }
    return r < 0 ? null : { l, t, r: r + 1, b: bt + 1 };
  }, [a.toString('base64'), b.toString('base64')]);
}
/** Obszar, w którym model może się narysować w punkcie (x, y): wycinka ∩ okno (∩ kwadrat klatki). */
const drawArea = ([x, y, mode]) => {
  const cut = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
  const inside = (a) => x >= a.l && x <= a.r && y >= a.t && y <= a.b;
  const box = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  let area = { l: 0, t: 0, r: document.documentElement.clientWidth, b: document.documentElement.clientHeight }; // okno bez paska przewijania
  const still = [...document.querySelectorAll('.stage-img')].find((i) => i.checkVisibility({ visibilityProperty: true }) && inside(box(i.getBoundingClientRect())));
  if (still) {
    // obrazek: model w kwadracie object-fit: contain, przycięty przez clip-path: inset(…) (finał w Cenie nad podpisem)
    const r = still.getBoundingClientRect(), s = Math.min(r.width, r.height);
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    area = cut(area, { l: cx - s / 2, t: cy - s / 2, r: cx + s / 2, b: cy + s / 2 });
    const m = getComputedStyle(still).clipPath.match(/^inset\(([^)]*)\)/);
    if (m) {
      const [t, rr = t, b = t, l = rr] = m[1].trim().split(/\s+/).map((v, i) => (v.endsWith('%') ? (parseFloat(v) / 100) * (i % 2 ? r.width : r.height) : parseFloat(v)));
      area = cut(area, { l: r.left + l, t: r.top + t, r: r.right - rr, b: r.bottom - b });
    }
    return { area, by: 'obrazek' };
  }
  const clip = (document.querySelector('[data-stage-fx]').stageClips ?? []).find(inside);
  if (!clip) return { area: null, by: 'brak wycinki' };
  area = cut(area, clip);
  const fr = document.querySelector('[data-stage-frame]');
  if (mode === 'frames' && fr.checkVisibility()) area = cut(area, box(fr.getBoundingClientRect()));
  return { area, by: mode === 'frames' ? 'klatka' : 'WebGL' };
};
const FRAMING = [[1280, 800], [1440, 900], [1920, 1080]].flatMap(([w, h]) => ['gl', 'frames'].map((mode) => [w, h, mode, false]));
// z prawdziwym paskiem płótno WebGL jest o 15 px węższe, więc kamera ma minimalnie inne proporcje
FRAMING.push([1280, 800, 'gl', true], [1280, 800, 'frames', true]);
for (const [w, h, mode, withBar] of FRAMING) {
  test(`${w}×${h}, ${mode}${withBar ? ', prawdziwy pasek przewijania' : ''}: płytka cała w kadrze, ≥ 2 px od krawędzi obszaru rysowania (każde ujęcie poza zbliżeniem w Technikach)`, async () => {
    const ctx = await (withBar ? await realScrollbars() : browser).newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript((m) => { try { localStorage.setItem('stage', m); } catch {} }, mode);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => document.documentElement.classList.contains('stage-done'), null, { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    const stageT = () => page.evaluate(() => document.querySelector('[data-stage-fx]').stageNow().t);
    /** Przewija tak, żeby scena stała na ujęciu i (środek sekcji w środku okna; długa sekcja: jej początek). */
    const settle = async (id, i) => {
      for (const how of ['start', 'center']) {
        await page.evaluate(([id, how]) => {
          if (id === 'hero') return scrollTo(0, 0);
          const r = document.querySelector(id === 'price' ? '.price-model' : `[data-shot="${id}"]`).getBoundingClientRect();
          const y = how === 'start' && id !== 'price' ? r.top + Math.min(r.height / 2, innerHeight) - innerHeight / 2 : r.top + r.height / 2 - innerHeight / 2 - (id === 'price' ? 40 : 0);
          scrollTo(0, scrollY + y);
        }, [id, how]);
        await settleStage(page);
        if (id === 'price' || Math.abs((await stageT()) - i) < 0.01) return true;
      }
      return false;
    };
    const bad = [];
    for (const [i, id] of SHOT_IDS.entries()) {
      if (id === 'tech') continue;
      if (!(await settle(id, i))) { bad.push(`${id}: scena nie stanęła na ujęciu (t = ${(await stageT()).toFixed(3)})`); continue; }
      await page.waitForTimeout(250);
      const m = await modelBox(page);
      if (!m) { bad.push(`${id}: modelu nie widać`); continue; }
      const { area, by } = await page.evaluate(drawArea, [(m.l + m.r) / 2, (m.t + m.b) / 2, mode]);
      if (!area) { bad.push(`${id}: ${by}`); continue; }
      const gap = { lewo: m.l - area.l, góra: m.t - area.t, prawo: area.r - m.r, dół: area.b - m.b };
      const cut = Object.entries(gap).filter(([, v]) => v < 2).map(([k, v]) => `${k} ${v.toFixed(1)} px`);
      if (cut.length) bad.push(`${id} (${by}): płytka przy krawędzi – ${cut.join(', ')}; model ${JSON.stringify(m)}, obszar ${JSON.stringify(Object.fromEntries(Object.entries(area).map(([k, v]) => [k, Math.round(v)])))}`);
      // Cena: „Render płytki bez obudowy” tuż pod płytką (nie na dole pustego kwadratu modelu) i pod jej środkiem
      if (id === 'price') {
        const cap = await page.evaluate(() => {
          const c = document.querySelector('.price-cap');
          const t = document.createRange();
          t.selectNodeContents(c);
          const r = t.getBoundingClientRect();
          return { t: c.getBoundingClientRect().top, l: r.left, r: r.right, vis: c.checkVisibility() };
        });
        const below = cap.t - m.b, mid = (cap.l + cap.r) / 2;
        if (!cap.vis) bad.push('price: podpisu pod płytką nie widać');
        else if (below < 4 || below > 80) bad.push(`price (${by}): podpis ${below.toFixed(0)} px pod płytką, ma być 4–80 px`);
        else if (mid < m.l || mid > m.r) bad.push(`price (${by}): podpis nie stoi pod płytką (środek ${mid.toFixed(0)}, płytka ${m.l}–${m.r})`);
      }
    }
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(bad, []);
  });
}

// ── Krok 2: na szerszym ekranie panel techniki z wykresem obok, na telefonie sam panel ──
// Szeroki kadr wypełnia kolumnę kroku; żaden zrzut nie jest powiększony ani pomniejszony o więcej niż 20 %.
for (const [vpName, vp, wide] of [['komputer', DESKTOP, true], ['komputer 1280', { viewport: { width: 1280, height: 800 } }, true], ['tablet 1024', { viewport: { width: 1024, height: 768 }, hasTouch: true }, true], ['telefon', PHONE, false]]) {
  test(`${vpName}: krok 2 – ${wide ? 'panel techniki z wykresem obok, na całą kolumnę kroku' : 'sam panel techniki'}, w skali 0,8–1`, async () => {
    const { ctx, page, errors } = await open(vp, '/');
    await page.evaluate(() => document.querySelector('.shot-setup').scrollIntoView({ block: 'center' }));
    await page.waitForFunction(() => {
      const i = [...document.querySelectorAll('.shot-setup img')].find((i) => i.checkVisibility());
      return !!i && i.complete && i.naturalWidth > 0;
    }, null, { timeout: 10000 });
    const r = await page.evaluate(() => {
      const img = [...document.querySelectorAll('.shot-setup img')].find((i) => i.checkVisibility());
      const b = img.getBoundingClientRect();
      const col = img.closest('.step').getBoundingClientRect();
      return { src: img.currentSrc, w: b.width, h: b.height, l: b.left, r: b.right, colL: col.left, colR: col.right, nw: img.naturalWidth, nh: img.naturalHeight };
    });
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.equal(/setup-wide-/.test(r.src), wide, `wczytany kadr: ${r.src}`);
    const w1x = r.nw / (/-2x\./.test(r.src) ? 2 : 1); // szerokość kadru w px aplikacji
    const scale = r.w / w1x;
    assert.ok(scale <= 1.001 && scale >= 0.8, `skala ${scale.toFixed(2)} (obraz ${r.w.toFixed(0)} px, kadr ${w1x} px)`);
    assert.ok(Math.abs(r.w / r.h - r.nw / r.nh) < 0.01, `proporcje obrazu ${(r.w / r.h).toFixed(3)}, kadru ${(r.nw / r.nh).toFixed(3)}`);
    assert.ok(r.l >= r.colL - 1 && r.r <= r.colR + 1, `obraz (${r.l.toFixed(0)}–${r.r.toFixed(0)}) wychodzi poza kolumnę kroku (${r.colL.toFixed(0)}–${r.colR.toFixed(0)})`);
    if (wide) assert.ok(r.w >= 0.97 * Math.min(w1x, r.colR - r.colL - 2), `szeroki kadr nie wypełnia kolumny: ${r.w.toFixed(0)} px z ${(r.colR - r.colL).toFixed(0)} px`);
  });
}

// ── Techniki: każda technika stoi w pełni widoczna, model jej nie zasłania ──
// Odcinki osi czasu (tech.ts) są w sec.techTimeline; test sprawdza na ekranie, co widać
// na początku, w środku i pod koniec odcinka każdej z 7 technik.
const techProbe = () => {
  const sec = document.querySelector('#tech');
  const plots = sec.querySelector('.tech-plots');
  const r = plots.getBoundingClientRect();
  const cs = getComputedStyle(plots);
  const head = document.querySelector('.masthead-bg')?.getBoundingClientRect().bottom ?? 0;
  const bar = document.querySelector('[data-sticky-cta]');
  const barTop = bar && bar.classList.contains('is-on') && bar.checkVisibility() ? bar.getBoundingClientRect().top : innerHeight;
  const fx = document.querySelector('[data-stage-fx]');
  const covered = (fx.stageClips ?? []).some((c) => c.l < r.right - 1 && r.left < c.r - 1 && c.t < r.bottom - 1 && r.top < c.b - 1);
  // przebieg, który powinien stać: ta sama formuła co w tech.ts
  const D = JSON.parse(document.getElementById('tech-data').textContent);
  const sel = [...sec.querySelectorAll('[role=tab]')].findIndex((t) => t.getAttribute('aria-selected') === 'true');
  const pts = D.items[sel].exc;
  let want = 'M';
  for (let i = 0; i < pts.length; i += 2) want += `${i ? ' L' : ''}${(D.P.x + pts[i] * D.P.w).toFixed(1)} ${(D.P.y + (1 - pts[i + 1]) * D.P.h).toFixed(1)}`;
  return {
    sel,
    scopeVis: parseFloat(sec.style.getPropertyValue('--scope-vis')),
    opacity: parseFloat(cs.opacity),
    visible: plots.checkVisibility({ visibilityProperty: true }),
    inView: r.top >= head - 1 && r.bottom <= barTop + 1 && r.left >= 0 && r.right <= innerWidth && r.height > 100,
    still: sec.querySelector('.scope-exc [data-trace]').getAttribute('d') === want && [...sec.querySelectorAll('[data-ghost]')].every((g) => !(parseFloat(g.style.opacity) > 0)),
    alpha: fx.stageNow?.().alpha ?? 0,
    covered,
  };
};
for (const [vpName, vp, mode] of [['komputer', DESKTOP, 'gl'], ['komputer', DESKTOP, 'frames'], ['komputer 1280', { viewport: { width: 1280, height: 800 } }, 'gl'], ['tablet 1024', { viewport: { width: 1024, height: 768 }, hasTouch: true }, 'gl'], ['telefon', PHONE, 'gl']]) {
  test(`${vpName}, ${mode}: Techniki – każda z 7 technik stoi w pełni widoczna, model jej nie zasłania; EIS ≥ 1,5× dłużej, OCP nie krócej niż inne; najazd na AD5941 przed przypięciem`, async () => {
    const ctx = await browser.newContext(vp);
    await ctx.addInitScript((m) => { try { localStorage.setItem('stage', m); } catch {} }, mode);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/', { waitUntil: 'load' });
    await settleStage(page);
    await page.evaluate(() => document.querySelector('#tech').scrollIntoView());
    await settleStage(page);
    const { tl, wide, vh } = await page.evaluate(() => ({ tl: JSON.parse(JSON.stringify(document.querySelector('#tech').techTimeline)), wide: innerWidth >= 1200, vh: innerHeight }));
    const len = ([a, b]) => b - a;
    const holds = tl.holds.map(len);
    const middle = holds.slice(1, -1);
    assert.equal(holds.length, 7);
    assert.ok(holds[0] >= 1.45 * Math.max(...middle), `EIS stoi ${holds[0].toFixed(0)} px, inne do ${Math.max(...middle).toFixed(0)} px`);
    assert.ok(holds[6] >= Math.max(...middle) - 1, `OCP stoi ${holds[6].toFixed(0)} px, inne do ${Math.max(...middle).toFixed(0)} px`);
    assert.ok(Math.min(...holds) >= 0.2 * vh, `za krótki odcinek: ${Math.min(...holds).toFixed(0)} px`);

    const bad = [];
    let camAtHold = null;
    for (let i = 0; i < 7; i++) {
      for (const f of [0.1, 0.5, 0.9]) {
        await page.evaluate((y) => scrollTo(0, y), Math.round(tl.holds[i][0] + f * holds[i]));
        await settleStage(page);
        const r = await page.evaluate(techProbe);
        const where = `technika ${i + 1}, ${Math.round(f * 100)} % odcinka`;
        if (r.sel !== i) bad.push(`${where}: wybrana zakładka ${r.sel + 1}`);
        if (!r.visible || r.opacity < 0.999 || (wide && r.scopeVis < 0.999)) bad.push(`${where}: ekran nie w pełni widoczny (opacity ${r.opacity}, --scope-vis ${r.scopeVis})`);
        if (!r.inView) bad.push(`${where}: wykres poza oknem albo pod paskiem`);
        if (!r.still) bad.push(`${where}: przebieg w trakcie przejścia`);
        if (r.covered || (wide && r.alpha > 0.01)) bad.push(`${where}: model zasłania wykres (alpha ${r.alpha.toFixed(2)})`);
      }
      if (i === 0 && wide) camAtHold = await page.evaluate(() => document.querySelector('[data-stage-fx]').stageNow().t);
    }
    if (wide) {
      // tuż przed przypięciem kamera już stoi na AD5941 (to samo ujęcie co pod ekranem EIS), a ekranu jeszcze nie ma
      await page.evaluate((y) => scrollTo(0, y), Math.round(tl.s0 - 0.1 * vh));
      await settleStage(page);
      const pre = await page.evaluate(() => ({ t: document.querySelector('[data-stage-fx]').stageNow().t, vis: parseFloat(document.querySelector('#tech').style.getPropertyValue('--scope-vis')) || 0 }));
      assert.ok(Number.isInteger(camAtHold), `kamera pod ekranem EIS w ruchu: t = ${camAtHold}`);
      assert.equal(pre.t, camAtHold, `0,1 okna przed przypięciem kamera jeszcze jedzie: t = ${pre.t}`);
      assert.equal(pre.vis, 0, 'ekran oscyloskopu zapala się przed przypięciem');
    }
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(bad, []);
  });
}

// ── sygnał z DE-9: w hero podpis obok linii, w Cenie sama linia do krawędzi „Wypróbuj demo” ──
/** Linia sygnału k (0: hero, 1: Cena): punkty ścieżki, podpis (jeśli jest), przyciski w Cenie, kolor tła. */
const sigProbe = (k) => {
  const g = document.querySelectorAll('.ov-sig')[k];
  const t = g.querySelector('.ov-cap');
  const r = t ? t.getBoundingClientRect() : { left: 0, top: 0, right: 0, bottom: 0 };
  const pts = [...g.querySelector('.ov-path').getAttribute('d').matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  const btns = [...document.querySelectorAll('#price .cta-final a')].map((a) => {
    const b = a.getBoundingClientRect();
    return { l: b.left, t: b.top, r: b.right, b: b.bottom, end: a.hasAttribute('data-signal-end') };
  });
  return { on: +g.style.opacity, hasCap: !!t, capOn: t ? +t.style.opacity : 0, cap: { l: r.left, t: r.top, r: r.right, b: r.bottom }, pts, btns, bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() };
};
/** Piksele prostokąta z ekranu (RGBA), bez nakładki z linią i podpisem. */
async function pixelsUnderOverlay(page, clip) {
  await page.evaluate(() => (document.querySelector('.stage-overlay').style.visibility = 'hidden'));
  await page.waitForTimeout(80);
  const png = await page.screenshot({ clip });
  await page.evaluate(() => (document.querySelector('.stage-overlay').style.visibility = ''));
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = new OffscreenCanvas(img.width, img.height);
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    return [...x.getImageData(0, 0, img.width, img.height).data];
  }, png.toString('base64'));
}
/** Podpis stoi obok ostatniego pionowego odcinka (4–12 px od linii, w jego zakresie), daleko od złącza, na samym tle. */
async function checkSigCap(page, k, where, bad) {
  const s = await page.evaluate(sigProbe, k);
  const { cap, pts } = s;
  const seg = pts.slice(1).map((p, i) => [pts[i], p]).filter(([a, b]) => Math.abs(a[0] - b[0]) < 0.5 && Math.abs(a[1] - b[1]) >= 72).pop();
  if (!seg) return bad.push(`${where}: linia bez pionowego odcinka (${JSON.stringify(pts)})`);
  const x = seg[0][0], [y0, y1] = [Math.min(seg[0][1], seg[1][1]), Math.max(seg[0][1], seg[1][1])];
  const gap = cap.l >= x ? cap.l - x : x - cap.r;
  if (gap < 4 || gap > 12) bad.push(`${where}: podpis ${gap.toFixed(1)} px od linii`);
  if (cap.t < y0 || cap.b > y1) bad.push(`${where}: podpis (${cap.t.toFixed(0)}–${cap.b.toFixed(0)}) poza odcinkiem linii (${y0.toFixed(0)}–${y1.toFixed(0)})`);
  const [sx, sy] = pts[0];
  const dist = Math.hypot(Math.max(cap.l - sx, 0, sx - cap.r), Math.max(cap.t - sy, 0, sy - cap.b));
  if (dist < 40) bad.push(`${where}: podpis ${dist.toFixed(0)} px od złącza`);
  const clip = { x: Math.floor(cap.l) - 2, y: Math.floor(cap.t) - 2, width: Math.ceil(cap.r - cap.l) + 4, height: Math.ceil(cap.b - cap.t) + 4 };
  const px = await pixelsUnderOverlay(page, clip);
  const bg = s.bg.match(/[\da-f]{2}/gi).map((h) => parseInt(h, 16));
  let off = 0, worst = 0;
  for (let i = 0; i < px.length; i += 4) {
    const d = Math.max(...[0, 1, 2].map((c) => Math.abs(px[i + c] - bg[c])));
    worst = Math.max(worst, d);
    if (d > 12) off++;
  }
  if (off) bad.push(`${where}: pod podpisem nie samo tło (${off} pikseli innych niż ${s.bg}, różnica do ${worst})`);
}
for (const [vpName, vp, mode] of [['komputer', DESKTOP, 'gl'], ['komputer', DESKTOP, 'frames'], ['komputer 1280', { viewport: { width: 1280, height: 800 } }, 'gl'], ['tablet 1024', { viewport: { width: 1024, height: 768 }, hasTouch: true }, 'gl'], ['telefon', PHONE, 'gl'], ['telefon', PHONE, 'frames']]) {
  test(`${vpName}, ${mode}: sygnał z DE-9 – w hero podpis „sygnał → WE” na pustym tle obok linii, nie na złączu; w Cenie sama linia, bez podpisu, kończy się na krawędzi „Wypróbuj demo” i nie przechodzi pod przyciskami`, async () => {
    const ctx = await browser.newContext(vp);
    await ctx.addInitScript((m) => { try { localStorage.setItem('stage', m); } catch {} }, mode);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/', { waitUntil: 'load' });
    await settleStage(page);
    const wide = await page.evaluate(() => innerWidth >= 1200);
    const bad = [];
    const ready = (k) => page.waitForFunction((k) => {
      const g = document.querySelectorAll('.ov-sig')[k];
      const t = g.querySelector('.ov-cap');
      const o = t ? t.style.opacity : ''; // puste = w pełni widoczny
      return +g.style.opacity === 1 && (o === '' || +o === 1);
    }, k, { timeout: 5000 }).then(() => true, () => false);

    // hero: na komputerze pierwszy ekran, na telefonie i tablecie rycina w 45 % wysokości okna
    if (!wide) await page.evaluate(() => scrollTo(0, document.querySelector('[data-signal-to]').getBoundingClientRect().top + scrollY - 0.45 * innerHeight));
    await settleStage(page);
    if (await ready(0)) await checkSigCap(page, 0, 'hero', bad);
    else bad.push('hero: linia sygnału z podpisem się nie pokazała');

    if (wide) {
      await page.evaluate(() => { const r = document.getElementById('price').getBoundingClientRect(); scrollTo(0, r.top + scrollY + r.height / 2 - innerHeight / 2); });
      await settleStage(page);
      if (await ready(1)) {
        const { pts, btns, hasCap } = await page.evaluate(sigProbe, 1);
        if (hasCap) bad.push('Cena: przy linii jest podpis, a ma być sama linia');
        const end = btns.find((b) => b.end);
        const [ex, ey] = pts.at(-1);
        if (Math.abs(ex - end.r) > 1.5 || Math.abs(ey - (end.t + end.b) / 2) > 1) bad.push(`Cena: linia kończy się w (${ex}, ${ey}), a prawa krawędź „Wypróbuj demo” w połowie wysokości to (${end.r.toFixed(1)}, ${((end.t + end.b) / 2).toFixed(1)})`);
        for (let i = 1; i < pts.length; i++) {
          const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
          const [l, r, t, b] = [Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1), Math.max(y0, y1)];
          for (const n of btns) {
            const across = l < n.r - 2 && r > n.l + 2;
            if (across && t < n.b - 2 && b > n.t + 2) bad.push(`Cena: odcinek ${i} przechodzi przez przycisk`);
            if (across && t === b && t >= n.b - 2 && t <= n.b + 16) bad.push(`Cena: odcinek ${i} biegnie pod przyciskiem`);
          }
        }
      } else bad.push('Cena: linia sygnału się nie pokazała');
    }
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(bad, []);
  });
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
for (const [lang, path] of Object.entries(ALL)) {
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
test('Specyfikacja: „0,1 Hz – 200 kHz” w jednej linii, siatka liczb bez dziur (360–1920 px, PL i EN)', async () => {
  const bad = [];
  for (const [lang, path] of Object.entries(PAGES)) {
    for (const w of [360, 390, 820, 1024, 1200, 1280, 1440, 1920]) {
      const { ctx, page } = await open({ viewport: { width: w, height: 900 } }, path);
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(() => {
        const n = document.querySelector('.numbers');
        const g = n.getBoundingClientRect();
        const dd = n.querySelector('dd');
        const cs = getComputedStyle(dd);
        const rows = {};
        for (const d of n.children) { const b = d.getBoundingClientRect(); (rows[Math.round(b.top)] ??= []).push(b.width); }
        return { text: dd.textContent, lines: dd.getBoundingClientRect().height / (parseFloat(cs.lineHeight) || 1.1 * parseFloat(cs.fontSize)), fill: Object.values(rows).map((ws) => ws.reduce((a, b) => a + b, 0) / g.width) };
      });
      if (!/200/.test(r.text)) bad.push(`${lang} ${w} px: pierwsze pole to nie zakres EIS („${r.text}”)`);
      if (r.lines > 1.2) bad.push(`${lang} ${w} px: „${r.text}” w ${r.lines.toFixed(1)} liniach`);
      r.fill.forEach((f, i) => { if (Math.abs(f - 1) > 0.01) bad.push(`${lang} ${w} px: wiersz ${i + 1} siatki wypełniony w ${(f * 100).toFixed(0)} %`); });
      await ctx.close();
    }
  }
  assert.deepEqual(bad, []);
});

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
for (const [lang, path] of Object.entries(ALL)) {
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

// ── poziomy pasek przewijania: z prawdziwym paskiem (Windows, Linux) nic nie wystaje za okno ──
// Z ukrytym paskiem 100vw = szerokość okna i taki błąd jest niewidoczny, dlatego ta wersja ma prawdziwy pasek.
// Mierzy scrollWidth: liczy wszystko, co wystaje, także pod zabezpieczeniem overflow-x: clip na html (tokens.css).
// Szerokości z każdego układu (do 860, do 1080, do 1200 px, szeroki) i typowe ekrany. Przewija całą stronę, bo
// Techniki i scena przesuwają elementy przy przewijaniu. Przy błędzie podaje element, z którego coś wystaje.
for (const [name, path] of [...Object.entries(ALL), ['404', '/404.html']]) {
  test(`${name}: prawdziwy pasek przewijania, 800–2560 px – strona nie wystaje w bok`, async () => {
    const br = await realScrollbars();
    const bad = [];
    for (const width of [800, 1000, 1199, 1200, 1280, 1366, 1440, 1920, 2560]) {
      const ctx = await br.newContext({ viewport: { width, height: 900 } });
      await ctx.addInitScript(() => { try { localStorage.setItem('stage', 'frames'); } catch {} });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + path, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(async () => {
        const de = document.documentElement, over = () => de.scrollWidth - de.clientWidth;
        const name = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${[...e.classList].map((c) => '.' + c).join('')}`;
        // Każde źródło osobno: dziecko jest winne, gdy przy pozostałych przyciętych (overflow: clip) wystaje więcej
        // niż przy wszystkich przyciętych; wtedy szuka głębiej. Na końcu: element (z jego ::before/::after)
        // i dzieci, które same sięgają za okno.
        const clipped = (els) => {
          const old = els.map((e) => e.getAttribute('style'));
          for (const e of els) e.style.setProperty('overflow', 'clip', 'important');
          const o = over();
          els.forEach((e, i) => (old[i] === null ? e.removeAttribute('style') : e.setAttribute('style', old[i])));
          return o;
        };
        const culprit = (el = document.body) => {
          const kids = [...el.children].filter((c) => getComputedStyle(c).position !== 'fixed');
          const floor = clipped(kids);
          const guilty = kids.filter((c) => clipped(kids.filter((k) => k !== c)) > floor);
          if (guilty.length) return guilty.map((c) => culprit(c)).join(', ');
          const wide = kids.filter((c) => c.getBoundingClientRect().right > de.clientWidth + 0.5).map(name);
          return [name(el), ...wide].join(' > ');
        };
        let worst = 0, at = 0, who = '';
        for (let y = 0; y <= de.scrollHeight; y += innerHeight) {
          scrollTo(0, y);
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
          if (over() > worst) { worst = over(); at = Math.round(scrollY); who = culprit(); }
        }
        return { bar: innerWidth - de.clientWidth, tall: de.scrollHeight > de.clientHeight, worst, at, who };
      });
      await ctx.close();
      if (errors.length) bad.push(`${width}: błędy strony: ${errors.join('; ')}`);
      if (r.tall && r.bar < 1) bad.push(`${width}: przeglądarka nie pokazuje paska przewijania, więc test niczego nie sprawdza`);
      if (r.worst > 0) bad.push(`${width}: strona wystaje w bok o ${r.worst} px (y = ${r.at}): ${r.who}`);
    }
    assert.deepEqual(bad, []);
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

// ── statystyki GoatCountera ──
// Produkcję udaje page.route: https://potentiostat.wavecross.eu serwuje dist/, a GoatCounter
// i aplikacja to zaślepki. Każde zapytanie do GoatCountera ląduje w `hits` jako parametry
// (p – ścieżka albo nazwa zdarzenia, e – zdarzenie, r – źródło wejścia, q – parametry adresu).
const PROD = 'https://potentiostat.wavecross.eu';
const APP_ORIGIN = 'https://app.potentiostat.wavecross.eu';
async function prodContext(opts = DESKTOP, { blockScript = false, blockBeacon = false, appDelay = 0 } = {}) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(() => { try { localStorage.setItem('stage', 'static'); } catch {} });
  const hits = [], app = [], scripts = [];
  await ctx.route(`${PROD}/**`, (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname);
    if (p.endsWith('/')) p += 'index.html';
    if (p === '/js/count.js') { scripts.push(p); if (blockScript) return route.abort('blockedbyclient'); }
    const f = normalize(join(DIST, p));
    if (!f.startsWith(DIST) || !existsSync(f) || statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: TYPES[extname(f)] ?? 'application/octet-stream', body: readFileSync(f) });
  });
  await ctx.route('https://potentiostat.goatcounter.com/**', (route) => {
    if (blockBeacon) return route.abort('blockedbyclient');
    hits.push(Object.fromEntries(new URL(route.request().url()).searchParams));
    return route.fulfill({ status: 200, contentType: 'image/gif', body: '' });
  });
  await ctx.route('https://forum.example/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><a id="go" href="${PROD}/en/?utm_source=newsletter&utm_campaign=zima">AD5941</a>` }));
  await ctx.route(`${APP_ORIGIN}/**`, async (route) => {
    app.push(route.request().url());
    if (appDelay) await new Promise((r) => setTimeout(r, appDelay));
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>app</title>' });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, hits, app, scripts, errors };
}
const until = async (cond, ms = 4000) => { const t0 = Date.now(); while (!cond() && Date.now() - t0 < ms) await new Promise((r) => setTimeout(r, 50)); return cond(); };

test('statystyki: poza produkcyjną domeną (serwer testowy) count.js się nie ładuje i nic nie idzie do GoatCountera', async () => {
  const ctx = await browser.newContext(DESKTOP);
  const page = await ctx.newPage();
  const reqs = [];
  page.on('request', (r) => reqs.push(r.url()));
  await page.goto(base + '/', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const gc = await page.evaluate(() => ({ script: !!document.querySelector('script[data-goatcounter]'), api: typeof window.goatcounter }));
  await ctx.close();
  assert.deepEqual(reqs.filter((u) => /count\.js|goatcounter/.test(u)), []);
  assert.deepEqual(gc, { script: false, api: 'undefined' });
});

test('statystyki na produkcji: jedno wejście, ze źródłem wejścia i parametrami utm', async () => {
  const { ctx, page, hits, scripts, errors } = await prodContext();
  await page.goto('https://forum.example/watek', { waitUntil: 'load' });
  await page.click('#go');
  await page.waitForURL(`${PROD}/en/?utm_source=newsletter&utm_campaign=zima`);
  assert.ok(await until(() => hits.length > 0), 'brak wejścia w statystykach');
  await page.waitForTimeout(800);
  const async = await page.evaluate(() => document.querySelector('script[data-goatcounter]')?.async);
  await page.goto(PROD + '/', { waitUntil: 'load' });
  assert.ok(await until(() => hits.length > 1), 'brak drugiego wejścia');
  await page.waitForTimeout(500);
  await ctx.close();
  assert.equal(scripts.length, 2, 'count.js z naszego serwera, raz na wejście');
  assert.equal(async, true);
  assert.equal(hits.length, 2, `wejścia: ${JSON.stringify(hits)}`);
  assert.equal(hits[0].p, '/en/', 'ścieżka bez parametrów (adres kanoniczny)');
  assert.equal(hits[0].q, '?utm_source=newsletter&utm_campaign=zima', 'parametry utm');
  assert.equal(hits[0].r, 'https://forum.example/', 'źródło wejścia');
  assert.equal(hits[0].e, undefined, 'wejście to nie zdarzenie');
  assert.equal(hits[1].p, '/');
  assert.deepEqual(errors, []);
});

test('statystyki: wejścia, które od razu przechodzą do aplikacji (?demo, #licenses), nie są liczone', async () => {
  // Aplikacja odpowiada z opóźnieniem jak w sieci. Chromium po location.replace w <head> i tak nie
  // dochodzi do końca strony; inne przeglądarki mogą, dlatego jest też znacznik data-to-app
  // (warunek sprawdza tests/stats.test.mjs).
  const { ctx, page, hits, app, scripts } = await prodContext(DESKTOP, { appDelay: 1500 });
  for (const [from, to] of [['/?demo&utm_source=x', '/?demo&utm_source=x'], ['/en/?demo', '/?demo'], ['/#licenses', '/#licenses']]) {
    await page.goto(PROD + from);
    await page.waitForURL(APP_ORIGIN + to);
  }
  await page.waitForTimeout(1200);
  await ctx.close();
  assert.equal(app.length, 3, 'trzy przejścia do aplikacji');
  assert.deepEqual(hits, [], `policzone: ${JSON.stringify(hits)}`);
  assert.deepEqual(scripts, [], 'count.js nie powinien się nawet ładować');
});

// [selektor, nazwa zdarzenia, gdzie: k – komputer, t – telefon]
const STATS_CTAS = [
  ['.hero .cta .btn', 'demo-hero', 'kt'],
  ['[data-nav-cta]', 'demo-nav', 'k'],
  ['#compare .cta .btn', 'demo-porownanie', 'kt'],
  ['#price .cta-final .btn-primary', 'demo-cena', 'kt'],
  ['#price .cta-final .btn-secondary', 'lista-cena', 'kt'],
  ['.scene-list', 'lista-karta', 'k'],
  ['.tools .nav-link[href^="https://app."]', 'aplikacja', 'k'],
  ['.colophon a[href^="https://app."]', 'aplikacja', 'kt'],
  ['[data-sticky-cta] .btn', 'demo-pasek', 't'],
  ['.menu-cta', 'demo-nav', 't'],
  ['.menu-app', 'aplikacja', 't'],
];
for (const phone of [false, true]) {
  test(`statystyki, ${phone ? 'telefon' : 'komputer'}: każdy przycisk wysyła swoje zdarzenie w chwili kliknięcia i nie wstrzymuje przejścia pod link`, async () => {
    const { ctx, page, hits, errors } = await prodContext(phone ? PHONE : DESKTOP);
    await page.goto(PROD + '/', { waitUntil: 'load' });
    assert.ok(await until(() => hits.length === 1), 'brak wejścia');
    await page.waitForFunction(() => document.querySelector('[data-goatcounter-bound]'));
    await page.evaluate(() => {
      const send = navigator.sendBeacon.bind(navigator);
      window.__beacons = 0;
      navigator.sendBeacon = (u, d) => { window.__beacons++; return send(u, d); };
      // po obsłudze kliknięcia przez count.js (jego słuchacz siedzi na samym linku):
      // zapisz, czy coś wstrzymało przejście i czy zapytanie już wyszło, potem zostań na stronie
      addEventListener('click', (e) => { window.__click = { prevented: e.defaultPrevented, beacons: window.__beacons }; e.preventDefault(); });
    });
    for (const [sel, name] of STATS_CTAS.filter((c) => c[2].includes(phone ? 't' : 'k'))) {
      const before = { hits: hits.length, beacons: await page.evaluate(() => window.__beacons) };
      const r = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return window.__click;
      }, sel);
      assert.ok(r, `${sel}: brak elementu`);
      assert.equal(r.prevented, false, `${name}: pomiar wstrzymał przejście pod link`);
      assert.equal(r.beacons, before.beacons + 1, `${name}: zapytanie nie wyszło w chwili kliknięcia`);
      assert.ok(await until(() => hits.length > before.hits), `${name}: GoatCounter nie dostał zdarzenia`);
      const h = hits[hits.length - 1];
      assert.equal(h.p, name, sel);
      assert.equal(h.e, 'true', `${name}: to ma być zdarzenie`);
      assert.match(h.t, / · PL$/, `${name}: tytuł zdarzenia`);
    }
    await ctx.close();
    assert.deepEqual(errors, []);
  });
}

test('statystyki: kliknięcie „Wypróbuj demo” od razu przechodzi do aplikacji, a zdarzenie i tak dochodzi', async () => {
  const { ctx, page, hits, app } = await prodContext();
  await page.goto(PROD + '/', { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('.hero .cta .btn[data-goatcounter-bound]'));
  const t0 = Date.now();
  await Promise.all([page.waitForURL(`${APP_ORIGIN}/?demo`), page.click('.hero .cta .btn')]);
  const ms = Date.now() - t0;
  assert.ok(await until(() => hits.some((h) => h.p === 'demo-hero')), 'brak zdarzenia demo-hero');
  await ctx.close();
  assert.equal(app.length, 1);
  assert.ok(ms < 1500, `przejście trwało ${ms} ms`);
});

for (const [what, opts] of [['zablokowany count.js', { blockScript: true }], ['zablokowane zapytania do GoatCountera', { blockBeacon: true }]]) {
  test(`statystyki, adblock (${what}): strona działa bez błędów, przyciski przechodzą pod link`, async () => {
    const { ctx, page, app, errors } = await prodContext(DESKTOP, opts);
    await page.goto(PROD + '/', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await Promise.all([page.waitForURL(`${APP_ORIGIN}/?demo`), page.click('.hero .cta .btn')]);
    await ctx.close();
    assert.equal(app.length, 1);
    assert.deepEqual(errors, []);
  });
}

test('statystyki: #toggle-goatcounter wyłącza liczenie własnych wejść w tej przeglądarce (README)', async () => {
  const { ctx, page, hits } = await prodContext();
  const dialogs = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); d.accept(); });
  await page.goto(PROD + '/#toggle-goatcounter', { waitUntil: 'load' });
  assert.ok(await until(() => dialogs.length > 0), 'brak komunikatu GoatCountera');
  await page.goto(PROD + '/en/', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  await ctx.close();
  assert.match(dialogs[0], /DISABLED/);
  assert.deepEqual(hits, [], `policzone mimo wyłączenia: ${JSON.stringify(hits)}`);
});

// ── tryb sceny: komputer z kartą graficzną → WebGL, ekran dotykowy (telefon, tablet) → klatki bez modelu ──
// Na CI nie ma karty graficznej, więc strona sama wybrałaby klatki wszędzie i test niczego by nie sprawdził.
// Dlatego podstawia nazwę GPU oraz 8 rdzeni i 8 GB: sprawdza regułę dla ekranu dotykowego, nie sprzęt maszyny.
const fakeGpu = () => {
  const UNMASKED_RENDERER = 0x9246;
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const get = C.prototype.getParameter;
    C.prototype.getParameter = function (p) { return p === UNMASKED_RENDERER ? 'ANGLE (Test GPU)' : get.call(this, p); };
  }
  Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 8 });
};
for (const [name, vp, gl] of [
  ['komputer', DESKTOP, true],
  ['telefon', PHONE, false],
  ['tablet 1024', { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }, false],
]) {
  test(`${name}, automat: ${gl ? 'WebGL, model GLB się pobiera' : 'klatki zamiast WebGL, model GLB się nie pobiera'}`, async () => {
    const ctx = await browser.newContext(vp);
    await ctx.addInitScript(fakeGpu);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const glb = [];
    page.on('request', (r) => { if (new URL(r.url()).pathname === '/models/board.glb') glb.push(r.url()); });
    await page.goto(base + '/', { waitUntil: 'load' });
    await settleStage(page);
    const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.equal(coarse, !gl, `(pointer: coarse) = ${coarse}`);
    assert.equal(glb.length > 0, gl, gl ? 'komputer nie pobrał modelu, czyli nie przeszedł na WebGL' : 'urządzenie dotykowe pobrało model GLB');
  });
}

// ── budżety plików ──
test('JS bez three.js ≤ 120 KB gzip, model GLB ≤ 2 MB, klatki ≤ 1 MB', () => {
  const dir = join(DIST, '_astro');
  let js = 0;
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const src = readFileSync(join(dir, f));
    if (/WebGLRenderer|three\.module/.test(src.toString('latin1').slice(0, 400000)) && f.startsWith('stage-gl')) continue;
    js += gzipSync(src).length;
  }
  js += gzipSync(readFileSync(join(DIST, 'js/count.js'))).length; // statystyki (tylko na produkcji)
  assert.ok(js <= 120 * 1024, `JS ${(js / 1024).toFixed(1)} KB gzip`);
  const glb = statSync(join(DIST, 'models/board.glb')).size;
  assert.ok(glb <= 2 * 1024 * 1024, `GLB ${(glb / 1024).toFixed(0)} KB`);
  const frames = readdirSync(join(DIST, 'frames')).reduce((s, f) => s + statSync(join(DIST, 'frames', f)).size, 0);
  assert.ok(frames <= 1024 * 1024, `klatki ${(frames / 1024).toFixed(0)} KB`);
});

// ── artykuł o EIS: wykres z suwakami ──
const labState = (page) => page.evaluate(() => {
  const svg = [...document.querySelectorAll('.lab-nyq svg')].find((e) => e.checkVisibility());
  const pts = svg.querySelector('.nyq-trace').getAttribute('points').split(' ').map((p) => p.split(',').map(Number));
  const [axX, axY] = [svg.querySelectorAll('.nyq-axis line')[1], svg.querySelectorAll('.nyq-axis line')[0]].map((l) => ['x1', 'y1', 'x2', 'y2'].map((a) => Number(l.getAttribute(a))));
  const k = (axX[2] - axX[0]) / 20; // px na kΩ
  const bode = document.querySelector('[data-bode]');
  return {
    re: pts.map((p) => (p[0] - axX[0]) / k), im: pts.map((p) => (axX[1] - p[1]) / k),
    top: (axX[1] - axY[1]) / k,
    mag: bode.querySelector('[data-mag]').getAttribute('points').split(' ').map((p) => Number(p.split(',')[1])),
    text: Object.fromEntries([...document.querySelectorAll('[data-ro], [data-val]')].map((e) => [e.dataset.ro ?? `val-${e.dataset.val}`, e.textContent.replace(/\u202f/g, ' ')])),
    alt: svg.getAttribute('aria-label').replace(/\u202f/g, ' '),
  };
});
const setLab = (page, v) => page.evaluate(async (v) => {
  for (const [k, x] of Object.entries(v)) {
    const el = document.getElementById(`lab-${k}`);
    el.value = x;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}, v);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} zamiast ${b}`);

for (const [name, vp] of [['komputer', DESKTOP], ['telefon', PHONE]]) {
  test(`artykuł, ${name}: suwaki zmieniają półokrąg i ogon tak, jak mówi tekst`, async () => {
    const { ctx, page, errors } = await open(vp, ARTICLES['artykuł pl']);
    const top = (s) => Math.max(...s.im);
    const a = await labState(page);
    near(a.re[0], 0.1, 0.05, 'początek półokręgu'); near(a.re.at(-1), 10.1, 0.05, 'koniec półokręgu'); near(top(a), 5, 0.05, 'szczyt');
    assert.equal(a.text.peak, '159 Hz');
    await setLab(page, { rs: 2000 });
    const rs = await labState(page);
    near(rs.re.at(-1), 12, 0.05, 'R_s przesuwa w prawo'); near(top(rs), 5, 0.05, 'R_s nie zmienia kształtu');
    await setLab(page, { rs: 100, rct: 5000 });
    const rct = await labState(page);
    near(top(rct), 2.5, 0.05, 'średnica = R_ct'); assert.equal(rct.text.peak, '318 Hz');
    await setLab(page, { rct: 10000, q: -6 });
    const c = await labState(page);
    near(top(c), 5, 0.05, 'C_dl nie zmienia półokręgu'); assert.equal(c.text['val-q'], '1,00 µF'); assert.notDeepEqual(c.mag, a.mag);
    await setLab(page, { q: -7, alpha: 0.8 });
    const cpe = await labState(page);
    // łuk CPE: wysokość = (R_ct/2)·tan(α·π/4)
    near(top(cpe), 5 * Math.tan((0.8 * Math.PI) / 4), 0.05, 'spłaszczenie'); assert.equal(cpe.text['val-q'], '100 nS·s^α');
    await setLab(page, { alpha: 1, rct: 5000, sigma: 3000 });
    const w = await labState(page);
    const n = w.re.length - 1;
    near((w.im[n] - w.im[n - 8]) / (w.re[n] - w.re[n - 8]), 1, 0.05, 'ogon pod 45°');
    assert.match(w.alt, /^Wykres Nyquista\. Półokrąg od 100 Ω do 5,10 kΩ/);
    await ctx.close();
    assert.deepEqual(errors, []);
  });
}

test('artykuł: krzywe mieszczą się na wykresach przy każdym skrajnym ustawieniu suwaków', async () => {
  const { ctx, page, errors } = await open(DESKTOP, ARTICLES['artykuł pl']);
  const bad = [];
  for (let m = 0; m < 32; m++) {
    const v = await page.evaluate((m) => Object.fromEntries(['rs', 'rct', 'q', 'alpha', 'sigma'].map((k, i) => { const e = document.getElementById(`lab-${k}`); return [k, m & (1 << i) ? e.max : e.min]; })), m);
    await setLab(page, v);
    const s = await labState(page);
    if (Math.max(...s.re) > 20 || Math.max(...s.im) > s.top || Math.min(...s.im) < -0.01 || Math.min(...s.mag) < 18 || Math.max(...s.mag) > 144.1) bad.push(JSON.stringify(v));
  }
  await ctx.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(bad, []);
});

test('artykuł: suwaki z klawiatury i dotykiem, przyciski gotowych ustawień', async () => {
  const pc = await open(DESKTOP, ARTICLES['artykuł en']);
  await pc.page.focus('#lab-rct');
  await pc.page.keyboard.press('Home');
  await pc.page.waitForFunction(() => document.querySelector('[data-val="rct"]').textContent === '1.00\u202fkΩ');
  assert.equal(await pc.page.getAttribute('#lab-rct', 'aria-valuetext'), '1.00\u202fkΩ');
  await pc.page.keyboard.press('ArrowRight');
  await pc.page.waitForFunction(() => document.querySelector('[data-val="rct"]').textContent === '1.20\u202fkΩ');
  await pc.ctx.close();
  assert.deepEqual(pc.errors, []);

  const tel = await open(PHONE, ARTICLES['artykuł pl']);
  await tel.page.locator('#lab-sigma').scrollIntoViewIfNeeded();
  const box = await tel.page.locator('#lab-sigma').boundingBox();
  assert.ok(box.height >= 40, `suwak ma ${box.height} px wysokości`);
  await tel.page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await tel.page.waitForFunction(() => Math.abs(document.getElementById('lab-sigma').valueAsNumber - 1750) <= 200);
  await tel.page.locator('[data-preset]').first().tap();
  await tel.page.waitForFunction(() => document.getElementById('lab-sigma').value === '0' && document.querySelector('[data-preset]').getAttribute('aria-pressed') === 'true');
  // telefon: wykres i wszystkie suwaki mieszczą się razem na ekranie
  const h = await tel.page.evaluate(() => document.querySelector('.lab-sliders').getBoundingClientRect().bottom - document.querySelector('.lab-nyq').getBoundingClientRect().top);
  assert.ok(h <= 844 - 56, `wykres z suwakami: ${Math.round(h)} px`);
  await tel.ctx.close();
  assert.deepEqual(tel.errors, []);
});

test('artykuł bez JS: statyczne wykresy i cała treść widoczne, suwaki ukryte', async () => {
  const { ctx, page } = await open(PHONE, ARTICLES['artykuł pl'], { javaScriptEnabled: false });
  const vis = (sel) => page.locator(sel).first().isVisible();
  assert.ok(await vis('.lab .nyq-compact .nyq-trace'));
  assert.ok(await vis('[data-bode]'));
  assert.ok(await vis('.lab-nojs'));
  assert.ok(await vis('#demo .btn'));
  assert.equal(await vis('.lab-panel'), false);
  assert.equal(await vis('.needs-js'), false);
  await ctx.close();
});

test('artykuł: bez three.js i modelu, CLS < 0,02, jeden przycisk w kolorze akcentu', async () => {
  const ctx = await browser.newContext(PHONE);
  const page = await ctx.newPage();
  const reqs = [];
  page.on('request', (r) => reqs.push(new URL(r.url()).pathname));
  await page.goto(base + ARTICLES['artykuł pl'], { waitUntil: 'networkidle' });
  const cls = await page.evaluate(() => new Promise((r) => { let s = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) s += e.value; }).observe({ type: 'layout-shift', buffered: true }); setTimeout(() => r(s), 300); }));
  const buttons = await page.locator('.btn-primary').count();
  await ctx.close();
  assert.deepEqual(reqs.filter((p) => /stage|\.glb|\/frames\//.test(p)), []);
  assert.ok(cls < 0.02, `CLS ${cls}`);
  assert.equal(buttons, 1);
});
