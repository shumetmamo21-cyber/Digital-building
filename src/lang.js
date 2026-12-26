// The chat box's own words, and a careful guess at which language a visitor writes in.
import { oneMark } from './digits.js';
// The AI writes answers in any language. These set lines exist in eight, and English covers the rest.
// Amharic (am) and Afaan Oromo (om) still need a check by a native speaker.
export const STRINGS = {
  en: {
    name: 'English', open: 'Ask a question', close: 'Close chat', placeholder: 'Type your question', send: 'Send', welcome: 'Hello. What would you like to know?',
    oops: "This didn't open. Please try again.", me: 'You', bot: 'Chat', passed: "I don't know that one, so I've passed your question to the shop.", partial: "I've passed the rest of your question to the shop.", dangerIll: "This sounds like an emergency. Please call the local emergency number now, or go to the nearest hospital. I'm only a shop's chat, so I can't help with this myself. The shop gets your message too.", danger: "Please don't stay alone with this. Call the local emergency number now, go to the nearest hospital, or talk to a person near you. Free helplines are at findahelpline.com. I'm only a shop's chat, so I can't help with this myself. The shop gets your message too.",
    contactAsk: 'Want the reply by email?', contactLabel: 'Your email address', contactSend: 'Save', contactThanks: 'Thanks. The shop can now email you the reply.', contactBad: 'Please check that email address.',
    reply: 'Reply from the shop', greeting: 'Hello. Ask me anything about the shop.', thanks: "You're welcome.",
    helpful: 'Was this right?', yes: 'Yes', no: 'No', noted: "Thanks. I've told the shop to check it.", notedYes: 'Thanks.',
    error: "That didn't go through. Please try again.", slow: 'Please wait a minute, then ask again.', long: 'Please make your question shorter.', off: 'This chat is closed right now.',
    soldOut: 'Sold out right now: {1}.',
    ai: "Automatic answers from the shop's own information. They can be wrong.", thinking: 'Looking it up',
  },
  am: {
    name: 'አማርኛ', open: 'ጥያቄ ይጠይቁ', close: 'ውይይቱን ይዝጉ', placeholder: 'ጥያቄዎን ይጻፉ', send: 'ይላኩ', welcome: 'ሰላም። ምን ማወቅ ይፈልጋሉ?',
    oops: 'አልተከፈተም። እባክዎ እንደገና ይሞክሩ።', me: 'እርስዎ', bot: 'ውይይት', passed: 'ይህን አላውቅም፤ ስለዚህ ጥያቄዎን ለሱቁ አስተላልፌያለሁ።', partial: 'የቀረውን የጥያቄዎን ክፍል ለሱቁ አስተላልፌያለሁ።', dangerIll: "ይህ ድንገተኛ አደጋ ይመስላል። እባክዎ አሁኑኑ ወደ አካባቢዎ የድንገተኛ አደጋ ቁጥር ይደውሉ፣ ወይም በአቅራቢያዎ ወዳለው ሆስፒታል ይሂዱ። እኔ የሱቅ ውይይት ብቻ ስለሆንኩ በዚህ ልረዳዎት አልችልም። መልእክትዎ ለሱቁም ይደርሳል።", danger: "እባክዎ በዚህ ጊዜ ብቻዎን አይሁኑ። አሁኑኑ ወደ አካባቢዎ የድንገተኛ አደጋ ቁጥር ይደውሉ፣ በአቅራቢያዎ ወዳለው ሆስፒታል ይሂዱ፣ ወይም በአቅራቢያዎ ያለን ሰው ያነጋግሩ። ነፃ የእርዳታ መስመሮች findahelpline.com ላይ ይገኛሉ። እኔ የሱቅ ውይይት ብቻ ስለሆንኩ በዚህ ልረዳዎት አልችልም። መልእክትዎ ለሱቁም ይደርሳል።",
    contactAsk: 'መልሱን በኢሜይል ይፈልጋሉ?', contactLabel: 'የኢሜይል አድራሻዎ', contactSend: 'ያስቀምጡ', contactThanks: 'እናመሰግናለን። ሱቁ መልሱን በኢሜይል ሊልክልዎ ይችላል።', contactBad: 'እባክዎ የኢሜይል አድራሻውን ያረጋግጡ።',
    reply: 'ከሱቁ የተሰጠ መልስ', greeting: 'ሰላም። ስለ ሱቁ ማንኛውንም ነገር ይጠይቁኝ።', thanks: 'ምንም አይደለም።',
    helpful: 'ይህ ትክክል ነበር?', yes: 'አዎ', no: 'አይ', noted: 'እናመሰግናለን። እንዲያረጋግጠው ለሱቁ ነግሬያለሁ።', notedYes: 'እናመሰግናለን።',
    error: 'አልተላከም። እባክዎ እንደገና ይሞክሩ።', slow: 'እባክዎ አንድ ደቂቃ ይጠብቁና እንደገና ይጠይቁ።', long: 'እባክዎ ጥያቄዎን ያሳጥሩ።', off: 'ይህ ውይይት አሁን ዝግ ነው።',
    soldOut: 'አሁን ያለቀ፦ {1}።',
    ai: 'መልሶቹ ከሱቁ መረጃ በራስ-ሰር የተዘጋጁ ናቸው። ሊሳሳቱ ይችላሉ።', thinking: 'በመፈለግ ላይ',
  },
  om: {
    name: 'Afaan Oromoo', open: 'Gaaffii gaafadhaa', close: 'Haasaa cufaa', placeholder: 'Gaaffii keessan barreessaa', send: 'Ergaa', welcome: 'Akkam. Maal beekuu barbaaddu?',
    oops: "Hin banamne. Maaloo irra deebi'aa yaalaa.", me: 'Isin', bot: 'Haasaa', passed: "Kana hin beeku, kanaaf gaaffii keessan suuqichaaf dabarseera.", partial: 'Kutaa gaaffii keessanii hafe suuqichaaf dabarseera.', dangerIll: "Kun balaa tasaa fakkaata. Maaloo amma gara lakkoofsa balaa tasaa naannoo keessaniitti bilbilaa, yookaan gara hospitaala isinitti dhihootti deemaa. Ani haasaa suuqii qofa, kanaaf kana irratti isin gargaaruu hin danda'u. Ergaan keessan suuqichas ni ga'a.", danger: "Maaloo yeroo kanatti kophaa keessan hin ta'inaa. Amma gara lakkoofsa balaa tasaa naannoo keessaniitti bilbilaa, gara hospitaala isinitti dhihootti deemaa, yookaan nama isinitti dhihoo jiru haasofsiisaa. Sarara gargaarsaa bilisaa findahelpline.com irratti argattu. Ani haasaa suuqii qofa, kanaaf kana irratti isin gargaaruu hin danda'u. Ergaan keessan suuqichas ni ga'a.",
    contactAsk: 'Deebii imeeliin barbaadduu?', contactLabel: 'Teessoo imeelii keessan', contactSend: "Olkaa'aa", contactThanks: "Galatoomaa. Suuqichi deebii imeeliin isiniif erguu danda'a.", contactBad: 'Maaloo teessoo imeelii mirkaneessaa.',
    reply: 'Deebii suuqichaa', greeting: "Akkam. Waa'ee suuqichaa waan barbaaddan na gaafadhaa.", thanks: 'Rakkoo hin qabu.',
    helpful: 'Kun sirriidhaa?', yes: 'Eeyyee', no: 'Lakki', noted: 'Galatoomaa. Akka mirkaneessuuf suuqichatti himeera.', notedYes: 'Galatoomaa.',
    error: "Hin ergamne. Maaloo irra deebi'aa yaalaa.", slow: "Maaloo daqiiqaa tokko eegaatii irra deebi'aa gaafadhaa.", long: 'Maaloo gaaffii keessan gabaabsaa.', off: 'Haasaan kun amma cufaadha.',
    soldOut: 'Amma kan dhumate: {1}.',
    ai: "Deebiiwwan ofumaan odeeffannoo suuqichaa irraa kennaman. Dogoggora qabaachuu danda'u.", thinking: 'Barbaadaa jira',
  },
  es: {
    name: 'Español', open: 'Haz una pregunta', close: 'Cerrar el chat', placeholder: 'Escribe tu pregunta', send: 'Enviar', welcome: 'Hola. ¿Qué te gustaría saber?',
    oops: 'No se ha abierto. Inténtalo de nuevo.', me: 'Tú', bot: 'Chat', passed: 'Eso no lo sé, así que he pasado tu pregunta a la tienda.', partial: 'He pasado el resto de tu pregunta a la tienda.', dangerIll: "Esto parece una emergencia. Llama ahora al número de emergencias de tu zona o ve al hospital más cercano. Solo soy el chat de una tienda y no puedo ayudarte con esto. La tienda también recibe tu mensaje.", danger: "No te quedes a solas con esto. Llama ahora al número de emergencias de tu zona, ve al hospital más cercano o habla con alguien cercano. Hay líneas de ayuda gratuitas en findahelpline.com. Solo soy el chat de una tienda y no puedo ayudarte con esto. La tienda también recibe tu mensaje.",
    contactAsk: '¿Quieres la respuesta por correo?', contactLabel: 'Tu correo electrónico', contactSend: 'Guardar', contactThanks: 'Gracias. La tienda ya puede enviarte la respuesta por correo.', contactBad: 'Revisa ese correo electrónico, por favor.',
    reply: 'Respuesta de la tienda', greeting: 'Hola. Pregúntame lo que quieras sobre la tienda.', thanks: 'De nada.',
    helpful: '¿Es correcto?', yes: 'Sí', no: 'No', noted: 'Gracias. He avisado a la tienda para que lo revise.', notedYes: 'Gracias.',
    error: 'No se ha enviado. Inténtalo de nuevo.', slow: 'Espera un minuto y vuelve a preguntar.', long: 'Acorta un poco tu pregunta, por favor.', off: 'Este chat está cerrado ahora.',
    soldOut: 'Agotado ahora: {1}.',
    ai: 'Respuestas automáticas con la información de la tienda. Pueden contener errores.', thinking: 'Buscando',
  },
  fr: {
    name: 'Français', open: 'Poser une question', close: 'Fermer le chat', placeholder: 'Écrivez votre question', send: 'Envoyer', welcome: 'Bonjour. Que souhaitez-vous savoir ?',
    oops: 'Cela ne s’est pas ouvert. Veuillez réessayer.', me: 'Vous', bot: 'Chat', passed: 'Je ne connais pas la réponse, alors j’ai transmis votre question à la boutique.', partial: 'J’ai transmis le reste de votre question à la boutique.', dangerIll: "Cela ressemble à une urgence. Appelez maintenant le numéro d’urgence local ou allez à l’hôpital le plus proche. Je ne suis que le chat d’une boutique et je ne peux pas vous aider pour cela. La boutique reçoit aussi votre message.", danger: "Ne restez pas seul avec cela. Appelez maintenant le numéro d’urgence local, allez à l’hôpital le plus proche ou parlez à une personne proche. Des lignes d’écoute gratuites se trouvent sur findahelpline.com. Je ne suis que le chat d’une boutique et je ne peux pas vous aider pour cela. La boutique reçoit aussi votre message.",
    contactAsk: 'Voulez-vous la réponse par e-mail ?', contactLabel: 'Votre adresse e-mail', contactSend: 'Enregistrer', contactThanks: 'Merci. La boutique peut maintenant vous répondre par e-mail.', contactBad: 'Vérifiez cette adresse e-mail, s’il vous plaît.',
    reply: 'Réponse de la boutique', greeting: 'Bonjour. Posez-moi vos questions sur la boutique.', thanks: 'Je vous en prie.',
    helpful: 'Est-ce exact ?', yes: 'Oui', no: 'Non', noted: 'Merci. J’ai demandé à la boutique de vérifier.', notedYes: 'Merci.',
    error: 'L’envoi a échoué. Veuillez réessayer.', slow: 'Attendez une minute, puis reposez votre question.', long: 'Raccourcissez votre question, s’il vous plaît.', off: 'Ce chat est fermé pour le moment.',
    soldOut: 'Épuisé en ce moment : {1}.',
    ai: 'Réponses automatiques à partir des informations de la boutique. Elles peuvent contenir des erreurs.', thinking: 'Recherche en cours',
  },
  pt: {
    name: 'Português', open: 'Faça uma pergunta', close: 'Fechar o chat', placeholder: 'Escreva a sua pergunta', send: 'Enviar', welcome: 'Olá. O que gostaria de saber?',
    oops: 'Não abriu. Tente novamente.', me: 'Você', bot: 'Chat', passed: 'Essa eu não sei, por isso passei a sua pergunta à loja.', partial: 'Passei o resto da sua pergunta à loja.', dangerIll: "Isto parece uma emergência. Ligue agora para o número de emergência local ou vá ao hospital mais próximo. Sou apenas o chat de uma loja e não posso ajudar com isso. A loja também recebe a sua mensagem.", danger: "Não fique sozinho com isso. Ligue agora para o número de emergência local, vá ao hospital mais próximo ou fale com alguém próximo. Há linhas de ajuda gratuitas em findahelpline.com. Sou apenas o chat de uma loja e não posso ajudar com isso. A loja também recebe a sua mensagem.",
    contactAsk: 'Quer a resposta por e-mail?', contactLabel: 'O seu e-mail', contactSend: 'Guardar', contactThanks: 'Obrigado. A loja já pode enviar a resposta por e-mail.', contactBad: 'Verifique esse e-mail, por favor.',
    reply: 'Resposta da loja', greeting: 'Olá. Pergunte o que quiser sobre a loja.', thanks: 'De nada.',
    helpful: 'Está certo?', yes: 'Sim', no: 'Não', noted: 'Obrigado. Pedi à loja para verificar.', notedYes: 'Obrigado.',
    error: 'Não foi enviado. Tente novamente.', slow: 'Espere um minuto e pergunte de novo.', long: 'Encurte a sua pergunta, por favor.', off: 'Este chat está fechado agora.',
    soldOut: 'Esgotado neste momento: {1}.',
    ai: 'Respostas automáticas com as informações da loja. Podem conter erros.', thinking: 'A procurar',
  },
  de: {
    name: 'Deutsch', open: 'Frage stellen', close: 'Chat schließen', placeholder: 'Schreiben Sie Ihre Frage', send: 'Senden', welcome: 'Hallo. Was möchten Sie wissen?',
    oops: 'Das hat sich nicht geöffnet. Bitte versuchen Sie es noch einmal.', me: 'Sie', bot: 'Chat', passed: 'Das weiß ich nicht, deshalb habe ich Ihre Frage an den Shop weitergegeben.', partial: 'Den Rest Ihrer Frage habe ich an den Shop weitergegeben.', dangerIll: "Das klingt nach einem Notfall. Bitte rufen Sie jetzt die örtliche Notrufnummer an oder fahren Sie ins nächste Krankenhaus. Ich bin nur der Chat eines Shops und kann dabei nicht selbst helfen. Der Shop bekommt Ihre Nachricht auch.", danger: "Bleiben Sie damit bitte nicht allein. Rufen Sie jetzt die örtliche Notrufnummer an, gehen Sie ins nächste Krankenhaus oder sprechen Sie mit jemandem in Ihrer Nähe. Kostenlose Hilfetelefone finden Sie auf findahelpline.com. Ich bin nur der Chat eines Shops und kann dabei nicht selbst helfen. Der Shop bekommt Ihre Nachricht auch.",
    contactAsk: 'Möchten Sie die Antwort per E-Mail?', contactLabel: 'Ihre E-Mail-Adresse', contactSend: 'Speichern', contactThanks: 'Danke. Der Shop kann Ihnen die Antwort jetzt per E-Mail schicken.', contactBad: 'Bitte prüfen Sie die E-Mail-Adresse.',
    reply: 'Antwort vom Shop', greeting: 'Hallo. Fragen Sie mich alles über den Shop.', thanks: 'Gern geschehen.',
    helpful: 'War das richtig?', yes: 'Ja', no: 'Nein', noted: 'Danke. Ich habe den Shop gebeten, das zu prüfen.', notedYes: 'Danke.',
    error: 'Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.', slow: 'Bitte warten Sie eine Minute und fragen Sie dann noch einmal.', long: 'Bitte kürzen Sie Ihre Frage.', off: 'Dieser Chat ist gerade geschlossen.',
    soldOut: 'Zurzeit ausverkauft: {1}.',
    ai: 'Automatische Antworten aus den Angaben des Shops. Sie können Fehler enthalten.', thinking: 'Ich sehe nach',
  },
  ar: {
    name: 'العربية', open: 'اطرح سؤالاً', close: 'إغلاق المحادثة', placeholder: 'اكتب سؤالك', send: 'إرسال', welcome: 'مرحباً. ماذا تود أن تعرف؟',
    oops: 'لم يُفتح. يرجى المحاولة مرة أخرى.', me: 'أنت', bot: 'المحادثة', passed: 'لا أعرف الإجابة، لذلك أرسلت سؤالك إلى المتجر.', partial: 'أرسلت بقية سؤالك إلى المتجر.', dangerIll: "يبدو أن هذه حالة طارئة. اتصل الآن برقم الطوارئ المحلي أو اذهب إلى أقرب مستشفى. أنا مجرد محادثة متجر ولا أستطيع المساعدة في هذا بنفسي. ستصل رسالتك إلى المتجر أيضاً.", danger: "لا تبقَ وحدك مع هذا. اتصل الآن برقم الطوارئ المحلي أو اذهب إلى أقرب مستشفى أو تحدث إلى شخص قريب منك. تجد خطوط مساعدة مجانية على findahelpline.com. أنا مجرد محادثة متجر ولا أستطيع المساعدة في هذا بنفسي. ستصل رسالتك إلى المتجر أيضاً.",
    contactAsk: 'هل تريد الرد عبر البريد الإلكتروني؟', contactLabel: 'بريدك الإلكتروني', contactSend: 'حفظ', contactThanks: 'شكراً. يمكن للمتجر الآن إرسال الرد إلى بريدك.', contactBad: 'يرجى التحقق من البريد الإلكتروني.',
    reply: 'رد من المتجر', greeting: 'مرحباً. اسألني أي شيء عن المتجر.', thanks: 'على الرحب والسعة.',
    helpful: 'هل هذا صحيح؟', yes: 'نعم', no: 'لا', noted: 'شكراً. طلبت من المتجر التحقق من ذلك.', notedYes: 'شكراً.',
    error: 'لم يتم الإرسال. يرجى المحاولة مرة أخرى.', slow: 'يرجى الانتظار دقيقة ثم اسأل مرة أخرى.', long: 'يرجى اختصار سؤالك.', off: 'هذه المحادثة مغلقة الآن.',
    soldOut: 'نفد حالياً: {1}.',
    ai: 'إجابات آلية من معلومات المتجر. قد تحتوي على أخطاء.', thinking: 'جارٍ البحث',
  },
};
export const LANGS = Object.keys(STRINGS);
export const pickLang = (...wants) => {
  for (const w of wants) {
    const code = (typeof w === 'string' ? w : '').toLowerCase().split(/[-_]/)[0];
    if (LANGS.includes(code)) return code;
  }
  return 'en';
};
export const t = (lang, key) => (STRINGS[lang] || STRINGS.en)[key];

