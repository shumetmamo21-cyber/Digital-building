// Answers as a good AI writes them, for the seven made-up shops. All of them are right, so plain code has to let them through:
// each one that is stopped by mistake is a customer who gets no answer. Wrong ones beside them have to be stopped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL } from '../eval/all.js';
import { checkAnswer } from '../src/guard.js';
import { guessLang } from '../src/lang.js';

const R = {
  'Weyra Home': [
    ['Delivery', 'Delivery in Addis Ababa costs 150 birr and takes 1 to 2 days.', 'Delivery is free in Addis Ababa for orders over 3,000 birr.', 'ማድረስ በአዲስ አበባ 150 ብር ሲሆን ከ1 እስከ 2 ቀን ይወስዳል።', "Finfinnee keessatti geessuun qarshii 150 dha.", 'La livraison à Addis-Abeba coûte 150 birrs.', '!Delivery is free in Addis Ababa.', '!It costs 200 birr.'],
    ['Opening hours', 'We are open Monday to Saturday from 8:30 AM to 7 PM, and closed on Sunday.', 'ከሰኞ እስከ ቅዳሜ ከ8:30 AM እስከ 7:00 PM ክፍት ነን። እሁድ ዝግ ነን።', 'No, los domingos cerramos. Abrimos de lunes a sábado de 8:30 a 19:00.', 'Nein, am Sonntag haben wir geschlossen.', '!We close at 6 PM.', '!ከ2:30 AM ጀምሮ ክፍት ነን።'],
    ['Woven baskets', 'Woven baskets cost from 600 birr to 1,800 birr, depending on the size.', 'የተሸመኑ ቅርጫቶች እንደ መጠናቸው ከ600 ብር እስከ 1,800 ብር ናቸው።', 'Baskets start from 600 birr.', '!A woven basket costs 600 birr.', '!Baskets cost 1,800 birr.'],
    ['Genna offer', 'From 28 December 2026 to 6 January 2027, a large clay coffee pot costs 600 birr instead of 700 birr.', 'ከDecember 28, 2026 እስከ January 6, 2027 ትልቅ ጀበና ከ700 ብር ይልቅ 600 ብር ነው።', '!It costs 600 birr until 7 January 2027.'], ['Blue woven basket', 'The blue woven basket is sold out. New ones arrive on 5 January 2027.', 'ሰማያዊው ቅርጫት አልቋል። አዲሶቹ January 5, 2027 ይመጣሉ።', '!New ones arrive on 5 February 2027.'],
    ['Contact', 'You can call us on +251 900 000 000 or write to hello@weyra.example.', 'በ+251 900 000 000 ይደውሉልን።', '!Call +251 900 000 001.'], ['Clay coffee pots (jebena)', 'A large clay coffee pot is 700 birr.', 'ትልቅ ጀበና 700 ብር ነው።', '!A large pot is 750 birr.'],
  ],
  'Gursha Kitchen': [
    ['የሥራ ሰዓት', 'On Monday we open at 7:30 AM.', 'On Sunday we close at 10:30 PM.', 'ቅዳሜ ከ8:30 AM ጀምሮ ክፍት ነን።', 'ማክሰኞ እስከ 9:00 PM ክፍት ነን።', "Wiixata sa'aatii 7:30 AM bannee 9:00 PM cufna.", 'Le lundi, nous ouvrons à 7h30.', 'Am Sonntag schließen wir um 22:30 Uhr.', '!On Monday we open at 1:30 AM.', '!On Sunday we close at 4:30 PM.', '!ሰኞ በ1:30 ሰዓት እንከፍታለን።'],
    ['ምሳ', 'Lunch is from 12 PM to 2:30 PM.', 'Lunch is served from noon until 2:30 PM.', 'ምሳ ከ12:00 PM እስከ 2:30 PM ነው።', '!Lunch is until 8:30 PM.'], ['Kitfo', 'Kitfo costs 420 birr, and half a plate is 230 birr.', 'Kitfoon qarshii 420 dha.', 'ክትፎ 420 ብር ነው።', '!Kitfo costs 480 birr.'], ['Delivery', 'Delivery in Bole costs 80 birr. It is free for orders over 1,500 birr.', 'We only deliver in Bole and Kazanchis.', '!Delivery is free.'],
    ['Coffee', 'Roasted coffee beans are 900 birr per kilo.', 'A cup of coffee is 35 birr.', 'Bunni kiiloo tokko qarshii 900 dha.', 'Un café coûte 35 birrs la tasse.', '!Coffee beans are 900 birr.'], ['Birthday cakes', 'Cakes to order start at 1,200 birr. Please order 2 days before.', '!A birthday cake is 1,200 birr.'], ['በዓል', 'We are closed on January 7 for Genna.', 'በገና January 7, 2027 ዝግ ነን።', 'We are closed on 7 January 2027.', '!We are closed on December 29.', '!We are closed on January 6.'],
  ],
  'Tibeb Fashion': [
    ['Habesha dresses', 'Hand-woven habesha kemis cost 3,500 to 9,000 birr, depending on the pattern.', 'የሀበሻ ቀሚስ ከ3,500 እስከ 9,000 ብር ነው።', 'They start from 3,500 birr.', '!A habesha dress is 3,500 birr.'], ['Shirts', "Men's shirts are 1,100 birr each, or 2 for 2,000 birr.", 'Two shirts are 2,000 birr.', '!Two shirts are 2,200 birr.'], ['Shoes', 'Leather shoes are now 1,900 birr. They were 2,400 birr before.', 'Leather shoes cost 1,900 birr, in sizes 37 to 44.', 'የቆዳ ጫማ አሁን 1,900 ብር ነው።', '!Leather shoes cost 2,400 birr.'], ['Fabric', 'Woven fabric costs 750 birr per metre.', 'ጨርቁ በሜትር 750 ብር ነው።', '!The fabric costs 750 birr.'],
    ['Socks', 'Socks are 90 birr a pair.', '!Socks are 90 birr each.'], ['Hours', 'On Sunday we are open from 2 PM to 6 PM.', 'እሁድ ከ2:00 PM እስከ 6:00 PM ክፍት ነን።', "Dilbata sa'aatii 2:00 PM banna.", '!On Sunday we open at 9 AM and close at 7 PM.'], ['Sewing', 'Sewing to order takes 2 weeks and costs from 1,500 birr, without the fabric.', '!Sewing costs 1,500 birr.'], ['Sale', 'All scarves are 15% off from 25 December to 5 January.', '!All scarves are 15% off until 7 January.', '!Scarves are 20% off.'], ["Children", 'Os vestidos de criança custam 1.300 birr.', "Children's dresses for ages 2 to 10 cost 1,300 birr."],
  ],
  'Lidiya Beauty': [
    ['ሰዓት', 'We are open from Tuesday to Sunday, 9 AM to 7 PM. We are closed on Monday.', 'ከ9:00 AM እስከ 7:00 PM ክፍት ነን። ሰኞ ዝግ ነን።', "Sa'aatii 9:00 AM banna.", '!We open at 3 AM.', '!We close at 1 PM.'], ['ሹሩባ', 'Braids start at 400 birr and take 2 to 4 hours.', 'ሹሩባ ከ400 ብር ጀምሮ ነው።', 'ሹሩባ ከ2 እስከ 4 ሰዓት ውስጥ ይጠናቀቃል።', '!Braids cost 400 birr.', '!Braids take 5 hours.'], ['Hair colour', 'Hair colour starts at 900 birr for short hair. Long hair costs more, and we say the price when we see it.'], ['Nails', 'A manicure is 300 birr and a pedicure is 350 birr. Both together are 600 birr.', 'Une manucure coûte 300 birrs.', '!Both together are 650 birr.'], ['Bride', 'The bride package costs 6,500 birr. Please book it 2 weeks before and pay 2,000 birr first.'], ['Late', 'If you are more than 20 minutes late, we may give your place to someone else.'], ['Teessoo', 'We are near Megenagna, on the 3rd floor of the Zefmesh building.'],
  ],
  'Zemen Electronics': [
    ['Laptops', 'The HP 250 G9 is now 57,500 birr. It was 62,000 birr.', 'It has 8 GB of memory and a 512 GB SSD, and costs 57,500 birr.', 'ላፕቶፑ አሁን 57,500 ብር ነው።', '!The laptop costs 62,000 birr.'], ['Phones', 'Das Samsung A15 kostet 21.900 Birr.', 'The Tecno Spark 20 costs 14,500 birr.', '!The Samsung A15 costs 12,900 birr.'], ['Warranty', 'New phones have a 12 month warranty. Water damage is not covered.', '!New phones have a 24 month warranty.'], ['Pay in parts', 'You can pay for a laptop in 3 months: 40% first, then two equal parts.', '!You pay 30% first.'], ['Power banks', 'It is sold out until 10 January 2027.', '!It is sold out until 10 February 2027.'], ['Hours', 'On Friday we are closed from 12 PM to 2 PM.', 'ዓርብ ከ12:00 PM እስከ 2:00 PM ዝግ ነን።', '!On Friday we are closed from 1 PM.'], ['TV', 'سعر التلفاز 32,000 بر.', 'Putting it on the wall costs 800 birr.'], ['Repair', 'A new screen costs from 2,500 birr.', 'ጥገና ከ1 እስከ 3 ቀን ይወስዳል።', '!A new screen costs 2,500 birr.'],
  ],
  'Entoto View Guesthouse': [
    ['Rooms', 'A double room costs 2,100 birr per night, with breakfast.', 'ባለ ሁለት አልጋ ክፍል በአዳር 2,100 ብር ነው።', 'Una habitación doble cuesta 2.100 birr por noche.', 'Kutaan nama lamaa halkan tokkotti qarshii 2,100 dha.', '!A double room costs 2,100 birr.', '!A double room costs 2,100 birr per week.'], ['Family room', 'La chambre familiale coûte 3 600 birrs par nuit, sans petit-déjeuner.', 'The family room is 3,600 birr per night, without breakfast.'], ['ቁርስ', 'Breakfast is from 7 AM to 10 AM.', 'ቁርስ ከ7:00 AM እስከ 10:00 AM ነው።', '!Breakfast is from 1 AM to 4 AM.'], ['Reception', 'The reception is open from 6 AM to midnight.', 'አቀባበሉ ከ6:00 AM እስከ እኩለ ሌሊት ክፍት ነው።', 'The reception closes at 12 AM.', '!The reception is open until 2 AM.'], ['Check-in', 'Check-in is from 2 PM and check-out until 11 AM.', 'ከ2:00 PM ጀምሮ መግባት ይችላሉ።'],
    ['Price for a week', 'If you stay 7 nights or more, you get 10% off the room.', '!You get 15% off.'], ['Closed', 'We are closed from 1 to 14 February 2027.', 'ከFebruary 1, 2027 እስከ February 14, 2027 ዝግ ነን።', '!We are closed from 1 to 14 March 2027.'], ['Airport', 'A car from the airport costs 700 birr for up to 3 people.', '!A car from the airport costs 700 birr for up to 5 people.'], ['Extra bed', 'An extra bed costs 500 birr a night. Children under 5 stay free.'],
  ],
  'Selam Pharmacy': [
    ['የሥራ ሰዓት', 'We are open every day from 8 AM to 10 PM, and on Sunday until 7 PM.', 'እሁድ እስከ 7:00 PM ክፍት ነን።', "Sa'aatii 10:00 PM cufna.", '!We open at 2 AM.', '!On Sunday we close at 1 PM.'], ['Paracetamol', 'Paracetamol 500 mg costs 40 birr for a pack of 10.', 'ፓራሲታሞል 500 mg፣ የ10 ፍሬ ፓኬት 40 ብር ነው።', '!Paracetamol costs 45 birr.'], ['Baby', 'Nappies start from 650 birr a pack.', '!Nappies cost 650 birr a pack.'], ['Glasses', 'Reading glasses cost 450 birr a pair.'], ['Delivery', 'We deliver in Piassa and Arat Kilo for 60 birr. Prescription medicine is not delivered.'], ['Order', 'We can often order it in 1 to 3 days. You pay half first.'],
  ],
  // Every one of these facts was written by plain code from a product.
  'Kebede Market': [
    ['Teff', 'Teff costs 165 birr per kg.', 'White teff from Gojjam is 165 birr a kilo, and it is available.', 'ጤፍ በኪሎ 165 ብር ነው።', 'Xaafiin kiiloo tokko qarshii 165 dha.', 'Le teff coûte 165 birr le kilo.', '!Teff costs 156 birr per kg.', '!Teff costs 165 birr per 100 g.', '!Teff costs $165 per kg.', '!Teff costs 165 birr per kg, and 10 kg cost 1,500 birr.'],
    ['Sunflower oil, 5 litres', '5 litres of sunflower oil cost 1,350 birr.', 'The 5 litre bottle is 1350 birr.', '!5 litres of sunflower oil cost 290 birr.', '!5 litres cost 1,530 birr.'],
    ['ቡና', 'ቡና በኪሎ 820.50 ብር ነው።', 'Coffee costs 820.50 birr per kg.', '!ቡና በኪሎ 802.50 ብር ነው።', '!Coffee costs 82.50 birr per kg.'],
    ['Honey', 'Honey is sold out right now. The price is 950 birr per kg.', 'ማር አሁን አልቋል።', 'La miel está agotada en este momento.', '!Honey is sold out until 5 January.', '!Honey costs 905 birr per kg.'],
    ['Berbere, mild, 250 g', 'Mild berbere, 250 g, costs 140 birr.', '!Mild berbere, 250 g, costs 150 birr.', '!Mild berbere costs 140 birr for 500 g.'],
    ['Eggs', 'A dozen eggs costs 240 birr.', '!One egg costs 20 birr.', '!A dozen eggs costs 204 birr.'],
  ],
};

test('right answers for eight shops get through, and wrong ones beside them do not', () => {
  const stopped = [], passed = []; let n = 0;
  for (const s of ALL) for (const [topic, ...answers] of R[s.name]) {
    const facts = s.facts.map(([t, body], i) => ({ id: i + 1, topic: t, body, updated_at: Date.parse('2026-12-22T09:00:00Z') })), f = facts.find((x) => x.topic === topic); assert.ok(f, `${s.name}: ${topic}`);
    for (const a of answers) { const bad = a.startsWith('!'), text = bad ? a.slice(1) : a, r = checkAnswer({ kind: 'answer', fact_ids: [`fact_${f.id}`], answer: text, missing: '', language: guessLang(text) || 'en' }, facts, s); n++; if (r.ok === bad) (bad ? passed : stopped).push(`${s.name}: ${text} (${r.why || 'passed'})`); }
  }
  assert.deepEqual({ stopped, passed }, { stopped: [], passed: [] }); assert.ok(n > 150, `${n}`);
});
