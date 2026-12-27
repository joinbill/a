/* =====================================================================
   第七版第六轮：企业群的权限
   1. 群类型：开放 / 邀请制（群里的内容群外看不到，企业点了推广的招聘照常展示，接了单的中介只看得到那一单、不进群，企业可以再邀请他）/ 封闭（群外什么都看不到，也不能申请，只能凭邀请码）
      只有封闭的群不能推广：推广按钮灰着，点一下说明原因；改成封闭时，正在推广的招聘自动撤回推广
   2. 入群门槛：不限 / 已认证 / 认证 + 到岗率良好 / 认证 + 到岗率优秀；达标可以自动通过，也可以仍要企业同意
      中介的“新人 / 一般 / 良好 / 优秀”按到岗记录算：不够 5 次记录的是新人，不给分数
   3. 邀请码：有效期、使用次数、重置（旧码立刻失效）、“用码后仍要我同意”
   4. 谁能看到这条招聘：全群 / 先给核心中介（几小时后再放开）/ 只给指定的中介
   5. 返费：没认证的中介看不到数字（“认证后可见”）；群成员和已接单的中介不受影响
   6. 新成员：只看在招的招聘和进群之后的群消息
   7. 移出：有进行中的单也能移出（已接的单和没结的对账不受影响）；移出并拉黑 = 他看不到你的任何招聘
   ===================================================================== */
const gType = e => (e && e.gtype) || 'open';
const gOpen = e => gType(e) === 'open';
const gPromoOK = e => gType(e) !== 'closed';        /* 开放和邀请制都能推广；只有封闭的群不能 */
const gateOf = e => ({ lvl: +((e && e.gate && e.gate.lvl) || 0), auto: !!(e && e.gate && e.gate.auto) });
const isCoreOf = (eid, aid) => !!((D.gmem || {})[gmId(eid, aid)] || {}).core;
const liveClaimN = (eid, aid) => vals('claims').filter(c => c.agentId === aid && c.entId === eid && (c.status === 'active' || c.status === 'closed')).length;

/* ---------- 中介的“新人 / 一般 / 良好 / 优秀”（按到岗记录；记录不够不给分数） ---------- */
function agentTier(a) {
  const r = a ? relOf(a) : { n: 0, arr: 0, rate: null };
  if (r.n < 5) return { k: 'new', t: '新人', n: r.n, rate: r.rate };
  if (r.n >= 10 && r.rate >= 90) return { k: 'top', t: '优秀', n: r.n, rate: r.rate };
  if (r.rate >= 80) return { k: 'good', t: '良好', n: r.n, rate: r.rate };
  return { k: 'mid', t: '一般', n: r.n, rate: r.rate };
}
const tierChip = a => { const t = agentTier(a); return chip(t.t + (t.n >= 5 ? ' · 到岗率 ' + t.rate + '%' : ''), t.k === 'top' || t.k === 'good' ? 'g' : ''); };
function gateCheck(a, e) {
  const g = gateOf(e), miss = [];
  if (g.lvl >= 1 && (!a || a.cert !== 'verified')) miss.push('先完成中介认证');
  if (g.lvl >= 2) {
    const t = agentTier(a), need = g.lvl === 3 ? { rate: 90, n: 10 } : { rate: 80, n: 5 };
    if (t.n < need.n) miss.push(`到岗记录还不够（要 ${need.n} 次，你现在 ${t.n} 次）`);
    else if (t.rate < need.rate) miss.push(`到岗率要 ${need.rate}% 以上（你现在 ${t.rate}%）`);
  }
  return { ok: !miss.length, miss };
}
const gateText = e => ['不限', '已认证的中介', '已认证，到岗率 80% 以上（至少 5 次记录）', '已认证，到岗率 90% 以上（至少 10 次记录）'][gateOf(e).lvl] || '不限';

