/* =====================================================================
   第六版：订单群预览（围观）· 盯着这单 · 实时动态
   一、中介点开没接的单：进“订单群预览”，只看到企业发的第一条招聘信息
   二、顶上有“实时动态”：还剩几个名额、几家看过、企业刚改了什么（自动生成，企业不用写）
   三、“盯着这单”：不占名额、不进群，只在大事发生时通知（改价、改时间、快满、满了、有空位、撤单）
   四、接单后原地解锁：直接进订单群，进群前企业发的全部能看，必看卡自动弹出
   五、企业端：几家看过 / 几家盯着 / 几家已接；改单时可选“再通知今天看过的人”
   ===================================================================== */
COLS.push('looks', 'watches'); D.looks = {}; D.watches = {};

const pkSleep = ms => new Promise(r => setTimeout(r, ms));
/* 写入后界面数据是异步更新的：等它真的变了再往下做 */
async function pkUntil(f, ms) {
  const t = Date.now(), lim = ms || 2500;
  for (;;) { try { const v = f(); if (v) return v; } catch (e) { } if (Date.now() - t > lim) return null; await pkSleep(60); }
}
const pkId = (oid, aid) => oid + '_' + aid;
const pkLookers = (oid, win) => vals('looks').filter(x => x.oid === oid && T() - x.at < (win || DAY) && D.agents[x.aid]);
const pkWatchers = oid => vals('watches').filter(x => x.oid === oid && D.agents[x.aid]);
const pkClaimants = oid => [...new Set(liveClaims(oid).map(c => c.agentId))];
const pkMine = (oid, aid) => vals('claims').find(c => c.orderId === oid && c.agentId === aid && c.status === 'active');
const pkWatching = (oid, aid) => !!D.watches[pkId(oid, aid)];

/* ---------- 一、点开订单：没接过的进预览页，接过的回到自己的接单页 ---------- */
function pkOpen(oid) {
  ui.sheet = null; ui.form = {};
  const n = nav(), t = n[n.length - 1];
  if (!(t && t.p === 'peek' && t.id === oid)) ui.nav[sess.role] = n.concat([{ p: 'peek', id: oid }]);
  try { pkLook(oid); } catch (e) { }
  render();
}
function pkLook(oid) {
  const a = A(); if (!a || sess.role !== 'agent') return;
  const id = pkId(oid, a.id), cur = D.looks[id];
  if (!cur || T() - cur.at > 2 * H) put('looks', id, { oid, aid: a.id, at: T() });
}
(function () {
  const os0 = openSheet;
  openSheet = function (k, p) {
    if (k === 'order' && p && p.id && sess.role === 'agent' && A()) {
      const o = D.orders[p.id], a = A();
      if (o && orderLive(o)) { const c = pkMine(p.id, a.id); return c ? ACT.goClaim(c.id) : pkOpen(p.id); }
    }
    return os0.apply(this, arguments);
  };
  /* 从预览页点“问企业”：私聊压在预览页上面，返回回到预览页 */
  const gc0 = goChat;
  goChat = function (page) {
    const n = nav(), t = n[n.length - 1], oid = String(page.id).split('|')[0];
    if (sess.role === 'agent' && t && t.p === 'peek' && t.id === oid) { ui.sheet = null; ui.form = {}; ui.forceBottom = true; n.push(page); render(); return; }
    return gc0.apply(this, arguments);
  };
  const av0 = agentView;
  agentView = function () {
    const a = A();
    if (a) { const n = nav(), t = n[n.length - 1]; if (t && t.p === 'peek') return [peekPage(t.id), peekBar(t.id)]; }
    return av0.apply(this, arguments);
  };
  /* 没接单之前，列表卡片上也不露详细地址（地区还看得到） */
  const pc0 = poolCard;
  poolCard = function (o, a) {
    let h = pc0.apply(this, arguments);
    if (a && !pkMine(o.id, a.id)) h = h.replace(/<div class="locl">[\s\S]*?<\/a><\/div>/, '');
    return h;
  };
})();

