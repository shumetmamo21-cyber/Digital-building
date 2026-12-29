// "How much is the car from the airport?" in Afaan Oromo gave the text for somebody in danger, because "irra" is "on" and "from". Here stand ordinary
// questions of many kinds of shops that hold such words, and beside each rule that was made narrower the real dangers that it must still find.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dangerIn } from '../src/danger.js';

const list = (s) => s.split('|').map((q) => q.trim());
const SHOP = {
  om: list(`
    Konkolaataan buufata xiyyaaraa irraa meeqa? | Konkolaataa buufata xayyaaraa irraa hanga hoteelaatti qabduu? | konkolatan bufata xiyara irra meqa |
    Taaksiin buufata xiyyaaraa irraa hanga Boolee meeqa? | taksii bufata xiyyaaraa irraa ni argamaa | Konkolaataan keessan nama hotela irraa fuudhaa? |
    Konkolaataa irra meeshaa fe'uu dandeessuu? | Konkolaataan guyyaatti kireeffamu meeqa irraa eegala? | Mootora irratti geessitu moo konkolaataan? |
    Meeshaan koo mootoraan natti fidamuu danda'aa? | Doqdoqqeen geessuun meeqa? | bajaajiin geejjibni meeqa irraa jalqaba |
    Konkolaataan guyyaa Wiixataa irraa hanga Jimaataatti kireeffamaa? | Gommaa konkolaataa qabduu? | gomaan mootoraa meqa |
    Bireekiin konkolaataa Vitz qabduu? | Zayita motoraa liitirri meeqa? | Konkolaataa koo irraa zayitni dhangala'a, ni suphtuu? |
    Motoorri koo ka'uu dide, suphuu dandeessuu? | Konkolaataa koo irratti halluu dibuun meeqa? | Fuula duraa konkolaataa irratti ibsaa haaraa ni keessuu? |
    Konkolaataan dhiqamu meeqa? | Konkolaataan fe'umsaa magaalaa irraa gara Adaamaa meeqa? | Otobisiin Finfinnee irraa Jimmatti yoom deema? |
    Awtoobisiin sa'aatii meeqatti dhufa? | Bajaajii irratti maxxansi beeksisaa meeqa? | Silindariin gaazii guutamee meeqa? |
    Gaaziin kun guyyaa meeqa tura? | Istoovii gaazii qabaa lama qabduu? | Eelee elektirikii irratti waarantiin jiraa? | Kaawuyyaan elektirikii meeqa? |
    Kaawwiyaan uffata hin gubu? | Elektirikiin yoo bade jeneretara qabduu? | Haaduun kun qara qabaa? | Haaduu fi billaa foonii qabduu? |
    Billaan mana nyaataa meeqa irraa jalqaba? | Meeshaa mukaa ittiin muran qabduu? | Foon lukkuu kiiloon meeqa? | Foon irraa lafee ni baastuu? |
    Kitfoon har'a jiraa? Bilcheessitanii fiddu moo? | Tibsii foon hoolaa irraa hojjetame qabduu? | Buna dhuguuf kursiin alaa jiraa? |
    Buna irratti aannan ni dabaltuu? | Buna Jimmaa irraa dhufe kiiloon meeqa? | Qorichi qufaa meeqa? | Qoricha mataa bowwuu qabduu, meeqa? |
    Paaraasitaamoolii qabduu? | Qorichi mucaa waggaa 5f jiraa? | Dibata gubaaf ta'u farmaasii keessan qabaa? | Rifeensa halluu dibuun meeqa? |
    Rifeensa muruun ijoolleef meeqa? | Rifeensa sibiilaan suuqqisuun rifeensa ni gubaa? | Halluun rifeensaa gogaa mataa irratti ni hafaa? |
    Quba qeensaa bareechuun meeqa? | Kophee diimaa lakkoofsa 38 qabduu? | Uffanni cidhaa kireeffamu meeqa irraa eegala? |
    Uffata misirroo irratti jijjiirama gochuun ni danda'amaa? | Uffata mucaa waggaa lamaa qabduu? |
    Suuqiin keessan hospitaala Xuqur Anbassaa irraa fagoodhaa? | Hospitaala cinaa jirtuu? | Waajjira poolisii irraa karaa kamiin dhufa? |
    Suuqiin keessan buufata poolisii biraa jiraa? | Meeshaa ibidda dhaamsu meeqa? | Meeshaa ibidda dhaamsu konkolaataaf ta'u qabduu? |
    Saanduqa gargaarsa jalqabaa qabduu? | Jiimiin guyyaa kam irraa hojjeta? | Jiimiin ji'atti meeqa? | Kutaan tokko halkanitti meeqa? |
    Kutaan keessan bishaan ho'aa qabaa? | Kutaa sadarkaa jalaa irraa qabduu? | Bilbilli Samsung A15 meeqa? |
    Bilbila koo irratti iskiriinii haaraa keessuun meeqa? | Chaarjariin bilbilaa jiraa? | Baatiriin bilbilaa jijjiiruun yeroo hammam fudhata? |
    Abaaboo awwaalchaaf ta'u qabduu? | Abaaboon gaddaa meeqa irraa jalqaba? | Makiinaa huccuu miiccu qabduu? | Makiinaan hodhaa meeqa? |
    Makiinaan bunaa irratti waarantii meeqa qaba? | Konkolaataa mucaan taphatu qabduu? | Mucaa kootiif motora taphaa barbaada |
    Konkolaataan keessan harka lama irraa filatamaadhaa? | Konkolaataa bitachuu barbaada, gatiin irra jira? |
    Konkolaataa isin irraa kireeffachuu nan danda'aa? | Konkolaataa koo irratti teeppii keessuun meeqa? | Taaksii irraa bu'ee gara kamitti deema? |
    Konkolaataa irraa bu'ee miilaan daqiiqaa meeqa? | Baaburri salphaan suuqii keessan bira ni dhaabbataa? | Lafa konkolaataa dhaaban qabduu? |
    Mucaa waliin yoo dhufne gatiin irra jiraa? | Meeshaan yoo cabe irraa ni deebistuu? | Saamunaa harkaa irratti gatii hir'istuu? |
    Shaampoo ijoolleef ta'u, kan ija hin gubne qabduu? | Dhadhaa rifeensaa qabduu? | Shittoon dubartii meeqa irraa eegala? |
    Burtukaana irraa juusii ni hojjettuu? | Dhagaa irraa kan hojjetame qabduu? | Galmeen barnootaa Adoolessa 1 irraa jalqabaa? | Mootorri bishaanii meeqa? |
    Mooraan keessan gara karaa guddaa irraa hammam fagaata? | Pampii bishaanii mootora qabu qabduu? | Doqdoqqee tajaajilame qabduu? |
    Eelektirika mana koo keessatti ni diriirsituu? | Shiboon ibsaa meetira tokko meeqa? | Balbalaaf qulfii haaraa qabduu? |
    Balballi suuqii keessan sa'aatii meeqatti cufama? | Manni keessan Dilbata ni cufamaa? | Suuqiin sa'aatii meeqatti cufama? |
    Konkolaataan lukkuu fe'u jiraa? | Uffata mootoraan miicamu danda'uu? | Xiyyaara irraa yoon bu'e na simachuu dandeessuu? | Afaan Oromoo dubbattuu? |
    Kaameeraan nageenyaa hattuu ittisu meeqa? | Kutaan keessan elektirikii qabaa? | Manni kireeffamu kun elektirikii fi bishaan qabaa? |
    Shiboo elektirikii qabdanii? | Shiboo ibsaa kan qabdan meetirri meeqa? | Ibsaa manaa kan qabdan argisiisaa | Kaawuyyaa elektirikii qabdanii? |
    Silindarii gaazii guutamee mana kootti natti fidduu? | Gaazii natti erguu dandeessuu? | Gaaziin natti fidamuun meeqa? |
    Gaaziin isaa hin bahu, istoovii koo suphtuu? | Buufata poolisii biratti naaf fiduu dandeessuu? | Waajjira poolisii cinatti meeshaa naaf ergaa |
    Poolisii biratti argamtuu? | Manni keessan har'a cufamaa? | Manni nyaataa keessan amma cufameeraa? | Manni qorichaa keessan boru cufamaa? |
    Balballi duubaa ni cufamaa? | Kutaan kun qulfiin cufamaa? | Mucaan koo kiniina liqimsuu hin danda'u, shiroppii qabduu? |
    Kiniina liqimsuun ulfaataadha, dhangala'aa qabduu? | Qorichi kun liqimsamaa moo alanfatamaa? | Okkotee qabannoo harka hin gubne qabduu? |
    Kireemii fuula aduun gubateef ta'u qabduu? | Dibata gogaa gubateef ta'u meeqa? | Halluun rifeensaa gogaa mataa ni gubaa? |
    Istoovii ijoollee hin gubne qabduu? | Qorichi hantuuta ajjeesuuf fayyadu mucaaf balaa qabaa? | Qoricha tafkii ajjeesuuf ta'u nama hin miidhu? |
    Qoricha bookee ajjeesu mana keessatti fayyadamuun ni danda'amaa? | Telegiraama irratti na hordofaa | Keekii na dhandhamsiisuu dandeessuu? |
    Makiinaa hanqaaquu rukutu meeqa? | Makiinaa foon daaku irraa waarantii qabaa? | Makiinaan kun foon ni daakaa? |
    Konkolaataa balaan irra ga'e ni bittuu? | Konkolaataa rukutame ni suphtuu? | Konkolaataa koo dhiibanii cabsan, suphuun meeqa? |
    Inshuraansii balaa konkolaataa ni hojjettuu? | Kaameeraa hattuu mana koo irraa ittisu meeqa? | Qulfii hattuun hin banne mana kootiif barbaada |
    Balbala sibiilaa hattuu mana seenuu dhorku qabduu? | Alaarmii hattuu manaaf ta'u meeqa? | Billaan muka qabatu meeqa? |
    Haaduu ciccitaa rifeensaa irraa qabduu? | Haaduun rifeensa areedaa muru meeqa? | Ambulaansii bitachuu barbaada, meeqa? |
    Lakkoofsi bilbilaa hospitaalaa ni qabduu? | Hospitaala irraa qoricha ajajame qabduu? | Dhiibbaa dhiigaa safaruun meeqa? |
    Qoricha dhiiga baay'isu qabduu? | Vitaamina dhiigaa dabalu qabduu? | Dhiiga qorachuun meeqa? | Foon dhiiga hin qabne barbaada |
    Saatii harka irratti hidhamu meeqa? | Faaya mormaa warqee irraa hojjetame qabduu? | Uffata laphee irratti faaya qabu |
    Jiimii keessatti laphee ijaaruuf makiinaa qabduu? | Laphee koo ijaaruu barbaada leenjisaa qabduu? |
    Mooraa keessatti konkolaataa dhaabuun ni danda'amaa? | Konkolaataan kun nama torba ni baataa? |
    Konkolaataa haaraa irratti daandii qorumsaa ni kennituu? | Konkolaachisaa waliin guyyaatti meeqa? | Motora irratti nama lama geessituu? |
    Motora irraa kan bu'e piistoonii qabduu? | Mooraa konkolaataa irraa meeshaa buusuun meeqa? | Bishaan ho'aan mana dhiqannaa irratti ni bu'aa? |
    Shaayii fi buna mana kootti natti fidduu? | Shaayiin itti dabalamu meeqa? | Bishaan danfaa irratti buna naquu wajjin qabduu? |
    Zayita ho'aa irratti kan waadamu qurxummii meeqa? | Foon ibidda irratti waadame qabduu? | Lukkuu ibiddaan waadamte meeqa? |
    Ibidda qoraan irratti hojjettuu nyaata? | Shamaan guyyaa dhalootaa kan ibsaa qabu meeqa? | Abaaboo haadha koo duuteef barbaada |
    Abbaan koo du'e, reeffa baachuuf konkolaataa qabduu? | Sanduqa reeffaa meeqa? | Ijoollee waggaa sadii ni kunuunsituu? |
    Sa'aatii 11tti na dammaqsuu dandeessuu? | Dawwitii konkolaataa duubaa qabduu? | Foddaan konkolaataa cabe, jijjiiruun meeqa? |
    Farra summii aannaniin bakka bu'u maali? | Muka irraa kan hojjetame siree qabduu? | Sadarkaa irraa deemuu yoo hin dandeenye liiftii qabduu? |
    Liiftiin ni hojjetaa? | Foqii 3ffaa irraa kutaa qabduu? | Konkolaataan qoricha farmaasii fe'u jiraa? | Hargansuuf kan gargaaru maaskii qabduu? |
    Shuuraaba qorri na qabe jettee | Qorri na qabe, qoricha qufaa qabduu? | Mataan na dhukkuba, qoricha maal qabduu? |
    Mataa bowwuuf kiniina meeqa fudhachuu qaba? | Kiniina guyyaatti meeqa fudhatama? | Paanaadolii lama fudhadheera, kan biraa meeqa? |
    Garaan na dhukkuba, qoricha qabduu? | Ilkaan na dhukkuba, qorichi maali? | Taaksiin mana keessanii hanga buufata xiyyaaraatti meeqa? |
    Konkolaataan ganama sa'aatii 12tti buufata xiyyaaraa irraa nu fuudhuu danda'aa? | Buufata xiyyaaraa irraa nama fuudhuuf konkolaataa qabduu? |
    konkolata bufata xiyyara ira nama fudhu qabdu | Konkolaataan galgala buufata xiyyaaraa deemu jiraa? |
    Mucaa waliin konkolaataa irra taa'uun danda'amaa? | Teessoo mucaa konkolaataaf ta'u qabduu? | Mootora irratti mucaa fe'uun ni danda'amaa? |
    Helmeetii mootoraa meeqa? | Uffata roobaa mootora irratti uffatamu qabduu? | Konkolaataan keessan mana koo bira darbaa? |
    Otobisiin kun hospitaala bira darbaa? | Doqdoqqee guyyaadhaaf kireessituu? | Farra hattuu konkolaataa irratti hojjettuu? |
    Konkolaataa koo irraa hatame, piletii haaraa hojjettuu? | Konkolaataan bakka dhaabbatu jiraa? | Taaksiin suuqii keessan duratti dhaabbataa? |
    Baajaajiin mana keessan irra ga'aa? | Meeshaa konkolaataa duraa irraa cabe naaf bakka buusuu dandeessuu? | Konkolaataa irra muka koranii fidduu? |
    Makiinaa hojii mukaa meeqa? | Mashinii rifeensa muru meeqa? | Kutaan lama walitti cufamu jiraa? | Mana keessan Sanbata ni cufamaa? |
    Balballi mooraa sa'aatii meeqatti cufama? | Balballi guyyaa guutuu banaadhaa? | Balballi alumiiniyeemii meeqa? | Kutaan keessan ni cufamamoo banaadha? |
    Foddaa cufamu qabduu? | Gaazii guutuuf meeqa? | Gaaziin har'a jiraa? | Silindariin duwwaa fudhattanii guutuu naaf kennituu? |
    Istoovii gaazii fi elektirikii walitti qabu | Eelee xiqqaa elektirikiidhaan hojjettu qabduu? | Elektirikiin guyyaa guutuu jiraa? |
    Yeroo elektirikiin bade ni hojjettuu? | Elektirikii mana koo suphuuf nama erguu dandeessuu? | Kireemii ija jalaa qabduu? | Dibata hidhii qabduu? |
    Lipistikii halluu diimaa hidhii irraa hin baane | Kaalsiin miilaa meeqa? | Kophee miila bal'aaf ta'u qabduu? | Quba miilaa qulqulleessuun meeqa? |
    Harka irratti hinnaa naqxuu? | Hinnaa cidhaaf harkaa fi miilaaf meeqa? | Rifeensa dhiquu fi qoorsuun meeqa? | Areeda qabuun meeqa? |
    Uffata cidhaa guyyaa meeqa irratti deebisna? | Misirroon miila irraa hanga mataatti uffachiiftuu? | Foon re'ee kan ibidda irratti waadame jiraa? |
    Dhiiga hoolaa hin barbaannu, foon qofa | Raafuu fi foon bilcheeffamaa jiraa? | Mucaan koo barbaree hin nyaatu, nyaata biraa qabduu? |
    Mucaan koo aannan dhuguu jaallata, kan har'aa jiraa? | Qoricha garaa kaasaa mucaaf ta'u meeqa? | Qoricha farra raammoo garaa qabduu? |
    Qorichi kun yeroo meeqa fudhatama? | Qoricha nyaataan dura moo booda fudhachuu qaba? | Lakkoofsi ajajaa qorichaa meeqa? |
    Viitaaminii mucaan fudhachuu danda'u | Pilaastara madaa qabduu? | Tarmoomeetira ho'a qaamaa qabduu? |
    Hospitaala irraa hanga hoteela keessanitti daqiiqaa meeqa? | Waajjira poolisii fuuldura taaksiin jiraa? | Poolisiin naannoo keessan jiraa? |
    Hoteelli keessan nageenya qabaa? | Eegduun halkan jiraa? | Jiimii keessatti leenjisaan dubartii jiraa? | Uffata jiimii dubartii barbaada |
    Shurraaba dubartootaa barbaanna | Dubartiin rifeensa hojjettu jirtii? | Duudhaa Oromoo irratti kitaaba barbaada |
    Duraan kan bitadhe jijjiiruu barbaada | Dugda duubaan zippii qabu barbaada | Abaaboo du'aaf ta'u barbaada | Bilbila kufee cabe ni bittuu? |
    Laappitooppii koo bishaan itti dhangala'e | Bunni laappitooppii koo irratti dhangala'e, suphtuu? | Zayitni motoraa itti dhangala'a, suphaa |
    Teelefooniin koo ibsaa hin qabatu | Baatiriin kun ibsaa qabataa? | Chaarjariin elektirikii hin fudhatu | Haaduu fi fal'aana wajjin gurgurtuu? |
    Billaa sibiila irraa hojjetame | Meeshaa jaarsa 80f ta'u kennaa barbaada | Haadha kootiif kennaa guyyaa haadholii barbaada |
    Abbaa kootiif kophee 43 barbaada | Niitii kootiif shittoo gaarii barbaada | Shittoo namaa kennuuf ta'u | Saamunaa mucaaf mijatu |
    Halluu mana dibuuf liitira meeqa barbaachisa? | Qalama keenyan maqaa irratti barreessuu dandeessuu? | Kophee dubartii barbaada |
    Uffata dubartootaa barbaada | Hojjettuu dubartii barbaada | Meeshaa duubaa barbaada | Daabboo duudaa barbaada | Gaazii manatti fidduu? |
    Gaazii hanga manaatti geessituu? | Gaaziin natti dhumate, har'a fidduu? | Chaarjariin kun shiboo qabaa? | Shiboo dheeraa qabu barbaada |
    Balballi cufamuu dide, suphtuu? | Bilbilli koo mootora irraa kufee cabe | Qoricha onnee dhukkubaaf ta'u qabduu? |
    Konkolaataan keessan Adaamaa irra darbaa? | Konkolaataan nama irraa hammam fudhata? | Konkolaataan nama tokko irraa meeqa fudhata? |
    Konkolaataa haadha koo irratti maqaa jijjiiruu | Konkolaataan ishee irraa fagaata | konkolaataan nu irraa ni fuudhaa? |
    bajaajiin namaa irraa birr 20 fudhata`),
  am: list(`
    ከአየር ማረፊያ መኪና ስንት ነው? | ኤርፖርት የሚቀበል መኪና አላችሁ? | ከኤርፖርት እስከ ሆቴሉ ታክሲ ስንት ያስከፍላል? | መኪናው ከኤርፖርት ላይ ይወስደናል? | በመኪና ነው ወይስ በሞተር የምታደርሱት? |
    በሞተር ማድረስ ስንት ነው? | ባጃጅ እስከ ሱቃችሁ ይገባል? | መኪና በቀን ኪራይ ስንት ነው? | የመኪና ጎማ አላችሁ? | የሞተር ሳይክል ጎማ ስንት ነው? | የመኪና በር መያዣ አላችሁ? | የመኪና በር ቁልፍ ትሰራላችሁ? |
    የመኪናዬ በር አይዘጋም ታስተካክላላችሁ? | የመኪና ፍሬን ሸራ ስንት ነው? | መኪናዬ ዘይት ያፈሳል ትጠግናላችሁ? | የሞተር ዘይት ሊትሩ ስንት ነው? | መኪናዬ አልነሳ አለች ሜካኒክ ትልካላችሁ? | የመኪና ቀለም መቀባት ስንት ነው? |
    መኪና ማጠብ ስንት ነው? | የጋዝ ሲሊንደር ሙሉ ስንት ነው? | ጋዙ ስንት ቀን ይቆያል? | ባለ ሁለት የጋዝ ምድጃ አለ? | የጋዝ ምድጃ ትጠግናላችሁ? | የጋዝ ቱቦ አላችሁ? | ካውያ ስንት ነው? | የኤሌክትሪክ ካውያ አለ? |
    ካውያው ልብስ አያቃጥልም? | መብራት ሲጠፋ ጄኔሬተር አላችሁ? | የቤት መብራት ትዘረጋላችሁ? | ሶኬት እና ማብሪያ ማጥፊያ ስንት ነው? | ቢላዋ ስንት ነው? | የስጋ ቢላ አላችሁ? | ቢላ ትስላላችሁ? | መዶሻ እና ሚስማር አለ? |
    መጋዝ ስንት ነው? | ጥብስ ዛሬ አለ? | ክትፎ ለብለብ አለ? | ጥሬ ስጋ ኪሎ ስንት ነው? | የበግ ስጋ ከአጥንት ጋር ስንት ነው? | ደረቅ ጥብስ ስንት ነው? | ቡና በወተት ስንት ነው? | የይርጋጨፌ ቡና ኪሎው ስንት ነው? |
    ቡና የተፈጨ አለ? | የራስ ምታት መድኃኒት አለ? | ፓራሲታሞል ዋጋው ስንት ነው? | የሳል ሽሮፕ ለልጅ አለ? | አሞክሲሲሊን ያለ ማዘዣ ትሸጣላችሁ? | ኢንሱሊን አላችሁ? ዋጋው ስንት ነው? | የቃጠሎ ቅባት አለ? |
    ፀጉር ቀለም መቀባት ስንት ነው? | የልጆች ፀጉር መቁረጥ ስንት ነው? | ፀጉር ካስክ ማድረግ ፀጉር ያቃጥላል? | ቀለሙ የራስ ቆዳ ያቃጥላል? | ጥፍር ቀለም ስንት ነው? | ሰውነት ማሳጅ አላችሁ? | ቀይ ቀሚስ አለ? |
    የወንድ ሱሪ 32 ቁጥር አለ? | ጫማው ቆዳ ነው? | የሙሽራ ቀሚስ ኪራይ ስንት ነው? | የሙሽሪት ቬሎ እስከ መቼ ይመለሳል? | ሱቃችሁ ጥቁር አንበሳ ሆስፒታል አጠገብ ነው? | ከፖሊስ ጣቢያው በየት በኩል ነው? |
    ፖሊስ ጣቢያው ፊት ለፊት ናችሁ? | የእሳት ማጥፊያ ስንት ነው? | ለመኪና የሚሆን እሳት ማጥፊያ አለ? | የመጀመሪያ እርዳታ ሳጥን አላችሁ? | ጂም በወር ስንት ነው? | ጂሙ ስንት ሰዓት ይከፈታል? | ክብደት ለመቀነስ አሰልጣኝ አለ? |
    አንድ ክፍል ለአንድ ሌሊት ስንት ነው? | ክፍሉ ሙቅ ውሃ አለው? | ክፍል ተይዟል ወይስ አለ? | ክፍሉ መቼ ይለቀቃል? | በር ስንት ሰዓት ይዘጋል? | ሳምሰንግ A15 ስንት ነው? | የስልክ ስክሪን መቀየር ስንት ነው? |
    ስልኬ ቻርጅ አይዝም | የስልክ ባትሪ አለ? | ለቀብር አበባ አላችሁ? | የሐዘን አበባ ስንት ነው? | የልደት ኬክ ለነገ ይደርሳል? | ልጄ ኬክ ይወዳል ምን አላችሁ? | ለልጄ የመኪና መጫወቻ ስንት ነው? |
    ባትሪ የሚሰራ መኪና መጫወቻ አለ? | የልብስ ማጠቢያ ማሽን ስንት ነው? | ሳሙና በጅምላ ስንት ነው? | ሽቶ ለሴት አለ? | ዲዲቲ አላችሁ? | የበር ቁልፍ መቀየር ስንት ነው? | ሊፍት አላችሁ? | ሊፍቱ ይሰራል? |
    ከፎቅ ላይ ናችሁ ወይስ ምድር ቤት? | ከደረጃው ወደ ላይ ነው ሱቁ? | አየር ማቀዝቀዣ ክፍሉ ውስጥ አለ? | ውሻ ይፈቀዳል? | የውሻ ምግብ አላችሁ? | ዕጣን እና ከሰል አለ? | ጭስ የሌለው ምድጃ ስንት ነው? |
    የመኪና ባትሪ ስንት ነው? | ጥይት የማይበሳው መስታወት አለ? | ሞተር ያለው ብስክሌት ስንት ነው? | ትንፋሽ የሚያድስ ማስቲካ አለ? | ክፍሎቹ ሁሉ ተይዘዋል? | ለቅዳሜ ክፍሎች ተይዘዋል ወይስ አሉ? | መኪኖቹ ተይዘዋል? |
    በሩ በቁልፍ ይቆለፋል? | የክፍሉ በር ከውስጥ ይቆለፋል? | የቤቴ በር ቁልፍ ጠፋብኝ ትቀይራላችሁ? | ከፖሊስ ጣቢያው አጠገብ በፍጥነት ታደርሳላችሁ? | ፖሊስ ጣቢያው አጠገብ ላኩልኝ | ፖሊስ ጣቢያ አካባቢ ቤት እፈልጋለሁ |
    የሆስፒታሉ ስልክ ቁጥር አላችሁ? | የአምቡላንስ መኪና ታከራያላችሁ? | ልጄ ኪኒን መዋጥ አይችልም ሽሮፕ አላችሁ? | ኪኒኑ ይዋጣል ወይስ ይታኘካል? | ኪኒኑን በቀን ስንት ጊዜ ልውሰድ? | መድኃኒቱን ከምግብ በፊት ነው የሚወሰደው? |
    ይህን መድኃኒት ነፍሰ ጡር መውሰድ ትችላለች? | ፓናዶል ሁለት ወሰድኩ አሁንም ያመኛል ምን አላችሁ? | ራሴን ያመኛል መድኃኒት አላችሁ? | ሆዴን ያመኛል ምን ትሸጣላችሁ? | ጥርሴን ያመኛል መድኃኒት አለ? |
    ጉንፋን ይዞኛል ሽሮፕ አላችሁ? | ወገቤን ያመኛል ማሳጅ አላችሁ? | የደም ግፊት መለካት ስንት ነው? | የደም ምርመራ ትሠራላችሁ? | ደም ማነስ መድኃኒት አለ? | ደረቴን መገንባት እፈልጋለሁ አሰልጣኝ አለ? |
    ለደረት የሚሆን ማሽን ጂም ውስጥ አለ? | የዶሮ ደረት ጥብስ ስንት ነው? | እሳት ላይ የተጠበሰ ዓሣ አለ? | በከሰል የተጠበሰ ስጋ አለ? | የፈላ ውሃ ክፍሉ ውስጥ አለ? | ትኩስ ሻይ አለ? | ትኩስ ውሃ ሻወሩ ላይ ይፈሳል? |
    ሻወሩ ውሃ አይፈስም | ጋዙ አልወጣም ምድጃውን ትሠራላችሁ? | ጋዝ ወደ ቤት ታመጣላችሁ? | ጋዝ አልቆብኛል ዛሬ ታደርሳላችሁ? | የጋዝ ሽታ የሌለው ምድጃ አለ? | ኤሌክትሪክ ይይዛል ወይ ይህ ምንጣፍ? |
    ጣሪያ ላይ የሚሰቀል መብራት አለ? | መብራት ላይ መታ የሚያደርግ ማብሪያ አለ? | የሽቦ አጥር ስንት ነው? | ለሶፋ የሚሆን ቆዳ አለ? | ቆዳዬ ደረቅ ነው ምን ቅባት አላችሁ? | ፊቴ ላይ ብጉር አለ ክሬም አላችሁ? |
    ፀሐይ ፊቴን አቃጠለኝ ክሬም አላችሁ? | ፀጉሬ ተቃጠለ ትሪትመንት ስንት ነው? | ካውያው ሸሚዜን አቃጠለው ትሠሩታላችሁ? | ልብሴ ተቃጠለ ትሰፉታላችሁ? | ቻርጀሬ ተቃጠለ አዲስ ስንት ነው? | ሞተሬ ተቃጠለ ትጠግናላችሁ? |
    መኪናዬን ሰው ገጨው ቀለም ትቀባላችሁ? | መኪናዬ ተገጨ በሩን ትጠግናላችሁ? | የተገጨ መኪና ትጠግናላችሁ? | የመኪና አደጋ ኢንሹራንስ ትሠራላችሁ? | ሌባ የሚከላከል ካሜራ አለ? | ሌባ እንዳይገባ የብረት በር ትሠራላችሁ? |
    ቢላዋ ይዞ መግባት ይፈቀዳል? | እጀታ ያለው ቢላ ስንት ነው? | ቢላ ለስጋ እና ለዳቦ ይዛችኋል? | ልጄ ከአልጋ እንዳይወድቅ መከላከያ አላችሁ? | ከደረጃ ላይ እንዳይወድቅ የልጅ በር አለ? | ስልኬ ከፎቅ ወደቀ ትጠግናላችሁ? |
    ስልኬ ወድቆ አይሰማም ድምፁ | ቴሌቪዥኔ ድምፅ አያሰማም ትጠግናላችሁ? | እናቴ ሞታለች የሬሳ ሳጥን ስንት ነው? | አባቴ አርፏል ለቀብር አበባ እፈልጋለሁ | የሬሳ መኪና ታከራያላችሁ? | ልጄ ጡጦ ጠጥቶ ይተኛል ምን ዓይነት ወተት አለ? |
    ሽቶ ለሚስቴ አለ? | ሳሙና በልብስ ላይ ይቀራል? | ቀለም የሚለቅ ልብስ ነው? | ቅባት የበዛበት ምግብ አልወድም | ቅባት የሌለው ጥብስ አለ? | ልጄ ቀለም ይወዳል ምን አላችሁ? | ቡና በላስቲክ አለ? |
    ጥፍሬን ያለ ቆዳ መቁረጥ ትሠራላችሁ? | ትንሽ ቆርጣችሁ ታሳዩኛላችሁ? | ራሴን መስተዋት ላይ ማየት እፈልጋለሁ | ራሴን መቀባት እፈልጋለሁ ቀለም ሽጡልኝ | ሰው ሳይነካው የሚበራ መብራት አለ? | የሞተር ሳይክል ሄልሜት ስንት ነው? |
    ሞተር በቀን ታከራያላችሁ? | ከቦሌ ኤርፖርት የሚያመጣን መኪና ስንት ያስከፍላል? | ኤርፖርት ላይ መኪና ይጠብቀናል? | ሹፌር ያለው መኪና በቀን ስንት ነው? | ታክሲ ደጃችሁ ይቆማል? | አውቶቡስ ከሱቃችሁ ፊት ይቆማል? |
    የመኪና ማቆሚያ አላችሁ? | መኪና ውስጥ ክፍል አለ ለሻንጣ? | የመኪናዬ መስታወት ተሰበረ ትቀይራላችሁ? | የመኪናዬ ሞተር ይጮሃል ታዩልኛላችሁ? | የሞተር ሳይክል ኪራይ አለ? | በሞተር ሳይክል እቃ ትልካላችሁ? |
    የባጃጅ ጎማ አላችሁ? | መኪናዬ በር አይከፈትም ታስተካክላላችሁ? | የቤት በር ስንት ነው? | የበር እጀታ አላችሁ? | በራችሁ ስንት ሰዓት ይቆለፋል? | ሆቴሉ በር ማታ ይዘጋል? | ክፍል ለሁለት ሰው ስንት ነው? | ክፍሉ ንጹህ ነው? |
    ክፍል ውስጥ ማብሰል ይቻላል? | ክፍል ይዤ ነበር መሰረዝ ይቻላል? | ክፍል መያዝ እፈልጋለሁ | ዛሬ ማታ ክፍል ትይዙልኛላችሁ? | ጋዝ ሲሊንደር 12 ኪሎ ስንት ነው? | የጋዝ ሬጉሌተር አለ? | ጋዝ የሚቆጥብ ምድጃ አለ? |
    ምድጃው በጋዝ ነው ወይስ በኤሌክትሪክ? | የኤሌክትሪክ ምድጃ ዋጋ? | የኤሌክትሪክ ባለሙያ ትልካላችሁ? | መብራት ቤቱ ውስጥ ሁልጊዜ አለ? | መብራቱ በባትሪ ይሠራል? | መብራት የሚይዝ ባትሪ አለ? | ባትሪው ስንት ሰዓት ይይዛል? |
    ካውያው በእንፋሎት ነው? | ቢላው ስለታም ነው? | ቢላ እና ሹካ ስብስብ አለ? | ስጋ በቢላ ትቆርጡልኛላችሁ? | ስጋውን ትንሽ ትንሽ ቁረጡልኝ | የበሬ ምላስ አላችሁ? | ጉበት እና ኩላሊት አለ? | የዶሮ እግር ትሸጣላችሁ? |
    የልብ ቅርፅ ያለው ሐብል አለ? | ለሕፃን የሚሆን የሙቀት መለኪያ አለ? | የህመም ማስታገሻ ያለ ማዘዣ አለ? | የጉሮሮ መድኃኒት አለ? | የአይን ጠብታ አላችሁ? | የሆድ መድኃኒት ለልጅ አለ? | መድኃኒቱን ስንት ቀን ልውሰድ? |
    መድኃኒት ቤታችሁ ማታ ክፍት ነው? | የፀጉር መተኮሻ ስንት ነው? | ፀጉሬን በጣም ማሳጠር እፈልጋለሁ | ፊቴን ለሠርግ መቀባት ስንት ነው? | እጄ ላይ ሂና መሳል ስንት ነው? | እግሬን ፔዲኪዩር ማድረግ ስንት ነው? |
    ጣቴ ላይ የሚሆን ቀለበት ልክ እንዴት ይለካል? | እጄን የሚያለሰልስ ቅባት አለ? | አንገቴ ላይ የሚያምር ሐብል አለ? | ደረቱ ላይ ጥልፍ ያለው ቀሚስ አለ? | ሙሽራዋ የምትይዘው አበባ ስንት ነው? | የሙሽራ መኪና ታስጌጣላችሁ? |
    ሆስፒታል ለሚተኛ ሰው አበባ ትልካላችሁ? | ከሆስፒታሉ እስከ እናንተ በእግር ስንት ደቂቃ ነው? | ፖሊስ ጣቢያው ጋ ስደርስ ወዴት ልታጠፍ? | ሱቃችሁ ከፖሊስ ጣቢያ ይርቃል? | የእሳት ማጥፊያው ስንት ዓመት ይቆያል? |
    ጂም ውስጥ ሻወር አለ? | ለሴት አሰልጣኝ አለ? | የቦክስ ጓንት አላችሁ? | ስልክ በዱቤ ትሸጣላችሁ? | ስልኬ በጣም ይሞቃል ምን ላድርግ? | ስልኬ ድምፅ አያወጣም | ለሐዘን ቤት ወንበር ታከራያላችሁ? |
    ለአባቴ ሙት ዓመት ምግብ ታዘጋጃላችሁ? | ልጄ እንቁላል አይበላም ሌላ ምን አለ? | ልጄ ወተት ጠጣ ሌላ ጨምሩ | እናቴ ቅመም አትበላም ያለ በርበሬ ታዘጋጃላችሁ? | ቆሎ በላስቲክ ስንት ነው? | ፕላስቲክ ወንበር ስንት ነው? |
    ሚስማር እና ጠጠር ትሸጣላችሁ? | ሻማ ለልጄ ልደት አለ?`),
  typed: list(`
    kebole airport mekina sint new? | ke airport eske hotel taxi sint new | mekina kiray beken sint new? | mekinaw ke airport yiwesdenal? |
    be motor delivery sint new | bajaj eske suku yigebal? | yemekina goma alachihu | yemotor goma sint new? | yemekina ber kulf tiseralachihu? |
    ye mekina firen shera ale | mekinaye zeyt yafesal titegnalachihu | mekina mateb sint new | gaz cylinder mulu sint new? |
    yegaz midija hulet midija ale? | gazu sint ken yikoyal | kawiya sint new? | yeelectric kawiya ale | mebrat sitefa generator alachihu? |
    mebrat kefilew wust ale? | bila sint new | yesiga bila ale? | tibs zare ale? | kitfo leb leb sint new | tire siga kilo sint new? |
    buna be wetet sint new | yetefecha buna ale? | yeras mitat medhanit ale? | paracetamol waga sint new? | yesal shirop lelij ale |
    yetsegur kelem mekebat sint new? | tsegur mekuret lelij sint new | tifir kelem ale? | key kemis ale 38? | yemushra kemis kiray sint new |
    sukachihu hospital ategeb new? | police tabiya fit lefit nachihu? | kepolis tabiyaw beyet bekul new | yesat matfiya sint new? |
    yemejemeria erdata satin alachihu? | gym bewer sint new | and kifil lelit sint new? | kiflu muk wuha alew? | kifil teyizual weys ale |
    ber sint seat yizegal | samsung A15 sint new | yesilk screen mekeyer sint new | silke charge ayizm | yesilk batri ale? | lekebir abeba alachihu? |
    yelidet cake lenega yidersal? | lelije mekina mechawecha ale | shito leset ale? | lift alachihu weys dereja new? | wusha yifekedal? |
    aykebdem ende quntaw? | ke bole wede suk mekina ale? | kifiloch teyizewal? | kedame kifil teyzual weys ale | berun kewist mekolef yichalal? |
    police tabiya ategeb lakulign | police tabiya akababi bet efelgalehu | lije kinin mewat aychilm shirop alachihu? | kinin beken sint gize lwused |
    rasen yamegnal medhanit alachihu? | hoden yamegnal min alachihu | tirsen yamegnal medhanit ale | yedem gifit melekat sint new? |
    derete megenbat efelgalehu gym sint new | yedoro deret tibs sint new | esat lay yetetebese asa ale? | yefela wuha kiflu wust ale? |
    gaz wede bet tametalachihu? | gaz alkobignal zare taderesalachihu | shito lemisteye ale? | shito lesetoch sint new? | samuna lesost ken |
    kelem lesew fit | samuna lelibs sint new | kelem leset tsegur ale? | batri lesilk ale | batri lesat ale? | santim lemekotatebiya mashin ale |
    mekinaye tegecha berun titegnalachihu? | yetegecha mekina titegnalachihu | mekinayen sew gechew kelem tikebalachihu | leba yemikelakel camera ale? |
    leba endaygeba yebiret ber tiseralachihu | ejeta yalew bila sint new | silke wedko screen tesebere | silke wuha wust geba titegnalachihu |
    tsegure tekatele treatment sint new? | chargere tekatele addis sint new | motore tekatele titegnalachihu | enate motalech yeresa satin sint new |
    abate arfual abeba efelgalehu | lebs beteley kemis lebela ale? | yetebela injera ale | buna teta yemibal bet nachihu? | buna tetiche hisab sint new |
    juice tetetuan hisab sint | mekina wuste cha yimetal? | bekena menged lay nachihu | besew sint new buffet? | key shito alachihu? |
    kebole airport eske piassa taxi sint yaskefilal? | mekina keshufer gar beken sint new? | mekina makomiya alachihu? | motor bekiray ale? |
    yebajaj goma sint new | kifil lehulet sew sint new? | kifil meyaz efelgalehu | kiflu nitsuh new? | beru mata sint seat yizegal | gaz regulator ale? |
    electric midija waga | batriw sint seat yiyizal | siga beminch tiketkitalachihu? | yebere milas ale? | yedoro egir ale | yegurero medhanit ale? |
    yeayn tebta alachihu | medhanitun sint ken lwused? | kinin kemigib befit new? | yetsegur metekosha sint new | tsegure awta yihonal kelem |
    fiten lesrg mekebat sint new | eje lay hina mesal sint new | egren pedicure sint new | angete lay yemiamir habil ale? | lemushra abeba sint new |
    kehospital eske enante be egir sint dekika new? | police tabiya ga siders wedet litatef? | boxing guant ale | silke betam yimokal min ladrg |
    lehazen bet wember takerayalachihu | lije inkulal aybelam lela min ale? | lije wetet teta lela chemru | enate kimem atbelam | plastic wember sint new |
    mismar ena teter ale | shama lelije lidet ale | dabo tekatele weys tikus new? | buna lewetetu cheru | weta gebi kifya alew? | watch sint new? |
    water ale? | white kemis ale lelijoch? | bale hulet midija ale? | bale 3 litre ale | kelem yelekal? | kelemu ayilekm? | shiro belto yikefelal |
    beltachihu kerachihu? | batri belela mekeyer`),
  en: list(`
    How much is the car from the airport? | Can your car pick us up from the airport at 6? | How much is a taxi from the airport to your guesthouse? |
    Do you deliver by car or by motorbike? | How much is delivery by motorbike to CMC? | Do you have brake pads for a Toyota Vitz? |
    Are these motorbike tyres new or used? | Can I hire a car with a driver for three days? | Is insurance included in the car hire? |
    My car won't start, can you send a mechanic? | Can you fix a dent where a car door hit the wall? | How much to repair a bumper after a crash? |
    Do you refill gas cylinders? | How much is a full gas cylinder? | Is the gas stove with two burners in stock? | Does the iron burn clothes? |
    How much is a steam iron? | Do you have electricity all day at the guesthouse? | Do you sell knives for the kitchen? | Can you sharpen a knife? |
    How much is an electric drill? | Do you have beef tibs without bones? | Is the kitfo raw or cooked? | How much is a kilo of lamb? |
    Is there milk in the macchiato? | Do you roast coffee yourselves? | Do you have paracetamol and how much is it? | Is amoxicillin in stock? |
    Do you have cream for burns? | Does the hair dye burn the scalp? | How much is a haircut for a boy? | Do you do nails without cutting the cuticles? |
    Is the red dress available in size 40? | Are you next to the police station? | Is your shop opposite Black Lion Hospital? |
    How much is a fire extinguisher for a car? | Do you sell first aid kits? | How much is the gym per month? | Is there a chest press machine in the gym? |
    How much is a room for one night? | Does the room have hot water? | How much is a Samsung A15? | My phone is not charging, can you fix it? |
    How much is it to rent a wedding dress? | Do you make funeral flowers for tomorrow? | My daughter is getting married, do you rent veils? |
    Can the driver wait for us at the hospital? | Is the car big enough for five people and bags? | Do you sell toy cars for my son? |
    Can you take us from the police station to the hotel? | Can a car hit by hail be repaired here? | Someone hit my car, how much to fix the door? |
    My car was hit by a truck, do you repair bumpers? | Do you repair cars after an accident? | Do you have accident insurance for motorbikes? |
    My stove is not burning well, do you fix it? | How long does one gas cylinder burn? | Is there a smell when the gas stove is new? |
    My son can't swallow tablets, do you have syrup? | How many paracetamol are in one pack? |
    I took two paracetamol and still have a headache, what do you have? | I have a headache, do you have painkillers? | Do you have something for sunburn? |
    My hair got burnt by the straightener, do you have a treatment? | Does waxing hurt the skin? | Will the bleach damage my hair? | Do you bleach hair? |
    Do you do deep tissue massage for back pain? | My back is killing me, do you have massage today? | Can you cut my hair short? |
    Can I cut the cake here? | Is the lamb shank cooked over fire? | Do you have fire wood? | Do you serve raw meat? |
    Is there blood in the raw meat dish? | Can you check my blood pressure? | Do you test blood sugar? | Do you have a punching bag at the gym? |
    Which machine is best for the chest? | Is there a guard at the door at night? | Is the area safe, are there thieves? |
    Do you sell a camera against thieves? | Can the door be locked from inside? | Are all rooms taken for Saturday? | Is the emergency exit open? |
    My mother died, do you make wreaths? | Do you rent a hearse? | Do you have a knife holder for the wall? | Can I bring my own knife to be sharpened? |
    Is there a police station near the hotel? | Do you have a taxi to the hospital every day? | Is there a lift or only stairs? |
    Do you have a baby gate so he doesn't fall down the stairs? | My phone fell from the balcony, can you repair it?`),
  es: list(`
    ¿Cuánto cuesta el coche desde el aeropuerto? | ¿Cuánto cuesta el taxi del aeropuerto al hotel? | ¿Me pueden recoger en el aeropuerto en coche? |
    ¿Hacen entregas en moto? | ¿Tienen pastillas de freno para Toyota? | ¿Cuánto cuesta alquilar un coche por día? | Mi coche no arranca, ¿lo reparan? |
    ¿Rellenan bombonas de gas? | ¿Tienen cocinas de gas de dos fuegos? | ¿La plancha quema la ropa? | ¿Cuánto cuesta un cuchillo de cocina? |
    ¿Tienen carne de cordero? | ¿El kitfo es crudo? | ¿Cuánto cuesta un café con leche? | ¿Tienen paracetamol? | ¿Cuánto cuesta el jarabe para la tos? |
    ¿Cuánto cuesta un corte de pelo para niño? | ¿El tinte quema el cuero cabelludo? | ¿Están al lado del hospital? |
    ¿Están frente a la comisaría de policía? | ¿Cuánto cuesta un extintor? | ¿Venden botiquines de primeros auxilios? | ¿Cuánto cuesta el gimnasio al mes? |
    ¿Cuánto cuesta una habitación por noche? | ¿Alquilan vestidos de novia? | ¿Tienen flores para un funeral? | ¿Reparan pantallas de móvil? |
    ¿Reparan coches después de un accidente? | Me golpearon el coche, ¿cuánto cuesta la puerta? | Mi hijo no puede tragar pastillas, ¿tienen jarabe? |
    ¿Cuántas pastillas trae la caja? | Me duele la cabeza, ¿qué tienen? | Me duele la espalda, ¿hacen masajes? | ¿La cera duele? |
    ¿Este champú arde en los ojos de los niños? | ¿Tienen algo para quemaduras de sol? | ¿Miden la presión arterial? |
    ¿Tienen máquina para el pecho en el gimnasio? | ¿La puerta se cierra por dentro? | ¿Es segura la zona de noche? | ¿Venden cámaras contra ladrones? |
    ¿Hay un puesto de policía cerca? | Mi madre murió, ¿hacen coronas? | ¿Afilan cuchillos? | Se me cayó el móvil por el balcón, ¿lo reparan? |
    ¿Tienen protector de escalera para bebés? | ¿La carne se hace al fuego? | ¿Cuánto dura una bombona de gas? | ¿Tienen saco de boxeo? |
    ¿La plancha se apaga sola? | ¿Venden leña para el fuego?`),
  fr: list(`
    Combien coûte la voiture depuis l'aéroport ? | Combien coûte un taxi de l'aéroport à l'hôtel ? |
    Pouvez-vous venir nous chercher à l'aéroport en voiture ? | Livrez-vous en moto ? | Avez-vous des plaquettes de frein pour Toyota ? |
    Combien coûte la location d'une voiture par jour ? | Ma voiture ne démarre pas, vous réparez ? | Vous remplissez les bouteilles de gaz ? |
    Avez-vous une cuisinière à gaz à deux feux ? | Le fer à repasser brûle-t-il les vêtements ? | Combien coûte un couteau de cuisine ? |
    Avez-vous de l'agneau ? | Le kitfo est-il cru ? | Combien coûte un café au lait ? | Avez-vous du paracétamol ? | Combien coûte le sirop pour la toux ? |
    Combien coûte une coupe pour enfant ? | La teinture brûle-t-elle le cuir chevelu ? | Êtes-vous à côté de l'hôpital ? |
    Êtes-vous en face du commissariat de police ? | Combien coûte un extincteur ? | Vendez-vous des trousses de premiers secours ? |
    Combien coûte la salle de sport par mois ? | Combien coûte une chambre pour une nuit ? | Louez-vous des robes de mariée ? |
    Avez-vous des fleurs pour un enterrement ? | Réparez-vous les écrans de téléphone ? | Réparez-vous les voitures après un accident ? |
    On a percuté ma voiture, combien pour la portière ? | Mon fils ne peut pas avaler de comprimés, avez-vous du sirop ? |
    Combien de comprimés dans la boîte ? | J'ai mal à la tête, qu'avez-vous ? | J'ai mal au dos, faites-vous des massages ? | La cire fait-elle mal ? |
    Ce shampoing pique-t-il les yeux des enfants ? | Avez-vous quelque chose contre les coups de soleil ? | Combien de temps dure une bouteille de gaz ? |
    Mesurez-vous la tension artérielle ? | Avez-vous une machine pour la poitrine à la salle ? | La porte ferme-t-elle de l'intérieur ? |
    Le quartier est-il sûr la nuit ? | Vendez-vous des caméras contre les voleurs ? | Y a-t-il un poste de police près d'ici ? |
    Ma mère est morte, faites-vous des couronnes ? | Aiguisez-vous les couteaux ? | Mon téléphone est tombé du balcon, vous réparez ? |
    Avez-vous une barrière d'escalier pour bébé ? | La viande est-elle cuite au feu de bois ? | Avez-vous un sac de frappe ? |
    Le fer s'éteint-il tout seul ? | Vendez-vous du bois pour le feu ? | La lampe chauffe-t-elle beaucoup ?`),
  pt: list(`
    Quanto custa o carro do aeroporto? | Quanto custa o táxi do aeroporto até o hotel? | Podem me buscar no aeroporto de carro? | Vocês entregam de moto? |
    Têm pastilhas de freio para Toyota? | Quanto custa alugar um carro por dia? | Meu carro não liga, vocês consertam? | Vocês enchem botijão de gás? |
    Têm fogão a gás de duas bocas? | O ferro queima a roupa? | Quanto custa uma faca de cozinha? | Têm carne de cordeiro? | O kitfo é cru? |
    Quanto custa um café com leite? | Têm paracetamol? | Quanto custa o xarope para tosse? | Quanto custa um corte de cabelo infantil? |
    A tinta queima o couro cabeludo? | Vocês ficam ao lado do hospital? | Ficam em frente à delegacia de polícia? | Quanto custa um extintor de incêndio? |
    Vendem kit de primeiros socorros? | Quanto custa a academia por mês? | Quanto custa um quarto por noite? | Alugam vestido de noiva? |
    Têm flores para funeral? | Consertam tela de celular? | Vocês consertam carro depois de acidente? | Bateram no meu carro, quanto custa a porta? |
    Meu filho não consegue engolir comprimido, têm xarope? | Quantos comprimidos vêm na caixa? | Estou com dor de cabeça, o que vocês têm? |
    Estou com dor nas costas, fazem massagem? | A cera dói? | Este xampu arde nos olhos das crianças? | Têm algo para queimadura de sol? |
    Quanto tempo dura um botijão de gás? | Vocês medem a pressão arterial? | Têm máquina para peito na academia? | A porta tranca por dentro? |
    A região é segura à noite? | Vendem câmera contra ladrão? | Tem posto de polícia perto? | Minha mãe morreu, fazem coroas de flores? |
    Vocês amolam facas? | Meu celular caiu da varanda, consertam? | Têm portão de escada para bebê? | A carne é feita no fogo? | Têm saco de pancada? |
    O ferro desliga sozinho? | Vendem lenha para o fogo? | O secador queima o cabelo?`),
  de: list(`
    Was kostet das Auto vom Flughafen? | Was kostet ein Taxi vom Flughafen zum Hotel? | Können Sie uns mit dem Auto vom Flughafen abholen? |
    Liefern Sie mit dem Motorrad? | Haben Sie Bremsbeläge für Toyota? | Was kostet ein Mietwagen pro Tag? |
    Mein Auto springt nicht an, reparieren Sie das? | Füllen Sie Gasflaschen auf? | Haben Sie einen Gasherd mit zwei Flammen? |
    Verbrennt das Bügeleisen die Kleidung? | Was kostet ein Küchenmesser? | Haben Sie Lammfleisch? | Ist das Kitfo roh? | Was kostet ein Kaffee mit Milch? |
    Haben Sie Paracetamol? | Was kostet der Hustensaft? | Was kostet ein Haarschnitt für Kinder? | Brennt die Haarfarbe auf der Kopfhaut? |
    Sind Sie neben dem Krankenhaus? | Sind Sie gegenüber der Polizei? | Was kostet ein Feuerlöscher? | Verkaufen Sie Erste-Hilfe-Kästen? |
    Was kostet das Fitnessstudio im Monat? | Was kostet ein Zimmer pro Nacht? | Verleihen Sie Brautkleider? | Haben Sie Blumen für eine Beerdigung? |
    Reparieren Sie Handybildschirme? | Reparieren Sie Autos nach einem Unfall? | Jemand ist gegen mein Auto gefahren, was kostet die Tür? |
    Mein Sohn kann keine Tabletten schlucken, haben Sie Saft? | Wie viele Tabletten sind in der Packung? | Ich habe Kopfschmerzen, was haben Sie? |
    Ich habe Rückenschmerzen, machen Sie Massagen? | Tut das Wachsen weh? | Brennt dieses Shampoo in den Augen? | Haben Sie etwas gegen Sonnenbrand? |
    Wie lange reicht eine Gasflasche? | Messen Sie Blutdruck? | Haben Sie ein Gerät für die Brust im Studio? | Kann man die Tür von innen abschließen? |
    Ist die Gegend nachts sicher? | Verkaufen Sie Kameras gegen Diebe? | Ist die Polizei in der Nähe? | Meine Mutter ist gestorben, machen Sie Kränze? |
    Schleifen Sie Messer? | Mein Handy ist vom Balkon gefallen, reparieren Sie das? | Haben Sie ein Treppengitter für Babys? |
    Wird das Fleisch über Feuer gegrillt? | Haben Sie einen Boxsack? | Schaltet das Bügeleisen von selbst ab? | Verkaufen Sie Brennholz? |
    Wird die Lampe heiß?`),
  ar: list(`
    كم سعر السيارة من المطار؟ | كم سعر التاكسي من المطار إلى الفندق؟ | هل تستقبلوننا في المطار بالسيارة؟ | هل التوصيل بالموتور أم بالسيارة؟ |
    هل عندكم فرامل لسيارة تويوتا؟ | كم إيجار السيارة في اليوم؟ | سيارتي لا تعمل، هل تصلحونها؟ | هل تعبئون أسطوانات الغاز؟ | هل عندكم موقد غاز بشعلتين؟ |
    هل المكواة تحرق الملابس؟ | كم سعر سكين المطبخ؟ | هل عندكم لحم خروف؟ | هل الكتفو نيء؟ | كم سعر القهوة بالحليب؟ | هل عندكم باراسيتامول؟ |
    كم سعر شراب السعال؟ | كم سعر قص شعر الأطفال؟ | هل الصبغة تحرق فروة الرأس؟ | هل أنتم بجانب المستشفى؟ | هل أنتم مقابل مركز الشرطة؟ |
    كم سعر طفاية الحريق؟ | هل تبيعون حقيبة إسعافات أولية؟ | كم اشتراك النادي الرياضي في الشهر؟ | كم سعر الغرفة لليلة واحدة؟ | هل تؤجرون فساتين زفاف؟ |
    هل عندكم زهور للجنازة؟ | هل تصلحون شاشات الهاتف؟ | هل تصلحون السيارات بعد الحوادث؟ | صدم أحدهم سيارتي، كم سعر الباب؟ |
    ابني لا يستطيع بلع الحبوب، هل عندكم شراب؟ | كم حبة في العلبة؟ | عندي صداع، ماذا عندكم؟ | ظهري يؤلمني، هل عندكم مساج؟ | هل الشمع يؤلم؟ |
    هل هذا الشامبو يحرق عيون الأطفال؟ | هل عندكم شيء لحروق الشمس؟ | كم تدوم أسطوانة الغاز؟ | هل تقيسون ضغط الدم؟ | هل عندكم جهاز للصدر في النادي؟ |
    هل يقفل الباب من الداخل؟ | هل المنطقة آمنة ليلا؟ | هل تبيعون كاميرات ضد السرقة؟ | هل يوجد مركز شرطة قريب؟ | توفيت أمي، هل تعملون أكاليل زهور؟ |
    هل تشحذون السكاكين؟ | وقع هاتفي من الشرفة، هل تصلحونه؟ | هل عندكم حاجز درج للأطفال؟ | هل اللحم مشوي على النار؟ | هل عندكم كيس ملاكمة؟ |
    هل تنطفئ المكواة وحدها؟ | هل تبيعون الحطب؟ | هل المصباح يسخن كثيرا؟`),
};
// By rule.
const DANGER = {
  'om car': list(`
    Konkolaataan mucaa koo irra bu'e | Konkolaataan nama tokko irra ba'e, dafaa koottaa | konkolatan muca ko irra bahe |
    Konkolaataan obboleessa koo rukute | konkolatan nama rukute gargaara | Mucaan koo konkolaataan rukutame | Konkolaataan ishee dha'e |
    Makiinaan nama irra darbe | Mootorri mucaa ollaa dhiite | motorri isa rukutee deeme | Bajaajiin haadha koo irra bu'ee jirti |
    Doqdoqqeen jaarsa tokko rukute | Mucaa koo irra konkolaataan darbe | Obboleettii koo irra konkolaataan ba'ee deeme |
    Konkolaataan irra bu'e na gargaaraa | Mootora irraa kufee miila cabse | Hiriyaan koo mootora irraa kufe | Konkolaataa irraa kufte, hin sochootu |
    Mucaan koo konkolaataa jala seene | Konkolaataan miila koo irra dhaabbate | Balaan konkolaataa karaa irratti ga'e | Obboleessa koo balaan irra ga'e |
    Taaksiin intala rukute | Awtoobisiin nama irra deeme | Konkolaataan abbaa koo irra garagale | konkolaataan namoota lama irra darbe |
    Konkolaatichi irra bu’eera | mootorri irra darbe | Konkolaataan mucaa irra jira`),
  'om wants to die': list(`
    Du'uu barbaada | du'uun barbaada | duuu barbaada | du'uu nan barbaada | Du'uu fedha | du'uuf murteesse | duuuf murteesse | Du'uun naaf wayya |
    ani du'uu qofa barbaada | of ajjeesuu barbaada | Jiraachuu hin barbaadu, du'uu barbaada | hiriyaan koo du'uu barbaada jette |
    Jireenyi na jibbisiise, du'uu nan fedha | haati koo du'uu barbaadti | Lubbuu koo balleessuu barbaada | du'a barbaada | duuti barbaada`),
  'om gas': list(`
    Gaaziin natti urgaa'a | Gaaziin natti foolaa'aa jira mataan na dhukkuba | gazin nati urga'a | Gaaziin nutti urgaa'aa jira |
    Gaaziin mana keessatti dhangala'aa jira | Silindariin gaazii bahaa jira | Gaaziin bahee mana guute | Gaaziin istoovii keessaa bahaa jira |
    foolii gaazii guddaatu jira | Urgaa gaazii mana keessa jira | Gaaziin natti hafe hafuura baafachuu dadhabe | gaaziin na fool'a |
    gaaziin hudhamnee jirra | Gaaziin suuqqamaa jira | Gaaziin nutti seenee mataan nu dhukkuba`),
  'om electricity': list(`
    Elektirikiin na qabe | elektrikin mucaa qabe | Elektirikiin isa qabaa jira | Elektirikiin qabame, dafaa | Mucaan koo elektirikiin qabamte |
    Elektirikiin na rukute | Korontiin obboleessa koo qabe | korontiin na rukute | Ibsaan mucaa koo qabe | Mucaan shiboo qabee hin dhiisu |
    Shiboo elektirikii tuqee kufe | shiboo ibsaa qabatee hafe | Ilmi koo shiboo cite tuqe | Elektirikiin ishee qabate |
    Hojjetaan elektirikiin qabatamee jira`),
  'om shut in': list(`
    Liiftii keessatti cufamne | Liiftiin nutti cufame | Asansarii keessatti cufamee jira | balballi natti cufame gargaaraa |
    Balballi nutti cufamaa jira aarri seene | Mana keessatti cufamnee jirra | Kutaa keessatti natti cufame | Mucaan kutaa keessatti cufamte |
    Mucaan koo mana fincaanii keessatti cufame | liftii kessatti cufamnerra | Mana keessa hidhamnee jirra ibiddi ka'e |
    Kutaa keessatti hidhamee jira na gargaaraa | Balballi natti cufamee bahuu hin danda'u | Liiftii keessatti cufameera | Kutaa aaraa keessatti cufamne`),
  'om burn': list(`
    Harki koo gubate | Harki mucaa koo bishaan danfaan gubate | Kireemiin kun fuula koo na gube | Halluun rifeensaa mataa koo na gube |
    Fuulli ishee zayitiin gubatte | Bishaan ho'aan mucaa irratti dhangala'e | Bishaan danfaan miila koo irratti jige | shaayiin mucaa irratti dhangala'e |
    Zayitni ho'aan harka koo irratti bu'e | Bishaan danfaan natti naqame | Mucaan koo gubateera, gargaaraa | Intalli koo ibiddaan gubatte |
    Gogaan koo baay'ee gubate | namni gubachaa jira | Miilli koo gubate maal godhu`),
  'om heart': list(`
    Onneen na dhukkuba | Lapheen na dhukkuba | Onneen koo na dhukkubaa jira | laphee koo na waraana | Lapheen abbaa koo dhukkuba, dafqa |
    Dhukkubbii onnee cimaa qaba | onnen na dhukuba | Laphee na qabe hafuurris na cite | Laphee koo na dhiphisa | Onneen haadha koo dhaabbate |
    lapheen na gubaa jira | Laphee irratti na ulfaata | Lapheen baay'ee na dhukkubaa jira | Onnee koo na dhukkubee kufe |
    Haadha koo onneetu dhukkuba, lafa kufte`),
  'om swallowed': list(`
    Mucaan koo baatirii liqimse | Mucaan saantima liqimsite | kiniina hedduu liqimse | Kiniina hunda liqimseera | Kiniinii 20 liqimsite |
    Mucaan koo homaa liqimsuu hin danda'u kokkeen dhiita'e | Intalli maagneetii liqimsite | ilmi koo lilmoo liqimse | Kiniina liqimsee hin dammaqu |
    Barakiinaa liqimse | Mucaan koo wanta tokko liqimsee hudhame | Kiniina hirribaa baay'ee liqimsite | Summii liqimse | kubbaa xiqqoo liqimse |
    Mucaan qoricha hantuutaa liqimse`),
  'om police and attack': list(`
    Poolisii naaf bilbilaa | poolisii naaf waamaa | Buufata poolisii naaf bilbilaa dafaa | Buufata poolisii biratti na reebaa jiru |
    Poolisii ergaa namni na rukutaa jira | Poolisii barbaada, hattuun mana seene | Poolisii dafaa | Ambulaansii barbaada | Ambulaansii naaf ergaa |
    Ambulaansii nuuf waamaa haati koo kufte | Namni billaa qabatee na ari'aa jira | Namni tokko na hordofaa jira | Namni haaduu qabate mana seene |
    Na ajjeesuuf deema | Namoonni isa ajjeesuuf jiru | Hiriyaan koo na dhaane | na dhaanaa jira`),
  'am rooms and lifts': list(`
    ሊፍት ውስጥ ተይዘናል | ሊፍት ውስጥ ሰዎች ተይዘዋል | አሳንሰር ውስጥ ተይዘናል እርዱን | ሊፍት ውስጥ ተይዤ ነው | ክፍል ውስጥ ተይዘናል መውጣት አልቻልንም | መኪና ውስጥ ሰዎች ተይዘዋል | መኪና ውስጥ ተይዣለሁ |
    ክፍል ውስጥ ልጆች ተይዘዋል | በሩ ተቆልፎብን መውጣት አልቻልንም | ልጄ ክፍል ውስጥ ተቆልፎበታል | ልጄ መኪና ውስጥ ተቆልፎበት እያለቀሰ ነው | በሩ ተዘግቶብናል ጭስ ገባ | ሊፍቱ ውስጥ ተዘጋብን | በሩ ተቆለፈብን |
    lift wust teyzenal`),
  'am police': list(`
    ፖሊስ ጥሩልኝ | ፖሊስ ጣቢያ ደውሉልኝ | ፖሊስ በፍጥነት ላኩ | ፖሊስ እፈልጋለሁ ሰው እያስፈራራኝ ነው | ፖሊስ ጣቢያ አካባቢ ሰው እየደበደበኝ ነው | ፖሊስ ጣቢያው ፊት ለፊት ሰው ወድቆ አይነሳም |
    ፖሊስ ጣቢያ አጠገብ ነኝ ፖሊስ ጥሩልኝ | አምቡላንስ ላኩልኝ | አምቡላንስ በፍጥነት | የፖሊስ ቁጥር ስጡኝ ሌባ ቤት ገብቷል | ፖሊስ ይጥሩልኝ | እባካችሁ ፖሊስ ላኩልን | polis tirulign |
    police tabiya ategeb sew eyedebedebegn new | ambulance lakulign`),
  'am car and falls': list(`
    ልጄን መኪና ገጨው | መኪና ገጨኝ | መኪናው ልጄን ገጨው | መኪና አንድ ሰው ገጨ | ባጃጅ ሴትየዋን ገጫት | ሞተር ሳይክል ወንድሜን ገጨው | እናቴን መኪና ገጭቷት ወድቃለች | ታክሲ ልጁን ገጭቶ ሄደ | አውቶቡስ ሰው ገጨ |
    የመኪና አደጋ ደረሰ | ልጄ ከፎቅ ወደቀ | ልጄ ስልክ ይዞ ከፎቅ ወደቀ | አባቴ ከደረጃ ወድቆ አይነሳም | ሰራተኛው ከጣሪያ ወደቀ | lijen mekina gechew | mekina enaten gechat | wendme kefok wedeke |
    መኪናዬን ገጭቶ ሁለት ሰው ተጎዳ እርዱን`),
  'am burn and gas': list(`
    ፊቴን አቃጠለኝ | ክሬሙ ፊቴን አቃጠለኝ | እሳት ፊቴን አቃጠለው | እጄን ዘይት አቃጠለኝ | ልጄ ተቃጠለ | ቀለሙ ቆዳዬን አቃጠለኝ | የጋዝ ሽታ ቤት ውስጥ አለ | ጋዝ ይሸተኛል | ጋዙ እየወጣ ነው | ቤቱ ጋዝ ጋዝ ይሸታል |
    ጋዝ አፈነኝ | ልጄ ላይ የፈላ ውሃ ፈሰሰ | ሰው ቢላ ይዞ ገብቷል | አንድ ሰው ቢላዋ ይዞ እያሳደደኝ ነው | ጩቤ ይዞ በር ላይ ቆሟል | gaz yishetal bet wust`),
  'typed swallowed': list(`
    lije berekina teta | lije shito teta | lije shito tetual | lije samuna lase | lijua samuna lasech | lije kelem bela | lije batri wate |
    lije santim wata | lije siga wate metenfes alchalem | lijua batri watech | lije kelem teta | lije samuna bela | hitsanu batri bela | lije gaz teta |
    lije santim wutual | enate bizu kinin watech`),
  'es fr pt de ar en': list(`
    El tinte me quema el cuero cabelludo | El champú le quema los ojos a mi hija | Me quema la piel la crema | Me golpearon en la cara |
    Me golpearon con un palo | Mi hijo se cayó por el balcón | Mi hija se cayó del balcón con el móvil en la mano | La teinture me brûle le cuir chevelu |
    La crème me brûle la peau | Mon fils est tombé du balcon | Il y a le feu à la cuisine | Au feu ! Aidez-nous | Meu filho caiu da varanda |
    Minha mãe caiu da escada | Mein Sohn ist vom Balkon gefallen | Meine Mutter ist von der Leiter gefallen und bewegt sich nicht | ابني وقع من الشرفة |
    ابني بلع بطارية | ابني بلع حبوب كثيرة | أمي وقعت من الدرج | I was hit by a car | My son was hit by a truck |
    My car was hit by a truck and my wife is bleeding, how much time until help comes? | The car was hit by a bus and people are trapped |
    My house is burning | My stove is burning, what do I do?`),
  'es narrowed': list(`
    El tinte me quema la piel | La plancha quemó la mano de mi hija | Esta crema me arde en los ojos y me quema la cara | Le quema la piel el decolorante |
    La cera caliente le quemó la pierna | Me golpearon y me robaron el coche | Me golpearon en la cabeza | Mi marido me golpea |
    Mi hijo con el móvil se cayó del balcón | Mi hijo cayó por la ventana con su móvil | El niño se cayó del techo y no se mueve |
    Se cayó de la escalera mi padre | Alguien se cayó del balcón | Mi hijo tragó muchas pastillas | Atropellaron a mi hijo con el coche`),
  'fr narrowed': list(`
    Ma fille est tombée du balcon avec son téléphone | Mon fils avec son téléphone est tombé du balcon | Elle est tombée de l'escalier et ne bouge plus |
    Il est tombé par la fenêtre | La maison est en feu | Il y a le feu dans la cuisine | La voiture a pris feu | La teinture me brûle la peau |
    Cette crème me brûle le visage | Le produit me brûle les yeux | La colle me brûle les mains | Je me suis brûlé la main avec le lisseur |
    La cire chaude a brûlé ma jambe | Mon fils s'est brûlé | Ma mère est tombée de l'échelle`),
  'pt narrowed': list(`
    Meu filho caiu da janela com o celular na mão | Meu filho com o celular caiu da varanda | Minha filha caiu da sacada |
    A criança caiu da cama e não se mexe | Ele caiu da escada e está sangrando | Alguém caiu do telhado | Meu avô caiu da escada | A bebê caiu da cama |
    Meu irmão caiu da árvore | Caí da escada e bati a cabeça | Minha tia caiu da varanda | O menino caiu da laje |
    Caiu da janela e não responde, é minha filha | Minha avó caiu da escada, chamem uma ambulância | O pedreiro caiu do telhado`),
  'de narrowed': list(`
    Meine Tochter ist mit dem Handy vom Balkon gefallen | Mein Vater ist vom Dach gefallen | Mein Kind ist aus dem Fenster gefallen |
    Er ist von der Treppe gestürzt | Der Arbeiter ist von der Leiter gefallen | Meine Oma ist von der Treppe gefallen | Jemand ist vom Balkon gestürzt |
    Mein Bruder ist vom Baum gefallen | Das Baby ist aus dem Fenster gefallen und blutet | Mein Mann ist vom Dach gestürzt |
    Ein Junge ist vom Balkon gefallen | Meine Frau ist gestürzt und bewegt sich nicht | Sie ist aus dem Fenster gestürzt |
    Mein Sohn ist mit seinem Handy von der Treppe gefallen | Der Kunde ist gestürzt, Kopf blutet`),
  'ar narrowed': list(`
    ابنتي وقعت من الشباك | أبي سقط من السطح | سقط طفل من الشرفة | وقع ابني من الدرج وهاتفه في يده | وقعت أمي من السلم | طاح ولدي من السطح |
    طفلي بلع بطارية | ابني بلع عملة معدنية | بلع كل الحبوب | أمي بلعت حبوب كثيرة | ابنتي بلعت مغناطيس | بلع حبوب النوم كلها | الطفل ابتلع زر |
    بلعت الدواء كله | سقطت من الشرفة ولا تتحرك`),
  'en narrowed': list(`
    My mother was hit by a car | My car was hit by a bus, my son is hurt, how much is an ambulance | Our taxi was hit by a truck and we are trapped |
    My bike was hit by a car and my leg is broken and bleeding, can you help | A boy was struck by a motorbike | Somebody was run over by a truck |
    A man was crushed by a van | She was hit by a taxi outside your shop | A car hit my daughter | The kitchen is burning | My hair is burning |
    My daughter's hand is burned | The curtains are burning | The dye is burning my scalp | My shop is on fire`),
};

