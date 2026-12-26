/* ============ 备注名 + 标签 + 星标（只有自己看得到）（第七版 · 第八轮） ============
   企业对中介、中介对企业，都可以：改一个自己看的“备注名”、打几个标签、加星标。对方看不到，也不会通知。
   · 存在 follows 里：id = rn_<我>_<对方>，{k:'rn', from, to, v:备注名, tags:[…], star}
   · 显示：页面上凡是对方的名字，自动换成“备注名（原名）”，星标的前面加 ★；
     群成员里还能按标签 / 星标筛选，星标的排在前面；消息页的搜索也搜得到备注名和标签
   · 入口：点头像 → 看资料 → “备注名和标签”；群成员每行的“备注”；私聊右上“更多”
   ================================================================ */
const RM_PRESETS = { ent: ['核心', '新人', '观察', '靠谱', '慢回复'], agent: ['好合作', '结算快', '要求高', '回复慢', '观察'] };
const rmMe = () => sess.role === 'ent' ? (E() || {}).id : sess.role === 'agent' ? (A() || {}).id : null;
const rmGet = to => { const me = rmMe(); return me && to ? (D.follows || {})[fid('rn', me, to)] || null : null; };
const rmOrig = to => ((sess.role === 'ent' ? D.agents[to] : D.ents[to]) || {}).name || '';
const rmStar = to => !!(rmGet(to) || {}).star;
const rmTagsOf = to => (rmGet(to) || {}).tags || [];
const rmTextOf = k => {                       /* 消息页搜索用：这个会话的对方，我给他记的备注名和标签 */
  const [oid, aid] = String(k).split('|'); let to = '';
  if (sess.role === 'ent') to = aid || '';
  else to = oid.indexOf('d-') === 0 || oid.indexOf('g-') === 0 ? oid.slice(2) : ((D.orders[oid] || {}).entId || '');
  const r = rmGet(to); return r ? [r.v || '', (r.tags || []).join(' ')].join(' ') : '';
};