/* 企业平时多久回复：中介私聊里说了话，到企业下一条回复的间隔（取中位数，样本不足就不显示） */
function pkReply(entId) {
  const os = new Set(vals('orders').filter(o => o.entId === entId).map(o => o.id)), th = {}, ds = [];
  vals('msgs').forEach(m => { if (m.ch === 'dm' && os.has(m.oid) && m.kind !== 'sys' && !m.recalled) (th[m.oid + '|' + m.aid] = th[m.oid + '|' + m.aid] || []).push(m); });
  Object.values(th).forEach(L => {
    L.sort((x, y) => x.createdAt - y.createdAt);
    for (let i = 0; i < L.length; i++) {
      if (L[i].role !== 'agent') continue;
      const nx = L.slice(i + 1).find(x => x.role === 'ent');
      if (nx) { const d = nx.createdAt - L[i].createdAt; if (d >= 0 && d < 2 * DAY) ds.push(d); }
      while (i + 1 < L.length && L[i + 1].role === 'agent') i++;
    }
  });
  if (ds.length < 2) return '';
  ds.sort((x, y) => x - y); const med = ds[Math.floor(ds.length / 2)], m = Math.round(med / 60e3);
  return m < 1 ? '1 分钟内' : m < 60 ? m + ' 分钟' : Math.round(m / 60) + ' 小时';
}

/* 实时动态里的“改了什么”：只取钱、人数、时间、福利、加急这几项（来自企业改单时发到群里的变更卡） */
const PK_KEYS = ['工资', '返费', '招聘人数', '到岗 / 面试', '福利', '加急'];
function pkFeed(oid) {
  const out = [];
  pubMsgs(oid).forEach(m => {
    const c = m.card; if (!c || (c.t !== 'change' && c.t !== 'gask') || !c.rows) return;
    c.rows.forEach(r => { if (PK_KEYS.includes(r.k)) out.push({ at: m.createdAt, k: r.k, from: r.from, to: r.to }); });
  });
  return out.sort((x, y) => y.at - x.at).slice(0, 4);
}
const pkDir = r => { if (r.k !== '工资' && r.k !== '返费') return ''; const f = parseFloat(r.from), t = parseFloat(r.to); return isFinite(f) && isFinite(t) && t !== f ? (t > f ? 'up' : 'dn') : ''; };

function peekPage(oid) {
  const o = D.orders[oid], a = A();
  if (!o || !a) return navbar('订单') + empty('这张单已经不在了');
  if (isBlocked(oid, a.id)) return navbar('订单') + empty('你已被企业移出这张订单', '其他订单不受影响') + rejoinBox(oid, a.id);
  const e = D.ents[o.entId] || {}, left = orderLeft(o), live = orderLive(o) && !isExpired(o);
  const nL = pkLookers(oid).length, nC = pkClaimants(oid).length, feed = pkFeed(oid), rep = pkReply(o.entId);
  const nMsg = pubMsgs(oid).filter(m => m.kind !== 'sys').length;
  const st = !live ? chip('已结束') : left > 0 ? chip('招聘中', 'g') : chip('已接满', 'w');
  return `<div class="nb stick"><button class="back" data-a="back">${ic('chevL', 22)}返回</button><div class="nt">${esc(o.title)}</div><span class="nbr">${st}</span></div>
  ${groupStrip(oid)}
  ${rep ? `<div class="hint peekrep">${ic('clock', 14)}这家企业一般 ${rep} 内回复私聊</div>` : ''}
  <div class="card live"><div class="lh"><i class="pulse"></i><b>实时动态</b><span class="meta">今天 ${nL} 家看过 · ${nC} 家已接</span></div>
    ${live ? `<div class="lq ${left ? '' : 'full'}">${left ? `<b class="num">${left}</b><span>个名额还没被接</span>` : `<b>名额已经接满</b>`}</div>${prog(o.qty - left, o.qty)}` : `<div class="lq full"><b>这张单已经结束</b></div>`}
    <div class="lf">${feed.length ? feed.map(r => `<div class="lr"><span class="t">${ago(r.at)}</span><span><b>${esc(r.k)}</b> ${r.from != null ? '<span class="fr">' + esc(r.from) + '</span> → ' : ''}<span class="to ${pkDir(r)}">${esc(r.to)}</span></span></div>`).join('') : `<div class="lr none">企业一改工资、返费、到岗时间，这里马上显示。点下面的“盯着这单”，改动会通知你。</div>`}</div>
  </div>
  <div class="sysm">${esc(o.entName)} 发布了订单 · ${tlabel(o.createdAt)}</div>
  <div class="card firstpost">
    <div class="rowx"><div class="oi">${ic(orderIcon(o.title), 24)}</div><div class="sp"><div class="rowx" style="gap:6px;flex-wrap:wrap"><span class="ot">${esc(o.title)}</span>${chip('一手单', 'g')}${o.urgent ? chip('加急', 'w') : ''}</div><div class="meta">${esc(o.area)} · 招 ${o.qty} 人</div></div></div>
    ${photoStrip(o)}
    ${moneyBlock(o, 'agent')}
    <div class="grp">${needShort(o) ? li('对中介的要求', needTxt(o)) : ''}${li('返费方式', esc(feeTxt(o.fee)))}${li('对账', esc(feeSettle(o.fee)))}${o.when ? li('到岗 / 面试', esc(o.when) + whenTag(o)) : ''}${tagRow(o)}${o.desc ? li('说明', esc(o.desc)) : ''}${gateRow(o, a)}${expRow(o)}</div>
  </div>
  <div class="card lockc">${ic('lock', 20)}<div class="sp"><b>接单后才能看</b><ul><li>企业在订单群里发的消息和通知${nMsg ? `（已有 ${nMsg} 条）` : ''}</li><li>详细上班地址和联系人</li><li>改价、改到岗时间要你确认的卡</li></ul></div></div>
  <div class="hint" style="text-align:center">不确定？先“问企业”，私聊只有企业看得到</div>`;
}

