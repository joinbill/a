/* =====================================================================
   第十七批（12-11）：首页减法、求职者第一屏、到岗名单导出、运营两个数
   ===================================================================== */

/* ---------- 一、中介首页：只留“今天要办的事”和“为你推荐” ---------- */
function homeTodos(a) {
  const L = todos(a).slice();
  /* 推荐奖励也算一件要办的事，和别的待办排在一起，不再单独占一块 */
  const due = refOf(a).filter(p => refState(p) === 'due').length, lost = refOf(a).filter(p => refState(p) === 'lost').length;
  if (due + lost) L.push({ p: 0.5, k: 'w', i: 'coin', t: '推荐奖励：' + (due ? due + ' 笔待发放' : '') + (due && lost ? '，' : '') + (lost ? lost + ' 笔对方说没收到' : ''), s: '到“我的”里处理，发完点“我已发放”', a: 'openMoney', arg: '' });
  return L.sort((x, y) => x.p - y.p);
}
/* 把“适合你手里的人”和“为你推荐”并成一块，最多 3 张 */
function homeRecs(a) {
  const take = h => { const m = String(h || '').match(/<div class="stack">([\s\S]*)<\/div>$/); return m ? m[1] : ''; };
  const m = matchSection(a, 2), r = recSection(a, m ? 1 : 3), cards = take(m) + take(r);
  if (!cards) return '';
  return `${sech('为你推荐', m ? '含适合你手里的人的单' : '')}<div class="stack">${cards}</div>`;
}
agentHome = function (a) {
  const L = homeTodos(a), shown = ui.homeAll ? L : L.slice(0, 3), M = agentMoney(a), R = homeRecs(a);
  const hr = new Date().getHours(), greet = hr < 11 ? '早上好' : hr < 13 ? '中午好' : hr < 18 ? '下午好' : '晚上好';
  return `${hdr(`${greet}，${esc(a.name)}`, L.length ? `今天有 ${L.length} 件事等你` : '今天没有要办的事', bellBtn())}
  ${certBanner(a)}${frozenBanner(a)}
  <button class="money slim" data-a="openMoney"><span class="m1"><span>本月已收返费</span><b class="num">${money(M.paidM)}</b></span><span class="m2"><span><i>待收</i><b class="num">${money(M.wait)}</b></span><span><i>在岗</i><b class="num">${M.arr} 人</b></span></span></button>
  ${sech('今天要办的事', L.length ? `${L.length} 件` : '')}
  ${shown.length ? `<div class="stack">${shown.map(x => `<button class="todo ${x.k}" data-a="${x.a}" data-arg="${esc(x.arg)}"><span class="ti">${ic(x.i, 20)}</span><span class="sp"><b>${esc(x.t)}</b><span class="s">${esc(x.s)}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>` : (R ? `<div class="card"><div class="hint">现在没有要办的事。看看下面推荐的单，有合适的就接。</div></div>` : empty('今天没有要办的事', '去“单子”看看新单，或者先把求职者录进“人选”') + `<div class="btns">${btn('看新单', 'tab', 'pool', 'block')}${btn('录入人选', 'tab', 'people', 'sec block')}</div>`)}
  ${L.length > 3 ? `<button class="lnk" data-a="homeAll">${ui.homeAll ? '收起 ‹' : `还有 ${L.length - 3} 件，点开看全部 ›`}</button>` : ''}
  ${R}`;
};

/* ---------- 二、求职者第一屏：我的报名进展 + 下一步 ---------- */
function workerNext() {
  const gs = mySigs().filter(g => g.status !== 'withdrawn' && g.status !== 'dup' && g.status !== 'declined');
  const T0 = g => (D.orders[g.orderId] || {}).title || '这个岗位';
  const rec = gs.filter(g => g.status === 'recommended');
  const ask = rec.find(g => !g.confirm);
  if (ask) return { i: 'clock', t: '下一步：确认能不能按时到岗', s: `「${T0(ask)}」${(D.orders[ask.orderId] || {}).when ? '到岗：' + (D.orders[ask.orderId] || {}).when : '企业在等你回复'}`, btns: btn('我会到', 'wConfirm', ask.id + '|yes', '') + btn('来不了', 'wConfirm', ask.id + '|no', 'sec') };
  const go = rec.find(g => g.confirm === 'yes' && !g.checkinAt);
  if (go) return { i: 'pin', t: '下一步：到岗当天按时到', s: `「${T0(go)}」${(D.orders[go.orderId] || {}).when ? '到岗：' + (D.orders[go.orderId] || {}).when + '。' : ''}到了就在下面点“我已到达”` };
  const wait = gs.find(g => g.status === 'signup');
  if (wait) return { i: 'send', t: '现在不用做什么', s: wait.spare ? `「${T0(wait)}」你是超报，有空位中介会通知你，没排上也不算爽约` : `「${T0(wait)}」等中介把你报给企业，有进展会在这里更新` };
  const arr = gs.find(g => g.status === 'arrived');
  if (arr) return { i: 'check', t: '已到岗，祝工作顺利', s: `「${T0(arr)}」企业已确认你到岗。工资由企业直接发给你，有问题找你的中介` };
  return { i: 'briefcase', t: '还没有报名', s: '去“岗位”里看看中介现在在招什么，不收任何费用', btns: btn('去看岗位', 'tab', 'jobs', '') };
}
(function () {
  const wm = workerMine;
  workerMine = function () {
    const h = wm.apply(this, arguments), n = workerNext();
    const card = `<div class="card nxt"><div class="rowx"><span class="oi sm">${ic(n.i, 20)}</span><div class="sp"><b>${esc(n.t)}</b><div class="meta">${esc(n.s)}</div></div></div>${n.btns ? `<div class="btns">${n.btns}</div>` : ''}</div>`;
    return h.replace(/^(<div class="hd">[\s\S]*?<\/div><\/div><\/div>)/, '$1' + card);
  };
  /* 登录后，有报名的人先看到“我的报名”，没报名的先看岗位 */
  const wv = workerView;
  workerView = function () {
    if (sess.worker && sess.wAgent && D.agents[sess.wAgent] && ui.wFirst !== sess.worker.phone && Object.keys(D.signups || {}).length) {
      ui.wFirst = sess.worker.phone;
      if (mySigs().some(g => g.status !== 'withdrawn' && g.status !== 'dup')) ui.tab.worker = 'mine';
    }
    return wv.apply(this, arguments);
  };
})();

/* ---------- 三、企业：到岗名单（给门卫 / 领班），复制、下载表格、打印 ---------- */
function rosterRows(oid) {
  const ag = g => (D.agents[g.agentId] || {}).name || '中介';
  return oSigs(oid).filter(g => g.status === 'recommended' || g.status === 'arrived')
    .sort((x, y) => ag(x).localeCompare(ag(y), 'zh') || String(x.name || '').localeCompare(String(y.name || ''), 'zh'))
    .map((g, i) => ({ n: i + 1, name: g.name || '', tail: String(g.phone || '').slice(-4), agent: ag(g), st: g.status === 'arrived' ? '已到岗' : '待到岗' }));
}
const rosterTitle = o => o.title + ' 到岗名单';
function rosterText(oid) {
  const o = D.orders[oid], R = rosterRows(oid), a = R.filter(r => r.st === '已到岗').length;
  return [rosterTitle(o), `${o.entName || ''} · ${o.area || ''}${o.when ? ' · 到岗：' + o.when : ''}`, `共 ${R.length} 人（已到岗 ${a}，待到岗 ${R.length - a}）`, ''].concat(R.map(r => `${r.n}. ${r.name}　尾号${r.tail}　${r.agent}　${r.st}`)).join('\n');
}
const csvCell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function rosterCsv(oid) {
  const o = D.orders[oid], R = rosterRows(oid);
  return '﻿' + [['序号', '姓名', '手机尾号', '中介', '状态', '岗位', '企业', '到岗时间']].concat(R.map(r => [r.n, r.name, r.tail, r.agent, r.st, o.title, o.entName || '', o.when || ''])).map(r => r.map(csvCell).join(',')).join('\r\n');
}
async function saveFile(name, text, mime, plain) {
  try {
    const d = window.claude && claude.use ? await claude.use('downloads') : null;
    if (d) { await d.save({ filename: name, data: new Blob([text], { type: mime }) }); return 'ok'; }
  } catch (e) { if (e && e.code === 'declined') return 'declined'; }
  try {
    const url = URL.createObjectURL(new Blob([text], { type: mime })), a = document.createElement('a');
    a.href = url; a.download = plain || name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); return 'ok';
  } catch (e) { return 'fail'; }
}
function rosterRow(oid) {
  const n = rosterRows(oid).length; if (!n) return '';
  return `<button class="rowx rosterbtn" data-a="openRoster" data-arg="${esc(oid)}"><span class="sp"><b>到岗名单</b><span class="meta">${n} 人 · 给门卫、领班用，可复制、下载、打印</span></span><span class="lnk" style="min-height:0">导出</span></button>`;
}
(function () {
  const e0 = entOrderPage;
  entOrderPage = function (id) {
    const h = e0.apply(this, arguments), r = rosterRow(id);
    return r ? h.replace('<div class="kp">', r + '<div class="kp">') : h;
  };
})();
SHEETS.roster = s => {
  const o = D.orders[s.id]; if (!o) return '<h2>找不到这张订单</h2>';
  const R = rosterRows(s.id), a = R.filter(r => r.st === '已到岗').length;
  return `<h2>${esc(rosterTitle(o))}</h2><div class="hint">共 ${R.length} 人，已到岗 ${a}，待到岗 ${R.length - a}。手机号只写后 4 位，门卫核对够用，名单丢了也不外泄。这是此刻的名单，之后有人新增要重新导出。</div>
  ${R.length ? `<div class="grp">${R.map(r => `<div class="wk"><span class="num" style="width:22px;color:var(--ink3)">${r.n}</span><div class="t"><b>${esc(r.name)} ${chip(r.st, r.st === '已到岗' ? 'g' : '')}</b><span>尾号 ${esc(r.tail)} · ${esc(r.agent)}</span></div></div>`).join('')}</div>` : empty('还没有人', '中介把人报给企业后，这里会出现名单')}
  ${R.length ? `<div class="btns">${btn('复制文字', 'rosterCopy', s.id, '')}${btn('下载表格', 'rosterCsv', s.id, 'sec')}${btn('打印', 'rosterPrint', s.id, 'sec')}</div><div class="hint">“复制文字”可以直接粘到微信群；“下载表格”是 Excel 能打开的 CSV。</div>` : ''}
  ${btn('关闭', 'closeSheet', null, 'sec block')}`;
};
Object.assign(ACT, {
  openRoster: id => openSheet('roster', { id }),
  rosterCopy: id => copyText(rosterText(id), '已复制，可以粘到微信群'),
  rosterCsv: async id => { const o = D.orders[id]; if (!o) return; const d = new Date(T()), ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    const r = await saveFile(rosterTitle(o).replace(/[\\/:*?"<>|\s]+/g, '_') + '.csv', rosterCsv(id), 'text/csv;charset=utf-8', 'roster-' + id + '-' + ymd + '.csv'); toast(r === 'declined' ? '已取消' : r === 'ok' ? '表格已生成（若没有下载，请用“复制文字”）' : '这里不能下载，请用“复制文字”'); },
  rosterPrint: id => {
    const o = D.orders[id]; if (!o) return; const R = rosterRows(id);
    let box = document.getElementById('proot'); if (box) box.remove();
    box = document.createElement('div'); box.id = 'proot';
    box.innerHTML = `<h1>${esc(rosterTitle(o))}</h1><p>${esc(o.entName || '')} · ${esc(o.area || '')}${o.when ? ' · 到岗：' + esc(o.when) : ''}</p><table><thead><tr><th>序号</th><th>姓名</th><th>手机尾号</th><th>中介</th><th>状态</th><th>签到</th></tr></thead><tbody>${R.map(r => `<tr><td>${r.n}</td><td>${esc(r.name)}</td><td>${esc(r.tail)}</td><td>${esc(r.agent)}</td><td>${r.st}</td><td></td></tr>`).join('')}</tbody></table>`;
    document.body.appendChild(box);
    const done = () => { try { box.remove(); } catch (e) { } window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    try { window.print(); } catch (e) { toast('这里不能打印，请用“复制文字”'); }
    setTimeout(done, 4000);
  }
});

/* ---------- 四、运营概览顶部两个数：首个中介接单耗时、到岗率 ---------- */
function fmtDur(ms) { const m = Math.round(ms / 60000); return m < 1 ? '不到 1 分钟' : m < 60 ? m + ' 分钟' : m < 1440 ? (m / 60).toFixed(1).replace(/\.0$/, '') + ' 小时' : (m / 1440).toFixed(1).replace(/\.0$/, '') + ' 天'; }
const medianOf = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
function opsTwo() {
  const cl = vals('claims'), os = vals('orders').filter(o => o.status !== 'review');
  const durs = [], none = [];
  os.forEach(o => {
    const cs = cl.filter(c => c.orderId === o.id && c.createdAt >= o.createdAt);
    if (cs.length) durs.push(Math.min.apply(null, cs.map(c => c.createdAt)) - o.createdAt); else if (o.status === 'open') none.push(o);
  });
  const sg = vals('signups'), arr = sg.filter(g => g.status === 'arrived').length, no = sg.filter(g => g.status === 'noshow').length, rate = arr + no ? Math.round(100 * arr / (arr + no)) : null;
  return `<div class="opstwo">
  <div class="tw1"><div class="l">发单后首个中介接单</div><div class="n num">${durs.length ? fmtDur(medianOf(durs)) : '—'}</div><div class="d">${durs.length ? `中位数 · 共 ${durs.length} 张订单有人接` : '还没有订单被接'}${none.length ? ` · ${none.length} 张还没人接` : ''}</div></div>
  <div class="tw1"><div class="l">报名后的到岗率</div><div class="n num">${rate == null ? '—' : rate + '%'}</div><div class="d">${arr + no ? `已到岗 ${arr} · 没来 ${no}（只算企业已标记的）` : '企业标记到岗 / 没来之后开始统计'}</div></div></div>`;
}
(function () {
  const o0 = opsOverview;
  opsOverview = function () { const h = o0.apply(this, arguments), t = opsTwo(); return h.replace(/^(<div class="hint"[^>]*>[\s\S]*?<\/div>)/, t + '$1'); };
})();

Object.assign(ACT, { homeAll: () => { ui.homeAll = !ui.homeAll; render(); } });
