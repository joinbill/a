/* ============ 发布查重、刷新、在招上限、没人接问“还招吗”（第七版 · 第八轮） ============
   重复发招聘会把群刷屏、把真正在招的挤到上面看不见。做法：
   1. 发布时和自己在招的比：原文一样，或者“岗位 + 地区 + 工资 + 返费”一样，就先问“刷新那条 / 去改那条 / 仍然另发”
   2. “刷新”：同一条招聘，24 小时一次，推到群里最新，不新增订单
   3. 上限（我定的数，没有数据支撑，先放着）：免费在招 20 条、每天新发 10 条，VIP ×5
   4. 发出 3 天没人接：提醒企业“还招吗”，继续招 = 刷新并再延 7 天，不招了 = 收起来（不算撤单，不扣守信）
   ================================================================ */
const GRP_LIVE_CAP = 20, GRP_DAY_CAP = 10, CAP_VIP_X = 5, REFRESH_GAP = DAY, IDLE_AFTER = 3 * DAY, KEEP_DAYS = 7;
const liveCapOf = e => (e && e.vip ? GRP_LIVE_CAP * CAP_VIP_X : GRP_LIVE_CAP);
const dayCapOf = e => (e && e.vip ? GRP_DAY_CAP * CAP_VIP_X : GRP_DAY_CAP);
const normTxt = t => String(t || '').replace(/[\s\u3000，。,.;；:：!！?？、~～\-—（）()【】\[\]]/g, '').toLowerCase();
/* 原文的“指纹”：去掉空格标点后做个短哈希，存在订单上，用来认出“同一段话又贴了一遍” */
function srcKeyOf(src) {
  const k = normTxt(src); if (k.length < 8) return '';
  let h = 5381; for (let i = 0; i < k.length; i++) h = ((h << 5) + h + k.charCodeAt(i)) | 0;
  return h.toString(36) + '-' + k.length;
}
const areaNorm = a => normTxt(!a || a === AREA_NONE ? '' : a);
const liveOf = eid => vals('orders').filter(o => o.entId === eid && orderLive(o) && !isExpired(o) && !o.stopNew);
function dupOf(e, f, src) {
  const key = src ? srcKeyOf(src) : '', tt = normTxt(f.title), ar = areaNorm(f.area);
  /* 有几条都像的，认最近动过的那条（刷新、改它最有用） */
  return liveOf(e.id).filter(o =>
    (key && o.srcKey === key) ||
    (tt && normTxt(o.title) === tt && areaNorm(o.area) === ar && +o.pay.amount === +f.pay && +o.fee.amount === +f.fee)).sort((a, b) => lastTouch(b) - lastTouch(a))[0] || null;
}
const orderClaimN = o => liveClaims(o.id).length;     /* 这一条有几家中介接了 */
const lastTouch = o => Math.max(o.createdAt || 0, o.refreshedAt || 0);
const refreshWait = o => Math.max(0, lastTouch(o) + REFRESH_GAP - T());      /* 还要等多久才能刷新（毫秒） */

/* ---------- 发布前的把关：查重 → 上限 ---------- */
function pubGate(f, e, src) {
  if (ui.dupOK) ui.dupOK = false;
  else {
    const d = dupOf(e, f, src);
    if (d) { ui.dupArgs = { f, src }; openSheet('dup', { id: d.id }); return true; }
  }
  const live = liveOf(e.id).length, cap = liveCapOf(e);
  if (live >= cap) { toast(`在招已经有 ${live} 条了（${e.vip ? 'VIP' : '免费版'}最多 ${cap} 条）。先把不招的“不招了”收起来，再发新的${e.vip ? '' : '；升级 VIP 可以放宽'}`, 5200); return true; }
  const day = vals('orders').filter(o => o.entId === e.id && (o.createdAt || 0) > T() - DAY).length, dcap = dayCapOf(e);
  if (day >= dcap) { toast(`24 小时内已经新发了 ${day} 条（最多 ${dcap} 条）。重复的招聘可以“刷新”，不用再发`, 5200); return true; }
  return false;
}
(function () {
  const p0 = doPublish;
  doPublish = async function (f, e, src) { if (pubGate(f, e, src)) return; return p0.apply(this, arguments); };
})();

