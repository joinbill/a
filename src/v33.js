/* =====================================================================
   第 33 批：下架更方便 · 一键邀请合作过的中介 · 群里点头像看资料 · 二维码放第一位
   1. 没招满也能下架：已经有中介接了的，点“下架”= 不再招新人，已接的照常做（不算撤单）；
      招聘卡上直接有“下架”，下架后那一行有“重新招”。
   2. 企业一次勾选合作过的中介，一键邀请进群（可同时设为核心）。对方点“加入”才算进群。
   3. 企业群里点企业头像，和订单群一样能看资料、关注、设备注名；群成员列表里点中介头像同理。
   4. 群设置、邀请页里先放二维码，邀请码退成“扫不了再输”。
   ===================================================================== */
const BULK_MAX = 30;      /* 一次最多邀请 30 家（我定的，没有数据支撑） */

/* ---------- 一、下架 ---------- */
SHEETS.endPost = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const cl = liveClaims(o.id), nAg = new Set(cl.map(c => c.agentId)).size, nQ = sum(cl.map(c => c.qty)), left = Math.max(0, (+o.qty || 0) - nQ);
  if (o.stopNew) return `<h2>重新招人？</h2><div class="hint">「${esc(postLabel(o))}」现在不再招新人，已接的 <b>${nQ}</b> 个名额照常做。重新招以后，中介又能点“接这单”，还差 ${left} 个名额。</div>
  <div class="btns">${btn('再想想', 'closeSheet', null, 'sec')}${sbtn('重新招', 'postReopenGo', o.id, '', '处理中…')}</div>`;
  if (!cl.length) return `<h2>下架这条招聘？</h2><div class="hint">「${esc(postLabel(o))}」会从群里收起来，不再招人。不算撤单，不影响守信率。想再招的话，点那一行的“重新招”。</div>
  <div class="btns">${btn('再想想', 'closeSheet', null, 'sec')}${sbtn('下架', 'endPostGo', o.id, 'bad', '处理中…')}</div>`;
  return `<h2>下架这条招聘？</h2><div class="hint">「${esc(postLabel(o))}」已经有 <b>${nAg}</b> 家中介接了 <b>${nQ}</b> 个名额。下架后<b>不再接受新的报名</b>（没招满的 ${left} 个名额不招了），已接的名额照常做，到岗确认和对账都不受影响。不算撤单，不影响守信率。想再招的话，随时点“重新招”。</div>
  <div class="btns">${btn('再想想', 'closeSheet', null, 'sec')}${sbtn('下架', 'endPostGo', o.id, 'bad', '处理中…')}</div>`;
};
Object.assign(ACT, {
  openEndPost: oid => { const o = D.orders[oid]; if (!o || !canPostPub(oid)) return; openSheet('endPost', { id: oid }); },
  endPostGo: async oid => {
    const o = D.orders[oid]; if (!o || !canPostPub(oid)) return;
    const cl = liveClaims(oid);
    if (!cl.length) { await patch('orders', oid, { expireAt: T(), endedAt: T(), pub: false }); closeSheet(); toast('已下架，不再招人'); return render(); }
    await patch('orders', oid, { stopNew: true, stopAt: T() });
    const got = new Set(cl.map(c => c.agentId));
    got.forEach(aid => notify('agent', aid, '企业不再招新人了', `「${postLabel(o)}」企业不再接受新的报名。你已接的名额照常做。`, `stop-${oid}-${aid}-${T()}`, false, { oid, chat: 'pub', aid }));
    vals('watches').filter(w => w.oid === oid && !got.has(w.aid)).forEach(w => notify('agent', w.aid, '企业不招了', `「${postLabel(o)}」企业已下架，不会再有空位了。`, `stopw-${oid}-${w.aid}-${T()}`, false));
    closeSheet(); toast(`已下架：不再招新人，已接的 ${got.size} 家照常做`, 3200); render();
  },
  postReopenGo: async oid => {
    const o = D.orders[oid], e = E(); if (!o || !e || sess.role !== 'ent' || o.entId !== e.id || o.status !== 'open') return;
    if (e.gdis) return toast('群已经解散了，先重新开群');
    const n = liveOf(e.id).length, cap = liveCapOf(e);
    if (n >= cap) { closeSheet(); return toast(`在招已经有 ${n} 条了（${e.vip ? 'VIP' : '免费版'}最多 ${cap} 条），先下架别的，再重新招`, 4200); }
    const p = { refreshedAt: T(), expireAt: Math.max(o.expireAt || 0, T() + KEEP_DAYS * DAY) };
    if (o.stopNew) p.stopNew = false; else p.endedAt = 0;
    await patch('orders', oid, p); closeSheet(); toast('已重新招人'); render();
  },
});
guardAct(['endPostGo', 'postReopenGo']);
(function () {
  const p0 = grpPostHTML;
  grpPostHTML = function (o) {
    const isE = sess.role === 'ent', a = A(), e = E(), live = grpLive(o), mineOrder = isE && e && o.entId === e.id && o.status === 'open';
    const mine = !!a && liveClaims(o.id).some(c => c.agentId === a.id);
    if (!isE && o.stopNew && live && o.status === 'open' && !mine) return `<div class="sysm" id="gp-${esc(o.id)}">「${esc(o.title)}」企业已停招</div>`;
    let h = p0.apply(this, arguments);
    if (typeof h !== 'string') return h;
    if (mineOrder && !live) return h + (o.endedAt || isExpired(o) ? `<div class="sysm2"><button type="button" class="lnk" data-a="postReopenGo" data-arg="${esc(o.id)}">重新招这条</button></div>` : '');
    if (mineOrder && live) {
      if (o.stopNew) {
        const got = sum(liveClaims(o.id).map(c => c.qty));
        h = h.replace(/<span class="nw">还剩 <b>\d+<\/b>\/(\d+) 个名额<\/span>/, `<span class="nw">${chip('已停招', 'w')} 已接 <b>${got}</b>/$1 个名额</span>`);
      }
      return h.replace('<div class="gps">', `<div class="gps"><button type="button" class="lnk gpend" data-a="openEndPost" data-arg="${esc(o.id)}">${o.stopNew ? '重新招' : '下架'}</button>`);
    }
    if (!isE && o.stopNew && mine && live) h = h.replace('<div class="gps">', `<div class="gps"><span class="nw">${chip('企业已停招新人', 'w')}</span>`);
    return h;
  };
})();

