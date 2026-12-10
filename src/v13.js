/* =====================================================================
   第十三批（12-10）：推荐新人到岗奖励
   谁推荐的人到岗了，中介按约定给推荐人一笔奖励。
   钱由中介直接发给推荐人，不从求职者工资里扣，平台不经手；平台只记：谁推荐的、谁到岗了、发没发、收到没有。
   数据放在“人选”上：people.ref = { name, phone, amt, note, at, dueAt, orderId, paidAt, gotAt, lostAt }
   ===================================================================== */
const REF_MAX = 500;
const refState = p => { const r = p && p.ref; if (!r) return null; if (r.lostAt) return 'lost'; if (r.gotAt) return 'got'; if (r.paidAt) return 'paid'; if (r.dueAt) return 'due'; return 'wait'; };
const REF_A = { wait: ['等他到岗', ''], due: ['到岗了，待你发放', 'w'], paid: ['已发放，等对方确认', 'i'], got: ['对方已收到', 'g'], lost: ['对方说没收到', 'b'] };
const REF_W = { wait: ['等他到岗', ''], due: ['他到岗了，等中介发放', 'w'], paid: ['中介说已发放，收到了吗？', 'i'], got: ['已收到', 'g'], lost: ['已告诉中介没收到', 'b'] };
const refWho = r => (r.name ? r.name + ' ' : '') + (r.phone ? '（' + r.phone.slice(0, 3) + '****' + r.phone.slice(-4) + '）' : '');
const refAmt = r => r.amt ? r.amt + ' 元' : '金额还没约定';
const refOf = a => vals('people').filter(p => p.agentId === a.id && p.ref).sort((x, y) => (y.ref.dueAt || y.ref.at || 0) - (x.ref.dueAt || x.ref.at || 0));
const refMine = phone => vals('people').filter(p => p.ref && p.ref.phone === phone && p.phone !== phone).sort(byNew);

/* ---------- 一、中介：在人选资料里写“谁介绍来的” ---------- */
(function () {
  const s0 = SHEETS.pplInfo;
  SHEETS.pplInfo = s => {
    let h = s0(s); const p = D.people[s.id]; if (!p) return h;
    const r = p.ref || {}, st = refState(p), open = !!F('rf_open', !!p.ref), lock = st === 'paid' || st === 'got';
    const btnH = `<button type="button" class="more" data-a="togf" data-arg="rf_open|${p.ref ? 1 : 0}"><span><b>推荐人（选填）</b><span class="meta">${p.ref ? esc(refWho(r) || '已写') + ' · ' + esc(REF_A[st][0]) : '有人介绍他来？写上推荐人和奖励，他到岗后提醒你发放'}</span></span>${ic(open ? 'down' : 'chevR', 18)}</button>`;
    const body = open ? `<div class="morebox">
      <div class="hint">奖励由你直接发给推荐人，不能从求职者的工资里扣，也不能向求职者收钱。平台只记录，不经手钱。</div>
      ${lock ? `<div class="hint">奖励已经发放，不能再改。</div>` : fld('推荐人姓名', 'rf_name', { def: r.name || '', ph: '例如：老王', max: 10 }) + fld('推荐人手机号', 'rf_phone', { def: r.phone || '', im: 'numeric', max: 11, ph: '11 位手机号，他到岗后会收到提醒', type: 'tel' }) + fld('约定奖励（元/人）', 'rf_amt', { def: r.amt || '', im: 'numeric', max: 3, ph: '例如：100' }) + fld('备注（选填）', 'rf_note', { def: r.note || '', ph: '例如：到岗满 7 天发', max: 30 })}
      ${p.ref && st === 'wait' ? `<button type="button" class="lnk" data-a="refClear" data-arg="${esc(p.id)}">去掉推荐人</button>` : ''}</div>` : '';
    return h.replace('<div class="fld"><label>性别</label>', `<div class="stack">${btnH}${body}</div><div class="fld"><label>性别</label>`);
  };
  const sv0 = ACT.pplInfoSave;
  ACT.pplInfoSave = async function (id) {
    const p = D.people[id]; if (!p) return;
    const st = refState(p), lock = st === 'paid' || st === 'got';
    let ref;
    if (!lock && (ui.form.rf_open !== undefined || ui.form.rf_name !== undefined || ui.form.rf_phone !== undefined || ui.form.rf_amt !== undefined || ui.form.rf_note !== undefined)) {
      const r0 = p.ref || {};
      const nm = F('rf_name', r0.name || '').trim(), ph = F('rf_phone', r0.phone || '').trim(), amtS = String(F('rf_amt', r0.amt || '')).trim(), note = F('rf_note', r0.note || '').trim();
      if (nm || ph || amtS || note) {
        if (ph && !isPhone(ph)) return toast('推荐人手机号要 11 位');
        if (ph && ph === p.phone) return toast('推荐人不能是他自己');
        if (!nm && !ph) return toast('推荐人要写姓名或手机号');
        const amt = amtS === '' ? null : Math.round(+amtS);
        if (amt != null && !(amt >= 0 && amt <= REF_MAX)) return toast('奖励金额请填 0～' + REF_MAX + ' 元');
        if (bannedHit([nm, note].join(' '))) return toast('里面有不能出现的词，请改一下');
        ref = Object.assign({}, r0, { name: nm, phone: ph, amt: amt || null, note, at: r0.at || T() });
      }
    }
    if (ref) await patch('people', id, { ref });
    return sv0.apply(this, arguments);
  };
  ACT.refClear = async id => { const p = D.people[id]; if (!p || !p.ref || refState(p) !== 'wait') return; await patch('people', id, { ref: null }); delete ui.form.rf_name; delete ui.form.rf_phone; delete ui.form.rf_amt; delete ui.form.rf_note; toast('已去掉推荐人'); };
})();

