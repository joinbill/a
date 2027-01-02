/* =====================================================================
   第十六批（12-11）：对话里的消息整理
   - 所有消息都能“只删我这边”，包括订单卡、通知单、必看卡、改价记录
     （只有“还等我回复 / 还没点收到”的那几类要先处理再删）。删掉的在“找回”里随时恢复。
   - 删除对话、找回隐藏的会话、免打扰、标为未读、收藏、引用回复、置顶消息、聊天内搜索、消息页搜索。
   - 这些偏好存在服务器上（meta/cv-角色-id），换设备也在；置顶消息存在 meta/pin-订单-会话，双方都看得到。
   ===================================================================== */
IC.bellOff = 'M6 16v-5a6 6 0 0 1 9.2-5M18 11v5l2 2H4M10 20a2 2 0 0 0 4 0M3 3l18 18';
IC.pushpin = 'M9 4h6l-1 6 3 3v2H7v-2l3-3zM12 15v6';

/* ---------- 打开 / 关闭弹层时，输入框里没发出去的字保留着 ---------- */
openSheet = function (k, p) {
  p = p || {}; const d = ui.form && ui.form.cmsg;
  ui.sheet = Object.assign({ k }, p); ui.form = Object.assign({}, p.form || {});
  if (d && ui.form.cmsg == null) ui.form.cmsg = d;
  render();
};
closeSheet = function () {
  const d = ui.form && ui.form.cmsg;
  ui.sheet = null; ui.form = {}; if (d) ui.form.cmsg = d;
  render();
};

/* ---------- 一、哪些消息能删 ---------- */
/* 还等我处理的卡片：先处理（回复 / 点收到）再删，不然待办会找不到 */
function msgPending(m) {
  if (!m || m.kind !== 'card' || !m.card || m.recalled || sess.role !== 'agent') return false;
  const a = A(), o = D.orders[m.oid]; if (!a || !orderLive(o) || isMine(m)) return false;
  const c = m.card;
  if (c.t === 'gask') return (c.to || []).includes(a.id) && !askState(m, a.id);
  if (c.t === 'ask') { const r = D.priceReqs[(c.reqs || [])[0]]; return !!r && r.agentId === a.id && r.status === 'pending'; }
  if (c.t === 'notice') return c.must ? mustUnread(m, a.id) : !D.replies[ackId(m.id, a.id)];
  return false;
}
const msgDelSet = () => cvPrefs().del || {};
const msgDeletable = m => !!m && m.kind !== 'sys' && !m.recalled && !msgPending(m);
const mkey = m => cvKey({ oid: m.oid, aid: m.ch === 'dm' ? m.aid : null });
const mSnip = (m, n) => String(m.kind === 'card' ? '[' + ((m.card || {}).title || '卡片') + ']' : m.img ? '[图片]' : (m.text || '')).replace(/\s+/g, ' ').slice(0, n || 40);

