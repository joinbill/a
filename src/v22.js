/* =====================================================================
   第七版第五轮：没被邀请的中介可以主动“申请进群”，企业点同意才进
   - 看推广进来的中介：群底部有“申请进群”，可以留一句话介绍自己
   - 企业：群顶部多一条“N 家中介申请进群”，邀请页里有申请列表，同意 / 不同意；消息页那一行和通知里也有
   - 同意 → 成为完整成员（能看到“仅群内”的招聘）；不同意 → 7 天后才能再申请；一个中介同时最多 10 个待回复的申请
   - 数据放在 greqs：一对 企业×中介 一条，状态 pending / approved / rejected / withdrawn
   ===================================================================== */
const GREQ_MAX = 10, GREQ_RETRY = 7 * DAY;
const greqId = (eid, aid) => eid + '_' + aid;
const greqOf = (eid, aid) => (D.greqs || {})[greqId(eid, aid)] || null;
/* 等企业回复的申请（已经用邀请码进了群的不再算） */
const greqPending = eid => vals('greqs').filter(r => r.entId === eid && r.status === 'pending' && D.agents[r.aid] && !isFull(r.aid, eid)).sort((x, y) => (x.at || 0) - (y.at || 0));
const greqMine = aid => vals('greqs').filter(r => r.aid === aid && r.status === 'pending');
function greqState(eid, aid) {
  const g = (D.gmem || {})[gmId(eid, aid)], r = greqOf(eid, aid), e = D.ents[eid], a = D.agents[aid];
  if (e && e.gdis) return { k: 'dis' };
  if ((g && g.kicked) || hasF('be', eid, aid)) return { k: 'kicked' };
  if (isFull(aid, eid)) return { k: 'full' };
  if (r && r.status === 'pending') return { k: 'pending', r };
  if (r && r.status === 'rejected' && T() - (r.decidedAt || 0) < GREQ_RETRY) return { k: 'wait', left: Math.max(1, Math.ceil((GREQ_RETRY - (T() - (r.decidedAt || 0))) / DAY)) };
  if (greqMine(aid).length >= GREQ_MAX) return { k: 'max' };
  if (gType(e) === 'closed') return { k: 'closed' };
  const gc = gateCheck(a, e); if (!gc.ok) return { k: 'gate', miss: gc.miss };
  return { k: 'ok' };
}
async function greqCreate(e, a, msg) {
  const id = greqId(e.id, a.id);
  await put('greqs', id, { id, entId: e.id, aid: a.id, at: T(), msg, status: 'pending' });
  notify('ent', e.id, '有中介申请加入你的招聘群', `${a.name}（${a.cert === 'verified' ? '已认证' : '未认证'}）想加入你的群${msg ? '：“' + msg + '”' : ''}。`, 'greq-new-' + e.id + '-' + a.id + '-' + T(), false);
}

