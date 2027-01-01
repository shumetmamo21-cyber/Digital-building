// Everyday words of a shop with their meaning in English, for src/everyday.js. "~" leaves the ending open to those of the language, "+" to those of a verb.
// In Amharic, "√" stands before the root of a verb, written as its consonants, and "=" before a word that takes no ending.
// Nobody who grew up with these languages has read the lists yet.

// meaning | Spanish | French | Portuguese | German | Arabic
const FIVE = `bake|horne+ horneado horneada horneados|enfourn+ four|asso~ assado assada assados|back+ gebacken backt|نخبز يخبز خبزنا يخبزون
freshly|recién|fraîchement|recém|frischgebacken|طازجا
as you like|prefiera prefiere preferir como|comme préférez|prefira prefere|wunsch|كما تفضل
do not worry, welcome|preocupe preocupen|inquiétez hésitez souci|preocupe|sorgen keine|اهلا وسهلا بك
pleasure|gusto placer|plaisir|prazer|gern gerne freude|سرور بكل
pay before|adelantar adelanto adelanta|verser versement avance|adiantar adiantamento|anzahlen anzahlung vorab|مقدما
till slip|tique|caisse ticket tickets|talão|kassenbon beleg|فاتوره
within|en|sous|em|binnen|خلال
count, enough|basta calcule|comptez suffit|basta conte|reicht rechnen|يكفي
will be|será serán|sera seront|será serão|wird werden|سيكون ستكون
directly|directamente|directement|diretamente|direkt|مباشره
wait for you|esperamos|attendons|si esperamos|erwarten|ننتظرك ننتظركم
mornings|mañanas|matins|manhãs|vormittags|صباحا
the|el la los las lo|le la les l|o a os as|der die das den dem des|ال
a|un una unos unas|un une des|um uma uns umas|ein eine einen einem einer eines|
one, two, three|uno dos tres cuatro cinco seis siete ocho nueve diez|deux trois quatre cinq six sept huit neuf dix|dois duas três quatro cinco seis sete oito nove dez|eins zwei drei vier fünf sechs sieben acht neun zehn|واحد واحده اثنان اثنين ثلاثه ثلاث اربعه اربع خمسه خمس سته ست سبعه سبع ثمانيه ثماني تسعه تسع عشره عشر
eleven and up|once doce quince veinte treinta cien ciento mil|onze douze quinze vingt trente cent cents mille|onze doze quinze vinte trinta cem cento mil|elf zwölf fünfzehn zwanzig dreißig hundert tausend|عشرين ثلاثين مئه مائه الف
first, second|primero primera primer segundo segunda tercero tercera tercer último última|premier première deuxième second seconde troisième dernier dernière|primeiro primeira segundo segunda terceiro terceira último última|erste~ zweite~ dritte~ letzte~|اول الاول الاولي ثاني ثالث اخر
and, or|y e o u ni|et ou ni|e ou nem|und oder noch sowie|و او ام
but|pero sino aunque|mais sinon|mas porém|aber sondern sonst|لكن ولكن بل
if, when|si cuando mientras|si quand lorsque lors pendant s|se quando enquanto|wenn falls wann während|اذا عندما حين اثناء خلال
because, so|porque así que por eso como|car parce que donc alors comme puisque|porque então assim por isso como|weil denn also deshalb daher|لان لذلك فقط
yes, no, not|sí no nunca tampoco|oui non ne n pas jamais aucun aucune plus rien|sim não nunca nenhum nenhuma também|ja nein nicht kein~ nie|نعم لا ليس ليست لم لن غير ما
also, only|también además solo sólo solamente únicamente|aussi également seulement uniquement que juste|também além só somente apenas|auch außerdem nur bloß|ايضا كذلك فقط
in, on, at|en sobre dentro|en dans à sur au aux chez|em no na nos nas num numa sobre dentro ao à aos às|in im an am auf bei beim ins ans innerhalb|في علي عند داخل ضمن
to, from, of|a al de del desde hasta hacia|à de du des d depuis jusque jusqu vers|para de do da dos das desde até a|zu zum zur von vom aus bis nach ab seit|من الي حتي منذ عن ل
with, without, for, by|con sin para por según entre|avec sans pour par selon entre contre|com sem para por pelo pela pelos pelas entre segundo|mit ohne für durch pro per je zwischen gegen um|مع بدون بلا عبر حسب بين ب مقابل
than, that, which|que cual cuales quien quienes cuyo donde|que qui dont où lequel laquelle ce c cela ceci ça|que qual quais quem onde|dass als welche~ wo wer was wie|ان انه انها الذي التي الذين اين
this, that|este esta estos estas ese esa esos esas esto eso aquel|ce cet cette ces celui celle ceux celles ci là|este esta estes estas esse essa esses essas isto isso aquele aquela|dies~ jene~|هذا هذه هؤلاء ذلك تلك
I, we, you, they|yo nosotros nosotras usted ustedes tú vosotros ellos ellas él ella nos le les se te me lo la los las|je j nous vous tu ils elles il elle on lui leur se s te t me m y en eux|eu nós você vocês eles elas ele ela nos lhe lhes se te me o a os as|ich wir sie ihnen ihr er es uns euch man sich du dich dir ihn ihm|انا نحن انت انتم هو هي هم لك لكم لنا له لها لهم
our, your, their|nuestro nuestra nuestros nuestras su sus tu tus suyo suya mi mis vuestro vuestra|notre nos votre vos leur leurs son sa ses mon ma mes ton ta tes|nosso nossa nossos nossas seu sua seus suas teu tua meu minha|unser~ ihr~ sein~ dein~ mein~|
is, are, was|es son está están estamos era eran fue ser siendo sido sea estar somos|est sont êtes sommes était étaient être été soit sera seront|é são está estão estamos era eram foi ser sendo sido seja somos ficar fica ficam ficamos|ist sind war waren sein gewesen wird werden wurde bin seid sei worden|كان كانت يكون تكون هناك يوجد توجد
has, have|tiene tienen tenemos tengo tener hay había haber ha han hemos tenga tenía|a ont avons avez ai avoir eu ayant avait aurez aura auront|tem têm temos tenho ter há havia tinha tiver|hat haben habe habt hatte gehabt|لدينا لدي لديه لديها لديكم عندنا عنده عندكم
can, may|puede pueden podemos puedes poder podrá podría posible imposible|peut peuvent pouvons pouvez peux pouvoir pourra pourrez possible impossible|pode podem podemos posso poder poderá possível impossível|kann können könnt darf dürfen möglich könnte könnten|يمكن يمكنك يمكنكم يمكننا نستطيع تستطيع ممكن بامكانك تستطيعون
must, need|debe deben debemos deber necesit+ necesari~ hace falta requier+ requerid~ obligatori~|doit doivent devez devons devoir faut nécessaire~ besoin obligatoire~ requis requise exig+|deve devem devemos dever precis+ necessári~ obrigatóri~ exig+|muss müssen müsst brauch+ benötig+ nötig notwendig erforderlich sollte sollten soll|يجب يلزم تحتاج نحتاج يحتاج ضروري مطلوب مطلوبه لازم
want, would like|quier+ dese+ gust+|veut veulent voulez voudr+ souhait+ désir+ aim+|quer querem quis+ desej+ gost+|will wollen möcht+ wünsch+ gern gerne|تريد يريد ترغب تود اردت
do, make|hac+ hecho hecha hechos hechas hag+ realiz+ fabric+ prepar+|fait faits faite faites font fais+ faire fabriqu+ prépar+ réalis+|faz fazem fazemos faç+ feit~ fazer fabric+ prepar+ realiz+|mach+ gemacht hergestellt stell+ fertig+ zubereit+ tun tut|نصنع مصنوع مصنوعه نعمل يصنع عمل نقوم يتم تتم نجهز يحضر
go, come|ir va van vamos vien+ veng+ ven+ venir lleg+ llegada|aller va vont allez vien+ venir venez venu venue arriv+ arrivée|ir vai vão vamos vem vêm venha venham vir chega chegam cheg+|geh+ komm+ gekommen ankunft eintreff+ trifft|تاتي ياتي يصل تصل تعال وصول الوصول تعالوا نذهب
give, get, take|d+ dar dé den recib+ obt+ obten+ tom+ llev+ tarda tardan tard+ recog+ recogida|donn+ reçoi+ recev+ reçu obten+ obtien+ prend+ pren+ pris prise emport+ récupér+ retir+|dá dão dar demos receb+ obt+ tom+ lev+ demor+ retir+ recolh+|geb+ gibt gegeben bekomm+ erhalt+ erhält nehm+ nimm+ dauer+ abhol+ hol+|نعطي تعطي نقدم تحصل يحصل نحصل ياخذ تاخذ يستغرق تستغرق استلام تستلم نستلم الاستلام
say, ask, see, know|dic+ dig+ decir pregunt+ ver ve ven vemos sab+ conoc+ mir+|dit+ dire demand+ voir voit voyez vu sav+ connaî+ regard+|diz+ dig+ pergunt+ ver vê veja vemos sab+ conhec+|sag+ frag+ seh+ sieht wiss+ weiß kenn+|تقول نقول اسال تسال تري نري تعرف راجع
find, be found|encontr+ encuentr+ ubicad~ situad~|trouv+ situé~ situés située situées|encontr+ localizad~ situad~|find+ befind+ gelegen liegt liegen|تجد تجدنا نقع يقع تقع موقعنا موقع يوجد
open, closed|abr+ abiert~ apertura cierr+ cerr+ cerrad~|ouvr+ ouvert~ ouverture ferm+ fermé~ fermeture|abr+ abert~ abertura fech+ fechad~|öffn+ geöffnet offen geschlossen schließ+ zu öffnungszeiten|مفتوح مفتوحه مفتوحون نفتح يفتح تفتح مغلق مغلقه مغلقون نغلق يغلق تغلق نفتحه
hours, time|hora~ horario~ tiempo minuto~ momento vez veces|heure~ horaire~ temps minute~ moment fois|hora~ horário~ tempo minuto~ momento vez vezes|uhr stunde~ minute~ zeit~ zeiten mal moment|ساعه ساعات ساعتين دقيقه دقائق وقت اوقات مره مرات الساعه
day, week|día~ semana~ mes meses año~ diario diaria diariamente noche~ mañana tarde~ mediodía medianoche fin|jour~ journée~ semaine~ mois an ans année~ quotidien~ nuit~ matin après-midi soir~ midi minuit demain aujourd'hui aujourd hui hier fin week-end|dia~ semana~ mês meses ano~ diário diariamente noite~ manhã tarde~ meio-dia meia-noite amanhã fim|tag~ tage tagen täglich woche~ wochen monat~ jahr~ nacht nächte nächten morgen~ morgens abend~ abends mittag~ nachmittag~ vormittag~ heute gestern wochenende~ pro|يوم ايام يومين يوميا اسبوع اسابيع اسبوعين شهر اشهر شهرين سنه سنوات ليله ليالي ليلا صباح صباحا مساء ظهر ظهرا غدا نهايه
weekdays|lunes martes miércoles jueves viernes sábado~ domingo~ laborable~ hoy ayer|lundi~ mardi~ mercredi~ jeudi~ vendredi~ samedi~ dimanche~ ouvrable~ ouvré~|segunda-feira segunda terça-feira terça quarta-feira quarta quinta-feira quinta sexta-feira sexta feira feiras sábado~ domingo~ útil úteis hoje ontem|montag~ dienstag~ mittwoch~ donnerstag~ freitag~ samstag~ sonnabend~ sonntag~ werktag~ werktags wochentag~|احد الاحد اثنين الاثنين ثلاثاء الثلاثاء اربعاء الاربعاء خميس الخميس جمعه الجمعه سبت السبت اليوم امس
months|enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre|janvier février mars avril mai juin juillet août septembre octobre novembre décembre|janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro|januar februar märz april mai juni juli august september oktober november dezember|يناير فبراير مارس ابريل مايو يونيو يوليو اغسطس سبتمبر اكتوبر نوفمبر ديسمبر
now, soon, before, after|ahora ya pronto antes después luego tras todavía aún siempre actualmente entonces durante|maintenant déjà bientôt avant après puis ensuite encore toujours actuellement dès durant|agora já logo antes depois após ainda sempre atualmente durante momento neste|jetzt schon bald vor vorher nachher danach dann noch immer zurzeit derzeit momentan spätestens frühestens|الان حاليا قريبا قبل بعد ثم بعدها دائما لاحقا
all, every, each|todo toda todos todas cada cualquier cualquiera otro otra otros otras resto algun~ algún mismo misma mismos mismas ambos ambas|tout toute tous toutes chaque chacun chacune quelque~ autre~ reste même~ certain~ plusieurs deux n'importe quel quelle|todo toda todos todas cada qualquer outro outra outros outras resto algum alguma alguns algumas mesmo mesma mesmos ambos ambas tudo|alle~ jede~ ander~ rest beide~ einige~ selbe~ manche~ mehrere~ ganz~ gesamt~|كل جميع اخري اخر باقي بعض نفس كلا كلاهما اي كلها
more, less, much|más menos mucho mucha muchos muchas poco poca pocos pocas mayor~ menor~ máximo mínima mínimo mínimas mejor~ muy bastante demasiado|plus moins beaucoup peu supérieur~ inférieur~ maximum minimum mieux très assez trop meilleur~|mais menos muito muita muitos muitas pouco pouca maior~ menor~ máximo mínimo melhor~ muito|mehr weniger viel~ wenig~ höchstens mindestens maximal minimal besser~ sehr genug zu über unter meisten|اكثر اقل كثير قليل اعلي ادني افضل جدا كافي فوق تحت حد
big, small, new, old|grand~ gran grande~ pequeñ~ mediano mediana nuev~ usad~ viej~ antigu~ larg~ cort~ buen~ alto alta|grand~ petit~ moyen~ nouveau~ nouvel~ neuf neuve~ usagé~ vieux ancien~ occasion long~ court~ bon bonne~ haut~|grande~ pequen~ médi~ nov~ usad~ velh~ antig~ long~ comprid~ curt~ bom boa bons boas alto alta|groß~ klein~ mittel~ mittler~ neu~ gebraucht~ alt~ lang~ kurz~ gut~ hoch|كبير كبيره صغير صغيره متوسط جديد جديده مستعمل مستعمله قديم طويل قصير جيد
price, cost, money|precio~ cuesta cuestan cost+ coste~ costo~ valor vale valen tarifa~ importe dinero efectivo moneda total suma cantidad|prix coût~ coût+ coûte coûtent tarif~ montant argent espèces liquide total somme vaut|preço~ custa custam cust+ custo~ valor vale tarifa~ montante dinheiro total soma quantia|preis~ kost+ kosten kostenlos~ betrag geld bargeld bar gesamt wert summe|بر سعر سعرها سعره اسعار تكلفه تكلف يكلف ثمن مبلغ مال نقدا نقد نقود قيمه المبلغ
pay|pag+ pago~ abon+ anticip~ adelant~ señal depósito mitad parte~ plazo~ cuota~|pay+ paie+ paiement~ règl+ acompte avance moitié partie~ versement~ caution fois|pag+ pagamento~ adiantad~ antecip~ sinal depósito metade parte~ prestaç~ parcela~|zahl+ bezahl+ zahlung~ anzahlung vorauszahlung voraus hälfte teil~ rate~ kaution|دفع الدفع تدفع ندفع يدفع ادفع مقدما نصف جزء اقساط عربون دفعه تدفعون الباقي
bank, card, transfer|banco~ bancari~ tarjeta~ transferencia~ móvil cheque~|banque~ bancaire~ carte~ virement~ transfert~ mobile chèque~|banco~ bancári~ cartão cartões transferência~ móvel cheque~|bank~ karte~ kreditkarte~ überweisung~ scheck~ schecks mobil~|بنك بنكي بنكيه مصرفي مصرفيه بطاقه بطاقات تحويل التحويل محفظه شيك شيكات
accept|acept+ admit+ permit+ permitid~|accept+ admis~ permis~ autoris+ permet+|aceit+ admit+ permit+ permitid~|akzeptier+ erlaub+ erlaubt annehm+ gestattet|نقبل يقبل تقبل مقبول مسموح يسمح نسمح
free, included, discount|gratis gratuit~ inclu+ incluid~ descuento~ rebaja~ oferta~ libre|gratuit~ gratuitement offert~ inclus~ compris~ remise~ réduction~ promotion~ offre~ libre~|grátis gratuit~ gratuitamente inclu+ incluíd~ desconto~ promoção oferta~ livre|gratis frei~ inklusive inbegriffen enthalten enthält rabatt~ angebot~ ermäßigung|مجاني مجانا مجانيه مشمول يشمل تشمل خصم تخفيض عرض العرض عروض بالمئه
extra|extra adicional~ suplemento aparte|supplémentaire~ supplément en plus extra|extra adicional~ suplemento parte|zusätzlich~ extra aufpreis zuschlag|اضافي اضافيه اضافه رسوم
buy, sell, order|compr+ compra~ vend+ venta~ ped+ pid+ pedido~ encarg+ encargo~ reserv+ reserva~|achet+ achat~ vend+ vente~ command+ commande~ réserv+ réservation~|compr+ compra~ vend+ venda~ ped+ pedido~ encomend+ encomenda~ reserv+ reserva~|kauf+ gekauft einkauf~ verkauf+ bestell+ bestellung~ reservier+ reservierung~ buch+ buchung~|شراء تشتري نشتري اشتريت اشتري بيع نبيع طلب طلبات الطلب تطلب اطلب الطلبات حجز الحجز تحجز نحجز
shop, product|tienda~ local producto~ artículo~ cosa~ servicio~ cliente~ caja~ paquete~|boutique~ magasin~ produit~ article~ chose~ service~ client~ boîte~ paquet~|loja~ produto~ artigo~ item itens coisa~ serviço~ cliente~ caixa~ pacote~|laden geschäft~ shop produkt~ artikel~ ware~ sache~ dienst~ kunde~ kunden packung~ schachtel~ stück~ paket~|متجر المتجر محل المحل منتج منتجات سلعه شيء اشياء خدمه خدمات زبون عميل علبه عبوه قطعه قطع دكان
available, sold out|disponible~ agotad~ existencias stock qued+|disponible~ épuisé~ stock rupture rest+|disponível disponíveis esgotad~ estoque stock rest+|verfügbar vorrätig lager ausverkauft vorhanden übrig|متوفر متوفره متاح متاحه نفد نفدت مخزون نفذ
deliver, send|entreg+ entrega~ envi+ envío~ enví+ mand+ reparto reparti+ domicilio|livr+ livraison~ envo+ expéd+ expédition~ domicile|entreg+ entrega~ envi+ envio~ mand+ domicílio|liefer+ lieferung~ versand versend+ schick+ geliefert zustell+ zugestellt|توصيل التوصيل نوصل يوصل نرسل يرسل ارسال شحن الشحن
return, exchange, refund|devol+ devuelv+ devolución devoluciones devuelt~ cambi+ cambio~ reembols+ reembolso~|retour~ retourn+ rend+ échang+ échange~ rembours+ remboursement~ repren+ repris~|devol+ devolução devoluções troc+ troca~ reembols+ reembolso~|rückgabe zurück zurückgeb+ zurückgegeben zurückbring+ umtausch~ umtausch+ rückerstatt+ rückerstattung erstatt+ tausch+|ارجاع الارجاع ترجع نرجع استبدال الاستبدال تستبدل استرداد نسترد اعاده تعيد نعيد استرجاع
receipt, warranty|recibo~ factura~ garantía~ ticket~ comprobante|reçu~ facture~ garantie~ ticket~ garanti~|recibo~ fatura~ garantia~ nota comprovante|quittung~ rechnung~ garantie~ beleg~ kassenbon|ايصال فاتوره الفاتوره ضمان الضمان الايصال
repair, broken|repar+ reparación reparaciones arregl+ arreglo~ rot~ daño~ dañad~ avería~|répar+ réparation~ cassé~ dommage~ dégât~ abîmé~ endommagé~|repar+ reparação consert+ conserto~ quebrad~ dano~ danificad~ arranj+|reparier+ reparatur~ kaputt~ schaden schäden beschädigt~ defekt~|اصلاح تصليح نصلح يصلح مكسور ضرر تلف الاصلاح
call, phone, write|llam+ teléfono~ número~ escrib+ correo~ mensaje~ contact+ contacto~|appel+ téléphone~ numéro~ écri+ courriel e-mail mail message~ contact+ joindre|lig+ telefone~ número~ escrev+ correio e-mail email mensage~ contat+ contact+ contato|ruf+ anruf+ telefon~ nummer~ telefonnummer schreib+ nachricht~ erreich+ kontakt~|اتصل اتصلوا الاتصال تتصل هاتف هاتفنا رقم الرقم رقمنا كلمنا اكتب بريد رساله التواصل
address, street, floor|dirección calle~ planta~ piso~ edificio~ esquina número|adresse~ rue~ étage~ rez-de-chaussée rez chaussée bâtiment~ immeuble~ route|endereço~ rua~ andar~ térreo rés-do-chão piso edifício~ prédio~|adresse~ straße~ stock stockwerk~ etage~ erdgeschoss gebäude~ haus hausnummer|عنوان عنواننا شارع طابق الطابق الارضي مبني مبنى دور
near, next, behind|cerca junto al lado detrás delante frente enfrente cercano cercana lejos|près proche~ côté derrière devant face proximité loin|perto lado atrás frente próxim~ longe junto|nähe nahe neben hinter vor gegenüber nebenan weit entfernt|قرب بالقرب قريب بجانب خلف امام مقابل بعيد جانب وراء
city, place, area|ciudad~ zona~ barrio~ lugar~ sitio~ país centro mercado~ aquí ahí fuera|ville~ zone~ quartier~ lieu~ endroit~ pays centre marché~ ici hors|cidade~ zona~ área~ bairro~ lugar~ local país centro mercado~ aqui fora|stadt städte~ gebiet~ viertel~ ort~ orte land zentrum markt hier außerhalb gegend~ bereich~|اديس ابابا مدينه المدينه مدن المدن منطقه مناطق مكان بلد مركز سوق هنا خارج حي
hour of work, booking|cita~ previa previo turno~|rendez-vous rendez préalable~|marcação marcações hora marcada agendamento~ agend+ prévi~|termin~ voranmeldung anmeld+ vereinbar+|موعد مواعيد مسبق مسبقا الموعد
people, child|persona~ niñ~ hombre~ mujer~ adulto~ huésped~ grupo~ bebé~ gente estudiante~ alumno~|personne~ enfant~ homme~ femme~ adulte~ client~ groupe~ bébé~ gens étudiant~ élève~ hôte~|pessoa~ criança~ homem homens mulher~ adulto~ hóspede~ grupo~ bebé~ estudante~ aluno~|person~ personen kind~ kinder~ mann männer~ frau~ erwachsene~ gast gäste~ gruppe~ leute student~ schüler~|شخص اشخاص شخصين طفل اطفال رجل رجال امراه نساء ضيف ضيوف مجموعه طالب طلاب
room, bed, breakfast|habitación habitaciones cama~ desayuno~ doble~ individual~ ducha baño~ hotel|chambre~ lit~ petit-déjeuner déjeuner petit double~ simple~ individuelle douche~ bain~ salle hôtel|quarto~ cama~ café pequeno-almoço almoço duplo~ dupla individual~ solteiro casal banheiro~ casa banho hotel|zimmer~ bett~ betten frühstück~ doppelzimmer~ einzelzimmer~ doppel~ einzel~ bad dusche~ hotel~|غرفه غرف سرير افطار الافطار مزدوجه مفرده فردي فندق حمام
food, drink|comida~ plato~ bebida~ café té agua leche carne pan pollo pescado arroz verdura~ salsa~ huevo~ azúcar mantequilla queso picante~ vegetarian~ vegan~ ayuno menú pastel~ tarta~ jugo zumo|plat~ repas nourriture boisson~ café thé eau lait viande~ pain poulet poisson riz légume~ sauce~ œuf~ oeuf~ sucre beurre fromage épicé~ végétarien~ végétalien~ jeûne menu gâteau~ jus|comida~ prato~ bebida~ café chá água leite carne pão frango peixe arroz legume~ molho~ ovo~ açúcar manteiga queijo picante~ vegetarian~ vegan~ jejum menu bolo~ suco sumo|essen speise~ gericht~ getränk~ kaffee tee wasser milch fleisch brot huhn hähnchen fisch reis gemüse soße~ ei eier zucker butter käse scharf~ vegetarisch~ vegan~ fasten~ menü kuchen torte~ saft portion~|طعام طبق اطباق مشروب مشروبات قهوه القهوه شاي ماء حليب لحم خبز دجاج سمك ارز خضار صلصه بيض سكر زبده جبن حار نباتي صيام كعكه عصير وجبه
contain, allergy|contien+ conten+ llev+ lleva alérgen~ alergia~ cacahuete~ maní nuez nueces|contien+ conten+ allergie~ allergène~ arachide~ cacahuète~ noix|contém contêm conter alergia~ alérgen~ amendoim amendoins noz nozes|enthält enthalten allergie~ allergen~ erdnuss erdnüsse~ nuss nüsse~|يحتوي تحتوي حساسيه فول مكسرات
clothes|ropa vestido~ camisa~ falda~ pantalón pantalones zapato~ bufanda~ talla~ tela~ algodón seda lana cuero piel bolso~ bolsa~ cinturón|vêtement~ robe~ chemise~ jupe~ pantalon~ chaussure~ écharpe~ foulard~ taille~ tissu~ coton soie laine cuir sac~ ceinture~|roupa~ vestido~ camisa~ saia~ calça~ sapato~ lenço~ cachecol tamanho~ tecido~ algodão seda lã couro bolsa~ cinto~|kleid~ kleidung hemd~ hemden rock röcke hose~ schuh~ schal~ tuch tücher größe~ stoff~ baumwolle seide wolle leder tasche~ gürtel~|ملابس فستان قميص قمصان تنوره بنطال حذاء احذيه وشاح مقاس مقاسات قماش قطن حرير صوف جلد حقيبه حزام
colours|color~ roj~ azul~ verde~ negr~ blanc~ amarill~ gris~ marrón marrones dorad~ rosa~|couleur~ rouge~ bleu~ vert~ noir~ blanc~ blanche~ jaune~ gris~ marron brun~ doré~ rose~ or|cor cores vermelh~ azul azuis verde~ pret~ branc~ amarel~ cinza~ cinzent~ castanh~ marrom dourad~ rosa~|farbe~ rot~ blau~ grün~ schwarz~ weiß~ gelb~ grau~ braun~ gold~ golden~ rosa|لون الوان احمر ازرق اخضر اسود ابيض اصفر رمادي بني ذهبي وردي
materials|madera~ metal vidrio cristal arcilla barro cerámica plástico papel oro plata mano hecho|bois métal verre argile terre céramique plastique papier or argent main|madeira~ metal vidro barro argila cerâmica plástico papel ouro prata mão|holz metall glas ton lehm keramik plastik papier gold silber hand handgemacht~ handgewebt~ gewebt~|خشب معدن زجاج طين فخار سيراميك بلاستيك ورق ذهب فضه يد يدوي يدويا
house things|mesa~ silla~ sofá~ cesta~ canasta~ olla~ cafetera~ taza~ alfombra~ manta~ lámpara~ vela~ regalo~ envolt~ envolv+ tejid~ jarra~|table~ chaise~ canapé~ panier~ pot~ cafetière~ tasse~ tapis couverture~ lampe~ bougie~ cadeau~ emball+ emballage tissé~|mesa~ cadeira~ sofá~ cesto~ cesta~ panela~ pote~ cafeteira~ xícara~ chávena~ tapete~ manta~ lâmpada~ vela~ presente~ embrulh+ embrulho tecid~|tisch~ stuhl stühle~ sofa~ korb körbe~ topf töpfe~ kaffeekanne~ kanne~ tasse~ teppich~ decke~ lampe~ kerze~ geschenk~ einpack+ verpack+ verpackung|طاوله كرسي كراسي اريكه سله سلال وعاء اوعيه ابريق فنجان سجاده بطانيه مصباح شمعه هديه هدايا تغليف نغلف
electronics|móvil~ celular~ pantalla~ cargador~ batería~ ordenador~ portátil~ computadora~ cable~ auriculares memoria televisor~ cámara~|téléphone~ portable~ écran~ chargeur~ batterie~ ordinateur~ câble~ écouteurs mémoire téléviseur~ caméra~|celular~ telemóvel telemóveis tela~ ecrã~ carregador~ bateria~ computador~ portátil notebook~ cabo~ memória televisor~ câmera~|handy~ bildschirm~ ladegerät~ akku~ computer~ laptop~ kabel~ kopfhörer~ speicher fernseher~ kamera~|هاتف هواتف شاشه شاحن بطاريه حاسوب كمبيوتر لابتوب كابل سماعات ذاكره تلفاز كاميرا جهاز اجهزه
beauty, health|pelo cabello corte~ cort+ teñi+ tinte~ uña~ maquillaje champú manicura pedicura trenza~ medicamento~ medicina~ receta~ médico~ médica farmacia~|cheveu~ coupe~ coup+ teint~ teindre coloration~ ongle~ maquillage shampooing manucure pédicure tresse~ médicament~ ordonnance~ médecin~ pharmacie~|cabelo~ corte~ cort+ tint~ ting+ unha~ maquiagem maquilhagem champô xampu manicure pedicure trança~ medicamento~ remédio~ receita~ médico~ médica farmácia~|haar~ haarschnitt~ schneid+ schnitt~ färb+ nagel nägel~ make-up shampoo maniküre pediküre zopf zöpfe~ medikament~ rezept~ arzt ärzte~ apotheke~|شعر قص صبغ صبغه اظافر مكياج شامبو مانيكير ضفائر دواء ادويه وصفه الوصفه طبيب طبيه صيدليه الادويه
measures|kilo~ kilogramo~ gramo~ litro~ metro~ centímetro~ kilómetro~ par~ docena~ porcentaje taza unidad unidades|kilo~ kilogramme~ gramme~ litre~ mètre~ centimètre~ kilomètre~ paire~ douzaine~ pour unité~ pièce~|quilo~ quilograma~ grama~ litro~ metro~ centímetro~ quilómetro~ quilômetro~ par~ dúzia~ unidade~ peça~|kilo~ kilogramm gramm liter~ meter~ zentimeter~ kilometer~ paar~ dutzend prozent|كيلو كيلوغرام غرام جرام لتر متر سم كيلومتر زوج دزينه وحده للكيلو
begin, end, work|empiez+ empez+ comienz+ comenz+ termin+ acab+ trabaj+ trabajo~ abarc+|commenc+ début+ termin+ fini+ travaill+ travail~ finiss+|começ+ inici+ termin+ acab+ trabalh+ trabalho~|beginn+ start+ end+ ende arbeit+ läuft laufen gilt gelten gültig~|يبدا تبدا نبدا بدايه ينتهي تنتهي نهايه نعمل يعمل العمل يسري صالح
use, wash, keep|us+ uso utiliz+ lav+ lavado limpi+ guard+ prob+ sin|utilis+ us+ lav+ lavage nettoy+ gard+ essay+|us+ uso utiliz+ lav+ lavagem limp+ guard+ prov+ experiment+|benutz+ nutz+ verwend+ gebrauch+ wasch+ gewaschen reinig+ reinigung~ behalt+ probier+|تستخدم استخدام غسل نغسل تنظيف ننظف تجربه تجرب
show, bring, choose|muestr+ mostr+ present+ tra+ traer traig+ elig+ eleg+ escog+|montr+ présent+ apport+ choisi+ choix|mostr+ apresent+ trag+ traz+ escolh+|zeig+ vorleg+ bring+ mitbring+ mitgebracht wähl+ auswahl|تحضر احضر تظهر تختار اختيار
offer, sell in|ofrec+ ofrezc+ vend+ cobr+ alquil+ alquiler inclu+|offr+ propos+ factur+ lou+ location~|oferec+ ofereç+ cobr+ alug+ aluguel|biet+ anbiet+ berechn+ verleih+ miet+ vermiet+|نقدم نوفر يوفر نؤجر تاجير
depends, starts at|depend+ según partir desde entre|dépend+ selon partir entre|depend+ conforme partir entre|abhängig hängt je|يعتمد حسب ابتداء
please, thanks, welcome|gracias favor hola bienvenid~ claro|merci plaît bonjour bienvenue volontiers|obrigado obrigada favor olá bem-vind~|danke bitte hallo gern willkommen|شكرا فضلك مرحبا اهلا رجاء يرجي
holiday, offer days|festivo~ fiesta~ navidad pascua feria~|férié~ fête~ noël pâques|feriado~ festa~ natal páscoa|feiertag~ weihnachten ostern fest|عطله عيد عطلات العطل
identity, document|identidad documento~ carné identificación pasaporte|identité document~ pièce~ passeport|identidade documento~ passaporte bilhete|ausweis~ personalausweis dokument~ papier~|هويه الهويه وثيقه بطاقه
made to order|medida encargo pedido|mesure commande|medida encomenda|maß bestellung auftrag|مقاس تفصيل حسب
car, bus, airport|coche~ carro~ auto~ autobús taxi aeropuerto~ aparcamiento aparc+ estacionamiento moto~|voiture~ bus taxi~ aéroport~ parking stationnement gar+ moto~|carro~ ônibus autocarro~ táxi aeroporto~ estacionamento~ estacion+ moto~|auto~ bus taxi~ flughafen~ parkplatz~ park+ motorrad|سياره حافله تاكسي مطار المطار موقف مواقف دراجه
lesson, course|curso~ clase~ lección lecciones examen exámenes profesor~|cours leçon~ examen~ professeur~ classe~|curso~ aula~ lição lições exame~ professor~ classe~|kurs~ unterricht stunde prüfung~ lehrer~ klasse~|دوره دروس درس امتحان معلم صف
people of the shop|equipo personal empleado~ dueñ~ propietari~|équipe~ personnel employé~ propriétaire~|equipe~ equipa~ funcionári~ don~ proprietári~|team mitarbeiter~ besitzer~ inhaber~ personal|فريق موظف موظفين صاحب
other small words|lo que tanto tan sea usted por ello su cual así bien mal casi hacia ante tal juntos junta juntas además incluso mientras propio propia|ainsi si bien aussi tel telle ensemble même leur y propre~ environ est-ce quoi fait|assim bem mal tão tanto tal juntos juntas junto próprio própria cerca inclusive à|so wie sehr etwa ungefähr zusammen selbst eigen~ sowie einfach daran darauf dafür damit davon dazu hierfür diesem|حوالي تقريبا معا كما مثل كيف كم بشكل
sorry, unfortunately|lo siento sentimos lament+ lamentablemente disculp+ perdón perdon+|désolé~ malheureusement excus+ pardon regrett+|desculp+ lament+ infelizmente perdão sinto sentimos|leider entschuldig+ tut leid bedauer+|عذرا للاسف اسف اسفون نعتذر المعذره
return a thing|devolv+ devolver devolverlo devolverla devuelto|rapport+ rendre rends|devolv+ devolvê-lo devolvê-la|zurücknehmen zurücksenden zurückschicken|ارجاعه ارجاعها رده ردها
grains, beans|grano~ semilla~ frijol~ polvo molid~|grain~ graine~ haricot~ poudre moulu~|grão~ grãos semente~ feijão pó moíd~|bohne~ kaffeebohne~ samen pulver gemahlen~|حبوب حبه بذور مسحوق مطحون
outside, inside|fuera dentro interior exterior alrededores|dehors intérieur extérieur environs|fora dentro interior exterior arredores|draußen drinnen innen außen außenwäsche umgebung suchen such+|خارج داخل حول ضواحي
pass, last (time)|pas+ pasado pasada dur+ duración máximo antes~|pass+ passé passée dur+ durée délai~|pass+ passado passada dur+ duração prazo~|vergang+ beträgt betragen länger dauer frist~ her hin|تمر يمر يدوم لمده مده خلال المده
thank for asking, glad to help|ayud+ encant+ ayuda placer dud+ duda~ consult+ avis+ inform+ confirm+ indic+|aid+ aide plaisir question~ inform+ confirm+ indiqu+ prévenir prévien+ hésit+ conseil+|ajud+ ajuda prazer dúvida~ consult+ avis+ inform+ confirm+ indic+|helf+ hilf+ hilfe freu+ frage~ inform+ bestätig+ bescheid melden meld+ rat+|مساعده نساعدك يساعد يسعدنا سؤال اسئله استفسار نخبركم تخبرنا اخبرنا اعلامنا تاكيد تؤكد
same day, next day|mism~ siguiente~ próxim~ pasad~ día-siguiente cada-uno|suivant~ prochain~ lendemain veille|mesm~ seguinte~ próxim~|gleich~ folgend~ nächst~ übermorgen am-selben|نفس التالي التاليه القادم القادمه القادمين
ready, finished|list~ preparad~ terminad~ complet~|prêt~ terminé~ complet~ complète~|pront~ preparad~ terminad~ complet~|bereit fertig~ vollständig~ komplett~|جاهز جاهزه كامل كامله مكتمل
half, whole|medi~ entero entera mitad cuarto~ tercio|demi~ entier~ entière~ quart~ tiers|mei~ inteir~ metade quarto~ terço|halb~ ganze~ viertel~ drittel|نصف كامل ربع ثلث نص
driver, guide, trip|conductor~ guía~ viaje~ excursión excursiones visita~ gasolina combustible alquil+|chauffeur~ guide~ voyage~ excursion~ visite~ essence carburant|motorista~ guia~ viagem viagens excursão passeio~ visita~ gasolina combustível|fahrer~ führer~ reise~ ausflug~ besuch~ benzin kraftstoff|سائق مرشد رحله رحلات جوله زياره وقود بنزين
family, birthday, wedding|familia~ cumpleaños boda~ madre padre hijo~ hija~ amigo~ amiga~ novia novio marido esposa|famille~ anniversaire~ mariage~ mère père fils fille~ ami~ mari épouse|família~ aniversário~ casamento~ mãe pai filho~ filha~ amigo~ amiga~ noiva noivo marido esposa|familie~ geburtstag~ hochzeit~ mutter vater sohn tochter freund~ freundin braut ehemann|عائله ميلاد زفاف عرس ام اب ابن ابنه صديق اصدقاء عروس زوج زوجه
if not, except|excepto salvo menos sino contrario|sauf excepté hormis sinon|exceto salvo senão contrário|außer ausgenommen ansonsten|الا باستثناء ماعدا عدا والا
hot, cold, warm|caliente~ frí~ tibi~ fresc~ seco seca húmed~|chaud~ froid~ tiède~ frais fraîche~ sec sèche humide~|quente~ fri~ morn~ fresc~ seco seca úmid~|heiß~ kalt~ warm~ frisch~ trocken~ nass|ساخن بارد دافئ طازج جاف رطب
thing for a price each|cada cadauna unid~ apiece|chacun pièce l'unité|cada unidade|jeweils je stück|لكل للواحد للواحده للشخص للقطعه لليله للكيلوغرام لليوم
buy at least|mínim~ máxim~ partir superior~ inferior~ supera exced+ super+|minimum maximum dépass+ dessus dessous|mínim~ máxim~ acima abaixo ultrapass+ exced+ super+|ab über mindestbestellwert oberhalb überschreit+|يتجاوز تجاوز فوق تزيد يزيد تقل يقل يزن
choose from|entre opción opciones variedad~ tipo~ modelo~ tamaño~ estilo~|parmi option~ type~ modèle~ sorte~ style~|entre opção opções tipo~ modelo~ variedade~ estilo~|option~ art arten typ~ modell~ sorte~ auswahl|خيار خيارات انواع نوع طراز موديل اختر تختاروا
have to know first|depende detalle~ información dato~ precis+ confirm+ exact~|détail~ information~ précis~ exact~|detalhe~ informação informações dado~ exat~|genau~ detail~ information~ angabe~|تفاصيل مدتها مدته واحدا نفسها نأتي ناتي اضافيا اولا معلومات بالضبط تحديدا معلومه
stay, sleep|qued+ aloj+ dorm+ duerm+ estancia~ entrada~ salida~ entr+ sal+|rest+ log+ dorm+ séjour~ entrée~ sortie~ entr+ sort+|fic+ hosped+ dorm+ estadia~ entrada~ saída~ entr+ sai+|bleib+ übernacht+ übernachtung~ schlaf+ aufenthalt~ eingang ausgang eintritt einlass|تقيم اقامه الاقامه نوم دخول خروج الدخول الخروج مدخل
teach, learn|enseñ+ aprend+ enseñanza estudi+ inscrib+ inscripción certificado~ matrícula|enseign+ appren+ inscri+ inscription~ certificat~ étudi+|ensin+ aprend+ inscrev+ inscrição matrícula certificado~ estud+|unterricht+ lern+ lehr+ einschreib+ anmeldung~ zertifikat~ studier+|تعلم نعلم ندرس يتعلم تسجيل التسجيل شهاده رسوم دراسه
cook, eat, drink|com+ beb+ cocin+ cocid~ cruda crudo fri~ frito asad~ serv+ prob+|mang+ boi+ boire cuisin+ cuit~ cru~ frit~ grillé~ serv+ goût+|com+ beb+ cozinh+ cozid~ cru crua frit~ assad~ serv+|ess+ isst trink+ koch+ gekocht~ roh~ gebraten~ gegrillt~ servier+|ناكل تاكل تشرب نطبخ مطبوخ مطبوخه نيء مقلي مشوي نقدمه نقدمها يقدم
fit, wear, sew|cos+ cose bordad~ vest+ prob+ ajust+ arregl+ planch+ plancha|cou+ cousu~ brodé~ port+ ajust+ repass+ repassage|cos+ costur+ bordad~ vest+ ajust+ pass+ engom+|näh+ genäht~ bestickt~ trag+ anpass+ bügel+ passen passt|نخيط خياطه تطريز مطرز نعدل تعديل كي ارتداء يناسب تناسب
pay back|devuelto reembolsamos íntegro cargo~ comisión recargo~ impuesto~ iva|remboursé~ frais intégral~ taxe~ tva|reembolsado integral taxa~ imposto~ iva|gebühr~ erstattet steuer~ mehrwertsteuer|رسوم ضريبه ضرائب كاملا
careful, safe, for kids|seguro~ segura~ adecuad~ apropiad~ apto apta recomend+|sûr~ adapté~ convien+ recommand+|segur~ adequad~ recomend+|sicher~ geeignet~ empfehl+ passend~|امن امنه مناسب مناسبه ننصح نوصي
big days|vacaciones Eid Ramadán año nuevo|vacances ramadan nouvel an|férias ramadã ano novo|ferien urlaub ramadan neujahr|رمضان اجازه الجديد عام
colour of coffee|marrón tostad~ clar~ oscur~|torréfié~ clair~ foncé~|torrad~ clar~ escur~|geröstet~ hell~ dunkel~ dunkl~|محمص فاتح غامق داكن بني
small words more|donde luego sin-embargo tambien ahi alli allí igual solo tan aún hasta tampoco sobre pues ya|dont ainsi donc là-bas là pourtant cependant toutefois notamment environ près|onde daí ali lá porém contudo todavia assim mesmo aliás|dort dorthin hierher dabei trotzdem jedoch allerdings ebenfalls ebenso zusätzlich sodass insgesamt etwas nichts|هناك هنالك ايضا حيث بينما مع ذلك لذا اما ثم حول لدى كلتا نعم
electrics and home|agua luz electricidad gas pila~ enchufe~ frigorífico nevera lavadora jardín puerta~ ventana~ llave~|eau électricité gaz pile~ prise~ réfrigérateur~ frigo jardin~ porte~ fenêtre~ clé~|água luz eletricidade gás pilha~ tomada~ geladeira frigorífico jardim porta~ janela~ chave~|wasser strom gas batterie~ stecker kühlschrank garten tür~ fenster~ schlüssel~|كهرباء غاز ثلاجه حديقه باب نافذه مفتاح بطاريات
paper, file, print|archivo~ documento~ papel~ página~ libro~ cuaderno~ imprim+ impresión copia~ firma+ firma~ sobre~ correos formulario~|fichier~ papier~ page~ livre~ cahier~ imprim+ impression~ copie~ sign+ signature~ enveloppe~ poste formulaire~|arquivo~ ficheiro~ papel página~ livro~ caderno~ imprim+ impressão cópia~ assin+ assinatura~ envelope~ correios formulário~|datei~ papier~ seite~ buch bücher~ heft~ druck+ ausdruck~ kopie~ unterschreib+ unterschrift~ umschlag post formular~|ملف ملفات ورق ورقه صفحه صفحات كتاب كتب دفتر طباعه نطبع نسخه نسخ توقيع ظرف بريد استماره
send us|envíenos envíanos escríbanos llámenos díganos dígame háganos póngase~|envoyez-nous écrivez-nous appelez-nous dites-nous dites contactez-nous envoyez écrivez appelez|envie-nos escreva-nos ligue-nos diga-nos diga informe-nos|schicken schreiben rufen sagen|ارسلوا ارسل اتصل اكتبوا اخبرونا راسلنا
date, form, way|fecha~ forma~ manera~ modo~ caso~ motivo~ razón ejemplo~ problema~ cambio~ regla~ condición condiciones|date~ forme~ manière~ façon~ cas raison~ exemple~ problème~ règle~ condition~|data~ forma~ maneira~ modo~ caso~ motivo~ razão exemplo~ problema~ regra~ condição condições|datum form~ weise~ fall fälle~ grund gründe~ beispiel~ problem~ regel~ bedingung~|تاريخ شكل طريقه حاله سبب مثال مشكله قاعده شرط شروط
flight, plane, train|vuelo~ avión tren~ estación terminal~ llegada~ salida~ maleta~ equipaje|vol~ avion~ train~ gare~ terminal arrivée~ départ~ valise~ bagage~|voo~ avião trem trens comboio~ estação terminal chegada~ partida~ mala~ bagagem|flug~ flüge~ flugzeug~ zug züge~ bahnhof terminal ankunft abfahrt koffer gepäck|رحله طيران طائره قطار محطه مبني حقيبه حقائب امتعه
insurance, tablet|seguro~ tableta~ pastilla~ cápsula~ jarabe~ antibiótico~ termómetro~ tensión presión sangre|assurance~ tablette~ comprimé~ sirop~ antibiotique~ thermomètre~ tension sang glycémie|seguro~ comprimido~ xarope~ antibiótico~ termômetro~ termómetro~ pressão sangue|versicherung~ tablette~ sirup antibiotika antibiotikum thermometer blutdruck blut blutzucker blutzuckermessgerät~ messgerät~|تامين اقراص حبوب شراب مضاد مضادات حيوي ميزان حراره ضغط الدم سكر
houses, rooms|casa~ sala~ patio~ planta-baja ascensor escalera~ cocina~ terraza~ almacén taller~ oficina~ entrada~|maison~ salle~ salon~ cour~ ascenseur escalier~ cuisine~ terrasse~ entrepôt~ atelier~ bureau~|casa~ sala~ pátio~ elevador escada~ cozinha~ terraço~ armazém oficina~ escritório~|haus häuser~ saal hof aufzug treppe~ küche~ terrasse~ werkstatt büro~ ausstellung~ ausstellungsraum|منزل بيت بيوت صاله قاعه فناء مصعد درج مطبخ شرفه مستودع ورشه مكتب معرض
to measure, sewing|costura~ medida~ bordado~ hilo~ botón botones cremallera~ acort+ alarg+|couture~ mesure~ broderie~ fil~ bouton~ fermeture-éclair raccourc+ rallong+ sur-mesure|costura~ medida~ sob bordado~ fio~ botão botões zíper encurt+ alarg+|naht nähen maß maßarbeit stickerei~ faden knopf knöpfe~ reißverschluss kürz+ verläng+ kürzen|خياطه قياس مقاس تطريز خيط زر سحاب تقصير
write|escrib+ redact+ texto~ letra~ nombre~|écriv+ écrire écrit~ texte~ lettre~ nom~|escrev+ escrit~ texto~ letra~ nome~|schreib+ geschrieben text~ buchstabe~ name~|نكتب يكتب مكتوب نص حرف اسم اسمك الاسم
work out, change over|mud+ traslad+ mov+ sirv+ serv+ contest+ respond+ respuesta~ esper+ espera~|déplac+ boug+ serv+ répond+ réponse~ attend+ attente~|mud+ desloc+ mov+ serv+ respond+ resposta~ esper+ espera~|umzieh+ beweg+ dien+ antwort+ antwort~ wart+ wartezeit~|ننقل نتحرك نخدم نجيب جواب رد ننتظر انتظار
bread, cakes, nuts|panadería~ hogaza~ rebanada~ harina~ almendra~ avellana~ chocolate~ galleta~ vino~ cerveza~ miel|boulangerie~ miche~ tranche~ farine~ amande~ noisette~ chocolat~ biscuit~ vin~ bière~ miel|padaria~ fatia~ farinha~ amêndoa~ avelã chocolate~ biscoito~ vinho~ cerveja~ mel|bäckerei laib laibe scheibe~ mehl mandel~ mandelkuchen haselnuss haselnüsse~ schokolade keks~ wein~ bier~ honig|مخبز رغيف شريحه طحين لوز بندق شوكولاته بسكويت نبيذ بيره عسل
flowers|flor flores rosa~ ramo~ planta~ jardín|fleur~ rose~ bouquet~ plante~ jardin~|flor flores rosa~ buquê ramo~ planta~ jardim|blume~ rose~ strauß sträuße~ pflanze~ garten|زهره زهور ورده ورود باقه نبات حديقه
strangers, languages|extranjer~ idioma~ inglés francés alemán árabe amárico|étranger~ langue~ anglais français allemand arabe amharique|estrangeir~ língua~ idioma~ inglês francês alemão árabe amárico|ausländer~ sprache~ englisch~ französisch~ deutsch~ arabisch~ amharisch~|اجنبي اجانب لغه لغات انجليزيه فرنسيه المانيه عربيه امهريه الامهريه الاجانب
number of things|número~ cantidad~ doble~ triple mitad cantidad par vez igual~ siguiente nada nadie alguien fijo fija|nombre~ quantité~ double~ triple moitié égal~ rien personne quelqu'un fixe~ pareil~|número~ quantidade~ dobro triplo metade igual iguais nada ninguém alguém fixo fixa teste~|anzahl menge~ doppelt~ doppelte~ dreifach hälfte gleich genauso niemand jemand fest~ zuerst erst weg steht stehen gehört gehören|عدد كميه ضعف ضعفين نصف نفسه نفسها شيئا احد ثابت ثابته مساوي يوما اختبار الاختبار
dry, wash, care|lejía jabón agua-fría mano~ máquina~ plancha~ secar sec+|javel savon main~ machine~ fer séch+|água-sanitária sabão mão mãos máquina~ ferro sec+|bleichmittel seife hand hände~ maschine~ bügeleisen trockn+|مبيض صابون يد اليد غساله مكواه تجفيف
time words|media-hora cuarto-hora entre-semana fin-semana antes-de primer-día mediodía tarde~ temprano~|demi-heure demi-journée week-end~ tôt tard midi|meia-hora fim-de-semana cedo tarde meio-dia|halbe viertelstunde früh spät wochentags|نصف-ساعه مبكر متاخر باكرا شهران يومان ساعتان اسبوعان
people|bebé~ mascota~ perro~ gato~ animal~ invitad~ cliente~ dueñ~|bébé~ animal animaux chien~ chat~ invité~ client~|bebê~ animal animais cachorro~ gato~ convidad~|baby babys haustier~ hund~ katze~ tier~ gast|رضيع اطفال حيوان حيوانات اليف اليفه بها به كلب قطه ضيف
full, valid, licence|llen~ válid~ permiso~ licencia~ carnet conductor~ conduc+ manej+|plein~ valable~ permis licence~ conducteur~ condui+ conduite|chei~ válid~ carteira~ licença~ condutor~ dirig+ conduz+|voll~ gültig~ führerschein~ lizenz~ fahr+ gefahren|ممتلئ ممتلئه صالح صالحه رخصه قياده تقود سياقه
install, software|instal+ instalación programa~ copiad~ sistema~|install+ installation~ logiciel~ copié~ système~|instal+ instalação programa~ copiad~ sistema~|installier+ installation~ software programm~ kopiert~ system~|تثبيت نثبت برنامج برامج نظام منسوخ
nails, gel, spa|gel esmalte~ henna masaje~ sauna|gel vernis henné massage~ sauna|gel esmalte~ hena massagem massagens sauna|gel nagellack henna massage~ sauna|جل حناء تدليك ساونا
gym, music|gimnasio entrenador~ toalla~ candado~ música vivo membresía|gym salle-de-sport entraîneur~ serviette~ cadenas musique adhésion abonnement~|academia ginásio treinador~ toalha~ cadeado~ música vivo mensalidade~|fitnessstudio studio trainer~ handtuch handtücher schloss musik mitgliedschaft~|صاله رياضيه مدرب منشفه قفل موسيقى عضويه اشتراك المدرب الشخصي
printer, computer parts|impresora~ tinta teclado~ ratón disco~ usad~|imprimante~ encre clavier~ souris disque~ occasion|impressora~ tinta teclado~ mouse disco~ usad~|drucker~ tinte tastatur~ maus festplatte~ gebraucht~|طابعه حبر لوحه مفاتيح فاره قرص مستعمل
smoke, terrace, reserve|fum+ humo terraza~ cenicero|fum+ fumée terrasse~|fum+ fumaça terraço~|rauch+ rauchen terrasse~|تدخين يدخن شرفه
present, voucher|vale~ cupón tarjeta-regalo regal+|bon-cadeau bon~ chèque-cadeau offr+|vale~ vale-presente cupom presente~|gutschein~ geschenkkarte~|قسيمه بطاقه هديه
come from, hold, become|provien+ proceden viene vienen|viennent venons viendra viendront proviennent tiennent tenons contient contiennent devien+ deviennent reçoi+ reçoivent boivent pren+ prennent part+ met+ mettent sert servent|provém provêm vem vêm contém contêm|kommt stammen stammt enthält enthalten hält|ياتي تاتي يحتوي تحتوي
video, photo|vídeo~ video~ fotografía~ filmación|vidéo~ photographie~ film~|vídeo~ video~ fotografia~ filmagem|video~ videos filme~ fotografie~|فيديو فيديوهات تصوير
glasses, frame|montura~ cristal~ gafas lente~ marco~ aro~|monture~ verre~ lunettes cadre~|armaç~ armação armações lente~ óculos aro~ quadro~|rahmen~ gestell~ glas gläser~ linse~ brille~|نظاره نظارات اطار الاطار عدسه عدسات
bike parts|freno~ cadena~ rueda~ neumátic~ sillín|frein~ chaîne~ roue~ pneu~ selle|freio~ travão travões corrente~ roda~ pneu~ selim|bremse~ kette~ reifen~ schlauch sattel rad räder|فرامل عجله عجلات اطارات سلسله
normal, usual|normal habitual|normal normale habituel~|normal habitual|normal~ üblich~|عادي عاديه معتاد
hours in words, with us||||| واحده ثانيه ثالثه رابعه خامسه سادسه سابعه ثامنه تاسعه عاشره الواحده الثانيه الثالثه الرابعه الخامسه السادسه السابعه الثامنه التاسعه العاشره النصف والنصف الربع والربع بنا لنا عندنا الينا معنا منا اليك لك
lithium, off we go|litio plomo arranca+|lithium plomb|lítio chumbo h hs|lithium blei los losgehen losgeht|ليثيوم رصاص
case, holiday|caso~ festivo~|cas congé~|caso~ folga~ feriado~|fall fälle ruhetag~ feiertag~|حاله حالات طوارئ طارئه طارئ عطله عطلتنا عطلات اجازه اجازتنا`.split('\n').map((l) => l.split('|'));
const five = (i) => FIVE.map((c) => [c[0], (c[i] || '').split(' ').filter(Boolean)]).filter((c) => c[1].length);

