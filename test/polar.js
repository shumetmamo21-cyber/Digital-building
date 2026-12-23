// A small stand-in for Polar, and an app that is ready to be connected to it.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startApp } from './helpers.js';

export const DAY = 86400000, ENV = { POLAR_ACCESS_TOKEN: 'polar_test' };
export const SECRET = 'whsec_' + Buffer.from('a webhook secret for tests').toString('base64');
export const sign = (body, now, { id = 'msg_' + crypto.randomUUID(), secret = SECRET, key } = {}) => {
  const ts = String(Math.floor(now / 1000)), k = key || Buffer.from(secret.replace('whsec_', ''), 'base64');
  return { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': `v1,${crypto.createHmac('sha256', k).update(`${id}.${ts}.${body}`).digest('base64')}` };
};
// A small Polar: keeps products, subscriptions and what was asked of it.
export function polar(w) {
  const p = { products: {}, subs: new Map(), down: false, n: 0, made: [] };
  w.polar = ({ method, path, body, headers }) => {
    assert.equal(headers.authorization, 'Bearer polar_test'); assert.equal(headers['polar-version'], '2026-10');
    if (p.down) return { status: 503, body: {} };
    if (path === '/v1/products/') { const id = `prod_${body.metadata.plan}`; p.products[body.metadata.plan] = body; return { status: 201, body: { id } }; }
    if (/^\/v1\/products\/prod_/.test(path) && method === 'GET') return Object.keys(p.products).some((k) => path.endsWith(`prod_${k}`)) ? { body: { id: path.slice(13) } } : { status: 404, body: {} };
    if (/^\/v1\/products\/prod_/.test(path) && method === 'PATCH') return { body: { id: path.slice(13), ...body } };
    if (path === '/v1/webhooks/endpoints/wh' && method === 'PATCH') { p.hook = { ...p.hook, ...body }; return { body: p.hook }; }
    if (path === '/v1/webhooks/endpoints') { p.hook = body; return { status: 201, body: { id: 'wh', secret: SECRET } }; }
    if (path === '/v1/checkouts/') { p.made.push(body); return { status: 201, body: { url: p.badUrl || `${w.url}/pay/1` } }; }
    if (path === '/v1/customer-sessions/') return { status: 201, body: { customer_portal_url: `${w.url}/portal/${body.external_customer_id}` } };
    if (path.startsWith('/v1/orders/')) return p.noOrders ? { status: 403, body: {} } : { body: { items: p.orders || [], pagination: { total_count: 0, max_page: 1 } } };
    let m = /^\/v1\/customers\/external\/([^/]+)\/state$/.exec(path);
    if (m) { const all = [...p.subs.values()].filter((s) => s.who === m[1]); return all.length ? { body: { external_id: m[1], active_subscriptions: all.filter((s) => s.status === 'active') } } : { status: 404, body: {} }; }
    m = /^\/v1\/subscriptions\/([^/]+)$/.exec(path);
    if (m) { const s = p.subs.get(m[1]); if (!s) return { status: 404, body: {} }; if (method === 'PATCH' && body.current_billing_period_end) { p.moves = (p.moves || 0) + 1; if (s.status !== 'active' || body.current_billing_period_end <= s.current_period_end) return { status: 422, body: {} }; s.current_period_end = body.current_billing_period_end; if (p.lost) { p.lost = false; return { status: 502, body: {} }; } } else if (method === 'PATCH') s.product_id = body.product_id; if (method === 'DELETE') s.status = 'canceled'; p.last = { method, body }; return { body: s }; }
    return { status: 404, body: {} };
  };
  return p;
}
export async function setup(t) {
  const s = await startApp({ env: ENV }); t.after(s.stop);
  const p = polar(s.world), boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner();
  s.hook = async (data, opt = {}) => { const body = JSON.stringify(data); const r = await fetch(s.base + '/webhooks/polar', { method: 'POST', headers: { 'content-type': 'application/json', ...sign(body, s.clock.t, opt) }, body: opt.body || body }); await new Promise((r) => setImmediate(r)); await s.app.billing.work(); return r.status; };
  s.event = (type, who) => s.hook({ type, data: type === 'customer.state_changed' ? { external_id: who } : { customer: { external_id: who } } });
  return { s, p, boss, o };
}
