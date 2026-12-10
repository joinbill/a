/* =====================================================================
   第八批：求职者登录折叠 · 人选头像/全选/批量删除 · 新增人选可展开 · 近照与证件重做
   · 置顶入口 · 通知单卡片 · 谁收到了可点 · 接单要求多选 · 带人接单
   ===================================================================== */

/* ---------- 一、防连点 / 防重复：点了立刻变“保存中…”，同一件事没做完不会再执行第二遍 ---------- */
const INFLIGHT = {};
const savingNow = (act, arg) => !!INFLIGHT[act + '|' + (arg == null ? '' : arg)];
const sbtn = (label, act, arg, cls, busyLabel, dis) => { const on = savingNow(act, arg); return btn(on ? (busyLabel || '保存中…') : label, act, arg, cls || '', on || dis ? 'disabled' : ''); };
function guardAct(names) {
  names.forEach(k => {
    const f = ACT[k]; if (!f || f.__g) return;
    const g = function (a) {
      const key = k + '|' + (a == null ? '' : a); if (INFLIGHT[key]) return;
      INFLIGHT[key] = 1; let r;
      try { r = f.apply(this, arguments); } catch (e) { delete INFLIGHT[key]; throw e; }
      if (r && r.then) { render(); return r.finally(() => { delete INFLIGHT[key]; schedule(); }); }
      delete INFLIGHT[key]; return r;
    };
    g.__g = 1; ACT[k] = g;
  });
}

/* ---------- 二、选填的“更多资料”：求职者登录、新增人选共用 ---------- */
const XKEYS = ['g', 'age', 'h', 'w', 'edu', 'city', 'want', 'exp'];
const moreToggle = (key, open, filled, sub) => `<button type="button" class="more ${open ? 'on' : ''}" data-a="togf" data-arg="${key}|0" aria-expanded="${open}"><span><b>${open ? '收起详细资料' : '展开填写详细资料'}</b><span class="meta">${open ? '选填，不填也能保存' : (sub || '选填：性别、年龄、身高、学历、想做什么')}${!open && filled ? '（已填 ' + filled + ' 项）' : ''}</span></span>${ic(open ? 'up' : 'down', 18, 2.4)}</button>`;
const xFilled = pre => XKEYS.filter(k => F(pre + k, '') !== '').length;
function xFields(pre) {
  return `<div class="fld"><label>性别</label>${opts(pre + 'g', [['男', '男'], ['女', '女']], '')}</div>
  <div class="two">${fld('年龄', pre + 'age', { type: 'number', im: 'numeric', ph: '岁' })}${fld('身高（cm）', pre + 'h', { type: 'number', im: 'numeric', ph: 'cm' })}</div>
  <div class="two">${fld('体重（kg）', pre + 'w', { type: 'number', im: 'numeric', ph: 'kg' })}${fld('现居地', pre + 'city', { ph: '例如：东莞', max: 12 })}</div>
  <div class="fld"><label>学历</label>${opts(pre + 'edu', EDU.map(x => [x, x]), '')}</div>
  ${fld('想做什么', pre + 'want', { ph: '例如：电子厂普工、保安', max: 30 })}
  ${fld('工作经历', pre + 'exp', { area: true, rows: 2, max: 120, ph: '例如：电子厂 2 年、做过叉车' })}`;
}
function xInfo(pre) {
  const age = F(pre + 'age', ''), h = F(pre + 'h', ''), wt = F(pre + 'w', '');
  if (age !== '' && !(+age >= 14 && +age <= 80)) { toast('年龄请填 14～80'); return false; }
  if (h !== '' && !(+h >= 100 && +h <= 230)) { toast('身高请填 100～230'); return false; }
  if (wt !== '' && !(+wt >= 30 && +wt <= 200)) { toast('体重请填 30～200 公斤'); return false; }
  const city = F(pre + 'city', '').trim(), want = F(pre + 'want', '').trim(), exp = F(pre + 'exp', '').trim();
  if (bannedHit([city, want, exp].join(' '))) { toast('里面有不能出现的词，请改一下'); return false; }
  const o = { gender: F(pre + 'g', '') || null, age: age === '' ? null : +age, height: h === '' ? null : +h, weight: wt === '' ? null : +wt, edu: F(pre + 'edu', '') || null, city: city || null, want: want || '', exp: exp || null };
  return Object.keys(o).some(k => o[k]) ? o : null;
}
function wLoginMore() {
  const open = !!F('wl_open', false);
  return moreToggle('wl_open', open, xFilled('wl_')) + (open ? `<div class="morebox">${xFields('wl_')}<div class="hint">这些资料只有你的中介能看到；报给企业时，企业要什么才给什么。</div></div>` : '');
}
function wLoginInfo() { return xInfo('wl_'); }

