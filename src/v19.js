/* =====================================================================
   第六版：订单群预览（围观）· 提醒我 · 同一个页面原位解锁
   一、中介点开没接的单：进“订单群预览”，只看到企业发的第一条招聘信息
   二、顶栏一行字写清企业；细提示条：还剩几个名额、企业刚改了什么（自动生成）；人少时不显示“几家看过”
   三、“提醒我”（右上角）：不占名额、不进群，只在大事发生时通知（改价、改时间、快满、满了、有空位、撤单）
   四、接单后原地解锁：直接进订单群，进群前企业发的全部能看，必看卡自动弹出
   五、企业端：几家看过 / 几家开了提醒 / 几家已接；改单时可选“再通知今天看过的人”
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

/* ---------- 订单群页（中介）：没接单是“预览态”，接单后原地解锁，同一个版式 ----------
   顶栏：订单名 + 企业一行字 + “提醒我”；一条细提示；第一条消息 = 完整招聘信息；锁行；底部两个按钮 */
const gwMine = (oid, a) => vals('claims').some(c => c.orderId === oid && c.agentId === a.id);
function gwNav(o, claimed, live) {
  const e = D.ents[o.entId] || {}, a = A(), on = pkWatching(o.id, a.id);
  const sub = `${esc(o.entName)} · ${e.verify === 'verified' ? '已核验' : '未核验'} · 守信 ${entStats(e).honor}%`;
  const right = !live ? chip('已结束') : claimed ? '' : `<button class="pill ${on ? 'on' : ''}" data-a="watchToggle" data-arg="${esc(o.id)}" aria-pressed="${on}" aria-label="这单有变化时通知我">${ic('bell', 16)}${on ? '已提醒' : '提醒我'}</button>`;
  return `<div class="nb stick"><button class="back" data-a="back">${ic('chevL', 22)}返回</button><div class="nt two"><b>${esc(o.title)}</b><button class="nsub" data-a="openProfile" data-arg="${esc(['ent', o.entId, o.id, 0].join('|'))}">${sub}</button></div><span class="nbr">${right}</span></div>`;
}
/* 细提示：还剩几个名额 + 企业刚改了什么。人少的时候不显示“几家看过”，免得显得没人要 */
function gwPin(o, live) {
  if (!live) return `<div class="pin"><b>这张单已经结束</b></div>`;
  const left = orderLeft(o), nL = pkLookers(o.id).length, f = pkFeed(o.id)[0];
  const l1 = (left ? `还剩 <b>${left}</b> 个名额` : '<b class="full">名额已经接满</b>') + (nL >= 3 ? ` · 今天 ${nL} 家看过` : '');
  const l2 = f ? `<div class="pl2"><span class="t">${ago(f.at)}</span> <b>${esc(f.k)}</b> ${f.from != null ? '<span class="fr">' + esc(f.from) + '</span> → ' : ''}<span class="to ${pkDir(f)}">${esc(f.to)}</span></div>` : '';
  return `<div class="pin"><div class="pl1">${l1}</div>${l2}</div>`;
}
/* 第一条消息：完整招聘信息。接单前地址只到区域，接单后多一行详细地址 */
function gwFirst(o, a, claimed) {
  return `<div class="sysm">${esc(o.entName)} 发布了订单 · ${tlabel(o.createdAt)}</div>
  <div class="mc fpc">${postInner(o, { maskPhone: !claimed })}</div>`;
}
function gwLock(oid) {
  const n = pubMsgs(oid).filter(m => m.kind !== 'sys').length;
  return `<div class="lockr">${ic('lock', 16)}<span>接单后可以看：企业后面发的消息${n ? `（已有 ${n} 条）` : ''}、详细地址和联系人、要你确认的改价卡</span></div>`;
}
function agentGroup(oid, peek) {
  const o = D.orders[oid], a = A();
  if (!o || !a) return navbar('订单') + empty('这张单已经不在了');
  if (isBlocked(oid, a.id)) return navbar('订单') + empty('你已被企业移出这张订单', '其他订单不受影响') + rejoinBox(oid, a.id);
  const live = orderLive(o) && !isExpired(o), claimed = gwMine(oid, a), msgs = pubMsgs(oid);
  /* 接单前：细提示 + 锁行；接单后：原来的订单群看板（我接了几个、必看、最新通知）+ 群里的消息，其余版式不变 */
  const nav = gwNav(o, claimed, live) + '\n';
  if (!claimed) return nav + gwPin(o, live) + gwFirst(o, a, false) + gwLock(oid);
  const body = `${gbar(oid)}${mustMsg(oid) ? '' : gwFirst(o, a, true)}${bubbles(msgs)}${msgs.some(m => m.kind !== 'sys') ? '' : '<div class="hint" style="text-align:center">企业还没有在群里发过消息。</div>'}`;
  return chatHead(nav + body, oid, null);
}
function peekPage(oid) { return agentGroup(oid, true); }
(function () {
  const cp0 = chatPage;
  chatPage = function (oid) { return sess.role === 'agent' && A() && D.orders[oid] ? agentGroup(oid, false) : cp0.apply(this, arguments); };
})();

/* 底部：只有两个按钮。手里有合适的人，主按钮直接写“带 N 人” */
function peekBar(oid) {
  const a = A(), o = D.orders[oid]; if (!a || !o || isBlocked(oid, a.id)) return '';
  if (!orderLive(o) || isExpired(o)) return `<div class="cmp"><div class="hint" style="flex:1;text-align:center">这张单已经结束了</div></div>`;
  const left = orderLeft(o), on = pkWatching(oid, a.id), rep = pkReply(o.entId);
  const nFit = left > 0 ? Math.min(left, matchFor(a, o, null).length) : 0;
  const ask = btn(`<span class="two1">问企业</span>${rep ? `<span class="two2">一般 ${rep}回复</span>` : ''}`, 'openDm', oid, 'sec askb', 'style="flex:none"');
  const main = left > 0 ? btn(nFit ? `接这单 · 带 ${nFit} 人` : `接这单 · 剩 ${left} 个`, 'peekClaim', oid, '', 'style="flex:1"')
    : on ? btn('满了，有空位会通知你', 'noop', null, 'sec', 'disabled style="flex:1"') : btn('满了，有空位提醒我', 'watchToggle', oid, '', 'style="flex:1"');
  return `<div class="cmp pbar">${ask}${main}</div>`;
}

/* 接这单的弹层在第七部分（接单并报给企业合成一步） */

/* ---------- 二、提醒我（以前叫“盯着这单”） ---------- */
Object.assign(ACT, {
  watchToggle: async oid => {
    const a = A(), o = D.orders[oid]; if (!a || !o) return;
    const id = pkId(oid, a.id);
    if (D.watches[id]) { await del('watches', id); return toast('不提醒了'); }
    await put('watches', id, { oid, aid: a.id, at: T() });
    toast('好，这单改价、改到岗时间、快满了、有空位时，会在“消息”里通知你');
  },
  openWatchList: () => openSheet('watchList'),
  openWatchers: oid => openSheet('watchers', { id: oid }),
});
SHEETS.watchList = s => {
  const a = A(); if (!a) return '';
  const L = vals('watches').filter(w => w.aid === a.id && D.orders[w.oid]).sort((x, y) => y.at - x.at);
  return `<h2>提醒我的单</h2><div class="hint">这些单有大变化时会通知你，不占名额，也不进群。</div>
  ${L.length ? `<div class="grp">${L.map(w => { const o = D.orders[w.oid], left = orderLeft(o); return `<button class="li" data-a="openOrder" data-arg="${esc(o.id)}"><span class="t"><b>${esc(o.title)}</b><span>${esc(o.entName)} · ${esc(o.area)} · ${orderLive(o) ? (left ? '还剩 ' + left + ' 个名额' : '已接满') : '已结束'}</span></span>${ic('chevR', 18)}</button>`; }).join('')}</div>` : empty('还没有开提醒的单', '点开一张单，点右上角“提醒我”')}`;
};
(function () {
  const ap0 = agentPool;
  agentPool = function (a) {
    const h = ap0.apply(this, arguments);
    if ((ui.seg.pool || 'new') !== 'new') return h;
    const n = vals('watches').filter(w => w.aid === a.id && D.orders[w.oid] && orderLive(D.orders[w.oid])).length;
    if (!n) return h;
    const row = `<button class="card sumb watchrow" data-a="openWatchList">${ic('star', 18)}<span class="sp"><b>提醒我的单 ${n} 张</b><span class="meta">有大变化会通知你</span></span>${ic('chevR', 18)}</button>`;
    return h.replace(/(<div class="segc">[\s\S]*?<\/div>)/, '$1' + row);
  };
})();

