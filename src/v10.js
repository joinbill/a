
/* =====================================================================
   第五版 · 12-08 下午更新
   一、证件要求：选了证件 = 持证才能报；可再勾“必须上传证件照片”
   二、原文里的收费内容：连订单群里的第一条消息也一并去掉
   三、订单详情里显示福利 / 班次标签（夜班等）
   四、补资料保存后回到原来的选人弹层
   五、发名片：不能发的人，每一行都写清原因
   六、订单群“进群必看”：一进群就弹出，点“知道了”记已读
   ===================================================================== */

/* ---------- 一、证件要求 ---------- */
const CERT_ALIAS = { 安保证: '保安证', 保安员证: '保安证', 安保员证: '保安证', 驾照: '驾驶证' };
const certKey = n => { n = String(n || '').trim().replace(/照片$/, ''); return CERT_ALIAS[n] || n; };
const CERT_QUICK = ['保安证', '健康证', '叉车证', '厨师证', '驾驶证', '电工证', '学历证', '职业资格证'];
/* 订单要求持什么证：新单是 req.certs；老单只有 req.cert（可能是“相关证件”这种没说具体哪种的） */
const reqCerts = o => { const q = (o && o.req) || {}, L = Array.isArray(q.certs) && q.certs.length ? q.certs : q.cert ? [q.cert] : []; return Array.from(new Set(L.map(certKey).filter(Boolean))); };
const certPhotoReq = o => !!(o && o.req && o.req.certPhoto);
/* 这个人持有哪些证：标记过“持有”的，加上传过照片的 */
const heldOfInf = inf => Array.from(new Set(((inf && inf.holds) || []).concat(Object.keys((inf && inf.certs) || {})).map(certKey).filter(Boolean)));
const heldCerts = p => heldOfInf(p);
const certPhotoId = (p, c) => { const k = Object.keys((p && p.certs) || {}).find(x => certKey(x) === c); return k ? p.certs[k] : null; };
function certGap(o, inf) {
  inf = inf || {}; const held = heldOfInf(inf), ph = Object.keys(inf.certs || {}).map(certKey), no = [], noPh = [];
  reqCerts(o).forEach(c => {
    const has = c === '相关证件' ? held.length > 0 : held.includes(c);
    if (!has) no.push(c);
    else if (certPhotoReq(o) && (c === '相关证件' ? !ph.length : !ph.includes(c))) noPh.push(c);
  });
  return { no, noPh };
}
/* 报给企业前一定要满足的（不能跳过）：没有这个证；要求传照片却没传 */
const hardNo = (o, inf) => { const g = certGap(o, inf), L = g.no.map(c => '没有' + (c === '相关证件' ? '企业要的证件' : c)); g.noPh.forEach(c => L.push('缺' + (c === '相关证件' ? '证件' : c) + '照片')); return L; };
const blockedSig = g => { const o = D.orders[g.orderId]; return !!o && hardNo(o, infoNow(g)).length > 0; };

