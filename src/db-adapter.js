/* 数据适配器：让这个页面在普通网址上也有一套和 Claude 里一样的数据接口。
 * 有云端存储（/api/db 且配了 Redis）→ 所有设备共享同一份数据，约 3 秒内同步；
 * 没有云端存储 → 只存在这台设备的浏览器里（IndexedDB），同一浏览器的多个窗口会同步。
 * 在 Claude 里打开时（已经有 window.claude）这段什么都不做。 */
(function () {
  if (window.claude && window.claude.use) return;
  const SEED = JSON.parse(document.getElementById('seed-data').textContent);
  const SEED_STR = JSON.stringify(SEED);
  const clone = x => JSON.parse(JSON.stringify(x));
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- 内存里的当前视图 ---------- */
  const cols = Object.create(null);                       // 集合名 -> Map(id -> 文档)
  const colMap = c => cols[c] || (cols[c] = new Map());
  const subs = [];
  function applyLocal(o) {
    const m = colMap(o.c);
    if (o.op === 'set') m.set(o.id, clone(o.data));
    else if (o.op === 'delete') m.delete(o.id);
    else m.set(o.id, Object.assign({}, m.get(o.id) || {}, clone(o.data)));
  }
  const snap = c => ({ docs: Array.from(colMap(c)).map(([id, d]) => ({ id, data: () => clone(d) })), metadata: { fromCache: false } });
  const emit = s => { try { s.cb(snap(s.col)); } catch (e) { console.error(e); } };
  const dirty = new Set(); let nt = 0;
  function touch(c) {
    dirty.add(c);
    if (nt) return;
    nt = setTimeout(() => { nt = 0; const ds = Array.from(dirty); dirty.clear(); ds.forEach(k => subs.filter(s => s.col === k).forEach(emit)); }, 0);
  }

  let mode = 'memory';
  let doWrite = async () => {};
  const db = {
    collection: col => ({
      onSnapshot(cb, err) {
        const s = { col, cb, err }; subs.push(s); setTimeout(() => emit(s), 0);
        return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
      },
    }),
    doc: p => {
      const i = p.indexOf('/'), c = p.slice(0, i), id = p.slice(i + 1);
      const mk = (op, data) => ({ c, id, op, data: data === undefined ? undefined : clone(data) });
      return {
        set: d => doWrite(mk('set', d)),
        update: d => doWrite(mk('update', d)),
        delete: () => doWrite(mk('delete')),
        get: async () => { const d = colMap(c).get(id); return { exists: d !== undefined, data: () => clone(d) }; },
      };
    },
  };

  /* ---------- 本机模式：IndexedDB + BroadcastChannel ---------- */
  async function startLocal() {
    mode = 'local'; window.__storeMode = mode;
    let idb = null;
    try {
      idb = await new Promise((res, rej) => {
        const r = indexedDB.open('zj-demo', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('docs');
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
      });
    } catch (e) { idb = null; mode = 'memory'; window.__storeMode = mode; }
    if (idb) {
      await new Promise(res => {
        try {
          const rq = idb.transaction('docs').objectStore('docs').openCursor();
          rq.onsuccess = () => { const cur = rq.result; if (cur) { const k = String(cur.key), i = k.indexOf('/'); colMap(k.slice(0, i)).set(k.slice(i + 1), cur.value); cur.continue(); } else res(); };
          rq.onerror = () => res();
        } catch (e) { res(); }
      });
    }
    const persist = o => {
      if (!idb) return;
      try {
        const st = idb.transaction('docs', 'readwrite').objectStore('docs'), k = o.c + '/' + o.id;
        if (o.op === 'delete') st.delete(k); else st.put(clone(colMap(o.c).get(o.id)), k);
      } catch (e) { /* 存不下就算了，页面里还是对的 */ }
    };
    const bc = 'BroadcastChannel' in window ? new BroadcastChannel('zj-demo') : null;
    if (bc) bc.onmessage = ev => {
      const m = ev.data; if (!m || !m.c) return;
      if (m.d === null) colMap(m.c).delete(m.id); else colMap(m.c).set(m.id, m.d);
      touch(m.c);
    };
    doWrite = async o => {
      applyLocal(o); touch(o.c); persist(o);
      if (bc) { try { const d = colMap(o.c).get(o.id); bc.postMessage({ c: o.c, id: o.id, d: d === undefined ? null : clone(d) }); } catch (e) {} }
    };
    const cur = colMap('meta').get('seed');
    if (!cur || JSON.stringify(cur) !== SEED_STR) await doWrite({ c: 'meta', id: 'seed', op: 'set', data: clone(SEED) });
  }

  /* ---------- 云端模式：乐观写入 + 批量上传 + 轮询 ---------- */
  async function startRemote() {
    let gv = -1, vers = {}, inflight = 0, ackSeq = 0, fails = 0, pfails = 0, ft = 0, pt = 0, maxN = 100, lastAct = Date.now();
    const pend = [];                                      // 还没被服务器确认的修改（含正在上传的）
    window.__isPending = (c, id) => pend.some(o => o.c === c && o.id === id);   // 给界面用：这条还没传到服务器（显示“发送中…”）
    window.__pendingCount = () => pend.length;

    function applyServerCol(c, obj) {
      const old = colMap(c), nm = new Map();
      Object.keys(obj).forEach(id => nm.set(id, obj[id]));
      cols[c] = nm;
      pend.forEach(o => { if (o.c === c) applyLocal(o); });  // 自己还没确认的修改盖在服务器数据上面，避免界面跳回去
      let ch = nm.size !== old.size;
      if (!ch) for (const [id, d] of nm) { const o = old.get(id); if (!o || JSON.stringify(o) !== JSON.stringify(d)) { ch = true; break; } }
      if (ch) touch(c);
    }
    async function poll() {
      const seq0 = ackSeq;
      let r;
      try {
        r = await fetch('/api/db?gv=' + gv + '&vers=' + encodeURIComponent(JSON.stringify(vers)), { cache: 'no-store' });
        if (!r.ok) return false;
        r = await r.json();
      } catch (e) { return false; }
      if (!r || !r.ok) return false;
      if (seq0 !== ackSeq) return 'retry';               // 期间自己的修改刚被确认，这份回答可能是旧的，丢掉重来
      if (!r.same) Object.keys(r.cols || {}).forEach(c => applyServerCol(c, r.cols[c]));
      gv = r.gv; if (r.vers) vers = r.vers;
      return true;
    }
    for (let i = 0; ; i++) {                              // 首次同步；失败就抛出，由外面退回本机模式
      const ok = await poll();
      if (ok === true) break;
      if (i >= 3) throw new Error('sync');
      await sleep(300);
    }

    const kick = () => { if (!ft && !inflight && pend.length) ft = setTimeout(flush, 40); };
    async function flush() {
      ft = 0;
      if (inflight || !pend.length) return;
      let n = 0, bytes = 0;
      for (const o of pend) {
        const sz = o.data ? JSON.stringify(o.data).length : 40;
        if (n && (n >= maxN || bytes + sz > 600000)) break;
        n++; bytes += sz;
      }
      const batch = pend.slice(0, n); inflight = n;
      let r = null;
      try { r = await fetch('/api/db', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ops: batch.map(o => ({ c: o.c, id: o.id, op: o.op, data: o.data })) }) }); } catch (e) { r = null; }
      inflight = 0;
      if (r && r.ok) { pend.splice(0, n); ackSeq++; fails = 0; if (!pend.length) { try { dispatchEvent(new Event('pendclear')); } catch (e) { } } kick(); return; }
      if (r && r.status === 413 && n > 1) { maxN = Math.ceil(n / 2); ft = setTimeout(flush, 0); return; }
      if (r && r.status >= 400 && r.status < 500 && r.status !== 429) {
        console.warn('有一批修改被服务器拒绝，已放弃', r.status);   // 重试也没用，丢掉免得卡死
        pend.splice(0, n); ackSeq++; gv = -1; vers = {}; kick(); sched(0); return;
      }
      fails++; ft = setTimeout(flush, Math.min(10000, 800 * Math.pow(2, Math.min(fails, 4))));
    }
    doWrite = async o => { applyLocal(o); touch(o.c); pend.push(o); kick(); };

    const sched = ms => { clearTimeout(pt); pt = setTimeout(loop, ms); };
    async function loop() {
      if (document.visibilityState === 'hidden') return;   // 切走了就停，切回来再拉
      const r = await poll();
      if (r === 'retry') return sched(250);
      if (!r) { pfails++; return sched(Math.min(15000, 3000 * pfails)); }
      pfails = 0;
      sched(Date.now() - lastAct > 60000 ? 8000 : 2500);
    }
    ['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sched(0); });
    addEventListener('online', () => { sched(0); if (pend.length && !inflight) { clearTimeout(ft); fails = 0; ft = setTimeout(flush, 0); } });   // 网络一恢复，马上补传，不等退避计时
    sched(2500);

    mode = 'cloud'; window.__storeMode = mode;
    const cur = colMap('meta').get('seed');
    if (!cur || JSON.stringify(cur) !== SEED_STR) await doWrite({ c: 'meta', id: 'seed', op: 'set', data: clone(SEED) });
  }

  const ready = (async () => {
    let remote = false;
    try {
      const r = await fetch('/api/db?ping=1', { cache: 'no-store' });
      if (r.ok) { const j = await r.json(); remote = !!(j && j.ok && j.store); }
    } catch (e) { remote = false; }
    if (remote) {
      try { await startRemote(); return db; }
      catch (e) { console.warn('云端同步没起来，改用本机存储', e); Object.keys(cols).forEach(k => delete cols[k]); }
    }
    await startLocal();
    return db;
  })();
  window.__storeMode = 'pending';
  window.claude = { use: async n => (n === 'db' ? await ready : null) };
})();
