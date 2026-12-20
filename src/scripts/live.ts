// Rys. 1 „mierzy się” punkt po punkcie od 100 kHz do 1 Hz, raz, z odczytem mono.
// Potem celownik pod kursorem (i strzałkami z klawiatury) jak w aplikacji.
// Bez JS i przy „ogranicz ruch” wykres jest od razu cały, odczyt pokazuje szczyt.

const RS = 100, RCT = 10_000, C = 100e-9;
const z = (f: number) => {
  const w = 2 * Math.PI * f * RCT * C;
  const d = 1 + w * w;
  return { re: RS + RCT / d, im: (RCT * w) / d };
};
const fOf = (i: number) => 10 ** (5 - i / 10); // 10 punktów na dekadę, jak w aplikacji

export function initLive() {
  const fig = document.querySelector<HTMLElement>('[data-live]');
  const ro = fig?.querySelector<HTMLElement>('[data-readout]');
  if (!fig || !ro) return;
  const locale = ro.dataset.locale || 'pl-PL';
  const N = '\u202f';
  const nf = (v: number, d: number) =>
    new Intl.NumberFormat(locale, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v).replace(/[\s\u00a0]/g, N);
  const fmtF = (f: number) => (f >= 1000 ? `${nf(f / 1000, f >= 10000 ? 0 : 1)}${N}kHz` : `${nf(f, f < 10 ? 2 : f < 100 ? 1 : 0)}${N}Hz`);
  const fmtO = (v: number) => (v >= 1000 ? `${nf(v / 1000, 2)}${N}kΩ` : `${nf(v, 1)}${N}Ω`);
  const out = {
    f: ro.querySelector('[data-ro="f"]')!,
    re: ro.querySelector('[data-ro="re"]')!,
    im: ro.querySelector('[data-ro="im"]')!,
  };
  const show = (i: number) => {
    const f = fOf(i), p = z(f);
    out.f.textContent = fmtF(f);
    out.re.textContent = fmtO(p.re);
    out.im.textContent = fmtO(p.im);
  };

  const svgs = [...fig.querySelectorAll<SVGSVGElement>('svg.nyq')];
  const plots = svgs.map((svg) => {
    const pts = [...svg.querySelectorAll<SVGCircleElement>('.nyq-pts circle')];
    const trace = svg.querySelector<SVGPolylineElement>('.nyq-trace')!;
    // ułamek długości krzywej dla każdego punktu (krzywa ma 4 próbki na punkt)
    const tp = trace.points;
    const cum = [0];
    for (let k = 1; k < tp.numberOfItems; k++) {
      const a = tp.getItem(k - 1), b = tp.getItem(k);
      cum.push(cum[k - 1] + Math.hypot(b.x - a.x, b.y - a.y));
    }
    const total = cum[cum.length - 1] || 1;
    const frac = pts.map((_, i) => cum[Math.min(cum.length - 1, i * 4)] / total);
    const axes = svg.querySelectorAll<SVGLineElement>('.nyq-axis line');
    const ml = Number(axes[0].getAttribute('x1')), ay = Number(axes[1].getAttribute('y1'));
    const NS = 'http://www.w3.org/2000/svg';
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'nyq-cross');
    g.innerHTML = '<line class="cx"/><line class="cy"/><circle class="cr" r="6"/>';
    svg.appendChild(g);
    return { svg, pts, trace, frac, ml, ay, g };
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const last = plots[0]?.pts.length - 1 || 50;
  let done = reduced;

  const setProgress = (i: number) => {
    for (const p of plots) {
      p.pts.forEach((c, k) => c.classList.toggle('on', k <= i));
      p.trace.style.strokeDashoffset = String(1 - p.frac[Math.max(0, i)]);
    }
    show(i);
  };

  const cross = (i: number | null) => {
    for (const p of plots) {
      p.g.classList.toggle('on', i !== null);
      if (i === null) continue;
      const c = p.pts[i];
      const x = c.getAttribute('cx')!, y = c.getAttribute('cy')!;
      const [lx, ly, ring] = p.g.children;
      lx.setAttribute('x1', x); lx.setAttribute('x2', x); lx.setAttribute('y1', y); lx.setAttribute('y2', String(p.ay));
      ly.setAttribute('x1', String(p.ml)); ly.setAttribute('x2', x); ly.setAttribute('y1', y); ly.setAttribute('y2', y);
      ring.setAttribute('cx', x); ring.setAttribute('cy', y);
    }
    if (i !== null) show(i);
  };

  // celownik: najbliższy punkt pod kursorem
  let cur = 20;
  for (const p of plots) {
    p.svg.addEventListener('pointermove', (e) => {
      if (!done) return;
      const m = p.svg.getScreenCTM();
      if (!m) return;
      const x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d;
      let best = 0, bd = Infinity;
      p.pts.forEach((c, k) => {
        const d = (Number(c.getAttribute('cx')) - x) ** 2 + (Number(c.getAttribute('cy')) - y) ** 2;
        if (d < bd) { bd = d; best = k; }
      });
      cur = best;
      cross(best);
    });
    p.svg.addEventListener('pointerleave', () => { if (done) cross(null); });
  }
  const plotBox = fig.querySelector<HTMLElement>('.fig-plot')!;
  plotBox.addEventListener('keydown', (e) => {
    if (!done || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    cur = Math.max(0, Math.min(last, cur + (e.key === 'ArrowRight' ? 1 : -1)));
    cross(cur);
  });
  plotBox.addEventListener('blur', () => cross(null));

  if (reduced) return;
  document.documentElement.classList.add('live-ready');
  setProgress(-1);
  out.f.textContent = out.re.textContent = out.im.textContent = '—';

  const DUR = 2600, DELAY = 450;
  const run = () => {
    const t0 = performance.now() + DELAY;
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / DUR));
      const i = Math.round(k * last);
      if (now >= t0) setProgress(i);
      if (k < 1) requestAnimationFrame(step);
      else { done = true; cross(null); show(28); /* 158,5 Hz ≈ szczyt półokręgu */ }
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); run(); }
  }, { threshold: 0.35 });
  io.observe(fig);
}
