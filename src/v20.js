/* =====================================================================
   二十、企业群（第七版）
   一个企业一个群：群是企业的招聘频道，群里每一条招聘卡就是一张订单（返费、名额、到岗、对账都还按每张订单算）。
   - 默认只发在群里；点“推广”，才会进“单子”和首页，群外的中介看到的是预览，接单时自动进群。
   - 中介在群里直接点“接这单”；有问题私聊（私聊还是每张订单、每家中介一个）。
   - 群里只有企业能发言，中介互相看不到。
   - 企业有一个群；想按品牌 / 城市分开建多个群、多推广，要升级 VIP（演示站只写提示，不收费）。
   ===================================================================== */
const GRP_FREE_PROMO = 3;                                   // 免费版：每月推广几条
const entCode = e => String(e.inviteCode || ('QZ' + String(e.id).toUpperCase() + '26')).toUpperCase();
const gmId = (eid, aid) => eid + '_' + aid;
const liveClaimOf = (c, eid) => c.entId === eid && c.status !== 'cancelled' && c.status !== 'withdrawn';

/* 成员：邀请码进群的，或者在这家企业接过单的（接了推广的单就自动进群）；被企业移出的不算 */
function isMember(aid, eid) {
  const g = (D.gmem || {})[gmId(eid, aid)];
  if (g) return !g.kicked;
  return vals('claims').some(c => c.agentId === aid && liveClaimOf(c, eid));
}
/* 完整成员 = 邀请码进群的：能看到群里“仅群内”的招聘。通过推广进来的（点单子进群、接了推广的单）只能看到企业推广的招聘 */
function isFull(aid, eid) { const g = (D.gmem || {})[gmId(eid, aid)]; return !!g && !g.kicked && g.by !== 'promo'; }
function grpMembers(eid) {
  const s = new Set();
  vals('gmem').forEach(g => { if (g.entId === eid && !g.kicked) s.add(g.aid); });
  vals('claims').forEach(c => { if (liveClaimOf(c, eid) && !((D.gmem || {})[gmId(eid, c.agentId)] || {}).kicked) s.add(c.agentId); });
  return [...s].filter(a => D.agents[a]);
}
const myGroups = () => { const a = A(); return a ? vals('ents').filter(e => e.verify === 'verified' && isMember(a.id, e.id)) : []; };
const promoUsed = eid => { const m = new Date(T()).getMonth(); return vals('orders').filter(o => o.entId === eid && o.pub && o.pubAt && new Date(o.pubAt).getMonth() === m).length; };

/* ---------- 群里的内容：招聘卡 + 群消息 + 我接过的订单里的通知卡 ---------- */
const grpOrderMsgs = o => pubMsgs(o.id).filter(m => m.kind !== 'sys' && !(m.card && m.card.must) && !m.recalled);
function grpItems(eid) {
  const isE = sess.role === 'ent', a = A(), it = [];
  vals('orders').forEach(o => {
    if (o.entId !== eid) return;
    if (isE) { if (o.status === 'cancelled' || o.status === 'rejected') return; }
    else {
      if (!a || isBlocked(o.id, a.id)) return;
      const mine = liveClaims(o.id).some(c => c.agentId === a.id);
      if (!mine && !(o.status === 'open' && !isExpired(o))) return;
      if (!mine && !o.pub && !isFull(a.id, eid)) return;
    }
    it.push({ t: o.createdAt || 0, k: 'post', o });
    if (isE || (a && members(o.id).includes(a.id))) grpOrderMsgs(o).forEach(m => it.push({ t: m.createdAt, k: 'om', m, o }));
  });
  vals('gmsgs').forEach(m => { if (m.entId !== eid || m.conv) return; it.push({ t: m.createdAt, k: 'msg', m }); });
  return it.sort((x, y) => (x.t - y.t) || String((x.o || x.m).id).localeCompare(String((y.o || y.m).id)));
}
const grpLive = o => o.status === 'open' && !isExpired(o);