/* ---------- 二、一键邀请合作过的中介 ---------- */
function coopCands(eid) {
  const e = D.ents[eid]; if (!e || e.gdis) return [];
  const ids = new Set();
  vals('claims').forEach(c => { if (c.entId === eid && c.status !== 'withdrawn' && c.status !== 'cancelled' && D.agents[c.agentId]) ids.add(c.agentId); });
  vals('follows').forEach(f => { if (f.k === 'ce' && f.from === eid && D.agents[f.to]) ids.add(f.to); });
  return [...ids].map(id => D.agents[id]).filter(a => {
    if (isFull(a.id, eid) || hasF('be', eid, a.id)) return false;
    const g = (D.gmem || {})[gmId(eid, a.id)]; if (g && g.kicked) return false;
    const r = greqOf(eid, a.id);
    if (r && r.status === 'pending') return false;
    if (r && r.status === 'invited' && T() - (r.at || 0) < INV_RETRY) return false;
    return true;
  }).map(a => ({ a, n: coopN(a.id, eid), got: sum(vals('claims').filter(c => c.agentId === a.id && c.entId === eid && c.status === 'active').map(c => c.qty)), fav: hasF('ce', eid, a.id) }))
    .sort((x, y) => (y.got - x.got) || (y.n - x.n));
}
const bulkEntry = e => {
  const L = e ? coopCands(e.id) : [];
  return `<div class="grp" style="margin:10px 0"><button class="li" data-a="openGrpBulk"><span class="t"><b>从平台找中介，直接邀请进群</b><span>${L.length ? `合作过的、你关注的、你别的群里的，共 ${L.length} 家 · 也可以按名字或手机号搜` : '按名字或手机号搜，选好一次邀请'}</span></span>${ic('chevR', 18)}</button></div>`;
};
SHEETS.grpBulk = () => {
  const e = E(); if (!e) return '';
  const L = coopCands(e.id), b = ui.bulk || { sel: {} }, n = L.filter(x => b.sel[x.a.id]).length, all = L.length > 0 && n === Math.min(L.length, BULK_MAX);
  if (!L.length) return `<h2>邀请合作过的中介</h2><div class="hint">现在没有可以一键邀请的：和你合作过的中介，要么已经在群里，要么刚邀请过，要么被你移出了。想拉新的中介，用二维码或邀请码。</div>${btn('二维码和邀请码', 'openGrpInvite', null, 'block')}`;
  return `<h2>邀请合作过的中介</h2><div class="hint">下面这些中介和你合作过，还没进群。勾好后点“邀请”，他们会收到邀请，点“加入”就进群。群里只有你能发言，中介互相看不到。</div>
  <div class="grp">${L.map(x => { const on = !!b.sel[x.a.id]; return `<button type="button" class="bkrow ${on ? 'on' : ''}" data-a="bulkTog" data-arg="${esc(x.a.id)}" role="checkbox" aria-checked="${on}"><span class="bkck">${on ? ic('check', 14, 3) : ''}</span>${avatar(x.a.name)}<span class="t"><b>${esc(x.a.name)}</b><span>${x.a.cert === 'verified' ? '已认证' : '未认证'}${x.fav ? ' · 你收藏的' : ''} · 合作过 ${x.n} 次${x.got ? ' · 现接 ' + x.got + ' 人' : ''}${agentTier(x.a).n >= 5 ? ' · 到岗率 ' + agentTier(x.a).rate + '%' : ''}</span></span></button>`; }).join('')}</div>
  <div class="rowx" style="margin:6px 2px 4px"><button class="lnk" data-a="bulkAll">${all ? '取消全选' : '全选'}</button><span class="meta sp" style="text-align:right">已选 ${n} 家${L.length > BULK_MAX ? '，一次最多 ' + BULK_MAX + ' 家' : ''}</span></div>
  ${chk('bkcore', '同时设为核心中介', '新招聘会即时通知他们；发招聘时还能选“核心先看”', true)}
  ${sbtn(n ? `邀请 ${n} 家进群` : '先勾选要邀请的中介', 'grpBulkGo', null, 'block', '邀请中…', !n)}`;
};
Object.assign(ACT, {
  openGrpBulk: () => {
    const e = E(); if (!e) return;
    ui.bulk = { sel: {} }; coopCands(e.id).slice(0, BULK_MAX).forEach(x => { if (x.a.cert === 'verified') ui.bulk.sel[x.a.id] = 1; });
    if (ui.form) delete ui.form.bkcore;
    openSheet('grpBulk', {});
  },
  bulkTog: aid => {
    const b = ui.bulk; if (!b) return;
    if (b.sel[aid]) delete b.sel[aid]; else { if (Object.keys(b.sel).length >= BULK_MAX) return toast(`一次最多邀请 ${BULK_MAX} 家`); b.sel[aid] = 1; }
    render();
  },
  bulkAll: () => {
    const e = E(), b = ui.bulk; if (!e || !b) return;
    const L = coopCands(e.id).slice(0, BULK_MAX), allOn = L.length && L.every(x => b.sel[x.a.id]);
    b.sel = {}; if (!allOn) L.forEach(x => { b.sel[x.a.id] = 1; });
    render();
  },
  grpBulkGo: async () => {
    const e = E(); if (!e) return; if (e.gdis) return toast('群已经解散了，先重新开群');
    const b = ui.bulk || { sel: {} }, core = !!F('bkcore', true);
    const L = coopCands(e.id).filter(x => b.sel[x.a.id]).slice(0, BULK_MAX);
    if (!L.length) return toast('先勾选要邀请的中介');
    await Promise.all(L.map(async x => {
      const id = greqId(e.id, x.a.id);
      await put('greqs', id, Object.assign({ id, entId: e.id, aid: x.a.id, at: T(), msg: '', status: 'invited', by: 'ent' }, core ? { core: true } : {}));
      notify('agent', x.a.id, '企业邀请你加入招聘群', `「${e.name}」邀请你加入他们的群${core ? '，并把你设为核心中介（新招聘会即时通知你）' : ''}，加入后能看到群里所有在招的招聘。`, `greq-inv-${e.id}-${x.a.id}-${T()}`, false);
    }));
    ui.bulk = null; closeSheet(); toast(`已邀请 ${L.length} 家，他们点“加入”后就进群了`, 3600); render();
  },
});
guardAct(['grpBulkGo']);
(function () {
  /* 群成员、邀请页顶上放入口；群里还没有中介时，群页顶上也提醒一下 */
  const m0 = SHEETS.grpMem;
  SHEETS.grpMem = function () { const h = m0.apply(this, arguments), e = E(); return h && e ? h.replace(/(<div class="hint">[^<]*<\/div>)/, '$1' + bulkEntry(e)) : h; };
  const g0 = grpPage;
  grpPage = function () {
    const h = g0.apply(this, arguments), e = E();
    if (typeof h !== 'string' || sess.role !== 'ent' || !e) return h;
    if (grpMembers(e.id).some(aid => isFull(aid, e.id)) || /class="gq"/.test(h)) return h;     /* 已经有“申请进群”的提示时，不再叠一条 */
    const n = coopCands(e.id).length;
    return h.replace(/(<div class="chat gfeed">)/, `<button class="gq" data-a="openGrpBulk"><b>${n ? '群里还没有中介，能邀请的有 ' + n + ' 家' : '群里还没有中介，搜一搜邀请进来'}</b><span>邀请 ›</span></button>$1`);
  };
})();