function peekBar(oid) {
  const a = A(), o = D.orders[oid]; if (!a || !o || isBlocked(oid, a.id)) return '';
  if (!orderLive(o) || isExpired(o)) return `<div class="cmp"><div class="hint" style="flex:1;text-align:center">这张单已经结束了</div></div>`;
  const left = orderLeft(o), on = pkWatching(oid, a.id);
  const watch = btn(on ? '已盯着 ✓' : '盯着这单', 'watchToggle', oid, 'sec pw' + (on ? ' on' : ''), 'style="flex:none"');
  const ask = btn('问企业', 'openDm', oid, 'sec', 'style="flex:none"');
  const main = left > 0 ? btn('接这单 · 剩 ' + left + ' 个', 'peekClaim', oid, '', 'style="flex:1"')
    : on ? btn('满了，有空位会通知你', 'noop', null, 'sec', 'disabled style="flex:1"') : btn('满了，有空位提醒我', 'watchToggle', oid, '', 'style="flex:1"');
  return `<div class="cmp pbar">${watch}${ask}${main}</div>`;
}

/* 接这单：只问接几个人，确认后原地进群 */
SHEETS.peekClaim = s => {
  const o = D.orders[s.id], a = A(); if (!o || !a) return '<h2>订单已下架</h2>';
  const left = orderLeft(o), mx = maxQty(a, left), tb = tierBlock(a, o), ok = a.cert === 'verified';
  const q = Math.max(1, Math.min(mx || 1, +F('qty', Math.min(5, mx) || 1)));
  return `<h2>接这单</h2><div class="hint">接几个人就报几个，24 小时内把人报满。接单后价格就定下了，企业想改价要你同意。</div>
  ${ok ? '' : alertBox('需要先通过中介认证才能接单。', '', 'lock')}${ok && tb ? alertBox(tb, '', 'lock') : ''}
  ${left > 0 ? `<div class="card flat rowx"><div class="sp"><b>接几个人</b><div class="meta">一次最多 ${maxQty(a, 99)} 个${relNote(a)}，还剩 ${left} 个</div></div><div class="stp"><button data-a="qtyStep" data-arg="-1|${mx}" aria-label="减少">−</button><b class="num">${q}</b><button data-a="qtyStep" data-arg="1|${mx}" aria-label="增加">+</button></div></div>` : ''}
  <div class="btns">${btn('再看看', 'closeSheet', null, 'sec')}${left > 0 ? (ok && tb ? btn('补交证件', 'openCert') : btn(ok ? `接单 ${q} 人` : '先去认证', ok ? 'claimGo' : 'openCert', o.id)) : btn('已接完', 'noop', null, '', 'disabled')}</div>`;
};