/* ---------- 二、气泡：引用块、定位用的 data-mid、长按菜单 ---------- */
const qHTML = q => {
  const o = D.msgs[q.id], gone = o && o.recalled;
  return `<button type="button" class="qt" data-a="jumpMsg" data-arg="${esc(q.id)}"><b>${esc(q.name || '')}</b>${esc(gone ? '原消息已撤回' : q.text || '')}</button>`;
};
(function () {
  const b0 = bubbles;
  bubbles = function (list, first) {
    const P = cvPrefs(), del = P.del || {}, ctx = chatCtx(), clr = ctx ? ((P.clr || {})[cvKey(ctx)] || 0) : 0, sel = ui.msgSel;
    const keep = m => !(m && ((m.id && del[m.id]) || (clr && m.createdAt <= clr)));
    const L2 = list.filter(keep), F2 = first && keep(first) ? first : null;
    const h = b0.call(this, L2, F2);
    const all = F2 ? [F2].concat(L2) : L2, vis = all.filter(m => m.kind !== 'sys' && !m.recalled);
    const parts = h.split('<div class="cm ');
    for (let i = 1; i < parts.length; i++) {
      const m = vis[i - 1]; if (!m || !m.id) continue;
      let p = parts[i];
      if (m.q) p = p.replace(/<div class="lpw"[^>]*>/, t => t + qHTML(m.q));
      const mid = ` data-mid="${esc(m.id)}"`;
      if (sel) {
        parts[i] = msgDeletable(m)
          ? `<div${mid} data-a="msgPick" data-arg="${esc(m.id)}" class="cm selm ${sel.ids[m.id] ? 'on' : ''} ` + p
          : `<div${mid} class="cm selm nosel ` + p;
      } else {
        if (!isMine(m)) p = p.replace('<div class="lpw" >', `<div class="lpw" data-lp="msgMenu" data-lpa="${esc(m.id)}">`);
        parts[i] = `<div${mid} class="cm ` + p;
      }
    }
    return parts.join('');
  };

  /* 长按一条消息：引用、复制、收藏、置顶、多选、删除 */
  const mm0 = SHEETS.msgMenu;
  SHEETS.msgMenu = s => {
    const h = mm0(s), m = D.msgs[s.id]; if (!m || m.recalled) return h;
    const oid = m.oid, aid = m.ch === 'dm' ? m.aid : null;
    const can = aid ? canPostDm(oid, aid) : canPostPub(oid);
    const fav = !!(cvPrefs().fav || {})[m.id], pinned = (pinDoc(oid, aid) || {}).mid === m.id;
    const row = (t, a, bad) => `<button class="li" data-a="${a}" data-arg="${esc(m.id)}"><span class="t"><b${bad ? ' style="color:var(--bad-ink)"' : ''}>${t}</b></span></button>`;
    const rows = [];
    if (can) rows.push(row('引用回复', 'msgQuote'));
    if (m.text) rows.push(row('复制', 'msgCopy'));
    rows.push(row(fav ? '取消收藏' : '收藏', 'msgFav'));
    if (can) rows.push(row(pinned ? '取消置顶' : (aid ? '置顶这条消息' : '置顶（这个订单群里的中介能看到）'), 'msgPin'));
    rows.push(row('多选', 'msgSelStart'));
    const dl = msgDeletable(m);
    if (dl) rows.push(row('删除（只删我这边）', 'msgDelMine', true));
    const note = dl ? '<div class="hint">删除只是你这边看不到了，对方那边还在，平台仍留存记录；删错了可以在消息页“找回 / 收藏”里恢复。</div>'
      : '<div class="hint">这条还等你处理（回复，或点“收到”），处理完才能删除。</div>';
    const ex = `<div class="grp">${rows.join('')}</div>${note}`;
    const cut = h.indexOf('</span></div></div>');
    return cut < 0 ? h.replace(/(<button[^>]*data-a="closeSheet"[^>]*>关闭<\/button>)/, ex + '$1') : h.slice(0, cut + 19) + ex + h.slice(cut + 19);
  };

  /* 输入框上面的“引用”条；多选时底部换成操作栏 */
  const selBar = () => { const n = Object.keys((ui.msgSel || {}).ids || {}).length; return `<div class="selbar"><button class="btn sec sm" data-a="msgSelDone">取消</button><span class="n">已选 <b>${n}</b> 条</span><button class="btn bad sm" data-a="msgDelSel" ${n ? '' : 'disabled'}>删除（只删我这边）</button></div>`; };
  const qbar = (oid, aid) => {
    const q = ui.quote; if (!q || q.oid !== oid || (q.aid || null) !== (aid || null)) return '';
    return `<div class="qbar"><span class="sp"><b>回复 ${esc(q.name)}</b><span>${esc(q.text)}</span></span><button class="x" data-a="quoteOff" aria-label="不引用了">×</button></div>`;
  };
  const dc0 = dmComposer, cc0 = chatComposer;
  dmComposer = function (oid, aid) { return ui.msgSel ? selBar() : qbar(oid, aid) + dc0.apply(this, arguments); };
  chatComposer = function (oid) { return ui.msgSel ? selBar() : qbar(oid, null) + cc0.apply(this, arguments); };

  /* 发出去的消息带上引用 */
  const pm0 = postMsg;
  postMsg = async function (oid, text, card, aid, quiet, img) {
    const q = ui.pendingQ;
    if (!q || card || img || q.oid !== oid || (q.aid || null) !== (aid || null)) return pm0.apply(this, arguments);
    q.used = true;
    const doc = { oid, ch: aid ? 'dm' : 'pub', kind: 'text', role: sess.role, fromId: myId(), name: myName(), text: text || '', createdAt: stamp(), q: { id: q.id, name: q.name, text: q.text } };
    if (aid) doc.aid = aid;
    const id = 'm' + uid();
    await put('msgs', id, doc);
    if (!quiet) ping(oid, aid, `${myName()}：${text}`.slice(0, 80));
    return id;
  };
  const cs0 = ACT.chatSend;
  ACT.chatSend = async function () {
    const q = ui.quote;
    if (!q) return cs0.apply(this, arguments);
    ui.pendingQ = q; ui.quote = null;
    try { await cs0.apply(this, arguments); } finally { if (!q.used) ui.quote = q; ui.pendingQ = null; }   // 没发出去（字是空的 / 被拦了），引用留着
  };
  /* 离开聊天就不再引用 */
  const tab0 = ACT.tab, back0 = ACT.back;
  ACT.tab = function () { ui.quote = null; return tab0.apply(this, arguments); };
  ACT.back = function () { ui.quote = null; return back0.apply(this, arguments); };
})();

