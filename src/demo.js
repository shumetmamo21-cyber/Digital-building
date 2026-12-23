// The made-up shop on the front page. It belongs to an account that nobody can sign in to.
import { randomToken } from './crypto.js';

export const DEMO_FACTS = [
  ['Delivery', 'We deliver anywhere in Addis Ababa in 1 to 2 days for 150 birr. Other cities take 3 to 5 days and cost 300 birr.'],
  ['Ways to pay', 'You can pay with telebirr, CBE Birr or bank transfer. In Addis Ababa you can also pay cash on delivery.'],
  ['Returns', 'You can return an unused item within 7 days. Please bring the receipt.'],
  ['Opening hours', 'We are open Monday to Saturday, 8:30 AM to 7 PM. We are closed on Sunday.'],
  ['Clay coffee pots (jebena)', 'A small clay coffee pot is 450 birr and a large one is 700 birr. Each pot is made by hand.'],
  ['Woven baskets', 'Woven baskets cost from 600 birr to 1,800 birr, depending on the size.'],
];
export const HINTS = ['How much is delivery?', 'Can I return an item?', 'ጀበና ስንት ነው?', 'Do you wrap gifts?'];
export function seedDemo(app) {
  const { db } = app;
  const old = db.get('SELECT s.key FROM shops s JOIN accounts a ON a.id=s.account_id WHERE a.is_system=1');
  if (old) return old.key;
  return db.tx(() => {
    const now = app.now();
    const id = db.run("INSERT INTO accounts(email,pass_hash,verified_at,is_system,trial_ends_at,external_id,created_at) VALUES('demo@demo.invalid','none',?,1,0,'demo',?)", now, now).lastInsertRowid;
    const key = 'demo' + randomToken(9);
    const shop = db.run("INSERT INTO shops(account_id,key,name,timezone,suggestions,mail_questions,mail_report,show_badge,created_at) VALUES(?,?,'Weyra Home','Africa/Addis_Ababa',?,0,0,0,?)", id, key, JSON.stringify(HINTS), now).lastInsertRowid;
    for (const [t, b] of DEMO_FACTS) db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,?,?)', shop, t, b, now, now);
    return key;
  });
}
