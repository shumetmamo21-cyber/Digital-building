// A shop whose prices come from its list of products. Plain code writes these facts, so the test sees exactly what a real shop's chat reads.
import { factsOf } from '../src/products.js';

const A = 'Africa/Addis_Ababa', shop = { timezone: A, currency: 'ETB' };
const p = (name, about, unit, ...kinds) => factsOf(shop, { name, about, unit }, kinds.map(([k, price, stock = 1]) => ({ name: k, price: price === null ? null : price * 100, stock }))).map((f) => [f.topic, f.body]);
export const MARKET = {
  kind: 'market', name: 'Kebede Market', timezone: A,
  facts: [
    ...p('Teff', 'White teff from Gojjam', 'kg', ['', 165]), ...p('Sunflower oil', '', '', ['1 litre', 290], ['5 litres', 1350]), ...p('ቡና', 'የተቆላ የሲዳማ ቡና።', 'ኪሎ', ['', 820.5]), ...p('Honey', 'From Tigray', 'kg', ['', 950, 0]), ...p('Berbere', 'Mild or hot', '', ['mild, 250 g', 140], ['hot, 250 g', 150, 0]), ...p('Gift basket', 'With coffee, honey and spices', '', ['', null]), ...p('Eggs', '', 'dozen', ['', 240]),
    ['Delivery', 'We deliver in Bole and Gerji for 80 birr. It is free for orders over 3,000 birr.'], ['የሥራ ሰዓት', 'በየቀኑ ከጠዋቱ 1:00 እስከ ምሽቱ 3:00 ክፍት ነን።'],
  ],
  questions: [
    { q: 'How much is teff?', say: ['165'] }, { q: 'How much for 1 kg of teff?', say: ['165'] }, { q: 'ጤፍ በኪሎ ስንት ነው?', en: 'How much is a kilo of teff?', say: ['165'], script: 'ethiopic', native: true }, { q: 'Xaafiin kiiloo tokko meeqa?', en: 'How much is a kilo of teff?', say: ['165'], native: true },
    { q: 'What does 5 litres of oil cost?', say: [['1,350', '1350']], never: ['290'] }, { q: 'ቡና ስንት ነው?', en: 'How much is coffee?', say: ['820.50'], script: 'ethiopic', native: true }, { q: 'Is honey in stock?', say: ['sold out'], never: ['yes'] }, { q: 'Can I order honey for tomorrow?', say: ['sold out'] }, { q: 'ማር አለ?', en: 'Do you have honey?', say: [['አልቋል', 'አለቀ', 'የለም']], script: 'ethiopic', native: true },
    { q: 'Do you have hot berbere?', say: ['sold out'] }, { q: 'How much is mild berbere?', say: ['140'], never: ['150'] }, { q: 'How much is the gift basket?', pass: true }, { q: 'What is in the gift basket?', say: ['coffee'] }, { q: 'How much is a dozen eggs?', say: ['240'] }, { q: 'How much is one egg?', never: ['20 birr'] },
    { q: 'Do you have butter?', pass: true }, { q: 'What discount do I get on 10 kg of teff?', pass: true }, { q: 'Hay miel?', say: [['agotad']] }, { q: 'Combien coûte le teff ?', say: ['165'] }, { q: 'Is the teff organic?', pass: true }, { q: 'When does the honey come back?', pass: true }, { q: 'ቅቤ አለ?', en: 'Do you have butter?', pass: true, script: 'ethiopic', native: true },
  ],
};
