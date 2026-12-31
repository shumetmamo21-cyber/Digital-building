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
  for (const l of text.trim().split('\n')) {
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
