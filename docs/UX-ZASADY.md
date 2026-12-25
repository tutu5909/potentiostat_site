# Zasady odbioru strony (UX)

Dziesięć zasad, które kształtują stronę. Przy każdej:
- co mówi źródło (tylko to, co sprawdziłem w samym źródle, w grudniu 2026);
- wniosek dla tej strony;
- jak tego pilnujemy.

Gdzie wniosek idzie dalej niż źródło, jest to napisane wprost. Która zasada kształtuje którą sekcję: `docs/STORYBOARD.md`.

---

## 1. Pierwsze wrażenie powstaje w ułamku sekundy. Lepiej wypadają strony proste i „typowe”

**Źródła**
- Lindgaard, Fernandes, Dudek, Brown (2006), *Attention web designers: You have 50 milliseconds to make a good first impression!*, Behaviour & Information Technology 25(2), 115–126, doi:10.1080/01449290500330448.
  - Ocena estetyki strony po 50 ms zgadzała się z oceną po dłuższym oglądaniu.
  - Omówienie: [Nature News, 2006](https://www.nature.com/news/2006/060109/full/news060109-13.html).
- Tuch, Presslaber, Stöcklin, Opwis, Bargas-Avila (2012), *The role of visual complexity and prototypicality regarding first impression of websites*, International Journal of Human-Computer Studies 70(11), 794–811, doi:10.1016/j.ijhcs.2012.06.003.
  - Złożoność wizualna i „typowość” (podobieństwo do tego, jak zwykle wygląda strona danego rodzaju) wpływają na ocenę już po 50 ms, a część efektów widać po 17 ms.
  - Najlepiej oceniane były strony o niskiej złożoności i wysokiej typowości.
  - Strony: [Google Research](https://research.google/pubs/pub38315/), [omówienie na blogu Google Research](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/).

**Wniosek**
- Nietuzinkowy jest obraz i ruch (model w scenie obok treści), ale układ jest konwencjonalny:
  - logo w lewym górnym rogu;
  - nawigacja u góry;
  - przycisk w hero;
  - cena w osobnej sekcji „Cena”.
- Pierwszy ekran to nagłówek, jedno zdanie, przycisk i model. Nic więcej.

**Pilnuje:** test rozmycia (sekcja „Sprawdzenie” niżej) i zrzuty pierwszego ekranu w PR.

## 2. Pierwszy ekran dostaje najwięcej uwagi

**Źródło:** NN/g, Therese Fessenden, [*Scrolling and Attention*](https://www.nngroup.com/articles/scrolling-and-attention/), 15.04.2018.
- „users spent about 57% of their page-viewing time above the fold. 74% of the viewing time was spent in the first two screenfuls”.
- Badanie: 120 uczestników, ponad 130 000 fiksacji, ekran 1920×1080.
- W 2010 było to 80% czasu nad linią zgięcia.

**Wniosek**
- W pierwszym ekranie pada:
  - co to jest (potencjostat z EIS);
  - dla kogo (laboratoria, uczelnie, pracownie);
  - dlaczego warto (EIS do 200 kHz, przeglądarka, cena 450 € z dopiskiem „planowana cena”);
  - co zrobić teraz (Wypróbuj demo).
- Że jest coś niżej, mówi model wystający poza dolną krawędź. Nie ma strzałki „przewiń”.

**Pilnuje:** `tests/build.test.mjs` (H1 z frazą, cena), zrzuty pierwszego ekranu.

## 3. Uwaga leży po lewej, ludzie skanują nagłówki i początki linii

**Źródła**
- NN/g, Therese Fessenden, [*Horizontal Attention Leans Left*](https://www.nngroup.com/articles/horizontal-attention-leans-left/), 22.10.2017: „80% of the fixations fell on the left half” (we wcześniejszym badaniu 69%).
- NN/g, Kara Pernice, [*F-Shaped Pattern of Reading on the Web*](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/), 12.11.2017: najważniejsze słowa na początku nagłówków i akapitów.
- NN/g, Kara Pernice, [*The Layer-Cake Pattern of Scanning Content on the Web*](https://www.nngroup.com/articles/layer-cake-pattern-scanning/), 04.08.2019: skanowanie samych nagłówków to „by far the most effective way to scan pages”.

**Wniosek**
- Treść stoi w kolumnach 1–7 od lewego marginesu (tam, gdzie pada najwięcej spojrzeń), scena z modelem i kartą produktu w kolumnach 8–12. Płótno rysuje model tylko w prostokącie jego miejsca (scissor w `src/scripts/stage.ts`), więc model nie wejdzie pod tekst; test porównuje prostokąty treści i sceny w kilku pozycjach scrolla.
- Same H2 czytane po kolei opowiadają o produkcie (lista w `STORYBOARD.md`).
- Liczby z jednostkami są w Mona Sans ze zwykłymi (proporcjonalnymi) cyframi, jednostki są przygaszone. Cyfr tabelarycznych Mona Sans (przekreślone zero, „1” ze stopką) nie ma nigdzie: dwa różne zera na jednej stronie to niespójność. Stała szerokość tylko tam, gdzie liczba zmienia się w miejscu: odczyty przy wykresach są w Monaspace Neon (jedyne miejsca poza kodem), a efekt „odczytu” dużych liczb trzyma szerokość pola na szerokości wyniku.

**Pilnuje:** test „jeden H1, każda sekcja ma H2” (`tests/browser.test.mjs`), lista H2 w PR.

## 4. Ludzie czytają mało

**Źródło:** NN/g, Jakob Nielsen, [*How Little Do Users Read?*](https://www.nngroup.com/articles/how-little-do-users-read/), 05.05.2008: na przeciętnej stronie użytkownik czyta „at most 28%” słów, „20% is more likely”.

**Wniosek:** najwyżej 450 widocznych słów na język. Szczegóły są w rozwijanych blokach: specyfikacja, tabela porównania, FAQ.

**Pilnuje:** test budżetu słów (liczy widoczny tekst w `<main>` bez FAQ, tabel, listy źródeł, stopki i zwiniętych bloków).

## 5. Ruch mimowolnie przyciąga wzrok

**Źródło:** NN/g, Aurora Harley, [*Animation for Attention and Comprehension*](https://www.nngroup.com/articles/animation-usability/), 21.09.2014: „Movement in a person's peripheral vision triggers a stimulus-driven shift in visual attention…”.

**Wniosek**
- Ruch prowadzi do celu:
  - sygnał wychodzi z DE-9 i kończy się na prawej krawędzi „Wypróbuj demo” przy cenie (drugi przycisk stoi pod nim, więc linia nie przechodzi pod żadnym przyciskiem); w Cenie to sama linia, a podpis „sygnał → WE” jest tylko w hero, na pustym tle obok linii, nigdy na złączu;
  - w hero model stoi złączami w stronę nagłówka.
- Nic nie rusza się pod czytanym tekstem: model jest w scenie po prawej, a powolny obrót jest tylko w hero i w finale.
- Na ekranie jest jedna główna animacja.
- „Ogranicz ruch” wyłącza wszystko.

**Pilnuje:** testy „bez JS” i „ogranicz ruch” (cała treść widoczna, statyczne rendery).

## 6. Jedna główna akcja na ekranie, wyraźny i duży cel

**Źródła**
- [Prawo Hicka](https://lawsofux.com/hicks-law/) (Hick 1952, Hyman 1953): czas decyzji rośnie z liczbą i złożonością wyborów.
- [Efekt izolacji (von Restorff)](https://lawsofux.com/von-restorff-effect/), 1933: z kilku podobnych elementów najlepiej zapamiętujemy ten, który się wyróżnia.
- NN/g, Raluca Budiu, [*Fitts's Law and Its Applications in UX*](https://www.nngroup.com/articles/fitts-law/), 31.07.2022: czas trafienia w cel T = a + b·log₂(2D/w); większy i bliższy cel trafia się szybciej.
- WCAG 2.2, [SC 2.5.5 Target Size (Enhanced)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html), poziom AAA: cel co najmniej 44 × 44 px CSS.
- Android, [Make apps more accessible](https://developer.android.com/guide/topics/ui/accessibility/apps): cel dotyku co najmniej 48 × 48 dp.

**Wniosek**
- Kolor akcentu jest prawie wyłącznie na przyciskach głównej akcji i na danych (przebiegi, wykresy, nasz znacznik w porównaniu). Linki są w kolorze tekstu.
- Model płytki jest żywy, ale spokojniejszy od akcentu: chroma zielonej soldermaski na renderze ok. 0,05 (OKLCH), mniej więcej połowa przycisku `#00704a` (0,107). Przycisk zostaje najmocniejszą plamą koloru (test rozmycia).
- Na ekranie jest najwyżej jeden zielony przycisk.
- Przycisk główny ma 48 px wysokości, w hero i w cenie 52 px, w pasku nawigacji 40 px z obszarem dotyku 44 px. Pozostałe cele mają co najmniej 44 px.
- Przycisk „Wypróbuj demo” w nawigacji pojawia się dopiero, gdy na ekranie nie ma innego przycisku głównego (najpierw znika przycisk z hero).
- Etykiety mówią, co się stanie: „Wypróbuj demo”, „Zapisz się na listę”.
- „Wypróbuj demo” powtarza się w trzech miejscach decyzji: w hero, po osiach porównania i przy cenie.

**Pilnuje:** test „na każdym ekranie najwyżej jeden przycisk w kolorze akcentu, na pierwszym dokładnie jeden” (komputer i telefon), axe-core.

## 7. Telefon trzyma się często jedną ręką

**Źródło:** Steven Hoober, UXmatters, [*How Do Users Really Hold Mobile Devices?*](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php), 18.02.2013.
- Z 780 osób dotykających ekranu (spośród 1333 obserwacji):
  - 49% trzymało telefon jedną ręką;
  - 36% w dłoni i obsługiwało drugą;
  - 15% oburącz.

**Nie sprawdziłem w źródle:** twierdzeń „kciuk najłatwiej sięga dołu ekranu” i „wzrok trzyma się środka”. Pasek u dołu to nasz wniosek z obsługi jedną ręką, nie wynik badania.

**Wniosek**
- Po zjechaniu z hero na telefonie i tablecie (poniżej 1200 px) pojawia się przyklejony u dołu pasek z ceną (z dopiskiem „planowana cena”) i przyciskiem „Wypróbuj demo”.
- Chowa się, gdy na ekranie jest inny główny przycisk, w sekcji Cena i w stopce (w FAQ wraca, tak jak przycisk w nawigacji na komputerze, o ile stopka nie jest jeszcze na ekranie: przy zwiniętych odpowiedziach na telefonie FAQ i stopka mieszczą się razem, więc pasek się wtedy nie pokazuje).
- Stopka ma zapas na dole, więc pasek nie zasłania końca treści.

**Pilnuje:** test przycisków na telefonie (pasek nie daje drugiego zielonego przycisku na ekranie).

## 8. Wiarygodność

**Źródło:** Stanford Persuasive Technology Lab, B. J. Fogg, [*Stanford Guidelines for Web Credibility*](https://credibility.stanford.edu/guidelines/index.html), maj 2002. Dziesięć wskazówek na podstawie badań z udziałem ponad 4500 osób:
- łatwo sprawdzić dane;
- widać, że za stroną stoi prawdziwa organizacja;
- widać kompetencje i uczciwych ludzi;
- łatwy kontakt;
- wygląd pasujący do celu;
- łatwość użycia;
- częste aktualizacje;
- umiar w promocji;
- brak błędów.

**Wniosek**
- Źródła z linkami są przy porównaniu, razem z datą sprawdzenia i kursem EBC.
- Imię, nazwisko i e-mail autora są przy cenie i w stopce.
- Data wydania strony jest w stopce.
- Szczery status „Prototyp rev A · testy w styczniu 2027” stoi przy cenie, a pełne zdanie jest w FAQ („Na jakim etapie jest projekt?”).
- Nie ma wymyślonych opinii, liczników ani „zostały 3 sztuki”.
- Statystyki odwiedzin (GoatCounter) są bez ciasteczek i bez publicznego licznika. Stopka mówi wprost, co liczymy i kto to przetwarza („Prywatność”), a pomiar nie opóźnia żadnego przejścia pod link.

**Pilnuje:** `comparison.ts` (źródło i data przy każdej wartości), test ceny bez „netto”, testy statystyk (`tests/stats.test.mjs` i „statystyki” w `tests/browser.test.mjs`).

## 9. Cena po porównaniu, bez fikcyjnych przekreśleń

**Źródło:** brak osobnego badania. To zasada projektowa wynikająca z zasady 8 (łatwo sprawdzić dane, umiar w promocji).

**Wniosek**
- Cena stoi po porównaniu z realnymi cenami konkurencji ze stron producentów, z datą.
- Nie ma przekreślonych ani „promocyjnych” cen.

## 10. Efekt szczytu i końca

**Źródło:** NN/g, Lexie Kane, [*The Peak–End Rule: How Impressions Become Memories*](https://www.nngroup.com/articles/peak-end-rule/), 30.12.2018: doświadczenie oceniamy głównie po najmocniejszym momencie i po zakończeniu, a nie po średniej.

**Wniosek**
- Ostatnia scena jest najmocniejsza: złożona płytka w największym kadrze, cena, zestaw i przycisk, do którego dochodzi sygnał z DE-9.
- Po niej są już tylko pytania i stopka. Model wtedy odsuwa się i gaśnie.

---

## Sprawdzenie

| Co | Jak |
|---|---|
| Test rozmycia | Zrzut pierwszego ekranu rozmyty filtrem Gaussa ok. 8 px. Nagłówek i przycisk mają zostać najwyraźniejszymi plamami. |
| Test nagłówków | Lista samych H2 po kolei (w `STORYBOARD.md`). Ma opowiadać o produkcie. |
| Jeden przycisk w kolorze akcentu na ekranie | Automatycznie, `tests/browser.test.mjs`. |
| Strona nie przewija się w bok | Automatycznie, z prawdziwym paskiem przewijania (800–2560 px). W CSS bez `100vw`: liczy pasek przewijania, więc element na „całą szerokość” wystaje za okno o pół paska. |
| Test 5 sekund | `docs/TEST-5S.md`, z ludźmi. |
