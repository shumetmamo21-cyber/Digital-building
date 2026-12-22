// Reads every setting from environment variables, and refuses to start when one is unsafe.
import path from 'node:path';

const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);
const num = (v, d) => (v === undefined || v === '' ? d : Number(v));
const bool = (v, d) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(v));

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  const c = {
    production,
    appName: env.APP_NAME || 'Melsi',
    companyName: env.COMPANY_NAME || '',
    legalCountry: env.LEGAL_COUNTRY || '',
    legalReviewed: bool(env.LEGAL_REVIEWED, false),
    supportEmail: env.SUPPORT_EMAIL || '',
    baseUrl: (env.BASE_URL || `http://localhost:${env.PORT || 3000}`).replace(/\/+$/, ''),
    port: num(env.PORT, 3000),
    dataDir: path.resolve(env.DATA_DIR || './data'),
    secret: env.APP_SECRET || (production ? '' : 'development-only-secret-do-not-use-in-production'),
    adminEmails: list(env.ADMIN_EMAILS).map((s) => s.toLowerCase()),
    trustProxyHops: num(env.TRUST_PROXY_HOPS, 0),
    ai: {
      provider: env.AI_PROVIDER || (env.ANTHROPIC_API_KEY ? 'anthropic' : production ? '' : 'standin'),
      model: env.AI_MODEL || 'claude-haiku-5-5',
      anthropicKey: env.ANTHROPIC_API_KEY || '',
      compatibleUrl: (env.AI_COMPATIBLE_URL || '').replace(/\/+$/, ''),
      compatibleKey: env.AI_COMPATIBLE_KEY || '',
      effort: env.AI_EFFORT || 'medium',
      doubleCheck: bool(env.AI_DOUBLE_CHECK, true),
      timeoutMs: num(env.AI_TIMEOUT_MS, 25000),
      priceIn: num(env.AI_PRICE_IN, 0.1), // US dollars per million tokens
      priceOut: num(env.AI_PRICE_OUT, 0.5),
      dailyBudgetUsd: num(env.AI_DAILY_BUDGET_USD, 5),
      allowStandin: bool(env.ALLOW_STANDIN_AI, false),
    },
    email: {
      provider: env.EMAIL_PROVIDER || (env.RESEND_API_KEY ? 'resend' : production ? '' : 'log'),
      resendKey: env.RESEND_API_KEY || '',
      from: env.EMAIL_FROM || '',
      apiUrl: (env.RESEND_API_URL || 'https://api.resend.com').replace(/\/+$/, ''),
    },
    polar: {
      token: env.POLAR_ACCESS_TOKEN || '',
      webhookSecret: env.POLAR_WEBHOOK_SECRET || '',
      apiUrl: (env.POLAR_API_URL || (env.POLAR_SERVER === 'sandbox' ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh')).replace(/\/+$/, ''),
      products: { starter: env.POLAR_PRODUCT_STARTER || '', growth: env.POLAR_PRODUCT_GROWTH || '', pro: env.POLAR_PRODUCT_PRO || '' },
    },
    telegramApiUrl: (env.TELEGRAM_API_URL || 'https://api.telegram.org').replace(/\/+$/, ''),
    chatRetentionDays: num(env.CHAT_RETENTION_DAYS, 90),
    signupsOpen: bool(env.SIGNUPS_OPEN, true),
  };
  const problems = [];
  if (production) {
    if (c.secret.length < 32) problems.push('APP_SECRET must be at least 32 characters. Make one with: openssl rand -hex 32');
    if (!/^https:\/\/[^/]+$/.test(c.baseUrl)) problems.push('BASE_URL must be your https address with no path, such as https://example.com');
    if (!c.email.provider) problems.push('Set RESEND_API_KEY and EMAIL_FROM so people can confirm their email address. (EMAIL_PROVIDER=log only writes mail to the log.)');
    if (c.ai.provider === 'standin' && !c.ai.allowStandin) problems.push('The stand-in AI is for tests. Set ANTHROPIC_API_KEY, or ALLOW_STANDIN_AI=true if you really want it.');
    if (!c.ai.provider) problems.push('Set ANTHROPIC_API_KEY (or AI_PROVIDER=openai-compatible with AI_COMPATIBLE_URL and AI_COMPATIBLE_KEY).');
    if (!env.TRUST_PROXY_HOPS) problems.push('Set TRUST_PROXY_HOPS to the number of proxies in front of the app: 1 on Railway, Render or behind one Caddy or nginx, and 0 with none. It decides whose address the limits count.');
    if (!c.adminEmails.length) problems.push('Set ADMIN_EMAILS to your own email address, so you can open the admin page.');
  }
  if (!['anthropic', 'openai-compatible', 'standin', ''].includes(c.ai.provider)) problems.push(`AI_PROVIDER "${c.ai.provider}" is not one of anthropic, openai-compatible, standin.`);
  if (c.ai.provider === 'anthropic' && !c.ai.anthropicKey) problems.push('AI_PROVIDER is anthropic but ANTHROPIC_API_KEY is empty.');
  if (c.ai.provider === 'openai-compatible' && (!c.ai.compatibleUrl || !c.ai.compatibleKey)) problems.push('AI_PROVIDER is openai-compatible, so AI_COMPATIBLE_URL and AI_COMPATIBLE_KEY are needed.');
  if (c.email.provider === 'resend' && (!c.email.resendKey || !c.email.from)) problems.push('RESEND_API_KEY and EMAIL_FROM are both needed to send email.');
  for (const [name, v] of Object.entries({ AI_DAILY_BUDGET_USD: c.ai.dailyBudgetUsd, AI_PRICE_IN: c.ai.priceIn, AI_PRICE_OUT: c.ai.priceOut, AI_TIMEOUT_MS: c.ai.timeoutMs, PORT: c.port, TRUST_PROXY_HOPS: c.trustProxyHops, CHAT_RETENTION_DAYS: c.chatRetentionDays })) {
    if (!Number.isFinite(v) || v < 0) problems.push(`${name} must be a number.`);
  }
  if (problems.length) {
    const e = new Error('The app cannot start until these settings are fixed:\n- ' + problems.join('\n- '));
    e.problems = problems;
    throw e;
  }
  return c;
}
