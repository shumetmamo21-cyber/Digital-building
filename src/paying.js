// What people read about the price of this app and about paying for it. It stands in one place, so that the price page, the plan page, the guides and the
// emails say the same: the price in birr first when telebirr or bank is on, and about cards and Polar only where somebody can really pay that way.
import { PAID, PLANS, priceOf } from './plans.js';
import { html } from './html.js';
import { T, lang } from './i18n.js';
import { showPrice } from './products.js';

// The three sentences for one way to pay, as a list on a page.
export const sentences = (w) => w && html`<ul><li>${w.who}</li><li>${w.more}</li><li>${w.end}</li></ul>`;
export function paying(app) {
  const { config } = app;
  const self = {
    card: () => app.billing.ready(),
    // The plans that have a price in birr now, each with its price as the reader writes it. Nothing stands here that the app's owner did not type in.
    birr(l = lang()) { const v = app.transfers.get(); return Object.fromEntries(app.transfers.plans(v).map((k) => [k, showPrice(v.price[k], 'ETB', l)])); },
    // The plans that are shown to everybody. Where only birr works, one without a price in birr can't be bought, so it is not shown.
    shown(birr = self.birr()) { return Object.keys(birr).length && !self.card() ? PAID.filter((k) => birr[k]) : app.sale.list(); },
    // Who gets the money, how a plan goes on, and what happens at its end: one sentence each. Nothing for a way that is off.
    byBirr: () => (!app.transfers.open ? null : {
      who: config.companyName ? T`When you pay by telebirr or bank, the money goes straight to ${config.companyName}, who runs ${config.appName}.` : T('When you pay by telebirr or bank, the money goes straight to us.'),
      more: T('To go on, you pay again before the last day, and the new time is added after the old one.'),
      end: T("If you don't pay again, the plan ends by itself: nothing is taken from your account, and your chat passes every question to you."),
    }),
    byCard: () => (!self.card() ? null : {
      who: T('When you pay by card, the money goes to Polar, a payment company that sells the plan for us and handles the tax.'),
      more: T('It goes on by itself: Polar charges your card again when the time that you paid for is over, until you cancel.'),
      end: T('When you cancel, the plan works until the end of the time that you paid for, and after that your chat passes every question to you.'),
    }),
    // How to ask, where nobody can pay in birr yet. Empty when there is nobody to write to.
    ask: () => (app.transfers.open || !config.supportEmail ? '' : html`<p>No price in birr stands here yet. You can pay another way. Write to <a href="mailto:${config.supportEmail}">${config.supportEmail}</a>, and ask for the price in birr and how to pay.</p>`),
    // The same as paragraphs of an email: each plan with its price, then the three sentences for each way. `a` is the account that reads it.
    lines(a) {
      const birr = self.birr(a.lang || 'en'), card = self.card(), ways = [self.byBirr(), self.byCard()].filter(Boolean), out = [];
      if (ways.length) out.push(self.shown(birr).map((k) => `- ${birr[k] ? (card ? T`${PLANS[k].name}: ${birr[k]} a month, or $${priceOf(k)} by card` : T`${PLANS[k].name}: ${birr[k]} a month`) : T`${PLANS[k].name}: $${priceOf(k)} a month, by card`}`).join('\n'), ...ways.map((w) => `${w.who} ${w.more} ${w.end}`));
      if (self.ask()) out.push(T`No price in birr stands here yet. You can pay another way. Write to ${config.supportEmail}, and ask for the price in birr and how to pay.`);
      return out.filter(Boolean);
    },
    // Can this be paid in the app at all, and is there a plan to pick?
    open: () => (self.card() || app.transfers.open) && self.shown().length > 0,
    // The box on a page with the three sentences, for each way that is on.
    box(ways = [self.byBirr(), self.byCard()], tag = 'h2') {
      const head = { h2: (x) => html`<h2>${x}</h2>`, h3: (x) => html`<h3>${x}</h3>` }[tag], all = ways.filter(Boolean), names = [T('By telebirr or bank'), T('By card')];
      return html`${ways.map((w, i) => w && html`<div>${all.length > 1 || tag === 'h3' ? head(names[i]) : head(T('Paying, going on and the end'))}<ul class="lines"><li><b>${T('Who gets the money')}</b>${w.who}</li><li><b>${T('How it goes on')}</b>${w.more}</li><li><b>${T('What happens at the end')}</b>${w.end}</li></ul></div>`)}`;
    },
  };
  return self;
}