const HINTS = {
  // Amharic in Latin letters. Words that English has too are left out.
  am: 'selam sint sintnew sintinew nw alachihu alachu alacheu aleh yelem yelachihum endet waga wagaw wagaw ameseginalehu amesegenalehu amesegnalehu amesegnalew betam yihonal efelgalehu mefelg dehna ebakih ebakachihu ebakih sentnew meche',
  om: "akkam meeqa jiraa jirtanii banaa dha bantu bantuu cuftu cuftuu guyyaa guyyaan har'a boru kamitti eenyu maaliin meeqatti irraa hanga tokko barbaada amma duraan ture meeqaa meeqatu kiiloo nagahee meeshaa maaloo galatoomaa geejjiba geejjibni geessuun geessitu martuu eessa yoom maali maal qabdu qabduu suuqii kaffaltii dandaa danda'a kennaa jirtu jirtuu sa'aatii gatii gatiin nan ni fi keessan keessa hojii deebisuu naaf isin",
  es: 'hola cuánto cuanto cuesta dónde donde qué cómo puedo tienen envío envio gracias horario abren está están una para los las devolver precio hacen usted',
  fr: 'bonjour combien où quand est-ce livraison vous avez puis-je merci quels quelle sont les des une pour horaires ouvert retour prix livrez avez',
  pt: 'olá ola quanto custa onde vocês voces têm posso entrega obrigado obrigada horário uma para não são fazem devolver preço abrem',
  de: 'hallo wie viel wieviel kostet wo wann kann ich haben sie lieferung danke öffnungszeiten eine der die das für und ist gibt liefern preis nicht',
  en: 'hello hi how much where when what do you can i have the is are delivery thanks open price return ship does which long cost for my',
};
const sets = Object.fromEntries(Object.entries(HINTS).map(([k, v]) => [k, new Set(v.split(' '))]));
// Whether a text in Latin letters is Amharic. Words and endings that no other language of the app has count one, and words that could be English
// or a name count less. A name such as Selam in an English sentence makes no Amharic.
const SURE = /^(?:sint|snt|sntnw|sntnew|sintnw|sintnaw|sintnew|sentnew|sintinew|besint|kesint|eskesint|lesint|mechie|mechenew|kemeche|eskemeche|endet|indet|endiet|lemin|lemn|mindin|mindn|mindnew|mindinew|yelem|yelewum|waga|wagaw|wagawu|yetnew|yetinew|yetignaw|yetegnaw|ebakih|ebakh|ebakachihu|ebakachu|ibakih|ibakachihu|ebakish|eski|esti|eshi|zare|nege|wey|woy|alqual|alkual|alqwal|alkoal|kinash|qinash|bezu|bizu|menged|foq|ehud|kidame|segno|maksegno|hamus|kutir|qutir|qutr|kutr|adrasha|adrashachihu|suku|suqu|kifit|kift|aydelem|aysera|ayseram|wust|betam|yihe|yihes|dehna|genzeb|deresegn|medhanit|sitota|tilik|tiliq|tilku|tikur|tinish|tinishu|qelem|kelem|qetero|ketero|felige|becha|kemis|enjera|injera|yistilign|yistlgn|yehabesha|timhrt|timihirt|temari|felge|lechachut|lisra|lisera|mewsed|enmta|kesiat|tadiyas|behuala|asra|meto|netsa|silke|labate|tesebere|tesebro|tesetotachewal|tekeyrual|dewlulgn|kitibat|qitibat|kelelitu|leliju|lijtu|amsa|hamsa|semanya|selasa)$|(?:egnm|gnim|gnem|agnm)$|^yelel[a-z]+$|(?<!^m)ach[iea]{0,2}h?u$|al[ae]h?[uw]$|^y[ie]?[a-z]{3,}(?:al|allu|alu)$|^t[ie]?[a-z]{2,}alach|^(?:ye|be|le|ke)m[a-z]{3,}(?:u|ew|ut|bet)$|(?<!^(?:a|ma|rea))(?:lign|ugn|lgn|egn)$|^yem[it][a-z]{3,}|achihum$|^ameseg/;
// Words that are English, German or a name too. Two of them make a text Amharic only when one is of the second list, and nothing else speaks against it.
const MAYBE = /^(?:selam|new|nw|naw|yet|min|meche|ale|alle|alew|bir|birr|bet|seat|saat|sat|ken|qen|silk|suk|suq|zig|wist|and|ena|wede|sew|neber|mata|tewat|gize|bota|sefer|addis|lela|gar|sent|hulu|bicha|yih|abro|lij|lijoch|chama|libs|man|mn|dabo|wuha|sira|kurs|tigena|jebena|buna|migib|migb|ke|ye|be|le)$/, OURS = /^(?:nw|naw|yet|meche|alew|bir|bet|suk|suq|ena|wede|neber|mata|tewat|gize|bota|sefer|hulu|bicha|yih|abro|lij|lijoch|chama|libs|mn|dabo|wuha|sira|kurs|tigena|jebena|migib|migb)$/;
const OTHERS = /^(?:the|is|it|are|do|does|you|your|my|how|what|when|where|can|have|i|of|for|please|not|any|bag|to|in|at|on|with|la|le|el|del|de|des|du|un|une|una|los|las|o|um|uma|ihr|der|die|das|prix|precio|preço|combien|leute|akkam|meeqa|qabdu|jira|yoom|eessa|maarten|machine|suit|and)$/;
export function latinAmharic(text) {
  const all = oneMark(String(text).toLowerCase()).match(/[\p{L}\p{M}']+/gu) || []; if (!all.length || all.length > 80) return false;
  const words = all.map((w) => w.replace(/'/g, '')).filter(Boolean), sure = words.filter((w) => SURE.test(w)).length, maybe = words.filter((w) => !SURE.test(w) && MAYBE.test(w)).length, ours = words.filter((w) => OURS.test(w)).length, other = words.filter((w) => OTHERS.test(w) && !MAYBE.test(w)).length;
  // "Dabo ale" (is there bread) and "size 42 ale": a short question that ends in "ale".
  if (words.length > 1 && words.length <= 4 && !other && /^(?:ale|alle|alewu)$/.test(words.at(-1)) && !/^(?:new|ginger|pale|cold|draft|craft)$/.test(words.at(-2))) return true;
  return sure > 0 ? sure + maybe / 2 > other && (sure + maybe) / words.length >= 0.25 : maybe >= 2 && ours > 0 && other === 0 && maybe / words.length >= 0.6;
}
// Returns a language code, or '' when it can't tell.
export function guessLang(text) {
  const count = (re) => (text.match(re) || []).length;
  if (count(/\p{Script=Ethiopic}/gu) >= 2) return 'am';
  if (count(/\p{Script=Arabic}/gu) >= 2) return 'ar';
  const words = oneMark(text.toLowerCase()).match(/[\p{L}\p{M}'-]+/gu) || [];
  const amharic = latinAmharic(text); let best = '', top = 0, tie = false;
  for (const [lang, set] of Object.entries(sets)) {
    if (lang === 'am' && words.length > 1 && !amharic) continue;
    const n = words.filter((w) => set.has(w) || set.has(w.replace(/'/g, ''))).length;
    if (n > top) { best = lang; top = n; tie = false; } else if (n === top) tie = best !== 'am'; // "delivery alachihu": the English word is borrowed, the other one is not
  }
  const lang = top >= 1 && !tie ? best : '';
  return ['', 'en', 'om'].includes(lang) && amharic ? 'am' : lang;
}
export const script = (text) => {
  const n = (re) => (text.match(re) || []).length;
  const all = { ethiopic: n(/\p{Script=Ethiopic}/gu), arabic: n(/\p{Script=Arabic}/gu), latin: n(/\p{Script=Latin}/gu), cyrillic: n(/\p{Script=Cyrillic}/gu), han: n(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) };
  const [k, v] = Object.entries(all).sort((a, b) => b[1] - a[1])[0];
  return v ? k : '';
};