/* ---------- 三、我的人选：头像 · 全选 · 批量删除 ---------- */
const pAv = (p, cls) => { const m = p && p.photo && D.media[p.photo]; return m && okImg(m.data) ? `<span class="av ${cls || ''}"><img src="${m.data}" alt=""></span>` : `<span class="av ${cls || ''}">${esc(String(pname(p) || '?').slice(0, 1))}</span>`; };
const psel = () => { const k = skey(); if (!ui.psel || ui.psel.k !== k) ui.psel = { k, on: false, ids: {} }; return ui.psel; };
function pplVisible(a) {
  const all = myPeople(a), seg = ui.seg.ppl || 'all', st = {};
  all.forEach(p => { st[p.id] = pplState(a, p); });
  const free = all.filter(p => !st[p.id].busy), busy = all.filter(p => st[p.id].busy);
  return { all, st, free, busy, seg, list: seg === 'free' ? free : seg === 'busy' ? busy : all };
}
function peoplePage(a) {
  const V = pplVisible(a), { all, st, free, busy, seg, list } = V, S = psel(), on = S.on;
  const fc = (k, t, n) => `<button class="fc ${seg === k ? 'on' : ''}" data-a="seg" data-arg="ppl|${k}">${t} ${n}</button>`;
  const text = p => `<span class="t"><b>${esc(pname(p))} ${chip(esc(st[p.id].t), st[p.id].k)}</b><span>${esc(p.phone)} · ${SRC_TXT[p.from] || '手动加的'}${p.want ? ' · 想做：' + esc(p.want) : ''}${trackTxt(a.id, p) ? ' · ' + trackTxt(a.id, p) : ''}</span>${a.vip && trackAll(p.phone) ? `<span class="meta" style="color:var(--bad-ink)">平台上有 ${trackAll(p.phone)} 次没到岗记录</span>` : ''}</span>`;
  const row = p => on
    ? `<button class="li" data-a="psTog" data-arg="${esc(p.id)}"><span class="ckx ${S.ids[p.id] && !st[p.id].busy ? 'on' : ''} ${st[p.id].busy ? 'off' : ''}">${S.ids[p.id] && !st[p.id].busy ? ic('check', 14, 3.2) : ''}</span>${pAv(p)}${text(p)}</button>`
    : `<button class="li" data-a="openPplOne" data-arg="${esc(p.id)}">${pAv(p)}${text(p)}${ic('chevR', 18)}</button>`;
  return `${hdr('我的人选', all.length ? `共 ${all.length} 人，${free.length} 人空闲` : '录一次，接哪个单都能直接用', bellBtn())}
  ${on ? '' : tip('agent-ppl', '把手上的求职者录进来，一次就够。以后接任何单，直接勾选，不用再打字。')}
  ${on ? '' : `<div class="btns">${btn(ic('plus', 18) + '加一个人', 'openPplAdd', null, '')}${btn(ic('file', 18) + '粘贴一段话', 'openPplPaste', null, 'sec')}</div>
  <button class="card chatlink" data-a="openPplInvite"><span class="ci">${ic('image', 22)}</span><span class="sp"><b>让求职者自己填</b><span class="meta ell">发二维码给求职者，他自己填，你不用打字</span></span>${ic('chevR', 18)}</button>`}
  ${all.length ? `<div class="fcw"><div class="fch">${fc('all', '全部', all.length)}${fc('free', '空闲', free.length)}${fc('busy', '在忙', busy.length)}</div><button class="lnk selbtn" data-a="psMode">${on ? '完成' : '选择'}</button></div>` : ''}
  ${on ? `<div class="hint">点人就能勾选，选好后点下面的“删除”。正在报名中的人不能删。</div>` : ''}
  ${list.length ? `<div class="grp">${list.map(row).join('')}</div>`
    : empty(all.length ? '这个分类里没有人' : '还没有录入求职者', all.length ? '' : '例如：点“粘贴一段话”，把“张三 13800000001，李四 13800000002”贴进来，一次录几十个')}`;
}
function pplBar(a) {
  const S = psel(); if (!S.on) return '';
  const V = pplVisible(a), del = V.list.filter(p => !V.st[p.id].busy), sel = del.filter(p => S.ids[p.id]), allOn = del.length > 0 && sel.length === del.length;
  return `<div class="selbar"><button class="btn sec sm" data-a="psAll" ${del.length ? '' : 'disabled'}>${allOn ? '取消全选' : '全选 ' + del.length}</button><span class="n">已选 <b>${sel.length}</b> 人</span><button class="btn bad sm" data-a="psDel" ${sel.length ? '' : 'disabled'}>删除${sel.length ? ' ' + sel.length + ' 人' : ''}</button></div>`;
}
async function delPerson(p) {
  const ms = [p.photo, p.idFront, p.idBack].concat(p.idImgs || []).concat(Object.values(p.certs || {})).filter(Boolean);
  for (const m of Array.from(new Set(ms))) if (D.media[m]) { try { await del('media', m); } catch (e) { } }
  await del('people', p.id);
}
SHEETS.pplDelMany = s => {
  const L = (s.ids || []).map(id => D.people[id]).filter(Boolean);
  if (!L.length) return '<h2>没有要删的人</h2>';
  return `<h2>删除 ${L.length} 人？</h2>${alertBox('删除后，他们的名字、手机号、照片和资料都会清掉，不能恢复。已经报给企业的记录不受影响。', 'b', 'alert')}
  <div class="grp">${L.slice(0, 6).map(p => `<div class="li">${pAv(p)}<span class="t"><b>${esc(pname(p))}</b><span>${esc(p.phone)}</span></span></div>`).join('')}${L.length > 6 ? `<div class="li"><span class="t"><span>还有 ${L.length - 6} 人</span></span></div>` : ''}</div>
  <div class="btns">${btn('再想想', 'closeSheet', null, 'sec')}${sbtn('删除 ' + L.length + ' 人', 'pplDelManyGo', '', 'bad', '正在删除…')}</div>`;
};
Object.assign(ACT, {
  psMode: () => { const S = psel(); S.on = !S.on; S.ids = {}; render(); },
  psTog: id => { const a = A(), p = D.people[id]; if (!a || !p) return; if (pplState(a, p).busy) return toast('这个人正在报名中，不能删'); const S = psel(); S.ids[id] = !S.ids[id]; render(); },
  psAll: () => { const a = A(); if (!a) return; const V = pplVisible(a), S = psel(), del = V.list.filter(p => !V.st[p.id].busy), allOn = del.length && del.every(p => S.ids[p.id]); del.forEach(p => { S.ids[p.id] = !allOn; }); render(); },
  psDel: () => {
    const a = A(); if (!a) return; const V = pplVisible(a), S = psel();
    const ids = V.list.filter(p => !V.st[p.id].busy && S.ids[p.id]).map(p => p.id); if (!ids.length) return toast('先勾选要删的人');
    openSheet('pplDelMany', { ids });
  },
  pplDelManyGo: async () => {
    const a = A(), ids = (ui.sheet && ui.sheet.ids) || []; if (!a) return; let n = 0, skip = 0;
    for (const id of ids) { const p = D.people[id]; if (!p || p.agentId !== a.id) continue; if (pplState(a, p).busy) { skip++; continue; } await delPerson(p); n++; }
    ui.psel = null; closeSheet(); toast(n ? `已删除 ${n} 人${skip ? '，另有 ' + skip + ' 人正在报名中没删' : ''}` : '这些人正在报名中，没有删');
  },
  pplDel: async id => {
    const a = A(), p = D.people[id]; if (!a || !p || p.agentId !== a.id) return;
    if (pplState(a, p).busy) return toast('这个人正在报名中，先处理完那一单再删');
    await delPerson(p); closeSheet(); toast('已删除');
  }
});
(function () {
  const o0 = SHEETS.pplOne;
  SHEETS.pplOne = s => {
    const h = o0(s), p = D.people[s.id]; if (!p) return h;
    return h.replace(/^<h2>[\s\S]*?<\/h2>/, `<div class="rowx" style="gap:12px;margin-bottom:10px">${pAv(p, 'lg')}<h2 style="margin:0">${esc(pname(p))}</h2></div>`);
  };
})();

