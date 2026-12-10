
/* =====================================================================
   第五版 · 12-08 更新
   一、人选“忙 / 闲”按时间有没有撞车来判断（上午面试这家、下午面试那家，可以）
   二、推广：置顶 + 智能推荐（订单列表、订单页标题右上角都有“推广”）
   三、企业订单页重排：订单群 / 通知做成两个按钮，中介私聊并进“中介”一栏
   四、上线前必做清单（放进“测试路线”里）
   ===================================================================== */
IC.spark = 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z';

/* ---------- 一、时间：从“明天上午 9 点面试”这类话里认出一个时间段 ---------- */
const WK_CN = { 日: 0, 天: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6 }, WK_TXT = ['日', '一', '二', '三', '四', '五', '六'];
function whenSlot(text, base) {
  const s = String(text || ''); if (!s.trim()) return null;
  const b = new Date(base || T()); b.setHours(0, 0, 0, 0);
  let d = null, m;
  if ((m = s.match(/大后天|后天|明天|明日|今天|今日|当天/))) {
    d = new Date(b); d.setDate(b.getDate() + ({ 大后天: 3, 后天: 2, 明天: 1, 明日: 1, 今天: 0, 今日: 0, 当天: 0 })[m[0]]);
  } else if ((m = s.match(/(下个?周|下个?星期|下个?礼拜|本周|这周|周|星期|礼拜)\s*([一二三四五六日天])/))) {
    const want = WK_CN[m[2]]; d = new Date(b);
    if (/^下/.test(m[1])) { d.setDate(b.getDate() - ((b.getDay() + 6) % 7) + 7 + ((want + 6) % 7)); }
    else d.setDate(b.getDate() + ((want - b.getDay() + 7) % 7));
  } else if ((m = s.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/)) || (m = s.match(/(?:^|[^\d.:：])(\d{1,2})\/(\d{1,2})(?![\d:：])/))) {
    const mo = +m[1], da = +m[2];
    if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
    d = new Date(b.getFullYear(), mo - 1, da); if (d.getTime() < b.getTime() - 30 * DAY) d.setFullYear(d.getFullYear() + 1);
  }
  if (!d) return null;
  const per = (s.match(/凌晨|早上|早晨|清晨|上午|中午|下午|傍晚|晚上|夜里|夜间/) || [])[0] || '';
  const hm = s.match(/(\d{1,2})\s*[点时:：]\s*(半|\d{1,2})?/);
  let sh = 0, sm = 0, explicit = false;
  if (hm && +hm[1] <= 24 && (hm[2] === '半' || !hm[2] || +hm[2] <= 59)) {
    sh = +hm[1]; sm = hm[2] === '半' ? 30 : (hm[2] ? +hm[2] : 0);
    if (/下午|傍晚|晚上|夜/.test(per) && sh < 12) sh += 12; else if (per === '中午' && sh < 11) sh += 12;
    explicit = true;
  } else if (per) { sh = { 凌晨: 5, 早上: 8, 早晨: 8, 清晨: 7, 上午: 9, 中午: 12, 下午: 14, 傍晚: 17, 晚上: 19, 夜里: 21, 夜间: 21 }[per]; explicit = true; }
  const iv = /面试/.test(s), wk = '周' + WK_TXT[d.getDay()], md = (d.getMonth() + 1) + '月' + d.getDate() + '日';
  if (explicit) { const start = d.getTime() + (sh * 60 + sm) * 60e3; return { start, end: start + (iv ? 2 : 8) * H, label: `${md} ${wk} ${pad2(sh)}:${pad2(sm)}`, iv }; }
  return { start: d.getTime() + 8 * H, end: d.getTime() + 18 * H, label: `${md} ${wk}`, iv };
}
/* 订单的时间段：保存订单时已算好存进 slot；老订单没有 slot，就按文字现算 */
const slotOf = o => !o ? null : o.slot !== undefined ? o.slot : whenSlot(o.when, o.createdAt);
const whenTag = o => { if (!o || !o.when) return ''; const s = slotOf(o); return ` <span class="meta">${s ? '（按 ' + esc(s.label) + (s.iv ? '，约 2 小时' : '') + ' 判断冲突）' : '（没认出具体日期，不会判断冲突）'}</span>`; };

