import { AUTHOR, AVAILABILITY, KIT, PRICE, SITE_URL } from './config';
import { CONTENT, type Lang } from './i18n/content';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * schema.org/Product dla strony w danym języku. Cena wprost z PRICE (bez „net”): jedna kwota to Offer
 * z price, „od” (PRICE.from) to AggregateOffer z lowPrice. Dopisek „planowana cena” idzie do opisu oferty.
 */
export function productJsonLd(lang: Lang, path: string) {
  const t = CONTENT[lang];
  const url = new URL(path, SITE_URL).href;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: lang === 'pl' ? 'Potencjostat AD5941 z EIS' : 'AD5941 potentiostat with EIS',
    description: t.meta.description,
    url,
    image: new URL('/og.png', SITE_URL).href,
    inLanguage: t.htmlLang,
    category: lang === 'pl' ? 'Potencjostat' : 'Potentiostat',
    additionalProperty: [
      { '@type': 'PropertyValue', name: lang === 'pl' ? 'Zakres EIS' : 'EIS range', value: '0.1 Hz – 200 kHz' },
      { '@type': 'PropertyValue', name: lang === 'pl' ? 'Potencjał' : 'Potential', value: '±1000 mV' },
      { '@type': 'PropertyValue', name: lang === 'pl' ? 'Prąd maksymalny' : 'Maximum current', value: '±3 mA' },
      { '@type': 'PropertyValue', name: lang === 'pl' ? 'W zestawie' : 'In the kit', value: KIT[lang].join('; ') },
    ],
    offers: {
      ...(PRICE.from
        ? { '@type': 'AggregateOffer', lowPrice: PRICE.amount, offerCount: 1 }
        : { '@type': 'Offer', price: PRICE.amount }),
      priceCurrency: PRICE.currency,
      availability: AVAILABILITY,
      url,
      description: PRICE.planned[lang] ? `${cap(PRICE.planned[lang])}. ${PRICE.note[lang]}` : PRICE.note[lang],
      seller: { '@type': 'Person', name: AUTHOR },
    },
  };
}