/* 企业发单：证件要求（选了证件 = 持证才能报；可再要求必须传照片） */
function formCerts() {
  if (!ui.form._certInit) {
    ui.form._certInit = true; const L = [], nd = ui.form.need || [], rc = String(ui.form.rq_cert || '').trim();
    nd.filter(k => String(k).startsWith('cert:')).forEach(k => L.push(certKey(k.slice(5))));
    if (rc && rc !== '相关证件') L.push(certKey(rc));
    if (!Array.isArray(ui.form.certs)) ui.form.certs = Array.from(new Set(L));
    if (ui.form.certPhoto === undefined && nd.some(k => String(k).startsWith('cert:'))) ui.form.certPhoto = true;
    if (rc === '相关证件' && !ui.form.certs.length) ui.form._certGen = true;
  }
  return ui.form.certs || [];
}
needReqCard = function () {
  const need = ui.form.need || [], on = k => need.includes(k), cs = formCerts(), photo = !!F('certPhoto', false);
  const cb = k => `<button type="button" class="op ${on(k) ? 'on' : ''}" data-a="needTog" data-arg="${k}">${needLabel(k)}</button>`;
  const cop = c => `<button type="button" class="op ${cs.includes(c) ? 'on' : ''}" data-a="certTog" data-arg="${esc(c)}" role="checkbox" aria-checked="${cs.includes(c)}">${cs.includes(c) ? ic('check', 14, 3) + ' ' : ''}${esc(c)}</button>`;
  const all = CERT_QUICK.concat(cs.filter(c => !CERT_QUICK.includes(c)));
  return `<div class="card stack"><div><b>报名要收集哪些资料</b><div class="hint">姓名、手机号一定会收。每多要一项，愿意报名的人就少一些，只勾真正需要的。</div></div>
  <div class="opts">${['gender', 'age', 'height', 'photo'].map(cb).join('')}</div>
  <div class="sub2">身份证类 <span class="chip w">敏感</span></div>
  <div class="opts">${['idno', 'idphoto'].map(cb).join('')}</div>
  <div class="hint">身份证号、身份证照片不会在报名时给你。人到岗前你点“要身份证资料”，中介征得本人同意后才提交；你每次查看都有记录，确认到岗后平台自动清除。</div>
  ${chk('needCands', '接单前先带人', '中介接单时就要选好人，上面勾的资料要填全，才接得了；接几个名额，以带来的人数为准。身份证只核对“有没有备好、本人同意”，不会在接单时给你。', false)}</div>
  <div class="card stack"><div><b>证件要求（选填）</b><div class="hint">选了某个证，就是只有持这个证的人才能报名，可以多选。</div></div>
  ${ui.form._certGen && !cs.length ? alertBox('原文写了要持证，但没说是哪种。请在下面选一下；不选，就只要求“有任何一个证件”。', '', 'info') : ''}
  <div class="opts">${all.map(cop).join('')}</div>
  <div class="rowx" style="gap:8px"><input class="in sp" id="f-needcert" data-f="needcert" maxlength="10" placeholder="没有你要的证？自己写，例如：电工证" value="${esc(F('needcert', ''))}" autocomplete="off"><button class="btn sm" data-a="needCertAdd">添加</button></div>
  ${cs.length ? chk('certPhoto', '必须上传证件照片才能报名', photo ? '中介要先给这个人传好' + esc(cs.join('、')) + '的照片，没传的发不出去。' : '不勾：只要求持证，中介说“有证”就行，照片选填。勾上：必须有照片。', false) : ''}</div>
  <div class="card stack"><div><b>招人要求（选填）</b><div class="hint">写清楚，中介就不会报来不符合的人。</div></div>
  <div class="fld"><label>性别</label>${opts('rq_gender', [['', '不限'], ['男', '男'], ['女', '女']], '')}</div>
  <div class="two">${fld('年龄从', 'rq_amin', { type: 'number', im: 'numeric', ph: '岁' })}${fld('到', 'rq_amax', { type: 'number', im: 'numeric', ph: '岁' })}</div>
  <div class="two">${fld('身高不低于', 'rq_h', { type: 'number', im: 'numeric', ph: 'cm' })}</div></div>`;
};
(function () {
  const fo0 = formOrder;
  formOrder = function () {
    const f = fo0(), cs = formCerts(), q = Object.assign({}, f.req || {});
    if (cs.length) { delete q.cert; q.certs = cs.slice(); if (F('certPhoto', false)) q.certPhoto = true; }
    else if (!ui.form._certGen) delete q.cert;
    f.req = q;
    const base = (f.need || []).filter(k => !String(k).startsWith('cert:'));
    f.need = q.certPhoto ? base.concat(cs.map(c => 'cert:' + c)) : base;
    return f;
  };
  const ap0 = applyParsed;
  applyParsed = function (r) { ap0(r); ui.form._certInit = false; delete ui.form.certs; delete ui.form.certPhoto; delete ui.form._certGen; };
})();
Object.assign(ACT, {
  certTog: c => { const L = formCerts().slice(), i = L.indexOf(c); if (i >= 0) L.splice(i, 1); else L.push(c); ui.form.certs = L; ui.form._certGen = false; render(); },
  needCertAdd: () => {
    const v = certKey(String(F('needcert', '')).trim().replace(/\s+/g, '')); if (!v) return toast('先写证件名称，例如“电工证”');
    if (bannedHit(v)) return toast('含有收费类字样，平台不允许');
    const L = formCerts().slice(); if (!L.includes(v)) L.push(v); ui.form.certs = L; ui.form.needcert = ''; ui.form._certGen = false; render();
  }
});