const list = (s) => s.split('\n').map((l) => { const [en, w] = l.split('|'); return [en, w.split(' ').filter(Boolean)]; });
// Amharic
const AM = list(`is, are|=ነው =ናት =ናቸው =ነን =ነች =ናችሁ =ነበር =ነበረ =ነበሩ =ነበረች =ይሆናል =ይሆናሉ =ሲሆን =ሆኖ =ከሆነ =ከሆኑ =የሆነ =የሆኑ =ስለሆነ =ስለሆኑ =ሆነ =እንዲሆን =መሆን =ሆነው =ሳይሆን =የሆነው =ነውና =ነዎት =መሆኑ =ነውም =ይሁን =ከሆነም =አይደለም =አይደሉም =አይሆንም =ካልሆነ =ያልሆነ =ያልሆኑ
there is, have|=አለ =አሉ =አለን =አሏት =አለው =አላት =አላቸው =አለዎት =አላችሁ =ያለ =ያለው =ያሉ =ያላቸው =ያለዎት =ካለ =ካለዎት =ካላችሁ =ካላቸው =ያለን =የለም =የለንም =የለውም =የለዎትም =የሉም =የሉንም =የለበትም =የላቸውም =የላትም =የሌለ =የሌለው =ከሌለ =ከሌለዎት =ስላለን =አለበት =አለብዎት =አለባቸው =አለባችሁ =አሉን =ያለበት =ያሉት =ስላለ =ሲኖር =የሌላቸው =የማይገኝ
want, need|=ይፈልጋል √ፈልግ =ያስፈልጋል =ያስፈልግዎታል =አያስፈልግም =አያስፈልግዎትም =ያስፈልጋቸዋል =የሚያስፈልግ =የሚያስፈልገው =ያስፈልጋሉ =የሚያስፈልጉ =አያስፈልጋቸውም =ያስፈልጋታል =ያስፈልገዋል =ግዴታ =የግድ =ከፈለጉ =ቢፈልጉ
can|=ይቻላል =አይቻልም =ይችላሉ =ይችላል =አይችልም =አይችሉም =እንችላለን =አንችልም =ከቻሉ =ከተቻለ =የሚቻል =የሚቻለው =ትችላለህ =ትችላላችሁ =ትችላለች =መቻል =የማይቻል =ይቻል =አይቻልምና =ሊቻል =የሚችሉ =የሚችል =የሚችሉት =የሚችለው
one, two, three|አንድ አንዱ አንዷ ሁለት ሦስት ሶስት አራት አምስት ስድስት ሰባት ስምንት ዘጠኝ አሥር አስር =አስራ =አሥራ ሃያ ሀያ ሠላሳ ሰላሳ አርባ ሃምሳ ሀምሳ ስልሳ ሰባ ሰማንያ ዘጠና መቶ ሺህ ሺ ሁለቱ ሦስቱ =ሁለቱም =በመቶ ደርዘን ጥንድ ግማሽ ሩብ ሙሉ
first|አንደኛ ሁለተኛ ሦስተኛ ሶስተኛ የመጀመሪያ መጀመሪያ መጨረሻ የመጨረሻ አራተኛ ኛ
and, or, but|=እና =ና =ወይም =ወይንም =ግን =ነገር =ነገርግን =እንዲሁም =ደግሞ =ሆኖም =ስለዚህ =ስለዚህም =ምክንያቱም =እንጂ =ከዚያ =በተጨማሪ =ይልቅ =ቢሆንም =ብቻ =ብቻም =እንኳን =እንደ
to, from, in, on|=ከ =ለ =በ =የ =እስከ =ድረስ =ጀምሮ =ወደ =ስለ =ላይ =ታች =ውስጥ =ውስጡ =ውጭ =ውጪ =ውጭም =ጋር =መካከል =በኩል =ያለ =በስተቀር =በቀር =አንጻር =አማካኝነት =በላይ =በታች =ወዲያ =በኋላ =በፊት =ኋላ =ፊት =ጊዜ =ወቅት =ከዛ =ሳይጨምር =ጭምር =ሲደመር =ከዚህ =በዚህ =ለዚህ =የዚህ =ሳለ =ወዲህ
this, that|ይህ ይሄ =ይህን =ይህም =ይኼ ያ ይህች እነዚህ እነዚያ =እሱ =እሷ =እነሱ =እነርሱ =እርሱ =እኛ =እርስዎ =እናንተ =እኔ =አንተ =አንቺ =ለእርስዎ =የእርስዎ =የእኛ =ለእኛ =የእናንተ =ለእናንተ =ለእሱ =ከእኛ =ከእርስዎ =በእኛ =ራስዎ =ራሱ =ራሳቸው =የራስዎ
all, every, other|ሁሉ =ሁሉም =ሁልጊዜ =ሁሌም =ሁሌ =በየ =በየቀኑ =በየሳምንቱ =በየወሩ =በየዓመቱ =ለእያንዳንዱ =እያንዳንዱ =እያንዳንዳቸው =ሁሉንም =ሁሉን ሌላ ሌሎች =ሌላው =አንዳንድ =አንዳንዴ =ማንኛውም =ማንኛውንም =ለማንኛውም =ማንም =ምንም =ምንምን ቀሪ =የቀረው =የቀረውን =የቀሩት =የተቀረው =ብዙ =ብዙዎቹ =አብዛኛው =አብዛኛዎቹ =ጥቂት =ትንሽ =በሙሉ =ሙሉ =የተለያዩ =የተለያየ ተመሳሳይ
what, how|=ምን =ስንት =የት =መቼ =እንዴት =ማን =ለምን =የትኛው =የትኛውም =ምንድን =እንደዚህ =እንዲህ =እንዲሁ =እንደሚከተለው =ያህል =የሚያህል =ገደማ =አካባቢ =በግምት
yes, no|=አዎ =አዎን =አይ =አይደለም =የለም =እሺ =ይቅርታ =እባክዎ =እባክዎን =እባካችሁ =ሰላም =እናመሰግናለን =አመሰግናለሁ =እንኳን =ደህና =መልካም
time|ሰዓት ሰአት ደቂቃ ቀን ዕለት እለት ሳምንት ወር ዓመት አመት ጠዋት ጧት ቀትር ከሰዓት ምሽት ማታ ሌሊት እኩለ ንጋት ረፋድ ጊዜ =ዛሬ =ነገ =ትናንት =አሁን =አሁንም =ቶሎ =ወዲያው =ወዲያውኑ =ዘወትር ቀናት ሰዓታት ወራት ዓመታት ሳምንታት ደቂቃዎች =ከሰዓት =በቅርቡ =በዕለቱ =በእለቱ =በተመሳሳይ =በቀጣዩ =በሚቀጥለው =ሲደርስ =እንደገና =ዓመታዊ =ወርሃዊ
weekdays|እሁድ እሑድ ሰኞ ማክሰኞ ረቡዕ ረቡእ ሐሙስ ሀሙስ ዓርብ አርብ ቅዳሜ =ቅዳሜና =እሁድና በዓል በዓላት የሥራ
months|መስከረም ጥቅምት ኅዳር ህዳር ታኅሣሥ ታህሳስ ጥር የካቲት መጋቢት ሚያዝያ ግንቦት ሰኔ ሐምሌ ሀምሌ ነሐሴ ነሀሴ ጳጉሜን ጳጉሜ ጃንዋሪ ጃኑዋሪ ፌብሩዋሪ ማርች ኤፕሪል ሜይ ጁን ጁላይ ኦገስት ሴፕቴምበር ኦክቶበር ኖቬምበር ዲሴምበር ገና ፋሲካ ጥምቀት መስቀል
open, closed|ክፍት ዝግ √ክፍት √ዝጋ =ክፍትና =እንዘጋለን =ይዘጋል =ይዘጋሉ =አንዘጋም =እንዘጋ =የምንዘጋው =የምንዘጋበት =ዝግነው መክፈቻ መዝጊያ
work|ሥራ ስራ √ስር √ሥር =እንሠራለን =እንሰራለን =ይሠራል =ይሰራል =አንሠራም =አንሰራም =የምንሠራው =የምንሰራው =የተሠራ =የተሰራ =የተሠሩ =የተሰሩ =ይሠራሉ =ይሰራሉ =ሲሠራ =መሥራት =መስራት =ለማሠራት =ለማሰራት =የሚሠራው =የሚሰራው =የሚሠሩት =የሚሰሩት =ይሠራ =ሠርተን =ሰርተን =ተሠርቶ =ተሰርቶ =አይሠራም =አይሰራም =የሚሠራ =የሚሰራ =የምንሠራ =የምንሰራ =በእጅ =የሥራ =የስራ ሠራተኛ ሰራተኛ ሠራተኞች ሰራተኞች =የሚሠሩ =የሚሰሩ =ትሠራለች =ትሰራለች =አይሠሩም =እናሠራለን
price, cost, money|ዋጋ ብር ገንዘብ ክፍያ ሂሳብ ሒሳብ ወጪ ቅናሽ ታሪፍ ጥሬ =በጥሬ =በነፃ =በነጻ ነፃ ነጻ =ተጨማሪ ጭማሪ ድምር =በድምሩ =ጠቅላላ =ጠቅላላው √ዋጣ =ያወጣል =ያወጣሉ =ያስወጣል ቀብድ ቅድሚያ =በቅድሚያ =አስቀድሞ =አስቀድመው =ቀድመው
pay|√ክፍል =ይከፍላሉ =ይከፈላል =መክፈል =ክፍያ =የሚከፈለው =ከፍለው =አከፋፈል ክፍያዎች =ይከፈል =ሲከፍሉ
bank, card, transfer|ባንክ ካርድ ካርዶች ዝውውር ማስተላለፊያ ማስተላለፍ ሞባይል ቼክ ቴሌብር =ሲቢኢ =ሲቢኢብር ዲጂታል √ልልፍ =ማዛወር =ማስተላለፍ =ያስተላልፉ
accept, allow|√ቅብል =አንቀበልም =እንቀበላለን =የምንቀበለው =የምንቀበል =ይቀበላል =ይፈቀዳል =አይፈቀድም =የተፈቀደ =የተከለከለ =ተከልክሏል =ክልክል √ፍቅድ
buy, sell, order|√ግዛ √ሽጥ =ይገዛሉ =የገዙት =የገዙ =ከገዙ =ሲገዙ =መግዛት =ለመግዛት =እንሸጣለን =አንሸጥም =ይሸጣል =የሚሸጥ =የተሸጠ =የሚሸጠው =ይሸጣሉ =የገዙትን =አንገዛም =እንገዛለን =ገዝተው ትዕዛዝ ትእዛዝ ትዕዛዞች ትእዛዞች ሽያጭ ግዢ ግዥ √እዝዝ √አዝዝ =ይዘዙ =ያዙ =ሲያዙ =ካዘዙ =በትዕዛዝ =የታዘዘ =እናዝዛለን =ማዘዝ =ለማዘዝ ገዢ ሻጭ ደንበኛ ደንበኞች =ያዘዙት =ይታዘዛል =የታዘዙ
sold out|=አልቋል =አልቀዋል =ያለቀ =ያለቁ =አለቀ =አልቆ =አልቋልና √እልቅ =ያልቃል =ጨርሰናል =ተሸጦ =አላለቀም =ክምችት
come, go, arrive|√ምጣ √ድርስ =ይመጣል =ይመጣሉ =የሚመጣው =የሚመጣ =ሲመጣ =ሲመጡ =መምጣት =ይምጡ =ከመጡ =ይመጡ =መጥተው =አምጡ =ይዘው =ይደርሳል =ይደርሳሉ =የሚደርሰው =ሲደርስ =ለመድረስ =ደርሶ =ይደርስዎታል √ሄድ √ሂድ =መሄድ =ይሂዱ =አንሄድም =እንሄዳለን መምጫ
deliver, send, bring|ማድረስ ማድረሻ ማድረሱ መላኪያ መላክ ማምጣት √ልክ =እናደርሳለን =አናደርስም =የምናደርሰው =የምናደርስ =ያደርሳል =የሚደርስ =እናመጣለን =እናመጣልዎታለን =እንልካለን =አንልክም =የምንልከው =ማድረስም =ይላካል =ይላካሉ =እናደርስልዎታለን =ለማድረስ =ቤትዎ =ቤታችሁ =አድርሰን =አናመጣም =እናደርስልዎ =የሚያደርስ =እንልክልዎታለን =የማድረሻ =የማድረስ =ያመጣሉ =ያመጡ =ያምጡ
return, change|√ምልስ √ቅይር =መመለስ =ይመልሱ =መልሰው =አይመለስም =ይመለሳል =ይመለሳሉ =አይመለሱም =የሚመለሰው =እንመልሳለን =አንመልስም =መቀየር =ይቀየራል =አይቀየርም =እንቀይራለን =ለመመለስ =ለመቀየር =መለዋወጥ =ሲመልሱ =ተመላሽ =ከመለሱ =አይቀየሩም =የተመለሰ =ይመለስልዎታል
give, take|√ስጥ √ውስድ √ይዝ =እንሰጣለን =አንሰጥም =ይሰጣል =ይሰጣሉ =የምንሰጠው =ይወስዳል =ይወስዳሉ =የሚወስደው =ይፈጃል =ይፈጃሉ =የሚፈጀው =መውሰድ =ይውሰዱ =ይያዙ =ለመውሰድ =መያዝ =ይዞ =የሚይዘው =የሚይዝ =ይይዛል =የያዘ =ያዘ =የያዙ =የሚሰጥ =የሚሰጠው =ያገኛሉ =ይገኛል =ይገኛሉ =የሚገኘው =የሚገኝ =የሚገኙት =አይገኝም =አይገኙም =እንገኛለን =ማግኘት =ለማግኘት √ግኝ =የምንገኘው =ያገኙናል =ያግኙን
say, ask, see|=ይበሉ =ይላል =ማለት =ይንገሩን =እንነግርዎታለን √ንግር √ጥይቅ =ይጠይቁ =ለመጠየቅ =ይጠየቃል =ሲጠይቁ √ይይ =ማየት =ሲያዩ =ስናየው =ይመልከቱ =ለማየት =አይተን =እናያለን =ካየን =ያሳዩ =ማሳየት =ሲያሳዩ =ካሳዩ √ውቅ =ማወቅ =ለማወቅ =ያውቃሉ
call, write, number|√ድውል =ይደውሉ =ይደውሉልን =በመደወል =መደወል =ይደውላሉ =እንደውላለን =ለመደወል ስልክ ቁጥር ኢሜይል ኢሜል መልእክት መልዕክት =ይጻፉ =ይጻፉልን =ይላኩ =ይላኩልን √ጽፍ አድራሻ ዌብሳይት ድረ ድረገጽ ገጽ ቴሌግራም =ያነጋግሩን =በስልክ
place|ቤት ሱቅ ሕንፃ ህንፃ ሕንጻ ህንጻ ፎቅ ምድር መንገድ ጎዳና አጠገብ አጠገቡ ጎን ጎኑ ጀርባ ፊትለፊት =ለፊት =ፊት =ከፊት =ከኋላ አካባቢ ቦታ ከተማ ከተሞች ክልል ክልሎች ሠፈር ሰፈር ገበያ አደባባይ ጣቢያ ድልድይ ማዕከል ኢትዮጵያ አዲስ አበባ =አቅራቢያ =ቅርብ =ሩቅ =እዚህ =እዚያ =ግራ =ቀኝ =ማዶ በር ቅርንጫፍ ቢሮ ሆቴል ምግብቤት ፋርማሲ ሳሎን መደብር ክሊኒክ ትምህርት ቤተክርስቲያን መስጊድ ዩኒቨርሲቲ አየር ማረፊያ ኤርፖርት =ታክሲ መኪና አውቶቡስ ማቆሚያ =የውጭ ሀገር አገር
near, next to|=ቅርበት =በቅርብ =አጠገባችን =ጎረቤት
size, colour, new|መጠን መጠኖች ቀለም ቀለሞች ዓይነት አይነት ዓይነቶች ልክ =በልክ ትልቅ ትላልቅ ትንሽ ትናንሽ ትንሹ ትልቁ መካከለኛ ረጅም ረዥም አጭር ሰፊ አዲስ አዳዲስ አሮጌ ያገለገለ ያገለገሉ =ጥቅም =አገልግሎት ቀይ ሰማያዊ አረንጓዴ ጥቁር ነጭ ቢጫ ግራጫ ቡናማ ወርቃማ ሮዝ ጥሩ ንጹህ ንፁህ ሙቅ ቀዝቃዛ ደረቅ ርጥብ ጥራት ርዝመት ክብደት ከፍተኛ ዝቅተኛ =ከፍተኛው =ዝቅተኛው =ርካሽ =ውድ
service, booking|አገልግሎት አገልግሎቶች ቀጠሮ ቦታማስያዝ =ማስያዝ =ያስይዙ =ሳይያዙ =ማስያዣ =ይያዛል =ለማስያዝ =ያስያዙ =ማስያዝም ምዝገባ √ምዝግብ =ይመዝገቡ =ይመዘገባሉ ዝግጅት ዝግጁ √ዝግጅ =እናዘጋጃለን =ይዘጋጃል =ተዘጋጅቶ =ለማዘጋጀት =የሚዘጋጀው =ፕሮግራም ጥቅል
receipt, warranty, repair|ደረሰኝ ዋስትና =ጥገና √ጥግን =እንጠግናለን =አንጠግንም =ይጠገናል =መጠገን =የተሰበረ =ተሰበረ =ጉዳት =ጉዳቱ =የተጎዳ =ብልሽት =የተበላሸ =ከተበላሸ =ቢበላሽ =መለዋወጫ መታወቂያ ሰነድ ማዘዣ =የሐኪም =የሀኪም ሐኪም ሀኪም ዶክተር
people|ሰው ሰዎች ልጅ ልጆች ሕፃን ህፃን ሕፃናት ህፃናት ወንድ ወንዶች ሴት ሴቶች አዋቂ አዋቂዎች ተማሪ ተማሪዎች እንግዳ እንግዶች ባለቤት ቤተሰብ ቡድን አባል አባላት አስተማሪ መምህር ነዋሪ =ነፍሰ =ጡር ሙሽራ ሙሽሪት ዕድሜ እድሜ =በላይየሆኑ =ለሰዎች
food|ምግብ ምግቦች መጠጥ ቁርስ ምሳ እራት ቡና ሻይ ውሃ ወተት ሥጋ ስጋ ዳቦ እንጀራ ሽሮ ክትፎ ዶሮ ወጥ ዓሣ አሳ እንቁላል ቅቤ አይብ ስኳር ጨው በርበሬ ቅመም ማር ጤፍ ሩዝ ፓስታ አትክልት ፍራፍሬ ጭማቂ ኬክ ኬኮች ጾም የጾም ፍስክ ሰሃን ሳህን ሲኒ ኩባያ ጠርሙስ =የተቆላ =ያልተቆላ =የተፈጨ ኦቾሎኒ ለውዝ አለርጂ =ይዟል =ይዘዋል =አይዝም =የለበትም =ይቀርባል =ይቀርባሉ =የሚቀርበው =እናቀርባለን =አናቀርብም =ይጨምራል =ይጨምራሉ =አይጨምርም =ያካትታል =አያካትትም =የተካተተ =ተካትቷል =አልተካተተም √ጭምር ምናሌ
clothes|ልብስ ልብሶች ቀሚስ ቀሚሶች ሸሚዝ ሸሚዞች ሱሪ ጫማ ጫማዎች ነጠላ ነጠላዎች ሻርፕ ሻርፖች ጃኬት ኮት ሱፍ ሐር ሀር ጥጥ ቆዳ ጨርቅ ጥልፍ ጥበብ ሐበሻ ሀበሻ =ባህላዊ ባህል ቦርሳ ቀበቶ ሹራብ ካልሲ ካልሲዎች ስፌት =ይሰፋል =እንሰፋለን =መስፋት =ለማሳጠር =ማሳጠር =ያልተለበሰ =ያልለበሱት =የለበሱት =የተሸመነ =በእጅየተሸመነ =የተሸመኑ
house things|ጠረጴዛ ወንበር ወንበሮች ሶፋ ሶፋዎች አልጋ አልጋዎች ፍራሽ ምንጣፍ መጋረጃ መብራት ሻማ ሻማዎች ቅርጫት ቅርጫቶች ጀበና ጀበናዎች ማሰሮ ድስት ሸክላ =የሸክላ እንጨት ብረት መስታወት ብርጭቆ ወርቅ ብር ፕላስቲክ ወረቀት ሳጥን ሳጥኖች ካርቶን ከረጢት ፓኬት ፓኬቶች እሽግ ስጦታ ስጦታዎች መጠቅለያ =እንጠቀልላለን =ለመጠቅለል =መጠቅለል =የሚጠቀለል =መጠቅለያው ቁልፍ ሰሌዳ ዕቃ እቃ ዕቃዎች እቃዎች ምርት ምርቶች ንብረት =መቀመጫ =ባለ
electronics|ኮምፒውተር ላፕቶፕ ላፕቶፖች ቴሌቪዥን ቻርጀር ባትሪ ስክሪን ገመድ ኬብል ጆሮ ማዳመጫ ካሜራ ማስታወሻ =ሜሞሪ =ፓወር =ዋይፋይ ኢንተርኔት ስልኮች ሶፍትዌር መተግበሪያ ሲም =የኃይል =ቲቪ
beauty, health|ፀጉር ጸጉር ሹሩባ =መቆረጥ =መቁረጥ =ቁርጥ =ማቅለም ቅንድብ ጥፍር ጥፍሮች ሜካፕ ሻምፑ ማሳጅ ማኒኪውር ፔዲኪውር ፊት መድኃኒት መድሃኒት መድኃኒቶች መድሃኒቶች ሳሙና ቅባት ክሬም ሽቶ ጤና =ቫይታሚን ክኒን ሽሮፕ ምርመራ =ያለሐኪም =ያለማዘዣ
wash, clean|√እጥብ √ጥብ =ማጠብ =ይታጠባል =እናጥባለን =ለማጠብ =ይታጠቡ =ታጥቦ =ማጽዳት =ማፅዳት =እናጸዳለን =ይጸዳል =ንጽህና =ለመተኮስ =መተኮስ =ይተኮሳል =ተኩስ
begin, end|√ጅምር =ይጀምራል =ይጀምራሉ =የሚጀምረው =የሚጀምር =ይጨርሳል √ጭርስ =ይጠናቀቃል =ያበቃል =የሚያበቃው =ያልቃል =ሲጀምር =ይቆያል =ይቆያሉ =የሚቆየው =የሚቆይ =ቆይታ √ቆይ =ይቆዩ =መቆየት =ይካሄዳል =ይከናወናል
use, make|√ጥቅም =ይጠቀሙ =መጠቀም =እንጠቀማለን =የሚጠቅም =ይጠቅማል =ተጠቅመው =በመጠቀም =ለመጠቀም √ድርግ =ያድርጉ =ማድረግ =እናደርጋለን =ይደረጋል =ይደረግ =አድርገው =አናደርግም =ሲያደርጉ =ያደርጋል =ይደረጋሉ =የሚደረግ =የተደረገ
depends|=ይወሰናል =እንደየ =እንደሁኔታው =የሚወሰነው =የሚወሰን =ይለያያል =ይለያያሉ =የሚለያይ =እንደመጠኑ =መሠረት =መሰረት
measures|ኪሎ ኪሎግራም ግራም ሊትር ሜትር ሴንቲሜትር ሳንቲም =ሳሜ =ሴሜ ፍሬ ቁራጭ ክፍል ክፍሎች እጥፍ =በመቶኛ =በአንድ =ለአንድ =ለሁለት =በሁለት =ለእያንዳንዳቸው =ሰዎችን
lesson|ትምህርት ኮርስ ክፍለጊዜ ፈተና መንጃ ፈቃድ ንባብ ጂም ስልጠና ሥልጠና =መግቢያ =መውጫ =መግባት =ይገባል =መውጣት ቲኬት ትኬት ገንዳ ሳውና ዮጋ
condition|ሁኔታ ሁኔታዎች =ቅድመ =እስካለ =እስካሉ =ካላ =ከዚያም =እንደተጠበቀ =በተለይ =በተለምዶ =አብዛኛውን =ብዙውን =ያልተጠቀሙበት =ያልተጠቀሙበትን =ያልተከፈተ =ካልተከፈተ =ያልተነካ =ኦሪጅናል =ዋናው =ልዩ =ተራ =መደበኛ =የተወሰነ =የተወሰኑ
begin at (a price)|=ዳር ዳርቻ =ዳርም =ይነሳል =ይነሳሉ =የሚነሳው =የሚነሳ
teach, learn|=እናስተምራለን =አናስተምርም =የምናስተምረው =ያስተምራል =ያስተምራሉ =መማር =ይማራሉ =ለመማር =ማስተማር =ይማሩ =ሲማሩ =ተምረው
half, quarter|ተኩል ሩብ እኩል
that will be, will do|=የሚሆን =የሚሆኑ =የሚሆነው =ቢሆን =ቢሆኑ =ከሚሆን =ለሚሆን =ለሆኑ =ስለሆንን =ሆነን =ሲሆኑ =እንሆናለን =ይሆንልዎታል =ይሁንልዎ =መሆንዎን =ነበርን =ሆነዋል =ሆኗል
in that same|=በዚያው =እዚያው =እዚሁ =በዚሁ =ያው =ይኸው =ይህንን =ያንን =እነዚህን =ከእነዚህ =በእነዚህ
try|√ሞክር =መሞከር =ይሞክሩ =ለመሞከር =ሞክረው =ሙከራ =የሙከራ =ይሞከራል
first, beforehand, a little|=ቀደም =ብለው =ብሎ =ብለን =አስቀድመን =በቅድሚያም
rent|=እናከራያለን =አናከራይም =ይከራያሉ =ይከራያል =መከራየት =ለመከራየት ኪራይ =የምናከራየው =ሲከራዩ =የተከራዩት =ኪራዩ =ያከራያል
choose, better|=ከመረጡ =ይምረጡ =ይመርጣሉ =መምረጥ =ለመምረጥ ምርጫ =የመረጡት =የሚመርጡት =መርጠው =ይሻላል =የተሻለ =ይበልጥ =ያምራል =ይመቻል =ይመችዎታል =በሚመችዎት =የሚመችዎት =የሚመች =ያግዛል =እመክራለሁ =እንመክራለን =ይስማማል =ይስማማዎታል
rest, prayer|እረፍት ዕረፍት ጸሎት ጾመኛ ሶላት
driver, fuel, vehicle|ሹፌር ነዳጅ ሚኒባስ ሞተር ሞተርሳይክል ብስክሌት ጎማ ፍሬን ዘይት አላይመንት ሞተሩ ጋራዥ =እንጎትታለን =አንጎትትም =ይጎተታል =ከቆመ =ቆሟል ማመላለሻ ሻንጣ ጉዞ ጉብኝት መነሻ መድረሻ
cancel|√ስርዝ =ከሰረዙ =ሲሰርዙ =ይሰረዛል =መሰረዝ =ከተሰረዘ =ይሰርዙ =ለመሰረዝ =ቢሰርዙ =ሳይሰረዝ
at least, at most|=ቢያንስ =ቢበዛ =ቢያንስም =አይበልጥም =አይበልጡም =ከሚበልጥ =የሚበልጥ =የሚበልጡ =ያነሰ =ያነሱ =ከዚህበላይ =ከፍ =ዝቅ =ሲል =ሲበልጥ =ካነሰ =ከበለጠ
name|ስም =ስምዎን =ስማችን
late|=ከዘገዩ =ዘግይተው =ይዘገያል =መዘግየት =ካልዘገዩ =ቢዘገዩ =ዘገየ =አይዘገይም =ከዘገየ
give, serve|=ልንሰጥ =መስጠት =ለመስጠት =ሰጥተው =እንሰጥዎታለን =እንሰጦታለን =ይስጡ =ይስጡን =ይሰጡናል =የምንሰጣቸው =የተሰጠ =አይሰጥም =ሰጥተን =እንሰጣችኋለን =አይሰጡም
come, bring|=ቢመጡ =መጥተን =መጥተው =ሲመጡም =ይምጣ =እንዲመጣ =ካመጡ =ሲያመጡ =ቢያመጡት =ቢያመጡ =ይዘውልን =ይዘውት =ያምጡልን =ማምጣት =ለማምጣት =አምጥተው =እንመጣለን =አንመጣም =ና =ኑ =ይመጣልዎታል
reach you|=ሲደርስልዎ =እንዲደርስልዎ =ይደርስልዎታል =ሲደርስዎ =ካልደረሰዎት =ሲደርሰዎት =ሲደርስልዎት =ደረሰ =ለደረሰ =ከደረሰ =ይደርሰዎታል =ከመድረሱ
use, not use|=ካልተጠቀሙበት =ያልተጠቀሙ =ይጠቀማል =ይጠቀማሉ =የተጠቀሙ =ከተጠቀሙ =የምንጠቀመው =የምንጠቀም =አንጠቀምም =የሚጠቀሙ
write to us|=ሊጽፉልን =መጻፍ =እንጽፋለን =ይጽፋሉ =ጽሑፍ =ጽሁፍ =በጽሑፍ
call us, let us know|=ሊደውሉልን =ደውለው =ቢደውሉ =ከደወሉ =ይደውላል =ደውሉ =ደውሉልን =ያሳውቁን =ካሳወቁን =ማሳወቅ =ለማሳወቅ =እናሳውቅዎታለን =ያሳውቁ =ቢያነጋግሩን =ያነጋግሩ =ማነጋገር =ይነግርዎታል =ይነግሩዎታል =ይንገሩ =ንገሩን
round, person each|ዙር ነፍስ =ወከፍ =በነፍስ ሰው
cooked, raw, crushed|=በስሎ =የበሰለ =ይበስላል =ጥሬው =እንቆላለን =እንፈጭልዎታለን =እንፈጫለን =ይፈጫል =ይቆላል =የተጠበሰ =ጥብስ =የተቀቀለ =ቅመም
pattern, shape, model|ጥለት ቅርጽ ቅርፅ ሞዴል ዲዛይን ሥዕል ስዕል ፎቶ ፎቶዎች ቪዲዮ ጽሑፍ
percent|ፐርሰንት ፐርሰንቱ =መቶኛ
fridge, tools|ማቀዝቀዣ ማብሰያ ማጨሻ እጣን ዕጣን ምጣድ መቁረጫ ጄነሬተር ጄኔሬተር ዋት ኪሎዋት ጀሪካን ቡፌ ሐብል ሀብል ቀለበት ጉትቻ ድንኳን ሸራ ዘንግ ዘንጎች ጡጦ ጣሳ መያዣ መግጠሚያ መከላከያ ማስተካከያ ማስዋቢያ ማከማቻ ፓነል
lower, less|=ቀንሷል =ይቀንሳል =ይቀንሳሉ =እንቀንሳለን =የተቀነሰ =ተቀንሶ =ቀንሶ =አንቀንስም =ሲቀነስ
hundred kilos, kinds of measure|ኩንታል ሚሊ ሚሊሊትር ኤል ሴንቲ ኪሜ ካሬ
stop, stay, rest the night|=ማቆም =ማቆሚያም =ይቆማል =ማደር =አዳር =ካረፉ =ያርፋሉ =መልቀቅ =ይለቃሉ =ይልቀቁ =ክፍሉን =ይኖርብዎታል =ይኖርዎታል =ይኖራል =ይኖራሉ =አይኖርም =ይኖረዋል
all the numbers|ስድሳ ሰማንያ ዘጠና ሺው
the next day|=በማግስቱ =ማግስት =ዛሬውኑ =ዕለቱን =በዚያን =በዚህን =በዚያ =በዚያች
in, not in|=ተካቷል =ተካተዋል =አልተካተቱም =አይካተትም =ይካተታል =ያካተተ =የሚያካትት =የሚያካትተው =የሚጨምር =የሚጨምረው =ተጨምሮ =ሲጨመር =ይጨመራል =ይጨመራሉ =ሳይካተት =ጨምሮ =ጨምረው =ይጨምሩ
trade, licence|ንግድ ፈቃድ =የንግድ ውል ቫት =ታክስ ግብር ቲን
we show, offer|=የምናቀርበው =የምናቀርባቸው =የምናቀርብ =እናቀርብልዎታለን =አቅርቦት =ለማቅረብ =ማቅረብ
come in|=ይገባሉ =መግቢያው =ይግቡ =ገብተው =ሲገቡ =ለመግባት =ይገባዎታል =አይገባም
there is, that has|=ላሉ =ካሉ =ላለው =ላለ =ካላቸው =ለሌላቸው =ባለው =ያሉን =ያሉንም =የነበረ =ነበረን =ይኖረናል
covered, not covered|=አይሸፈንም =ይሸፈናል =ይሸፍናል =አይሸፍንም =ሽፋን =የሚሸፍነው =የተሸፈነ
very, for example, surely|=በጣም =ለምሳሌ =በእርግጥ =በርግጥ =እርግጥ =ጥሩም =ምናልባት =በትክክል =ትክክል =ትክክለኛ =ልክነው =በቀላሉ =ቀላል =አብሮ =አብረው =አብሮት =በጋራ =ብቅ =እስቲ =እንግዲህ =አመቺ =ቢቻል =ሳይቀር
sit well with|=ይጣጣማል =ይሄዳል =አብሮይሄዳል
help|=ላግዝዎት =ልርዳዎት =እናግዝዎታለን =እንረዳዎታለን =የምችለው =እችላለሁ =አልችልም =ለመርዳት =እገዛ =ድጋፍ =ይረዳል =ይረዳዎታል =ሊረዳዎ =ላስቀምጥልዎት =ላዘጋጅልዎት =እናስቀምጥልዎታለን =ላስይዝልዎት =እናስይዝልዎታለን =ልያዝልዎት
sorry, glad|=አዝናለሁ =እናዝናለን =ደስ =ይለናል =ይበላችሁ =ደስተኛ =ደስይለናል =እንኳንደህና =ምስጋና =ከታላቅ
sew, make tight or wide|=ለማሰፋት =ማሰፋት =ለማጥበብ =ማጥበብ =ለማስፋት =ማስፋት =ከጠበበዎት =ከሰፋዎት =ጠባብ =መሳቢያ =የተለበጠ =የተለበጠው =ለማስቀረጽ =ማስቀረጽ =የተሰፋ
charge a phone|=የቻርጅ =ቻርጅ =ማድረጊያ
renew, put right|=ማደስ =ለማደስ =ይታደሳል =እናስተካክላለን =ማስተካከል =ይስተካከላል =ለማስተካከል =እንገጥማለን =እንገጥምልዎታለን =መግጠም =ይገጠማል =ገጥመን
expire|=የሚያልቅ =የሚያልቀው =ሲያልቅ =ካለቀ =አያልቅም =እስኪያልቅ =ጊዜያለፈበት
we receive you|=እንቀበልዎታለን =ተቀብለን =ይቀበላሉ =መቀበል =ለመቀበል =የምንቀበላቸው =ይቀበሉ
number in order|=ስንተኛ =ስንቱ =ስንትም ቁጥሩ
empty, full|ባዶ =ሞልቷል =የሞላ =ተሞልቷል =ሙሉውን
baby, father, mother, friend|ወላጅ ወላጆች አራስ አባት እናት ወንድም እህት ጓደኛ ጓደኞች ባል ሚስት ልደት ሰርግ ሠርግ ለቅሶ አያት ዘመድ አጎት አክስት
advice, talk|ምክክር ምክር =ይምከሩን =ውይይት
make beautiful|=ለማስዋብ =ማስዋብ =ይዋባል
animals|ውሻ ድመት በሬ በግ ፍየል ላም =ክትባት እንስሳ እንስሳት
play|=እናጫውታለን =ይጫወታሉ =መጫወት ጨዋታ ጨዋታዎች ሙዚቃ ፊልም
waiter, guard|አስተናጋጅ ጠባቂ ዘበኛ አስተዳዳሪ ሥራአስኪያጅ =ሹም
we wait for you|=እንጠብቅዎታለን =ይጠብቁ =ይጠብቃል =እንጠብቃለን =መጠበቅ =ይጠበቅብዎታል =ይጠበቃል =አይጠበቅም
fence, garden|አጥር አትክልትቦታ ችግኝ ችግኞች ዛፍ አበባ አበቦች ተራራ ሐይቅ ወንዝ =የአበባ
order, hold|=ቢያዙ =ተይዟል =ተይዘዋል =ያልተያዘ =ያስያዙት =ይይዙ =ይያዝልዎት =የያዙት =ሳያስይዙ =ቦታዎን =ማስያዝዎ
which|=የቱን =የቱ =የትኛውን =የትኞቹ =የትኞቹን =ማንን
hurry|=አይቸኩሉ =በፍጥነት =ፈጣን =አይጨነቁ =ችግር =የለውምና
body, lotion|ሰውነት ሎሽን ጥርስ ጥርሶች ዓይን አይን መነጽር መነፅር እጅ እግር ራስ ሆድ ወገብ ቆዳው ጺም ፂም =ሕመም =ህመም ሕመምተኛ
enough|=ይበቃኛል =ይበቃል =በቂ =አይበቃም =ይበቃዎታል
custom, ceremony|ሥነ ሥርዓት ሥነሥርዓት ዝግጅቶች ስብሰባ ምረቃ
not wash|=አናጥብም =አይታጠብም =ታጥበው =የታጠበ =ይታጠባሉ
since, of our making|=ስለምንሰራ =ስለምንሠራ =ስንልክ =ስንመጣ =እየሰራን =እየሠራን =ስንሰራ =የምንልክ =ስንከፍት =ከፍተን =ዘግተን =ስለምንዘጋ =ስንዘጋ
begin|=እንጀምራለን =ጀምሯል =ይጀመራል =ለመጀመር =መጀመር =ከጀመረ =ሲጀመር =አልጀመረም
receive, after receiving|=ከመረከብዎ =ሲረከቡ =መረከብ =ርክክብ =ይረከባሉ =ከተረከቡ =በተረከቡ
words for sums|=በአጠቃላይ =በድምሩም =ሒሳቡ =ይሆናልና =እያንዳንዱን =በእያንዳንዱ =ከእያንዳንዱ =ለሁለቱም =ለሁለቱ =ከሁለቱ =ሁለትም
no matter|=ቢሆንም =ሆነም =ምንምእንኳን =የትም =መቼም =የትኛዋም =ማናቸውም
we do not have|=አልያዝንም =የለንምና =አላገኘሁም =አልተጻፈም =አላውቅም =አላቀረብንም =አናውቅም =መረጃ =መረጃው =መልስ =ጥያቄ =ጥያቄዎ =ጥያቄዎን =ጥያቄዎች
verbs of doing|=የሚከራየው =የሚከራዩት =የሚከራይ =እንድናየው =እንድናይ =እንድንሠራ =እንዲያዩ =በጄል =ጄል ታንክ ሲሊንደር ሶኬት ፕሪዝ መሣሪያ መሳሪያ =ይረዳል =ይረዱ =እንረዳለን =አሉት =አለብን =ሳናይ =ሲመዘገቡ =መረጃዎን =መረጃዎም =ልዩነት =ልዩነቱ =ብዛት =ብዛቱ =ብዛትና =አልተወሰነም =ካጸደቁ =ማቅረቢያ =ማቅረቢያው =መናኸሪያ =መናኸሪያው =መኖ =ትሪ =ትሪው =እናጓጉዛለን =አናጓጉዝም =ይጓጓዛል √ውስድ √ስጥ √ቆርጥ √ቆጥር √ቀምጥ √ስርዝ √ብስል √ጥብስ √ቅቅል √ፍጭ √ቆይ √ጥብቅ √ድርስ √ጅምር √ጭርስ √ክፍት √ዝግ √ክፍል √ስብስብ √ዝርዝር √ልውጥ √ቅይር √ምልስ √ጥግን √ስፍ √ጥብብ √እጥር √ጥልቅ √ቅንስ √ጨምር √ድምር √ግምት √ምርጥ √ፈልግ √ሞክር √ውድድ √ልምድ √ምርቅ √ፍትን √ስልጥ √ውቅ √ድውል √ልክ √ንግር √ጥይቅ √ጽፍ √ንብብ √ፍርም √ምዝግብ √ቅብል √ርክብ √ይዝ √ሽጥ √ግዛ √ኮንትር √ክርይ √ውጣ √ግብ √ውርድ √ንሳ √ግኝ √ልይ √ስብር √ብልሽ √ጎድ √ጥፍ √ውድቅ √ልብስ √ትኩስ √ጽድ √ድርቅ √ምስል √ንድፍ √ሰይም √ሽፍን √ጥቅልል √እሽግ √ግጥም √ንቅል √ትክል √ሰክክ √ብርድ √ሞቅ √ፍልፍል √ፈጥን √ዘግይ √ሰብስብ √ቆርጥ √ንድድ √ጥርብ √ውልድ √ድግስ √ዝፍን √ጭፍር √ንዳ √እቅድ √ስምም √ፍቅድ √ክልክል √ሰርግ √ውስን √ንጻ √ቅርብ √ርቅ √ልብስ √ጥብቅ √ትርፍ √ጉብኝ √ዝውር √ጥምቅ √ብርዝ √ስንቅ √ሸምን √ፈትል √ቀልም √ቀይር √ሸኝ √ስድ √ስማ √ትው √ሞላ √ብዛ √እንስ √ሻል √ንቃ
keep, put|=እናስቀምጣለን =አናስቀምጥም =ያስቀምጡ =ይቀመጣል =ይቀመጣሉ =ማስቀመጥ =አስቀምጠን =ይቀመጥልዎታል
cut|=እንቆርጣለን =አንቆርጥም =ይቆረጣል =ቆርጠን =የተቆረጠ
hard, strong, soft|ጠንካራ ለስላሳ ከባድ ቀላል ወፍራም ቀጭን ቋሚ ጥልቅ ብርቱ ሹል ጣፋጭ መራራ ጎምዛዛ ቃሪያ ትኩስ እርጥብ ንጹሕ ቆሻሻ ደህና አደገኛ
post, letter, paper|ፖስታ ፖስተኛ ደብዳቤ ፋይል ፋይሎች ገጾች ገፅ መጽሐፍ መፅሐፍ መጻሕፍት ደብተር እስክርቢቶ እርሳስ ሽፋን መጠረዝ ህትመት ሕትመት ኮፒ ስካን ማተሚያ ማህተም ማኅተም ፊርማ
not taken, not used|=ያልተወሰደ =ያልተወሰዱ =ያልተከፈለ =ያልተነሳ =ያልታጠበ =ያልተጠገነ =ያልተመለሰ =የሌለበት =የሌለባቸው =የሌላቸው =የማይሸጥ =የማይጨምር =የማያስፈልግ =የማይመለስ
flight, tablet, insurance|በረራ ታብሌት ታብሌቶች ኢንሹራንስ ፓስፖርት ቪዛ አየር አውሮፕላን ተርሚናል ባቡር ትራንስፖርት መጓጓዣ
bleach, soap|በረኪና ኬሚካል ማለስለሻ ስፖንጅ ብሩሽ ፎጣ አንሶላ ትራስ ብርድልብስ ብርድ
languages|ፈረንሳይኛ እንግሊዝኛ አማርኛ ኦሮምኛ ትግርኛ አረብኛ ጀርመንኛ ስፓኒሽ ቻይንኛ ቋንቋ ቋንቋዎች
showroom, hall|ማሳያ አዳራሽ ግቢ ሰገነት ጓዳ ወጥ ቤት ወጥቤት ኩሽና መጋዘን ፋብሪካ እርሻ ድንበር ጣራ ጣሪያ ወለል ግድግዳ መስኮት ሊፍት ደረጃ ደረጃዎች ቤዝመንት ሜዳ
flowers, plants|ጽጌረዳ ፅጌረዳ ጽጌረዳዎች እቅፍ ዘር ዘሮች ቅጠል ሥር ማዳበሪያ ተክል ተክሎች
wine, beer|ወይን ቢራ አረቄ ጠጅ ጠላ ቸኮሌት ከረሜላ ብስኩት ኩኪስ ሚሪንዳ ሶዳ ለስላሳ አይስክሬም ሙዝ ብርቱካን ማንጎ ፓፓያ አቮካዶ ቲማቲም ሽንኩርት ድንች ካሮት ጎመን ሰላጣ ዝንጅብል ነጭሽንኩርት ሎሚ ምስር ሽምብራ አተር ባቄላ ስንዴ ገብስ በቆሎ ዘይት ኑግ ሰሊጥ ቆሎ ቂጣ ፒዛ በርገር ሳንድዊች ሾርባ ጥብስ ዱለት ቅንጬ ገንፎ ፍርፍር ቋሊማ ጨጨብሳ ፈጢራ
we agree|=እንስማማለን =ይስማሙ =ስምምነት =በስምምነት =ተስማምተን =ሳይስማሙ
we rest|=እናርፋለን =ያርፋል =አርፈን =በዕረፍት =እናርፍ
as it comes|=እንደሚመጣ =እንደሚሆን =እንደሚያስፈልግ =እንደሚከፈል =እንደፈለጉ =እንደተለመደው =እንደመጡ =እንዳይሆን =እንዲያውቁ =እንዲሰጥዎ =እንዲያመጡ =እንዲደርስ =እንዲሠራ =እንዲሰራ
not ask|=አይጠየቅም =አንጠይቅም =አይጠየቁም =አንጠይቅዎትም =ሳይጠየቁ =ይጠይቃል =እንጠይቃለን
not know|=ካላወቁ =የማያውቁ =ካላወቅን =የሚያውቁ =የታወቀ =ያልታወቀ
where you are|=ያሉበት =ያሉበትን =ባሉበት =የሚኖሩበት =የሚገኙበት =ያለበትን =በሚኖሩበት
take you|=ይወስድዎታል =ይወስድዎትና =እንወስድዎታለን =ይወሰዳል =ይወሰዳሉ =ሲወሰድ =ከወሰዱ =ሲወስዱ =ወስደው =ይውሰዱት
less, taken off|=ይቀነሳል =ይቀነስልዎታል =በቅናሽ =ቅናሹ =ሲቀነስልዎ
double, single|እጥፍ ድርብ ነጠላ ሁለትእጥፍ ሁለተኛው ሦስተኛው =በእጥፍ =ሁለቴ =አንዴ =ሦስቴ =አንድም =አንዱን =ሁለቱንም =አንዳቸውም =ብቻውን =ብቻዋን =ብቻዎን =ለብቻው =ለብቻ
in the same|=ያንኑ =ይህንኑ =ተመሳሳዩ =በተመሳሳይም =እኩል =እኩሌታ =እኩሌታው
hour of a day|=ሲነጋ =ሲመሽ =በጠዋቱ =በማታው =ቀኑን =ሌሊቱን =ሙሉቀን =ሳምንቱን =ወሩን =ዓመቱን =ቅዳሜንም =በሚቀጥለው =የሚቀጥለው =ቀጣዩ =ቀጣይ =ያለፈው =ባለፈው =ከዚህቀደም =በቀን =በሳምንት =በወር =በዓመት
of the shop|=ሱቃችንን =ደንበኞቻችን =ሠራተኞቻችን =ሰራተኞቻችን =ባለሙያ =ባለሙያዎች =ባለሙያው =ባለሙያዎቻችን =ቴክኒሻን =አናጺ =አናፂ =ቀለምቀቢ =ኤሌክትሪሻን =ልብስሰፊ =ሾፌር =ሾፌሩ =ተቆጣጣሪ =አማካሪ =ነርስ =አዋላጅ =ጠበቃ =ተርጓሚ =ካሜራማን =ፎቶአንሺ =ፎቶግራፈር =ዲጄ
size words|=ስፋት =ስፋቱ =ቁመት =ቁመቱ =ርዝመቱ =ውፍረት =ክብደቱ =ኢንች =ጫማ =ሴ.ሜ =ሴ =ሜ =ኪ =ሜትርካሬ =ካሬሜትር =ዲያሜትር =አቅም =ፍጥነት
paid parts|=ቀብዱ =ቀብዱን =ክፍያዎን =ክፍያውን =ግማሹ =ግማሹን =ሩቡ =ቅድመክፍያ =የመጀመሪያውን =ቀሪው =ሒሳብዎን =ሂሳብዎን =የሚከፈልበት =የሚከፍሉት =እንዲከፍሉ =የተከፈለ =ሳይከፈል =በክፍያ =ያለክፍያ =ተከፍሎ
broken, new one|=ተሰብሮ =ተሰብሮብኝ =ከተሰበረ =ሲሰበር =ቢሰበር =ይሰበራል =ተበላሽቶ =ከተበላሹ =ይበላሻል =በአዲስ =አዲሱን =ተለውጦ =ይለወጣል =መለወጥ =እንለውጣለን =ይለወጥልዎታል =ጉድለት =ስህተት
yes, of course|=በሚገባ =እንዴታ =በደስታ =እሺታ =ይቻላልና =መልካምቀን =ምሳሌ =ያማክሩን =ይምጡና =እንጠብቅዎታለን =ያስፈልግዎት =ያስፈልግዎ =ያስፈልገኛል =ያስፈልገናል
treat, look after|ሕክምና ህክምና በሽታ ሕመም ህመም =እናክማለን =አናክምም =የምናክመው =የምናክማቸው =እናሳክማለን =ይታከማል =አይታከምም =ማከም =ለማከም =እናሳድራለን =አናሳድርም =ያሳድራሉ =ማሳደር =ለማሳደር =የምናሳድረው =እንንከባከባለን
print, lend, widen|=እናትማለን =አናትምም =የምናትመው =ማተም =ለማተም =ይታተማል =አይታተምም =እናውሳለን =አናውስም =እናውስዎታለን =ማዋስ =እናበድራለን =አናበድርም =እናሰፋለን =እናሰፋልዎታለን =እናጠባለን =እናጠብልዎታለን =ማስፋት =ማጥበብ =ይሰፋል =ይጠባል
what we do, what it holds|=የምናጥበው =የምናጥብ =የምንገዛው =የምንሸጠው =የምንጠግነው =የምንቀይረው =የምናከራየው =የያዘ =የያዘው =የያዙ =የሚይዘው =የያዘች =አንቀይርም =አንመልስም
not yet done|=ያልበለጠ =ያልበለጡ =ያላለፈ =ያላለፈው =ያልተከፈተ =ያልተከፈተውን =ያልተጠቀሙበት =ያልተጠቀሙበትን =ባልተጠቀሙበት =ባልተጠቀሙበትም =ካልተጠቀሙበት =ያልለበሱት =ያልታጠበ
for you we wash, bigger|=እናጥብልዎታለን =እንጠግንልዎታለን =እንቀይርልዎታለን =እናትምልዎታለን =እንሠራልዎታለን =እንሰራልዎታለን =እናመጣልዎታለን =እናደርስልዎታለን =እናስይዝልዎታለን =እንገዛዎታለን
at our place|=ጋ =እኛጋ =እናንተጋ =እርስዎጋ =እኛዘንድ
frame, clear, animals|ፍሬም ግልፅ ግልጽ ጥንቸል ፈረስ አህያ ግመል በሬ ላም በግ ፍየል ድመት ውሻ ሌንስ መነጽር መነፅር ጎማ ፍሬን ፍሬሙ`);
// Afaan Oromo
const OM = list(`is, are|dha dhaa ti miti ture turan turte ta'+ ta'a ta'e ta'uu ta'anii ta'us ta'uunis ta'ee yoo ta'an ta'uun ta'ii ta'eef ta'aniif
there is, have|jir+ jira jiru jirti jirra jirtu jiran jiraa jiraata jiraatti jiraachuu hinjiru qab+ qaba qabna qabdu qabda qabu qabaachuu qabaatu qabaattan qabaatan qabaattu qabatee qabatanii qabatamaan qabaa qabamuu qabsiis+ qabatu qabatti qabatan qabachuu qabadhaa
want, need|barbaad+ barbaanna barbaadd+ barbaachis+ barbaachisa barbaachisaa barbaachisu barbaachistu fedh+ fedhii feetan feete dirqama
can|danda'+ dandeess+ dandeessu dandeessa dandeenya dandeenyu dandeetti danda'ama dandeessanii
one, two|tokko tokkoo tokkoof tokkoon tokkotti tokkotu tokkos tokkicha takka lama lamaan lamaa lamaaniif lamaanuu lamaanii lamatti lamaaf sadi sadii sadiin sadiif afur afurii afuriin shan shanii shanan ja'a jaha jahaan torba torbaa saddeet saddeetii sagal sagalii kudhan kudhanii kudha digdama digdamii soddoma soddomii afurtama afurtamii shantama shantamii jaatama torbaatama saddeettama sagaltama dhibba dhibbaa dhibbeentaa kuma kumaa walakkaa walakkaan guutuu guutuun darzana cimdii cimdiin
first|jalqab+ jalqaba jalqabaa jalqabni duraa tokkoffaa lammaffaa lammaffaan sadaffaa sadaffaan dhuma dhumaa dhumaaf isa xumuraa
and, or, but|fi f akkasumas yookaan yookiin ykn garuu kanaaf kanaafuu sababiin waan akka akkas akkasuma malee qofa qofaa qofaaf qofatti qofaan moo ammoo immoo dabalataan dabalataanis osoo utuu otuu yoo yommuu yeroo erga hamma hanga hangaa hangas haga itti ittiin itti-aansee isaan booda booddee
in, on, from, to|keessa keessaa keessaaf keessatti keessaan irra irraa irratti irraan irraas gara garaa garas bira biratti biraan jala jalatti ol olii oliif oliin olitti gadi gadii waliin wajjin wajjiin dura duratti duraan duuba duubaan duubatti gidduu gidduutti jidduu alaa ala alatti malees waa'ee dhaan dhaaf tti ni hin hinqabnu nu nuti nuuf nutti isin isinii isiniif isinitti isiniin isa isaa isaaf isaan isaanii isaaniif ishee isheen inni isaanitti kan kana kanaa kanaan kanatti kunis kun kunneen kanneen sun sana sanaa ani anaaf ofii ofiif of akkaataa
all, every, other|hunda hundaa hundaaf hundi hundumtuu hundaan mara martuu guutummaa tokkoo tokkoon tokkoontokko biraa biroo biroof biraatti kaan kaanis hafe hafee hafaa hafan hafte hafu hafes baay'ee baay'een baayyee baayyeen heddu xiqqoo muraasa muraasni adda addaa garaagaraa homaa homtuu eenyu eenyuyyuu kamiyyuu kamuu kamiifuu walfakkaata walfakkaatu wal
what, how|maal maali maaliif meeqa meeqaan yoom eessa eessatti akkam akkamitti akkamiin kam kami maaltu hangam hangami tilmaamaan naannoo
yes, no|eeyyee eyyee eeyyen lakki miti dhiifama maaloo galatoom+ galatoomaa akkam nagaa baga nagaan dhuftan tole gaarii
time|guyyaa~ guyyoota~ guyyaatti guyyaan torban~ torbee~ torbanitti ji'a~ ji'oota~ ji'atti ji'aan waggaa~ waggaatti waggoota~ sa'aatii~ sa'aatiitti sa'aatiin sa'a sa'aa daqiiqaa~ yeroo~ yeroodhaaf yerootti ganama~ ganamaan galgala~ halkan~ halkanii waaree~ har'a~ boru~ bor kaleessa~ amma~ ammaaf ammatti dafee dafnee yeroosuma battaluma battalumatti deebi'ee deebi'anii xumura~ dhihoo dhiyootti
weekdays|wiixata~ dafinoo~ kibxata~ facaasaa~ roobii~ kamisa~ jimaata~ sanbata~ dilbata~ guddaa~ ayyaana~ ayyaanota~ hojii~ ayyaanaa
months|amajjii~ guraandhala~ bitootessa~ ebla~ ebila~ eebila~ caamsaa~ waxabajjii~ adoolessa~ adooleessa~ hagayya~ fuulbana~ fulbaana~ onkololeessa~ sadaasa~ muddee~ qaammee~ genna qillee cuuphaa faasikaa irreecha
open, closed|bana~ banaa banaadha banaan ban+ bann+ bant+ bana'a bannee cuf+ cufaa cufaadha cufn+ cufna cufnu cufama cufame cufnee
work, make|hojj+ hojjet+ hojjenn+ hojjenna hojjenu hojjett+ hojii~ hojiin hojjetaa~ hojjettoot~ hojjettoota hojjatt+ hojjat+ tolch+ tolf+ tolfama tolfame qophaa'+ qophii~ qopheess+ qopheessina qophaa'aa hojjechiis+ hojjachiis+
price, money|gatii~ gatiin qarshii~ qarshiin birrii~ maallaqa~ mallaqa~ kaffaltii~ kaffaltiin baasii~ hir'ina~ hir'+ hir'isa hir'ifn+ gatii-hir'ina bilisa~ bilisaan tola tolaan dabalata~ dabalataa dabalataan ida'ama waliigala waliigalaan herrega~ callaa callaan callaadhaan harkaa harkaan liqii durgoo rakasa~ qaalii~ mi'aa~ xiqqaa~
pay|kaffal+ kaffala kaffaltu kaffaltan kaffalamu kaffalama kaffaluu kaffaluudhaan kaffalaa dursa~ dursaan durse dursee dursanii dursitanii durfannoo qabdii~
bank, card|baankii~ bankii~ dabarsa~ dabars+ dabarsuun kaardii~ kaardiin moobaayila~ moobaayilaan cheekii~ telebirriin telebirrii telebiriin elektirooniksii
accept, allow|fudh+ fudhann+ fudhanna fudhannu fudhat+ fudhata fudhatu fudhatama fudhatamu fudhatti fudhachuu simann+ simat+ hayyam+ hayyamama hayyamamaa hayyamamu dhorkaa~ dhowwaa~ dhorkaadha eeyyam+
buy, sell, order|bit+ bitaa bitan bitate bitatan bituu bitaman bitame bitatanii bitanne bitanna bitnu gurgur+ gurgurra gurgurru gurgurtaa~ gurguramu gurgurama gurgurame gurguramaniiru gurguramte ajaj+ ajaja~ ajajni ajajaan ajajan ajajoota ajajachuu ajajachuudhaan ajajaman ajajame ajajatan ajajattan maamila~ maamiltoota~ maamiltootaaf bittaa~
sold out|dhum+ dhumate dhumateera dhumatanii dhumataniiru dhumatte dhumatteetti dhumatee xumuram+ kuusaa~ kuusaatti
come, go, arrive|dhuf+ dhufa dhufu dhufaa dhufti dhuftan dhuftu dhufuu dhufan dhufe dhufee deem+ deemna deemnu ga'+ ga'a ga'u ga'ee gah+ gaha gahu gahuu gahaa gahan gaafa gahee geenya darb+ darbu darbe darbee
deliver, send, bring|geess+ geessina geessinu geessuu geessuun geessuuf geessitu geessisuu geessisuun geejjiba~ geejjibni geejjibaa erg+ erguu erguun ergina erginu ergaa~ ergaan ergama ergamu ergan ergitu fid+ fidna fidnu fiduu fidaa fiddan fidan fidanii fidee fidatan mana~ manatti manaa balbala~ dhaqqab+ dhaqqabsiis+ dhaqqabsiisna daldala~
return, change|deebi'+ deebi'a deebi'u deebi'uu deebi'an deebis+ deebisa deebisuu deebisuun deebisna deebisnu deebisaa deebisan deebistan deebisanii deebii~ jijjiir+ jijjiirra jijjiiruu jijjiirama jijjiiramu jijjiirraa~ jijjiiruun jijjiirru waljijjiir+
give, get, take|kenn+ kenna kennina kenninu kennu kennuu kennama kennamu kennan kennuun kennaa argadh+ argat+ argatu argattu argattan argachuu arg+ argama argamu argamti argamna argamtu argaman argamu argadhaa argitan argamaniiru turu tura turti turt+ fixa fix+ fixata fudhadh+ fudhadhaa keess+ qabata~ qabxii~
say, ask, see|jedh+ jedha jedhu jedhama jedhamu jechuun himna him+ himaa himuu himn+ gaafadh+ gaafat+ gaafadhaa gaafachuu gaafat+ gaaffii~ ilaal+ ilaala ilaaluu ilaallu ilaalaa ilaallee ilaalle agarsiis+ agarsiisaa agarsiisuu agars+ beek+ beekuu beekaa beeksis+ beeksisa~ yaad+ yaadadhaa yaadach+
call, write, number|bilbil+ bilbilaa bilbiluun bilbiluu bilbila~ bilbilaan lakkoofsa~ lakkoofsi lakkoofsaan imeelii~ imeeliin barreess+ barreessaa ergaa~ teessoo~ teessoon weebsaayitii~ marsariitii~ toora~ quunnam+ quunnamaa qunnam+ lakk
place|suuqii~ suuqiin suuqni suuqa~ dukkaana~ mana~ manni gamoo~ gamoon darbii~ darbiin lafaa lafa~ daandii~ karaa~ karaan cina~ cinaa cinaatti maddii bukkee~ fuuldura~ fuulduraa fuula dugda~ naannoo~ naannootti naannolee naannoo bakka~ bakki bakkeewwan bakkee iddoo~ iddoon magaalaa~ magaalota~ magaalaan biyya~ biyyoota~ gabaa~ gabaan buufata~ riqicha~ giddugala~ giddugaleessa~ gidduugala~ itoophiyaa~ finfinnee~ boolee~ oromiyaa~ araddaa~ mirga~ bitaa~ as asitti achi achitti dhihoo~ dhiyoo~ dhiyoodha fagoo~ damee~ waajjira~ hoteela~ faarmaasii~ kiliinika~ kaaba kibba baha dhiha konkolaataa~ xiyyaaraa~ otobusii~ atoobisii~ taaksii~ dhaabbii~ balballi masjiida~ bataskaana~ bakkaa bakkatti
size, colour, kind|hamma~ hammi hammaan guddina~ guddinni bal'ina~ dheerina~ ulfaatina~ gosa~ gosti gosoota~ halluu~ halluun bifa~ bifaa guddaa~ guddaan guddoo guddaadha gurguddaa~ xiqqaa~ xiqqaan xiqqaadha xixiqqaa~ giddu-galeessa gidduu-galeessa jiddugaleessa~ giddugaleessa~ dheeraa~ gabaabaa~ gabaab+ haaraa~ haaraan haaraadha haarawa~ moofaa~ dullooma~ gaarii~ gaariin gaaridha qulqulluu~ qulqullina~ ho'aa~ qabbanaa~ goggogaa~ diimaa~ diimaadha cuquliisa~ magariisa~ gurraacha~ adii~ keelloo~ daalachaa~ daalacha~ bunnii~ warqee~ meetii~ caalaa~ caalu caala caalan ol'aanaa~ gadaanaa
service, booking|tajaajila~ tajaajilli tajaajiloota~ tajaajil+ beellama~ beellamni beellamaan galmaa'+ galmee~ galmaa'uu galmaa'aa galmeess+ qabannoo~ qabsiisuu qabsiisaa qabsiisuun qabsiisa qophii~ paakeejii~ sagantaa~ sagantaan
receipt, warranty, repair|nagahee~ nagaheen naga'ee~ ragaa~ waraqaa~ waraqaan wabii~ wabiin waarantii~ waarantiin suph+ suphaa~ suphna suphnu suphuu suphuun suphama cab+ cabe cabaa cabaan cabde miidhaa~ miidhame miidhaan bada bad+ badaa badii eenyummaa~ eenyummeessaa~ ogeessa~ ogeessi doktora~ hakiima~ meeshaalee-jijjiirraa
people|nama~ namaa namaaf namni namoota~ namootaa namootaaf namootni ijoollee~ ijoolleen daa'ima~ daa'imman~ dhiira~ dhiirota~ dubartii~ dubartoota~ dubartootaaf ga'eessa~ ga'eessota~ barataa~ barattoota~ keessummaa~ keessummoota~ maatii~ garee~ miseensa~ miseensota~ miseensotaaf barsiisaa~ abbaa~ umurii~ umuriin misirroo~ misirroota jiraataa~ hiriyaa~ qofaa
food|nyaata~ nyaanni nyaattota~ nyaatan dhugaatii~ dhugaatiin ciree~ cireen laaqana~ irbaata~ buna~ bunni shaayii~ bishaan~ bishaanii aannan~ foon~ foonii daabboo~ biddeena~ biddeenni lukkuu~ qurxummii~ hanqaaquu~ killee~ dhadhaa~ baaduu~ sukkaara~ soogidda~ mi'eessituu~ damma~ xaafii~ ruuzii~ kuduraa~ muduraa~ juusii~ keekii~ keekiin sooma~ soomii~ saanii~ siinii~ kubbaayyaa~ qaruuraa~ akaawwame~ akaawame daakame ocholoonii~ alarjii~ dabal+ dabala dabalata dabalatu dabalama dabalu dabalamee dabalatee hammat+ hammata hammatu of-keessaa
clothes|uffata~ uffanni uffannoota~ uffat+ uffatame uffatamne kamisii~ qamisii~ shamizii~ kofoo~ surrii~ kophee~ shaarpii~ jaakkeettii~ kootii~ jirbii~ jirbiin harrii~ gogaa~ gogaan huccuu~ hucuu~ wayyaa~ wayyaan aadaa~ aadaan boorsaa~ boorsaan sabbata~ kaalsii~ hodh+ hodhaa hodhuu hodhuun hodhamu hodhame hodhama harkaan dhahame dhawame dha'ame dhooftuu gabaabsuu gabaabs+ gabaabsuun
house things|minjaala~ minjaalli barcuma~ barcumni teessuma~ teessumni soofaa~ soofaan siree~ sireen firaashii~ afaa~ golgaa~ ibsaa~ ibsaan shamaa~ guuboo~ guuboon qirxaata jabana~ jabanni okkotee~ suphee~ supheen mukaa muka~ sibiila~ fuullee~ warqii pilaastikii~ waraqaa~ saanduqa~ saanduqni kaartoonii~ korojoo~ paakeetii~ paakii~ kennaa~ kennaaf marsuu mar+ marsaa~ maruu maruuf maramuu furtuu~ meeshaa~ meeshaan meeshaalee~ meeshaaleen oomisha~ oomishni oomishaalee~ mi'a~ mi'oota~ wanta~ wantoota~ waan~ shaqaxa~
electronics|kompiitara~ kompiitera~ laaptooppii~ laaptooppiin laptooppii~ televizhiinii~ televiziyoonii~ chaarjarii~ chaarjariin baatirii~ baatirii iskiriinii~ iskiriiniin fiilii~ kaameeraa~ yaadannoo~ waayifaayii~ interneetii~ interneetiin moosaajii~ bilbiloota~ bilbilli dhageettii~
beauty, health|rifeensa~ rifeensi mataa~ dibata~ dib+ kottee~ qeensa~ shaampoo~ meekaappii~ qoricha~ qorichi qorichoota~ qorichaaf saamunaa~ saamunaan dibaataa~ kireemii~ shittoo~ fayyaa~ qorannoo~ mur+ muruu muraa murachuu murachuun dha'annaa filuu gosoota fuula~ vaayitaamiinii~
wash, clean|dhiq+ dhiqna dhiqnu dhiqama dhiquu dhiquun dhiqamu dhiqannaa~ dhiqaa qulqulleess+ qulqulleessina qulqulleessuu qulqulleessuun kaawiyyaa kaawwiyaa~ ayirana~
begin, end|jalqab+ jalqabu jalqabna jalqabee jalqabuuf eegal+ eegala eegalu eegalee eegaltee eegalama kaas+ kaasee xumur+ xumura xumurama tur+ turu turtu turan turuu
use|fayyadam+ fayyadamuu fayyadamna fayyadamaa fayyadamuun fayyadame fayyadamamne fayyad+ itti-fayyadam+ faayidaa~ tajaajila
depends|hundaa'+ hundaa'a hundaa'ee hunda'+ irratti-hundaa'ee garaagara gargar garaagarummaa~ addummaa~ akkaata~ haala~ haalli haalaan haaluma
measures|kiiloo~ kiiloon kiiloodhaan kiiloogiraama~ giraama~ liitira~ liitirri liitirii meetira~ meetirri santimeetira~ sentimeetira~ qoodaa~ kutaa~ kutaan kutaalee~ dachaa~ ffaa ffaan baay'ina~ cinaacha xiqqeenya xiqqaate yoo-xiqqaate guddate
lesson|barumsa~ barumsi barnoota~ barnoonni leenjii~ leenjiin koorsii~ qormaata~ qormaanni daree~ konkolaachisummaa~ hayyama~ hayyamni seen+ seenaa seenuu seenuuf seensa~ seensi ba'+ ba'uu ba'uun ba'iinsa~ tikeetii~ yoogaa~ jiimii~ saawunaa~ spoortii~
condition|haala~ addaan addatti yeroo-baay'ee yeroo-hunda keessattuu keessumaa seera~ seerri akka-seeraatti akkaataa-n hin-banamne itti-hin-fayyadamne dhugaa~ orijinaalii~ idilee~ beekamaa~ murtaa'aa~ murtaa'e murtaa'an gabaasa~ sirrii~ sirriitti rakkoo~ rakkoon sodaa kanaan-ala
isa, isin forms|qabaanne qabaannu qabaanne otobisii~ otobisiidhaan jeelii~ taankii~ hinnaa~ piriintara~ piriintarri leenjisaa~ jiimii~ kaappuchiinoo~ ispireesoo~ makiyaatoo~ maakiyaatoo~ chokoleetii~ barii~ paasii~ biifaa~ turra turru eerobiksii~ eeroobiksii~ keenya~ keenyaaf keessan~ lammaff~ lammaffaa~ guutummaa~ koottaa koottu koottan qofaatu qofatu safar+ safara~ meeqatu paakkeettii~ qof~ jirru jirreerra ga'uu geenye geess+ rakas+ rakasha qabaata qabaat+ moodeela~ isaas isaanis isiniifis nuufis isaatti isheetti
order, choose|ajajj+ fil+ filat+ filann+ filannoo~ filadh+ fil~ filachuu
finish|xumurr+ xumuram+ xumur+ fix+ raaw+ raawwat+
glad|gammad+ gammann+ gammachuu~ gammachiis+ jaallat+ jaallann+ jaalala~ dhiifama~ rakkoo~ nagaya~ galatoom+ galata~
live, be there|jiraat+ jiraatt+ jiraann+ jiraattota~
rent|kireess+ kireeffam+ kireeffat+ kireeffann+ kiraa~ kira+ kireessi+
make pay|kaffalchiis+ kaffalchiif+ kaffalchiisi+ kaffalam+ kaffaltiin
prayer|salaata~ kadhannaa~
iron clothes|kaawwiyyeess+ kaawwiyy+ kaawuyyaa~ kaawiyyeess+
member|miseensummaa~ miseensa~ miseensota~
driver, fuel, vehicle|konkolaachisaa~ konkolaachis+ boba'aa~ boba'a~ mootora~ motora~ motorsaayikilii~ mootorsaayikilii~ saayikilii~ biskileetii~ goommaa~ zayitii~ awtobisii~ atobisii~ awtoobisii~ atoobisii~ minibaasii~ miinibaasii~ imala~ daawwannaa~ daaww+ bidiruu~ ka'umsa~
cancel|haq+ haqx+ haqam+ haqamt+ haqat+
return|deebif+ deebi+ deebifam+ deebin+ deebit+ deebisi+
glass, screw|burcuqqoo~ mismaara~ burruusii~ qorqorroo~ simintoo~ dibaa~ halluu~
try|yaal+ yaalii~
to each other, beside|walitti walii walirraa walumaan waliinii walin itti-aanu aan+ aanaa~ aanee aanu aanee
start|eegall+ eegalam+ eegalt+ jalqabd+ jalqabam+ ka'+ ka'uu ka'umsi
bring, come down|buus+ buust+ baas+ baasii~ baat+ baatanitti baatii~ ba'+ baan bah+ gal+ galch+ galchi+ galm+ galmi galma~ galmee~ kaas+ kaaf+ kaafn+ kaa'+ keewwat+
become|taat+ taatan ta'an ta'u ta'eefi ta'us ta'ee
office|waajjira~ waajjirri mooraa~ yunivarsiitii~ mana-barumsaa barnoota~ barattoota~ barattoonni barsiisaa~ barsiis+ barsiif+ barat+ baratt+ barann+ barachuu gors+ gorsa~ hordof+ hordoffii~
transport|geeffam+ geejjiba~ fe'+ fe'isa~
work|hojjat+ hojj+ hojjech+ hojje+ hojjatam+ hojjetam+ tolch+ tolchi+ godh+ gochuu gochuuf gochuun goch+ goot+ goon+ gargaar+ gargaarsa~ tajaajill+
cook|bilcheess+ bilchaat+ bilchaataa~ dheedhii~ dhiheess+ dhiyeess+ dhiheessi+ dhiyeessi+ dhiyaat+ dhihaat+ waad+ waadii~ waadamaa~ akaaww+ affeel+
fridge|firijii~ qabbaneessituu~ jenereetara~ jenereetarri paanaalii~ paampii~ solaarii~ boodii~ eelee~ maashinii~ motora~ ixaana~
rest, sleep|boqonnaa~ boqo+ boqot+ boqoch+ bul+ bultii~ buluu gadhiis+ gadhiisaa siree~ haaraa~
hundred kilos|kuntaala~ kuntaalli kiiloo~ miilii~ liitira~ inchii~ kaaree~
ten|kudhanii~ kudhaniif digdamaa soddomaa afurtamaa shantamaa jahaatama jaatama jaatamaa torbaatamaa saddeettamaa sagaltamaa jahaa~ jaha~ kudha-lama
even, also|illee iyyuu iyyata~ irbaannis immoo garuu silaa tarii dhugumaan sirriitti baay'isee baay'ee akkaan caalaatti kophaa waliin
box, pot|boca~ saanduqa~ sanduuqa~ qodaa~ meeshaa~ kiriimii~
inform|beeksift+ beeksif+ beeksis+ beekam+ beeksisa~ himn+ himat+ odeeffannoo~ gaafii~ deebii~
shave, cut|haad+ haaduu~ mur+ shaakal+ shaakala~ daneess+ maanikiyuurii~ pedikiyuurii~ manikiirii~ pedikiirii~ mizaan+
same day|guyyuma har'uma boruma asuma achuma yeruma battaluma ammuma hunduma isuma sanuma
near side|qarqara~ qarqarri daangaa~ haroo~ laga~ gaara~ roga~
sew, pattern|hodh+ hodhi+ hodhaa~ qola~ qolli bifa~ dizaayinii~ diizaayinii~ suuraa~ viidiyoo~ gulaal+ graafiksii~ kitaaba~ barreeffama~ maxxans+ faaya~ faay+ miidhag+ miidhagina~ miidhagni
forget|dagat+ dagatin+ dagach+ yaadach+ sodaat+ yaadd+ yaaddoo~
alone, together|dhuunfaa~ dhuunfaan garee~ waliinii~ appaartaamaa~ kophaa~
dinner|irbaata~ irbaanni irbaannis qaxana~ ciree~ laaqana~ laaqanaaf nyaadh+ nyaat+ nyaatt+ nyaach+ nyaatam+ dhug+ dhuguu dhugn+ mi'aawaa~ dhandham+
goods to eat|cuucoo~ hoolaa~ re'ee~ sangaa~ qotiyyoo~ horsiis+ sukkaara~ sukkaarri itituu~ aannan~ piizaa~ saanduwichii~ paastaa~ paastii~ bunaa~ barbaree~ qullubbii~ timaatima~ raafuu~ dinnicha~ muuzii~ burtukaana~ avookaadoo~ avokaadoo~ zayita~ midhaan~
fit, easy|mijat+ mijataa~ mijaa'+ mijaa'aa~ salphaa~ salphatti tolaa~ gah+ ga'aa~ fayyaa~ filatamaa~ jabaa~ jabaadh+ rakkisaa~ dafaa dafii daddafaa~
that is|jechuun jechuunis fakkeenyaaf fakkeenya~ jech+ jedhamee
wait|eeg+ eegn+ eeggat+ eegaa eeggadhaa tursiis+ turs+ tarree~
base|bu'uura~ bu'uuraa bu'aa~ bu'+ bu'eera
wedding, birth|gaa'ela~ cidha~ dhaloota~ guyyaa-dhalootaa ayyaaneffann+ yaadannoo~ qophii~
play, body|tapha~ taphat+ taphach+ taphann+ qaama~ qaamni sochii~ ispoortii~ eerobiksii~ boksii~ daakaa~ daak+ muuziqaa~ fiilmii~ harka~ miila~ mataa~ gaara~ ija~ ilkaan~ garaa~ dugda~ dhukkuba~ dhukkub+ yaala~ yaal+
print, scan|iskaanii~ iskaan+ koppii~ laamineeshinii~ piriintii~ maxxansa~ appii~
less|hir'at+ hir'ate hir'ateera hir'is+ hir'if+ gadi-bu'aa xiqqaat+ dabal+ dabalat+ dabalam+
charge|chaarjii~ chaarjiin guut+ guutam+ guut~
refuse|did+ dide dhow+ dhowwam+ dhorkam+ hin-hayyamamu
standard|istaandaardii~ diilaksii~ idilee~ addaa~ giddugaleessa~
clean|qulqullin+ qulqulleess+ qulqulleeff+ xur+ xuraa'aa~ haxaa'+ haxaaw+
up, side|gubbaa~ gubbaan jala~ bitaa mirga kallattii~ kallattiin fuulleetti
since|erga eegasii hamma ammatti kanaan-dura dursee durii~ duriin moofaa~
let|haa hin mee dura
not have|hinqabu hinqabnu dhabam+ dhabame dhab+ argann+ hinargamne
where to sleep and stay|keessummaa~ keessumm+ simannaa~ siman+ simann+ afeer+ afeerraa~
verbs of doing|kaa'+ kaaw+ keewwat+ kuf+ cir+ citi+ mur+ murteess+ murtaaw+ murteeff+ murtoofn+ murtoofne qoph+ qopheeff+ qopheeffat+ qopheeffatt+ dhaab+ dhaabd+ dhaabdan dhaabbat+ dhaabbataa~ lakkaa'+ lakkaaw+ madaal+ safar+ shallag+ tilmaam+ yaadach+ dhageett+ dhaggeeffat+ dubbis+ dubbif+ dubbat+ barreeff+ mallatteess+ galmeeff+ galmaaw+ fiig+ yaa'+ oof+ konkolaach+ imal+ deddeebi+ lubb+ wallaal+ hubat+ hubach+ mirkaneess+ mirkaneeff+ jabeess+ jajjab+ laaffis+ qabbaneess+ ho'is+ gubb+ gub+ bilchin+ waad+ daak+ sukkuum+ dhim+ maks+ cuunf+ makk+ makam+ maka+ rarraas+ fann+ suuq+ gabbis+ guddis+ xinn+ dheeress+ gabaabs+ bal'is+ dhiph+ dhiphis+ qix+ qixxaat+ sirreess+ sirreeff+ foyyess+ foyyeff+ haarom+ haaroms+ ijaar+ ijaaram+ dibam+ tuq+ darb+ darbat+ dabars+ hafuu+ haf+ hambis+ kuus+ kuuf+ maallaq+ gurgurat+ jijjiirat+ wal-jijjiir+ simat+ gaggeess+ eegum+ too'at+ to'at+ hoogg+ hoggan+ waam+ afeer+ beekam+ yaa'am+ ajajam+ geeddar+ geeddaram+ bobba'+ sosocho+ rafi+ raf+ ka'+ kaas+ teess+ taa'+ teessis+ dhaabsis+ fooy+ caal+ caals+ gah+ gahoom+
hard, soft, strong|jabaa~ ulfaataa~ salphaa~ furdaa~ qal'aa~ dhaabbataa~ mi'aawaa~ hadhaa'aa~ dhangaggaa~ jiidhaa~ gogaa~ qulqulluu~ xuraa'aa~ balaafamaa~ nagaa~ fayyaalessa~ guutuu~ duwwaa~
tablet, insurance, flight|taableetii~ inshuraansii~ paaspoortii~ viizaa~ balalii~ xayyaara~ baabura~ geejjiba~ buufata~ tikeeta~ boorsaa~ imaltoota~ imaltuu~
paper, file|faayilii~ faayila~ fuula~ kitaaba~ dabtara~ qalama~ mallattoo~ chaappaa~ maxxansa~ koppii~ iskaan~ waraqaa~ xalayaa~ poostaa~ unka~ foormii~
equal, the same|qixa~ qixxee~ walqixa~ walfakkaataa~ dachaa~ lama-lama
where to go|galla galli galuu galan gallu galti galtan gale galee galii~ galiin
languages|afaan~ amaariffa~ ingiliffa~ ingiliffaa~ ingiliffaan faransaayii~ faransaayiffa~ jarmanii~ jarmaniffa~ arabaa~ arabiffa~ tigriffa~
house and yard|dallaa~ mooraa~ foddaa~ balbala~ dhoqqee~ keenyan~ lafa~ bakka~ kushiinaa~ baaxii~ liiftii~ sadarkaa~ sadarkaan yaabbannoo~ manneen galma~ galmi galmaa warshaa~ qonna~ mandaraa~ ganda~
flowers, plants|abaaboo~ abaaboon roozii~ baala~ biqiltuu~ sanyii~ sanyiin muka~ mukkeen xaa'oo~ margaa~ marga~
drinks and sweets|wayinii~ biiraa~ daadhii~ farsoo~ araqee~ sooda~ dhugaatii~ chokoleetii~ karameellaa~ biskutii~ aayiskireemii~ maangoo~ paappaayyaa~ loomii~ atara~ baaqelaa~ misira~ qamadii~ garbuu~ boqqolloo~ saalaaxaa~ shorbaa~ bargarii~ marqaa~ qincee~ ancootee~ caccabsaa~ kitfoo~ xibsii~ doorroo~ shiroo~ ittoo~
body and care|ilkaan~ ija~ gurra~ funyaan~ harka~ miila~ luka~ mormaa~ areeda~ rifeensa~ gogaa~ onnee~ dhiiga~ dhiibbaa~ dhiibbaan qufaa~ ho'a~ dhukkubbii~ yaalii~ yaaltuu~ narsii~ qorataa~
workers|ogummaa~ ogeessota~ ogeettii~ hojjetaa~ teknishaana~ konkolaachisaa~ barreessaa~ hiikaa~ abukaatoo~ suuraa-kaasaa eegduu~ to'ataa~ bulchaa~ gorsaa~ daldalaa~ gurgurtaa~ bitataa~ bitattoota~ liqeessaa~
time of a day|barii~ ganamaa~ waareen saafaa~ dhihaa~ halkanuu guyyuu~ torbanuu ji'uma waggaadhaan dhufu dhufuu dhufaatti darbe darbee itti-aanutti itti-aanaa~ ammuma yeroon-isaa sa'aatileen sa'aatilee~ daqiiqaawwan
parts of a sum|qabdii~ qabdiin hafaa~ hafaan haftee~ hafteen walakkeessa~ walakkeessi kurmaana~ dhibbantaa~ dhibbeentaan ida'ama~ ida'uu waliigalatti walumaagalatti lakkoofsaan lakkaa'amee
other small words|akkasuma akkasumatti akkasitti akkuma akkuma-barbaaddanitti hamma-ammaatti kophaatti addumaan addaatti dabalataanis kana-malee kana-irraa sababa~ sababni sababii~ kaayyoo~ faayidaa~ bu'aa~ miidhaa~ yaada~ yaadni gahee~ mirga~ dirqama~ dirqamaan heeraan seera~ akka akkanatti jalaa irrattis irraayis keessaas waliinis isaaniinis nuyi nutis isinis ishiin ofuma
from abroad, by bus|alaa~ alaatii alaatti biyya-alaa baasii~ atoobusii~ atoobusiin awutoobusii~ awutoobusiin taaksii~ taaksiin baabura~ xiyyaara~
fast, express|ariifachiis+ ariifachiisaa~ ariifachiisoo~ ariifachiisaan ariifachiisaanis ariitii~ ariitiin daddaffii~ daddaffiin saffisa~ saffisaan hatattama~ hatattamaan
wait, waiting|eeg+ eegdanuu eegduu eegdanii eegduutti eegamu eegamaa
hole, while, before|uraa~ urate uratee urateera qaawwa~ utuma utuu odoo osuma yammuu yommuu yaal+ yaalla tallaansa~ tallaansi dhukkuba~ dhukkubni`);
export const WORDS = { am: AM, om: OM, es: five(1), fr: five(2), pt: five(3), de: five(4), ar: five(5) };