/* ---------- 三、分级通知：只在大事发生时，通知开了提醒的人 ---------- */
function pkRecipients(oid, scope) {
  const have = new Set(pkClaimants(oid)), s = new Set(pkWatchers(oid).map(w => w.aid));
  if (scope === 'all') pkLookers(oid, 2 * DAY).forEach(l => s.add(l.aid));
  return [...s].filter(id => D.agents[id] && !have.has(id) && !isBlocked(oid, id));
}
/* 同一张单 10 分钟内连续改几次，合并成一条通知（改了几次、都改了什么），不让人被刷屏 */
const pkTell = (oid, title, body, scope, parts, head) => Promise.all(pkRecipients(oid, scope).map(aid => {
  const prev = parts ? vals('notices').filter(n => n.toRole === 'agent' && n.toId === aid && n.title === title && !n.read && n.chgOid === oid && T() - n.createdAt < 10 * 60e3).sort(byNew)[0] : null;
  if (prev) { const all = (prev.chgParts || []).concat(parts); return patch('notices', prev.id, { chgParts: all, chgN: (prev.chgN || 1) + 1, createdAt: T(), body: `${head}10 分钟内改了 ${(prev.chgN || 1) + 1} 次：${all.join('；')}。` }); }
  return notify('agent', aid, title, body, 'n-new-' + oid + '-w' + uid(), false, parts ? { chgOid: oid, chgParts: parts, chgN: 1 } : null);
}));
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
      if (parts.length) await pkTell(oid, '这单有变化', `${n.entName}「${n.title}」${parts.join('；')}。`, scope, parts, `${n.entName}「${n.title}」`);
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
      if (n) await pkTell(id, '这单被企业撤了', `${n.entName}「${n.title}」已被企业撤销。`, 'all');
    })().catch(() => { });
    return r;
  };
  /* 改单页：选“除了已接单的，再通知谁” */
  const se0 = SHEETS.edit;
  SHEETS.edit = function (s) {
    const h = se0.apply(this, arguments), o = D.orders[s.id]; if (!o) return h;
    const nAll = pkRecipients(o.id, 'all').length, nW = pkRecipients(o.id, 'watch').length;
    if (!nAll) return h;
    const blk = `<div class="fld"><label>除了已接单的中介，还通知谁</label>${opts('escope', [['watch', `开了提醒的（${nW} 家）`], ['all', `再加上今天看过的（共 ${nAll} 家）`]], 'watch')}<div class="hint">改工资、返费、到岗时间这类大事再选“再加上”，免得打扰太多人。</div></div>`;
    return h.replace(/(<button[^>]*data-a="editGo")/, blk + '$1');
  };
})();

