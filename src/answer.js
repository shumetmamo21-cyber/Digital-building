// Answers one visitor question from the shop's facts, or passes it to the shop's owner.
import { oneMark } from './digits.js';
import { askedTimes, forAi } from './clear.js';
import { addFact, clearAll, clash, notePair, sameThing } from './facts.js';
import { checkAnswer, clean, withoutLinks } from './guard.js';
import { dangerIn } from './danger.js';
import { aboutHealth } from './health.js';
import { wordsInAnswer, wordsOf } from './gloss.js';
import { wordNotKnown } from './everyday.js';
import { mayAsk, saidWrong } from './given.js';
import { forLooks } from './near.js';
import { onlyGreeting } from './greeting.js';
import { LANGS, guessLang, pickLang, script, t } from './lang.js';
import { addCost, giveBack, isUnpaid, returned, stopToday, take } from './usage.js';
import { SOLD, soldOut } from './sold.js';
import { nothingAnswered } from './beside.js';
import { localParts, weekday } from './time.js';
import { openWhileClosed } from './closed-now.js';
import { exact } from './exact.js';
import { leftOut } from './left.js';
import { currencyOf, nameOf } from './products.js';
import { entitlement } from './plans.js';
import { T, isUi, later, withLang } from './i18n.js';

export { leftOut };
export const REASONS = later({
  danger: 'Somebody may be in danger. The chat told them to call for help', unknown: 'Not in your facts', health: 'About someone\'s health, so it always goes to you', disagree: 'Two of your facts say different things about it', checked: 'An answer was written, but it failed the accuracy check', no_facts: 'You have no facts yet', allowance: "This month's answers are used up",
  ended: 'Your trial or plan has ended', unverified: 'Your email address is not confirmed', ai_down: 'The AI did not respond', budget: 'The daily AI limit was reached', day: 'Your account reached its limit for one day', kept: 'The AI was nearly used up for today, so the rest was kept for shops that had asked less', too_long: 'Your facts are too long for the AI to read in one go. Shorten a few', wrong: 'A visitor said the answer was wrong', partial: 'Only part of the question was in your facts', busy: 'Too many questions at once',
});
const norm = (s) => oneMark(s).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().slice(0, 300);

export const isDemo = (db, shop) => !!db.get('SELECT is_system FROM accounts WHERE id=?', shop.account_id)?.is_system;
export const isPaused = (db, shop) => !!db.get('SELECT 1 FROM accounts WHERE id=? AND paused_at IS NOT NULL', shop.account_id);
export function passToOwner(app, shop, chat, text, reason, { wrongAnswer = null } = {}) {
  const { db } = app, now = app.now();
  // Nobody stands behind the made-up demo shop, so visitors' questions are not collected there.
  if (isDemo(db, shop)) return 0;
  let isNew = false;
  const id = db.tx(() => {
    // "And for two?" means something different in each chat. Only a full first question can be the same one somebody else asked.
    const words = norm(text), whole = words.split(' ').length >= 3 || words.length >= 10;
    const first = whole && db.get("SELECT count(*) n FROM messages WHERE chat_id=? AND role='visitor'", chat.id).n <= 1;
    // Two people in danger are two, whatever words they use.
    const same = reason === 'wrong' || reason === 'danger' || !whole ? null : db.get("SELECT id FROM questions q WHERE shop_id=? AND norm=? AND status='open' AND reason!='wrong' AND ((? AND alone=1) OR EXISTS(SELECT 1 FROM askers WHERE question_id=q.id AND chat_id=?))", shop.id, words, first ? 1 : 0, chat.id);
    let id = same?.id;
    isNew = !id;
    if (id) db.run('UPDATE questions SET times=times+1 WHERE id=?', id);
    else id = Number(db.run('INSERT INTO questions(shop_id,chat_id,body,norm,alone,reason,wrong_answer,created_at) VALUES(?,?,?,?,?,?,?,?)', shop.id, chat.id, text, words, first ? 1 : 0, reason, wrongAnswer, now).lastInsertRowid);
    db.run('INSERT OR IGNORE INTO askers(question_id,chat_id) VALUES(?,?)', id, chat.id);
    return id;
  });
  if (isNew) app.bots?.notify(shop.id, id);
  return id;
}

