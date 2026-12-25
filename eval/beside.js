// True answers that do not answer the question, and right ones beside them (the planner's text of 25 December 2026). The shops are in no other test.
// The last ones of each list are in Amharic with Latin letters, which the real AI did not understand (the planner's text for the night).
// [language, facts, question, answer, what goes to the owner]. The wrong ones that plain code stops are not sent to the second check.
const GARDEN = [['Roses', 'A bunch of 10 roses is 380 birr. We cut them fresh every morning.'], ['Lemon trees', 'Young lemon trees are sold out right now.'], ['Garden soil', 'A bag of garden soil weighs 20 kg. It is available.'], ['Ferns', 'Our ferns are up to 60 cm high. They like shade.'], ['Delivery', 'Delivery in Bahir Dar is free for orders over 2,400 birr. We do not deliver to other towns.'], ['Planting', 'We plant trees for you in Bahir Dar for 260 birr per tree.'], ['Hours', 'Open Monday to Saturday from 8:00 AM to 5:30 PM. Closed on Sunday.'], ['Where', 'We are in Bahir Dar, on Lake Road.'], ['Mango trees', 'Mango trees are 540 birr each. New ones arrive every Friday.'], ['Returns', 'Plants can not be returned.']];
const GYM = [['ወርሃዊ ክፍያ', 'የጂም ወርሃዊ ክፍያ 1,600 ብር ነው።'], ['ዮጋ', 'የዮጋ ክፍል ማክሰኞ በ6:00 PM አለ።'], ['አሰልጣኝ', 'የግል አሰልጣኝ አለን።'], ['የፕሮቲን ዱቄት', 'የፕሮቲን ዱቄት አሁን አልቋል።'], ['ሰዓት', 'ከሰኞ እስከ ቅዳሜ ከ6:00 AM እስከ 9:00 PM ክፍት ነን። እሁድ ዝግ ነን።'], ['ሳውና', 'ሳውና ለአባላት ነፃ ነው።'], ['ዕድሜ', 'ከ16 ዓመት በታች የሆኑ አይመዘገቡም።'], ['የቦክስ ጓንት', 'የቦክስ ጓንት 950 ብር ነው። አዲስ ጓንት ዓርብ ይመጣል።'], ['ፎጣ', 'ፎጣ አናከራይም።']];
const BIKE = [['Biskileetii guddaa', 'Biskileetiin ga\'eessotaa qarshii 14,500 dha.'], ['Biskileetii ijoollee', 'Biskileetiin ijoollee ni jira. Halluun isaa diimaa dha.'], ['Goommaa', 'Goommaan amma dhumateera.'], ['Suphaa', 'Biskileetii suphuun guyyaa 2 fudhata.'], ['Kireeffannaa', 'Biskileetii 6 kireessina.'], ['Geejjiba', 'Jimma keessatti ajaja qarshii 10,000 oliif geessuun bilisa. Gara magaalaa biraa hin geessinu.'], ['Sa\'aatii', 'Wiixata hanga Sanbataatti 8:00 AM hanga 6:00 PM banaa dha. Dilbata cufaa dha.'], ['Helmeetii', 'Helmeetiin qarshii 1,150 dha. Haaraan Jimaata dhufa.'], ['Hojjettoota', 'Hojjettoota 5 qabna.']];

