// Small helpers for the owner's pages. Everything except photo upload also works without this file.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // The words this file puts on a page, in the language of the page.
  const words = JSON.parse(document.body.dataset.words || '{}'), w = (s, n = '') => (words[s] || s).replace('{1}', n);
  const live = $('#live'), say = (s) => { if (live) { live.textContent = ''; setTimeout(() => { live.textContent = s; }, 50); } };
  // After a form was sent, the page is new, and a screen reader starts at the top. This puts it at what came of it.
  const said = $('[data-said]'); if (said) { said.tabIndex = -1; said.focus({ preventScroll: !!location.hash }); }
  // A long list gets shorter while somebody types. What has a number already stays in sight.
  for (const box of $$('[data-filter]')) { box.hidden = false; const f = $('input', box); f.addEventListener('input', () => { const s = f.value.trim().toLowerCase(); $$(`${box.dataset.filter}>li`).forEach((li) => { li.hidden = !!s && li.textContent.toLowerCase().indexOf(s) < 0 && !$('input', li).value; }); }); f.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); }); }
  // The phone's own sheet for sharing, where the browser has one. Otherwise the same button copies the text.
  for (const b of $$('[data-share]')) { b.hidden = false; if (!navigator.share) b.textContent = w('Copy the text'); }
  for (const b of $$('[data-copy]')) b.addEventListener('click', async () => {
    // The app of a bank takes no spaces in a number.
    const from = $(b.dataset.copy), all = 'value' in from ? from.value : from.textContent, text = 'bare' in b.dataset ? all.replace(/[\s-]/g, '') : all, old = b.textContent;
    if ('share' in b.dataset && navigator.share) try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); b.textContent = b.dataset.saidCopy || w('Copied'); say(b.textContent); } catch {
      from.hidden = false; const r = document.createRange(); r.selectNodeContents(from); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = w('Selected. Now copy it'); say(w('Selected. Now copy it'));
    }
    setTimeout(() => { b.textContent = old; }, 2500);
  });
  // The question can stand on the form, or on the one button that was pressed.
  let last = null; document.addEventListener('click', (e) => { last = e.target.closest ? e.target.closest('button') : null; });
  for (const f of $$('form')) f.addEventListener('submit', (e) => { const b = e.submitter || (last && last.form === f ? last : null), ask = (b && b.dataset.confirm) || f.dataset.confirm; if (ask && !confirm(ask)) e.preventDefault(); });
  // Another plan or another time has another amount. The old one is gone until the new one is shown.
  const picks = $('form[data-pick]'); if (picks) picks.addEventListener('change', () => $$('[data-sum]').forEach((e) => { e.hidden = true; }));
  // One press, one request.
  for (const f of $$('form')) f.addEventListener('submit', (e) => { if (!e.defaultPrevented) setTimeout(() => {
    const pressed = e.submitter || (last && last.form === f ? last : $('button', f)); if (pressed) pressed.setAttribute('aria-busy', 'true');
    $$('button', f).forEach((b) => { b.disabled = true; });
    // A download doesn't open a new page, so its button has to come back.
    if ('download' in f.dataset) setTimeout(() => $$('button', f).forEach((b) => { b.disabled = false; b.removeAttribute('aria-busy'); }), 4000);
  }, 0); });
  // One reply is open at a time. What was typed in the others stays there.
  const replies = $$('details.answer');
  for (const d of replies) d.addEventListener('toggle', () => { if (!d.open) return; for (const o of replies) if (o !== d) o.open = false; const top = d.getBoundingClientRect().top; if (top < 0) scrollBy(0, top - 90); });
  // After a minute a delete can't be taken back any more, so its button goes.
  for (const u of $$('[data-left]')) setTimeout(() => { const b = $('form', u), here = b.contains(document.activeElement); b.remove(); if (here) u.focus(); }, Number(u.dataset.left));
  // Work that takes a while says so, where the button was.
  for (const f of $$('form[data-wait]')) f.addEventListener('submit', (e) => { if (!e.defaultPrevented) { const b = $('button', f); b.dataset.old = b.textContent; b.textContent = f.dataset.wait; say(f.dataset.wait); } });
  for (const b of $$('[data-print]')) b.addEventListener('click', () => print());
  addEventListener('pageshow', () => $$('form button').forEach((b) => { b.disabled = false; b.removeAttribute('aria-busy'); if (b.dataset.old) b.textContent = b.dataset.old; }));

  // Draws a photo again in a smaller size, as a JPG. Where it was taken is not in the new one. `always`: also when that makes no smaller file.
  const load = (f) => (window.createImageBitmap ? createImageBitmap(f) : new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(f); }));
  const shrink = async (f, most, always) => {
    try {
      const pic = await load(f), k = Math.min(1, most / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
      c.width = Math.round(pic.width * k); c.height = Math.round(pic.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(pic, 0, 0, c.width, c.height);
      const out = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
      return out && (out.size < f.size || always) ? out : f;
    } catch { return f; }
  };
  // A photo of a price list: one choice sends it, and the page with its lines opens by itself. It stays here until then, so that nobody has to take it twice.
  const list = $('#list-photo');
  if (list) {
    const note = $('#list-photo-note'), again = $('#list-photo-again'); let held = null;
    const send = async () => {
      again.hidden = true; list.disabled = true; note.className = 'small'; note.textContent = w('Reading your photo. This can take a minute…');
      let more = true;
      try {
        held = held || await shrink(list.files[0], 2000, true);
        if (held.size > 3.7e6) { more = false; throw new Error(w('That photo is too large. Pick a smaller one.')); }
        const r = await fetch(list.dataset.list, { method: 'POST', headers: { 'content-type': 'application/octet-stream', accept: 'application/json', 'x-csrf': list.dataset.csrf }, body: held }), d = await r.json();
        if (!r.ok) { more = !!d.again; throw new Error(d.error); }
        location.href = d.to; return;
      } catch (e) { note.className = 'note bad'; note.textContent = (e.name !== 'TypeError' && e.name !== 'SyntaxError' && e.message) || w('The photo did not arrive. Please try again.'); }
      again.hidden = !more; list.disabled = false; if (!more) { held = null; list.value = ''; }
    };
    list.addEventListener('change', () => { if (list.files[0]) { held = null; send(); } });
    again.addEventListener('click', send);
    // After "back", the old answer of this page is over.
    addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  }

  // A page can hold more than one picture. The parts that belong together begin with the same word.
  let going = 0;
  for (const file of $$('input[type=file][data-to$="/photos"]')) {
    const id = file.id.replace(/-file$/, ''), photo = $(`#${id}-name`), text = $('#post-text'), count = $('#post-count');
    let near = 0;
    const show = () => {
      if (!count) return;
      const max = photo.value ? 1024 : 4096, left = max - text.value.length;
      count.textContent = left >= 0 ? w('{1} characters left', left.toLocaleString('en-US')) : w('{1} characters too long for Telegram', -left);
      count.classList.toggle('danger', left < 0);
      // Said when it gets close and when it is too long, and not at every letter.
      const now = left < 0 ? 2 : left <= 100 ? 1 : 0; if (now !== near && now) say(count.textContent); near = now;
    };
    const img = $(`#${id}-view`), drop = $(`#${id}-drop`), note = $(`#${id}-note`);
    const set = (name, url) => { photo.value = name; img.hidden = drop.hidden = !name; if (url) img.src = url; show(); };
    // Phone photos are often far bigger than any network shows. A smaller copy uploads faster, and saves mobile data.
    // A product's photo is only ever shown small, so it is made small, for customers with little data. That also takes out where it was taken.
    const most = Number(file.dataset.most) || 2048;
    const smaller = (f) => (f.size < 1e6 && !file.dataset.most ? f : shrink(f, most, !!file.dataset.most));
    file.addEventListener('change', async () => {
      const f = file.files[0];
      if (!f) return;
      note.textContent = w('Uploading the photo…');
      // Posting has to wait for the photo, or the post would go out without it.
      const buttons = $$('button', file.form); buttons.forEach((b) => { b.disabled = true; }); going++;
      try {
        const send = await smaller(f);
        if (send.size > 8e6) throw new Error(w('That photo is over 8 MB. Please pick a smaller one.'));
        const r = await fetch(file.dataset.to, { method: 'POST', headers: { 'content-type': 'application/octet-stream', accept: 'application/json', 'x-csrf': file.dataset.csrf }, body: send });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        set(d.name, URL.createObjectURL(f)); note.textContent = w('Photo added.');
      } catch (e) { note.textContent = e.message || w('The photo did not upload. Please try again.'); }
      // Two pictures can be on their way at once. The form waits for both.
      if (!--going) buttons.forEach((b) => { b.disabled = false; });
      file.value = '';
    });
    drop.addEventListener('click', () => { set(''); img.removeAttribute('src'); note.textContent = w('Photo removed.'); file.focus(); });
    if (text) { text.addEventListener('input', show); show(); }
  }
  // A table file is turned into lines on the server, and put into the box to be checked.
  const table = $('#table-file');
  if (table) table.addEventListener('change', async () => {
    const f = table.files[0], note = $('#table-note'); if (!f) return;
    note.textContent = w('Reading the file…');
    try {
      const r = await fetch(table.dataset.to, { method: 'POST', headers: { 'content-type': 'application/octet-stream', accept: 'application/json', 'x-csrf': table.dataset.csrf }, body: f }), d = await r.json();
      if (!r.ok) throw new Error(d.error);
      $('#list').value = d.list; note.textContent = d.note || w('The file is in the box below. Now press the button to check it.');
    } catch (e) { note.textContent = e.message || w('That did not work. Please try again.'); }
    table.value = '';
  });
  // A text file that the server reads and keeps. Its page then opens again.
  for (const f of $$('input[type=file][data-text]')) f.addEventListener('change', async () => {
    const note = $(`#${f.id.replace('-file', '-note')}`); if (!f.files[0]) return;
    note.textContent = w('Reading the file…');
    try {
      const r = await fetch(f.dataset.text, { method: 'POST', headers: { 'content-type': 'application/octet-stream', accept: 'application/json', 'x-csrf': f.dataset.csrf }, body: f.files[0] }), d = await r.json();
      if (!r.ok) throw new Error(d.error);
      location.href = '/admin?ok=freshset';
    } catch (e) { note.textContent = e.message || w('That did not work. Please try again.'); f.value = ''; }
  });
  const back = $('form[data-restore]');
  if (back) back.addEventListener('submit', async (e) => {
    e.preventDefault();
    const note = $('#rnote'), b = $('button', back);
    b.disabled = true; note.textContent = 'Uploading. Keep this page open…';
    try {
      const r = await fetch('/setup/restore', { method: 'POST', headers: { 'content-type': 'application/octet-stream', accept: 'application/json', 'x-setup-code': encodeURIComponent($('#rcode').value) }, body: $('#rfile').files[0] });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error);
      note.textContent = 'The backup is in place. The app starts again now. Open this page again in a minute, then sign in.';
    } catch (x) { note.textContent = x.message || 'The upload did not work. Please try again.'; b.disabled = false; }
  });
  // The app on the home screen. The helper file in the background shows notifications and the page without internet, and keeps nothing of a shop.
  const helper = 'serviceWorker' in navigator && location.pathname.startsWith('/app') ? navigator.serviceWorker.register('/sw.js', { scope: '/app' }).catch(() => null) : null;
  const install = $('[data-install]');
  addEventListener('beforeinstallprompt', (e) => { if (!install) return; e.preventDefault(); install.hidden = false; $('button', install).onclick = () => { install.hidden = true; e.prompt(); }; });
  const pushForm = $('#push'), bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), text64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  if (pushForm && helper && 'PushManager' in window && 'Notification' in window) {
    pushForm.hidden = false; $('[data-push-no]').hidden = true;
    pushForm.addEventListener('submit', async (e) => {
      e.preventDefault(); const b = $('button', pushForm), bad = $('[data-oops]', pushForm), v = new FormData(pushForm), old = b.textContent; bad.textContent = ''; b.textContent = w('Turning it on…');
      try {
        // The question of the browser has to come right after the press.
        if (await Notification.requestPermission() !== 'granted') throw new Error(w('This browser said no to notifications. Allow them in its settings for this page, and try again.'));
        const reg = await helper; if (!reg) throw new Error(w('That did not work. Please try again.'));
        const ready = reg.active ? reg : await navigator.serviceWorker.ready, had = await ready.pushManager.getSubscription(); if (had) await had.unsubscribe();
        const s = await ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(pushForm.dataset.key) }).catch(() => { throw new Error(w('This browser did not give an address for notifications. Try Chrome, and check your connection.')); });
        const r = await fetch('/app/phone/on', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', 'x-csrf': pushForm.dataset.csrf }, body: JSON.stringify({ endpoint: s.endpoint, p256dh: text64(s.getKey('p256dh')), auth: text64(s.getKey('auth')), kinds: v.getAll('kinds'), quiet_from: v.get('quiet_from'), quiet_to: v.get('quiet_to'), zone: Intl.DateTimeFormat().resolvedOptions().timeZone }) }), d = await r.json().catch(() => ({}));
        if (!r.ok) { await s.unsubscribe().catch(() => {}); throw new Error(d.error || w('That did not work. Please try again.')); }
        location.href = '/app/phone?ok=phoneon';
      } catch (x) { bad.textContent = x.message; b.textContent = old; setTimeout(() => { b.disabled = false; }, 20); }
    });
  }
  // Turning it off and signing out also take the address back in the browser itself.
  for (const f of $$('form[data-push-off],form[action="/logout"]')) f.addEventListener('submit', () => { if (helper) helper.then((r) => r && r.pushManager && r.pushManager.getSubscription()).then((s) => s && s.unsubscribe()).catch(() => {}); });
  const zone = $('select[data-guess-zone]');
  if (zone) {
    // Browsers and servers can use different names for one place, such as Kolkata and Calcutta. This compares what each name stands for.
    const real = (z) => { try { return new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; } catch { return ''; } };
    const mine = Intl.DateTimeFormat().resolvedOptions().timeZone, all = [...zone.options], found = all.find((o) => o.value === mine) || all.find((o) => real(o.value) === mine);
    if (found) { zone.value = found.value; const fold = $('details[data-fold]'); if (fold) fold.open = false; }
  }
})();
