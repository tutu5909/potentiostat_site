// Model sztucznej celki z obwodem Randlesa, ten sam co w trybie demo aplikacji
// (HARDWARE.md, sekcja 5): Z(f) = Rs + Rct / (1 + j·2π·f·Rct·C).
export const RANDLES = { rs: 100, rct: 10_000, c: 100e-9 } as const; // Ω, Ω, F

/** Impedancja w omach: re = Z′, im = −Z″ (dodatnie dla celki pojemnościowej). */
export function impedance(f: number) {
  const w = 2 * Math.PI * f * RANDLES.rct * RANDLES.c;
  const d = 1 + w * w;
  return { re: RANDLES.rs + RANDLES.rct / d, im: (RANDLES.rct * w) / d };
}

/** Częstotliwość szczytu półokręgu: 1 / (2π·Rct·C) ≈ 159 Hz. */
export const F_PEAK = 1 / (2 * Math.PI * RANDLES.rct * RANDLES.c);
