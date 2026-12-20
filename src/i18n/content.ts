// Treść strony po polsku i po angielsku. Cena, zestaw i adresy: src/config.ts.

export type Lang = 'pl' | 'en';

interface Item { title: string; text: string }
interface Tech { code: string; name: string; params: string[] }
interface Row { name: string; value: string; mono?: boolean }
interface Faq { q: string; a: string; list?: { strong: string; text: string }[] }

export interface Content {
  htmlLang: string;
  ogLocale: string;
  meta: { title: string; description: string; ogImageAlt: string };
  nav: { label: string; tech: string; specs: string; compare: string; price: string; faq: string; app: string; switchLang: string; themeToggle: string; skip: string };
  hero: { eyebrow: string; h1: string; lead: string; demo: string; app: string; priceNote: string; plotAlt: string; plotCaption: string };
  about: { h2: string; lead: string; items: Item[] };
  tech: { h2: string; lead: string; items: Tech[]; scripts: Item };
  photos: { h2: string; lead: string; slots: string[] };
  specs: { h2: string; lead: string; measureTitle: string; hwTitle: string; colParam: string; colValue: string; measure: Row[]; hw: Row[] };
  compare: { h2: string; lead: string; caption: string; oursName: string; checked: string; pricesNote: string; picks: { strong: string; text: string }[] };
  price: { eyebrow: string; kitTitle: string; noElectrodes: string; listH2: string; listLead: string; listButton: string; listSubject: string; listNote: string };
  faq: { h2: string; items: Faq[] };
  footer: { app: string; guide: string };
  notFound: { title: string; h1: string; text: string; home: string };
}

