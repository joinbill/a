
/* =====================================================================
   第五版新增
   一、报名资料清单（企业要什么、求职者给什么、身份证到岗前再交）
   二、超报人（多报 10%～20%，有空位自动顶上）
   三、个人推荐人 · 称呼可换
   四、后台电脑版 · 全站搜索 · 权限一览
   ===================================================================== */

/* ---------- 一、报名资料清单 ---------- */
const INFO_ITEMS = { gender: ['性别', 0], age: ['年龄', 0], height: ['身高', 0], photo: ['本人近照', 0], idno: ['身份证号', 1], idphoto: ['身份证照片', 1] };
const needLabel = k => String(k).startsWith('cert:') ? String(k).slice(5) + '照片' : (INFO_ITEMS[k] || [k])[0];
const needSens = k => k === 'idno' || k === 'idphoto';
const reqParts = q => {
  q = q || {}; const a = [];
  if (q.gender && q.gender !== '不限') a.push(q.gender);
  if (q.ageMin && q.ageMax) a.push(`${q.ageMin}～${q.ageMax} 岁`); else if (q.ageMin) a.push(`${q.ageMin} 岁以上`); else if (q.ageMax) a.push(`${q.ageMax} 岁以内`);
  if (q.height) a.push(`身高 ${q.height} 以上`);
  { const cs = Array.isArray(q.certs) && q.certs.length ? q.certs : q.cert ? [q.cert] : []; if (cs.length) a.push('持' + cs.join('、') + (q.certPhoto ? '（要传证件照片）' : '')); }
  return a;
};
const needList = o => (o && o.need || []);
const needOpen = o => needList(o).filter(k => !needSens(k)).map(needLabel);
const needLate = o => needList(o).filter(needSens).map(needLabel);
function reqRows(o) {
  const rp = reqParts(o && o.req), no = needOpen(o), nl = needLate(o);
  return (rp.length ? li('招人要求', esc(rp.join(' · '))) : '') + (no.length || nl.length ? li('报名要提供', esc(['姓名', '手机号'].concat(no).join('、')) + (nl.length ? `<br><span class="meta">${esc(nl.join('、'))}：到岗前才要，本人同意后再给</span>` : '')) : '');
}
const reqLine = o => { const rp = reqParts(o && o.req); return rp.length ? `<div class="oreq">${ic('check', 14, 2.4)}<span>${esc(rp.join(' · '))}</span></div>` : ''; };

/* 企业发单：报名要收集的资料 + 招人要求 */
function needReqCard() {
  const need = ui.form.need || [], certs = need.filter(k => k.startsWith('cert:')), on = k => need.includes(k);
  const cb = k => `<button type="button" class="op ${on(k) ? 'on' : ''}" data-a="needTog" data-arg="${k}">${needLabel(k)}</button>`;
  return `<div class="card stack"><div><b>报名要收集哪些资料</b><div class="hint">姓名、手机号一定会收。每多要一项，愿意报名的人就少一些，只勾真正需要的。</div></div>
  <div class="opts">${['gender', 'age', 'height', 'photo'].map(cb).join('')}${certs.map(k => `<button type="button" class="op on" data-a="needTog" data-arg="${esc(k)}" aria-label="去掉 ${esc(needLabel(k))}">${esc(needLabel(k))} ×</button>`).join('')}</div>
  <div class="rowx" style="gap:8px"><input class="in sp" id="f-needcert" data-f="needcert" maxlength="10" placeholder="需要证件照片？例如：安保证、健康证" value="${esc(F('needcert', ''))}" autocomplete="off"><button class="btn sm" data-a="needCertAdd">添加</button></div>
  <div class="sub2">身份证类 <span class="chip w">敏感</span></div>
  <div class="opts">${['idno', 'idphoto'].map(cb).join('')}</div>
  <div class="hint">身份证号、身份证照片不会在报名时给你。人到岗前你点“要身份证资料”，中介征得本人同意后才提交；你每次查看都有记录，确认到岗后平台自动清除。</div></div>
  <div class="card stack"><div><b>招人要求（选填）</b><div class="hint">写清楚，中介就不会报来不符合的人。</div></div>
  <div class="fld"><label>性别</label>${opts('rq_gender', [['', '不限'], ['男', '男'], ['女', '女']], '')}</div>
  <div class="two">${fld('年龄从', 'rq_amin', { type: 'number', im: 'numeric', ph: '岁' })}${fld('到', 'rq_amax', { type: 'number', im: 'numeric', ph: '岁' })}</div>
  <div class="two">${fld('身高不低于', 'rq_h', { type: 'number', im: 'numeric', ph: 'cm' })}${fld('要有证件', 'rq_cert', { ph: '例如：安保证' })}</div></div>`;
}
(function () {
  const fo = formOrder;
  formOrder = function () {
    const f = fo(), q = {}, g = F('rq_gender', ''), a1 = +F('rq_amin') || 0, a2 = +F('rq_amax') || 0, h = +F('rq_h') || 0, c = String(F('rq_cert', '')).trim();
    if (g && g !== '不限') q.gender = g; if (a1) q.ageMin = a1; if (a2) q.ageMax = a2; if (h) q.height = h; if (c) q.cert = c;
    f.req = q; f.need = (ui.form.need || []).filter(k => k !== 'name' && k !== 'phone'); return f;
  };
})();
Object.assign(ACT, {
  needTog: k => { const n = (ui.form.need || (ui.form.need = [])), i = n.indexOf(k); if (i >= 0) n.splice(i, 1); else n.push(k); render(); },
  needCertAdd: () => {
    const v = String(F('needcert', '')).trim().replace(/\s+/g, ''); if (!v) return toast('先写证件名称，例如“安保证”');
    if (bannedHit(v)) return toast('含有收费类字样，平台不允许');
    const n = (ui.form.need || (ui.form.need = [])), k = 'cert:' + v.replace(/照片$/, ''); if (!n.includes(k)) n.push(k); ui.form.needcert = ''; render();
  }
});
/* 识别到“押金 / 报名费”之类，单独醒目提醒 */
function banAlert() {
  const b = ui.form._ban || []; if (!b.length) return '';
  return `<div class="alert b">${ic('alert', 18)}<div><b>文字里有收费内容：${esc(b.join('、'))}</b><br>这一条没有写进订单。平台上，企业和中介都不能向求职者收任何费用，包括改叫“报名费”“押金”“保证金”“培训费”；只改名字，性质不会变，也会被举报。<br>想激励到岗，可以在“返费”里给中介更多，或者写“到岗奖励”，由企业在求职者到岗后发给他。</div></div>`;
}

