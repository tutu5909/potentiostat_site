# Storyboard v5 – scena po prawej, treść po lewej

Kręgosłupem strony jest model płytki (GLB) sterowany scrollem. Tekst nigdy nie leży na modelu.
- **Siatka (komputer, ≥ 1200 px):** treść w kolumnach 1–7 od lewego marginesu, scena w kolumnach 8–12 (`Scene.astro`, `<aside aria-label="Produkt">`), przyklejona pod nawigacją na wysokość ekranu. W kolejności Tab treść jest przed sceną.
- **Scena:** model 3D u góry, karta produktu u dołu (nazwa, cena z `config.ts`, status, „Zapisz się na listę”). Jedna linia karty zmienia się z sekcją (przenikanie, stała wysokość karty, bez `aria-live`).
- **Płótno:** jedno płótno WebGL (`position: fixed`), które rysuje model tylko w prostokątach jego miejsc na stronie (scissor): hero, scena, finał w Cenie.
- **Ujęcia:** każda sekcja ma swoje ujęcie kamery i stan modelu (`src/data/shots.ts`). Scroll przechodzi między ujęciami płynnie.
- **Szerokie tabele:** po otwarciu pełnej specyfikacji albo tabeli porównania scena gaśnie, a tabela dostaje całą szerokość (od 1280 px bez przewijania w poziomie).
- **Tablet i telefon (< 1200 px):** bez sceny bocznej. Model w hero i jako pas przypięty w Budowie; dolny pasek z ceną i „Wypróbuj demo”.
- **Słabsze urządzenia:** sekwencja klatek WebP z tego samego GLB.
- **„Ogranicz ruch” i brak JS:** statyczne rendery (w scenie podmieniane z sekcją; bez JS scena stoi raz, obok „Co to jest”).

Numery zasad w kolumnie „Zasady” odnoszą się do `docs/UX-ZASADY.md`.

Model to płytka z KiCada (`assets-src/kicad/`). W każdym ujęciu poza celowym zbliżeniem na AD5941 w Technikach płytka jest cała w kadrze, z marginesem: kadry dopasowuje `scripts/fit-shots.mjs`, a test w przeglądarce sprawdza je przy 1280, 1440 i 1920 px.

| # | Sekcja | Ujęcie modelu | Linia w karcie | Co się rusza | Zasady |
|---|---|---|---|---|---|
| 01 | Hero | Duży model w kolumnach 8–12 (wychodzi poza kolumnę), obok ekran przyrządu z wykresem Nyquista. | – (scena zaczyna się od „Co to jest”) | Powolny obrót (±9°, 24 s). Sygnał z DE-9 do ekranu przyrządu, podpis „sygnał → WE” na pustym tle przy linii, tuż nad zakrętem do ekranu; wykres „mierzy się” punkt po punkcie, obok odczyt f, Z′, −Z″. Przy pierwszym scrollu model dokuje do sceny (zmniejsza się i przesuwa). | 1, 2, 3, 5, 6 |
| 02 | Co to jest | Cała płytka od strony złączy, DE-9 najbliżej widza. | EIS do 200 kHz · obsługa z przeglądarki | Karta dojeżdża pod model. | 3, 5 |
| 03 | Budowa | Widok rozstrzelony z góry pod kątem. | Aktywny element, np. „AD5941 – potencjostat i EIS w jednym układzie” | Numery 1–6 przy częściach, linia odniesienia od pozycji na liście. Scroll, hover i fokus podświetlają część na modelu i zmieniają linię karty; w drugą stronę najechanie na numer na modelu podświetla pozycję listy, a kliknięcie przewija do niej. | 3, 4 |
| 04 | Trzy kroki | Płytka obraca się złączem USB-C do widza. | USB-C, bez sterowników · aplikacja w Chrome lub Edge | Zrzuty aplikacji (tryb demo, w motywie strony), nigdy powiększone, kadr na całe panele: krok 2 panel techniki z parametrami i wykresem obok, jeszcze przed pomiarem (na telefonie sam panel), krok 3 gotowy wykres EIS. | 2, 4, 8 |
| 05 | Techniki | Najazd na AD5941 kończy się, zanim sekcja się przypnie (0,2 okna wcześniej). Po przypięciu zbliżenie chwilę stoi, potem model gaśnie, a w tym samym miejscu zapala się ekran oscyloskopu; karta ciemnieje razem z sekcją. Pod koniec ekran gaśnie i wraca model. | 7 technik: EIS, CV, LSV, DPV, SWV, CA, OCP | Sekcja przypięta. Każda technika ma odcinek, w którym jej wykres stoi w pełni widoczny: EIS 1,5 raza dłużej niż pozostałe, OCP na końcu nieco dłużej (1,25). Między nimi przebieg i odpowiedź morfują z poświatą poprzedniego kształtu. Na EIS uchwyt R_ct / C_dl. Wszędzie przebieg u góry, odpowiedź na dole (tak mówi lead). Na telefonie i tablecie w pionie dwa kanały pod tekstem, dopasowane do ekranu między nagłówkiem a dolnym paskiem; na tablecie w poziomie tekst po lewej, ekran po prawej, jak na komputerze; w niskim oknie (telefon w poziomie) statyczna siatka 7 technik. | 3, 5 |
| 06 | Specyfikacja | Obrót do złączy (widok z przodu). | ±1 V · ±3 mA · 0,1 Hz – 200 kHz | „Multimetr” ustala wartości w 360 ms (prawdziwa wartość jest w DOM od początku). W siatce liczb zakres EIS i krok potencjału mają po dwie kolumny: „0,1 Hz – 200 kHz” mieści się w jednej linii, a siatka nie ma dziur. Po otwarciu pełnej specyfikacji scena gaśnie. | 3, 4 |
| 07 | Porównanie | Izometria z hero, mniejsza. | EIS 350 € (planowana cena) · Sensit Smart z EIS: 890 €, bez VAT i ceł ↗ (link do źródła) | Osie logarytmiczne. Nasz znacznik w akcencie, reszta szara, źródło po najechaniu lub fokusie. Po osiach „Wypróbuj demo”. Po otwarciu tabeli scena gaśnie. | 6, 8, 9 |
| 08 | Zestaw i cena | Scena znika; złożona płytka w największym kadrze strony, obok cena (widoczna tylko raz). | – | Sygnał z DE-9 wchodzi w prawą krawędź „Wypróbuj demo” w połowie jej wysokości; „Zapisz się na listę” stoi pod nim, więc linia nie przechodzi pod żadnym przyciskiem. | 6, 8, 9, 10 |
| 09 | Pytania | – (pełna szerokość) | – | Rozwijanie z płynną wysokością. | 4, 8 |
| — | Nagłówek | – | – | Pięć pozycji bez numerów, bieżąca sekcja podkreślona akcentem (scroll-spy), po zjechaniu z hero przycisk „Wypróbuj demo”; na telefonie menu pełnoekranowe. | 1, 6 |
| — | Tablet i telefon | Hero: tekst i model obok siebie (tablet) albo model pod przyciskiem (telefon); w Budowie pas z modelem pod nagłówkiem. Na ekranie dotykowym model pokazują gotowe klatki zamiast WebGL, więc w hero nie ma obrotu. | – | Pasek z ceną i „Wypróbuj demo” u dołu po hero; chowa się przy innym głównym przycisku, w Cenie i w stopce. | 6, 7 |

