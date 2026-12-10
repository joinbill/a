/* =====================================================================
   第十二批（12-10）
   一、到岗 / 面试时间：日期 + 时间选择器（不再靠识别文字；识别出来的会直接填进选择器）
   二、智能推荐：不再固定 20 家，按“还缺几个人”定一批的大小，不够再补一批；每家中介 24 小时最多收 3 张
   ===================================================================== */

/* ---------- 一、日期 + 时间选择器 ---------- */
const dISO = (y, m, d) => y + '-' + pad2(m) + '-' + pad2(d);
const dISOof = ts => { const d = new Date(ts); return dISO(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
/* 选择器的“来源”：发布页看表单里的文字（识别 / 老数据）；改订单、发通知看这张订单 */
function wpSrc(p) {
  if (p === 'w') return { when: F('when', '') };
  const o = ui.sheet && D.orders[ui.sheet.id];
  return o ? { when: o.when || '', slot: slotOf(o) } : { when: '' };
}
/* 把一段旧文字（或订单的 slot）拆成：日期、时间、到岗/面试、剩下说不清的文字 */
function wpDerive(src) {
  const text = src.when || '', sl = src.slot !== undefined ? src.slot : whenSlot(text, T());
  if (!sl) return { d: '', t: '', k: 'arrive', n: text.trim() };
  const dt = new Date(sl.start), hasT = /\d:\d/.test(sl.label || '');
  const dur = (text.match(/做\s*\d[\d\-～~]*\s*个?月/) || [''])[0];
  return { d: dISOof(sl.start), t: hasT ? pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()) : '', k: sl.iv ? 'interview' : 'arrive', n: dur };
}
const wpTouched = p => !!ui.form[p + '_i'];
function wpGet(p, src) {
  const u = ui.form;
  return u[p + '_i'] ? { d: u[p + '_d'] || '', t: u[p + '_t'] || '', k: u[p + '_k'] || 'arrive', n: u[p + '_n'] || '' } : wpDerive(src || wpSrc(p));
}
function wpSlot(s) {
  const m = String(s.d || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return null;
  const base = new Date(+m[1], +m[2] - 1, +m[3]); if (isNaN(base.getTime())) return null;
  const iv = s.k === 'interview', md = (base.getMonth() + 1) + '月' + base.getDate() + '日', wk = '周' + WK_TXT[base.getDay()];
  if (/^\d{2}:\d{2}$/.test(s.t || '')) {
    const [h, mi] = s.t.split(':').map(Number), start = base.getTime() + (h * 60 + mi) * 60e3;
    return { start, end: start + (iv ? 2 : 8) * H, label: `${md} ${wk} ${s.t}`, iv };
  }
  return { start: base.getTime() + 8 * H, end: base.getTime() + 18 * H, label: `${md} ${wk}`, iv };
}
/* 出来的东西：显示用的文字 text，判断撞时间用的 slot */
function wpOut(p, src) {
  const s = wpGet(p, src), slot = wpSlot(s);
  let text = slot ? slot.label + (s.k === 'interview' ? ' 面试' : ' 到岗') : '';
  if (s.n) text += (text ? '，' : '') + s.n;
  return { text, slot, st: s };
}
function wpApply(p, f, v) {
  const u = ui.form;
  if (!u[p + '_i']) { const s = wpDerive(wpSrc(p)); u[p + '_d'] = s.d; u[p + '_t'] = s.t; u[p + '_k'] = s.k; u[p + '_n'] = s.n; u[p + '_i'] = 1; }
  if (f === 'clear') { u[p + '_d'] = ''; u[p + '_t'] = ''; u[p + '_n'] = ''; }
  else { u[p + '_' + f] = v; if (f === 'd' && !v) u[p + '_t'] = ''; }
}
const WP_TIMES = [['06:00', '6 点'], ['08:00', '8 点'], ['09:00', '9 点'], ['14:00', '下午 2 点'], ['20:00', '夜班 8 点']];
function whenPick(p) {
  const src = wpSrc(p), o = wpOut(p, src), s = o.st, now = new Date(T());
  const mk = n => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n); return dISO(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  const min = mk(0), A = (f, v) => `${p}|${f}|${v}`;
  const dayBtn = ([t, n]) => `<button type="button" class="op ${s.d === mk(n) ? 'on' : ''}" data-a="wpSet" data-arg="${A('d', mk(n))}">${t}</button>`;
  const tmBtn = ([v, t]) => `<button type="button" class="op ${s.t === v ? 'on' : ''}" data-a="wpSet" data-arg="${A('t', v)}">${t}</button>`;
  const sl = o.slot;
  const hint = sl
    ? `<div class="hint">已选：<b style="color:var(--ink)">${esc(o.text)}</b>。平台会按 ${pad2(new Date(sl.start).getHours())}:${pad2(new Date(sl.start).getMinutes())}–${pad2(new Date(sl.end).getHours())}:${pad2(new Date(sl.end).getMinutes())} 帮中介避开撞时间${s.t ? '' : '（没选具体时间，按全天算）'}。<button type="button" class="lnk" data-a="wpSet" data-arg="${A('clear', '')}">清除</button></div>`
    : `<div class="hint w">${s.n ? '没认出日期：“' + esc(s.n) + '”。请选一下。' : '还没选日期。不选的话，中介报人时平台没法帮他避开撞时间。'}</div>`;
  const note = sl && s.n ? `<div class="hint">另有一段说明：“${esc(s.n)}”，会一起显示。<button type="button" class="lnk" data-a="wpSet" data-arg="${A('n', '')}">去掉</button></div>` : '';
  return `<div class="fld"><label>到岗 / 面试时间（选填）</label>
  <div class="opts">${[['arrive', '到岗'], ['interview', '面试']].map(([v, t]) => `<button type="button" class="op ${s.k === v ? 'on' : ''}" data-a="wpSet" data-arg="${A('k', v)}">${t}</button>`).join('')}</div>
  <div class="opts">${[['今天', 0], ['明天', 1], ['后天', 2]].map(dayBtn).join('')}</div>
  <div class="two"><input class="in" type="date" data-wp="${p}|d" value="${esc(s.d)}" min="${min}" aria-label="日期"><input class="in" type="time" data-wp="${p}|t" value="${esc(s.t)}" aria-label="时间"></div>
  <div class="opts">${WP_TIMES.map(tmBtn).join('')}</div>${hint}${note}</div>`;
}
ACT.wpSet = a => { const i = a.indexOf('|'), j = a.indexOf('|', i + 1); wpApply(a.slice(0, i), a.slice(i + 1, j), a.slice(j + 1)); render(); };
root0.addEventListener('change', e => { const t = e.target; if (t && t.dataset && t.dataset.wp) { const [p, f] = t.dataset.wp.split('|'); wpApply(p, f, t.value); render(); } });

(function () {
  /* 发布：时间文字和时间段都从选择器出 */
  const fo1 = formOrder;
  formOrder = function () { const f = fo1(), o = wpOut('w', wpSrc('w')); f.when = o.text; f.slot = o.slot; return f; };
  /* 识别出新文字后，选择器从新文字重新来 */
  const ap1 = applyParsed;
  applyParsed = function (r) { ap1(r); ['_i', '_d', '_t', '_k', '_n'].forEach(k => delete ui.form['w' + k]); };
  /* 合规检查里提一句时间 */
  const co1 = checkOrder;
  checkOrder = function (f, e) {
    const c = co1(f, e);
    if (f.slot) c.items.push({ ok: true, t: '到岗时间已选，平台会帮中介避开撞时间' });
    else c.items.push({ ok: true, warn: true, t: '还没选到岗日期：中介报人时，平台没法帮他避开撞时间（可以先发布，之后在订单里改）' });
    return c;
  };
})();

/* ---------- 二、智能推荐：一批的大小 ---------- */
const SMART_MAX = 20, SMART_TOTAL = 40, SMART_DAILY = 3;
/* 缺几个人，就推几家（略少一点）：缺 5 人以内推 5 家，缺 25 人以上推满 20 家 */
const smartCap = o => Math.max(5, Math.min(SMART_MAX, Math.round(orderLeft(o) * 0.8)));
/* 这家中介最近 24 小时已经收到几张智能推荐 */
const smartPushes24 = aid => vals('orders').filter(x => x.smart && (x.smart.ids || []).includes(aid) && (x.smart.lastAt || x.smart.at || 0) > T() - DAY).length;
function smartTargets(o, skip) {
  skip = skip || [];
  const out = [], k = kwOf(o.title), ar = String(o.area || '').slice(0, 2);
  vals('agents').forEach(b => {
    if (skip.includes(b.id) || b.cert !== 'verified' || b.banned || isBlocked(o.id, b.id) || blocksEnt(b.id, o.entId) || frozenInfo(b) || tierBlock(b, o) || gateBlock(b, o) || claimedBy(o.id, b.id)) return;
    if (smartPushes24(b.id) >= SMART_DAILY) return;               // 不轰炸：一家中介一天最多 3 张
    const P = behProfile(b), r = relOf(b), free = myPeople(b).filter(p => { const f = pplFit(b, p, o); return f.k === 'free' || f.k === 'ok'; }).length;
    let s = 0; const why = [];
    if (P.cat[k]) { s += 4; why.push('做过「' + k + '」类'); }
    if (P.area[ar]) { s += 2; why.push('常做' + ar + '一带'); }
    if (r.n >= 5 && r.rate >= 85) { s += 3; why.push('到岗率 ' + r.rate + '%'); } else if (r.n >= 5 && r.rate >= 70) s += 1;
    if (free) { s += Math.min(3, Math.ceil(free / 3)); why.push('手上有 ' + free + ' 个空闲的人'); }
    if (s < 1) return;                                             // 一点关系都没有的不推
    out.push({ a: b, s, why });
  });
  out.sort((x, y) => y.s - x.s);
  return out.slice(0, skip.length ? Math.min(smartCap(o), Math.max(0, SMART_TOTAL - skip.length)) : smartCap(o));
}
(function () {
  const pr0 = SHEETS.promo;
  SHEETS.promo = s => {
    let h = pr0(s); const o = D.orders[s.id]; if (!o) return h;
    if (smartOn(o)) {
      const ids = o.smart.ids || [], more = ids.length >= SMART_TOTAL ? [] : smartTargets(o, ids);
      h += `<div class="card stack"><b>再推一批</b><div class="hint">已推 ${ids.length} 家。${ids.length >= SMART_TOTAL ? '已经推到上限（' + SMART_TOTAL + ' 家），再推也只会打扰人。' : more.length ? '还有 ' + more.length + ' 家比较合适，可以再推一批。' : '暂时没有更合适的中介了。'}</div>${more.length ? btn('再推 ' + more.length + ' 家', 'smartMore', o.id, 'sec block') : ''}</div>`;
    } else {
      const L = smartTargets(o);
      h = h.replace(/(<b style="color:var\(--ink\)">预计推给 \d+ 家中介<\/b>)/, `$1<span class="meta" style="display:block;margin-top:4px">还缺 ${orderLeft(o)} 人，先推最合适的 ${smartCap(o)} 家；不够再补一批。每位中介 24 小时最多收到 ${SMART_DAILY} 张推荐，不会被轰炸。</span>`);
    }
    return h;
  };
})();
ACT.smartMore = async id => {
  const o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id || !smartOn(o)) return;
  const ids = o.smart.ids || [], L = smartTargets(o, ids); if (!L.length) return toast('暂时没有更合适的中介了');
  await patch('orders', id, { smart: Object.assign({}, o.smart, { ids: ids.concat(L.map(x => x.a.id)), lastAt: T(), waves: (o.smart.waves || 1) + 1 }) });
  await Promise.all(L.map(x => notify('agent', x.a.id, '为你推荐一张单', `「${o.title}」${o.entName} · ${o.area}，返 ${feeTxt(o.fee)}。推荐原因：${x.why.slice(0, 2).join('、') || '和你的情况比较合适'}。`, 'n-new-' + o.id + '-s' + x.a.id)));
  toast('又推给 ' + L.length + ' 家中介');
};