/* ---------- 求职者资料：存在“人选”里，只有这位中介自己看得到 ---------- */
const infoSnap = p => {
  if (!p) return null; const o = {};
  if (p.gender) o.gender = p.gender; if (p.age) o.age = +p.age; if (p.height) o.height = +p.height;
  if (p.weight) o.weight = +p.weight; if (p.edu) o.edu = p.edu; if (p.city) o.city = p.city; if (p.exp) o.exp = p.exp;
  if (p.photo) o.photo = p.photo; if (p.certs && Object.keys(p.certs).length) o.certs = Object.assign({}, p.certs);
  if (p.holds && p.holds.length) o.holds = p.holds.map(certKey);
  o.hasId = { idno: !!p.idno, idphoto: !!(p.idImgs && p.idImgs.length) };
  return Object.keys(o).length > 1 || o.hasId.idno || o.hasId.idphoto ? o : null;
};
const infoNow = g => infoSnap(D.people[pplId(g.agentId, g.phone)]) || g.info || {};
/* 这个人还缺几项（身份证类不算，到岗前再要） */
function missNeed(o, inf) {
  inf = inf || {}; const m = [], pk = Object.keys(inf.certs || {}).map(certKey), cg = certGap(o, inf);
  needList(o).filter(k => !needSens(k)).forEach(k => {
    if (k === 'gender' && !inf.gender) m.push('性别'); else if (k === 'age' && !inf.age) m.push('年龄'); else if (k === 'height' && !inf.height) m.push('身高');
    else if (k === 'photo' && !inf.photo) m.push('本人近照'); else if (k.startsWith('cert:') && !pk.includes(certKey(k.slice(5))) && !cg.no.includes(certKey(k.slice(5)))) m.push(needLabel(k));
  });
  /* 企业要持证：没有这个证，排在最前面 */
  return cg.no.map(c => c === '相关证件' ? '持相关证件' : c).concat(m);
}
/* 不符合要求的地方（只提醒，不拦着） */
function mismatchOf(o, inf) {
  inf = inf || {}; const q = (o && o.req) || {}, m = [];
  if (q.gender && q.gender !== '不限' && inf.gender && inf.gender !== q.gender) m.push('要求' + q.gender);
  if (inf.age && q.ageMin && inf.age < q.ageMin) m.push(`年龄 ${inf.age} 岁，要求 ${q.ageMin} 岁以上`);
  if (inf.age && q.ageMax && inf.age > q.ageMax) m.push(`年龄 ${inf.age} 岁，要求 ${q.ageMax} 岁以内`);
  if (inf.height && q.height && inf.height < q.height) m.push(`身高 ${inf.height}，要求 ${q.height} 以上`);
  return m;
}
const mediaImg = (id, cls) => { const m = D.media[id]; return m && okImg(m.data) ? `<button class="phi sm ${cls || ''}" data-a="openPic" data-arg="${esc(id)}" aria-label="看大图"><img src="${m.data}" alt=""></button>` : ''; };
/* 企业看到的：基本信息 + 照片，缺什么写什么 */
function infoBlock(g, o) {
  const inf = g.info || {}, bits = bitsOf(inf);
  const miss = missNeed(o, inf), mm = mismatchOf(o, inf);
  const th = [inf.photo ? mediaImg(inf.photo) : ''].concat(Object.values(inf.certs || {}).map(id => mediaImg(id))).join('');
  if (!bits.length && !th && !miss.length && !mm.length) return '';
  return `<div class="ibx">${bits.length ? `<div class="meta">${esc(bits.join(' · '))}</div>` : ''}${th ? `<div class="phs sm">${th}</div>` : ''}${miss.length ? `<div>${chip('缺：' + esc(miss.join('、')), 'w')}</div>` : ''}${mm.length ? `<div>${chip('可能不符：' + esc(mm.join('；')), 'b')}</div>` : ''}</div>`;
}
/* 身份证资料：企业申请 → 中介征得本人同意提交 → 企业查看（留记录）→ 到岗确认后清除 */
function idBlockEnt(g, o) {
  if (!needLate(o).length) return '';
  if (g.idInfo) return `<div class="ibx">${chip('身份证资料已提交', 'g')} <button class="lnk" data-a="idView" data-arg="${esc(g.id)}">查看 ›</button><div class="meta">你已查看 ${g.idViews ? g.idViews.length : 0} 次，每次都有记录。确认到岗后，平台会清除这份资料。</div></div>`;
  if (g.idReq) return `<div class="ibx">${chip('已向中介申请身份证资料', 'i')}<div class="meta">中介要先征得本人同意，同意后会提交给你。</div></div>`;
  return `<div class="ibx"><button class="btn sm sec" data-a="idAsk" data-arg="${esc(g.id)}">要身份证资料（${esc(needLate(o).join('、'))}）</button></div>`;
}
const maskId = n => String(n || '').replace(/^(.{3}).+(.{4})$/, '$1***********$2');
SHEETS.idView = s => {
  const g = D.signups[s.id]; if (!g || !g.idInfo) return '<h2>资料已清除或还没提交</h2>';
  const i = g.idInfo, shown = !!F('idshow', false);
  return `<h2>${esc(g.name)} 的身份证资料</h2>${alertBox('只用于办理入职。你每次打开都会留记录，请不要保存到私人手机、不要转发。确认到岗后平台会清除这份资料。', 'i', 'lock')}
  <div class="grp">${i.idno ? li('身份证号', shown ? `<b class="num">${esc(i.idno)}</b>` : esc(maskId(i.idno))) : ''}${li('提交时间', fmtDate(i.at))}${li('已被查看', (g.idViews ? g.idViews.length : 0) + ' 次')}</div>
  ${i.idno && !shown ? btn('显示完整号码（会留记录）', 'idShow', g.id, 'sec block') : ''}
  ${(i.imgs || []).length ? `<div class="phs">${i.imgs.map(id => mediaImg(id)).join('')}</div>` : ''}`;
};
Object.assign(ACT, {
  idAsk: async id => {
    const g = D.signups[id], o = g && D.orders[g.orderId], e = E(); if (!g || !o || !e || o.entId !== e.id || g.idReq) return;
    await patch('signups', id, { idReq: true, idReqAt: T() });
    notify('agent', g.agentId, '企业要身份证资料', `${o.entName} 想在 ${g.name} 到岗前拿到身份证资料（${needLate(o).join('、')}）。请先告诉本人，征得同意后再提交。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    say(g.orderId, `企业申请 ${g.name} 的身份证资料，等中介征得本人同意后提交`, null, g.agentId); toast('已通知中介');
  },
  idView: async id => { const g = D.signups[id]; if (!g || !g.idInfo) return; ui.form = {}; openSheet('idView', { id }); },
  idShow: async id => {
    const g = D.signups[id], e = E(); if (!g || !g.idInfo || !e) return;
    await patch('signups', id, { idViews: (g.idViews || []).concat([{ at: T(), by: e.id }]) });
    ui.form.idshow = true; render();
  }
});

/* ---------- 中介这边：给人选补资料 ---------- */
const needDeclare = list => (list || []).some(p => !p.consent && !p.infoConsent);
const declareBox = sel => (sel && sel.length && needDeclare(sel)) ? `<div class="alert i">${ic('shield', 18)}<div>有 ${sel.filter(p => !p.consent && !p.infoConsent).length} 位是你自己录入的，系统里还没有他们本人的同意。</div></div>${chk('declare', '我已告知本人，并征得同意', '把姓名、电话报给这家企业用于应聘；本人随时可以要求你删除', false)}` : '';
const consentLine = p => p.consent ? '本人已同意（自己扫码登记）' : p.infoConsent ? '你已声明：征得本人同意' : '还没有本人同意的记录。报名时需要你确认已告知本人';
function infoSection(p) {
  const inf = infoSnap(p) || {}, bits = bitsOf(inf), cn = Object.keys(inf.certs || {});
  const n = (inf.photo ? 1 : 0) + cn.length;
  return `<div class="grp">${li('基本资料', bits.length ? esc(bits.join(' · ')) : '<span class="meta">还没填</span>')}${li('照片 / 证件', n ? esc([inf.photo ? '本人近照' : ''].concat(cn).filter(Boolean).join('、')) : '<span class="meta">还没有</span>')}${li('身份证', p.idno || (p.idImgs && p.idImgs.length) ? '已存（只在企业要、本人同意时才给）' : '<span class="meta">没存</span>')}${li('本人同意', esc(consentLine(p)))}</div>
  <button class="btn sec block" data-a="openPplInfo" data-arg="${esc(p.id)}">${ic('user', 18)}补充 / 修改资料</button>`;
}
SHEETS.pplInfo = s => {
  const p = D.people[s.id]; if (!p) return '<h2>找不到这个人</h2>';
  const o = s.oid && D.orders[s.oid], want = o ? Array.from(new Set(needList(o).filter(k => k.startsWith('cert:')).map(k => certKey(k.slice(5))).concat(reqCerts(o)))) : [];
  const names = Array.from(new Set(Object.keys(p.certs || {}).concat(want)));
  const certRow = nm => { const id = (p.certs || {})[nm]; return `<div class="li"><span class="t"><b>${esc(nm)}照片</b><span>${id ? '已上传' : '还没有'}</span></span>${id ? mediaImg(id) : ''}<button class="btn sm sec" data-a="pplPic" data-arg="${esc(p.id + '|cert:' + nm)}">${id ? '更换' : '拍照 / 选图'}</button></div>`; };
  const sens = !!F('pi_sens', !!(p.idno || (p.idImgs || []).length) || (o && needLate(o).length > 0));
  return `<h2>${esc(pname(p))} 的资料</h2><div class="hint">资料存在你的人选里，只有你自己看得到。企业要的项目，报名时才会带过去。${o ? `<br>「${esc(o.title)}」要：${esc(['姓名', '手机号'].concat(needOpen(o)).join('、'))}。` : ''}</div>
  <div class="fld"><label>性别</label>${opts('pi_g', [['男', '男'], ['女', '女']], p.gender || '')}</div>
  <div class="two">${fld('年龄', 'pi_age', { type: 'number', im: 'numeric', def: p.age || '', ph: '岁' })}${fld('身高（cm）', 'pi_h', { type: 'number', im: 'numeric', def: p.height || '', ph: 'cm' })}</div>
  <!--photos-->${certsSection(p, names, want)}
  ${sens ? `<div class="sub2">身份证 <span class="chip w">敏感</span></div>${fld('身份证号', 'pi_id', { def: p.idno || '', ph: '18 位', max: 18 })}${idBoxes(p)}<div class="hint">身份证资料不会在报名时给企业。企业到岗前申请、本人同意后才提交，用完平台自动清除。</div>${(p.idno || (p.idImgs || []).length) ? `<button class="lnk" style="color:var(--bad-ink)" data-a="pplIdClear" data-arg="${esc(p.id)}">清除这个人的身份证资料</button>` : ''}` : `<button class="lnk" data-a="setf" data-arg="pi_sens|1">企业要身份证？点这里填 ›</button>`}
  ${p.consent ? '' : chk('pi_ok', '我已告知本人，并征得同意', '资料只用于这次求职；本人随时可以要求你删除', !!p.infoConsent)}
  ${sbtn('保存', 'pplInfoSave', p.id, 'block')}`;
};
async function refreshInfo(pid, upd) {
  const p = Object.assign({}, D.people[pid] || {}, upd || {}); if (!p.agentId) return;
  const inf = infoSnap(p) || null;
  for (const g of vals('signups').filter(g => g.agentId === p.agentId && g.phone === p.phone && (g.status === 'signup' || g.status === 'recommended'))) await patch('signups', g.id, { info: inf });
}
(function () {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.id = 'imgpickP'; i.hidden = true; document.body.appendChild(i);
  i.addEventListener('change', async () => {
    const f = (i.files || [])[0]; i.value = ''; const t = ui.pfor; ui.pfor = null; if (!f || !t) return;
    const u = await shrinkImg(f); if (!u) return toast('这张图片打不开或太大，换一张试试');
    const p = D.people[t.pid]; if (!p) return;
    const mid = 'p' + uid(); await put('media', mid, { pid: t.pid, agentId: p.agentId, kind: t.kind, data: u, at: T() });
    let upd;
    if (t.kind === 'photo') { if (p.photo) await del('media', p.photo); upd = { photo: mid }; }
    else if (t.kind === 'idfront' || t.kind === 'idback') {
      const side = t.kind === 'idfront' ? 'front' : 'back', sd = idSides(p); if (sd[side]) await del('media', sd[side]); sd[side] = mid;
      upd = { idFront: sd.front || null, idBack: sd.back || null, idImgs: [sd.front, sd.back].filter(Boolean) };
    }
    else { const nm = t.kind.slice(5), c = Object.assign({}, p.certs || {}); if (c[nm]) await del('media', c[nm]); c[nm] = mid; upd = { certs: c }; }
    await patch('people', t.pid, upd); await refreshInfo(t.pid, upd); toast('已添加');
  });
})();
Object.assign(ACT, {
  openPplInfo: a => { const [pid, oid] = String(a).split('|'); openSheet('pplInfo', { id: pid, oid: oid || '' }); },
  pplPic: a => { const k = a.indexOf('|'); ui.pfor = { pid: a.slice(0, k), kind: a.slice(k + 1) }; const el = document.getElementById('imgpickP'); if (el) el.click(); },
  pplCertAdd: a => {
    const v = String(F('pi_cert', '')).trim().replace(/\s+/g, '').replace(/照片$/, ''); if (!v) return toast('先写证件名称，例如“健康证”');
    if (bannedHit(v)) return toast('含有收费类字样，平台不允许');
    ui.pfor = { pid: a, kind: 'cert:' + v }; ui.form.pi_cert = ''; const el = document.getElementById('imgpickP'); if (el) el.click();
  },
  pplInfoSave: async id => {
    const p = D.people[id]; if (!p) return;
    const age = F('pi_age', p.age || ''), h = F('pi_h', p.height || ''), g = F('pi_g', p.gender || ''), no = String(F('pi_id', p.idno || '')).trim().toUpperCase();
    if (age !== '' && !(+age >= 14 && +age <= 80)) return toast('年龄请填 14～80');
    if (h !== '' && !(+h >= 100 && +h <= 230)) return toast('身高请填 100～230');
    if (no && !/^(\d{15}|\d{17}[\dX])$/.test(no)) return toast('身份证号是 15 位或 18 位');
    const hasSens = !!(no || (p.idImgs || []).length || p.photo || Object.keys(p.certs || {}).length);
    const ok = p.consent || F('pi_ok', !!p.infoConsent);
    if (hasSens && !ok) return toast('请先勾选“已告知本人，并征得同意”');
    const upd = { gender: g || null, age: age === '' ? null : +age, height: h === '' ? null : +h, idno: no || null, infoAt: T() };
    if (!p.consent && ok) { upd.infoConsent = true; upd.infoConsentAt = T(); }
    await patch('people', id, upd); await refreshInfo(id, upd); backOrClose('已保存', id);
  },
  pplIdClear: async id => {
    const p = D.people[id]; if (!p) return;
    for (const m of (p.idImgs || [])) await del('media', m);
    const upd = { idno: null, idImgs: [], idFront: null, idBack: null }; await patch('people', id, upd); await refreshInfo(id, upd); closeSheet(); toast('已清除');
  }
});
/* 报给企业前：缺企业要的资料，提醒一下（可以不补，企业会看到“缺 xx”） */
const infoMissing = list => list.filter(g => { const o = D.orders[g.orderId]; return o && missNeed(o, infoNow(g)).length; });
(function () {
  const r1 = ACT.sigRec, rAll = ACT.sigRecAll;
  ACT.sigRec = function (id) { const g = D.signups[id]; if (g && !ui.skipInfo && infoMissing([g]).length) return openSheet('needInfo', { ids: id }); ui.skipInfo = false; return r1.apply(this, arguments); };
  ACT.sigRecAll = function (cid) { const l = infoMissing(sigsOf(cid).filter(g => g.status === 'signup' && !g.spare)); if (!ui.skipInfo && l.length) return openSheet('needInfo', { ids: l.map(g => g.id).join('|'), all: cid }); ui.skipInfo = false; return rAll.apply(this, arguments); };
})();
SHEETS.needInfo = s => {
  const gs = String(s.ids).split('|').map(id => D.signups[id]).filter(Boolean);
  return `<h2>企业要的资料还没补全</h2><div class="hint">这张单要求报名带资料。补上，企业更放心、更快确认；不补也能报，企业会看到“缺 xx”。</div>
  <div class="grp">${gs.map(g => { const o = D.orders[g.orderId]; return `<div class="li"><span class="t"><b>${esc(g.name)}</b><span>缺：${esc(missNeed(o, infoNow(g)).join('、'))}</span></span><button class="btn sm sec" data-a="openPplInfo" data-arg="${esc(pplId(g.agentId, g.phone) + '|' + g.orderId)}">补资料</button></div>`; }).join('')}</div>
  ${btn('先不补，直接报给企业', 'infoSkip', (s.all ? 'all|' + s.all : 'one|' + s.ids), 'sec block')}`;
};
ACT.infoSkip = a => { const [k, v] = a.split('|'); ui.skipInfo = true; closeSheet(); return k === 'all' ? ACT.sigRecAll(v) : ACT.sigRec(v); };
/* 中介这边每个人名下的提示：缺资料 / 可能不符 / 企业要身份证 */
function infoRowA(g) {
  const o = D.orders[g.orderId]; if (!o || !['signup', 'recommended'].includes(g.status)) return '';
  const inf = infoNow(g), miss = missNeed(o, inf), mm = mismatchOf(o, inf), pid = pplId(g.agentId, g.phone), out = [];
  if (miss.length) out.push(`${chip('缺：' + esc(miss.join('、')), 'w')} <button class="lnk" data-a="openPplInfo" data-arg="${esc(pid + '|' + o.id)}">补资料 ›</button>`);
  if (mm.length) out.push(chip('可能不符：' + esc(mm.join('；')), 'b'));
  if (g.idReq && !g.idInfo && g.status === 'recommended') out.push(`${chip('企业要身份证资料', 'b')} <button class="lnk" data-a="openIdShare" data-arg="${esc(g.id)}">征得本人同意后提供 ›</button>`);
  if (g.idInfo) out.push(`${chip('已提交身份证资料', 'g')}${g.idViews && g.idViews.length ? ' <span class="meta">企业已看 ' + g.idViews.length + ' 次</span>' : ''}`);
  return out.length ? `<div class="ibx">${out.join('<br>')}</div>` : '';
}
SHEETS.idShare = s => {
  const g = D.signups[s.id], o = g && D.orders[g.orderId], p = g && D.people[pplId(g.agentId, g.phone)]; if (!g || !o) return '';
  const wantNo = needLate(o).includes('身份证号'), wantImg = needLate(o).includes('身份证照片');
  const noOk = !wantNo || !!(p && p.idno), imgOk = !wantImg || !!(p && idSides(p).front && idSides(p).back), all = noOk && imgOk;
  return `<h2>提供 ${esc(g.name)} 的身份证资料</h2>${alertBox('身份证号和照片是敏感个人信息。必须本人同意；只用于这次入职办理；企业每次查看都会留记录；确认到岗后平台自动清除。', 'i', 'lock')}
  <div class="grp">${li('企业', esc(o.entName))}${li('岗位', esc(o.title))}${wantNo ? li('身份证号', noOk ? '已有 ' + esc(maskId(p.idno)) : chip('还没有', 'w')) : ''}${wantImg ? li('身份证照片', imgOk ? '正反面都有' : chip(!p || !(idSides(p).front || idSides(p).back) ? '还没有' : '还缺' + (idSides(p).front ? '反面' : '正面'), 'w')) : ''}</div>
  ${all ? '' : btn('先去补资料', 'openPplInfo', pplId(g.agentId, g.phone) + '|' + o.id, 'sec block')}
  ${chk('idok', '本人已同意把身份证资料提供给「' + esc(o.entName) + '」', '只用于这次入职办理，本人随时可以让你撤回', false)}
  ${btn('同意并提交给企业', 'idShareGo', g.id, 'block', all ? '' : 'disabled')}`;
};
Object.assign(ACT, {
  openIdShare: id => openSheet('idShare', { id }),
  idShareGo: async id => {
    const g = D.signups[id], o = g && D.orders[g.orderId], p = g && D.people[pplId(g.agentId, g.phone)]; if (!g || !o || !p) return;
    if (!F('idok', false)) return toast('请先勾选“本人已同意”');
    const info = { at: T(), by: g.agentId, idno: needLate(o).includes('身份证号') ? p.idno : null, imgs: needLate(o).includes('身份证照片') ? (p.idImgs || []).slice() : [] };
    await patch('signups', id, { idInfo: info, idReq: false, idSharedAt: T() });
    notify('ent', g.entId, '收到身份证资料', `${(D.agents[g.agentId] || {}).name || '中介'} 已提交 ${g.name} 的身份证资料（${o.title}），本人已同意。请在订单里查看。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    say(g.orderId, `中介已提交 ${g.name} 的身份证资料（本人已同意）`, null, g.agentId); closeSheet(); toast('已提交给企业');
  }
});

/* ---------- 二、超报人：有空位自动顶上 ---------- */
function spareRow(o) {
  const n = sum(liveClaims(o.id).map(c => spareOf(c.id).length)); if (!n) return '';
  return li('中介超报', `共 ${n} 人待命，有人没来或退出时自动顶上，不另外收费`);
}
function sweepV5() {
  if (!ready || !db || sweepV5.busy) return; sweepV5.busy = true;
  try {
    const t = T();
    vals('claims').forEach(c => {
      if (c.status !== 'active' && c.status !== 'closed') return;
      const o = D.orders[c.orderId]; if (!o || o.status !== 'open') return;
      const all = sigsOf(c.id), filled = countFilled(c.id), free = c.qty - filled;
      const sp = all.filter(g => g.spare && g.status === 'signup').sort((a, b) => a.createdAt - b.createdAt);
      if (free > 0 && sp.length) {
        let n = free;
        for (const g of sp) {
          if (n <= 0) break;
          if (vals('signups').some(x => x.id !== g.id && x.agentId === g.agentId && x.phone === g.phone && !x.spare && LIVE.includes(x.status))) continue;
          n--;
          patch('signups', g.id, { spare: false, promoted: true, promotedAt: t });
          notify('agent', g.agentId, '超报顶上了', `${g.name} 从超报变成正式名额（${o.title}）：有人没来或退出了。请通知他按时到岗，然后点“报给企业”。`, 'n-sp-' + g.id, false, { oid: o.id, chat: 'dm', aid: g.agentId });
          say(o.id, `超报 ${g.name} 已顶上正式名额`, 'm-sp-' + g.id, g.agentId);
          if (g.remind) notify('worker', g.phone, '你有位置了', `${o.entName}（${o.title}）有空位，你从超报转成正式了，请留意中介通知。`, 'n-spw-' + g.id);
        }
      } else if (free < 0) {
        /* 两个窗口同时报名，主名额超了：最后报的几个改成超报，不丢人 */
        all.filter(g => g.status === 'signup' && !g.spare).sort((a, b) => b.createdAt - a.createdAt).slice(0, -free).forEach(g => {
          patch('signups', g.id, { spare: true, demotedAt: t });
          notify('agent', g.agentId, '名额超了，已改成超报', `${g.name}（${o.title}）：正式名额已满，他先记为超报，有空位会自动顶上。`, 'n-spd-' + g.id);
        });
      }
      /* 接单期结束、正式名额都有结果了，剩下的超报自动释放 */
      const rest = all.filter(g => g.spare && g.status === 'signup'), open = all.filter(g => !g.spare && (g.status === 'signup' || g.status === 'recommended')).length;
      if (c.status === 'closed' && rest.length && free <= 0 && open === 0) {
        rest.forEach(g => patch('signups', g.id, { status: 'released', releasedAt: t }));
        notify('agent', c.agentId, '超报已释放', `「${o.title}」${rest.length} 位超报没用上，已自动释放。超报不算放鸽子，不影响你的记录；他们可以去报别的单。`, 'n-spr-' + c.id);
      }
    });
    /* 身份证资料：到岗 / 没来 / 退出以后，平台不再保留 */
    vals('signups').forEach(g => { if (g.idInfo && g.status !== 'recommended') patch('signups', g.id, { idInfo: null, idPurgedAt: t }); });
  } finally { sweepV5.busy = false; }
}
(function () { const sw = sweep; sweep = function () { sw(); sweepV5(); }; setInterval(sweepV5, 15000); })();

/* ---------- 三、个人推荐人 · 称呼可换 · 求职者个人信息说明 ---------- */
IC.search = 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3';
IC.table = 'M3 5h18v14H3zM3 10h18M9 5v14';
/* 个人推荐人：每月最多推荐 SOLO_LIMIT.month 人 */
(function () {
  const tb = tierBlock;
  tierBlock = function (a, o) {
    const r = tb(a, o); if (r) return r;
    if (tierOf(a) === 'solo') {
      const n = vals('signups').filter(g => g.agentId === a.id && !g.spare && g.status !== 'withdrawn' && T() - g.createdAt < 30 * DAY).length;
      if (n >= SOLO_LIMIT.month) return `个人推荐人每月最多推荐 ${SOLO_LIMIT.month} 人，这个月你已经推荐了 ${n} 人。补交营业执照或许可证后不受这个限制。`;
    }
    return '';
  };
})();
SHEETS.rulesSolo = () => `<h2>个人推荐人守则</h2><div class="hint">没有执照也能做推荐，但要守下面几条。违反的，平台会停用账号。</div>
<div class="grp">
${li('只做推荐', '把认识的、愿意应聘的人推荐给企业。你是“推荐人”，不是职业中介机构。')}
${li('不向求职者收费', '不收押金、报名费、介绍费、体检费、服装费，也不许用别的名字收。')}
${li('不替企业用人', '不代企业招用、管理、派遣人员，不代发、不扣求职者工资。')}
${li('信息要真', '不发虚假岗位，不冒充企业或持证机构，不夸大待遇。')}
${li('人要同意', '只推荐本人同意的人；个人信息只用于这次推荐，不倒卖、不外传。')}
${li('有上限', `同时最多接 ${SOLO_LIMIT.claims} 张单，每单最多 ${SOLO_LIMIT.qty} 人，每月最多推荐 ${SOLO_LIMIT.month} 人。想多做，补交营业执照或许可证。`)}
${li('推荐费', '由企业按订单约定给你，平台不经手。赚得多了，请自己了解纳税和是否需要办执照。')}
</div>
<div class="hint">国家对“收费介绍工作”有许可要求。平台不能替你判断是否合法；想长期、成规模做，请补办执照。</div>`;
{
  const c0 = SHEETS.cert;
  SHEETS.cert = s => {
    let h = c0(s), a = A(); if (!a || h.indexOf('data-a="certGo"') < 0) return h;
    const t = F('ctier', a.cert === 'verified' ? 'licensed' : (a.tier || 'licensed'));
    if (t === 'solo') h = h.replace('<button class="btn block" data-a="certGo"', '<button type="button" class="lnk" data-a="openRulesSolo">先看《个人推荐人守则》 ›</button><button class="btn block" data-a="certGo"');
    return h;
  };
}
SHEETS.privacy = () => `<h2>你的个人信息怎么用</h2><div class="hint">平台和你的${'推荐人'}都不会向你收任何费用。</div>
<div class="grp">
${li('收集什么', '姓名、手机号（报名必填）。年龄、性别、照片、证件照，是推荐人帮你补的，需要你本人同意。')}
${li('谁能看到', '你选的这位推荐人。他把你报给企业后，企业能看到姓名和基本资料；手机号默认不给企业，推荐人开放后才给，只限这一张订单。')}
${li('身份证', '身份证号和照片属于敏感信息：企业办入职前申请，你本人同意才提交；确认到岗或没去后，平台会清除。')}
${li('保存多久', '到岗确认或退出后，只留对账和处理纠纷需要的最少记录。')}
${li('你的权利', '可以随时退出报名，也可以在“我的报名”最下面撤回同意并删除你的资料。')}
</div>
<div class="hint">这是测试站，请不要填真实的身份证号。</div>${btn('知道了', 'privacyBack', null, 'block')}`;
/* 报名时，求职者自己勾选同意 */
{
  const s0 = SHEETS.signup;
  SHEETS.signup = s => {
    const h = s0(s); if (!h) return h;
    const blk = `${chk('agree', '同意把我的姓名、手机号给这位推荐人和他报给的企业', '只用于这次报名；不会给别的人；你随时可以退出', false)}<button type="button" class="lnk" data-a="openPrivacy">个人信息怎么用 ›</button>`;
    return h.replace('<div class="hint">报名后 30 天内', blk + '<div class="hint">报名后 30 天内');
  };
  const g0 = ACT.signupGo;
  ACT.signupGo = function (cid) { if (!F('agree', false)) return toast('请先勾选“同意”，才能报名'); return g0.apply(this, arguments); };
}
/* 撤回同意并删除我的资料 */
{
  const wm = workerMine;
  workerMine = function () {
    return wm() + `<div class="card stack"><b>我的个人信息</b><div class="hint">不想让推荐人继续保存你的资料，可以在这里撤回同意。没结束的报名会一起退出，年龄、性别、照片、证件等会被删除。</div>${btn('撤回同意，删除我的资料', 'openForget', null, 'sec block')}</div>`;
  };
}
SHEETS.forget = () => `<h2>撤回同意并删除资料？</h2><div class="alert b">${ic('alert', 18)}<div>你所有还没结束的报名会退出，推荐人那边保存的你的资料（年龄、性别、照片、证件）会被删除，名字会改成“已删除”。已经到岗的记录，只保留对账需要的最少信息。</div></div>${btn('确认撤回并删除', 'wForget', null, 'bad block')}${btn('先不删', 'closeSheet', null, 'sec block')}`;
Object.assign(ACT, {
  openRulesSolo: () => openSheet('rulesSolo'),
  openPrivacy: () => { const f = Object.assign({}, ui.form), prev = ui.sheet; ui.sheetPrev = prev ? { k: prev.k, id: prev.id, form: f } : null; openSheet('privacy'); },
  openForget: () => openSheet('forget'),
  privacyBack: () => { const p = ui.sheetPrev; ui.sheetPrev = null; if (p && SHEETS[p.k]) openSheet(p.k, { id: p.id, form: p.form }); else closeSheet(); },
  wForget: async () => {
    const w = sess.worker; if (!w) return;
    for (const g of vals('signups').filter(g => g.phone === w.phone)) {
      if (g.status === 'signup' || g.status === 'recommended') {
        await patch('signups', g.id, { status: 'withdrawn', wdBy: 'worker', wdAt: T(), idInfo: null, info: null });
        notify('agent', g.agentId, '求职者撤回了同意', `${g.name} 撤回了同意并退出报名，名额已空出。他的资料已删除，请不要再联系。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
      } else await patch('signups', g.id, { info: null, idInfo: null });
    }
    for (const p of vals('people').filter(p => p.phone === w.phone)) {
      await patch('people', p.id, { name: '（已删除）', gender: null, age: null, height: null, idno: null, idImgs: null, idFront: null, idBack: null, photo: null, certs: null, want: null, consent: false, infoConsent: false, forgotten: true, forgottenAt: T() });
    }
    ui.sheet = null; ui.form = {}; render(); toast('已撤回同意，资料已删除');
  }
});

/* 称呼可换：对外叫“中介”还是“推荐人”（运营演示控制里切换，整站文字一起变） */
const brandWord = () => (D.meta.brand && D.meta.brand.word) || '中介';
function applyBrand() {
  if (brandWord() === '中介') return;
  const root = document.getElementById('root'); if (!root) return;
  const tr = s => s.replace(/职业中介/g, '\u0001').replace(/中介招聘平台/g, '推荐招聘平台').replace(/中介费用/g, '推荐费用').replace(/中介费/g, '推荐费').replace(/中介/g, '推荐人').replace(/\u0001/g, '职业中介');
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.nodeValue.indexOf('中介') > -1 && !(n.parentElement && n.parentElement.closest('.bub,textarea,input,script,style'))) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const hit = []; while (w.nextNode()) hit.push(w.currentNode);
  hit.forEach(n => { n.nodeValue = tr(n.nodeValue); });
  root.querySelectorAll('[placeholder],[aria-label]').forEach(e => { ['placeholder', 'aria-label'].forEach(k => { const v = e.getAttribute(k); if (v && v.indexOf('中介') > -1) e.setAttribute(k, tr(v)); }); });
}
{ const r0 = render; render = function () { const r = r0.apply(this, arguments); try { applyBrand(); } catch (e) { } return r; }; }
const brandCard = () => `<div class="card stack"><b>对外怎么称呼</b><div class="hint">“中介”是行业里最通用的叫法；也可以统一叫“推荐人”，整站文字一起换（聊天内容不改）。换名字不改变法律上的性质：收费介绍工作是否要许可证，看做的事，不看叫什么。</div><div class="opts">${[['中介', '叫“中介”'], ['推荐人', '叫“推荐人”']].map(([v, t]) => `<button type="button" class="op ${brandWord() === v ? 'on' : ''}" data-a="setBrand" data-arg="${v}">${t}</button>`).join('')}</div></div>`;
{ const od = opsDemo; opsDemo = function () { return od() + brandCard(); }; }
ACT.setBrand = async w => { await put('meta', 'brand', { word: w }); toast(w === '推荐人' ? '全站改叫“推荐人”' : '全站改叫“中介”'); };

/* ---------- 四、后台电脑版 · 全站搜索 · 权限一览 ---------- */
COLS.push('logs'); D.logs = {};
const opsLog = (kind, target, note) => add('logs', { at: T(), by: '运营', kind, target, note: note || '' });
const isPC = () => window.innerWidth >= 900;
const ntext = s => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '');
const msgText = m => m.text || (m.card ? [m.card.title, m.card.body].filter(Boolean).join(' ') : (m.img ? '[图片]' : ''));
function opsFind(q0) {
  const q = ntext(q0); if (!q) return null;
  const hit = (...xs) => xs.some(x => x != null && ntext(x).indexOf(q) > -1);
  const ppl = {};
  vals('people').forEach(p => { const k = p.phone; (ppl[k] = ppl[k] || { phone: k, names: new Set(), agents: new Set(), sigs: [] }); if (p.name && p.name !== '（已删除）') ppl[k].names.add(p.name); ppl[k].agents.add(p.agentId); });
  vals('signups').forEach(g => { const k = g.phone; (ppl[k] = ppl[k] || { phone: k, names: new Set(), agents: new Set(), sigs: [] }); if (g.name) ppl[k].names.add(g.name); ppl[k].agents.add(g.agentId); ppl[k].sigs.push(g); });
  return {
    ents: vals('ents').filter(e => hit(e.name, e.contact, e.phone, e.id)).sort(byNew),
    agents: vals('agents').filter(a => hit(a.name, a.phone, a.supPhone, a.licNo, a.owner, a.id)).sort(byNew),
    orders: vals('orders').filter(o => hit(o.title, o.area, o.entName, o.desc, o.id)).sort(byNew),
    people: Object.values(ppl).filter(x => hit(x.phone, [...x.names].join(' '))).sort((a, b) => Math.max(0, ...b.sigs.map(g => g.createdAt || 0)) - Math.max(0, ...a.sigs.map(g => g.createdAt || 0))),
    tickets: vals('tickets').filter(t => hit(t.reason, t.text, t.fromName, t.targetName, t.orderTitle, t.entName)).sort(byNew),
    msgs: vals('msgs').filter(m => m.kind !== 'sys' && hit(msgText(m), m.name)).sort(byNew)
  };
}
const srow = (kind, id, title, sub, right) => `<button class="li" data-a="opsOpen" data-arg="${esc(kind + '|' + id)}"><span class="t"><b>${title}</b><span>${sub}</span></span>${right || ''}${ic('chevR', 18)}</button>`;
function opsSearchBody(withInput) {
  const q = F('opsq', '').trim(), r = opsFind(q);
  const inp = withInput ? `<div class="opsq">${ic('search', 18)}<input class="in" id="f-opsq" data-f="opsq" data-r="1" placeholder="搜 企业 / 中介 / 订单 / 手机号 / 姓名 / 聊天内容" value="${esc(F('opsq', ''))}" autocomplete="off" enterkeyhint="search"></div>` : '';
  if (!r) return inp + `<div class="empty"><b>输入关键词开始搜索</b>企业名、中介名、许可证编号、订单岗位、求职者姓名或手机号后几位、聊天里的某句话，都能搜到。</div>`;
  const grp = (title, list, row, more) => list.length ? `${sech(title, list.length + ' 条')}<div class="grp">${list.slice(0, 8).map(row).join('')}</div>${list.length > 8 ? `<div class="hint">只显示前 8 条，再多输入几个字可以缩小范围</div>` : ''}` : '';
  const total = Object.values(r).reduce((n, l) => n + l.length, 0);
  const out = [
    grp('企业', r.ents, e => srow('ent', e.id, esc(e.name), `经办人 ${esc(e.contact || '')} ${esc(maskPhone(e.phone || ''))}`, VERIFY_CHIP(e) + (e.banned ? chip('已停用', 'b') : ''))),
    grp('中介', r.agents, a => srow('agent', a.id, esc(a.name), `${esc(a.licNo || '无编号')} ${esc(maskPhone(a.phone || ''))}`, CERT_CHIP(a) + (a.banned ? chip('已停用', 'b') : ''))),
    grp('订单', r.orders, o => srow('order', o.id, esc(o.title), `${esc(o.entName)} · ${esc(o.area)} · 招 ${o.qty} 人 · ${ago(o.createdAt)}`, ORDER_CHIP(o))),
    grp('求职者', r.people, x => srow('person', x.phone, esc([...x.names].join(' / ') || '没写名字'), `${esc(maskPhone(x.phone))} · 在 ${x.agents.size} 位中介名下 · 报名 ${x.sigs.length} 次`, '')),
    grp('举报与申诉', r.tickets, t => srow('ticket', t.id, esc(t.reason), `${esc(t.fromName)} · ${esc(t.orderTitle || '')} · ${ago(t.createdAt)}`, chip(t.status === 'open' ? '待处理' : '已处理', t.status === 'open' ? 'w' : 'g'))),
    grp('聊天记录', r.msgs, m => { const o = D.orders[m.oid] || {}; return srow('msg', m.id, esc(msgText(m).slice(0, 40)) + (m.recalled ? ' ' + chip('已撤回', 'w') : ''), `${esc(m.name || '')} · ${m.ch === 'pub' ? '订单群' : '私聊'} · ${esc(o.title || '')} · ${ago(m.createdAt)}`, ''); })
  ].join('');
  return inp + `<div class="hint" style="margin:0 2px">搜“${esc(q)}”，共 ${total} 条。手机号只显示遮挡后的；查看聊天、看完整号码会留记录。</div>` + (out || empty('没有找到', '换个关键词试试，手机号可以只输后 4 位'));
}
const opsSearch = () => opsSearchBody(!isPC());

/* 点搜索结果：企业 / 中介 / 求职者 / 聊天 / 举报 各一个详情 */
SHEETS.opsEnt = s => {
  const e = D.ents[s.id]; if (!e) return '<h2>找不到这家企业</h2>';
  const os = vals('orders').filter(o => o.entId === e.id).sort(byNew), st = entStats(e);
  return `<h2>${esc(e.name)}</h2><div class="chips">${VERIFY_CHIP(e)}${e.banned ? chip('已停用', 'b') : ''}</div>
  <div class="grp">${li('经办人', esc(e.contact || '') + ' ' + esc(maskPhone(e.phone || '')))}${li('订单数', os.length + ' 张')}${li('履约分', st.honor + ' 分')}${li('撤单 / 改价', st.cancel + ' 次 / ' + st.reprice + ' 次')}${li('累计到岗', st.done + ' 人')}</div>
  ${os.length ? sech('最近订单', os.length + ' 张') + `<div class="grp">${os.slice(0, 6).map(o => `<button class="li" data-a="opsOrder" data-arg="${esc(o.id)}"><span class="t"><b>${esc(o.title)}</b><span>${esc(o.area)} · 招 ${o.qty} 人 · ${ago(o.createdAt)}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>` : ''}
  ${btn(e.banned ? '恢复这家企业' : '停用这家企业', 'opsBan', 'ent|' + e.id, e.banned ? 'sec block' : 'bad block')}`;
};
SHEETS.opsAgent = s => {
  const a = D.agents[s.id]; if (!a) return '<h2>找不到这位中介</h2>';
  const sg = vals('signups').filter(g => g.agentId === a.id), cm = vals('claims').filter(c => c.agentId === a.id);
  const sent = sg.filter(g => ['recommended', 'arrived', 'noshow', 'declined'].includes(g.status) || g.recAt).length, arr = sg.filter(g => g.status === 'arrived').length, no = sg.filter(g => g.status === 'noshow').length;
  const mon = sg.filter(g => !g.spare && g.status !== 'withdrawn' && T() - g.createdAt < 30 * DAY).length;
  return `<h2>${esc(a.name)}</h2><div class="chips">${CERT_CHIP(a)}${a.banned ? chip('已停用', 'b') : ''}${a.vip ? chip('VIP', 'v') : ''}</div>
  <div class="grp">${li('编号', esc(a.licNo || '无'))}${li('联系电话', esc(maskPhone(a.phone || a.supPhone || '')))}${li('身份', esc(TIERS[tierOf(a)][0]))}${li('接过的单', cm.length + ' 张（进行中 ' + cm.filter(c => c.status === 'active').length + '）')}${li('报给企业', sent + ' 人')}${li('到岗 / 没来', arr + ' / ' + no)}${tierOf(a) === 'solo' ? li('本月推荐', mon + ' / ' + SOLO_LIMIT.month + ' 人') : ''}</div>
  ${btn(a.banned ? '恢复这位中介' : '停用这位中介', 'opsBan', 'agent|' + a.id, a.banned ? 'sec block' : 'bad block')}`;
};
SHEETS.opsPerson = s => {
  const phone = s.id, rows = vals('signups').filter(g => g.phone === phone).sort(byNew), ps = vals('people').filter(p => p.phone === phone);
  const names = [...new Set(ps.map(p => p.name).concat(rows.map(g => g.name)).filter(Boolean))], shown = !!F('rv', false);
  return `<h2>${esc(names.join(' / ') || '求职者')}</h2>
  <div class="grp">${li('手机号', shown ? `<b class="num">${esc(phone)}</b>` : esc(maskPhone(phone)))}${li('在哪些中介名下', esc(ps.map(p => (D.agents[p.agentId] || {}).name || '').filter(Boolean).join('、') || '没有'))}${li('本人同意', ps.some(p => p.consent || p.infoConsent) ? '有记录' : '没有记录')}${li('年龄 / 性别 / 证件', '运营看不到，只有他的中介自己看得到')}</div>
  ${!shown ? btn('显示完整号码（会留记录）', 'opsReveal', phone, 'sec block') : ''}
  ${rows.length ? sech('报名记录', rows.length + ' 条') + `<div class="grp">${rows.slice(0, 10).map(g => { const o = D.orders[g.orderId] || {}; return `<div class="li"><span class="t"><b>${esc(o.title || '')} ${chip((SIG_CHIP[g.status] || [g.status, ''])[0], (SIG_CHIP[g.status] || ['', ''])[1])}</b><span>${esc(o.entName || '')} · 中介 ${esc((D.agents[g.agentId] || {}).name || '')} · ${ago(g.createdAt)}</span></span></div>`; }).join('')}</div>` : empty('还没有报名')}`;
};
SHEETS.opsMsg = s => {
  const m = D.msgs[s.id]; if (!m) return '<h2>找不到这条消息</h2>';
  const o = D.orders[m.oid] || {}, ag = D.agents[m.aid] || {};
  return `<h2>${m.recalled ? '已撤回的消息' : '聊天记录'}</h2>${alertBox('运营只在举报、申诉需要核实时查看聊天，每次打开都会留记录。', 'i', 'lock')}
  <div class="grp">${li('订单', esc(o.title || '') + (o.entName ? ' · ' + esc(o.entName) : ''))}${li('在哪', m.ch === 'pub' ? '订单群（只有企业发言）' : '企业和 ' + esc(ag.name || '中介') + ' 的私聊')}${li('谁发的', esc(m.name || '') + (m.role === 'ent' ? '（企业）' : '（中介）'))}${li('时间', fmtDate(m.createdAt))}${m.recalled ? li('撤回时间', fmtDate(m.recalledAt)) : ''}</div>
  <div class="card" style="white-space:pre-wrap;word-break:break-all">${esc(msgText(m))}</div>${m.recalled ? '<div class="hint">对方看到的是“撤回了一条消息”，这里保留原文，用来核实举报。</div>' : ''}
  ${o.id ? btn('看这张订单', 'opsOrder', o.id, 'sec block') : ''}`;
};
SHEETS.opsTicket = s => {
  const t = D.tickets[s.id]; if (!t) return '<h2>找不到</h2>';
  return `<h2>${esc(t.reason)}</h2><div class="chips">${chip(t.type === 'report' ? '举报' : '重复报名申诉', t.type === 'report' ? 'b' : 'w')}${chip(t.status === 'open' ? '待处理' : '已处理', t.status === 'open' ? 'w' : 'g')}</div>
  <div class="grp">${li('提交人', esc(t.fromName))}${li('订单', esc(t.orderTitle || '') + (t.entName ? ' · ' + esc(t.entName) : ''))}${t.targetName ? li('被举报', esc(t.targetName)) : ''}${li('时间', fmtDate(t.createdAt))}</div>${t.text ? `<div class="card">${esc(t.text)}</div>` : ''}
  ${t.status === 'open' ? btn('记录处理结论', 'openResolve', t.id, 'block') : `<div class="hint">结论：${esc(t.resolution || '')}</div>`}`;
};
Object.assign(ACT, {
  opsOpen: a => {
    const [k, ...r] = String(a).split('|'), id = r.join('|');
    if (k === 'order') return openSheet('opsOrder', { id });
    if (k === 'msg') { opsLog('看聊天', id, ''); return openSheet('opsMsg', { id }); }
    openSheet({ ent: 'opsEnt', agent: 'opsAgent', person: 'opsPerson', ticket: 'opsTicket' }[k], { id });
  },
  opsReveal: async phone => { await opsLog('看完整手机号', maskPhone(phone), ''); ui.form.rv = true; render(); }
});

/* 权限一览 */
function opsPerm() {
  const Y = '<span style="color:var(--accent);font-weight:600">✓</span>', N = '<span style="color:var(--ink3)">✗</span>';
  const rows = [
    ['订单（岗位、工资、返费）', Y + ' 自己发的，可发可改', Y + ' 开放的订单只读；接了才看到完整条件', '只看到自己这位推荐人接的岗位，看不到返费', '全部只读，可下架'],
    ['订单群发言', Y + ' 只有企业能发言', N + ' 只读，看不到别的中介', N + ' 不在群里', '不参与'],
    ['别的中介的名额、人选、报名', N + ' 只看到汇总', N + ' 互相完全看不到', N, Y + ' 全部（核查用）'],
    ['报名名单', '只看报给自己的人', '只看自己的人', '只看自己的报名', '全部，手机号遮挡'],
    ['手机号', '默认看不到；中介开放后才看到，只限这一单，留记录', '自己人选的完整号码', '自己的', '遮挡；点“显示完整号码”才看，留记录'],
    ['年龄、性别、照片', '报给自己的人，按订单要求', '自己录入的', '自己的', N + ' 看不到'],
    ['身份证号、证件照', '到岗前申请，本人同意才给，查看留记录，到岗后清除', '自己录入的', '自己的，可随时撤回删除', N + ' 看不到'],
    ['私聊', '和接单的那家中介', '和对应的企业', N, '只在举报核查时看，留记录'],
    ['撤回的消息', '对方只看到“撤回了一条消息”', '对方只看到“撤回了一条消息”', N, Y + ' 保留原文，核查用'],
    ['返费、对账单', '自己订单的', '自己接的', N, '汇总'],
    ['企业信用档案', '自己的', 'VIP 可看', N, '全部']
  ];
  const logs = vals('logs').sort((a, b) => b.at - a.at).slice(0, 12);
  return `${alertBox('下表是“谁能看什么”的规则。测试站里，这些规则只做在页面上：所有人的数据放在同一个共享数据库里，页面不显示，但懂技术的人直接读数据库能读到。所以测试站请不要填真实的个人信息。', 'w', 'lock')}
  <div class="tw"><table style="min-width:${isPC() ? 0 : 760}px"><thead><tr><th>数据 / 操作</th><th>企业</th><th>中介</th><th>求职者</th><th>运营</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${r[0]}</b></td>${r.slice(1).map(c => `<td style="font-size:13px">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="card stack"><b>正式版怎么真正“看不到”</b>
  <div class="hint">① 每次读写都在服务器上验证“你是谁、这条记录是不是你的”：企业只能查自己的订单，中介只能查 agentId 是自己的报名，页面里藏起来不算数。<br>② 手机号、身份证在服务器上按角色处理后才返回：企业默认拿到的是中转号，身份证加密存放，不放在普通数据表里。<br>③ 谁、什么时候看了手机号、身份证、聊天，都写日志，运营自己也不例外。<br>④ 运营后台单独登录，要二次验证，管理员权限按岗位分开。<br>⑤ 这张表写成一份配置，服务器按它检查，而不是散在每个页面里。</div></div>
  ${sech('最近的敏感查看记录', '运营自己也留记录')}${logs.length ? `<div class="grp">${logs.map(l => `<div class="li"><span class="t"><b>${esc(l.kind)}</b><span>${esc(l.by)} · ${esc(l.target)} · ${ago(l.at)}</span></span></div>`).join('')}</div>` : empty('还没有记录', '在搜索里点“显示完整号码”或“聊天记录”后，这里会出现')}`;
}

/* 后台：电脑上左侧菜单 + 顶部搜索，手机上还是一行标签 */
const OPS_TABS = [['overview', '概览', 'chart'], ['search', '搜索', 'search'], ['ents', '企业核验', 'building'], ['agents', '中介认证', 'shield'], ['orders', '订单', 'list'], ['tickets', '举报与申诉', 'flag'], ['perm', '权限一览', 'lock'], ['demo', '演示控制', 'refresh']];
opsView = function () {
  const pc = isPC(), tab0 = ui.tab.ops || 'overview';
  const cnt = { ents: vals('ents').filter(e => e.verify === 'pending').length, agents: vals('agents').filter(a => a.cert === 'pending' || a.upReq).length, tickets: vals('tickets').filter(t => t.status === 'open').length };
  const q = F('opsq', '').trim(), tab = pc && q ? 'search' : tab0;
  const body = ({ overview: opsOverview, search: opsSearch, ents: opsEnts, agents: opsAgents, orders: opsOrders, tickets: opsTickets, perm: opsPerm, demo: opsDemo })[tab]() || '';
  if (!pc) return [`${hdr('平台运营', '审核、监督、演示控制。测试站不需要登录。', bellBtn())}<div class="ops-tabs">${OPS_TABS.map(([k, t]) => `<button class="fc ${tab === k ? 'on' : ''}" data-a="opsTab" data-arg="${k}">${t}${cnt[k] ? ` · ${cnt[k]}` : ''}</button>`).join('')}</div>${body}`, ''];
  const nav = OPS_TABS.filter(x => x[0] !== 'search').map(([k, t, i]) => `<button class="onv ${tab === k ? 'on' : ''}" data-a="opsTab" data-arg="${k}">${ic(i, 20)}<span>${t}</span>${cnt[k] ? `<span class="cn">${cnt[k]}</span>` : ''}</button>`).join('');
  const title = tab === 'search' ? '搜索结果' : (OPS_TABS.find(x => x[0] === tab) || ['', '后台'])[1];
  return [`<div class="opsw"><nav class="opsnav"><div class="sec-t" style="padding:0 12px 6px">运营后台</div>${nav}</nav>
  <section class="opsmain"><div class="opsbar"><div class="ttl" style="font-size:22px;font-weight:700;white-space:nowrap">${title}</div><div class="opsq">${ic('search', 18)}<input class="in" id="f-opsq" data-f="opsq" data-r="1" placeholder="搜 企业 / 中介 / 订单 / 手机号 / 姓名 / 聊天内容" value="${esc(F('opsq', ''))}" autocomplete="off" enterkeyhint="search"></div>${bellBtn()}</div>${body}</section></div>`, ''];
};
{ const ot = ACT.opsTab; ACT.opsTab = function (a) { ui.form = {}; ui.tab.ops = a; render(); }; }
{ let was = isPC(); window.addEventListener('resize', () => { const n = isPC(); if (n !== was) { was = n; render(); } }); }

/* ---------- 测试路线里补上第五版的新功能 ---------- */
EXTRA.push(
  ['撤回消息', '自己发的消息，2 分钟内长按（或点下面的“撤回”）可以撤回；对方只看到“撤回了一条消息”，运营可以查原文。'],
  ['超报人', '接单后，报名人数满了还能再报约 10%～20% 超报；有人没来或退出，超报自动顶上，并通知中介。'],
  ['报名资料清单', '企业发单时勾选要性别、年龄、证件照等；中介给人选补资料。身份证到岗前才给企业、要本人同意、到岗后清除。试试订单“商场保安”。'],
  ['后台电脑版', '用电脑打开，选“运营”：左侧菜单，顶部搜索框能搜企业、中介、订单、手机号、聊天内容；“权限一览”看谁能看什么。'],
  ['个人推荐人', '选「新来的小林」，到“我的”提交认证，选“个人推荐人”：只做身份证实名，有接单上限。运营“演示控制”里可以把全站的“中介”换成“推荐人”。'],
  ['求职者授权', '求职者端：报名要勾选同意；“我的报名”最下面可以撤回同意并删除资料。']
);

/* ---------- 五、聊天里的卡片：群里、私聊都不设限（但名片只发私聊） ---------- */
SHEETS.plus = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const isE = sess.role === 'ent', items = [];
  if (!s.aid && isE) {
    items.push(['alert', '要回复的通知', '改时间、急需人、问大家一句，每家中介各自回复', 'openGask', s.id]);
    items.push(['briefcase', '订单卡', '把你的一张订单发进群里，所有接了单的中介都看得到', 'openSendOrder', s.id + '|']);
  }
  if (s.aid && !isE) {
    items.push(['users', '人选名片', '从“我的人选”里选，发出就等于报给企业', 'openSendCards', s.id]);
    items.push(['briefcase', '订单卡', '把这家企业的一张订单发进私聊，方便说清楚在问哪一张', 'openSendOrder', s.id + '|' + s.aid]);
  }
  if (s.aid && isE) {
    items.push(['briefcase', '订单卡', '把一张订单发给这一家中介，别家看不到', 'openSendOrder', s.id + '|' + s.aid]);
    items.push(['users', '求职者线索', '你手上有人想交给这家中介跟进（要他本人同意）', 'openSendLead', s.id + '|' + s.aid]);
  }
  items.push(['image', '图片', '发一张照片，会自动压缩', 'pickImg', '']);
  return `<h2>发送</h2><div class="grp">${items.map(([i, t, sub, a, arg]) => `<button class="li" data-a="${a}" data-arg="${esc(arg)}"><span class="ci2">${ic(i, 22)}</span><span class="t"><b>${t}</b><span>${sub}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>${!s.aid && isE ? '<div class="hint">人选名片只能在私聊里发：群里所有中介都看得到，会泄露别家的人选。</div>' : ''}`;
};
SHEETS.sendOrder = s => {
  const o0 = D.orders[s.id]; if (!o0) return '';
  const isE = sess.role === 'ent';
  const L = vals('orders').filter(o => o.entId === o0.entId && o.status === 'open').sort(byNew);
  const to = esc(isE ? (D.agents[s.aid] || {}).name || '这家中介' : o0.entName || '企业');
  const hint = !s.aid ? '选一张订单发进群里，所有接了单的中介都看得到。' : isE ? `选一张订单，发给 ${to}。这条消息只有他看得到。` : `选 ${to} 的一张订单发进私聊，方便说清楚在问哪一张。别家中介看不到。`;
  return `<h2>发订单卡</h2><div class="hint">${hint}</div>
  ${L.length ? `<div class="grp">${L.map(o => `<button class="li" data-a="sendOrderGo" data-arg="${esc(o.id)}"><span class="t"><b>${esc(o.title)}${o.id === s.id ? ' ' + chip('当前订单') : ''}</b><span>${esc(o.area)} · 还缺 ${orderLeft(o)} 人 · ${esc(payTxt(o.pay))}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>` : empty('没有招聘中的订单')}`;
};
SHEETS.sendLead = s => {
  const ag = D.agents[s.aid] || {};
  return `<h2>转给中介一个求职者</h2><div class="hint">你手上有来问的人，想交给 ${esc(ag.name || '这家中介')} 跟进，可以在这里发过去。只有他看得到。</div>
  ${fld('姓名', 'ld_name', { ph: '求职者姓名', max: 10 })}${fld('手机号', 'ld_phone', { ph: '11 位手机号', im: 'tel', max: 11 })}${fld('想做什么（选填）', 'ld_note', { ph: '例如：想做保安，下周能上岗', max: 30 })}
  ${chk('ld_ok', '这个人同意把姓名和电话给这家中介', '请你先确认他同意；中介只用来联系他、推荐岗位，不会向他收费', false)}
  ${btn('发给中介', 'sendLeadGo', s.id + '|' + s.aid, 'block')}`;
};
function leadCardHTML(m) {
  const c = m.card || {}, ag = sess.role === 'agent', taken = !!m.taken;
  const foot = taken ? `<div class="hint" style="margin-top:8px">${ag ? '已放进你的人选。' : '中介已收下，会跟进。'}</div>`
    : ag ? `<div class="btns" style="margin-top:10px">${btn('收下，放进我的人选', 'leadTake', m.id, 'sm')}</div><div class="hint" style="margin-top:8px">收下只是放进你的人选；报给企业时，才算你先报的。</div>`
      : `<div class="hint" style="margin-top:8px">等中介收下。</div>`;
  return `<div class="mc"><div class="mh">${ic('users', 16)}<b>企业转来的求职者</b>${taken ? chip('已收下', 'g') : chip('待收下', 'w')}</div>
  <div class="cr"><span class="k">姓名</span><span class="v"><b>${esc(c.name)}</b></span></div>
  <div class="cr"><span class="k">手机号</span><span class="v">${ag ? telLink(c.phone) : esc(c.phone)}</span></div>
  ${c.note ? `<div class="cr"><span class="k">想做</span><span class="v">${esc(c.note)}</span></div>` : ''}
  <div class="hint" style="margin-top:6px">企业说：这个人同意把电话给你。</div>${foot}</div>`;
}
Object.assign(ACT, {
  openSendLead: a => { const [oid, aid] = String(a).split('|'); openSheet('sendLead', { id: oid, aid }); },
  sendLeadGo: async arg => {
    if (isBanned()) return toast(banMsg);
    const [oid, aid] = String(arg).split('|'), nm = F('ld_name', '').trim(), ph = F('ld_phone', '').replace(/\D/g, ''), note = F('ld_note', '').trim();
    if (!nm) return toast('请填姓名');
    if (!/^1[3-9]\d{9}$/.test(ph)) return toast('手机号要 11 位');
    if (!F('ld_ok', false)) return toast('请先确认这个人同意');
    if (!canPostDm(oid, aid)) return toast('现在不能发');
    await postMsg(oid, '', { t: 'lead', title: '求职者线索 · ' + nm, name: nm, phone: ph, note, consent: true }, aid);
    closeSheet(); ui.form = {}; ui.forceBottom = true; render(); toast('已发给中介');
  },
  leadTake: async id => {
    const m = D.msgs[id], a = A(); if (!m || !a || m.taken) return;
    const c = m.card || {}, o = D.orders[m.oid] || {};
    const r = await upsertPerson(a.id, c.name, c.phone, 'ent', { consent: true, consentVia: 'ent', src: '企业转来', want: c.note || '' });
    await patch('msgs', id, { taken: true, takenAt: T() });
    if (o.entId) notify('ent', o.entId, '中介收下了你转的人', `${a.name} 收下了 ${c.name}，会跟进。`, null, false, { oid: m.oid, chat: 'dm', aid: a.id });
    toast(r.isNew ? '已放进你的人选' : '这个人本来就在你的人选里');
  }
});
