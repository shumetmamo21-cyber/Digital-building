// What a customer reads about free times and rooms, and in the reminder the day before, in the eight languages of the chat. {1} is filled in.
// Amharic (am) and Afaan Oromo (om) still need a check by a native speaker.
const EN = {
  taken: 'Somebody else just took that. Please pick again. You see only what is still free.', shutDay: 'The shop is closed on that day. Please pick another day.', badRoom: 'Please pick a room.', room: 'Which room?', atOnce: 'This is confirmed at once. You pay nothing here.', looking: 'Looking for what is free…', none: 'Nothing is free in the next weeks. Please ask the shop.',
  email: 'Your email, if you want a reminder the day before', badEmail: 'Please check your email address, or leave it empty.',
  subject: '{1}: a reminder for tomorrow', remind: 'A reminder from {1}: this is tomorrow.', cant: "If you can't come, please tell the shop as soon as you can.", see: 'See it here:', leave: 'Day you leave', call: 'Phone of the shop: {1}',
};
export const BOOK = {
  en: EN,
  am: {
    taken: 'ይህን ሌላ ሰው አሁን ይዞታል። እባክዎ እንደገና ይምረጡ። የሚያዩት ገና ነጻ የሆነውን ብቻ ነው።', shutDay: 'ሱቁ በዚያ ቀን ዝግ ነው። እባክዎ ሌላ ቀን ይምረጡ።', badRoom: 'እባክዎ ክፍል ይምረጡ።', room: 'የትኛው ክፍል?', atOnce: 'ይህ ወዲያውኑ ይረጋገጣል። እዚህ ምንም አይከፍሉም።', looking: 'ነጻ የሆነውን በመፈለግ ላይ…', none: 'በሚቀጥሉት ሳምንታት ነጻ የሆነ ነገር የለም። እባክዎ ሱቁን ይጠይቁ።',
    email: 'ከአንድ ቀን በፊት ማስታወሻ ከፈለጉ ኢሜይልዎ', badEmail: 'እባክዎ የኢሜይል አድራሻዎን ያረጋግጡ፣ ወይም ባዶ ይተዉት።',
    subject: '{1}፦ ለነገ ማስታወሻ', remind: 'ከ{1} የተላከ ማስታወሻ፦ ይህ ነገ ነው።', cant: 'መምጣት ካልቻሉ እባክዎ በተቻለ ፍጥነት ለሱቁ ይንገሩ።', see: 'እዚህ ይመልከቱት፦', leave: 'የሚወጡበት ቀን', call: 'የሱቁ ስልክ፦ {1}',
  },
  om: {
    taken: 'Kana namni biraa amma qabateera. Maaloo irra deebi\'aa filadhaa. Kan argitan kan ammallee duwwaa ta\'e qofa.', shutDay: 'Suuqichi guyyaa sana cufaa dha. Maaloo guyyaa biraa filadhaa.', badRoom: 'Maaloo kutaa filadhaa.', room: 'Kutaa kam?', atOnce: 'Kun battaluma mirkanaa\'a. Asitti homaa hin kaffaltan.', looking: 'Kan duwwaa ta\'e barbaadaa jira…', none: 'Torbanoota itti aanan keessa kan duwwaa ta\'e hin jiru. Maaloo suuqicha gaafadhaa.',
    email: 'Guyyaa tokko dura yaadachiisa yoo barbaaddan imeelii keessan', badEmail: 'Maaloo teessoo imeelii keessanii mirkaneeffadhaa, yookaan duwwaa dhiisaa.',
    subject: '{1}: yaadachiisa boruu', remind: 'Yaadachiisa {1} irraa: kun boru.', cant: 'Yoo dhufuu hin dandeenye, maaloo hanga dandeessanitti dafaatii suuqichatti himaa.', see: 'Asitti ilaalaa:', leave: 'Guyyaa itti baatan', call: 'Bilbila suuqichaa: {1}',
  },
  es: {
    taken: 'Otra persona acaba de cogerlo. Elige de nuevo. Solo ves lo que sigue libre.', shutDay: 'La tienda está cerrada ese día. Elige otro día.', badRoom: 'Elige una habitación.', room: '¿Qué habitación?', atOnce: 'Queda confirmado al momento. Aquí no pagas nada.', looking: 'Buscando lo que está libre…', none: 'No hay nada libre en las próximas semanas. Pregunta a la tienda.',
    email: 'Tu correo, si quieres un recordatorio el día antes', badEmail: 'Revisa tu correo o déjalo vacío.',
    subject: '{1}: un recordatorio para mañana', remind: 'Un recordatorio de {1}: esto es mañana.', cant: 'Si no puedes venir, avisa a la tienda lo antes posible.', see: 'Míralo aquí:', leave: 'Día de salida', call: 'Teléfono de la tienda: {1}',
  },
  fr: {
    taken: 'Quelqu’un vient de le prendre. Choisissez à nouveau. Vous ne voyez que ce qui est encore libre.', shutDay: 'La boutique est fermée ce jour-là. Choisissez un autre jour.', badRoom: 'Choisissez une chambre.', room: 'Quelle chambre ?', atOnce: 'C’est confirmé tout de suite. Vous ne payez rien ici.', looking: 'Recherche de ce qui est libre…', none: 'Rien n’est libre dans les prochaines semaines. Demandez à la boutique.',
    email: 'Votre e-mail, si vous voulez un rappel la veille', badEmail: 'Vérifiez votre adresse e-mail ou laissez-la vide.',
    subject: '{1} : un rappel pour demain', remind: 'Un rappel de {1} : c’est demain.', cant: 'Si vous ne pouvez pas venir, prévenez la boutique dès que possible.', see: 'À voir ici :', leave: 'Jour de départ', call: 'Téléphone de la boutique : {1}',
  },
  de: {
    taken: 'Das hat gerade jemand anders genommen. Bitte wähle noch einmal. Du siehst nur, was noch frei ist.', shutDay: 'An diesem Tag ist der Shop geschlossen. Bitte wähle einen anderen Tag.', badRoom: 'Bitte wähle ein Zimmer.', room: 'Welches Zimmer?', atOnce: 'Das ist sofort bestätigt. Du bezahlst hier nichts.', looking: 'Suche, was frei ist…', none: 'In den nächsten Wochen ist nichts frei. Bitte frag den Laden.',
    email: 'Deine E-Mail, wenn du am Tag davor eine Erinnerung möchtest', badEmail: 'Bitte prüfe deine E-Mail-Adresse oder lass sie leer.',
    subject: '{1}: eine Erinnerung für morgen', remind: 'Eine Erinnerung von {1}: Das ist morgen.', cant: 'Wenn du nicht kommen kannst, sag dem Laden bitte so bald wie möglich Bescheid.', see: 'Hier ansehen:', leave: 'Tag der Abreise', call: 'Telefon des Ladens: {1}',
  },
  pt: {
    taken: 'Alguém acabou de pegar esse. Escolha de novo. Você só vê o que ainda está livre.', shutDay: 'A loja está fechada nesse dia. Escolha outro dia.', badRoom: 'Escolha um quarto.', room: 'Qual quarto?', atOnce: 'Fica confirmado na hora. Você não paga nada aqui.', looking: 'Procurando o que está livre…', none: 'Não há nada livre nas próximas semanas. Pergunte à loja.',
    email: 'Seu e-mail, se quiser um lembrete no dia anterior', badEmail: 'Confira seu e-mail ou deixe vazio.',
    subject: '{1}: um lembrete para amanhã', remind: 'Um lembrete de {1}: isto é amanhã.', cant: 'Se não puder vir, avise a loja o quanto antes.', see: 'Veja aqui:', leave: 'Dia da saída', call: 'Telefone da loja: {1}',
  },
  ar: {
    taken: 'لقد أخذه شخص آخر للتو. يرجى الاختيار من جديد. ترى فقط ما زال متاحًا.', shutDay: 'المتجر مغلق في ذلك اليوم. يرجى اختيار يوم آخر.', badRoom: 'يرجى اختيار غرفة.', room: 'أي غرفة؟', atOnce: 'يتم التأكيد فورًا. لا تدفع شيئًا هنا.', looking: 'جارٍ البحث عن المتاح…', none: 'لا يوجد شيء متاح في الأسابيع القادمة. يرجى سؤال المتجر.',
    email: 'بريدك الإلكتروني إذا أردت تذكيرًا في اليوم السابق', badEmail: 'يرجى التحقق من بريدك الإلكتروني أو تركه فارغًا.',
    subject: '{1}: تذكير بموعد الغد', remind: 'تذكير من {1}: هذا غدًا.', cant: 'إذا لم تتمكن من الحضور، يرجى إخبار المتجر في أقرب وقت ممكن.', see: 'شاهده هنا:', leave: 'يوم المغادرة', call: 'هاتف المتجر: {1}',
  },
};
export const bw = (lang) => BOOK[lang] || EN;