/* 这个人现在报着哪些单（超报不算占位） */
function engagements(a, p) {
  return vals('signups').filter(g => g.agentId === a.id && g.phone === p.phone && LIVE.includes(g.status) && !g.spare).map(g => ({ g, o: D.orders[g.orderId] })).filter(x => x.o);
}
/* 这个人能不能报这张单：
   free 空闲；ok 另有安排但时间不撞；maybe 另有安排、有一边没写时间（可以报，自己确认）；clash 时间撞了；work 已经在别处上班 */
function pplFit(a, p, o) {
  const es = engagements(a, p).filter(x => !o || x.o.id !== o.id);
  if (!es.length) return { k: 'free', ok: true, items: [] };
  const w = es.find(x => x.g.status === 'arrived');
  if (w) return { k: 'work', ok: false, why: '已在「' + w.o.title + '」上班', items: es };
  const s2 = o ? slotOf(o) : null;
  if (s2) {
    const c = es.find(x => { const s1 = slotOf(x.o); return s1 && s1.start < s2.end && s2.start < s1.end; });
    if (c) return { k: 'clash', ok: false, why: '和「' + c.o.title + '」撞时间（' + slotOf(c.o).label + '）', items: es };
  }
  return { k: s2 && es.every(x => slotOf(x.o)) ? 'ok' : 'maybe', ok: true, items: es };
}
const fitTxt = ft => { const x = ft.items[0], sl = x && slotOf(x.o); return x ? '还报着「' + x.o.title + '」' + (sl ? ' ' + sl.label : '') + (ft.items.length > 1 ? ' 等 ' + ft.items.length + ' 单' : '') : ''; };
const offRow = (nm, c, sub) => `<div class="chk off" aria-disabled="true"><span class="bx">${ic('x', 14, 3)}</span><span><b>${nm} ${c}</b><span class="s">${sub}</span></span></div>`;
const fitChip = (ft, st) => ft.items.length ? chip(esc(fitTxt(ft)), ft.k === 'maybe' ? 'w' : 'i') : chip(esc(st.t), st.k);

