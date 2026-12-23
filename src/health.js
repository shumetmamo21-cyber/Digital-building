// Questions about someone's health always go to a person, also when a fact seems to answer them. This looks only for clear signs,
// and saves asking the AI. The AI has the same rule for everything that is said another way.
const SIGNS = [
  /\b(?:dos(?:e|es|age)|side effects?|overdose|pregnan\w+|breast ?feeding|symptoms?|diagnos\w+|allergic reaction|(?:high|low) blood pressure|blood pressure (?:is|was|pills?|medicine)|contraindicat\w+|antibiotics? (?:for|help)|how many (?:pills|tablets|capsules|drops|spoons|mg)\b.*\b(?:take|give|should|day)|(?:safe|okay|ok|good) (?:for|to (?:give|use)) (?:my |a |the )?(?:baby|babies|child|kid|infant|newborn|pregnan\w+)|(?:cure|treat|heal)s? (?:my|a|the|for)|what (?:medicine|drug|pill)s? (?:for|should|can|do i)|(?:medicine|drug|something|anything) (?:for|against) (?:a |my )?(?:cough|fever|headache|pain|flu|malaria|infection|diarrh\w+|stomach\w*|rash|cold))/iu,
  /\b(?:how many .*\b(?:can|should|may|do) i (?:take|drink|give)|what (?:should|can) i take\b|(?:dangerous|safe|okay|bad) to take|i have (?:a |an )?(?:bad )?(?:cough|fever|headache|migraine|pain|flu|infection|diarrh\w+|stomach ?ache|sore throat|rash)|(?:have|got|sell|recommend|good) .*\bfor (?:a |my |the )?(?:cough|fever|headache|migraine|pain|flu|malaria|infection|diarrh\w+|stomach ?ache|sore throat|rash)|how much .* is safe|is burning after|safe during pregnancy|(?:against|for) a rash)/iu,
  /ስንት .*(?:ልስጠው|ልስጣት|ልስጥ|ልውሰድ|ልወስድ|መውሰድ)|(?:ሳል|ራስ ምታት|ራሴን|ትኩሳት|ሆዴን|ጉንፋን|ጉሮሮዬን) (?:ይዞኛል|አለብኝ|ያመኛል|አሞኛል)|ምን (?:መድኃኒት|መድሃኒት) (?:ልውሰድ|ልወስድ|ይሻላል)/u,
  /\bqoricha .*fudha\w+|garaa kaasa\w*|\bmaal fudhachuu qaba/iu,
  /para (?:la|el) (?:fiebre|tos|dolor|gripe)|contre (?:la|le|les|une?) (?:toux|fièvre|douleur\w*|grippe|rhume)|mal de (?:tête|gorge|ventre)|hilft gegen|(?:contra|para) (?:a|o) (?:febre|tosse|dor|gripe)|(?:puis-je|peux) prendre|puedo tomar|posso tomar|darf ich .*nehmen/iu,
  /للصداع|للسعال|للحمى|للألم|الدواء المناسب|كم حبة/u,
  /የጎንዮሽ ጉዳት|እርጉዝ|ነፍሰ ጡር|ነፍሰጡር|ጡት የማጠባ|የሕመም ምልክት|የህመም ምልክት|ስንት (?:ኪኒን|እንክብል|ፍሬ መድኃኒት|ማንኪያ|ጠብታ)|መድኃኒቱን እንዴት (?:ልውሰድ|ልጠቀም)|ለ(?:ልጄ|ሕፃን|ህፃን|ሕፃኔ|ህፃኔ) .*(?:መድኃኒት|መድሃኒት|ኪኒን|መስጠት)|ለ(?:ራስ ምታት|ሳል|ትኩሳት|ሕመም|ህመም|ጉንፋን|ሆድ ቁርጠት|ወባ|ኢንፌክሽን) .*(?:መድኃኒት|መድሃኒት|ኪኒን|የሚሆን)/u,
  /\b(?:ulfa|ulfaa|harma hoosis\w*|miidhaa cinaa|mallattoo dhukkubaa|dhukkub\w* .*qoricha|qoricha .*(?:mataa|qufaa|ho'a|garaa|dhukkub\w*|daa'im\w*|mucaa)|kiniinii meeqa|doozii)\b/iu,
  /\b(?:dosis|embaraza\w+|efectos? secundarios?|síntomas?|lactancia|posologie|enceinte|effets? secondaires?|symptômes?|allaitement|dosagem|grávida|efeitos? (?:colaterais|secundários)|sintomas|dosierung|schwanger\w*|nebenwirkung\w*|symptome?n?|stillzeit|medicina para (?:la|el)|médicament (?:pour|contre)|remédio para|medikament gegen|mittel gegen)\b/iu,
  /جرعة|حامل|الحمل|أعراض|الرضاعة|آثار جانبية|دواء (?:ل|ضد)/u,
];
export const aboutHealth = (q) => SIGNS.some((re) => re.test(q.replace(/[\u2019\u02bc\u2018]/g, "'")));
