/* =====================================================================
   二十五、第七版第八轮：解散群（进行中的订单和对账保留）、给某一位中介的专属邀请链接
   解散：
   - 有中介在做的订单：照常做完（报人、到岗确认、对账、收款记录、私聊都在）
   - 没人接的招聘：自动结束；等回复的进群申请：取消并通知
   - 邀请码、二维码、海报立刻作废；群里不能再发招聘和消息；没接单的中介看不到这个群了
   - 随时可以“重新开群”：换一个新的邀请码，原来的成员还在，结束了的招聘不会自己恢复
   专属邀请链接：
   - 给某一位中介单独做一条，只能用一次，用了就失效，用它进群不用再等企业同意
   - 企业能看出这条是给谁的、被谁用了；邀请码重置后，旧的专属链接一起失效
   ===================================================================== */
const gDis = e => !!(e && e.gdis);
function disStats(e) {
  const os = vals('orders').filter(o => o.entId === e.id && (o.status === 'open' || o.status === 'review'));
  const running = os.filter(o => o.status === 'open' && liveClaims(o.id).length), idle = os.filter(o => !running.includes(o));
  return { running, idle, mem: grpMembers(e.id).length, pend: greqPending(e.id).length };
}

SHEETS.grpDis = () => {
  const e = E(); if (!e) return '';
  if (gDis(e)) return `<h2>这个群已经解散了</h2><div class="hint">想继续招人，重新开群就行。会换一个新的邀请码，原来的成员还在。</div>${sbtn('重新开群', 'grpReopen', null, 'block', '稍等…')}`;
  const st = disStats(e), ask = !!F('_dis', false);
  return `<h2>解散这个群？</h2>
  <div class="hint">解散不会影响正在做的订单。</div>
  <div class="card flat"><b>会保留，照常做</b><div class="meta" style="margin-top:6px;line-height:1.7">· 有中介在做的订单（现在有 ${st.running.length} 张）：报人、到岗确认、对账、收款记录、私聊都在，做完为止<br>· 所有的历史记录</div></div>
  <div class="card flat"><b>会结束</b><div class="meta" style="margin-top:6px;line-height:1.7">· 没人接的招聘（现在有 ${st.idle.length} 条）自动结束<br>· 邀请码、二维码、海报立刻作废<br>· ${st.pend ? `${st.pend} 家等你回复的申请会取消，并通知他们<br>· ` : ''}群里不能再发招聘和消息，没接单的中介看不到这个群了；${st.mem} 家中介会收到通知</div></div>
  <div class="hint">之后想继续招人，点“重新开群”就行。</div>
  ${ask
    ? `<div class="alert w">${ic('alert', 18)}<div>确定解散吗？解散后你的群会变成只读。<div class="btns" style="margin-top:8px">${sbtn('确定解散', 'grpDissolve', null, 'sm bad', '稍等…')}${btn('再想想', 'grpDisNo', null, 'sm sec')}</div></div></div>`
    : btn('解散这个群', 'grpDisAsk', null, 'bad block')}`;
};

/* 群设置最下面：解散入口 */
(function () {
  const s1 = SHEETS.grpSet;
  SHEETS.grpSet = function () {
    const e = E(); if (e && gDis(e)) return SHEETS.grpDis();
    const h = s1.apply(this, arguments); if (!h) return h;
    return h + `<div class="hint" style="margin-top:14px">不想继续用这个群了？</div><button class="lnk" data-a="openGrpDis">解散这个群 ›</button>`;
  };
  const i1 = SHEETS.grpInvite;
  SHEETS.grpInvite = function () {
    const e = E(); if (e && gDis(e)) return `<h2>群已解散</h2><div class="hint">邀请码和二维码已经作废。重新开群后会换一个新的邀请码。</div>${sbtn('重新开群', 'grpReopen', null, 'block', '稍等…')}`;
    const h = i1.apply(this, arguments); if (!h || !e) return h;
    return h.replace(/(<button class="btn sec block" data-a="grpCopyInvite"[^>]*>[^<]*<\/button>)/, '$1' + pinvBlock(e));
  };
})();