/* 中介：人选名下“有哪些证件”点一下选上；照片另外传，要不要照片由订单决定 */
certsSection = function (p, names, want) {
  want = (want || []).map(certKey);
  const o = ui.sheet && ui.sheet.oid && D.orders[ui.sheet.oid], phReq = !!(o && certPhotoReq(o)), held = heldCerts(p), oth = !!F('pi_oth', false);
  const keyOf = c => Object.keys(p.certs || {}).find(x => certKey(x) === c) || c;
  const tile = (kind, label, id, need) => {
    const m = id && D.media[id], has = !!(m && okImg(m.data));
    return `<div class="ptw"><button type="button" class="ptile ${has ? 'has' : ''}" data-a="pplPic" data-arg="${esc(p.id + '|' + kind)}" aria-label="${esc(label)}">${has ? `<img src="${m.data}" alt="${esc(label)}"><span class="tg">${esc(label)} · 点一下更换</span>` : `<span class="ip">${ic('image', 26, 1.8)}<b>${esc(label)}</b><span>拍照 / 选图</span></span>`}${need && !has ? '<span class="need">企业要</span>' : ''}</button>${has ? `<button type="button" class="ptx" data-a="pplPicDel" data-arg="${esc(p.id + '|' + kind)}" aria-label="删除${esc(label)}">${ic('x', 14, 3)}</button>` : ''}</div>`;
  };
  const all = Array.from(new Set(CERT_QUICK.concat(want.filter(c => c !== '相关证件'), held)));
  const chipOf = c => { const on = held.includes(c), ask = want.includes(c); return `<button type="button" class="qch ${on ? 'on' : ''}" data-a="pplHold" data-arg="${esc(p.id + '|' + c)}" role="checkbox" aria-checked="${on}">${on ? ic('check', 14, 3) + ' ' : '＋ '}${esc(c)}${ask && !on ? '<span class="qn">企业要</span>' : ''}</button>`; };
  const gen = want.includes('相关证件') && !held.length;
  return `<div class="sub2">有哪些证件 <span class="meta">（有的点一下选上）</span></div>
  ${gen ? '<div class="meta" style="margin:-2px 0 8px;color:var(--warn-ink)">企业要持证，没说是哪种。这个人有证件的话，点下面选上。</div>' : ''}
  <div class="qchips">${all.map(chipOf).join('')}<button type="button" class="qch ${oth ? 'on' : ''}" data-a="togf" data-arg="pi_oth|0">＋ 其他证件</button></div>
  ${oth ? `<div class="qa"><div class="qa2"><input class="in" id="f-pi_cert" data-f="pi_cert" maxlength="10" placeholder="证件名称，例如：电工证" value="${esc(F('pi_cert', ''))}" autocomplete="off"><button type="button" class="btn sm" data-a="pplCertAdd" data-arg="${esc(p.id)}">${ic('plus', 16)}添加</button></div></div>` : ''}
  <div class="sub2" style="margin-top:14px">照片 <span class="meta">（${phReq ? '这张单要求持证的证件要有照片' : '选填，企业要才用得上'}）</span></div>
  <div class="ptiles">${tile('photo', '本人近照', p.photo, false)}${held.map(c => tile('cert:' + keyOf(c), c, certPhotoId(p, c), phReq && want.includes(c))).join('')}</div>`;
};
async function setHold(pid, c, on) {
  const p = D.people[pid]; if (!p) return;
  const h = (p.holds || []).map(certKey).filter(x => x !== c); if (on) h.push(c);
  const upd = { holds: Array.from(new Set(h)) }; await patch('people', pid, upd); await refreshInfo(pid, upd);
}
Object.assign(ACT, {
  pplHold: async a => {
    const k = String(a).indexOf('|'), pid = a.slice(0, k), c = certKey(a.slice(k + 1)), p = D.people[pid], me = A(); if (!p || !me || p.agentId !== me.id) return;
    const has = heldCerts(p).includes(c);
    if (has && certPhotoId(p, c)) return toast('这个证件已经有照片了，要去掉请先点照片右上角的 ×');
    await setHold(pid, c, !has);
  },
  pplCertAdd: async a => {
    const v = certKey(String(F('pi_cert', '')).trim().replace(/\s+/g, '')); if (!v) return toast('先写证件名称，例如“电工证”');
    if (bannedHit(v)) return toast('含有收费类字样，平台不允许');
    ui.form.pi_cert = ''; ui.form.pi_oth = false; await setHold(a, v, true); render();
  }
});

