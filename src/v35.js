/* ===== 第十四轮（v35）：点了就灵、群页底栏、结束的招聘收起、按名字找中介邀请、每个群一行 ===== */

/* ---------- 一、点了没反应 ---------- */
/* 后台刷新时，除了页面本身，这些“事后改过页面”的东西变了，也要重画 */
function renderSig() {
  let r = '';
  try {
    r = brandWord() + '|' + vals('follows').filter(f => f.k === 'rn').map(f => f.from + f.to + (f.v || '') + (f.star ? 1 : 0)).join(',') + '|' +
      (typeof window.__pendingCount === 'function' ? window.__pendingCount() : 0) + '|' + (navigator.onLine === false ? 0 : 1);
  } catch (e) { }
  return r;
}
(function () {
  /* 手指按下、抬起之间页面被换掉：浏览器会把这次点击丢掉。抬起后发现按钮被换了、点击没到，就按原来的按钮补做一次 */
  let d = null, clickAt = 0;
  const vk = () => { try { return skey() + '|' + (ui.sheet ? ui.sheet.k + (ui.sheet.id || '') : ''); } catch (e) { return ''; } };
  document.addEventListener('click', () => { clickAt = Date.now(); }, true);
  document.addEventListener('pointerdown', e => {
    ui.down = Date.now();
    const b = e.target && e.target.closest && e.target.closest('#root button[data-a]');
    d = b && !b.disabled && !b.dataset.self ? { k: b.dataset.a + '|' + (b.dataset.arg || ''), x: e.clientX, y: e.clientY, el: b, t: Date.now(), v: vk() } : null;
  }, true);
  const up = e => {
    ui.down = 0;
    if (ui.bgDef) setTimeout(() => { if (ui.bgDef && !ui.down) { ui.bgDef = false; schedule(true); } }, 350);
    const s = d; d = null; if (!s || e.type === 'pointercancel') return;
    if (Math.abs(e.clientX - s.x) > 10 || Math.abs(e.clientY - s.y) > 10 || Date.now() - s.t > 450) return;
    const t0 = clickAt, px = e.clientX, py = e.clientY;
    setTimeout(() => {
      if (clickAt !== t0 || s.el.isConnected || vk() !== s.v) return;
      const n = document.elementFromPoint(px, py), b = n && n.closest && n.closest('#root button[data-a]');
      if (b && !b.disabled && b.dataset.a + '|' + (b.dataset.arg || '') === s.k) runAct(b);
    }, 70);
  };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
})();
/* 慢的操作（要等云端）：顶上走一条细进度条，让人知道在办，不会再点 */
(function () {
  let n = 0, tm = 0, bar = null, off = 0;
  const show = on => { if (!bar) { bar = document.createElement('div'); bar.id = 'tbar'; document.body.appendChild(bar); } bar.classList.toggle('on', on); };
  const busy = k => {
    n = Math.max(0, n + k); clearTimeout(tm); clearTimeout(off);
    if (n > 0) { tm = setTimeout(() => show(true), 350); off = setTimeout(() => { n = 0; show(false); }, 25000); } else show(false);
  };
  runAct = function (el) {
    const f = ACT[el.dataset.a]; if (!f) return;
    let r; try { r = f(el.dataset.arg, el); } catch (err) { console.error(err); toast('出错了，请再试一次'); return; }
    if (r && r.then) { busy(1); r.then(() => busy(-1), err => { busy(-1); console.error(err); toast('出错了，请再试一次'); }); }
  };
})();
/* 接单：点一下就变成“接单中…”，不会再点第二遍、第三遍 */
const PKB = {};
(function () {
  const pg0 = ACT.peekGo;
  ACT.peekGo = function (arg) {
    const oid = String(arg).split('|')[0];
    if (PKB[oid] && Date.now() - PKB[oid] < 25000) return;
    PKB[oid] = Date.now(); render();
    const done = () => { delete PKB[oid]; schedule(); };
    let r; try { r = pg0.apply(this, arguments); } catch (e) { done(); throw e; }
    return Promise.resolve(r).finally(done);
  };
  const pc0 = SHEETS.peekClaim;
  SHEETS.peekClaim = function (s) {
    let h = pc0.apply(this, arguments);
    if (typeof h === 'string' && s && PKB[s.id]) {
      h = h.replace(/<button class="btn ([^"]*)" data-a="peekGo"[^>]*>[^<]*<\/button>/g, (m, k) => `<button class="btn ${k}" disabled style="flex:2">接单中…</button>`)
        .replace(/<button class="lnk later"[^>]*>[^<]*<\/button>/, '<div class="meta" style="text-align:center;margin-top:8px">正在接单，请稍等…</div>');
    }
    return h;
  };
})();

