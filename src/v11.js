
/* =====================================================================
   第五版 · 12-09 更新
   一、发布页：首屏就是“一句话 / 粘贴”大框，识别后只核对
   二、中介首页：“适合你手里的人”的单，每张写一句理由
   三、刷卡：一张一张上下滑，看中点“接这单 / 我要报名”
   ===================================================================== */
IC.down = 'M6 9l6 6 6-6';

/* ---------- 一、发布页 ---------- */
const PUB_EX = [
  ['仓库分拣', '招 10 个仓库分拣，东莞长安，22 元/小时，包吃住，返 2 元/小时，急'],
  ['商场保安', '商场保安 8 人，广州天河，日薪 150，男，18 到 45 岁，要保安证，晚班，返 20 元/天，明天上午 9 点到岗']
];
/* 要不要把下面一项项的表单展开：手动填、照着再发一单、识别后缺东西 / 有猜的，都要展开 */
function pubManual() {
  const f = ui.form || {};
  if (f._from || f._manual) return true;
  if (f._n === 0) return true;
  return f._n != null && ((f._miss || []).length > 0 || (f._guess || []).length > 0);
}
function pubTop(e, c, verified) {
  const f = ui.form || {};
  if (f._from) return `<div class="card stack"><div><b>照着「${esc(f._from)}」再发一单</b><div class="hint">下面已经填好了，只改要改的（比如人数），然后点“立即发布”。到岗时间、通知、改价格这些，发布后在订单群里再说。</div></div><div class="btns">${btn('不用这张', 'repostOff', null, 'sec')}${btn(ic('send', 18) + '立即发布', 'publishGo', null, '', c.ok ? '' : 'disabled')}</div></div>`;
  const txt = String(F('ptext', '')).trim(), rec = f._n != null, man = pubManual();
  /* 识别过以后：原文收成两行，只剩下面一个“发布订单”，不再并排两个都叫发布的按钮 */
  if (rec && txt && !f._pasteOpen) {
    const head = txt.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 3).join('\n');
    return `<div class="card stack pubh"><div class="rowx"><b class="pubt">原文已识别</b><button type="button" class="lnk" data-a="pubReopen" style="margin:0">改原文 ›</button></div><div class="hint" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line">${esc(head)}</div>${recogHint()}</div>`;
  }
  const recent = vals('orders').filter(o => o.entId === e.id).sort(byNew).slice(0, 2);
  const area = fld('招聘文字', 'ptext', { area: 1, rows: 7, ph: '例如：招 10 个仓库分拣，东莞长安，22 元/小时，包吃住，返 2 元/小时，急' }).replace('<label', '<label class="vh"');
  const help = !txt && !rec ? `<div class="qchips"><span class="meta" style="align-self:center">试一下：</span>${PUB_EX.map((x, i) => `<button type="button" class="qch" data-a="pubEx" data-arg="${i}">${esc(x[0])}</button>`).join('')}${recent.map(o => `<button type="button" class="qch" data-a="repost" data-arg="${esc(o.id)}">再发一单：${esc(o.title)}</button>`).join('')}</div>` : '';
  return `<div class="card stack pubh"><div><b class="pubt">把招工的话贴进来</b><div class="hint">整段粘贴微信群里的招工话术，或者一句话说完。手机键盘上的话筒也可以直接说，不用打字。</div></div>
  ${area}
  ${rec ? btn('重新识别（会盖掉下面填的）', 'parseGo', null, 'block') : verified ? btn(ic('send', 18) + '识别并发布', 'quickPub', null, 'block') + `<button type="button" class="lnk" data-a="parseGo">只识别，先核对一下 ›</button>` : btn('识别并核对', 'parseGo', null, 'block')}
  ${verified ? '<div class="hint">话里有岗位、地区、人数、工资、返费就一步上线，缺哪项会告诉你。发布后随时可以在订单群里改。</div>' : ''}
  ${help}${rec ? recogHint() : ''}
  ${!rec && !man ? `<button type="button" class="lnk" data-a="pubManual">不想贴？一项项手动填 ›</button>` : ''}</div>`;
}
/* 识别完整、没有猜的和缺的：只给一张“核对”小卡 */
function pubSummary(f, e) {
  const u = ui.form || {}; if (u._from || u._n == null || pubManual()) return '';
  const rows = [['岗位', f.title], f.area ? ['地区', f.area] : null, ['招聘人数', f.qty + ' 人'], ['工资', f.pay + ' 元/' + f.payUnit], ['中介返费', feeTxt({ mode: f.mode, amount: f.fee, months: f.months })]].filter(Boolean);
  return `<div class="card stack"><div class="rowx"><b>已识别，核对一下</b>${chip('没有猜的、没有缺的', 'g')}</div><div class="grp" style="box-shadow:none;border:1px solid var(--line)">${rows.map(r => li(esc(r[0]), esc(r[1]))).join('')}</div><button type="button" class="lnk" data-a="pubManual">要改或要补充（福利、证件、地址…）›</button></div>`;
}
function pubFoot(e, c, verified) {
  const u = ui.form || {}, ready = u._from || u._manual || u._n != null;
  const bad = c.items.filter(i => !i.ok || i.warn);
  return `${verifyBlock(e)}${ready ? `${bad.length ? `<div class="card stack">${bad.map(i => `<div class="rowx top" style="gap:10px;color:${i.warn ? 'var(--warn-ink)' : 'var(--bad-ink)'}">${ic('alert', 18, 2.4)}<span style="color:var(--ink)">${esc(i.t)}</span></div>`).join('')}</div>` : ''}
  ${pubOutBox(e)}
  ${btn(verified ? '发布订单' : '提交审核', 'publishGo', null, 'block', c.ok ? '' : 'disabled')}
  <div class="hint">发布后先发在你的群里，群里的中介能直接报名并收到提醒。</div>` : ''}`;
}
Object.assign(ACT, {
  pubManual: () => { ui.form._manual = true; render(); setTimeout(() => { const i = document.getElementById('f-title'); if (i) i.scrollIntoView({ block: 'center' }); }, 30); },
  pubEx: i => { ui.form.ptext = PUB_EX[+i][1]; render(); },
  pubReopen: () => { ui.form._pasteOpen = true; render(); setTimeout(() => { const i = document.getElementById('f-ptext'); if (i) { i.focus(); i.scrollIntoView({ block: 'center' }); } }, 40); }
});

