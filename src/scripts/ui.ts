// Drobne zachowania interfejsu (wszystkie tylko wzmacniają stronę – bez JS
// treść jest kompletna, a menu na telefonie działa jako zwykły popover):
//  • nagłówek: przezroczysty nad hero, po przewinięciu tło i linia, 64 → 56 px,
//  • kreska bieżącej sekcji w nawigacji (scroll-spy) przesuwa się też przy najechaniu,
//  • przycisk „Wypróbuj demo” w nawigacji (≥ 1200 px) i dolny pasek z ceną (< 1200 px)
//    pojawiają się dopiero, gdy z ekranu zniknie przycisk z hero; na ekranie jest
//    zawsze najwyżej jeden przycisk główny,
//  • menu na telefonie: blokada tła, zamknięcie po wyborze pozycji,
//  • wejście nagłówków sekcji „skanem” (clip-path, 300 ms),
//  • „multimetr”: wartości w sekcji Specyfikacja ustalają się w ≤ 360 ms,
//  • zbliżenie zrzutów aplikacji w trakcie przewijania.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function initUi() {
  const root = document.documentElement;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  masthead();
  ctas();
  navSpy();
  menu();
  faqLinks();
  if (!motion) return;
  root.classList.add('ui-motion');
  scanIn();
  meter();
  shotZoom();
}

function masthead() {
  const head = document.querySelector<HTMLElement>('[data-masthead]');
  if (!head) return;
  let raf = 0;
  const run = () => { raf = 0; head.classList.toggle('is-scrolled', scrollY > 8); };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true });
  run();
}

function ctas() {
  const head = document.querySelector<HTMLElement>('[data-masthead]');
  const navCta = head?.querySelector<HTMLElement>('[data-nav-cta]');
  const bar = document.querySelector<HTMLElement>('[data-sticky-cta]');
  const hero = document.querySelector<HTMLElement>('.hero');
  const price = document.getElementById('price');
  if (!hero || (!navCta && !bar)) return;
  // przesunięcie narzędzi w nagłówku o szerokość przycisku (transformacja, bez zmiany układu)
  const fit = () => { if (navCta && head) head.style.setProperty('--cta-shift', `${navCta.offsetWidth + 12}px`); };
  fit();
  document.fonts?.ready.then(fit);
  addEventListener('resize', fit);

  const buttons = new Set<Element>(); // główne przyciski w treści na ekranie (z zapasem 120 px u dołu)
  const ends = new Set<Element>(); // sekcja Cena i stopka
  let heroGone = false;
  const update = () => {
    const pastPrice = !!price && price.getBoundingClientRect().top < innerHeight;
    // nawigacja: gdy przycisk z hero zniknął i żaden inny główny przycisk nie jest widoczny
    head?.classList.toggle('cta-on', buttons.size === 0);
    // dolny pasek: dodatkowo po całym hero, a od sekcji Cena do końca strony już nie wraca
    const on = heroGone && buttons.size === 0 && ends.size === 0 && !pastPrice;
    if (bar) {
      bar.classList.toggle('is-on', on);
      bar.inert = !on;
    }
  };
  new IntersectionObserver(([e]) => { heroGone = !e.isIntersecting; update(); }, { rootMargin: '0px 0px -40% 0px' }).observe(hero);
  const watch = (set: Set<Element>, els: Element[]) => {
    const io = new IntersectionObserver((es) => {
      for (const e of es) e.isIntersecting ? set.add(e.target) : set.delete(e.target);
      update();
    }, { rootMargin: '0px 0px 120px 0px' }); // chowa się, zanim przycisk w treści wejdzie na ekran
    els.forEach((el) => io.observe(el));
  };
  watch(buttons, [...document.querySelectorAll('main .btn-primary')]);
  watch(ends, [price, document.querySelector('.colophon')].filter(Boolean) as Element[]);
}