/* ---------- 中介：群底部的提示条 ---------- */
function grpVisitorBar(eid, a, hid) {
  const st = greqState(eid, a.id), e0 = D.ents[eid] || {}, t0 = gType(e0);
  const base = t0 === 'invite' ? '这是邀请制的群，这里只显示企业推广的招聘，其余只有成员能看' : t0 === 'closed' ? '这是封闭的群，只能凭企业的邀请进入' : `你是看推广进来的，这里只显示企业推广的招聘${hid ? `；还有 <b>${hid}</b> 条只在群里发的，有邀请码才能看` : ''}`;
  const code = btn('输入邀请码', 'openGrpJoin', null, 'sm sec');
  const bar = (hint, btns) => `<div class="cmp vb"><div class="hint">${hint}</div>${btns ? `<div class="vbb">${btns}</div>` : ''}</div>`;
  if (st.k === 'dis') return bar('这家企业的群已经解散了。你已接的单照常做，报人、到岗、对账和私聊都不受影响。', '');
  if (st.k === 'pending') return bar('已申请进群，等企业回复。同意后会通知你，就能看到群里所有的招聘。', btn('撤回申请', 'grpApplyCancel', eid, 'sm sec'));
  if (st.k === 'wait') return bar(`${base}。企业暂时没有同意你的申请，${st.left} 天后可以再申请。`, code);
  if (st.k === 'kicked') return bar('这家企业不再接受你进群，有疑问请联系企业。', '');
  if (st.k === 'max') return bar(`${base}。你有 ${GREQ_MAX} 个申请还在等回复，等企业处理后再申请新的。`, code);
  if (st.k === 'closed') return bar(`${base}。`, code);
  if (st.k === 'gate') return bar(`${base}。进群要求：${gateText(e0)}。你现在：${st.miss.join('；')}。`, code);
  return bar(`${base}，也可以申请进群${gateOf(e0).auto ? '（达到条件会自动加入）' : ''}。`, code + btn('申请进群', 'grpApplyOpen', eid, 'sm'));
}
SHEETS.grpApply = s => {
  const e = D.ents[s.eid]; if (!e) return '';
  const gc = gateCheck(A(), e), gl = gateOf(e);
  const cond = gl.lvl ? `<div class="card flat"><div class="meta">这家企业的进群要求</div><div style="margin-top:4px"><b>${esc(gateText(e))}</b></div><div class="meta" style="margin-top:4px">${gc.ok ? '你现在符合要求' : '你现在：' + esc(gc.miss.join('；'))}。${gl.auto && gc.ok ? '符合要求会自动加入。' : '符合要求后，还要等企业点同意。'}</div></div>` : (gl.auto ? '<div class="hint">这家企业设了自动通过，点发送就会加入。</div>' : '');
  return `<h2>申请加入「${esc(e.name)}」的群</h2><div class="hint">${gl.auto && gc.ok ? '发送后会自动加入，' : '企业同意后，'}你就能看到群里所有在招的招聘（包括只在群里发的），点“接这单”报名。看不到进群之前的群消息。</div>${cond}
  ${fld('一句话介绍（选填）', 'gmsg', { ph: '例如：做保安和仓库，手里常备 30 人', max: 60 })}
  <div class="hint">企业会看到你的中介名称、认证状态和这句话，看不到你的人选。</div>
  ${btn('发送申请', 'grpApplyGo', s.eid, 'block')}`;
};
/* 邀请码那一页里补一句：没有邀请码可以去申请 */
(function () {
  const j0 = SHEETS.grpJoin;
  SHEETS.grpJoin = function () { const h = j0.apply(this, arguments); return h ? h + `<div class="hint">没有邀请码？在“单子”里点开企业的招聘卡进群，点“申请进群”，企业同意后就能加入。</div>` : h; };
})();

/* ---------- 企业：群顶上的提醒条、邀请页里的申请列表 ---------- */
function greqBar(eid) { const n = greqPending(eid).length; return n ? `<button class="gq" data-a="openGrpInvite"><b>${n} 家中介申请进群</b><span>去处理 ›</span></button>` : ''; }
function greqRowsHTML(eid) {
  const list = greqPending(eid); if (!list.length) return '';
  return `${sech('申请进群', list.length + ' 家')}<div class="grp">${list.map(r => { const a = D.agents[r.aid], n = coopN(a.id, eid); return `<div class="wk" style="flex-wrap:wrap">${avatarBtn(a.name, 'agent', a.id, '', 0)}<div class="t"><b>${esc(a.name)} ${a.cert === 'verified' ? chip('已认证', 'g') : chip('未认证')} ${tierChip(a)}</b><span>${n ? '合作过 ' + n + ' 次 · ' : ''}${ago(r.at)}${r.msg ? '<br>“' + esc(r.msg) + '”' : ''}</span></div><div class="ac">${btn('不同意', 'grpReject', a.id, 'sm sec')} ${btn('同意', 'grpApprove', a.id, 'sm')}</div></div>`; }).join('')}</div>`;
}
(function () {
  const i0 = SHEETS.grpInvite;
  SHEETS.grpInvite = function () {
    const h = i0.apply(this, arguments), e = E(); if (!h || !e) return h;
    return h.replace('<div class="card flat"', greqRowsHTML(e.id) + '<div class="card flat"');
  };
})();