/* 求职者自己登录时填了“谁介绍你来的”：建人选时带上 */
(function () {
  const up0 = upsertPerson;
  upsertPerson = async function (aid, name, phone, from, extra) {
    const w = sess.worker;
    if (from === 'worker' && w && w.refPhone && w.phone === phone && w.refPhone !== phone && !(extra && extra.ref)) {
      const ex = D.people[pplId(aid, phone)];
      if (!ex || !ex.ref) extra = Object.assign({}, extra, { ref: { name: '', phone: w.refPhone, amt: null, at: T(), by: 'worker' } });
    }
    return up0.call(this, aid, name, phone, from, extra);
  };
  const wm0 = wLoginMore;
  wLoginMore = function () {
    return wm0() + fld('谁介绍你来的？（选填）', 'wl_ref', { ph: '他的手机号', im: 'numeric', max: 11, type: 'tel', hint: '填了，你到岗后他能得到中介的一份奖励。你自己不用付任何钱。' });
  };
  const wi0 = ACT.workerIn;
  ACT.workerIn = function () {
    const ref = F('wl_ref', '').trim(), phone = F('wphone', '13900000001').trim();
    if (ref && !isPhone(ref)) return toast('介绍人手机号要 11 位');
    if (ref && ref === phone) return toast('介绍人不能填自己的手机号');
    const r = wi0.apply(this, arguments);
    if (ref && sess.worker && sess.worker.phone === phone) { sess.worker.refPhone = ref; saveSess(); }
    return r;
  };
})();

/* ---------- 二、到岗了：提醒中介发放、告诉推荐人（任何窗口都会跑，结果相同） ---------- */
function refSweep() {
  if (!ready || !db) return;
  vals('people').forEach(p => {
    const r = p.ref; if (!r || r.dueAt) return;
    const g = vals('signups').find(x => x.agentId === p.agentId && x.phone === p.phone && x.status === 'arrived'); if (!g) return;
    const o = D.orders[g.orderId] || {};
    patch('people', p.id, { ref: Object.assign({}, r, { dueAt: T(), orderId: g.orderId }) });
    notify('agent', p.agentId, '推荐奖励待发放', `${pname(p)} 到岗了。推荐人 ${refWho(r) || '（未留姓名）'} 的奖励（${refAmt(r)}）由你直接发给他；发完在“我的”里点“我已发放”。${r.amt ? '' : '你们还没约定金额，请先商量好。'}`, 'n-refdue-' + p.id, false, { chat: null });
    if (r.phone) notify('worker', r.phone, '你推荐的人到岗了', `${pname(p)} 已到岗${o.title ? '「' + o.title + '」' : ''}。推荐奖励由中介直接发给你，收到后请在“我的报名”里点“已收到”。`, 'n-refdue-w-' + p.id);
  });
}
(function () { const sw0 = sweep; sweep = function () { sw0.apply(this, arguments); refSweep(); }; })();