/* ---------- 群解散后：群页、消息行、发招聘都按“只读”处理 ---------- */
(function () {
  const gp0 = grpPage;
  grpPage = function (eid) {
    let h = gp0.apply(this, arguments); const e = D.ents[eid]; if (!e || !gDis(e)) return h;
    const isE = sess.role === 'ent', n = e.gdisN || {};
    let ban;
    if (isE) {
      ban = `<div class="alert w gdisb">${ic('alert', 18)}<div><b>这个群已解散</b><br>${ago(e.gdis)}解散的。${n.kept ? `有中介在做的 ${n.kept} 张订单照常做，在“订单”里报人、确认到岗、对账。` : ''}想继续招人，重新开群就行：会换一个新的邀请码，原来的成员还在。<div style="margin-top:8px">${sbtn('重新开群', 'grpReopen', null, 'sm', '稍等…')}</div></div></div>`;
      h = h.replace(/<button class="lnk" data-a="openGrpSet">群设置<\/button>\s*/, '').replace(/<button class="lnk" data-a="openGrpInvite">[\s\S]*?<\/button>/, '').replace(/ <small class="meta">\d+ 家中介<\/small>/, ' <small class="meta">已解散</small>').replace(/<div class="gempty">[\s\S]*?<\/div>/, '');
    } else ban = `<div class="alert w gdisb">${ic('alert', 18)}<div><b>这家企业的群已解散</b><br>你已接的单照常做：报人、到岗确认、对账和私聊都不受影响。群里其他的招聘已经关闭。</div></div>`;
    return h.replace(/(<div class="(?:glive g2|chat gfeed)">)/, ban + '$1');
  };
  const ci0 = grpItemHTML;
  grpItemHTML = function (it) {
    let h = ci0.apply(this, arguments); const o = it && it.o; if (!o || sess.role !== 'ent') return h;
    if (gDis(D.ents[o.entId])) h = h.replace(/<button[^>]*data-a="(?:openPoster|openPostSet|grpPromote|grpUnpromote|openEdit|grpVisOpen)"[^>]*>[^<]*<\/button>/g, '');
    return h;
  };
  const gc0 = grpComposer;
  grpComposer = function (e) { return e && gDis(e) ? '' : gc0.apply(this, arguments); };
  const lk0 = grpLockHTML;
  grpLockHTML = function (e) { return e && gDis(e) ? `<div class="gempty"><b>这个群已经解散了</b><p>群里的招聘已经关闭，也不能再加入。想找新的单，去“单子”里看看。</p></div>` : lk0.apply(this, arguments); };
  const cp0 = chatsPage;
  chatsPage = function () {
    let h = cp0.apply(this, arguments);
    vals('ents').filter(gDis).forEach(e => { h = h.split(esc(e.name) + ' 的招聘群').join(esc(e.name) + ' 的招聘群（已解散）'); if (sess.role === 'ent' && E() && E().id === e.id) h = h.replace('我的招聘群', '我的招聘群（已解散）'); });
    return h;
  };
  const pg0 = ACT.publishGo;
  ACT.publishGo = async function () { const e = E(); if (e && gDis(e)) return toast('群已经解散了，先重新开群才能发招聘', 4000); return pg0.apply(this, arguments); };
  const np0 = ACT.openNewPost;
  ACT.openNewPost = function () { const e = E(); if (e && gDis(e)) return toast('群已经解散了，先重新开群才能发招聘', 4000); return np0.apply(this, arguments); };
  const gj0 = ACT.grpJoin;
  ACT.grpJoin = async function () {
    const code = String(F('jcode', '')).replace(/\s+/g, '').toUpperCase(), e = code && (vals('ents').find(x => entCode(x) === code) || (invOf(code) || {}).e);
    if (e && gDis(e)) return toast('这个群已经解散了');
    return gj0.apply(this, arguments);
  };
  const nd0 = noteDest;
  noteDest = function (n) {
    const m = String((n && n.id) || '').match(/^(gdis|gopen)-([^-]+)-/);
    if (m) return m[1] === 'gopen' ? { a: 'openGrp', arg: m[2], label: '进群看看 ›' } : { a: 'noteGo', arg: 'tab|agent|pool', label: '去看看别的单 ›' };
    return nd0.apply(this, arguments);
  };
})();