/* ---------- 四、新增人选：先写名字手机号，需要的话展开填详细资料 ---------- */
SHEETS.pplAdd = () => {
  const open = !!F('pa_open', false);
  return `<h2>新增人选</h2><div class="hint">先写名字，再写手机号，两个都要填。</div>
  ${fld('名字', 'pnm', { ph: '例如：张三', max: 10 })}${fld('手机号', 'pph', { im: 'numeric', max: 11, ph: '11 位手机号' })}
  ${moreToggle('pa_open', open, xFilled('pa_'), '选填：性别、年龄、身高、学历、想做什么')}
  ${open ? `<div class="morebox">${xFields('pa_')}<div class="hint">资料先存在你的人选里。报给企业前，要先告诉本人、征得同意。</div></div>` : ''}
  ${sbtn('保存', 'pplAddGo', '', 'block')}`;
};
ACT.pplAddGo = async () => {
  const a = A(), ph = F('pph').trim(), nm = F('pnm').trim(); if (!a) return;
  if (!nm) return toast('先写名字');
  if (!isPhone(ph)) return toast('请填写 11 位手机号');
  if (bannedHit(nm)) return toast('名字里有不能出现的词');
  if (D.people[pplId(a.id, ph)]) return toast('这个号码已经在你的人选里了');
  const info = xInfo('pa_'); if (info === false) return;
  await upsertPerson(a.id, nm, ph, 'manual', info ? Object.assign({}, info, { infoAt: T() }) : undefined);
  closeSheet(); toast(info ? '已加入人选，资料也存好了' : '已加入人选');
};