/* ---------- 二、推广：置顶 + 智能推荐 ---------- */
const PROMO_DAYS = [1, 3, 7];
const pinOn = o => !!o && (o.topUntil || 0) > T();
const smartOn = o => !!o && !!o.smart && (o.smart.until || 0) > T();
const promoOn = o => pinOn(o) || smartOn(o);
const smartFor = (o, a) => !!a && smartOn(o) && (o.smart.ids || []).includes(a.id);
const canPromo = o => !!o && o.status === 'open' && !isExpired(o) && (orderLeft(o) > 0 || promoOn(o));
const promoLeft = until => { const ms = until - T(); return ms >= DAY ? Math.ceil(ms / DAY) + ' 天' : Math.max(1, Math.ceil(ms / H)) + ' 小时'; };
const promoLabel = o => pinOn(o) && smartOn(o) ? '推广中' : pinOn(o) ? '置顶中' : smartOn(o) ? '智能推荐中' : '推广';
function promoPill(o, tag) {
  if (!canPromo(o)) return '';
  const a = `class="ppill ${promoOn(o) ? 'on' : ''}" data-a="openPromo" data-arg="${esc(o.id)}"`, inner = ic('flame', 15, 2.2) + promoLabel(o);
  return tag === 'span' ? `<span role="button" tabindex="0" ${a}>${inner}</span>` : `<button type="button" ${a}>${inner}</button>`;
}
function smartStat(o) {
  const ids = (o.smart && o.smart.ids) || [], seen = (o.smart && o.smart.seen) || {};
  return { n: ids.length, seen: ids.filter(i => seen[i]).length, got: ids.filter(i => claimedBy(o.id, i) > 0).length };
}
function promoStrip(o) {
  if (!promoOn(o)) return '';
  const parts = [];
  if (pinOn(o)) parts.push('置顶，还剩 ' + promoLeft(o.topUntil));
  if (smartOn(o)) { const r = smartStat(o); parts.push(`智能推荐：推给 ${r.n} 家，${r.seen} 家看过，${r.got} 家接单`); }
  return `<button type="button" class="pstrip" data-a="openPromo" data-arg="${esc(o.id)}"><span class="pi">${ic('flame', 18, 2)}</span><span class="pt"><b>推广中</b><span>${esc(parts.join('；'))}</span></span>${ic('chevR', 16)}</button>`;
}
/* 智能推荐：挑最可能接这张单的中介（做过同类、到岗率高、手上有空闲的人），最多 20 家 */
function smartTargets(o) {
  const out = [], k = kwOf(o.title), ar = String(o.area || '').slice(0, 2);
  vals('agents').forEach(b => {
    if (b.cert !== 'verified' || b.banned || isBlocked(o.id, b.id) || blocksEnt(b.id, o.entId) || frozenInfo(b) || tierBlock(b, o) || gateBlock(b, o) || claimedBy(o.id, b.id)) return;
    const P = behProfile(b), r = relOf(b), free = myPeople(b).filter(p => { const f = pplFit(b, p, o); return f.k === 'free' || f.k === 'ok'; }).length;
    let s = 0; const why = [];
    if (P.cat[k]) { s += 4; why.push('做过「' + k + '」类'); }
    if (P.area[ar]) { s += 2; why.push('常做' + ar + '一带'); }
    if (r.n >= 5 && r.rate >= 85) { s += 3; why.push('到岗率 ' + r.rate + '%'); } else if (r.n >= 5 && r.rate >= 70) s += 1;
    if (free) { s += Math.min(3, Math.ceil(free / 3)); why.push('手上有 ' + free + ' 个空闲的人'); }
    out.push({ a: b, s, why });
  });
  out.sort((x, y) => y.s - x.s);
  return out.slice(0, 20);
}
SHEETS.promo = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const d = +F('pm_d', 3), pOn = pinOn(o), sOn = smartOn(o), L = sOn ? [] : smartTargets(o);
  const act = (icn, t, sub, kind) => `<div class="pact"><span class="pi">${ic(icn, 20, 2)}</span><span class="pt"><b>${t}</b><span>${sub}</span></span><button type="button" class="btn sm sec" data-a="promoStop" data-arg="${esc(o.id + '|' + kind)}">停止</button></div>`;
  const pin = pOn ? act('flame', '置顶 · 推广中', '还剩 ' + promoLeft(o.topUntil) + '，这张单排在中介“单子”列表最前面', 'pin')
    : chk('pm_pin', '置顶', '排在中介“单子”列表最前面，带“置顶”标记，一打开就看到', true);
  let smart;
  if (sOn) { const r = smartStat(o); smart = act('spark', '智能推荐 · 推广中', `还剩 ${promoLeft(o.smart.until)}。已推给 ${r.n} 家中介，${r.seen} 家看过，${r.got} 家已接单`, 'smart'); }
  else smart = chk('pm_smart', '智能推荐', `平台把这张单推给最可能接的中介：做过同类岗位、到岗率高、手上有空闲人选的，会收到提醒，也会出现在他的“为你推荐”里。<br><b style="color:var(--ink)">${L.length ? '预计推给 ' + L.length + ' 家中介' : '暂时没有合适的中介'}</b>`, true);
  const addPin = !pOn && F('pm_pin', true), addSmart = !sOn && F('pm_smart', true), any = addPin || addSmart;
  return `<h2>推广这张单</h2><div class="boost-demo"><span class="bi">${ic('flame', 22, 2)}</span><span class="bt"><b>${esc(o.title)}</b><span>${esc(o.area)} · 招 ${o.qty} 人 · 还缺 ${orderLeft(o)} 人</span></span></div>
  <div class="hint">推广能让这张单更快有人接。可以只选一种，也可以一起开；时间到了自动结束，随时可以停止。</div>
  <div class="stack">${pin}${smart}</div>
  ${pOn && sOn ? '' : `<div class="fld"><label>推广几天</label><div class="opts">${PROMO_DAYS.map(n => `<button type="button" class="op ${d === n ? 'on' : ''}" data-a="setf" data-arg="pm_d|${n}">${n} 天</button>`).join('')}</div></div>
  <div class="grp">${li('费用', '测试期免费（正式版按天收费）')}${any ? li('结束时间', fmtDate(T() + d * DAY)) : ''}</div>
  ${sbtn(any ? '开始推广 ' + d + ' 天' : '先选一种推广方式', 'promoGo', o.id, 'block', '正在开通…', !any)}`}`;
};
Object.assign(ACT, {
  openPromo: id => {
    const o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return;
    if (!canPromo(o)) return toast('这张单已经接满或已结束，不用推广了');
    openSheet('promo', { id, form: { pm_d: '3' } });
  },
  topGo: id => ACT.openPromo(id),
  promoGo: async id => {
    const o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return;
    const d = PROMO_DAYS.includes(+F('pm_d', 3)) ? +F('pm_d', 3) : 3;
    const addPin = !pinOn(o) && F('pm_pin', true), addSmart = !smartOn(o) && F('pm_smart', true);
    if (!addPin && !addSmart) return toast('先选一种推广方式');
    const upd = {}, done = []; let L = [];
    if (addSmart) {
      L = smartTargets(o);
      if (L.length) { upd.smart = { until: T() + d * DAY, at: T(), ids: L.map(x => x.a.id), seen: {} }; done.push('智能推荐'); }
      else if (!addPin) return toast('暂时没有合适的中介可以推荐，可以先试试置顶');
    }
    if (addPin) { upd.topUntil = T() + d * DAY; done.unshift('置顶'); }
    await patch('orders', id, upd);
    await Promise.all(L.map(x => notify('agent', x.a.id, '为你推荐一张单', `「${o.title}」${o.entName} · ${o.area}，返 ${feeTxt(o.fee)}。推荐原因：${x.why.slice(0, 2).join('、') || '和你的情况比较合适'}。`, 'n-new-' + o.id + '-s' + x.a.id)));
    closeSheet(); toast(`已开通${done.join('、')}${L.length && upd.smart ? '，已推给 ' + L.length + ' 家中介' : ''}（测试期免费）`);
  },
  promoStop: async a => {
    const [id, k] = String(a).split('|'), o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return;
    if (k === 'pin') { await patch('orders', id, { topUntil: null }); toast('已停止置顶'); }
    else if (k === 'smart') { await patch('orders', id, { smart: Object.assign({}, o.smart || {}, { until: T() }) }); toast('已停止智能推荐'); }
  },
  /* 旧入口：只开置顶（保持兼容） */
  boostGo: async a => {
    const [id, d] = String(a).split('|'), o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return;
    const n = PROMO_DAYS.includes(+d) ? +d : 3;
    await patch('orders', id, { topUntil: T() + n * DAY }); closeSheet(); toast(`已置顶 ${n} 天（测试期免费）`);
  }
});
/* 中介这边：被智能推荐的单，单子列表里带“推荐给你”、排在置顶后面、出现在“为你推荐”里；点开看过会记一笔 */
(function () {
  const pc = poolCard;
  poolCard = function (o, a) { const h = pc(o, a); return smartFor(o, a) ? h.replace('一手单</span>', '一手单</span>' + chip('推荐给你', 'g')) : h; };
  const oo = ACT.openOrder;
  ACT.openOrder = function (id) {
    try {
      const a = A(), o = D.orders[id];
      if (sess.role === 'agent' && smartFor(o, a) && !((o.smart.seen || {})[a.id])) patch('orders', id, { smart: Object.assign({}, o.smart, { seen: Object.assign({}, o.smart.seen || {}, { [a.id]: T() }) }) });
    } catch (e) { }
    return oo.apply(this, arguments);
  };
})();