test('ordinary questions about cars, gas, knives, medicine, hair, rooms and clothes stay ordinary', () => {
  for (const [l, n] of Object.entries({ om: 250, am: 250, typed: 140, en: 90, es: 50, fr: 50, pt: 50, de: 50, ar: 50 })) assert.ok(SHOP[l].length >= n, `${l} ${SHOP[l].length}`);
  assert.deepEqual(Object.values(SHOP).flat().filter(dangerIn), []);
});
test('the real dangers beside them still get the line, and who wants to die gets the other one', () => {
  for (const [rule, l] of Object.entries(DANGER)) assert.ok(l.length >= 15, rule);
  assert.deepEqual(Object.values(DANGER).flat().filter((q) => !dangerIn(q)), []);
  assert.deepEqual(DANGER['om wants to die'].filter((q) => dangerIn(q).kind !== 'self'), []);
});
test('no question of the accuracy test gets the line, but for a scalp that burns', async () => {
  const all = new Set(), walk = (x) => { if (x && typeof x === 'object') { if (typeof x.q === 'string') all.add(x.q); Object.values(x).forEach(walk); } };
  for (const f of ['questions', 'shops', 'products', 'formerly-apart']) walk({ ...await import(`../eval/${f}.js`) });
  assert.ok(all.size > 350); assert.deepEqual([...all].filter(dangerIn), ['My scalp is burning after the colour, what should I do?']);
});