/* ---------- 消息页里的企业群：把群里的内容当成一串消息（招聘卡 = 一条“新招聘”，群消息、订单里的通知卡照原样），消息列表的置顶、隐藏、删除、搜索都能用 ---------- */
const grpPseudo = {};
function grpConvMsgs(eid) {
  return grpItems(eid).map(it => {
    if (it.k !== 'post') return it.m;
    const id = 'gi-' + it.o.id;
    return (grpPseudo[id] = { id, oid: 'g-' + eid, entId: eid, ch: 'pub', kind: 'card', role: 'ent', fromId: eid, name: it.o.entName, text: '', card: { title: '新招聘：' + it.o.title + (areaOf(it.o) ? ' · ' + areaOf(it.o) : '') + ' · 返 ' + feeTxt(it.o.fee) }, createdAt: it.t });
  });
}
const grpUnread = eid => unreadIn('g-' + eid, null);
function markGrpRead(eid) {
  const a = A(); if (!a) return;
  const it = grpItems(eid), last = it.length ? it[it.length - 1].t : 0;
  if (last > rdGet('g-' + eid, null)) rdSet('g-' + eid, null, last);
  vals('orders').forEach(o => { if (o.entId === eid && members(o.id).includes(a.id)) markChatRead({ oid: o.id, aid: null }); });
  const nid = `gmsg-${eid}-${a.id}`; if (D.notices[nid] && !D.notices[nid].read) patch('notices', nid, { read: true });
}