/* ---------- 页面上的名字换成备注名：每次画完页面后，把对方的原名改成“备注名（原名）” ---------- */
function rmApply() {
  const me = rmMe(); if (!me) return;
  const pairs = [];
  vals('follows').forEach(f => { if (f.k === 'rn' && f.from === me && (f.v || f.star)) { const o = rmOrig(f.to); if (o) pairs.push([o, (f.star ? '★ ' : '') + (f.v ? f.v + '（' + o + '）' : o)]); } });
  if (!pairs.length) return;
  pairs.sort((a, b) => b[0].length - a[0].length);
  const map = new Map(pairs), src = pairs.map(p => p[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const root = document.getElementById('root'); if (!root) return;
  const hit = new RegExp(src), re = new RegExp(src, 'g'), list = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => { const p = n.parentElement; if (!p || p.closest('script,style,textarea,input,select,[data-rm-skip],.bub,.fpx')) return NodeFilter.FILTER_REJECT; return hit.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
  while (w.nextNode()) list.push(w.currentNode);
  list.forEach(n => {
    n.nodeValue = n.nodeValue.replace(re, (m, off, str) => {
      const pre = str.slice(Math.max(0, off - 2), off);
      if (pre.slice(-1) === '（' || pre === '★ ') return m;          /* 已经换过了 */
      return map.get(m) || m;
    });
  });
}
(function () { const r0 = render; render = function () { const r = r0.apply(this, arguments); try { rmApply(); } catch (e) { } return r; }; })();

/* ---------- 弹层：备注名、标签、星标 ---------- */
SHEETS.rmk = s => {
  const to = s.id, orig = rmOrig(to); if (!orig) return '';
  const r = rmGet(to) || {}, role = sess.role;
  const tags = ui.form.rm_tags || (r.tags || []).slice(), star = ui.form.rm_star != null ? !!ui.form.rm_star : !!r.star;
  const preset = RM_PRESETS[role] || [], custom = tags.filter(t => !preset.includes(t));
  const tg = t => `<button type="button" class="gsc ${tags.includes(t) ? 'on' : ''}" data-a="rmTag" data-arg="${esc(t)}" aria-pressed="${tags.includes(t)}">${esc(t)}</button>`;
  return `<div data-rm-skip class="rmk"><h2>备注名和标签</h2><div class="hint">给「${esc(orig)}」记一笔，方便自己分类。只有你自己看得到，对方不会知道。</div>
  ${fld('备注名', 'rm_v', { def: r.v || '', ph: role === 'ent' ? '例如：周总、东莞老周' : '例如：鑫达的王经理', max: 12 })}
  <div class="fld"><label>标签（最多 5 个）</label><div class="glt" style="padding-top:2px">${preset.map(tg).join('')}${custom.map(tg).join('')}</div></div>
  ${fld('自己加一个标签（选填）', 'rm_c', { ph: '例如：东莞', max: 6 })}
  <div class="grp" style="margin-top:14px"><button type="button" class="li" data-a="rmStar" aria-pressed="${star}"><span class="t"><b>${star ? '★ 已加星标' : '☆ 加星标'}</b><span>星标的排在前面，名字前面带 ★</span></span></button></div>
  <div class="btns" style="margin-top:12px">${sbtn('保存', 'rmSave', to, 'block', '保存中…')}${(r.v || (r.tags || []).length || r.star) ? btn('清除备注', 'rmClear', to, 'sec') : ''}</div></div>`;
};
Object.assign(ACT, {
  openRmk: to => {
    if (!rmMe() || !rmOrig(to)) return;
    ['rm_v', 'rm_c', 'rm_tags', 'rm_star'].forEach(k => { delete ui.form[k]; });
    openSheet('rmk', { id: to });
  },
  rmTag: t => {
    const to = ui.sheet && ui.sheet.id, cur = (ui.form.rm_tags || (rmGet(to) || {}).tags || []).slice(), i = cur.indexOf(t);
    if (i >= 0) cur.splice(i, 1); else if (cur.length >= 5) return toast('最多 5 个标签'); else cur.push(t);
    ui.form.rm_tags = cur; render();
  },
  rmStar: () => { const to = ui.sheet && ui.sheet.id; ui.form.rm_star = !(ui.form.rm_star != null ? ui.form.rm_star : rmStar(to)); render(); },
  rmSave: async to => {
    const me = rmMe(); if (!me || !rmOrig(to)) return closeSheet();
    const v = String(F('rm_v', '')).trim().slice(0, 12), c = String(F('rm_c', '')).trim().slice(0, 6);
    let tags = (ui.form.rm_tags || rmTagsOf(to)).slice(); if (c && !tags.includes(c)) tags.push(c); tags = tags.slice(0, 5);
    const star = ui.form.rm_star != null ? !!ui.form.rm_star : rmStar(to), id = fid('rn', me, to);
    if (!v && !tags.length && !star) { if ((D.follows || {})[id]) await del('follows', id); }
    else await put('follows', id, { k: 'rn', from: me, to, v, tags, star, at: T() });
    closeSheet(); toast('已保存备注'); render();
  },
  rmClear: async to => { const me = rmMe(); if (me) await del('follows', fid('rn', me, to)); closeSheet(); toast('已清除备注'); render(); },
  rmFilter: t => { ui.rmF = ui.rmF === t ? '' : t; render(); },
});
guardAct(['rmSave', 'rmClear']);

/* ---------- 群成员：标签、星标、筛选 ---------- */
function rmArrange(mem) {
  const f = ui.rmF || '';
  let L = mem.slice();
  if (f === '★') L = L.filter(rmStar); else if (f) L = L.filter(aid => rmTagsOf(aid).includes(f));
  return L.map((aid, i) => [aid, i]).sort((x, y) => (rmStar(y[0]) - rmStar(x[0])) || (x[1] - y[1])).map(x => x[0]);
}
function rmFilterHTML(mem) {
  const tags = Array.from(new Set([].concat(...mem.map(rmTagsOf)))), anyStar = mem.some(rmStar);
  if (!tags.length && !anyStar) return '';
  const c = (label, arg) => `<button type="button" class="gsc ${ui.rmF === arg ? 'on' : ''}" data-a="rmFilter" data-arg="${esc(arg)}" aria-pressed="${ui.rmF === arg}">${esc(label)}</button>`;
  return `<div class="glt" style="padding:0 0 8px">${anyStar ? c('★ 星标', '★') : ''}${tags.map(t => c(t, t)).join('')}</div>`;
}
const rmTagChips = aid => rmTagsOf(aid).map(t => chip(esc(t))).join('');

/* ---------- 入口：看资料、私聊“更多” ---------- */
(function () {
  const rmRow = to => { const r = rmGet(to); return `<div class="grp" style="margin-top:12px"><button class="li" data-a="openRmk" data-arg="${esc(to)}"><span class="t"><b>备注名和标签</b><span>${r && (r.v || (r.tags || []).length || r.star) ? esc((r.star ? '★ ' : '') + [r.v].concat(r.tags || []).filter(Boolean).join(' · ')) : '只有你自己看得到，用来分类'}</span></span>${ic('chevR', 18)}</button></div>`; };
  const p0 = SHEETS.profile;
  SHEETS.profile = function (s) {
    const h = p0.apply(this, arguments);
    if (!h || /找不到|看不到这份/.test(h) || !s || !s.id || !rmOrig(s.id)) return h;
    return h + rmRow(s.id);
  };
  const d0 = SHEETS.dmMore;
  SHEETS.dmMore = function (s) {
    const h = d0.apply(this, arguments);
    if (!h || !s || !s.aid || !rmOrig(s.aid)) return h;
    return h.replace(/<\/div>$/, `<button class="li" data-a="openRmk" data-arg="${esc(s.aid)}"><span class="t"><b>备注名和标签</b><span>只有你自己看得到</span></span>${ic('chevR', 18)}</button></div>`);
  };
})();
