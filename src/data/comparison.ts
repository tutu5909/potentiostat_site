// Porównanie z innymi potencjostatami.
// Każda wartość konkurencji ma w komentarzu źródło (URL) i datę sprawdzenia.
// Przy aktualizacji: sprawdź stronę producenta, zmień wartość i datę.
//
// Ceny konkurencji są BEZ VAT (tak podają producenci). Nasza cena jest
// końcowa (sprzedawca zwolniony z VAT): src/config.ts, PRICE.

import { PRICE } from '../config';

type L = { pl: string; en: string };
const same = (s: string): L => ({ pl: s, en: s });

export interface Device {
  id: string;
  name: string;
  url: string;
  price: L;
  eis: L;
  potential: L;
  current: L;
  techniques: L;
  software: L;
  openness: L;
  maturity: L;
  ours?: boolean;
}

export const OURS: Device = {
  id: 'ours',
  name: 'AD5941 + RP2040',
  url: '',
  ours: true,
  price: { pl: `${PRICE.label.pl} (cena końcowa)`, en: `${PRICE.label.en} (final price)` },
  // Granice z firmware 0.1.0: ad5940_firmware/docs/PROTOCOL.md (EIS: f_start_Hz, f_end_Hz 0,1–200 000)
  eis: { pl: 'tak, 0,1 Hz – 200 kHz', en: 'yes, 0.1 Hz – 200 kHz' },
  // PROTOCOL.md: |E| ≤ 1000 mV
  potential: same('±1 V'),
  // PROTOCOL.md: I_max_nA do 3 000 000
  current: same('±3 mA'),
  techniques: same('CV, LSV, DPV, SWV, CA, OCP, EIS'),
  software: {
    pl: 'aplikacja w przeglądarce, bez instalacji; Python (potctl)',
    en: 'browser app, nothing to install; Python (potctl)',
  },
  openness: { pl: 'aplikacja MIT, otwarty protokół', en: 'MIT-licensed app, open protocol' },
  maturity: { pl: 'prototyp, testy w styczniu 2027', en: 'prototype, tests in January 2027' },
};