/* ---------- 五、通知单卡片：时间大字、地点带地图、联系人可拨打 / 复制、带什么做标签 ---------- */
IC.copy = 'M9 9h11v11H9zM5 15V4h11';
IC.flame = 'M12 3c.5 3 4.5 5 4.5 9.5a4.5 4.5 0 0 1-9 0c0-1.7.8-3 1.8-4 .2 1.6 1 2.4 2 2.5C11.5 9 11 6 12 3z';
IC.trash = 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13';
const NT_ICON = { interview: 'users', onboard: 'briefcase', cancel: 'alert', other: 'info' };
const NT_KEYS = ['方式', '时间', '地点', '会议号', '电话', '来电号码', '联系人', '联系', '带什么', '说明'];
const telRaw = p => String(p || '').replace(/[^\d+]/g, '');
function noticeCardHTML(m) {
  const c = m.card || {}, ty = NT_TYPES[c.ntype] ? c.ntype : 'other', o = D.orders[m.oid] || {};
  const R = {}, rest = [];
  rowsOf(m).forEach(r => { if (NT_KEYS.includes(r[0])) { if (R[r[0]] == null) R[r[0]] = r[1]; } else rest.push(r); });
  const label = c.must ? '订单必看' : ty === 'interview' && NT_MODES[c.mode] ? NT_MODES[c.mode][0] : NT_TYPES[ty][0];
  const phone = R['电话'] || R['来电号码'] || '', who = R['联系人'] || '';
  const row = (icn, inner, tail) => `<div class="ntr">${ic(icn, 18, 1.8)}<span class="v">${inner}</span>${tail || ''}</div>`;
  const body = [];
  if (R['时间']) body.push(`<div class="ntw">${ic('clock', 20, 2)}<b>${esc(R['时间'])}</b></div>`);
  if (R['方式'] && c.mode && c.mode !== 'off') body.push(`<div class="ntsub">${esc(R['方式'])}</div>`);
  if (R['地点']) body.push(row('pin', esc(R['地点']), c.addr ? `<a class="ntbtn" href="${esc(mapUrl(c))}" target="_blank" rel="noopener" data-a="noop">${ic('map', 14, 2)}地图</a>` : ''));
  if (R['会议号']) body.push(row('link', `<small>会议号</small>${esc(R['会议号'])}`, `<button type="button" class="ntbtn" data-a="copyTxt" data-arg="${esc(R['会议号'])}">${ic('copy', 14, 2)}复制</button>`));
  if (who || phone) body.push(row('user', `${who ? `<b>${esc(who)}</b>` : ''}${phone ? `${who ? '<br>' : ''}<a class="tel" href="tel:${esc(telRaw(phone))}">${ic('phone', 14)}${esc(phone)}</a>` : ''}`, phone ? `<button type="button" class="ntbtn" data-a="copyTxt" data-arg="${esc(phone)}">${ic('copy', 14, 2)}复制</button>` : ''));
  else if (R['联系']) body.push(row('user', esc(R['联系'])));
  if (R['带什么']) body.push(row('briefcase', `<small>需要带</small><span class="ntg">${R['带什么'].split(/[、，,;；\s]+/).filter(Boolean).map(t => `<span class="ntag">${esc(t)}</span>`).join('')}</span>`));
  rest.forEach(r => body.push(`<div class="cr"><span class="k">${esc(r[0])}</span><span class="v">${esc(r[1])}</span></div>`));
  if (R['说明']) body.push(`<div class="ntn">${esc(R['说明'])}</div>`);
  const acks = noticeAcks(m); let foot = '';
  if (sess.role === 'ent') {
    const total = m.ch === 'dm' ? 1 : members(m.oid).length;
    foot = `<button type="button" class="ntf" data-a="openNoticeView" data-arg="${esc(m.id)}"><span>已收到 <b>${acks.length}</b>/${total}</span><span class="meta">${acks.length >= total && total ? '都收到了' : '看谁没收到、提醒 ›'}</span></button>`;
  } else if (sess.role === 'agent' && A()) {
    const me = A().id, mine = D.replies[ackId(m.id, me)];
    const n = vals('signups').filter(g => g.agentId === me && g.orderId === m.oid && ['signup', 'recommended'].includes(g.status) && !g.spare && g.remind).length;
    const fw = D.replies[ackId(m.id, me) + '-fw'];
    foot = `<div class="ntf2">${mine ? `<div class="ntok">${ic('check', 16, 3)}已收到</div>` : btn(c.must ? '我已看完，知道了' : '收到', c.must ? 'mustAck' : 'noticeAck', m.id, 'block')}${n && !fw && !c.must ? btn('通知我报的 ' + n + ' 人', 'noticeFwd', m.id, 'sec sm block') : fw ? `<div class="ntok">${ic('check', 16, 3)}已通知求职者</div>` : ''}</div>`;
  }
  return `<div class="mc ntc"><div class="nth ${ty}"><span class="ntl">${ic(NT_ICON[ty], 16, 2)}${esc(label)}</span>${o.title ? `<span class="nto">${esc(o.title)}</span>` : ''}</div><div class="ntb"><div class="ntt">${esc(c.title)}</div>${body.join('')}</div>${foot}</div>`;
}
ACT.copyTxt = t => copyText(String(t || ''), '已复制');

