/* ===== 第十四轮（v36）：高返费单 VIP 先接 · 邀请注册与奖励 · 注册/登录第一屏 ===== */

/* ---------- 一、高返费单：VIP 中介先接 ---------- */
/* 返费约 ¥500/人以上的新单，发出后 2 小时内只有 VIP 中介、这家企业的核心中介、已经接了这单的人能接。
   企业可以在这条招聘的“设置”里关掉。冷启动时没有 VIP 也不会卡死：2 小时后对所有人开放。 */
const VIPF_MIN = 500, VIPF_H = 2;
const feeOf = o => { try { return o && o.fee ? feeEst(o.fee) : 0; } catch (e) { return 0; } };
function vipWin(o) {
  if (!o || o.vipFirst === false || o.status !== 'open') return 0;
  if (o.priorityUntil && o.priorityUntil > T()) return 0;      /* 已经在“核心先看”的时段，不叠加 */
  if (feeOf(o) < VIPF_MIN) return 0;
  const end = (o.createdAt || 0) + VIPF_H * 3600000;
  return end > T() ? end : 0;
}
function vipGate(o, aid) {
  const w = vipWin(o); if (!w) return '';
  const a = D.agents[aid]; if (!a || a.vip) return '';
  if (isCoreOf(o.entId, aid)) return '';
  if (vals('claims').some(c => c.orderId === o.id && c.agentId === aid && (c.status === 'active' || c.status === 'closed'))) return '';
  return `这张单返费高（约 ${money(feeOf(o))}/人），前 ${VIPF_H} 小时先给 VIP 中介接，还剩 ${leftTxt(w)}，之后对所有人开放。`;
}
['peekClaim', 'claimGo', 'peekGo'].forEach(n => {
  const f = ACT[n]; if (typeof f !== 'function') return;
  ACT[n] = function (arg) {
    if (sess.role === 'agent') {
      const oid = String(arg).split('|')[0], o = D.orders[oid], a = A();
      if (o && a && vipGate(o, a.id)) return openSheet('vipFirst', { id: oid });
    }
    return f.apply(this, arguments);
  };
});
SHEETS.vipFirst = s => {
  const o = D.orders[s.id]; if (!o) return '<h2>找不到这张单</h2>';
  const w = vipWin(o);
  return `<h2>VIP 中介先接</h2>
  <div class="card flat"><b>${esc(postLabel(o))}</b></div>
  ${alertBox(w ? `这张单返费高（约 ${money(feeOf(o))}/人），前 ${VIPF_H} 小时先给 VIP 中介接。还剩 ${leftTxt(w)}，到点后你就能接，不用做任何事。` : '现在已经对所有人开放了，可以直接接。', w ? 'w' : 'g', w ? 'crown' : 'check')}
  <div class="btns">${btn('知道了，到点再接', 'closeSheet', null, 'sec')}${w ? btn('开通 VIP，现在就接', 'openVip', null, 'gold') : btn('去接单', 'peekClaim', o.id)}</div>
  <div class="hint">VIP 只是更早看到高返费的单，其他单、接单报人对账都不受影响。</div>`;
};
(function () {
  const p2 = grpPostHTML;
  grpPostHTML = function (o) {
    const h = p2.apply(this, arguments); if (typeof h !== 'string') return h;
    const w = vipWin(o); if (!w) return h;
    let tag = '';
    if (sess.role === 'agent') { const a = A(); if (a && vipGate(o, a.id)) tag = `<span class="chip v">VIP 先接 · 还剩 ${leftTxt(w)}</span>`; }
    else if (sess.role === 'ent') tag = `<span class="chip v">VIP 先接 · 还剩 ${leftTxt(w)}</span>`;
    return tag ? h.replace('<div class="gps">', '<div class="gps">' + tag) : h;
  };
  const ps0 = SHEETS.postSet;
  SHEETS.postSet = function (s) {
    const h = ps0.apply(this, arguments), o = D.orders[s.id]; if (!h || !o || feeOf(o) < VIPF_MIN) return h;
    const on = o.vipFirst !== false, w = vipWin(o);
    const row = `<div class="wk"><div class="t"><b>高返费先给 VIP</b><span>${on ? `返费约 ${money(feeOf(o))}/人，发出后 ${VIPF_H} 小时内只有 VIP 中介和你的核心中介能接${w ? `（还剩 ${leftTxt(w)}）` : '（已过）'}` : '已关闭：所有中介同时能接'}</span></div><div class="ac">${btn(on ? '关闭' : '开启', 'vipFirstTog', o.id, 'sm sec')}</div></div>`;
    return h.replace('<div class="grp">', '<div class="grp">' + row);
  };
  const v0 = SHEETS.vip;
  SHEETS.vip = function () {
    let h = v0.apply(this, arguments); if (!h) return h;
    const a = A();
    h = h.replace('<div class="grp">', '<div class="grp">' + li('高返费单先接', `返费约 ¥${VIPF_MIN}/人以上的新单，前 ${VIPF_H} 小时只有 VIP 能接`) + (a && a.vipUntil ? li('VIP 到期', fmtDate(a.vipUntil)) : ''));
    return h;
  };
})();
Object.assign(ACT, {
  vipFirstTog: async oid => {
    const e = E(), o = D.orders[oid]; if (!e || !o || rootOf(D.ents[o.entId] || e).id !== rootOf(e).id) return;
    await patch('orders', oid, { vipFirst: o.vipFirst === false });
    render(); toast(o.vipFirst === false ? '已开启：高返费单先给 VIP' : '已关闭：所有中介同时能接');
  }
});
guardAct(['vipFirstTog']);

