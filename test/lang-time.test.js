import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGS, STRINGS, guessLang, pickLang } from '../src/lang.js';
import { localParts, localToUtc, validZone, weekKey } from '../src/time.js';
import { esc, html, raw } from '../src/html.js';
import { decrypt, encrypt, hashPassword, checkPassword } from '../src/crypto.js';
import { loadConfig } from '../src/config.js';
import { Limiter } from '../src/limits.js';

test('every language has every line', () => {
  for (const l of LANGS) assert.deepEqual(Object.keys(STRINGS[l]).sort(), Object.keys(STRINGS.en).sort(), l);
  for (const l of LANGS) for (const [k, v] of Object.entries(STRINGS[l])) assert.ok(v.trim(), `${l}.${k}`);
});
test('the visitor language is guessed', () => {
  for (const [q, l] of [['How much is delivery?', 'en'], ['ማድረስ ስንት ብር ነው?', 'am'], ['Geejjibni meeqa?', 'om'], ['¿Cuánto cuesta el envío?', 'es'], ['Combien coûte la livraison ?', 'fr'], ['Quanto custa a entrega?', 'pt'], ['Was kostet die Lieferung?', 'de'], ['كم سعر التوصيل؟', 'ar'], ['xyzzy', ''], ['12345', '']]) assert.equal(guessLang(q), l, q);
  assert.equal(pickLang('en-US'), 'en'); assert.equal(pickLang('zz', 'am-ET'), 'am'); assert.equal(pickLang('zz'), 'en');
});
test('local times become exact moments, in summer and winter', () => {
  const iso = (d, t, z) => { const r = localToUtc(d, t, z); return r === null ? null : new Date(r).toISOString(); };
  assert.equal(iso('2026-12-22', '10:00', 'Africa/Addis_Ababa'), '2026-12-22T07:00:00.000Z');
  assert.equal(iso('2026-07-01', '10:00', 'America/New_York'), '2026-07-01T14:00:00.000Z');
  assert.equal(iso('2026-12-01', '10:00', 'America/New_York'), '2026-12-01T15:00:00.000Z');
  assert.equal(iso('2026-12-22', '09:30', 'Asia/Kolkata'), '2026-12-22T04:00:00.000Z');
  assert.equal(iso('2026-03-08', '02:30', 'America/New_York'), null, 'an hour that the clock skips');
  assert.equal(iso('2026-02-30', '10:00', 'UTC'), null); assert.equal(iso('2026-02-20', '25:00', 'UTC'), null); assert.equal(iso('', '', 'UTC'), null);
  for (const z of ['Africa/Addis_Ababa', 'America/Los_Angeles', 'Europe/London', 'Pacific/Auckland', 'Pacific/Apia', 'Asia/Kathmandu', 'America/St_Johns']) for (let m = 0; m < 12; m++) for (const t of ['00:00', '12:15', '23:59']) {
    const d = `2026-${String(m + 1).padStart(2, '0')}-15`, r = localToUtc(d, t, z);
    assert.deepEqual(localParts(r, z), { date: d, time: t }, `${z} ${d} ${t}`);
  }
  assert.ok(validZone('Europe/Paris')); assert.ok(!validZone('Mars/Base')); assert.ok(!validZone(''));
  assert.equal(weekKey(Date.parse('2027-01-01T12:00:00Z'), 'UTC'), '2026-W53'); assert.equal(weekKey(Date.parse('2026-12-21T00:00:00Z'), 'UTC'), '2026-W52');
});
test('text put into a page is escaped', () => {
  assert.equal(String(html`<p title="${'"><script>'}">${'<b>&'}${raw('<i>ok</i>')}${[html`<u>${'<'}</u>`]}${null}${false}${0}</p>`), '<p title="&quot;&gt;&lt;script&gt;">&lt;b&gt;&amp;<i>ok</i><u>&lt;</u>0</p>');
  assert.equal(esc("'"), '&#39;');
});
test('passwords and secrets', async () => {
  const h = await hashPassword('pässword one'); assert.ok(await checkPassword('pässword one', h)); assert.ok(!(await checkPassword('password one', h)));
  const e = encrypt('s1', 'token'); assert.equal(decrypt('s1', e), 'token'); assert.throws(() => decrypt('s2', e)); assert.throws(() => decrypt('s1', e.slice(0, -2) + 'AA')); assert.notEqual(e, encrypt('s1', 'token'));
});
test('production refuses unsafe settings', () => {
  const good = { NODE_ENV: 'production', APP_SECRET: 'x'.repeat(40), BASE_URL: 'https://shop.example', ANTHROPIC_API_KEY: 'k', RESEND_API_KEY: 'r', EMAIL_FROM: 'a@b.co', ADMIN_EMAILS: 'Me@B.co', TRUST_PROXY_HOPS: '1' };
  assert.deepEqual(loadConfig(good).adminEmails, ['me@b.co']); assert.equal(loadConfig(good).ai.provider, 'anthropic');
  for (const bad of [{ TRUST_PROXY_HOPS: '' }, { APP_SECRET: 'short' }, { BASE_URL: 'http://shop.example' }, { BASE_URL: 'https://shop.example/x' }, { AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: '' }, { AI_PROVIDER: 'standin' }, { EMAIL_FROM: '' }, { AI_PROVIDER: 'other' }, { AI_DAILY_BUDGET_USD: 'lots' }, { AI_PROVIDER: 'openai-compatible' }]) assert.throws(() => loadConfig({ ...good, ...bad }), JSON.stringify(bad));
  // On Railway nothing has to be typed at all: the rest is filled in on the Setup page.
  const r = loadConfig({ NODE_ENV: 'production', RAILWAY_ENVIRONMENT_ID: 'x', RAILWAY_PUBLIC_DOMAIN: 'a.up.railway.app', RAILWAY_VOLUME_MOUNT_PATH: '/data' }); assert.equal(r.baseUrl, 'https://a.up.railway.app'); assert.equal(r.dataDir, '/data'); assert.equal(r.ipHeader, 'x-real-ip'); assert.equal(r.storageAtRisk, false); assert.equal(r.ai.provider, 'none'); assert.equal(r.signupsOpen, false);
  assert.equal(loadConfig({ NODE_ENV: 'production', RAILWAY_ENVIRONMENT_ID: 'x' }).storageAtRisk, true);
});
test('the limiter counts and forgets', () => {
  let t = 0; const l = new Limiter(() => t);
  assert.ok(l.ok('a', 2, 100)); assert.ok(l.ok('a', 2, 100)); assert.ok(!l.ok('a', 2, 100)); assert.ok(l.ok('b', 2, 100)); t = 100; assert.ok(l.ok('a', 2, 100)); t = 500; l.sweep(); assert.equal(l.hits.size, 0);
});