/* ---------- 六、谁收到了：可点（进私聊）、没收到的可以点“提醒” ---------- */
const REMIND_GAP = 30 * 60e3;
const remindOf = (m, aid) => (m.reminds || {})[aid] || null;
SHEETS.noticeView = s => {
  const m = D.msgs[s.id]; if (!m) return '<h2>这条通知不在了</h2>';
  const c = m.card || {}, acks = noticeAcks(m), ids = m.ch === 'dm' ? [m.aid] : members(m.oid), isE = sess.role === 'ent';
  const gotAt = aid => { const r = D.replies[ackId(m.id, aid)]; return r ? r.at : 0; };
  const pend = ids.filter(aid => !gotAt(aid)), canAll = pend.filter(aid => { const r = remindOf(m, aid); return !r || T() - r.at >= REMIND_GAP; });
  const rowOf = aid => {
    const a = D.agents[aid] || {}, at = gotAt(aid), r = remindOf(m, aid), cool = r && T() - r.at < REMIND_GAP;
    const sub = at ? hm(at) + ' 点了收到' : `${ago(m.createdAt)}发出 · 还没点收到${r ? ' · ' + ago(r.at) + '提醒过' + (r.n > 1 ? '（共 ' + r.n + ' 次）' : '') : ''}`;
    return `<div class="li nr"><button type="button" class="nrm" data-a="ntOpenDm" data-arg="${esc(m.oid + '|' + aid)}" aria-label="私聊 ${esc(a.name || '')}">${avatar(a.name || '中介')}<span class="t"><b>${esc(a.name || '中介')}</b><span>${esc(sub)}</span></span></button>${at ? chip('已收到', 'g') : `<button type="button" class="btn sm ${cool ? 'sec' : ''}" data-a="ntRemind" data-arg="${esc(m.id + '|' + aid)}" ${cool ? 'disabled' : ''}>${ic('bell', 16, 2)}${cool ? '已提醒' : '提醒'}</button>`}</div>`;
  };
  const rows = rowsOf(m).map(rowLi).join('') + (c.addr ? li('地图', mapLink(c)) : '');
  return `<h2>${esc(c.title)}</h2><div class="grp">${rows}</div>
  ${isE ? `${sech('谁收到了', `${acks.length}/${ids.length}`)}<div class="hint">点名字可以私聊 ta；还没点“收到”的，点“提醒”会给 ta 发一条消息。</div>
  <div class="grp">${ids.map(rowOf).join('') || '<div class="li"><span class="t"><span>群里还没有中介</span></span></div>'}</div>
  ${pend.length > 1 ? sbtn(`提醒还没收到的 ${canAll.length} 家`, 'ntRemindAll', m.id, 'sec block', '正在提醒…').replace('class="btn ', 'class="btn ') : ''}` : ''}`;
};
Object.assign(ACT, {
  ntOpenDm: a => { const [oid, aid] = String(a).split('|'); ui.sheet = null; ui.form = {}; ACT.openDm(oid + '|' + aid); },
  ntRemind: async a => {
    const [mid, aid] = String(a).split('|'), m = D.msgs[mid], e = E(), o = m && D.orders[m.oid]; if (!m || !e || !o || o.entId !== e.id) return;
    if (D.replies[ackId(mid, aid)]) return toast('ta 已经点过收到了');
    const r = remindOf(m, aid); if (r && T() - r.at < REMIND_GAP) return toast('刚提醒过，30 分钟后可以再提醒');
    const n = (r ? r.n : 0) + 1;
    await patch('msgs', mid, { reminds: Object.assign({}, m.reminds || {}, { [aid]: { at: T(), n } }) });
    notify('agent', aid, '企业提醒你看通知单', `「${o.title}」${(m.card || {}).title}：企业想确认你看到了，请点开点“收到”。`, null, false, { oid: m.oid, chat: m.ch === 'dm' ? 'dm' : 'pub', aid });
    say(m.oid, `企业提醒你查看通知单「${(m.card || {}).title}」，看完请点“收到”`, null, aid);
    toast('已提醒 ' + ((D.agents[aid] || {}).name || ''));
  },
  ntRemindAll: async mid => {
    const m = D.msgs[mid], e = E(), o = m && D.orders[m.oid]; if (!m || !e || !o || o.entId !== e.id) return;
    const ids = (m.ch === 'dm' ? [m.aid] : members(m.oid)).filter(aid => !D.replies[ackId(mid, aid)] && !(remindOf(m, aid) && T() - remindOf(m, aid).at < REMIND_GAP));
    if (!ids.length) return toast('刚都提醒过了，稍后再试');
    const next = Object.assign({}, m.reminds || {}); ids.forEach(aid => { next[aid] = { at: T(), n: (remindOf(m, aid) ? remindOf(m, aid).n : 0) + 1 }; });
    await patch('msgs', mid, { reminds: next });
    ids.forEach(aid => { notify('agent', aid, '企业提醒你看通知单', `「${o.title}」${(m.card || {}).title}：企业想确认你看到了，请点开点“收到”。`, null, false, { oid: m.oid, chat: m.ch === 'dm' ? 'dm' : 'pub', aid }); say(m.oid, `企业提醒你查看通知单「${(m.card || {}).title}」，看完请点“收到”`, null, aid); });
    toast('已提醒 ' + ids.length + ' 家');
  }
});