function navSpy() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  const ind = nav?.querySelector<HTMLElement>('[data-nav-ind]');
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-nav] a[href^="#"]')];
  const menuLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-menu] a[href^="#"]')];
  const secs = links.map((a) => document.getElementById(a.hash.slice(1)));
  if (!nav || !ind || !links.length) return;
  let cur = -1, hover = -1, raf = 0;
  const place = (i: number) => {
    if (i < 0) { ind.classList.remove('is-on'); return; }
    const r = links[i].getBoundingClientRect();
    const n = nav.getBoundingClientRect();
    const inset = parseFloat(getComputedStyle(links[i]).paddingLeft) || 0;
    const first = !ind.classList.contains('is-on');
    // z ukrycia: kreska pojawia się na miejscu, bez przejazdu od lewej krawędzi
    if (first) ind.classList.add('no-anim');
    ind.style.setProperty('--x', `${(r.left - n.left + inset).toFixed(1)}px`);
    ind.style.setProperty('--s', ((r.width - 2 * inset) / 100).toFixed(4));
    if (first) { void ind.offsetWidth; ind.classList.remove('no-anim'); }
    ind.classList.add('is-on');
  };
  const show = () => place(hover >= 0 ? hover : cur);
  const run = () => {
    raf = 0;
    // bieżąca sekcja: ta, która przecina linię na 40 % wysokości okna
    const y = innerHeight * 0.4;
    let i = -1;
    secs.forEach((s, k) => {
      if (!s) return;
      const r = s.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) i = k;
    });
    if (i !== cur) {
      cur = i;
      [links, menuLinks].forEach((list) => list.forEach((a) => (a.hash === links[i]?.hash ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'))));
      show();
    }
  };
  links.forEach((a, k) => {
    a.addEventListener('pointerenter', () => { hover = k; show(); });
    a.addEventListener('focus', () => { hover = k; show(); });
    a.addEventListener('blur', () => { hover = -1; show(); });
  });
  nav.addEventListener('pointerleave', () => { hover = -1; show(); });
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true });
  addEventListener('resize', () => { ind.classList.add('no-anim'); show(); requestAnimationFrame(() => ind.classList.remove('no-anim')); });
  document.fonts?.ready.then(() => { ind.classList.add('no-anim'); show(); requestAnimationFrame(() => ind.classList.remove('no-anim')); });
  run();
}

function menu() {
  const head = document.querySelector<HTMLElement>('[data-masthead]');
  const pop = document.querySelector<HTMLElement>('[data-menu]');
  const btn = document.querySelector<HTMLButtonElement>('[data-menu-btn]');
  if (!head || !pop || !btn || !('showPopover' in pop)) return;
  const away = () => [document.querySelector('main'), document.querySelector('.colophon'), document.querySelector('[data-sticky-cta]'), document.querySelector('.skip')]
    .filter(Boolean) as HTMLElement[];
  const set = (open: boolean) => {
    head.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    // treść pod menu: niedostępna dla Tab i czytnika, dopóki menu jest otwarte
    for (const el of away()) {
      if (open) { if (!el.inert) { el.inert = true; el.dataset.menuInert = ''; } }
      else if ('menuInert' in el.dataset) { el.inert = false; delete el.dataset.menuInert; }
    }
    // dolny pasek wraca do własnego stanu (schowany = niedostępny)
    const bar = document.querySelector<HTMLElement>('[data-sticky-cta]');
    if (!open && bar) bar.inert = !bar.classList.contains('is-on');
  };
  btn.setAttribute('aria-expanded', 'false');
  pop.addEventListener('toggle', (e) => set((e as ToggleEvent).newState === 'open'));
  // wybór pozycji: menu się zamyka, strona przewija do sekcji
  pop.addEventListener('click', (e) => {
    const a = (e.target as Element).closest('a');
    if (a && a.getAttribute('href')?.startsWith('#')) pop.hidePopover();
  });
  // szerokie okno: menu znika razem z przyciskiem
  const wide = matchMedia('(min-width: 1200px)');
  wide.addEventListener('change', () => { if (wide.matches && pop.matches(':popover-open')) pop.hidePopover(); });
}