Object.assign(ACT, {
  openGrpDis: () => { ui.form = {}; openSheet('grpDis', {}); },
  grpDisAsk: () => { ui.form._dis = 1; render(); },
  grpDisNo: () => { ui.form._dis = 0; render(); },
  grpDissolve: async () => {
    const e = E(); if (!e || gDis(e)) return;
    const st = disStats(e), mem = grpMembers(e.id), live = {}; mem.forEach(aid => { live[aid] = liveClaimN(e.id, aid); });
    for (const o of st.idle) await patch('orders', o.id, { status: 'closed', closedBy: 'dissolve', closedAt: T() });
    for (const r of greqPending(e.id)) {
      await patch('greqs', r.id, { status: 'withdrawn', decidedAt: T(), note: 'dissolve' });
      notify('agent', r.aid, '这个群已经解散了', `「${e.name}」解散了招聘群，你的进群申请已经取消。`, `gdis-${e.id}-${r.aid}-${T()}`, false);
    }
    mem.forEach(aid => notify('agent', aid, `「${e.name}」解散了招聘群`, live[aid] ? `你已接的 ${live[aid]} 张订单照常做：报人、到岗确认、对账和私聊都不受影响。群里其他的招聘已经关闭。` : '群里的招聘已经关闭，之后不会再收到这个群的招聘。', `gdis-${e.id}-${aid}-${T()}`, false, { oid: 'g-' + e.id, chat: 'grp' }));
    await patch('ents', e.id, { gdis: T(), gdisN: { mem: mem.length, kept: st.running.length, closed: st.idle.length }, codeVer: (e.codeVer || 0) + 1 });
    ui.form = {}; ui.sheet = null; render();
    toast(`群已解散。有人在做的 ${st.running.length} 张订单照常做，没人接的 ${st.idle.length} 条已结束`, 5000);
  },
  grpReopen: async () => {
    const e = E(); if (!e || !gDis(e)) return;
    await patch('ents', e.id, { gdis: 0, inviteCode: newCode(), codeVer: (e.codeVer || 0) + 1, codeExp: 0, codeMax: 0, reopenedAt: T() });
    vals('gmem').filter(g => g.entId === e.id && !g.kicked && D.agents[g.aid]).forEach(g => notify('agent', g.aid, `「${e.name}」重新开了招聘群`, '你还是群成员，点进去看新的招聘。', `gopen-${e.id}-${g.aid}-${T()}`, false, { oid: 'g-' + e.id, chat: 'grp' }));
    ui.sheet = null; render(); toast('群重新开好了，邀请码已经换成新的。结束了的招聘不会自己恢复，需要的话重新发', 5000);
  },
});