/* ---------- 二、中介在群里：底部和订单群一样有“报给企业”“私聊企业” ---------- */
(function () {
  const gb0 = grpBar;
  grpBar = function (eid) {
    const a = A(), base = gb0.apply(this, arguments);
    if (sess.role !== 'agent' || !a || !eid) return base;
    const cls = vals('claims').filter(c => c.agentId === a.id && c.entId === eid && c.status === 'active'), full = isFull(a.id, eid);
    if (!full && !cls.length) return base;
    let wait = 0, need = 0, rep = 0, qty = 0, first = null;
    cls.forEach(c => { const s = cstat(c.id), n = Math.max(0, c.qty - s.rec - s.arr); wait += s.signup; need += n; rep += s.rec + s.arr; qty += c.qty; if (n > 0 && !first) first = c; });
    const strip = first ? `<div class="joinbar"><button class="jb" data-a="goClaim" data-arg="${esc(first.id)}"><b>已报给企业 ${rep}/${qty} 人</b><span>${wait ? wait + ' 人还没报给企业 · ' : ''}${first.deadline ? '还剩 ' + fmtLeft(first.deadline - T()) + ' 报满' : '24 小时内报满'}</span></button>${btn('报给企业', 'openSendCards', first.orderId, 'sm')}</div>` : '';
    const tail = full ? `<div class="cmp"><div class="hint" style="flex:1">群里只有企业能发言</div>${btn(ic('msg', 18) + '私聊企业', 'openDm', 'd-' + eid, 'sm')}</div>` : base;
    return strip + tail;
  };
})();

/* ---------- 三、结束的招聘收起来；停招的那条缩成一行 ---------- */
Object.assign(ACT, {
  gendToggle: eid => { ui.gEnd = ui.gEnd || {}; ui.gEnd[eid] = !ui.gEnd[eid]; render(); },
  gpToggle: oid => { ui.gOpen = ui.gOpen || {}; ui.gOpen[oid] = !ui.gOpen[oid]; render(); }
});
(function () {
  const p1 = grpPostHTML;
  /* 停招的那条：上面永远有这一行（点它展开 / 收起），展开后完整的卡片接在它下面，不用到处找“收起” */
  const stopRow = (o, open) => {
    const got = sum(liveClaims(o.id).map(c => c.qty));
    return `<div class="gstop${open ? ' open' : ''}"${open ? '' : ` id="gp-${esc(o.id)}"`}><button type="button" class="gs1" data-a="gpToggle" data-arg="${esc(o.id)}"><span class="gst"><b>${esc(postLabel(o))}</b><span>已停招 · 已接 ${got}/${o.qty} 个名额</span></span><i>${open ? '收起 ▴' : '展开 ▾'}</i></button><button type="button" class="lnk" data-a="openEndPost" data-arg="${esc(o.id)}">重新招</button></div>`;
  };
  grpPostHTML = function (o) {
    const isE = sess.role === 'ent', e = E();
    if (isE && e && o.entId === e.id && o.stopNew && grpLive(o) && o.status === 'open') {
      if (!(ui.gOpen && ui.gOpen[o.id])) return stopRow(o, false);
      const h = p1.apply(this, arguments);
      const got = sum(liveClaims(o.id).map(c => c.qty));
      const strip = `<div class="gstop open in"><button type="button" class="gs1" data-a="gpToggle" data-arg="${esc(o.id)}"><span class="gst"><b>已停招</b><span>已接 ${got}/${o.qty} 个名额</span></span><i>收起 ▴</i></button><button type="button" class="lnk" data-a="openEndPost" data-arg="${esc(o.id)}">重新招</button></div>`;
      return typeof h === 'string' ? h.replace('<div class="mc fpc">', '<div class="mc fpc">' + strip).replace(/<div class="gps">[\s\S]*?<\/div>/, `<div class="gps"><span class="nw">${o.pub ? chip('已推广', 'g') : chip('仅群内')}${visChip(o)}</span></div>`) : h;
    }
    return p1.apply(this, arguments);
  };
})();

