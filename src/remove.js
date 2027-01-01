// Deletes an account with everything in it. Its plan ends first, so nobody pays for an account that is gone.
export async function removeAccount(app, a) {
  const { db } = app;
  await app.billing.endNow(a);
  const shops = db.all('SELECT id FROM shops WHERE account_id=?', a.id);
  for (const s of shops) await app.bots.disconnect(s);
  db.tx(() => { app.numbers.gone(a); for (const s of shops) { app.orders.forget('shop_id=?', s.id); app.waits.forget(s.id); } db.run('DELETE FROM outbox WHERE to_addr=?', a.email); app.support.forget(a.email); app.first.forget(a.id); db.run('DELETE FROM accounts WHERE id=?', a.id); app.support.settle(); });
  for (const s of shops) app.posts.dropShopPhotos(s.id);
}