/* ---------- 二、适合你手里的人 ---------- */
const wantWords = w => String(w || '').split(/[、,，;；/\s]+/).filter(Boolean);
function personMatch(a, p, o) {
  const nm = p.name && String(p.name).trim(); if (!nm || p.forgotten) return null;
  const inf = infoSnap(p) || {};
  if (hardNo(o, inf).length) return null;                 // 要持证、没证：不算合适
  const ft = pplFit(a, p, o); if (!ft.ok) return null;     // 时间撞了 / 在别处上班
  if (mismatchOf(o, inf).length) return null;             // 性别 / 年龄 / 身高不符
  const why = [], k = kwOf(o.title);
  const want = wantWords(p.want).some(w => String(o.title).includes(w) || w.includes(k) || (o.tags || []).includes(w));
  const cs = reqCerts(o).filter(c => c !== '相关证件'), held = heldCerts(p);
  const cert = (cs.length && cs.every(c => held.includes(c))) || (reqCerts(o).includes('相关证件') && held.length > 0);
  if (!want && !cert) return null;
  if (want) why.push('想做' + String(p.want).trim());
  if (cert) why.push(cs.length ? '有' + cs.join('、') : '有证件');
  const city = String(p.city || '').trim(), area = String(o.area || '');
  if (city && area && (area.includes(city) || city.includes(area.slice(0, 2)))) why.push('住' + city + '一带');
  if (ft.k === 'free') why.push('空闲');
  return { p, why, free: ft.k === 'free', score: (want ? 3 : 0) + (cert ? 3 : 0) + (why.length - (want ? 1 : 0) - (cert ? 1 : 0)) };
}
function matchFor(a, o, c) {
  return myPeople(a).filter(p => !(c && sigOfPerson(c, p))).map(p => personMatch(a, p, o)).filter(Boolean).sort((x, y) => y.score - x.score);
}
const matchNames = m => m.slice(0, 3).map(x => esc(String(x.p.name).trim()) + '（' + esc(x.why[0]) + '）').join('、') + (m.length > 3 ? ' 等 ' + m.length + ' 人' : '');
function matchSection(a, n) {
  if (!myPeople(a).length) return '';
  const cl = myClaims(a).filter(c => c.status === 'active'), L = [];
  vals('orders').filter(o => visibleOrder(o, a)).forEach(o => {
    const c = cl.find(x => x.orderId === o.id), left = c ? c.qty - countFilled(c.id) : orderLeft(o);
    if (left <= 0) return;
    const m = matchFor(a, o, c); if (m.length) L.push({ o, c, left, m });
  });
  if (!L.length) return '';
  L.sort((x, y) => (!!y.c - !!x.c) || Math.min(y.m.length, y.left) - Math.min(x.m.length, x.left) || (y.m.filter(z => z.free).length - x.m.filter(z => z.free).length) || feeEst(y.o.fee) - feeEst(x.o.fee));
  const card = r => { const o = r.o, c = r.c, allFree = r.m.every(z => z.free); return `<button class="rcm" data-a="${c ? 'goClaim' : 'openOrder'}" data-arg="${esc(c ? c.id : o.id)}"><span class="oi sm">${ic(orderIcon(o.title), 20)}</span><span class="sp"><b>${esc(o.title)}</b><span class="meta">${esc(o.entName)} · ${esc(o.area)}</span><span class="meta" style="color:var(--ink)">${matchNames(r.m)}</span><span class="chips">${chip(r.m.length + ' 人合适', 'g')}${c ? chip('你已接，还能报 ' + r.left + ' 个', 'i') : chip('还缺 ' + r.left + ' 人', '')}${allFree ? chip('都空闲，现在就能报', 'g') : ''}</span></span><span class="rf"><b class="num">${o.fee.amount}</b><i>${feeUnit(o.fee)}</i></span></button>`; };
  return `${sech('适合你手里的人', '按人选的意向、证件、时间配对')}<div class="stack">${L.slice(0, n).map(card).join('')}</div>`;
}
(function () {
  const p0 = poolBody;
  poolBody = function (a) {
    const h = p0(a), q = F('psq', '').trim(); if (q || ui.filter !== 'all') return h;
    const m = matchSection(a, 3); if (!m) return h;
    const re = /<div class="sech"><h3>(为你推荐|大家都在看)/, i = h.search(re);
    if (i >= 0) return h.slice(0, i) + m + h.slice(i);
    return h.replace('<div class="fch">', m + '<div class="fch">');
  };
})();

