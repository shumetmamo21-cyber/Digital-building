// The numbers of requests begin at 101, so "Can I order 5 cups?" is a question of everybody.
// Is this about the customer's own order, money or visit? Such a reply is for one person. Saved as a fact, the chat would tell it to everybody.
const MINE = new RegExp([
  String.raw`(?<!\p{L})my (?:\p{L}+ ){0,2}(?:orders?|bookings?|appointments?|reservations?|deliver(?:y|ies)|packages?|parcels?|payments?|refunds?|money|invoices?|receipts?|numbers?|names?|address|accounts?|results?|repairs?)(?!\p{L})`,
  String.raw`(?<!\p{L})(?:i|we)(?:'ve)? (?:have |just |already )*(?:paid|ordered|booked|sent|bought|transferred)(?!\p{L})|(?<!\p{L})(?:order|booking|request) (?:no\.? ?|number |#)?\d{3}`,
  String.raw`(?<!\p{L})(?:give me|want|get) (?:my|back my) money|(?<!\p{L})money back(?!\p{L})(?! guarantee)|(?<!\p{L})cancel my|(?<!\p{L})call me(?!\p{L})`,
  'ትዕዛዜ|ትእዛዜ|ቀጠሮዬ|ገንዘቤ|ክፍያዬ|ብሬን|እቃዬ|ዕቃዬ|ስልኬ|አዝዤ|ከፍዬ|ከፍያለሁ|ከፍያለው|አዝዣለሁ|ደውሉልኝ|ይደውሉልኝ|መልሱልኝ',
  String.raw`(?<!\p{L})(?:ajaja|gaaffii|beellama|qarshii|maallaqa|kaffaltii|meeshaa|bilbila|maqaa) (?:koo|kiyya|keenya)(?!\p{L})|(?<!\p{L})(?:kaffaleera|kaffaleen|ajajeera|naa bilbilaa|na bilbilaa)(?!\p{L})`,
  'طلبي|حجزي|موعدي|فلوسي|نقودي|دفعت|طلبيتي|اتصلوا بي',
  String.raw`(?<!\p{L})(?:mi (?:pedido|reserva|cita|dinero|pago|reembolso|paquete)|he pagado|pagué|ma (?:commande|réservation|livraison)|mon (?:rendez-vous|argent|colis|paiement|remboursement)|j'ai (?:payé|commandé)|meu (?:pedido|dinheiro|pagamento|reembolso|pacote)|minha (?:reserva|encomenda|entrega)|paguei|meine? (?:bestellung|buchung|termin|lieferung|geld|paket|zahlung)|ich habe (?:bezahlt|bestellt|gebucht))(?!\p{L})`,
].join('|'), 'iu');
export const ownMatter = (text) => MINE.test(String(text || '').normalize('NFC').replace(/[\u2019\u02bc\u2018]/g, "'"));