/* 报给企业：要持证的单，没有证的人不能报（补上资料才行） */
(function () {
  const r1 = ACT.sigRec, rAll = ACT.sigRecAll;
  ACT.sigRec = function (id) { const g = D.signups[id]; if (g && g.status === 'signup' && !g.spare && blockedSig(g)) return openSheet('needInfo', { ids: id }); return r1.apply(this, arguments); };
  ACT.sigRecAll = function (cid) { const bad = sigsOf(cid).filter(g => g.status === 'signup' && !g.spare && blockedSig(g)); if (bad.length) return openSheet('needInfo', { ids: bad.map(g => g.id).join('|'), all: cid }); return rAll.apply(this, arguments); };
})();
SHEETS.needInfo = s => {
  const gs = String(s.ids).split('|').map(id => D.signups[id]).filter(Boolean), hard = gs.filter(blockedSig);
  const rest = s.all ? sigsOf(s.all).filter(g => g.status === 'signup' && !g.spare && !blockedSig(g) && !isUnnamed(g)) : [];
  const row = g => {
    const o = D.orders[g.orderId], inf = infoNow(g), hn = hardNo(o, inf);
    const ms = missNeed(o, inf).filter(x => !(reqCerts(o).some(c => x === c || x === c + '照片') || x === '持相关证件'));
    return `<div class="li"><span class="t"><b>${esc(g.name)}</b><span>${hn.length ? '不能报给企业，补上才行' : '缺：' + esc(ms.join('、'))}</span>${hn.length ? `<span class="why">${hn.map(x => chip(esc(x), 'b')).join('')}</span>` : ''}</span><button class="btn sm sec" data-a="openPplInfo" data-arg="${esc(pplId(g.agentId, g.phone) + '|' + g.orderId)}">补资料</button></div>`;
  };
  return `<h2>${hard.length ? '有人还不能报给企业' : '企业要的资料还没补全'}</h2><div class="hint">${hard.length ? '这张单要求持证（或要有证件照片）。没有这个证的人，不能报给企业；点“补资料”选上他有的证件就能报。' : '这张单要求报名带资料。补上，企业更放心、更快确认；不补也能报，企业会看到“缺 xx”。'}</div>
  <div class="grp">${gs.map(row).join('')}</div>
  ${hard.length ? (rest.length ? btn('先报其余的 ' + rest.length + ' 人', 'sigRest', s.all, 'sec block') : '') : btn('先不补，直接报给企业', 'infoSkip', (s.all ? 'all|' + s.all : 'one|' + s.ids), 'sec block')}`;
};
ACT.sigRest = async cid => {
  const list = sigsOf(cid).filter(g => g.status === 'signup' && !g.spare && !blockedSig(g) && !isUnnamed(g)); if (!list.length) return toast('没有可以先报的人');
  closeSheet(); await recMany(cid, list); toast(`已报 ${list.length} 人，没证的人补上资料后再报`);
};

/* ---------- 二、收费内容：原文发进群之前先去掉 ---------- */
function banSpans(s) {
  const t = String(s || ''), out = []; let m; BAN_WORDS.lastIndex = 0;
  while ((m = BAN_WORDS.exec(t))) {
    let pre = t.slice(0, m.index);
    for (let k = 0; k < 6; k++) { const mm = pre.match(/(?:收费|押金|保证金|培训费|报名费|体检费|服装费|工服费|会员费)\s*[,、和及与]\s*$/); if (!mm) break; pre = pre.slice(0, pre.length - mm[0].length); }
    const clause = pre.split(/[,;。，；\n]/).pop();
    if (/(不退|不返|概不|不予)[^,;。，；]{0,3}$/.test(clause) || !NEG_LEAD.test(clause)) out.push({ i: m.index, n: m[0].length });
  }
  return out;
}
/* 把“押金10”这类说法连同后面的金额去掉；去不干净的整行去掉。原文只给平台留底，不发给任何中介 */
function stripFee(text) {
  const out = [];
  String(text || '').split('\n').forEach(line => {
    const sp = banSpans(line); if (!sp.length) { out.push(line); return; }
    let l = line;
    sp.slice().reverse().forEach(x => {
      let a = x.i, b = x.i + x.n;
      const tail = l.slice(b).match(/^\s*\d+(?:\.\d+)?\s*(?:元|块)?/); if (tail) b += tail[0].length;
      const head = l.slice(0, a).match(/[\s+＋➕、,，/;；]+$/); if (head) a -= head[0].length;
      l = l.slice(0, a) + l.slice(b);
    });
    l = l.replace(/[（(]\s*[）)]/g, '').replace(/[+＋➕、,，/;；\s]+$/, '');
    if (banHits(l).length) return;
    if (l.trim() && !/^[\s：:]*$/.test(l)) out.push(l);
  });
  return out.join('\n').trim();
}