/* ---------- 三、刷卡 ---------- */
const wjSeg = () => { const v = ui.seg.wjobs || 'list'; return `<div class="segc"><button class="${v === 'list' ? 'on' : ''}" data-a="seg" data-arg="wjobs|list">列表</button><button class="${v === 'deck' ? 'on' : ''}" data-a="seg" data-arg="wjobs|deck">刷卡</button></div>`; };
const deckSeenN = () => Object.keys(ui.deckSeen || {}).length;
const deckShell = (cards, N, fresh) => `<div class="deckw"><div class="dkbar"><span class="meta">${fresh ? '刚发布 ' + fresh + ' 单 · ' : ''}已看 <b id="dk-seen" class="num">${deckSeenN()}</b> / ${N} 张</span><span class="dkbtn"><button type="button" data-a="deckGo" data-arg="-1" aria-label="上一张">${ic('up', 18)}</button><button type="button" data-a="deckGo" data-arg="1" aria-label="下一张">${ic('down', 18)}</button></span></div><div class="deck" tabindex="0" role="region" aria-label="岗位卡片，上下滑动换下一张">${cards}</div></div>`;
const dkTags = o => (o.tags || []).length ? `<div class="chips">${o.tags.slice(0, 5).map(t => chip(esc(t))).join('')}</div>` : '';
function deckItemsAgent(a) {
  return recommend(a, 99).map(r => { const m = matchFor(a, r.o); return { o: r.o, why: r.why, m, s: r.s + (m.length ? 6 + Math.min(m.length, 4) : 0) }; }).sort((x, y) => y.s - x.s || byNew(x.o, y.o));
}
function dkAgentCard(a, it, i, N) {
  const o = it.o, e = D.ents[o.entId] || {}, hn = entStats(e).honor, fol = isFollow(a.id, o.entId), left = orderLeft(o), ok = a.cert === 'verified';
  const chips = it.why.slice(0, 2).map(w => chip(esc(w), 'g')).join('') + (o.urgent ? chip('加急', 'w') : '') + (hotN(o) ? chip('火爆', 'w') : '');
  return `<section class="dk" data-oid="${esc(o.id)}" aria-label="第 ${i + 1} 张，共 ${N} 张">
  <div class="dkt"><span class="chips">${chips}</span><span class="meta num">${i + 1} / ${N}</span></div>
  <div class="dkh"><div class="oi">${ic(orderIcon(o.title), 26)}</div><div class="sp"><b class="dkn">${esc(o.title)}</b><span class="meta">${esc(o.entName)} · ${esc(o.area)}</span></div></div>
  <div class="dkm"><span>返费 · 你赚</span><span class="big"><b class="num">${o.fee.amount}</b><i>${feeUnit(o.fee)}</i></span><span class="s">约 ${money(feeEst(o.fee))}/人 · ${feeEstNote(o.fee)}</span></div>
  <div class="dkp">工资 <b class="num">${esc(o.pay.amount)}</b> 元/${esc(o.pay.unit)} <span class="meta">企业直接发给求职者</span></div>
  ${dkTags(o)}${o.when ? `<div class="meta">到岗：${esc(o.when)}</div>` : ''}
  <div class="dkf"><div><b class="num">${left}</b><span>还缺人</span></div><div><b class="num">${liveClaims(o.id).length}</b><span>家中介在接</span></div><div><b class="num">${hn}%</b><span>企业守信</span></div></div>
  ${it.m.length ? `<div class="dkx">${ic('users', 16)}<span>你手里 <b>${it.m.length}</b> 人合适：${matchNames(it.m)}</span></div>` : ''}
  <div class="dka"><button type="button" class="star ${fol ? 'on' : ''}" data-a="follow" data-arg="${esc(o.entId)}" aria-label="关注这家企业">${ic('star', 24)}</button>${btn('问企业', 'openDm', o.id, 'sec')}${ok ? btn('接这单', 'openOrder', o.id) : btn('先去认证', 'openCert', null)}</div></section>`;
}
const dkEnd = (N, body) => `<section class="dk dkend" data-oid=""><div class="stack" style="align-items:stretch">${body}</div></section>`;
function deckAgent(a) {
  const L = deckItemsAgent(a);
  if (!L.length) return empty('暂时没有新单', '企业发布新订单后，会出现在这里');
  const N = L.length, fresh = L.filter(x => T() - (x.o.createdAt || 0) < DAY).length, mn = L.filter(x => x.m.length).length;
  const end = dkEnd(N, `<b class="t">今天先看到这里</b><div class="hint">你看了 ${deckSeenN()} 张，其中 ${mn} 张正好有你手里的人合适。看过的单已经记下，下一批会更贴近你。</div>${btn('回到首页，看适合你的人的单', 'deckHome', null, 'block')}${btn('再刷一遍', 'deckReset', null, 'sec block')}${btn('回到列表', 'seg', 'pool|new', 'sec block')}`);
  return deckShell(L.map((it, i) => dkAgentCard(a, it, i, N)).join('') + end, N, fresh);
}
function deckWorker(a, ok, jobs, mine) {
  if (!ok) return alertBox('这位中介还没有通过平台认证，暂时不能报名。', '', 'lock');
  if (!jobs.length) return empty('这位中介暂时没有在招的岗位', '等中介接单后，这里会出现岗位');
  const N = jobs.length;
  const card = (c, i) => {
    const o = D.orders[c.orderId], s = cstat(c.id), full = s.filled >= c.qty, done = mine.some(g => g.claimId === c.id && g.status !== 'withdrawn'), pay = c.lockedPay || o.pay;
    const act = done ? btn('已报名', 'noop', null, 'sec block', 'disabled') : full && s.spare < spareCap(c) ? btn('名额已满，报名超报', 'openSignup', c.id, 'sec block') : full ? btn('报名已满', 'noop', null, 'sec block', 'disabled') : btn('我要报名', 'openSignup', c.id, 'block');
    return `<section class="dk" data-oid="${esc(o.id)}" aria-label="第 ${i + 1} 张，共 ${N} 张">
    <div class="dkt"><span class="chips">${o.urgent ? chip('急招', 'w') : ''}</span><span class="meta num">${i + 1} / ${N}</span></div>
    <div class="dkh"><div class="oi">${ic(orderIcon(o.title), 26)}</div><div class="sp"><b class="dkn">${esc(o.title)}</b><span class="meta">${esc(o.entName)} · ${esc(o.area)}</span></div></div>
    <div class="dkm"><span>工资</span><span class="big"><b class="num">${esc(pay.amount)}</b><i>元/${esc(pay.unit)}</i></span><span class="s">企业直接发给你，报名不收任何费用</span></div>
    ${dkTags(o)}${o.when ? `<div class="meta">到岗：${esc(o.when)}</div>` : ''}${o.desc ? `<div class="meta">${esc(o.desc)}</div>` : ''}
    <div class="dkf"><div><b class="num">${c.qty}</b><span>招人</span></div><div><b class="num">${s.filled}</b><span>已报名</span></div><div><b class="num">${Math.max(0, c.qty - s.filled)}</b><span>还缺</span></div></div>
    <div class="dka">${act}</div></section>`;
  };
  const end = dkEnd(N, `<b class="t">这位中介现在的岗位就这些</b><div class="hint">看了 ${deckSeenN()} 张。有新岗位，${esc(a.name)} 接单后会出现在这里。</div>${btn('再看一遍', 'deckReset', null, 'block')}${btn('回到列表', 'seg', 'wjobs|list', 'sec block')}`);
  return deckShell(jobs.map(card).join('') + end, N, 0);
}
/* 上下滑到哪一张：记下来；看过的单，离开刷卡时一次记进“你常看的”里（越刷越准） */
const dkReduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function deckIndex(el) {
  const k = [...el.children]; if (!k.length) return 0; const base = k[0].offsetTop; let best = 0, bd = 1e9;
  k.forEach((c, i) => { const d = Math.abs(c.offsetTop - base - el.scrollTop); if (d < bd) { bd = d; best = i; } });
  return best;
}
function deckSync(el) {
  const i = deckIndex(el); ui.deckIdx = i; const k = el.children[i], oid = k && k.dataset.oid;
  if (oid) { ui.deckSeen = ui.deckSeen || {}; ui.deckSeen[oid] = 1; ui.deckViews = ui.deckViews || {}; ui.deckViews[oid] = 1; }
  const n = document.getElementById('dk-seen'); if (n) n.textContent = deckSeenN();
}
function flushDeck() {
  const ids = Object.keys(ui.deckViews || {}); ui.deckViews = {};
  if (sess.role === 'agent') ids.forEach(id => { try { trackView(id); } catch (e) { } });
}
let dkTm = 0;
document.addEventListener('scroll', ev => { const t = ev.target; if (!t || !t.classList || !t.classList.contains('deck')) return; clearTimeout(dkTm); dkTm = setTimeout(() => deckSync(t), 80); }, true);
document.addEventListener('keydown', ev => { const t = ev.target; if (!t || !t.classList || !t.classList.contains('deck')) return; if (ev.key === 'ArrowDown' || ev.key === 'PageDown') { ev.preventDefault(); ACT.deckGo(1); } else if (ev.key === 'ArrowUp' || ev.key === 'PageUp') { ev.preventDefault(); ACT.deckGo(-1); } });
Object.assign(ACT, {
  deckGo: d => {
    const el = document.querySelector('.deck'); if (!el) return; const k = [...el.children]; if (!k.length) return;
    const i = Math.max(0, Math.min(k.length - 1, deckIndex(el) + (+d)));
    el.scrollTo({ top: k[i].offsetTop - k[0].offsetTop, behavior: dkReduced() ? 'auto' : 'smooth' });
  },
  deckReset: () => { ui.deckIdx = 0; render(); },
  deckHome: () => { flushDeck(); ui.tab.agent = 'pool'; ui.nav.agent = []; ui.sheet = null; render(); }
});
(function () {
  const s0 = ACT.seg, t0 = ACT.tab;
  ACT.seg = function (a) { if (/\|deck$/.test(String(a))) { ui.deckIdx = 0; ui.deckSeen = {}; } return s0.apply(this, arguments); };
  ACT.tab = function (a) { ui.deckIdx = 0; ui.deckSeen = {}; return t0.apply(this, arguments); };
  const r0 = render;
  render = function () {
    const r = r0.apply(this, arguments);
    try {
      const d = document.querySelector('.deck'), scr = document.querySelector('.scr');
      if (d && scr) {
        scr.classList.add('dk-on'); const k = [...d.children];
        if (k.length) { const i = Math.min(ui.deckIdx || 0, k.length - 1); d.style.scrollBehavior = 'auto'; d.scrollTop = k[i].offsetTop - k[0].offsetTop; d.style.scrollBehavior = ''; deckSync(d); }
      } else if (ui.deckViews && Object.keys(ui.deckViews).length) flushDeck();
    } catch (e) { }
    return r;
  };
})();