/* ---------- 专属邀请链接 ---------- */
const PINV_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newInvTok() { let s; do { s = 'P' + Array.from({ length: 6 }, () => PINV_CH[Math.floor(Math.random() * PINV_CH.length)]).join(''); } while (vals('ents').some(x => entCode(x) === s || (x.invs && x.invs[s]))); return s; }
function invOf(code) { code = String(code || '').toUpperCase(); const e = vals('ents').find(x => x.invs && x.invs[code]); return e ? { e, inv: e.invs[code], tok: code } : null; }
function invState(e, tok) {
  const inv = (e.invs || {})[tok];
  if (!inv) return { ok: false, k: 'none', why: '这条邀请链接已经失效，请向企业要新的' };
  if (inv.void) return { ok: false, k: 'void', why: '这条邀请链接已经被企业作废了' };
  if ((inv.v || 0) !== (e.codeVer || 0)) return { ok: false, k: 'reset', why: '这条邀请链接已经失效（企业重置过邀请码），请向企业要新的' };
  if (inv.exp && T() > inv.exp) return { ok: false, k: 'exp', why: '这条邀请链接已经过期了，请向企业要新的' };
  if ((inv.used || 0) >= (inv.max || 1)) return { ok: false, k: 'used', why: '这条邀请链接已经被用过了（专属链接只能用一次），请向企业要新的' };
  return { ok: true, k: 'ok' };
}
function pinvBlock(e) {
  const invs = Object.entries(e.invs || {}).map(([k, v]) => Object.assign({ k }, v)).sort((x, y) => (y.at || 0) - (x.at || 0));
  const okN = invs.filter(i => invState(e, i.k).ok).length;
  const row = i => {
    const st = invState(e, i.k), who = i.aid && D.agents[i.aid] ? D.agents[i.aid].name : '';
    const lab = { ok: chip('可以用', 'g'), used: chip('已用 · ' + esc(who || '一位中介'), 'g'), exp: chip('已过期'), void: chip('已作废'), reset: chip('已失效'), none: '' }[st.k] || '';
    const sub = st.ok ? `${Math.max(1, Math.ceil((i.exp - T()) / DAY))} 天后过期 · 只能用一次` : st.k === 'used' ? `${ago(i.usedAt || i.at)}进群` : st.k === 'reset' ? '邀请码重置后失效' : st.k === 'exp' ? '超过有效期' : '';
    return `<div class="wk" style="flex-wrap:wrap"><div class="t"><b>${esc(i.label)} ${lab}</b><span>${esc(sub)}</span></div><div class="ac">${st.ok ? btn('复制', 'pinvCopy', i.k, 'sm') + btn('海报', 'openPinvPoster', i.k, 'sm sec') + btn('作废', 'pinvVoid', i.k, 'sm sec') : ''}</div></div>`;
  };
  return `${sech('专属邀请链接', okN ? okN + ' 条可用' : '')}
  <div class="hint">给某一位中介单独做一条：只能用一次，用了就失效；用它进群不用再等你同意，你也能看出是谁带来的。</div>
  <div class="two"><div>${fld('给谁的', 'pnm', { ph: '例如：老周劳务', max: 12, r: 0 })}</div><div class="fld"><label>有效期</label>${opts('pdur', [['7', '7 天'], ['30', '30 天']], '7')}</div></div>
  ${sbtn('做一条专属链接', 'pinvMake', null, 'sm', '稍等…')}
  ${invs.length ? `<div class="grp" style="margin-top:10px">${invs.slice(0, 8).map(row).join('')}</div>${invs.length > 8 ? `<div class="hint">只显示最近 8 条。</div>` : ''}` : ''}`;
}
const pinvText = (e, tok) => `邀请你加入「${e.name}」的招聘群（专属链接，只能用一次）：用微信打开 ${inviteLink(tok)} 就能直接加入，不用再等我同意。也可以进“消息”点“加入企业群”，输入 ${tok}。`;
Object.assign(ACT, {
  pinvMake: async () => {
    const e = E(); if (!e) return; if (gDis(e)) return toast('群已经解散了，先重新开群');
    const label = String(F('pnm', '')).trim().slice(0, 12);
    if (!label) return toast('先写一下这条链接是给谁的，比如“老周劳务”');
    const invs = e.invs || {}; if (Object.keys(invs).filter(k => invState(e, k).ok).length >= 20) return toast('可用的专属链接已经有 20 条了，先作废几条不用的');
    const tok = newInvTok(), dur = +F('pdur', '7') || 7;
    await patch('ents', e.id, { invs: Object.assign({}, invs, { [tok]: { label, at: T(), exp: T() + dur * DAY, max: 1, used: 0, v: e.codeVer || 0 } }) });
    ui.form.pnm = ''; render(); toast(`给「${label}」的专属链接做好了，点“复制”发给他`, 4000);
  },
  pinvCopy: tok => { const e = E(); if (!e || !(e.invs || {})[tok]) return; copyText(pinvText(e, tok), '已复制，只发给他一个人'); },
  pinvVoid: async tok => {
    const e = E(), inv = e && (e.invs || {})[tok]; if (!inv) return;
    await patch('ents', e.id, { invs: Object.assign({}, e.invs, { [tok]: Object.assign({}, inv, { void: true, voidAt: T() }) }) }); toast('已作废');
  },
  openPinvPoster: tok => openSheet('poster', { id: 'inv:' + tok }),
});

