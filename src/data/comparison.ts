// Porównanie z innymi potencjostatami.
// Każda wartość konkurencji ma w komentarzu źródło (URL) i datę sprawdzenia.
// Przy aktualizacji: sprawdź stronę producenta, zmień wartość i datę.
//
// Ceny konkurencji są BEZ VAT (tak podają producenci). Nasza cena jest
// końcowa (sprzedawca zwolniony z VAT): src/config.ts, PRICE.

import { PRICE } from '../config';

type L = { pl: string; en: string };
const same = (s: string): L => ({ pl: s, en: s });
/** Wąska twarda spacja przed jednostką. */
const N = '\u202f';

export interface Source { label: string; url: string }

/**
 * Kurs referencyjny EBC: 1 EUR = 1,0704 USD (18.12.2026).
 * https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html – sprawdzone 2026-12-20
 * Służy tylko do wspólnej osi cen na wykresie; w tabeli zostają ceny w walucie producenta.
 */
export const USD_PER_EUR = 1.0704;
export const RATE_DATE = { pl: '18.12.2026', en: '2026-12-18' } as const;

/** Wartości liczbowe do wykresu na osiach (z tych samych źródeł co tekst). */
export interface Num {
  /** cena w EUR (po przeliczeniu z USD, jeśli trzeba) */
  priceEur: number;
  /** cena tak, jak podaje producent */
  priceNative: string;
  /** górna częstotliwość EIS w Hz, null = brak EIS */
  eisMaxHz: number | null;
  /** największy |E| w V */
  potentialV: number;
  /** największy |I| w A */
  currentA: number;
}

export interface Device {
  id: string;
  name: string;
  url: string;
  /** Strony, z których pochodzą wartości (przypisy pod tabelą). */
  sources: Source[];
  price: L;
  eis: L;
  potential: L;
  current: L;
  techniques: L;
  software: L;
  openness: L;
  maturity: L;
  num: Num;
  ours?: boolean;
  /** false = tylko w tabeli, bez znacznika na osiach (np. gdy podpisy by na siebie nachodziły) */
  chart?: boolean;
}

export const OURS: Device = {
  id: 'ours',
  name: 'AD5941 + RP2040',
  url: '',
  sources: [],
  ours: true,
  // w tabeli obok cen konkurencji bez VAT: końcowa, a dopóki sprzedaż nie ruszy, też planowana (config.ts)
  price: PRICE.planned.pl
    ? { pl: `${PRICE.label.pl} (planowana cena końcowa)`, en: `${PRICE.label.en} (planned final price)` }
    : { pl: `${PRICE.label.pl} (cena końcowa)`, en: `${PRICE.label.en} (final price)` },
  // Granice z firmware 0.1.0: ad5940_firmware/docs/PROTOCOL.md (EIS: f_start_Hz, f_end_Hz 0,1–200 000)
  eis: { pl: `tak, 0,1${N}Hz – 200${N}kHz`, en: `yes, 0.1${N}Hz – 200${N}kHz` },
  // PROTOCOL.md: |E| ≤ 1000 mV
  potential: same(`±1${N}V`),
  // PROTOCOL.md: I_max_nA do 3 000 000
  current: same(`±3${N}mA`),
  techniques: same('CV, LSV, DPV, SWV, CA, OCP, EIS'),
  software: {
    pl: 'aplikacja w przeglądarce, bez instalacji; Python (potctl)',
    en: 'browser app, nothing to install; Python (potctl)',
  },
  openness: { pl: 'aplikacja MIT, otwarty protokół', en: 'MIT-licensed app, open protocol' },
  maturity: { pl: 'prototyp, testy w styczniu 2027', en: 'prototype, tests in January 2027' },
  num: { priceEur: PRICE.amount, priceNative: `${PRICE.amount}${N}€`, eisMaxHz: 200_000, potentialV: 1, currentA: 0.003 },
};

