// Zdarzenia GoatCountera (README: „Statystyki odwiedzin”): nazwa w panelu → miejsce na stronie.
// count.js podpina kliknięcie do każdego elementu z data-goatcounter-click i wysyła je przez
// navigator.sendBeacon, więc link przechodzi od razu i nic na pomiar nie czeka.
import { GOATCOUNTER_CODE } from '../config';
import type { Lang } from '../i18n/content';

export const STATS_EVENTS = {
  'demo-hero': '„Wypróbuj demo” w pierwszym ekranie',
  'demo-nav': '„Wypróbuj demo” w nagłówku i w menu na telefonie',
  'demo-porownanie': '„Wypróbuj demo” pod osiami w Porównaniu',
  'demo-cena': '„Wypróbuj demo” w Cenie',
  'demo-pasek': '„Wypróbuj demo” w dolnym pasku na telefonie',
  'demo-artykul': '„Otwórz demo” na końcu artykułu o EIS',
  'lista-karta': '„Zapisz się na listę” w karcie produktu obok modelu',
  'lista-cena': '„Zapisz się na listę” w Cenie',
  aplikacja: '„Aplikacja ↗” w nagłówku, w menu na telefonie i w stopce',
} as const;

export type StatsEvent = keyof typeof STATS_EVENTS;

/**
 * Atrybuty zdarzenia dla linku. Tytuł (tekst przycisku i język strony) widać w panelu
 * GoatCountera obok nazwy; bez niego count.js wziąłby surowy HTML przycisku razem z ikoną.
 * Gdy statystyki są wyłączone (pusty GOATCOUNTER_CODE), nie dodaje niczego.
 */
export function track(name: StatsEvent, label: string, lang: Lang): Record<string, string> {
  if (!GOATCOUNTER_CODE) return {};
  return { 'data-goatcounter-click': name, 'data-goatcounter-title': `${label} · ${lang.toUpperCase()}` };
}
