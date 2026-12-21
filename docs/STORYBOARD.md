# Storyboard v3 – „Ścieżka sygnału”

Zasada nadrzędna: każdy ruch ma coś tłumaczyć, poza jedną linią sygnału. Jeśli ruch nie pomaga szybciej zrozumieć produktu, wypada.

Budżet: 450 słów widocznych bez rozwijania na język. Słowa w tabeli to plan dla PL (etykieta + H2 + lead + podpisy w wizualu).

| # | Scena | Co się rusza | Po co | Rodzaj ruchu | Słowa (PL) | Etap |
|---|---|---|---|---|---|---|
| — | Linia sygnału | Zielony ślad wychodzi z DE-9 na płytce w hero, biegnie po linii pod hero i lewym marginesem. W sekcjach zmienia kształt: sinus (Budowa), trójkąt CV (Techniki), schodki DPV (Liczby), podziałka log (Porównanie). Kończy się podkreśleniem „Wypróbuj demo”. | Prowadzi wzrok, a przy tym mówi „sygnał z elektrody → pomiar”. Jedyny element czysto dekoracyjny. | scrub | 0 | **1 ✔** |
| 01 | Hero „Pomiar na żywo” | Płytka wjeżdża z prawej (600 ms) i lekko się obraca przy pierwszych 420 px przewinięcia. Nyquist „mierzy się” punkt po punkcie 100 kHz → 1 Hz (2,6 s, raz) z odczytem f, Z′, −Z″. Potem jest celownik pod kursorem i na strzałkach z klawiatury. | Pokazuje w 3 s, co robi przyrząd i jak wygląda wynik. Nagłówek to LCP, jest od razu. | wejście + jednorazowa animacja danych | 38 | **1 ✔** |
| 02 | Budowa | Przypięta scena 3D (250 vh): obrót z izometrii prawie z góry, elementy unoszą się, kolejno 6 podpisów z linią odniesienia i licznik n/6. Hover/fokus podpis ↔ element. | Co jest w środku i za co odpowiada każdy układ. | scrub (scena) | 70 | **1 ✔** (model zastępczy) |
| 03 | Trzy kroki | USB-C → Chrome → Start. Prawdziwe zrzuty aplikacji w trybie demo (Playwright z `ad5940_app`) przechodzą w siebie (zoom/crossfade) aż do wykresu. | Zdejmuje obawę „to trudne w obsłudze”. | skan + crossfade | 35 | 2 |
| 04 | Techniki (ciemna) | Ekran oscyloskopu. Po lewej przebieg E(t) morfuje między 7 technikami z zanikającym śladem poprzedniego, po prawej odpowiedź z symulacji (CV: dyfuzja różnicami skończonymi, CA: Cottrell…). W EIS jest uchwyt R_ct/C_dl i odczyt f szczytu = 1/(2π·R_ct·C_dl). | Różnice między technikami widać, nie trzeba ich czytać. Podpis: „kształt poglądowy, symulacja”. | scrub + interakcja | 60 | 2 |
| 05 | Liczby | 6 dużych liczb mono z jednostkami, krótki „odczyt multimetru” (≤ 600 ms, prawdziwa wartość w DOM od początku). „Pełna specyfikacja” rozwija tabelę. | Najważniejsze parametry w 5 s. | wejście | 40 | 2 |
| 06 | Porównanie na osiach | Osie logarytmiczne (cena, EIS, potencjał, prąd): odcinki wjeżdżają na miejsce, nasz w akcencie, reszta szara, źródła przy hoverze/fokusie. „Pokaż tabelę”. „Wybierz X, jeśli…” zostaje. | Uczciwe porównanie, czytelne bez tabeli. | scrub | 70 | 2 |
| 07 | W zestawie | Knolling: 4 elementy zestawu układają się w równy flat-lay z podpisami mono. Duża cena + dopisek o VAT (config.ts). „Wypróbuj demo” (tu kończy się linia) i „Zapisz się na listę”. | Co dostajesz i za ile. | skan + wejście | 45 | 2 (przycisk końcowy ✔) |
| 08 | FAQ | `<details name="faq">`: otwarte jedno naraz, płynna wysokość. | – | – | (poza budżetem) | 2 |
| 09 | Kolofon | bez zmian | – | – | (poza budżetem) | – |
| | **Razem** | | | | **≈ 360** | |

Status „prototyp rev A, testy w styczniu 2027” w etapie 2 przechodzi do etykiety w nawigacji.

## Nagłówek hero: 3 warianty

H1 musi zawierać frazę „tani potencjostat z EIS” / „low-cost potentiostat with EIS”. Pilnuje tego istniejący test SEO, więc wszystkie warianty ją mają.

| | PL | EN | Charakter |
|---|---|---|---|
| **A** (w prototypie) | Tani potencjostat z EIS | Low-cost potentiostat with EIS | Najkrótszy, jedna linia na desktopie. Opis robi wykres obok. |
| B | Tani potencjostat z EIS. Mierzy w przeglądarce. | Low-cost potentiostat with EIS. Measures in your browser. | Dwa zdania, druga linia mówi o różnicy (bez instalacji). |
| C | Tani potencjostat z EIS do 200 kHz | Low-cost potentiostat with EIS to 200 kHz | Liczba w nagłówku, bardziej „datasheet”. |

## Język ruchu (skrót, pełna wersja trafi do README w etapie 2)

- **Rodzaje:** skan (pionowa linia + clip-path), wejście tekstu (opacity + 8–12 px, 300–400 ms, linia po linii), scrub (tylko sceny).
- **Tokeny:** `--dur-1` 150 ms, `--dur-2` 300 ms, `--dur-3` 600 ms; `--ease-out` cubic-bezier(0.16, 1, 0.3, 1), `--ease-in-out` cubic-bezier(0.65, 0, 0.35, 1).
- **Zasady:** jedna główna animacja na ekranie. Tekst czytelny ≤ 400 ms po wejściu. Brak pętli przy tekście. Animuje się tylko transform/opacity/clip-path, plus SVG stroke-dashoffset dla linii. Natywny scroll.
- **Reduced motion:** wszystko statyczne. Linia od razu cała, wykres od razu pełny, zamiast 3D ilustracja z numerami.
