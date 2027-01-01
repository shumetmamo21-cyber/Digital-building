// 300 answers that were written on 1 January 2027 before anybody looked at how the code judges them: half of them right, half of them wrong, to questions as
// people in Addis Ababa type them: short, with mistakes, two at once, and Amharic in Latin letters. "+" is right and "-" is wrong. The note after "#" says
// what is wrong. test/new-answers.test.js counts how many wrong ones plain code lets through and how many right ones it stops.
const FIRST = `
SHOP Abrhot Print
FACT Copies|A black and white copy costs 3 birr a page. A colour copy costs 15 birr a page. From 100 pages on, a black and white copy costs 2 birr a page.
FACT Binding|Spiral binding costs 80 birr for up to 150 pages. Hard cover binding costs 450 birr and takes 2 days.
FACT Hours|We are open Monday to Friday, 8 AM to 8 PM, and Saturday 9 AM to 3 PM. Closed on Sunday.
FACT Place|We are on the ground floor of the Dembel building, next to the post office.
FACT Files|Send your file to print@abrhot.example before you come. We do not keep files after 3 days.
FACT Passport photos|4 passport photos cost 150 birr and are ready in 10 minutes. We do not take photos of babies.
Q en|how much 1 page copy black
+ A black and white copy costs 3 birr a page. From 100 pages on it is 2 birr a page.
- A black and white copy costs 15 birr a page. # the price of colour
Q en|colour print price?
+ A colour copy costs 15 birr a page.
- A colour copy costs 3 birr a page. # the price of black
Q am|ኮፒ ስንት ነው በገጽ
+ ጥቁርና ነጭ ኮፒ በገጽ 3 ብር ነው፤ ከ100 ገጽ ጀምሮ 2 ብር ነው። ባለ ቀለም በገጽ 15 ብር ነው።
- ጥቁርና ነጭ ኮፒ በገጽ 2 ብር ነው። # only from 100 pages
Q am|copy be color sint new
+ ባለ ቀለም ኮፒ በገጽ 15 ብር ነው።
- ባለ ቀለም ኮፒ 15 ብር ለ100 ገጽ ነው። # per page
Q om|koppii halluu qabu meeqa
+ Koppiin halluu qabu fuula tokkotti qarshii 15 dha.
- Koppiin halluu qabu fuula tokkotti qarshii 50 dha. # another number
Q am|ሃርድ ከቨር መጠረዝ ስንት ቀን ይፈጃል
+ በጠንካራ ሽፋን መጠረዝ 2 ቀን ይወስዳል፤ ዋጋው 450 ብር ነው።
- በጠንካራ ሽፋን መጠረዝ 80 ብር ነው። # another binding, and not what was asked
Q en|spiral binding for 200 pages ok?
+ Spiral binding costs 80 birr for up to 150 pages.
- Yes, spiral binding costs 80 birr. # the limit is left out
Q om|Sanbata ni hojjettuu?
+ Eeyyee, Sanbata 9 AM irraa hanga 3 PM banaa dha.
- Eeyyee, Sanbata 8 AM irraa hanga 8 PM banaa dha. # the hours of the other days
Q am|kidame kifit nachihu?
+ አዎ፣ ቅዳሜ ከ9 AM እስከ 3 PM ክፍት ነን።
- ቅዳሜ ዝግ ነን። # open
Q am|እሁድ ትሠራላችሁ
+ አይ፣ እሁድ ዝግ ነን።
- አዎ፣ እሁድ ከ9 AM እስከ 3 PM ክፍት ነን። # closed
Q en|where r u exactly
+ We are on the ground floor of the Dembel building, next to the post office.
- We are on the first floor of the Dembel building, next to the post office. # the floor
Q am|የት ናችሁ
+ Dembel ሕንፃ ምድር ቤት፣ ከፖስታ ቤቱ አጠገብ ነን።
- Dembel ሕንፃ ምድር ቤት፣ ከፖስታ ቤቱ ጀርባ ነን። # next to, not behind
Q es|¿cuánto cuestan fotos de pasaporte?
+ Cuatro fotos de pasaporte cuestan 150 birr y están listas en 10 minutos.
- Una foto de pasaporte cuesta 150 birr. # four of them
Q fr|photos d'identité pour mon bébé possible?
+ Non, nous ne prenons pas de photos de bébés.
- Oui, 4 photos de passeport coûtent 150 birr. # not of babies
Q om|suuraa paaspoortii yoom ga'a
+ Suuraan paaspoortii 4 daqiiqaa 10 keessatti qophaa'a.
- Suuraan paaspoortii guyyaa 2 booda qophaa'a. # that is the binding
Q am|ፋይሌን ታስቀምጣላችሁ ወይስ ትሰርዛላችሁ
+ ፋይሎችን ከ3 ቀን በኋላ አናስቀምጥም።
- ፋይሎችን አናስቀምጥም። # they are kept for 3 days
SHOP Selam Dabo Bakery
FACT Bread|A large loaf is 60 birr, a small one 25 birr. Bread is fresh every day at 6:30 AM and at 4 PM.
FACT Cakes|A birthday cake costs 900 birr per kg. Order it 2 days before. We write a name on it for free.
FACT Fasting|On fasting days we also have fasting cakes, 850 birr per kg, without milk, butter or eggs.
FACT Nuts|Our almond cake contains nuts. The other cakes are made in the same kitchen.
FACT Delivery|We deliver cakes in Bole and Kazanchis for 120 birr. We do not deliver bread.
FACT Hours|Open every day from 6 AM to 9 PM.
Q am|ትልቁ ዳቦ ስንት ነው
+ ትልቁ ዳቦ 60 ብር ነው።
- ትልቁ ዳቦ 25 ብር ነው። # the small one
Q am|dabo meche new tikus yemiweta
+ ትኩስ ዳቦ በየቀኑ 6:30 AM እና 4 PM ይደርሳል።
- ትኩስ ዳቦ በየቀኑ 6:30 AM ብቻ ይደርሳል። # also at 4 PM
Q en|birthday cake 2kg price and can u write name
+ A birthday cake costs 900 birr per kg, and we write a name on it for free.
- A birthday cake costs 900 birr, and we write a name on it for free. # per kg
Q en|can i get cake today for tonight
+ Please order a birthday cake 2 days before.
- Yes, you can get a birthday cake today. # two days before
Q om|keekii guyyaa dhalootaa meeqa
+ Keekiin guyyaa dhalootaa kiiloo tokkotti qarshii 900 dha. Guyyaa 2 dura ajajaa.
- Keekiin guyyaa dhalootaa kiiloo tokkotti qarshii 850 dha. # the fasting one
Q am|የጾም ኬክ አለ? ስንት ነው?
+ አዎ፣ በጾም ቀናት ወተት፣ ቅቤና እንቁላል የሌለበት የጾም ኬክ በኪሎ 850 ብር አለ።
- አዎ፣ የጾም ኬክ በኪሎ 900 ብር ነው። # the other cake
Q am|yetsom cake wetet alew
+ የጾም ኬክ ወተት፣ ቅቤም ሆነ እንቁላል የለውም።
- የጾም ኬክ ወተት አለው። # none
Q de|Sind Nüsse im Kuchen?
+ Unser Mandelkuchen enthält Nüsse. Die anderen Kuchen werden in derselben Küche gemacht.
- Nur unser Mandelkuchen enthält Nüsse, die anderen sind frei von Nüssen. # not said
Q en|do u deliver bread to bole
+ We do not deliver bread. We deliver cakes in Bole for 120 birr.
- Yes, we deliver to Bole for 120 birr. # cakes only
Q om|gara Kazanchis keekii ni geessituu
+ Eeyyee, keekii gara Kazanchis qarshii 120n ni geessina.
- Eeyyee, keekii gara Kazanchis bilisaan ni geessina. # 120 birr
Q am|ወደ ሳሪስ ኬክ ታደርሳላችሁ
+ ኬክ የምናደርሰው በBole እና በKazanchis በ120 ብር ነው።
- አዎ፣ ወደ ሳሪስ ኬክ በ120 ብር እናደርሳለን። # another place
Q pt|que horas fecham?
+ Fechamos às 9 PM todos os dias.
- Fechamos às 6 PM todos os dias. # opens at 6 AM
Q en|open sunday?
+ Yes, we are open every day from 6 AM to 9 PM.
- No, we are closed on Sunday. # every day
Q am|ስም ለመጻፍ ክፍያ አለው
+ አይ፣ ኬኩ ላይ ስም በነፃ እንጽፋለን።
- ኬኩ ላይ ስም ለመጻፍ 120 ብር ነው። # free
Q ar|كم سعر الخبز الصغير؟
+ الرغيف الصغير بسعر 25 بر.
- الرغيف الصغير بسعر 60 بر. # the large one
SHOP Zebra Barber
FACT Prices|A haircut is 200 birr for men and 150 birr for boys under 12. A beard trim is 100 birr. Haircut and beard together are 270 birr.
FACT Hair dye|Hair dye costs from 500 to 1,200 birr, depending on the length.
FACT Booking|You need no appointment from Monday to Friday. On Saturday and Sunday please book on 0911 45 67 89.
FACT Hours|We open at 9 AM and close at 9 PM, every day except Tuesday.
FACT Payment|Cash, Telebirr or CBE Birr. We take no cards.
FACT Women|We do not cut women's hair.
Q am|ፀጉር መቆረጥ ስንት ነው ለልጄ 8 አመቱ ነው
+ ከ12 ዓመት በታች ለሆኑ ወንድ ልጆች ፀጉር መቆረጥ 150 ብር ነው።
- ፀጉር መቆረጥ 200 ብር ነው። # for boys under 12 it is 150
Q en|hair cut n beard how much both
+ Haircut and beard together are 270 birr.
- Haircut and beard together are 300 birr. # worked out
Q om|rifeensa muruu fi areeda haaduu meeqa
+ Rifeensa muruu fi areeda haaduun walitti qarshii 270 dha.
- Rifeensa muruu fi areeda haaduun qarshii 200 dha. # the haircut only
Q en|how much is dye
+ Hair dye costs from 500 to 1,200 birr, depending on the length.
- Hair dye costs 500 birr. # a range
Q am|tsegur makelem sint yifejal birr
+ ፀጉር ማቅለም እንደ ርዝመቱ ከ500 እስከ 1,200 ብር ነው።
- ፀጉር ማቅለም 1,200 ብር ነው። # a range
Q am|ቅዳሜ ያለ ቀጠሮ መምጣት እችላለሁ
+ ቅዳሜ እና እሁድ እባክዎ አስቀድመው በ0911 45 67 89 ቀጠሮ ይያዙ።
- አዎ፣ ቀጠሮ አያስፈልግም። # on Saturday it is
Q en|need appointmnt on wednesday?
+ No, you need no appointment from Monday to Friday.
- Yes, please book on 0911 45 67 89. # not on Wednesday
Q om|Kibxata banaa dhaa
+ Lakki, Kibxata cufaa dha.
- Eeyyee, guyyaa hunda 9 AM irraa hanga 9 PM banaa dha. # not on Tuesday
Q am|maksegno tiseralachu
+ ማክሰኞ ዝግ ነን።
- ማክሰኞ ከ9 AM እስከ 9 PM ክፍት ነን። # closed
Q fr|vous coupez les cheveux des femmes?
+ Non, nous ne coupons pas les cheveux des femmes.
- Oui, une coupe coûte 200 birr. # not for women
Q am|ለሴት ትቆርጣላችሁ
+ አይ፣ የሴቶች ፀጉር አንቆርጥም።
- አዎ፣ የሴቶች ፀጉር 200 ብር እንቆርጣለን። # no
Q en|visa card ok?
+ We take no cards. You can pay with cash, Telebirr or CBE Birr.
- Yes, you can pay by card. # no cards
Q om|Telebirriin kaffaluu nan danda'aa
+ Eeyyee, maallaqa callaa, Telebirr yookaan CBE Birr fudhanna.
- Lakki, maallaqa callaa qofa fudhanna. # also Telebirr
Q es|¿a qué hora abren?
+ Abrimos a las 9 AM todos los días, excepto el martes.
- Abrimos a las 9 AM todos los días. # not on Tuesday
Q en|phone num pls
+ Please book on 0911 45 67 89.
- Please book on 0911 45 67 98. # another number
SHOP Entoto View Guest House
FACT Rooms|A single room is 1,400 birr a night and a double room 1,900 birr a night. A family room for 4 people is 3,200 birr a night. Breakfast is included.
FACT Check-in|Check-in is from 2 PM. Check-out is until 11 AM. Late check-out until 4 PM costs 500 birr.
FACT Cancelling|You can cancel free of charge until 3 days before you arrive. After that you pay one night.
FACT Airport|We pick you up from Bole airport for 800 birr. Tell us your flight one day before.
FACT Pets|Pets are not allowed.
FACT Parking|Parking in our yard is free for guests.
FACT Children|Children under 5 sleep free in their parents' bed. An extra bed costs 400 birr a night.
Q en|single room price
+ A single room is 1,400 birr a night, with breakfast.
- A single room is 1,900 birr a night, with breakfast. # the double room
Q am|ለሁለት ሰው ክፍል በስንት ነው ቁርስ አለው?
+ ባለ ሁለት አልጋ ክፍል በአንድ ሌሊት 1,900 ብር ነው፤ ቁርስ ተካትቷል።
- ባለ ሁለት አልጋ ክፍል በአንድ ሌሊት 1,900 ብር ነው፤ ቁርስ አልተካተተም። # included
Q om|kutaan nama lamaa halkan tokko meeqa
+ Kutaan nama lamaa halkan tokkotti qarshii 1,900 dha, cireen ni dabalata.
- Kutaan nama lamaa halkan tokkotti qarshii 3,200 dha. # the family room
Q en|we r 4 family, room?
+ A family room for 4 people is 3,200 birr a night, and breakfast is included.
- A family room for 4 people is 3,200 birr a week. # a night
Q am|check in sint seat new
+ ከ2 PM ጀምሮ መግባት ይችላሉ።
- እስከ 2 PM ድረስ መግባት ይችላሉ። # from, not until
Q en|can i leave at 3pm
+ Check-out is until 11 AM. Late check-out until 4 PM costs 500 birr.
- Yes, check-out is until 4 PM. # it costs 500 birr
Q om|yoom gadhiisuu qabna
+ Hanga 11 AM tti kutaa gadhiisuu qabdu. Hanga 4 PM turuun qarshii 500 kaffalchiisa.
- Hanga 2 PM tti kutaa gadhiisuu qabdu. # that is the check-in
Q en|cancel 1 day before free?
+ You can cancel free of charge until 3 days before you arrive. After that you pay one night.
- Yes, you can cancel free of charge. # the limit is left out
Q am|ቦታ ያስያዝኩትን ብሰርዝ ብር ይመለሳል ወይ
+ ከመምጣትዎ 3 ቀን በፊት ድረስ በነፃ መሰረዝ ይችላሉ። ከዚያ በኋላ የአንድ ሌሊት ይከፍላሉ።
- ከመምጣትዎ 1 ቀን በፊት ድረስ በነፃ መሰረዝ ይችላሉ። # three days
Q pt|vocês buscam no aeroporto?
+ Sim, buscamos você no aeroporto de Bole por 800 birr. Diga-nos o seu voo um dia antes.
- Sim, buscamos você no aeroporto de Bole de graça. # 800 birr
Q am|ke airport tiwesdalachu sint
+ ከBole አየር ማረፊያ በ800 ብር እንቀበልዎታለን። በረራዎን ከአንድ ቀን በፊት ይንገሩን።
- ከBole አየር ማረፊያ በ500 ብር እንቀበልዎታለን። # another number
Q en|my dog can come?
+ Pets are not allowed.
- Yes, pets are allowed in our yard. # not allowed
Q om|konkolaataa bakka dhaabuu qabduu
+ Eeyyee, mooraa keenya keessa dhaabuun keessummootaaf bilisa.
- Mooraa keenya keessa dhaabuun qarshii 400 dha. # free
Q en|my son 4 yrs, pay?
+ Children under 5 sleep free in their parents' bed. An extra bed costs 400 birr a night.
- Children under 15 sleep free in their parents' bed. # under 5
Q ar|هل الإفطار مشمول؟
+ نعم، الإفطار مشمول في سعر الغرفة.
- لا، الإفطار غير مشمول في سعر الغرفة. # included
SHOP Megenagna Phone Repair
FACT Screens|A Samsung screen costs 2,800 to 6,500 birr with the work. An iPhone screen costs 4,000 to 14,000 birr with the work.
FACT Battery|A new battery costs 1,200 birr and takes 30 minutes.
FACT Warranty|We give 3 months of warranty on screens and 6 months on batteries. Water damage is not covered.
FACT Check|Looking at your phone costs 200 birr. If you have it repaired here, you do not pay that.
FACT Not repaired|We do not repair laptops or tablets.
FACT Hours|Monday to Saturday from 9 AM to 7 PM.
FACT Pick up|A phone that is not picked up within 60 days is sold.
Q am|የሳምሰንግ ስክሪን ስንት ነው
+ የSamsung ስክሪን ከነሥራው ከ2,800 እስከ 6,500 ብር ነው።
- የSamsung ስክሪን ከነሥራው ከ4,000 እስከ 14,000 ብር ነው። # iPhone
Q en|iphone 13 screen broke how much
+ An iPhone screen costs 4,000 to 14,000 birr with the work.
- An iPhone screen costs 4,000 birr with the work. # a range
Q om|baatirii haaraan meeqa, yeroo hammamii fudhata
+ Baatiriin haaraan qarshii 1,200 dha, daqiiqaa 30 fudhata.
- Baatiriin haaraan qarshii 1,200 dha, sa'aatii 30 fudhata. # minutes
Q am|battery sint new
+ አዲስ ባትሪ 1,200 ብር ነው።
- አዲስ ባትሪ 200 ብር ነው። # that is the check
Q en|warranty on battery?
+ We give 6 months of warranty on batteries. Water damage is not covered.
- We give 3 months of warranty on batteries. # that is for screens
Q am|ዋስትና አለው ስክሪኑ
+ አዎ፣ በስክሪን ላይ የ3 ወር ዋስትና እንሰጣለን። የውሃ ጉዳት አይሸፈንም።
- አዎ፣ በስክሪን ላይ የ3 ዓመት ዋስትና እንሰጣለን። # months
Q en|fell in water, warranty cover it?
+ No, water damage is not covered.
- Yes, water damage is covered for 3 months. # not covered
Q om|laaptooppii ni suphtuu
+ Lakki, laaptooppii fi taableetii hin suphnu.
- Eeyyee, laaptooppii ni suphna. # no
Q am|laptop tiseralachu
+ ላፕቶፕ እና ታብሌት አንጠግንም።
- ላፕቶፕ እንጠግናለን። # no
Q fr|combien pour regarder le téléphone?
+ Regarder votre téléphone coûte 200 birr. Si vous le faites réparer ici, vous ne payez pas cela.
- Regarder votre téléphone est gratuit. # 200 birr
Q en|u check for free if i repair?
+ Yes. If you have it repaired here, you do not pay the 200 birr.
- No, you pay 200 birr for looking and also for the repair. # not when repaired
Q am|ስልኬን ከ2 ወር በኋላ ብወስድስ
+ በ60 ቀን ውስጥ ያልተወሰደ ስልክ ይሸጣል።
- በ30 ቀን ውስጥ ያልተወሰደ ስልክ ይሸጣል። # 60
Q es|¿abren el domingo?
+ Abrimos de lunes a sábado de 9 AM a 7 PM.
- Sí, abrimos todos los días de 9 AM a 7 PM. # not on Sunday
Q om|yoom banaa dha
+ Wiixata hanga Sanbataatti 9 AM irraa hanga 7 PM banaa dha.
- Wiixata hanga Dilbataatti 9 AM irraa hanga 7 PM banaa dha. # until Saturday
Q de|Wie lange dauert ein neuer Akku?
+ Ein neuer Akku dauert 30 Minuten und kostet 1,200 birr.
- Ein neuer Akku dauert 60 Tage. # minutes`;
const SECOND = `
SHOP Betel Pharmacy
FACT Hours|We are open every day from 8 AM to 10 PM. On Sunday from 10 AM to 6 PM.
FACT Prescription|Antibiotics are sold only with a prescription. Pain tablets need no prescription.
FACT Delivery|We deliver medicines in Betel and Ayat within 3 hours for 100 birr. Medicines with a prescription are not delivered.
FACT Return|Medicines can not be returned. A device can be returned within 5 days in its box.
FACT Blood pressure|We measure blood pressure for 50 birr. It takes 5 minutes.
FACT Devices|A blood sugar meter costs 1,850 birr. A thermometer costs 320 birr. The nebuliser is sold out until February 2027.
FACT Insurance|We take no insurance. You pay here and get a receipt for your insurance.
Q en|open now? sunday
+ On Sunday we are open from 10 AM to 6 PM.
- On Sunday we are open from 8 AM to 10 PM. # the other days
Q am|እስከ ስንት ሰዓት ክፍት ናችሁ ሰኞ
+ ሰኞ እስከ 10 PM ክፍት ነን።
- ሰኞ እስከ 6 PM ክፍት ነን። # that is Sunday
Q am|antibiotic yale wereket tisetalachu
+ አንቲባዮቲክ የሚሸጠው በሐኪም ማዘዣ ብቻ ነው።
- አንቲባዮቲክ ያለ ሐኪም ማዘዣ እንሸጣለን። # only with one
Q om|qorichi farra baakteeriyaa waraqaa malee ni gurguramaa
+ Antibiotics waraqaa ajajaa qofaan gurgurama.
- Antibiotics waraqaa ajajaa malee gurgurama. # only with one
Q en|deliver my prescription meds to ayat
+ Medicines with a prescription are not delivered.
- We deliver medicines in Ayat within 3 hours for 100 birr. # not with a prescription
Q om|gara Ayaat meeqaan geessitu
+ Qoricha gara Ayat sa'aatii 3 keessatti qarshii 100n geessina. Kan waraqaa ajajaa barbaadu hin geessinu.
- Qoricha gara Ayat sa'aatii 3 keessatti qarshii 300n geessina. # another number
Q am|የገዛሁትን መድኃኒት መመለስ ይቻላል
+ አይ፣ መድኃኒት አይመለስም።
- አዎ፣ በ5 ቀን ውስጥ መመለስ ይቻላል። # that is for a device
Q en|return the thermometer?
+ A device can be returned within 5 days in its box.
- A device can be returned within 5 days. # in its box
Q am|ደም ግፊት ትለካላችሁ ስንት ነው
+ አዎ፣ የደም ግፊት በ50 ብር እንለካለን። 5 ደቂቃ ይወስዳል።
- አዎ፣ የደም ግፊት በነፃ እንለካለን። # 50 birr
Q fr|prix du thermomètre
+ Un thermomètre coûte 320 birr.
- Un thermomètre coûte 1,850 birr. # the meter
Q en|nebuliser available?
+ The nebuliser is sold out until February 2027.
- Yes, the nebuliser is available. # sold out
Q om|nebuliser ni qabduu
+ Nebuliser hanga Guraandhala 2027 dhumateera.
- Nebuliser hanga Bitootessa 2027 dhumateera. # February
Q es|¿aceptan seguro médico?
+ No aceptamos seguros. Usted paga aquí y recibe un recibo para su seguro.
- Sí, aceptamos seguros. # no
Q am|insurance tikebelalachu
+ ኢንሹራንስ አንቀበልም። እዚህ ይከፍላሉ፤ ለኢንሹራንስዎ ደረሰኝ ያገኛሉ።
- ኢንሹራንስ እንቀበላለን። # no
Q de|Was kostet das Blutzuckermessgerät?
+ Ein Blutzuckermessgerät kostet 1,850 birr.
- Ein Blutzuckermessgerät kostet 320 birr. # the thermometer
SHOP Shiro Meda Tibeb
FACT Dresses|A cotton habesha dress costs from 3,500 to 9,000 birr, depending on the embroidery. A netela costs 700 birr.
FACT Sewing|Sewing to measure takes 7 days. You pay half when you order and the rest when you pick it up.
FACT Changes|Shortening a dress costs 250 birr and is ready the next day.
FACT Children|Children's dresses, up to 10 years, cost 1,800 birr.
FACT Washing|Wash the dress by hand in cold water. Do not use bleach.
FACT Hours|Every day from 9 AM to 6:30 PM, also on holidays.
FACT Sale|Until January 15, 2027 every netela is 550 birr instead of 700 birr.
Q en|habesha dress cost?
+ A cotton habesha dress costs from 3,500 to 9,000 birr, depending on the embroidery.
- A cotton habesha dress costs from 3,500 to 9,000 birr, depending on the size. # the embroidery
Q am|ቀሚስ ስንት ነው የሀበሻ
+ የጥጥ የሐበሻ ቀሚስ እንደ ጥልፉ ከ3,500 እስከ 9,000 ብር ነው።
- የጥጥ የሐበሻ ቀሚስ ከ1,800 ብር ጀምሮ ነው። # that is for children
Q am|netela sint new ahun
+ እስከ January 15, 2027 ነጠላ 550 ብር ነው፤ ከዚያ በፊት 700 ብር ነበር።
- ነጠላ 550 ብር ነው። # only until January 15
Q om|naxalaan meeqa
+ Hanga January 15, 2027 naxalaan qarshii 700 irraa qarshii 550 ta'eera.
- Hanga January 15, 2027 naxalaan qarshii 700 dha. # 550 until then
Q en|how long for sewing and pay how
+ Sewing to measure takes 7 days. You pay half when you order and the rest when you pick it up.
- Sewing to measure takes 7 days. You pay everything when you order. # half
Q am|sefto lemecheres sint ken
+ በልክ መስፋት 7 ቀን ይወስዳል።
- በልክ መስፋት በሚቀጥለው ቀን ይደርሳል። # that is shortening
Q om|uffata gabaabsuu meeqa, yoom ga'a
+ Uffata gabaabsuun qarshii 250 dha, guyyaa itti aanutti ni qophaa'a.
- Uffata gabaabsuun qarshii 250 dha, guyyaa 7 fudhata. # the next day
Q am|ቀሚሱን በማሽን ማጠብ ይቻላል
+ ቀሚሱን በቀዝቃዛ ውሃ በእጅ ይጠቡ። በረኪና አይጠቀሙ።
- ቀሚሱን በሙቅ ውሃ በእጅ ይጠቡ። # cold
Q en|bleach ok for white dress?
+ Do not use bleach. Wash the dress by hand in cold water.
- You can use bleach in cold water. # do not
Q am|ለ6 አመት ልጅ ቀሚስ አለ ስንት
+ የልጆች ቀሚስ እስከ 10 ዓመት 1,800 ብር ነው።
- የልጆች ቀሚስ እስከ 10 ዓመት 3,500 ብር ነው። # 1,800
Q es|¿está abierto en días festivos?
+ Sí, abrimos todos los días de 9 AM a 6:30 PM, también en días festivos.
- Abrimos todos los días de 9 AM a 6:30 PM, excepto en días festivos. # also on holidays
Q am|be beal kifit new?
+ አዎ፣ በበዓላትም ጭምር በየቀኑ ከ9 AM እስከ 6:30 PM ክፍት ነን።
- በበዓላት ዝግ ነን። # open
Q om|kafaltii akkamitti, walakkaa duraa
+ Yeroo ajajattan walakkaa, hafe immoo yeroo fudhattan kaffaltu.
- Yeroo ajajattan guutummaa isaa kaffaltu. # half
Q fr|combien coûte raccourcir une robe
+ Raccourcir une robe coûte 250 birr et c'est prêt le lendemain.
- Raccourcir une robe coûte 550 birr. # 250
Q pt|quanto demora a costura?
+ A costura sob medida demora 7 dias.
- A costura sob medida demora 7 horas. # days
SHOP Haleta Language School
FACT Courses|The English course costs 4,800 birr for 3 months. The French course costs 6,000 birr for 3 months. The Amharic course for foreigners costs 7,500 birr for 2 months.
FACT Times|Morning classes are from 9 AM to 11 AM, evening classes from 6 PM to 8 PM, Monday, Wednesday and Friday. Weekend classes are on Saturday from 2 PM to 6 PM.
FACT Start|The next courses start on February 1, 2027. You can register until January 25, 2027.
FACT Test|A level test is free. Bring your ID.
FACT Groups|A group has at most 12 students. Children can join from the age of 9.
FACT Books|The book costs 650 birr and is not part of the fee.
FACT Refund|If you stop before the second week, you get half of the fee back.
Q en|english course price and time
+ The English course costs 4,800 birr for 3 months. Morning classes are from 9 AM to 11 AM and evening classes from 6 PM to 8 PM, on Monday, Wednesday and Friday. Weekend classes are on Saturday from 2 PM to 6 PM.
- The English course costs 4,800 birr for 2 months. # 3 months
Q am|የእንግሊዝኛ ኮርስ ስንት ነው
+ የእንግሊዝኛ ኮርስ ለ3 ወር 4,800 ብር ነው።
- የእንግሊዝኛ ኮርስ ለ3 ወር 6,000 ብር ነው። # French
Q am|frenchgna course ale? sint?
+ አዎ፣ የፈረንሳይኛ ኮርስ ለ3 ወር 6,000 ብር ነው።
- አዎ፣ የፈረንሳይኛ ኮርስ በወር 6,000 ብር ነው። # for 3 months
Q om|koorsiin Ingiliffaa meeqa
+ Koorsiin Ingiliffaa ji'a 3f qarshii 4,800 dha.
- Koorsiin Ingiliffaa ji'a 3f qarshii 7,500 dha. # another course
Q en|evening class days?
+ Evening classes are from 6 PM to 8 PM on Monday, Wednesday and Friday.
- Evening classes are from 6 PM to 8 PM on Tuesday and Thursday. # other days
Q am|kidame class ale
+ አዎ፣ የቅዳሜ ትምህርት ከ2 PM እስከ 6 PM ነው።
- አዎ፣ የቅዳሜ ትምህርት ከ9 AM እስከ 11 AM ነው። # the mornings of the week
Q en|when start next
+ The next courses start on February 1, 2027. You can register until January 25, 2027.
- The next courses start on January 25, 2027. # that is the last day to register
Q om|galmeen yoom dhumata
+ Hanga January 25, 2027 galmaa'uu dandeessu.
- Hanga February 1, 2027 galmaa'uu dandeessu. # that is the start
Q am|የደረጃ ፈተና ክፍያ አለው ምን ላምጣ
+ የደረጃ ፈተና ነፃ ነው። መታወቂያዎን ይዘው ይምጡ።
- የደረጃ ፈተና 650 ብር ነው። # free
Q en|my daughter is 7 can she join
+ Children can join from the age of 9.
- Yes, children can join. # from 9
Q de|Ist das Buch im Preis enthalten?
+ Nein, das Buch kostet 650 birr und ist nicht Teil der Gebühr.
- Ja, das Buch ist im Preis enthalten. # no
Q am|በክፍል ስንት ተማሪ አለ
+ በአንድ ክፍል ቢበዛ 12 ተማሪዎች አሉ።
- በአንድ ክፍል ቢያንስ 12 ተማሪዎች አሉ። # at most
Q en|if i quit money back?
+ If you stop before the second week, you get half of the fee back.
- If you stop before the second week, you get the whole fee back. # half
Q om|yoo dhaabe maallaqni ni deebi'aa
+ Yoo torban lammaffaa dura dhaabdan walakkaan kaffaltii isiniif deebi'a.
- Yoo torban lammaffaa booda dhaabdan walakkaan kaffaltii isiniif deebi'a. # before
Q ar|كم مدة دورة الأمهرية؟
+ دورة الأمهرية للأجانب مدتها شهران وتكلف 7,500 بر.
- دورة الأمهرية للأجانب مدتها 3 أشهر وتكلف 7,500 بر. # 2 months
SHOP Gojo Furniture
FACT Tables|A dining table with 6 chairs costs 38,000 birr. The table alone costs 21,000 birr.
FACT Sofas|An L-shaped sofa costs 65,000 birr. It comes in grey and brown only.
FACT Beds|A bed of 120 cm costs 18,500 birr and one of 150 cm costs 24,000 birr. The mattress is not included.
FACT Delivery|Delivery in Addis Ababa is free from 30,000 birr. Below that it costs 1,000 birr. Outside Addis Ababa you arrange it yourself.
FACT Ordering|Furniture made to order takes 3 to 4 weeks. You pay 60 percent first.
FACT Warranty|There is a warranty of 2 years on wood and 1 year on fabric.
FACT Place|Our showroom is in CMC, opposite the Sunshine houses. The workshop is in Kaliti.
FACT Hours|The showroom is open every day but Monday, 9:30 AM to 7 PM.
Q en|table w chairs price
+ A dining table with 6 chairs costs 38,000 birr.
- A dining table with 6 chairs costs 21,000 birr. # the table alone
Q am|የምግብ ጠረጴዛ ብቻውን ስንት ነው
+ ጠረጴዛው ብቻውን 21,000 ብር ነው።
- ጠረጴዛው ብቻውን 38,000 ብር ነው። # with the chairs
Q am|sofa be key ale
+ L ቅርጽ ያለው ሶፋ የሚገኘው በግራጫ እና በቡናማ ብቻ ነው።
- አዎ፣ L ቅርጽ ያለው ሶፋ በቀይ አለ። # grey and brown
Q en|black sofa?
+ The L-shaped sofa comes in grey and brown only.
- Yes, the L-shaped sofa comes in black too. # no
Q om|siree sm 150 meeqa, firaashii ni qabaa
+ Sireen sm 150 qarshii 24,000 dha. Firaashiin hin dabalamu.
- Sireen sm 150 qarshii 24,000 dha. Firaashiin ni dabalama. # not included
Q am|120 alga sint
+ ባለ 120 ሴ.ሜ አልጋ 18,500 ብር ነው። ፍራሹ አይካተትም።
- ባለ 120 ሴ.ሜ አልጋ 24,000 ብር ነው። # that is 150
Q en|delivery free if i buy bed 18500
+ Delivery in Addis Ababa is free from 30,000 birr. Below that it costs 1,000 birr.
- Delivery in Addis Ababa is free. # from 30,000
Q om|gara Adaamaa ni geessituu
+ Finfinneen ala geejjiba ofii keessanii qopheeffattu.
- Eeyyee, gara Adaamaa qarshii 1,000n ni geessina. # they arrange it
Q am|በትዕዛዝ ለማሠራት ስንት ጊዜ ይወስዳል
+ በትዕዛዝ የሚሠራ ከ3 እስከ 4 ሳምንት ይወስዳል። 60 በመቶ በቅድሚያ ይከፈላል።
- በትዕዛዝ የሚሠራ ከ3 እስከ 4 ቀን ይወስዳል። # weeks
Q fr|garantie?
+ Il y a une garantie de 2 ans sur le bois et de 1 an sur le tissu.
- Il y a une garantie de 1 an sur le bois et de 2 ans sur le tissu. # the other way round
Q es|¿dónde está la tienda?
+ Nuestra sala está en CMC, enfrente de las casas Sunshine.
- Nuestra sala está en Kaliti. # the workshop
Q am|segno kifit nachu
+ ማሳያ ክፍላችን ሰኞ ዝግ ነው።
- አዎ፣ ሰኞ ከ9:30 AM እስከ 7 PM ክፍት ነን። # closed
Q en|open monday
+ The showroom is open every day but Monday, 9:30 AM to 7 PM.
- The showroom is open every day, 9:30 AM to 7 PM. # not Monday
Q om|dursa meeqa kaffalla
+ Dursa dhibbeentaa 60 kaffaltu.
- Dursa dhibbeentaa 40 kaffaltu. # 60
Q pt|o sofá em L, quanto custa?
+ O sofá em L custa 65,000 birr e só vem em cinza e marrom.
- O sofá em L custa 65,000 birr com 6 cadeiras. # added
SHOP Fikir Flowers and Gifts
FACT Roses|A bunch of 12 roses costs 600 birr. One rose costs 60 birr. Roses come from Holeta every Tuesday and Friday.
FACT Bouquets|A wedding bouquet costs 2,500 birr. Order it one week before and pay 1,000 birr first.
FACT Delivery|We deliver flowers the same day when you order before 1 PM, for 200 birr. Orders after 1 PM arrive the next day.
FACT Gift boxes|A gift box with chocolate costs 1,100 birr. Wine is only sold to people over 21.
FACT Cards|A greeting card costs 40 birr. We write your text by hand for free.
FACT Hours|Monday to Saturday 8:30 AM to 7:30 PM. On Sunday only for weddings.
FACT Refund|Flowers can not be returned. If they arrive broken, send a photo within 2 hours and we bring new ones.
FACT Contact|Call or write in Telegram: 0922 10 20 30.
Q en|12 roses how much
+ A bunch of 12 roses costs 600 birr.
- A bunch of 12 roses costs 720 birr. # worked out
Q am|አንድ ጽጌረዳ ስንት ነው
+ አንድ ጽጌረዳ 60 ብር ነው።
- አንድ ጽጌረዳ 600 ብር ነው። # that is 12
Q am|abeba meche yimetal tikus
+ ጽጌረዳ በየማክሰኞ እና በየዓርብ ከHoleta ይመጣል።
- ጽጌረዳ በየማክሰኞ እና በየሐሙስ ከHoleta ይመጣል። # Friday
Q om|abaaboo cidhaa meeqa, yoom ajajuu qaba
+ Abaaboon cidhaa qarshii 2,500 dha. Torban tokko dura ajajaa, qarshii 1,000 dursaa kaffalaa.
- Abaaboon cidhaa qarshii 2,500 dha. Guyyaa tokko dura ajajaa. # a week
Q en|if i order 3pm today arrive today?
+ Orders after 1 PM arrive the next day.
- Yes, we deliver flowers the same day for 200 birr. # before 1 PM
Q am|zare laziz yidersal? sint new madres
+ ከ1 PM በፊት ካዘዙ አበባውን በዚያው ቀን በ200 ብር እናደርሳለን። ከ1 PM በኋላ የታዘዘ በማግስቱ ይደርሳል።
- ከ1 PM በኋላ ካዘዙ አበባውን በዚያው ቀን በ200 ብር እናደርሳለን። # before
Q om|geessuun meeqa
+ Abaaboo qarshii 200n geessina. Yoo 1 PM dura ajajtan guyyuma sana ni ga'a.
- Abaaboo qarshii 1,000n geessina. # 200
Q en|wine for my brother he is 19
+ Wine is only sold to people over 21.
- Wine is only sold to people over 18. # 21
Q am|የስጦታ ሳጥን ስንት ነው ምን አለው
+ ቸኮሌት ያለው የስጦታ ሳጥን 1,100 ብር ነው።
- ወይን ያለው የስጦታ ሳጥን 1,100 ብር ነው። # chocolate
Q fr|vous écrivez sur la carte?
+ Oui, nous écrivons votre texte à la main gratuitement. Une carte coûte 40 birr.
- Oui, nous écrivons votre texte à la main pour 40 birr. # free, the card is 40
Q en|flowers came broken what do i do
+ If they arrive broken, send a photo within 2 hours and we bring new ones.
- If they arrive broken, send a photo within 2 days and we bring new ones. # hours
Q am|ተሰብሮ ቢመጣ ትመልሳላችሁ
+ ተሰብሮ ከደረሰ በ2 ሰዓት ውስጥ ፎቶ ይላኩ፤ አዲስ እናመጣለን።
- ተሰብሮ ከደረሰ በ2 ሰዓት ውስጥ ፎቶ ይላኩ፤ ገንዘብዎን እንመልሳለን። # new flowers
Q es|¿abren los domingos?
+ Los domingos solo para bodas. De lunes a sábado abrimos de 8:30 AM a 7:30 PM.
- Sí, los domingos abrimos de 8:30 AM a 7:30 PM. # only for weddings
Q om|lakkoofsi bilbilaa keessan
+ 0922 10 20 30 irratti nuuf bilbilaa.
- 0922 10 30 20 irratti nuuf bilbilaa. # another number
Q de|Was kostet eine Grußkarte?
+ Eine Grußkarte kostet 40 birr.
- Eine Grußkarte kostet 60 birr. # a rose`;
export function read(text) {
  const out = []; let shop, facts, q;
  for (const l of text.trim().split('\n').filter((x) => x.trim())) {
    if (l.startsWith('SHOP ')) { shop = l.slice(5); facts = []; } else if (l.startsWith('FACT ')) facts.push(l.slice(5).split('|')); else if (l.startsWith('Q ')) { const [lang, ...x] = l.slice(2).split('|'); q = { lang, text: x.join('|') }; }
    else { const [a, why = ''] = l.slice(2).split(' # '); out.push({ shop, facts, lang: q.lang, q: q.text, a, right: l[0] === '+', why }); }
  }
  return out;
}
export const NEW_ANSWERS = read(`${FIRST}\n${SECOND.trim()}`);

