# potentiostat_site

Strona produktu potencjostatu AD5941 + RP2040: **https://potentiostat.wavecross.eu** (PL), **/en/** (EN).
Aplikacja jest osobno: https://app.potentiostat.wavecross.eu (repo `ad5940_app`).

Strona jest statyczna, zbudowana w [Astro](https://astro.build). Wynik to zwykłe pliki HTML z wklejonym CSS i małymi skryptami bez frameworka. Obok treści, w scenie po prawej, jest model 3D płytki sterowany scrollem (three.js, ładowany dopiero po treści) i karta produktu. Lighthouse lokalnie: 98–100 w każdej kategorii, CI pilnuje progu 90.

## Gdzie co zmienić

| Co | Plik |
|---|---|
| Cena, dopisek „Cena końcowa – sprzedawca zwolniony z VAT”, skład zestawu, adresy, stan projektu, dostępność w schema.org | `src/config.ts` |
| Teksty PL i EN (nagłówki, FAQ, opisy, meta title/description) | `src/i18n/content.ts` |
| Porównanie z Rodeostat / Ossila / Sensit Smart / GalvanoPlot GX112 | `src/data/comparison.ts` |
| Kolory jasne i ciemne, typografia, rozmiary, czasy przejść (tokeny) | `src/styles/tokens.css` |
| Przyciski, linki, nawigacja, menu, akordeon, tabele (komponenty) | `src/styles/components.css`, `src/components/ui/` |
| Wygląd sekcji | `src/styles/site.css` |
| Fonty (@font-face i zapasowe kroje o dopasowanych metrykach) | `src/styles/fonts.css` |
| Układ sekcji | `src/components/Home.astro` |
| Model celki Randlesa (Rys. 1) | `src/data/randles.ts` |
| Model 3D płytki, elementy do podpisów (U1, J2…) | `assets-src/kicad/`, `src/data/board.ts` (niżej: „Model 3D płytki”) |
| Statystyki odwiedzin: kod GoatCountera (pusty = wyłączone), zdarzenia przycisków | `src/config.ts` (`GOATCOUNTER_CODE`), `src/data/stats.ts` (niżej: „Statystyki odwiedzin”) |
| Ujęcia kamery w każdej sekcji | `src/data/shots.ts` |
| Kształty przebiegów w sekcji Techniki | `src/data/techniques.ts` |
| Zasady odbioru strony, storyboard, test 5 sekund | `docs/UX-ZASADY.md`, `docs/STORYBOARD.md`, `docs/TEST-5S.md` |
| schema.org/Product | `src/seo.ts` |

**Cena** jest w jednej stałej `PRICE`. Strona, meta, schema.org i obrazek podglądu linku biorą ją stamtąd. Sprzedawca jest zwolniony z VAT, więc nigdzie nie ma „netto” ani „net” (pilnuje tego test).
- `amount` to kwota. `from: true` dopisuje „od” / „from”, a w schema.org zamienia `Offer` z `price` na `AggregateOffer` z `lowPrice`. Teraz `from: false`: jedna kwota, „450 €”.
- `planned` to dopisek „planowana cena” / „planned price”. Stoi przy każdej kwocie: w hero, w Cenie, w karcie sceny, w dolnym pasku na telefonie, w porównaniu (w tabeli „planowana cena końcowa”, bo obok są ceny bez VAT), w meta i na `og.png`. Po otwarciu sprzedaży wpisz pusty napis: dopisek zniknie wszędzie. Pilnuje tego test: każda kwota na stronie ma dopisek.
- `note` („Cena końcowa – sprzedawca zwolniony z VAT”) stoi pod kwotą w Cenie i w karcie sceny.

**Zestaw** (`KIT`) nie ma kabla USB-C. Pod listą i w FAQ stoi to samo zdanie (`CABLE` w `src/i18n/content.ts`): „Potrzebujesz kabla USB-C do przesyłania danych, nie tylko do ładowania.” Kabel tylko do ładowania nie ma żył danych, więc komputer nie zobaczy przez niego płytki.

**Podpis pod modelem w Cenie** („Render płytki bez obudowy.”, bo zestaw ma obudowę, a render nie) stoi tuż pod płytką, a nie na dole kwadratu modelu. Miejsce ustawia `--cap-at` przy `.price-fig` w `src/styles/site.css` (71 % wysokości kwadratu). W ujęciu finałowym płytka kończy się na 65 %. Model rysuje się tylko nad podpisem: WebGL przycina go do górnej krawędzi podpisu (`stage.ts`), a statyczny render ucina pusty dół kwadratu (`clip-path`). Po zmianie ujęcia `price` w `src/data/shots.ts` sprawdź `--cap-at`: test kadru wymaga płytki co najmniej 2 px nad podpisem, a podpisu najwyżej 80 px pod płytką.

**Porównanie:** przy każdej wartości konkurencji jest komentarz z adresem strony producenta i datą sprawdzenia. Przy aktualizacji zmień wartość, komentarz i stałą `CHECKED` (data pod tabelą). Ceny konkurencji są bez VAT, tak jak podają je producenci, a pod tabelą jest o tym zdanie. GalvanoPlot nie podaje, czy cena GX112 (950 €) jest z VAT, więc w tabeli i w tym zdaniu jest to zaznaczone. Pole `chart: false` zostawia urządzenie tylko w tabeli, bez znacznika na osiach: tak jest z GX112, bo jego 1,5 mA na osi prądu leży między 1 a 3 mA i podpisy nachodziłyby na siebie.

**Obrazek podglądu linku** (`public/og.png`, 1200×630, pokazuje się np. na Facebooku i LinkedInie) bierze cenę z gotowej strony, a render płytki z klatki kluczowej hero (`public/frames/`). Po zmianie ceny albo modelu wygeneruj go ponownie (potrzebny Playwright: `npm i -g playwright`):
```bash
npm run build
```
```bash
NODE_PATH=$(npm root -g) node scripts/make-og.mjs
```
```bash
npm run build
```

**Zrzuty aplikacji** (sekcja „Start”) robi skrypt z trybu demo aplikacji `ad5940_app`: tryb prosty, `?demo`, bez okna przewodnika, PL i EN, jasny i ciemny motyw aplikacji (strona pokazuje ten, który pasuje do jej motywu). Krok 2 to panel techniki (EIS z gotowym ustawieniem „Test: celka Randlesa” i parametrami); na ekranach szerszych niż telefon razem z wykresem obok, jeszcze przed pomiarem (okno aplikacji 1181 px, najwęższe z układem trzech kolumn, więc kadr ma 835 px, prawie tyle co kolumna tekstu). Na telefonie zostaje sam panel, bo szeroki kadr byłby tam za drobny. Krok 3 to gotowy wykres EIS. Kadr to całe panele z 16 px tła aplikacji dookoła, więc nic nie jest ucięte, a na stronie zrzut nigdy nie jest powiększony. Pliki: `public/shots/{pl,en}-{setup,setup-wide,result}-{light,dark}-{1x,2x}.webp`; wymiary kadrów i wersja aplikacji, z której są: `src/data/app-shots.json`. Po zmianie wyglądu aplikacji (pomiar w demo trwa ok. 2 min):
```bash
cd ../ad5940_app && npm ci && npm run build && cd -
```
```bash
NODE_PATH=$(npm root -g) node scripts/app-shots.mjs --app ../ad5940_app/dist
```

## Wygląd

Papier, tusz, linie włosowe i model płytki w scenie obok treści. Kilka zasad, których warto się trzymać przy zmianach (uzasadnienie i źródła: `docs/UX-ZASADY.md`):

- **Siatka i scena:** 12 kolumn. Na komputerze (≥ 1200 px) treść stoi w kolumnach 1–7 od lewego marginesu, a w kolumnach 8–12 jest scena (`Scene.astro`, `<aside aria-label="Produkt">`): model u góry i karta produktu u dołu, przyklejone pod nawigacją. Model rysuje się tylko w prostokącie swojego miejsca, więc tekst nigdy na nim nie leży. Karta ma stałą wysokość (`--card-h`, 304 px: mieści zgodę RODO w trzech liniach przy 1200 px po angielsku); jedna linia zmienia się z sekcją (`src/scripts/scene.ts`), a każde zdanie w niej wynika z `config.ts` albo `comparison.ts`. Po otwarciu szerokiej tabeli (Specyfikacja, Porównanie) scena gaśnie, a tabela dostaje całą szerokość. Od sekcji Cena sceny nie ma, a finał to największe ujęcie płytki obok ceny. Tablet i telefon (< 1200 px): bez sceny, model w hero i jako pas przypięty w Budowie, dolny pasek z ceną. Trzy poziomy tła (tło, powierzchnia, powierzchnia podniesiona) różnią się tylko jasnością; podziały to linie włosowe 1 px. Nie ma cieni pod interfejsem, gradientów ani „szkła”; miękki cień i światło studyjne ma tylko model.
- **Struktura sekcji:** etykieta (wersaliki, szerokość 125 %) → H2 (do 7 słów, najważniejsze słowo na początku) → jedno zdanie (do 25 słów) → wizual → szczegóły w rozwijanym bloku. Same H2 czytane po kolei mają opowiadać o produkcie. Budżet: 450 widocznych słów na język (pilnuje test).
- **Fonty:** dwa kroje GitHuba, oba na licencji SIL OFL 1.1. **Mona Sans** do wszystkiego (nagłówki, tekst, nawigacja, przyciski, etykiety, tabele); charakter daje oś szerokości: H1 600 / szerokość 112 %, H2 560 / 104 %, etykiety 600 / 125 % wersalikami. **Monaspace Neon** tylko w odczycie przy wykresie (f, Z′, −Z″) i we fragmentach kodu (`<code>`); test pilnuje, żeby nie pojawił się nigdzie indziej. Pliki są przycięte (łacina + łacina rozszerzona A, czyli polskie znaki, i symbole jednostek) i mają zmienione nazwy „Fala Sans” i „Fala Mono”, bo licencje zastrzegają nazwy „Mona” i „Monaspace” dla wersji zmodyfikowanych. Znaki, których Mona Sans nie ma (Ω, Δ, ′, ″, ∥, ↗), dochodzą z Monaspace Neon przez `unicode-range`; ich grubość idzie za `font-weight`, a szerokość za `font-stretch` (Ω ma ok. 0,9 szerokości „O” od tekstu po H1), więc w dużym stopniu nie odstają od liter. Jedna poprawka w samej Mona Sans: pauza (—) jest wydłużona do 2× półpauzy, bo w oryginale wygląda jak półpauza. Zapasowe kroje (Arial z dopasowanymi `size-adjust` i `ascent-override`) sprawiają, że wczytanie fontu nie przesuwa układu. Pliki leżą w `public/fonts/` razem z tekstami licencji `OFL-MonaSans.txt` i `OFL-Monaspace.txt`. Żeby dodać znak, dopisz go w `scripts/subset-fonts.py` i uruchom skrypt (instrukcja pobrania oryginałów jest na początku skryptu; potrzebne `pip install fonttools brotli`):
  ```bash
  python3 scripts/subset-fonts.py /ścieżka/do/katalogu/z/oryginałami
  ```
- **Liczby i jednostki:** wszędzie zwykłe (proporcjonalne) cyfry Mona Sans, także w tabelach, dużych liczbach i cenie. Cyfry tabelaryczne Mona Sans mają przekreślone zero i „1” ze stopką, więc ich nie używamy (podzbiór fontu nawet ich nie zawiera, a test sprawdza, że nigdzie nie ma `tabular-nums`). Stała szerokość jest tylko tam, gdzie liczba zmienia się w miejscu: w odczytach przy wykresach (Monaspace) i w efekcie „odczytu” w Specyfikacji, który rysuje losowe cyfry dokładnie w miejscach cyfr wyniku, więc pole od początku ma szerokość wyniku i nic obok nie drga. Jednostki są przygaszone (komponent `Num.astro`). W etykietach pisanych wersalikami jednostka zostaje w oryginalnej wielkości liter (`.nocase`: mA, nie MA). Między liczbą a jednostką jest wąska twarda spacja (U+202F, stała `N` w plikach z danymi), a minus to prawdziwy minus (−). Indeks dolny zapisujesz jako `R_ct` (zamienia go `Sub.astro`).
- **Polskie „sierotki”:** pojedyncze litery (a, i, o, u, w, z) łączą się z następnym słowem twardą spacją automatycznie (`fixOrphans` w `content.ts`).
- **Kolor:** jeden akcent, zielony sygnałowy (`#00704a` na papierze, `#3ee08f` na ciemnym tle, jak ślad oscyloskopu). Tylko na przyciskach głównej akcji (`.btn-primary`) i na danych (przebiegi, wykresy, nasz znacznik w porównaniu). Linki są w kolorze tekstu. Na ekranie może być najwyżej jeden zielony przycisk (pilnuje test). Wszystkie pary kolorów spełniają WCAG AA (axe-core w obu motywach).
- **Przyciski i cele dotyku:** jeden zestaw komponentów w `src/components/ui/` (Button, ExtLink, Segmented, ThemeToggle, Accordion, Num, Icon) i jedno zaokrąglenie 8 px. Przycisk główny ma 48 px wysokości, w hero i w cenie 52 px, w pasku nawigacji 40 px (z obszarem dotyku 44 px); każdy inny cel co najmniej 44 px. Etykieta mówi, co się stanie („Wypróbuj demo”, „Zapisz się na listę”). Wszystkie stany (najechanie, wciśnięcie, fokus, wyłączony) w obu motywach pokazuje katalog komponentów: `npm run dev` i adres `/dev/components` (strona istnieje tylko w trybie deweloperskim, nie trafia do `dist/` ani do sitemap; zrzuty: `docs/components-light.png`, `docs/components-dark.png`).

## Język ruchu

Ruch ma prowadzić do celu albo coś tłumaczyć. Jeśli nie pomaga szybciej zrozumieć produktu, wypada.

- **Rodzaje ruchu (tylko trzy):**
  - **skan:** odsłonięcie przez `clip-path`, np. wejście H2;
  - **wejście tekstu:** krótkie, tekst czytelny najpóźniej 400 ms po wejściu;
  - **scrub:** stan zależny od pozycji przewinięcia, tylko w scenach (model w scenie, techniki).
- **Tokeny w `tokens.css`:**
  - `--dur-ui` 180 ms (stany przycisków i linków), `--dur-1` 150 ms, `--dur-2` 300 ms, `--dur-3` 600 ms; przy „ogranicz ruch” wszystkie 0 ms;
  - `--ease-out` cubic-bezier(0.16, 1, 0.3, 1), `--ease-in-out` cubic-bezier(0.65, 0, 0.35, 1).
- **Animuje się tylko** `transform`, `opacity` i `clip-path`, plus `stroke-dashoffset` w liniach SVG.
- **Jedna główna animacja na ekranie.** Nic nie rusza się pod czytanym tekstem: model stoi w scenie po prawej, a powolny obrót jest tylko w hero i w finale.
- **Zakazane:**
  - przejmowanie scrolla (scroll-jacking) i biblioteki „gładkiego scrolla”;
  - preloader, własny kursor, liczniki od zera;
  - gradienty, plamy (blobs), glassmorphism, cienie;
  - pętle przy tekście.
- **Przejścia:** zmiana języka PL ↔ EN przez View Transitions, zmiana motywu odsłania się kołem od przycisku. Obie tylko w przeglądarkach, które to umieją.
- **„Ogranicz ruch” (prefers-reduced-motion):** wszystko statyczne. Zamiast WebGL są statyczne rendery płytki z numerami, zamiast oscyloskopu siatka 7 technik, wykres od razu pełny. Bez JS jest tak samo. Tę samą siatkę technik dostaje niskie okno poniżej 1200 px (telefon w poziomie, wysokość < 600 px), bo przypięty ekran oscyloskopu się w nim nie mieści.
- **Wydajność:**
  - model rysuje się tylko, gdy coś się zmienia;
  - DPR najwyżej 2 (1,5 na telefonie);
  - pauza, gdy karta jest niewidoczna;
  - three.js ładuje się po zdarzeniu `load`, w wolnej chwili przeglądarki.
  - Bez GPU (programowy renderer, np. SwiftShader), przy oszczędzaniu danych, małej pamięci albo < 4 rdzeniach strona używa sekwencji klatek WebP zamiast WebGL. Przy CPU spowolnionym 4× klatki trzymają 60 fps.
  - Telefony i tablety (ekran dotykowy, `pointer: coarse`) też dostają klatki, a model GLB się nie pobiera:
    - model z KiCada ma 217 tys. trójkątów (1,4 MB) i w hero obraca się bez przerwy, więc słaba karta graficzna rysowałaby go co klatkę;
    - przed pobraniem modelu nie da się sprawdzić, czy telefon da radę.

    Pomiar (ekran 412×823 jak w Lighthouse, CPU 4×): z klatkami scena jest gotowa po 0,7 s, hero ma 60 fps, a przewijanie przebiega bez długich zadań. W WebGL start trwał 3,2 s, wątek był zablokowany łącznie 4,2 s, a hero miało 9 fps. Ten pomiar powstał bez karty graficznej, więc dla prawdziwego telefonu z GPU wypada za nisko, ale kierunek jest jasny.
- **Wymuszenie trybu do testów:** w konsoli przeglądarki `localStorage.stage = 'gl'` (albo `'frames'`, `'static'`) i odśwież; `delete localStorage.stage` przywraca automat. Parametr w adresie się nie nadaje, bo każdy nieznany parametr przekierowuje do aplikacji.

## Model 3D płytki

Na stronie jest model z KiCada: `assets-src/kicad/ad5940board/board.glb` (eksport ze `scripts/export-kicad.ps1`). W repo jest tylko ten plik; reszta eksportu (`board-only.glb`, `components.glb`, rendery PNG, płytki panelu i celki testowej) nie jest stronie potrzebna.

Po zmianie płytki w KiCadzie:

1. W folderze projektu KiCad (Windows, KiCad 9+):
   ```powershell
   powershell -ExecutionPolicy Bypass -File ścieżka\do\scripts\export-kicad.ps1
   ```
2. Skopiuj wynik (`export-web\ad5940board\board.glb`) do `assets-src/kicad/ad5940board/board.glb`.
3. Przygotuj model i przerenderuj klatki:
   ```bash
   npm run model
   ```
   Komenda uruchamia `scripts/prepare-glb.mjs`, który:
   - ustawia płytkę tak jak strona: milimetry, Y w górę, środek płytki w (0, 0, 0), złącze DE-9 od przodu;
   - składa kilkanaście tysięcy kawałków siatki w kilkadziesiąt wywołań rysowania: warstwy płytki, osobno elementy z `src/data/board.ts` (U1, U2, U6, J1, J2, J3: widok rozstrzelony i numery części) i reszta elementów;
   - pomija spód płytki i elementy nieobsadzane fabrycznie (J4, złącze SWD);
   - nazywa materiały (soldermaska, miedź, pady, sitodruk…), po tych nazwach scena dobiera materiały studyjne;
   - wypisuje wymiary płytki i położenie elementów do porównania z `src/data/board.ts`;
   - kompresuje model (meshopt) do `public/models/board.glb`, limit 2 MB.

   Potem uruchamia `scripts/render-frames.mjs`, który renderuje klatki WebP (6 na każde przejście między ujęciami) i pozycje części do `public/frames/` (potrzebny Playwright: `npm ci` go instaluje).
4. Jeśli płytka zmieniła wymiary albo elementy się przesunęły, przepisz wypisane wartości do `BOARD` i `PARTS` w `src/data/board.ts` i dopasuj kadry:
   ```bash
   NODE_PATH=$(npm root -g) node scripts/fit-shots.mjs
   ```
   Skrypt liczy obrys płytki w każdym ujęciu (także przy powolnym obrocie) i podaje `target` i `size` do `src/data/shots.ts`: płytka w środku kwadratu, zajmuje 86 % jego boku. Zbliżenie na AD5941 w Technikach jest celowe i skrypt go nie rusza. Po zmianie kadrów uruchom ponownie `npm run model`, a test w przeglądarce sprawdzi, że przy 1280, 1440 i 1920 px płytka nigdzie nie jest ucięta.
5. Wygeneruj ponownie obrazek podglądu linku (`scripts/make-og.mjs`, wyżej): pokazuje klatkę hero.

Przy wczytaniu `src/scripts/stage-gl.ts` sam:
- normalizuje model: metry → mm, oś Z w górę → Y w górę, środek płytki w (0, 0, 0);
- podmienia materiały na studyjne (rozpoznaje je po nazwie z `prepare-glb.mjs` albo po kolorze):
  - satynowa, półprzezroczysta soldermaska nad miedzią, więc ścieżki prześwitują jak na prawdziwej płytce;
  - złote pady ENIG;
  - biały sitodruk;
  - czarne tworzywo złącz;
  - metal obudów i pinów.

Światło studyjne bez pliku HDRI (RoomEnvironment), tone mapping AgX. Ujęcia kamery: `src/data/shots.ts`.

**Kolory płytki** (`studioMaterial` w `src/scripts/stage-gl.ts`): AgX z założenia tłumi nasycenie, więc barwy bazowe są o 15–20 % bardziej nasycone (chroma OKLCH, ten sam odcień i jasność), a soldermaska ma mało białego połysku (to on szarzył zieleń). Na renderze chroma maski to ok. 0,05, a przycisk strony (`#00704a`) ma 0,107: płytka jest żywa, ale spokojniejsza od akcentu. Po każdej zmianie kolorów uruchom `node scripts/render-frames.mjs`, a potem `npm run build` i `node scripts/make-og.mjs`: klatki i og.png biorą kolory z tej samej sceny.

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
Testy sprawdzają przekierowanie starych linków (`tests/app-redirect.test.mjs`), gotowe pliki w `dist/` (`tests/build.test.mjs`): SEO w `<head>`, hreflang, sitemap, schema.org (`Offer` z `price`), brak „netto”, cenę z dopiskiem „planowana cena” przy każdej kwocie i bez „od”, zestaw bez kabla USB-C z dopiskiem o kablu do danych, FAQ (VAT i cło poza UE, wyrób medyczny), podpis pod modelem w Cenie, przyciski i stopkę, zgodę RODO z linkiem do `#privacy` przy obu przyciskach listy, a w Technikach wykres EIS (obie osie w tej samej skali, półokrąg na 80 ± 2 % szerokości pola, końce na osi Z′), oraz statystyki (`tests/stats.test.mjs`): warunki ładowania skryptu, niezmieniony `count.js`, zdarzenia przy przyciskach i sekcję „Prywatność” (statystyki i informację RODO o liście zainteresowanych: administrator, podstawa, okres, odbiorca, prawa, UODO).

Testy w przeglądarce (`tests/browser.test.mjs`, Playwright + Chromium):
```bash
npm run test:browser
```
Sprawdzają:
- jeden H1 i H2 w każdej sekcji, bez przeskoków poziomów;
- najwyżej 450 widocznych słów na język (grudzień 2026: PL 433, EN 449, więc po angielsku zostało mało miejsca); zgoda RODO przy przyciskach listy (`.consent`) się nie liczy, tak jak stopka;
- że bez JS i przy „ogranicz ruch” cała treść jest widoczna;
- axe-core bez błędów w motywie jasnym i ciemnym;
- CLS < 0,02 przy przewinięciu całej strony, razem z wczytywaniem fontów;
- najwyżej jeden zielony przycisk na ekranie (co 1/3 wysokości okna przez całą stronę, komputer i telefon);
- że treść nigdy nie nachodzi na model, kartę w scenie ani dolny pasek (12 pozycji scrolla; 1440 i 1280 px, telefon; WebGL i klatki). Prostokąty, w których płótno narysowało model, `stage.ts` odkłada po każdej klatce w `stageClips` na elemencie `[data-stage-fx]`;
- Techniki (1440, 1280 i 1024 px, telefon; WebGL i klatki): na początku, w środku i pod koniec odcinka każdej z 7 technik jej wykres stoi w pełni widoczny (bez przejścia, w oknie, nad dolnym paskiem), a model go nie zasłania; EIS stoi co najmniej 1,5 raza dłużej niż techniki w środku, OCP nie krócej; na komputerze najazd na AD5941 kończy się przed przypięciem sekcji. Odcinki osi czasu `tech.ts` odkłada w `techTimeline` na sekcji `#tech`, a bieżące ujęcie i przejrzystość modelu daje `stageNow()` na `[data-stage-fx]`;
- Sygnał z DE-9 (1440, 1280 i 1024 px, telefon; WebGL i klatki): w hero podpis „sygnał → WE” stoi 4–12 px od pionowego odcinka linii, co najmniej 40 px od złącza, a pod nim (zrzut bez nakładki) jest samo tło; w Cenie jest sama linia, bez podpisu, kończy się na prawej krawędzi „Wypróbuj demo” w połowie wysokości i nie przechodzi przez przyciski ani pod nimi.
- Kadr modelu (1280, 1440 i 1920 px; WebGL i klatki; 1280 px także z prawdziwym paskiem przewijania): w każdym ujęciu poza celowym zbliżeniem w Technikach płytka jest cała, co najmniej 2 px od krawędzi obszaru, w którym model może się narysować (wycinka płótna i okno, w trybie klatek także kwadrat klatki, przycięty przez `clip-path`). Test robi zrzut z samym modelem i bez niego; różnica to obrys płytki. W Cenie sprawdza też podpis „Render płytki bez obudowy”: 4–80 px pod płytką, środkiem pod nią.
- tryb sceny: komputer z kartą graficzną dostaje WebGL i pobiera model, telefon i tablet (ekran dotykowy) dostają klatki i modelu nie pobierają. Na CI nie ma karty graficznej, więc test podstawia jej nazwę oraz 8 rdzeni i 8 GB;
- Krok 2 w sekcji „Start” (1440 i 1280 px, tablet, telefon): na szerszych ekranach wczytuje się kadr z panelem i wykresem obok i wypełnia kolumnę kroku, na telefonie sam panel; zrzut nie jest powiększony ani pomniejszony o więcej niż 20 %.
- Specyfikacja (360–1920 px, PL i EN): „0,1 Hz – 200 kHz” mieści się w jednej linii (pole ma dwie kolumny), a każdy wiersz siatki liczb jest wypełniony do końca.
- że Monaspace jest tylko w odczytach i w kodzie, a cyfry Mona Sans są zwykłe;
- że efekt „odczytu” w Specyfikacji niczego nie przesuwa;
- dolny pasek na telefonie: 56–64 px, pojawia się po hero, chowa się w Cenie i w stopce;
- brak przewijania w poziomie na 360, 390 i 820 px i żaden tekst poza oknem (także w rozwiniętych blokach i w podpowiedziach na osiach porównania);
- brak przewijania w poziomie z prawdziwym paskiem przewijania (jak w Windows i Linuksie), od 800 do 2560 px, PL, EN i strona 404, przez całą długość strony. Playwright domyślnie chowa paski (`--hide-scrollbars`), a wtedy `100vw` równa się szerokości okna i błąd znika, więc te testy mają osobną przeglądarkę z paskiem. Przy błędzie test podaje element, z którego coś wystaje. Dlatego w CSS nie ma `100vw` (liczy pasek): tło na całą szerokość robi cień (`box-shadow`), który nie wpływa na przewijanie. `html { overflow-x: clip }` to tylko zabezpieczenie na ułamki piksela przy powiększeniu; test mierzy `scrollWidth`, który widzi wszystko, co wystaje, mimo przycięcia;
- nawigację: najwyżej 5 pozycji, działający link „Przejdź do treści”, menu na telefonie zamykane Esc z powrotem fokusu;
- statystyki (produkcyjna domena udawana przez `page.route`, GoatCounter i aplikacja to zaślepki): poza produkcją nic nie idzie do GoatCountera; wejście liczy się raz, razem ze źródłem wejścia i parametrami `utm`; `?demo` i `#licenses` przechodzą do aplikacji bez liczenia; każdy z 11 przycisków i linków wysyła swoje zdarzenie w chwili kliknięcia i nie wstrzymuje przejścia (komputer i telefon); przy zablokowanym `count.js` albo zablokowanych zapytaniach strona działa bez błędów; `#toggle-goatcounter` wyłącza liczenie;
- rozmiar JS bez three.js (≤ 120 KB gzip, razem z `count.js`), modelu (≤ 2 MB) i klatek (≤ 1 MB).

Testy zależne od sceny po każdym przewinięciu czekają, aż scena dogoni scroll: model jest wczytany, a kamera i przenikanie modelu stoją na celu (`stageNow().settled` na `[data-stage-fx]`). Limit to 15 s. Stały czas oczekiwania nie wystarcza, bo na CI nie ma karty graficznej: WebGL liczy tam procesor, a jedna klatka z modelem z KiCada trwa około 300 ms.

Jeśli Chromium z Playwright nie jest zainstalowany: `npx playwright install chromium` albo `CHROMIUM_PATH=/ścieżka/do/chrome`.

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

Parametry reklam i mediów społecznościowych są pominięte celowo: link do strony produktu udostępniony na Facebooku dostaje `?fbclid=…` i bez tego wyjątku trafiłby do aplikacji. Tak samo parametry kampanii i źródła, które czyta GoatCounter (`campaign`, `src`, `source`, obok `utm_*` i `ref`). Listę takich parametrów ma stała `IGNORED` w skrypcie. Wejścia przekierowane do aplikacji nie trafiają do statystyk (niżej).

## Statystyki odwiedzin (GoatCounter)
Strona liczy wejścia i kliknięcia w [GoatCounter](https://www.goatcounter.com), kod strony `potentiostat` (panel: https://potentiostat.goatcounter.com). Bez ciasteczek i bez publicznego licznika na stronie. Co i po co zbieramy, mówi sekcja „Prywatność” w stopce (`colophon.privacy*` w `src/i18n/content.ts`), napisana na podstawie [polityki prywatności GoatCountera](https://www.goatcounter.com/help/privacy) z 8 czerwca 2025.

- **Wyłączenie:** `GOATCOUNTER_CODE = ''` w `src/config.ts`. Strona nie dostaje wtedy skryptu, znaczników zdarzeń ani akapitu o statystykach. Sekcja „Prywatność” zostaje z informacją RODO o liście zainteresowanych (`colophon.privacyList`).
- **Skrypt u nas:** `public/js/count.js` to niezmieniona kopia `https://gc.zgo.at/count.js` (licencja ISC, pobrana 22 grudnia 2026, SHA-256 `792b7abd26c1fb6ae62906833e09a301251e2641816e69e4f95aba518f3fe3f0`; test pilnuje sumy). Ładuje go ostatni skrypt w `<body>` (`src/scripts/stats-loader.js`), asynchronicznie, po całej treści. Aktualizacja: pobierz nowy plik i wpisz jego sumę tutaj i w `tests/stats.test.mjs`.
- **Tylko produkcja:** skrypt ładuje się wyłącznie na `potentiostat.wavecross.eu`. W `npm run dev` nie ma go wcale, a w testach i w `npm run preview` (127.0.0.1) zatrzymuje go warunek domeny.
- **Wejścia do aplikacji:** `/?demo`, `/#licenses` i stare pliki aplikacji od razu przechodzą do aplikacji i nie są liczone jako wizyta. Aplikacja nie ma statystyk.
- **Źródło wejścia i kampanie:** GoatCounter dostaje adres strony, z której ktoś przyszedł, i parametry adresu: kampanię z `utm_campaign` albo `campaign`, źródło z `utm_source`, `ref`, `src` albo `source`. Ścieżka w statystykach jest bez parametrów (`/`, `/en/`), bo `count.js` bierze adres kanoniczny.
- **Pomiar nie opóźnia linków:** `count.js` wysyła zdarzenie przez `navigator.sendBeacon` w chwili kliknięcia i niczego nie wstrzymuje. Gdy adblock zablokuje skrypt albo zapytania, przyciski działają tak samo.

Zdarzenia (`src/data/stats.ts`). W panelu mają tytuł z tekstem przycisku i językiem strony, np. „Wypróbuj demo · PL”:

| Zdarzenie | Gdzie |
|---|---|
| `demo-hero` | „Wypróbuj demo” w pierwszym ekranie |
| `demo-nav` | „Wypróbuj demo” w nagłówku i w menu na telefonie |
| `demo-porownanie` | „Wypróbuj demo” pod osiami w Porównaniu |
| `demo-cena` | „Wypróbuj demo” w Cenie |
| `demo-pasek` | „Wypróbuj demo” w dolnym pasku na telefonie |
| `demo-artykul` | „Otwórz demo” na końcu artykułu o EIS |
| `lista-karta` | „Zapisz się na listę” w karcie produktu obok modelu |
| `lista-cena` | „Zapisz się na listę” w Cenie |
| `aplikacja` | „Aplikacja ↗” w nagłówku, w menu na telefonie i w stopce |

**Jak nie liczyć własnych wejść:**
1. W każdej przeglądarce, z której wchodzisz na stronę, otwórz raz `https://potentiostat.wavecross.eu/#toggle-goatcounter`. Pojawi się okienko „GoatCounter tracking is now DISABLED in this browser…”. Ten sam adres włącza liczenie z powrotem (okienko „…ENABLED…”). Wyłącznik siedzi w pamięci tej przeglądarki, więc tryb prywatny i wyczyszczenie danych strony go kasują. Jeśli wpisujesz kotwicę ręcznie w pasku adresu, odśwież stronę (F5), żeby okienko się pokazało.
2. Albo w panelu GoatCountera: **Settings → Tracking → Ignore IPs** i dodaj swój adres IP. To działa dla wszystkich urządzeń w tej sieci, ale dostawca internetu może ten adres zmieniać.

**Ustawienia panelu a tekst „Prywatność”:** tekst opisuje domyślne zbieranie danych GoatCountera (Settings → Data collection): ścieżka, źródło wejścia, przeglądarka i system, szerokość ekranu, kraj, a dla kilku krajów też region. Jeśli włączysz tam pojedyncze odsłony („Individual pageviews”) albo język, dopisz to do tekstu.

## Lista zainteresowanych i RODO
Zapis na listę to zwykły e-mail (przycisk otwiera program pocztowy), więc formularza ani bazy nie ma. Informacja z art. 13 RODO stoi w stopce, w sekcji „Prywatność” (`#privacy`, `colophon.privacyList` w `src/i18n/content.ts`): administrator, adres, podstawa (zgoda, art. 6 ust. 1 lit. a), cel, dobrowolność, okres (do cofnięcia zgody, najdłużej 2 lata), odbiorca (dostawca poczty Hostido), prawa i skarga do Prezesa UODO, brak profilowania. Przy każdym przycisku „Zapisz się na listę” (Cena i karta obok modelu) jest krótka zgoda z linkiem „Szczegóły” do `#privacy` (`price.consent`). Imię i nazwisko oraz adres biorą się z `AUTHOR` i `INTEREST_EMAIL` w `src/config.ts`. Zmiana dostawcy poczty albo okresu przechowywania wymaga zmiany tekstu w PL i EN (test w `tests/stats.test.mjs`).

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
src/scripts/stats-loader.js  warunki ładowania statystyk (GoatCounter), wklejane na koniec <body>
src/data/stats.ts          zdarzenia statystyk przy przyciskach i linkach do aplikacji
src/layouts/Base.astro     <head>: SEO, Open Graph, hreflang, skrypty
src/data/randles.ts        model celki Randlesa (Rys. 1)
src/i18n/eis.ts            artykuł „Co to jest EIS” PL i EN: treść, źródła, data
src/data/plots.ts          geometria wykresów Nyquista i Bodego (budowanie strony i suwaki)
src/scripts/lab.ts         suwaki w artykule: przeliczanie obu wykresów
src/data/board.ts          płytka: wymiary, elementy (U1, J2…), adres modelu
src/data/shots.ts          ujęcia kamery w sekcjach + przejścia między nimi
src/data/techniques.ts     kształty przebiegów 7 technik (proste symulacje)
src/scripts/stage.ts       model: tryby, oś czasu scrolla, dokowanie hero → scena, finał, sygnał z DE-9, numery części
src/scripts/scene.ts       scena boczna: linia karty, aktywny element, gaśnięcie przy szerokich tabelach i od Ceny
src/scripts/stage-gl.ts    scena three.js: wczytanie GLB, materiały, kamera
src/scripts/tech.ts        sekcja Techniki (oscyloskop, morfing, uchwyt EIS)
src/scripts/ui.ts          nawigacja (scroll-spy, przycisk po hero, menu na telefonie), dolny pasek z ceną, FAQ
src/components/            nagłówek, kolofon, strona główna, scena boczna, wykres Nyquista, porównanie na osiach, techniki, zrzuty aplikacji
src/components/ui/         komponenty: przycisk, link zewnętrzny, przełącznik PL/EN, motyw, akordeon, liczby, ikony
src/pages/dev/             katalog komponentów (tylko npm run dev)
assets-src/kicad/          eksport płytki z KiCada (board.glb, źródło modelu na stronie)
public/models/, frames/    model dla strony i klatki zapasowe (generowane: npm run model)
public/shots/              zrzuty aplikacji w trybie demo (generowane: scripts/app-shots.mjs)
scripts/app-shots.mjs      zrzuty aplikacji do sekcji „Start” (PL/EN, jasny i ciemny motyw)
scripts/export-kicad.ps1   eksport GLB i renderów z KiCada (Windows)
scripts/prepare-glb.mjs    przygotowanie modelu z KiCada: układ, węzły, materiały, kompresja
scripts/fit-shots.mjs      dopasowanie kadrów kamery do obrysu płytki
scripts/render-frames.mjs  klatki WebP z modelu (ta sama scena co na stronie)
public/fonts/              Fala Sans / Fala Mono (Mona Sans i Monaspace Neon, OFL) + teksty licencji
src/pages/                 /, /en/, /co-to-jest-eis/, /en/what-is-eis/, 404, sitemap.xml
public/                    CNAME, robots.txt, favicon, og.png
public/js/count.js         skrypt GoatCountera (kopia z gc.zgo.at, ISC)
scripts/make-og.mjs        generator obrazka podglądu linku
scripts/make-og-eis.mjs    to samo dla artykułu o EIS (public/og-eis-*.png)
scripts/subset-fonts.py    przycinanie fontów do potrzebnych znaków
docs/screenshots/          zrzuty ekranu (v5-*: pierwszy ekran, wersje rozmyte, przegląd sekcji; v5-fix-*: poprawki przed scaleniem; v5-kicad-*: przed/po modelu z KiCada; v6-*: poziomy pasek i kolory płytki; v7-*: cena planowana, zestaw, FAQ, prywatność, og.png; eis-*: artykuł o EIS)
docs/preview/              nagrania przewijania (v5-*.mp4: komputer i telefon, oba motywy)
docs/                      zasady UX, storyboard, test 5 sekund, zrzuty
tests/                     testy (node --test; browser.test.mjs w Chromium)
```

## Licencja
© Miłosz Krzyżewski. Wszystkie prawa zastrzeżone. Fonty w `public/fonts/`: Mona Sans i Monaspace Neon (GitHub), SIL Open Font License 1.1 (`public/fonts/OFL-MonaSans.txt`, `public/fonts/OFL-Monaspace.txt`).
