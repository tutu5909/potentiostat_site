# Storyboard v4 – model płytki w tle

Kręgosłupem strony jest model płytki (GLB) w tle, sterowany scrollem.
- **Płótno:** jedno płótno WebGL pod treścią.
- **Ujęcia:** każda sekcja ma swoje ujęcie kamery i stan modelu (`src/data/shots.ts`). Scroll przechodzi między ujęciami płynnie.
- **Strefa bezpieczna:** tekst i przyciski stoją w lewej kolumnie, model w prawej.
- **Telefon:** model jest pasem przypiętym pod nagłówkiem sekcji.
- **Słabsze urządzenia:** sekwencja klatek WebP z tego samego GLB.
- **„Ogranicz ruch” i brak JS:** statyczne rendery.

Numery zasad w kolumnie „Zasady” odnoszą się do `docs/UX-ZASADY.md`.

| # | Sekcja | Ujęcie modelu | Co się rusza | Zasady |
|---|---|---|---|---|
| 01 | Hero | Izometria po prawej, złącza zwrócone w stronę nagłówka. Model wystaje poza dolną krawędź. | Bardzo powolny obrót (±9°, 24 s), zatrzymany przy „ogranicz ruch”. Nic więcej. | 1, 2, 3, 5, 6 |
| 02 | Co to jest | Zbliżenie na złącze DE-9. | Z prawdziwej pozycji DE-9 (rzut 3D → ekran co klatkę) wychodzi sygnał do wykresu Nyquista. Wykres „mierzy się” raz, punkt po punkcie. | 3, 5 |
| 03 | Budowa | Widok rozstrzelony z góry pod kątem. | Numery 1–6 przy częściach, linia odniesienia od pozycji na liście. Scroll i hover podświetlają część na modelu. | 3, 4 |
| 04 | Trzy kroki | Płytka obraca się złączem USB-C do widza. | Zrzuty aplikacji (tryb demo) przybliżają się do miejsca, o którym mowa w kroku. | 2, 4, 8 |
| 05 | Techniki | Najazd na AD5941, tło ciemnieje do „oscyloskopu”. | Sekcja przypięta. Przebieg i odpowiedź morfują między 7 technikami z poświatą poprzedniego kształtu. Na EIS uchwyt R_ct / C_dl. | 3, 5 |
| 06 | Liczby | Model odsuwa się w prawy górny róg, mały i przygaszony. | „Multimetr” ustala wartości w 360 ms (prawdziwa wartość jest w DOM od początku). | 3, 4 |
| 07 | Porównanie | Jak w 06. | Osie logarytmiczne. Nasz znacznik w akcencie, reszta szara, źródło po najechaniu lub fokusie. Po osiach „Wypróbuj demo”. | 6, 8, 9 |
| 08 | Zestaw i cena | Płytka złożona z powrotem, najmocniejszy kadr strony. | Sygnał z DE-9 kończy się podkreśleniem przycisku „Wypróbuj demo”. | 6, 8, 9, 10 |
| 09 | Pytania | Model wraca na bok i gaśnie. | Rozwijanie z płynną wysokością. | 4, 8 |
| — | Nagłówek | – | Pięć pozycji bez numerów, bieżąca sekcja podkreślona akcentem (scroll-spy), po zjechaniu z hero przycisk „Wypróbuj demo”; na telefonie menu pełnoekranowe. | 1, 6 |
| — | Telefon | Pas z modelem pod nagłówkiem sekcji. | Pasek „Wypróbuj demo” u dołu po hero; chowa się przy innym głównym przycisku i od ceny w dół. | 6, 7 |

## Test nagłówków: same H2 po kolei

| PL | EN |
|---|---|
| Potencjostat zadaje napięcie i mierzy prąd | A potentiostat sets voltage, measures current |
| W środku: AD5941 i RP2040 | Inside: AD5941 and RP2040 |
| Pomiar w trzech krokach, bez instalacji | Measure in three steps, nothing to install |
| Siedem technik, od CV po EIS | Seven techniques, from CV to EIS |
| EIS do 200 kHz, prąd do ±3 mA | EIS to 200 kHz, current to ±3 mA |
| Najtańszy z EIS w tym zestawieniu | Cheapest with EIS in this comparison |
| Cały zestaw od 350 € | The complete kit from €350 |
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
- `az` / `el`: azymut i wysokość kamery;
- `size`: ile milimetrów mieści kadr;
- `explode`: rozstrzelenie 0–1;
- `dim`: przygaszenie;
- `place`: ramka na ekranie.

Przejścia między ujęciami:
- trwają ok. 0,7 wysokości okna wokół granicy sekcji (smoothstep);
- wyświetlany stan dogania docelowy z wygładzeniem ok. 120 ms;
- skoków nie ma, bo azymut idzie najkrótszą drogą.

## Budżet słów

Najwyżej 450 widocznych słów na język. Nie liczą się:
- FAQ;
- tabele;
- lista źródeł;
- stopka;
- zwinięte bloki.

Stan w grudniu 2026: PL 413, EN 428 (test `tests/browser.test.mjs` wypisuje liczbę przy każdym uruchomieniu).
