// Przekierowanie starych linków do aplikacji.
//
// Do grudnia 2026 aplikacja działała pod https://potentiostat.wavecross.eu,
// a teraz działa pod https://app.potentiostat.wavecross.eu. Stare linki,
// np. /?demo, mają dalej prowadzić do aplikacji, z tymi samymi parametrami.
//
// GitHub Pages nie robi przekierowań po stronie serwera, więc robi to ten
// skrypt: Astro wkleja go na początek <head> strony głównej (PL i EN)
// i strony 404, zanim przeglądarka cokolwiek narysuje.
//
// Plik jest zwykłym skryptem (bez import/export), żeby dało się go wkleić
// do <script is:inline>. Testy: tests/app-redirect.test.mjs.

/**
 * Zwraca adres w aplikacji, na który trzeba przejść, albo null.
 * @param {{pathname: string, search: string, hash: string}} loc  window.location
 * @param {string} appOrigin  np. "https://app.potentiostat.wavecross.eu"
 */
function appRedirectTarget(loc, appOrigin) {
  // Parametry dodawane przez reklamy, media społecznościowe i analitykę.
  // Link do strony produktu udostępniony na Facebooku dostaje ?fbclid=…
  // i NIE może przez to wylądować w aplikacji. campaign, src i source to
  // (obok utm_*) parametry kampanii i źródła wejścia, które czyta GoatCounter:
  // takie wejście zostaje na stronie i trafia do statystyk razem ze źródłem.
  // Aplikacja czyta tylko ?demo, więc żadna z tych nazw jej nie dotyczy.
  var IGNORED = /^(utm_[a-z0-9_]*|campaign|src|source|fbclid|gclid|gbraid|wbraid|dclid|msclkid|yclid|twclid|ttclid|igshid|mc_cid|mc_eid|_ga|_gl|ref|srsltid|li_fat_id)$/i;
  // Kotwice aplikacji (np. #licenses otwiera okno licencji).
  // Kotwice strony produktu (#faq, #cena…) zostają na miejscu.
  var APP_HASHES = ['#licenses'];
  // Pliki, które aplikacja publikowała pod starym adresem (firmware, build).
  var APP_PATHS = /^\/(firmware|assets)\//;

  var search = loc.search || '';
  var hash = loc.hash || '';
  var pathname = loc.pathname || '/';

  var appParam = false;
  if (search.length > 1) {
    var parts = search.slice(1).split('&');
    for (var i = 0; i < parts.length; i++) {
      var raw = parts[i].split('=')[0];
      if (!raw) continue;
      var key;
      try {
        key = decodeURIComponent(raw.replace(/\+/g, ' '));
      } catch (e) {
        key = raw;
      }
      if (!IGNORED.test(key)) {
        appParam = true;
        break;
      }
    }
  }

  var appHash = APP_HASHES.indexOf(hash) !== -1;
  var appPath = APP_PATHS.test(pathname);
  if (!appParam && !appHash && !appPath) return null;

  // /en/?demo też idzie do głównej strony aplikacji.
  return appOrigin + (appPath ? pathname : '/') + search + hash;
}