export const CONTENT: Record<Lang, Content> = {
  pl: {
    htmlLang: 'pl',
    ogLocale: 'pl_PL',
    meta: {
      title: 'Tani potencjostat z EIS do 200 kHz – AD5941, USB-C, w przeglądarce',
      description:
        'Tani potencjostat EIS na AD5941: CV, DPV, SWV, chronoamperometria i spektroskopia impedancyjna 0,1 Hz – 200 kHz. USB-C, aplikacja w przeglądarce, od 350 €.',
      ogImageAlt: 'Potencjostat AD5941: wykres Nyquista z pomiaru EIS i cena od 350 €',
    },
    nav: {
      label: 'Główna nawigacja',
      tech: 'Techniki',
      specs: 'Specyfikacja',
      compare: 'Porównanie',
      price: 'Cena',
      faq: 'FAQ',
      app: 'Otwórz aplikację',
      switchLang: 'English version',
      themeToggle: 'Przełącz motyw jasny / ciemny',
      skip: 'Przejdź do treści',
    },
    hero: {
      eyebrow: 'AD5941 + RP2040 · USB-C · prototyp rev A',
      h1: 'Tani potencjostat z EIS do 200 kHz, sterowany z przeglądarki',
      lead: 'Mała płytka USB-C do woltamperometrii i spektroskopii impedancyjnej. Podłączasz kabel, otwierasz stronę w Chrome i mierzysz. Bez instalowania programów i bez konta.',
      demo: 'Wypróbuj demo',
      app: 'Otwórz aplikację',
      priceNote: 'demo działa w każdej przeglądarce, bez płytki',
      plotAlt: 'Wykres Nyquista obwodu Randlesa: półokrąg o średnicy 10 kΩ, szczyt przy 159 Hz',
      plotCaption: 'EIS obwodu Randlesa (100 Ω + 10 kΩ ∥ 100 nF), 100 kHz → 1 Hz. Model z trybu demo aplikacji, nie pomiar z płytki.',
    },
    about: {
      h2: 'Potencjostat – co to jest i do czego służy',
      lead: 'Potencjostat to przyrząd, który pilnuje napięcia na elektrodzie zanurzonej w roztworze i mierzy płynący prąd. Z kształtu krzywej prądu odczytasz stężenie substancji, szybkość korozji albo stan powłoki.',
      items: [
        { title: 'Czujniki i analityka', text: 'Elektrody sitodrukowane, glukoza, metale ciężkie metodą DPV i SWV, biosensory impedancyjne.' },
        { title: 'Materiały i korozja', text: 'EIS powłok i elektrod od 0,1 Hz do 200 kHz, potencjał obwodu otwartego, chronoamperometria.' },
        { title: 'Dydaktyka i laboratorium domowe', text: 'Sztuczna celka z rezystorem 10 kΩ i obwodem Randlesa: od razu widać, czy pomiar ma sens.' },
      ],
    },
    tech: {
      h2: 'Techniki pomiarowe: woltamperometria i EIS',
      lead: 'Siedem technik w firmware, każda z wykresem na żywo w aplikacji.',
      items: [
        { code: 'EIS', name: 'Spektroskopia impedancyjna', params: ['0,1 Hz – 200 kHz', '1–50 pkt/dekadę, ≤ 128 pkt', 'AC 1–100 mV rms'] },
        { code: 'CV', name: 'Woltamperometria cykliczna', params: ['±1000 mV', 'krok 0,54–100 mV', 'do 100 cykli'] },
        { code: 'LSV', name: 'Woltamperometria liniowa', params: ['±1000 mV', 'czas kroku 2 ms – 60 s'] },
        { code: 'DPV', name: 'Woltamperometria pulsowa różnicowa', params: ['impuls ±0,54–250 mV', 'czas impulsu 2–1000 ms'] },
        { code: 'SWV', name: 'Woltamperometria fali prostokątnej', params: ['amplituda 0,54–250 mV', 'częstotliwość do 250 Hz'] },
        { code: 'CA', name: 'Chronoamperometria', params: ['do 8 kroków potencjału', 'próbkowanie od 2 ms'] },
        { code: 'OCP', name: 'Potencjał obwodu otwartego', params: ['bez prądu przez celkę', 'próbkowanie 2 ms – 60 s'] },
      ],
      scripts: { title: 'Własne skrypty', text: 'Protokół JSON Lines przez USB i program potctl w Pythonie (Windows, Linux).' },
    },
    photos: {
      h2: 'Zdjęcia',
      lead: 'Płytki rev A są w produkcji. Zdjęcia pojawią się w styczniu.',
      slots: ['Płytka z góry', 'Złącza: USB-C, DE-9, DE-15', 'Sztuczna celka'],
    },
    specs: {
      h2: 'Specyfikacja',
      lead: 'Granice z firmware 0.1.0 i projektu płytki rev A. Dokładność podamy po testach na sprzęcie.',
      measureTitle: 'Pomiar',
      hwTitle: 'Sprzęt i oprogramowanie',
      colParam: 'Parametr',
      colValue: 'Wartość',
      measure: [
        { name: 'Układ', value: 'Analog Devices AD5941 + Raspberry Pi RP2040' },
        { name: 'Potencjał WE względem RE', value: '±1000 mV', mono: true },
        { name: 'Rozdzielczość potencjału', value: '0,537 mV (krok DAC)', mono: true },
        { name: 'Prąd maksymalny', value: '±3 mA', mono: true },
        { name: 'Zakresy prądu', value: '26 rezystorów RTIA, wybór automatyczny z prądu maksymalnego' },
        { name: 'Kalibracja', value: 'RTIA względem rezystora wzorcowego 10 kΩ, 0,1 %, zapis we flashu' },
        { name: 'EIS', value: '0,1 Hz – 200 kHz, AC 1–100 mV rms, do 128 punktów', mono: true },
        { name: 'Celka', value: 'trójelektrodowa (WE, RE, CE)' },
      ],
      hw: [
        { name: 'Zasilanie i dane', value: 'USB-C, bezpiecznik 500 mA, ochrona ESD' },
        { name: 'Złącze elektrod', value: 'DE-9 żeńskie: WE, RE, CE, drugie wejście WE' },
        { name: 'Złącze rozszerzeń', value: 'DE-15 HD: 4 wejścia analogowe, 4 piny AFE, I²C, 3,3 V włączane z aplikacji' },
        { name: 'Aplikacja', value: 'Chrome / Edge na komputerze (Web Serial), licencja MIT' },
        { name: 'Pliki', value: 'CSV (także „Excel PL”), JSON, PNG' },
        { name: 'Skrypty', value: 'JSON Lines przez USB, potctl (Python)' },
        { name: 'Bezpieczeństwo', value: 'self-test przy starcie, watchdog, stan bezpieczny' },
        { name: 'Aktualizacja', value: 'plik UF2 z aplikacji, bez programatora' },
      ],
    },
    compare: {
      h2: 'Uczciwe porównanie z innymi potencjostatami',
      lead: 'Każdy z tych przyrządów wygrywa w czymś innym.',
      caption: 'Porównanie potencjostatów: cena, EIS, zakresy, oprogramowanie',
      oursName: 'Ten potencjostat',
      checked: 'Dane konkurencji ze stron producentów, sprawdzone',
      pricesNote: 'Ceny konkurencji są bez VAT, tak jak podają je producenci. Nasza cena jest końcowa: sprzedawca jest zwolniony z VAT.',
      picks: [
        { strong: 'Wybierz Ossilę', text: 'jeśli potrzebujesz dużych prądów i napięć: baterie, elektroliza, ogniwa.' },
        { strong: 'Wybierz Sensit Smart', text: 'jeśli potrzebujesz sprawdzonego przyrządu z kalibracją i wsparciem producenta.' },
        { strong: 'Wybierz Rodeostat', text: 'jeśli chcesz w pełni otwarty sprzęt i nie potrzebujesz EIS.' },
      ],
    },
    price: {
      eyebrow: 'Cena',
      kitTitle: 'W zestawie:',
      noElectrodes: 'Elektrod nie dołączamy: pasuje każda celka trójelektrodowa (FAQ niżej).',
      listH2: 'Lista zainteresowanych',
      listLead: 'Napisz, do czego chcesz użyć potencjostatu. Damy znać, gdy płytki będą gotowe do sprzedaży.',
      listButton: 'Zapisz się mailem',
      listSubject: 'Potencjostat AD5941: lista zainteresowanych',
      listNote: 'Przycisk otwiera program pocztowy. Strona niczego nie zapisuje. Adres:',
    },
    faq: {
      h2: 'FAQ',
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
        { q: 'Czym różni się od droższych potencjostatów?', a: 'Ma mniejszy zakres potencjału (±1 V) i prądu (±3 mA). Do czujników i EIS to zwykle wystarcza, do baterii i elektrolizy nie.' },
        { q: 'Czy cena zawiera VAT?', a: 'Podana cena jest końcowa. Sprzedawca jest zwolniony z VAT, więc nic do niej nie dochodzi poza ewentualną wysyłką.' },
        { q: 'Czy mogę sterować nim z własnego programu?', a: 'Tak. Płytka jest wirtualnym portem szeregowym i mówi tekstowym protokołem JSON Lines. Do tego jest program potctl w Pythonie.' },
        { q: 'Kiedy będzie można kupić?', a: 'Pierwsze płytki przychodzą w styczniu 2027. Po testach otworzymy sprzedaż, najpierw dla osób z listy zainteresowanych.' },
      ],
    },
    footer: { app: 'Aplikacja', guide: 'Instrukcja' },
    notFound: { title: 'Nie ma takiej strony – Potencjostat AD5941', h1: 'Nie ma takiej strony', text: 'Ten adres nie istnieje. Aplikacja potencjostatu działa pod osobnym adresem.', home: 'Strona główna' },
  },

  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    meta: {
      title: 'Low-cost potentiostat with EIS up to 200 kHz – AD5941, USB-C',
      description:
        'Low-cost potentiostat with EIS on the AD5941: CV, DPV, SWV, chronoamperometry and impedance spectroscopy 0.1 Hz – 200 kHz. USB-C, browser app, from €350.',
      ogImageAlt: 'AD5941 potentiostat: Nyquist plot from an EIS measurement and a price from €350',
    },
    nav: {
      label: 'Main navigation',
      tech: 'Techniques',
      specs: 'Specs',
      compare: 'Comparison',
      price: 'Price',
      faq: 'FAQ',
      app: 'Open the app',
      switchLang: 'Wersja polska',
      themeToggle: 'Switch light / dark theme',
      skip: 'Skip to content',
    },
    hero: {
      eyebrow: 'AD5941 + RP2040 · USB-C · prototype rev A',
      h1: 'Low-cost potentiostat with EIS up to 200 kHz, run from your browser',
      lead: 'A small USB-C board for voltammetry and impedance spectroscopy. Plug it in, open the page in Chrome and measure. Nothing to install, no account.',
      demo: 'Try the demo',
      app: 'Open the app',
      priceNote: 'the demo runs in any browser, no board needed',
      plotAlt: 'Nyquist plot of a Randles circuit: a 10 kΩ semicircle with its peak at 159 Hz',
      plotCaption: 'EIS of a Randles circuit (100 Ω + 10 kΩ ∥ 100 nF), 100 kHz → 1 Hz. Model from the app’s demo mode, not a measurement from the board.',
    },
    about: {
      h2: 'What a potentiostat is and what it is for',
      lead: 'A potentiostat holds the voltage of an electrode in a solution and measures the current that flows. The shape of the current curve tells you a concentration, a corrosion rate or the state of a coating.',
      items: [
        { title: 'Sensors and analysis', text: 'Screen-printed electrodes, glucose, heavy metals by DPV and SWV, impedance biosensors.' },
        { title: 'Materials and corrosion', text: 'EIS of coatings and electrodes from 0.1 Hz to 200 kHz, open circuit potential, chronoamperometry.' },
        { title: 'Teaching and home labs', text: 'A dummy cell with a 10 kΩ resistor and a Randles circuit shows at once whether a measurement makes sense.' },
      ],
    },
    tech: {
      h2: 'Techniques: voltammetry and EIS',
      lead: 'Seven techniques in the firmware, each with a live plot in the app.',
      items: [
        { code: 'EIS', name: 'Impedance spectroscopy', params: ['0.1 Hz – 200 kHz', '1–50 points/decade, ≤ 128 points', 'AC 1–100 mV rms'] },
        { code: 'CV', name: 'Cyclic voltammetry', params: ['±1000 mV', 'step 0.54–100 mV', 'up to 100 cycles'] },
        { code: 'LSV', name: 'Linear sweep voltammetry', params: ['±1000 mV', 'step time 2 ms – 60 s'] },
        { code: 'DPV', name: 'Differential pulse voltammetry', params: ['pulse ±0.54–250 mV', 'pulse time 2–1000 ms'] },
        { code: 'SWV', name: 'Square wave voltammetry', params: ['amplitude 0.54–250 mV', 'frequency up to 250 Hz'] },
        { code: 'CA', name: 'Chronoamperometry', params: ['up to 8 potential steps', 'sampling from 2 ms'] },
        { code: 'OCP', name: 'Open circuit potential', params: ['no current through the cell', 'sampling 2 ms – 60 s'] },
      ],
      scripts: { title: 'Your own scripts', text: 'A JSON Lines protocol over USB and the potctl Python tool (Windows, Linux).' },
    },
    photos: {
      h2: 'Photos',
      lead: 'The rev A boards are being made. Photos will follow in January.',
      slots: ['Board, top view', 'Connectors: USB-C, DE-9, DE-15', 'Dummy cell'],
    },
    specs: {
      h2: 'Specifications',
      lead: 'Limits from firmware 0.1.0 and the rev A board design. Accuracy will follow after hardware tests.',
      measureTitle: 'Measurement',
      hwTitle: 'Hardware and software',
      colParam: 'Parameter',
      colValue: 'Value',
      measure: [
        { name: 'Chips', value: 'Analog Devices AD5941 + Raspberry Pi RP2040' },
        { name: 'Potential, WE vs RE', value: '±1000 mV', mono: true },
        { name: 'Potential resolution', value: '0.537 mV (DAC step)', mono: true },
        { name: 'Maximum current', value: '±3 mA', mono: true },
        { name: 'Current ranges', value: '26 RTIA resistors, picked automatically from the expected current' },
        { name: 'Calibration', value: 'RTIA against a 10 kΩ, 0.1 % reference resistor, stored in flash' },
        { name: 'EIS', value: '0.1 Hz – 200 kHz, AC 1–100 mV rms, up to 128 points', mono: true },
        { name: 'Cell', value: 'three-electrode (WE, RE, CE)' },
      ],
      hw: [
        { name: 'Power and data', value: 'USB-C, 500 mA fuse, ESD protection' },
        { name: 'Electrode connector', value: 'DE-9 female: WE, RE, CE, second WE input' },
        { name: 'Expansion connector', value: 'DE-15 HD: 4 analog inputs, 4 AFE pins, I²C, 3.3 V switched from the app' },
        { name: 'App', value: 'Chrome / Edge on a computer (Web Serial), MIT licence' },
        { name: 'Files', value: 'CSV, JSON, PNG' },
        { name: 'Scripting', value: 'JSON Lines over USB, potctl (Python)' },
        { name: 'Safety', value: 'self-test at start-up, watchdog, safe state' },
        { name: 'Updates', value: 'UF2 file from the app, no programmer needed' },
      ],
    },
    compare: {
      h2: 'An honest comparison with other potentiostats',
      lead: 'Each of these instruments wins at something different.',
      caption: 'Potentiostat comparison: price, EIS, ranges, software',
      oursName: 'This potentiostat',
      checked: 'Competitor data from the makers’ websites, checked',
      pricesNote: 'Competitor prices exclude VAT, as the makers list them. Our price is final: the seller is VAT-exempt.',
      picks: [
        { strong: 'Choose Ossila', text: 'if you need large currents and voltages: batteries, electrolysis, cells.' },
        { strong: 'Choose Sensit Smart', text: 'if you need a proven, calibrated instrument with vendor support.' },
        { strong: 'Choose Rodeostat', text: 'if you want fully open hardware and do not need EIS.' },
      ],
    },
    price: {
      eyebrow: 'Price',
      kitTitle: 'In the kit:',
      noElectrodes: 'Electrodes are not included: any three-electrode cell fits (see the FAQ).',
      listH2: 'Interest list',
      listLead: 'Tell us what you would use the potentiostat for. We will let you know when boards are ready to sell.',
      listButton: 'Join by e-mail',
      listSubject: 'AD5941 potentiostat: interest list',
      listNote: 'The button opens your e-mail program. This page stores nothing. Address:',
    },
    faq: {
      h2: 'FAQ',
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
        { q: 'How does it differ from more expensive potentiostats?', a: 'It has a smaller potential range (±1 V) and current (±3 mA). That is usually enough for sensors and EIS, but not for batteries or electrolysis.' },
        { q: 'Does the price include VAT?', a: 'The listed price is final. The seller is VAT-exempt, so nothing is added to it except shipping, if any.' },
        { q: 'Can I control it from my own program?', a: 'Yes. The board is a virtual serial port that speaks a text-based JSON Lines protocol. There is also the potctl Python tool.' },
        { q: 'When can I buy one?', a: 'The first boards arrive in January 2027. After testing we will open sales, first to people on the interest list.' },
      ],
    },
    footer: { app: 'App', guide: 'User guide' },
    notFound: { title: 'Page not found – AD5941 Potentiostat', h1: 'Page not found', text: 'This address does not exist. The potentiostat app lives at its own address.', home: 'Home page' },
  },
};
