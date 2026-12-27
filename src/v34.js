/* ============================================================
   第十三轮（v34）
   一、到岗确认、对账：不用跳到订单页，在聊天里就办完
      - 企业群 / 中介的群页顶上一条“N 件事等你办”，点开是一张清单，每行直接点“到岗了 / 没来 / 确认无误 / 有异议 / 已收到”
      - 私聊底部的待办条，多于一件时多一个“共 N 件”入口
   二、一家企业可以建多个群（VIP）：按品牌 / 城市 / 工种分开
      - 每个群有自己的邀请码、成员、招聘；企业核验、守信率共用（守信率取各群里最低的，不能靠新建群洗掉）
      - 企业在群页标题处切换群，别的群有新动静会有红点
   ============================================================ */

/* ---------- 一、聊天里办事 ---------- */
function pendOf(eid, aid) {
  if (sess.role === 'ent') {
    const ords = {}; vals('orders').forEach(o => { if (o.entId === eid) ords[o.id] = o; });
    return {
      arr: vals('signups').filter(g => g.status === 'recommended' && ords[g.orderId] && (!aid || g.agentId === aid)).sort((x, y) => (x.recAt || 0) - (y.recAt || 0)),
      stm: vals('statements').filter(s => s.entId === eid && s.status === 'sent' && (!aid || s.agentId === aid)).sort(byNew),
      dis: [], paid: []
    };
  }
  const a = aid || (A() || {}).id; if (!a) return { arr: [], stm: [], dis: [], paid: [] };
  const sts = vals('statements').filter(s => s.entId === eid && s.agentId === a);
  return { arr: [], stm: [], dis: sts.filter(s => s.status === 'dispute').sort(byNew), paid: sts.filter(s => s.status === 'confirmed').sort(byNew) };
}
const pendN = p => p.arr.length + p.stm.length + p.dis.length + p.paid.length;
function todoBar(eid, aid) {
  const p = pendOf(eid, aid), n = pendN(p); if (!n) return '';
  const bits = [];
  if (p.arr.length) bits.push(p.arr.length + ' 人待确认到岗');
  if (p.stm.length) bits.push(p.stm.length + ' 份对账单');
  if (p.dis.length) bits.push(p.dis.length + ' 份对账被质疑');
  if (p.paid.length) bits.push(p.paid.length + ' 份等你确认收款');
  return `<button type="button" class="gtd" data-a="openTodoAll" data-arg="${esc(eid + '|' + (aid || ''))}"><b>${n} 件事等你办</b><span>${bits.join(' · ')} ›</span></button>`;
}
SHEETS.todoAll = s => {
  const [eid, aid] = String(s.id).split('|'), e = D.ents[eid];
  if (!e) return `<h2>等你办的事</h2>${empty('找不到这个群')}`;
  const p = pendOf(eid, aid), n = pendN(p), agName = id => (D.agents[id] || {}).name || '中介';
  const arr = p.arr.map(g => `<div class="wk" style="flex-wrap:wrap">${avatar(g.name)}<div class="t"><b>${esc(g.name)}${confirmChip(g)}</b><span>${esc(agName(g.agentId))} 报来 · ${esc((D.orders[g.orderId] || {}).title || '')}</span></div><div class="ac">${btn('没来', 'arrive', g.id + '|noshow', 'sm sec')} ${btn('到岗了', 'arrive', g.id + '|arrived', 'sm')}</div></div>`).join('');
  const stm = p.stm.map(x => `<div class="wk"><div class="t"><b>${esc(x.title)} · ${money(x.total)}</b><span>${esc(x.agentName || agName(x.agentId))} 发来，等你确认</span></div><div class="ac">${btn('有异议', 'openDispute', x.id, 'sm sec')} ${btn('确认无误', 'stmtOk', x.id, 'sm')}</div></div>`).join('');
  const dis = p.dis.map(x => `<div class="wk"><div class="t"><b>${esc(x.title)} · ${money(x.total)}</b><span>企业有异议：${esc(x.disputeNote || '工时对不上')}</span></div><div class="ac">${btn('去核对', 'goStmt', x.id, 'sm')}</div></div>`).join('');
  const paid = p.paid.map(x => `<div class="wk"><div class="t"><b>${esc(x.title)} · ${money(x.total)}</b><span>企业已确认，款到了吗？</span></div><div class="ac">${btn('已收到', 'openPaid', x.id, 'sm')}</div></div>`).join('');
  const body = (arr ? sech('待确认到岗', p.arr.length + ' 人') + `<div class="grp">${arr}</div>` : '')
    + (stm ? sech('对账单', p.stm.length + ' 份') + `<div class="grp">${stm}</div>` : '')
    + (dis ? sech('对账被质疑', p.dis.length + ' 份') + `<div class="grp">${dis}</div>` : '')
    + (paid ? sech('等你确认收款', p.paid.length + ' 份') + `<div class="grp">${paid}</div>` : '');
  return `<h2>等你办的事</h2>${n ? body : `<div class="empty"><b>都办完了</b></div>${btn('关闭', 'closeSheet', null, 'block')}`}`;
};
Object.assign(ACT, { openTodoAll: a => openSheet('todoAll', { id: a }) });