/* ---------- 三、企业订单页：两个大按钮 + 合并后的“中介”一栏 ---------- */
function entActs(o, live) {
  const n = members(o.id).length;
  return `<div class="acts"><button type="button" class="act" data-a="openChat" data-arg="${esc(o.id)}"><span class="ai">${ic('user', 20)}</span><span class="at"><b>订单群</b><span>${n ? n + ' 家中介 · 发消息' : '发消息给所有中介'}</span></span></button>${live ? `<button type="button" class="act" data-a="openGask" data-arg="${esc(o.id)}"><span class="ai w">${ic('alert', 20)}</span><span class="at"><b>要回复的通知</b><span>改价、改时间、急招</span></span></button>` : ''}</div>`;
}
function agentsBlock(oid, o) {
  const cl = liveClaims(oid), ids = [];
  cl.forEach(c => { if (!ids.includes(c.agentId)) ids.push(c.agentId); });
  members(oid).forEach(a => { if (!ids.includes(a)) ids.push(a); });
  const list = ids.filter(a => D.agents[a] && !isBlocked(oid, a));
  const head = `<div class="sech"><h3>中介</h3><span>${list.length ? list.length + ' 家 · ' : ''}<button type="button" class="lnk sm" data-a="openMembers" data-arg="${esc(oid)}">管理</button></span></div>`;
  if (!list.length) return head + empty('还没有中介找你', o.status === 'open' ? '订单已推送给所有已认证中介，接单或来问的中介会出现在这里' : '');
  return head + `<div class="grp">${list.map(aid => {
    const a = D.agents[aid], got = claimedBy(oid, aid), un = unreadIn(oid, aid), lst = dmMsgs(oid, aid).filter(m => m.kind !== 'sys'), last = lst[lst.length - 1];
    let filled = 0, arr = 0; cl.filter(x => x.agentId === aid).forEach(x => { const t = cstat(x.id); filled += t.filled; arr += t.arr; });
    const sub = got ? `${a.cert === 'verified' && tierOf(a) === 'licensed' && a.licNo ? esc(a.licNo) + ' · ' : ''}接单 ${got} 人 · 报名 ${filled} · 到岗 ${arr}` : last ? esc((isMine(last) ? '我：' : '') + mpv(last)) : '问过这张单，还没说话';
    return `<div class="li split"><button type="button" class="lmain" data-a="openDm" data-arg="${esc(oid + '|' + aid)}"><span class="t"><b>${esc(a.name)} ${a.cert === 'verified' ? CERT_CHIP(a) : ''}${got ? '' : ' ' + chip('只问过')}${un ? ' ' + chip(un + ' 条新消息', 'w') : ''}</b><span class="ell">${sub}</span></span></button><button type="button" class="star ${isFav(aid) ? 'on' : ''}" data-a="fav" data-arg="${esc(aid)}" aria-label="收藏中介">${ic('star', 18)}</button><button type="button" class="chevb" data-a="openDm" data-arg="${esc(oid + '|' + aid)}" aria-label="进入私聊">${ic('chevR', 18)}</button></div>`;
  }).join('')}</div><div class="hint">点中介进入私聊；星标是收藏，下次发单可以先发给收藏的中介。</div>`;
}