/* ---------- 三、订单详情里显示福利 / 班次 ---------- */
const tagList = o => { const L = ((o && o.tags) || []).slice(); if (!L.includes('夜班') && /夜班|晚班|通宵/.test([o && o.when, o && o.desc].join(' '))) L.push('夜班'); return L; };
const tagRow = o => { const L = tagList(o); return L.length ? li('福利 / 班次', `<span class="chips">${L.map(t => chip(esc(t))).join('')}</span>`) : ''; };

/* ---------- 四、补资料保存后，回到原来的弹层 ---------- */
function backOrClose(msg, pid) {
  const b = ui.sheetBack; ui.sheetBack = null;
  if (b && b.sheet && b.for === pid && ui.sheet && ui.sheet.k === 'pplInfo') { ui.sheet = b.sheet; ui.form = b.form || {}; render(); } else closeSheet();
  if (msg) toast(msg);
}
(function () {
  const op = ACT.openPplInfo, cs0 = ACT.closeSheet;
  ACT.openPplInfo = function (a) {
    const cur = ui.sheet, pid = String(a).split('|')[0];
    ui.sheetBack = cur && cur.k !== 'pplInfo' ? { sheet: cur, form: ui.form, for: pid } : null;
    return op.apply(this, arguments);
  };
  ACT.closeSheet = function () {
    const b = ui.sheetBack;
    if (ui.sheet && ui.sheet.k === 'pplInfo' && b && b.for === ui.sheet.id) return backOrClose('', b.for);
    ui.sheetBack = null; return cs0.apply(this, arguments);
  };
})();