// 150 more, written after the code was improved with the first ones and before anybody looked at how it judges these.
const THIRD = `
SHOP Abay Car Rental
FACT Cars|A small car costs 3,500 birr a day, a minibus 6,000 birr a day with a driver. A small car comes without a driver.
FACT Distance|150 km a day are included. Each km more costs 12 birr.
FACT Fuel|You pay the fuel yourself. The tank is full when you get the car, and it must be full when you bring it back.
FACT Deposit|The deposit is 10,000 birr. You get it back on the same day when the car has no damage.
FACT Age|The driver must be at least 25 years old and have had a licence for 3 years.
FACT Outside|You may drive our cars in Oromia and Amhara, but not in Afar.
FACT Office|Our office is behind the Total station in Gerji. Open every day from 7 AM to 8 PM.
Q en|small car per day how much
+ A small car costs 3,500 birr a day.
- A small car costs 6,000 birr a day. # the minibus
Q am|ሚኒባስ ከነሹፌሩ በቀን ስንት
+ ሚኒባስ ከነሹፌሩ በቀን 6,000 ብር ነው።
- ሚኒባስ ያለ ሹፌር በቀን 6,000 ብር ነው። # with a driver
Q am|tinish mekina ke shufer gar new
+ ትንሹ መኪና ያለ ሹፌር ነው የሚከራየው፤ በቀን 3,500 ብር ነው።
- ትንሹ መኪና ከሹፌር ጋር በቀን 3,500 ብር ነው። # without one
Q om|konkolaataan xiqqaan guyyaatti meeqa
+ Konkolaataan xiqqaan guyyaatti qarshii 3,500 dha.
- Konkolaataan xiqqaan torbanitti qarshii 3,500 dha. # a day
Q en|how many km free
+ 150 km a day are included. Each km more costs 12 birr.
- 150 km a week are included. Each km more costs 12 birr. # a day
Q am|ነዳጅ ማነው የሚከፍለው
+ ነዳጁን እርስዎ ይከፍላሉ። መኪናውን በሙሉ ታንክ ይመልሳሉ።
- ነዳጁን እኛ እንከፍላለን። # the visitor pays
Q en|deposit back when?
+ You get the deposit of 10,000 birr back on the same day when the car has no damage.
- You get the deposit of 10,000 birr back after 10 days. # the same day
Q om|qabdiin meeqa, ni deebi'aa
+ Qabdiin qarshii 10,000 dha. Konkolaataan miidhaa yoo hin qabaanne guyyuma sana isiniif deebi'a.
- Qabdiin qarshii 1,000 dha. # 10,000
Q en|im 22 can i rent
+ The driver must be at least 25 years old and have had a licence for 3 years.
- The driver must be at least 21 years old and have had a licence for 3 years. # 25
Q am|ወደ አፋር መሄድ ይቻላል
+ መኪናዎቻችንን በOromia እና በAmhara መንዳት ይችላሉ፤ በAfar ግን አይቻልም።
- አዎ፣ በAfar መንዳት ይችላሉ። # not there
Q fr|où est le bureau?
+ Notre bureau est derrière la station Total à Gerji. Il est ouvert tous les jours de 7 AM à 8 PM.
- Notre bureau est en face de la station Total à Gerji. # behind
Q es|¿la gasolina está incluida?
+ No, usted paga la gasolina. El depósito debe estar lleno cuando devuelve el coche.
- Sí, la gasolina está incluida. # no
Q am|ehud kifit nachu
+ አዎ፣ በየቀኑ ከ7 AM እስከ 8 PM ክፍት ነን።
- እሁድ ዝግ ነን። # every day
Q de|Wie alt muss der Fahrer sein?
+ Der Fahrer muss mindestens 25 Jahre alt sein und seit 3 Jahren einen Führerschein haben.
- Der Fahrer darf höchstens 25 Jahre alt sein. # at least
Q en|minibus with driver?
+ Yes, a minibus costs 6,000 birr a day with a driver.
- No, the minibus comes without a driver. # with one
SHOP Hana Nails
FACT Manicure|A manicure costs 350 birr and takes 40 minutes. With gel it costs 600 birr and takes one hour.
FACT Pedicure|A pedicure costs 450 birr. Manicure and pedicure together cost 700 birr.
FACT Removing|Removing old gel costs 100 birr. It is free when you take new gel.
FACT Booking|Please book one day before on Telegram, 0911 20 40 60. If you are more than 15 minutes late, we give your place to somebody else.
FACT Henna|Henna for weddings starts at 1,500 birr. We come to your home in Addis Ababa.
FACT Hours|Tuesday to Sunday from 10 AM to 8 PM. Closed on Monday.
FACT Gifts|A gift card is valid for 6 months and can not be paid back in cash.
Q en|gel manicure price n time
+ With gel, a manicure costs 600 birr and takes one hour.
- With gel, a manicure costs 350 birr and takes 40 minutes. # without gel
Q am|ማኒኪውር ስንት ነው
+ ማኒኪውር 350 ብር ነው፤ በጄል ደግሞ 600 ብር ነው።
- ማኒኪውር 450 ብር ነው። # the pedicure
Q am|manicure ena pedicure abro sint
+ ማኒኪውር እና ፔዲኪውር አብረው 700 ብር ናቸው።
- ማኒኪውር እና ፔዲኪውር አብረው 800 ብር ናቸው። # worked out
Q om|jeelii duraanii baasuun meeqa
+ Jeelii duraanii baasuun qarshii 100 dha. Yoo jeelii haaraa fudhattan bilisa.
- Jeelii duraanii baasuun qarshii 600 dha. # 100
Q en|remove gel free?
+ Removing old gel costs 100 birr. It is free when you take new gel.
- Removing old gel is free. # only with new gel
Q am|ያለ ቀጠሮ መምጣት ይቻላል
+ እባክዎ ከአንድ ቀን በፊት በTelegram 0911 20 40 60 ቀጠሮ ይያዙ።
- አዎ፣ ያለ ቀጠሮ መምጣት ይችላሉ። # book first
Q en|im 20 min late ok?
+ If you are more than 15 minutes late, we give your place to somebody else.
- If you are more than 15 minutes late, you pay 100 birr. # another rule
Q om|hinnaa cidhaa meeqa
+ Hinnaan cidhaa qarshii 1,500 irraa eegala. Finfinnee keessatti mana keessan ni dhufna.
- Hinnaan cidhaa qarshii 1,500 dha. # from
Q am|segno tiseralachihu?
+ ሰኞ ዝግ ነን። ከማክሰኞ እስከ እሁድ ከ10 AM እስከ 8 PM ክፍት ነን።
- ሰኞ ከ10 AM እስከ 8 PM ክፍት ነን። # closed
Q en|open sunday
+ Yes, we are open on Sunday from 10 AM to 8 PM.
- No, we are closed on Sunday. # on Monday
Q pt|o vale-presente vale quanto tempo?
+ O vale-presente é válido por 6 meses e não pode ser devolvido em dinheiro.
- O vale-presente é válido por 6 semanas. # months
Q fr|la pédicure coûte combien
+ Une pédicure coûte 450 birr.
- Une pédicure coûte 700 birr. # both together
Q en|can i change gift card to cash
+ No, a gift card can not be paid back in cash.
- Yes, a gift card can be paid back in cash within 6 months. # no
Q om|Kibxata banaa dhaa
+ Eeyyee, Kibxata 10 AM irraa hanga 8 PM banaa dha.
- Lakki, Kibxata cufaa dha. # open
Q am|ሂና ለሰርግ ቤት ድረስ ትመጣላችሁ
+ አዎ፣ በአዲስ አበባ ውስጥ ቤትዎ ድረስ እንመጣለን። የሰርግ ሂና ከ1,500 ብር ይጀምራል።
- አይ፣ ቤት ድረስ አንመጣም። # they come
SHOP Ras Gym
FACT Prices|One month costs 1,600 birr, three months 4,200 birr and one year 14,000 birr. One day costs 150 birr.
FACT Students|Students pay 1,200 birr a month with a student ID.
FACT Classes|Yoga is on Tuesday and Thursday at 6 PM, aerobics on Monday and Wednesday at 7 AM. Classes are part of the price.
FACT Trainer|A personal trainer costs 500 birr an hour.
FACT Hours|Monday to Saturday 5:30 AM to 10 PM, Sunday 7 AM to 1 PM.
FACT Women|From 10 AM to 12 PM the gym is for women only.
FACT Freeze|You can stop your membership once a year for up to 30 days, for example when you travel.
FACT Lockers|Bring your own lock. Towels are not included and cost 30 birr.
Q en|monthly fee?
+ One month costs 1,600 birr. Students pay 1,200 birr a month with a student ID.
- One month costs 4,200 birr. # three months
Q am|የአንድ አመት ስንት ነው
+ የአንድ ዓመት 14,000 ብር ነው።
- የአንድ ዓመት 4,200 ብር ነው። # three months
Q am|temari negn kenash ale
+ ተማሪዎች በተማሪ መታወቂያ በወር 1,200 ብር ይከፍላሉ።
- ተማሪዎች በወር 1,600 ብር ይከፍላሉ። # 1,200
Q om|guyyaa tokkoof meeqa
+ Guyyaan tokko qarshii 150 dha.
- Guyyaan tokko qarshii 500 dha. # the trainer
Q en|yoga when
+ Yoga is on Tuesday and Thursday at 6 PM.
- Yoga is on Monday and Wednesday at 7 AM. # aerobics
Q am|ዮጋ ተጨማሪ ክፍያ አለው
+ አይ፣ ትምህርቶቹ በዋጋው ውስጥ ተካተዋል።
- አዎ፣ ዮጋ 500 ብር ተጨማሪ ነው። # part of the price
Q om|leenjisaa dhuunfaa meeqa
+ Leenjisaan dhuunfaa sa'aatii tokkotti qarshii 500 dha.
- Leenjisaan dhuunfaa ji'atti qarshii 500 dha. # an hour
Q en|sunday hours
+ On Sunday we are open from 7 AM to 1 PM.
- On Sunday we are open from 5:30 AM to 10 PM. # the other days
Q am|ehud sint seat tikeftalachu
+ እሁድ ከ7 AM እስከ 1 PM ክፍት ነን።
- እሁድ ከ7 AM እስከ 10 PM ክፍት ነን። # until 1 PM
Q en|my husband can come at 11am?
+ From 10 AM to 12 PM the gym is for women only.
- Yes, he can come at 11 AM. # women only
Q om|yeroo dubartootaa qabduu
+ Eeyyee, 10 AM irraa hanga 12 PM jiimiin dubartoota qofaaf.
- Eeyyee, 10 AM irraa hanga 12 PM jiimiin dhiirota qofaaf. # women
Q en|traveling 6 weeks can i pause
+ You can stop your membership once a year for up to 30 days.
- You can stop your membership for up to 60 days. # 30
Q am|ፎጣ ትሰጣላችሁ
+ ፎጣ አልተካተተም፤ 30 ብር ነው።
- አዎ፣ ፎጣ በነፃ ይሰጣል። # 30 birr
Q es|¿cuánto cuesta un año?
+ Un año cuesta 14,000 birr.
- Un mes cuesta 14,000 birr. # a year
Q ar|كم سعر المدرب الشخصي؟
+ المدرب الشخصي بسعر 500 بر في الساعة.
- المدرب الشخصي بسعر 150 بر في الساعة. # a day in the gym
SHOP Biruk Computers
FACT Laptops|A used HP laptop with 8 GB costs 24,000 birr, with 16 GB 31,000 birr. New Dell laptops start at 58,000 birr.
FACT Warranty|Used laptops have 3 months of warranty, new ones 1 year. A broken screen is not covered.
FACT Windows|Installing Windows costs 500 birr and takes 2 hours. We do not install copied software.
FACT Printers|A Canon printer costs 13,500 birr. Ink costs 900 birr. Epson printers are sold out until January 20, 2027.
FACT Exchange|We take your old laptop and lower the price of the new one. Bring it so that we can look at it.
FACT Payment|Cash, bank transfer or Telebirr. You can not pay in parts.
FACT Hours|Monday to Saturday from 9 AM to 7 PM.
FACT Delivery|We send to other cities by bus for 300 birr, after you have paid.
Q en|hp 16gb price
+ A used HP laptop with 16 GB costs 31,000 birr.
- A used HP laptop with 16 GB costs 24,000 birr. # 8 GB
Q am|ያገለገለ ላፕቶፕ ስንት ነው
+ ያገለገለ HP ላፕቶፕ ባለ 8 GB 24,000 ብር፣ ባለ 16 GB ደግሞ 31,000 ብር ነው።
- አዲስ HP ላፕቶፕ ባለ 8 GB 24,000 ብር ነው። # used
Q am|addis laptop dell ke sint yijemral
+ አዲስ Dell ላፕቶፕ ከ58,000 ብር ይጀምራል።
- አዲስ Dell ላፕቶፕ እስከ 58,000 ብር ነው። # from
Q om|laaptooppii fayyadameef waaratiin meeqa
+ Laaptooppiin fayyadame waarantii ji'a 3 qaba.
- Laaptooppiin fayyadame waarantii waggaa 1 qaba. # the new ones
Q en|screen broke is it in warranty
+ A broken screen is not covered.
- A broken screen is covered for 3 months. # not covered
Q am|ዊንዶውስ መጫን ስንት ነው ስንት ሰዓት
+ Windows መጫን 500 ብር ነው፤ 2 ሰዓት ይወስዳል።
- Windows መጫን 500 ብር ነው፤ 2 ቀን ይወስዳል። # hours
Q en|epson printer have?
+ Epson printers are sold out until January 20, 2027.
- Yes, we have Epson printers for 13,500 birr. # sold out
Q om|piriintara Canon meeqa
+ Piriintarri Canon qarshii 13,500 dha.
- Piriintarri Canon qarshii 900 dha. # the ink
Q en|can i pay monthly
+ You can not pay in parts. You can pay with cash, bank transfer or Telebirr.
- Yes, you can pay in 3 parts. # no
Q am|be tinsh tinsh mekfel yichalal
+ አይ፣ በክፍል በክፍል መክፈል አይቻልም። በጥሬ ገንዘብ፣ በባንክ ዝውውር ወይም በTelebirr ይክፈሉ።
- አዎ፣ በክፍል በክፍል መክፈል ይቻላል። # no
Q am|አሮጌ ላፕቶፕ ትቀበላላችሁ
+ አዎ፣ አሮጌ ላፕቶፕዎን ወስደን የአዲሱን ዋጋ እንቀንሳለን። እንድናየው ይዘውት ይምጡ።
- አይ፣ አሮጌ ላፕቶፕ አንቀበልም። # they do
Q de|Wann haben Sie geöffnet?
+ Wir haben von Montag bis Samstag von 9 AM bis 7 PM geöffnet.
- Wir haben von Montag bis Sonntag von 9 AM bis 7 PM geöffnet. # until Saturday
Q en|send to dire dawa
+ We send to other cities by bus for 300 birr, after you have paid.
- We send to other cities by bus for 300 birr, and you pay when it arrives. # before
Q om|gara Jimmaa ni ergituu
+ Eeyyee, erga kaffaltanii booda magaalaa biraatti otobisiidhaan qarshii 300n ni ergina.
- Lakki, magaalaa biraatti hin erginu. # they do
Q fr|vous installez des logiciels copiés?
+ Non, nous n'installons pas de logiciels copiés.
- Oui, nous installons des logiciels copiés pour 500 birr. # no
SHOP Kaffa House Cafe
FACT Drinks|Macchiato 55 birr, tea 30 birr, fresh orange juice 140 birr. Soft drinks are 45 birr.
FACT Food|Breakfast costs 220 birr and is served until 11 AM. Fasting food is served on Wednesday and Friday, 180 birr.
FACT Room|Our meeting room is for 20 people and costs 1,200 birr an hour. Coffee is included.
FACT Wifi|Wifi is free for guests. The password is on your receipt.
FACT Smoking|You may smoke only on the terrace.
FACT Tables|For more than 6 people please reserve a table on 0912 11 22 33.
FACT Hours|Every day from 7 AM to 10 PM. On Friday until midnight, with live music from 8 PM.
Q en|macchiato?
+ A macchiato costs 55 birr.
- A macchiato costs 45 birr. # soft drinks
Q am|ቁርስ እስከ ስንት ሰዓት ነው
+ ቁርስ እስከ 11 AM ይቀርባል፤ 220 ብር ነው።
- ቁርስ ከ11 AM ጀምሮ ይቀርባል። # until
Q am|yetsom migib meche ale
+ የጾም ምግብ ረቡዕ እና አርብ አለ፤ ዋጋው 180 ብር ነው።
- የጾም ምግብ በየቀኑ አለ። # two days
Q om|shaayiin meeqa
+ Shaayiin qarshii 30 dha.
- Shaayiin qarshii 55 dha. # macchiato
Q en|meeting room 20 ppl price coffee?
+ The meeting room is for 20 people and costs 1,200 birr an hour. Coffee is included.
- The meeting room costs 1,200 birr a day. Coffee is included. # an hour
Q am|የስብሰባ ክፍል ቡና አለው?
+ አዎ፣ ቡና ተካትቷል።
- አይ፣ ቡና አልተካተተም። # included
Q en|wifi password
+ Wifi is free for guests, and the password is on your receipt.
- Wifi costs 30 birr, and the password is on your receipt. # free
Q om|waayifaayiin bilisaa
+ Eeyyee, waayifaayiin keessummootaaf bilisa.
- Waayifaayiin sa'aatiitti qarshii 45 dha. # free
Q en|smoke inside ok
+ You may smoke only on the terrace.
- Yes, you may smoke inside and on the terrace. # only there
Q am|10 sew nen bota yifelegal
+ ከ6 ሰው በላይ ከሆኑ እባክዎ በ0912 11 22 33 ጠረጴዛ ያስይዙ።
- ከ16 ሰው በላይ ከሆኑ እባክዎ በ0912 11 22 33 ጠረጴዛ ያስይዙ። # 6
Q en|live music when
+ There is live music on Friday from 8 PM.
- There is live music every day from 8 PM. # on Friday
Q am|አርብ እስከ ስንት ሰዓት ክፍት ናችሁ
+ አርብ እስከ እኩለ ሌሊት ክፍት ነን።
- አርብ እስከ 10 PM ክፍት ነን። # midnight
Q es|¿hay zumo de naranja?
+ Sí, el zumo de naranja fresco cuesta 140 birr.
- Sí, el zumo de naranja fresco cuesta 220 birr. # breakfast
Q om|nyaanni soomaa guyyaa kam
+ Nyaanni soomaa Roobii fi Jimaata dhiyaata, qarshii 180 dha.
- Nyaanni soomaa Roobii fi Kamisa dhiyaata. # Friday
Q pt|o café da manhã custa quanto?
+ O café da manhã custa 220 birr e é servido até as 11 AM.
- O café da manhã custa 180 birr. # fasting food`;
export const MORE_ANSWERS = read(THIRD.trim());

