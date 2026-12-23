// Statystyki odwiedzin (GoatCounter, README: „Statystyki odwiedzin”).
// Base.astro wstawia ten kod jako ostatni skrypt w <body>, czyli po całej treści.
// Ładuje on public/js/count.js (kopia skryptu GoatCountera, trzymana u nas)
// asynchronicznie. count.js liczy wejście i kliknięcia w elementy z
// data-goatcounter-click: każde zapytanie idzie przez navigator.sendBeacon,
// więc ani strona, ani przejście pod link na nie nie czeka. Gdy adblock
// zablokuje skrypt albo zapytanie, nic się nie dzieje: przyciski działają tak
// samo i strona nie rzuca błędów.

/**
 * Czy to wejście ma trafić do statystyk?
 * - tylko produkcyjna domena: nie dev, nie testy na 127.0.0.1, nie podgląd;
 * - nie wejście, które od razu przechodzi do aplikacji (?demo, #licenses,
 *   stare pliki aplikacji): skrypt przekierowania w <head> oznacza je
 *   atrybutem data-to-app na <html>;
 * - nie wtedy, gdy przeglądarka blokuje localStorage: count.js czyta tam
 *   wyłącznik #toggle-goatcounter i bez dostępu rzuciłby błędem.
 */
function statsAllowed(loc, host, toApp, readStorage) {
  if (!host || !loc || loc.hostname !== host) return false;
  if (toApp) return false;
  try {
    readStorage();
  } catch (e) {
    return false;
  }
  return true;
}
