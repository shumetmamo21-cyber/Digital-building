// The emails about a paused account, in the language of whoever gets them.
import { T, withLang } from './i18n.js';

export const pausedMail = (app, a, reason) => withLang(a.lang, () => {
  const { appName, baseUrl, supportEmail } = app.config;
  app.mail({
    to: a.email, subject: T`Your ${appName} account is paused`, replyTo: supportEmail || null,
    body: `${T('Your account is paused. The reason:')}\n${reason}\n\n${T('Your chat now tells customers that it is closed, and your planned posts wait. You can still sign in, download your data, cancel your plan and delete your account:')}\n${baseUrl}/app\n\n${supportEmail ? T`Questions? Write to ${supportEmail}.` : T('Questions? Answer this email.')}`,
  });
});
export const resumedMail = (app, a) => withLang(a.lang, () => app.mail({
  to: a.email, subject: T`Your ${app.config.appName} account works again`,
  body: `${T('The pause is over. Your chat answers customers again.')}\n\n${T('Posts that were planned for the last six hours still go out. Older ones were held back, and you can post them by hand:')}\n${app.config.baseUrl}/app`,
}));