/* ---------- 四、邀请中介进群：能搜、能选，不只是发二维码 ---------- */
const famIdsOf = eid => { const e = D.ents[eid]; try { return e ? famOf(e).map(x => x.id) : [eid]; } catch (_) { return [eid]; } };
function candWhy(aid, eid) {
  if (!D.agents[aid]) return '找不到这家中介';
  if (isFull(aid, eid)) return '已经在群里';
  if (hasF('be', eid, aid)) return '你屏蔽了他';
  const g = (D.gmem || {})[gmId(eid, aid)]; if (g && g.kicked) return '被你移出过';
  const r = greqOf(eid, aid);
  if (r && r.status === 'pending') return '已申请进群，到“进群申请”里处理';
  if (r && r.status === 'invited' && T() - (r.at || 0) < INV_RETRY) return '刚邀请过，等他回复';
  return '';
}
coopCands = function (eid) {
  const e = D.ents[eid]; if (!e || e.gdis) return [];
  const ids = famIdsOf(eid), fs = new Set(ids), tag = {};
  const add = (aid, k) => { if (D.agents[aid]) (tag[aid] = tag[aid] || {})[k] = 1; };
  vals('claims').forEach(c => { if (fs.has(c.entId) && c.status !== 'withdrawn' && c.status !== 'cancelled') add(c.agentId, 'coop'); });
  vals('follows').forEach(f => { if (f.k === 'ce' && fs.has(f.from)) add(f.to, 'fav'); });
  vals('gmem').forEach(g => { if (fs.has(g.entId) && g.entId !== eid && !g.kicked) add(g.aid, 'sib'); });
  return Object.keys(tag).filter(aid => !candWhy(aid, eid)).map(aid => ({
    a: D.agents[aid], n: sum(ids.map(i => coopN(aid, i))),
    got: sum(vals('claims').filter(c => c.agentId === aid && fs.has(c.entId) && c.status === 'active').map(c => c.qty)),
    fav: !!tag[aid].fav, sib: !!tag[aid].sib && !tag[aid].coop && !tag[aid].fav
  })).sort((x, y) => (x.sib - y.sib) || (y.got - x.got) || (y.n - x.n));
};
const pkMask = p => { p = String(p || ''); return p.length >= 7 ? p.slice(0, 3) + '****' + p.slice(-4) : ''; };
function searchAgents(eid, q) {
  const s = q.toLowerCase(), dg = q.replace(/\D/g, '');
  return vals('agents').filter(a => String(a.name || '').toLowerCase().includes(s) || (dg.length >= 3 && String(a.phone || '').includes(dg)))
    .slice(0, 20).map(a => ({ a, why: candWhy(a.id, eid) }));
}
const bkQ = () => String(F('bkq', '')).trim();
function bkVis(e) {
  const q = bkQ(), ids = famIdsOf(e.id);
  return q ? searchAgents(e.id, q).filter(r => !r.why).map(r => ({ a: r.a, n: sum(ids.map(i => coopN(r.a.id, i))), fav: false, sib: false })) : coopCands(e.id);
}
function bkRow(x, why) {
  const b = ui.bulk || { sel: {} }, on = !!b.sel[x.a.id];
  if (why) return `<div class="bkrow dis"><span class="bkck"></span>${avatar(x.a.name)}<span class="t"><b>${esc(x.a.name)}</b><span>${esc(why)}</span></span></div>`;
  const meta = [x.a.cert === 'verified' ? '已认证' : '未认证', x.n ? `合作过 ${x.n} 次` : '', x.fav ? '你关注的' : '', x.sib ? '在你别的群里' : '', bkQ() ? pkMask(x.a.phone) : ''].filter(Boolean).join(' · ');
  return `<button type="button" class="bkrow ${on ? 'on' : ''}" data-a="bulkTog" data-arg="${esc(x.a.id)}" role="checkbox" aria-checked="${on}"><span class="bkck">${on ? ic('check', 14, 3) : ''}</span>${avatar(x.a.name)}<span class="t"><b>${esc(x.a.name)}</b><span>${esc(meta)}</span></span></button>`;
}
SHEETS.grpBulk = () => {
  const e = E(); if (!e) return '';
  const b = ui.bulk || (ui.bulk = { sel: {} }), q = bkQ(), ids = famIdsOf(e.id);
  let body, vis;
  if (q) {
    const R = searchAgents(e.id, q);
    vis = bkVis(e);
    body = R.length ? `<div class="grp">${R.map(r => bkRow({ a: r.a, n: sum(ids.map(i => coopN(r.a.id, i))) }, r.why)).join('')}</div>` : `<div class="hint">没有找到“${esc(q)}”。让对方先在平台注册，或者把二维码、邀请码发给他。</div>`;
  } else {
    vis = coopCands(e.id);
    const A1 = vis.filter(x => !x.sib), B1 = vis.filter(x => x.sib);
    body = vis.length ? (A1.length ? sech('合作过的和你关注的') + `<div class="grp">${A1.map(x => bkRow(x)).join('')}</div>` : '') + (B1.length ? sech('你别的群里的中介') + `<div class="grp">${B1.map(x => bkRow(x)).join('')}</div>` : '')
      : `<div class="hint">现在没有现成能邀请的。上面搜名字或手机号，或者把二维码、邀请码发给对方。</div>`;
  }
  const n = Object.keys(b.sel).length, top = vis.slice(0, BULK_MAX), allOn = top.length > 0 && top.every(x => b.sel[x.a.id]);
  return `<h2>邀请中介进群</h2><div class="hint">选好后点“邀请”，他们会收到邀请，点“加入”就进群。群里只有你能发言，中介互相看不到。</div>
  <div class="fld"><input class="in" id="f-bkq" data-f="bkq" data-r="1" value="${esc(F('bkq', ''))}" placeholder="搜中介名称或手机号" autocomplete="off" enterkeyhint="search"></div>
  ${body}
  <div class="rowx" style="margin:6px 2px 4px">${vis.length > 1 ? `<button class="lnk" data-a="bulkAll">${allOn ? '取消全选' : '全选'}</button>` : ''}<span class="meta sp" style="text-align:right">已选 ${n} 家${n > BULK_MAX ? '，一次最多 ' + BULK_MAX + ' 家' : ''}</span></div>
  ${chk('bkcore', '同时设为核心中介', '新招聘会即时通知他们；发招聘时还能选“核心先看”', true)}
  ${sbtn(n ? `邀请 ${n} 家进群` : '先勾选要邀请的中介', 'grpBulkGo', null, 'block', '邀请中…', !n)}
  ${btn('二维码和邀请码', 'openGrpInvite', null, 'sec block')}`;
};
Object.assign(ACT, {
  openGrpBulk: () => {
    const e = E(); if (!e) return;
    ui.bulk = { sel: {} }; coopCands(e.id).filter(x => !x.sib).slice(0, BULK_MAX).forEach(x => { if (x.a.cert === 'verified') ui.bulk.sel[x.a.id] = 1; });
    if (ui.form) { delete ui.form.bkcore; delete ui.form.bkq; }
    openSheet('grpBulk', {});
  },
  bulkTog: aid => {
    const b = ui.bulk; if (!b) return;
    if (b.sel[aid]) delete b.sel[aid]; else { if (Object.keys(b.sel).length >= BULK_MAX) return toast(`一次最多邀请 ${BULK_MAX} 家`); b.sel[aid] = 1; }
    render();
  },
  bulkAll: () => {
    const e = E(), b = ui.bulk; if (!e || !b) return;
    const L = bkVis(e).slice(0, BULK_MAX), allOn = L.length && L.every(x => b.sel[x.a.id]);
    L.forEach(x => { if (allOn) delete b.sel[x.a.id]; else b.sel[x.a.id] = 1; });
    render();
  },
  grpBulkGo: async () => {
    const e = E(); if (!e) return; if (e.gdis) return toast('群已经解散了，先重新开群');
    const b = ui.bulk || { sel: {} }, core = !!F('bkcore', true);
    const ids = Object.keys(b.sel).filter(aid => !candWhy(aid, e.id)).slice(0, BULK_MAX);
    if (!ids.length) return toast('先勾选要邀请的中介');
    await Promise.all(ids.map(async aid => {
      const id = greqId(e.id, aid);
      await put('greqs', id, Object.assign({ id, entId: e.id, aid, at: T(), msg: '', status: 'invited', by: 'ent' }, core ? { core: true } : {}));
      notify('agent', aid, '企业邀请你加入招聘群', `「${e.name}」邀请你加入他们的群${core ? '，并把你设为核心中介（新招聘会即时通知你）' : ''}，加入后能看到群里所有在招的招聘。`, `greq-inv-${e.id}-${aid}-${T()}`, false);
    }));
    ui.bulk = null; closeSheet(); toast(`已邀请 ${ids.length} 家，他们点“加入”后就进群了`, 3600); render();
  }
});
guardAct(['grpBulkGo']);

/* ---------- 五、消息里：每个群一行，点哪个进哪个 ---------- */
function gRowName(e) {
  try { if (famOf(e).length > 1) return e.parentId ? (e.groupName || e.name) : e.name + '（主群）'; } catch (_) { }
  return '我的招聘群';
}
(function () {
  const sw = eid => { try { const e = D.ents[eid], cur = E(); if (sess.role === 'ent' && e && cur && eid !== cur.id && rootOf(e).id === rootOf(cur).id) { sess.ent = eid; saveSess(); ui.gLive = false; } } catch (_) { } };
  const og = ACT.openGrp; ACT.openGrp = function (eid) { sw(eid); return og.apply(this, arguments); };
  const od = ACT.openDm; ACT.openDm = function (a) { const oid = String(a).split('|')[0]; if (oid.indexOf('d-') === 0) sw(oid.slice(2)); return od.apply(this, arguments); };
})();
