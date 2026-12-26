// Geometria wykresów Nyquista i Bodego. Jedno źródło dla rysunku liczonego przy budowaniu strony
// (Nyquist.astro, Bode.astro) i dla suwaków w artykule (src/scripts/lab.ts), więc oba rysują tak samo.
import { cellImpedance, type Cell } from './randles';

/** Osie wykresu z suwakami: mieszczą każde ustawienie (tests/build.test.mjs). kΩ; step – podziałka główna. */
export const NYQ_LAB = { xMax: 20, yMax: 10, step: 2, dim: false };

export function nyquistGeometry(variant: 'screen' | 'compact', { xMax = 11, yMax = 5.5, dim = true } = {}) {
  const screen = variant === 'screen';
  const W = screen ? 480 : 360;
  const ML = screen ? 42 : 40, MR = screen ? 16 : 12, MT = screen ? 18 : 14;
  const S = (W - ML - MR) / xMax; // px na kΩ (ta sama skala na obu osiach)
  const PH = yMax * S;
  const MB = screen || !dim ? 40 : 74; // na telefonie pod osią jest jeszcze linia wymiarowa R_ct
  return {
    W, ML, MT, PH, XMAX: xMax, YMAX: yMax,
    H: Math.round(MT + PH + MB),
    X: (re: number) => ML + re * S,
    Y: (im: number) => MT + PH - im * S,
  };
}

// ── wykres z suwakami: 100 kHz → 0,1 Hz, 10 punktów na dekadę ──
export const LAB_LAST = 60;
export const labFreq = (i: number) => 10 ** (5 - i / 10);
/** Punkt najbliżej szczytu półokręgu sztucznej celki (158 Hz). */
export const LAB_PEAK_POINT = 28;
/** Krzywa: 4 próbki na punkt. */
export const labCurve = (c: Cell) => Array.from({ length: LAB_LAST * 4 + 1 }, (_, i) => cellImpedance(c, labFreq(i / 4)));

/** Bode: u góry |Z| (100 Ω – 100 kΩ, skala logarytmiczna), na dole −φ (0–90°), wspólna oś częstotliwości. */
export const BODE = {
  W: 360, H: 318, ML: 46, MR: 14,
  mag: { top: 18, h: 126, min: 2, max: 5 },
  phase: { top: 172, h: 106 },
};
export const bodeX = (f: number) => BODE.ML + ((Math.log10(f) + 1) / 6) * (BODE.W - BODE.ML - BODE.MR);
export const bodeMagY = (z: number) => {
  const { top, h, min, max } = BODE.mag;
  return top + h * (1 - (Math.log10(z) - min) / (max - min));
};
export const bodePhaseY = (deg: number) => BODE.phase.top + BODE.phase.h * (1 - deg / 90);

/** |Z| w omach i −φ w stopniach z Z′ i −Z″. */
export const polar = (p: { re: number; im: number }) => ({ mag: Math.hypot(p.re, p.im), phase: (Math.atan2(p.im, p.re) * 180) / Math.PI });
