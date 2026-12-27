/* =====================================================================
   第 27 批：群成员有了明显入口；申请处理完，通知不再写“去处理”
   · 群页顶上的“N 家中介”现在能点：打开“群成员”，申请进群的在最上面，下面是成员（设为核心 / 移出）、已移出 / 已拉黑。
   · 进群申请处理完（同意、不同意、撤回）后，对应那条通知变成“已处理 · 看成员”；自动进群的那条本来没什么要处理的，写“看成员”。
   ===================================================================== */
function grpMemBody(e) {
  const mem0 = grpMembers(e.id), mem = rmArrange(mem0);
  const outs = vals('gmem').filter(g => g.entId === e.id && g.kicked && D.agents[g.aid]).map(g => ({ aid: g.aid, at: g.at, black: hasF('be', e.id, g.aid) }));
  vals('follows').forEach(f => { if (f.k === 'be' && f.from === e.id && D.agents[f.to] && !outs.some(x => x.aid === f.to)) outs.push({ aid: f.to, at: f.at, black: true }); });
  const rows = mem.length ? `<div class="grp">${mem.map(aid => {
    const a = D.agents[aid], got = sum(vals('claims').filter(c => c.agentId === aid && c.entId === e.id && c.status === 'active').map(c => c.qty)), core = isCoreOf(e.id, aid), tr = agentTier(a);
    const full = isFull(aid, e.id), r0 = greqOf(e.id, aid), invd = r0 && r0.status === 'invited' && T() - (r0.at || 0) < INV_RETRY;
    return `<div class="wk" style="flex-wrap:wrap">${avatarBtn(a.name, 'agent', a.id, '', 0)}<div class="t"><b>${esc(a.name)} ${core ? chip('核心', 'g') : ''}${got ? chip('接单 ' + got + ' 人', 'g') : ''}${full ? '' : chip('没进群', 'w')}</b><span>${a.cert === 'verified' ? '已认证' : '未认证'} · ${esc(tr.t)}${tr.n >= 5 ? '，到岗率 ' + tr.rate + '%' : ''}${full ? '' : '；只能看到推广的招聘和他接的单'}</span>${rmTagsOf(aid).length ? `<div class="rmtags">${rmTagChips(aid)}</div>` : ''}</div><div class="ac acx">${full ? btn(core ? '取消核心' : '设为核心', 'grpCore', aid, 'sm sec') : invd ? '<span class="meta">已邀请，等他回复</span>' : sbtn('邀请进群', 'grpInviteAgent', aid, 'sm', '稍等…')} ${btn('备注', 'openRmk', aid, 'sm sec')} ${btn('移出', 'grpKickAsk', aid, 'sm sec')}</div></div>`;
  }).join('')}</div>` : mem0.length ? empty('没有符合的中介', '再点一下上面选中的标签，就取消筛选了') : empty('群里还没有中介', '发出邀请码，或者把招聘“推广到群外”，接单的中介会自动进群');
  const out = outs.length ? `${sech('已移出 / 已拉黑', outs.length + ' 家')}<div class="grp">${outs.map(x => `<div class="wk" style="flex-wrap:wrap">${avatarBtn(D.agents[x.aid].name, 'agent', x.aid, '', 0)}<div class="t"><b>${esc(D.agents[x.aid].name)} ${x.black ? chip('已拉黑', 'b') : ''}</b><span>${x.black ? '看不到你的任何招聘，也不能申请' : ago(x.at) + '移出'}</span></div><div class="ac">${x.black ? btn('解除拉黑', 'blockAgent', x.aid, 'sm sec') : btn('恢复', 'grpUnkick', x.aid, 'sm sec') + ' ' + btn('拉黑', 'blockAgent', x.aid, 'sm sec')}</div></div>`).join('')}</div>` : '';
  return `${greqRowsHTML(e.id)}${sech('群成员', mem0.length + ' 家')}${rmFilterHTML(mem0)}${rows}${out}`;
}
SHEETS.grpMem = () => {
  const e = E(); if (!e) return '';
  return `<h2>群成员</h2><div class="hint">群里的中介互相看不到，也不能发言。这里可以设核心中介（新招聘先给他们看）、移出、拉黑。</div>${grpMemBody(e)}${btn('邀请中介进群', 'openGrpInvite', null, 'block')}`;
};
ACT.openGrpMem = () => { if (!E()) return; openSheet('grpMem', {}); };

(function () {
  const g0 = grpPage;
  grpPage = function () {
    const h = g0.apply(this, arguments);
    return typeof h === 'string' ? h.replace(/<small class="meta">(\d+) 家中介<\/small>/, '<button class="lnk gmcnt" data-a="openGrpMem">$1 家中介 ›</button>') : h;
  };
  const n0 = noteDest;
  noteDest = function (n) {
    const m = String((n && n.id) || '').match(/^greq-(new|auto)-([^-]+)-([^-]+)-/);
    if (m) {
      if (m[1] === 'auto') return { a: 'openGrpMem', arg: '', label: '看成员 ›' };
      const r = greqOf(m[2], m[3]);
      if (!(r && r.status === 'pending' && !isFull(m[3], m[2]))) return { a: 'openGrpMem', arg: '', label: '已处理 · 看成员 ›' };
    }
    return n0.apply(this, arguments);
  };
})();
