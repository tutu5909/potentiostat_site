# potentiostat_site

Strona produktu potencjostatu AD5941 + RP2040: **https://potentiostat.wavecross.eu** (PL), **/en/** (EN).
Aplikacja jest osobno: https://app.potentiostat.wavecross.eu (repo `ad5940_app`).

Strona jest statyczna, zbudowana w [Astro](https://astro.build). Wynik to zwykłe pliki HTML z wklejonym CSS i kilkoma małymi skryptami (przekierowanie, motyw), bez frameworka w przeglądarce. Lighthouse: 100 w każdej kategorii, CI pilnuje progu 90.

## Gdzie co zmienić

| Co | Plik |
|---|---|
| Cena, dopisek „Cena końcowa – sprzedawca zwolniony z VAT”, skład zestawu, adresy, stan projektu, dostępność w schema.org | `src/config.ts` |
| Teksty PL i EN (nagłówki, FAQ, opisy, meta title/description) | `src/i18n/content.ts` |
| Porównanie z Rodeostat / Ossila / Sensit Smart | `src/data/comparison.ts` |
| Wygląd, kolory jasne i ciemne, fonty | `src/styles/site.css` |
| Układ sekcji | `src/components/Home.astro` |
| Model celki Randlesa (Rys. 1 i Tab. 1) | `src/data/randles.ts` |
| schema.org/Product | `src/seo.ts` |

**Cena** jest w jednej stałej `PRICE`. Strona, schema.org i obrazek podglądu linku biorą ją stamtąd. Sprzedawca jest zwolniony z VAT, więc nigdzie nie ma „netto” ani „net” (pilnuje tego test).

**Porównanie:** przy każdej wartości konkurencji jest komentarz z adresem strony producenta i datą sprawdzenia. Przy aktualizacji zmień wartość, komentarz i stałą `CHECKED` (data pod tabelą). Ceny konkurencji są bez VAT, tak jak podają je producenci, a pod tabelą jest o tym zdanie.

**Obrazek podglądu linku** (`public/og.png`, 1200×630, pokazuje się np. na Facebooku i LinkedInie) bierze cenę i wykres z gotowej strony. Po zmianie ceny wygeneruj go ponownie (potrzebny Playwright: `npm i -g playwright`):
```bash
npm run build
```
```bash
NODE_PATH=$(npm root -g) node scripts/make-og.mjs
```
```bash
npm run build
```

**Zdjęcia:** na razie są ramki rycin z podpisami (Rys. 2–4, `plate-frame` w `Home.astro`). Gdy będą zdjęcia płytki, wrzuć je do `src/assets/` i podmień `<div class="plate-frame">` na komponent `<Image>` z Astro. Astro samo zmniejszy pliki i zrobi wersje WebP. Podpisy są w `content.ts` (`figures.items`).

## Wygląd: karta katalogowa

Strona udaje kartę katalogową przyrządu pomiarowego. Kilka zasad, których warto się trzymać przy zmianach:

- **Siatka:** 12 kolumn. Lewe 3 to margines z numerem sekcji (01–07), reszta to treść. Podziały to linie włosowe 1 px; zaokrąglenia 0–2 px. Nie ma cieni, gradientów ani kart.
- **Fonty:** Karta Sans i Karta Mono, czyli IBM Plex Sans i Plex Mono (licencja SIL OFL 1.1) przycięte do łaciny, łaciny rozszerzonej (polskie znaki) i symboli jednostek (Ω, µ, ≤, →…). Nazwa jest zmieniona, bo licencja OFL zabrania używać nazwy „Plex” w zmodyfikowanej wersji. Pliki leżą w `public/fonts/` razem z `OFL.txt`. Żeby dodać znak, dopisz go w `scripts/subset-fonts.py` i uruchom skrypt (potrzebne `pip install fonttools brotli` i paczki npm `@ibm/plex-sans-variable` i `@ibm/plex-mono` rozpakowane do jednego katalogu):
  ```bash
  python3 scripts/subset-fonts.py /ścieżka/do/rozpakowanych/paczek
  ```
- **Liczby i jednostki:** wartości są w monospace, cyfry mają stałą szerokość, więc kolumny liczb się wyrównują. Między liczbą a jednostką jest wąska twarda spacja (U+202F, stała `N` w plikach z danymi), a minus to prawdziwy minus (−). Indeks dolny zapisujesz jako `R_ct` (zamienia go `Sub.astro`).
- **Polskie „sierotki”:** pojedyncze litery (a, i, o, u, w, z) łączą się z następnym słowem twardą spacją automatycznie (`fixOrphans` w `content.ts`).
- **Kolor:** jeden akcent, zielony sygnałowy (`#00704a` na papierze, `#3ee08f` na ciemnym tle, jak ślad oscyloskopu). Używaj go tylko do przebiegów na wykresach, linków i głównego przycisku. Wszystkie pary kolorów spełniają WCAG AA.
- **Ruch:** jedyna animacja to jednorazowe rysowanie wykresu na Rys. 1. Wyłącza ją systemowe ustawienie „ogranicz ruch”.

## Uruchomienie
Potrzebny Node.js 22 (co najmniej 22.23.4, tego wymaga Astro 7).
```bash
npm ci
```
```bash
npm run dev
```
Otwórz adres z konsoli (np. http://localhost:4321).

## Testy
```bash
npm run build
```
```bash
npm test
```
Testy sprawdzają przekierowanie starych linków (`tests/app-redirect.test.mjs`) i gotowe pliki w `dist/` (`tests/build.test.mjs`): SEO w `<head>`, hreflang, sitemap, schema.org, brak „netto”, przyciski i stopkę.

Lighthouse lokalnie (z przeglądarką Chrome lub Chromium):
```bash
npx lhci autorun
```
Jeśli lhci nie znajdzie przeglądarki, wskaż ją zmienną `CHROME_PATH=/ścieżka/do/chrome`.

## Przekierowanie starych linków do aplikacji
Do grudnia 2026 aplikacja działała pod `potentiostat.wavecross.eu`, więc w świecie krążą linki typu `https://potentiostat.wavecross.eu/?demo`. GitHub Pages nie umie przekierować po stronie serwera (kod 301), dlatego robi to skrypt `src/scripts/app-redirect.js`, wklejony na początek `<head>` strony PL, EN i 404. Zanim przeglądarka cokolwiek narysuje, przenosi na `https://app.potentiostat.wavecross.eu` z tymi samymi parametrami i kotwicą:

| Adres | Dokąd |
|---|---|
| `/?demo`, `/en/?demo`, `/?cokolwiek=1` | `app…/?demo`, `app…/?cokolwiek=1` |
| `/#licenses` | `app…/#licenses` |
| `/firmware/…`, `/assets/…` (strona 404) | ta sama ścieżka w aplikacji |
| `/?fbclid=…`, `/?utm_source=…`, `/?gclid=…` i inne parametry reklam | zostaje na stronie produktu |
| `/#faq`, `/#price` i inne kotwice strony | zostaje na stronie produktu |

Parametry reklam i mediów społecznościowych są pominięte celowo: link do strony produktu udostępniony na Facebooku dostaje `?fbclid=…` i bez tego wyjątku trafiłby do aplikacji. Listę takich parametrów ma stała `IGNORED` w skrypcie.

## Publikacja (GitHub Pages)
Każdy push do `main` uruchamia workflow `deploy` (`.github/workflows/deploy.yml`): build, testy i wgranie `dist/` na GitHub Pages. Gałęzie robocze i pull requesty sprawdza workflow `ci` (build, testy, Lighthouse), bez publikacji.

Jednorazowe ustawienia:
1. **DNS w panelu Hostido** (strefa `wavecross.eu`): rekord
   - typ: `CNAME`,
   - nazwa: `potentiostat`,
   - wartość: `tutu5909.github.io.` (z kropką na końcu, jeśli panel jej wymaga).

   Aplikacja ma osobny rekord `app.potentiostat` z tą samą wartością. GitHub rozpoznaje, którą stronę podać, po nazwie domeny.
2. **Settings → Pages → Build and deployment → Source: „GitHub Actions”.**
3. **Settings → Pages → Custom domain:** `potentiostat.wavecross.eu`, potem **Save**. Plik `public/CNAME` ma tę samą nazwę; przy publikacji przez Actions GitHub bierze domenę z ustawień, a plik jest dla porządku.
4. Gdy GitHub wystawi certyfikat (od kilku minut do godziny po ustawieniu DNS): zaznacz **Enforce HTTPS**.
5. Jeśli pierwszy `deploy` zatrzyma się na „Branch main is not allowed to deploy to github-pages”: **Settings → Environments → github-pages → Deployment branches** i dodaj `main`.

## Struktura
```
src/config.ts              cena, zestaw, adresy, stan projektu
src/i18n/content.ts        treść PL i EN
src/data/comparison.ts     porównanie z konkurencją (źródła i daty w komentarzach)
src/seo.ts                 schema.org/Product
src/scripts/app-redirect.js  przekierowanie starych linków do aplikacji
src/layouts/Base.astro     <head>: SEO, Open Graph, hreflang, skrypty
src/data/randles.ts        model celki Randlesa (wykres i tabela punktów)
src/components/            nagłówek, kolofon, strona główna, wykres Nyquista, piktogramy przebiegów
public/fonts/              Karta Sans / Karta Mono (IBM Plex, OFL) + tekst licencji
src/pages/                 /, /en/, 404, sitemap.xml
public/                    CNAME, robots.txt, favicon, og.png
scripts/make-og.mjs        generator obrazka podglądu linku
scripts/subset-fonts.py    przycinanie fontów do potrzebnych znaków
docs/screenshots/          zrzuty ekranu przed i po przeprojektowaniu
tests/                     testy (node --test)
```

## Licencja
© Miłosz Krzyżewski. Wszystkie prawa zastrzeżone. Fonty w `public/fonts/`: SIL Open Font License 1.1 (`public/fonts/OFL.txt`).
