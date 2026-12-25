// Shows the owner's notifications, and a page that says so when there is no internet. It keeps no page of a shop on the phone.
const KEEP = 'offline-1', OFF = '/app/offline';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(KEEP).then((c) => c.addAll([OFF, '/app.css'])).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== KEEP).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// Only an opened page that can't be reached gets the page without internet. Everything else goes its usual way, and nothing is stored.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(async () => (await caches.match(OFF)) || Response.error()));
  else if (u.origin === location.origin && u.pathname === '/app.css') e.respondWith(fetch(e.request).catch(async () => (await caches.match('/app.css')) || Response.error()));
});
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* shown without words of its own */ }
  e.waitUntil(self.registration.showNotification(String(d.title || location.hostname), { body: String(d.body || ''), tag: String(d.tag || 'news'), renotify: true, icon: '/icon-192.png', data: { url: String(d.url || '/app') } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  // Only a page of this app, whatever stands in the notification.
  const u = new URL(e.notification.data?.url || '/app', location.origin), to = u.origin === location.origin && u.pathname.startsWith('/app') ? u.href : `${location.origin}/app`;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => {
    const open = all.find((c) => new URL(c.url).pathname.startsWith('/app'));
    return open ? open.focus().then((c) => (c || open).navigate(to)).catch(() => self.clients.openWindow(to)) : self.clients.openWindow(to);
  }));
});
