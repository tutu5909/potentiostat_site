// Stałe strony. Tu zmieniasz cenę, skład zestawu, adresy i termin.
// Wszystko inne (treść PL/EN, schema.org, Open Graph) bierze wartości stąd.

export const SITE_URL = 'https://potentiostat.wavecross.eu';
export const APP_URL = 'https://app.potentiostat.wavecross.eu';
export const DEMO_URL = `${APP_URL}/?demo`;
export const INTEREST_EMAIL = 'potentiostat@wavecross.eu';

/**
 * Statystyki odwiedzin w GoatCounter (https://www.goatcounter.com): kod strony z panelu,
 * czyli adres https://<kod>.goatcounter.com. Pusty napis = statystyki wyłączone:
 * strona nie dostaje skryptu ani znaczników zdarzeń i nic nie wysyła do GoatCountera.
 * Liczymy tylko na produkcyjnej domenie (SITE_URL), nie w dev ani w testach.
 */
export const GOATCOUNTER_CODE = 'potentiostat';
export const AUTHOR = 'Miłosz Krzyżewski';

export const GUIDE_URL = {
  pl: 'https://github.com/tutu5909/ad5940_app/blob/main/docs/GUIDE.md',
  en: 'https://github.com/tutu5909/ad5940_app/blob/main/docs/GUIDE.en.md',
} as const;

/**
 * Cena. Sprzedawca jest zwolniony z VAT (działalność nierejestrowana),
 * więc `amount` to cena końcowa: bez dopisków „netto” / „net”.
 * `from: true` dodaje „od” / „from” przed kwotą.
 */
export const PRICE = {
  amount: 350,
  currency: 'EUR',
  from: true,
  // \u202f = wąska twarda spacja: kwota i € nie rozdzielą się na końcu linii.
  label: { pl: 'od 350\u202f€', en: 'from €350' },
  note: {
    pl: 'Cena końcowa – sprzedawca zwolniony z VAT',
    en: 'Final price – seller is VAT-exempt',
  },
  /** Krótki dopisek przy cenie w dolnym pasku na telefonie. */
  noteShort: { pl: 'cena końcowa', en: 'final price' },
} as const;

/** Skład zestawu (sekcja „Cena”). Elektrod nie dołączamy. */
export const KIT = {
  pl: [
    'płytka potencjostatu w obudowie',
    'kabel USB-C',
    'sztuczna celka (rezystor 10\u202fkΩ i obwód Randlesa)',
    'kabel do elektrod: WE, RE, CE, GND',
  ],
  en: [
    'potentiostat board in an enclosure',
    'USB-C cable',
    'dummy cell (10\u202fkΩ resistor and Randles circuit)',
    'electrode cable: WE, RE, CE, GND',
  ],
} as const;

/**
 * Dostępność w schema.org/Product. Sprzedaż jeszcze nie ruszyła
 * (zbieramy listę zainteresowanych), więc OutOfStock.
 * Po otwarciu sprzedaży zmień na 'https://schema.org/InStock'.
 */
export const AVAILABILITY = 'https://schema.org/OutOfStock';

/** Wersja firmware, z której pochodzą granice w specyfikacji. */
export const FIRMWARE_VERSION = '0.1.0';

/** Stan projektu w ramce pod nagłówkiem. */
export const STATUS = {
  pl: {
    title: 'Stan projektu (grudzień 2026):',
    text: 'firmware i aplikacja są gotowe i sprawdzone na symulatorze. Pierwsze płytki rev A przyjdą w styczniu 2027. Do czasu testów na sprzęcie nie podajemy zmierzonej dokładności, tylko granice z firmware i datasheetu.',
  },
  en: {
    title: 'Project status (December 2026):',
    text: 'the firmware and the app are done and tested against a simulator. The first rev A boards arrive in January 2027. Until they are tested on hardware we publish only the limits from the firmware and the datasheet, not measured accuracy.',
  },
} as const;