/* ---------- 四、接单后：订单群里“你从这里加入”，底部是“已报给企业 N/总数”和“报给企业” ---------- */
(function () {
  const b0 = bubbles;
  bubbles = function (list, first) {
    try {
      const a = A();
      if (sess.role === 'agent' && a && list && list.length && list.every(m => m.ch !== 'dm') && !(first && first.ch === 'dm')) {
        const oid = list[0].oid, c = vals('claims').filter(x => x.orderId === oid && x.agentId === a.id).sort((x, y) => x.createdAt - y.createdAt)[0];
        if (c) list = list.map(m => (m.kind === 'sys' && Math.abs(m.createdAt - c.createdAt) < 120000 && m.text === `有中介接了 ${c.qty} 个名额`) ? Object.assign({}, m, { text: `你接了 ${c.qty} 个名额` }) : m);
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
    const s = cstat(c.id), rep = s.rec + s.arr, wait = s.signup, done = rep >= c.qty && !wait;
    const l2 = done ? '人已报齐，等企业确认到岗' : `${wait ? wait + ' 人还没报给企业 · ' : ''}${c.deadline ? '还剩 ' + fmtLeft(c.deadline - T()) + ' 报满' : '24 小时内报满'}`;
    return undoStrip(c.id) + `<div class="joinbar"><button class="jb" data-a="goClaim" data-arg="${esc(c.id)}" aria-label="看这单的进度"><b>已报给企业 ${rep}/${c.qty} 人</b><span>${l2}</span></button>${done ? btn('看进度', 'goClaim', c.id, 'sm sec') : btn('报给企业', 'openSendCards', oid, 'sm')}</div>` + h;
  };
})();

/* ---------- 五、企业端：几家看过 / 开了提醒 / 已接 ---------- */
const pkAttn = id => {
  const o = D.orders[id]; if (!o || !orderLive(o)) return '';
  const nL = pkLookers(id).length, nW = pkWatchers(id).length, nC = pkClaimants(id).length;
  if (!nL && !nW && !nC) return '';
  return `<button class="card sumb attn" data-a="openWatchers" data-arg="${esc(id)}"><div class="rowx">${ic('users', 20)}<div class="sp"><b>今天 ${nL} 家看过 · ${nW} 家开了提醒 · ${nC} 家已接</b><div class="meta">${nW ? '点开看开了提醒的中介' : '中介点开你的单，就会算进来'}</div></div>${ic('chevR', 18)}</div></button>`;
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
  return `<h2>谁在关注这单</h2><div class="hint">今天 ${nL} 家中介看过。看过但没开提醒的只显示人数；开了提醒的是他们自己选的，你改工资、返费、到岗时间会通知到他们。</div>
  ${ws.length ? `<div class="grp">${ws.map(w => { const ag = D.agents[w.aid]; return `<div class="wk">${avatar(ag.name)}<div class="t"><b>${esc(ag.name)}${cl.has(w.aid) ? ' ' + chip('已接单', 'g') : ''}</b><span>${ago(w.at)}开了提醒</span></div></div>`; }).join('')}</div>` : empty('还没有中介开提醒', '中介点单子右上角“提醒我”后会出现在这里')}
  <div class="hint">这份名单只有你看得到，中介之间互相看不到。</div>`;
};


/* =====================================================================
   六、报人：群里和私聊用同一个“报给企业”半屏弹层（复用原来的发名片弹层）
   · 合适的人默认勾好：已经报名找你但还没报给企业的人 + 合适的新人（新人最多勾到剩余名额）
   · 全站只用一个说法：报给企业
   ===================================================================== */
function rpPre(oid) {
  const a = A(), o = D.orders[oid], c = a && myClaims(a).find(x => x.orderId === oid && x.status === 'active'); if (!c || !o) return;
  const st = cdState(a, c, o), pk = st.rows.filter(r => r.kind === 'pick');
  const fit = new Set(matchFor(a, o, c).map(m => m.p.id));
  const ex = pk.filter(r => r.g && r.g.status === 'signup'), nw = pk.filter(r => !r.g && fit.has(r.p.id)).slice(0, st.left);
  ex.concat(nw).forEach(r => { if (ui.form['cd_' + r.p.id] === undefined) ui.form['cd_' + r.p.id] = true; });
}
(function () {
  const os0 = ACT.openSendCards;
  ACT.openSendCards = function (oid) {
    const a = A();
    /* 还没接这单就点“报给企业”（比如在私聊里）：报给企业就等于接单，直接弹“接单并报给企业”，不再叫人先去接单 */
    if (a && D.orders[oid] && !myClaims(a).some(x => x.orderId === oid && x.status === 'active')) return ACT.peekClaim(oid);
    const r = os0.apply(this, arguments); try { rpPre(oid); render(); } catch (e) { } return r;
  };
  const sc0 = SHEETS.sendCards;
  SHEETS.sendCards = function (s) {
    return sc0.apply(this, arguments)
      .replace('<h2>发人选名片</h2>', '<h2>报给企业</h2>')
      .replace('点圆圈选人，选好点下面的绿色按钮。发出就是把人报给企业，时间会留痕。', '合适的人已经帮你选好，点下面的按钮就报给企业，时间会留痕，名片也会发到私聊里。')
      .replace(/发出 (\d+) 张名片/, '报给企业（$1 人）')
      .replace('先选要发的人', '先选要报的人');
  };
  const t0 = toast;
  toast = function (m, ms) {
    if (typeof m === 'string') m = m.replace(/^已发出 (\d+) 张名片，也算报给了企业$/, '已报给企业 $1 人，名片也发到私聊了').replace(/^已发出 (\d+) 张名片$/, '已把 $1 张名片发到私聊');
    return t0.call(this, m, ms);
  };
  /* 接单页：“已报名”配上“待报给企业”读起来是矛盾的 */
  const sr0 = sigRow;
  sigRow = function (g, c) {
    const h = sr0.apply(this, arguments);
    return g.status === 'signup' && !g.spare ? h.replace('<span class="chip ">已报名</span>', '<span class="chip w">还没报给企业</span>') : h;
  };
  /* 接单页底部：有空位或有人没报，主按钮直接是“报给企业”（同一个弹层）；名额满了才留“从人选里加人”（超报） */
  const cb0 = claimBar;
  claimBar = function (cid) {
    const h = cb0.apply(this, arguments), c = D.claims[cid];
    if (!c || c.status !== 'active') return h;
    const s = cstat(cid);
    return s.filled < c.qty || s.signup > 0 ? h.replace(/<button class="btn [^"]*" data-a="openPick"[^>]*>[\s\S]*?<\/button>/, btn(ic('users', 18) + '报给企业', 'openSendCards', c.orderId, 'sm')) : h;
  };
})();


/* =====================================================================
   七、接单并报给企业：一个弹层，选人、接单、报人一次做完
   · 主按钮“接这单 · 带 N 人”（列表卡片、详情页、订单卡上都一样）直接弹出这个弹层
   · 手里有合适的人：默认勾好，一个按钮“接单并报给企业（N 人）”；也可以“先接单，晚点再报”
   · 手里没人：直接在弹层里新增（名字 + 手机号），新增的人自动勾上
   · 报出后 3 分钟内可撤回：企业还没点“收下 / 不合适”、求职者还没确认，才能撤
   ===================================================================== */
const PK_UNDO = 3 * 60 * 1000;

function pkRows(a, o) {
  const taken = p => vals('signups').some(g => g.agentId === a.id && g.entId === o.entId && g.phone === p.phone && LIVE.includes(g.status));
  const fit = new Map(matchFor(a, o, null).map(m => [m.p.id, m]));
  return myPeople(a).filter(p => p.name && String(p.name).trim() && !taken(p)).map(p => {
    const inf = infoSnap(p) || {}, hard = hardNo(o, inf).slice(), ft = pplFit(a, p, o); if (!ft.ok) hard.push(ft.why);
    const m = fit.get(p.id);
    return { p, hard, fit: !!m, why: m ? m.why[0] : '', score: m ? m.score : -1, soft: mismatchOf(o, inf) };
  }).sort((x, y) => (+y.fit - +x.fit) || (y.score - x.score));
}
function pkPre(oid) {
  const a = A(), o = D.orders[oid]; if (!a || !o) return;
  const mx = maxQty(a, orderLeft(o)) || 0, ok = pkRows(a, o).filter(r => !r.hard.length);
  const pre = new Set(ok.filter(r => r.fit).slice(0, mx).map(r => r.p.id));
  myPeople(a).forEach(p => { ui.form['cd_' + p.id] = pre.has(p.id); });
  delete ui.form.qty;
}
SHEETS.peekClaim = s => {
  const o = D.orders[s.id], a = A(); if (!o || !a) return '<h2>订单已下架</h2>';
  const left = orderLeft(o), mx = maxQty(a, left), tb = tierBlock(a, o), ok = a.cert === 'verified';
  const rows = pkRows(a, o), pick = rows.filter(r => !r.hard.length), off = rows.length - pick.length;
  const sel = pick.filter(r => F('cd_' + r.p.id, false)), n = sel.length, over = n > mx;
  const q = Math.max(1, Math.min(mx || 1, +F('qty', Math.min(5, mx) || 1)));
  const row = r => ckBtn('cd_' + r.p.id, F('cd_' + r.p.id, false), `<span class="t"><b>${esc(pname(r.p))}</b><span>${esc(r.p.phone)}${r.fit ? ' · ' + esc(r.why) : r.p.want ? ' · 想做：' + esc(r.p.want) : ''}</span>${r.soft.length ? `<span class="why">${r.soft.map(x => chip(esc('可能不符：' + x), 'w')).join('')}</span>` : ''}</span>`, 'li');
  const sum = `<div class="osum"><span class="sp"><b>${esc(o.title)}</b><span>${esc(o.entName)} · ${esc(o.area)}</span></span><span class="osf">返费 ${esc(feeTxt(o.fee))}</span></div>`;
  const can = ok && !tb && left > 0;
  const main = !ok ? btn('先去认证', 'openCert', o.id, '', 'style="flex:2"') : tb ? btn('补交证件', 'openCert', null, '', 'style="flex:2"')
    : left <= 0 ? btn('已接完', 'noop', null, '', 'disabled style="flex:2"') : over ? btn('名额不够，先少选几个', 'noop', null, '', 'disabled style="flex:2"')
    : n ? btn(`接单并报给企业（${n} 人）`, 'peekGo', o.id + '|1', '', 'style="flex:2"') : btn(`先接单 ${q} 人`, 'peekGo', o.id + '|0', '', 'style="flex:2"');
  return `<h2>接这单</h2>${sum}
  <div class="hint">${n ? `点下面的按钮，接下 ${n} 个名额，并把这 ${n} 个人报给企业。企业会看到名字和电话，3 分钟内可以撤回。` : can ? '勾上你手里合适的人，一次接单并报给企业；人还没找好，也可以先接单，24 小时内再报。' : '接单后价格就定下了，企业想改价要你同意。'}</div>
  ${ok ? '' : alertBox('需要先通过中介认证才能接单。', '', 'lock')}${ok && tb ? alertBox(tb, '', 'lock') : ''}
  ${can ? addRowHTML('cdAdd', o.id) : ''}
  ${can && pick.length ? `<div class="rowx" style="justify-content:space-between;margin:4px 2px 6px"><span class="meta">已选 ${n} 人${over ? `，这单你一次最多接 ${mx} 个` : ''}</span>${pick.length > 1 ? `<button class="lnk" data-a="pkAll" data-arg="${esc(o.id)}">${n >= Math.min(pick.length, mx) ? '全不选' : '全选'}</button>` : ''}</div><div class="grp">${pick.map(row).join('')}</div>` : ''}
  ${can && off ? `<div class="hint">另有 ${off} 位暂时报不了（没有证件或时间撞了），接单后在“报给企业”里能看到原因。</div>` : ''}
  ${can && !n ? `<div class="card flat rowx"><div class="sp"><b>先接几个名额</b><div class="meta">一次最多 ${maxQty(a, 99)} 个${relNote(a)}，还剩 ${left} 个</div></div><div class="stp"><button data-a="qtyStep" data-arg="-1|${mx}" aria-label="减少">−</button><b class="num">${q}</b><button data-a="qtyStep" data-arg="1|${mx}" aria-label="增加">+</button></div></div>` : ''}
  <div class="btns">${btn('再看看', 'closeSheet', null, 'sec')}${main}</div>
  ${can && n && !over ? `<button class="lnk later" data-a="peekGo" data-arg="${esc(o.id)}|0">先接单，晚点再报（接 ${n} 个名额）</button>` : ''}`;
};
Object.assign(ACT, {
  peekClaim: oid => {
    const o = D.orders[oid], a = A(); if (!o || !a) return;
    if (o.needCands && a.cert === 'verified') return ACT.claimGo(oid);     /* 企业要求“先带人再接单”的单，走原来的带人弹层 */
    openSheet('peekClaim', { id: oid }); pkPre(oid); render();
  },
  pkAll: oid => {
    const a = A(), o = D.orders[oid]; if (!a || !o) return;
    const mx = maxQty(a, orderLeft(o)), pick = pkRows(a, o).filter(r => !r.hard.length), target = pick.slice(0, mx);
    const on = !target.every(r => F('cd_' + r.p.id, false));
    pick.forEach(r => { ui.form['cd_' + r.p.id] = on && target.includes(r); }); render();
  },
  peekGo: async arg => {
    const [oid, rep] = String(arg).split('|'), a = A(), o = D.orders[oid]; if (!a || !o) return;
    const picked = pkRows(a, o).filter(r => !r.hard.length && F('cd_' + r.p.id, false)), n = picked.length, t0 = T();
    const nav0 = JSON.parse(JSON.stringify(ui.nav.agent || [])), tab0 = ui.tab.agent, top0 = nav0[nav0.length - 1], fromDm = !!(top0 && (top0.p === 'dm' || top0.p === 'grp'));
    ui.form.qty = String(n || Math.max(1, +F('qty', 1) || 1));
    await ACT.claimGo(oid);
    const c = await pkUntil(() => vals('claims').find(x => x.orderId === oid && x.agentId === a.id && x.status === 'active' && x.createdAt >= t0 - 50), 4000);
    if (!c) return;                                     /* 没接成：claimGo 已经把原因说了 */
    if (fromDm) { ui.nav.agent = nav0; ui.tab.agent = tab0; } else { ui.nav.agent = [{ p: 'chat', id: oid }]; ui.tab.agent = 'pool'; }   /* 从私聊来的，接完还留在私聊里 */
    if (rep === '1' && n) {
      myPeople(a).forEach(p => { ui.form['cd_' + p.id] = picked.some(r => r.p.id === p.id); });
      await ACT.sendCardsGo(oid);
      const cnt = () => sigsOf(c.id).filter(g => g.status === 'recommended' && (g.recAt || 0) >= t0 - 50).length;
      await pkUntil(() => cnt() >= n, 2500);               /* 等数据回来再数，免得提示里的人数不对 */
      const got = cnt();
      toast(got === n ? `已接 ${c.qty} 个名额，报给企业 ${got} 人 · 3 分钟内可撤回` : got ? `已接 ${c.qty} 个名额，报给企业 ${got} 人（有人 30 天内已被别家报过，没报）` : `已接 ${c.qty} 个名额。这些人 30 天内已被别家中介报给这家企业了，没有报出`, 5000);
    }
    render();
  },
  recUndo: async cid => {
    const c = D.claims[cid], a = A(); if (!c || !a || c.agentId !== a.id) return;
    const L = pkRecent(cid); if (!L.length) { render(); return toast('已经超过 3 分钟，或企业已经处理了，不能撤回了', 4000); }
    const ids = new Set(L.map(g => g.id));
    for (const g of L) await patch('signups', g.id, { status: 'signup', recAt: null });
    const cards = vals('msgs').filter(m => m.oid === c.orderId && m.ch === 'dm' && m.aid === a.id && !m.recalled && m.card && m.card.t === 'person' && T() - m.createdAt <= PK_UNDO && (m.card.snap || []).length && (m.card.snap || []).every(x => ids.has(x.sid)));
    for (const m of cards) await patch('msgs', m.id, { recalled: true, recalledAt: T(), recBy: myId() });
    say(c.orderId, `${a.name} 撤回了刚报的 ${L.length} 位人选`, null, a.id);
    const first = Math.min(...L.map(g => g.recAt)), oo = D.orders[c.orderId] || {};
    vals('notices').filter(n => n.toRole === 'ent' && n.toId === c.entId && n.oid === c.orderId && n.aid === a.id && /人选名片|新报来的人待确认/.test(n.title) && n.createdAt >= first - 10000)
      .forEach(n => n.read ? patch('notices', n.id, { title: '人选名片已撤回', body: `${a.name} 撤回了刚发的人选名片（${oo.title || ''}）。` }) : del('notices', n.id));
    toast(`已撤回，${L.length} 人回到“还没报给企业”`); render();
  }
});
/* 3 分钟内、企业没点“收下 / 不合适”、求职者没确认的，才能撤回 */
function pkRecent(cid) {
  return D.claims[cid] ? sigsOf(cid).filter(g => g.status === 'recommended' && g.recAt && T() - g.recAt <= PK_UNDO && !g.accepted && !g.confirm) : [];
}
function undoStrip(cid) {
  const L = pkRecent(cid); if (!L.length) return '';
  return `<div class="undo"><span>刚报了 ${L.length} 人给企业，报错了？</span><button class="lnk" data-a="recUndo" data-arg="${esc(cid)}">撤回</button></div>`;
}
(function () {
  /* 接单页底部也放撤回条 */
  const cb1 = claimBar;
  claimBar = function (cid) { return undoStrip(cid) + cb1.apply(this, arguments); };
  /* 列表卡片、聊天里的订单卡：主按钮直接是“接这单”，点开就是上面的弹层；点卡片本身仍是看详情 */
  const rb = (h, o, a, big) => {
    if (!h.includes('看看并接单') || !a) return h;
    const nFit = Math.min(orderLeft(o), matchFor(a, o, null).length), lab = nFit ? `接这单 · 带 ${nFit} 人` : '接这单';
    return h.replace(/<button class="btn ([^"]*)" data-a="openOrder" data-arg="[^"]*"([^>]*)>看看并接单<\/button>/, (m, cls, rest) => `<button class="btn ${cls}" data-a="peekClaim" data-arg="${esc(o.id)}"${rest}>${lab}</button>`);
  };
  const pc2 = poolCard;
  poolCard = function (o, a) { return rb(pc2.apply(this, arguments), o, a); };
  const oc2 = orderCardHTML;
  orderCardHTML = function (m) { const h = oc2.apply(this, arguments), c = m.card || {}, o = D.orders[c.oid2]; return o ? rb(h, o, A()) : h; };
})();

/* =====================================================================
   八、首页：一单一条待办；新中介没有数据时，顶部换成“下一步”
   ===================================================================== */
(function () {
  const ht0 = homeTodos;
  homeTodos = function (a) {
    const L = ht0.apply(this, arguments), by = {}, out = [];
    L.forEach(x => { if (x.o && x.lab && D.orders[x.o]) (by[x.o] = by[x.o] || []).push(x); else out.push(x); });
    Object.keys(by).forEach(oid => {
      const g = by[oid].sort((x, y) => x.p - y.p), f = g[0];
      if (g.length === 1) return out.push(f);
      out.push({ p: f.p, k: g.some(x => x.k === 'w') ? 'w' : f.k, i: f.i, t: `${D.orders[oid].title}：${g.length} 件事`, s: g.map(x => x.lab).join(' · '), a: f.a, arg: f.arg, u: 1 });
    });
    return out.sort((x, y) => x.p - y.p);
  };
  const ah0 = agentHome;
  agentHome = function (a) {
    const h = ah0.apply(this, arguments), M = agentMoney(a);
    if (M.paidM || M.wait || M.arr || myClaims(a, true).length) return h;        /* 有过接单或返费，就显示数字 */
    const none = !myPeople(a).length;
    const card = `<button class="nextstep" data-a="tab" data-arg="${none ? 'people' : 'pool'}"><span class="ti">${ic(none ? 'users' : 'list', 20)}</span><span class="sp"><b>${none ? '第一步：把你手里的人录进“人选”' : '第一步：挑一张单，一键接单并报给企业'}</b><span class="s">${none ? '名字加手机号就行，之后接单时一点就能报给企业' : '点“接这单”，勾上合适的人，一次做完'}</span></span>${ic('chevR', 18)}</button>`;
    const money0 = /<button class="money slim"[\s\S]*?<\/button>/;
    /* 没认证的，上面已经有“去认证”；没待办也没推荐的，空状态里已经有“看新单 / 录入人选”：这两种情况只去掉三个零，不再多放一张卡 */
    return a.cert !== 'verified' || (!homeTodos(a).length && !h.includes('为你推荐')) ? h.replace(money0, '') : h.replace(money0, card);
  };
})();


/* =====================================================================
   九、补做：订单进度条 + 下一步、企业已看、中介问了企业久没回复时提醒企业
   ===================================================================== */
/* 这单走到哪一步了：接单 → 报给企业 → 企业确认到岗 → 对账 → 收款 */
function stepBar(c) {
  const o = D.orders[c.orderId]; if (!o) return '';
  const s = cstat(c.id), sts = vals('statements').filter(x => x.claimId === c.id), rep = s.rec + s.arr, t = T();
  const allRep = s.signup === 0 && rep >= c.qty && rep > 0, arrDone = allRep && s.rec === 0 && s.arr > 0;
  const stmtOk = sts.some(x => x.status === 'confirmed' || x.status === 'paid'), paid = sts.length > 0 && sts.every(x => x.status === 'paid');
  const done = [true, allRep, arrDone, stmtOk, paid], cur = done.indexOf(false), names = ['接单', '报给企业', '企业确认', '对账', '收款'];
  const next = ['',
    s.signup ? `把 ${s.signup} 个人报给企业` : c.status === 'active' ? `再报 ${Math.max(0, c.qty - rep)} 人，还剩 ${fmtLeft(c.deadline - t)}` : '报名期已结束',
    s.rec ? `等企业确认到岗（${s.rec} 人待确认）` : '等企业确认到岗',
    s.arr ? (sts.some(x => x.status === 'draft') ? '对账单草稿，核对后发给企业' : `${s.arr} 人已到岗，生成对账单`) : '人到岗后，生成对账单',
    sts.some(x => x.status === 'dispute') ? '企业对账有异议，核对后重发' : sts.some(x => x.status === 'sent') ? '等企业确认对账单' : sts.some(x => x.status === 'confirmed') ? '企业已确认，收到款后记一笔' : '发出对账单'][cur];
  return `<div class="stepbar" aria-label="这单的进度"><div class="sr">${names.map((nm, i) => `<div class="sg ${done[i] ? 'done' : i === cur ? 'cur' : ''}"><i></i><span>${nm}</span></div>`).join('')}</div><div class="nx">${cur < 0 ? '这单已经全部完成。' : '下一步：' + esc(next)}</div></div>`;
}
(function () {
  const cp1 = claimPage;
  claimPage = function (cid) { const h = cp1.apply(this, arguments), c = D.claims[cid]; return c && D.orders[c.orderId] && !claimFreed(c) ? h.replace('<div class="card stack">', stepBar(c) + '<div class="card stack">') : h; };

  /* 私聊底部也放撤回条（从私聊报给企业的，就在私聊里撤） */
  const dc1 = dmComposer;
  dmComposer = function (oid, aid) {
    const h = dc1.apply(this, arguments), a = A(), c = sess.role === 'agent' && a && myClaims(a).find(x => x.orderId === oid && x.status === 'active');
    return c ? undoStrip(c.id) + h : h;
  };

  /* 企业已看：企业打开这家中介的私聊时，记一笔“看到几点”；中介在自己发出的名片下面能看到“企业已看 / 企业还没看” */
  const mr0 = markChatRead;
  markChatRead = function (ctx) {
    const r = mr0.apply(this, arguments);
    try {
      if (sess.role === 'ent' && ctx && ctx.aid) {
        const ms = convMsgs(ctx.oid, ctx.aid), last = ms.length ? ms[ms.length - 1].createdAt : 0, id = 'seen-' + ctx.oid + '-' + ctx.aid, ex = (D.meta || {})[id];
        if (last && (!ex || last > (ex.at || 0))) put('meta', id, { kind: 'seen', oid: ctx.oid, aid: ctx.aid, at: last });
      }
    } catch (e) { }
    return r;
  };
  const pcH = personCardHTML;
  personCardHTML = function (m) {
    const h = pcH.apply(this, arguments);
    if (sess.role !== 'agent' || m.recalled) return h;
    const sn = (D.meta || {})['seen-' + m.oid + '-' + m.aid], seen = !!(sn && (sn.at || 0) >= m.createdAt);
    return h.replace('已报给企业，时间已留痕。', `已报给企业，时间已留痕。<b style="color:${seen ? 'var(--mint-ink)' : 'var(--ink2)'}"> · ${seen ? '企业已看' : '企业还没看'}</b>`);
  };

  /* 中介在私聊里问了企业，30 分钟还没回复：提醒企业一次（只管这个功能上线以后的新消息） */
  const SLOW = 30 * 60e3;
  async function sweepSlow() {
    if (!ready || !db || !D.meta || !D.meta.inited) return;
    let since = D.meta['slow-since'];
    if (!since) { await put('meta', 'slow-since', { kind: 'slow', at: T() }); return; }
    const t = T(), asked = {};
    vals('msgs').filter(m => m.ch === 'dm' && m.kind !== 'sys' && !m.recalled && m.createdAt >= since.at && m.createdAt > t - DAY).forEach(m => {
      const k = m.oid + '|' + m.aid, lastM = asked[k];
      if (!lastM || m.createdAt > lastM.createdAt) asked[k] = m;
    });
    Object.keys(asked).forEach(k => {
      const m = asked[k]; if (m.role !== 'agent' || t - m.createdAt < SLOW) return;      /* 最后一句是中介说的、并且已经等了 30 分钟 */
      const o = D.orders[m.oid], a = D.agents[m.aid]; if (!o || !a || !orderLive(o)) return;
      const id = 'n-slow-' + m.id; if (D.notices[id]) return;
      notify('ent', o.entId, '有中介在等你回复', `${a.name} 在「${o.title}」私聊里问了你，已经等了 ${Math.round((t - m.createdAt) / 60000)} 分钟。`, id, false, { oid: o.id, chat: 'dm', aid: a.id });
    });
  }
  const sw1 = sweep; sweep = function () { sw1.apply(this, arguments); sweepSlow().catch(() => { }); };
  setTimeout(() => sweepSlow().catch(() => { }), 3000);
})();

/* =====================================================================
   十、订单群第一条：企业怎么写的，群里就怎么显示（原汁原味）
   - 第一条不再是“一行行解析出来的表格”，而是企业写的原文（保留换行），上面只放两条平台才有的事实：返费、工资
   - 没粘贴原文（手动填表）的订单，按填的内容生成一段文字
   - 企业改订单时，原文可以直接改；改了以后中介再进群会重新弹“必看”
   - 没接单的中介看原文时，原文里的手机号先遮住，接单后才看得到
   ===================================================================== */
const PHONE_RE = /(?<!\d)(?:1[3-9]\d{9}|0\d{2,3}[- ]?\d{7,8}|400[- ]?\d{3}[- ]?\d{4})(?!\d)/g;
function composePost(o) {
  const L = [`招 ${o.qty} 个${o.title}`, areaOf(o) ? `地区：${o.area}` : '', `工资：${payTxt(o.pay)}`].filter(Boolean);
  if (o.when) L.push(`到岗 / 面试：${o.when}`);
  const rp = reqParts(o.req);   /* 福利 / 班次标签在卡片下面单独显示，正文里不重复写 */ if (rp.length) L.push(`要求：${rp.join(' · ')}`);
  if (o.desc) L.push(`说明：${o.desc}`);
  return L.join('\n');
}
function postOf(o) { const m = mustMsg(o.id), s = m && m.card && m.card.src; return s ? String(s) : composePost(o); }
function postInner(o, opt) {
  opt = opt || {};
  const role = sess.role === 'agent' ? 'agent' : 'ent';
  const txt = opt.maskPhone ? postOf(o).replace(PHONE_RE, '（接单后可见）') : postOf(o);
  const ex = [], tg = tagList(o);
  if (tg.length) ex.push(['福利 / 班次', `<span class="chips">${tg.map(t => chip(esc(t))).join('')}</span>`]);
  if (needShort(o)) ex.push(['对中介的要求', esc(needTxt(o))]);
  const op = needOpen(o); if (op.length) ex.push(['报名要提供', esc(['姓名', '手机号'].concat(op).join('、'))]);
  if (o.expireAt) ex.push(['招聘有效期', isExpired(o) ? '已到期' : '到 ' + esc(fmtDate(o.expireAt))]);
  return `<div class="fpb"><div class="fph"><b>${esc(areaOf(o) || o.title)} · 招 ${o.qty} 人</b><span class="chips">${chip('一手单', 'g')}${o.urgent ? chip('加急', 'w') : ''}</span></div>
    ${photoStrip(o)}${moneyBlock(o, role)}<div class="fpx">${esc(txt)}</div>
    ${ex.length ? `<div class="fpe">${ex.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div>` : ''}</div>`;
}
function mustPostHTML(m) {
  const o = D.orders[m.oid]; if (!o) return '';
  const a = A(); let foot = '';
  if (sess.role === 'ent') {
    const n = noticeAcks(m).length, tot = members(m.oid).length;
    foot = `<button type="button" class="ntf" data-a="openNoticeView" data-arg="${esc(m.id)}"><span>已看完 <b>${n}</b>/${tot}</span><span class="meta">${n >= tot && tot ? '都看完了' : '看谁没看、提醒 ›'}</span></button>`;
  } else if (sess.role === 'agent' && a) {
    const un = mustUnread(m, a.id);
    foot = `<div class="ntf2">${un ? btn('我已看完，知道了', 'mustAck', m.id, 'block') : `<div class="ntok">${ic('check', 16, 3)}已看完</div>`}</div>`;
  }
  return `<div class="mc fpc">${postInner(o, { maskPhone: sess.role === 'agent' && a && !gwMine(o.id, a) })}${foot}</div>`;
}
const nch1 = noticeCardHTML;
noticeCardHTML = function (m) { return m && m.card && m.card.must ? mustPostHTML(m) : nch1.apply(this, arguments); };

/* 改订单：有原文的订单，“补充说明”换成“招聘信息”，直接改原文 */
(function () {
  const se1 = SHEETS.edit;
  SHEETS.edit = function (s) {
    const h = se1.apply(this, arguments), o = D.orders[s.id], m = o && mustMsg(o.id);
    if (!m || !m.card || !m.card.src) return h;
    const oldF = fld('补充说明', 'edesc', { area: 1, rows: 3, def: o.desc || '', ph: '班次、年龄、要求等' });
    const newF = fld('招聘信息（群里第一条，怎么写就怎么显示）', 'epost', { area: 1, rows: 9, def: m.card.src, ph: '企业招聘信息原文' }) + '<div class="hint" style="margin:-6px 0 10px">改工资、返费、到岗时间请用下面的选项，原文里的数字不会自动跟着变。</div>';
    return h.includes(oldF) ? h.replace(oldF, newF) : h;
  };
  const eg2 = ACT.editGo;
  ACT.editGo = async function (oid) {
    const o = D.orders[oid], e = E(), m = o && mustMsg(oid);
    let changed = false; ui.feeCut = false;
    if (o && e && o.entId === e.id && m && m.card && m.card.src && ui.form.epost !== undefined) {
      const raw = String(ui.form.epost || '').replace(/\r/g, '').trim(), clean = stripFee(raw).slice(0, 1500);
      if (!clean) return toast('招聘信息不能是空的');
      if (clean !== m.card.src) {
        await patch('msgs', m.id, { card: Object.assign({}, m.card, { src: clean, rev: (m.card.rev || 0) + 1 }) });
        changed = true;
        if (clean !== raw) ui.feeCut = true;
      }
    }
    ui.toast = '';
    const r = await eg2.apply(this, arguments);
    if (changed) {
      if (/没有改动/.test(ui.toast || '')) { closeSheet(); toast('招聘信息已更新' + (ui.feeCut ? '（收费内容已去掉）' : '')); }
      say(oid, '企业更新了招聘信息');
      pkTell(oid, '这单有变化', `${o.entName}「${o.title}」招聘信息已更新。`, F('escope', 'watch'), ['招聘信息已更新'], `${o.entName}「${o.title}」`).catch(() => { });
    }
    return r;
  };
})();

/* =====================================================================
   十一、长按消息：像微信一样，在消息旁边弹一个小菜单（不再占半屏）
   - 一排小图标 + 两个字：引用、复制、收藏、置顶、多选、撤回、删除；用不了的不显示
   - 解释性的长句全部去掉：删除、撤回做完后用一句提示告诉你去哪里找回
   ===================================================================== */
IC.undo = 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3';
IC.quote = 'M5 9h5v6H6l-1 3M14 9h5v6h-4l-1 3';
IC.sel = 'M4 5h16v14H4zM8 12l3 3 5-6';
LP.msgMenu = function (id, el) {
  const ph = document.querySelector('.phone'), pr = ph ? ph.getBoundingClientRect() : null;
  if (!el || !pr) return openSheet('msgMenu', { id });
  const r = el.getBoundingClientRect(), xy = ui.lpXY; ui.lpXY = null;
  /* 以手指按的位置为准：消息很高（订单卡、名片）时，菜单跟在手指旁边，不贴在这条消息的最上面 */
  const fx = xy ? xy.x - pr.left : r.left - pr.left + Math.min(r.width, 260) / 2, fy = xy ? xy.y - pr.top : r.top - pr.top;
  const eTop = r.top - pr.top, eBot = r.bottom - pr.top;
  openSheet('msgMenu', { id, px: Math.max(r.left - pr.left + 20, Math.min(r.right - pr.left - 20, fx)), top: Math.max(eTop, fy - 56), bot: Math.min(eBot, fy + 56), pw: pr.width, ph: pr.height });
};
SHEETS.msgPop = function (s) {
  const m = D.msgs[s.id]; if (!m || m.recalled) return '';
  const oid = m.oid, aid = m.ch === 'dm' ? m.aid : null, can = aid ? canPostDm(oid, aid) : canPostPub(oid);
  const fav = !!(cvPrefs().fav || {})[m.id], pinned = (pinDoc(oid, aid) || {}).mid === m.id, rc = recallState(m);
  const it = (icn, t, a, bad) => `<button type="button" class="mpi${bad ? ' bad' : ''}" data-a="${a}" data-arg="${esc(m.id)}">${ic(icn, 20, 1.7)}<span>${t}</span></button>`;
  const L = [];
  if (can) L.push(it('quote', '引用', 'msgQuote'));
  if (m.text) L.push(it('copy', '复制', 'msgCopy'));
  L.push(it('star', fav ? '取消收藏' : '收藏', 'msgFav'));
  if (can) L.push(it('pushpin', pinned ? '取消置顶' : '置顶', 'msgPin'));
  L.push(it('sel', '多选', 'msgSelStart'));
  if (rc.ok) L.push(it('undo', '撤回', 'recall'));
  if (msgDeletable(m)) L.push(it('trash', '删除', 'msgDelMine', true));
  const pw = s.pw || 390, cols = Math.min(5, L.length), w = Math.min(pw - 16, cols * 58 + 16), h = Math.ceil(L.length / 5) * 58 + 16;
  const below = s.top != null && s.top < h + 60;
  const left = Math.max(8, Math.min(pw - w - 8, (s.px || pw / 2) - w / 2));
  const top = s.top == null ? 120 : below ? Math.min((s.ph || 700) - h - 12, s.bot + 8) : s.top - h - 8;
  const ax = Math.max(14, Math.min(w - 14, (s.px || pw / 2) - left));
  return `<div class="mpbk" data-a="closeSheet" data-self="1"><div class="mpop${below ? ' dn' : ''}" role="menu" style="left:${left}px;top:${top}px;width:${w}px;grid-template-columns:repeat(${cols},1fr);--ax:${ax}px">${L.join('')}</div></div>`;
};

/* =====================================================================
   十二、一张订单就是一个聊天
   - 群页和私聊页顶上是同一排页签：订单群 | 私聊（切换不用返回，替换当前页）
   - 顶上那一叠（订单摘要、必看、数据、成员）合并成一条细栏
   - 聊天底部的“待办条”：企业确认到岗、确认/质疑对账单，中介确认收款，点一下就办完
   ===================================================================== */
const tabsOn = oid => { if (sess.role === 'ent') return true; const a = A(); return !!(a && gwMine(oid, a)); };
const dmPeers = oid => sess.role === 'ent' ? members(oid).filter(id => D.agents[id]) : (A() ? [A().id] : []);
function tabsHTML(oid, active, aid) {
  if (!D.orders[oid] || !tabsOn(oid)) return '';
  const isE = sess.role === 'ent', peers = dmPeers(oid);
  const unPub = unreadIn(oid), unDm = peers.reduce((n, id) => n + unreadIn(oid, id), 0);
  const dot = n => n ? `<i class="tdot">${n > 99 ? '99+' : n}</i>` : '';
  const dmLab = isE ? (active === 'dm' && aid && D.agents[aid] ? esc(D.agents[aid].name) + (peers.length > 1 ? ' ▾' : '') : '私聊' + (peers.length ? ' ' + peers.length : '')) : '私聊企业';
  const tab = (on, arg, lab, n) => `<button type="button" role="tab" aria-selected="${on}" class="${on ? 'on' : ''}" data-a="tabGo" data-arg="${esc(arg)}">${lab}${on ? '' : dot(n)}</button>`;
  return `<div class="tabs2" role="tablist">${tab(active === 'pub', oid + '|pub', '订单群', unPub)}${tab(active === 'dm', oid + '|dm|' + (aid || ''), dmLab, unDm)}</div>`;
}
function tabSwitch(oid, ch, aid) {
  const n = nav(), t = n[n.length - 1];
  if (t && (t.p === 'chat' || t.p === 'dm') && String(t.id).split('|')[0] === oid) n.pop();
  ui.sheet = null;
  return ch === 'pub' ? ACT.openChat(oid) : ACT.openDm(oid + '|' + (aid || ''));
}
SHEETS.dmPick = s => {
  const oid = s.id, peers = dmPeers(oid);
  if (!peers.length) return `<h2>私聊</h2>${empty('还没有中介找你', '中介来问或接单后，会在这里出现')}`;
  return `<h2>和哪一家私聊</h2><div class="grp">${peers.map(aid => {
    const a = D.agents[aid], lst = dmMsgs(oid, aid).filter(m => m.kind !== 'sys'), last = lst[lst.length - 1], un = unreadIn(oid, aid), got = claimedBy(oid, aid);
    return `<button class="li" data-a="dmPickGo" data-arg="${esc(oid + '|' + aid)}"><span class="t"><b>${esc(a.name)} ${got ? chip('接单 ' + got + ' 人', 'g') : chip('只问过')}${un ? ' ' + chip(un + ' 条新消息', 'w') : ''}${s.cur === aid ? ' ' + chip('正在聊', 'i') : ''}</b><span class="ell">${last ? esc((isMine(last) ? '我：' : '') + mpv(last)) : '还没说话'}</span></span>${ic('chevR', 18)}</button>`;
  }).join('')}</div>`;
};
Object.assign(ACT, {
  tabGo: a => {
    const [oid, ch, aid0] = String(a).split('|'), n = nav(), t = n[n.length - 1];
    const here = t && (t.p === 'chat' || t.p === 'dm') && String(t.id).split('|')[0] === oid;
    if (ch !== 'dm') { if (here && t.p === 'chat') return; return tabSwitch(oid, 'pub'); }
    if (sess.role !== 'ent') { if (here && t.p === 'dm') return; return tabSwitch(oid, 'dm'); }
    const peers = dmPeers(oid); let aid = aid0 && D.agents[aid0] ? aid0 : '';
    if (here && t.p === 'dm') { if (peers.length > 1) return openSheet('dmPick', { id: oid, cur: String(t.id).split('|')[1] }); return; }
    if (!aid) { if (peers.length === 1) aid = peers[0]; else return openSheet('dmPick', { id: oid }); }
    return tabSwitch(oid, 'dm', aid);
  },
  dmPickGo: a => {
    const [oid, aid] = String(a).split('|'), n = nav(), t = n[n.length - 1];
    if (t && t.p === 'dm' && String(t.id) === oid + '|' + aid) { ui.sheet = null; return render(); }
    return tabSwitch(oid, 'dm', aid);
  }
});

/* 群页顶上的一条栏：一行数字 + 需要处理的小标签（必看、成员、最新通知、位置） */
function gbar(oid) {
  const o = D.orders[oid]; if (!o) return '';
  const isE = sess.role === 'ent', a = A(), p = orderProgress(o);
  const me = !isE && a ? liveClaims(oid).find(c => c.agentId === a.id) : null, ms = me ? cstat(me.id) : null;
  const line = isE ? `<b>已接 ${p.claimed}/${o.qty}</b> · 报名 ${p.signup} · 到岗 ${p.arr}/${o.qty}`
    : me ? `<b>我接了 ${me.qty} 个</b> · 已报 ${ms.filled} · 到岗 ${ms.arr}` : `<b>已接 ${p.claimed}/${o.qty}</b> · 还缺 ${orderLeft(o)}`;
  const ch = [], m = mustMsg(oid);
  const gc = (cls, icn, t, act, arg) => `<button type="button" class="gbc ${cls}" data-a="${act}" data-arg="${esc(arg)}">${ic(icn, 14)}${t}</button>`;
  if (isE) {
    if (m) { const n = noticeAcks(m).length, tot = members(oid).length; ch.push(gc(tot && n >= tot ? 'ok' : 'w', 'flag', `必看 已读 ${n}/${tot}`, 'openNoticeView', m.id)); }
    else if (canPostPub(oid)) ch.push(gc('w', 'flag', '设为进群必看', 'mustMake', oid));
    ch.push(gc('', 'user', `${members(oid).length} 家中介`, 'openMembers', oid));
  } else if (m && a) { const un = mustUnread(m, a.id); ch.push(gc(un ? 'w' : '', 'flag', un ? '订单要求 · 先看一遍' : '订单要求', 'openMust', m.id)); }
  const pin = pinNotice(oid);
  if (pin) { const c = pin.card, acks = noticeAcks(pin), tot = members(oid).length; ch.push(gc('', 'file', `最新通知 · ${esc(c.title)}${isE ? ` ${acks.length}/${tot}` : ''}`, 'openNoticeView', pin.id)); }
  const hot = (hotN(o) || isExpired(o) || (o.expireAt && o.expireAt - T() < 3 * DAY)) ? `${hotChip(o, isE).trim()}${expChip(o).trim()}` : '';
  return `<div class="gbar"><button type="button" class="gb1" data-a="chatSum" data-arg="${esc(oid)}"><span class="gbt">${line}</span><span class="gbm">查看全部 ›</span></button>${ch.length || hot ? `<div class="gb2">${ch.join('')}${hot}</div>` : ''}${locLine(o)}</div>`;
}
/* 私聊页顶上的一条栏：对方是谁 + 一键收藏/关注 + 回订单 */
function dbar(oid, aid) {
  const o = D.orders[oid]; if (!o) return '';
  if (sess.role === 'ent') {
    const ag = D.agents[aid]; if (!ag) return '';
    const fav = isFav(aid), got = claimedBy(oid, aid), n = coopN(aid, o.entId);
    return `<div class="gbar"><div class="gb1"><button type="button" class="gbp" data-a="openProfile" data-arg="${esc(['agent', aid, oid, 1].join('|'))}"><span class="gbt"><b>${esc(ag.name)}</b> ${CERT_CHIP(ag)}</span><span class="gbs">${got ? '已接 ' + got + ' 人' : '只问过'}${n ? ' · 合作过 ' + n + ' 次' : ''}</span></button><button type="button" class="star ${fav ? 'on' : ''}" data-a="fav" data-arg="${esc(aid)}" aria-label="${fav ? '取消收藏' : '收藏这家中介'}">${ic('star', 20)}</button><button type="button" class="gbm" data-a="chatSum" data-arg="${esc(oid)}">订单 ›</button></div></div>`;
  }
  const e = D.ents[o.entId], a = A(); if (!e || !a) return '';
  const fol = isFollow(a.id, e.id), st = entStats(e);
  return `<div class="gbar"><div class="gb1"><button type="button" class="gbp" data-a="openProfile" data-arg="${esc(['ent', e.id, oid, 1].join('|'))}"><span class="gbt"><b>${esc(e.name)}</b> ${VERIFY_CHIP(e)}</span><span class="gbs">守信率 ${st.honor}%${coopN(a.id, e.id) ? ' · 合作过 ' + coopN(a.id, e.id) + ' 次' : ''}</span></button><button type="button" class="star ${fol ? 'on' : ''}" data-a="follow" data-arg="${esc(e.id)}" aria-label="${fol ? '取消关注' : '关注这家企业'}">${ic('star', 20)}</button><button type="button" class="gbm" data-a="chatSum" data-arg="${esc(oid)}">订单 ›</button></div></div>`;
}

/* 聊天底部的待办条：一次只显示最要紧的一件，点一下就办完，办完自动出现下一件 */
function todoOf(oid, aid) {
  const o = D.orders[oid]; if (!o || !aid) return null;
  const isE = sess.role === 'ent';
  const sts = vals('statements').filter(s => s.orderId === oid && s.agentId === aid);
  if (isE) {
    const s = sts.find(x => x.status === 'sent');
    if (s) return { k: 'stmt', t: `对账单 <b>${money(s.total)}</b>，等你确认`, s: esc(s.title), btns: `<button type="button" class="btn sec sm" data-a="openDispute" data-arg="${esc(s.id)}">有异议</button><button type="button" class="btn sm" data-a="stmtOk" data-arg="${esc(s.id)}">确认无误</button>` };
    const gs = vals('signups').filter(g => g.orderId === oid && g.agentId === aid && g.status === 'recommended').sort((x, y) => (x.recAt || 0) - (y.recAt || 0));
    if (gs.length) { const g = gs[0]; return { k: 'arrive', t: `<b>${esc(g.name)}</b> 到岗了吗？${gs.length > 1 ? `<span class="more"> 还有 ${gs.length - 1} 人</span>` : ''}`, s: g.confirm === 'yes' ? '他已确认会到' : '', btns: `<button type="button" class="btn sec sm" data-a="arrive" data-arg="${esc(g.id + '|noshow')}">没来</button><button type="button" class="btn sm" data-a="arrive" data-arg="${esc(g.id + '|arrived')}">到了</button>` }; }
    return null;
  }
  const s = sts.find(x => x.status === 'dispute') || sts.find(x => x.status === 'confirmed');
  if (!s) return null;
  if (s.status === 'dispute') return { k: 'stmt', t: `企业对对账单有异议`, s: esc(s.disputeNote || '工时对不上'), btns: `<button type="button" class="btn sm" data-a="goStmt" data-arg="${esc(s.id)}">去核对</button>` };
  return { k: 'paid', t: `企业已确认对账单 <b>${money(s.total)}</b>，款到了吗？`, s: esc(s.title), btns: `<button type="button" class="btn sm" data-a="openPaid" data-arg="${esc(s.id)}">已收到</button>` };
}
function todoStrip(oid, aid) {
  const d = todoOf(oid, aid); if (!d) return '';
  return `<div class="tdo ${d.k}" role="group" aria-label="待办"><div class="tdt"><div>${d.t}</div>${d.s ? `<div class="tds">${d.s}</div>` : ''}</div><div class="tdb">${d.btns}</div></div>`;
}
(function () {
  const dc0 = dmComposer;
  dmComposer = function (oid, aid) { return todoStrip(oid, aid) + dc0.apply(this, arguments); };
})();

/* ============ 十三、点“识别并发布”后要有看得见的反应 ============ */
const PUB_FID = { 岗位: 'f-title', 地区: 'f-area', 人数: 'f-qty', 工资: 'f-pay', 返费: 'f-fee', 薪资: 'f-pay' };
function pubLook(names) {
  setTimeout(() => {
    const root = document.getElementById('root'); if (!root) return;
    let el = root.querySelector('.miss input, .miss textarea');
    if (!el) for (const n of names || []) { const id = PUB_FID[String(n).replace(/[（(].*$/, '').trim()]; const x = id && document.getElementById(id); if (x) { el = x; break; } }
    if (!el) { const c = root.querySelector('[data-a="publishGo"]'); if (c) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    const box = el.closest('.fld') || el.parentElement;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (box) { box.classList.remove('pulse'); void box.offsetWidth; box.classList.add('pulse'); }
    try { el.focus({ preventScroll: true }); } catch (e) { }
  }, 80);
}

/* ============ 十四、返费一键沿用上次（微信群里贴来的招工话基本都不写返费，这是最常缺的一项） ============ */
function lastFeeHint() {
  const e = typeof E === 'function' ? E() : null; if (!e || F('fee', '')) return '';
  const o = vals('orders').filter(x => x.entId === e.id && x.fee && +x.fee.amount > 0).sort(byNew)[0]; if (!o) return '';
  return `<div class="qchips"><span class="meta" style="align-self:center">上次：</span><button type="button" class="qch" data-a="useLastFee" data-arg="${esc(o.id)}">沿用「${esc(o.title)}」返 ${esc(feeTxt({ mode: o.fee.mode, amount: o.fee.amount, months: o.fee.months }))}</button></div>`;
}
Object.assign(ACT, {
  useLastFee: id => { const o = D.orders[id]; if (!o || !o.fee) return; ui.form.feeMode = o.fee.mode; ui.form.fee = String(o.fee.amount); if (o.fee.mode === 'month') ui.form.months = String(o.fee.months || 6); render(); }
});

/* ============ 十五、聊天输入框：多行，随内容变高（最多约 6 行），粘贴的段落保留 ============ */
function growTa(el, keep) {
  if (!el) return;
  const s = document.querySelector('.scr'); const wb = !!s && s.scrollHeight - s.scrollTop - s.clientHeight < 140;
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight + 2, 150) + 'px';
  el.style.overflowY = el.scrollHeight + 2 > 150 ? 'auto' : 'hidden';
  if (wb && !keep && s) s.scrollTop = s.scrollHeight;
}