/* ---------- 七、加急置顶：放在订单页最显眼的位置，选天数，一点就生效 ---------- */
const BOOST_DAYS = [1, 3, 7];
const boosting = o => (o.topUntil || 0) > T();
function boostCard(o) {
  if (!o || o.status !== 'open' || isExpired(o) || orderLeft(o) < 1 && !boosting(o)) return '';
  if (boosting(o)) return `<div class="boost on"><span class="bi">${ic('flame', 22, 2)}</span><span class="bt"><b>置顶中</b><span>到 ${fmtDate(o.topUntil)} 结束，中介在单子列表第一眼就能看到</span></span><button type="button" class="btn sm sec" data-a="topGo" data-arg="${esc(o.id)}">取消</button></div>`;
  return `<button type="button" class="boost" data-a="topGo" data-arg="${esc(o.id)}"><span class="bi">${ic('flame', 22, 2)}</span><span class="bt"><b>订单想更快有人接？</b><span>加急置顶：排到单子列表最前面，更多中介先看到</span></span><span class="bgo">置顶</span></button>`;
}
SHEETS.boost = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const d = +F('bs_d', 3);
  return `<h2>加急置顶</h2><div class="boost-demo"><span class="bi">${ic('flame', 22, 2)}</span><span class="bt"><b>${esc(o.title)} ${chip('置顶', 'v')}</b><span>${esc(o.area)} · 招 ${o.qty} 人</span></span></div>
  <div class="hint">置顶后，这张单会排在中介“单子”列表的最前面，并带“置顶”标记。时间到了自动恢复，不用管；随时可以取消。</div>
  <div class="fld"><label>置顶几天</label><div class="opts">${BOOST_DAYS.map(n => `<button type="button" class="op ${d === n ? 'on' : ''}" data-a="setf" data-arg="bs_d|${n}">${n} 天</button>`).join('')}</div></div>
  <div class="grp">${li('费用', '测试期免费（正式版按天收费）')}${li('结束时间', fmtDate(T() + d * DAY))}</div>
  ${sbtn('确定置顶 ' + d + ' 天', 'boostGo', o.id + '|' + d, 'block', '正在置顶…')}`;
};
Object.assign(ACT, {
  topGo: async id => {
    const o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return;
    if (boosting(o)) { await patch('orders', id, { topUntil: null }); return toast('已取消置顶'); }
    openSheet('boost', { id, form: { bs_d: '3' } });
  },
  boostGo: async a => {
    const [id, d] = String(a).split('|'), o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return;
    const n = BOOST_DAYS.includes(+d) ? +d : 3;
    await patch('orders', id, { topUntil: T() + n * DAY }); closeSheet(); toast(`已置顶 ${n} 天（测试期免费）`);
  }
});
/* 置顶卡片已改成订单页标题右上角的“推广”按钮（见 v9.js） */

/* ---------- 八、照片和证件：一格一张，常用证件点一下就传 ---------- */
const CERT_COMMON = ['健康证', '学历证', '职业资格证', '驾驶证', '叉车证', '保安证', '厨师证'];
function certsSection(p, names, want) {
  const tile = (kind, label, id, need) => {
    const m = id && D.media[id], has = !!(m && okImg(m.data));
    return `<div class="ptw"><button type="button" class="ptile ${has ? 'has' : ''}" data-a="pplPic" data-arg="${esc(p.id + '|' + kind)}" aria-label="${esc(label)}">${has ? `<img src="${m.data}" alt="${esc(label)}"><span class="tg">${esc(label)} · 点一下更换</span>` : `<span class="ip">${ic('image', 26, 1.8)}<b>${esc(label)}</b><span>拍照 / 选图</span></span>`}${need && !has ? '<span class="need">企业要</span>' : ''}</button>${has ? `<button type="button" class="ptx" data-a="pplPicDel" data-arg="${esc(p.id + '|' + kind)}" aria-label="删除${esc(label)}">${ic('x', 14, 3)}</button>` : ''}</div>`;
  };
  const have = Object.keys(p.certs || {}), quick = CERT_COMMON.filter(c => !names.includes(c) && !have.includes(c)), oth = !!F('pi_oth', false);
  return `<div class="sub2">照片和证件 <span class="meta">（选填，企业要才用得上）</span></div>
  <div class="ptiles">${tile('photo', '本人近照', p.photo, false)}${names.map(n => tile('cert:' + n, n, (p.certs || {})[n], want.includes(n))).join('')}</div>
  <div class="meta" style="margin:10px 0 6px">还要传别的证件？点一下就能拍</div>
  <div class="qchips">${quick.map(c => `<button type="button" class="qch" data-a="pplPic" data-arg="${esc(p.id + '|cert:' + c)}">＋ ${esc(c)}</button>`).join('')}<button type="button" class="qch ${oth ? 'on' : ''}" data-a="togf" data-arg="pi_oth|0">＋ 其他证件</button></div>
  ${oth ? `<div class="qa"><div class="qa2"><input class="in" id="f-pi_cert" data-f="pi_cert" maxlength="10" placeholder="证件名称，例如：电工证" value="${esc(F('pi_cert', ''))}" autocomplete="off"><button type="button" class="btn sm" data-a="pplCertAdd" data-arg="${esc(p.id)}">${ic('image', 16)}拍照</button></div></div>` : ''}`;
}
ACT.pplPicDel = async a => {
  const k = String(a).indexOf('|'), pid = a.slice(0, k), kind = a.slice(k + 1), p = D.people[pid], me = A(); if (!p || !me || p.agentId !== me.id) return;
  let upd, mid;
  if (kind === 'photo') { mid = p.photo; upd = { photo: null }; }
  else if (kind.startsWith('cert:')) { const nm = kind.slice(5), c = Object.assign({}, p.certs || {}); mid = c[nm]; delete c[nm]; upd = { certs: c }; }
  else return;
  if (mid && D.media[mid]) await del('media', mid);
  await patch('people', pid, upd); await refreshInfo(pid, upd); toast('已删除');
};

