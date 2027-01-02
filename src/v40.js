/* =====================================================================
   二十一、一家企业一个群
   一、以前开过的分群并进主群：招聘、成员、群消息、入群申请、关注都挪过去，分群名字变成招聘上的标签
   二、招聘标签（城市、厂区、品牌）
   三、通知从招聘卡上发，发出去之前先看一眼发给谁
   ===================================================================== */

/* ---------- 一、分群并回主群 ---------- */
const MERGE_SKIP = new Set(['agents', 'ents', 'meta', 'gmem', 'greqs', 'follows']);
const kidEnts = () => Object.values(D.ents).filter(e => e.parentId && !e.merged && D.ents[e.parentId]);

/* 一条记录里指向分群的地方，改成指向主群 */
function remapDoc(d, kid, root) {
  const u = {};
  if (d.entId === kid.id) u.entId = root.id;
  if (d.eid === kid.id) u.eid = root.id;
  if (d.fromId === kid.id) { u.fromId = root.id; if (d.name === kid.name) u.name = root.name; if (d.fromName === kid.name) u.fromName = root.name; }
  if (d.toRole === 'ent' && d.toId === kid.id) u.toId = root.id;
  if (d.targetId === kid.id) u.targetId = root.id;
  if (d.inviterId === kid.id) u.inviterId = root.id;
  if (d.by === kid.id) u.by = root.id;
  if (d.entName === kid.name && kid.name !== root.name) u.entName = root.name;
  if (d.oid === 'g-' + kid.id) u.oid = 'g-' + root.id;
  if (d.oid === 'd-' + kid.id) u.oid = 'd-' + root.id;
  return Object.keys(u).length ? u : null;
}

async function mergeOne(kid, root) {
  const label = String(kid.groupName || '').trim().slice(0, 8);
  for (const coll of Object.keys(D)) {
    if (MERGE_SKIP.has(coll)) continue;
    for (const d of Object.values(D[coll] || {})) {
      const u = remapDoc(d, kid, root) || {};
      if (coll === 'orders' && u.entId && label && !d.tag) u.tag = label;
      if (Object.keys(u).length) await patch(coll, d.id, u);
    }
  }
  /* 成员：主群里已经移出的不加回来；邀请进群的比“看推广进来的”级别高 */
  for (const g of Object.values(D.gmem || {}).filter(x => x.entId === kid.id)) {
    const to = gmId(root.id, g.aid), has = (D.gmem || {})[to];
    if (!g.kicked) {
      if (!has) await put('gmem', to, Object.assign({}, g, { id: to, entId: root.id }));
      else if (!has.kicked) {
        const u = {};
        if (has.by === 'promo' && g.by !== 'promo') u.by = g.by;
        if (g.core && !has.core) u.core = true;
        if (Object.keys(u).length) await patch('gmem', to, u);
      }
    }
    await del('gmem', g.id);
  }
  /* 还没处理完的入群申请、邀请 */
  for (const r of Object.values(D.greqs || {}).filter(x => x.entId === kid.id)) {
    const to = greqId(root.id, r.aid);
    if ((r.status === 'pending' || r.status === 'invited') && !(D.greqs || {})[to] && !isFull(r.aid, root.id)) await put('greqs', to, Object.assign({}, r, { id: to, entId: root.id }));
    await del('greqs', r.id);
  }
  /* 关注、备注、拉黑 */
  for (const f of Object.values(D.follows || {}).filter(x => x.from === kid.id || x.to === kid.id)) {
    const from = f.from === kid.id ? root.id : f.from, to = f.to === kid.id ? root.id : f.to, id = fid(f.k, from, to);
    if (!(D.follows || {})[id]) await put('follows', id, Object.assign({}, f, { id, from, to }));
    await del('follows', f.id);
  }
  await patch('ents', kid.id, { merged: true });
}

let merging = false;
async function mergeGroups() {
  if (merging || !kidEnts().length) return;
  merging = true;
  try {
    for (const kid of kidEnts()) {
      await mergeOne(kid, D.ents[kid.parentId]);
    }
  } finally { merging = false; }
  leaveMerged();
  schedule();
}
/* 停在已经并掉的分群上的窗口，回到主群（合并可能是别的窗口做的） */
function leaveMerged() {
  const e = D.ents[sess.ent];
  if (e && e.merged && D.ents[e.parentId]) { sess.ent = e.parentId; ui.nav.ent = []; saveSess(); schedule(); }
}
const sw40 = sweep;
sweep = function () {
  sw40.apply(this, arguments);
  if (ready && db && COLS.every(n => defin[n])) { leaveMerged(); mergeGroups(); }
};

