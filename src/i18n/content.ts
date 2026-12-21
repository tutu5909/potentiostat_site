// Treść strony po polsku i po angielsku. Cena, zestaw i adresy: src/config.ts.
//
// Zapis jednostek: wąska twarda spacja (U+202F, stała N) między liczbą
// a jednostką, prawdziwy minus (−, U+2212), µ, Ω, ∥.

export type Lang = 'pl' | 'en';

/** Indeks dolny zapisujesz jako X_ab, np. R_ct (komponent Sub.astro). */
/** Wąska twarda spacja: „10 kΩ” nie rozdzieli się na końcu linii. */
const N = '\u202f';

export type Wave = 'eis' | 'cv' | 'lsv' | 'dpv' | 'swv' | 'ca' | 'ocp';

interface Tech { code: string; wave: Wave; name: string; params: string[] }
/** Wiersz specyfikacji: parametr, warunki, wartość (monospace), jednostka. */
interface SpecRow { name: string; cond?: string; value: string; unit?: string; note?: number }
interface SpecGroup { title: string; rows: SpecRow[] }
interface Faq { q: string; a: string; list?: { strong: string; text: string }[] }

export interface Content {
  htmlLang: string;
  ogLocale: string;
  dateLocale: string;
  meta: { title: string; description: string; ogImageAlt: string };
  doc: { kind: string; rev: string; edition: string };
  nav: { label: string; items: { id: string; label: string }[]; app: string; switchLang: string; theme: string; themeNames: { auto: string; light: string; dark: string }; skip: string };
  hero: {
    label: string;
    h1: string;
    lead: string;
    keyTitle: string;
    key: { k: string; v: string }[];
    demo: string;
    app: string;
    demoNote: string;
    fig: string;
    figTitle: string;
    figCaption: string;
    figAlt: string;
    axisX: string;
    axisY: string;
    tab: string;
    tabTitle: string;
    readout: { title: string; f: string; re: string; im: string; replay: string };
    figNote: string;
  };
  signal: { start: string; scopes: Record<'about' | 'build' | 'steps' | 'tech' | 'specs' | 'compare', string> };
  build: { label: string; h2: string; lead: string; counter: string; parts: Record<'afe' | 'mcu' | 'flash' | 'usb' | 'de9' | 'de15', { name: string; text: string }>; boardAlt: string; placeholder: string };
  statusLabel: string;
  about: { label: string; h2: string; lead: string; items: { title: string; text: string }[] };
  tech: { label: string; h2: string; lead: string; colWave: string; colTech: string; colParams: string; items: Tech[]; scripts: string };
  specs: { label: string; h2: string; lead: string; colParam: string; colCond: string; colValue: string; colUnit: string; groups: SpecGroup[]; notes: string[] };
  figures: { label: string; h2: string; lead: string; pending: string; items: { title: string; caption: string }[] };
  compare: { label: string; h2: string; lead: string; caption: string; scrollHint: string; oursName: string; sourcesTitle: string; checked: string; pricesNote: string; picks: { strong: string; text: string }[] };
  price: { label: string; h2: string; priceTitle: string; kitTitle: string; colPos: string; colItem: string; colQty: string; noElectrodes: string; listH3: string; listLead: string; listButton: string; listSubject: string; listNote: string };
  faq: { label: string; h2: string; items: Faq[] };
  colophon: { title: string; author: string; contact: string; app: string; guide: string; licences: string; licencesText: string; fontLicence: string; edition: string; editionText: string };
  notFound: { title: string; h1: string; text: string; home: string };
}

