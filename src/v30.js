/* ============ 招聘多了怎么办：筛选排序、折叠更早的、新招聘通知合并（第七版 · 第八轮） ============
   企业一个群里招聘会越来越多，中介也会加很多群。做法：
   1. “招聘中”列表：排序（最新 / 快满 / 返费高 / 报名多），多了出搜索框、按地区筛；中介端多一个“适合我的人选”
   2. 群里消息很多时，只显示最近 40 条，更早的点“查看更早的 N 条”
   3. 群里的普通成员：一天只收一条“今天新发 N 条招聘”，核心中介和“先给核心看”的单仍然一条条通知
   ================================================================ */
const GRP_FOLD = 40;
const LIVE_SORTS = [['new', '最新'], ['full', '快满'], ['fee', '返费高'], ['reg', '报名多']];
/* 返费“大概一个人能拿多少”，只用来排序（按每月 20 天、每天 8 小时粗算，不是精确值） */
const feeScore = o => { const f = o.fee || {}, a = +f.amount || 0; return f.mode === 'month' ? a * (f.months || 6) : f.mode === 'day' ? a * 20 : f.mode === 'hour' ? a * 160 : a; };
function liveFilter(list) {
  const a = A(), q = normTxt(ui.gLiveQ || ''), ar = ui.gLiveArea || '', fit = !!ui.gLiveFit && !!a, k = ui.gLiveSort || 'new';
  let L = list.slice();
  if (q) L = L.filter(o => normTxt([o.title, o.area, o.tag || '', (o.tags || []).join('')].join(' ')).includes(q));
  if (ar) L = L.filter(o => areaOf(o) === ar);
  if (ui.gLiveTag) L = L.filter(o => o.tag === ui.gLiveTag);
  if (fit) L = L.filter(o => orderLeft(o) > 0 && matchFor(a, o, null).length > 0);
  const left = o => orderLeft(o) > 0 ? orderLeft(o) : 1e6;
  L.sort(k === 'full' ? (x, y) => left(x) - left(y) || lastTouch(y) - lastTouch(x)
    : k === 'fee' ? (x, y) => feeScore(y) - feeScore(x) || lastTouch(y) - lastTouch(x)
    : k === 'reg' ? (x, y) => orderClaimN(y) - orderClaimN(x) || lastTouch(y) - lastTouch(x)
    : (x, y) => lastTouch(y) - lastTouch(x));
  return L;
}
function liveRowsHTML(list) {
  const L = liveFilter(list), isE = sess.role === 'ent';
  if (!L.length) return `<div class="meta" style="padding:14px 12px">没有符合的招聘${(ui.gLiveQ || ui.gLiveArea || ui.gLiveTag || ui.gLiveFit) ? '，换个条件试试' : ''}</div>`;
  return L.map(o => { const n = orderClaimN(o); return `<button class="glr" data-a="grpJump" data-arg="${esc(o.id)}"><span class="t">${esc(o.title)}<small>${esc(areaOf(o) || '地区见原文')} · 返 ${esc(feeShow(o))}${isE && n ? ' · ' + n + ' 家接' : ''}${o.stopNew ? ' · 已停招' : ''}${o.refreshedAt ? ' · ' + esc(ago(o.refreshedAt)) + '刷新' : ''}</small></span><span class="n">${orderLeft(o) > 0 ? '剩 ' + orderLeft(o) : '满了'}</span></button>`; }).join('');
}
function liveToolHTML(list) {
  const a = A(), areas = Array.from(new Set(list.map(o => areaOf(o)).filter(Boolean))).slice(0, 6), sort = ui.gLiveSort || 'new';
  const tags = Array.from(new Set(list.map(o => o.tag).filter(Boolean))).slice(0, 6);
  if (ui.gLiveTag && !tags.includes(ui.gLiveTag)) ui.gLiveTag = '';
  const c = (label, act, arg, on) => `<button type="button" class="gsc ${on ? 'on' : ''}" data-a="${act}"${arg != null ? ` data-arg="${esc(arg)}"` : ''} aria-pressed="${!!on}">${esc(label)}</button>`;
  return `<div class="glt">${LIVE_SORTS.map(([k, t]) => c(t, 'gLiveSort', k, sort === k)).join('')}${a ? c('适合我的人选', 'gLiveFit', null, !!ui.gLiveFit) : ''}</div>`
    + (list.length > 8 ? `<input class="gq" data-f="glq" placeholder="搜岗位、地区" value="${esc(ui.gLiveQ || '')}" autocomplete="off">` : '')
    + (tags.length ? `<div class="glt">${tags.map(x => c(x, 'gLiveTag', x, ui.gLiveTag === x)).join('')}</div>` : '')
    + (areas.length >= 2 ? `<div class="glt">${areas.map(x => c(x, 'gLiveArea', x, ui.gLiveArea === x)).join('')}</div>` : '');
}
const liveListNow = () => grpItems(ui.gLiveEid).filter(i => i.k === 'post' && grpLive(i.o)).map(i => i.o);
root0.addEventListener('input', e => {
  const t = e.target; if (!t || !t.dataset || t.dataset.f !== 'glq') return;
  ui.gLiveQ = t.value; const g = document.getElementById('gll'); if (g) g.innerHTML = liveRowsHTML(liveListNow());     /* 只换下面的列表，输入框不重画，打字不会断 */
});
Object.assign(ACT, {
  gLiveSort: k => { ui.gLiveSort = k; render(); },
  gLiveArea: x => { ui.gLiveArea = ui.gLiveArea === x ? '' : x; render(); },
  gLiveTag: x => { ui.gLiveTag = ui.gLiveTag === x ? '' : x; render(); },
  gLiveFit: () => { ui.gLiveFit = !ui.gLiveFit; render(); },
  grpMore: eid => { ui.gShow = ui.gShow || {}; ui.gShow[eid] = (ui.gShow[eid] || GRP_FOLD) + GRP_FOLD; render(); },
});
/* 换了一个群，筛选条件清掉，免得带着上一个群的“搜索：保安” */
(function () { const g0 = ACT.openGrp; ACT.openGrp = function (eid) { if (ui.gLiveEid && ui.gLiveEid !== eid) { ui.gLiveQ = ''; ui.gLiveArea = ''; ui.gLiveTag = ''; ui.gLiveFit = false; ui.gLiveSort = 'new'; } return g0.apply(this, arguments); }; })();