## Test nagłówków: same H2 po kolei

| PL | EN |
|---|---|
| Potencjostat zadaje napięcie i mierzy prąd | A potentiostat sets voltage, measures current |
| W środku: AD5941 i RP2040 | Inside: AD5941 and RP2040 |
| Pomiar w trzech krokach, bez instalacji | Measure in three steps, nothing to install |
| Siedem technik, od CV po EIS | Seven techniques, from CV to EIS |
| EIS do 200 kHz, prąd do ±3 mA | EIS to 200 kHz, current to ±3 mA |
| Najtańszy z EIS w tym zestawieniu | Cheapest with EIS in this comparison |
| Zestaw 350 € planowana cena | The kit €350 planned price |
| Pytania i odpowiedzi | Questions and answers |

Czytane po kolei mówią:
1. co to jest;
2. co jest w środku;
3. że jest łatwe;
4. co mierzy;
5. jakie ma granice;
6. jak wypada na tle innych;
7. ile kosztuje.

Nagłówek hero (wariant B): „Tani potencjostat z EIS. Mierzy w przeglądarce.”

## Choreografia: wartości

Pełne ujęcia są w `src/data/shots.ts`:
- `slot`: miejsce na stronie (`hero`, `dock` – scena boczna, `price` – finał);
- `az` / `el`: azymut i wysokość kamery;
- `size`: ile milimetrów mieści kadr;
- `explode`: rozstrzelenie 0–1;
- `sway`: amplituda powolnego obrotu (tylko hero i finał).

Przejścia między ujęciami:
- trwają ok. 0,7 wysokości okna wokół granicy sekcji (smoothstep);
- wyświetlany stan dogania docelowy z wygładzeniem ok. 120 ms;
- skoków nie ma, bo azymut idzie najkrótszą drogą.

## Budżet słów

Najwyżej 450 widocznych słów na język. Nie liczą się:
- FAQ;
- tabele;
- lista źródeł (z dopiskiem o dacie sprawdzenia i kursie walut);
- stopka;
- zwinięte bloki.

Stan w grudniu 2026 (z kartą produktu w scenie): PL 424, EN 437 (test `tests/browser.test.mjs` wypisuje liczbę przy każdym uruchomieniu).
