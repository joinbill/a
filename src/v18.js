/* =====================================================================
   第十八批（12-12）：人选跟进、订单模板、大字版、发送失败重发和弱网提示、
   已读未读跟账号走、订单卡上的“按时对账”
   ===================================================================== */

/* ---------- 一、人选跟进：约下次联系的时间，到点出现在首页 ---------- */
const DAYMS = 86400000;
const dayStart = ts => { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const fuAt = n => dayStart(T()) + n * DAYMS + 9 * 3600000;                       // n 天后的早上 9 点
const fuDue = p => !!(p && p.fu && p.fu.at && p.fu.at <= T() + 12 * 3600000 && dayStart(p.fu.at) <= dayStart(T()));   // 约的是今天或更早
const fuTxt = ts => { const d = Math.round((dayStart(ts) - dayStart(T())) / DAYMS); return d < 0 ? '过期 ' + (-d) + ' 天' : d === 0 ? '今天' : d === 1 ? '明天' : d === 2 ? '后天' : fmtDate(ts).split(' ')[0]; };
const fuList = a => vals('people').filter(p => p.agentId === a.id && p.fu && p.fu.at).sort((x, y) => x.fu.at - y.fu.at);
function fuBlock(p) {
  const f = p.fu, due = fuDue(p);
  const st = f ? `<div class="hint ${due ? 'w' : ''}">下次联系：<b style="color:var(--ink)">${esc(fuTxt(f.at))}</b>${f.note ? ' · ' + esc(f.note) : ''}${due ? '（到时间了）' : ''}</div>`
    : p.lastContact ? `<div class="hint">上次联系：${esc(ago(p.lastContact))}。再约一个下次的时间？</div>` : '<div class="hint">约一个下次联系的时间，到点会出现在首页“今天要办的事”里。</div>';
  const q = ([t, n]) => `<button type="button" class="op" data-a="fuQuick" data-arg="${esc(p.id)}|${n}">${t}</button>`;
  return `<div class="fld"><label>跟进（选填）</label>${st}
  ${fld('备注', 'fu_note', { def: f ? f.note || '' : '', ph: '例如：问他下周能不能上班', max: 30 })}
  <div class="opts">${[['明天', 1], ['后天', 2], ['3 天后', 3], ['下周', 7]].map(q).join('')}</div>
  <div class="two"><input class="in" type="date" data-f="fu_d" value="${esc(F('fu_d', ''))}" min="${ymd(T())}" aria-label="自己选日期"><button type="button" class="btn sec" data-a="fuDate" data-arg="${esc(p.id)}">定这一天</button></div>
  ${f ? `<div class="btns">${btn('已联系', 'fuDone', p.id, 'sec')}${btn('取消提醒', 'fuClear', p.id, 'sec')}</div>` : ''}</div>`;
}
(function () {
  const s0 = SHEETS.pplOne;
  SHEETS.pplOne = s => {
    const h = s0(s), p = D.people[s.id]; if (!p) return h;
    const at = '<div class="fld"><label for="f-pnm">';
    return h.includes(at) ? h.replace(at, fuBlock(p) + at) : h.replace('<button class="lnk" style="color:var(--bad-ink)"', fuBlock(p) + '<button class="lnk" style="color:var(--bad-ink)"');
  };
  const t0 = todos;
  todos = function (a) {
    const L = t0.apply(this, arguments), due = fuList(a).filter(fuDue);
    if (due.length) L.push({ p: 1, k: '', i: 'user', t: due.length === 1 ? `该联系 ${pname(due[0])} 了` : `该联系 ${due.length} 位人选了`, s: due.slice(0, 3).map(p => pname(p) + (p.fu.note ? '：' + p.fu.note : '')).join('；'), a: 'tab', arg: 'people' });
    return L.sort((x, y) => x.p - y.p);
  };
  const pp0 = peoplePage;
  peoplePage = function (a) {
    const h = pp0.apply(this, arguments), due = fuList(a).filter(fuDue); if (!due.length || ui.pplSel) return h;
    const blk = `${sech('该联系的人', due.length + ' 位')}<div class="grp">${due.slice(0, 5).map(p => `<button class="li" data-a="openPplOne" data-arg="${esc(p.id)}">${pAv(p)}<span class="t"><b>${esc(pname(p))} ${chip(esc(fuTxt(p.fu.at)), 'w')}</b><span>${esc(p.fu.note || '点开可以改时间，联系完点“已联系”')}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>`;
    return h.includes('<div class="fcw">') ? h.replace('<div class="fcw">', blk + '<div class="fcw">') : h + blk;
  };
})();
async function fuSet(id, at) {
  const p = D.people[id]; if (!p) return;
  const note = String(F('fu_note', (p.fu || {}).note || '')).trim().slice(0, 30);
  if (note && bannedHit(note)) return toast('里面有不能出现的词，请改一下');
  await patch('people', id, { fu: { at, note, setAt: T() } }); toast('已约好：' + fuTxt(at) + '联系');
}
Object.assign(ACT, {
  fuQuick: a => { const [id, n] = String(a).split('|'); return fuSet(id, fuAt(+n)); },
  fuDate: id => {
    const d = String(F('fu_d', '')); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('先选一个日期');
    const [y, m, dd] = d.split('-').map(Number), at = new Date(y, m - 1, dd, 9).getTime();
    if (at < dayStart(T())) return toast('日期不能是过去'); return fuSet(id, at);
  },
  fuDone: async id => { await patch('people', id, { fu: null, lastContact: T() }); toast('已记下，联系过了'); },
  fuClear: async id => { await patch('people', id, { fu: null }); toast('已取消提醒'); }
});

/* ---------- 二、企业订单模板：常发的岗位存起来，下次只改日期 ---------- */
const otDoc = () => E() ? 'tpl-' + E().id : null;
const otList = () => { const k = otDoc(); return k && D.meta[k] && Array.isArray(D.meta[k].list) ? D.meta[k].list : []; };
function otSnap(oid) {                    // 用“再发一单”同样的口径取一份表单，取完把页面原样放回去
  const keep = { form: ui.form, tab: ui.tab.ent, nav: ui.nav.ent, sheet: ui.sheet }, r0 = render; let snap = null;
  render = function () { };
  try { ACT.repost(oid); snap = JSON.parse(JSON.stringify(ui.form)); }
  finally { render = r0; ui.form = keep.form; ui.tab.ent = keep.tab; ui.nav.ent = keep.nav; ui.sheet = keep.sheet; }
  if (snap) delete snap._from; return snap;
}
(function () {
  const e0 = entOrderPage;
  entOrderPage = function (id) {
    const h = e0.apply(this, arguments); if (!D.orders[id]) return h;
    const b = `<button class="btn sec block" data-a="otSave" data-arg="${esc(id)}">${ic('file', 18)}存为模板</button>`;
    return h.replace(/(<button[^>]*data-a="repost"[^>]*>[\s\S]*?<\/button>)/, '$1' + b);
  };
  const pub0 = entPublish;
  entPublish = function (e) {
    const h = pub0.apply(this, arguments), L = otList();
    const chips = L.slice(0, 4).map(t => `<button type="button" class="qch" data-a="otUse" data-arg="${esc(t.id)}">模板：${esc(t.name)}</button>`).join('') + (L.length ? `<button type="button" class="qch" data-a="openOtpls">管理模板</button>` : '');
    return chips ? h.replace(/(<div class="qchips"><span class="meta"[^>]*>试一下：<\/span>)/, '$1' + chips) : h;
  };
})();
SHEETS.otpls = () => {
  const L = otList();
  return `<h2>我的模板</h2><div class="hint">常发的岗位存成模板，下次一点就填好，只改人数和到岗时间。在“订单”里点开一张订单，点“存为模板”。</div>
  ${L.length ? `<div class="grp">${L.map(t => `<div class="wk"><div class="t"><b class="ell">${esc(t.name)}</b><span class="ell">${esc(t.area || '')} · ${esc(t.f.pay || '')} 元/${esc(t.f.payUnit || '')}</span></div><div class="ac">${btn('用这个', 'otUse', t.id, 'sm')}${btn('删除', 'otDel', t.id, 'sec sm')}</div></div>`).join('')}</div>` : empty('还没有模板', '在订单里点“存为模板”')}
  ${btn('关闭', 'closeSheet', null, 'sec block')}`;
};
Object.assign(ACT, {
  otSave: async oid => {
    const o = D.orders[oid], k = otDoc(); if (!o || !k) return;
    const snap = otSnap(oid); if (!snap) return toast('这张订单存不成模板');
    const list = otList().filter(t => t.name !== o.title); list.unshift({ id: 't' + uid(), name: o.title, area: o.area || '', f: snap, at: T() });
    if (list.length > 10) list.length = 10;
    await put('meta', k, { list }); toast('已存为模板「' + o.title + '」，发布时点“模板”就能用');
  },
  otUse: id => {
    const t = otList().find(x => x.id === id); if (!t) return;
    ui.form = Object.assign({}, JSON.parse(JSON.stringify(t.f)), { _from: t.name + ' 模板' }); ui.tab.ent = 'chats'; ui.nav.ent = [{ p: 'grp', id: E().id }, { p: 'newpost' }]; ui.sheet = null; render();
  },
  otDel: async id => { const k = otDoc(); if (!k) return; await put('meta', k, { list: otList().filter(t => t.id !== id) }); toast('已删除模板'); },
  openOtpls: () => openSheet('otpls')
});

/* ---------- 三、大字版：只放大文字，版面照常排 ---------- */
const BIG_KEY = 'zj.big';
const bigOn = () => { try { return localStorage.getItem(BIG_KEY) === '1'; } catch (e) { return !!ui.bigMem; } };
function applyBig() { try { document.documentElement.classList.toggle('big', bigOn()); } catch (e) { } }
applyBig();
function fontRow() {
  const on = bigOn();
  return `<div class="grp"><div class="li fontrow"><span class="t"><b>字体大小</b><span>字太小看不清，就选“大”</span></span><div class="segc"><button class="${on ? '' : 'on'}" data-a="bigSet" data-arg="0">标准</button><button class="${on ? 'on' : ''}" data-a="bigSet" data-arg="1">大</button></div></div></div>`;
}
Object.assign(ACT, { bigSet: v => { ui.bigMem = v === '1'; try { localStorage.setItem(BIG_KEY, v === '1' ? '1' : '0'); } catch (e) { } applyBig(); render(); } });
(function () {
  const lg = '<button class="btn sec block" data-a="logout">';
  const am = agentMe, em = entMe, wm = workerMine;
  agentMe = function (a) { const h = am.apply(this, arguments); return h.includes(lg) ? h.replace(lg, fontRow() + lg) : h + fontRow(); };
  entMe = function (e) { const h = em.apply(this, arguments); return h.includes(lg) ? h.replace(lg, fontRow() + lg) : h + fontRow(); };
  workerMine = function () { return wm.apply(this, arguments) + fontRow(); };
})();

/* ---------- 四、发送失败重发、断网提示、发送中 ---------- */
let wFail = 0;
(function () {
  const w0 = w;
  w = async function () { const r = await w0.apply(this, arguments); if (r === null) wFail = Date.now(); return r; };   // w 保存失败会返回 null
  const pm = postMsg;
  postMsg = async function (oid, text, card, aid, quiet, img, retry) {
    wFail = 0;
    const id = await pm.call(this, oid, text, card, aid, quiet, img);
    if (wFail) {
      if (retry) return null;
      (ui.outbox = ui.outbox || []).push({ k: 'o' + uid(), a: [oid, text, card, aid, quiet, img], oid, aid: aid || null, text: card ? '[' + (card.title || '卡片') + ']' : img ? '[图片]' : String(text || '') });
      render(); return null;
    }
    return id;
  };
  const outbar = (oid, aid) => {
    const L = (ui.outbox || []).filter(x => x.oid === oid && (x.aid || null) === (aid || null)); if (!L.length) return '';
    return `<div class="outbar"><span class="sp"><b>${L.length > 1 ? L.length + ' 条消息' : '1 条消息'}没发出去</b><span>${esc(L[0].text.slice(0, 30))}</span></span><button class="btn sm" data-a="msgResend" data-arg="${esc(L[0].k)}">重发</button><button class="btn sm sec" data-a="msgDrop" data-arg="${esc(L[0].k)}">不发了</button></div>`;
  };
  const dc = dmComposer, cc = chatComposer;
  dmComposer = function (oid, aid) { const h = dc.apply(this, arguments); return ui.msgSel ? h : outbar(oid, aid) + h; };
  chatComposer = function (oid) { const h = cc.apply(this, arguments); return ui.msgSel ? h : outbar(oid, null) + h; };
  const tab0 = ACT.tab; ACT.tab = function () { ui.outbox = (ui.outbox || []).filter(x => x.keep); return tab0.apply(this, arguments); };
})();
Object.assign(ACT, {
  msgResend: async k => {
    const x = (ui.outbox || []).find(o => o.k === k); if (!x) return;
    const a = x.a.slice(); a[6] = true;
    const id = await postMsg.apply(null, [a[0], a[1], a[2], a[3], a[4], a[5], true]);
    if (id) { ui.outbox = ui.outbox.filter(o => o.k !== k); render(); toast('已发出'); } else toast('还是没发出去，等网络好一点再试');
  },
  msgDrop: k => { ui.outbox = (ui.outbox || []).filter(o => o.k !== k); render(); }
});
/* 断网时顶上一条提示；还没确认送到的消息标“发送中” */
(function () {
  const r0 = render;
  const netMsg = () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return '没有网络。发出去的消息会在网络恢复后自动发送。';
    if (typeof window.__pendingCount === 'function' && window.__pendingCount() > 0 && Date.now() - (ui.pendSince || (ui.pendSince = Date.now())) > 6000) return '网络不太好，消息还在发送中，请稍等。';
    if (!(typeof window.__pendingCount === 'function' && window.__pendingCount() > 0)) ui.pendSince = 0;
    return '';
  };
  render = function () {
    r0.apply(this, arguments);
    try {
      const m = netMsg(); let nb = document.getElementById('netbar');
      if (m) { if (!nb) { nb = document.createElement('div'); nb.id = 'netbar'; nb.setAttribute('role', 'status'); document.body.appendChild(nb); } nb.textContent = m; }
      else if (nb) nb.remove();
      if (typeof window.__isPending === 'function') document.querySelectorAll('.cm.me[data-mid]').forEach(el => { el.classList.toggle('pend', !!window.__isPending('msgs', el.dataset.mid)); });
    } catch (e) { }
  };
  addEventListener('offline', () => render()); addEventListener('online', () => render());
  addEventListener('pendclear', () => render());   /* 云端模式：排队的修改全部传完了，马上去掉“发送中…” */
  setInterval(() => { if (typeof window.__pendingCount === 'function' && (window.__pendingCount() > 0 || document.getElementById('netbar') || document.querySelector('.cm.pend'))) schedule(true); }, 3000);
  /* 第一次打开、数据还没到：先给一个提示，不要一片空白 */
  const sh0 = shell;
  shell = function () { return (!D.meta.inited && !vals('agents').length) ? '<div class="bootw"><div class="spin"></div><b>正在准备…</b><span>第一次打开要几秒钟</span></div>' : sh0.apply(this, arguments); };
})();

/* ---------- 五、已读 / 未读跟账号走（以前只存在这台设备的浏览器里） ---------- */
(function () {
  const ra0 = rdAll, rs0 = rdSet; let pend = {}, tm = 0;
  rdAll = function () {
    const o = ra0.apply(this, arguments), cl = (typeof cvPrefs === 'function' ? cvPrefs().rd : null) || {};
    for (const k in cl) if (cl[k] > (o[k] || 0)) o[k] = cl[k];
    return o;
  };
  const flush = async () => {
    tm = 0; const up = pend; pend = {}; if (!Object.keys(up).length || !cvDoc()) return;
    const cur = Object.assign({}, cvPrefs().rd || {}); let ch = false;
    for (const k in up) if (up[k] > (cur[k] || 0)) { cur[k] = up[k]; ch = true; }
    if (ch) await cvSave({ rd: cur });
  };
  const queue = (k, ts) => { pend[k] = Math.max(pend[k] || 0, ts); if (!tm) tm = setTimeout(flush, 700); };
  rdSet = function (oid, aid, ts) { rs0.apply(this, arguments); if (myId()) queue(rdK(oid, aid), ts); };
  /* 老用户：这台设备里已经读过的，第一次进来时补传到账号上 */
  const r1 = render;
  render = function () {
    r1.apply(this, arguments);
    const id = myId && myId(), key = sess.role + ':' + id;
    if (id && cvDoc() && ui.rdSynced !== key && D.meta && D.meta.inited) {
      ui.rdSynced = key;
      try { const loc = JSON.parse(localStorage.getItem(RD_KEY) || '{}'); for (const k in loc) if (k.indexOf(key + ':') === 0) queue(k, loc[k]); } catch (e) { }
    }
  };
})();

/* ---------- 六、订单卡上直接看到企业按时对账率（免费放出；更细的明细还是 VIP） ---------- */
const payRate = e => { const c = (e && e.credit) || {}, n = c.stmts || 0; return n > 0 ? Math.max(0, Math.round(100 * (n - (c.late || 0)) / n)) : null; };
(function () {
  const pc = poolCard;
  poolCard = function (o, a) {
    const h = pc.apply(this, arguments), r = payRate(D.ents[o.entId]);
    return r == null ? h : h.replace(/<span>(守信率 \d+%)<\/span>/, `<span>$1 · 按时对账 ${r}%</span>`);
  };
})();