/* ---------- 五、发名片：谁能发、谁不能发、为什么，都写在每一行里 ---------- */
function cdState(a, c, o) {
  const left = Math.max(0, c.qty - countFilled(c.id)), filled = countFilled(c.id);
  const elsewhere = p => !sigOfPerson(c, p) && vals('signups').some(g => g.agentId === a.id && g.entId === c.entId && g.phone === p.phone && LIVE.includes(g.status));
  const rows = myPeople(a).filter(p => !elsewhere(p)).map(p => {
    const nm = p.name && String(p.name).trim(), g = sigOfPerson(c, p), inf = infoSnap(p) || {}, r = { p, g, nm, hard: [], soft: [], kind: 'pick', fix: false };
    if (!nm) { r.kind = 'noname'; return r; }
    if (g && g.status === 'arrived') { r.kind = 'arrived'; return r; }
    if (g && g.spare) { r.kind = 'spare'; return r; }
    const hn = hardNo(o, inf); hn.forEach(x => r.hard.push(x)); if (hn.length) r.fix = true;
    const ft = pplFit(a, p, o); if (!ft.ok) r.hard.push(ft.why);
    mismatchOf(o, inf).forEach(x => r.soft.push('可能不符：' + x));
    const ms = missNeed(o, inf).filter(x => !(reqCerts(o).some(cc => x === cc || x === cc + '照片') || x === '持相关证件')); if (ms.length) r.soft.push('缺：' + ms.join('、'));
    r.kind = r.hard.length ? 'off' : !g && left <= 0 ? 'full' : 'pick';
    return r;
  });
  return { left, filled, rows };
}
const offLi = (r, o, why, fix) => `<div class="li off"><span class="t"><b>${esc(pname(r.p))}</b><span>${esc(r.p.phone)}</span><span class="why">${why}</span></span>${fix ? `<button type="button" class="btn sm sec" data-a="openPplInfo" data-arg="${esc(r.p.id + '|' + o.id)}">补资料</button>` : ''}</div>`;
SHEETS.sendCards = s => {
  const a = A(), o = D.orders[s.id]; if (!a || !o) return '';
  const c = myClaims(a).find(x => x.orderId === s.id && x.status === 'active');
  if (!c) return `<h2>发人选名片</h2>${alertBox('先接单，才能把人选发给企业。发名片就等于“报给企业”。', '', 'lock')}`;
  const st = cdState(a, c, o), left = st.left, rows = st.rows;
  const pickable = rows.filter(r => r.kind === 'pick'), sel = pickable.filter(r => F('cd_' + r.p.id, false)), nw = sel.filter(r => !r.g), over = nw.length - left;
  const offN = rows.filter(r => r.kind === 'off').length, fullN = rows.filter(r => r.kind === 'full').length;
  const row = r => {
    const p = r.p, g = r.g, on = F('cd_' + p.id, false), bits = bitsOf(infoSnap(p) || {});
    const stt = !g ? '' : g.status === 'signup' ? '已报名，还没报给企业' : g.status === 'recommended' ? '已报给企业，可再发一次' : '已到岗';
    const sub = [esc(p.phone), stt || (p.want ? '想做：' + esc(p.want) : ''), bits.length ? esc(bits.slice(0, 3).join(' ')) : ''].filter(Boolean).join(' · ');
    if (r.kind === 'noname') return `<button class="li lk" data-a="openPplOne" data-arg="${esc(p.id)}"><span class="t"><b>${esc(pname(p))}</b><span>${esc(p.phone)} · 先补名字 ›</span></span></button>`;
    if (r.kind === 'arrived') return `<div class="li"><span class="t"><b>${esc(pname(p))}</b><span>${sub}</span></span>${chip('已到岗', 'g')}</div>`;
    if (r.kind === 'spare') return `<div class="li"><span class="t"><b>${esc(pname(p))}</b><span>${esc(p.phone)} · 超报，有空位自动顶上</span></span>${chip('超报', 'w')}</div>`;
    if (r.kind === 'off') return offLi(r, o, r.hard.map(x => chip(esc(x), 'b')).join('') + `<span class="meta">不能发给企业${r.fix ? '，补上资料就能发' : '，时间错开了才能发'}</span>`, r.fix);
    if (r.kind === 'full') return offLi(r, o, chip('名额已用完', 'w') + '<span class="meta">这单你接的名额都报上了，新的人暂时报不进来</span>', false);
    const warn = r.soft.length ? `<span class="why">${r.soft.map(x => chip(esc(x), 'w')).join('')}</span>` : '';
    return ckBtn('cd_' + p.id, on, `<span class="t"><b>${esc(pname(p))}</b><span>${sub}</span>${warn}</span>`, 'li');
  };
  const allOn = pickable.length && pickable.every(r => F('cd_' + r.p.id, false));
  const quota = left <= 0 && fullN ? alertBox(`这单你接了 ${c.qty} 个名额，已经都报上了（${st.filled}/${c.qty}）。已经报过的人还能再发名片；新的人暂时报不进来。想多报：回到“我接的”这张单，点“从人选里加人”，满了会自动排进超报，有人没来再顶上。`, 'i', 'users') : '';
  const overBox = over > 0 ? alertBox(`你这单还能新报 ${left} 个，但选了 ${nw.length} 个新的人（${esc(nw.map(r => pname(r.p)).join('、'))}）。请取消 ${over} 个再发。`, 'b', 'alert') : '';
  return `<h2>发人选名片</h2><div class="hint">点圆圈选人，选好点下面的绿色按钮。发出就是把人报给企业，时间会留痕。新报的人还能报 ${left} 个。${offN ? `有 ${offN} 位发不了，原因写在每个人下面。` : ''}</div>
  ${quota}${addRowHTML('cdAdd', s.id)}
  ${pickable.length > 1 ? `<div class="rowx" style="justify-content:space-between;margin:4px 2px 6px"><span class="meta">已选 ${sel.length} 人</span><button class="lnk" data-a="cdAll" data-arg="${esc(s.id)}">${allOn ? '全不选' : '全选'}</button></div>` : ''}
  ${rows.length ? `<div class="grp">${rows.map(row).join('')}</div>` : empty('还没有人选', '在上面写名字和手机号，点“新增”就加进来')}
  ${overBox}${btn(!sel.length ? '先选要发的人' : over > 0 ? '名额不够，先少选几个' : '发出 ' + sel.length + ' 张名片', 'sendCardsGo', s.id, 'block', !sel.length || over > 0 ? 'disabled' : '')}`;
};
Object.assign(ACT, {
  /* 全选 = 现在能发的全部；新报的人最多选到剩余名额 */
  cdAll: oid => {
    const a = A(), o = D.orders[oid], c = a && myClaims(a).find(x => x.orderId === oid && x.status === 'active'); if (!c || !o) return;
    const st = cdState(a, c, o), pk = st.rows.filter(r => r.kind === 'pick'), ex = pk.filter(r => r.g), nw = pk.filter(r => !r.g).slice(0, st.left), target = ex.concat(nw);
    const on = !target.every(r => F('cd_' + r.p.id, false));
    pk.forEach(r => { ui.form['cd_' + r.p.id] = on && target.includes(r); }); render();
  }
});
(function () {
  const scg = ACT.sendCardsGo;
  ACT.sendCardsGo = async function (oid) {
    const a = A(), o = D.orders[oid], c = a && myClaims(a).find(x => x.orderId === oid && x.status === 'active'); if (!c || !o) return scg.apply(this, arguments);
    const st = cdState(a, c, o), pick = st.rows.filter(r => F('cd_' + r.p.id, false) && r.nm);
    const bad = pick.filter(r => r.kind === 'off' || r.kind === 'full');
    if (bad.length) return toast(`${pname(bad[0].p)}${bad.length > 1 ? ' 等 ' + bad.length + ' 人' : ''}不能发：${bad[0].hard[0] || '这单名额已经用完'}`, 4500);
    if (pick.filter(r => !r.g).length > st.left) return toast(`新报的人超过了剩余名额（${st.left}），少选几个`);
    return scg.apply(this, arguments);
  };
})();