/* ---------- 一天只收一条“今天新发 N 条” ---------- */
const dayKey = () => Math.floor((T() + 8 * H) / DAY);
function mergeNewPost(a, o) {
  const id = `gnew-${o.entId}-${a.id}-${dayKey()}`, n = D.notices[id];
  const oids = ((n && n.oids) || []).slice(), titles = ((n && n.titles) || []).slice();
  if (oids.includes(o.id)) return;
  oids.push(o.id); titles.push(o.title);
  const k = oids.length;
  const title = k === 1 ? `${o.entName} 群里发了新招聘` : `${o.entName} 群里今天新发了 ${k} 条招聘`;
  const body = k === 1 ? `招 ${o.qty} 人「${o.title}」（${o.area}），返费 ${feeTxt(o.fee)}。` : `${titles.slice(0, 3).join('、')}${k > 3 ? ' 等 ' + k + ' 条' : ''}。点开群看详情。`;
  if (n) return patch('notices', id, { title, body, oids, titles, read: false, createdAt: T() });
  return notify('agent', a.id, title, body, id, false, { oids, titles });
}
(function () {
  const n0 = noteDest;
  noteDest = function (n) {
    const m = String((n && n.id) || '').match(/^gnew-([^-]+)-([^-]+)-\d+$/);
    if (m) return { a: 'openGrp', arg: m[1], label: '去群里看 ›' };
    return n0.apply(this, arguments);
  };
  /* 点进群看过了，当天那条合并的通知也算读过 */
  const mr0 = markGrpRead;
  markGrpRead = function (eid) {
    const r = mr0.apply(this, arguments), a = A();
    if (a) vals('notices').forEach(x => { if (!x.read && x.toId === a.id && String(x.id).startsWith(`gnew-${eid}-${a.id}-`)) patch('notices', x.id, { read: true }); });
    return r;
  };
})();
