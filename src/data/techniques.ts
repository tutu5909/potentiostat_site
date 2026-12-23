// Kształty do sceny „Techniki”: przebieg potencjału (u góry) i typowa
// odpowiedź (na dole) dla każdej techniki. Liczone przy budowie strony
// z prostych modeli – to kształty POGLĄDOWE (symulacja), nie pomiary.
//
// Modele (jednostki bezwymiarowe, F/RT = 38,92 1/V w 25 °C):
// - CV, LSV: reakcja odwracalna R ⇄ O + e⁻, dyfuzja liniowa półnieskończona,
//   równe współczynniki dyfuzji; jawna metoda różnic skończonych (λ = 0,45),
//   warunek Nernsta na elektrodzie. Daje klasyczną „kaczkę” i pik LSV.
// - DPV: wzór na prąd różnicowy dla reakcji odwracalnej (Parry–Osteryoung):
//   ΔI ∝ P(1−σ²) / ((σ+P)(1+σP)), P = exp(f(E+ΔE/2−E½)), σ = exp(fΔE/2), ΔE = 50 mV.
// - SWV: ten sam kształt piku netto przy amplitudzie 25 mV (ΔE = 2·Esw) – przybliżenie.
// - CA: podwójny skok potencjału, prąd z równania Cottrella: i ∝ 1/√t,
//   po skoku powrotnym i ∝ 1/√t − 1/√(t−τ).
// - OCP: potencjał dochodzi wykładniczo do stanu ustalonego (τ) z drobnym szumem.
// - EIS: celka Randlesa R_s + (R_ct ∥ C_dl), jak w trybie demo aplikacji.
//
// Każda krzywa ma N punktów rozłożonych równo wzdłuż długości łuku (w
// znormalizowanym układzie 0…1), żeby przejścia między technikami (morfing)
// były płynne.

export type TechCode = 'EIS' | 'CV' | 'LSV' | 'DPV' | 'SWV' | 'CA' | 'OCP';
export type Pt = [number, number];
export const TECH_ORDER: TechCode[] = ['EIS', 'CV', 'LSV', 'DPV', 'SWV', 'CA', 'OCP'];
export const N = 160;
const F = 38.92;

/** Przepróbkowanie do n punktów równo po długości łuku (aspect: x : y w px). */
export function resample(pts: Pt[], n = N, aspect = 1.6): Pt[] {
  const d: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    const dx = (pts[i][0] - pts[i - 1][0]) * aspect, dy = pts[i][1] - pts[i - 1][1];
    d.push(d[i - 1] + Math.hypot(dx, dy));
  }
  const L = d[d.length - 1] || 1;
  const out: Pt[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const s = (k / (n - 1)) * L;
    while (j < d.length - 1 && d[j] < s) j++;
    const a = d[j - 1], b = d[j];
    const f = b > a ? (s - a) / (b - a) : 0;
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f]);
  }
  return out;
}

/** Skalowanie do 0…1 z marginesem. */
function norm(pts: Pt[], m = 0.06, keepZeroY = false): Pt[] {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (keepZeroY) { y0 = Math.min(0, y0); y1 = Math.max(0, y1); }
  return pts.map(([x, y]) => [m + ((x - x0) / (x1 - x0 || 1)) * (1 - 2 * m), m + ((y - y0) / (y1 - y0 || 1)) * (1 - 2 * m)]);
}

// ── CV / LSV: różnice skończone ──
function simulateCV(cycles: 'cv' | 'lsv'): { E: number[]; I: number[] } {
  const nx = 120, lambda = 0.45;
  const Ei = -0.3, Ev = 0.3;
  const steps = 3000; // na jeden kierunek
  const C = new Float64Array(nx).fill(1); // stężenie R (bulk = 1), O = 1 − R
  const E: number[] = [], I: number[] = [];
  const total = cycles === 'cv' ? 2 * steps : steps;
  for (let k = 0; k <= total; k++) {
    const e = k <= steps ? Ei + ((Ev - Ei) * k) / steps : Ev - ((Ev - Ei) * (k - steps)) / steps;
    const th = Math.exp(F * e);
    C[0] = 1 / (1 + th); // Nernst
    const next = C.slice();
    for (let i = 1; i < nx - 1; i++) next[i] = C[i] + lambda * (C[i + 1] - 2 * C[i] + C[i - 1]);
    next[0] = 1 / (1 + th);
    C.set(next);
    if (k % 10 === 0) { E.push(e); I.push(C[1] - C[0]); } // anodowy dodatni
  }
  return { E, I };
}

function dpvPeak(dE: number, n = 240): Pt[] {
  const sigma = Math.exp((F * dE) / 2);
  const pts: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const e = -0.3 + (0.6 * k) / (n - 1);
    const P = Math.exp(F * (e + dE / 2));
    pts.push([e, (P * (1 - sigma * sigma)) / ((sigma + P) * (1 + sigma * P)) * -1]);
  }
  return pts;
}

const RS = 100; // Ω, opór roztworu w modelu Randlesa
function randles(f: number, Rs = RS, Rct = 10_000, Cdl = 100e-9) {
  const w = 2 * Math.PI * f;
  const d = 1 + (w * Rct * Cdl) ** 2;
  return { re: Rs + Rct / d, im: (w * Rct * Rct * Cdl) / d };
}
/** Pole wykresu ekranu oscyloskopu w Technikach, w viewBox 0 0 320 200 (TechScene.astro, tech.ts). */
export const SCOPE = { x: 30, y: 10, w: 280, h: 164 } as const;
/*
 * Osie Nyquista w Technikach, obie w tej samej skali (tyle samo Ω na piksel), więc półokrąg
 * jest półokręgiem, a nie elipsą. Z′: 11 kΩ na 88 % szerokości pola (od 6 %); −Z″ = 0 leży
 * na osi Z′, jak na zwykłym wykresie Nyquista. Przy R_ct 10 kΩ półokrąg zajmuje 80 % szerokości pola.
 */