/* ---------- 一张招聘卡 ---------- */
function grpPostHTML(o) {
  const isE = sess.role === 'ent', a = A(), live = grpLive(o), id = `gp-${esc(o.id)}`;
  if (!live && o.status !== 'review') {
    const why = o.status === 'open' ? '已到期' : '已结束';
    return isE ? `<button class="sysm" id="${id}" data-a="goOrder" data-arg="${esc(o.id)}">「${esc(o.title)}」${why} · 点开看结果</button>` : `<div class="sysm" id="${id}">「${esc(o.title)}」${why}</div>`;
  }
  const cl = a ? liveClaims(o.id).filter(c => c.agentId === a.id) : [], left = orderLeft(o);
  let acts = '', st = '';
  if (isE) {
    st = o.status === 'review' ? `<span>${chip('审核中', 'w')} 通过后中介才能看到</span>` : `<span>还剩 <b>${Math.max(0, left)}</b>/${o.qty} 个名额</span><span>${o.pub ? chip('已推广', 'g') : chip('仅群内')}</span>`;
    acts = btn('报名和订单', 'goOrder', o.id, 'sm') + (o.status === 'open' ? btn(o.pub ? '取消推广' : '推广到群外', 'grpPromote', o.id, 'sm sec') : '') + (canPostPub(o.id) ? btn('改', 'openEdit', o.id, 'sm sec') : '');
  } else if (cl.length) {
    const un = unreadIn(o.id, null);
    const c0 = cl[0], s0 = cstat(c0.id), rep = s0.rec + s0.arr, wt = s0.signup, done = rep >= c0.qty && !wt;
    st = `<span>你接了 <b>${sum(cl.map(c => c.qty))}</b> 个名额 · <button class="lnk" data-a="goClaim" data-arg="${esc(c0.id)}">已报给企业 ${rep}/${c0.qty} 人 ›</button></span>${done ? '<span>人已报齐，等企业确认到岗</span>' : wt ? `<span>${wt} 人还没报给企业</span>` : ''}`;
    acts = btn('订单群' + (un ? ` · ${un} 条新` : ''), 'openChat', o.id, 'sm sec') + (done ? btn('看进度', 'goClaim', c0.id, 'sm') : btn('报给企业', 'openSendCards', o.id, 'sm'));
  } else {
    st = `<span>还剩 <b>${Math.max(0, left)}</b>/${o.qty} 个名额</span>`;
    const nFit = left > 0 && a ? Math.min(left, matchFor(a, o, null).length) : 0, on = a && pkWatching(o.id, a.id);
    acts = btn('问企业', 'openDm', o.id, 'sm sec') + (left > 0 ? btn(nFit ? `接这单 · 带 ${nFit} 人` : `接这单 · 剩 ${left} 个`, 'peekClaim', o.id, 'sm') : on ? btn('满了，有空位会通知你', 'noop', null, 'sm sec', 'disabled') : btn('满了，有空位提醒我', 'watchToggle', o.id, 'sm'));
  }
  return `<div class="cm gp ${isE ? 'me' : ''}" id="${id}">${avatar(o.entName)}<div class="cb">${isE ? '' : `<div class="cn">${esc(o.entName)} ${chip('企业', 'i')}</div>`}<div class="mc fpc">${postInner(o, { maskPhone: !isE && !cl.length })}<div class="gps">${st}</div>${cl.length ? undoStrip(cl[0].id) : ''}<div class="gpf">${acts}</div></div></div></div>`;
}
const gmJobish = t => { t = String(t || '').trim(); if (t.length < 25) return false; try { const r = parseJob(t); return r._n >= 3 && !!(r.qty || r.pay); } catch (e) { return false; } };
function grpMsgHTML(m) {
  const isE = sess.role === 'ent', mine = isE && E() && m.fromId === E().id, e = D.ents[m.entId] || {};
  if (m.recalled) return `<div class="sysm">${mine ? '你撤回了一条消息' : '企业撤回了一条消息'}</div>`;
  const jb = gmJobish(m.text), asks = Object.keys(m.asks || {}).length;
  let extra = '';
  if (mine) {
    if (jb) extra += `<div class="gmx"><button class="lnk" data-a="grpToPost" data-arg="${esc(m.id)}">转成招聘，让中介能报名${asks ? `（${asks} 家想报）` : ''} ›</button></div>`;
    if (m.createdAt + PK_UNDO > T()) extra += `<button class="rcl" data-a="grpRecall" data-arg="${esc(m.id)}">撤回</button>`;
  } else if (!isE && jb) {
    const a = A(), asked = a && (m.asks || {})[a.id];
    extra = `<div class="gmx">${asked ? '<span class="meta">已提醒企业，转成招聘后会通知你</span>' : `<button class="lnk" data-a="grpAskPost" data-arg="${esc(m.id)}">想报名？提醒企业转成招聘 ›</button>`}</div>`;
  }
  return `<div class="cm ${mine ? 'me' : ''}">${avatar(e.name || '')}<div class="cb">${mine ? '' : `<div class="cn">${esc(e.name || '')} ${chip('企业', 'i')}</div>`}<div class="bub">${esc(m.text)}</div>${extra}</div></div>`;
}
function grpItemHTML(it) {
  if (it.k === 'post') return grpPostHTML(it.o);
  if (it.k === 'msg') return grpMsgHTML(it.m);
  /* 订单里企业发的通知卡、改价卡、群消息：关于哪张订单，写在上面 */
  return `<div class="gtag">关于「${esc(it.o.title)}」</div>` + bubbles([it.m]).replace(/<div class="tm">[\s\S]*?<\/div>/, '');
}
function grpLiveBar(items) {
  const live = items.filter(i => i.k === 'post' && grpLive(i.o));
  if (!live.length) return '';
  const open = !!ui.gLive, need = sum(live.map(i => Math.max(0, orderLeft(i.o))));
  return `<div class="glive g2"><button class="glb" data-a="gLiveTog" aria-expanded="${open}"><b>招聘中 ${live.length} 条</b><span>还差 ${need} 人 ${open ? '▴' : '▾'}</span></button>${open ? `<div class="gll">${live.slice().reverse().map(i => `<button class="glr" data-a="grpJump" data-arg="${esc(i.o.id)}"><span class="t">${esc(i.o.title)}<small>${esc(i.o.area)} · 返 ${esc(feeTxt(i.o.fee))}</small></span><span class="n">${orderLeft(i.o) > 0 ? '剩 ' + orderLeft(i.o) : '满了'}</span></button>`).join('')}</div>` : ''}</div>`;
}
function grpPage(eid) {
  const e = D.ents[eid]; if (!e) return navbar('企业群') + empty('找不到这个群');
  const isE = sess.role === 'ent', items = grpItems(eid), mem = grpMembers(eid);
  const head = `<div class="nb stick"><button class="back" data-a="back">${ic('chevL', 22)}返回</button><div class="nt">${esc(isE ? '我的招聘群' : e.name + ' 的招聘群')}${isE ? ` <small class="meta">${mem.length} 家中介</small>` : ''}</div><span class="nbr">${isE ? `<button class="lnk" data-a="openGrpInvite">邀请</button>` : ''}</span></div>`;
  let out = '', last = 0;
  items.forEach(it => { if (it.t - last > 10 * 60e3) out += `<div class="tm">${tlabel(it.t)}</div>`; last = it.t; out += grpItemHTML(it); });
  const empt = items.length ? '' : isE
    ? `<div class="gempty"><b>你的群建好了</b><p>点下面的“+”选“发招聘”，贴一段招聘话术就能发出去，也可以直接在输入框里贴。把邀请码发给合作的中介，他们进群后能直接点“接这单”报名。</p>${btn('邀请中介进群', 'openGrpInvite', null, 'sm')}</div>`
    : `<div class="gempty"><b>企业还没发招聘</b><p>有新招聘时，你会在这里收到提醒。</p></div>`;
  return `${head}${isE ? verifyBanner(e) : ''}${grpLiveBar(items)}<div class="chat gfeed">${out}</div>${empt}`;
}
const grpTab = e => grpPage(e.id);
const grpBar = eid => {
  const a = A();
  if (a && eid && !isFull(a.id, eid)) return `<div class="cmp"><div class="hint" style="flex:1">你是看推广进来的，这里只显示企业推广的招聘。有邀请码就能看到全部。</div>${btn('输入邀请码', 'openGrpJoin', null, 'sm sec')}</div>`;
  return `<div class="cmp"><div class="hint" style="flex:1;text-align:center">群里只有企业能发言。看到合适的招聘，直接点“接这单”</div></div>`;
};
function grpComposer(e) {
  if (e.verify === 'rejected') return '';
  return `<div class="cmp mlt"><button class="plus" data-a="openGrpPlus" aria-label="更多">${ic('plus', 22)}</button><textarea class="in cta" id="f-gmsg" data-f="gmsg" rows="1" maxlength="${MSG_MAX}" placeholder="发群消息，或直接贴招聘话术" autocomplete="off" enterkeyhint="send">${esc(F('gmsg'))}</textarea>${btn('发送', 'grpSend', null, 'sm', 'style="flex:none"')}</div>`;
}