Object.assign(ACT, {
  grpApplyOpen: eid => {
    const a = A(), e = D.ents[eid]; if (!a || !e) return;
    const st = greqState(eid, a.id);
    if (st.k === 'pending') return toast('已经申请过了，等企业回复');
    if (st.k === 'wait') return toast('企业暂时没有同意，' + st.left + ' 天后可以再申请');
    if (st.k === 'max') return toast('你有 ' + GREQ_MAX + ' 个申请还在等回复，等企业处理后再申请');
    if (st.k === 'kicked') return toast('这家企业不再接受你进群');
    if (st.k === 'full') return toast('你已经在这个群里了');
    if (st.k === 'closed') return toast('这是封闭的群，只能凭企业的邀请进入');
    if (st.k === 'gate') return toast('还没达到进群要求：' + st.miss.join('；'));
    openSheet('grpApply', { eid });
  },
  grpApplyGo: async eid => {
    const a = A(), e = D.ents[eid]; if (!a || !e) return;
    if (e.verify !== 'verified') return toast('这家企业还没通过核验，暂时不能申请');
    if (greqState(eid, a.id).k !== 'ok') { closeSheet(); return toast('现在不能申请，请稍后再试'); }
    const msg = String(F('gmsg', '')).trim().slice(0, 60), id = greqId(eid, a.id);
    if (gateOf(e).auto) {   /* 企业设了“达标自动通过”：符合条件，直接成为完整成员，企业收到一条通知 */
      await put('greqs', id, { id, entId: eid, aid: a.id, at: T(), msg, status: 'approved', decidedAt: T(), auto: true });
      await put('gmem', gmId(eid, a.id), { entId: eid, aid: a.id, at: T(), by: 'apply' });
      notify('ent', eid, '有中介达到条件，已自动加入群', `${a.name}（${a.cert === 'verified' ? '已认证' : '未认证'}，${agentTier(a).t}）达到你设的进群条件，已自动加入${msg ? '：“' + msg + '”' : ''}。`, 'greq-auto-' + eid + '-' + a.id + '-' + T(), false);
      closeSheet(); return toast('已加入「' + e.name + '」的群，现在能看到群里所有在招的招聘');
    }
    await greqCreate(e, a, msg);
    closeSheet(); toast('申请已发给企业，同意后会通知你');
  },
  grpApplyCancel: async eid => {
    const a = A(); if (!a) return; const r = greqOf(eid, a.id); if (!r || r.status !== 'pending') return;
    await patch('greqs', r.id, { status: 'withdrawn', decidedAt: T() }); toast('已撤回申请');
  },
  grpApprove: async aid => {
    const e = E(), ag = D.agents[aid]; if (!e || !ag) return;
    const r = greqOf(e.id, aid); if (!r || r.status !== 'pending') return;
    const g = (D.gmem || {})[gmId(e.id, aid)];
    if (g && g.kicked) return toast('这家中介被你移出过，先到“已移出”里恢复');
    await put('gmem', gmId(e.id, aid), { entId: e.id, aid, at: T(), by: 'apply' });
    await patch('greqs', r.id, { status: 'approved', decidedAt: T() });
    notify('agent', aid, '企业同意你加入招聘群', `「${e.name}」同意了你的申请，现在能看到群里所有的招聘，点“接这单”就能报名。`, 'greq-ok-' + e.id + '-' + aid + '-' + T(), false);
    toast('已同意「' + ag.name + '」进群');
  },
  grpReject: async aid => {
    const e = E(), ag = D.agents[aid]; if (!e || !ag) return;
    const r = greqOf(e.id, aid); if (!r || r.status !== 'pending') return;
    await patch('greqs', r.id, { status: 'rejected', decidedAt: T() });
    notify('agent', aid, '企业暂时没有同意进群申请', `「${e.name}」暂时没有同意你的申请，${GREQ_RETRY / DAY} 天后可以再申请；有邀请码也可以直接加入。`, 'greq-no-' + e.id + '-' + aid + '-' + T(), false);
    toast('已回复「' + ag.name + '」');
  },
});

/* ---------- 通知点进去去哪 ---------- */
(function () {
  const n0 = noteDest;
  noteDest = function (n) {
    const m = String((n && n.id) || '').match(/^greq-(new|ok|no|auto)-([^-]+)-([^-]+)-/);
    if (m) {
      if (m[1] === 'new' || m[1] === 'auto') return { a: 'openGrpInvite', arg: '', label: '去处理 ›' };
      if (m[1] === 'ok') return { a: 'openGrp', arg: m[2], label: '进群看看 ›' };
      return { a: 'noteGo', arg: 'tab|agent|pool', label: '去看看别的单 ›' };
    }
    return n0.apply(this, arguments);
  };
})();