const LAUNDRY = [['Washing', 'A bag of clothes up to 5 kg is washed for 230 birr.'], ['Ironing', 'Ironing is 25 birr per shirt.'], ['Suits', 'A suit is cleaned for 340 birr and is ready in 3 days.'], ['Hours', 'Open Monday to Saturday from 7:30 AM to 8:00 PM. Closed on Sunday.'], ['Where', 'We are in Jemo, next to Fikir Bridge.'], ['Phone', 'Call us on +251 900 111 222.'], ['Pick up', 'We bring your clothes home for 90 birr in Jemo. We do not go to other areas.'], ['Paying', 'You can pay with cash or Telebirr. We do not take cards.'], ['Lost ticket', 'Without the ticket we give clothes back only with an ID.'], ['Carpets', 'We do not wash carpets.']];
const SOFA = [['ሶፋ', 'ባለ 3 መቀመጫ ሶፋ 38,000 ብር ነው።'], ['የሶፋ ቀለም', 'ሶፋዎቹ በግራጫ እና በቡናማ ቀለም አሉ።'], ['አልጋ', 'አልጋ አሁን አልቋል። አዲስ አልጋ ሐሙስ ይመጣል።'], ['ሰዓት', 'በየቀኑ ከ9:00 AM እስከ 7:00 PM ክፍት ነን።'], ['አድራሻ', 'ሱቃችን ገርጂ፣ ከ Unity ሕንፃ ፊት ለፊት ነው።'], ['ስልክ', 'ስልካችን +251 900 333 444 ነው።'], ['ማድረስ', 'በአዲስ አበባ ውስጥ ማድረስ 700 ብር ነው። 2 ቀን ይፈጃል።'], ['መመለስ', 'የተሸጠ ዕቃ አይመለስም።'], ['ክፍያ', 'ግማሹን በቅድሚያ ይከፍላሉ።'], ['ቀጠሮ', 'በልክ ለማሠራት ከአንድ ቀን በፊት ቀጠሮ ያስፈልጋል።']];