/* ---------- 三、中介：待办、我的页里的“推荐奖励” ---------- */
function refTodo(a) {
  const due = refOf(a).filter(p => refState(p) === 'due').length, lost = refOf(a).filter(p => refState(p) === 'lost').length, n = due + lost;
  if (!n) return '';
  return `<button class="todo w" data-a="openMoney"><span class="ti">${ic('coin', 20)}</span><span class="t"><b>推荐奖励：${due ? due + ' 笔待发放' : ''}${due && lost ? '，' : ''}${lost ? lost + ' 笔对方说没收到' : ''}</b><span class="s">到“我的”里处理，发完点“我已发放”</span></span>${ic('chevR', 18)}</button>`;
}
function refAgentCard(a) {
  const L = refOf(a), n = k => L.filter(p => refState(p) === k).length;
  if (!L.length) return `${sech('推荐奖励')}<div class="card"><div class="hint">有人介绍求职者给你？在“人选”里点开他的资料，写上推荐人和奖励，他到岗后平台提醒你发放。钱由你直接发给推荐人，平台不经手。</div></div>`;
  return `${sech('推荐奖励', `待发放 ${n('due')} · 等到岗 ${n('wait')}`)}
  <div class="grp">${L.slice(0, 8).map(p => { const st = refState(p), r = p.ref; return `<button class="li" data-a="openRefPay" data-arg="${esc(p.id)}"><span class="t"><b>${esc(r.name || r.phone || '推荐人')} 推荐了 ${esc(pname(p))}</b><span>${esc(refAmt(r))}${r.note ? ' · ' + esc(r.note) : ''}</span></span>${chip(REF_A[st][0], REF_A[st][1])}${ic('chevR', 18)}</button>`; }).join('')}</div>`;
}
SHEETS.refPay = s => {
  const p = D.people[s.id]; if (!p || !p.ref) return '<h2>找不到这笔奖励</h2>';
  const r = p.ref, st = refState(p), o = r.orderId && D.orders[r.orderId], edit = st === 'wait' || st === 'due';
  return `<h2>推荐奖励</h2><div class="hint">奖励由你直接发给推荐人（微信、支付宝等），平台不经手钱。不能从求职者工资里扣，也不能向求职者收钱。</div>
  <div class="grp">${li('推荐人', esc(refWho(r) || '（未留）'))}${li('他推荐的人', esc(pname(p)))}${o ? li('到岗的单', esc(o.title) + ' · ' + esc(o.entName || '')) : ''}${r.dueAt ? li('到岗时间', fmtDate(r.dueAt)) : ''}${li('约定奖励', esc(refAmt(r)) + (r.note ? '（' + esc(r.note) + '）' : ''))}${li('状态', chip(REF_A[st][0], REF_A[st][1]))}${r.paidAt ? li('发放时间', fmtDate(r.paidAt)) : ''}</div>
  ${edit ? fld('奖励金额（元）', 'rp_amt', { def: r.amt || '', im: 'numeric', max: 3, ph: '例如：100' }) + btn('保存金额', 'refAmt', p.id, 'sec block') : ''}
  ${st === 'wait' ? '<div class="hint">他还没到岗。企业确认他到岗后，这里会提醒你发放。</div>' : ''}
  ${st === 'lost' ? '<div class="alert w">' + ic('alert', 18) + '<div>推荐人说没收到。请核对发放记录，补发后再点一次“我已发放”。</div></div>' : ''}
  ${st === 'paid' ? '<div class="hint">已发放，等推荐人确认收到。</div>' : ''}
  ${st === 'due' || st === 'lost' ? btn(st === 'lost' ? '已重新发放' : '我已发放', 'refPaid', p.id, 'block') : ''}`;
};
Object.assign(ACT, {
  openRefPay: id => openSheet('refPay', { id }),
  refAmt: async id => {
    const p = D.people[id]; if (!p || !p.ref) return;
    const v = String(F('rp_amt', '')).trim(), amt = v === '' ? null : Math.round(+v);
    if (amt != null && !(amt >= 0 && amt <= REF_MAX)) return toast('奖励金额请填 0～' + REF_MAX + ' 元');
    await patch('people', id, { ref: Object.assign({}, p.ref, { amt: amt || null }) }); toast('已保存');
  },
  refPaid: async id => {
    const p = D.people[id], a = A(); if (!p || !p.ref || !a || p.agentId !== a.id) return;
    if (!p.ref.amt) return toast('先填奖励金额再点“已发放”');
    await patch('people', id, { ref: Object.assign({}, p.ref, { paidAt: T(), lostAt: null }) });
    if (p.ref.phone) notify('worker', p.ref.phone, '推荐奖励已发放', `${a.name} 说已经把 ${p.ref.amt} 元推荐奖励发给你了（推荐 ${pname(p)}）。收到后请在“我的报名”里点“已收到”。`);
    closeSheet(); toast('已记为发放，等推荐人确认');
  },
  refGot: async id => {
    const p = D.people[id]; if (!p || !p.ref || !sess.worker || p.ref.phone !== sess.worker.phone) return;
    await patch('people', id, { ref: Object.assign({}, p.ref, { gotAt: T(), lostAt: null }) });
    notify('agent', p.agentId, '推荐人确认收到奖励', `${p.ref.name || p.ref.phone} 确认收到了 ${pname(p)} 的推荐奖励 ${p.ref.amt} 元。`);
    toast('已确认收到');
  },
  refLost: async id => {
    const p = D.people[id]; if (!p || !p.ref || !sess.worker || p.ref.phone !== sess.worker.phone) return;
    await patch('people', id, { ref: Object.assign({}, p.ref, { lostAt: T() }) });
    notify('agent', p.agentId, '推荐人说没收到奖励', `${p.ref.name || p.ref.phone} 说没收到 ${pname(p)} 的推荐奖励（${p.ref.amt} 元）。请核对后补发，再点“已重新发放”。`, null, true);
    notify('ops', 'ops', '推荐奖励有争议', `${p.ref.name || p.ref.phone} 说没收到中介发的推荐奖励（${p.ref.amt} 元）。`);
    toast('已告诉中介');
  },
  refCopy: async () => {
    const w = sess.worker; if (!w) return;
    const t = refInviteText(w);
    try { await navigator.clipboard.writeText(t); toast('已复制，发给朋友吧'); } catch (e) { toast('长按上面的文字复制'); }
  }
});
(function () {
  const am1 = agentMe;
  agentMe = function (a) { return am1(a).replace('<button class="btn sec block" data-a="logout">', refAgentCard(a) + '<button class="btn sec block" data-a="logout">'); };
})();