/* ---------- 九、接单中介的要求：可多选 ---------- */
function tierPicker() {
  const cur = ui.form.tiers || [], none = !cur.length;
  const o = (k, t) => `<button type="button" class="op ${cur.includes(k) ? 'on' : ''}" data-a="tierTog" data-arg="${k}" role="checkbox" aria-checked="${cur.includes(k)}">${cur.includes(k) ? ic('check', 14, 3) + ' ' : ''}${t}</button>`;
  return `<div class="fld"><label>接单中介的要求（可多选）</label><div class="opts"><button type="button" class="op ${none ? 'on' : ''}" data-a="tierAny">${none ? ic('check', 14, 3) + ' ' : ''}不限</button>${o('licensed', '持证机构')}${o('biz', '个体户')}${o('solo', '个人推荐人')}</div>
  <div class="hint">${none ? '现在是“不限”：持证机构、个体户、个人推荐人都能接。' : '只有你勾的这几类中介能接这张单：' + cur.map(k => TSHORT[k]).join('、') + '。'}<br>持证机构 = 有人力资源服务许可证；个体户 = 有营业执照；个人推荐人 = 只做了身份证实名。</div></div>`;
}
Object.assign(ACT, {
  tierTog: k => { if (!TSHORT[k]) return; const L = (ui.form.tiers || []).slice(), i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else L.push(k); ui.form.tiers = L.length >= 3 ? [] : L; render(); },
  tierAny: () => { ui.form.tiers = []; render(); }
});
(function () {
  const fo = formOrder;
  formOrder = function () {
    const f = fo(), t = (ui.form.tiers || []).filter(k => TSHORT[k]);
    f.tiers = t.length && t.length < 3 ? t.slice() : null;
    f.minTier = !f.tiers || f.tiers.includes('solo') ? 'any' : f.tiers.includes('biz') ? 'biz' : 'licensed';
    f.needCands = !!F('needCands', false);
    return f;
  };
  const tb1 = tierBlock;
  tierBlock = function (a, o) {
    const L = needTiers(o);
    if (L && !L.includes(tierOf(a))) return `这家企业只接${L.map(k => TSHORT[k]).join('、')}的中介，你是${TSHORT[tierOf(a)]}。想接这类单，可以到“我的 → 中介认证”看能不能升级身份。`;
    return tb1(a, o);
  };
})();

