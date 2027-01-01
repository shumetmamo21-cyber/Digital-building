// Texts that the app's owner copies and sends by hand to one shop, in the language of that shop. The app sends none of them. Each one says only what the app knows,
// says what it costs, and leaves a way to say no. No numbers of other shops stand in them, because there are none to show.
import { TRIAL_DAYS } from './plans.js';
import { T } from './i18n.js';

// v: me, app, shop, day, link, base, key, kind, price ('' when none is known), plan, open.
export const HAND_TEXTS = {
  ask: (v) => T`Hello. This is ${v.me}. I was at ${v.shop} on ${v.day}. My app, ${v.app}, answers the questions of your customers in a chat, only from what you write: prices, opening hours, delivery.\n\nMay I prepare such a chat for ${v.shop}? That costs you nothing, and you look at it before anybody else does. Then you decide.\n\nIf you don't want it, just tell me, and I won't ask again.`,
  link: (v) => (v.open ? T`Hello. As we agreed, I prepared a chat for ${v.shop}:\n${v.link}\n\nOnly somebody with this link can see it. Ask it something, as a customer would. If you like it, one press makes it yours. Then it is free for ${TRIAL_DAYS} days, and no card is needed.\n\nIf you don't want it, you need to do nothing. Everything in it is deleted on ${v.day}.\n${v.me}`
    : T`Hello. As we agreed, I prepared a chat for ${v.shop}:\n${v.link}\n\nOnly somebody with this link can see it. Ask it something, as a customer would. You can take it over when the app opens. I will tell you.\n\nIf you don't want it, you need to do nothing. Everything in it is deleted on ${v.day}.\n${v.me}`),
  like: (v) => T`Hello. Did you find time to look at the chat for ${v.shop}?\n${v.link}\n\nIs something in it wrong, or is something missing? Tell me, and I put it right. If you don't want it, you need to do nothing. Everything in it is deleted on ${v.day}.\n${v.me}`,
  help: (v) => T`Hello. Your chat for ${v.shop} is not finished yet. Shall we do the rest together? It needs what your customers ask most: prices, opening hours, delivery and where you are.\n${v.base}/app\n${v.me}`,
  share: (v) => T`Hello. Your chat for ${v.shop} is there, but no customer has asked it anything yet. Put this link into your Telegram, or send it to the next customer who asks you something:\n${v.base}/c/${v.key}\n\nIn the app you also find a poster with a code for your counter.\n${v.me}`,
  pay: (v) => (v.price ? T`Hello. Your free trial of ${v.app} ends on ${v.day}. Nothing is taken from you by itself.\n\nDo you want to go on? The plan ${v.plan} costs ${v.price} a month:\n${v.base}/app/billing\n\nIf not, your chat still takes questions, but it passes each one to you.\n${v.me}`
    : T`Hello. Your free trial of ${v.app} ends on ${v.day}. Nothing is taken from you by itself.\n\nDo you want to go on? Here are the plans:\n${v.base}/app/billing\n\nIf not, your chat still takes questions, but it passes each one to you.\n${v.me}`),
  over: (v) => T`Hello. Your free trial of ${v.app} ended on ${v.day}, and nothing was charged. Your chat still takes questions, but it passes each one to you.\n\nDo you want it to answer again? Here are the plans:\n${v.base}/app/billing\n\nIf it was not right for you, please tell me why. That helps me.\n${v.me}`,
  thanks: (v) => T`Hello. Thank you for using ${v.app} for ${v.shop}. Is something missing, or is something not right? Tell me.\n\nDo you know another shop that answers the same questions every day? This page explains it:\n${v.base}/for/${v.kind}\n${v.me}`,
};
