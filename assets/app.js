(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, en = root.lang == 'en';
  // spelling-tolerant matching: drops quotes, niqqud and punctuation
  const norm = s => s.toLowerCase().replace(/[֑-ׇ"'״׳”“’‘.,?!:;()]/g, '').replace(/[-–—־]/g, ' ').replace(/\s+/g, ' ').trim();
  const hit = (text, q) => norm(q).split(' ').every(w => text.includes(w));

  // ---------- navigation ----------
  const burger = $('.burger'), items = $$('.has');
  const shut = keep => items.forEach(i => { if (i != keep) { i.classList.remove('open'); $('button', i).setAttribute('aria-expanded', false); } });
  burger.onclick = () => { const on = root.classList.toggle('nav-open'); burger.setAttribute('aria-expanded', on); };
  items.forEach(li => { $('button', li).onclick = e => { const on = li.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', on); shut(on ? li : null); }; });
  document.addEventListener('click', e => { if (!e.target.closest('.has')) shut(); });
  document.addEventListener('keydown', e => { if (e.key == 'Escape') { const o = $('.has.open > button'); shut(); o?.focus(); if (root.classList.contains('nav-open')) { burger.click(); burger.focus(); } } });

  // ---------- video ----------
  const dv = $('.dlg-v'), play = src => { const v = document.createElement('video'); v.src = src; v.controls = v.autoplay = v.playsInline = true; v.poster = src.replace('.mp4', '.jpg'); return v; };
  $$('[data-video]').forEach(b => b.onclick = () => {
    if (b.classList.contains('big')) { const w = document.createElement('div'); w.className = 'big'; w.append(play(b.dataset.video)); b.replaceWith(w); $('video', w).focus(); }
    else { $('.dlg-b', dv).replaceChildren(play(b.dataset.video)); dv.showModal(); }
  });
  $$('[data-embed]').forEach(b => b.onclick = () => { const f = document.createElement('iframe'); f.src = b.dataset.embed; f.title = b.getAttribute('aria-label'); f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'; f.allowFullscreen = true; b.replaceWith(f); f.focus(); });
  dv.addEventListener('close', () => $('.dlg-b', dv).replaceChildren());
  $('[data-close]').onclick = () => dv.close();
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target == d) d.close(); }));

  // ---------- site search ----------
  const ds = $('.dlg-s'), si = $('input', ds), sr = $('.ds-r', ds); let idx;
  const openSearch = () => { ds.showModal(); si.focus(); if (!idx) { const s = document.createElement('script'); s.src = '/soferstam-preview/assets/search-index.js?v=8fe56441'; s.onload = () => { idx = window.SEARCH.map(r => ({ ...r, a: norm(r.t), b: norm(r.d + ' ' + r.x) })); search(); }; document.head.append(s); } };
  function search() {
    const q = norm(si.value); if (!idx) return;
    const res = !q ? [] : idx.map(r => { const t = hit(r.a, q), all = t || hit(r.a + ' ' + r.b, q); return all ? [(t ? 10 : 0) + (r.a.startsWith(q) ? 5 : 0) + (r.l == (en ? 'en' : 'he') ? 3 : 0) - (r.u.includes('#') ? 1 : 0), r] : null; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 12);
    sr.replaceChildren(...res.map(([, r]) => { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('strong'), s = document.createElement('span'); a.href = r.u; b.textContent = r.t; s.textContent = r.d; if (r.l == 'en') a.dir = 'ltr'; a.append(b, s); li.append(a); return li; }));
    $('.empty', ds).hidden = !q || res.length > 0;
  }
  si.oninput = search; si.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); $('a', sr)?.click(); } };
  sr.onclick = e => { if (e.target.closest('a')) ds.close(); };
  $$('[data-search]').forEach(b => b.onclick = openSearch);
  document.addEventListener('keydown', e => { if (e.key == '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !ds.open) { e.preventDefault(); openSearch(); } });

  // ---------- FAQ ----------
  $$('[data-faq]').forEach(f => {
    const tabs = $$('.chip', f), groups = $$('.fg', f), inp = $('input', f), empty = $('.empty', f);
    const show = g => { tabs.forEach(t => { const on = t.dataset.g == g; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); }); groups.forEach(x => { x.hidden = tabs.length > 0 && x.dataset.g != g; const h = $('.fg-t', x); if (h) h.hidden = true; $$('details', x).forEach(d => d.hidden = false); }); empty.hidden = true; };
    tabs.forEach(t => t.onclick = () => { if (inp) inp.value = ''; show(t.dataset.g); });
    if (inp) inp.oninput = () => {
      const q = norm(inp.value); if (!q) return show(tabs.length ? '0' : null);
      let n = 0; tabs.forEach(t => { t.classList.remove('on'); t.setAttribute('aria-pressed', false); });
      groups.forEach(x => { let c = 0; $$('details', x).forEach(d => { const ok = hit(norm(d.textContent), q); d.hidden = !ok; c += ok; }); x.hidden = !c; const h = $('.fg-t', x); if (h) h.hidden = false; n += c; });
      empty.hidden = n > 0;
    };
  });
  const openHash = () => { const d = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d?.matches('details')) { const g = d.closest('.fg'); $$('.chip', d.closest('[data-faq]')).find(t => t.dataset.g == g.dataset.g)?.click(); d.open = true; requestAnimationFrame(() => d.scrollIntoView({ block: 'center' })); } };
  addEventListener('hashchange', openHash); openHash();

  // ---------- copy / print ----------
  $$('[data-copy]').forEach(b => b.onclick = async () => {
    const url = location.origin + location.pathname + b.dataset.copy, label = $('span', b) || b.lastChild, old = label.textContent;
    try { await navigator.clipboard.writeText(url); } catch { const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    label.textContent = en ? 'Copied' : 'הקישור הועתק'; setTimeout(() => label.textContent = old, 1800);
  });
  $$('[data-print]').forEach(b => b.onclick = () => print());

  // ---------- course filter ----------
  $$('.catalog').forEach(c => {
    const cards = $$('[data-tags]', c), count = $('.count', c);
    const run = f => { let n = 0; cards.forEach(x => { x.hidden = f && !x.dataset.tags.split(' ').includes(f); n += !x.hidden; }); count.textContent = n + ' קורסים'; $$('.chip', c).forEach(b => { const on = b.dataset.f == f; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
    $$('.chip', c).forEach(b => b.onclick = () => run(b.dataset.f)); run('');
  });

  // ---------- portal + blog filter ----------
  const filter = (inp, els, scope, after) => { if (inp) inp.oninput = () => { const q = norm(inp.value); let n = 0; els.forEach(x => { x.hidden = !!q && !hit(norm(x.textContent), q); n += !x.hidden; }); after?.(); $('.empty', scope).hidden = n > 0; }; };
  const po = $('.portal'); if (po) filter($('[data-portal]'), $$('.tiles li', po), po, () => $$('.pg', po).forEach(g => g.hidden = !$('li:not([hidden])', g)));
  const bl = $('.blog'); if (bl) filter($('[data-blog]'), $$('[data-post]', bl), bl);

  // ---------- rabbis directory ----------
  $$('.dir').forEach(d => {
    const f = $('.dir-f', d), rows = $$('tbody tr', d), count = $('.count', d);
    const run = () => { let n = 0; const q = norm(f.q.value); rows.forEach(r => { const s = r.dataset.shita; r.hidden = !((!q || hit(norm($('th', r).textContent + ' ' + r.dataset.city), q)) && (!f.city.value || r.dataset.city == f.city.value) && (!f.shita.value || s == f.shita.value || (s == 'הכל' && f.shita.value != 'הכל')) && (!f.wa.checked || r.dataset.wa)); n += !r.hidden; }); count.textContent = n == 1 ? 'מו"צ אחד' : n + ' מו"צים'; $('.empty', d).hidden = n > 0; $('table', d).hidden = !n; };
    f.oninput = run; run();
  });

  // ---------- forms ----------
  $$('[data-form]').forEach(f => {
    const ok = $('.form-ok', f), say = (el, m) => { el.setAttribute('aria-invalid', !!m); document.getElementById(el.id + '-e').textContent = m; return !m; };
    const check = el => { const v = el.value.trim(); if (el.required && !v) return say(el, en ? 'Please fill in this field' : 'צריך למלא את השדה הזה'); if (v && el.type == 'email' && !/^\S+@\S+\.\S{2,}$/.test(v)) return say(el, en ? 'Please check the email address' : 'כתובת המייל לא תקינה'); if (v && el.type == 'tel' && v.replace(/\D/g, '').length < 9) return say(el, en ? 'Please check the phone number' : 'מספר הטלפון קצר מדי'); return say(el, ''); };
    const els = $$('input:not([type=radio]),textarea', f);
    els.forEach(el => el.onblur = () => { if (el.value || el.getAttribute('aria-invalid')) check(el); });
    f.onsubmit = async e => {
      e.preventDefault(); const bad = els.filter(el => !check(el)); if (bad.length) return bad[0].focus();
      const data = new FormData(f), lines = [...data].filter(([, v]) => String(v).trim()).map(([k, v]) => `${k}: ${v}`);
      if (f.dataset.endpoint) { try { data.append('form', f.dataset.form); const r = await fetch(f.dataset.endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } }); if (!r.ok) throw 0; f.reset(); ok.textContent = en ? 'Thank you! Your details were sent.' : 'תודה! הפרטים נשלחו.'; } catch { ok.textContent = en ? 'Sending failed. Please try again or contact us on WhatsApp.' : 'השליחה נכשלה. נסו שוב, או כתבו לנו בווטסאפ.'; } return; }
      window.open('https://wa.me/972586438687?text=' + encodeURIComponent(f.dataset.intro + '\n' + lines.join('\n')), '_blank', 'noopener');
      ok.textContent = en ? 'WhatsApp opened with your details. Press send there to finish.' : 'ווטסאפ נפתח עם הפרטים. לחצו שם על שליחה כדי לסיים.';
    };
  });

  // ---------- install portal ----------
  const ins = $('[data-install]'); let ev;
  addEventListener('beforeinstallprompt', e => { if (!ins) return; e.preventDefault(); ev = e; ins.hidden = false; });
  if (ins) { ins.onclick = () => { ev?.prompt(); ins.hidden = true; }; if (matchMedia('(display-mode: standalone)').matches) ins.closest('.sec').hidden = true; else if (/iPhone|iPad/.test(navigator.userAgent)) $('[data-install-hint]').textContent = 'באייפון: לחצו על כפתור השיתוף בדפדפן ובחרו "הוספה למסך הבית".'; }

  // ---------- accessibility menu ----------
  const ab = $('.a11y-b'), ap = $('#a11y'); let st = {}; try { st = JSON.parse(localStorage.a11y || '{}'); } catch { } st.on ??= []; st.z ??= 100;
  const paint = () => { $$('[data-a]', ap).forEach(b => { const on = st.on.includes(b.dataset.a); b.setAttribute('aria-pressed', on); root.classList.toggle('a-' + b.dataset.a, on); }); root.style.fontSize = st.z == 100 ? '' : st.z + '%'; $('output', ap).textContent = st.z + '%'; try { localStorage.a11y = JSON.stringify(st); } catch { } };
  const toggle = on => { ap.hidden = !on; ab.setAttribute('aria-expanded', on); };
  ab.onclick = () => toggle(ap.hidden);
  $$('[data-a]', ap).forEach(b => b.onclick = () => { const k = b.dataset.a; st.on = st.on.includes(k) ? st.on.filter(x => x != k) : [...st.on, k]; paint(); });
  $$('[data-z]', ap).forEach(b => b.onclick = () => { st.z = Math.min(150, Math.max(90, st.z + 10 * b.dataset.z)); paint(); });
  $('[data-a-reset]').onclick = () => { st = { on: [], z: 100 }; paint(); };
  document.addEventListener('keydown', e => { if (e.key == 'Escape' && !ap.hidden) { toggle(false); ab.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.a11y')) toggle(false); }); paint();

  // ---------- sticky call to action (phone) ----------
  const head = $('.hero, .ph'); if ($('.stick') && head) new IntersectionObserver(([e]) => root.classList.toggle('show-stick', !e.isIntersecting)).observe(head);

  // ---------- statistics: the same accounts as the old site, only on the live domain ----------
  if (/(^|\.)soferstam\.org$/.test(location.hostname)) {
    const w = window, add = u => { const s = document.createElement('script'); s.async = true; s.src = u; document.head.append(s); };
    w.dataLayer = w.dataLayer || []; w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag('js', new Date()); w.gtag('config', 'G-NDM23CD9KE'); w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    add('https://www.googletagmanager.com/gtag/js?id=G-NDM23CD9KE'); add('https://www.googletagmanager.com/gtm.js?id=GTM-NDW8TL77');
    const n = w.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; w._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    add('https://connect.facebook.net/en_US/fbevents.js'); w.fbq('init', '675916629686878'); w.fbq('track', 'PageView');
  }
})();
