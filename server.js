import { loadConfig } from './src/config.js';
import { createApp } from './src/app.js';

let config;
try { config = loadConfig(); } catch (e) { console.error(e.message); process.exit(1); }
const app = createApp(config);
app.stopJobs = app.jobs.start();
app.server.listen(config.port, () => app.log('started', { address: config.baseUrl, port: config.port, ai: app.ai.name, email: config.email.provider }));
app.server.on('error', (e) => { console.error(e.message); process.exit(1); });
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { app.log('stopping', {}); setTimeout(() => process.exit(0), 20000).unref(); app.close().then(() => process.exit(0)); });
process.on('unhandledRejection', (e) => app.log('error', { where: 'unhandled', error: e?.stack || String(e) }));
