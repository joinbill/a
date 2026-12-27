/* =====================================================================
   第 28 批：邀请制的群，接了单的中介不进群；企业可以主动邀请他进群
   · 邀请制：企业点了推广的招聘群外照常能看，接了这一单的中介只看得到这一单，不会自动进群。
   · 企业在“群成员”里看到“没进群”的中介，点“邀请进群”；对方在群底部点“加入”才算数，也可以“暂不加入”。
   ===================================================================== */
const INV_RETRY = 3 * DAY;      /* 同一家 3 天内只邀请一次 */
(function () {
  const s0 = greqState;
  greqState = function (eid, aid) {
    const r = greqOf(eid, aid), e = D.ents[eid];
    if (r && r.status === 'invited' && e && !e.gdis && !hasF('be', eid, aid) && !isFull(aid, eid)) {
      const g = (D.gmem || {})[gmId(eid, aid)];
      if (!(g && g.kicked)) return { k: 'invited', r };
    }
    return s0.apply(this, arguments);
  };
  const v0 = grpVisitorBar;
  grpVisitorBar = function (eid, a, hid) {
    const st = greqState(eid, a.id);
    if (st.k === 'invited') {
      const e0 = D.ents[eid] || {};
      return `<div class="cmp vb"><div class="hint">「${esc(e0.name)}」邀请你加入群，加入后能看到群里所有在招的招聘。</div><div class="vbb">${btn('暂不加入', 'grpInviteNo', eid, 'sm sec')} ${sbtn('加入', 'grpInviteYes', eid, 'sm', '稍等…')}</div></div>`;
    }
    return v0.apply(this, arguments);
  };
})();
Object.assign(ACT, {
  grpInviteAgent: async aid => {
    const e = E(), a = D.agents[aid]; if (!e || !a) return;
    if (e.gdis) return toast('群已经解散了，先重新开群');
    if (hasF('be', e.id, aid)) return toast('他在你的黑名单里，先解除拉黑');
    const g0 = (D.gmem || {})[gmId(e.id, aid)]; if (g0 && g0.kicked) return toast('他被你移出过，先在“已移出”里恢复');
    if (isFull(aid, e.id)) return toast('他已经在群里了');
    const r = greqOf(e.id, aid);
    if (r && r.status === 'pending') return toast('他已经申请进群了，在上面点“同意”就行');
    if (r && r.status === 'invited' && T() - (r.at || 0) < INV_RETRY) return toast('已经邀请过了，等他回复');
    const id = greqId(e.id, aid);
    await put('greqs', id, { id, entId: e.id, aid, at: T(), msg: '', status: 'invited', by: 'ent' });
    notify('agent', aid, '企业邀请你加入招聘群', `「${e.name}」邀请你加入他们的群，加入后能看到群里所有在招的招聘。`, `greq-inv-${e.id}-${aid}-${T()}`, false);
    toast('已邀请，他点“加入”后就进群了');
  },
  grpInviteYes: async eid => {
    const a = A(), e = D.ents[eid]; if (!a || !e) return; const r = greqOf(eid, a.id);
    if (!r || r.status !== 'invited') return toast('这个邀请已经失效了');
    const g0 = (D.gmem || {})[gmId(eid, a.id)];
    await put('gmem', gmId(eid, a.id), Object.assign({ entId: eid, aid: a.id, at: T(), by: 'invite', cv: -1, via: 'ent' }, (g0 && g0.core) || r.core ? { core: true } : {}));
    await patch('greqs', r.id, { status: 'approved', decidedAt: T() });
    notify('ent', eid, `${a.name} 接受了邀请`, `${a.name} 加入了你的招聘群。`, `greq-auto-${eid}-${a.id}-${T()}`, false);
    toast('已加入，现在能看到群里所有在招的招聘');
  },
  grpInviteNo: async eid => {
    const a = A(); if (!a) return; const r = greqOf(eid, a.id);
    if (!r || r.status !== 'invited') return;
    await patch('greqs', r.id, { status: 'declined', decidedAt: T() });
    toast('好的。以后想进群，可以申请或向企业要邀请码');
  }
});
guardAct(['grpInviteAgent', 'grpInviteYes']);
(function () {
  const n0 = noteDest;
  noteDest = function (n) {
    const m = String((n && n.id) || '').match(/^greq-inv-([^-]+)-([^-]+)-/);
    if (m) return { a: 'openGrp', arg: m[1], label: '去看看 ›' };
    return n0.apply(this, arguments);
  };
})();