SHEETS.dup = s => {
  const e = E(), o = D.orders[s.id]; if (!e || !o) return '';
  const n = orderClaimN(o), w = refreshWait(o);
  const sub = `${ago(o.createdAt)}发布，还在招，${n ? '已有 ' + n + ' 家中介接了' : '还没有中介接'}。`;
  return `<h2>这条和之前发的差不多</h2>
  <div class="card stack"><div><b>${esc(postLabel(o))}</b><div class="hint">${sub}重复发会把群刷屏，建议刷新或修改那一条。</div></div></div>
  <div class="vbtns">
    ${w ? `<div class="hint">刚发（或刚刷新）不久，${esc(leftTxt(T() + w))}后才能刷新。</div>` + btn('去看那一条', 'dupJump', o.id, 'block') : sbtn('刷新那一条（推到群里最新）', 'dupRefresh', o.id, 'block', '处理中…')}
    ${btn('去改那一条', 'dupEdit', o.id, 'block sec')}
    ${sbtn('仍然另发一条', 'dupForce', null, 'block sec', '处理中…')}
  </div>`;
};
SHEETS.endPost = s => {
  const o = D.orders[s.id]; if (!o) return '';
  return `<h2>不招了？</h2><div class="hint">「${esc(postLabel(o))}」会从群里收起来，不再显示“还差几人”。不算撤单，不影响守信率。已经有中介接了的，要到订单页撤单。</div>
  <div class="btns">${btn('再想想', 'closeSheet', null, 'sec')}${sbtn('不招了', 'endPostGo', o.id, 'bad', '处理中…')}</div>`;
};
SHEETS.idle = s => {
  const o = D.orders[s.id]; if (!o || !grpLive(o)) return `<h2>这条招聘已经结束了</h2><div class="hint">不用再处理。</div>${btn('知道了', 'closeSheet', null, 'block sec')}`;
  return `<h2>这条还招吗？</h2>
  <div class="card stack"><div><b>${esc(postLabel(o))}</b><div class="hint">${esc(ago(lastTouch(o)))}发出，到现在还没有中介接。</div></div></div>
  <div class="hint">继续招：刷新到群里最新，并再招 ${KEEP_DAYS} 天。不招了：收起来，不算撤单。</div>
  <div class="vbtns">${sbtn('继续招（刷新）', 'idleKeep', o.id, 'block', '处理中…')}${btn('改一改再招（工资、返费、说明）', 'dupEdit', o.id, 'block sec')}${btn('不招了', 'openEndPost', o.id, 'sm sec')}</div>`;
};

