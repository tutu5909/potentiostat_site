// Przebiegi w marginesie sekcji (linia sygnału). Wspólne dla Astro (ścieżka SVG
// liczona przy budowie) i dla skryptu (kropka „wiązki” na końcu rysowanej linii).
//
// Każdy kształt to funkcja u(t): t ∈ [0, 1] czas w prawo, u ∈ [0, 1] wychylenie
// w górę od linii bazowej. Wszystkie zaczynają się na linii bazowej (u = 0),
// bo w nią wchodzi odgałęzienie głównej linii.

export type ScopeShape = 'pulse' | 'sine' | 'bits' | 'triangle' | 'stairs' | 'chirp';

/** viewBox ekranu: 200 × 40, linia bazowa na dolnej krawędzi */
export const SCOPE = { w: 200, h: 40, top: 3 } as const;

const BITS = [0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1];

export function scopeU(shape: ScopeShape, t: number): number {
  const x = Math.min(1, Math.max(0, t));
  switch (shape) {
    case 'pulse': // skok potencjału: E1 → E2 → E1
      return x < 0.22 || x >= 0.78 ? 0 : 0.8;
    case 'sine': // pobudzenie EIS
      return 0.5 - 0.5 * Math.cos(2 * Math.PI * 3 * x);
    case 'bits': { // dane po USB (NRZ)
      const i = Math.min(BITS.length - 1, Math.floor(x * BITS.length));
      return BITS[i] * 0.8;
    }
    case 'triangle': { // CV: dwa cykle
      const c = (x * 2) % 1;
      return c < 0.5 ? c * 2 : 2 - c * 2;
    }
    case 'stairs': { // krok DAC
      const n = 8;
      return Math.min(n - 1, Math.floor(x * n)) / (n - 1);
    }
    case 'chirp': { // przemiatanie częstotliwości w skali log
      const k = 3;
      const phi = 2 * Math.PI * 7 * (Math.exp(k * x) - 1) / (Math.exp(k) - 1);
      return 0.5 - 0.5 * Math.cos(phi);
    }
  }
}

/** Punkty załamania kształtów schodkowych (pionowe krawędzie bez ukosów). */
function edges(shape: ScopeShape): number[] | null {
  if (shape === 'pulse') return [0.22, 0.78];
  if (shape === 'bits') return BITS.map((_, i) => i / BITS.length).slice(1);
  if (shape === 'stairs') return Array.from({ length: 7 }, (_, i) => (i + 1) / 8);
  if (shape === 'triangle') return [0.25, 0.5, 0.75];
  return null;
}

export function scopePath(shape: ScopeShape): string {
  const { w, h, top } = SCOPE;
  const X = (t: number) => (t * w).toFixed(2);
  const Y = (u: number) => (h - (h - top) * u).toFixed(2);
  const e = edges(shape);
  const pts: string[] = [];
  if (e) {
    // odcinki proste między krawędziami, krawędzie pionowe (albo wierzchołki trójkąta)
    const ts = [0, ...e, 1];
    if (shape === 'triangle') {
      for (const t of ts) pts.push(`${X(t)} ${Y(scopeU(shape, t))}`);
    } else {
      for (let i = 0; i < ts.length - 1; i++) {
        const u = scopeU(shape, (ts[i] + ts[i + 1]) / 2);
        pts.push(`${X(ts[i])} ${Y(u)}`, `${X(ts[i + 1])} ${Y(u)}`);
      }
      pts.unshift(`0 ${Y(0)}`);
    }
  } else {
    const n = 240;
    for (let i = 0; i <= n; i++) pts.push(`${X(i / n)} ${Y(scopeU(shape, i / n))}`);
  }
  return 'M' + pts.join(' L');
}
