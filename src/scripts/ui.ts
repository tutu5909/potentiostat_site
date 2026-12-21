// Drobne zachowania interfejsu (wszystkie tylko wzmacniają stronę – bez JS
// treść jest kompletna):
//  • pasek „Wypróbuj demo” u dołu ekranu na telefonie (po hero; chowa się,
//    gdy widać inny główny przycisk, cenę albo stopkę),
//  • postęp czytania jako przebieg w nagłówku + bieżąca sekcja w spisie,
//  • wejście nagłówków sekcji „skanem” (clip-path, 300 ms),
//  • „multimetr”: wartości w sekcji Liczby ustalają się w ≤ 360 ms,
//  • zbliżenie zrzutów aplikacji w trakcie przewijania.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function initUi() {
  const root = document.documentElement;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  stickyCta();
  navProgress();
  if (!motion) return;
  root.classList.add('ui-motion');
  scanIn();
  meter();
  shotZoom();
}

function stickyCta() {
  const bar = document.querySelector<HTMLElement>('[data-sticky-cta]');
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!bar || !hero) return;
  const blockers = [
    ...document.querySelectorAll<HTMLElement>('main .btn-primary'),
    document.getElementById('price'),
    document.querySelector<HTMLElement>('.colophon'),
  ].filter(Boolean) as HTMLElement[];
  const seen = new Set<Element>();
  let heroGone = false;
  const price = document.getElementById('price');
  const update = () => {
    // za ceną (pytania, stopka) pasek już nie wraca
    const past = !!price && price.getBoundingClientRect().top < innerHeight;
    const on = heroGone && seen.size === 0 && !past;
    bar.classList.toggle('is-on', on);
    bar.inert = !on;
    document.body.classList.toggle('has-sticky-cta', on);
  };
  new IntersectionObserver(([e]) => { heroGone = !e.isIntersecting; update(); }, { rootMargin: '0px 0px -40% 0px' }).observe(hero);
  const io = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    update();
  }, { rootMargin: '0px 0px 120px 0px' }); // chowa się, zanim przycisk w treści wejdzie na ekran
  blockers.forEach((b) => io.observe(b));
}

function navProgress() {
  const wave = document.querySelector<HTMLElement>('[data-progress]');
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.toc a[href^="#"]')];
  const secs = links.map((a) => document.getElementById(a.hash.slice(1)));
  let raf = 0, cur = -1;
  const run = () => {
    raf = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    wave?.style.setProperty('--p', clamp(scrollY / Math.max(1, max)).toFixed(4));
    let i = -1;
    secs.forEach((s, k) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.45) i = k; });
    if (i !== cur) {
      cur = i;
      links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    }
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true });
  run();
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
    const overlays = dds.map((dd) => {
      const text = dd.textContent ?? '';
      const o = document.createElement('span');
      o.className = 'meter-fx';
      o.setAttribute('aria-hidden', 'true');
      dd.classList.add('is-settling');
      dd.appendChild(o);
      return { dd, o, text };
    });
    const tick = (now: number) => {
      const k = (now - t0) / DUR;
      for (const { o, text } of overlays) {
        // ostatnie cyfry „pływają”, pierwsze już stoją – jak ustalający się odczyt
        let seen = 0;
        const digits = (text.match(/\d/g) ?? []).length;
        o.textContent = text.replace(/\d/g, (d) => (++seen / Math.max(1, digits) > k ? String((Math.random() * 10) | 0) : d));
      }
      if (k < 1) requestAnimationFrame(tick);
      else for (const { dd, o } of overlays) { o.remove(); dd.classList.remove('is-settling'); }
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