// How many questions the AI works on at the same time, in all and for one shop, and how many may wait in a line for their turn.
// scripts/load.js shows what that means for visitors.
export const AT_ONCE = { all: 100, shop: 60, line: 300, shopLine: 100, wait: 15000 };
export function places() {
  const line = [], shops = new Map(), last = new Map(), held = { all: 0, free: 0 };
  let running = 0, closed = false;
  const of = (id) => shops.get(id) || 0, room = (id) => running < AT_ONCE.all && of(id) < AT_ONCE.shop;
  const enter = (id) => { running++; shops.set(id, of(id) + 1); };
  return {
    // What the questions that run now will cost, more or less. It is only known when they end, but it counts for the day's limit at once.
    held,
    hold(id, micro, free) { held.all += micro; if (free) held.free += micro; return (real) => { held.all -= micro; if (free) held.free -= micro; if (real > 0) { if (last.size > 5000) last.clear(); last.set(id, real); } }; },
    // The shop's last answer says best what the next one costs. Before that, its facts do, counted high.
    guess: (id, facts, ai) => last.get(id) ?? Math.ceil(facts.reduce((n, f) => n + f.topic.length + f.body.length, 2000) * ai.priceIn * 1.5 + (ai.thirdLook ? 1300 : 1000) * ai.priceOut),
    // True once it is this question's turn, or false when it waited too long.
    turn(id) {
      if (closed) return false;
      if (room(id)) { enter(id); return true; }
      if (line.length >= AT_ONCE.line || line.filter((x) => x.id === id).length >= AT_ONCE.shopLine) return false;
      return new Promise((resolve) => {
        const me = { id, go: (yes) => { clearTimeout(timer); line.splice(line.indexOf(me), 1); if (yes) enter(id); resolve(yes); } };
        const timer = setTimeout(() => me.go(false), AT_ONCE.wait);
        line.push(me);
      });
    },
    // A free place goes to the shop with the fewest questions running, so a busy shop never keeps the others out.
    leave(id) {
      running--;
      if (of(id) > 1) shops.set(id, of(id) - 1); else shops.delete(id);
      const next = line.filter((x) => room(x.id)).reduce((a, x) => (!a || of(x.id) < of(a.id) ? x : a), null);
      next?.go(true);
    },
    // The app stops. Whoever waits is passed on to the shop now, while that can still be saved.
    close() { closed = true; for (const x of [...line]) x.go(false); },
  };
}
// The chat box waits 70 seconds. The AI's steps together get less, so the visitor always sees what really happened.
const TOTAL_MS = 55000;
// The AI service was busy or dropped the line. That is worth one more call after a short wait. A wrong key or an empty credit is not.
const BUSY = new Set([408, 409, 425, 429]), WAIT_MS = 1500;
export const isBusy = (e) => (e.status ? BUSY.has(e.status) || e.status >= 500 : !e.byQuestion && !e.tooLong && /connection|network|socket|fetch failed|terminated|timed? ?out|ECONN|EPIPE|overloaded/i.test(`${e.name} ${e.message} ${e.cause?.code || ''}`));
// A second try only starts while enough of that time is left for all steps.
const AGAIN_MS = 8000;
// The second check stopped an answer because of someone's health. Then a person answers, and the AI is not asked again.
const HEALTH = /\b(?:health|medical|medicine|medication|dos(?:e|es|age|ing)|pregnan\p{L}*|symptoms?|illness|disease|treatment)\b/iu;
// Both looks at one answer. Returns { cost, no, error, ran }: `no` says which look stopped it, or 'check' when both did. One no is enough, also when the other
// look got no reply. Without a no, every look that is switched on has to have said yes.
// The third look counts as a yes only when it really found what was asked, a fact and an answer. One that says "match" beside "none" contradicts itself.
const EMPTY_LOOK = /^\W*(?:|none|nothing|unclear|not clear|unknown|n\/?a|no fact|not (?:said|given|stated)|\?+)\W*$/iu;
// A look that says "match" and names a fault contradicts itself too, and one that names no fault and says no is a no. See `contradicts` for the one case where it is asked again.
const CLEAN = /^\W*(?:nothing|none|no|nothing (?:is )?wrong)\W*$/iu;
// "No fact settles it" and "It does not speak of it" are the same in more words. "No refunds" and "Nothing is taken back" are words of a fact.
const NO_FACT = /^\W*(?:unclear|not clear|none(?! of)|no (?:\p{L}+ )?facts?|the (?:shop'?s )?facts (?:do not|don't))(?!\p{L})/iu, SILENT = /^\W*(?:(?:it|the reply|the answer) (?:does not|doesn't|did not) (?:speak|say|tell|mention|address|answer)|nothing about (?:it|this|that|what)|none(?! of))(?!\p{L})/iu;
const clean1 = (d) => !NO_FACT.test(d.wants) && !NO_FACT.test(d.decides) && !SILENT.test(d.says) && typeof d.wrong === 'string' && CLEAN.test(d.wrong) && [d.wants, d.decides, d.says].every((x) => typeof x === 'string' && !EMPTY_LOOK.test(x)), agrees = (d) => d.match === true && clean1(d);
// A no that finds the right fact, reads the answer and names nothing wrong contradicts itself: in the real test of 31 December that was ten of the twelve right
// answers that this look alone held back. Such a reply is badly made, as one in the wrong shape is, and it is asked for once more. It never counts as a yes by
// itself. Only for words of the shop or of plain code (`own`), never for the AI's own, and only when the second check said yes.
const contradicts = (d) => d.match === false && clean1(d);
// The second check always reads every fact, as the AI did that wrote the answer. In a shop with hundreds of them, the third look gets those that matter,
// because no choice made by plain code can be sure to find every condition.
export async function looks(ai, cfg, input, call = (fn) => fn()) {
  const jobs = [cfg.doubleCheck && ['check', () => ai.check(input), (d) => d.supported === true, (d) => String(d.reason || 'the second check did not agree')], cfg.thirdLook && ['look', () => ai.look({ ...input, ...input.near }), agrees, (d) => `${d.wrong && !/^\W*nothing\W*$/i.test(d.wrong) ? `${String(d.wrong).slice(0, 120)}; ` : ''}asked: ${d.wants || '?'}; the fact: ${d.decides || '?'}; the answer: ${d.says || '?'}`]].filter(Boolean);
  const all = await Promise.all(jobs.map(async ([by, run, yes, why]) => { try { const r = await call(run); return { by, cost: r.cost, ok: yes(r.data), why: why(r.data).slice(0, 300), odd: by === 'look' && contradicts(r.data) }; } catch (error) { return { by, cost: 0, error }; } }));
  const odd = all.find((x) => x.odd);
  if (odd && input.own && all.some((x) => x.by === 'check' && x.ok)) {
    try { const r = await call(() => ai.look({ ...input, ...input.near })); odd.cost += r.cost; odd.ok = agrees(r.data); if (!odd.ok) odd.why = jobs.find(([by]) => by === 'look')[3](r.data).slice(0, 300); } catch (e) { odd.cost += e.cost || 0; }
  }
  const no = all.filter((x) => !x.error && !x.ok), failed = all.filter((x) => x.error);
  // The cost of a failed look comes with its error. The caller adds that one, so only the others are counted here.
  const first = no.length ? null : failed[0]?.error || null, rest = failed.reduce((n, x) => n + (x.error === first ? 0 : x.error.cost || 0), 0);
  return { cost: all.reduce((n, x) => n + x.cost, 0) + rest, no: no.length ? { by: no[0].by, why: no[0].why.slice(0, no[0].by === 'check' ? 200 : 300), all: no.map((x) => x.by) } : null, error: first, failed: failed.map((x) => `${x.by}: ${String(x.error.message || x.error).slice(0, 200)}`), ran: all.length > 0 };
}
const within = (ms, work, late) => new Promise((resolve, reject) => {
  let over = false;
  const timer = setTimeout(() => { over = true; reject(new Error('The AI took too long')); }, Math.max(0, ms));
  work.then((r) => { clearTimeout(timer); if (over) late(r.cost); else resolve(r); }, (e) => { clearTimeout(timer); if (over) late(e.cost || 0); else reject(e); });
});

// A product that is sold out is never talked about as if it could be bought. When the answer leaves that out, plain code adds it.
// It counts as said only in a sentence that names the product. "Delivery is not available on Sunday" says nothing about the pot.
function gone(db, shop, { used, text }, byId, lang) {
  const said = text.split(/(?<=[.!?።؟])\s+|\n+/).filter((s) => SOLD.test(s)).join('\n').toLowerCase();
  const out = sameThing(db, shop, [...byId.values()], used.map((f) => f.id)).filter((f) => {
    const k = db.get('SELECT k.stock, k.name, p.name product FROM kinds k JOIN products p ON p.id=k.product_id WHERE k.id=?', f.kind_id);
    return k && !k.stock && !(said.includes(k.product.toLowerCase()) && said.includes(k.name.toLowerCase()));
  });
  return out.length ? `\n\n${t(lang, 'soldOut').replace('{1}', () => out.map((f) => f.topic).join(' · '))}` : '';
}

// "When does it come back?" with an answer that it is sold out, and "When does it come back?" left for the owner: nothing was answered.
// The words of the question that say something are counted, and nearly all of them have to stand in the part that is left.
const PLAIN = new Set('the a an is are do does did you your can could i my me it to of in on for and or please hi hello selam ሰላም እባክዎ እባካችሁ akkam maaloo ni kan fi le la les de des du el los das der die ein eine o os um uma'.split(' '));
const say = (s) => [...new Set(oneMark(s).toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}']+/gu) || [])].filter((w) => !PLAIN.has(w));
export function allLeft(question, missing) {
  const q = say(question), m = say(missing), like = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b.slice(0, Math.max(4, b.length - 2))) || b.startsWith(a.slice(0, Math.max(4, a.length - 2)))));
  return q.length > 0 && q.filter((w) => m.some((x) => like(w, x))).length / q.length >= 0.75 && !leftOut(question, missing);
}
// The product behind a fact, for the set sentences.
const productOf = (db, f) => { if (!f?.kind_id) return null; const k = db.get('SELECT k.*, p.name product, p.about, p.unit FROM kinds k JOIN products p ON p.id=k.product_id WHERE k.id=?', f.kind_id); return k ? { name: nameOf({ name: k.product }, k), about: k.about.trim(), unit: k.unit, price: k.price, stock: !!k.stock } : null; };