/* ---------- 邀请码：有效期、次数、重置 ---------- */
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() { let s; do { s = 'Q' + Array.from({ length: 5 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join(''); } while (vals('ents').some(x => entCode(x) === s)); return s; }
const codeUses = e => vals('gmem').filter(g => g.entId === e.id && g.by === 'invite' && (g.cv || 0) === (e.codeVer || 0)).length;
function codeState(e) {
  if (e.gdis) return { ok: false, why: '这个群已经解散了' };
  if (e.codeExp && T() > e.codeExp) return { ok: false, why: '这个邀请码已经过期了，请向企业要新的' };
  if (e.codeMax && codeUses(e) >= e.codeMax) return { ok: false, why: '这个邀请码已经用完了，请向企业要新的' };
  return { ok: true };
}
function codeLine(e) {
  const bits = [];
  bits.push(e.codeExp ? (T() > e.codeExp ? '已过期' : Math.max(1, Math.ceil((e.codeExp - T()) / DAY)) + ' 天后过期') : '长期有效');
  bits.push(e.codeMax ? `已用 ${codeUses(e)}/${e.codeMax} 次` : `已用 ${codeUses(e)} 次，不限次数`);
  if (e.codeAsk) bits.push('用码后仍要你同意');
  return bits.join(' · ');
}

/* ---------- 谁能看到哪条招聘 ---------- */
function visState(o) { if (o.visTo && o.visTo.length) return 'some'; if (o.priorityUntil && o.priorityUntil > T() && (o.priorityAgents || []).length) return 'core'; return 'all'; }
const promoOff = o => !gPromoOK(D.ents[o.entId]) || !!(o.visTo && o.visTo.length);
function ordSeen(o, a) {
  if (!o || !a) return false;
  if (isBlocked(o.id, a.id)) return false;
  if (liveClaims(o.id).some(c => c.agentId === a.id)) return true;             /* 接了的单，一直看得到 */
  if ((D.ents[o.entId] || {}).gdis) return false;                              /* 群解散了：没接单的人看不到了 */
  if (!(o.status === 'open' && !isExpired(o))) return false;
  if (blocksEnt(a.id, o.entId)) return false;
  if (o.visTo && o.visTo.length && !o.visTo.includes(a.id)) return false;      /* 只给指定的中介 */
  if (!prio(o, a.id)) return false;                                            /* 核心中介先看的时间还没到 */
  if (isFull(a.id, o.entId)) return true;
  return !!o.pub && gPromoOK(D.ents[o.entId]);                                 /* 群外的人只看得到推广的招聘（封闭的群什么都不出去） */
}
const leftTxt = ts => { const m = Math.max(1, Math.ceil((ts - T()) / 60e3)); return m >= 90 ? Math.ceil(m / 60) + ' 小时' : m + ' 分钟'; };
function visLink(o) {
  const k = visState(o), t = k === 'some' ? `只有 ${o.visTo.length} 家能看` : k === 'core' ? `核心中介先看，还剩 ${leftTxt(o.priorityUntil)}` : '谁能看：全群';
  return `<span><button class="lnk" data-a="grpVisOpen" data-arg="${esc(o.id)}">${t} ›</button></span>`;
}
/* 发招聘页“更多设置”和招聘卡上的“谁能看”，是同一个选择器 */
function visPicker(e) {
  const mem = grpMembers(e.id); if (!mem.length) return '';
  const v = F('vis', 'all'), core = mem.filter(aid => isCoreOf(e.id, aid));
  let h = `<div class="fld"><label>谁能看到这条招聘</label>${opts('vis', [['all', '全群'], ['core', '先给核心中介'], ['some', '只给指定的中介']], 'all')}</div>`;
  if (v === 'core') h += `<div class="fld"><label>先给核心中介看多久</label>${opts('earlyH', [['2', '2 小时'], ['6', '6 小时'], ['24', '24 小时']], '2')}</div><div class="hint">${core.length ? `核心中介有 ${core.length} 家。时间到了还没满，再放给全群（要推广的话，也是从那时才推出去）。` : '你还没有标核心中介：到“邀请”里，给常合作的中介点“设为核心”。没标的话，这条发不出去。'}</div>`;
  if (v === 'some') h += `<div class="stack" style="gap:6px">${mem.map(aid => chk('vt_' + aid, esc(D.agents[aid].name), '', false)).join('')}</div><div class="hint">只有选中的中介能看到，不会推广到群外。</div>`;
  return h;
}
function visFields(e) {
  const v = F('vis', 'all'), mem = grpMembers(e.id), out = { visTo: [], priorityUntil: 0, priorityAgents: [] };
  if (v === 'core') { out.priorityUntil = T() + (+F('earlyH', '2') || 2) * 3600e3; out.priorityAgents = mem.filter(aid => isCoreOf(e.id, aid)); }
  if (v === 'some') out.visTo = mem.filter(aid => F('vt_' + aid, false));
  return out;
}
function visProblem(e) {
  const v = F('vis', 'all'), mem = grpMembers(e.id);
  if (v === 'core' && !mem.some(aid => isCoreOf(e.id, aid))) return '你还没有标核心中介。先到“邀请”里给常合作的中介点“设为核心”，或者选“全群”';
  if (v === 'some' && !mem.some(aid => F('vt_' + aid, false))) return '选一下要发给哪几家中介';
  return '';
}

/* ---------- 返费：没认证的中介看不到数字 ---------- */
const feeMasked = o => { if (sess.role !== 'agent' || !o || !o.fee) return false; const a = A(); return !!a && a.cert !== 'verified' && !isFull(a.id, o.entId) && !liveClaims(o.id).some(c => c.agentId === a.id); };
const feeShow = o => feeMasked(o) ? '认证后可见' : feeTxt(o.fee);
const FEE_RE = /(返费|返佣|返点|佣金|介绍费|推荐费|中介费|返)(?:[:：\u3000 \t]|每|一|个|月|天|日|小时|时|人|位|约|大概|按)*\d+(?:\.\d+)?[ \t\u3000]*(?:元|块钱?|rmb|RMB)?(?:[ \t\u3000]*(?:[\/／]|每|一|个)[ \t\u3000]*(?:人|位|小时|时|天|日|月))*(?:[，,、]?[ \t\u3000]*(?:连返|连续返)[ \t\u3000]*\d+[ \t\u3000]*(?:个)?月)?/g;
const FEE_RE2 = /\d+(?:\.\d+)?[ \t\u3000]*(?:元|块钱?)[ \t\u3000]*(?:[\/／]|每|一|个)?[ \t\u3000]*(?:人|位|小时|时|天|日|月)?[ \t\u3000]*的?[ \t\u3000]*(?:返费|返佣|佣金|介绍费|中介费|推荐费)/g;
const maskFeeText = t => String(t || '').replace(FEE_RE, '$1 认证后可见').replace(FEE_RE2, '返费 认证后可见');
(function () {
  const mb0 = moneyBlock;
  moneyBlock = function (o, role) {
    if (!feeMasked(o)) return mb0.apply(this, arguments);
    const cell = (k, v, sub, big) => `<div><span class="k">${k}</span><span class="v ${big ? 'g' : ''}">${v}</span><span class="s">${sub}</span></div>`;
    return `<div class="mny">${cell('工资 · 求职者拿', `<b class="num">${esc(o.pay.amount)}</b> 元/${esc(o.pay.unit)}`, '企业直接发给他', false)}${cell('返费 · 你赚', '<b>认证后可见</b>', '完成中介认证就能看到', true)}</div>`;
  };
  const pi0 = postInner;
  postInner = function (o) {
    const h = pi0.apply(this, arguments); if (!feeMasked(o)) return h;
    return h.replace(/(<div class="fpx">)([\s\S]*?)(<\/div>)/, (m, a, t, c) => a + maskFeeText(t) + c);
  };
  const ge0 = grpExcerpt;
  grpExcerpt = function (o) { const t = ge0.apply(this, arguments); return feeMasked(o) ? maskFeeText(t) : t; };
})();

/* ---------- 群外的人看到什么：邀请制 / 封闭的群，只有一页提示 ---------- */
function grpLockHTML(e) {
  const a = A(); if (!a || isFull(a.id, e.id) || gOpen(e)) return '';
  const inv = gType(e) === 'invite';
  return `<div class="gempty"><b>${inv ? '这是邀请制的群' : '这是封闭的群'}</b><p>群里的招聘和消息只有成员能看。${inv ? '你可以申请进群，或者向企业要邀请码。' : '只能凭企业给的邀请码进来。'}</p></div>`;
}

/* ---------- 企业：群设置 ---------- */
SHEETS.grpSet = () => {
  const e = E(); if (!e) return '';
  const g0 = gateOf(e), t = F('gt', gType(e)), lv = String(F('gl', String(g0.lvl))), auto = !!F('ga', g0.auto);
  const promoted = vals('orders').filter(o => o.entId === e.id && o.pub && o.status === 'open').length;
  const desc = { open: '推广的招聘，群外的中介也能看到；可以申请进群，也可以用邀请码。', invite: '群里的内容和没推广的招聘，群外的人看不到。你点了推广的招聘照常展示，中介接了这一单也不会进群，只看得到他接的这一单；你可以在“群成员”里邀请他进群。知道你名字的中介可以申请，也可以用邀请码。', closed: '群外的人看不到任何内容，也不能申请，只能凭你给的邀请码进来。' }[t];
  const warn = t === 'closed' && promoted ? alertBox(`有 <b>${promoted}</b> 条招聘正在推广，保存后会撤回推广，群外的中介就看不到了（已接单的中介不受影响）。`, 'w', 'alert') : '';
  const pend = t === 'closed' ? greqPending(e.id).length : 0;
  const lvDesc = ['任何人都能申请。', '只有已认证的中介能申请。', '已认证，而且到岗率 80% 以上、至少有 5 次到岗记录。记录不够的是“新人”，进不来。', '已认证，而且到岗率 90% 以上、至少有 10 次到岗记录。'][+lv];
  const gateBox = t === 'closed' ? '' : `${sech('谁能申请进群')}
  <div class="fld">${opts('gl', [['0', '不限'], ['1', '已认证'], ['2', '良好以上'], ['3', '优秀']], String(g0.lvl))}</div>
  <div class="hint">${esc(lvDesc)}${+lv >= 2 ? '刚上线时大家记录都少，条件定得太高会没人进得来，建议先选“已认证”。' : ''}</div>
  ${chk('ga', '达到条件就自动通过', '不勾：达到条件后，还要你点同意', g0.auto)}`;
  const dur = String(e.codeDur || '0');
  return `<h2>群设置</h2>
  ${sech('群类型')}
  <div class="fld">${opts('gt', [['open', '开放'], ['invite', '邀请制'], ['closed', '封闭']], gType(e))}</div>
  <div class="hint">${esc(desc)}${t === 'closed' ? '封闭的群不能推广。' : ''}</div>${warn}${pend ? alertBox(`有 ${pend} 家中介的申请还没处理，保存后会自动取消，并通知他们。`, 'w', 'alert') : ''}
  ${gateBox}
  ${sech('二维码和邀请码')}
  <div class="card flat" style="text-align:center"><b class="num" style="font-size:26px;letter-spacing:4px">${esc(entCode(e))}</b><div class="meta" style="margin-top:4px">${esc(codeLine(e))}</div></div>
  <div class="fld"><label>有效期</label>${opts('cdur', [['0', '长期有效'], ['7', '7 天'], ['30', '30 天']], dur)}</div>
  <div class="fld"><label>最多能用几次</label>${opts('cmax', [['0', '不限'], ['10', '10 次'], ['50', '50 次']], String(e.codeMax || 0))}</div>
  ${chk('cask', '用邀请码后，还要我同意', '防止邀请码被转发后，什么人都能进来', !!e.codeAsk)}
  ${F('_rc', false) ? `<div class="alert w">${ic('alert', 18)}<div>重置后，旧邀请码和旧二维码立刻失效，已经在群里的中介不受影响。<div class="btns" style="margin-top:8px">${sbtn('确定重置', 'grpCodeReset', null, 'sm', '稍等…')}${btn('不重置', 'grpCodeResetNo', null, 'sm sec')}</div></div></div>` : btn('重置邀请码', 'grpCodeReset', null, 'sec block')}
  ${sbtn('保存', 'grpSetSave', null, 'block', '保存中…')}`;
};
SHEETS.grpKick = s => {
  const e = E(), a = D.agents[s.aid]; if (!e || !a) return '';
  const live = liveClaimN(e.id, s.aid);
  return `<h2>移出「${esc(a.name)}」？</h2><div class="hint">移出后，他立刻看不到你群里的任何内容，也不能再用邀请码进来。你可以随时恢复。${live ? `他已经接的 ${live} 单和没结的对账不受影响，还能做完。` : ''}</div>
  ${sbtn('移出', 'grpKick', s.aid, 'block', '稍等…')}
  ${live ? '<div class="hint">他还有在做的单，暂时不能拉黑；单做完后可以再拉黑。</div>' : `${sbtn('移出并拉黑', 'grpKickBlack', s.aid, 'sec block', '稍等…')}<div class="hint">拉黑：他看不到你的任何招聘（包括推广的），也不能申请、不能用邀请码。</div>`}
  ${btn('取消', 'closeSheet', null, 'sec block')}`;
};
SHEETS.grpVis = s => {
  const e = E(), o = D.orders[s.id]; if (!e || !o) return '';
  const p = visPicker(e);
  return `<h2>谁能看到这条招聘</h2><div class="hint">「${esc(o.title)}」${areaOf(o) ? ' · ' + esc(areaOf(o)) : ''}。已经接了单的中介不受影响。</div>${p || '<div class="hint">群里还没有中介。</div>'}${p ? btn('保存', 'grpVisSave', o.id, 'block') : ''}`;
};

Object.assign(ACT, {
  openGrpSet: () => openSheet('grpSet', {}),
  grpPromoteHint: () => toast('封闭的群不能推广。要推广，先在群里点“群设置”改成开放或邀请制', 4200),
  grpSetSave: async () => {
    const e = E(); if (!e) return;
    const g0 = gateOf(e), t = F('gt', gType(e)), lv = +F('gl', String(g0.lvl)) || 0, auto = !!F('ga', g0.auto);
    const dur = String(F('cdur', String(e.codeDur || '0'))), max = +F('cmax', String(e.codeMax || 0)) || 0, ask = !!F('cask', !!e.codeAsk);
    const upd = { gtype: t, gate: { lvl: lv, auto }, codeMax: max, codeAsk: ask };
    if (dur !== String(e.codeDur || '0')) { upd.codeDur = dur; upd.codeExp = dur === '0' ? 0 : T() + (+dur) * DAY; }
    await patch('ents', e.id, upd);
    let msg = '已保存';
    if (t === 'closed') {
      const ps = vals('orders').filter(o => o.entId === e.id && o.pub);
      for (const o of ps) await patch('orders', o.id, { pub: false });
      if (ps.length) msg += `，${ps.length} 条招聘已撤回推广`;
    }
    if (t === 'closed') {
      for (const r of greqPending(e.id)) {
        await patch('greqs', r.id, { status: 'withdrawn', decidedAt: T() });
        notify('agent', r.aid, '这个群改成封闭的了', `「${e.name}」的群现在只能凭邀请进入，你的申请已经取消。`, `greq-no-${e.id}-${r.aid}-${T()}`, false);
      }
    }
    closeSheet(); toast(msg);
  },
  grpCodeResetNo: () => { ui.form._rc = 0; render(); },
  grpCodeReset: async () => {
    const e = E(); if (!e) return;
    if (!F('_rc', false)) { ui.form._rc = 1; return render(); }
    const dur = String(e.codeDur || '0');
    await patch('ents', e.id, { inviteCode: newCode(), codeVer: (e.codeVer || 0) + 1, codeExp: dur === '0' ? 0 : T() + (+dur) * DAY });
    ui.form._rc = 0; render(); toast('已重置：旧邀请码和旧二维码立刻失效，已经在群里的中介不受影响', 4200);
  },
  grpCore: async aid => {
    const e = E(); if (!e || !D.agents[aid]) return; const id = gmId(e.id, aid), g = (D.gmem || {})[id];
    if (g) await patch('gmem', id, { core: !g.core }); else await put('gmem', id, { entId: e.id, aid, at: T(), by: 'promo', core: true });
    toast(g && g.core ? '已取消核心' : '已设为核心：发新招聘时，可以选“先给核心中介看”');
  },
  grpKickAsk: aid => { if (!E() || !D.agents[aid]) return; openSheet('grpKick', { aid }); },
  grpKickBlack: async aid => {
    const e = E(); if (!e || !D.agents[aid]) return;
    if (hasF('be', e.id, aid)) { closeSheet(); return toast('他已经在黑名单里了'); }
    if (liveClaimN(e.id, aid)) return toast('他还有在做的单，暂时不能拉黑；单做完后可以再拉黑');
    await ACT.blockAgent(aid); closeSheet();
  },
  grpVisOpen: oid => {
    const o = D.orders[oid], e = E(); if (!o || !e || o.entId !== e.id) return;
    const f = { vis: visState(o), earlyH: '2' }; (o.visTo || []).forEach(aid => { f['vt_' + aid] = 1; });
    openSheet('grpVis', { id: oid, form: f });
  },
  grpVisSave: async oid => {
    const o = D.orders[oid], e = E(); if (!o || !e || o.entId !== e.id) return;
    const p = visProblem(e); if (p) return toast(p);
    const vf = visFields(e), upd = Object.assign({}, vf, { priSent: false });
    if (vf.visTo.length) upd.pub = false;
    await patch('orders', oid, upd);
    closeSheet(); toast('已保存');
    if (!vf.visTo.length && !(vf.priorityUntil > T())) broadcastNewOrder(Object.assign({}, o, vf, { pub: o.pub }), true);   /* 放开以后，之前看不到的中介收到提醒 */
  },
  grpFind: () => {
    const q = String(F('gq', '')).trim(); if (q.length < 2) return toast('至少输入企业名字的 2 个字');
    ui.gFind = { q, ids: vals('ents').filter(e => e.verify === 'verified' && gType(e) !== 'closed' && String(e.name).includes(q)).map(e => e.id) }; render();
  },
  grpPeek: eid => { ui.gFind = null; ACT.openGrp(eid); },
});
(function () {
  /* 发招聘：选了“先给核心中介 / 只给指定的中介”，但没有人可选，先拦一下，不要悄悄发给全群 */
  const pg0 = ACT.publishGo;
  ACT.publishGo = async function () { const e = E(); if (e) { const p = visProblem(e); if (p) return toast(p); } return pg0.apply(this, arguments); };
  /* 拉黑：同时移出群、撤掉他还没处理的申请 */
  const b0 = ACT.blockAgent;
  ACT.blockAgent = async function (aid) {
    const e = E(); if (!e) return b0.apply(this, arguments);
    const will = !hasF('be', e.id, aid) && !liveClaimN(e.id, aid);
    await b0.apply(this, arguments);
    if (will) {
      const g0 = (D.gmem || {})[gmId(e.id, aid)];
      if (!g0 || !g0.kicked) await put('gmem', gmId(e.id, aid), { entId: e.id, aid, at: T(), by: 'kick', kicked: true, was: (g0 && g0.by !== 'kick' && g0.by !== 'restore' ? g0.by : (g0 && g0.was)) || 'promo' });
      const r = greqOf(e.id, aid); if (r && r.status === 'pending') await patch('greqs', r.id, { status: 'withdrawn', decidedAt: T() });
    }
  };
  /* 中介：“加入企业群”里，没有邀请码可以按企业名字找群（封闭的群不出现） */
  const oj0 = ACT.openGrpJoin; ACT.openGrpJoin = function () { ui.gFind = null; return oj0.apply(this, arguments); };
  const j0 = SHEETS.grpJoin;
  SHEETS.grpJoin = function () {
    const h = j0.apply(this, arguments); if (!h) return h;
    const r = ui.gFind, rows = r ? (r.ids.length ? `<div class="grp">${r.ids.map(id => { const e = D.ents[id]; return `<button class="li" data-a="grpPeek" data-arg="${esc(id)}"><span class="t"><b>${esc(e.name)}</b><span>${gType(e) === 'invite' ? '邀请制的群 · 要申请或邀请码' : '开放的群'}</span></span>${ic('chevR', 18)}</button>`; }).join('')}</div>` : '<div class="hint">没有找到。封闭的群不会出现在这里，请向企业要邀请码。</div>') : '';
    return h + `${sech('没有邀请码？按企业名字找群')}${fld('企业名字', 'gq', { ph: '例如：恒安保安', r: 0 })}${btn('找群', 'grpFind', null, 'sec block')}${rows}`;
  };
})();

/* ---------- 核心中介先看的时间到了：把招聘放给全群，没收过提醒的中介补发一条 ---------- */
function sweepV23() {
  vals('orders').forEach(o => {
    if (o.priorityUntil && o.priorityUntil <= T() && !o.priSent && o.status === 'open' && (o.priorityAgents || []).length) {
      patch('orders', o.id, { priSent: true });
      if (!(o.visTo && o.visTo.length)) broadcastNewOrder(Object.assign({}, o, { priorityUntil: 0 }), true);
    }
  });
}
(function () { const sw = sweep; sweep = function () { sw.apply(this, arguments); sweepV23(); }; setInterval(sweepV23, 15000); })();