/* ---------- 三、二维码放第一位 ---------- */
(function () {
  const qrBlock = (e, small) => {
    const link = inviteLink(entCode(e)), img = QR.dataUrl(link, 220);
    return img ? `<div class="qrbox ${small ? 'sm' : ''}"><img src="${img}" alt="邀请二维码" width="${small ? 168 : 200}" height="${small ? 168 : 200}"><div class="meta">让中介用微信扫一扫，直接加入「${esc(e.name)}」的群。长按图片可以保存</div></div>` : '';
  };
  const s0 = SHEETS.grpSet;
  SHEETS.grpSet = function () {
    const h = s0.apply(this, arguments), e = E(); if (!h || !e) return h;
    const re = /<div class="card flat" style="text-align:center"><b class="num"[^>]*>[^<]*<\/b><div class="meta"[^>]*>[^<]*<\/div><\/div>/, box = qrBlock(e, true);
    if (!box || !re.test(h)) return h;
    return h.replace(re, `${box}<div class="btns">${btn('做邀请海报', 'openGrpPoster', null, 'sm')}${btn('复制邀请话术', 'grpCopyInvite', null, 'sm sec')}</div>
    <div class="card flat" style="text-align:center"><div class="meta">扫不了？让对方输入邀请码</div><b class="num" style="font-size:24px;letter-spacing:4px">${esc(entCode(e))}</b><div class="meta" style="margin-top:4px">${esc(codeLine(e))}</div></div>`);
  };
  const i0 = SHEETS.grpInvite;
  SHEETS.grpInvite = function () {
    let h = i0.apply(this, arguments); const e = E(); if (!h || !e) return h;
    const qr = h.match(/<div class="qrbox">[\s\S]*?<div class="meta qrl">[^<]*<\/div><\/div>/), code = h.match(/<div class="card flat" style="text-align:center"><div class="meta">邀请码<\/div>[\s\S]*?<\/button><\/div>/), cp = h.match(/<button[^>]*data-a="grpCopyInvite"[^>]*>[\s\S]*?<\/button>/);
    if (!qr || !code || !cp) return h;
    h = h.replace(qr[0], '').replace(code[0], '');
    h = h.replace(/<div class="hint">把邀请码[^<]*<\/div>/, '<div class="hint">让中介用微信扫一扫下面的二维码，就能加入。扫不了的，把邀请码或下面那段话发给他们。群里只有你能发言，中介互相看不到。</div>');
    const code2 = code[0].replace('<div class="meta">邀请码</div>', '<div class="meta">扫不了？让对方输入邀请码</div>');
    return h.replace(/(<h2>[^<]*<\/h2><div class="hint">[^<]*<\/div>)/, '$1' + qr[0] + bulkEntry(e)).replace(cp[0], cp[0] + code2);
  };
})();
