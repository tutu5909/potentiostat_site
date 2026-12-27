// Treść strony po polsku i po angielsku. Cena, zestaw i adresy: src/config.ts.
//
// Zapis jednostek: wąska twarda spacja (U+202F, stała N) między liczbą
// a jednostką, prawdziwy minus (−, U+2212), µ, Ω, ∥.

export type Lang = 'pl' | 'en';

/** Indeks dolny zapisujesz jako X_ab, np. R_ct (komponent Sub.astro). */
/** Wąska twarda spacja: „10 kΩ” nie rozdzieli się na końcu linii. */
const N = '\u202f';
/** Kabla USB-C nie ma w zestawie: to samo zdanie pod listą zestawu i w FAQ. */
const CABLE = {
  pl: 'Potrzebujesz kabla USB-C do przesyłania danych, nie tylko do ładowania.',
  en: 'You need a USB-C data cable, not a charge-only one.',
};

import { AUTHOR, INTEREST_EMAIL, priceText } from '../config';
import type { PartKey } from '../data/board';
import type { TechCode } from '../data/techniques';

interface Tech { code: TechCode; name: string; params: string[] }
/** Wiersz specyfikacji: parametr, warunki, wartość (monospace), jednostka. */
interface SpecRow { name: string; cond?: string; value: string; unit?: string; note?: number }
interface SpecGroup { title: string; rows: SpecRow[] }
/** status: odpowiedź poprzedza pełne zdanie o stanie projektu (STATUS w config.ts) */
interface Faq { q: string; a: string; list?: { strong: string; text: string }[]; status?: true }
type Axis = [x: string, y: string];

export interface Content {
  htmlLang: string;
  ogLocale: string;
  dateLocale: string;
  meta: { title: string; description: string; ogImageAlt: string };
  doc: { kind: string; rev: string; edition: string };
  nav: { label: string; items: { id: string; label: string }[]; app: string; openApp: string; switchLang: string; langLabel: string; menu: string; theme: string; themeNames: { auto: string; light: string; dark: string }; skip: string; status: string };
  hero: { h1: string; leadA: string; leadB: string; demo: string; stageAlt: string };
  about: { kicker: string; h2: string; lead: string; fig: string; figCell: string; figNote: string; figAlt: string; axisX: string; axisY: string; readout: { f: string; re: string; im: string }; uses: { title: string; text: string }[] };
  build: { kicker: string; h2: string; lead: string; parts: Record<PartKey, { name: string; text: string }>; stageAlt: string };
  steps: { kicker: string; h2: string; items: { title: string; text: string }[]; shotAlt: [string, string]; shotNote: string };
  tech: { kicker: string; h2: string; lead: string; tabsLabel: string; note: string; items: Tech[]; axes: Record<TechCode, { exc: Axis; resp: Axis }>; handle: { label: string; help: string } };
  numbers: { kicker: string; h2: string; lead: string; items: { value: string; label: string }[]; more: string };
  specs: { label: string; h2: string; lead: string; colParam: string; colCond: string; colValue: string; colUnit: string; groups: SpecGroup[]; notes: string[] };
  compare: { kicker: string; h2: string; lead: string; axes: { price: string; eis: string; potential: string; current: string }; noEis: string; oursName: string; sourcesLine: string; checked: string; rateNote: string; showTable: string; caption: string; scrollHint: string; sourcesTitle: string; pricesNote: string; picks: { strong: string; text: string }[] };
  /** Karta produktu w scenie bocznej: linia zmienia się z sekcją (wartości z config.ts i comparison.ts). */
  scene: { label: string; eisTo: string; browser: string; steps: string; techWord: string; withEis: string; source: string };
  price: { kicker: string; h2: string; note2: string; kitTitle: string; cable: string; noElectrodes: string; electrodesQ: string; list: string; listSubject: string; listNote: string; consent: string; consentLink: string; author: string; renderNote: string };
  faq: { label: string; h2: string; items: Faq[] };
  colophon: { title: string; author: string; contact: string; app: string; guide: string; licences: string; licencesText: string; fontLicences: [string, string]; edition: string; editionText: string; privacy: string; privacyText: string; privacyList: string; privacyQuestions: string; privacyPolicy: string };
  notFound: { title: string; h1: string; text: string; home: string };
}

/** Polska typografia: spójnik lub przyimek z jednej litery łączy się twardą spacją z następnym słowem. */
const ORPHAN = /(^|[\s(])([aiouwzAIOUWZ]) /g;
export const nbsp = (v: string) => v.replace(ORPHAN, '$1$2\u00a0').replace(ORPHAN, '$1$2\u00a0');
export function fixOrphans<T>(o: T, skip: (path: string) => boolean, path = ''): T {
  if (typeof o === 'string') return (skip(path) ? o : nbsp(o)) as T;
  if (Array.isArray(o)) return o.map((v, i) => fixOrphans(v, skip, `${path}.${i}`)) as T;
  if (o && typeof o === 'object') {
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fixOrphans(v, skip, path ? `${path}.${k}` : k)])) as T;
  }
  return o;
}

