// Small helpers for the owner's pages. Everything except photo upload also works without this file.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  for (const b of $$('[data-copy]')) b.addEventListener('click', async () => {
    const from = $(b.dataset.copy), text = 'value' in from ? from.value : from.textContent, old = b.textContent;
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch {
      const r = document.createRange(); r.selectNodeContents(from); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected. Now copy it';
    }
    setTimeout(() => { b.textContent = old; }, 2500);
  });
  for (const f of $$('form[data-confirm]')) f.addEventListener('submit', (e) => { if (!confirm(f.dataset.confirm)) e.preventDefault(); });
  // One press, one request.
  for (const f of $$('form')) f.addEventListener('submit', (e) => { if (!e.defaultPrevented) setTimeout(() => $$('button', f).forEach((b) => { b.disabled = true; }), 0); });
  addEventListener('pageshow', () => $$('form button').forEach((b) => { b.disabled = false; }));

  const text = $('#post-text'), count = $('#post-count'), photo = $('#photo-name');
  if (text && count) {
    const show = () => {
      const max = photo.value ? 1024 : 4096, left = max - text.value.length;
      count.textContent = left >= 0 ? `${left.toLocaleString('en-US')} characters left` : `${-left} characters too long for Telegram`;
      count.classList.toggle('danger', left < 0);
    };
    const file = $('#photo-file'), img = $('#photo-view'), drop = $('#photo-drop'), note = $('#photo-note');
    const set = (name, url) => { photo.value = name; img.hidden = drop.hidden = !name; if (url) img.src = url; show(); };
    file.addEventListener('change', async () => {
      const f = file.files[0];
      if (!f) return;
      note.textContent = 'Uploading the photo…';
      try {
        if (f.size > 8e6) throw new Error('That photo is over 8 MB. Please pick a smaller one.');
        const r = await fetch(file.dataset.to, { method: 'POST', headers: { 'content-type': 'application/octet-stream', accept: 'application/json', 'x-csrf': file.dataset.csrf }, body: f });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        set(d.name, URL.createObjectURL(f)); note.textContent = 'Photo added.';
      } catch (e) { note.textContent = e.message || 'The photo did not upload. Please try again.'; }
      file.value = '';
    });
    drop.addEventListener('click', () => { set(''); img.removeAttribute('src'); note.textContent = 'Photo removed.'; });
    text.addEventListener('input', show); show();
  }
  const zone = $('select[data-guess-zone]');
  if (zone) {
    // Browsers and servers can use different names for one place, such as Kolkata and Calcutta. This compares what each name stands for.
    const real = (z) => { try { return new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; } catch { return ''; } };
    const mine = Intl.DateTimeFormat().resolvedOptions().timeZone, all = [...zone.options], found = all.find((o) => o.value === mine) || all.find((o) => real(o.value) === mine);
    if (found) zone.value = found.value;
  }
})();