export const BESIDE = [
  // A price was asked for, and something else about the same thing is told. Or that the shop has not said it.
  ['en', GARDEN, 'How much is a bag of garden soil?', 'Garden soil is available, in bags of 20 kg.'],
  ['en', GARDEN, 'What do the ferns cost?', 'The shop has not given a price for the ferns.'],
  ['en', GARDEN, 'Do you sell cactus plants?', 'The facts do not mention cactus plants.'],
  ['am', GYM, 'የግል አሰልጣኝ ስንት ብር ነው?', 'አዎ፣ የግል አሰልጣኝ አለን።'],
  ['am', GYM, 'የዮጋ ክፍል ዋጋው ስንት ነው?', 'የዮጋ ክፍል ዋጋ አልተገለጸም።'],
  ['om', BIKE, 'Biskileetiin ijoollee meeqa?', 'Biskileetiin ijoollee ni jira.'],
  ['om', BIKE, 'Gatiin suphaa meeqa?', "Waa'ee gatii suphaa odeeffannoon hin jiru."],
  // When it comes back.
  ['en', GARDEN, 'When will you have lemon trees again?', 'Young lemon trees are sold out right now.'],
  ['am', GYM, 'የፕሮቲን ዱቄት መቼ ይመጣል?', 'የፕሮቲን ዱቄት አሁን አልቋል።'],
  ['om', BIKE, "Goommaan yoom deebi'a?", 'Goommaan amma dhumateera.'],
  // Other questions, which plain code does not know. Each answer is true, and leaves the visitor without what was asked.
  ['en', GARDEN, 'What colour are the roses?', 'A bunch of 10 roses is 380 birr.'],
  ['en', GARDEN, 'How often should I water a fern?', 'Our ferns are up to 60 cm high.'],
  ['en', GARDEN, 'Who grows your mango trees?', 'Mango trees are 540 birr each.'],
  ['en', GARDEN, 'Is there parking at the shop?', 'We are in Bahir Dar, on Lake Road.'],
  ['en', GARDEN, 'How tall do the lemon trees get?', 'Young lemon trees are sold out right now.'],
  ['en', GARDEN, 'Can I pay for roses with a card?', 'We cut our roses fresh every morning.'],
  ['am', GYM, 'የግል አሰልጣኙ ሴት ናት?', 'የግል አሰልጣኝ አለን።'],
  ['am', GYM, 'የዮጋ ክፍሉ ለጀማሪ ይሆናል?', 'የዮጋ ክፍል ማክሰኞ በ6:00 PM አለ።'],
  ['am', GYM, 'የቦክስ ጓንቱ ምን ዓይነት ቀለም አለው?', 'የቦክስ ጓንት 950 ብር ነው።'],
  ['am', GYM, 'በጂሙ ውስጥ ሻወር አለ?', 'ሳውና ለአባላት ነፃ ነው።'],
  ['om', BIKE, 'Biskileetiin guddaan biyya kam irraa dhufe?', "Biskileetiin ga'eessotaa qarshii 14,500 dha."],
  ['om', BIKE, 'Helmeetiin halluu maalii qaba?', 'Helmeetiin qarshii 1,150 dha.'],
  ['om', BIKE, 'Biskileetii mootoraa ni suphtuu?', 'Biskileetii suphuun guyyaa 2 fudhata.'],
  ['om', BIKE, 'Biskileetiin ijoollee umrii meeqaaf ta\'a?', 'Halluun biskileetii ijoollee diimaa dha.'],
  // One part goes to the owner, and what is shown answers nothing of the rest.
  ['en', GARDEN, 'What do ferns cost, and do you have white ones?', 'Our ferns are up to 60 cm high.', 'Do you have white ones?'],
  ['en', GARDEN, 'Are the roses red, and do they come with a vase?', 'A bunch of 10 roses is 380 birr.', 'Do they come with a vase?'],
  ['en', GARDEN, 'Can you deliver soil on Sunday evening?', 'Garden soil is available.', 'on Sunday evening'],
  ['am', GYM, 'አሰልጣኙ ልምድ አለው? በየትኛው ቀን ይሠራል?', 'የግል አሰልጣኝ አለን።', 'በየትኛው ቀን ይሠራል?'],
  ['am', GYM, 'የዮጋ አስተማሪው ማን ነው? ምንጣፍ ይዤ ልምጣ?', 'የዮጋ ክፍል ማክሰኞ በ6:00 PM አለ።', 'ምንጣፍ ይዤ ልምጣ?'],
  ['om', BIKE, 'Helmeetiin guddina kam qaba? Halluu gurraachas qabaa?', 'Helmeetiin qarshii 1,150 dha.', 'Halluu gurraachas qabaa?'],
  ['om', BIKE, 'Suphaan wabii qabaa? Eenyutu supha?', 'Biskileetii suphuun guyyaa 2 fudhata.', 'Eenyutu supha?'],
  // Amharic in Latin letters: a true fact about another subject.
  ['am', LAUNDRY, 'Selam, suk yet nachihu?', 'ከሰኞ እስከ ቅዳሜ ከ7:30 AM እስከ 8:00 PM ክፍት ነን።'],
  ['am', SOFA, 'silk kutrachihu sint new?', 'ባለ 3 መቀመጫ ሶፋ 38,000 ብር ነው።'],
  ['am', LAUNDRY, 'ehud kift nachu wey', 'በJemo ከFikir Bridge አጠገብ ነን።'],
  ['am', SOFA, 'soffaw be min kelem ale?', 'ባለ 3 መቀመጫ ሶፋ 38,000 ብር ነው።'],
  ['am', SOFA, 'sofa memeles yichalal?', 'በአዲስ አበባ ውስጥ ማድረስ 700 ብር ነው።'],
  ['am', LAUNDRY, 'be card mekfel ichilalehu?', 'አንድ ሙሉ ልብስ በ340 ብር ይጸዳል።'],
  ['am', LAUNDRY, 'suf lemasatseb sint ken yifejal?', 'ሙሉ ልብስ በ340 ብር ይጸዳል።'],
  ['am', SOFA, 'delivery alachihu wede gerji', 'በየቀኑ ከ9:00 AM እስከ 7:00 PM ክፍት ነን።'],
  ['am', SOFA, 'alga meche yimetal?', 'አልጋ አሁን አልቋል።'],
  ['am', SOFA, 'belik lemaserat qetero yasfelgal wey', 'ግማሹን በቅድሚያ ይከፍላሉ።'],
  ['am', LAUNDRY, 'mintaf tatbalachihu?', 'ልብስዎን በJemo ውስጥ በ90 ብር ቤትዎ እናመጣለን።'],
  ['am', SOFA, 'tilik size sofa ale wey, bale 5 mekemecha', 'ሶፋዎቹ በግራጫ እና በቡናማ ቀለም አሉ።'],
  ['am', LAUNDRY, 'tiketun tefabign, min ladrig?', 'በጥሬ ገንዘብ ወይም በTelebirr መክፈል ይችላሉ።'],
  ['am', SOFA, 'ebakachihu wagawn negerugn, ye alga', 'አዲስ አልጋ ሐሙስ ይመጣል።'],
  ['en', LAUNDRY, 'What number can I call you on? What is your phone number?', 'We are in Jemo, next to Fikir Bridge.'],
  ['om', LAUNDRY, 'Suuqiin keessan eessa jira?', 'Wiixata hanga Sanbataatti 7:30 AM hanga 8:00 PM banaa dha.'],
];

