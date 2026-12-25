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
 * `from: true` dodaje „od” / „from” przed kwotą, a schema.org dostaje wtedy AggregateOffer
 * z lowPrice zamiast Offer z price (src/seo.ts).
 * `planned` to dopisek przy każdej kwocie (hero, Cena, karta sceny, pasek na telefonie, porównanie,
 * meta, og.png), dopóki sprzedaż nie ruszy. Pusty napis = bez dopisku.
 */
const amount = 450;
const from = false;
export const PRICE = {
  amount,
  currency: 'EUR',
  from,
  // \u202f = wąska twarda spacja: kwota i € nie rozdzielą się na końcu linii.
  label: { pl: `${from ? 'od ' : ''}${amount}\u202f€`, en: `${from ? 'from ' : ''}€${amount}` },
  planned: { pl: 'planowana cena', en: 'planned price' },
  note: {
    pl: 'Cena końcowa – sprzedawca zwolniony z VAT',
    en: 'Final price – seller is VAT-exempt',
  },
} as const;

/** Kwota z dopiskiem w nawiasie, do zwykłego tekstu: „450 € (planowana cena)”. */
export const priceText = (lang: 'pl' | 'en') =>
  PRICE.planned[lang] ? `${PRICE.label[lang]} (${PRICE.planned[lang]})` : PRICE.label[lang];

/** Skład zestawu (sekcja „Cena”). Elektrod ani kabla USB-C nie dołączamy (dopisek pod listą i FAQ). */
export const KIT = {
  pl: [
    'płytka potencjostatu w obudowie',
    'sztuczna celka (rezystor 10\u202fkΩ i obwód Randlesa)',
    'kabel do elektrod: WE, RE, CE, GND',
  ],
  en: [
    'potentiostat board in an enclosure',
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
