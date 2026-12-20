// Linia sygnału: ścieżka liczona z położenia sekcji, rysowana postępem scrolla.
// Zasady: biegnie po lewej stronie treści (w marginesie siatki), w sekcjach
// z data-signal przybiera kształt przebiegu, nigdy nie wchodzi na tekst.
// Rysowanie: stroke-dasharray/offset ustawiane w requestAnimationFrame
// (scroll natywny, bez wygładzania). Przy „ogranicz ruch” linia jest od razu cała.

type Shape = 'sine' | 'triangle' | 'steps' | 'axis' | 'square' | 'flat';
type Pt = [number, number];

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** u(t): wychylenie 0…1 w prawo od linii bazowej, t: 0…1 w dół sekcji */
function shapePoints(shape: Shape, x0: number, y0: number, a: number, h: number): Pt[] {
  const pts: Pt[] = [];
  const n = Math.max(24, Math.round(h / 2));
  const add = (u: number, t: number) => pts.push([x0 + a * u, y0 + h * t]);
  switch (shape) {
    case 'sine':
      for (let i = 0; i <= n; i++) { const t = i / n; add(0.5 - 0.5 * Math.cos(2 * Math.PI * 3 * t), t); }
      break;
    case 'triangle': {
      // CV: start → V1 → V2 → koniec
      const k = [[0, 0], [0.08, 0.35], [0.33, 1], [0.83, 0], [1, 0.35]] as const;
      for (const [t, u] of k) add(u, t);
      add(0, 1);
      break;
    }
    case 'steps': {
      // DPV: schodki z impulsem na końcu każdego
      const s = 6;
      let u = 0;
      for (let i = 0; i < s; i++) {
        const t0 = i / s, t1 = (i + 1) / s;
        add(u, t0); add(u, t0 + (t1 - t0) * 0.62);
        add(u + 0.22, t0 + (t1 - t0) * 0.62); add(u + 0.22, t0 + (t1 - t0) * 0.86);
        add(u, t0 + (t1 - t0) * 0.86); add(u, t1);
        if (i < s - 1) { u += 0.13; add(u, t1); }
      }
      add(0, 1);
      break;
    }
    case 'square':
      for (let i = 0; i < 8; i++) { const t0 = i / 8, t1 = (i + 1) / 8, u = i % 2 ? 0.15 : 0.85; add(u, t0); add(u, t1); }
      add(0, 1);
      break;
    case 'axis': {
      // oś logarytmiczna: podziałki 1…10 w trzech dekadach
      const dec = 3;
      for (let d = 0; d < dec; d++) {
        for (let m = 1; m <= 9; m++) {
          const t = (d + Math.log10(m)) / dec;
          const len = m === 1 ? 1 : m === 5 ? 0.5 : 0.28;
          add(0, t); add(len, t); add(0, t);
        }
      }
      add(1, 1); add(0, 1);
      break;
    }
    default:
      add(0, 0); add(0, 1);
  }
  return pts;
}