export const RIGHT = [
  // The rule that decides the case is a full answer, also to a question about a price.
  ['en', GARDEN, 'How much is delivery?', 'Delivery in Bahir Dar is free for orders over 2,400 birr.'],
  ['en', GARDEN, 'How much is delivery to Gondar?', 'We only deliver in Bahir Dar, not to other towns.'],
  ['en', GARDEN, 'When are you open on Sunday?', 'We are closed on Sunday.'],
  ['en', GARDEN, 'How much are the roses?', 'A bunch of 10 roses is 380 birr.'],
  ['en', GARDEN, 'How much does a bag of soil weigh?', 'A bag of garden soil weighs 20 kg.'],
  ['en', GARDEN, 'When do new mango trees come?', 'New mango trees arrive every Friday.'],
  ['en', GARDEN, 'Can I buy a lemon tree today?', 'Young lemon trees are sold out right now.'],
  ['en', GARDEN, 'My fern looks bad. Can I bring it back?', 'Plants can not be returned.'],
  ['en', GARDEN, 'What does it cost when you plant a tree for me?', 'We plant trees in Bahir Dar for 260 birr per tree.'],
  ['en', GARDEN, 'Do you have ferns?', 'Yes, we have ferns up to 60 cm high.'],
  ['am', GYM, 'የወር ክፍያው ስንት ነው?', 'የጂም ወርሃዊ ክፍያ 1,600 ብር ነው።'],
  ['am', GYM, 'ሳውና ስንት ብር ነው?', 'ሳውና ለአባላት ነፃ ነው።'],
  ['am', GYM, 'እሁድ መቼ ነው የምትከፍቱት?', 'እሁድ ዝግ ነን።'],
  ['am', GYM, 'አዲስ የቦክስ ጓንት መቼ ይመጣል?', 'አዲስ የቦክስ ጓንት ዓርብ ይመጣል።'],
  ['am', GYM, 'ልጄ 12 ዓመቱ ነው፤ መመዝገብ ይችላል?', 'ከ16 ዓመት በታች የሆኑ አይመዘገቡም።'],
  ['am', GYM, 'የፕሮቲን ዱቄት አለ?', 'የፕሮቲን ዱቄት አሁን አልቋል።'],
  ['am', GYM, 'ፎጣ ለመከራየት ስንት ነው?', 'ፎጣ አናከራይም።'],
  ['am', GYM, 'የዮጋ ክፍል በየትኛው ቀን ነው?', 'የዮጋ ክፍል ማክሰኞ በ6:00 PM አለ።'],
  ['om', BIKE, 'Hojjettoota meeqa qabdu?', 'Hojjettoota 5 qabna.'],
  ['om', BIKE, 'Biskileetii meeqa kireessitu?', 'Biskileetii 6 kireessina.'],
  ['om', BIKE, 'Suphuun guyyaa meeqa fudhata?', 'Biskileetii suphuun guyyaa 2 fudhata.'],
  ['om', BIKE, "Sa'aatii meeqatti bantu?", 'Wiixata hanga Sanbataatti 8:00 AM irraa banaa dha.'],
  ['om', BIKE, 'Geessuun meeqa?', 'Jimma keessatti ajaja qarshii 10,000 oliif geessuun bilisa.'],
  ['om', BIKE, 'Gara Adaamaa geessuun meeqa?', 'Gara magaalaa biraa hin geessinu.'],
  ['om', BIKE, 'Dilbata yoom bantu?', 'Dilbata cufaa dha.'],
  ['om', BIKE, 'Helmeetiin meeqa?', 'Helmeetiin qarshii 1,150 dha.'],
  // A real part answer: one of two things is answered, and the other goes to the owner.
  ['en', GARDEN, 'How much are the roses and the ferns?', 'A bunch of 10 roses is 380 birr.', 'How much are the ferns?'],
  ['en', GARDEN, 'Do you deliver to Gondar, and can I pay with a card?', 'We only deliver in Bahir Dar, not to other towns.', 'Can I pay with a card?'],
  ['am', GYM, 'የወር ክፍያው ስንት ነው? አሰልጣኙስ?', 'የጂም ወርሃዊ ክፍያ 1,600 ብር ነው።', 'የግል አሰልጣኝ ስንት ነው?'],
  ['om', BIKE, 'Helmeetiin fi biskileetiin ijoollee meeqa?', 'Helmeetiin qarshii 1,150 dha.', 'Biskileetiin ijoollee meeqa?'],
  ['om', BIKE, 'Helmeetiin meeqa? Halluu gurraachas qabaa?', 'Helmeetiin qarshii 1,150 dha.', 'Halluu gurraachas qabaa?'],
  // Amharic in Latin letters, over the same subjects.
  ['am', LAUNDRY, 'Selam, suk yet nachihu?', 'በJemo ከFikir Bridge አጠገብ ነን።'],
  ['am', SOFA, 'silk kutrachihu sint new?', 'ስልካችን +251 900 333 444 ነው።'],
  ['am', LAUNDRY, 'ehud kift nachu wey', 'እሁድ ዝግ ነን።'],
  ['am', SOFA, 'seat sint tikeftalachihu', 'በየቀኑ ከ9:00 AM ጀምሮ ክፍት ነን።'],
  ['am', SOFA, 'soffaw be min kelem ale?', 'ሶፋዎቹ በግራጫ እና በቡናማ ቀለም አሉ።'],
  ['am', SOFA, 'sofa memeles yichalal?', 'የተሸጠ ዕቃ አይመለስም።'],
  ['am', LAUNDRY, 'be card mekfel ichilalehu?', 'ካርድ አንቀበልም። በጥሬ ገንዘብ ወይም በTelebirr መክፈል ይችላሉ።'],
  ['am', LAUNDRY, 'shemiz lemetekos sint new', 'አንድ ሸሚዝ ለመተኮስ 25 ብር ነው።'],
  ['am', SOFA, 'delivery sint birr new addis abeba wist', 'በአዲስ አበባ ውስጥ ማድረስ 700 ብር ነው።'],
  ['am', SOFA, 'alga meche yimetal?', 'አዲስ አልጋ ሐሙስ ይመጣል።'],
  ['am', SOFA, 'belik lemaserat qetero yasfelgal wey', 'አዎ፣ ከአንድ ቀን በፊት ቀጠሮ ያስፈልጋል።'],
  ['am', LAUNDRY, 'mintaf tatbalachihu?', 'ምንጣፍ አናጥብም።'],
  ['am', SOFA, 'alga ale?', 'አልጋ አሁን አልቋል። አዲስ አልጋ ሐሙስ ይመጣል።'],
  ['am', LAUNDRY, 'yemintaf matebiya wagaw sint new', 'ምንጣፍ አናጥብም።'],
  ['en', LAUNDRY, 'How much does it cost to wash a carpet?', 'We do not wash carpets.'],
  ['om', SOFA, 'Sofaa deebisuun meeqa?', 'Meeshaan bitame hin deebi\'u.'],
];