/** Link do pytania (np. „Jakie elektrody pasują?”) otwiera to pytanie. */
function faqLinks() {
  const open = (hash: string) => {
    const d = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
    if (d instanceof HTMLDetailsElement) d.open = true;
  };
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#faq-"]');
    if (a) open(a.hash);
  });
  open(location.hash);
}

function scanIn() {
  const els = [...document.querySelectorAll<HTMLElement>('main .sec h2, main .sec .kicker')];
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of els) {
    // już widoczne przy wczytaniu: bez animacji
    if (el.getBoundingClientRect().top < innerHeight) { el.classList.add('in'); continue; }
    el.classList.add('scan');
    io.observe(el);
  }
}

function meter() {
  const list = document.querySelector<HTMLElement>('[data-meter]');
  if (!list) return;
  const dds = [...list.querySelectorAll<HTMLElement>('[data-value]')];
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const t0 = performance.now(), DUR = 360;
    // Wartość końcowa zostaje w układzie (przezroczysta), więc pole od początku ma jej
    // szerokość. Nakładka stawia każdy znak dokładnie tam, gdzie stoi znak wyniku
    // (pozycje z Range), losowe cyfry są wyśrodkowane w miejscu cyfry końcowej –
    // jednostki, przecinki i sąsiednie cyfry nie drgają, a ostatnia klatka = wynik.
    const fields = dds.map((dd) => {
      const box = dd.getBoundingClientRect();
      const o = document.createElement('span');
      o.className = 'meter-fx';
      o.setAttribute('aria-hidden', 'true');
      const digits: { el: HTMLElement; d: string }[] = [];
      const range = document.createRange();
      const walk = document.createTreeWalker(dd, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode() as Text | null; t; t = walk.nextNode() as Text | null) {
        const color = getComputedStyle(t.parentElement!).color;
        for (let i = 0; i < t.data.length; i++) {
          const ch = t.data[i];
          if (/\s/.test(ch)) continue;
          range.setStart(t, i);
          range.setEnd(t, i + 1);
          const r = range.getBoundingClientRect();
          const el = document.createElement('span');
          el.textContent = ch;
          el.style.cssText = `left:${r.left - box.left}px;top:${r.top - box.top}px;width:${r.width}px;color:${color}`;
          o.appendChild(el);
          if (/\d/.test(ch)) digits.push({ el, d: ch });
        }
      }
      dd.classList.add('is-settling');
      dd.appendChild(o);
      return { dd, o, digits };
    });
    const tick = (now: number) => {
      const k = (now - t0) / DUR;
      for (const { digits } of fields) {
        // ostatnie cyfry „pływają”, pierwsze już stoją – jak ustalający się odczyt
        digits.forEach(({ el, d }, i) => {
          const settled = (i + 1) / digits.length <= k;
          el.textContent = settled ? d : String((Math.random() * 10) | 0);
          el.classList.toggle('is-random', !settled);
        });
      }
      if (k < 1) requestAnimationFrame(tick);
      else for (const { dd, o } of fields) { o.remove(); dd.classList.remove('is-settling'); }
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.6 });
  io.observe(list);
}

function shotZoom() {
  const figs = [...document.querySelectorAll<HTMLElement>('figure.shot[data-zoom]')].map((f) => {
    const z = JSON.parse(f.dataset.zoom!) as { x: number; y: number; w: number; h: number };
    const s = Math.min(1.6, 1 / Math.max(z.w, z.h));
    f.style.setProperty('--ox', `${((z.x + z.w / 2) * 100).toFixed(1)}%`);
    f.style.setProperty('--oy', `${((z.y + z.h / 2) * 100).toFixed(1)}%`);
    f.style.setProperty('--s', s.toFixed(3));
    f.classList.add('zoomable');
    return f;
  });
  if (!figs.length) return;
  let raf = 0;
  const run = () => {
    raf = 0;
    const vh = innerHeight;
    for (const f of figs) {
      const r = f.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      // od wejścia od dołu do 35 % wysokości okna: 0 → 1
      f.style.setProperty('--z', clamp((vh - r.top) / (vh * 0.65)).toFixed(3));
    }
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true });
  run();
}
