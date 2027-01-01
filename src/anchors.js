// What a rule of a shop is about, in the eight languages: insurance, paying in parts, what is part of the price. Facts often stand in another language than
// the answer, and then the same word is not there to compare. These words are, so a "yes" can be held against a "no" and a condition can be missed.
// This is a dictionary for every shop. Nothing in it is about one question or one shop.
const A = '(?<![\\p{L}\\p{M}])', Z = '(?![\\p{L}\\p{M}])';
const LIST = `insurance|insurances?|inshuraans\\p{L}*|seguros?|assurances?|mutuelle|versicherung\\p{L}*|krankenversicherung\\p{L}*|ኢንሹራንስ|መድን|تأمين|التأمين
being part of it|includ\\p{L}*|part of the (?:price|fee)|dabalat\\p{L}*|dabalam\\p{L}*|inclu\\p{L}*|compris\\p{L}*|enthalten|inbegriffen|inklusive|ተካት|ካተት|مشمول|يشمل|متضمن
giving back|(?:be )?return(?:ed|s)?|give back|deebi\\p{L}*|devol\\p{L}*|devuel\\p{L}*|retourn\\p{L}*|rendre|repris\\p{L}*|zurückgeb\\p{L}*|zurückgegeben|መመለስ|ይመለስ|አይመለስ|ይመለሳ|أرجع|إرجاع
paying in parts|in (?:\\p{L}+ )?parts|instal?lments?|monthly payments?|kutaa kutaa\\p{L}*|kaffaltii kutaa|plazos|cuotas|plusieurs fois|parcelas|prestações|raten|ratenzahlung|በክፍል|በክፍያ በክፍያ|በየወሩ መክፈል|بالتقسيط|تقسيط|أقساط
an appointment|appointments?|bookings?|beellam\\p{L}*|citas?|rendez-vous|marcaç\\p{L}*|hora marcada|termin|termine|terminen|ቀጠሮ|موعد
a prescription|prescriptions?|ajaja (?:hakiim|doktar)\\p{L}*|waraqaa (?:hakiim|ajaj)\\p{L}*|recetas?|ordonnances?|receita médica|rezepte?|ማዘዣ|وصفة
smoking|smok\\p{L}*|tamboo\\p{L}*|xuux\\p{L}*|fum\\p{L}*|rauch\\p{L}*|ማጨስ|ማጤስ|ሲጋራ|تدخين
installing|install\\p{L}*|instal\\p{L}*|installier\\p{L}*|መጫን|እንጭና|አንጭን|fe'\\p{L}*|تثبيت
a cheque|che(?:ques?|cks? payment)|cheekii\\p{L}*|chèques?|schecks?|ቼክ|شيك
a driver|drivers?|konkolaachisaa\\p{L}*|chauffeurs?|conductor\\p{L}*|motorista|fahrer|ሹፌር|سائق
bleach|bleach|barakiinaa|lejía|javel|bleichmittel|በረኪና|مبيض
women|women's|women|ladies|dubart\\p{L}*|mujeres|femmes?|mulher\\p{L}*|frauen|ሴት|ሴቶች|للنساء|نساء
towels|towels?|fooxaa\\p{L}*|toallas?|serviettes?|toalhas?|handtuch|handtücher|ፎጣ|منشفة|مناشف
a receipt|receipts?|nagahee\\p{L}*|recibos?|reçus?|ticket de caisse|quittung\\p{L}*|kassenbon|ደረሰኝ|إيصال
a mattress|mattress\\p{L}*|firaashii\\p{L}*|colch\\p{L}*|matelas|matratze\\p{L}*|ፍራሽ|مرتبة
fuel|fuel|petrol|gasoline|gas is|boba'aa\\p{L}*|benziinii\\p{L}*|gasolina|combustible|essence|carburant|combustível|benzin|kraftstoff|ነዳጅ|ቤንዚን|وقود|بنزين
the book|books?|textbooks?|kitaab\\p{L}*|libros?|livres?|livros?|buch|bücher|መጽሐፍ|መጽሐፉ|كتاب
coffee|coffee|buna\\p{L}*|café|kaffee|ቡና|قهوة
trying it on|try (?:it |them )?on|fitting|yaal\\p{L}*|probar\\p{L}*|essay\\p{L}*|anprobieren|anprobe|መለካት|መሞከር|تجربة
exchanging|exchang\\p{L}*|swap\\p{L}*|jijjiir\\p{L}*|cambi\\p{L}*|échang\\p{L}*|troc\\p{L}*|umtausch\\p{L}*|መቀየር|መለወጥ|እንቀይራ|استبدال
cash back|(?:in|back in) cash|callaan deebi\\p{L}*|en efectivo|en espèces|em dinheiro|in bar|bar auszahl\\p{L}*|በጥሬ|نقدا
alcohol|alcohol|wine|beer|dhugaatii alkoolii|biiraa|wayinii|vino|cerveza|vin|bière|vinho|cerveja|wein|bier|አልኮል|ወይን ጠጅ|ቢራ|كحول|نبيذ
pictures|photos?|pictures?|suura\\p{L}*|fotos?|bilder|ፎቶ|صور
homes|(?:your|at) home|home (?:visits?|service)|mana keessan\\p{L}*|a domicilio|à domicile|ao domicílio|hausbesuch\\p{L}*|ቤትዎ|ቤታችሁ|ቤት ድረስ|المنزل|منزلك`.split('\n');
export const ANCHORS = LIST.map((l) => {
  const [name, ...w] = l.split('|'), local = w.filter((x) => /^[\u0600-\u06ff\u1200-\u137f]/.test(x)), latin = w.filter((x) => !local.includes(x));
  // A word with a group in it, such as "che(?:ques?|cks?)", was cut at its own bar. It is put together again.
  return { name, re: new RegExp(`${A}(?:${latin.join('|')})${Z}|(?:${local.join('|')})`, 'iu') };
});