/* ---------- 三、置顶消息 ---------- */
const pinId = (oid, aid) => 'pin-' + oid + '-' + (aid || 'pub');
const pinDoc = (oid, aid) => { const p = D.meta[pinId(oid, aid)]; if (!p) return null; const m = D.msgs[p.mid]; return m && m.recalled ? null : p; };
const canPin = (oid, aid) => aid ? canPostDm(oid, aid) : canPostPub(oid);
function pinBar(oid, aid) {
  const p = pinDoc(oid, aid); if (!p) return '';
  const seen = (cvPrefs().pinSeen || {})[cvKey({ oid, aid })] || 0, mineP = p.role === sess.role && p.by === myId(), isNew = p.at > seen && !mineP;
  return `<button class="pinbar ${isNew ? 'new' : ''}" data-a="openPin" data-arg="${esc(oid + '|' + (aid || ''))}">${ic('pushpin', 16)}<span class="sp"><b>${p.role === 'ent' ? '企业' : esc(p.name || '')} 置顶${isNew ? ' · 新' : ''}</b><span>${esc(p.text)}</span></span>${ic('chevR', 16)}</button>`;
}
/* 聊天页顶部：加“搜索”按钮，并把置顶条放进吸顶的标题里 */
function chatHead(h, oid, aid) {
  const m = h.match(/^<div class="nb stick">([\s\S]*?<\/span>)<\/div>\n/); if (!m) return h;
  const inner = m[1].replace('<span class="nbr">', '<span class="nbr"><button class="lnk sch" data-a="chatFind" aria-label="搜索聊天">' + ic('search', 18) + '</button>');
  return `<div class="nbw"><div class="nb">${inner}</div>${tabsHTML(oid, aid ? 'dm' : 'pub', aid)}${pinBar(oid, aid)}</div>\n` + h.slice(m[0].length);
}
(function () {
  const cp1 = chatPage, dp1 = dmPage;
  chatPage = function (oid) { return chatHead(cp1.apply(this, arguments), oid, null); };
  dmPage = function (oid, aid) { return chatHead(dp1.apply(this, arguments), oid, aid); };
})();
SHEETS.pinView = s => {
  const p = pinDoc(s.oid, s.aid || null);
  if (!p) return '<h2>这条置顶已经取消了</h2>' + btn('关闭', 'closeSheet', null, 'sec block');
  const m = D.msgs[p.mid];
  return `<h2>置顶消息</h2><div class="hint">${p.role === 'ent' ? '企业' : esc(p.name || '')} 置顶于 ${tlabel(p.at)}</div>
  <div class="grp"><div class="li" style="display:block"><div style="white-space:pre-line;overflow-wrap:anywhere">${esc(p.text)}</div></div></div>
  ${m && !m.recalled ? btn('跳到原消息', 'jumpMsg', p.mid, 'sec block') : ''}${canPin(s.oid, s.aid || null) ? btn('取消置顶', 'pinOff', s.oid + '|' + (s.aid || ''), 'bad block') : ''}${btn('关闭', 'closeSheet', null, 'sec block')}`;
};