const RAW: Record<Lang, Content> = {
  pl: {
    htmlLang: 'pl',
    ogLocale: 'pl_PL',
    dateLocale: 'pl-PL',
    meta: {
      title: 'Tani potencjostat z EIS do 200 kHz – AD5941, USB-C, w przeglądarce',
      description:
        `Tani potencjostat EIS na AD5941: CV, DPV, SWV, chronoamperometria i spektroskopia impedancyjna do 200 kHz. Aplikacja w przeglądarce, ${priceText('pl')}.`,
      ogImageAlt: `Potencjostat AD5941: render płytki rev A, ${priceText('pl')}`,
    },
    doc: { kind: 'Karta katalogowa', rev: 'Płytka rev A', edition: 'Wydanie' },
    nav: {
      label: 'Spis treści',
      items: [
        { id: 'build', label: 'Budowa' },
        { id: 'tech', label: 'Techniki' },
        { id: 'numbers', label: 'Specyfikacja' },
        { id: 'compare', label: 'Porównanie' },
        { id: 'price', label: 'Cena' },
      ],
      app: 'Aplikacja',
      openApp: 'Otwórz aplikację',
      switchLang: 'English version',
      langLabel: 'Język',
      menu: 'Menu',
      theme: 'Motyw',
      themeNames: { auto: 'auto', light: 'jasny', dark: 'ciemny' },
      skip: 'Przejdź do treści',
      status: 'Prototyp rev A · testy w\u00a0styczniu 2027',
    },
    hero: {
      h1: 'Tani potencjostat z EIS. Mierzy w\u00a0przeglądarce.',
      leadA: `Woltamperometria i EIS do 200${N}kHz przez USB-C, bez instalacji. Dla laboratoriów, uczelni i pracowni, za`,
      leadB: '.',
      demo: 'Wypróbuj demo',
      stageAlt: 'Płytka potencjostatu: AD5941, RP2040, USB-C, złącza DE-9 i DE-15 HD',
    },
    about: {
      kicker: 'Co to jest',
      h2: 'Potencjostat zadaje napięcie i mierzy prąd',
      lead: 'Z kształtu prądu odczytasz stężenie, korozję albo stan powłoki.',
      fig: 'Rys. 1',
      figCell: 'Celka Randlesa',
      figNote: 'z trybu demo, nie pomiar z płytki.',
      figAlt: `Wykres Nyquista: półokrąg od 100${N}Ω do 10,1${N}kΩ, największa wartość −Z″ ok. 5${N}kΩ przy 159${N}Hz`,
      axisX: `Z′ / kΩ`,
      axisY: `−Z″ / kΩ`,
      readout: { f: 'f', re: 'Z′', im: '−Z″' },
      uses: [
        { title: 'Czujniki', text: 'glukoza, metale ciężkie, biosensory' },
        { title: 'Korozja', text: 'powłoki i elektrody w EIS' },
        { title: 'Dydaktyka', text: 'sztuczna celka w zestawie' },
      ],
    },
    build: {
      kicker: 'Budowa',
      h2: 'W środku: AD5941 i RP2040',
      lead: 'Sześć części robi cały pomiar.',
      stageAlt: 'Płytka rozłożona na części z numerami 1–6',
      parts: {
        afe: { name: 'AD5941', text: 'potencjostat i EIS w jednym układzie' },
        mcu: { name: 'RP2040', text: 'prowadzi pomiar, rozmawia przez USB' },
        flash: { name: `Flash 16${N}MB`, text: 'firmware i kalibracja zakresów' },
        usb: { name: 'USB-C', text: `zasilanie i dane, bezpiecznik 500${N}mA` },
        de9: { name: 'DE-9', text: 'elektrody WE, RE i CE' },
        de15: { name: 'DE-15 HD', text: `rozszerzenia: AIN, I²C, 3,3${N}V` },
      },
    },
    steps: {
      kicker: 'Start',
      h2: 'Pomiar w trzech krokach, bez instalacji',
      items: [
        { title: 'Podłącz USB-C', text: 'Płytka zgłasza się jako port szeregowy. Bez sterowników.' },
        { title: 'Otwórz aplikację w Chrome', text: 'Kliknij „Połącz”, wybierz port i technikę.' },
        { title: 'Naciśnij Start', text: 'Wykres rośnie na żywo. Zapis do CSV i PNG.' },
      ],
      shotAlt: ['Panel techniki w aplikacji: wybrana spektroskopia impedancyjna (EIS), gotowe ustawienie „Test: celka Randlesa” i parametry pomiaru', 'Gotowy wykres EIS w aplikacji: półokrąg na wykresie Nyquista i krzywe Bodego'],
      shotNote: 'Zrzuty z trybu demo.',
    },
    tech: {
      kicker: 'Techniki',
      h2: 'Siedem technik, od CV po EIS',
      lead: 'U góry zadany przebieg, na dole typowa odpowiedź.',
      tabsLabel: 'Technika',
      note: 'Kształty poglądowe z symulacji, nie pomiary.',
      handle: { label: 'Uchwyt półokręgu: R_ct i C_dl', help: 'Strzałki w lewo i w prawo zmieniają R_ct, w górę i w dół C_dl.' },
      axes: {
        EIS: { exc: ['t', 'E'], resp: ['Z′', '−Z″'] },
        CV: { exc: ['t', 'E'], resp: ['E', 'I'] },
        LSV: { exc: ['t', 'E'], resp: ['E', 'I'] },
        DPV: { exc: ['t', 'E'], resp: ['E', 'ΔI'] },
        SWV: { exc: ['t', 'E'], resp: ['E', 'ΔI'] },
        CA: { exc: ['t', 'E'], resp: ['t', 'I'] },
        OCP: { exc: ['t', 'I = 0'], resp: ['t', 'E'] },
      },
      items: [
        { code: 'EIS', name: 'Spektroskopia impedancyjna', params: [`0,1${N}Hz – 200${N}kHz`, `≤${N}128 pkt`, `AC 1–100${N}mV`] },
        { code: 'CV', name: 'Woltamperometria cykliczna', params: [`±1000${N}mV`, `krok od 0,54${N}mV`, '≤ 100 cykli'] },
        { code: 'LSV', name: 'Woltamperometria liniowa', params: [`±1000${N}mV`, `krok 2${N}ms – 60${N}s`] },
        { code: 'DPV', name: 'Pulsowa różnicowa', params: [`impuls 0,54–250${N}mV`, `2–1000${N}ms`] },
        { code: 'SWV', name: 'Fali prostokątnej', params: [`0,54–250${N}mV`, `≤${N}250${N}Hz`] },
        { code: 'CA', name: 'Chronoamperometria', params: ['≤ 8 kroków', `od 2${N}ms`] },
        { code: 'OCP', name: 'Potencjał obwodu otwartego', params: ['bez prądu', `2${N}ms – 60${N}s`] },
      ],
    },
    numbers: {
      kicker: 'Specyfikacja',
      h2: `EIS do 200${N}kHz, prąd do ±3${N}mA`,
      lead: 'Granice z firmware 0.1.0. Zmierzoną dokładność podamy po testach.',
      items: [
        { value: `0,1${N}Hz – 200${N}kHz`, label: 'zakres EIS' },
        { value: `±1${N}V`, label: 'potencjał' },
        { value: `±3${N}mA`, label: 'prąd' },
        { value: `0,54${N}mV`, label: 'krok potencjału' },
        { value: '26', label: 'zakresów prądu' },
        { value: '7', label: 'technik' },
      ],
      more: 'Pełna specyfikacja',
    },
    specs: {
      label: 'Specyfikacja',
      h2: 'Specyfikacja',
      lead: 'Granice z firmware 0.1.0 i projektu płytki rev A.',
      colParam: 'Parametr',
      colCond: 'Warunki',
      colValue: 'Wartość',
      colUnit: 'Jedn.',
      groups: [
        {
          title: 'Sterowanie potencjałem',
          rows: [
            { name: 'Zakres potencjału', cond: 'WE względem RE', value: '−1000 … +1000', unit: 'mV', note: 1 },
            { name: 'Rozdzielczość nastawy', cond: 'krok DAC', value: '0,537', unit: 'mV' },
            { name: 'Celka', value: 'WE, RE, CE', unit: '—' },
          ],
        },
        {
          title: 'Pomiar prądu',
          rows: [
            { name: 'Prąd maksymalny', value: '±3', unit: 'mA', note: 1 },
            { name: 'Zakresy prądu', cond: 'rezystory RTIA, wybór automatyczny', value: '26', unit: '—' },
            { name: 'Kalibracja zakresów', cond: `wzorzec 10${N}kΩ, 0,1${N}%`, value: 'zapis we flashu', unit: '—' },
          ],
        },
        {
          title: 'Spektroskopia impedancyjna',
          rows: [
            { name: 'Częstotliwość', value: `0,1 … 200${N}000`, unit: 'Hz', note: 1 },
            { name: 'Amplituda AC', cond: 'wartość skuteczna (rms)', value: '1 … 100', unit: 'mV' },
            { name: 'Gęstość punktów', cond: 'skala logarytmiczna', value: '1 … 50', unit: 'pkt/dek.' },
            { name: 'Punkty w pomiarze', value: '≤ 128', unit: '—' },
          ],
        },
        {
          title: 'Sprzęt',
          rows: [
            { name: 'Układy', value: 'AD5941 + RP2040', unit: '—' },
            { name: 'Zasilanie i dane', cond: 'bezpiecznik, ochrona ESD', value: `USB-C, 500${N}mA`, unit: '—' },
            { name: 'Złącze elektrod', cond: 'żeńskie', value: 'DE-9', unit: '—' },
            { name: 'Złącze rozszerzeń', cond: `4 × AIN, 4 × AFE, I²C, 3,3${N}V włączane z aplikacji`, value: 'DE-15 HD', unit: '—' },
          ],
        },
        {
          title: 'Oprogramowanie',
          rows: [
            { name: 'Aplikacja', cond: 'Chrome / Edge na komputerze', value: 'Web Serial', unit: '—', note: 2 },
            { name: 'Pliki', value: 'CSV, JSON, PNG', unit: '—' },
            { name: 'Protokół', cond: 'USB CDC, program potctl (Python)', value: 'JSON Lines', unit: '—' },
            { name: 'Watchdog', cond: 'self-test przy starcie, stan bezpieczny po błędzie', value: '5', unit: 's' },
            { name: 'Aktualizacja', cond: 'z aplikacji, bez programatora', value: 'UF2', unit: '—' },
          ],
        },
      ],
      notes: [
        'Granice nastaw z firmware 0.1.0. Zmierzoną dokładność podamy po testach płytek rev A (styczeń 2027).',
        'Aplikacja na licencji MIT. Firefox i Safari nie mają Web Serial; tryb demo działa w każdej przeglądarce.',
      ],
    },
    compare: {
      kicker: 'Porównanie',
      h2: 'Najtańszy z EIS w tym zestawieniu',
      lead: 'Ceny i zakresy ze stron producentów. Każdy wygrywa w czymś innym.',
      axes: { price: 'Cena, €', eis: 'EIS do, Hz', potential: 'Potencjał, ±V', current: 'Prąd, ±mA' },
      noEis: 'bez EIS',
      oursName: 'Ten potencjostat',
      sourcesLine: 'Źródła',
      checked: 'sprawdzone',
      rateNote: 'USD → € kursem EBC',
      showTable: 'Pokaż tabelę',
      caption: 'Porównanie potencjostatów: cena, EIS, zakresy, oprogramowanie',
      scrollHint: 'Tabela przewija się w poziomie →',
      sourcesTitle: 'Źródła',
      pricesNote: 'Ceny konkurencji są bez VAT, tak jak podają je producenci (GalvanoPlot tego nie podaje). Nasza cena jest końcowa: sprzedawca jest zwolniony z VAT.',
      picks: [
        { strong: 'Ossila', text: 'duże prądy i napięcia: baterie.' },
        { strong: 'Sensit Smart', text: 'kalibracja i wsparcie producenta.' },
        { strong: 'Rodeostat', text: 'otwarty sprzęt, bez EIS.' },
        { strong: 'GX112', text: 'bipotencjostat, Android.' },
      ],
    },
    scene: {
      label: 'Produkt',
      eisTo: 'EIS do',
      browser: 'obsługa z\u00a0przeglądarki',
      steps: 'USB-C, bez sterowników · aplikacja w\u00a0Chrome lub Edge',
      techWord: 'technik',
      withEis: 'z\u00a0EIS',
      source: 'źródło',
    },
    price: {
      kicker: 'Cena i zestaw',
      h2: 'Zestaw',
      note2: '',
      kitTitle: 'W zestawie',
      cable: CABLE.pl,
      noElectrodes: 'Elektrod nie dołączamy: pasuje każda celka trójelektrodowa.',
      electrodesQ: 'Jakie elektrody pasują?',
      list: 'Zapisz się na listę',
      listSubject: 'Potencjostat AD5941: lista zainteresowanych',
      listNote: 'Otwiera program pocztowy.',
      // RODO: zgoda przy każdym przycisku zapisu (Cena i karta obok modelu); pełna informacja w stopce (#privacy)
      consent: `Pisząc, zgadzasz się na maile o potencjostacie. Administrator: ${AUTHOR}. Zgodę możesz cofnąć w każdej chwili.`,
      consentLink: 'Szczegóły',
      author: 'Projekt i kontakt',
      renderNote: 'Render płytki bez obudowy.',
    },
    faq: {
      label: 'Pytania',
      h2: 'Pytania i odpowiedzi',
      items: [
        { q: 'Jakiej przeglądarki potrzebuję?', a: 'Chrome albo Edge na komputerze (Windows, macOS, Linux). Tylko one mają Web Serial, czyli dostęp strony do portu USB. Tryb demo działa w każdej przeglądarce, także na telefonie.' },
        { q: 'Czy moje pomiary trafiają na jakiś serwer?', a: 'Nie. Aplikacja rozmawia z płytką bezpośrednio przez USB, a pliki zapisujesz na swoim dysku.' },
        {
          q: 'Jakie elektrody pasują? Czy są w zestawie?',
          a: 'Elektrod nie dołączamy, bo zwykle masz już swoje. Pasuje każdy układ trójelektrodowy: elektroda pracująca (WE), odniesienia (RE) i pomocnicza (CE).',
          list: [
            { strong: 'Elektrody sitodrukowane (SPE)', text: 'przez adapter SPE, do którego podpinasz kabel z zestawu.' },
            { strong: 'Klasyczne elektrody w naczynku', text: 'np. dysk ze szkła węglowego, Ag/AgCl i drut platynowy, podpięte końcówkami kabla.' },
            { strong: 'Układ dwuelektrodowy', text: 'połącz RE z CE.' },
          ],
        },
        { q: 'Czy kabel USB-C jest w zestawie?', a: `Nie. ${CABLE.pl} Z kablem tylko do ładowania komputer nie zobaczy płytki.` },
        { q: 'Czym różni się od droższych potencjostatów?', a: `Ma mniejszy zakres potencjału (±1${N}V) i prądu (±3${N}mA). Do czujników i EIS to zwykle wystarcza, do baterii i elektrolizy nie.` },
        { q: 'Czy cena zawiera VAT?', a: 'Podana cena jest końcowa: sprzedawca jest zwolniony z VAT, więc VAT nie jest do niej doliczany. Poza UE kupujący może zapłacić cło i podatek importowy w swoim kraju. Wysyłka jest płatna osobno.' },
        { q: 'Czy mogę sterować nim z własnego programu?', a: 'Tak. Płytka jest wirtualnym portem szeregowym i mówi tekstowym protokołem JSON Lines. Do tego jest program potctl w Pythonie.' },
        { q: 'Czy to wyrób medyczny?', a: 'Nie. Służy do badań i nauki, nie do diagnostyki.' },
        { q: 'Kiedy będzie można kupić?', a: 'Po testach otworzymy sprzedaż, najpierw dla osób z listy zainteresowanych.', status: true },
      ],
    },
    colophon: {
      title: 'Kolofon',
      author: 'Autor',
      contact: 'Kontakt',
      app: 'Aplikacja',
      guide: 'Instrukcja',
      licences: 'Licencje',
      licencesText: 'Aplikacja: MIT. Kroje: Mona Sans i Monaspace Neon (GitHub, SIL OFL 1.1), przycięte jako Fala Sans i Fala Mono.',
      fontLicences: ['Licencja Mona Sans', 'Licencja Monaspace'],
      edition: 'Wydanie',
      editionText: 'dane z firmware 0.1.0',
      // Na podstawie polityki prywatności GoatCountera (8 czerwca 2025) i jego domyślnych ustawień
      // zbierania danych. Gdy w panelu GoatCountera włączysz coś więcej, popraw ten tekst (README).
      privacy: 'Prywatność',
      privacyText: 'Liczymy wejścia na stronę i kliknięcia przycisków, żeby wiedzieć, ile osób ją odwiedza i co klika. Robi to GoatCounter (serwery w UE): zapisuje tylko zbiorcze liczby – strona, źródło wejścia, przeglądarka, system, szerokość ekranu, kraj lub region. Nie zapisuje adresów IP, nie używa ciasteczek i nikomu nie udostępnia danych.',
      // RODO art. 13: informacja dla osób z listy zainteresowanych (administrator i adres z config.ts)
      privacyList: `Administratorem danych z listy zainteresowanych jest ${AUTHOR}, ${INTEREST_EMAIL}. Twój adres e-mail i treść wiadomości przetwarzamy na podstawie Twojej zgody (art. 6 ust. 1 lit. a RODO), tylko po to, żeby informować Cię o potencjostacie i odpowiadać na pytania. Wysłanie wiadomości jest dobrowolne, ale bez adresu nie damy Ci znać o sprzedaży. Dane trzymamy do cofnięcia zgody, najdłużej 2 lata od zapisu. Ma do nich dostęp tylko dostawca poczty (Hostido). Możesz w każdej chwili cofnąć zgodę (nie wpływa to na to, co zrobiliśmy wcześniej), poprosić o dostęp do danych, ich poprawienie, usunięcie, ograniczenie przetwarzania lub przeniesienie oraz złożyć skargę do Prezesa UODO. Nie podejmujemy automatycznych decyzji i nie profilujemy.`,
      privacyQuestions: 'Pytania:',
      privacyPolicy: 'Polityka prywatności GoatCountera',
    },
    notFound: { title: 'Nie ma takiej strony – Potencjostat AD5941', h1: 'Nie ma takiej strony', text: 'Ten adres nie istnieje. Aplikacja potencjostatu działa pod osobnym adresem.', home: 'Strona główna' },
  },

  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    dateLocale: 'en-GB',
    meta: {
      title: 'Low-cost potentiostat with EIS up to 200 kHz – AD5941, USB-C',
      description:
        `Low-cost potentiostat with EIS on the AD5941: CV, DPV, SWV, chronoamperometry and impedance spectroscopy up to 200 kHz. Browser app, ${priceText('en')}.`,
      ogImageAlt: `AD5941 potentiostat: render of the rev A board, ${priceText('en')}`,
    },
    doc: { kind: 'Datasheet', rev: 'Board rev A', edition: 'Edition' },
    nav: {
      label: 'Contents',
      items: [
        { id: 'build', label: 'Inside' },
        { id: 'tech', label: 'Techniques' },
        { id: 'numbers', label: 'Specs' },
        { id: 'compare', label: 'Comparison' },
        { id: 'price', label: 'Price' },
      ],
      app: 'App',
      openApp: 'Open the app',
      switchLang: 'Wersja polska',
      langLabel: 'Language',
      menu: 'Menu',
      theme: 'Theme',
      themeNames: { auto: 'auto', light: 'light', dark: 'dark' },
      skip: 'Skip to content',
      status: 'Prototype rev A · testing in January 2027',
    },
    hero: {
      h1: 'Low-cost potentiostat with EIS. Measures in your browser.',
      leadA: `Voltammetry and EIS up to 200${N}kHz over USB-C, nothing to install. For labs, universities and makers, at`,
      leadB: '.',
      demo: 'Try the demo',
      stageAlt: 'Potentiostat board: AD5941, RP2040, USB-C, DE-9 and DE-15 HD connectors',
    },
    about: {
      kicker: 'What it is',
      h2: 'A potentiostat sets voltage, measures current',
      lead: 'The current’s shape reveals concentration, corrosion or a coating’s state.',
      fig: 'Fig. 1',
      figCell: 'Randles cell',
      figNote: 'from the demo mode, not a board measurement.',
      figAlt: `Nyquist plot: a semicircle from 100${N}Ω to 10.1${N}kΩ, largest −Z″ about 5${N}kΩ at 159${N}Hz`,
      axisX: `Z′ / kΩ`,
      axisY: `−Z″ / kΩ`,
      readout: { f: 'f', re: 'Z′', im: '−Z″' },
      uses: [
        { title: 'Sensors', text: 'glucose, heavy metals, biosensors' },
        { title: 'Corrosion', text: 'coatings and electrodes by EIS' },
        { title: 'Teaching', text: 'dummy cell included' },
      ],
    },
    build: {
      kicker: 'Inside',
      h2: 'Inside: AD5941 and RP2040',
      lead: 'Six parts do the whole measurement.',
      stageAlt: 'The board taken apart, parts numbered 1–6',
      parts: {
        afe: { name: 'AD5941', text: 'potentiostat and EIS in one chip' },
        mcu: { name: 'RP2040', text: 'runs the measurement, talks USB' },
        flash: { name: `16${N}MB flash`, text: 'firmware and range calibration' },
        usb: { name: 'USB-C', text: `power and data, 500${N}mA fuse` },
        de9: { name: 'DE-9', text: 'electrodes WE, RE and CE' },
        de15: { name: 'DE-15 HD', text: `expansion: AIN, I²C, 3.3${N}V` },
      },
    },
    steps: {
      kicker: 'Start',
      h2: 'Measure in three steps, nothing to install',
      items: [
        { title: 'Plug in USB-C', text: 'Shows up as a serial port. No drivers.' },
        { title: 'Open the app in Chrome', text: 'Click “Connect”, pick the port and a technique.' },
        { title: 'Press Start', text: 'The plot grows live. Save CSV or PNG.' },
      ],
      shotAlt: ['The technique panel of the app: impedance spectroscopy (EIS) chosen, the “Test: Randles cell” preset and the measurement parameters', 'A finished EIS plot in the app: a semicircle on the Nyquist plot and the Bode curves'],
      shotNote: 'Screenshots from demo mode.',
    },
    tech: {
      kicker: 'Techniques',
      h2: 'Seven techniques, from CV to EIS',
      lead: 'Top: the applied waveform. Bottom: a typical response.',
      tabsLabel: 'Technique',
      note: 'Illustrative shapes from simulation, not measurements.',
      handle: { label: 'Semicircle handle: R_ct and C_dl', help: 'Left and right arrows change R_ct, up and down change C_dl.' },
      axes: {
        EIS: { exc: ['t', 'E'], resp: ['Z′', '−Z″'] },
        CV: { exc: ['t', 'E'], resp: ['E', 'I'] },
        LSV: { exc: ['t', 'E'], resp: ['E', 'I'] },
        DPV: { exc: ['t', 'E'], resp: ['E', 'ΔI'] },
        SWV: { exc: ['t', 'E'], resp: ['E', 'ΔI'] },
        CA: { exc: ['t', 'E'], resp: ['t', 'I'] },
        OCP: { exc: ['t', 'I = 0'], resp: ['t', 'E'] },
      },
      items: [
        { code: 'EIS', name: 'Impedance spectroscopy', params: [`0.1${N}Hz – 200${N}kHz`, `≤${N}128 pts`, `AC 1–100${N}mV`] },
        { code: 'CV', name: 'Cyclic voltammetry', params: [`±1000${N}mV`, `step from 0.54${N}mV`, '≤ 100 cycles'] },
        { code: 'LSV', name: 'Linear sweep voltammetry', params: [`±1000${N}mV`, `step 2${N}ms – 60${N}s`] },
        { code: 'DPV', name: 'Differential pulse', params: [`pulse 0.54–250${N}mV`, `2–1000${N}ms`] },
        { code: 'SWV', name: 'Square wave', params: [`0.54–250${N}mV`, `≤${N}250${N}Hz`] },
        { code: 'CA', name: 'Chronoamperometry', params: ['≤ 8 steps', `from 2${N}ms`] },
        { code: 'OCP', name: 'Open circuit potential', params: ['no current', `2${N}ms – 60${N}s`] },
      ],
    },
    numbers: {
      kicker: 'Specs',
      h2: `EIS to 200${N}kHz, current to ±3${N}mA`,
      lead: 'Limits from firmware 0.1.0. Measured accuracy will follow the tests.',
      items: [
        { value: `0.1${N}Hz – 200${N}kHz`, label: 'EIS range' },
        { value: `±1${N}V`, label: 'potential' },
        { value: `±3${N}mA`, label: 'current' },
        { value: `0.54${N}mV`, label: 'potential step' },
        { value: '26', label: 'current ranges' },
        { value: '7', label: 'techniques' },
      ],
      more: 'Full specifications',
    },
    specs: {
      label: 'Specifications',
      h2: 'Specifications',
      lead: 'Limits from firmware 0.1.0 and the rev A board design.',
      colParam: 'Parameter',
      colCond: 'Conditions',
      colValue: 'Value',
      colUnit: 'Unit',
      groups: [
        {
          title: 'Potential control',
          rows: [
            { name: 'Potential range', cond: 'WE vs RE', value: '−1000 … +1000', unit: 'mV', note: 1 },
            { name: 'Setpoint resolution', cond: 'DAC step', value: '0.537', unit: 'mV' },
            { name: 'Cell', value: 'WE, RE, CE', unit: '—' },
          ],
        },
        {
          title: 'Current measurement',
          rows: [
            { name: 'Maximum current', value: '±3', unit: 'mA', note: 1 },
            { name: 'Current ranges', cond: 'RTIA resistors, picked automatically', value: '26', unit: '—' },
            { name: 'Range calibration', cond: `10${N}kΩ, 0.1${N}% reference`, value: 'stored in flash', unit: '—' },
          ],
        },
        {
          title: 'Impedance spectroscopy',
          rows: [
            { name: 'Frequency', value: `0.1 … 200${N}000`, unit: 'Hz', note: 1 },
            { name: 'AC amplitude', cond: 'rms value', value: '1 … 100', unit: 'mV' },
            { name: 'Point density', cond: 'logarithmic', value: '1 … 50', unit: 'pts/dec.' },
            { name: 'Points per sweep', value: '≤ 128', unit: '—' },
          ],
        },
        {
          title: 'Hardware',
          rows: [
            { name: 'Chips', value: 'AD5941 + RP2040', unit: '—' },
            { name: 'Power and data', cond: 'fuse, ESD protection', value: `USB-C, 500${N}mA`, unit: '—' },
            { name: 'Electrode connector', cond: 'female', value: 'DE-9', unit: '—' },
            { name: 'Expansion connector', cond: `4 × AIN, 4 × AFE, I²C, 3.3${N}V switched from the app`, value: 'DE-15 HD', unit: '—' },
          ],
        },
        {
          title: 'Software',
          rows: [
            { name: 'App', cond: 'Chrome / Edge on a computer', value: 'Web Serial', unit: '—', note: 2 },
            { name: 'Files', value: 'CSV, JSON, PNG', unit: '—' },
            { name: 'Protocol', cond: 'USB CDC, potctl tool (Python)', value: 'JSON Lines', unit: '—' },
            { name: 'Watchdog', cond: 'self-test at start-up, safe state on error', value: '5', unit: 's' },
            { name: 'Updates', cond: 'from the app, no programmer', value: 'UF2', unit: '—' },
          ],
        },
      ],
      notes: [
        'Setpoint limits from firmware 0.1.0. Measured accuracy will follow after the rev A boards are tested (January 2027).',
        'The app is MIT-licensed. Firefox and Safari lack Web Serial; the demo mode runs in any browser.',
      ],
    },
    compare: {
      kicker: 'Comparison',
      h2: 'Cheapest with EIS in this comparison',
      lead: 'Prices and ranges from the makers’ pages. Each wins at something.',
      axes: { price: 'Price, €', eis: 'EIS up to, Hz', potential: 'Potential, ±V', current: 'Current, ±mA' },
      noEis: 'no EIS',
      oursName: 'This potentiostat',
      sourcesLine: 'Sources',
      checked: 'checked',
      rateNote: 'USD → € at the ECB rate',
      showTable: 'Show the table',
      caption: 'Potentiostat comparison: price, EIS, ranges, software',
      scrollHint: 'The table scrolls sideways →',
      sourcesTitle: 'Sources',
      pricesNote: 'Competitor prices exclude VAT, as the makers list them (GalvanoPlot does not say). Our price is final: the seller is VAT-exempt.',
      picks: [
        { strong: 'Ossila', text: 'large currents and voltages: batteries.' },
        { strong: 'Sensit Smart', text: 'calibration and vendor support.' },
        { strong: 'Rodeostat', text: 'open hardware, no EIS.' },
        { strong: 'GX112', text: 'bi-potentiostat, Android.' },
      ],
    },
    scene: {
      label: 'Product',
      eisTo: 'EIS up to',
      browser: 'runs in the browser',
      steps: 'USB-C, no drivers · app in Chrome or Edge',
      techWord: 'techniques',
      withEis: 'with EIS',
      source: 'source',
    },
    price: {
      kicker: 'Price and kit',
      h2: 'The kit',
      note2: '',
      kitTitle: 'In the kit',
      cable: CABLE.en,
      noElectrodes: 'Electrodes not included: any three-electrode cell fits.',
      electrodesQ: 'Which electrodes fit?',
      list: 'Join the list',
      listSubject: 'AD5941 potentiostat: interest list',
      listNote: 'Opens your e-mail program.',
      consent: `By writing, you agree to receive e-mails about the potentiostat. Data controller: ${AUTHOR}. You can withdraw your consent at any time.`,
      consentLink: 'Details',
      author: 'Design and contact',
      renderNote: 'Board render without the enclosure.',
    },
    faq: {
      label: 'Questions',
      h2: 'Questions and answers',
      items: [
        { q: 'Which browser do I need?', a: 'Chrome or Edge on a computer (Windows, macOS, Linux). Only they have Web Serial, which lets a page talk to a USB port. The demo mode runs in any browser, phones included.' },
        { q: 'Do my measurements go to a server?', a: 'No. The app talks to the board directly over USB, and you save files to your own disk.' },
        {
          q: 'Which electrodes fit? Are they included?',
          a: 'Electrodes are not included, as you usually have your own. Any three-electrode setup fits: working (WE), reference (RE) and counter (CE) electrode.',
          list: [
            { strong: 'Screen-printed electrodes (SPE)', text: 'through an SPE adapter that the kit cable plugs into.' },
            { strong: 'Classic electrodes in a beaker', text: 'e.g. a glassy carbon disc, Ag/AgCl and a platinum wire, on the cable’s clips.' },
            { strong: 'Two-electrode setup', text: 'connect RE to CE.' },
          ],
        },
        { q: 'Is a USB-C cable included?', a: `No. ${CABLE.en} With a charge-only cable the computer will not see the board.` },
        { q: 'How does it differ from more expensive potentiostats?', a: `It has a smaller potential range (±1${N}V) and current (±3${N}mA). That is usually enough for sensors and EIS, but not for batteries or electrolysis.` },
        { q: 'Does the price include VAT?', a: 'The listed price is final: the seller is VAT-exempt, so no VAT is added to it. Outside the EU, the buyer may pay customs duty and import tax in their country. Shipping is extra.' },
        { q: 'Can I control it from my own program?', a: 'Yes. The board is a virtual serial port that speaks a text-based JSON Lines protocol. There is also the potctl Python tool.' },
        { q: 'Is it a medical device?', a: 'No. It is meant for research and education, not for diagnostics.' },
        { q: 'When can I buy one?', a: 'After testing we will open sales, first to people on the interest list.', status: true },
      ],
    },
    colophon: {
      title: 'Colophon',
      author: 'Author',
      contact: 'Contact',
      app: 'App',
      guide: 'User guide',
      licences: 'Licences',
      licencesText: 'App: MIT. Typefaces: Mona Sans and Monaspace Neon (GitHub, SIL OFL 1.1), subset as Fala Sans and Fala Mono.',
      fontLicences: ['Mona Sans licence', 'Monaspace licence'],
      edition: 'Edition',
      editionText: 'data from firmware 0.1.0',
      privacy: 'Privacy',
      privacyText: 'We count page visits and button clicks to know how many people visit and what they click. GoatCounter does this (servers in the EU): it stores only aggregate counts – page, referring site, browser, system, screen width, country or region. It stores no IP addresses, uses no cookies and shares no data.',
      privacyList: `The data controller for the interest list is ${AUTHOR}, ${INTEREST_EMAIL}. We process your e-mail address and the content of your message on the basis of your consent (Art. 6(1)(a) GDPR), only to keep you informed about the potentiostat and to answer your questions. Sending a message is voluntary, but without your address we cannot let you know when sales open. We keep the data until you withdraw your consent, for no longer than 2 years from sign-up. Only our e-mail provider (Hostido) has access to it. You can withdraw your consent at any time (this does not affect anything we did before), and ask for access to your data, its rectification, erasure, restriction of processing or portability, and lodge a complaint with the President of the Personal Data Protection Office (UODO), Poland. We do not make automated decisions and do not profile.`,
      privacyQuestions: 'Questions:',
      privacyPolicy: 'GoatCounter privacy policy',
    },
    notFound: { title: 'Page not found – AD5941 Potentiostat', h1: 'Page not found', text: 'This address does not exist. The potentiostat app lives at its own address.', home: 'Home page' },
  },
};

// Meta i H1 zostają bez zmian (testy SEO sprawdzają dokładną frazę); H1 ma twardą spację wpisaną ręcznie.
export const CONTENT: Record<Lang, Content> = {
  pl: fixOrphans(RAW.pl, (p) => p.startsWith('meta') || p === 'hero.h1' || p === 'price.listSubject'),
  en: RAW.en,
};