/* ---------- 六、订单群“进群必看” ---------- */
const mustCard = src => ({ t: 'notice', title: '订单要求，请先看完', ntype: 'other', must: true, src: String(src || '').slice(0, 1500) });
function mustRows(o) {
  const r = [['岗位', `${o.title} · 招 ${o.qty} 人`], ['地区', o.area || '—'], ['工资', payTxt(o.pay) + '（企业直接发给求职者）'], ['返费', feeTxt(o.fee)]];
  if (o.when) r.push(['到岗时间', o.when]);
  if (o.loc && o.loc.addr) r.push(['上班地址', locText(o.loc)]);
  const rp = reqParts(o.req); if (rp.length) r.push(['招人要求', rp.join(' · ')]);
  const L = tagList(o); if (L.length) r.push(['福利 / 班次', L.join('、')]);
  r.push(['报名要提供', ['姓名', '手机号'].concat(needOpen(o)).join('、')]);
  if (o.desc) r.push(['补充说明', o.desc]);
  return r;
}
/* 必看卡的内容跟着订单走：企业改了订单，卡里也是新的 */
/* 必看卡里的一行；企业发布的原文是长文字，左对齐、保留换行 */
function rowLi(r) { return r[0] === '企业发布的原文' ? `<div class="li" style="display:block"><span class="k">${esc(r[0])}</span><div class="v" style="white-space:pre-line;text-align:left;margin-top:6px;font-weight:400">${esc(r[1])}</div></div>` : li(esc(r[0]), esc(r[1])); }
const rowsOf = m => { const c = m.card || {}; if (c.must && D.orders[m.oid]) { const r = mustRows(D.orders[m.oid]); if (c.src) r.push(['企业发布的原文', c.src]); return r; } return c.rows || []; };
const mustMsg = oid => vals('msgs').filter(m => m.oid === oid && m.ch === 'pub' && m.kind === 'card' && m.card && m.card.must && !m.recalled).sort(byNew)[0] || null;
const hash36 = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h.toString(36); };
const mustVer = o => { const m = mustMsg(o.id), r = m && m.card && m.card.rev; return hash36(JSON.stringify(mustRows(o))) + (r ? '.' + r : ''); };
const mustUnread = (m, aid) => { const r = D.replies[ackId(m.id, aid)], o = D.orders[m.oid]; return !r || (o && r.ver !== mustVer(o)); };
function mustBar(oid) {
  const m = mustMsg(oid), o = D.orders[oid]; if (!o) return '';
  /* 以前发的老订单没有必看卡：企业点一下就能设上 */
  if (!m) { const e = E(); return sess.role === 'ent' && e && o.entId === e.id ? `<button class="pinr must" data-a="mustMake" data-arg="${esc(oid)}">${ic('flag', 16)}<span class="sp"><b>设为进群必看</b><span>中介一进群就弹出订单要求，点“知道了”才算看过</span></span>${ic('chevR', 16)}</button>` : ''; }
  if (sess.role === 'ent') {
    const n = noticeAcks(m).length, tot = members(oid).length;
    return `<button class="pinr must" data-a="openNoticeView" data-arg="${esc(m.id)}">${ic('flag', 16)}<span class="sp"><b>进群必看 · 订单要求</b><span>中介一进群就会弹出，点“知道了”才算看过</span></span>${chip('已读 ' + n + '/' + tot, tot && n >= tot ? 'g' : 'w')}${ic('chevR', 16)}</button>`;
  }
  const a = A(); if (!a) return ''; const un = mustUnread(m, a.id), r = D.replies[ackId(m.id, a.id)];
  return `<button class="pinr must" data-a="openMust" data-arg="${esc(m.id)}">${ic('flag', 16)}<span class="sp"><b>进群必看 · 订单要求</b><span>${un ? (r ? '订单有更新，点开再看一遍' : '接单、报人前，先看一遍') : '你已经看过了，点开可以再看'}</span></span>${un ? chip(r ? '有更新' : '还没看', 'w') : chip('已读', 'g')}${ic('chevR', 16)}</button>`;
}
(function () {
  const gb0 = groupBoard;
  groupBoard = function (oid) { const h = gb0(oid), mb = mustBar(oid); return mb ? h.replace('<div class="board">', mb + '<div class="board">') : h; };
  const rd0 = render;
  render = function () { rd0.apply(this, arguments); try { mustPop(); } catch (e) { } };
})();
/* 中介一进群：没看过（或订单有更新）就自动弹出必看 */
function mustPop() {
  if (sess.role !== 'agent' || ui.sheet) return; const a = A(); if (!a) return;
  const t = nav()[nav().length - 1]; if (!t || t.p !== 'chat') return;
  const o = D.orders[t.id]; if (!o || isBlocked(t.id, a.id)) return;
  const m = mustMsg(t.id); if (!m || !mustUnread(m, a.id)) return;
  const key = m.id + '|' + mustVer(o), seen = ui.mustSeen || (ui.mustSeen = {}); if (seen[key]) return; seen[key] = 1;
  setTimeout(() => { if (!ui.sheet && sess.role === 'agent') openSheet('mustRead', { id: m.id }); }, 40);
}
SHEETS.mustRead = s => {
  const m = D.msgs[s.id], a = A(); if (!m || !a) return '';
  const o = D.orders[m.oid]; if (!o) return '';
  const un = mustUnread(m, a.id), r = D.replies[ackId(m.id, a.id)];
  return `<h2>进群必看</h2><div class="hint">${esc(o.entName)} 的「${esc(o.title)}」。${r && un ? '订单有更新，请再看一遍。' : '接单、报人之前，先把下面的要求看完。'}看完点最下面的按钮，企业能看到你已经看过。</div>
  <div class="mc fpc flat">${postInner(o)}</div>
  ${un ? sbtn('我已看完，知道了', 'mustAck', m.id, 'block', '稍等…') : `<div class="ntok">${ic('check', 16, 3)}你已经看过了</div>`}`;
};
Object.assign(ACT, {
  openMust: id => openSheet('mustRead', { id }),
  mustMake: async oid => { const o = D.orders[oid], e = E(); if (!o || !e || o.entId !== e.id || mustMsg(oid)) return; await put('msgs', 'm-must-' + oid, { oid, ch: 'pub', kind: 'card', role: 'ent', fromId: e.id, name: e.name, text: '', card: mustCard(''), createdAt: T() }); toast('已设好：中介一进群就会弹出订单要求'); },
  mustAck: async id => {
    const m = D.msgs[id], a = A(); if (!m || !a) return; const o = D.orders[m.oid];
    await ACT.noticeAck(id); if (o) await patch('replies', ackId(id, a.id), { ver: mustVer(o) });
    closeSheet();
  }
});
