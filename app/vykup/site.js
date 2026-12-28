// Связь страницы /vykup с сервером: общая база, вход через Telegram.
// Игра обращается к window.claude.use('db' | 'user') — так она работает и в
// прототипе. Здесь то же самое отвечает наш сервер (/api/vykup/*).
(() => {
  const COLL = ['orders', 'deals', 'goods', 'people', 'calls'], EVERY = 5000;
  const st = { rev: 0, me: { id: 'me', guest: true }, docs: {}, subs: {}, fund: 0, busy: null, fails: 0, timer: 0, touched: Date.now() };
  for (const c of COLL) { st.docs[c] = new Map(); st.subs[c] = []; }
  const err = (say, code) => Object.assign(new Error(say), { say, code });

  async function api(path, body) {
    let res;
    try {
      res = await fetch('/api/vykup/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { headers: { accept: 'application/json' } });
    } catch (e) { throw err('Нет связи с сервером. Попробуйте ещё раз', 'net'); }
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw err(j.message && j.message !== 'Ошибка сервера' ? j.message : 'Не получилось. Попробуйте ещё раз', j.error || res.status);
    return j;
  }
  const fire = (c) => { const docs = [...st.docs[c]].map(([id, d]) => ({ id, exists: true, data: () => d })); for (const f of st.subs[c]) f({ docs, metadata: { fromCache: false } }); };

  async function pull(full) {
    const first = full || !st.rev, j = await api('sync?since=' + (first ? 0 : st.rev));
    // вошёл или вышел: видно теперь другое, берём всё заново
    if (!first && j.me.id !== st.me.id) { if (j.me.guest) { location.reload(); return; } st.me = j.me; return pull(true); }
    st.me = j.me; st.fund = j.fund; const hit = new Set(first ? COLL : []);
    if (first) for (const c of COLL) st.docs[c] = new Map();
    for (const q of j.docs) { if (!st.docs[q.c]) continue; if (q.x) st.docs[q.c].delete(q.id); else st.docs[q.c].set(q.id, q.d); hit.add(q.c); }
    st.rev = j.rev; for (const c of hit) fire(c);
    if (j.more) return pull();
  }
  const sync = (full) => { if (st.busy && !full) return st.busy; const p = (st.busy || Promise.resolve()).catch(() => {}).then(() => pull(full)).then(() => { st.fails = 0; }).finally(() => { if (st.busy === p) st.busy = null; }); st.busy = p; return p; };
  function plan() {
    clearTimeout(st.timer); if (document.hidden) return;
    const idle = Date.now() - st.touched > 5 * 60000;
    st.timer = setTimeout(() => sync().catch(() => { st.fails += 1; }).finally(plan), st.fails ? Math.min(30000, EVERY * 2 ** st.fails) : idle ? 20000 : EVERY);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync().catch(() => { st.fails += 1; }).finally(plan); });
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { const was = st.touched; st.touched = Date.now(); if (st.touched - was > 5 * 60000) plan(); }, { passive: true });

  const ready = (async () => { for (let i = 0; ; i++) { try { await sync(true); plan(); return; } catch (e) { await new Promise((r) => setTimeout(r, Math.min(15000, 1500 * (i + 1)))); } } })();

  const split = (p) => { const a = p.split('/'); return a[0] === 'data' ? { c: 'app', id: 'app' } : { c: a[0], id: a.slice(1).join('/') }; };
  async function save(op, path, d) {
    const { c, id } = split(path); if (st.me.guest) { if (c === 'app') return; throw err('Войдите через Telegram', 'login'); }
    const r = await api('doc', { op, c, id, d }); if (c === 'app') return;
    if (r.x) st.docs[c].delete(id); else if (r.d) st.docs[c].set(id, r.d); fire(c); st.touched = Date.now(); sync().catch(() => {});
  }
  const db = {
    doc: (path) => ({
      async get() { const { c, id } = split(path); if (c !== 'app') { const d = st.docs[c].get(id); return { exists: !!d, data: () => d }; } if (st.me.guest) return { exists: false, data: () => null }; const { app } = await api('app'); return { exists: !!app, data: () => app }; },
      set: (d) => save('set', path, d), update: (d) => save('update', path, d), delete: () => save('delete', path)
    }),
    collection: (c) => ({ onSnapshot(f) { st.subs[c].push(f); if (st.rev) fire(c); return () => { st.subs[c] = st.subs[c].filter((x) => x !== f); }; } })
  };

  /* ---------- вход: ссылка на бота и число, которое нужно выбрать в Telegram ---------- */
  let open = null;
  const lastNo = () => { try { return JSON.parse(localStorage.getItem('vykup.no')) || ''; } catch (e) { return ''; } };
  function login() {
    if (open) return open.p; const o = open = {}; o.p = new Promise((done) => {
      const el = document.createElement('div'); el.className = 'vyl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Вход');
      el.innerHTML = '<div><button type="button" class="vyx" aria-label="Закрыть">✕</button><h2>Вход через Telegram</h2><p>Так мы узнаем вас и напишем, когда ответят, оплатят или появится заказ на ваше дело.</p><label><input type="checkbox"><span>Мне есть 18 лет. Принимаю <a href="/vykup/terms" target="_blank" rel="noopener">условия биржи и согласие на обработку данных</a></span></label><a class="vyb off" target="_blank" rel="noopener" aria-disabled="true">Открыть Telegram</a><p class="vyn" hidden>Нажмите Start и выберите в боте число<b></b></p><p class="vys" role="status"></p></div>';
      document.body.append(el); const $ = (s) => el.querySelector(s), a = $('.vyb'), ok = $('input'), was = document.activeElement; let L = null, t = 0, end = false;
      const close = (u) => { if (end) return; end = true; clearTimeout(t); open = null; el.remove(); if (was && was.focus) was.focus(); done(u); }, say = (s) => { $('.vys').textContent = s; };
      const start = async () => { L = null; a.removeAttribute('href'); say(''); try { L = await api('login', { no: lastNo() }); if (end) return; a.href = L.url; $('.vyn b').textContent = L.num; set(); } catch (e) { say(e.say); } };
      const set = () => { const on = ok.checked && L; a.classList.toggle('off', !on); a.setAttribute('aria-disabled', String(!on)); };
      const look = async () => {
        clearTimeout(t); if (end || !L) return; let r = null; try { r = await api('login/check', { key: L.key }); } catch (e) { /* попробуем ещё раз */ } if (end) return;
        if (r && r.state === 'ok') { say('Входим…'); try { await sync(true); } catch (e) { /* догонит опрос */ } st.me = r.me; close(r.me); return; }
        if (r && r.state === 'no') { $('.vyn').hidden = true; await start(); say('Число не совпало. Нажмите «Открыть Telegram» ещё раз.'); return; }
        if (r && r.state === 'old') { $('.vyn').hidden = true; await start(); say('Ссылка устарела. Нажмите «Открыть Telegram» ещё раз.'); return; }
        t = setTimeout(look, 2000);
      };
      ok.onchange = set; a.onclick = (e) => { if (!ok.checked || !L) { e.preventDefault(); say(L ? 'Отметьте согласие с условиями' : 'Готовим ссылку, секунду'); return; } $('.vyn').hidden = false; say('Ждём ответа из Telegram…'); t = setTimeout(look, 1500); };
      $('.vyx').onclick = () => close(null); el.onclick = (e) => { if (e.target === el) close(null); }; el.onkeydown = (e) => { if (e.key === 'Escape') close(null); };
      const vis = () => { if (end) document.removeEventListener('visibilitychange', vis); else if (!document.hidden && !$('.vyn').hidden) look(); }; document.addEventListener('visibilitychange', vis); ok.focus(); start();
    }); return o.p;
  }
  const css = document.createElement('style'); css.textContent = '.vyl{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:16px;background:rgba(4,8,20,.72);overflow:auto}.vyl>div{position:relative;width:min(430px,100%);background:#10203c;color:#eef3fb;border:1px solid #3a4c6e;border-radius:18px;padding:24px 22px;box-shadow:0 24px 70px rgba(0,0,0,.5)}.vyl h2{font:700 27px/1.15 var(--ser);margin:0 40px 8px 0}.vyl p{margin:0 0 14px;font-size:16px;line-height:1.45;color:#ccd7e8}.vyl label{display:flex;gap:11px;align-items:flex-start;font-size:15px;line-height:1.4;margin-bottom:16px;cursor:pointer}.vyl input{width:22px;height:22px;margin:0;flex:none;accent-color:#ffca5f}.vyl label a{color:#ffd98a}.vyb{display:flex;align-items:center;justify-content:center;min-height:54px;border-radius:12px;background:#ffca5f;color:#231703!important;font-weight:700;font-size:18px;text-decoration:none}.vyb:hover{background:#ffd98a}.vyb.off{background:#4a5672;color:#dfe7f4!important}.vyn{text-align:center;margin:18px 0 6px!important}.vyn b{display:block;font-size:58px;line-height:1.1;color:#ffca5f;font-variant-numeric:tabular-nums}.vys{min-height:1.45em;margin:12px 0 0!important;text-align:center;font-size:15px!important}.vyx{position:absolute;top:12px;right:12px;width:44px;height:44px;border:0;background:none;color:#eef3fb;font-size:17px;border-radius:10px}.vyx:hover{background:#1c3052}'; document.head.append(css);

  window.VYKUP = { login, fund: () => st.fund, no: () => st.me.no || '', async logout() { try { await api('logout', {}); } catch (e) { return; } try { localStorage.removeItem('vykup.app'); localStorage.removeItem('vykup.no'); } catch (e) { /* память браузера закрыта */ } location.reload(); } };
  window.claude = { use: async (n) => { await ready; return n === 'db' ? db : n === 'user' ? { id: async () => st.me.id, isOwner: async () => !!st.me.own } : null; } };
})();