/** Polska typografia: spójnik lub przyimek z jednej litery łączy się twardą spacją z następnym słowem. */
const ORPHAN = /(^|[\s(])([aiouwzAIOUWZ]) /g;
const nbsp = (v: string) => v.replace(ORPHAN, '$1$2\u00a0').replace(ORPHAN, '$1$2\u00a0');
function fixOrphans<T>(o: T, skip: (path: string) => boolean, path = ''): T {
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
        'Tani potencjostat EIS na AD5941: CV, DPV, SWV, chronoamperometria i spektroskopia impedancyjna 0,1 Hz – 200 kHz. USB-C, aplikacja w przeglądarce, od 350 €.',
      ogImageAlt: 'Potencjostat AD5941: wykres Nyquista celki Randlesa i cena od 350 €',
    },
    doc: { kind: 'Karta katalogowa', rev: 'Płytka rev A', edition: 'Wydanie' },
    nav: {
      label: 'Spis treści',
      items: [
        { id: 'about', label: 'Opis' },
        { id: 'build', label: 'Budowa' },
        { id: 'tech', label: 'Techniki' },
        { id: 'specs', label: 'Specyfikacja' },
        { id: 'figures', label: 'Ryciny' },
        { id: 'compare', label: 'Porównanie' },
        { id: 'price', label: 'Cena' },
        { id: 'faq', label: 'Pytania' },
      ],
      app: 'Aplikacja',
      switchLang: 'English version',
      theme: 'Motyw',
      themeNames: { auto: 'auto', light: 'jasny', dark: 'ciemny' },
      skip: 'Przejdź do treści',
    },
    hero: {
      label: '01 — Pomiar na żywo',
      h1: 'Tani potencjostat z EIS. Mierzy w\u00a0przeglądarce.',
      lead: 'Płytka USB-C do woltamperometrii i spektroskopii impedancyjnej. Mierzysz w Chrome, bez instalacji i bez konta.',
      keyTitle: 'Najważniejsze parametry',
      key: [
        { k: 'EIS', v: `0,1${N}Hz – 200${N}kHz` },
        { k: 'Potencjał', v: `±1000${N}mV` },
        { k: 'Prąd', v: `±3${N}mA, 26 zakresów` },
        { k: 'Techniki', v: 'CV LSV DPV SWV CA OCP EIS' },
        { k: 'Złącze', v: 'USB-C, Web Serial' },
      ],
      demo: 'Wypróbuj demo',
      app: 'Otwórz aplikację',
      demoNote: 'Demo działa w każdej przeglądarce, bez płytki.',
      fig: 'Rys. 1',
      figTitle: 'Wykres Nyquista celki Randlesa',
      figCaption: `R_s = 100${N}Ω, R_ct = 10${N}kΩ, C_dl = 100${N}nF; 100${N}kHz → 1${N}Hz, 10 punktów na dekadę. Model z trybu demo aplikacji, nie pomiar z płytki.`,
      figAlt: `Wykres Nyquista: półokrąg od 100${N}Ω do 10,1${N}kΩ, największa wartość −Z″ ok. 5${N}kΩ przy 159${N}Hz`,
      axisX: `Z′ / kΩ`,
      axisY: `−Z″ / kΩ`,
      tab: 'Tab. 1',
      tabTitle: 'Wybrane punkty widma z rys. 1',
      figNote: 'Model z trybu demo aplikacji, nie pomiar z płytki.',
      readout: { title: 'Odczyt', f: 'f', re: 'Z′', im: '−Z″', replay: 'Zmierz jeszcze raz' },
    },
    signal: {
      start: 'sygnał → WE',
      scopes: { about: 'E(t) · skok potencjału', build: 'AD5941 · sinus EIS', steps: 'USB · dane', tech: 'CV · trójkąt', specs: `DAC · krok 0,54${N}mV`, compare: 'skala log' },
    },
    build: {
      label: '02 — Budowa',
      h2: 'Co jest w środku',
      lead: 'Sześć elementów, które robią cały pomiar. Przewiń, żeby rozłożyć płytkę.',
      counter: 'Element',
      boardAlt: 'Płytka z góry: AD5941, RP2040, flash, USB-C, złącza DE-9 i DE-15 HD',
      placeholder: 'Model zastępczy, wymiary przybliżone – render z KiCada wkrótce.',
      parts: {
        afe: { name: 'AD5941', text: 'Analogowy front-end: potencjostat i EIS do 200 kHz w jednym układzie.' },
        mcu: { name: 'RP2040', text: 'Mikrokontroler: prowadzi pomiar i rozmawia z komputerem przez USB.' },
        flash: { name: 'Flash 16 MB', text: 'Firmware i kalibracja zakresów prądu.' },
        usb: { name: 'USB-C', text: 'Zasilanie i dane; bezpiecznik 500 mA, ochrona ESD.' },
        de9: { name: 'DE-9', text: 'Elektrody: pracująca (WE), odniesienia (RE), pomocnicza (CE).' },
        de15: { name: 'DE-15 HD', text: 'Rozszerzenia: 4 × AIN, 4 × AFE, I²C, 3,3 V z aplikacji.' },
      },
    },
    statusLabel: 'Status',
    about: {
      label: 'Opis',
      h2: 'Potencjostat – co to jest i do czego służy',
      lead: 'Potencjostat utrzymuje zadane napięcie elektrody pracującej względem elektrody odniesienia i mierzy prąd, który przy tym płynie. Z kształtu krzywej prądu odczytasz stężenie substancji, szybkość korozji albo stan powłoki.',
      items: [
        { title: 'Czujniki i analityka', text: 'Elektrody sitodrukowane, glukoza, metale ciężkie metodą DPV i SWV, biosensory impedancyjne.' },
        { title: 'Materiały i korozja', text: `EIS powłok i elektrod od 0,1${N}Hz do 200${N}kHz, potencjał obwodu otwartego, chronoamperometria.` },
        { title: 'Dydaktyka i laboratorium domowe', text: `Sztuczna celka z rezystorem 10${N}kΩ i obwodem Randlesa pokazuje od razu, czy pomiar ma sens.` },
      ],
    },
    tech: {
      label: 'Techniki',
      h2: 'Techniki pomiarowe: woltamperometria i EIS',
      lead: 'Siedem technik w firmware, każda z wykresem na żywo w aplikacji.',
      colWave: 'Przebieg',
      colTech: 'Technika',
      colParams: 'Zakres parametrów',
      items: [
        { code: 'EIS', wave: 'eis', name: 'Spektroskopia impedancyjna', params: [`0,1${N}Hz – 200${N}kHz`, `1–50 pkt/dekadę, ≤${N}128 pkt`, `AC 1–100${N}mV rms`] },
        { code: 'CV', wave: 'cv', name: 'Woltamperometria cykliczna', params: [`±1000${N}mV`, `krok 0,54–100${N}mV`, 'do 100 cykli'] },
        { code: 'LSV', wave: 'lsv', name: 'Woltamperometria liniowa', params: [`±1000${N}mV`, `czas kroku 2${N}ms – 60${N}s`] },
        { code: 'DPV', wave: 'dpv', name: 'Woltamperometria pulsowa różnicowa', params: [`impuls ±0,54–250${N}mV`, `czas impulsu 2–1000${N}ms`] },
        { code: 'SWV', wave: 'swv', name: 'Woltamperometria fali prostokątnej', params: [`amplituda 0,54–250${N}mV`, `częstotliwość ≤${N}250${N}Hz`] },
        { code: 'CA', wave: 'ca', name: 'Chronoamperometria', params: ['do 8 kroków potencjału', `próbkowanie od 2${N}ms`] },
        { code: 'OCP', wave: 'ocp', name: 'Potencjał obwodu otwartego', params: ['bez prądu przez celkę', `próbkowanie 2${N}ms – 60${N}s`] },
      ],
      scripts: 'Własne skrypty: protokół JSON Lines przez USB i program potctl w Pythonie (Windows, Linux).',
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
    figures: {
      label: 'Ryciny',
      h2: 'Zdjęcia płytki',
      lead: 'Płytki rev A są w produkcji. Zdjęcia uzupełnimy w styczniu 2027.',
      pending: 'Zdjęcie w przygotowaniu',
      items: [
        { title: 'Rys. 2', caption: 'Płytka rev A, widok z góry. Zdjęcie: styczeń 2027.' },
        { title: 'Rys. 3', caption: 'Złącza: USB-C, DE-9 (elektrody), DE-15 HD (rozszerzenia). Zdjęcie: styczeń 2027.' },
        { title: 'Rys. 4', caption: `Sztuczna celka: 10${N}kΩ i obwód Randlesa. Zdjęcie: styczeń 2027.` },
      ],
    },
    compare: {
      label: 'Porównanie',
      h2: 'Uczciwe porównanie z innymi potencjostatami',
      lead: 'Każdy z tych przyrządów wygrywa w czymś innym.',
      caption: 'Porównanie potencjostatów: cena, EIS, zakresy, oprogramowanie',
      scrollHint: 'Tabela przewija się w poziomie →',
      oursName: 'Ten potencjostat',
      sourcesTitle: 'Źródła',
      checked: 'sprawdzone',
      pricesNote: 'Ceny konkurencji są bez VAT, tak jak podają je producenci. Nasza cena jest końcowa: sprzedawca jest zwolniony z VAT.',
      picks: [
        { strong: 'Ossila', text: 'jeśli potrzebujesz dużych prądów i napięć: baterie, elektroliza, ogniwa.' },
        { strong: 'Sensit Smart', text: 'jeśli potrzebujesz sprawdzonego przyrządu z kalibracją i wsparciem producenta.' },
        { strong: 'Rodeostat', text: 'jeśli chcesz w pełni otwarty sprzęt i nie potrzebujesz EIS.' },
      ],
    },
    price: {
      label: 'Cena',
      h2: 'Cena i zamówienie',
      priceTitle: 'Cena',
      kitTitle: 'Skład zestawu',
      colPos: 'Poz.',
      colItem: 'Opis',
      colQty: 'Szt.',
      noElectrodes: 'Elektrod nie dołączamy: pasuje każda celka trójelektrodowa (pytanie 9.3).',
      listH3: 'Lista zainteresowanych',
      listLead: 'Napisz, do czego chcesz użyć potencjostatu. Damy znać, gdy płytki będą gotowe do sprzedaży.',
      listButton: 'Zapisz się mailem',
      listSubject: 'Potencjostat AD5941: lista zainteresowanych',
      listNote: 'Przycisk otwiera program pocztowy. Strona niczego nie zapisuje.',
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
        { q: 'Czym różni się od droższych potencjostatów?', a: `Ma mniejszy zakres potencjału (±1${N}V) i prądu (±3${N}mA). Do czujników i EIS to zwykle wystarcza, do baterii i elektrolizy nie.` },
        { q: 'Czy cena zawiera VAT?', a: 'Podana cena jest końcowa. Sprzedawca jest zwolniony z VAT, więc nic do niej nie dochodzi poza ewentualną wysyłką.' },
        { q: 'Czy mogę sterować nim z własnego programu?', a: 'Tak. Płytka jest wirtualnym portem szeregowym i mówi tekstowym protokołem JSON Lines. Do tego jest program potctl w Pythonie.' },
        { q: 'Kiedy będzie można kupić?', a: 'Pierwsze płytki przychodzą w styczniu 2027. Po testach otworzymy sprzedaż, najpierw dla osób z listy zainteresowanych.' },
      ],
    },
    colophon: {
      title: 'Kolofon',
      author: 'Autor',
      contact: 'Kontakt',
      app: 'Aplikacja',
      guide: 'Instrukcja',
      licences: 'Licencje',
      licencesText: 'Aplikacja: MIT. Krój: IBM Plex (SIL OFL 1.1), podzbiór jako Karta Sans i Karta Mono.',
      fontLicence: 'Tekst licencji OFL',
      edition: 'Wydanie',
      editionText: 'dane z firmware 0.1.0',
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
        'Low-cost potentiostat with EIS on the AD5941: CV, DPV, SWV, chronoamperometry and impedance spectroscopy 0.1 Hz – 200 kHz. USB-C, browser app, from €350.',
      ogImageAlt: 'AD5941 potentiostat: Nyquist plot of a Randles cell and a price from €350',
    },
    doc: { kind: 'Datasheet', rev: 'Board rev A', edition: 'Edition' },
    nav: {
      label: 'Contents',
      items: [
        { id: 'about', label: 'Overview' },
        { id: 'build', label: 'Inside' },
        { id: 'tech', label: 'Techniques' },
        { id: 'specs', label: 'Specifications' },
        { id: 'figures', label: 'Figures' },
        { id: 'compare', label: 'Comparison' },
        { id: 'price', label: 'Price' },
        { id: 'faq', label: 'Questions' },
      ],
      app: 'App',
      switchLang: 'Wersja polska',
      theme: 'Theme',
      themeNames: { auto: 'auto', light: 'light', dark: 'dark' },
      skip: 'Skip to content',
    },
    hero: {
      label: '01 — Live measurement',
      h1: 'Low-cost potentiostat with EIS. Measures in your browser.',
      lead: 'A USB-C board for voltammetry and impedance spectroscopy. You measure in Chrome – nothing to install, no account.',
      keyTitle: 'Key parameters',
      key: [
        { k: 'EIS', v: `0.1${N}Hz – 200${N}kHz` },
        { k: 'Potential', v: `±1000${N}mV` },
        { k: 'Current', v: `±3${N}mA, 26 ranges` },
        { k: 'Techniques', v: 'CV LSV DPV SWV CA OCP EIS' },
        { k: 'Interface', v: 'USB-C, Web Serial' },
      ],
      demo: 'Try the demo',
      app: 'Open the app',
      demoNote: 'The demo runs in any browser, no board needed.',
      fig: 'Fig. 1',
      figTitle: 'Nyquist plot of a Randles cell',
      figCaption: `R_s = 100${N}Ω, R_ct = 10${N}kΩ, C_dl = 100${N}nF; 100${N}kHz → 1${N}Hz, 10 points per decade. Model from the app’s demo mode, not a measurement from the board.`,
      figAlt: `Nyquist plot: a semicircle from 100${N}Ω to 10.1${N}kΩ, largest −Z″ about 5${N}kΩ at 159${N}Hz`,
      axisX: `Z′ / kΩ`,
      axisY: `−Z″ / kΩ`,
      tab: 'Table 1',
      tabTitle: 'Selected points of the spectrum in Fig. 1',
      figNote: 'Model from the app’s demo mode, not a board measurement.',
      readout: { title: 'Reading', f: 'f', re: 'Z′', im: '−Z″', replay: 'Measure again' },
    },
    signal: {
      start: 'signal → WE',
      scopes: { about: 'E(t) · potential step', build: 'AD5941 · EIS sine', steps: 'USB · data', tech: 'CV · triangle', specs: `DAC · 0.54${N}mV step`, compare: 'log scale' },
    },
    build: {
      label: '02 — Inside',
      h2: 'What is inside',
      lead: 'Six parts do the whole measurement. Scroll to take the board apart.',
      counter: 'Part',
      boardAlt: 'Board top view: AD5941, RP2040, flash, USB-C, DE-9 and DE-15 HD connectors',
      placeholder: 'Placeholder model, approximate dimensions – KiCad render coming.',
      parts: {
        afe: { name: 'AD5941', text: 'Analog front end: potentiostat and EIS up to 200 kHz in one chip.' },
        mcu: { name: 'RP2040', text: 'Microcontroller: runs the measurement and talks to the computer over USB.' },
        flash: { name: '16 MB flash', text: 'Firmware and current-range calibration.' },
        usb: { name: 'USB-C', text: 'Power and data; 500 mA fuse, ESD protection.' },
        de9: { name: 'DE-9', text: 'Electrodes: working (WE), reference (RE), counter (CE).' },
        de15: { name: 'DE-15 HD', text: 'Expansion: 4 × AIN, 4 × AFE, I²C, 3.3 V from the app.' },
      },
    },
    statusLabel: 'Status',
    about: {
      label: 'Overview',
      h2: 'What a potentiostat is and what it is for',
      lead: 'A potentiostat holds the working electrode at a set potential against the reference electrode and measures the current that flows. The shape of the current curve tells you a concentration, a corrosion rate or the state of a coating.',
      items: [
        { title: 'Sensors and analysis', text: 'Screen-printed electrodes, glucose, heavy metals by DPV and SWV, impedance biosensors.' },
        { title: 'Materials and corrosion', text: `EIS of coatings and electrodes from 0.1${N}Hz to 200${N}kHz, open circuit potential, chronoamperometry.` },
        { title: 'Teaching and home labs', text: `A dummy cell with a 10${N}kΩ resistor and a Randles circuit shows at once whether a measurement makes sense.` },
      ],
    },
    tech: {
      label: 'Techniques',
      h2: 'Techniques: voltammetry and EIS',
      lead: 'Seven techniques in the firmware, each with a live plot in the app.',
      colWave: 'Waveform',
      colTech: 'Technique',
      colParams: 'Parameter range',
      items: [
        { code: 'EIS', wave: 'eis', name: 'Impedance spectroscopy', params: [`0.1${N}Hz – 200${N}kHz`, `1–50 pts/decade, ≤${N}128 pts`, `AC 1–100${N}mV rms`] },
        { code: 'CV', wave: 'cv', name: 'Cyclic voltammetry', params: [`±1000${N}mV`, `step 0.54–100${N}mV`, 'up to 100 cycles'] },
        { code: 'LSV', wave: 'lsv', name: 'Linear sweep voltammetry', params: [`±1000${N}mV`, `step time 2${N}ms – 60${N}s`] },
        { code: 'DPV', wave: 'dpv', name: 'Differential pulse voltammetry', params: [`pulse ±0.54–250${N}mV`, `pulse time 2–1000${N}ms`] },
        { code: 'SWV', wave: 'swv', name: 'Square wave voltammetry', params: [`amplitude 0.54–250${N}mV`, `frequency ≤${N}250${N}Hz`] },
        { code: 'CA', wave: 'ca', name: 'Chronoamperometry', params: ['up to 8 potential steps', `sampling from 2${N}ms`] },
        { code: 'OCP', wave: 'ocp', name: 'Open circuit potential', params: ['no current through the cell', `sampling 2${N}ms – 60${N}s`] },
      ],
      scripts: 'Your own scripts: a JSON Lines protocol over USB and the potctl Python tool (Windows, Linux).',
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
    figures: {
      label: 'Figures',
      h2: 'Board photos',
      lead: 'The rev A boards are being made. Photos will follow in January 2027.',
      pending: 'Photo in preparation',
      items: [
        { title: 'Fig. 2', caption: 'Board rev A, top view. Photo: January 2027.' },
        { title: 'Fig. 3', caption: 'Connectors: USB-C, DE-9 (electrodes), DE-15 HD (expansion). Photo: January 2027.' },
        { title: 'Fig. 4', caption: `Dummy cell: 10${N}kΩ and a Randles circuit. Photo: January 2027.` },
      ],
    },
    compare: {
      label: 'Comparison',
      h2: 'An honest comparison with other potentiostats',
      lead: 'Each of these instruments wins at something different.',
      caption: 'Potentiostat comparison: price, EIS, ranges, software',
      scrollHint: 'The table scrolls sideways →',
      oursName: 'This potentiostat',
      sourcesTitle: 'Sources',
      checked: 'checked',
      pricesNote: 'Competitor prices exclude VAT, as the makers list them. Our price is final: the seller is VAT-exempt.',
      picks: [
        { strong: 'Ossila', text: 'if you need large currents and voltages: batteries, electrolysis, cells.' },
        { strong: 'Sensit Smart', text: 'if you need a proven, calibrated instrument with vendor support.' },
        { strong: 'Rodeostat', text: 'if you want fully open hardware and do not need EIS.' },
      ],
    },
    price: {
      label: 'Price',
      h2: 'Price and ordering',
      priceTitle: 'Price',
      kitTitle: 'Kit contents',
      colPos: 'Item',
      colItem: 'Description',
      colQty: 'Qty',
      noElectrodes: 'Electrodes are not included: any three-electrode cell fits (question 9.3).',
      listH3: 'Interest list',
      listLead: 'Tell us what you would use the potentiostat for. We will let you know when boards are ready to sell.',
      listButton: 'Join by e-mail',
      listSubject: 'AD5941 potentiostat: interest list',
      listNote: 'The button opens your e-mail program. This page stores nothing.',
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
        { q: 'How does it differ from more expensive potentiostats?', a: `It has a smaller potential range (±1${N}V) and current (±3${N}mA). That is usually enough for sensors and EIS, but not for batteries or electrolysis.` },
        { q: 'Does the price include VAT?', a: 'The listed price is final. The seller is VAT-exempt, so nothing is added to it except shipping, if any.' },
        { q: 'Can I control it from my own program?', a: 'Yes. The board is a virtual serial port that speaks a text-based JSON Lines protocol. There is also the potctl Python tool.' },
        { q: 'When can I buy one?', a: 'The first boards arrive in January 2027. After testing we will open sales, first to people on the interest list.' },
      ],
    },
    colophon: {
      title: 'Colophon',
      author: 'Author',
      contact: 'Contact',
      app: 'App',
      guide: 'User guide',
      licences: 'Licences',
      licencesText: 'App: MIT. Typeface: IBM Plex (SIL OFL 1.1), subset as Karta Sans and Karta Mono.',
      fontLicence: 'OFL licence text',
      edition: 'Edition',
      editionText: 'data from firmware 0.1.0',
    },
    notFound: { title: 'Page not found – AD5941 Potentiostat', h1: 'Page not found', text: 'This address does not exist. The potentiostat app lives at its own address.', home: 'Home page' },
  },
};

// Meta i H1 zostają bez zmian (testy SEO sprawdzają dokładną frazę); H1 ma twardą spację wpisaną ręcznie.
export const CONTENT: Record<Lang, Content> = {
  pl: fixOrphans(RAW.pl, (p) => p.startsWith('meta') || p === 'hero.h1' || p === 'price.listSubject'),
  en: RAW.en,
};