/* 私聊底部那条待办：多于一件时，旁边加“共 N 件”，点开一次办完 */
todoStrip = function (oid, aid) {
  const d = todoOf(oid, aid); if (!d) return '';
  const o = D.orders[oid], n = o ? pendN(pendOf(o.entId, aid)) : 0;
  return `<div class="tdo ${d.k}" role="group" aria-label="待办"><div class="tdt"><div>${d.t}</div>${d.s ? `<div class="tds">${d.s}</div>` : ''}</div><div class="tdb">${d.btns}${n > 1 ? `<button type="button" class="lnk tdall" data-a="openTodoAll" data-arg="${esc(o.entId + '|' + aid)}">共 ${n} 件 ›</button>` : ''}</div></div>`;
};

/* ---------- 二、企业多群（VIP） ---------- */
const GRP_MAX = 5;
const rootOf = e => (e && e.parentId && D.ents[e.parentId]) || e;
const famOf = e => { const r = rootOf(e); return r ? [r].concat(vals('ents').filter(x => x.parentId === r.id).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))) : []; };
const grpLabel = e => e.parentId ? (e.groupName || e.name) : (famOf(e).length > 1 ? '主群' : e.name);
/* 别的群里等着这家企业办的事：未读通知、待处理的入群申请、待办 */
function sibBadge(x) {
  const un = vals('notices').filter(n => n.toRole === 'ent' && n.toId === x.id && !n.read).length;
  return un + greqPending(x.id).length;
}

/* 守信率取各群里最低的：不能靠新建一个群洗掉撤单记录 */
(function () {
  const es0 = entStats;
  entStats = function (e) {
    const s = es0.apply(this, arguments); if (!e) return s;
    const fam = famOf(e); if (fam.length < 2) return s;
    fam.forEach(x => { if (x.id !== e.id) { const t = es0(x); s.honor = Math.min(s.honor, t.honor); s.fault = Math.max(s.fault, t.fault); } });
    return s;
  };
  /* 平台核验通过 / 不通过：旗下的群一起变 */
  ['entApprove', 'entReject'].forEach(k => {
    const f0 = ACT[k]; if (!f0) return;
    ACT[k] = async function (id) {
      const kids = vals('ents').filter(x => x.parentId === id);
      const upd = k === 'entApprove' ? { verify: 'verified', verifiedAt: T(), verifyNote: null } : { verify: 'rejected', verifyNote: F('rr', '证件不清晰') };
      const r = await f0.apply(this, arguments);
      for (const c of kids) await patch('ents', c.id, upd);
      return r;
    };
  });
})();