/* ---------- 二、盯着这单 ---------- */
Object.assign(ACT, {
  peekClaim: oid => openSheet('peekClaim', { id: oid }),
  watchToggle: async oid => {
    const a = A(), o = D.orders[oid]; if (!a || !o) return;
    const id = pkId(oid, a.id);
    if (D.watches[id]) { await del('watches', id); return toast('不盯了'); }
    await put('watches', id, { oid, aid: a.id, at: T() });
    toast('已盯着。改价、改到岗时间、快满了、有空位时，会在“消息”里通知你');
  },
  openWatchList: () => openSheet('watchList'),
  openWatchers: oid => openSheet('watchers', { id: oid }),
});
SHEETS.watchList = s => {
  const a = A(); if (!a) return '';
  const L = vals('watches').filter(w => w.aid === a.id && D.orders[w.oid]).sort((x, y) => y.at - x.at);
  return `<h2>盯着的单</h2><div class="hint">这些单有大变化时会通知你，不占名额，也不进群。</div>
  ${L.length ? `<div class="grp">${L.map(w => { const o = D.orders[w.oid], left = orderLeft(o); return `<button class="li" data-a="openOrder" data-arg="${esc(o.id)}"><span class="t"><b>${esc(o.title)}</b><span>${esc(o.entName)} · ${esc(o.area)} · ${orderLive(o) ? (left ? '还剩 ' + left + ' 个名额' : '已接满') : '已结束'}</span></span>${ic('chevR', 18)}</button>`; }).join('')}</div>` : empty('还没有盯着的单', '点开一张单，点“盯着这单”')}`;
};
(function () {
  const ap0 = agentPool;
  agentPool = function (a) {
    const h = ap0.apply(this, arguments);
    if ((ui.seg.pool || 'new') !== 'new') return h;
    const n = vals('watches').filter(w => w.aid === a.id && D.orders[w.oid] && orderLive(D.orders[w.oid])).length;
    if (!n) return h;
    const row = `<button class="card sumb watchrow" data-a="openWatchList">${ic('star', 18)}<span class="sp"><b>盯着的单 ${n} 张</b><span class="meta">有大变化会通知你</span></span>${ic('chevR', 18)}</button>`;
    return h.replace(/(<div class="segc">[\s\S]*?<\/div>)/, '$1' + row);
  };
})();