/* ---------- 二、招聘标签 ---------- */
const pi40 = postInner;
postInner = function (o, opt) {
  const h = pi40.apply(this, arguments);
  return o.tag ? h.replace('<span class="chips">', '<span class="chips">' + chip(esc(o.tag), 'i')) : h;
};
SHEETS.tagEdit = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const known = [...new Set(vals('orders').filter(x => x.entId === o.entId && x.tag).map(x => x.tag))].slice(0, 6);
  return `<h2>招聘标签</h2><div class="hint">用城市、厂区或品牌区分招聘，中介也能看到。最多 8 个字，留空就是去掉。</div>
  ${known.length ? `<div class="qchips">${known.map(t => `<button type="button" class="qch ${F('tag', '') === t ? 'on' : ''}" data-a="setf" data-arg="tag|${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
  ${fld('标签', 'tag', { ph: '例如：深圳站', max: 8 })}
  ${sbtn('保存', 'tagSave', o.id, 'block')}`;
};

/* ---------- 三、通知：从招聘卡上发，先看名单 ---------- */
/* 这条招聘的消息谁看得到：接过单的，和为这条招聘私聊过的 */
function tellList(oid) {
  return members(oid).map(aid => {
    const sent = vals('signups').filter(g => g.orderId === oid && g.agentId === aid && (g.status === 'recommended' || g.status === 'arrived')).length;
    const cl = liveClaims(oid).filter(c => c.agentId === aid);
    const st = sent ? `已报给你 ${sent} 人` : cl.some(c => c.status === 'active') ? '接了单，还没报人' : cl.some(claimFreed) ? '名额已释放' : cl.length ? '接过单' : '只问过，没接单';
    return { aid, name: (D.agents[aid] || {}).name || '中介', sent, st };
  }).sort((a, b) => b.sent - a.sent || a.name.localeCompare(b.name, 'zh'));
}
const tellHead = o => `<div class="tellto"><b>${esc([o.title, areaOf(o), o.tag].filter(Boolean).join(' · '))}</b><span>招 ${o.qty} 人 · ${fmtDate(o.createdAt)} 发的这条</span></div>`;
const tellGone = () => `<h2>现在不能发通知</h2><div class="hint">这条招聘已经结束或撤掉了。</div>${btn('关闭', 'closeSheet', null, 'block')}`;

SHEETS.tell = s => {
  const o = D.orders[s.id]; if (!o || !canPostPub(o.id)) return tellGone();
  return `<h2>发通知</h2>${tellHead(o)}
  <div class="fld"><textarea class="in" id="f-tell" data-f="tell" rows="4" maxlength="500" placeholder="例如：明天早上 9 点东门集合，带身份证">${esc(F('tell', ''))}</textarea></div>
  ${btn('下一步：看发给谁', 'tellNext', o.id, 'block')}
  ${btn('用通知单（面试、到岗时间地点）', 'tellTpl', o.id, 'sec block')}`;
};
SHEETS.tellOk = s => {
  const o = D.orders[s.id], x = ui.tell; if (!o || !x || x.oid !== o.id || !canPostPub(o.id)) return tellGone();
  const L = tellList(o.id);
  return `<h2>${L.length ? `发给这 ${L.length} 家中介` : '还没有中介接这单'}</h2>${tellHead(o)}
  ${L.length ? `<div class="grp telll">${L.map(r => `<div class="wk">${avatar(r.name)}<div class="t"><b>${esc(r.name)}</b><span>${r.st}</span></div></div>`).join('')}</div>` : '<div class="hint">现在发出去会记在这条招聘下面，之后接单的中介能看到。</div>'}
  <div class="card"><span class="meta">要发的内容</span><div class="tellpv">${esc(x.preview)}</div></div>
  <div class="btns">${btn('返回修改', 'tellBack', o.id, 'sec')}${sbtn(L.length ? `发给这 ${L.length} 家` : '发出去', 'tellSend', o.id, '', '发送中…')}</div>`;
};

const tellBlocked = () => { const st = curStaff(); return !!st && st.role === 'view'; };
const notice40 = sendNotice;
/* 私聊里发通知单：对象只有一家，直接发。发进订单群的：先看名单 */
sendNotice = async function (t, oid, aid, when) {
  if (aid) return notice40.apply(this, arguments);
  if (!canPostPub(oid)) return toast('现在不能发');
  const rows = ntRows(t, when).filter(r => r[1]).map(r => r[0] + '：' + r[1]);
  ui.tell = { oid, kind: 'tpl', t, when, preview: [t.title].concat(rows).join('\n') };
  openSheet('tellOk', { id: oid });
};

Object.assign(ACT, {
  openTag: oid => { const o = D.orders[oid]; if (!canPostPub(oid) || tellBlocked()) return toast('现在不能改'); openSheet('tagEdit', { id: oid, form: { tag: o.tag || '' } }); },
  tagSave: async oid => {
    if (!canPostPub(oid) || tellBlocked()) return toast('现在不能改');
    const tag = String(F('tag', '')).trim().slice(0, 8);
    if (tag && bannedHit(tag)) return toast('含有收费、押金类字样，平台不允许');
    await patch('orders', oid, { tag }); openSheet('postSet', { id: oid }); toast(tag ? '标签已保存' : '标签已去掉');
  },
  openTell: oid => {
    if (tellBlocked()) return toast('你是“只读”经办人，不能发通知');
    if (!canPostPub(oid)) return toast('这条招聘现在不能发通知');
    ui.tell = null; openSheet('tell', { id: oid });
  },
  tellNext: oid => {
    const text = String(F('tell', '')).trim(); if (!text) return toast('先写要通知什么');
    if (bannedHit(text)) return toast('含有收费、押金类字样，平台不允许向求职者收费');
    ui.tell = { oid, kind: 'text', text, preview: text };
    openSheet('tellOk', { id: oid });
  },
  tellTpl: oid => openSheet('notices', { id: oid }),
  tellBack: oid => {
    const x = ui.tell; ui.tell = null;
    if (x && x.kind === 'text') return openSheet('tell', { id: oid, form: { tell: x.text } });
    openSheet('notices', { id: oid });
  },
  tellSend: async oid => {
    const x = ui.tell; if (!x || x.oid !== oid) return closeSheet();
    if (tellBlocked() || !canPostPub(oid)) return toast('现在不能发');
    const n = tellList(oid).length;
    ui.tell = null;
    if (x.kind === 'tpl') await notice40(x.t, oid, undefined, x.when);
    else { await postMsg(oid, x.text); closeSheet(); ui.forceBottom = true; render(); }
    toast(n ? `已发给 ${n} 家中介` : '已发出，之后接单的中介能看到');
  }
});
guardAct(['tellSend', 'tagSave']);