/* ---------- 二、邀请好友注册，得 VIP ---------- */
/* 好友用你的链接注册 → 认证通过 → 第一个人到岗，你们各得 7 天 VIP（平台权益，不是现金）。
   只算直接邀请的一层；每人每 30 天最多奖励 5 位；VIP 到期自动变回免费版。 */
const REG_DAYS = 7, REG_CAP = 5, REG_CAP_D = 30;
const regCodeOf = x => 'R' + String((x && x.id) || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(-6);
function regOwner(code) {
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!c) return null;
  const a = vals('agents').find(x => regCodeOf(x) === c); if (a) return { role: 'agent', id: a.id, name: a.name };
  const e = vals('ents').find(x => !x.parentId && regCodeOf(x) === c); if (e) return { role: 'ent', id: e.id, name: e.name };
  return null;
}
function regLink(code) {
  let framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed) return SITE_ART + '#reg-' + code;
  return String(location.href || '').split(/[?#]/)[0] + '?reg=' + encodeURIComponent(code);
}
(function () {
  let c = '';
  try { const sp = new URLSearchParams(location.search), h = String(location.hash || '').match(/^#reg-([A-Za-z0-9]+)$/); c = sp.get('reg') || (h ? h[1] : ''); } catch (e) { }
  if (c) ui.pendReg = String(c).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
})();
const rgInvOf = (role, id) => vals('invites').filter(i => i.inviterRole === role && i.inviterId === id).sort((a, b) => (b.at || 0) - (a.at || 0));
const regVerified = (role, id) => { const x = (role === 'agent' ? D.agents : D.ents)[id]; return !!x && (role === 'agent' ? x.cert === 'verified' : x.verify === 'verified'); };
function firstArrived(role, id) {
  return vals('signups').some(g => {
    if (g.status !== 'arrived') return false;
    const c = (D.claims || {})[g.claimId]; if (!c) return false;
    if (role === 'agent') return c.agentId === id;
    const o = D.orders[c.orderId], e = D.ents[c.entId || (o && o.entId)];
    return !!e && rootOf(e).id === id;
  });
}
async function giveVip(role, id) {
  const x = (role === 'agent' ? D.agents : D.ents)[id]; if (!x) return 0;
  if (x.vip && !x.vipUntil) return 0;                       /* 已经是长期（测试开通）VIP，天数不叠加 */
  const until = Math.max(T(), x.vipUntil || 0) + REG_DAYS * 86400000;
  if (role === 'agent') await patch('agents', id, { vip: true, vipUntil: until });
  else for (const f of famOf(x)) await patch('ents', f.id, { vip: true, vipUntil: until });
  return until;
}
const REGBUSY = {};
async function regSweep() {
  if (!ready || seeding || !db) return;
  const t = T();
  for (const a of vals('agents')) {
    if (a.vip && a.vipUntil && a.vipUntil <= t && !REGBUSY['x' + a.id]) {
      REGBUSY['x' + a.id] = 1; await patch('agents', a.id, { vip: false, vipUntil: 0 });
      notify('agent', a.id, 'VIP 到期了', '你的 VIP 到期了，现在是免费版。接单、报人、对账都照常用。想继续用 VIP，可以邀请好友或在“我的”里开通。');
    }
  }
  for (const e of vals('ents')) {
    if (e.vip && e.vipUntil && e.vipUntil <= t && !REGBUSY['x' + e.id]) {
      REGBUSY['x' + e.id] = 1; await patch('ents', e.id, { vip: false, vipUntil: 0 });
      if (!e.parentId) notify('ent', e.id, 'VIP 到期了', '你的 VIP 到期了，现在是免费版（1 个群）。已建的群还在，只是不能再建新的。');
    }
  }
  for (const iv of vals('invites')) {
    if (iv.status !== 'reg' || REGBUSY[iv.id]) continue;
    if (!regVerified(iv.role, iv.inviteeId) || !firstArrived(iv.role, iv.inviteeId)) continue;
    REGBUSY[iv.id] = 1;
    const done = vals('invites').filter(x => x.inviterRole === iv.inviterRole && x.inviterId === iv.inviterId && x.status === 'ok' && !x.capped && (x.rewardedAt || 0) > t - REG_CAP_D * 86400000).length;
    const capped = done >= REG_CAP;
    await patch('invites', iv.id, { status: 'ok', rewardedAt: t, capped });
    const u2 = await giveVip(iv.role, iv.inviteeId);
    notify(iv.role, iv.inviteeId, '邀请奖励到账', u2 ? `你获得 ${REG_DAYS} 天 VIP，用到 ${fmtDate(u2)}。` : '你已经是 VIP，这次奖励的天数不叠加。');
    if (capped) notify(iv.inviterRole, iv.inviterId, '邀请奖励已达上限', `你邀请的「${iv.name}」也达标了，但 ${REG_CAP_D} 天内最多奖励 ${REG_CAP} 位，这次没有再奖励。`);
    else {
      const u1 = await giveVip(iv.inviterRole, iv.inviterId);
      notify(iv.inviterRole, iv.inviterId, '邀请奖励到账', `你邀请的「${iv.name}」已认证并有人到岗，你获得 ${REG_DAYS} 天 VIP${u1 ? `，用到 ${fmtDate(u1)}` : '（你已经是 VIP，天数不叠加）'}。`);
    }
  }
}
(function () {
  const sw0 = sweep;
  sweep = function () { const r = sw0.apply(this, arguments); try { regSweep(); } catch (e) { } return r; };
  const ins = (h, row) => {
    const k1 = '<button class="btn sec block" data-a="openRoles">', k2 = '<button class="btn sec block" data-a="logout">', k3 = '<button class="btn sec block" data-a="signOut">';
    if (sess.real) {
      h = h.replace(/<button class="btn sec block" data-a="openRoles">[^<]*<\/button>/, '');
      h = h.replace(k2 + '切换账号</button>', k3 + '退出登录</button>');
    }
    const k = h.includes(k1) ? k1 : h.includes(k3) ? k3 : h.includes(k2) ? k2 : '';
    return k ? h.replace(k, row + k) : h + row;
  };
  const row = (role, x) => { const n = rgInvOf(role, x.id).length; return `<div class="grp"><button class="li" data-a="openInvFriends"><span class="t"><b>邀请好友，得 VIP</b><span>好友认证并有人到岗后，你们各得 ${REG_DAYS} 天 VIP</span></span>${n ? chip(n + ' 位') : ''}</button></div>`; };
  const am = agentMe, em = entMe;
  agentMe = function (a) { return ins(am.apply(this, arguments), row('agent', a)); };
  entMe = function (e) { return ins(em.apply(this, arguments), row('ent', rootOf(e))); };
})();
SHEETS.invFriends = () => {
  const role = sess.role, me = role === 'agent' ? A() : (E() ? rootOf(E()) : null); if (!me) return '';
  const code = regCodeOf(me), link = regLink(code), img = QR.dataUrl(link, 200), L = rgInvOf(role, me.id), ok = L.filter(x => x.status === 'ok' && !x.capped).length;
  return `<h2>邀请好友，得 VIP</h2>
  <div class="hint">好友用你的链接注册，认证通过、并且有人到岗后，你和好友各得 ${REG_DAYS} 天 VIP。奖励是平台权益，不是现金；${REG_CAP_D} 天内最多奖励 ${REG_CAP} 位，只算直接邀请的一层。</div>
  ${img ? `<div class="qrbox"><img src="${img}" alt="邀请二维码" width="180" height="180"><div class="meta">好友用微信扫一扫就能注册。长按图片可以保存</div><div class="meta qrl">${esc(link)}</div></div>` : ''}
  <div class="btns">${btn('复制邀请话术', 'invCopy', null)}</div>
  <div class="card flat" style="text-align:center">你的邀请码 <b style="letter-spacing:2px">${code}</b></div>
  ${sech('我邀请的好友', L.length ? `已奖励 ${ok} 位` : '')}
  ${L.length ? `<div class="grp">${L.map(x => `<div class="li"><span class="t"><b>${esc(x.name)}</b><span>${x.role === 'agent' ? '中介' : '企业'} · ${fmtDate(x.at)} 注册</span></span>${x.status === 'ok' ? (x.capped ? chip('达到上限') : chip('已奖励', 'g')) : chip('等认证和到岗', 'w')}</div>`).join('')}</div>` : '<div class="empty"><b>还没有人用你的链接注册</b></div>'}`;
};
Object.assign(ACT, {
  openInvFriends: () => openSheet('invFriends', {}),
  invCopy: () => {
    const role = sess.role, me = role === 'agent' ? A() : (E() ? rootOf(E()) : null); if (!me) return;
    const code = regCodeOf(me);
    copyText(`我在用「中介招聘平台」：企业建群发招聘，中介直接报人，工资和返费都线下结算。用微信打开 ${regLink(code)} 注册（邀请码 ${code}），认证并有人到岗后，我们各得 ${REG_DAYS} 天 VIP。`, '已复制邀请话术');
  }
});

/* ---------- 三、注册 / 登录第一屏 ---------- */
/* 没有角色网址、没登录过的人，第一眼看到的是“注册 / 登录”，不再是顶部的身份切换。
   测试站没有短信，验证码固定 888888。真登录要接短信或微信登录，这里只是把界面和流程做出来。 */
const HASH_ROLE0 = (() => { try { return ROLES.includes((location.hash || '').replace('#', '')); } catch (e) { return false; } })();
const LOGIN_KEY = 'zj.login';
const needWelcome = () => ready && !seeding && !sess.welcomed && !sess.agent && !sess.ent && (!HASH_ROLE0 || ui.forceWelcome);
function welcomePhone() {
  const w = ui.wl || (ui.wl = { role: 'agent', mode: 'reg' }), isAgent = w.role === 'agent', reg = w.mode === 'reg';
  if (ui.pendReg && !ui.winvSet) { ui.winvSet = 1; ui.form.winv = ui.pendReg; }
  const inv = String(F('winv', '')).trim(), own = inv ? regOwner(inv) : null;
  const toastH = ui.toast ? `<div class="toast" role="status">${esc(ui.toast)}</div>` : '';
  const seg = (items, cur, act) => `<div class="segc">${items.map(([v, t]) => `<button class="${cur === v ? 'on' : ''}" data-a="${act}" data-arg="${v}">${t}</button>`).join('')}</div>`;
  return `<div class="phone"><div class="scr"><div class="wl">
    <div><h1>中介招聘平台</h1><div class="sub">企业建群发招聘，中介直接报人。工资和返费都线下结算，平台不经手钱。</div></div>
    ${seg([['agent', '我是中介'], ['ent', '我是企业']], w.role, 'wlRole')}
    ${seg([['reg', '注册'], ['login', '登录']], w.mode, 'wlMode')}
    <div class="card stack">
      ${reg ? fld(isAgent ? '中介名称' : '企业名称', 'wn', { ph: isAgent ? '例如：小林人力' : '例如：东莞某某电子厂' }) : ''}
      ${reg && !isAgent ? fld('经办人', 'wct', { ph: '例如：陈经理' }) : ''}
      ${fld('手机号', 'wp', { im: 'numeric', max: 11, ph: '11 位手机号' })}
      ${fld('验证码', 'wv', { im: 'numeric', max: 6, ph: '6 位验证码', hint: '测试站的验证码固定是 888888，不会真的发短信。' })}
      ${reg ? fld('邀请码（选填）', 'winv', { ph: '朋友给你的邀请码', r: 1, hint: own ? `是「${esc(own.name)}」邀请你的，认证并有人到岗后，你们各得 ${REG_DAYS} 天 VIP。` : inv ? '这个邀请码找不到，不填也能注册。' : '' }) : ''}
    </div>
    ${ui.pendJoin && isAgent ? alertBox('你是扫企业的邀请码进来的：注册成为中介后，会自动弹出“加入企业群”。', 'g', 'check') : ''}
    ${sbtn(reg ? '注册并进入' : '登录', 'wlGo', null, 'block', '请稍等…')}
    <button class="lnk" data-a="wlDemo">先用测试账号体验（演示数据）</button>
    <div class="hint">这是测试站，请不要填真实姓名、手机号和证件。</div>
  </div></div>${toastH}</div>`;
}
(function () {
  const s0 = shell;
  shell = function () {
    if (!needWelcome()) { const h = s0.apply(this, arguments); return sess.real ? h.replace('<div class="shell prod">', '<div class="shell prod real">') : h; }
    return `<div class="shell prod"><main class="stage">${welcomePhone()}</main></div>`;
  };
  const r0 = render;
  render = function () {
    /* 上次登录过的人，换个标签页或刷新后自动回到自己的账号 */
    if (ready && !seeding && COLS.every(n => got[n]) && !ui.lgTried && vals('agents').length) {
      ui.lgTried = 1;
      try {
        const l = JSON.parse(localStorage.getItem(LOGIN_KEY) || 'null');
        if (l && !sess.agent && !sess.ent && !HASH_ROLE0 && (l.role === 'agent' ? D.agents : D.ents)[l.id]) {
          sess.welcomed = true; sess.real = true; sess.prod = true; ui.prod = true; sess.role = l.role; sess[l.role] = l.id; saveSess();
        }
      } catch (e) { }
    }
    if (sess.prod && !ui.prod) ui.prod = true;
    return r0.apply(this, arguments);
  };
})();
async function wlEnter(role, id, isNew) {
  const col = role === 'agent' ? 'agents' : 'ents';
  for (let i = 0; i < 25 && !D[col][id]; i++) await new Promise(r => setTimeout(r, 100));
  sess.welcomed = true; sess.real = true; sess.prod = true; ui.prod = true; ui.forceWelcome = false; ui.wl = null; saveSess();
  try { localStorage.setItem(LOGIN_KEY, JSON.stringify({ role, id })); } catch (e) { }
  ui.form = {}; sess[role] = id; saveSess();
  setRole(role);
  if (role === 'agent') ACT.pickAgent(id); else ACT.pickEnt(id);
  toast(isNew ? '注册成功，先去“我的”完成认证' : '欢迎回来', 3200);
}
Object.assign(ACT, {
  wlRole: v => { (ui.wl = ui.wl || { role: 'agent', mode: 'reg' }).role = v; render(); },
  wlMode: v => { (ui.wl = ui.wl || { role: 'agent', mode: 'reg' }).mode = v; render(); },
  wlDemo: () => { sess.welcomed = true; ui.forceWelcome = false; ui.wl = null; saveSess(); render(); },
  wlGo: async () => {
    const w = ui.wl || { role: 'agent', mode: 'reg' }, phone = F('wp', '').trim(), code = F('wv', '').trim();
    if (!isPhone(phone)) return toast('请填写 11 位手机号');
    if (code !== '888888') return toast('验证码不对，测试站的验证码固定是 888888');
    const col = w.role === 'agent' ? 'agents' : 'ents', ex = vals(col).find(x => !x.parentId && String(x.phone || '').trim() === phone);
    if (w.mode === 'login') { if (!ex) return toast('这个手机号还没注册，先去注册'); return wlEnter(w.role, ex.id, false); }
    if (ex) { ui.wl.mode = 'login'; render(); return toast('这个手机号已经注册过了，直接登录'); }
    const name = F('wn', '').trim(); if (!name) return toast(w.role === 'agent' ? '请填写中介名称' : '请填写企业名称');
    const contact = F('wct', '').trim(); if (w.role === 'ent' && !contact) return toast('请填写经办人');
    const inv = String(F('winv', '')).trim(), own = inv ? regOwner(inv) : null;
    const id = (w.role === 'agent' ? 'a' : 'e') + uid();
    const doc = w.role === 'agent' ? { name, cert: 'none', vip: false, createdAt: T(), phone } : { name, contact, phone, verify: 'none', docs: { license: false, realname: false, authz: false }, hist: { done: 0, cancel: 0, reprice: 0, honor: 100 }, createdAt: T() };
    if (own) doc.invitedBy = own.role + ':' + own.id;
    await put(col, id, doc);
    if (own) { const iid = w.role + '_' + id; await put('invites', iid, { id: iid, inviterRole: own.role, inviterId: own.id, role: w.role, inviteeId: id, name, at: T(), status: 'reg' }); notify(own.role, own.id, '好友用你的链接注册了', `「${name}」注册了。等他认证通过、并且有人到岗，你们各得 ${REG_DAYS} 天 VIP。`); }
    return wlEnter(w.role, id, true);
  },
  signOut: () => {
    sess.agent = null; sess.ent = null; sess.welcomed = false; sess.real = false; sess.prod = false; ui.prod = false; ui.forceWelcome = true; ui.wl = null; ui.sheet = null; ui.form = {}; ui.nav.agent = []; ui.nav.ent = []; saveSess();
    try { localStorage.removeItem(LOGIN_KEY); } catch (e) { }
    render();
  }
});
guardAct(['wlGo']);

/* ---------- 四、消息里：群排在私聊前面（企业有多个群时） ---------- */
(function () {
  const c0 = convs;
  convs = function () {
    const L = c0.apply(this, arguments);
    if (sess.role !== 'ent' || !Array.isArray(L) || L.filter(c => c.grp).length < 2) return L;
    let pin = {}; try { pin = cvPrefs().pin || {}; } catch (e) { }
    const pk = c => { try { return pin[cvKey(c)] ? 1 : 0; } catch (e) { return 0; } };
    return L.map((c, i) => [c, i]).sort((x, y) => (pk(y[0]) - pk(x[0])) || ((y[0].grp ? 1 : 0) - (x[0].grp ? 1 : 0)) || (x[1] - y[1])).map(x => x[0]);
  };
})();