/* ---------- 中介：消息页顶上“今天要办的事”（原来的首页并进来了） ---------- */
function agentTop(a) {
  if (!a) return '';
  const L = typeof homeTodos === 'function' ? homeTodos(a) : todos(a), all = !!ui.seg.homeAll, shown = all ? L : L.slice(0, 3), M = agentMoney(a);
  const moneyB = M.paidM || M.wait || M.arr ? `<button class="money slim" data-a="openMoney"><span class="m1"><span>本月已收返费</span><b class="num">${money(M.paidM)}</b></span><span class="m2"><span><i>待收</i><b class="num">${money(M.wait)}</b></span><span><i>在岗</i><b class="num">${M.arr} 人</b></span></span></button>` : '';
  const todo = shown.length ? `${sech('今天要办的事', L.length + ' 件')}<div class="stack">${shown.map(x => `<button class="todo ${x.k}" data-a="${x.a}" data-arg="${esc(x.arg)}"><span class="ti">${ic(x.i, 20)}</span><span class="sp"><b>${esc(x.t)}</b><span class="s">${esc(x.s)}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>${L.length > 3 ? `<button class="lnk" data-a="gTodoAll">${all ? '收起' : '还有 ' + (L.length - 3) + ' 件，点开看'} ›</button>` : ''}` : '';
  return certBanner(a) + (typeof frozenBanner === 'function' ? frozenBanner(a) : '') + moneyB + todo;
}

/* ---------- 发招聘：贴的是招聘话术就问一句；推广开关 ---------- */
function looksLikePost(t) { t = String(t || '').trim(); if (t.length < 25) return false; try { return parseJob(t)._miss.length <= 1; } catch (e) { return false; } }
function pubOutBox(e) {
  const none = grpMembers(e.id).length === 0, left = Math.max(0, GRP_FREE_PROMO - promoUsed(e.id));
  const sub = none ? '你的群里还没有中介，不推广就没人看到。' : e.vip ? '群外的中介也能在“单子”和首页看到。' : `群外的中介也能在“单子”和首页看到。免费版每月 ${GRP_FREE_PROMO} 条，本月还剩 ${left} 条。`;
  return chk('pubOut', '同时推广到群外', sub, none);
}
async function grpSay(text) {
  const e = E(); if (!e) return;
  ui.form.gmsg = ''; ui.gBottom = true; render();
  await put('gmsgs', 'g' + uid(), { entId: e.id, role: 'ent', fromId: e.id, name: e.name, kind: 'text', text, createdAt: stamp() });
  grpMembers(e.id).forEach(aid => notify('agent', aid, `${e.name} 在群里发了消息`, text.slice(0, 60), `gmsg-${e.id}-${aid}`, false, { oid: 'g-' + e.id, chat: 'grp' }));
}
SHEETS.grpPlus = () => {
  const row = (i, t, sub, a, arg) => `<button class="li" data-a="${a}" data-arg="${esc(arg || '')}"><span class="oi sm">${ic(i, 20)}</span><span class="t"><b>${t}</b><span>${sub}</span></span>${ic('chevR', 18)}</button>`;
  return `<h2>发送</h2><div class="grp">${row('briefcase', '发招聘', '贴一段招聘话术，核对几项就能发出去', 'openNewPost')}${row('users', '邀请中介进群', '复制邀请码和邀请话术', 'openGrpInvite')}</div><div class="hint">发给整个群的话，直接写在输入框里发送就行。人选名片只能在私聊里发，群里所有中介都看得到。</div>`;
};
SHEETS.grpAsk = () => {
  const t = String(ui.gAsk || '').trim(), r = parseJob(t);
  const got = [r.title && '岗位 ' + r.title, r.area && '地区 ' + r.area, +r.qty > 0 && '人数 ' + r.qty, +r.pay > 0 && '工资 ' + r.pay, +r.fee > 0 && '返费 ' + r.fee].filter(Boolean);
  return `<h2>这像一条招聘，发成招聘吗？</h2><div class="hint">发成招聘后，群里的中介能直接点“接这单”报名，名额、返费、到岗、对账都能按这条算。只当消息发，就只是一段文字，中介不能直接报名（他们可以点一下提醒你转成招聘）。</div>
  <div class="card flat"><div class="meta">认出来的</div><div style="margin-top:4px">${got.map(esc).join(' · ')}</div>${r._miss.length ? `<div class="meta" style="margin-top:6px">还缺：${esc(r._miss.join('、'))}（发成招聘时再补）</div>` : ''}</div>
  <div class="btns">${btn('发成招聘', 'grpAsPost', null, 'block')}${btn('只当普通消息发', 'grpAsText', null, 'sec block')}</div>`;
};

/* ---------- 邀请、成员 ---------- */
SHEETS.grpInvite = () => {
  const e = E(); if (!e) return '';
  const mem = grpMembers(e.id), kicked = vals('gmem').filter(g => g.entId === e.id && g.kicked && D.agents[g.aid]), used = promoUsed(e.id);
  return `<h2>邀请中介进群</h2><div class="hint">把邀请码或下面那段话发给你合作的中介，他们在“消息”里点“加入企业群”输入就行。群里只有你能发言，中介互相看不到。</div>
  <div class="card flat" style="text-align:center"><div class="meta">邀请码</div><b class="num" style="font-size:30px;letter-spacing:5px">${esc(entCode(e))}</b></div>
  ${btn('复制邀请话术', 'grpCopyInvite', null, 'block')}
  ${sech('群成员', mem.length + ' 家')}
  ${mem.length ? `<div class="grp">${mem.map(aid => { const a = D.agents[aid], got = sum(vals('claims').filter(c => c.agentId === aid && c.entId === e.id && c.status === 'active').map(c => c.qty)); return `<div class="wk" style="flex-wrap:wrap">${avatar(a.name)}<div class="t"><b>${esc(a.name)} ${got ? chip('接单 ' + got + ' 人', 'g') : ''}</b><span>${a.cert === 'verified' ? '已认证' : '未认证'}</span></div><div class="ac">${got ? '<span class="meta">已接单，受保护</span>' : btn('移出', 'grpKick', aid, 'sm sec')}</div></div>`; }).join('')}</div>` : empty('群里还没有中介', '发出邀请码，或者把招聘“推广到群外”，接单的中介会自动进群')}
  ${kicked.length ? `${sech('已移出', kicked.length + ' 家')}<div class="grp">${kicked.map(g => `<div class="wk">${avatar(D.agents[g.aid].name)}<div class="t"><b>${esc(D.agents[g.aid].name)}</b><span>${ago(g.at)}移出</span></div><div class="ac">${btn('恢复', 'grpUnkick', g.aid, 'sm sec')}</div></div>`).join('')}</div>` : ''}
  <div class="alert">${ic('crown', 18)}<div><b>${e.vip ? 'VIP' : '免费版'}：1 个群${e.vip ? '' : `，每月推广 ${GRP_FREE_PROMO} 条（本月已用 ${used} 条）`}</b><br>想按品牌、城市分开建多个群、推广更多条，要升级 VIP。<div style="margin-top:8px">${btn('了解 VIP', 'grpVipInfo', null, 'sm')}</div></div></div>`;
};
SHEETS.grpJoin = () => `<h2>加入企业群</h2><div class="hint">向企业要邀请码，输入后就能在群里直接看招聘、点“接这单”。</div>
  ${fld('邀请码', 'jcode', { ph: '例如：HA2026', r: 0 })}
  ${ui.prod ? '' : `<div class="hint">测试站：恒安保安 HA2026 · 好味来连锁餐饮 HWL2026 · 东莞鑫达电子厂 XD2026 · 顺达仓储物流 SD2026</div>`}
  ${btn('加入', 'grpJoin', null, 'block')}`;
SHEETS.grpVip = () => `<h2>本月推广名额用完了</h2><div class="hint">免费版每月推广 ${GRP_FREE_PROMO} 条到群外。这条还可以发在你的群里，群里的中介能直接报名。升级 VIP 后可以推广更多条、多建几个群。</div>${btn('了解 VIP', 'grpVipInfo', null, 'block')}${btn('知道了', 'closeSheet', null, 'sec block')}`;

Object.assign(ACT, {
  openGrp: eid => {
    if (sess.role === 'ent') { ui.tab.ent = 'chats'; ui.nav.ent = [{ p: 'grp', id: eid }]; } else { ui.tab.agent = 'chats'; ui.nav.agent = [{ p: 'grp', id: eid }]; }
    ui.sheet = null; ui.form = {}; ui.gBottom = true; render();
  },
  gLiveTog: () => { ui.gLive = !ui.gLive; render(); },
  grpJump: oid => { ui.gLive = false; ui.gJump = oid; render(); },
  gTodoAll: () => { ui.seg.homeAll = !ui.seg.homeAll; render(); },
  openGrpPlus: () => openSheet('grpPlus', {}),
  openNewPost: () => { ui.sheet = null; ui.form = {}; ui.nav.ent.push({ p: 'newpost' }); render(); },
  grpSend: async () => {
    const e = E(); if (!e) return; const text = String(F('gmsg', '')).trim(); if (!text) return;
    if (bannedHit(text)) return toast('含有收费、押金类字样，平台不允许向求职者收费，这条没有发出');
    if (looksLikePost(text)) { ui.gAsk = text; return openSheet('grpAsk', {}); }   /* 打开弹层会清空 ui.form，先把话记下来 */
    await grpSay(text);
  },
  grpRecall: async id => {
    const m = (D.gmsgs || {})[id], e = E(); if (!m || !e || m.entId !== e.id) return;
    if (T() - m.createdAt > PK_UNDO) { render(); return toast('已经超过 3 分钟，不能撤回了'); }
    await patch('gmsgs', id, { recalled: true, recalledAt: T() }); toast('已撤回');
  },
  grpAskPost: async id => {
    const m = (D.gmsgs || {})[id], a = A(); if (!m || !a || m.conv || m.recalled) return;
    await patch('gmsgs', id, { asks: Object.assign({}, m.asks || {}, { [a.id]: T() }) });
    notify('ent', m.entId, `${a.name} 想报你群里这条`, `「${String(m.text).replace(/\s+/g, ' ').slice(0, 30)}…」还没设置返费和名额，转成招聘后他才能报名。`, `gask-${id}`, false, { oid: 'g-' + m.entId, chat: 'grp' });
    toast('已提醒企业，转成招聘后会通知你');
  },
  grpToPost: id => { const m = (D.gmsgs || {})[id], e = E(); if (!m || !e || m.entId !== e.id) return; ui.gConv = { id, text: m.text }; ui.gAsk = m.text; ACT.grpAsPost(); },
  grpAsText: async () => { const t = String(ui.gAsk || '').trim(); ui.gAsk = ''; closeSheet(); if (t) await grpSay(t); },
  grpAsPost: () => { const t = String(ui.gAsk || '').trim(); ui.gAsk = ''; ui.sheet = null; ui.form = { ptext: t }; ui.nav.ent.push({ p: 'newpost' }); render(); ACT.parseGo(); },
  openGrpInvite: () => openSheet('grpInvite', {}),
  grpCopyInvite: () => { const e = E(); if (!e) return; const url = String(location.href || '').split('#')[0]; copyText(`邀请你加入「${e.name}」的招聘群：打开 ${url} ，进入“消息”，点“加入企业群”，输入邀请码 ${entCode(e)}。进群后能直接看到我们的招聘，点“接这单”就能报名。`, '已复制，发给合作的中介吧'); },
  grpKick: async aid => {
    const e = E(); if (!e || !D.agents[aid]) return;
    if (vals('claims').some(c => c.agentId === aid && c.entId === e.id && c.status === 'active')) return toast('他在你的群里接了单，受保护，不能直接移出');
    const g0 = (D.gmem || {})[gmId(e.id, aid)]; await put('gmem', gmId(e.id, aid), { entId: e.id, aid, at: T(), by: 'kick', kicked: true, was: (g0 && g0.by !== 'kick' && g0.by !== 'restore' ? g0.by : (g0 && g0.was)) || 'promo' });
    toast('已移出，他看不到你的群了。还可以恢复');
  },
  grpUnkick: async aid => { const e = E(); if (!e) return; const g0 = (D.gmem || {})[gmId(e.id, aid)]; await put('gmem', gmId(e.id, aid), { entId: e.id, aid, at: T(), by: (g0 && g0.was) || 'invite' }); toast('已恢复'); },
  grpPromote: async oid => {
    const o = D.orders[oid], e = E(); if (!o || !e || o.entId !== e.id) return;
    if (o.pub) { await patch('orders', oid, { pub: false }); return toast('已取消推广：群外的中介看不到了，已接单的不受影响'); }
    if (!e.vip && promoUsed(e.id) >= GRP_FREE_PROMO) return openSheet('grpVip', {});
    await patch('orders', oid, { pub: true, pubAt: T() });
    broadcastNewOrder(D.orders[oid]);
    toast('已推广：群外的中介能在“单子”和首页看到，接单时会自动进群');
  },
  grpVipInfo: () => { closeSheet(); toast('演示站不收费。正式版 VIP 可以多建群、多推广', 4500); },
  openGrpJoin: () => { ui.form = {}; openSheet('grpJoin', {}); },
  grpJoin: async () => {
    const a = A(); if (!a) return; const code = String(F('jcode', '')).replace(/\s+/g, '').toUpperCase();
    if (!code) return toast('先输入邀请码');
    const e = vals('ents').find(x => entCode(x) === code && x.verify === 'verified');
    if (!e) return toast('邀请码不对，请向企业确认');
    const g = D.gmem[gmId(e.id, a.id)];
    if (g && g.kicked) return toast('这家企业不再接受你进群，请联系企业');
    if (!isFull(a.id, e.id)) await put('gmem', gmId(e.id, a.id), { entId: e.id, aid: a.id, at: T(), by: 'invite' });
    closeSheet(); toast(`已加入「${e.name}」的招聘群`); ACT.openGrp(e.id);
  }
});
/* =====================================================================
   二十一、中介找单：点一下就进群，在群里再接单（第七版第 2 轮）
   - “单子”里每张卡显示招聘原文的开头，点卡片或“进群看看”就进这家企业的群，并定位到这一条；不用先“接这单”才能看详情
   - 进群不占名额、不付出什么：企业能在群成员里看到你，也能移出
   - 通过推广进群的（点单子进来、接了推广的单），只能看到企业推广的招聘；邀请码进群的才能看到“仅群内”的
   ===================================================================== */
function grpExcerpt(o) {
  const t = String(postOf(o) || '').replace(PHONE_RE, '（接单后可见）').split(/\n+/).map(x => x.trim()).filter(Boolean).slice(0, 3).join(' ');
  return t.length > 80 ? t.slice(0, 80) + '…' : t;
}
(function () {
  const pc = poolCard;
  poolCard = function (o, a) {
    let h = pc.apply(this, arguments);
    if (!a || sess.role !== 'agent') return h;
    const mine = pkMine(o.id, a.id), ex = grpExcerpt(o);
    h = h.replace(/<div class="btns">[\s\S]*<\/div><\/div>\s*$/, `<div class="btns">${mine ? btn('看我接的单', 'goClaim', mine.id, 'sec', 'style="flex:1"') : ''}${btn(mine ? '进群' : '进群看看', 'enterGrp', o.id, '', 'style="flex:2"')}</div></div>`);
    if (ex) h = h.replace('<button class="coline"', `<button class="pcx" data-a="enterGrp" data-arg="${esc(o.id)}"><span>${esc(ex)}</span><i>看全文 ›</i></button><button class="coline"`);
    return h;
  };
  const pkOpenPeek = pkOpen;      /* 旧的“单张订单预览页”，列表入口不再用，保留给回归测试和旧链接 */
  window.pkOpenPeek = pkOpenPeek;
  pkOpen = function (oid) { return ACT.enterGrp(oid); };      /* 所有“点开一张订单”的入口（推荐、搜索、刷卡、通知）都改成进群 */
})();
Object.assign(ACT, {
  enterGrp: async oid => {
    const o = D.orders[oid], a = A(); if (!o || !a || !D.ents[o.entId]) return;
    const g = (D.gmem || {})[gmId(o.entId, a.id)];
    if (g && g.kicked) return toast('这家企业暂时不接受你进群，请联系企业');
    if (!visibleOrder(o, a) && !pkMine(oid, a.id)) return toast('这条招聘已经不对外了');
    try { pkLook(oid); } catch (e) { }
    if (!isMember(a.id, o.entId)) await put('gmem', gmId(o.entId, a.id), { entId: o.entId, aid: a.id, at: T(), by: 'promo' });
    const n = nav(), t = n[n.length - 1];
    ui.sheet = null; ui.form = {};
    ui.nav.agent = (t && t.p === 'grp' && t.id === o.entId) ? n : n.concat([{ p: 'grp', id: o.entId }]);
    ui.gJump = oid; render();
  }
});

(function () {
  const oc0 = ACT.openChat; ACT.openChat = function (oid) { return String(oid).indexOf('g-') === 0 ? ACT.openGrp(String(oid).slice(2)) : oc0.apply(this, arguments); };
  const cj0 = ACT.cvJump; if (cj0) ACT.cvJump = function (id) { const m = grpPseudo[id] || (D.gmsgs || {})[id]; if (m && m.entId && !D.msgs[id]) { if (ui.sheet) closeSheet(); return ACT.openGrp(m.entId); } return cj0.apply(this, arguments); };
  const on0 = ACT.openNote;
  ACT.openNote = function (a) { const p = String(a).split('|'); if (p[0].indexOf('g-') === 0) return ACT.openGrp(p[0].slice(2)); return on0.apply(this, arguments); };
  /* 群页：打开时拉到最底（最新的招聘和消息），发完招聘滚到那张新卡；在底部时新消息来了继续贴着底 */
  const grpCtx = () => {
    const n = nav(), t = n[n.length - 1];
    if (sess.role === 'ent' && E() && t && t.p === 'grp') return { eid: E().id };
    if (sess.role === 'agent' && A() && t && t.p === 'grp') return { eid: t.id };
    return null;
  };
  const r0 = render;
  render = function () {
    const sc = document.querySelector('.scr'), wasB = sc ? sc.scrollHeight - sc.scrollTop - sc.clientHeight < 140 : false, k0 = grpCtx() ? ui.gKey : null;
    r0.apply(this, arguments);
    const g = grpCtx(); if (!g) { ui.gKey = null; return; }
    const s2 = document.querySelector('.scr'); if (!s2) return;
    const key = g.eid + '|' + sess.role;
    if (ui.gJump) {   /* 刚发的那张卡可能比页面晚一步写进来：找不到就留着，下次刷新再找，最多等几次 */
      if (ui.gJumpSeen !== ui.gJump) { ui.gJumpSeen = ui.gJump; ui.gJumpN = 0; }
      const el = document.getElementById('gp-' + ui.gJump);
      if (el) { ui.gJump = null; ui.gJumpSeen = null; el.scrollIntoView({ block: 'start' }); ui.gBottom = false; ui.gKey = key; if (sess.role === 'agent') markGrpRead(g.eid); return; }
      if (++ui.gJumpN > 8) { ui.gJump = null; ui.gJumpSeen = null; }
    }
    if (ui.gBottom || key !== k0 || wasB) s2.scrollTop = s2.scrollHeight;
    ui.gBottom = false; ui.gKey = key;
    if (sess.role === 'agent') markGrpRead(g.eid);
  };
  document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && ev.target && ev.target.id === 'f-gmsg') { ev.preventDefault(); ACT.grpSend(); } });
})();