const EIS_RE = 11_000;
const EIS_IM = (EIS_RE * SCOPE.h) / (0.88 * SCOPE.w); // ≈ 7,3 kΩ na całą wysokość pola
/** Punkt Nyquista (Z′, −Z″ w Ω) w jednostkach pola wykresu (0…1). */
const eisPt = (re: number, im: number): Pt => [0.06 + (re / EIS_RE) * 0.88, im / EIS_IM];
/** Szczyt półokręgu dla danego R_ct (tam stoi uchwyt w scenie). */
export const eisTop = (Rct: number): Pt => eisPt(RS + Rct / 2, Rct / 2);
/** R_ct, przy którym szczyt półokręgu wypada w poziomym położeniu x pola (0…1): odwrotność eisTop. */
export const rctAt = (x: number) => (((x - 0.06) / 0.88) * EIS_RE - RS) * 2;
/** Zakres R_ct dla uchwytu: przy 11 kΩ półokrąg kończy się 5 % przed prawą krawędzią pola. */
export const RCT_RANGE = { min: 2000, max: 11_000 } as const;
export function nyquist(Rct = 10_000, Cdl = 100e-9, n = 240): Pt[] {
  const pts: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const f = 10 ** (6 - (7 * k) / (n - 1)); // 1 MHz → 0,1 Hz
    const z = randles(f, RS, Rct, Cdl);
    pts.push(eisPt(z.re, z.im));
  }
  return pts;
}

// ── przebiegi potencjału ──
function excitation(code: TechCode): Pt[] {
  const p: Pt[] = [];
  const n = 400;
  switch (code) {
    case 'EIS':
      for (let k = 0; k <= n; k++) { const t = k / n; p.push([t, 0.5 + 0.18 * Math.sin(2 * Math.PI * 5 * t)]); }
      return p;
    case 'CV':
      return [[0, 0.15], [0.5, 0.85], [1, 0.15]];
    case 'LSV':
      return [[0, 0.15], [1, 0.85]];
    case 'DPV': {
      const s = 10;
      for (let i = 0; i < s; i++) {
        const t0 = i / s, t1 = (i + 1) / s, e = 0.15 + (0.6 * i) / (s - 1);
        p.push([t0, e], [t0 + (t1 - t0) * 0.7, e], [t0 + (t1 - t0) * 0.7, e + 0.1], [t1, e + 0.1]);
      }
      return p;
    }
    case 'SWV': {
      const s = 10;
      for (let i = 0; i < s; i++) {
        const t0 = i / s, t1 = (i + 1) / s, e = 0.2 + (0.6 * i) / (s - 1);
        p.push([t0, e + 0.07], [(t0 + t1) / 2, e + 0.07], [(t0 + t1) / 2, e - 0.07], [t1, e - 0.07]);
      }
      return p;
    }
    case 'CA':
      return [[0, 0.3], [0.08, 0.3], [0.08, 0.8], [0.54, 0.8], [0.54, 0.3], [1, 0.3]];
    case 'OCP':
      return [[0, 0.5], [1, 0.5]]; // I = 0: celka bez prądu
  }
}

function response(code: TechCode): Pt[] {
  switch (code) {
    case 'EIS': return nyquist();
    case 'CV': { const { E, I } = simulateCV('cv'); return norm(E.map((e, i) => [e, I[i]])); }
    case 'LSV': { const { E, I } = simulateCV('lsv'); return norm(E.map((e, i) => [e, I[i]])); }
    case 'DPV': return norm(dpvPeak(0.05), 0.06, true);
    case 'SWV': return norm(dpvPeak(0.1), 0.06, true);
    case 'CA': {
      const p: Pt[] = [];
      const tau = 0.46, t0 = 0.08;
      for (let k = 1; k <= 400; k++) {
        const t = k / 400;
        let i = 0;
        if (t > t0) i += 1 / Math.sqrt(t - t0 + 0.004);
        if (t > t0 + tau) i -= 1 / Math.sqrt(t - t0 - tau + 0.004);
        p.push([t, i]);
      }
      return norm(p.map(([t, i]) => [t, Math.max(-6, Math.min(6, i))]));
    }
    case 'OCP': {
      const p: Pt[] = [];
      for (let k = 0; k <= 300; k++) {
        const t = k / 300;
        const noise = 0.012 * Math.sin(97 * t) + 0.008 * Math.sin(211 * t + 1);
        p.push([t, 0.25 + 0.5 * (1 - Math.exp(-t / 0.22)) + noise]);
      }
      return p;
    }
  }
}

export interface TechShape { code: TechCode; exc: Pt[]; resp: Pt[] }
export function shapes(): TechShape[] {
  return TECH_ORDER.map((code) => ({
    code,
    exc: resample(excitation(code)),
    resp: resample(response(code)),
  }));
}

/** Ścieżka SVG w pudełku w×h (y w górę w danych, w dół na ekranie). */
export function toPath(pts: Pt[], w: number, h: number): string {
  return 'M' + pts.map(([x, y]) => `${(x * w).toFixed(1)} ${((1 - y) * h).toFixed(1)}`).join(' L');
}
