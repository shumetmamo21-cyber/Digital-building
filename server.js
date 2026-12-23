import { loadConfig } from './src/config.js';
import { createApp } from './src/app.js';
import { applyRestore } from './src/restore.js';

let config;
try { config = loadConfig(); } catch (e) { console.error(e.message); process.exit(1); }
if (applyRestore(config.dataDir)) console.log(JSON.stringify({ what: 'restored', note: 'The backup is in place.' }));
const app = createApp(config);
// Used after a backup was uploaded. The host starts the app again, and then the backup is put in place.
app.restart = () => app.close().finally(() => process.exit(1));
app.stopJobs = app.jobs.start();
app.server.listen(config.port, () => app.log('started', { address: config.baseUrl, port: config.port, ai: app.ai.name, email: config.email.provider }));
app.server.on('error', (e) => { console.error(e.message); process.exit(1); });
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { app.log('stopping', {}); setTimeout(() => process.exit(0), 20000).unref(); app.close().then(() => process.exit(0)); });
process.on('unhandledRejection', (e) => app.log('error', { where: 'unhandled', error: e?.stack || String(e) }));
