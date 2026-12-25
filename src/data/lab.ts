// Suwaki artykułu o EIS: zakresy i zapis wartości (serwer i przeglądarka).
import { DUMMY_CELL, type Cell } from './randles';

export type LabKey = keyof Cell;
/** Suwak pojemności jest logarytmiczny: jego wartość to log10(Q). */
export const LAB_RANGES: Record<LabKey, { min: number; max: number; step: number }> = {
  rs: { min: 100, max: 3000, step: 100 },
  rct: { min: 1000, max: 12_000, step: 200 },
  q: { min: -8, max: -5, step: 0.05 },
  alpha: { min: 0.6, max: 1, step: 0.01 },
  sigma: { min: 0, max: 3500, step: 100 },
};
export const toSlider = (k: LabKey, v: number) => (k === 'q' ? Math.round(Math.log10(v) * 1e6) / 1e6 : v);
export const fromSlider = (k: LabKey, v: number) => (k === 'q' ? 10 ** v : v);

export const PRESETS: Cell[] = [
  DUMMY_CELL,
  { ...DUMMY_CELL, q: 10 ** -6.5, alpha: 0.75 },
  { ...DUMMY_CELL, rct: 5000, sigma: 3000 },
];

const N = '\u202f';
/** Zapis liczb w języku strony, z wąską twardą spacją przed jednostką. */
export function labFormat(locale: string) {
  const nf = (v: number, d: number) =>
    new Intl.NumberFormat(locale, { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false }).format(v).replace('-', '\u2212');
  const sig = (v: number) => nf(v, v < 9.95 ? 2 : v < 99.5 ? 1 : 0); // trzy cyfry znaczące
  const ohm = (v: number) => (Math.abs(v) >= 999.5 ? `${sig(v / 1000)}${N}kΩ` : `${sig(v)}${N}Ω`);
  const hz = (f: number) => (f >= 999.5 ? `${sig(f / 1000)}${N}kHz` : `${sig(f)}${N}Hz`);
  const deg = (v: number) => `${nf(v, 1)}°`;
  /** α = 1: pojemność w faradach. α < 1: Q w S·s^α, a to nie jest pojemność. */
  const cap = (q: number, alpha: number) => {
    const [v, u] = q < 0.9995e-6 ? [q * 1e9, 'n'] : [q * 1e6, 'µ'];
    return `${sig(v)}${N}${u}${alpha === 1 ? 'F' : 'S·s^α'}`;
  };
  return {
    ohm, hz, deg,
    param: (k: LabKey, c: Cell) =>
      k === 'rs' || k === 'rct' ? ohm(c[k])
        : k === 'q' ? cap(c.q, c.alpha)
          : k === 'alpha' ? nf(c.alpha, 2)
            : c.sigma === 0 ? '0' : `${nf(c.sigma, 0)}${N}Ω/√s`,
  };
}