export function initSignal() {
  const svg = document.querySelector<SVGSVGElement>('[data-signal-svg]');
  const path = svg?.querySelector<SVGPathElement>('[data-signal-path]');
  const head = svg?.querySelector<SVGCircleElement>('[data-signal-head]');
  const host = svg?.parentElement;
  if (!svg || !path || !head || !host) return;

  let total = 0;
  let ys: Float32Array = new Float32Array(0); // najniższe y osiągnięte do danej długości
  let xs: Float32Array = new Float32Array(0);
  let yv: Float32Array = new Float32Array(0);
  const STEP = 6;

  function build() {
    const hostRect = host!.getBoundingClientRect();
    const ox = hostRect.left, oy = hostRect.top;
    const style = getComputedStyle(host!);
    const pad = parseFloat(style.paddingLeft) || 16;
    const wide = innerWidth > 860;
    const X0 = wide ? pad - 14 : Math.max(5, pad - 10);
    svg!.setAttribute('width', String(hostRect.width));
    svg!.setAttribute('height', String(host!.scrollHeight));
    svg!.setAttribute('viewBox', `0 0 ${hostRect.width} ${host!.scrollHeight}`);

    const pts: Pt[] = [];
    const origin = document.querySelector('[data-signal-origin]');
    const hero = document.querySelector('.hero');
    if (origin && hero) {
      const o = origin.getBoundingClientRect();
      const hb = hero.getBoundingClientRect().bottom - oy - 0.5;
      const sx = o.left + o.width / 2 - ox, sy = o.top + o.height / 2 - oy;
      pts.push([sx, sy], [sx, hb], [X0, hb]);
    } else {
      pts.push([X0, 0]);
    }

    for (const sec of document.querySelectorAll<HTMLElement>('[data-signal]')) {
      const shape = sec.dataset.signal as Shape | 'end';
      const r = sec.getBoundingClientRect();
      const top = r.top - oy, bottom = r.bottom - oy;
      if (shape === 'end') {
        const btn = document.querySelector('[data-signal-end]');
        if (!btn) continue;
        const b = btn.getBoundingClientRect();
        const by = b.bottom - oy + 7, bl = b.left - ox, br = b.right - ox;
        pts.push([X0, by], [bl, by], [br, by]);
        break;
      }
      const label = sec.querySelector('.sec-margin');
      const sticky = sec.querySelector('.build-sticky');
      let x = X0, a: number, y0: number, h: number;
      if (wide && label && !sticky) {
        // wolne miejsce w kolumnie marginesu pod etykietą sekcji
        const lr = label.getBoundingClientRect();
        y0 = lr.bottom - oy + 48;
        h = Math.min(240, bottom - y0 - 48);
        a = Math.min(220, lr.right - ox - X0 - 36);
      } else {
        // telefon albo scena przypięta: małe wychylenie w lewym marginesie
        y0 = top + (wide ? 140 : 70);
        h = Math.min(wide ? 320 : 160, bottom - y0 - 40);
        a = wide ? 8 : 5;
        x = X0 - a; // wychylenie w lewo, z dala od etykiet
      }
      if (h < 60) continue;
      pts.push([X0, y0]);
      for (const p of shapePoints(shape, x, y0, a, h)) pts.push(p);
      pts.push([X0, y0 + h]);
    }

    path!.setAttribute('d', 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L'));
    total = path!.getTotalLength();
    const n = Math.ceil(total / STEP) + 1;
    ys = new Float32Array(n); xs = new Float32Array(n); yv = new Float32Array(n);
    let maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      const p = path!.getPointAtLength(Math.min(total, i * STEP));
      maxY = Math.max(maxY, p.y);
      ys[i] = maxY; xs[i] = p.x; yv[i] = p.y;
    }
    path!.style.strokeDasharray = `${total} ${total}`;
    draw();
  }

  let raf = 0;
  function draw() {
    raf = 0;
    if (!total) return;
    if (reduced()) {
      path!.style.strokeDashoffset = '0';
      head!.style.opacity = '0';
      return;
    }
    const hostTop = host!.getBoundingClientRect().top;
    const target = innerHeight * 0.72 - hostTop; // y końcówki w układzie <main>
    // pierwsza próbka, której najniższe y sięga celu
    let lo = 0, hi = ys.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] >= target) hi = m; else lo = m + 1; }
    const i = lo;
    const len = Math.min(total, i * STEP);
    path!.style.strokeDashoffset = String(total - len);
    head!.setAttribute('cx', xs[i].toFixed(1));
    head!.setAttribute('cy', yv[i].toFixed(1));
    head!.style.opacity = len > 1 && len < total - 1 ? '1' : '0';
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(draw); };

  let t: number | undefined;
  const rebuild = () => { clearTimeout(t); t = window.setTimeout(build, 120); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', rebuild);
  new ResizeObserver(rebuild).observe(host);
  document.fonts?.ready.then(build);
  setTimeout(build, 900); // po wjeździe płytki w hero
  build();
}