export const COMPETITORS: Device[] = [
  {
    id: 'rodeostat',
    name: 'IO Rodeo Rodeostat',
    url: 'https://iorodeo.com/products/rodeostat',
    sources: [{ label: 'iorodeo.com/products/rodeostat', url: 'https://iorodeo.com/products/rodeostat' }],
    // https://iorodeo.com/products/rodeostat – "Regular price $240.00 USD", sklep pokazuje "Sold out" – sprawdzone 2026-12-20
    price: { pl: `240${N}USD (wyprzedany)`, en: '$240 (sold out)' },
    // https://iorodeo.com/products/rodeostat – lista technik bez EIS – sprawdzone 2026-12-20
    eis: { pl: 'nie', en: 'no' },
    // https://iorodeo.com/products/rodeostat – "Output voltage ranges: +/- 1, 2, 5, 10V" – sprawdzone 2026-12-20
    potential: same(`±1 / 2 / 5 / 10${N}V`),
    // https://iorodeo.com/products/rodeostat – "Current measurement ranges: +/- 1, 10, 100, 1000uA" – sprawdzone 2026-12-20
    current: same(`±1${N}mA`),
    // https://iorodeo.com/products/rodeostat – "chronoamperometry, linear sweep, cyclic and constant voltage voltammetry" – sprawdzone 2026-12-20
    techniques: { pl: 'CV, LSV, CA, stały potencjał', en: 'CV, LSV, CA, constant voltage' },
    // https://iorodeo.com/products/rodeostat – "web-based application", biblioteka Python – sprawdzone 2026-12-20
    software: { pl: 'aplikacja webowa, Python', en: 'web app, Python' },
    // https://iorodeo.com/products/rodeostat – "Rodeostat is Open Hardware certified" – sprawdzone 2026-12-20
    openness: { pl: 'otwarty sprzęt i kod (certyfikat OSHWA)', en: 'open hardware and code (OSHWA certified)' },
    // https://iorodeo.com/products/rodeostat – produkt w sprzedaży od lat (przewodnik z 2022 r.) – sprawdzone 2026-12-20
    maturity: { pl: 'sprzedawany od lat', en: 'on sale for years' },
    // wartości z komentarzy wyżej; cena przeliczona kursem USD_PER_EUR
    num: { priceEur: 240 / USD_PER_EUR, priceNative: `240${N}USD`, eisMaxHz: null, potentialV: 10, currentA: 0.001 },
  },
  {
    id: 'ossila',
    name: 'Ossila Potentiostat',
    url: 'https://www.ossila.com/products/potentiostat',
    sources: [{ label: 'ossila.com/products/potentiostat', url: 'https://www.ossila.com/products/potentiostat' }],
    // https://www.ossila.com/products/potentiostat – T2006A1 (sam przyrząd) $2,100, T2006B1/C1 (zestaw z elektrodą odniesienia) $2,700, "Excluding VAT" – sprawdzone 2026-12-20
    price: { pl: `2100${N}USD (zestaw: 2700${N}USD), bez VAT`, en: '$2,100 (kit: $2,700), excl. VAT' },
    // https://www.ossila.com/products/potentiostat – techniki: CV, LSV, OCP, elektroliza; EIS nie wymieniona – sprawdzone 2026-12-20
    eis: { pl: 'nie', en: 'no' },
    // https://www.ossila.com/products/potentiostat – "Potential Range ±7.5 V" – sprawdzone 2026-12-20
    potential: { pl: `±7,5${N}V`, en: `±7.5${N}V` },
    // https://www.ossila.com/products/potentiostat – "Maximum Current ±200 mA", "±20 μA to ±200 mA (5 ranges)" – sprawdzone 2026-12-20
    current: same(`±200${N}mA`),
    // https://www.ossila.com/products/potentiostat – "linear sweep voltammetry, cyclic voltammetry, open circuit potential, and controlled potential electrolysis" – sprawdzone 2026-12-20
    techniques: { pl: 'CV, LSV, OCP, elektroliza', en: 'CV, LSV, OCP, electrolysis' },
    // https://www.ossila.com/products/potentiostat – "easy-to-use PC software", "Communication USB-B" – sprawdzone 2026-12-20
    software: { pl: 'program na PC, USB-B', en: 'PC software, USB-B' },
    // https://www.ossila.com/products/potentiostat – brak informacji o otwartym kodzie lub sprzęcie – sprawdzone 2026-12-20
    openness: { pl: 'zamknięty', en: 'closed' },
    // https://www.ossila.com/products/potentiostat – produkt komercyjny w sprzedaży – sprawdzone 2026-12-20
    maturity: { pl: 'produkt komercyjny', en: 'commercial product' },
    // wartości z komentarzy wyżej (cena samego przyrządu T2006A1); cena przeliczona kursem USD_PER_EUR
    num: { priceEur: 2100 / USD_PER_EUR, priceNative: `2100${N}USD`, eisMaxHz: null, potentialV: 7.5, currentA: 0.2 },
  },
  {
    id: 'sensit',
    name: 'PalmSens Sensit Smart',
    url: 'https://www.palmsens.com/product/sensit-smart/',
    sources: [
      { label: 'palmsens.com – economical potentiostat (cena)', url: 'https://www.palmsens.com/potentiostat/economical-potentiostat/' },
      { label: 'Sensit Smart Brochure (PDF)', url: 'https://assets.palmsens.com/app/uploads/2025/08/Sensit-Smart-Brochure.pdf' },
      { label: 'basinc.com/products/palmsens/sensitsmart', url: 'https://www.basinc.com/products/palmsens/sensitsmart' },
    ],
    // https://www.palmsens.com/potentiostat/economical-potentiostat/ – "priced at €890 (excluding VAT and import duties)" – sprawdzone 2026-12-20
    price: { pl: `890${N}€, bez VAT i ceł`, en: '€890, excl. VAT and import duties' },
    // https://assets.palmsens.com/app/uploads/2025/08/Sensit-Smart-Brochure.pdf – "EIS frequency range 0.016 Hz to 200 kHz" – sprawdzone 2026-12-20
    eis: { pl: `tak, 0,016${N}Hz – 200${N}kHz`, en: `yes, 0.016${N}Hz – 200${N}kHz` },
    // https://assets.palmsens.com/app/uploads/2025/08/Sensit-Smart-Brochure.pdf – "full dc-potential range -1.7 V to +2 V" – sprawdzone 2026-12-20
    potential: { pl: `−1,7 … +2${N}V`, en: `−1.7 … +2${N}V` },
    // https://assets.palmsens.com/app/uploads/2025/08/Sensit-Smart-Brochure.pdf – "current ranges 100 nA to 5 mA (max ±3 mA)" – sprawdzone 2026-12-20
    current: same(`±3${N}mA`),
    // https://www.basinc.com/products/palmsens/sensitsmart – LSV, CV, SWV, DPV, NPV, CA, PAD, OCP, MA, EIS – sprawdzone 2026-12-20
    techniques: {
      pl: 'CV, LSV, DPV, SWV, NPV, CA, OCP, EIS i inne',
      en: 'CV, LSV, DPV, SWV, NPV, CA, OCP, EIS and more',
    },
    // https://www.basinc.com/products/palmsens/sensitsmart – "PSTrace software for Windows", "PStouch app for Android" – sprawdzone 2026-12-20
    software: { pl: 'PSTrace (Windows), PStouch (Android)', en: 'PSTrace (Windows), PStouch (Android)' },
    // https://assets.palmsens.com/app/uploads/2025/08/Sensit-Smart-Brochure.pdf – zamknięty, skrypty MethodSCRIPT – sprawdzone 2026-12-20
    openness: { pl: 'zamknięty, skrypty MethodSCRIPT', en: 'closed, MethodSCRIPT scripting' },
    // https://www.palmsens.com/potentiostat/economical-potentiostat/ – produkt komercyjny w sprzedaży – sprawdzone 2026-12-20
    maturity: { pl: 'produkt komercyjny', en: 'commercial product' },
    // wartości z komentarzy wyżej; |E| maks. = 2 V (zakres −1,7 … +2 V)
    num: { priceEur: 890, priceNative: `890${N}€`, eisMaxHz: 200_000, potentialV: 2, currentA: 0.003 },
  },
  {
    id: 'gx112',
    // tylko w tabeli: na osi prądu 1,5 mA leży między Rodeostatem (1 mA) a nami (3 mA) i podpisy nachodzą na siebie
    chart: false,
    name: 'GalvanoPlot GX112',
    url: 'https://galvanoplot.com/store/product/gx112/',
    sources: [
      { label: 'galvanoplot.com/store (cena)', url: 'https://galvanoplot.com/store/' },
      { label: 'galvanoplot.com/store/product/gx112', url: 'https://galvanoplot.com/store/product/gx112/' },
      { label: 'galvanoplot.com/gx100-series', url: 'https://galvanoplot.com/gx100-series/' },
    ],
    // https://galvanoplot.com/store/ – „GX112 … 950€”; ani sklep, ani strona produktu nie mówią, czy z VAT – sprawdzone 2026-12-25
    price: { pl: `950${N}€, bez informacji o VAT`, en: '€950, VAT not stated' },
    // https://galvanoplot.com/store/product/gx112/ – „Impedance Measurement Frequency Range: 15 mHz – 200 KHz” – sprawdzone 2026-12-25
    eis: { pl: `tak, 0,015${N}Hz – 200${N}kHz`, en: `yes, 0.015${N}Hz – 200${N}kHz` },
    // https://galvanoplot.com/store/product/gx112/ – „Scan Range: ±2 V” (kafelek na gx100-series: „±2V”) – sprawdzone 2026-12-25
    potential: same(`±2${N}V`),
    // https://galvanoplot.com/store/product/gx112/ – „Best Maximum Current: 1,5 mA”, 8 zakresów + autorange – sprawdzone 2026-12-25
    current: { pl: `±1,5${N}mA`, en: `±1.5${N}mA` },
    // https://galvanoplot.com/store/product/gx112/ – „DC Methods: CV, DPV, SWV, LSV, NP, CA, MA”, „Galvanostatic Measurement Methods: PSA”,
    // „Impedance Measurement Methods: EIS, IMP”, osobny wiersz „Open Circuit Potential: ±1,6 V” (stąd OCP); bipotencjostat (WE1, WE2) – sprawdzone 2026-12-25
    techniques: {
      pl: 'CV, LSV, DPV, SWV, NPV, CA, OCP, EIS i inne; bipotencjostat',
      en: 'CV, LSV, DPV, SWV, NPV, CA, OCP, EIS and more; bi-potentiostat',
    },
    // https://galvanoplot.com/store/product/gx112/ – „Compatibility: PC, Android”, „Host Interface: USB Type C”
    // (programy GalvanoPlot SUITE i TOUCH są w sklepie osobnymi pozycjami; strona produktu nie mówi, czy któryś jest w cenie) – sprawdzone 2026-12-25
    software: { pl: 'PC i Android przez USB-C', en: 'PC and Android over USB-C' },
    // https://galvanoplot.com/store/product/gx112/ – brak informacji o otwartym kodzie lub sprzęcie – sprawdzone 2026-12-25
    openness: { pl: 'zamknięty', en: 'closed' },
    // https://galvanoplot.com/store/product/gx112/ – „Add to cart”, bez oznaczenia „Out of stock” – sprawdzone 2026-12-25
    maturity: { pl: 'produkt komercyjny', en: 'commercial product' },
    // wartości z komentarzy wyżej
    num: { priceEur: 950, priceNative: `950${N}€`, eisMaxHz: 200_000, potentialV: 2, currentA: 0.0015 },
  },
];

export const ROWS: { key: keyof Omit<Device, 'id' | 'name' | 'url' | 'ours' | 'sources'>; label: L }[] = [
  { key: 'price', label: { pl: 'Cena', en: 'Price' } },
  { key: 'eis', label: { pl: 'EIS', en: 'EIS' } },
  { key: 'potential', label: { pl: 'Potencjał', en: 'Potential' } },
  { key: 'current', label: { pl: 'Prąd maks.', en: 'Max current' } },
  { key: 'techniques', label: { pl: 'Techniki', en: 'Techniques' } },
  { key: 'software', label: { pl: 'Oprogramowanie', en: 'Software' } },
  { key: 'openness', label: { pl: 'Otwartość', en: 'Openness' } },
  { key: 'maturity', label: { pl: 'Dojrzałość', en: 'Maturity' } },
];

/** Daty sprawdzenia danych konkurencji (pokazywane pod tabelą): Rodeostat, Ossila, Sensit 20.12, GX112 25.12. */
export const CHECKED = { pl: '20–25.12.2026', en: '2026-12-20 – 2026-12-25' } as const;