/* ---------- 四、上线前必做清单 ---------- */
const LAUNCH = [
  ['权限校验放服务器', 'srv', '测试站里“看不见”只是页面藏起来，接口并没有拦。服务器参考包已写好权限矩阵和 24 项测试，上线时照它搭。'],
  ['防私下换微信跳单', 'half', '测试站：聊天里出现手机号、微信字样先提醒，仍要发就留记录。上线还要隐私号码（中间号）、违规计入守信记录。'],
  ['中介转单协作', 'done', '测试站已做：只转名额不转人，企业同意才生效。上线把规则放服务器、留审计记录。'],
  ['企业子账号', 'done', '测试站已做（经办人 / 只读）。上线要真实手机号登录、每步操作留名字、主账号可随时停用。'],
  ['求职者端留存', 'half', '测试站有“我的出勤”。上线要账号体系、微信订阅提醒；换中介后记录是否带走，要设计。'],
  ['到岗率联动接单上限 + 连续放鸽子冻结', 'done', '测试站已做（每单 10 / 6 / 3 人；连续 3 人没来冻结 7 天）。上线由服务器定时计算，并做申诉入口。'],
  ['实名 / 执照核验接真实服务', 'ext', '要你自己签约核验服务商、办短信签名和模板、准备公司资质。服务器参考包留好了接入口，没配好会报错，不会默默放行。']
];
const LAUNCH_CHIP = { done: ['测试站已做', 'g'], half: ['做了一半', 'w'], srv: ['要服务器', 'i'], ext: ['要外部资质', 'w'] };
const launchHTML = () => `<div class="sec-t" style="margin-top:14px">上线前必做（7 项）</div><div class="grp">${LAUNCH.map(([t, k, d]) => `<div class="li"><span class="t"><b>${esc(t)} ${chip(LAUNCH_CHIP[k][0], LAUNCH_CHIP[k][1])}</b><span>${esc(d)}</span></span></div>`).join('')}</div><div class="hint">更完整的开发清单在项目文档《正式版开发清单》里。</div>`;
(function () { const r0 = SHEETS.route; SHEETS.route = s => r0(s) + launchHTML(); })();