Object.assign(ACT, {
  /* 刷新：同一条招聘，推到群里最新；24 小时一次 */
  postRefresh: async oid => {
    const e = E(), o = D.orders[oid]; if (!e || !o || o.entId !== e.id) return;
    if (!grpLive(o)) return toast('这条已经结束了，不能刷新');
    const w = refreshWait(o); if (w) return toast(`刚发（或刚刷新）不久，${leftTxt(T() + w)}后才能再刷新`, 3600);
    await patch('orders', oid, { refreshedAt: T(), refreshN: (o.refreshN || 0) + 1, expireAt: Math.max(o.expireAt || 0, T() + KEEP_DAYS * DAY) });
    closeSheet(); toast('已刷新：这条招聘回到群里最新'); render();
  },
  dupRefresh: async oid => {
    await ACT.postRefresh(oid);
    const e = E(); if (!e) return;
    ui.dupArgs = null; ui.form = {}; ui.tab.ent = 'chats'; ui.nav.ent = [{ p: 'grp', id: e.id }]; ui.gJump = oid; render();
  },
  dupJump: oid => { const e = E(); if (!e) return; closeSheet(); ui.dupArgs = null; ui.form = {}; ui.tab.ent = 'chats'; ui.nav.ent = [{ p: 'grp', id: e.id }]; ui.gJump = oid; render(); },
  dupEdit: oid => { ui.dupArgs = null; const e = E(); if (e && ui.nav.ent && ui.nav.ent.length && ui.nav.ent[ui.nav.ent.length - 1].p === 'newpost') { ui.form = {}; ui.nav.ent = [{ p: 'grp', id: e.id }]; ui.gJump = oid; } closeSheet(); render(); ACT.openEdit(oid); },
  dupForce: async () => {
    const a = ui.dupArgs, e = E(); if (!a || !e) return closeSheet();
    ui.dupOK = true; closeSheet(); ui.dupArgs = null;
    await doPublish(a.f, e, a.src);
  },
  openEndPost: oid => { const o = D.orders[oid]; if (!canPostPub(oid)) return; if (liveClaims(oid).length) return toast('已经有中介接单了，要停招请到订单页撤单', 3600); openSheet('endPost', { id: oid }); },
  endPostGo: async oid => {
    const o = D.orders[oid]; if (!canPostPub(oid)) return;
    if (liveClaims(oid).length) { closeSheet(); return toast('已经有中介接单了，要停招请到订单页撤单', 3600); }
    await patch('orders', oid, { expireAt: T(), endedAt: T(), pub: false });
    closeSheet(); toast('已收起：这条不再招人'); render();
  },
  openIdle: oid => { if (!canPostPub(oid)) { const o = D.orders[oid]; if (o && E() && o.entId === E().id) { ui.nav.ent = [{ p: 'grp', id: E().id }]; } } openSheet('idle', { id: oid }); },
  idleKeep: async oid => {
    const o = D.orders[oid]; if (!o || !grpLive(o)) return closeSheet();
    await patch('orders', oid, { refreshedAt: T(), refreshN: (o.refreshN || 0) + 1, idleAskAt: T(), expireAt: Math.max(o.expireAt || 0, T() + KEEP_DAYS * DAY) });
    closeSheet(); toast(`已刷新，再招 ${KEEP_DAYS} 天`); render();
  },
});
guardAct(['postRefresh', 'dupRefresh', 'dupForce', 'endPostGo', 'idleKeep']);

/* ---------- 3 天没人接：提醒企业“还招吗” ---------- */
function sweepV29() {
  if (!ready || !db || sweepV29.busy) return; sweepV29.busy = true;
  try {
    vals('orders').forEach(o => {
      if (!grpLive(o) || !o.entId || !D.ents[o.entId] || gDis(D.ents[o.entId])) return;
      const base = Math.max(lastTouch(o), o.idleAskAt || 0);
      if (T() - base < IDLE_AFTER) return;
      if (liveClaims(o.id).length || vals('claims').some(c => c.orderId === o.id)) return;      /* 有人接过就不问了 */
      patch('orders', o.id, { idleAskAt: T() });
      notify('ent', o.entId, `「${o.title}」发出 ${Math.max(3, Math.floor((T() - lastTouch(o)) / DAY))} 天没人接，还招吗？`, '继续招会刷新到群里最新；不招了就收起来，不算撤单。', `idle-${o.id}-${Math.floor(T() / DAY)}`, false, { oid: o.id });
    });
  } finally { sweepV29.busy = false; }
}
(function () { const sw = sweep; sweep = function () { sw.apply(this, arguments); sweepV29(); }; setInterval(sweepV29, 15000); })();
(function () {
  const n0 = noteDest;
  noteDest = function (n) {
    const m = String((n && n.id) || '').match(/^idle-(.+)-\d+$/);
    if (m && D.orders[m[1]]) return { a: 'openIdle', arg: m[1], label: '去处理 ›' };
    return n0.apply(this, arguments);
  };
})();