/* ---------- 四、求职者 / 推荐人：我的页里的“推荐有奖” ---------- */
const refInviteText = w => `我在“中介招聘平台”找工作，由中介帮我对接，不收我任何费用。你也想找工作的话，报名时在“谁介绍你来的”里填我的手机号 ${w.phone}。`;
function refWorkerCard() {
  const w = sess.worker; if (!w) return '';
  const L = refMine(w.phone);
  const rows = L.map(p => {
    const r = p.ref, st = refState(p), a = D.agents[p.agentId] || {}, wa = REF_W[st];
    const act = st === 'paid' ? `<button class="btn sm sec" data-a="refLost" data-arg="${esc(p.id)}">没收到</button><button class="btn sm" data-a="refGot" data-arg="${esc(p.id)}">已收到</button>` : chip(wa[0], wa[1]);
    return `<div class="li"><span class="t"><b>${esc(pname(p))}</b><span>${esc(r.amt ? '奖励 ' + r.amt + ' 元' : '奖励金额请和中介约定')}${a.name ? ' · ' + esc(a.name) : ''}${st === 'paid' ? ' · ' + wa[0] : ''}</span></span>${act}</div>`;
  }).join('');
  return `${sech('推荐有奖', L.length ? L.length + ' 人' : '')}
  <div class="card stack"><div class="hint">朋友也想找工作？让他报名时填你的手机号。他到岗后，中介会按约定给你一份奖励。奖励由中介出，不会从他的工资里扣，他也不用付任何钱。</div>
  <div class="bub2">${esc(refInviteText(w))}</div>${btn('复制邀请文字', 'refCopy', null, 'sec block')}</div>
  ${L.length ? `<div class="grp">${rows}</div>` : ''}`;
}
(function () { const wm1 = workerMine; workerMine = function () { return wm1() + refWorkerCard(); }; })();