/* 用专属链接 / 专属码进群 */
(function () {
  const j0 = ACT.grpJoin;
  ACT.grpJoin = async function () {
    const code = String(F('jcode', '')).replace(/\s+/g, '').toUpperCase(), hit = code && invOf(code), a = A();
    if (!hit || !a) return j0.apply(this, arguments);
    const { e, inv } = hit;
    if (e.verify !== 'verified') return toast('邀请码不对，或者已经失效，请向企业确认');
    if (gDis(e)) return toast('这个群已经解散了');
    const g = (D.gmem || {})[gmId(e.id, a.id)];
    if ((g && g.kicked) || hasF('be', e.id, a.id)) return toast('这家企业不再接受你进群，请联系企业');
    if (!isFull(a.id, e.id)) {
      const st = invState(e, code); if (!st.ok) return toast(st.why, 4200);
      await put('gmem', gmId(e.id, a.id), { entId: e.id, aid: a.id, at: T(), by: 'invite', cv: -1, via: code, viaLabel: inv.label });
      await patch('ents', e.id, { invs: Object.assign({}, e.invs, { [code]: Object.assign({}, inv, { used: (inv.used || 0) + 1, aid: a.id, usedAt: T() }) }) });
      notify('ent', e.id, `${a.name} 用专属链接进群了`, `你给「${inv.label}」做的专属链接已经用掉，${a.name} 现在是群成员。`, `pinv-${code}`, false, { oid: 'g-' + e.id, chat: 'grp' });
    }
    ui.form = {}; closeSheet(); toast(`已加入「${e.name}」的招聘群`); ACT.openGrp(e.id);
    const oid = ui.pendPost;
    if (oid) { ui.pendPost = null; const o = D.orders[oid]; if (o && await waitUntil(() => isMember(a.id, o.entId)) && ordSeen(o, a)) { ui.gLive = false; ui.gJump = oid; render(); } }
  };
  const s0 = SHEETS.grpJoin;
  SHEETS.grpJoin = function () {
    const h = s0.apply(this, arguments), c = String((ui.form || {}).jcode || '').trim().toUpperCase(), hit = c && invOf(c);
    if (!hit || /扫到的是/.test(h)) return h;
    const st = invState(hit.e, c);
    return h.replace('<div class="hint">', st.ok ? `<div class="alert g">${ic('check', 18)}<div>这是「<b>${esc(hit.e.name)}</b>」给你的专属邀请链接，点下面“加入”就进群，不用再等企业同意。</div></div><div class="hint">` : `<div class="alert w">${ic('alert', 18)}<div>${esc(st.why)}</div></div><div class="hint">`);
  };
  const nd1 = noteDest;
  noteDest = function (n) {
    const m = String((n && n.id) || '').match(/^pinv-/);
    return m ? { a: 'openGrpInvite', arg: '', label: '去看看 ›' } : nd1.apply(this, arguments);
  };
})();