/* ---------- 四、定位到某条消息 ---------- */
function doJump(id) {
  let el = null; try { el = document.querySelector('[data-mid="' + String(id).replace(/"/g, '') + '"]'); } catch (e) { }
  if (!el) return toast('这条消息在这里看不到了');
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.classList.add('flash'); setTimeout(() => { try { el.classList.remove('flash'); } catch (e) { } }, 1700);
}
(function () {
  const r0 = render;
  render = function () { r0.apply(this, arguments); if (ui.jump) { const id = ui.jump; ui.jump = null; setTimeout(() => doJump(id), 80); } };
})();

/* ---------- 五、会话的名字、怎么打开 ---------- */
const cvTitleOf = k => { const [oid, aid] = String(k).split('|'), o = D.orders[oid] || {}; if (oid.indexOf('g-') === 0) return ((D.ents[oid.slice(2)] || {}).name || '企业') + ' 的招聘群'; if (oid.indexOf('d-') === 0) return sess.role === 'ent' ? (D.agents[aid] || {}).name || '中介' : (D.ents[oid.slice(2)] || {}).name || '企业'; return aid ? (sess.role === 'ent' ? (D.agents[aid] || {}).name || '中介' : o.entName || '企业') : (o.title || '订单') + ' · 订单群'; };
const cvSubOf = k => { const [oid, aid] = String(k).split('|'), o = D.orders[oid] || {}; if (oid.indexOf('g-') === 0) return '企业群 · 招聘和群消息'; if (oid.indexOf('d-') === 0) return '私聊'; return aid ? (o.title || '') : (o.entName || '') + ' 的群消息'; };
const cvOpenOf = k => { const [oid, aid] = String(k).split('|'); if (oid.indexOf('g-') === 0) return { a: 'openGrp', arg: oid.slice(2) }; if (oid.indexOf('d-') === 0) return { a: 'openDm', arg: sess.role === 'ent' ? oid + '|' + aid : oid }; return aid ? { a: 'openDm', arg: sess.role === 'ent' ? oid + '|' + aid : oid } : { a: 'openChat', arg: oid }; };
const seenMsg = (m, P) => { P = P || cvPrefs(); return !((P.del || {})[m.id] || (((P.clr || {})[mkey(m)] || 0) >= m.createdAt)); };

/* 搜索时用的文字：名字、内容、卡片标题和各行；别人的手机号等不参与搜索 */
const SKIP_KEY = /phone|mobile|tel|idno|idcard|certno|wx|wechat/i;
function flatText(v, own, out) {
  if (v == null) return;
  if (typeof v === 'string') { out.push(v); return; }
  if (Array.isArray(v)) { v.forEach(x => flatText(x, own, out)); return; }
  if (typeof v === 'object') Object.keys(v).forEach(k => { if (SKIP_KEY.test(k) && !own) return; flatText(v[k], own, out); });
}
const searchText = m => { const out = [m.name || '', m.text || '']; if (m.card) flatText(m.card, isMine(m), out); return out.join(' ').toLowerCase(); };
const hitRow = (m, act) => `<button class="li" data-a="${act}" data-arg="${esc(m.id)}"><span class="t"><b>${esc(m.name || '')} · ${esc(cvTitleOf(mkey(m)))}</b><span class="ell">${esc(mSnip(m, 60))}</span></span><small class="meta">${tlabel(m.createdAt)}</small></button>`;

/* 消息页的搜索结果：会话名字对得上的 + 消息内容对得上的（隐藏的会话也找得到） */
function cvSearchHTML(q) {
  const ql = q.toLowerCase(), P = cvPrefs(), cs = [], ms = [];
  convsRaw().forEach(c => {
    const k = cvKey(c);
    if ((cvTitleOf(k) + ' ' + cvSubOf(k) + ' ' + rmTextOf(k)).toLowerCase().includes(ql)) cs.push(`<button class="li" data-a="cvGo" data-arg="${esc(k)}">${avatar(cvTitleOf(k))}<span class="t"><b>${esc(cvTitleOf(k))}</b><span class="ell">${esc(cvSubOf(k))}</span></span>${ic('chevR', 16)}</button>`);
    convMsgs(c.oid, c.aid).forEach(m => { if (m.kind !== 'sys' && !m.recalled && seenMsg(m, P) && searchText(m).includes(ql)) ms.push(m); });
  });
  ms.sort((a, b) => b.createdAt - a.createdAt);
  if (!cs.length && !ms.length) return empty('没找到', '换个词试试：人名、订单名、消息里的字');
  return (cs.length ? `${sech('会话', cs.length + ' 个')}<div class="grp">${cs.slice(0, 10).join('')}</div>` : '')
    + (ms.length ? `${sech('消息', ms.length + ' 条')}<div class="grp">${ms.slice(0, 30).map(m => hitRow(m, 'cvJump')).join('')}</div>${ms.length > 30 ? '<div class="hint" style="text-align:center">只显示最近 30 条，换个词可以更准</div>' : ''}` : '');
}
/* 聊天里的搜索 */
SHEETS.chatFind = s => {
  const q = String(F('cfq', '') || '').trim().toLowerCase(), P = cvPrefs();
  const ms = q ? convMsgs(s.oid, s.aid || null).filter(m => m.kind !== 'sys' && !m.recalled && seenMsg(m, P) && searchText(m).includes(q)).sort((a, b) => b.createdAt - a.createdAt) : [];
  return `<h2>搜索这个聊天</h2>${searchBox('cfq', '人名、订单、消息里的字')}
  ${!q ? '<div class="hint">只搜索这个聊天里你看得到的内容。点一条结果，就跳到那条消息。</div>' : ms.length ? `<div class="grp">${ms.slice(0, 30).map(m => hitRow(m, 'jumpMsg')).join('')}</div>${ms.length > 30 ? '<div class="hint" style="text-align:center">只显示最近 30 条，换个词可以更准</div>' : ''}` : empty('没找到', '换个词试试')}`;
};

/* ---------- 六、会话“更多” / 删除对话 / 找回 ---------- */
SHEETS.cvMore = s => {
  const k = s.ck, P = cvPrefs(), c = convs().find(x => cvKey(x) === k) || {};
  const pinned = !!(P.pin || {})[k], muted = !!(P.mute || {})[k], unread = (c.un > 0) || (c.unm > 0) || !!(P.mu || {})[k];
  const row = (t, a, sub, bad) => `<button class="li" data-a="${a}" data-arg="${esc(k)}"><span class="t"><b${bad ? ' style="color:var(--bad-ink)"' : ''}>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span></button>`;
  return `<h2>${esc(cvTitleOf(k))}</h2><div class="hint">${esc(cvSubOf(k))}</div>
  <div class="grp">${row(pinned ? '取消置顶' : '置顶', 'cvPinX')}${row(unread ? '标为已读' : '标为未读', 'cvMark')}${row(muted ? '关闭免打扰' : '消息免打扰', 'cvMute', muted ? '' : '新消息只显示灰色数字，不计入底部红点')}${row('隐藏', 'cvHideX', '先收起来，对方来新消息会自己回来')}${row('删除对话', 'cvDelAsk', '这段聊天在我这边清空，对方不受影响', true)}</div>
  ${btn('关闭', 'closeSheet', null, 'sec block')}`;
};
LP.cvMore = k => { if (!ui.cvSel) openSheet('cvMore', { ck: k }); };
const delNote = '<div class="alert i">' + ic('info', 18) + '<div>只是在你这边清空，对方那边不受影响，平台仍留存记录。以后对方有新消息，只会显示新的。<br>删错了也不怕：消息页点“找回 / 收藏”→“已删除”，随时能恢复。</div></div>';
SHEETS.cvDelAsk = s => `<h2>删除这个对话？</h2>${delNote}<div class="grp"><div class="li"><span class="t"><b>${esc(cvTitleOf(s.ck))}</b><span>${esc(cvSubOf(s.ck))}</span></span></div></div><div class="btns">${btn('取消', 'closeSheet', null, 'sec')}${btn('删除', 'cvDelGo', s.ck, 'bad')}</div>`;
SHEETS.cvDelAskMany = s => `<h2>删除选中的 ${s.ks.length} 个对话？</h2>${delNote}<div class="btns">${btn('取消', 'closeSheet', null, 'sec')}${btn('删除', 'cvDelManyGo', null, 'bad')}</div>`;

SHEETS.cvBox = () => {
  const tab = ui.cvTab || 'fav', P = cvPrefs(), del = P.del || {}, clr = P.clr || {}, hide = P.hide || {}, fav = P.fav || {}, raws = convsRaw();
  const favL = Object.keys(fav).map(id => D.msgs[id]).filter(Boolean).sort((a, b) => fav[b.id] - fav[a.id]);
  const hidL = raws.filter(c => { const k = cvKey(c), f = cvInfo(c, P), h = hide[k]; return h && !(f.had && !f.last) && (!f.last || f.last.createdAt <= h); });
  const clrL = raws.filter(c => clr[cvKey(c)]);
  const delL = Object.keys(del).map(id => D.msgs[id] || gmAsMsg(id)).filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);
  const tabs = [['fav', '收藏', favL.length], ['hid', '已隐藏', hidL.length], ['del', '已删除', clrL.length + delL.length]];
  const seg = `<div class="segc">${tabs.map(t => `<button class="${tab === t[0] ? 'on' : ''}" data-a="cvTab" data-arg="${t[0]}">${t[1]}${t[2] ? ' ' + t[2] : ''}</button>`).join('')}</div>`;
  const wk = (t, s, acts) => `<div class="wk"><div class="t"><b class="ell">${t}</b><span class="ell">${s}</span></div><div class="ac">${acts}</div></div>`;
  let body = '';
  if (tab === 'fav') body = favL.length ? `<div class="grp">${favL.map(m => wk(esc(m.name || '') + ' · ' + esc(cvTitleOf(mkey(m))), esc(mSnip(m, 50)), btn('查看', 'cvJump', m.id, 'sec sm') + btn('取消', 'favOff', m.id, 'sec sm'))).join('')}</div>` : empty('还没有收藏', '长按一条消息，点“收藏”，地址、要求这类要反复看的就不会丢');
  else if (tab === 'hid') body = hidL.length ? `<div class="grp">${hidL.map(c => wk(esc(cvTitleOf(cvKey(c))), esc(cvSubOf(cvKey(c))), btn('恢复', 'cvUnhide', cvKey(c), 'sec sm'))).join('')}</div><div class="hint">隐藏的会话，对方来新消息会自己回到列表里。</div>` : empty('没有隐藏的会话', '在消息页左滑一行，点“隐藏”');
  else {
    body = (clrL.length ? `${sech('删除的对话', clrL.length + ' 个')}<div class="grp">${clrL.map(c => wk(esc(cvTitleOf(cvKey(c))), '删于 ' + tlabel(clr[cvKey(c)]), btn('恢复', 'cvUnclr', cvKey(c), 'sec sm'))).join('')}</div>` : '')
      + (delL.length ? `${sech('删除的消息', delL.length + ' 条')}<div class="grp">${delL.slice(0, 60).map(m => wk(esc(m.name || '') + ' · ' + esc(cvTitleOf(mkey(m))), esc(mSnip(m, 50)), btn('恢复', 'msgUndel', m.id, 'sec sm'))).join('')}</div>${delL.length > 60 ? '<div class="hint" style="text-align:center">只显示最近 60 条</div>' : ''}` : '');
    if (!body) body = empty('没有删除过的内容', '删掉的消息和对话会先放在这里，随时能恢复');
  }
  return `<h2>找回 / 收藏</h2><div class="hint">这里只有你自己看得到。删除、隐藏都只发生在你这边，内容还留在云端，需要时随时找回（保存期限以平台规则为准）。</div>${seg}${body}${btn('关闭', 'closeSheet', null, 'sec block')}`;
};

/* ---------- 七、动作 ---------- */
Object.assign(ACT, {
  /* 对话里的消息 */
  msgDelMine: async id => { const m = D.msgs[id]; if (!msgDeletable(m)) return toast('这条还等你处理，处理完才能删'); const del = Object.assign({}, msgDelSet()); del[id] = 1; if (ui.sheet) closeSheet(); await cvSave({ del }); toast('已删除（只在你这边），可在“找回”里恢复'); },
  msgCopy: async id => { const m = D.msgs[id]; if (!m || !m.text) return; if (ui.sheet) closeSheet(); try { await navigator.clipboard.writeText(m.text); toast('已复制'); } catch (e) { toast('复制失败，请手动选中文字复制'); } },
  msgSelStart: id => { ui.msgSel = { ids: {} }; if (id && msgDeletable(D.msgs[id])) ui.msgSel.ids[id] = 1; if (ui.sheet) closeSheet(); else render(); },
  msgSelDone: () => { ui.msgSel = null; render(); },
  msgPick: id => { if (!ui.msgSel || !msgDeletable(D.msgs[id])) return; if (ui.msgSel.ids[id]) delete ui.msgSel.ids[id]; else ui.msgSel.ids[id] = 1; render(); },
  msgDelSel: async () => {
    const ids = Object.keys((ui.msgSel || {}).ids || {}).filter(id => msgDeletable(D.msgs[id])); if (!ids.length) return;
    const del = Object.assign({}, msgDelSet()); ids.forEach(id => { del[id] = 1; }); ui.msgSel = null; await cvSave({ del }); toast('已删除 ' + ids.length + ' 条（只在你这边），可在“找回”里恢复');
  },
  msgFav: async id => { const fav = Object.assign({}, cvPrefs().fav || {}); if (fav[id]) delete fav[id]; else fav[id] = T(); if (ui.sheet) closeSheet(); await cvSave({ fav }); toast(fav[id] ? '已收藏，在消息页“找回 / 收藏”里看' : '已取消收藏'); },
  favOff: async id => { const fav = Object.assign({}, cvPrefs().fav || {}); delete fav[id]; await cvSave({ fav }); toast('已取消收藏'); },
  msgQuote: id => {
    const m = D.msgs[id]; if (!m || m.recalled || m.kind === 'sys') return;
    ui.quote = { id, oid: m.oid, aid: m.ch === 'dm' ? m.aid : null, name: m.name || '', text: mSnip(m, 40) };
    if (ui.sheet) closeSheet(); else render();
    setTimeout(() => { const el = document.getElementById('f-cmsg'); if (el) el.focus(); }, 60);
  },
  quoteOff: () => { ui.quote = null; render(); },
  jumpMsg: id => { if (ui.sheet) { ui.jump = id; closeSheet(); } else doJump(id); },
  /* 置顶 */
  msgPin: async id => {
    const m = D.msgs[id]; if (!m || m.recalled || m.kind === 'sys') return;
    const oid = m.oid, aid = m.ch === 'dm' ? m.aid : null;
    if (!canPin(oid, aid)) return toast('这里不能置顶');
    if (ui.sheet) closeSheet();
    const cur = pinDoc(oid, aid);
    if (cur && cur.mid === id) { await del('meta', pinId(oid, aid)); return toast('已取消置顶'); }
    const text = mSnip(m, 200);
    await put('meta', pinId(oid, aid), { mid: id, text, name: myName(), role: sess.role, by: myId(), at: T(), oid, aid: aid || null });
    await say(oid, (sess.role === 'ent' ? '企业' : myName()) + ' 置顶了一条消息', 'm' + uid(), aid);
    ping(oid, aid, '置顶：' + text.slice(0, 40));
    toast(aid ? '已置顶，对方也看得到' : '已置顶，这个订单群里的中介看得到');
  },
  openPin: async a => {
    const [oid, aid] = String(a).split('|'), k = cvKey({ oid, aid: aid || null });
    openSheet('pinView', { oid, aid: aid || null });
    const ps = Object.assign({}, cvPrefs().pinSeen || {}); ps[k] = T(); await cvSave({ pinSeen: ps });
  },
  pinOff: async a => { const [oid, aid] = String(a).split('|'); if (!canPin(oid, aid || null)) return; await del('meta', pinId(oid, aid || null)); if (ui.sheet) closeSheet(); toast('已取消置顶'); },
  chatFind: () => { const c = chatCtx(); if (c) openSheet('chatFind', { oid: c.oid, aid: c.aid }); },
  /* 消息列表 */
  cvMore: k => { if (!ui.cvSel) openSheet('cvMore', { ck: k }); },
  cvPinX: k => { closeSheet(); ACT.cvPin(k); },
  cvHideX: k => { closeSheet(); ACT.cvHide(k); },
  cvMark: async k => {
    const P = cvPrefs(), mu = Object.assign({}, P.mu || {}), [oid, aid] = k.split('|'), c = convs().find(x => cvKey(x) === k) || {};
    const unread = (c.un > 0) || (c.unm > 0) || !!mu[k]; closeSheet();
    if (unread) { delete mu[k]; markChatRead({ oid, aid: aid || null }); toast('已标为已读'); } else { mu[k] = T(); toast('已标为未读'); }
    await cvSave({ mu });
  },
  cvMute: async k => { const mute = Object.assign({}, cvPrefs().mute || {}); if (mute[k]) delete mute[k]; else mute[k] = T(); closeSheet(); await cvSave({ mute }); toast(mute[k] ? '已设为免打扰：新消息只显示灰色数字' : '已关闭免打扰'); },
  cvDelAsk: k => openSheet('cvDelAsk', { ck: k }),
  cvDelGo: async k => {
    const P = cvPrefs(), clr = Object.assign({}, P.clr || {}), hide = Object.assign({}, P.hide || {}), mu = Object.assign({}, P.mu || {});
    clr[k] = T(); delete hide[k]; delete mu[k]; closeSheet(); await cvSave({ clr, hide, mu }); toast('已删除对话（只在你这边），可在“找回”里恢复');
  },
  cvDelAskSel: () => { const ks = Object.keys(ui.cvSel || {}); if (ks.length) openSheet('cvDelAskMany', { ks }); },
  cvDelManyGo: async () => {
    const ks = (ui.sheet && ui.sheet.ks) || [], P = cvPrefs(), clr = Object.assign({}, P.clr || {}), hide = Object.assign({}, P.hide || {}), mu = Object.assign({}, P.mu || {});
    ks.forEach(k => { clr[k] = T(); delete hide[k]; delete mu[k]; }); ui.cvSel = null; closeSheet(); await cvSave({ clr, hide, mu }); toast('已删除 ' + ks.length + ' 个对话（只在你这边），可在“找回”里恢复');
  },
  cvGo: k => { if (ui.sheet) closeSheet(); const t = cvOpenOf(k); ACT[t.a](t.arg); },
  cvJump: id => { const m = D.msgs[id]; if (!m) return toast('这条消息不在了'); if (ui.sheet) closeSheet(); const t = cvOpenOf(mkey(m)); ACT[t.a](t.arg); setTimeout(() => doJump(id), 160); },
  /* 找回 */
  openCvBox: () => { ui.cvTab = ui.cvTab || 'fav'; openSheet('cvBox'); },
  cvTab: t => { ui.cvTab = t; render(); },
  cvUnhide: async k => { const hide = Object.assign({}, cvPrefs().hide || {}); delete hide[k]; await cvSave({ hide }); toast('已恢复到消息列表'); },
  cvUnclr: async k => { const clr = Object.assign({}, cvPrefs().clr || {}); delete clr[k]; await cvSave({ clr }); toast('已恢复这段对话'); },
  msgUndel: async id => {
    const m = D.msgs[id] || gmAsMsg(id), P = cvPrefs(); if (!m) return;
    if (((P.clr || {})[mkey(m)] || 0) >= m.createdAt) return toast('这段对话整体删除过，请先在上面恢复整段对话');
    const del = Object.assign({}, P.del || {}); delete del[id]; await cvSave({ del }); toast('已恢复这条消息');
  },
});
/* 打开聊天就清掉“标为未读” */
(function () {
  const mcr0 = markChatRead;
  markChatRead = function (ctx) {
    mcr0.apply(this, arguments);
    const k = cvKey(ctx);
    if ((cvPrefs().mu || {})[k] && !ui.muClr) {
      ui.muClr = 1;
      setTimeout(async () => { const mu = Object.assign({}, cvPrefs().mu || {}); delete mu[k]; try { await cvSave({ mu }); } finally { ui.muClr = 0; } }, 0);
    }
  };
})();