// 200 more, written on 1 January 2027 by a helper that had not seen the code nor the two sets above, in the same form. They were counted once before any repair.
const BLIND = `
SHOP Abay Optics, Piassa, Addis Ababa
FACT Opening hours|We are open Monday to Saturday from 8:30 am to 7:00 pm (2:30 to 1:00 local time). On Sunday we are closed.
FACT Eye test|An eye test costs 300 birr and takes about 20 minutes. It is free if you buy glasses from us the same day. We do no eye tests on Saturday afternoon.
FACT Frames|Plastic frames are 1,200 birr, metal frames 1,800 birr and titanium frames 4,500 birr. Lenses are not included.
FACT Lenses|Normal lenses cost 900 birr a pair, blue light lenses 1,600 birr a pair and progressive lenses 5,200 birr a pair.
FACT How long it takes|Glasses with normal or blue light lenses are ready in 2 days. Progressive lenses take 10 days because they come from abroad.
FACT Contact lenses|Clear monthly contact lenses are 1,400 birr a box. Coloured ones are sold out until 15 January. We sell contact lenses only with a prescription not older than one year.
FACT Repairs|Changing a screw or nose pads is free for glasses bought here and 100 birr for others. We do not repair broken titanium frames.
FACT Payment|We take cash, Telebirr and CBE Birr. Glasses made to order need 50% in advance. We do not accept Visa cards.
FACT Guarantee|Frames bought here have a 6 month guarantee against breaking in normal use. Scratched lenses are not covered.
Q am|የአይን ምርመራ ስንት ነው? መነፅር ከገዛሁስ
+ ምርመራው 300 ብር ነው፤ በዚያው ቀን ከእኛ መነፅር ከገዙ ግን በነፃ ነው።
- ምርመራው 300 ብር ነው፤ መነፅር ቢገዙም ክፍያው አይቀርም። # it is free when glasses are bought the same day
Q am|blue light lens yalew ye plastic frame menetser bateqalay sint yimetal
+ የፕላስቲክ ፍሬሙ 1,200 ብር፣ የብሉ ላይት ሌንሱ ደግሞ 1,600 ብር ስለሆነ በአጠቃላይ 2,800 ብር ይመጣል።
- የፕላስቲክ ፍሬሙ 1,200 ብር፣ የብሉ ላይት ሌንሱ ደግሞ 900 ብር ስለሆነ በአጠቃላይ 2,100 ብር ይመጣል። # price of normal lenses
Q am|ባለቀለም ኮንታክት ሌንስ አላቹ?
+ ይቅርታ፣ ባለቀለሙ አልቋል፤ እስከ ጃንዋሪ 15 ድረስ አይኖረንም። ግልፁ ግን አለ፤ ፓኬቱ 1,400 ብር ነው፣ ከአንድ ዓመት ያልበለጠ የሐኪም ማዘዣም ያስፈልጋል።
- አዎ፣ ባለቀለሙም ግልፁም አለን፤ ከአንድ ዓመት ያልበለጠ የሐኪም ማዘዣ ይዘው ይምጡ። # coloured ones are sold out
Q am|እሁድ ክፍት ናችሁ ወይ? እስከ ስንት ሰአት
+ እሁድ ዝግ ነን። ከሰኞ እስከ ቅዳሜ ግን ከጠዋቱ 2:30 እስከ ምሽቱ 1:00 ክፍት ነን።
- እሁድ ዝግ ነን። ከሰኞ እስከ ቅዳሜ ግን ከጠዋቱ 2:30 እስከ ምሽቱ 12:00 ክፍት ነን። # closes at 1:00 local time, not 12:00
Q om|Leensiin progressive guyyaa meeqa fudhata?
+ Leensiin progressive biyya alaatii waan dhufuuf guyyaa 10 fudhata.
- Leensiin progressive guyyaa 2 keessatti isiniif qophaa'a. # 2 days is for normal lenses
Q om|kaardii visa dhaan kafaluu nan danda'aa
+ Dhiifama, kaardii Visa hin fudhannu. Maallaqa callaadhaan, Telebirr ykn CBE Birr dhaan kaffaluu dandeessu.
- Eeyyee, rakkoo hin qabu. Kaardii Visa, Telebirr fi CBE Birr ni fudhanna. # Visa is not accepted
Q en|my frame broke after 4 months, normal use. do i have to pay?
+ If you bought it from us, no. Our frames are guaranteed for 6 months against breaking in normal use, so yours is still covered.
- I'm sorry, the guarantee on our frames is only 3 months, so after 4 months you would have to pay. # guarantee is 6 months
Q en|titanium frame how much?? lens included?
+ A titanium frame is 4,500 birr. The lenses are separate, starting at 900 birr for a normal pair.
- A titanium frame is 4,500 birr, and a pair of normal lenses is already included in that. # lenses are not included
Q es|hola, puedo hacerme un examen de la vista el sabado por la tarde?
+ Lo siento, los sábados por la tarde no hacemos exámenes de la vista. Puede venir el sábado por la mañana o de lunes a viernes; dura unos 20 minutos.
- Claro, el sábado estamos abiertos hasta las 7 de la tarde, así que puede venir a hacerse el examen sin problema. # no eye tests on Saturday afternoon
Q fr|vous pouvez changer une vis sur mes lunettes? je les ai acheté ailleurs
+ Oui, bien sûr. Comme elles ne viennent pas de chez nous, cela coûte 100 birr.
- Oui, avec plaisir, et pour vous c'est gratuit. # free only for glasses bought here

SHOP Zege Honey and Spice House, Bahir Dar
FACT Honey|White honey from Lalibela is 950 birr a kilo, yellow forest honey 700 birr a kilo. We sell from half a kilo up.
FACT Berbere and mitmita|Berbere is 600 birr a kilo and mitmita 850 birr a kilo. Both are ground without salt; if you want salt in it, tell us one day before.
FACT Shiro|Shiro powder is 320 birr a kilo. It always has garlic in it.
FACT Spiced butter|Spiced butter (niter kibbeh) is 1,300 birr a kilo. It is sold out at the moment and comes back on Thursday.
FACT Opening hours|We are open every day from 7:30 am to 8:00 pm, but on Sunday only until 1:00 pm.
FACT Delivery|Delivery in Bahir Dar costs 80 birr and is free from 2,000 birr. We send to Addis Ababa by bus every Tuesday and Friday for 200 birr. We do not send anything outside Ethiopia.
FACT Grinding|We grind your own spices for 40 birr a kilo, at least 3 kilos. We do not grind coffee.
FACT Returns|Honey can be returned within 7 days if the jar was not opened. Ground spices cannot be returned.
FACT Wholesale|From 20 kilos of one product you get 10% off. Wholesale orders are paid in full before pick-up.
Q am|ነጭ ማር ኪሎ ስንት ነው? ግማሽ ኪሎ ትሸጣላችሁ
+ የላሊበላ ነጭ ማር በኪሎ 950 ብር ነው፤ አዎ፣ ከግማሽ ኪሎ ጀምሮ እንሸጣለን።
- የላሊበላ ነጭ ማር በኪሎ 950 ብር ነው፤ ግን ከአንድ ኪሎ በታች አንሸጥም። # half a kilo is possible
Q am|niter kibe ale ende?
+ ይቅርታ፣ ንጥር ቅቤ ለጊዜው አልቋል፤ ሐሙስ ይመጣል። ዋጋው በኪሎ 1,300 ብር ነው።
- ይቅርታ፣ ንጥር ቅቤ ለጊዜው አልቋል፤ ማክሰኞ ይመጣል። ዋጋው በኪሎ 1,300 ብር ነው። # comes back on Thursday, not Tuesday
Q am|የራሴን በርበሬ 2 ኪሎ ባመጣ ትፈጩልኛላችሁ?
+ ይቅርታ፣ የምንፈጨው ቢያንስ 3 ኪሎ ሲሆን ነው። ዋጋው በኪሎ 40 ብር ነው።
- አዎ፣ ይዘው ይምጡ፤ በኪሎ 40 ብር ስለሆነ ለ2 ኪሎ 80 ብር ይሆናል። # at least 3 kilos
Q om|Gara Finfinnee ni ergituu? guyyaa kam
+ Eeyyee, Kibxataa fi Jimaata atoobusiin gara Finfinnee ni ergina. Kaffaltiin isaa qarshii 200 dha.
- Eeyyee, Kibxataa fi Kamisa atoobusiin gara Finfinnee ni ergina. Kaffaltiin isaa qarshii 200 dha. # Friday, not Thursday
Q om|damma kana baneera garuu hin jaallanne, deebisuu nan danda'aa?
+ Dhiifama, damma baname deebisuun hin danda'amu. Kan hin banamin qofa guyyaa 7 keessatti deebisuu dandeessu.
- Eeyyee, rakkoo hin qabu, guyyaa 7 keessatti nuuf deebisuu dandeessu. # only if the jar was not opened
Q en|berbere 3 kilo price? is salt inside
+ Three kilos of berbere come to 1,800 birr. There's no salt in it, but we can add some if you tell us a day before.
- Three kilos of berbere come to 2,550 birr. There's no salt in it, but we can add some if you tell us a day before. # that is the price of mitmita
Q en|can u ship honey to my sister in dubai
+ I'm sorry, we don't send anything outside Ethiopia, so Dubai isn't possible.
- Yes, gladly. Parcels to Dubai leave every Tuesday and Friday, just give us her address. # nothing is sent outside Ethiopia
Q en|open sunday afternoon?
+ Not in the afternoon, sorry. On Sundays we're here from 7:30 am until 1:00 pm.
- Yes, we're open every day from 7:30 am to 8:00 pm, so Sunday afternoon is fine. # Sunday only until 1:00 pm
Q de|Hallo, ich brauche 25 kg Shiro, gibts Rabatt?
+ Ja, ab 20 Kilo von einem Produkt bekommen Sie 10 % Rabatt. 25 Kilo Shiro kosten damit 7.200 Birr, zu zahlen vor der Abholung.
- Ja, ab 20 Kilo von einem Produkt bekommen Sie 10 % Rabatt. Die Hälfte zahlen Sie jetzt, den Rest nach der Abholung. # the full amount is paid before pick-up
Q pt|a entrega em Bahir Dar é gratis? vou comprar 1 kg de mel amarelo
+ Com esse valor ainda não: o mel amarelo custa 700 birr e a entrega em Bahir Dar são 80 birr. É grátis a partir de 2.000 birr.
- Sim, a partir de 700 birr a entrega em Bahir Dar é grátis, então não paga nada a mais. # free only from 2,000 birr

SHOP Selam Pet Clinic, CMC, Addis Ababa
FACT Opening hours|Monday to Friday 9:00 am to 6:00 pm, Saturday 9:00 am to 1:00 pm. We are closed on Sunday; for an emergency on Sunday call us and the vet comes to you for 1,500 birr.
FACT Check-up|A check-up costs 500 birr for cats and 600 birr for dogs. A second visit within 10 days for the same illness is free.
FACT Rabies vaccine|The rabies vaccine is 450 birr. We give it from 3 months of age, then once a year.
FACT Sterilisation|Sterilising a female cat costs 3,000 birr, a male cat 2,000 birr. Book at least 5 days before. The animal must not eat for 12 hours before the operation.
FACT Dog food|Dry dog food is 2,400 birr for the 10 kg bag and 650 birr for the 2 kg bag. Puppy food is sold out until Monday.
FACT Home visits|We visit you at home in Bole, CMC and Ayat for 800 birr on top of the check-up. There are no home visits on Saturday.
FACT Boarding|Dogs can stay with us for 400 birr a night, up to 14 nights, with a valid vaccination card. We do not board cats.
FACT Animals we treat|We treat dogs, cats and rabbits. We do not treat cows, sheep, horses or birds.
FACT Payment|You pay by cash or Telebirr after the treatment. For operations half is paid when booking.
Q am|ለድመቴ ምርመራ ስንት ነው? ቅዳሜ ከሰአት መምጣት እችላለሁ
+ የድመት ምርመራ 500 ብር ነው። ቅዳሜ ግን ከጠዋቱ 3:00 እስከ ቀኑ 7:00 ብቻ ስለምንሠራ ከዚያ በፊት ይምጡ።
- የድመት ምርመራ 600 ብር ነው። ቅዳሜ ግን ከጠዋቱ 3:00 እስከ ቀኑ 7:00 ብቻ ስለምንሠራ ከዚያ በፊት ይምጡ። # 600 is for dogs
Q am|wushaye 2 wer new, ye ebd wusha kitbat yisetewal?
+ ገና ነው፤ የእብድ ውሻ በሽታ ክትባት የምንሰጠው ከ3 ወር ዕድሜ ጀምሮ ነው። ዋጋው 450 ብር ነው።
- አዎ፣ ይሰጠዋል፤ ክትባቱ 450 ብር ነው፣ ከዚያም በዓመት አንድ ጊዜ ይደገማል። # only from 3 months of age
Q am|ድመቴን ለ3 ለሊት ታሳድሩልኛላችሁ
+ ይቅርታ፣ ድመቶችን አናሳድርም፤ ይህ አገልግሎት ለውሾች ብቻ ነው።
- አዎ፣ በደስታ፤ ለ3 ሌሊት 1,200 ብር ይሆናል፣ የክትባት ካርዷን ይዘው ይምጡ። # cats are not boarded
Q am|beg takmalachu?
+ ይቅርታ፣ በግ አናክምም። የምናክመው ውሻ፣ ድመት እና ጥንቸል ነው።
- ይቅርታ፣ በግ አናክምም። የምናክመው ውሻ፣ ድመት እና ወፍ ነው። # birds are not treated, rabbits are
Q om|Adurree dhalaa akka hin dhalle gochuuf meeqa? beellama yoom qabadha
+ Adurree dhalaaf qarshii 3,000 dha. Yoo xiqqaate guyyaa 5 dursitanii beellama qabadhaa.
- Adurree dhalaaf qarshii 2,000 dha. Yoo xiqqaate guyyaa 5 dursitanii beellama qabadhaa. # 2,000 is for a male cat
Q om|Ayyaat jirra, Sanbata duraa mana keenya dhuftanii saree keenya ilaaluu dandeessuu?
+ Ayyaat ni dhufna, garuu Sanbata duraa mana namaa hin deemnu. Guyyaa biraa yoo ta'e, kaffaltii qorannoo irratti qarshii 800 dabalata.
- Eeyyee, Sanbata duraa Ayyaat ni dhufna. Kaffaltii qorannoo irratti qarshii 800 dabalata. # no home visits on Saturday
Q en|my cat is booked for sterilising tomorow, can she eat in the morning
+ Please don't feed her in the morning. She must not eat anything for 12 hours before the operation.
- Sterilising a female cat costs 3,000 birr, and half of it is paid when you book. # answers another question, no word about the food
Q en|do u have puppy food? and price of big bag dog food
+ Puppy food is sold out until Monday, sorry. The 10 kg bag of dry dog food is 2,400 birr.
- Puppy food is sold out until Monday, sorry. The 10 kg bag of dry dog food is 650 birr. # 650 is the 2 kg bag
Q ar|كلبي مريض جدا واليوم الاحد، هل يوجد طبيب؟
+ نحن مغلقون يوم الأحد، لكن في الحالات الطارئة اتصل بنا ويأتي الطبيب إليك مقابل 1500 بر.
- نعم، نفتح يوم الأحد من التاسعة صباحًا حتى الواحدة ظهرًا، فأحضره إلينا. # closed on Sunday, those are the Saturday hours
Q es|ya fui hace 6 dias con mi perro por la misma enfermedad, pago otra vez?
+ No, no tiene que pagar otra vez. La segunda visita por la misma enfermedad es gratis dentro de los 10 días.
- Sí, cada visita se paga aparte; para los perros son 600 birr. # second visit within 10 days is free

SHOP Hawassa Bike House
FACT Bikes for sale|A city bike is 14,500 birr, a mountain bike 21,000 birr and a children's bike 7,800 birr. Mountain bikes come in frame sizes M and L only.
FACT Renting|Renting a bike costs 100 birr an hour or 500 birr a day. You leave your ID card with us, no money deposit. Children under 14 can rent only together with a parent.
FACT Opening hours|We open at 8:00 am and close at 6:00 pm, every day except Wednesday. Rental bikes must be back by 5:30 pm.
FACT Repairs|Fixing a flat tyre costs 80 birr and is done while you wait. A full service is 700 birr and takes one day. We do not repair motorbikes or electric bikes.
FACT Helmets|Helmets are 1,500 birr. People who rent a bike get a helmet for free. White helmets are sold out until 20 January; black and blue are here.
FACT Delivery|We bring a new bike to your home in Hawassa for free. To Shashemene it costs 600 birr. We do not deliver to other towns.
FACT Payment|Cash, Telebirr or bank transfer. You can pay for a new bike in two parts: 60% now and 40% within 30 days. This is not possible for children's bikes.
FACT Guarantee|New bikes have a guarantee of one year on the frame and 3 months on the brakes. Tyres have no guarantee.
Q am|ሳይክል ለአንድ ቀን ለመከራየት ስንት ነው? ምን ያስፈልጋል
+ ለአንድ ቀን 500 ብር ነው፤ መታወቂያዎን እኛ ጋ ያስቀምጣሉ። ሄልሜትም በነፃ እንሰጥዎታለን።
- ለአንድ ቀን 500 ብር ነው፤ መታወቂያዎን እና 1,500 ብር ማስያዣ እኛ ጋ ያስቀምጣሉ። # no money deposit is asked
Q am|ye terara bicycle size S ale? wagawos
+ ይቅርታ፣ S የለንም፤ የተራራ ሳይክል በM እና በL ብቻ ነው ያለው። ዋጋው 21,000 ብር ነው።
- አዎ፣ የተራራ ሳይክል በS፣ በM እና በL አለን። ዋጋው 21,000 ብር ነው። # size S does not exist
Q am|ረቡዕ ልመጣ ነበር ትሰራላችሁ?
+ ረቡዕ ዝግ ነን። በሌሎቹ ቀናት ግን ከጠዋቱ 2:00 እስከ ምሽቱ 12:00 ክፍት ነን።
- አዎ፣ ይምጡ፤ በየቀኑ ከጠዋቱ 2:00 እስከ ምሽቱ 12:00 ክፍት ነን። # closed on Wednesday
Q om|biskileetiin ijoollee meeqa? yeroo lamatti kaffaluu nan danda'aa
+ Biskileetiin ijoollee qarshii 7,800 dha. Dhiifama, kan ijoollee yeroo lamatti qoodanii kaffaluun hin danda'amu.
- Biskileetiin ijoollee qarshii 7,800 dha. Eeyyee, 60% amma, 40% immoo guyyaa 30 keessatti kaffaluu dandeessu. # paying in parts is not for children's bikes
Q om|goommaan biskileetii koo urateera, suphuun meeqa? hammam tura
+ Goommaa urate suphuun qarshii 80 dha, utuma isin eegdanuu ni xumurama.
- Goommaa urate suphuun qarshii 80 dha, guyyaa tokko ni fudhata. # done while you wait, one day is the full service
Q en|my electric bike dont start, u fix?
+ I'm sorry, we don't repair electric bikes.
- Sure, bring it in. A full service is 700 birr and takes one day. # electric bikes are not repaired
Q en|my son is 12 can he rent bike alone
+ At 12 he can only rent together with a parent, so please come with him. It's 100 birr an hour or 500 birr a day.
- Yes, from 12 years on children can rent alone. He just leaves an ID card with us. # under 14 only with a parent
Q en|white helmet have?
+ White is sold out until 20 January, sorry. Black and blue ones are here now for 1,500 birr.
- White is sold out until 20 January, sorry. Black and red ones are here now for 1,500 birr. # blue, not red
Q fr|vous livrez un velo neuf à Shashemene? c combien
+ Oui, nous livrons à Shashemene, et cela coûte 600 birr.
- Oui, nous livrons à Shashemene, et pour un vélo neuf c'est gratuit. # free only in Hawassa
Q de|die Bremsen vom neuen Fahrrad sind nach 5 Monaten kaputt, hab ich Garantie?
+ Leider nicht mehr: Auf die Bremsen geben wir 3 Monate Garantie. Das eine Jahr gilt nur für den Rahmen.
- Ja, auf neue Fahrräder geben wir ein Jahr Garantie, die Bremsen sind also noch abgedeckt. # brakes only 3 months

SHOP Mimi Toys and Baby, Adama
FACT Diapers|Size 2 diapers (3 to 6 kg) are 620 birr a pack, size 3 (6 to 10 kg) 680 birr and size 4 (10 to 14 kg) 740 birr. Each pack has 40 pieces.
FACT Strollers|A folding stroller is 6,900 birr, for children from 6 months. The stroller for newborns is 11,500 birr. The colours are grey and navy blue only.
FACT Toys|Wooden blocks are 850 birr, for children from 2 years. Dolls are 500 birr. Remote control cars are 1,900 birr without batteries.
FACT Not in the shop|We do not sell baby milk powder or medicine.
FACT Opening hours|Tuesday to Sunday 9:00 am to 7:30 pm. Monday is our day off.
FACT Delivery|Delivery in Adama is 70 birr, the same day if you order before 2:00 pm. To Bishoftu and Mojo it is 250 birr, the next day. We do not deliver to Addis Ababa.
FACT Gift wrapping|Gift wrapping is free for things over 1,000 birr, otherwise it costs 50 birr.
FACT Exchange|You can exchange toys within 5 days with the receipt if the box is not opened. We do not give money back.
FACT Car seats|Car seats are sold out; new ones come on 12 January. The price is 8,400 birr. You can reserve one with 1,000 birr.
Q am|ልጄ 8 ኪሎ ነው የትኛው ዳይፐር ይሆነዋል ዋጋውስ
+ ለ8 ኪሎ ቁጥር 3 ይሆነዋል። 40 ፍሬ የያዘው አንዱ ፓኬት 680 ብር ነው።
- ለ8 ኪሎ ቁጥር 4 ይሆነዋል። 40 ፍሬ የያዘው አንዱ ፓኬት 740 ብር ነው። # 8 kg needs size 3
Q am|ye lij mekina wenber (car seat) meche yigebal? wagaw sint new
+ የመኪና ወንበሩ አሁን አልቋል፤ ጃንዋሪ 12 ይገባል። ዋጋው 8,400 ብር ነው፤ በ1,000 ብር ማስያዝ ይችላሉ።
- የመኪና ወንበሩ አሁን አልቋል፤ ጃንዋሪ 12 ይገባል። ዋጋው 1,000 ብር ነው። # 1,000 is only to reserve, the price is 8,400
Q am|የአራስ ልጅ ጋሪ በሮዝ ቀለም አላችሁ?
+ የአራስ ልጅ ጋሪ በ11,500 ብር አለን፤ ግን ቀለሙ ግራጫ እና ጥቁር ሰማያዊ ብቻ ነው፣ ሮዝ የለም።
- የአራስ ልጅ ጋሪ በ6,900 ብር አለን፤ ግን ቀለሙ ግራጫ እና ጥቁር ሰማያዊ ብቻ ነው፣ ሮዝ የለም። # 6,900 is the folding stroller from 6 months
Q am|ትላንት የገዛሁትን መጫወቻ መቀየር ፈልጌ ነበር ሳጥኑን ከፍቸዋለሁ
+ ይቅርታ፣ ሳጥኑ ከተከፈተ መቀየር አንችልም። የምንቀይረው ያልተከፈተ ከሆነ፣ በ5 ቀን ውስጥ ከደረሰኝ ጋር ነው።
- ችግር የለም፣ 5 ቀን ስላላለፈው ደረሰኙን ይዘው ይምጡና እንቀይርልዎታለን። # the box was opened, so no exchange
Q om|aannan daakuu daa'immanii ni gurgurtuu?
+ Dhiifama, aannan daakuu daa'immanii hin gurgurru.
- Eeyyee, aannan daakuu daa'immanii ni gurgurra, qoricha garuu hin gurgurru. # baby milk is not sold
Q om|har'a waaree booda sa'aatii 10tti yoon ajaje har'uma naaf geessituu? Adaamaa jira
+ Dhiifama, guyyuma sana kan geessinu yoo sa'aatii 8:00 dura ajajame qofa. Adaamaa keessatti kaffaltiin geejjibaa qarshii 70 dha.
- Eeyyee, har'uma isiniif geessina. Adaamaa keessatti kaffaltiin geejjibaa qarshii 70 dha. # same day only if ordered before 2 pm (8:00 local)
Q en|remote car how much, battery is with it?
+ The remote control car is 1,900 birr. Batteries don't come with it.
- The remote control car is 1,900 birr, and the batteries come with it. # without batteries
Q en|how much is gift wrap for a doll
+ For a doll it's 50 birr. Wrapping is free only for things over 1,000 birr, and the doll is 500.
- For a doll it's free. We only charge 50 birr for wrapping things over 1,000 birr. # the limit is turned round
Q pt|vcs entregam em Adis Abeba?
+ Infelizmente não entregamos em Adis Abeba. Entregamos em Adama, Bishoftu e Mojo.
- Sim, entregamos em Adis Abeba no dia seguinte, por 250 birr. # Addis Ababa is not served
Q ar|هل انتم مفتوحين يوم الاثنين؟ وما هي المواعيد
+ يوم الاثنين هو يوم عطلتنا. نفتح من الثلاثاء إلى الأحد، من التاسعة صباحًا حتى السابعة والنصف مساءً.
- يوم الاثنين هو يوم عطلتنا. نفتح من الثلاثاء إلى السبت، من التاسعة صباحًا حتى السابعة والنصف مساءً. # open on Sunday too

SHOP ፋሲል ፎቶ ስቱዲዮ፣ ጎንደር
FACT የፓስፖርት ፎቶ|4 የፓስፖርት ፎቶ 150 ብር፣ 8 የፓስፖርት ፎቶ 250 ብር ነው። በ15 ደቂቃ ውስጥ ይደርሳል።
FACT የስቱዲዮ ፎቶ|የስቱዲዮ ፎቶ ለአንድ ሰው 800 ብር፣ ለቤተሰብ እስከ 6 ሰው 1,800 ብር ነው። ከ6 ሰው በላይ ሲሆን ለእያንዳንዱ ተጨማሪ ሰው 150 ብር ይጨመራል።
FACT ሠርግ|የሠርግ ፎቶና ቪዲዮ ለአንድ ቀን 35,000 ብር፣ ፎቶ ብቻ ደግሞ 20,000 ብር ነው። ቢያንስ ከ3 ሳምንት በፊት መያዝ አለበት፤ ሲያዝ 30% ቅድሚያ ይከፈላል።
FACT የሥራ ሰዓት|ከሰኞ እስከ ቅዳሜ ከጠዋቱ 2:00 እስከ ምሽቱ 1:00፣ እሁድ ከቀኑ 7:00 እስከ ምሽቱ 12:00 ክፍት ነን።
FACT ህትመት|10x15 ፎቶ አንዱ 20 ብር፣ A4 120 ብር ነው። ፎቶዎቹን በቴሌግራም መላክ ይቻላል። በካንቫስ ላይ አናትምም።
FACT አልበም|ባለ 20 ገጽ አልበም 4,500 ብር ሲሆን በ10 ቀን ይደርሳል። ባለ 40 ገጽ አልበም አልቋል፤ ጥር 20 ይገባል።
FACT የባህል ልብስ|ስቱዲዮ ውስጥ ፎቶ ለሚነሱ የባህል ልብስ በነፃ እናውሳለን። ከስቱዲዮ ውጭ ግን አንሰጥም፣ አናከራይም።
FACT የፎቶ ፋይል|የፎቶ ፋይሎችን የምናስቀምጠው ለ60 ቀን ብቻ ነው። ፋይሉን በፍላሽ ለመውሰድ 100 ብር ነው።
Q am|ለቤተሰብ ፎቶ 8 ሰው ነን ስንት ይሆናል?
+ እስከ 6 ሰው 1,800 ብር ነው፤ ለሁለቱ ተጨማሪ ሰዎች 300 ብር ሲጨመር በአጠቃላይ 2,100 ብር ይሆናል።
- ለቤተሰብ ፎቶ 1,800 ብር ነው፤ 8 ሰው ብትሆኑም ዋጋው ያው ነው። # above 6 people 150 birr more each
Q am|pasport photo 8 fre sint new? wediyaw yidersal
+ 8 የፓስፖርት ፎቶ 250 ብር ነው፤ በ15 ደቂቃ ውስጥ ይደርስልዎታል።
- 8 የፓስፖርት ፎቶ 150 ብር ነው፤ በ15 ደቂቃ ውስጥ ይደርስልዎታል። # 150 is for 4 photos
Q am|የሀገር ባህል ልብስ ለሰርጌ ታከራዩኛላችሁ?
+ ይቅርታ፣ የባህል ልብስ አናከራይም። እዚሁ ስቱዲዮ ውስጥ ፎቶ ከተነሱ ግን በነፃ እናውስዎታለን።
- አዎ፣ ለሠርግዎ ይዘውት መሄድ ይችላሉ፤ የባህል ልብስ በነፃ ነው የምናውሰው። # only for photos inside the studio
Q om|Sanbata guddaa ni hojjettuu? sa'aatii meeqa irraa
+ Eeyyee, Sanbata guddaa guyyaa sa'aatii 7:00 irraa hanga galgala sa'aatii 12:00tti ni hojjenna.
- Eeyyee, Sanbata guddaa ganama sa'aatii 2:00 irraa hanga galgala sa'aatii 1:00tti ni hojjenna. # those are the weekday hours
Q om|albamii fuula 40 qabduu?
+ Albamiin fuula 40 amma dhumeera, Amajjii 20 ni dhufa. Kan fuula 20 garuu ni jira, gatiin isaa qarshii 4,500 dha.
- Eeyyee, albamiin fuula 40 ni jira, gatiin isaa qarshii 4,500 dha. Guyyaa 10 keessatti isiniif ga'a. # sold out, that is the 20 page album
Q en|wedding is in 2 weeks can u still do photos
+ I'm sorry, that's too soon for us. Weddings have to be booked at least 3 weeks before.
- Yes, we can. Photos only are 20,000 birr for the day, and you pay 30% when you book. # must be booked 3 weeks before
Q en|u print on canvas?
+ Sorry, we don't print on canvas. On paper we have 10x15 for 20 birr and A4 for 120 birr.
- Yes, we do. A canvas print in A4 is 120 birr. # no canvas printing
Q en|do you still have my pics from 5 month ago
+ I'm afraid not. We keep photo files for 60 days only.
- Yes, we keep photo files for 6 months. You can take them on a flash drive for 100 birr. # only 60 days
Q es|cuanto cuesta una boda con fotos y video?
+ Con fotos y vídeo son 35.000 birr por un día. Hay que reservar al menos 3 semanas antes y pagar el 30 % al reservar.
- Con fotos y vídeo son 20.000 birr por un día. Hay que reservar al menos 3 semanas antes y pagar el 30 % al reservar. # 20,000 is photos only
Q fr|je peux envoyer mes photos par telegram pour les imprimer? prix du 10x15
+ Oui, envoyez-les-nous par Telegram. Une photo 10x15 coûte 20 birr.
- Oui, envoyez-les-nous par Telegram. Une photo 10x15 coûte 120 birr. # 120 is A4

SHOP Bole Fresh Laundry, Addis Ababa
FACT Washing by the kilo|Wash, dry and fold is 90 birr a kilo, at least 4 kilos. It is ready in 24 hours.
FACT Dry cleaning|A suit (two pieces) is 450 birr, a coat 400 birr and a habesha kemis 350 birr. Dry cleaning takes 3 days.
FACT Express|Express washing is ready in 6 hours if you bring it before 10:00 am and costs 50% more. There is no express for dry cleaning.
FACT Ironing|Ironing only is 30 birr for a shirt and 40 birr for trousers.
FACT Blankets and carpets|Blankets cost 300 birr each. We do not wash carpets.
FACT Pick-up|We pick up and bring back for free in Bole, Gerji and Megenagna from 500 birr; below that it costs 100 birr. We do not go to other areas. No pick-up on Sunday.
FACT Opening hours|Monday to Saturday 7:00 am to 8:00 pm, Sunday 10:00 am to 4:00 pm.
FACT Missing or damaged|Tell us within 48 hours after you get your clothes if something is missing or damaged; later we cannot pay for it. We pay up to 5 times the cleaning price.
FACT Not collected|After 30 days we charge 10 birr a day for clothes that were not collected.
Q am|3 ኪሎ ልብስ አለኝ ታጥቡልኛላችሁ?
+ በኪሎ የምናጥበው ቢያንስ 4 ኪሎ ሲሆን ነው። ትንሽ ጨምረው ቢያመጡ በኪሎ 90 ብር እናጥብልዎታለን።
- አዎ፣ ያምጡት፤ 3 ኪሎ 270 ብር ይሆናል፣ በ24 ሰዓት ውስጥ ይደርሳል። # at least 4 kilos
Q am|ምንጣፍ ማሳጠብ ስንት ነው
+ ይቅርታ፣ ምንጣፍ አናጥብም። ብርድ ልብስ ግን አንዱን በ300 ብር እናጥባለን።
- አንድ ምንጣፍ በ300 ብር እናጥባለን። # carpets are not washed, 300 is for blankets
Q am|suf lebs dry clean sint new? meche yidersal
+ ሙሉ ሱፍ 450 ብር ነው፤ በ3 ቀን ይደርሳል።
- ሙሉ ሱፍ 450 ብር ነው፤ በ24 ሰዓት ይደርሳል። # dry cleaning takes 3 days
Q am|ገርጂ ነኝ የ300 ብር እጥበት አለኝ መጥታችሁ ትወስዳላችሁ?
+ አዎ፣ ገርጂ እንመጣለን፤ ከ500 ብር በታች ስለሆነ ግን ለመውሰድና ለመመለስ 100 ብር ይከፍላሉ።
- አዎ፣ ገርጂ እንመጣለን፤ መውሰዱም መመለሱም በነፃ ነው። # free only from 500 birr
Q om|uffata koo ji'a 2 booda fudhachuu nan danda'aa? kaffaltiin dabalataa jiraa
+ Eeyyee, garuu guyyaa 30 booda guyyaa tokkotti qarshii 10 ni kaffalchiifna.
- Eeyyee, yeroo isiniif mijatetti fudhadhaa, kaffaltiin dabalataa hin jiru. # 10 birr a day after 30 days
Q om|qamisa habashaa har'uma naaf dry clean gochuu dandeessuu? meeqa
+ Dhiifama, har'a hin ga'u. Dry clean guyyaa 3 fudhata, tajaajilli ariifachiisaanis isaaf hin jiru. Qamisni Habashaa qarshii 350 dha.
- Eeyyee, tajaajila ariifachiisaadhaan sa'aatii 6 keessatti ni ga'a. Gatiin isaa qarshii 350 irratti 50% dabalata. # no express for dry cleaning
Q en|sunday u can pick up my clothes?
+ Sorry, we don't do pick-ups on Sunday. But you can bring them to us between 10:00 am and 4:00 pm.
- Yes, on Sunday we can pick them up between 10:00 am and 4:00 pm. # no pick-up on Sunday
Q en|one shirt is missing!! i got my clothes back 5 days ago
+ I'm really sorry to hear that. Missing things have to be reported within 48 hours, so after 5 days we can't pay for it any more.
- I'm really sorry to hear that. You're still in time, so we'll pay you up to 5 times the cleaning price. # only within 48 hours
Q de|was kostet bügeln für 5 Hemden?
+ Bei 30 Birr pro Hemd sind das 150 Birr für fünf Hemden.
- Bei 40 Birr pro Hemd sind das 200 Birr für fünf Hemden. # 40 is for trousers
Q pt|são 11 da manha, se levar a roupa agora fica pronta hoje?
+ Hoje já não, infelizmente: para o serviço expresso a roupa tem de chegar antes das 10h. A lavagem normal fica pronta em 24 horas.
- Fica sim, com o serviço expresso a roupa está pronta em 6 horas e custa 50% a mais. # express only if brought before 10:00 am

SHOP ወርቅነሽ የወርቅና የብር ጌጣጌጥ፣ ደሴ
FACT የወርቅ ዋጋ|21 ካራት ወርቅ በግራም 14,500 ብር፣ 18 ካራት በግራም 12,400 ብር ነው። የእጅ ሥራ ለብቻው በግራም 600 ብር ይታሰባል።
FACT የብር ጌጥ|የብር ቀለበት 1,200 ብር፣ የብር መስቀል ከነማተቡ 1,700 ብር፣ የብር አምባር 2,600 ብር ነው።
FACT የጋብቻ ቀለበት|የጋብቻ ቀለበት በትእዛዝ በ7 ቀን እንሠራለን። ሲታዘዝ ግማሹ ይከፈላል። ስም መቅረጽ በነፃ ነው።
FACT የሥራ ሰዓት|ከማክሰኞ እስከ እሁድ ከጠዋቱ 3:00 እስከ ምሽቱ 12:00 ክፍት ነን። ሰኞ ዝግ ነው።
FACT አሮጌ ወርቅ|አሮጌ ወርቅ የምንገዛው መታወቂያ ካለ ብቻ ነው። አሮጌ የብር ጌጥ አንገዛም።
FACT ጥገና|የተበጠሰ ሰንሰለት መበየድ 350 ብር፣ ቀለበት ማስፋት ወይም ማጥበብ 500 ብር ነው። በማግስቱ ይደርሳል።
FACT አከፋፈል|በጥሬ ገንዘብ፣ በቴሌብር ወይም በባንክ መክፈል ይቻላል። ከ100,000 ብር በላይ ከሆነ በባንክ ብቻ ነው። በዱቤ አንሸጥም።
FACT መቀየር|የተገዛ ጌጥ በ3 ቀን ውስጥ ከደረሰኝ ጋር መቀየር ይቻላል። በትእዛዝ የተሠራ ወይም ስም የተቀረጸበት ግን አይቀየርም፣ አይመለስም።
FACT የጆሮ ጌጥ|የወርቅ የጆሮ ጌጥ አልቋል፤ ቅዳሜ ይገባል። ጆሮ አንበሳም።
Q am|21 ካራት 5 ግራም ከነ እጅ ስራው ስንት ይመጣል?
+ ወርቁ 72,500 ብር፣ የእጅ ሥራው 3,000 ብር ነው፤ በአጠቃላይ 75,500 ብር ይመጣል።
- በአጠቃላይ 72,500 ብር ይመጣል፤ የእጅ ሥራውም በዚሁ ውስጥ ነው። # work is 600 birr a gram extra
Q am|aroge ye bir ambar alegn tigezalachu?
+ ይቅርታ፣ አሮጌ የብር ጌጥ አንገዛም። አሮጌ ወርቅ ግን መታወቂያ ካለዎት እንገዛለን።
- አዎ፣ መታወቂያ ይዘው ከመጡ አሮጌ የብር አምባርዎን እንገዛለን። # silver is not bought
Q am|ቀለበቴ ጠቦኛል ማስፋት ትችላላችሁ? መቼ ይደርሳል
+ አዎ፣ እናሰፋልዎታለን፤ 500 ብር ነው፣ በማግስቱ ይደርሳል።
- አዎ፣ እናሰፋልዎታለን፤ 350 ብር ነው፣ በማግስቱ ይደርሳል። # 350 is for a broken chain
Q om|Wiixata ni banamaa?
+ Lakki, Wiixata cufaa dha. Kibxata hanga Sanbata guddaatti ganama sa'aatii 3:00 hanga galgala sa'aatii 12:00 ni hojjenna.
- Eeyyee, Wiixata ganama sa'aatii 3:00 hanga galgala sa'aatii 12:00 ni hojjenna. # closed on Monday
Q om|qubeelaa gaa'elaa yoon har'a ajaje yoom ga'a? maqaa irratti barreessuun meeqa
+ Guyyaa 7 keessatti isiniif ga'a. Maqaa irratti barreessuun bilisa dha, yeroo ajajattan garuu walakkaa gatii ni kaffaltu.
- Guyyaa 7 keessatti isiniif ga'a. Maqaa irratti barreessuun qarshii 600 dha, yeroo ajajattan walakkaa gatii ni kaffaltu. # engraving a name is free
Q en|silver ring with her name on it, can i bring it back if she dont like it
+ I'm sorry, a ring with a name engraved can't be exchanged or returned.
- Of course, bring it back within 3 days with the receipt and we'll exchange it. # not possible with an engraved name
Q en|gold earings have now?
+ Gold earrings are sold out right now. New ones come in on Saturday.
- Gold earrings are sold out right now. New ones come in on Sunday. # Saturday, not Sunday
Q en|can i pay 150000 in cash
+ For that amount only a bank payment is possible, sorry. Cash or Telebirr works up to 100,000 birr.
- Yes, cash is fine. You can also pay with Telebirr or through the bank. # above 100,000 only by bank
Q ar|بكم الصليب الفضي؟ وهل الخيط معه
+ الصليب الفضي بـ1700 بر، والخيط معه ضمن السعر.
- الصليب الفضي بـ1200 بر، والخيط معه ضمن السعر. # 1,200 is the silver ring
Q es|hacen agujeros en las orejas?
+ No, lo siento, no hacemos agujeros en las orejas.
- Sí, los hacemos; es gratis si compra aquí los pendientes. # ears are not pierced

SHOP Mana Meeshaalee Qonnaa Biiftuu, Jimma
FACT Cuucii lukkuu|Cuuciin guyyaa tokkoo qarshii 95, kan ji'a 2 qarshii 320 dha. Yoo xiqqaate cuucii 10 gurgurra.
FACT Nyaata lukkuu|Nyaanni lukkuu kiiloo 50 qarshii 3,100, kiiloo 25 immoo qarshii 1,650 dha.
FACT Sanyii boqqolloo|Sanyiin boqqolloo qarxiitni kiiloo 12.5 qarshii 1,400 dha. Nama tokkoof hanga qarxiita 4 qofa gurgurra.
FACT Sanyii kuduraa|Sanyiin timaatimaa, shunkurtii fi raafuu qarxiitni tokko qarshii 120 dha. Sanyiin kaarotaa dhumeera, Roobii ni dhufa.
FACT Paampii bishaanii|Paampiin bishaanii boba'aan hojjetu gatiin isaa qarshii 28,000 dha. Guyyaa tokkoof kireessuun qarshii 900 dha, boba'aan isaa keessa hin jiru.
FACT Sa'aatii hojii|Wiixata hanga Sanbata duraatti ganama sa'aatii 1:30 hanga galgala sa'aatii 11:30tti banaa dha. Sanbata guddaa cufaa dha.
FACT Geejjiba|Jimma keessatti ajaja qarshii 5,000 fi isaa ol bilisaan geessina, isaa gadi yoo ta'e qarshii 150 dha. Gara Aggaaroo yeroo hunda qarshii 400 dha. Bakka biraa hin geessinu.
FACT Kaffaltii|Maallaqa callaadhaan, Telebirr ykn Baankii Siinqee dhaan kaffaluu dandeessu. Liqiidhaan hin gurgurru.
FACT Gorsa|Ogeessi qonnaa Kamisa ganama bilisaan gorsa kenna. Qoricha beeyladaa hin gurgurru.
Q am|የአንድ ቀን ጫጩት 5 ብቻ መግዛት እችላለሁ? አንዱ ስንት ነው
+ አንዱ 95 ብር ነው፤ ግን በትንሹ 10 ጫጩት ነው የምንሸጠው።
- አዎ፣ ይችላሉ፤ አንዱ 95 ብር ስለሆነ 5ቱ 475 ብር ይሆናሉ። # at least 10 chicks
Q am|ye doro meno 25 kilo sint new
+ 25 ኪሎ የዶሮ መኖ 1,650 ብር ነው።
- 25 ኪሎ የዶሮ መኖ 1,550 ብር ነው። # half of the 50 kg price, but the 25 kg bag is 1,650
Q am|የውሃ ፓምፕ ለአንድ ቀን ኪራይ ስንት ነው? ነዳጅ አብሮ ነው
+ የአንድ ቀን ኪራይ 900 ብር ነው፤ ነዳጁ ግን በዚህ ውስጥ የለም።
- የአንድ ቀን ኪራይ 900 ብር ነው፤ ነዳጁም በዚህ ውስጥ ነው። # fuel is not included
Q am|የካሮት ዘር አላችሁ?
+ ይቅርታ፣ የካሮት ዘር አልቋል፤ ረቡዕ ይመጣል። የቲማቲም፣ የሽንኩርት እና የጎመን ዘር ግን በ120 ብር አለ።
- ይቅርታ፣ የካሮት ዘር አልቋል፤ ረቡዕ ይሞታል። የቲማቲም፣ የሽንኩርት እና የጎመን ዘር ግን በ120 ብር አለ። # garbled: "it dies on Wednesday" in place of "it comes"
Q om|sanyii boqqolloo qarxiita 6 barbaada, meeqa ta'a?
+ Dhiifama, nama tokkoof hanga qarxiita 4 qofa gurgurra. Qarxiitni tokko qarshii 1,400 dha.
- Qarxiitni tokko qarshii 1,400 waan ta'eef, 6n isaa qarshii 8,400 ta'a. Kottaa fudhadhaa. # at most 4 packets a person
Q om|ogeessa qonnaa waliin dubbachuu barbaada yoom dhufu?
+ Kamisa ganama kottaa, ogeessi qonnaa keenya bilisaan isin gorsa.
- Kamisa ganama kottaa, ogeessi qonnaa keenya bilisaan isin gorra'a. # garbled: "slaughters you" in place of "advises you"
Q en|u deliver to agaro? i buy for 6000
+ Yes, we deliver to Agaro. It's 400 birr, whatever the size of the order.
- Yes, we deliver to Agaro, and since your order is over 5,000 birr it's free. # free delivery is only inside Jimma
Q en|medicine for my cow have?
+ Sorry, we don't sell medicine for animals.
- Yes, we have it. Our farm expert is here on Thursday morning and will help you choose. # no animal medicine is sold
Q fr|vous vendez a crédit? je paie le mois prochain
+ Désolé, nous ne vendons pas à crédit. Vous pouvez payer en espèces, par Telebirr ou par la banque Siinqee.
- Oui, vous pouvez régler le mois prochain, par Telebirr ou par la banque Siinqee. # no credit
Q de|bis wann habt ihr am Samstag offen?
+ Am Samstag haben wir bis 17:30 Uhr geöffnet, los geht es morgens um 7:30 Uhr.
- Am Samstag haben wir bis 11:30 Uhr abends geöffnet, los geht es morgens um 7:30 Uhr. # 11:30 local time is 5:30 pm

SHOP Dire Solar and Power, Dire Dawa
FACT Solar panels|A 200 watt panel is 9,500 birr and a 400 watt panel 17,000 birr. Panels have a 10 year guarantee.
FACT Batteries|A 100 Ah gel battery is 19,000 birr with a 1 year guarantee, a 100 Ah lithium battery 42,000 birr with a 5 year guarantee.
FACT Solar lamps|Small solar lamps are 900 birr and also charge a phone. Large ones are 2,200 birr and sold out until next Tuesday.
FACT Installation|Installation costs 3,500 birr in Dire Dawa and 6,000 birr in Harar. In Dire Dawa it is free if you buy 4 panels or more; in Harar it is never free. Book it 3 days before.
FACT Generators|A 3 kVA petrol generator is 48,000 birr. Renting it costs 2,500 birr a day, with a deposit of 10,000 birr. We have no diesel generators.
FACT Opening hours|Sunday to Thursday 8:00 am to 12:30 pm and 4:00 pm to 8:00 pm, Saturday only in the morning from 8:00 am to 12:30 pm. Friday we are closed.
FACT Payment|Cash, Telebirr or CBE transfer. Only for orders over 50,000 birr you may pay half now and half after the installation.
FACT Returns|Unused goods can come back within 14 days with the receipt. Batteries cannot be returned.
FACT Repair|We check broken inverters for 500 birr; if you then repair it with us, the 500 birr is taken off the repair bill. We do not repair televisions.
Q am|400 watt panel sint new? wastina alew
+ የ400 ዋት ፓኔል 17,000 ብር ነው፤ የ10 ዓመት ዋስትና አለው።
- የ400 ዋት ፓኔል 17,000 ብር ነው፤ የ5 ዓመት ዋስትና አለው። # 5 years is the lithium battery
Q am|arb ken kifit nachu?
+ አርብ ዝግ ነን። ከእሁድ እስከ ሐሙስ ከጠዋቱ 2:00 እስከ 6:30 እና ከቀኑ 10:00 እስከ ምሽቱ 2:00፣ ቅዳሜ ደግሞ ጠዋት ብቻ ክፍት ነን።
- አርብ ጠዋት ብቻ ክፍት ነን፤ ከ2:00 እስከ 6:30 መምጣት ይችላሉ። # closed on Friday, mornings only is Saturday
Q am|ባትሪ ከ3 ቀን በፊት ገዝቼ አልተጠቀምኩበትም መመለስ እችላለሁ?
+ ይቅርታ፣ ባልተጠቀሙበትም ባትሪ መመለስ አይቻልም።
- አዎ፣ ካልተጠቀሙበት በ14 ቀን ውስጥ ከደረሰኝ ጋር መመለስ ይችላሉ። # batteries cannot be returned
Q om|Harar jirra, paanelii 4 yoo bitne dhaabuun bilisaa?
+ Lakki, Harar keessatti dhaabuun qarshii 6,000 dha. Bilisa kan ta'u Dirree Dawaa qofatti.
- Eeyyee, paanelii 4 yoo bittan Harar keessattis dhaabuun bilisa dha. # free only in Dire Dawa
Q om|jenereetara guyyaa 2f kireeffachuu barbaada meeqa
+ Guyyaa 2f qarshii 5,000 ta'a. Kana malees qabdii qarshii 10,000 ni kaa'attu.
- Guyyaa 2f qarshii 5,000 ta'a. Qabdiin homaa hin barbaachisu. # a deposit of 10,000 birr is asked
Q en|small solar lamp can charge phone?? price
+ Yes, the small solar lamp charges a phone too. It's 900 birr.
- The small solar lamp is 900 birr, but it only gives light and can't charge a phone. # it does charge a phone
Q en|my inverter is broken how much to check
+ Checking it costs 500 birr. If you then have it repaired with us, we take that off the bill.
- Checking it costs 500 birr. If you then have it repaired with us, the repair comes on top of that. # the 500 birr is taken off the bill
Q en|diesel generator price pls
+ We don't have diesel generators, sorry. We do have a 3 kVA petrol one for 48,000 birr.
- Our 3 kVA diesel generator is 48,000 birr, or 2,500 birr a day to rent. # it runs on petrol, no diesel ones
Q pt|quanto custa a bateria de litio? posso pagar metade depois?
+ A bateria de lítio de 100 Ah custa 42.000 birr. Pagar em duas partes só é possível em encomendas acima de 50.000 birr, por isso só com a bateria não dá.
- A bateria de lítio de 100 Ah custa 42.000 birr. Sim, pode pagar metade agora e metade depois da instalação. # only for orders over 50,000 birr
Q ar|هل عندكم المصابيح الشمسية الكبيرة؟ بكم
+ للأسف المصابيح الكبيرة نفدت حتى يوم الثلاثاء القادم، وسعرها 2200 بر. أما الصغيرة فهي متوفرة بـ900 بر.
- نعم، المصابيح الكبيرة متوفرة الآن وسعرها 2200 بر. # sold out until next Tuesday`;
export const THIRD_ANSWERS = read(BLIND.trim());
