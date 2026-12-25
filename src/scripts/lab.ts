// Suwaki w artykule o EIS: po każdej zmianie przelicza celkę i przesuwa krzywe na wykresach
// Nyquista i Bodego. Wzory i geometria są te same co przy budowaniu strony (src/data).
import { cellImpedance, cellPeak, type Cell } from '../data/randles';
import { BODE, NYQ_LAB, bodeMagY, bodePhaseY, bodeX, labCurve, labFreq, nyquistGeometry, polar } from '../data/plots';
import { fromSlider, labFormat, toSlider, type LabKey } from '../data/lab';

const r1 = (n: number) => String(Math.round(n * 10) / 10);
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);

export function initLab() {
  const fig = document.querySelector<HTMLElement>('[data-lab]');
  if (!fig) return;
  const F = labFormat(fig.dataset.locale || 'pl-PL');
  const one = <T extends Element>(sel: string, root: Element = fig) => root.querySelector<T>(sel)!;
  const params = [...fig.querySelectorAll<HTMLInputElement>('[data-param]')];
  const point = one<HTMLInputElement>('[data-point]');
  const presets = [...fig.querySelectorAll<HTMLButtonElement>('[data-preset]')];
  const nyq = (['screen', 'compact'] as const).map((variant) => {
    const svg = one<SVGSVGElement>(`.nyq-${variant}`);
    return {
      svg, g: nyquistGeometry(variant, NYQ_LAB),
      trace: one('.nyq-trace', svg), pts: [...svg.querySelectorAll('.nyq-pts circle')],
      ring: one('[data-mark] circle', svg), label: one('[data-mark] text', svg),
    };
  });
  const bode = one<SVGSVGElement>('[data-bode]');
  const at = (el: Element, x: string, y: string) => { el.setAttribute('cx', x); el.setAttribute('cy', y); };

  const read = () => Object.fromEntries(params.map((i) => [i.dataset.param, fromSlider(i.dataset.param as LabKey, i.valueAsNumber)])) as unknown as Cell;

  const draw = () => {
    const c = read(), i = point.valueAsNumber, f = labFreq(i);
    const curve = labCurve(c);
    const p = cellImpedance(c, f), z = polar(p);

    for (const n of nyq) {
      const X = (re: number) => r1(n.g.X(re / 1000)), Y = (im: number) => r1(n.g.Y(im / 1000));
      n.trace.setAttribute('points', curve.map((q) => `${X(q.re)},${Y(q.im)}`).join(' '));
      n.pts.forEach((el, k) => at(el, X(curve[k * 4].re), Y(curve[k * 4].im)));
      at(n.ring, X(p.re), Y(p.im));
      // podpis nad punktem, ale nie za krawędzią wykresu
      const x = n.g.X(p.re / 1000);
      n.label.setAttribute('x', r1(Math.min(n.g.X(n.g.XMAX) - 26, Math.max(n.g.ML + 28, x))));
      n.label.setAttribute('y', r1(n.g.Y(p.im / 1000) - 12));
      n.label.textContent = F.hz(f);
      n.svg.setAttribute('aria-label', fill(fig.dataset.nyqAlt!, { a: F.ohm(c.rs), b: F.ohm(c.rs + c.rct), f: F.hz(cellPeak(c)) }));
    }

    const pol = curve.map((q, k) => ({ x: r1(bodeX(labFreq(k / 4))), ...polar(q) }));
    one('[data-mag]', bode).setAttribute('points', pol.map((q) => `${q.x},${r1(bodeMagY(q.mag))}`).join(' '));
    one('[data-phase]', bode).setAttribute('points', pol.map((q) => `${q.x},${r1(bodePhaseY(q.phase))}`).join(' '));
    const bx = r1(bodeX(f));
    at(one('[data-mag-mark]', bode), bx, r1(bodeMagY(z.mag)));
    at(one('[data-phase-mark]', bode), bx, r1(bodePhaseY(z.phase)));
    const guide = one('[data-guide]', bode);
    guide.setAttribute('x1', bx); guide.setAttribute('x2', bx);
    guide.setAttribute('y1', String(BODE.mag.top));
    bode.setAttribute('aria-label', fill(fig.dataset.bodeAlt!, { hi: F.ohm(pol[0].mag), lo: F.ohm(pol[pol.length - 1].mag) }));

    for (const el of params) {
      const k = el.dataset.param as LabKey, text = F.param(k, c);
      one(`[data-val="${k}"]`).textContent = text;
      el.setAttribute('aria-valuetext', text);
    }
    one('[data-val="point"]').textContent = F.hz(f);
    point.setAttribute('aria-valuetext', F.hz(f));
    // α < 1: to już CPE, a jego Q nie jest pojemnością w faradach
    one<HTMLElement>('[data-cap]').hidden = c.alpha !== 1;
    one<HTMLElement>('[data-cpe]').hidden = c.alpha === 1;

    const out: Record<string, string> = { f: F.hz(f), re: F.ohm(p.re), im: F.ohm(p.im), mag: F.ohm(z.mag), phase: F.deg(z.phase), peak: F.hz(cellPeak(c)) };
    for (const [k, v] of Object.entries(out)) one(`[data-ro="${k}"]`).textContent = v;

    for (const b of presets) {
      const s: Cell = JSON.parse(b.dataset.preset!);
      b.setAttribute('aria-pressed', String(params.every((el) => el.valueAsNumber === toSlider(el.dataset.param as LabKey, s[el.dataset.param as LabKey]))));
    }
  };

  let raf = 0;
  const queue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  fig.addEventListener('input', queue);
  for (const b of presets) {
    b.addEventListener('click', () => {
      const s: Cell = JSON.parse(b.dataset.preset!);
      for (const el of params) el.value = String(toSlider(el.dataset.param as LabKey, s[el.dataset.param as LabKey]));
      queue();
    });
  }
  draw();
}