// The hours of an answer are read the way of its own language, whatever language the question seemed to be in.
const writtenIn = (text, lang) => (script(text) === 'ethiopic' ? 'am' : guessLang(text) === 'om' ? 'om' : lang);

// Whether something is safe for somebody is for a person to say, with nothing in front of it.
const CARE = /(?<!\p{L})(?:safe|safely|healthy|allerg\p{L}*|bab(?:y|ies)|pregnan\p{L}*|breastfeed\p{L}*|side effects?|nagaa dha|daa'im\p{L}*|ulfaa?)(?!\p{L})|ሕፃን|ህፃን|ነፍሰ ጡር|አለርጂ|ጉዳት/iu;
// A question that goes to the owner, about one product that is sold out: the visitor hears that much, and the owner gets the whole question.
// `first` says that the visitor begins a talk with this question and has nothing with the shop yet. Only then an answer may be given again without the AI.
export async function decide(app, shop, question, history, uiLang, before = '', first = false, count = {}) {
  const r = await work(app, shop, question, history, uiLang, before, first, count);
  if (r.status !== 'passed' || !['unknown', 'checked'].includes(r.reason) || (r.by !== 'look' && HEALTH.test(r.why || '')) || aboutHealth(question) || CARE.test(question)) return r;
  const topic = soldOut(question, clearAll(app.db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY id', shop.id), shop), app.now());
  return topic ? { ...r, sold: topic, text: `${t(r.lang, 'soldOut').replace('{1}', () => topic)}\n\n${t(r.lang, 'partial')}` } : r;
}
// `alone` is for a chat whose shop doesn't get the message: it is paused, closed or made up, or somebody wrote too much at once.
export const inDanger = (q) => { const d = dangerIn(q); if (!d) return null; const alone = t(d.lang, d.kind === 'self' ? 'danger' : 'dangerIll'); return { lang: d.lang, alone, text: `${alone} ${t(d.lang, 'dangerTold')}` }; };
// Returns { status, text, lang, factIds, used, why }. It never throws for an AI fault: the owner gets the question instead.
async function work(app, shop, question, history, uiLang, before, first, count) {
  const { db, config, ai } = app, now = app.now();
  const account = db.get('SELECT * FROM accounts WHERE id=?', shop.account_id);
  const guess = pickLang(guessLang(question), uiLang);
  const pass = (reason, lang = guess, why = '') => ({ status: 'passed', reason, text: t(lang, 'passed'), lang, factIds: [], used: [], why });
  // Somebody in danger reads to call for help before anything else happens.
  const danger = inDanger(question);
  // A paused account's chat says politely that it is closed. No question is collected.
  if (account.paused_at) return { status: 'closed', text: danger ? danger.alone : t(guess, 'off'), lang: danger ? danger.lang : guess, factIds: [], used: [] };
  if (danger) return { ...pass('danger', danger.lang), text: isDemo(db, shop) ? danger.alone : danger.text, danger: true };
  if (!account.verified_at) return pass('unverified');
  if (!entitlement(account, now).active) return pass('ended');
  const own = db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY id', shop.id);
  if (!own.length) return pass('no_facts');
  // A person answers these, whatever the facts say.
  if (aboutHealth(question)) return pass('health');
  // The AI reads the facts with every time and date in one clear form.
  const facts = clearAll(own, shop), byId = new Map(own.map((f) => [f.id, f]));
  const p = app.places, stop = stopToday(db, config, account, now, p.held);
  if (stop) return pass(stop);
  const until = Date.now() + (config.ai.totalMs || TOTAL_MS);
  if (!(await p.turn(shop.id))) return pass('busy');
  const late = (c) => { if (c && !app.closed) addCost(db, account.id, c, now, true); };
  let cost = 0, failed = false, asked = false, done = () => {};
  // An AI fault takes nothing from the shop's answers. A reply that the question itself spoiled does, or it could be repeated for free without end.
  const fault = (e, lang, step, why) => {
    cost += e.cost || 0;
    if (!e.byQuestion) { giveBack(db, account.id, 'answers', now); count.at = 0; }
    if (e.tooLong) return pass('too_long', lang);
    failed = true;
    app.log('ai_failed', { shop: shop.id, error: String(e.message || e).slice(0, 300) });
    if (e.odd) return pass('checked', lang, 'the AI did not give a normal answer');
    app.alerts?.ai(e, step);
    return pass('ai_down', lang, why);
  };
  try {
    // While this one waited, the account may have been deleted, or others may have used up the day's money or the month's answers.
    const no = app.closing || !db.get('SELECT 1 FROM accounts WHERE id=? AND paused_at IS NULL', account.id) ? 'busy' : stopToday(db, config, account, now, p.held) || (take(db, account, 'answers', now) ? '' : 'allowance');
    if (no) return pass(no);
    count.at = now;
    // The same question to a shop where nothing has changed, answered by plain code and let through by every check: that answer stands.
    const key = first && !history.length && config.ai.exact && app.given && mayAsk(question) ? app.given.key(app, shop, own, question, uiLang, before, now) : null, kept = key && app.given.find(key, byId, saidWrong(db, shop));
    if (kept) return kept;
    asked = true;
    done = p.hold(shop.id, p.guess(shop.id, facts, config.ai), isUnpaid(account, now));
    const local = localParts(now, shop.timezone), away = app.holidays?.kept(shop) || null;
    const input = { shop, facts: facts.map((f) => ({ id: f.id, topic: f.topic, body: f.body })), question, asked: askedTimes(question), words: wordsOf(question), history: history.map((m) => ({ ...m, body: forAi(m.body) })), now: `${weekday(now, shop.timezone)} ${local.date} ${local.time} (${shop.timezone})`, hour: app.rhythm.next(shop.id, now) };
    const seen = script(question);
    // One call to the AI, with one more after a short wait when the service was busy, and one more at once when it answered in the shape of another task.
    // All of it stays inside the same time.
    const call = async (fn) => {
      try { return await within(until - Date.now(), fn(), late); } catch (e) {
        if (!(isBusy(e) || e.shape) || until - Date.now() < AGAIN_MS || app.closing) throw e;
        cost += e.cost || 0;
        if (!e.shape) await new Promise((r) => { setTimeout(r, config.ai.waitMs ?? WAIT_MS); });
        return within(until - Date.now(), fn(), late);
      }
    };
    // One round of all steps and checks. A stopped answer comes back with `stop`: what was wrong, which step said so, and the answer itself.
    const round = async (again) => {
      let reply;
      const write = async (own = false) => { const r = await call(() => ai.answer({ ...input, again, own })); cost += r.cost; return r.data; };
      try { reply = await write(); } catch (e) { return again ? { late: e } : fault(e); }
      app.alerts?.ai();
      const said = String(reply.language || '').toLowerCase().slice(0, 2);
      // Trust the letters first: a question in Ethiopic letters never gets an English line back.
      // "Selam, sint new" is Amharic in Latin letters. A brand name or a short "ok thanks" changes nothing in a talk that is under way.
      const short = history.length > 0 && question.split(/\s+/).length <= 3 && (!guessLang(question) || (guessLang(question) === 'en' && ['greeting', 'thanks'].includes(reply.kind)));
      const lang = seen === 'ethiopic' ? 'am' : seen === 'arabic' ? 'ar' : short ? pickLang(before, uiLang) : LANGS.includes(said) && said !== 'ar' ? said : guess;
      let way = 'ai';
      const stop = (by, why, answer = '') => ({ ...pass('checked', lang, why), by, way, stopped: answer ? [answer] : [], stop: { why, answer } });
      if (reply.kind === 'greeting' || reply.kind === 'thanks') {
        // Plain code has to see too that it is nothing but a greeting. "Is there honey?" once got a hello for an answer.
        if (!onlyGreeting(question, shop.name)) return stop('greeting', 'the message holds more than a greeting or thanks, so it is a question');
        // Always our own set line. The AI's words are only shown when they were checked against facts.
        return { status: 'greeting', text: t(lang, reply.kind), lang, factIds: [], used: [] };
      }
      if (reply.kind === 'conflict') {
        const two = (Array.isArray(reply.fact_ids) ? reply.fact_ids : []).map((x) => Number(/^fact_(\d+)$/.exec(x)?.[1])).filter((id) => byId.has(id));
        if (two.length > 1) notePair(db, two, now);
        return { ...pass('disagree', lang), used: two.map((id) => byId.get(id)) };
      }
      if (reply.kind !== 'answer') return pass('unknown', lang);
      // The AI chose the facts, and plain code says it in set words or in the owner's own. What a check stopped before is not tried again word for word.
      let result = null;
      if (config.ai.exact && typeof reply.about === 'string') {
        const ids = [...new Set(Array.isArray(reply.fact_ids) ? reply.fact_ids : [])].map((x) => Number(/^fact_(\d+)$/.exec(x)?.[1]));
        for (const x of exact({ facts, ids, about: reply.about, yes: reply.yes, question, lang, kindOf: (id) => productOf(db, byId.get(id)), currency: currencyOf(shop) })) {
          const r = checkAnswer({ ...reply, answer: x.text }, facts, shop, lang, question);
          if (r.ok && r.text !== again?.answer && !openWhileClosed(question, r.text, away, local.date)) { result = r; way = x.way; break; }
        }
        // Neither works, and the AI had left the words to plain code. So it is asked for them.
        if (!result && !clean(reply.answer)) {
          let more; try { more = await write(true); } catch (e) { return again ? { late: e } : fault(e, lang); }
          if (more.kind !== 'answer') return pass('unknown', lang);
          reply = more;
        }
      }
      result ||= checkAnswer(reply, facts, shop, writtenIn(String(reply.answer || ''), lang), question);
      if (!result.ok) return stop('code', result.why, String(reply.answer || '').slice(0, 1500));
      const shutNow = openWhileClosed(question, result.text, away, local.date);
      if (shutNow) return stop('code', shutNow, result.text);
      // In its own words, and not in English: every word has to be one that is known.
      const strange = way === 'ai' ? wordNotKnown(result.text, writtenIn(result.text, lang), facts, question, shop) : '';
      if (strange) return stop('code', `the word "${strange}" is not known: it stands neither in the facts, the question nor among everyday words. Use other, simple words`, String(reply.answer || '').slice(0, 1500));
      const two = clash(db, shop, own, result.used.map((f) => f.id));
      if (two) return { ...pass('disagree', lang), used: two.map((f) => byId.get(f.id)) };
      const missing = clean(reply.missing).slice(0, 500);
      // The part that goes to the owner is the whole question: then the answer only says something beside it, and the owner gets all of it.
      if (missing && (allLeft(question, missing) || nothingAnswered(question, result.text, missing, result.used.map((f) => f.body)))) return pass('unknown', lang);
      // Two looks at the finished answer, at the same time, each with a task of its own. It goes out only when both say yes.
      const near = forLooks(input.facts, result.used.map((f) => f.id), question, result.text), gloss = wordsInAnswer(result.text, `${question} ${result.used.map((f) => `${f.topic} ${f.body}`).join(' ')}`);
      const seen2 = await looks(ai, config.ai, { ...input, near, answer: result.text, missing, gloss, own: way === 'code' || way === 'quote' }, call);
      if (seen2.no && seen2.failed.length) app.log('ai_failed', { shop: shop.id, error: seen2.failed.join('; ') });
      cost += seen2.cost;
      if (seen2.no) return stop(seen2.no.by, seen2.no.why, result.text);
      if (seen2.error) return again ? { late: seen2.error } : fault(seen2.error, lang, 'check', 'a check of the answer did not run');
      if (seen2.ran) app.alerts?.ai(null, 'check');
      const shown = result.shown + gone(db, shop, result, byId, lang);
      return { status: missing ? 'partial' : 'answered', way, about: reply.about || '', missing, text: missing ? `${shown}\n\n${t(lang, 'partial')}` : shown, lang, factIds: result.used.map((f) => f.id), used: result.used.map((f) => byId.get(f.id)) };
    };
    const one = await round();
    // One more try, with the same checks, when a check stopped the answer. Nobody gets one for health, for "unknown" or for facts that disagree.
    if (!one.stop) { app.given?.keep(key, one, saidWrong(db, shop)); return one; }
    const { stop: fail, ...out } = one;
    if (until - Date.now() < AGAIN_MS || (one.by === 'check' && HEALTH.test(fail.why)) || app.closing || stopToday(db, config, account, now, { all: p.held.all + cost, free: p.held.free + cost })) return out;
    const more = p.hold(shop.id, Math.max(cost, 1), isUnpaid(account, now));
    try {
      const second = await round(fail);
      // The AI went away in between. The first answer was still stopped by a check, so the shop gets the question as it would without a second try.
      if (second.late) { cost += second.late.cost || 0; app.log('ai_failed', { shop: shop.id, error: String(second.late.message || second.late).slice(0, 300) }); if (!second.late.byQuestion) app.alerts?.ai(second.late); return { ...out, again: true }; }
      const last = { ...second };
      delete last.stop;
      // "I don't know" after a stopped answer: the owner reads why the first one was stopped.
      return { ...(last.reason === 'unknown' ? { ...out, lang: last.lang, text: last.text } : last), stopped: [...out.stopped, ...(last.stopped || [])], again: true };
    } finally { more(0); }
  } finally {
    done(failed ? 0 : cost);
    p.leave(shop.id);
    if (asked) addCost(db, account.id, cost, now, failed);
  }
}

// Saves the question and what came of it.
export async function ask(app, shop, chat, question, uiLang) {
  const { db } = app;
  if (isPaused(db, shop)) { const danger = inDanger(question), lang = danger?.lang || pickLang(guessLang(question), uiLang); return { status: 'closed', text: danger?.alone || t(lang, 'off'), lang, factIds: [], used: [], messageId: 0 }; }
  const history = db.all("SELECT role, body FROM messages WHERE chat_id=? AND role!='order' ORDER BY id DESC LIMIT 6", chat.id).reverse().map((m) => ({ role: m.role, body: m.body.slice(0, 600) }));
  db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor',?,?)", chat.id, question, app.now());
  // Somebody who has ordered here, or is about to, never gets an answer that was written for another.
  const begins = !history.length && !chat.is_test && !db.get("SELECT 1 FROM messages WHERE chat_id=? AND role='order'", chat.id) && !db.get('SELECT 1 FROM orders WHERE chat_id=?', chat.id) && !db.get('SELECT 1 FROM carts WHERE chat_id=?', chat.id);
  // What was counted and could not be saved, as on a full disk, is not answered. The visitor asks again, and the plan pays for one.
  const count = {};
  try {
    const r = await decide(app, shop, question, history, uiLang, chat.language, begins, count);
    // The shop can be deleted while the AI is thinking.
    if (!db.get('SELECT 1 FROM chats WHERE id=?', chat.id)) return { ...r, messageId: 0 };
    return db.tx(() => {
      const now = app.now();
      const messageId = Number(db.run('INSERT INTO messages(chat_id,role,body,status,fact_ids,why,way,created_at) VALUES(?,?,?,?,?,?,?,?)', chat.id, 'bot', r.text, r.status, JSON.stringify(r.factIds), r.reason ? `${r.reason}|${r.why || ''}` : null, ['answered', 'partial'].includes(r.status) ? r.way || null : null, now).lastInsertRowid);
      db.run('UPDATE chats SET last_at=?, language=? WHERE id=?', now, r.lang, chat.id);
      let questionId = 0;
      if (!chat.is_test) {
        if (!isDemo(db, shop) && ['answered', 'partial', 'passed'].includes(r.status)) app.numbers.add(r.status === 'passed' ? 'passed' : 'answered');
        if (r.status === 'passed') questionId = passToOwner(app, shop, chat, question, r.reason);
        if (r.status === 'partial') questionId = passToOwner(app, shop, chat, r.missing, 'partial');
      }
      return { ...r, messageId, questionId };
    });
  } catch (e) { if (count.at) returned(db, shop.account_id, 'answers', count.at); throw e; }
}

// The owner's reply: shown in every chat that asked, emailed to those who left an address, and saved as a fact if wanted.
// Emails to visitors are limited, so an account can't be used to send mail to strangers.
const REPLY_MAILS = { trial: 10, paid: 300 };
export function replyToQuestion(app, shop, account, question, text, { topic, learn }) {
  const { db, config } = app, now = app.now(), trial = entitlement(account, now).key === 'trial';
  const mailed = (x = text) => trial ? withoutLinks(x, T`[a link: see the shop's chat]`) : x, name = trial ? withoutLinks(shop.name, '…') : shop.name;
  return db.tx(() => {
    // Two presses, or a reply in Telegram and one here at the same moment: only the first one goes out.
    if (!db.run("UPDATE questions SET status='answered', reply=?, closed_at=? WHERE id=? AND status='open'", text, now, question.id).changes) return { sent: 0, held: 0, late: true };
    let sent = 0, held = 0;
    for (const c of db.all('SELECT c.* FROM askers a JOIN chats c ON c.id=a.chat_id WHERE a.question_id=?', question.id)) {
      db.run("INSERT INTO messages(chat_id,role,body,status,created_at) VALUES(?,'owner',?,'reply',?)", c.id, text, now);
      db.run('UPDATE chats SET last_at=? WHERE id=?', now, c.id);
      if (c.tg_chat) { app.bots.toCustomer(shop.id, c.tg_chat, text, c.language, question.body); sent++; }
      else if (c.contact && !app.limiter.ok(`reply-mail:${account.id}`, trial ? REPLY_MAILS.trial : REPLY_MAILS.paid, 86400000)) held++;
      else if (c.contact) {
        sent++;
        withLang(isUi(c.language) ? c.language : 'en', () => app.mail({ to: c.contact, replyTo: account.email, subject: T`${name}: reply to your question`, body: T`You asked ${name}:\n${mailed(question.body)}\n\nTheir reply:\n${mailed()}\n\nYou can answer this email to reach the shop. You get it because this address was left in the shop's chat, which runs on ${config.appName}. ${config.appName} did not write the reply. If you didn't ask, you can ignore this email.` }));
      }
    }
    if (learn) addFact(db, shop, topic, text, now);
    return { sent, held };
  });
}
