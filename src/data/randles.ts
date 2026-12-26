// Model sztucznej celki z obwodem Randlesa, ten sam co w trybie demo aplikacji
// (HARDWARE.md, sekcja 5): Z(f) = Rs + Rct / (1 + j·2π·f·Rct·C).
export const RANDLES = { rs: 100, rct: 10_000, c: 100e-9 } as const; // Ω, Ω, F

/** Impedancja w omach: re = Z′, im = −Z″ (dodatnie dla celki pojemnościowej). */
export function impedance(f: number) {
  const w = 2 * Math.PI * f * RANDLES.rct * RANDLES.c;
  const d = 1 + w * w;
  return { re: RANDLES.rs + RANDLES.rct / d, im: (RANDLES.rct * w) / d };
}

/** Celka z suwakami w artykule o EIS: Rs szeregowo z (CPE ∥ (Rct + Warburg)). Ω, Ω, S·s^α, –, Ω/√s. */
export interface Cell { rs: number; rct: number; q: number; alpha: number; sigma: number }

/** Sztuczna celka zapisana jako Cell: α = 1 (zwykły kondensator), σ = 0 (bez dyfuzji). */
export const DUMMY_CELL: Cell = { rs: RANDLES.rs, rct: RANDLES.rct, q: RANDLES.c, alpha: 1, sigma: 0 };

/**
 * Impedancja celki z CPE i elementem Warburga, te same wzory co w aplikacji (ad5940_app src/analysis/circuit.ts):
 *   Z_W = σ·(1 − j)/√ω,  Y_CPE = Q·(jω)^α,  Z = Rs + 1/(Y_CPE + 1/(Rct + Z_W)).
 * re = Z′, im = −Z″, w omach.
 */
export function cellImpedance(c: Cell, f: number) {
  const w = 2 * Math.PI * f;
  const zw = c.sigma / Math.sqrt(w);
  const a = c.rct + zw, b = -zw; // Rct + Z_W = a + jb
  const m = a * a + b * b;
  const y = c.q * w ** c.alpha, t = (c.alpha * Math.PI) / 2;
  const gr = a / m + y * Math.cos(t), gi = -b / m + y * Math.sin(t);
  const g = gr * gr + gi * gi;
  return { re: c.rs + gr / g, im: gi / g };
}

/** Szczyt samego półokręgu (bez ogona dyfuzji), w Hz: 2πf = 1/(Rct·Q)^(1/α); dla α = 1 to 1/(2π·Rct·C). */
export const cellPeak = (c: Cell) => (c.rct * c.q) ** (-1 / c.alpha) / (2 * Math.PI);

/** Częstotliwość szczytu półokręgu: 1 / (2π·Rct·C) ≈ 159 Hz. */
export const F_PEAK = 1 / (2 * Math.PI * RANDLES.rct * RANDLES.c);