export const COMPETITORS: Device[] = [
  {
    id: 'rodeostat',
    name: 'IO Rodeo Rodeostat',
    url: 'https://iorodeo.com/products/rodeostat',
    // https://iorodeo.com/products/rodeostat – "Regular price $240.00 USD", sklep pokazuje "Sold out" – sprawdzone 2026-12-20
    price: { pl: '240 USD (wyprzedany)', en: '$240 (sold out)' },
    // https://iorodeo.com/products/rodeostat – lista technik bez EIS – sprawdzone 2026-12-20
    eis: { pl: 'nie', en: 'no' },
    // https://iorodeo.com/products/rodeostat – "Output voltage ranges: +/- 1, 2, 5, 10V" – sprawdzone 2026-12-20
    potential: same('±1 / 2 / 5 / 10 V'),
    // https://iorodeo.com/products/rodeostat – "Current measurement ranges: +/- 1, 10, 100, 1000uA" – sprawdzone 2026-12-20
    current: same('±1 mA'),
    // https://iorodeo.com/products/rodeostat – "chronoamperometry, linear sweep, cyclic and constant voltage voltammetry" – sprawdzone 2026-12-20
    techniques: { pl: 'CV, LSV, CA, stały potencjał', en: 'CV, LSV, CA, constant voltage' },
    // https://iorodeo.com/products/rodeostat – "web-based application", biblioteka Python – sprawdzone 2026-12-20
    software: { pl: 'aplikacja webowa, Python', en: 'web app, Python' },
    // https://iorodeo.com/products/rodeostat – "Rodeostat is Open Hardware certified" – sprawdzone 2026-12-20
    openness: { pl: 'otwarty sprzęt i kod (certyfikat OSHWA)', en: 'open hardware and code (OSHWA certified)' },
    // https://iorodeo.com/products/rodeostat – produkt w sprzedaży od lat (przewodnik z 2022 r.) – sprawdzone 2026-12-20
    maturity: { pl: 'sprzedawany od lat', en: 'on sale for years' },
  },
  {
    id: 'ossila',
    name: 'Ossila Potentiostat',
    url: 'https://www.ossila.com/products/potentiostat',
    // https://www.ossila.com/products/potentiostat – T2006A1 (sam przyrząd) $2,100, T2006B1/C1 (zestaw z elektrodą odniesienia) $2,700, "Excluding VAT" – sprawdzone 2026-12-20
    price: { pl: '2100 USD (zestaw: 2700 USD), bez VAT', en: '$2,100 (kit: $2,700), excl. VAT' },
    // https://www.ossila.com/products/potentiostat – techniki: CV, LSV, OCP, elektroliza; EIS nie wymieniona – sprawdzone 2026-12-20
    eis: { pl: 'nie', en: 'no' },
    // https://www.ossila.com/products/potentiostat – "Potential Range ±7.5 V" – sprawdzone 2026-12-20
    potential: { pl: '±7,5 V', en: '±7.5 V' },
    // https://www.ossila.com/products/potentiostat – "Maximum Current ±200 mA", "±20 μA to ±200 mA (5 ranges)" – sprawdzone 2026-12-20
    current: same('±200 mA'),
    // https://www.ossila.com/products/potentiostat – "linear sweep voltammetry, cyclic voltammetry, open circuit potential, and controlled potential electrolysis" – sprawdzone 2026-12-20
    techniques: { pl: 'CV, LSV, OCP, elektroliza', en: 'CV, LSV, OCP, electrolysis' },
    // https://www.ossila.com/products/potentiostat – "easy-to-use PC software", "Communication USB-B" – sprawdzone 2026-12-20
    software: { pl: 'program na PC, USB-B', en: 'PC software, USB-B' },
    // https://www.ossila.com/products/potentiostat – brak informacji o otwartym kodzie lub sprzęcie – sprawdzone 2026-12-20
    openness: { pl: 'zamknięty', en: 'closed' },
    // https://www.ossila.com/products/potentiostat – produkt komercyjny w sprzedaży – sprawdzone 2026-12-20
    maturity: { pl: 'produkt komercyjny', en: 'commercial product' },
  },
  {
    id: 'sensit',
    name: 'PalmSens Sensit Smart',
    url: 'https://www.palmsens.com/product/sensit-smart/',
    // https://www.palmsens.com/potentiostat/economical-potentiostat/ – "priced at €890 (excluding VAT and import duties)" – sprawdzone 2026-12-20
    price: { pl: '890 €, bez VAT i ceł', en: '€890, excl. VAT and import duties' },
    // https://assets.palmsens.com/app/uploads/2025/08/Sensit-Smart-Brochure.pdf – "EIS frequency range 0.016 Hz to 200 kHz" – sprawdzone 2026-12-20
    eis: { pl: 'tak, 0,016 Hz – 200 kHz', en: 'yes, 0.016 Hz – 200 kHz' },
    // https://assets.palmsens.com/app/uploads/2025/08/Sensit-Smart-Brochure.pdf – "full dc-potential range -1.7 V to +2 V" – sprawdzone 2026-12-20
    potential: { pl: '−1,7 … +2 V', en: '−1.7 … +2 V' },
    // https://assets.palmsens.com/app/uploads/2025/08/Sensit-Smart-Brochure.pdf – "current ranges 100 nA to 5 mA (max ±3 mA)" – sprawdzone 2026-12-20
    current: same('±3 mA'),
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
  },
];

export const ROWS: { key: keyof Omit<Device, 'id' | 'name' | 'url' | 'ours'>; label: L }[] = [
  { key: 'price', label: { pl: 'Cena', en: 'Price' } },
  { key: 'eis', label: { pl: 'EIS', en: 'EIS' } },
  { key: 'potential', label: { pl: 'Potencjał', en: 'Potential' } },
  { key: 'current', label: { pl: 'Prąd maks.', en: 'Max current' } },
  { key: 'techniques', label: { pl: 'Techniki', en: 'Techniques' } },
  { key: 'software', label: { pl: 'Oprogramowanie', en: 'Software' } },
  { key: 'openness', label: { pl: 'Otwartość', en: 'Openness' } },
  { key: 'maturity', label: { pl: 'Dojrzałość', en: 'Maturity' } },
];

/** Data ostatniego sprawdzenia danych konkurencji (pokazywana pod tabelą). */
export const CHECKED = { pl: '20 grudnia 2026', en: '20 December 2026' } as const;