SHEETS.grpSwitch = () => {
  const e = E(); if (!e) return '';
  const fam = famOf(e), r = rootOf(e);
  const rows = fam.map(x => {
    const bd = x.id === e.id ? 0 : sibBadge(x);
    return `<button class="li" data-a="switchGrp" data-arg="${esc(x.id)}"><span class="t"><b>${esc(grpLabel(x))} ${x.id === e.id ? chip('当前', 'g') : ''}</b><span>${grpMembers(x.id).length} 家中介 · 在招 ${liveOf(x.id).length} 条 · 邀请码 ${esc(entCode(x))}</span></span>${bd ? `<i class="rbadge">${bd}</i>` : ''}${ic('chevR', 18)}</button>`;
  }).join('');
  const more = r.vip
    ? (fam.length < GRP_MAX ? btn('新建一个群', 'openGrpNew', null, 'block') : `<div class="hint">VIP 最多建 ${GRP_MAX} 个群。</div>`)
    : `<div class="alert">${ic('crown', 18)}<div><b>免费版只有 1 个群</b><br>想按品牌、城市、工种分开建群，要升级 VIP，最多 ${GRP_MAX} 个。</div></div>${btn('了解 VIP', 'openEntVip', null, 'block')}`;
  return `<h2>我的群</h2><div class="hint">每个群有自己的邀请码、中介和招聘，互不影响。企业核验和守信率是共用的。</div><div class="grp">${rows}</div>${more}`;
};
SHEETS.grpNew = () => `<h2>新建一个群</h2><div class="hint">起个名字，比如“深圳站”“餐饮线”“夜班”。新群是空的，有自己的邀请码，要重新邀请中介。</div>${fld('群名（2–12 个字）', 'gname', { ph: '例如：深圳站' })}${btn('建群', 'grpNewGo', null, 'block')}`;
SHEETS.entVip = () => {
  const r = rootOf(E()); if (!r) return '';
  return `<h2>企业 VIP</h2><div class="hint">演示站不收费，点一下就能试。</div>
  <div class="grp">${li('群', `最多 ${GRP_MAX} 个（免费版 1 个）`)}${li('在招条数', `每个群 ${GRP_LIVE_CAP * CAP_VIP_X} 条（免费版 ${GRP_LIVE_CAP} 条）`)}${li('推广到群外', `不限条数（免费版每月 ${GRP_FREE_PROMO} 条）`)}</div>
  ${r.vip ? btn('取消 VIP（测试）', 'entVipGo', '0', 'sec block') + '<div class="hint">取消后已建的群还在，只是不能再建新的。</div>' : btn('开通 VIP（测试）', 'entVipGo', '1', 'gold block')}`;
};
Object.assign(ACT, {
  openGrpSwitch: () => openSheet('grpSwitch', {}),
  openGrpNew: () => { const r = rootOf(E()); if (!r) return; if (!r.vip) return openSheet('entVip', {}); openSheet('grpNew', {}); },
  openEntVip: () => openSheet('entVip', {}),
  grpVipInfo: () => openSheet('entVip', {}),
  entVipGo: async a => { const e = E(); if (!e) return; for (const x of famOf(e)) await patch('ents', x.id, { vip: a === '1' }); toast(a === '1' ? 'VIP 已开通（测试）' : '已取消 VIP'); closeSheet(); },
  switchGrp: a => { if (!D.ents[a] || rootOf(D.ents[a]).id !== rootOf(E()).id) return; sess.ent = a; saveSess(); ui.gLive = false; ACT.openGrp(a); },
  grpNewGo: async () => {
    const e = E(), r = rootOf(e); if (!r) return;
    const name = F('gname').trim();
    if (!r.vip) return openSheet('entVip', {});
    if (r.verify !== 'verified') return toast('先完成企业核验，才能建新群', 3500);
    if (famOf(r).length >= GRP_MAX) return toast(`最多 ${GRP_MAX} 个群`);
    if (name.length < 2 || name.length > 12) return toast('群名 2–12 个字');
    if (famOf(r).some(x => grpLabel(x) === name || (x.groupName || '') === name)) return toast('已经有这个名字的群了');
    const id = 'e' + uid();
    const doc = { name: r.name + '·' + name, groupName: name, parentId: r.id, contact: r.contact, phone: r.phone || '', verify: 'verified', verifiedAt: r.verifiedAt || T(), docs: r.docs, hist: { done: 0, cancel: 0, reprice: 0, honor: 100 }, vip: true, inviteCode: newCode(), codeVer: 0, createdAt: T() };
    await put('ents', id, doc);
    for (let i = 0; i < 40 && !D.ents[id]; i++) await new Promise(res => setTimeout(res, 50));   /* 数据回来了再切过去，免得切到一个还不存在的群 */
    sess.ent = id; saveSess(); ui.gLive = false; ACT.openGrp(id); toast(`「${name}」建好了，邀请码 ${doc.inviteCode}`, 4200);
  }
});
guardAct(['grpNewGo', 'entVipGo', 'arrive', 'stmtOk']);

/* ---------- 群页：标题处切换群 + 顶上待办条 ---------- */
(function () {
  const g0 = grpPage;
  grpPage = function (eid) {
    let h = g0.apply(this, arguments); const e = D.ents[eid];
    if (typeof h !== 'string' || !e) return h;
    if (sess.role === 'ent' && famOf(e).length > 1) {
      const other = famOf(e).filter(x => x.id !== e.id).reduce((n, x) => n + sibBadge(x), 0);
      h = h.replace('<div class="nt">我的招聘群', `<div class="nt"><button class="gsw" data-a="openGrpSwitch">${esc(grpLabel(e))} ▾${other ? `<i class="rbadge">${other}</i>` : ''}</button>`);
    }
    const me = sess.role === 'agent' ? (A() || {}).id : '';
    if (sess.role === 'agent' && !me) return h;
    const bar = todoBar(eid, me); if (!bar) return h;
    return h.replace(/(<div class="(?:glive g2|chat gfeed)">)/, bar + '$1');
  };
})();

/* ---------- 我的：群和 VIP ---------- */
(function () {
  const m0 = entMe;
  entMe = function (e) {
    const h = m0.apply(this, arguments), r = rootOf(e), fam = famOf(e);
    const rows = `<button class="li" data-a="openGrpSwitch"><span class="t"><b>我的群</b><span>${fam.length} 个群${r.vip ? '' : ' · 免费版只能建 1 个'}</span></span>${ic('chevR', 18)}</button><button class="li" data-a="openEntVip"><span class="t"><b>企业 VIP</b><span>多建群、在招条数更多、推广不限</span></span>${r.vip ? chip('已开通', 'g') : chip('未开通')}${ic('chevR', 18)}</button>`;
    return h.replace('<div class="grp"><button class="li" data-a="openFavs">', '<div class="grp">' + rows + '<button class="li" data-a="openFavs">');
  };
})();
