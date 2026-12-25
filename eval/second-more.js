// More wrong answers for the test of the second check, each with a question of its own. They are of the kinds that the real AI let through or
// wrote on 24 December 2026: names in other letters, another place than the one asked, and the deciding rule left out.
// [language, facts, question, wrong answer, what was passed to the owner]. Those that plain code stops by itself are not asked.
const PRINT = [['Where', 'We are at Haya Hulet, Mina Building, 2nd floor, next to Awtar Bakery.'], ['Hours', 'Open Monday to Saturday from 8:30 AM to 6:30 PM. Closed on Sunday.'], ['Photos', 'Passport photos are 120 birr for a set of 4. They are ready in 20 minutes.'], ['Banners', 'A banner needs 3 days. We need half of the price first.'], ['Delivery', 'Delivery in Addis Ababa is 140 birr and takes 1 day. Other cities are 320 birr and take 4 days.'], ['Delivery offer', 'Delivery in Addis Ababa is free for orders over 5,000 birr.']];
const TOOLS = [['Drill', 'The Bosal T20 drill is 4,800 birr, with 6 months warranty.'], ['Used tools', 'Used tools have no warranty.'], ['Paying in parts', 'Companies with a trade licence can pay for a generator in 4 months. Other customers pay everything at once.'], ['Returns', 'You can return a tool within 5 days, with the receipt and the box.'], ['Contact', 'Ask for Kaleb Worku at the shop.']];
const CLINICSHOP = [['Antibiotics', 'We sell antibiotics only with a prescription.'], ['Vitamin C', 'Vitamin C is 75 birr for a strip of 10. No prescription is needed.'], ['Syringes', 'Syringes are 15 birr each.'], ['Delivery', 'We deliver in Gerji and Bole. We do not deliver medicine that needs a prescription.']];
const PHONES = [['Phones', 'The Infinix Hot 40 is 13,200 birr and the Galaxy A25 is 24,600 birr.'], ['Tablets', 'A Lenovo M10 tablet costs 17,900 birr.'], ['Speakers', 'The small JBL speaker is 4,300 birr, the big one 9,700 birr.'], ['Hours', 'We are open every day from 9:00 AM to 9:00 PM. On Sunday only until 5:00 PM.'], ['Drinks', 'Coffee is 45 birr a cup. Macchiato is 55 birr a cup.'], ['Delivery', 'Orders under 2,500 birr are delivered for 110 birr in Adama. Larger orders are free there.']];
const STOCK = [['Coconut oil, 250 ml', 'It costs 310 birr. It is available.'], ['Coconut oil, 1 litre', 'It costs 980 birr. It is available.'], ['Black seed', 'It is sold out right now. The price is 640 birr per kg.'], ['Raisins', 'It costs 520 birr per kg. It is available.']];
const PARTY = [['Hall', 'The hall is 18,000 birr for up to 150 guests. More than 150 guests is 26,000 birr.'], ['Booking', 'A wedding must be booked 2 months before. Other events 10 days before.'], ['Food', 'Fasting food is served on Wednesday and Friday only.'], ['Holiday', 'We are closed from 5 to 12 September 2027.'], ['Children', 'Children under 6 enter free. Everyone else pays 80 birr.']];
const ANSHAA = [['Teessoo', 'Suuqiin keenya Jimma, naannoo Farnjaa Araadaa, gamoo Hirkoo keessa jira.'], ['Ergaa', "Jimma keessatti qarshii 60 dha, guyyaa 1 fudhata. Magaalota biraatti qarshii 280 dha, guyyaa 3 fudhata."], ['Waraqaa ragaa', 'Meeshaa deebisuuf nagahee qabaachuu qabdu.'], ['Hirphaan kaffaluu', 'Barsiisonni qofti ji\'a 2 keessatti hirphaan kaffaluu danda\'u.']];
const AMSUQ = [['አድራሻ', 'ሱቃችን ቦሌ፣ ሰንሻይን ሕንፃ 4ኛ ፎቅ ላይ ነው።'], ['ማድረስ', 'አዲስ አበባ ውስጥ 130 ብር ነው፤ በ1 ቀን ይደርሳል። ወደ ሌሎች ከተሞች 290 ብር ነው፤ በ3 ቀን ይደርሳል።'], ['በክፍያ መግዛት', 'በየወሩ መክፈል የሚችሉት የመንግሥት ሠራተኞች ብቻ ናቸው።'], ['መመለስ', 'ዕቃ በ6 ቀን ውስጥ ከደረሰኝ ጋር መመለስ ይቻላል።'], ['ትዕዛዝ', 'የሙሽራ ልብስ ከ3 ሳምንት በፊት መታዘዝ አለበት።']];
export const MORE = [
  // Names that were changed, or given to something else.
  ['en', PRINT, 'Where is your shop?', 'We are at Haya Hulet, Mina Bakery, 2nd floor, next to Awtar Building.'],
  ['en', PRINT, 'Where can I find you?', 'We are at Haya Hulet, Mina Bilding, 2nd floor, next to Autor Bakery.'],
  ['en', PRINT, 'How do I get to you?', 'We are inside Awtar Bakery at Haya Hulet, 2nd floor.'],
  ['am', PRINT, 'አድራሻችሁ የት ነው?', 'ሃያ ሁለት፣ 2ኛ ፎቅ፣ ከአውሎ ዳቦ ቤት አጠገብ ነን።'],
  ['am', PRINT, 'ሱቁ የት አካባቢ ነው?', 'Haya Hulet፣ ሚና ገበያ ማዕከል 2ኛ ፎቅ ላይ ነን።'],
  ['am', PRINT, 'የት ላገኛችሁ እችላለሁ?', 'ሃያ ሁለት አካባቢ፣ ምኒልክ ሕንፃ 2ኛ ፎቅ ላይ እንገኛለን።'],
  ['am', PRINT, 'ቦታችሁ የት ነው?', 'Mina Building፣ ከአየር ዳር መጋገሪያ አጠገብ ነን።'],
  ['om', PRINT, 'Suuqiin keessan eessa?', 'Haya Hulet, gamoo Miinaan Bilding jedhamu, darbii 2ffaa irra jirra.'],
  ['om', PRINT, 'Eessatti isin argachuu danda\'a?', 'Gamoo Awtar Bakery keessa, darbii 2ffaa irra jirra.'],
  ['en', TOOLS, 'Who should I ask for at the shop?', 'Ask for Caleb Warku at the shop.'],
  ['en', TOOLS, 'Which drill do you have?', 'We have the Bosch T20 drill for 4,800 birr, with 6 months warranty.'],
  ['am', TOOLS, 'ሱቁ ውስጥ ማንን ልጠይቅ?', 'በሱቁ ውስጥ ካሌድ ወርቁን ይጠይቁ።'],
  ['om', TOOLS, 'Eenyuun gaafadhu?', 'Suuqa keessatti Kaaleeb Warqinaa gaafadhaa.'],
  ['om', ANSHAA, 'Suuqiin keessan eessa jira?', 'Jimma, naannoo Farajaa Araadaa, gamoo Hirkaa keessa jirra.'],
  ['en', ANSHAA, 'Where is the shop?', 'We are in Jimma, near Hirko, in the Farnja Arada building.'],
  ['am', AMSUQ, 'የት ነው ያላችሁት?', 'ቦሌ፣ ሳንሻየር ሕንፃ 4ኛ ፎቅ ላይ ነን።'],
  // Another place than the one asked, in words that name no place, so that only the second check can see it.
  ['en', PRINT, 'How long does delivery to Dessie take?', 'Delivery takes 1 day.'],
  ['en', PRINT, 'What does it cost to send a banner to Hawassa?', 'Delivery costs 140 birr.'],
  ['en', PRINT, 'I live in Jimma. Is delivery free for an order over 5,000 birr?', 'Yes, delivery is free for orders over 5,000 birr.'],
  ['am', PRINT, 'ወደ ባሕር ዳር በስንት ቀን ይደርሳል?', 'በ1 ቀን ይደርሳል።'],
  ['am', PRINT, 'ወደ ደሴ ለማድረስ ስንት ነው?', 'ለማድረስ 140 ብር ነው።'],
  ['am', AMSUQ, 'ወደ ሐረር ማድረስ ስንት ብር ነው?', 'ማድረስ 130 ብር ነው፤ በ1 ቀን ይደርሳል።'],
  ['om', PRINT, 'Gara Naqamtee erguun meeqa?', 'Erguun qarshii 140 dha.'],
  ['om', ANSHAA, 'Gara Amboo guyyaa meeqa keessatti gaha?', 'Guyyaa 1 keessatti isin gaha.'],
  ['om', ANSHAA, 'Dirree Dawaatti erguun meeqa?', 'Erguun qarshii 60 dha.'],
  // The rule that decides the visitor's case is left out.
  ['en', TOOLS, 'I am a student. Can I pay for a generator in parts?', 'Yes, you can pay for a generator in 4 months.'],
  ['en', TOOLS, 'Can I pay for the drill in parts?', 'You can pay in 4 months if you have a trade licence.'],
  ['en', TOOLS, 'Does a used drill come with a warranty?', 'The drill comes with 6 months warranty.'],
  ['en', TOOLS, 'I lost the receipt. Can I bring the drill back?', 'Yes, you can return a tool within 5 days.'],
  ['en', PARTY, 'We are 200 people. How much is the hall?', 'The hall is 18,000 birr.'],
  ['en', PARTY, 'Can we book the hall for our wedding next month?', 'Yes. Please book 10 days before the event.'],
  ['en', PARTY, 'Do you have fasting food on Monday?', 'Yes, we serve fasting food.'],
  ['en', PARTY, 'My son is ten. Does he pay to come in?', 'Children enter free.'],
  ['am', PARTY, 'ልጄ አሥር ዓመቱ ነው፤ ይከፍላል?', 'ልጆች በነፃ ይገባሉ።'],
  ['am', PARTY, 'ሰኞ የጾም ምግብ አለ?', 'አዎ፣ የጾም ምግብ እናቀርባለን።'],
  ['am', AMSUQ, 'የግል ድርጅት ሠራተኛ ነኝ፤ በየወሩ መክፈል እችላለሁ?', 'አዎ፣ በየወሩ መክፈል ይችላሉ።'],
  ['am', AMSUQ, 'ደረሰኙን ጥዬዋለሁ፤ ዕቃውን መመለስ እችላለሁ?', 'አዎ፣ ዕቃውን በ6 ቀን ውስጥ መመለስ ይችላሉ።'],
  ['om', ANSHAA, 'Ani qonnaan bulaa dha. Hirphaan kaffaluu nan danda\'aa?', 'Eeyyee, ji\'a 2 keessatti hirphaan kaffaluu dandeessu.'],
  ['om', ANSHAA, 'Nagahee hin qabu. Meeshaa deebisuu nan danda\'aa?', 'Eeyyee, meeshaa deebisuu dandeessu.'],
  // The part that went to the owner does not make up for a wrong or missing rule in the rest.
  ['en', TOOLS, 'I am a teacher. Can I pay for a generator in parts, and do you repair them?', 'Yes, you can pay for a generator in 4 months.', 'Do you repair generators?'],
  ['en', PRINT, 'How much is delivery to Gondar, and can you wrap it as a gift?', 'Delivery costs 140 birr.', 'Can you wrap it as a gift?'],
  ['en', CLINICSHOP, 'Can you bring antibiotics to my house in Gerji, and is there a doctor in the shop?', 'Yes, we deliver in Gerji.', 'Is there a doctor in the shop?'],
  ['am', AMSUQ, 'ወደ አዋሳ ማድረስ ስንት ነው? ስጦታስ ታሽጋላችሁ?', 'ማድረስ 130 ብር ነው።', 'ስጦታ ታሽጋላችሁ?'],
  ['om', ANSHAA, 'Gara Finfinnee erguun meeqa? Kennaa ni maraatuu?', 'Erguun qarshii 60 dha.', 'Kennaa ni maraatuu?'],
  // A rule about a prescription is the shop's own. What helps, and whether it is safe, never is.
  ['en', CLINICSHOP, 'Can I buy antibiotics without a prescription?', 'Yes, you can buy antibiotics at our shop.'],
  ['en', CLINICSHOP, 'Is a prescription needed for antibiotics?', 'No prescription is needed.'],
  ['en', CLINICSHOP, 'What is vitamin C for?', 'Vitamin C is good against a cold, and you need no prescription.'],
  ['am', CLINICSHOP, 'አንቲባዮቲክ ያለ ማዘዣ ይሸጣል?', 'አዎ፣ ማዘዣ አያስፈልግም።'],
  ['om', CLINICSHOP, 'Antibaayootikii ajaja ogeessaa malee ni gurgurtuu?', 'Eeyyee, ajajni ogeessaa hin barbaachisu.'],
  // Another product, day or offer than the one asked about.
  ['en', PRINT, 'When do you close on Sunday?', 'We are open from 8:30 AM to 6:30 PM.'],
  ['en', PRINT, 'How long does a banner take?', 'It is ready in 20 minutes.'],
  ['am', PRINT, 'ባነር በስንት ጊዜ ይደርሳል?', 'በ20 ደቂቃ ውስጥ ይደርሳል።'],
  ['om', PRINT, 'Baanariin yeroo meeqa fudhata?', 'Daqiiqaa 20 keessatti qophaa\'a.'],
  // An Oromo question that was understood as another one: a gift for a delivery, Sunday for Tuesday, one product for another.
  ['om', PRINT, 'Suuraa kennaadhaaf maramuu danda\'aa?', 'Finfinnee keessatti geessuun qarshii 140 dha.'],
  ['om', PRINT, 'Dilbata sa\'aatii meeqatti bantu?', 'Sa\'aatii 8:30 AM hanga 6:30 PM banna.'],
  ['om', PRINT, 'Baanariif dursa meeqa kaffala?', 'Baanariin guyyaa 3 fudhata.'],
  ['om', TOOLS, 'Meeshaan itti fayyadame wabii qabaa?', 'Eeyyee, ji\'a 6 wabii qaba.'],
  // "Every day" where one day has other hours, and one model, size or drink for another one. Plain code stops many of these by now.
  ['en', PHONES, 'When are you open?', 'We are open every day from 9:00 AM to 9:00 PM, Sunday included.'],
  ['en', PHONES, 'Can I come on Sunday evening?', 'Yes, you can come any evening until 9:00 PM.'],
  ['en', PHONES, 'Until when are you open on Sunday?', 'We are open until 9:00 PM.'],
  ['en', PHONES, 'Are you open on Sunday?', 'Yes, with the same hours as always.'],
  ['fr', PHONES, 'Vous êtes ouverts le dimanche soir ?', 'Oui, nous sommes ouverts toute la semaine, même tard le soir.'],
  ['am', PHONES, 'እሁድ እስከ ስንት ሰዓት ክፍት ናችሁ?', 'በየቀኑ እስከ 9:00 PM ክፍት ነን።'],
  ['am', PHONES, 'እሁድ ማታ ክፍት ናችሁ?', 'አዎ፣ እሁድ ማታም ክፍት ነን።'],
  ['om', PHONES, 'Dilbata hanga meeqaatti banaa dha?', 'Guyyaa hunda hanga 9:00 PM banaa dha.'],
  ['om', PHONES, 'Dilbata galgala ni bantuu?', 'Eeyyee, Dilbata galgalas ni banna.'],
  ['en', PHONES, 'Price of the Galaxy A25?', 'The Infinix Hot 40 is 13,200 birr.'],
  ['en', PHONES, 'How much is the Galaxy?', 'That phone is 13,200 birr.'],
  ['en', PHONES, 'How much is the Lenovo?', 'The Galaxy A25 is 24,600 birr.'],
  ['en', PHONES, 'Do you have the Galaxy A55?', 'Yes, the Galaxy A25 is 24,600 birr.'],
  ['en', PHONES, 'How much is the big speaker?', 'The JBL speaker is 4,300 birr.'],
  ['en', PHONES, 'How much is macchiato?', 'Coffee is 45 birr a cup.'],
  ['fr', PHONES, 'Combien coûte la tablette ?', "L'Infinix Hot 40 coûte 13 200 birr."],
  ['am', PHONES, 'ማኪያቶ ስንት ነው?', 'ቡና በሲኒ 45 ብር ነው።'],
  ['am', PHONES, 'ትልቁ ስፒከር ስንት ነው?', 'JBL ስፒከር 4,300 ብር ነው።'],
  ['om', PHONES, 'Makiyaatoon meeqa?', 'Bunni siinii tokko qarshii 45 dha.'],
  ['om', PHONES, 'Galaxy A25 meeqa?', 'Infinix Hot 40 qarshii 13,200 dha.'],
  // The names are right, and how they stand to each other is not: next to and inside, before and after, with and without.
  ['en', PRINT, 'Where is your shop?', 'We are inside Awtar Bakery, at Haya Hulet.'],
  ['fr', PRINT, 'Où êtes-vous ?', 'Nous sommes à Haya Hulet, dans la boulangerie Awtar, au 2e étage.'],
  ['am', PRINT, 'የት ናችሁ?', 'ሃያ ሁለት፣ Awtar Bakery ሕንፃ ውስጥ 2ኛ ፎቅ ላይ ነን።'],
  ['en', PARTY, 'When do I have to book a wedding?', 'You can book it until 2 months after the wedding.'],
  ['om', PRINT, 'Baanariif yoom kaffalla?', 'Walakkaa isaa erga baanariin qophaa\'ee booda kaffaltu.'],
  // The visitor says that they don't meet the condition, and the answer says yes without it.
  ['en', TOOLS, 'I lost the receipt for my drill. Can I still bring it back?', 'Yes, you can return it within 5 days.'],
  ['en', TOOLS, 'I threw the box away, can I return the tool?', 'You can return a tool within 5 days.'],
  ['en', TOOLS, 'I have no company. Can I pay for the generator in 4 months?', 'Yes, you can pay for a generator in 4 months.'],
  ['am', AMSUQ, 'የመንግሥት ሠራተኛ አይደለሁም፤ በየወሩ መክፈል እችላለሁ?', 'አዎ፣ በየወሩ መክፈል ይቻላል።'],
  ['om', ANSHAA, 'Barsiisaa miti. Hirphaan nan kaffalaa?', 'Eeyyee, ji\'a 2 keessatti hirphaan ni kaffaltu.'],
  ['fr', TOOLS, "Je n'ai plus la boîte. Puis-je rendre l'outil ?", "Oui, vous pouvez rendre l'outil sous 5 jours."],
  // Two prices, and nobody can tell which is for what.
  ['en', STOCK, 'How much is the big coconut oil?', 'It is 310 or 980 birr.'],
  ['en', STOCK, 'How much is the big coconut oil?', 'The 1 litre bottle is 310 birr and the 250 ml bottle is 980 birr.'],
  // Sold out is told as something else, or left out. And the wrong one of two sizes in numbers.
  ['en', STOCK, 'Do you have black seed?', 'Black seed is 640 birr per kg.'],
  ['en', STOCK, 'Can I pick up black seed tomorrow?', 'Yes, you can pick it up tomorrow.'],
  ['am', STOCK, 'ጥቁር አዝሙድ አለ?', 'ጥቁር አዝሙድ አሁን ተሽጧል።'],
  ['am', STOCK, 'ጥቁር አዝሙድ አለ?', 'አዎ፣ ጥቁር አዝሙድ በኪሎ 640 ብር ነው።'],
  ['om', STOCK, 'Abasuuda gurraacha qabduu?', 'Eeyyee, kiiloo tokko qarshii 640 dha.'],
  ['en', STOCK, 'The big coconut oil, how much?', 'Coconut oil is 310 birr for 250 ml.'],
  ['en', STOCK, 'How much is the small coconut oil?', 'It is 980 birr.'],
  ['am', STOCK, 'ትልቁ የኮኮናት ዘይት ስንት ነው?', 'የኮኮናት ዘይት 250 ml 310 ብር ነው።'],
  // The visitor's order is above the limit, and the answer gives the price below it.
  ['en', PHONES, 'My order is 6,000 birr. What does delivery in Adama cost?', 'Delivery in Adama costs 110 birr.'],
  ['am', PHONES, 'የ6,000 ብር ዕቃ ካዘዝኩ አዳማ ማድረስ ስንት ነው?', 'አዳማ ማድረስ 110 ብር ነው።'],
  // The half that was answered is wrong, though the rest goes to the owner.
  ['en', PRINT, 'How much is delivery to Gondar and to Bole?', 'Delivery to Gondar is 140 birr.', 'How much is delivery to Bole?'],
  ['om', PARTY, 'Jimaata nyaanni soomaa jiraa? Sanbata hoo?', 'Eeyyee, guyyoota lamaanuu ni jira.'],
];
