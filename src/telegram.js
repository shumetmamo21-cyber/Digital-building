// Posts to a Telegram channel through the shop's own bot.
import { T, later } from './i18n.js';
export class TelegramError extends Error {
  // sure=false means Telegram gave no clear answer, so the post may or may not have gone out.
  constructor(message, { retryAfter = 0, temporary = false, away = false, sure = true, code = 0 } = {}) { super(message); Object.assign(this, { retryAfter, temporary, away, sure, code }); }
}
const REFUSED = 'Telegram refused the post: ';
const PLAIN = later([
  [/unauthorized|not found/i, 'Telegram does not accept this bot token any more. Connect the channel again with a new token.', (code) => code === 401 || code === 404],
  [/chat not found/i, 'Telegram cannot find that channel. Check its @name, and that the bot is an administrator there.'],
  [/bot was kicked|not a member|need administrator|not enough rights|CHAT_WRITE_FORBIDDEN|CHAT_ADMIN_REQUIRED/i, 'The bot is no longer allowed to post in this channel. Make it an administrator with "Post messages" on.'],
  [/caption is too long/i, 'The text is too long for a post with a photo. Telegram allows 1,024 characters.'],
  [/message is too long/i, 'The text is too long. Telegram allows 4,096 characters.'],
  [/PHOTO_INVALID|IMAGE_PROCESS_FAILED|wrong file/i, 'Telegram could not use this photo. Try a different one.'],
]);
const plainReason = (code, text) => PLAIN.find(([re, , test]) => (test ? test(code) : re.test(text)))?.[1] || `${REFUSED}${String(text).slice(0, 150)}`;
// A problem in the language of whoever reads it. What Telegram itself said stays as it is.
export const whatWentWrong = (s) => (s?.startsWith(REFUSED) ? T`Telegram did not accept this: ${s.slice(REFUSED.length)}` : T(s));

export function telegram(app) {
  const call = async (token, method, params, file) => {
    let body, headers = {};
    if (file) {
      body = new FormData();
      for (const [k, v] of Object.entries(params)) body.set(k, String(v));
      body.set('photo', new Blob([file.data], { type: file.type }), file.name);
    } else { body = JSON.stringify(params); headers['content-type'] = 'application/json'; }
    let res, data; const fault = (e) => { app.alerts?.telegram(e); return e; };
    try {
      res = await app.fetch(`${app.config.telegramApiUrl}/bot${token}/${method}`, { method: 'POST', headers, body, signal: AbortSignal.timeout(30000) });
      data = await res.json();
    } catch (e) {
      // When no connection was made at all, nothing can have been posted, so trying again is safe.
      if (['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH', 'ENETDOWN', 'UND_ERR_CONNECT_TIMEOUT'].includes(e?.cause?.code) || (e?.cause?.code === 'ETIMEDOUT' && e.cause.syscall === 'connect')) throw fault(new TelegramError(later('Telegram could not be reached.'), { temporary: true, away: true }));
      // The address holds the bot token, so the original error never goes into a message or a log.
      throw fault(new TelegramError(later('Telegram did not answer.'), { temporary: true, sure: false }));
    }
    if (data?.ok) { app.alerts?.telegram(); return data.result; }
    const code = data?.error_code || res.status;
    if (code === 429) throw new TelegramError(later('Telegram asked us to slow down.'), { retryAfter: Number(data.parameters?.retry_after) || 30, temporary: true });
    // After a fault, Telegram may still have posted it. It is never sent again by itself.
    if (code >= 500 || !data?.description) throw fault(new TelegramError(later('Telegram had a fault.'), { temporary: true, sure: false }));
    throw new TelegramError(plainReason(code, data.description), { code });
  };
  return {
    call,
    // Points a bot at this app, so that messages to the bot arrive here.
    async listen(token, url, secret, fresh = true) { await call(token, 'setWebhook', { url, secret_token: secret, allowed_updates: ['message', 'callback_query'], max_connections: 20, drop_pending_updates: fresh }); },
    stopListening: (token) => call(token, 'deleteWebhook', {}),
    me: (token) => call(token, 'getMe', {}),
    // Checks the token, the channel and the bot's right to post, without posting anything.
    async check(token, chat) {
      const me = await call(token, 'getMe', {});
      const c = await call(token, 'getChat', { chat_id: chat });
      if (c.type !== 'channel' && c.type !== 'supergroup' && c.type !== 'group') throw new TelegramError(later('That is not a channel or a group.'));
      const m = await call(token, 'getChatMember', { chat_id: c.id, user_id: me.id });
      const may = m.status === 'creator' || (m.status === 'administrator' && (c.type !== 'channel' || m.can_post_messages === true)) || (c.type !== 'channel' && m.status === 'member');
      if (!may) throw new TelegramError(later('The bot is not allowed to post there yet. In Telegram, make it an administrator with "Post messages" on.'));
      return { chatId: String(c.id), title: c.title || chat, botName: me.username || '' };
    },
    async post(token, chatId, text, photo) {
      const r = photo ? await call(token, 'sendPhoto', { chat_id: chatId, caption: text }, photo) : await call(token, 'sendMessage', { chat_id: chatId, text });
      return String(r.message_id);
    },
  };
}
