import { loadConfig } from './src/config.js';
import { createApp } from './src/app.js';
import { applyRestore } from './src/restore.js';
import { warm } from './src/beside.js';

let config;
try { config = loadConfig(); } catch (e) { console.error(e.message); process.exit(1); }
if (applyRestore(config.dataDir)) console.log(JSON.stringify({ what: 'restored', note: 'The backup is in place.' }));
let app;
try { app = createApp(config); } catch (e) {
  // In plain words first, because this line is all that the host shows.
  console.error(JSON.stringify({ what: 'start_failed', reason: /full|ENOSPC/i.test(String(e.message)) ? 'The disk is full. Make the volume of this app larger, then start it again.' : 'The app could not start. The lines below say why.', error: e.stack || String(e) }));
  process.exit(1);
}
// Used after a backup was uploaded. The host starts the app again, and then the backup is put in place.
app.restart = () => app.close().finally(() => process.exit(1));
app.stopJobs = app.jobs.start();
app.server.listen(config.port, () => app.log('started', { address: config.baseUrl, port: config.port, ai: app.ai.name, email: config.email.provider }));
// Large word patterns are made ready in small steps now, so that no first visitor has to wait for them.
setImmediate(() => warm());
app.server.on('error', (e) => { console.error(e.message); process.exit(1); });
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { app.log('stopping', {}); setTimeout(() => process.exit(0), 20000).unref(); app.close().then(() => process.exit(0)); });
process.on('unhandledRejection', (e) => app.log('error', { where: 'unhandled', error: e?.stack || String(e) }));