/* ---------- 三、分级通知：只在大事发生时，通知盯着的人 ---------- */
function pkRecipients(oid, scope) {
  const have = new Set(pkClaimants(oid)), s = new Set(pkWatchers(oid).map(w => w.aid));
  if (scope === 'all') pkLookers(oid, 2 * DAY).forEach(l => s.add(l.aid));
  return [...s].filter(id => D.agents[id] && !have.has(id) && !isBlocked(oid, id));
}
const pkTell = (oid, title, body, scope) => Promise.all(pkRecipients(oid, scope).map(aid => notify('agent', aid, title, body, 'n-new-' + oid + '-w' + uid())));
(function () {
  /* 企业改单：钱、人数、到岗时间、加急 */
  const eg0 = ACT.editGo;
  ACT.editGo = async function (oid) {
    const o = D.orders[oid]; if (!o) return eg0.apply(this, arguments);
    const scope = F('escope', 'watch'), sig = x => [x.pay.amount, x.fee.amount, x.when || '', x.qty, !!x.urgent].join('|');
    const b = { pay: o.pay.amount, fee: o.fee.amount, when: o.when || '', qty: o.qty, urgent: !!o.urgent }, s0 = sig(o);
    const r = await eg0.apply(this, arguments);
    /* 通知在后台做（等界面数据更新后再发），不拖住企业这边的操作 */
    (async () => {
      const n = await pkUntil(() => { const z = D.orders[oid]; return z && sig(z) !== s0 ? z : null; });
      if (!n) return;
      const parts = [];
      if (n.fee.amount !== b.fee) parts.push(`返费 ${b.fee} → ${n.fee.amount} ${feeUnit(n.fee)}`);
      if (n.pay.amount !== b.pay) parts.push(`工资 ${b.pay} → ${n.pay.amount} 元/${n.pay.unit}`);
      if ((n.when || '') !== b.when) parts.push(`到岗 / 面试：${n.when || '已清空'}`);
      if (n.qty !== b.qty) parts.push(`招聘人数 ${b.qty} → ${n.qty}`);
      if (!!n.urgent && !b.urgent) parts.push('标成了加急');
      if (parts.length) await pkTell(oid, '盯着的单有变化', `${n.entName}「${n.title}」${parts.join('；')}。`, scope);
    })().catch(() => { });
    return r;
  };
  /* 接单：名额快满（剩 20% 以内）、接满 */
  const cg0 = ACT.claimGo;
  ACT.claimGo = async function (id) {
    const o0 = D.orders[id], before = o0 ? orderLeft(o0) : 0, fromPeek = (() => { const n = nav(), t = n[n.length - 1]; return !!(t && t.p === 'peek' && t.id === id); })();
    const t0 = T(), a = A();
    const r = await cg0.apply(this, arguments);
    if (!o0 || !a) return r;
    (async () => {
      const mine = await pkUntil(() => vals('claims').find(c => c.orderId === id && c.agentId === a.id && c.status === 'active' && c.createdAt >= t0 - 50));
      if (!mine) return;
      const o = D.orders[id] || o0, after = Math.max(0, before - mine.qty);
      if (fromPeek) { ui.nav.agent = [{ p: 'chat', id }]; ui.tab.agent = 'pool'; render(); }   /* 同一屏原地解锁：直接进订单群，进群前的内容都能看 */
      if (after === 0 && before > 0) await pkTell(id, '这单名额接满了', `${o.entName}「${o.title}」已经接满。有人放弃名额时，会再通知你。`, 'watch');
      else if (o.qty && after / o.qty <= 0.2 && before / o.qty > 0.2) await pkTell(id, '这单快满了', `${o.entName}「${o.title}」只剩 ${after} 个名额了。`, 'watch');
    })().catch(() => { });
    return r;
  };
  /* 中介放弃名额：满的单又有空位了 */
  const wd0 = ACT.wdClaimGo;
  if (wd0) ACT.wdClaimGo = async function (cid) {
    const c = D.claims[cid], o0 = c && D.orders[c.orderId], before = o0 ? orderLeft(o0) : 1, st0 = c && c.status;
    const r = await wd0.apply(this, arguments);
    if (!c || !o0) return r;
    (async () => {
      if (!(await pkUntil(() => D.claims[cid] && D.claims[cid].status !== st0))) return;
      const o = D.orders[c.orderId];
      if (o && before === 0 && orderLeft(o) > 0 && orderLive(o)) await pkTell(o.id, '这单又有名额了', `${o.entName}「${o.title}」有人放弃了名额，现在还剩 ${orderLeft(o)} 个。`, 'watch');
    })().catch(() => { });
    return r;
  };
  /* 企业撤单 */
  const cx0 = ACT.cancelGo;
  ACT.cancelGo = async function (id) {
    const o = D.orders[id], live = !!(o && orderLive(o));
    const r = await cx0.apply(this, arguments);
    if (live) (async () => {
      const n = await pkUntil(() => D.orders[id] && D.orders[id].status === 'cancelled' ? D.orders[id] : null);
      if (n) await pkTell(id, '盯着的单被企业撤了', `${n.entName}「${n.title}」已被企业撤销。`, 'all');
    })().catch(() => { });
    return r;
  };
  /* 改单页：选“除了已接单的，再通知谁” */
  const se0 = SHEETS.edit;
  SHEETS.edit = function (s) {
    const h = se0.apply(this, arguments), o = D.orders[s.id]; if (!o) return h;
    const nAll = pkRecipients(o.id, 'all').length, nW = pkRecipients(o.id, 'watch').length;
    if (!nAll) return h;
    const blk = `<div class="fld"><label>除了已接单的中介，还通知谁</label>${opts('escope', [['watch', `盯着这单的（${nW} 家）`], ['all', `再加上今天看过的（共 ${nAll} 家）`]], 'watch')}<div class="hint">改工资、返费、到岗时间这类大事再选“再加上”，免得打扰太多人。</div></div>`;
    return h.replace(/(<button[^>]*data-a="editGo")/, blk + '$1');
  };
})();

