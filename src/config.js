// Reads the settings. Most of them can be left out: the owner fills them in later on the Setup page (see setup.js).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);
const num = (v, d) => (v === undefined || v === '' ? d : Number(v));
const bool = (v, d) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(v));

// The app makes its own secret on the first start, and keeps it beside the database.
export function ownSecret(dataDir, isNew = true) {
  const file = path.join(dataDir, 'secret.key');
  fs.mkdirSync(dataDir, { recursive: true });
  const read = () => { try { return fs.readFileSync(file, 'utf8').trim(); } catch (e) { if (e.code !== 'ENOENT') throw e; return ''; } };
  // It is written whole under another name first, so a full disk or a sudden stop never leaves half a secret.
  if (!read() && isNew) { fs.writeFileSync(`${file}.new`, crypto.randomBytes(32).toString('hex'), { mode: 0o600, flush: true }); fs.renameSync(`${file}.new`, file); }
  const secret = read();
  if (secret.length < 32) throw new Error(`The file secret.key in ${dataDir} is missing or damaged. Put the old one back, or restore a backup.`);
  return secret;
}

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production', railway = !!env.RAILWAY_ENVIRONMENT_ID, volume = railway && env.RAILWAY_VOLUME_MOUNT_PATH ? path.resolve(env.RAILWAY_VOLUME_MOUNT_PATH) : '';
  // On Railway, only files inside the volume are kept. So the data goes there, wherever the volume was attached.
  const asked = path.resolve(env.DATA_DIR || './data'), dataDir = volume && asked !== volume && !asked.startsWith(volume.replace(/\/*$/, '/')) ? volume : asked;
  const c = {
    production,
    appName: env.APP_NAME || 'Melsi',
    companyName: env.COMPANY_NAME || '',
    legalCountry: env.LEGAL_COUNTRY || '',
    legalReviewed: bool(env.LEGAL_REVIEWED, false),
    refunds: '',
    hosting: railway ? 'Railway' : '',
    supportEmail: env.SUPPORT_EMAIL || '',
    baseUrl: (env.BASE_URL || (env.RAILWAY_PUBLIC_DOMAIN ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : production ? '' : `http://localhost:${env.PORT || 3000}`)).replace(/\/+$/, ''),
    // The short name of the version that runs. Railway gives the whole one.
    version: /^[0-9a-f]{7,64}$/i.test(env.RAILWAY_GIT_COMMIT_SHA || '') ? env.RAILWAY_GIT_COMMIT_SHA.slice(0, 7).toLowerCase() : '',
    port: num(env.PORT, 3000),
    dataDir: dataDir,
    storageAtRisk: railway && !volume,
    secret: env.APP_SECRET || '',
    setupCode: (env.SETUP_CODE || '').trim(),
    setupWanted: production,
    // The email address of an admin who lost their phone and their recovery codes. See totp.js.
    twoStepOff: (env.TWO_STEP_OFF || '').trim().toLowerCase(),
    adminEmails: list(env.ADMIN_EMAILS).map((s) => s.toLowerCase()),
    trustProxyHops: num(env.TRUST_PROXY_HOPS, 0),
    // Railway writes the visitor's address in this header. Anywhere else, X-Forwarded-For is counted from the end.
    ipHeader: (env.CLIENT_IP_HEADER || (railway && !env.TRUST_PROXY_HOPS ? 'x-real-ip' : '')).toLowerCase(),
    ai: {
      provider: env.AI_PROVIDER || (env.ANTHROPIC_API_KEY ? 'anthropic' : production ? 'none' : 'standin'),
      model: env.AI_MODEL || 'claude-haiku-5-5',
      anthropicKey: env.ANTHROPIC_API_KEY || '',
      compatibleUrl: (env.AI_COMPATIBLE_URL || '').replace(/\/+$/, ''),
      compatibleKey: env.AI_COMPATIBLE_KEY || '',
      effort: env.AI_EFFORT || 'medium',
      doubleCheck: bool(env.AI_DOUBLE_CHECK, true),
      thirdLook: bool(env.AI_THIRD_LOOK, true),
      exact: bool(env.AI_EXACT_WORDS, true), // the AI chooses the facts, and plain code or the owner's own sentence is the answer
      photoList: bool(env.AI_PHOTO_LIST, false), // a photo of a price list becomes products. Off until the app's owner has tried it
      timeoutMs: num(env.AI_TIMEOUT_MS, 25000),
      standinMs: num(env.AI_STANDIN_MS, 0), // makes the stand-in as slow as a real AI, for the test with many people
      priceIn: num(env.AI_PRICE_IN, 0.1), // US dollars per million tokens
      priceOut: num(env.AI_PRICE_OUT, 0.5),
      dailyBudgetUsd: num(env.AI_DAILY_BUDGET_USD, 5),
      allowStandin: bool(env.ALLOW_STANDIN_AI, false),
    },
    email: {
      provider: env.EMAIL_PROVIDER || (env.RESEND_API_KEY ? 'resend' : production ? 'none' : 'log'),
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
    // A new installation stays closed to customers until the owner opens it on the Setup page.
    signupsOpen: bool(env.SIGNUPS_OPEN, !production),
    fromEnv: new Set(Object.keys(env).filter((k) => env[k])),
  };
  if (c.secret === '' && !production) c.secret = 'development-only-secret-do-not-use-in-production';
  const problems = [];
  if (production) {
    if (c.secret && c.secret.length < 32) problems.push('APP_SECRET must be at least 32 characters. Leave it out, and the app makes one by itself.');
    // With no address yet, the app takes the one it is first opened at. See app.js.
    if (c.baseUrl && !/^https:\/\/[^/]+$/.test(c.baseUrl)) problems.push('BASE_URL must be your https address with no path, such as https://example.com');
    if (c.ai.provider === 'standin' && !c.ai.allowStandin) problems.push('The stand-in AI is for tests. Leave out AI_PROVIDER, and connect a real AI on the Setup page.');
    if (!env.TRUST_PROXY_HOPS && !c.ipHeader) problems.push('Set TRUST_PROXY_HOPS to the number of proxies in front of the app: 1 behind one Caddy, nginx or most hosts, and 0 with none. It decides whose address the limits count.');
  }
  if (!['anthropic', 'openai-compatible', 'standin', 'none'].includes(c.ai.provider)) problems.push(`AI_PROVIDER "${c.ai.provider}" is not one of anthropic, openai-compatible, standin.`);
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