/* ---------- 十、带人接单：企业要求“先带人、资料齐”才能接 ---------- */
function candReady(p, o) {
  const inf = infoSnap(p) || {}, miss = missNeed(o, inf).slice(), mm = mismatchOf(o, inf);
  needList(o).filter(needSens).forEach(k => { if (k === 'idno' && !p.idno) miss.push('身份证号'); if (k === 'idphoto' && !(p.idImgs && p.idImgs.length)) miss.push('身份证照片'); });
  if (needLate(o).length && !(p.consent || p.infoConsent)) miss.push('本人同意');
  return { miss, mm, ok: !miss.length && !mm.length };
}
const waitFor = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 2500)) { const r = fn(); if (r) return r; await sleep(60); } return fn(); };
(function () {
  const nr = needReqCard;
  needReqCard = function () {
    const h = nr(), mk = '确认到岗后平台自动清除。</div></div>';
    return h.includes(mk) ? h.replace(mk, '确认到岗后平台自动清除。</div>' + chk('needCands', '接单前先带人', '中介接单时就要选好人，上面勾的资料要填全，才接得了；接几个名额，以带来的人数为准。身份证只核对“有没有备好、本人同意”，不会在接单时给你。', false) + '</div>') : h;
  };
  const cg1 = ACT.claimGo;
  ACT.claimGo = function (id) {
    const o = D.orders[id], a = A();
    if (o && o.needCands && a && a.cert === 'verified' && !ui.cpOk) {
      const f = frozenInfo(a); if (f) return toast('连续 3 人没到岗，接新单暂停到 ' + fmtDate(f.until) + '，可联系运营申诉');
      const tb = tierBlock(a, o); if (tb) return toast(tb); const gb = gateBlock(a, o); if (gb) return toast(gb, 4500);
      return openSheet('claimPick', { id });
    }
    ui.cpOk = false; return cg1.apply(this, arguments);
  };
  const pc1 = poolCard;
  poolCard = function (o, a) { const h = pc1(o, a); return o.needCands ? h.replace('一手单</span>', '一手单</span>' + chip('先带人', 'i')) : h; };
})();
SHEETS.claimPick = s => {
  const o = D.orders[s.id], a = A(); if (!o || !a) return '';
  const left = orderLeft(o), mx = maxQty(a, left), all = myPeople(a);
  const sameEnt = p => vals('signups').some(g => g.agentId === a.id && g.phone === p.phone && g.entId === o.entId && LIVE.includes(g.status));
  const sel = all.filter(p => F('cp_' + p.id, false) && pplFit(a, p, o).ok && !sameEnt(p) && candReady(p, o).ok);
  const rows = all.map(p => {
    const ft = pplFit(a, p, o), r = candReady(p, o), why = !ft.ok ? ft.why : sameEnt(p) ? '这家企业已报过' : '';
    const text = `<span class="t"><b>${esc(pname(p))}</b><span>${esc(maskPhone(p.phone))}${r.ok && !why ? ' · 资料齐' : ''}${!why && ft.items.length ? ' · ' + esc(fitTxt(ft)) : ''}</span></span>`;
    if (why) return `<div class="li" style="opacity:.6">${pAv(p)}${text}${chip(why)}</div>`;
    if (!r.ok) return `<div class="li">${pAv(p)}<span class="t"><b>${esc(pname(p))}</b><span>${esc(maskPhone(p.phone))}</span><span style="margin-top:3px">${chip((r.miss.length ? '缺：' + esc(r.miss.join('、')) : '') + (r.miss.length && r.mm.length ? '；' : '') + (r.mm.length ? '不符：' + esc(r.mm.join('；')) : ''), r.miss.length ? 'w' : 'b')}</span></span>${r.miss.length ? `<button class="btn sm sec" data-a="openPplInfo" data-arg="${esc(p.id + '|' + o.id)}">补资料</button>` : ''}</div>`;
    const on = !!F('cp_' + p.id, false);
    return `<button type="button" class="li" data-a="togf" data-arg="cp_${esc(p.id)}|0"><span class="ckx ${on ? 'on' : ''}">${on ? ic('check', 14, 3.2) : ''}</span>${pAv(p)}${text}</button>`;
  }).join('');
  const need = ['姓名', '手机号'].concat(needOpen(o)), late = needLate(o), rp = reqParts(o.req);
  return `<h2>先带人，再接单</h2><div class="hint">「${esc(o.title)}」要求接单时先选好人。选几个人就接几个名额（这单你一次最多 ${mx} 个）。</div>
  <div class="grp">${li('每个人要有', esc(need.join('、')))}${late.length ? li('身份证类', `<span class="meta">${esc(late.join('、'))}：只核对你有没有存好、本人是否同意，不会现在给企业。到岗前企业申请、本人同意后才提交。</span>`) : ''}${rp.length ? li('招人要求', esc(rp.join(' · '))) : ''}</div>
  ${addRowHTML('cpAdd', o.id)}
  ${all.length ? `<div class="grp">${rows}</div>` : empty('人选里还没有人', '在上面写名字和手机号，点“新增”，再补资料')}
  ${declareBox(sel)}
  ${sel.length > mx ? alertBox(`这单你一次最多接 ${mx} 个，请少选几个。`, '', 'alert') : ''}
  ${sbtn(sel.length ? '带 ' + sel.length + ' 人接单' : '先选要带的人', 'claimPickGo', o.id, 'block', '正在接单…', !sel.length || sel.length > mx)}`;
};
Object.assign(ACT, {
  cpAdd: async oid => {
    const a = A(); if (!a) return; const ph = F('qa_ph', '').trim(), nm = F('qa_nm', '').trim();
    if (!nm) return toast('先写名字'); if (!isPhone(ph)) return toast('手机号要 11 位'); if (bannedHit(nm)) return toast('名字里有不能出现的词');
    const r = await upsertPerson(a.id, nm, ph, 'manual'); ui.form.qa_ph = ''; ui.form.qa_nm = ''; render(); toast(r.isNew ? '已新增，补齐资料后就能选' : '这个人已经在人选里');
  },
  claimPickGo: async oid => {
    const a = A(), o = D.orders[oid]; if (!a || !o) return;
    const sameEnt = p => vals('signups').some(g => g.agentId === a.id && g.phone === p.phone && g.entId === o.entId && LIVE.includes(g.status));
    const sel = myPeople(a).filter(p => F('cp_' + p.id, false) && pplFit(a, p, o).ok && !sameEnt(p) && candReady(p, o).ok);
    if (!sel.length) return toast('先选要带的人');
    const mx = maxQty(a, orderLeft(o)); if (sel.length > mx) return toast(`这单你一次最多接 ${mx} 个，请少选几个`);
    if (needDeclare(sel) && !F('declare', false)) return toast('请先勾选“已征得本人同意”');
    const picked = sel.map(p => ({ name: p.name, phone: p.phone, decl: needDeclare([p]) }));
    ui.form.qty = String(picked.length); ui.cpOk = true;
    const nv0 = JSON.stringify(ui.nav.agent);
    try { await ACT.claimGo(oid); } finally { ui.cpOk = false; }
    const top = (ui.nav.agent || [])[ui.nav.agent.length - 1], cid = top && top.p === 'claim' && JSON.stringify(ui.nav.agent) !== nv0 ? top.id : null;
    if (!cid) return;
    await waitFor(() => D.claims[cid], 3000);
    let ok = 0, dup = 0;
    for (const x of picked) { const r = await addSignup({ claimId: cid, name: x.name, phone: x.phone, from: 'agent', declared: x.decl }); if (!r.err) { ok++; if (r.dup) dup++; } }
    toast(`已接 ${picked.length} 个名额，${ok} 人已报名${dup ? `（其中 ${dup} 人 30 天内已被别家先报，已标记）` : ''}，接着“报给企业”`);
  }
});

/* ---------- 十一、统一加上“防重复点”：点一下就变“处理中…”，没做完不会再做第二遍 ---------- */
guardAct(['ntSave', 'ntSend', 'ntSendGo', 'ntDel', 'pplInfoSave', 'pplAddGo', 'pkAdd', 'cpAdd', 'pplPasteGo', 'pplDelManyGo', 'boostGo', 'claimGo', 'claimPickGo', 'sendCardsGo', 'publishGo', 'quickPublish', 'sendOrderGo', 'gaskGo', 'payGo', 'staffAdd', 'xferGo', 'gateSet', 'wRegGo', 'ntRemind', 'ntRemindAll']);