/* ---------- 四、接单后：订单群里“你从这里加入”，底部“去报人” ---------- */
(function () {
  const b0 = bubbles;
  bubbles = function (list, first) {
    try {
      const a = A();
      if (sess.role === 'agent' && a && list && list.length && list.every(m => m.ch !== 'dm') && !(first && first.ch === 'dm')) {
        const oid = list[0].oid, c = vals('claims').filter(x => x.orderId === oid && x.agentId === a.id).sort((x, y) => x.createdAt - y.createdAt)[0];
        if (c && list.some(m => m.createdAt < c.createdAt)) list = list.concat([{ kind: 'sys', text: '你从这里加入订单群', createdAt: c.createdAt, oid, ch: 'pub', id: '__join' }]).sort((x, y) => x.createdAt - y.createdAt);
      }
    } catch (e) { }
    return b0.call(this, list, first);
  };
  const cc0 = chatComposer;
  chatComposer = function (oid) {
    const h = cc0.apply(this, arguments), a = A();
    if (sess.role !== 'agent' || !a) return h;
    const c = pkMine(oid, a.id); if (!c) return h;
    const s = cstat(c.id), need = Math.max(0, c.qty - s.filled);
    return `<div class="joinbar"><div class="sp"><b>你接了 ${c.qty} 个名额</b><span>${need ? '还要报 ' + need + ' 个人，24 小时内' : '人已报满'}</span></div>${btn(need ? '去报人' : '看报名', 'goClaim', c.id, 'sm')}</div>` + h;
  };
})();

/* ---------- 五、企业端：几家看过 / 盯着 / 已接 ---------- */
const pkAttn = id => {
  const o = D.orders[id]; if (!o || !orderLive(o)) return '';
  const nL = pkLookers(id).length, nW = pkWatchers(id).length, nC = pkClaimants(id).length;
  if (!nL && !nW && !nC) return '';
  return `<button class="card sumb attn" data-a="openWatchers" data-arg="${esc(id)}"><div class="rowx">${ic('users', 20)}<div class="sp"><b>今天 ${nL} 家看过 · ${nW} 家盯着 · ${nC} 家已接</b><div class="meta">${nW ? '点开看盯着你这单的中介' : '中介点开你的单，就会算进来'}</div></div>${ic('chevR', 18)}</div></button>`;
};
(function () {
  const e0 = entOrderPage;
  entOrderPage = function (id) {
    const h = e0.apply(this, arguments); if (sess.role !== 'ent') return h;
    const c = pkAttn(id); return c ? h.replace('<div class="card stack">', c + '<div class="card stack">') : h;
  };
})();
SHEETS.watchers = s => {
  const o = D.orders[s.id]; if (!o) return '<h2>订单不存在</h2>';
  const ws = pkWatchers(s.id).sort((x, y) => y.at - x.at), nL = pkLookers(s.id).length, cl = new Set(pkClaimants(s.id));
  return `<h2>谁在关注这单</h2><div class="hint">今天 ${nL} 家中介看过。看过但没盯着的只显示人数；盯着的是他们自己选的，你改工资、返费、到岗时间会通知到他们。</div>
  ${ws.length ? `<div class="grp">${ws.map(w => { const ag = D.agents[w.aid]; return `<div class="wk">${avatar(ag.name)}<div class="t"><b>${esc(ag.name)}${cl.has(w.aid) ? ' ' + chip('已接单', 'g') : ''}</b><span>${ago(w.at)}开始盯着</span></div></div>`; }).join('')}</div>` : empty('还没有中介盯着', '中介在单子里点“盯着这单”后会出现在这里')}
  <div class="hint">这份名单只有你看得到，中介之间互相看不到。</div>`;
};
