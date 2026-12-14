
/* =====================================================================
   第六版新增（在第五版同一页里更新）
   一、位置 / 常用地址      二、通知单（先建好，点一下就发）
   三、名片点开 · 人选资料 · 发名片提速 · 企业转回名片
   四、超报 · 火爆          五、为你推荐 · 搜索（订单 / 中介）
   六、中介收款方式          七、到岗确认默认 · 订单有效期
   八、首页 / 我的 更人性化   九、订单群看板
   ===================================================================== */
IC.fire = 'M12 3c1.2 3.6 4.8 5.6 4.8 10.2a4.8 4.8 0 0 1-9.6 0c0-2.2.9-3.5 2-4.6.1 1.5.8 2.4 1.7 3C10.6 8.8 10.8 5.8 12 3z';

/* ---------- 小工具 ---------- */
const kwOf = t => KW.find(k => String(t || '').includes(k)) || String(t || '').slice(0, 2);
const bitsOf = inf => { inf = inf || {}; return [inf.gender, inf.age ? inf.age + ' 岁' : '', inf.height ? '身高 ' + inf.height : '', inf.weight ? '体重 ' + inf.weight : '', inf.edu, inf.city].filter(Boolean); };
const isExpired = o => !!(o && o.expireAt && T() >= o.expireAt);
const expChip = o => {
  if (!o || !o.expireAt || o.status !== 'open') return '';
  const r = o.expireAt - T();
  if (r <= 0) return ' ' + chip('已到期', 'b');
  return r < 3 * DAY ? ' ' + chip('还剩 ' + fmtLeft(r), 'w') : '';
};
const expRow = o => !o || !o.expireAt ? '' : li('招聘有效期', isExpired(o) ? '已到期，不再接受新接单' : '到 ' + fmtDate(o.expireAt) + '（还剩 ' + fmtLeft(o.expireAt - T()) + '）');
const hotN = o => sum(liveClaims(o.id).map(c => spareOf(c.id).length));
const hotChip = (o, ent) => { const n = o ? hotN(o) : 0; return n ? ' ' + chip(ic('fire', 12, 2.2) + ' 火爆' + (ent ? ' · 超报 ' + n + ' 人' : ''), 'w') : ''; };
function spareRow(o) { const n = hotN(o); return n ? li('火爆', `已有 ${n} 人超报排队，有人没来会自动补上。你看不到名单，也不用管。`) : ''; }
const ckChip = g => { const r = g.checkinAt + DAY - T(); return chip('求职者已打卡' + (r > 0 ? ' · ' + fmtLeft(r) + '后默认到岗' : ' · 即将默认到岗'), 'g'); };
const searchBox = (name, ph) => `<label class="srch">${ic('search', 18)}<input class="in" id="f-${name}" data-f="${name}" data-r="1" placeholder="${esc(ph)}" value="${esc(F(name, ''))}" autocomplete="off" enterkeyhint="search">${F(name, '') ? `<button type="button" class="x" data-a="setf" data-arg="${name}|" aria-label="清空">×</button>` : ''}</label>`;
const ckBtn = (key, on, inner, cls = '') => `<button type="button" class="pk ${on ? 'on' : ''} ${cls}" data-a="togf" data-arg="${key}|0" role="checkbox" aria-checked="${on}"><span class="ck">${on ? ic('check', 14, 3.2) : ''}</span>${inner}</button>`;
const copyText = async (txt, ok) => { try { await navigator.clipboard.writeText(txt); toast(ok || '已复制'); } catch (e) { toast('请长按选中复制：' + txt, 5000); } };

/* =====================================================================
   一、位置 / 常用地址（跟收货地址一样：新建、修改、删除；发送一点就发）
   ===================================================================== */
const ownerRef = () => sess.role === 'ent' ? ['ents', E()] : ['agents', A()];
const myAddrs = () => { const d = ownerRef()[1]; return (d && d.addrs) || []; };
const mapUrl = l => 'https://uri.amap.com/search?keyword=' + encodeURIComponent((l && (l.addr || l.name)) || '');
const locText = l => !l ? '' : (l.name && l.name !== l.addr ? l.name + '（' + l.addr + '）' : l.addr);
const mapLink = (l, label) => `<a class="maplk" href="${esc(mapUrl(l))}" target="_blank" rel="noopener" data-a="noop">${ic('pin', 14)}${label || '地图打开'}</a>`;
const locLine = o => o && o.loc && o.loc.addr ? `<div class="locl">${ic('pin', 14)}<span>${esc(locText(o.loc))}</span>${mapLink(o.loc, '地图')}</div>` : '';
const locRow = o => o && o.loc && o.loc.addr ? li('上班地址', `${esc(locText(o.loc))} ${mapLink(o.loc, '地图')}`) : '';
const locFromForm = pre => { const addr = F(pre + 'addr', '').trim().slice(0, 80); return addr ? { name: F(pre + 'name', '').trim().slice(0, 20), addr } : null; };
async function saveAddr(a) {
  const [col, d] = ownerRef(); if (!d) return null;
  const list = (d.addrs || []).slice();
  if (a.id) { const i = list.findIndex(x => x.id === a.id); if (i >= 0) list[i] = a; else list.push(a); }
  else { a.id = 'ad' + uid(); list.push(a); }
  const next = list.slice(-12);
  await patch(col, d.id, { addrs: next }); d.addrs = next; return a;
}
async function delAddr(id) { const [col, d] = ownerRef(); if (!d) return; const next = (d.addrs || []).filter(x => x.id !== id); await patch(col, d.id, { addrs: next }); d.addrs = next; }
async function rememberAddr(l) { if (!l || myAddrs().some(a => a.addr === l.addr)) return; await saveAddr({ name: l.name || l.addr.slice(0, 10), addr: l.addr }); }
/* 地址输入：点常用地址直接填入，也可以手动写 */
function addrField(pre, label) {
  const L = myAddrs(), cur = F(pre + 'addr', '');
  return `<div class="fld"><label>${label}</label>
  ${L.length ? `<div class="opts">${L.map(a => `<button type="button" class="op ${cur && cur === a.addr ? 'on' : ''}" data-a="pickAddr" data-arg="${pre}|${esc(a.id)}">${esc(a.name || a.addr.slice(0, 8))}</button>`).join('')}</div>` : ''}
  <input class="in" id="f-${pre}addr" data-f="${pre}addr" placeholder="省市区 + 路名门牌，例如：东莞市长安镇振安路 88 号" value="${esc(cur)}" autocomplete="off" maxlength="80">
  <input class="in" style="margin-top:8px" id="f-${pre}name" data-f="${pre}name" placeholder="起个名字（选填），例如：A 厂区东门" value="${esc(F(pre + 'name', ''))}" autocomplete="off" maxlength="20">
  <div class="hint">${L.length ? '点上面的名字可以直接用常用地址。' : '填过一次，下次点一下就能用。'}</div></div>`;
}
const locCardHTML = m => {
  const c = m.card || {};
  return `<div class="mc loc"><div class="mh">${ic('pin', 16)}<b>${esc(c.name || '位置')}</b></div><div class="lv">${esc(c.addr)}</div>
  <div class="btns" style="margin-top:8px"><a class="btn sm" href="${esc(mapUrl(c))}" target="_blank" rel="noopener" data-a="noop">${ic('pin', 16)}在地图打开</a><button class="btn sm sec" data-a="copyAddr" data-arg="${esc(m.id)}">复制地址</button></div></div>`;
};
SHEETS.sendLoc = s => {
  const L = myAddrs(), ctx = s.id + '|' + (s.aid || '');
  return `<h2>发位置</h2><div class="hint">点“发送”就发出去，对方点一下就能打开地图。地址存在你的常用地址里，想加几个加几个。</div>
  ${L.length ? `<div class="grp">${L.map(a => `<div class="li"><span class="t"><b>${esc(a.name || '地址')}</b><span>${esc(a.addr)}</span></span><button class="btn sm sec" data-a="addrEdit" data-arg="${esc(a.id + '|' + ctx)}">编辑</button><button class="btn sm" data-a="sendLocGo" data-arg="${esc(a.id + '|' + ctx)}">发送</button></div>`).join('')}</div>` : empty('还没有常用地址', '点下面“新建地址”，以后一点就能发')}
  ${btn(ic('plus', 18) + '新建地址', 'addrNew', ctx, 'sec block')}`;
};
SHEETS.addrEdit = s => {
  const ed = !!s.aidr, ctx = s.id + '|' + (s.aid || '');
  return `<h2>${ed ? '编辑地址' : '新建地址'}</h2>
  ${fld('地址', 'ad_addr', { ph: '省市区 + 路名门牌', max: 80 })}${fld('名字（选填）', 'ad_name', { ph: '例如：A 厂区东门、集合点', max: 20 })}
  ${btn('保存', 'addrSave', (s.aidr || '') + '|' + ctx, 'block')}
  ${!ed && s.id ? btn('保存并发送', 'addrSave', '|' + ctx + '|send', 'sec block') : ''}
  ${ed ? `<button class="lnk" style="color:var(--bad-ink)" data-a="addrDel" data-arg="${esc(s.aidr + '|' + ctx)}">删除这个地址</button>` : ''}`;
};
SHEETS.orderLoc = s => {
  const o = D.orders[s.id]; if (!o) return '';
  return `<h2>上班地址</h2><div class="hint">中介和求职者都能看到，点一下可以打开地图。</div>${addrField('ol_', '地址')}${btn('保存并通知群里', 'orderLocGo', s.id, 'block')}${o.loc ? `<button class="lnk" style="color:var(--bad-ink)" data-a="orderLocGo" data-arg="${esc(s.id + '|clear')}">清除地址</button>` : ''}`;
};
Object.assign(ACT, {
  pickAddr: a => { const [pre, id] = String(a).split('|'), x = myAddrs().find(y => y.id === id); if (!x) return; ui.form[pre + 'addr'] = x.addr; ui.form[pre + 'name'] = x.name || ''; render(); },
  openSendLoc: a => { const [oid, aid] = String(a).split('|'); openSheet('sendLoc', { id: oid, aid: aid || '' }); },
  addrNew: a => { const [oid, aid] = String(a).split('|'); openSheet('addrEdit', { id: oid, aid }); },
  addrEdit: a => {
    const [id, oid, aid] = String(a).split('|'), x = myAddrs().find(y => y.id === id); if (!x) return;
    openSheet('addrEdit', { id: oid, aid, aidr: id, form: { ad_addr: x.addr, ad_name: x.name || '' } });
  },
  addrSave: async a => {
    const [rid, oid, aid, send] = String(a).split('|'), addr = F('ad_addr', '').trim(), name = F('ad_name', '').trim();
    if (addr.length < 4) return toast('地址写详细一点');
    if (bannedHit(addr + name)) return toast('地址里有不能出现的词，请改一下');
    const x = await saveAddr({ id: rid || undefined, name: name || addr.slice(0, 10), addr });
    if (send === 'send' && x) return ACT.sendLocGo(x.id + '|' + oid + '|' + (aid || ''));
    openSheet(oid ? 'sendLoc' : 'addrBook', { id: oid, aid }); toast('已保存');
  },
  addrDel: async a => { const [id, oid, aid] = String(a).split('|'); await delAddr(id); openSheet(oid ? 'sendLoc' : 'addrBook', { id: oid, aid }); toast('已删除'); },
  sendLocGo: async a => {
    const [id, oid, aid] = String(a).split('|'), x = myAddrs().find(y => y.id === id); if (!x) return;
    if (aid ? !canPostDm(oid, aid) : !canPostPub(oid)) return toast('现在不能发');
    await postMsg(oid, '', { t: 'loc', title: '位置 · ' + (x.name || x.addr.slice(0, 10)), name: x.name || '', addr: x.addr }, aid || undefined);
    closeSheet(); ui.forceBottom = true; render(); toast('位置已发出');
  },
  copyAddr: id => { const m = D.msgs[id]; if (m && m.card) copyText(m.card.addr, '地址已复制'); },
  openOrderLoc: id => { const o = D.orders[id]; openSheet('orderLoc', { id, form: o && o.loc ? { ol_addr: o.loc.addr, ol_name: o.loc.name || '' } : {} }); },
  orderLocGo: async a => {
    const [id, clear] = String(a).split('|'), o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return;
    if (clear) { await patch('orders', id, { loc: null }); closeSheet(); return toast('已清除'); }
    const l = locFromForm('ol_'); if (!l) return toast('先填地址');
    if (bannedHit(l.addr + l.name)) return toast('地址里有不能出现的词，请改一下');
    await patch('orders', id, { loc: l }); await rememberAddr(l);
    await postMsg(id, '', { t: 'loc', title: '上班地址 · ' + (l.name || l.addr.slice(0, 10)), name: l.name || '上班地址', addr: l.addr });
    closeSheet(); ui.forceBottom = true; render(); toast('地址已更新，已发进群里');
  },
  copyPay: () => { const a = A(); const p = a && a.pay; if (p) copyText(p.acct, '账号已复制'); },
  copyPayOf: aid => { const p = (D.agents[aid] || {}).pay; if (p) copyText(p.acct, '账号已复制'); }
});

/* =====================================================================
   二、通知单（面试 / 入职 / 取消…）：先建好，点“发送”就发；想建几个建几个
   ===================================================================== */
const NT_TYPES = { interview: ['面试通知', 'i'], onboard: ['入职通知', 'g'], cancel: ['取消通知', 'b'], other: ['其他通知', ''] };
const NT_MODES = { off: ['线下面试', '到现场'], phone: ['电话面试', '我们打给你'], video: ['视频面试', '线上会议'] };
const NT_PRESET = [
  { id: 'nt1', type: 'interview', mode: 'off', def: true, title: '线下面试通知', when: '', addr: '', name: '', cname: '', cphone: '', bring: '身份证、本人手机', note: '请准时到场，路上注意安全。' },
  { id: 'nt4', type: 'interview', mode: 'phone', title: '电话面试通知', when: '', cname: '', cphone: '', note: '请保持手机畅通，接到陌生来电请接听。' },
  { id: 'nt5', type: 'interview', mode: 'video', title: '视频面试通知', when: '', plat: '腾讯会议', room: '', cname: '', cphone: '', note: '请提前 10 分钟进入会议，保持网络稳定、环境安静。' },
  { id: 'nt2', type: 'onboard', title: '入职通知', when: '', addr: '', name: '', cname: '', cphone: '', bring: '身份证、银行卡、一寸照片', note: '到厂后先找门卫登记。' },
  { id: 'nt3', type: 'cancel', title: '取消通知', when: '', addr: '', name: '', cname: '', cphone: '', bring: '', note: '这次名额取消了，抱歉打扰。后面有新岗位会第一时间通知你们。' }
];
const tplList = () => { const e = E(); return (e && e.tpls) || NT_PRESET; };
async function saveTpls(list) { const e = E(); if (!e) return; const next = list.slice(0, 20); await patch('ents', e.id, { tpls: next }); e.tpls = next; }
const ntModeOf = t => t.type === 'interview' ? (NT_MODES[t.mode || 'off'] || NT_MODES.off) : null;
const ntSummary = t => [t.when, t.mode === 'video' ? t.plat : (t.mode === 'phone' ? '' : (t.name || t.addr))].filter(Boolean).join(' · ') || (t.note || '').slice(0, 24) || '点“编辑”补充内容';
const noticeAcks = m => vals('replies').filter(r => r.mid === m.id && r.ans === 'ack');
const ackId = (mid, aid) => 'ack-' + mid + '-' + aid;
function noticeCardHTML(m) {
  const c = m.card || {}, t = NT_TYPES[c.ntype] || NT_TYPES.other, o = D.orders[m.oid] || {};
  const rows = (c.rows || []).map(r => `<div class="cr"><span class="k">${esc(r[0])}</span><span class="v">${esc(r[1])}</span></div>`).join('');
  const acks = noticeAcks(m);
  let foot = '';
  if (sess.role === 'ent') {
    const total = m.ch === 'dm' ? 1 : members(m.oid).length;
    foot = `<div class="nf"><span class="meta">已收到 <b>${acks.length}</b>/${total}${acks.length ? '：' + esc(acks.map(r => (D.agents[r.aid] || {}).name || '中介').join('、')) : ''}</span></div>`;
  } else if (sess.role === 'agent' && A()) {
    const me = A().id, mine = D.replies[ackId(m.id, me)];
    const n = vals('signups').filter(g => g.agentId === me && g.orderId === m.oid && ['signup', 'recommended'].includes(g.status) && !g.spare && g.remind).length;
    const fw = D.replies[ackId(m.id, me) + '-fw'];
    foot = `<div class="btns" style="margin-top:8px">${mine ? chip('已收到 ✓', 'g') : btn('收到', 'noticeAck', m.id, 'sm')}${n && !fw ? btn('通知我报的 ' + n + ' 人', 'noticeFwd', m.id, 'sec sm') : fw ? chip('已通知求职者', 'g') : ''}</div>`;
  }
  return `<div class="mc ntc"><div class="mh"><span class="chip ${t[1]}">${c.ntype === 'interview' && NT_MODES[c.mode] ? NT_MODES[c.mode][0] : t[0]}</span><b>${esc(c.title)}</b></div>${o.title ? `<div class="meta" style="margin-bottom:6px">${esc(o.title)}</div>` : ''}${rows}${c.addr ? `<div class="btns" style="margin-top:8px"><a class="btn sm sec" href="${esc(mapUrl(c))}" target="_blank" rel="noopener" data-a="noop">${ic('pin', 16)}地图打开</a></div>` : ''}${foot}</div>`;
}
SHEETS.notices = s => {
  const L = tplList(), ctx = s.id + '|' + (s.aid || '');
  return `<h2>通知单</h2><div class="hint">先建好，用的时候点“发送”就发出去。想建几个建几个，不要的删掉。${s.aid ? '只有这位中介看得到。' : '订单群里每家中介各自点“收到”，你能看到谁收到了。'}</div>
  ${L.length ? `<div class="grp">${L.map(t => `<div class="li"><span class="t"><b>${chip(NT_TYPES[t.type][0], NT_TYPES[t.type][1])} ${esc(t.title)}</b><span>${esc(ntSummary(t))}</span></span><button class="btn sm sec" data-a="ntEdit" data-arg="${esc(t.id + '|' + ctx)}">编辑</button>${s.id ? `<button class="btn sm" data-a="ntSend" data-arg="${esc(t.id + '|' + ctx)}">发送</button>` : ''}</div>`).join('')}</div>` : empty('还没有通知单', '点下面“新建通知单”')}
  ${btn(ic('plus', 18) + '新建通知单', 'ntNew', ctx, 'sec block')}`;
};
SHEETS.ntEdit = s => {
  const ed = !!s.tid, ctx = s.id + '|' + (s.aid || '');
  const ty = F('nt_type', 'interview');
  return `<h2>${ed ? '编辑通知单' : '新建通知单'}</h2>
  <div class="fld"><label>类型</label>${opts('nt_type', Object.entries(NT_TYPES).map(([k, v]) => [k, v[0]]), 'interview')}</div>
  ${fld('标题', 'nt_title', { ph: '例如：周五上午面试通知', max: 20 })}
  ${ty === 'cancel' ? '' : fld('时间', 'nt_when', { ph: '例如：周五 9:00 / 12 月 8 日上午', max: 30 })}
  ${ty === 'cancel' ? '' : addrField('nt_', '地点')}
  ${ty === 'cancel' ? '' : fld('联系人和电话（选填）', 'nt_contact', { ph: '例如：李经理 138xxxxxxxx', max: 30 })}
  ${ty === 'cancel' ? '' : fld('需要带什么（选填）', 'nt_bring', { ph: '例如：身份证、银行卡、一寸照片', max: 40 })}
  ${fld(ty === 'cancel' ? '说明' : '补充说明（选填）', 'nt_note', { area: true, rows: 3, max: 120, ph: ty === 'cancel' ? '例如：这次名额取消了，抱歉打扰' : '例如：请准时到场' })}
  ${btn('保存', 'ntSave', (s.tid || '') + '|' + ctx, 'block')}
  ${s.id ? btn('保存并发送', 'ntSave', (s.tid || '') + '|' + ctx + '|send', 'sec block') : ''}
  ${ed ? `<button class="lnk" style="color:var(--bad-ink)" data-a="ntDel" data-arg="${esc(s.tid + '|' + ctx)}">删除这个通知单</button>` : ''}`;
};
SHEETS.noticeView = s => {
  const m = D.msgs[s.id]; if (!m) return '<h2>这条通知不在了</h2>';
  const c = m.card || {}, acks = noticeAcks(m), total = m.ch === 'dm' ? [m.aid] : members(m.oid);
  return `<h2>${esc(c.title)}</h2><div class="grp">${(c.rows || []).map(r => li(esc(r[0]), esc(r[1]))).join('')}${c.addr ? li('地图', mapLink(c)) : ''}</div>
  ${sess.role === 'ent' ? `${sech('谁收到了', `${acks.length}/${total.length}`)}<div class="grp">${total.map(aid => { const a = D.agents[aid] || {}, r = D.replies[ackId(m.id, aid)]; return `<div class="li"><span class="t"><b>${esc(a.name || '中介')}</b><span>${r ? hm(r.at) + ' 点了收到' : '还没点收到'}</span></span>${r ? chip('已收到', 'g') : chip('未读', 'w')}</div>`; }).join('')}</div>` : ''}`;
};
const pinNotice = oid => vals('msgs').filter(m => m.oid === oid && m.ch === 'pub' && m.kind === 'card' && m.card && m.card.t === 'notice' && !m.card.must && !m.recalled).sort(byNew)[0] || null;
Object.assign(ACT, {
  openNotices: a => { const [oid, aid] = String(a).split('|'); openSheet('notices', { id: oid, aid: aid || '' }); },
  ntNew: a => { const [oid, aid] = String(a).split('|'); openSheet('ntEdit', { id: oid, aid, form: { nt_type: 'interview' } }); },
  ntEdit: a => {
    const [id, oid, aid] = String(a).split('|'), t = tplList().find(x => x.id === id); if (!t) return;
    openSheet('ntEdit', { id: oid, aid, tid: id, form: { nt_type: t.type, nt_title: t.title, nt_when: t.when || '', nt_addr: t.addr || '', nt_name: t.name || '', nt_contact: t.contact || '', nt_bring: t.bring || '', nt_note: t.note || '' } });
  },
  ntSave: async a => {
    const [tid, oid, aid, send] = String(a).split('|'), type = F('nt_type', 'interview'), title = F('nt_title', '').trim();
    if (!title) return toast('先写个标题');
    const t = { id: tid || 'nt' + uid(), type, title, when: F('nt_when', '').trim(), addr: F('nt_addr', '').trim(), name: F('nt_name', '').trim(), contact: F('nt_contact', '').trim(), bring: F('nt_bring', '').trim(), note: F('nt_note', '').trim() };
    if (bannedHit([t.title, t.when, t.addr, t.name, t.contact, t.bring, t.note].join(' '))) return toast('里面有不能出现的词（押金、报名费这类），请改一下');
    const L = tplList().slice(), i = L.findIndex(x => x.id === t.id); if (i >= 0) L[i] = t; else L.push(t);
    await saveTpls(L); if (t.addr) await rememberAddr({ name: t.name, addr: t.addr });
    if (send === 'send') return ACT.ntSend(t.id + '|' + oid + '|' + (aid || ''));
    openSheet('notices', { id: oid, aid }); toast('已保存');
  },
  ntDel: async a => { const [id, oid, aid] = String(a).split('|'); await saveTpls(tplList().filter(x => x.id !== id)); openSheet('notices', { id: oid, aid }); toast('已删除'); },
  ntSend: async a => {
    const [id, oid, aid] = String(a).split('|'), t = tplList().find(x => x.id === id); if (!t) return;
    if (aid ? !canPostDm(oid, aid) : !canPostPub(oid)) return toast('现在不能发');
    const rows = [['时间', t.when], ['地点', t.name && t.name !== t.addr ? t.name + '（' + t.addr + '）' : t.addr], ['联系', t.contact], ['带什么', t.bring], ['说明', t.note]].filter(r => r[1]);
    const card = { t: 'notice', title: t.title, ntype: t.type, tid: t.id, rows }; if (t.addr) { card.addr = t.addr; card.name = t.name || ''; }
    await postMsg(oid, '', card, aid || undefined);
    closeSheet(); ui.forceBottom = true; render(); toast(aid ? '通知单已发出' : '通知单已发进群里');
  },
  noticeAck: async id => {
    const m = D.msgs[id], a = A(); if (!m || !a) return;
    await put('replies', ackId(id, a.id), { mid: id, oid: m.oid, aid: a.id, ans: 'ack', at: T() });
    const o = D.orders[m.oid];
    if (o) notify('ent', o.entId, `${a.name} 收到了通知`, `「${o.title}」${(m.card || {}).title}：${a.name} 点了“收到”。`, null, false, { oid: m.oid, chat: m.ch === 'dm' ? 'dm' : 'pub', aid: m.ch === 'dm' ? a.id : undefined });
    toast('已回复收到');
  },
  noticeFwd: async id => {
    const m = D.msgs[id], a = A(); if (!m || !a) return;
    const c = m.card || {}, o = D.orders[m.oid] || {};
    const gs = vals('signups').filter(g => g.agentId === a.id && g.orderId === m.oid && ['signup', 'recommended'].includes(g.status) && !g.spare && g.remind);
    gs.forEach(g => notify('worker', g.phone, `${o.entName || ''}：${c.title}`, (c.rows || []).map(r => r[0] + '：' + r[1]).join('；').slice(0, 120)));
    await put('replies', ackId(id, a.id) + '-fw', { mid: id, aid: a.id, ans: 'fw', at: T() });
    toast(`已通知 ${gs.length} 位求职者（模拟订阅消息）`);
  },
  openNoticeView: id => openSheet('noticeView', { id })
});

/* =====================================================================
   三、名片点开 · 人选资料更详细 · 发名片提速 · 企业转回名片
   ===================================================================== */
/* 聊天里的人选名片：每个人整行可点，点开看详情 */
function personCardHTML(m) {
  const c = m.card || {}, isE = sess.role === 'ent', back = !!c.back;
  const rows = (c.snap || []).map(p => {
    const g = D.signups[p.sid], st = g ? (SIG_CHIP[g.status] || [g.status, '']) : ['', ''];
    const inf = g ? (isE ? g.info : infoNow(g)) || {} : {}, bits = bitsOf(inf);
    const acts = isE && !back && g && g.status === 'recommended' ? `<div class="btns">${btn('不合适', 'arrive', g.id + '|declined', 'sec sm')}${btn('问一下', 'askAbout', p.name, 'sec sm')}${g.accepted ? '' : btn('收下', 'cardAccept', g.id, 'sm')}</div>` : '';
    return `<button class="pcd tap" data-a="openPcard" data-arg="${esc(p.sid)}">${avatar(p.name)}<span class="sp"><b>${esc(p.name)}</b> ${g ? chip(st[0], st[1]) : ''}${g && g.accepted ? chip('企业已收下', 'g') : ''}${bits.length ? `<span class="meta">${esc(bits.join(' · '))}</span>` : p.want ? `<span class="meta">想做：${esc(p.want)}</span>` : ''}</span>${ic('chevR', 16)}</button>${acts}`;
  }).join('<div style="height:8px"></div>');
  const hint = back ? (isE ? '你把这几个人转回给中介了，方便说清楚在聊谁。' : '企业把这几个人的名片转回给你，想跟你聊聊。点开可以看详情。') : isE ? '发名片就是中介把人报给你，到岗后请在订单里确认。点人可以看详情。' : '已报给企业，时间已留痕。点人可以看详情。';
  return `<div class="mc"><div class="mh">${ic('users', 16)}<b>${esc(c.title)}</b></div>${c.note ? `<div class="bub2">${esc(c.note)}</div>` : ''}${rows}<div class="hint" style="margin-top:8px">${hint}</div></div>`;
}
SHEETS.pcard = s => {
  const g = D.signups[s.id]; if (!g) return '<h2>这个人的记录不在了</h2>';
  const isE = sess.role === 'ent', o = D.orders[g.orderId] || {}, ag = D.agents[g.agentId] || {};
  const inf = (isE ? g.info : infoNow(g)) || {}, st = SIG_CHIP[g.status] || [g.status, ''];
  const pr = D.people[pplId(g.agentId, g.phone)] || {};
  const th = [inf.photo ? mediaImg(inf.photo) : ''].concat(Object.values(inf.certs || {}).map(id => mediaImg(id))).join('');
  const miss = isE ? missNeed(o, inf) : [], mm = isE ? mismatchOf(o, inf) : [];
  const acts = isE ? (g.status === 'recommended' ? `<div class="btns">${btn('不合适', 'pcAct', g.id + '|declined', 'sec')}${g.accepted ? '' : btn('收下', 'pcAct', g.id + '|accept')}</div>` : '') + `<div class="btns">${btn('联系他', 'pcAct', g.id + '|contact', 'sec')}${btn('问一下', 'pcAct', g.id + '|ask', 'sec')}</div>`
    : `<div class="btns">${btn('编辑资料', 'pcAct', g.id + '|edit', 'sec')}</div>`;
  return `<div class="rowx" style="gap:10px;margin-bottom:6px">${avatar(g.name)}<div class="sp"><b style="font-size:18px">${esc(g.name)}</b><div class="chips" style="margin-top:4px">${chip(st[0], st[1])}${g.accepted ? chip('企业已收下', 'g') : ''}${g.confirm === 'yes' ? chip('本人已确认会到', 'g') : ''}${g.checkinAt ? chip('已打卡到场', 'g') : ''}</div></div></div>
  <div class="grp">${li('订单', esc(o.title || ''))}${isE ? li('中介', esc(ag.name || '')) : ''}${li('性别', esc(inf.gender || '—'))}${li('年龄', inf.age ? inf.age + ' 岁' : '—')}${li('身高 / 体重', (inf.height ? inf.height + ' cm' : '—') + ' / ' + (inf.weight ? inf.weight + ' kg' : '—'))}${li('学历', esc(inf.edu || '—'))}${li('现居地', esc(inf.city || '—'))}${pr.want || g.want ? li('想做', esc(pr.want || g.want)) : ''}${inf.exp ? li('工作经历', esc(inf.exp)) : ''}</div>
  ${th ? `<div class="phs">${th}</div>` : ''}${miss.length ? `<div>${chip('缺：' + esc(miss.join('、')), 'w')}</div>` : ''}${mm.length ? `<div>${chip('可能不符：' + esc(mm.join('；')), 'b')}</div>` : ''}
  <div class="hint">${isE ? (phoneShown(g) ? '中介已开放号码，点“联系他”。' : '号码默认不直接给你，点“联系他”可以请中介联系。身份证资料到岗前再申请。') : '这是企业看到的内容。资料不全可以点“编辑资料”补上。'}</div>${acts}`;
};
Object.assign(ACT, {
  openPcard: sid => openSheet('pcard', { id: sid }),
  pcAct: async a => {
    const [id, act] = String(a).split('|'), g = D.signups[id]; if (!g) return;
    if (act === 'edit') { const pid = pplId(g.agentId, g.phone); return D.people[pid] ? openSheet('pplInfo', { id: pid }) : toast('人选里没有这个人'); }
    if (act === 'contact') return ACT.openContact(id);
    if (act === 'ask') { closeSheet(); return ACT.askAbout(g.name); }
    if (act === 'accept') { await ACT.cardAccept(id); return closeSheet(); }
    if (act === 'declined') { closeSheet(); return ACT.arrive(id + '|declined'); }
  }
});

/* 发名片：圆圈勾选 ✅，能当场加人，一点就进来；聊天框上方还有“＋发名片”快捷按钮 */
SHEETS.sendCards = s => {
  const a = A(), o = D.orders[s.id]; if (!a || !o) return '';
  const c = myClaims(a).find(x => x.orderId === s.id && x.status === 'active');
  if (!c) return `<h2>发人选名片</h2>${alertBox('先接单，才能把人选发给企业。发名片就等于“报给企业”。', '', 'lock')}`;
  const left = Math.max(0, c.qty - countFilled(c.id));
  const elsewhere = p => !sigOfPerson(c, p) && vals('signups').some(g => g.agentId === a.id && g.entId === c.entId && g.phone === p.phone && LIVE.includes(g.status));
  const list = myPeople(a).filter(p => !elsewhere(p));
  const okRow = p => { const g = sigOfPerson(c, p); return p.name && String(p.name).trim() && !(g && (g.status === 'arrived' || g.spare)); };
  const sel = list.filter(p => F('cd_' + p.id, false) && okRow(p));
  const need = sel.filter(p => !sigOfPerson(c, p)).length;
  const row = p => {
    const nm = p.name && String(p.name).trim(), g = sigOfPerson(c, p), on = F('cd_' + p.id, false);
    const bits = bitsOf(infoSnap(p) || {});
    const st = !g ? '' : g.status === 'signup' ? '已报名，还没报给企业' : g.status === 'recommended' ? '已报给企业，可再发一次' : '已到岗';
    const sub = [esc(p.phone), st || (p.want ? '想做：' + esc(p.want) : ''), bits.length ? esc(bits.slice(0, 3).join(' ')) : ''].filter(Boolean).join(' · ');
    if (!nm) return `<button class="li lk" data-a="openPplOne" data-arg="${esc(p.id)}"><span class="t"><b>${esc(pname(p))}</b><span>${esc(p.phone)} · 先补名字 ›</span></span></button>`;
    if (g && g.status === 'arrived') return `<div class="li"><span class="t"><b>${esc(pname(p))}</b><span>${sub}</span></span>${chip('已到岗', 'g')}</div>`;
    if (g && g.spare) return `<div class="li"><span class="t"><b>${esc(pname(p))}</b><span>${esc(p.phone)} · 超报，有空位自动顶上</span></span>${chip('超报', 'w')}</div>`;
    return ckBtn('cd_' + p.id, on, `<span class="t"><b>${esc(pname(p))}</b><span>${sub}</span></span>`, 'li');
  };
  const pickable = list.filter(okRow), allOn = pickable.length && pickable.every(p => F('cd_' + p.id, false));
  return `<h2>发人选名片</h2><div class="hint">点圆圈选人，选好点下面的绿色按钮。发出就是把人报给企业，时间会留痕。新报的人还能报 ${left} 个。</div>
  ${addRowHTML('cdAdd', s.id)}
  ${pickable.length > 1 ? `<div class="rowx" style="justify-content:space-between;margin:4px 2px 6px"><span class="meta">已选 ${sel.length} 人</span><button class="lnk" data-a="cdAll" data-arg="${esc(s.id)}">${allOn ? '全不选' : '全选'}</button></div>` : ''}
  ${list.length ? `<div class="grp">${list.map(row).join('')}</div>` : empty('还没有人选', '在上面写名字和手机号，点“新增”就加进来')}
  ${btn(sel.length ? '发出 ' + sel.length + ' 张名片' : '先选要发的人', 'sendCardsGo', s.id, 'block', !sel.length || need > left ? 'disabled' : '')}${need > left ? `<div class="hint" style="margin-top:6px">新报的人超过了剩余名额（${left}），少选几个。</div>` : ''}`;
};
Object.assign(ACT, {
  cdAdd: async oid => {
    const a = A(); if (!a) return; const ph = F('qa_ph', '').trim(), nm = F('qa_nm', '').trim();
    if (!nm) return toast('先写名字');
    if (!isPhone(ph)) return toast('手机号要 11 位');
    if (bannedHit(nm)) return toast('名字里有不能出现的词');
    const r = await upsertPerson(a.id, nm, ph, 'manual');
    ui.form['cd_' + r.id] = true; ui.form.qa_ph = ''; ui.form.qa_nm = ''; render(); toast(r.isNew ? '已新增，并选中' : '这个人已经在人选里，已选中');
  },
  cdAll: oid => {
    const a = A(), c = a && myClaims(a).find(x => x.orderId === oid && x.status === 'active'); if (!c) return;
    const ps = myPeople(a).filter(p => p.name && String(p.name).trim() && !(sigOfPerson(c, p) && (sigOfPerson(c, p).status === 'arrived' || sigOfPerson(c, p).spare)) && !(!sigOfPerson(c, p) && vals('signups').some(g => g.agentId === a.id && g.entId === c.entId && g.phone === p.phone && LIVE.includes(g.status))));
    const on = !ps.every(p => F('cd_' + p.id, false)); ps.forEach(p => { ui.form['cd_' + p.id] = on; }); render();
  }
});

/* 企业转回名片：把中介报给你的人，转回这个私聊，说清楚在聊谁 */
SHEETS.backCards = s => {
  const o = D.orders[s.id], ag = D.agents[s.aid]; if (!o || !ag) return '';
  const gs = vals('signups').filter(g => g.orderId === s.id && g.agentId === s.aid && ['recommended', 'arrived', 'declined', 'noshow'].includes(g.status)).sort(byNew);
  const sel = gs.filter(g => F('bk_' + g.id, false));
  const Q = ['这个人年龄不太合适', '请再确认他能不能到岗', '这个人可以，请安排', '这个人不合适，再发几个'];
  return `<h2>转回名片</h2><div class="hint">把 ${esc(ag.name)} 报给你的人，转回这个私聊，再加一句话，他一看就知道你在说谁。</div>
  ${gs.length ? `<div class="grp">${gs.map(g => ckBtn('bk_' + g.id, !!F('bk_' + g.id, false), `<span class="t"><b>${esc(g.name)}</b><span>${esc((SIG_CHIP[g.status] || [''])[0])} · ${esc(bitsOf(g.info).join(' ')) || maskPhone(g.phone)}</span></span>`, 'li')).join('')}</div>` : empty('他还没给你报过人', '他发来名片后，这里就能选')}
  ${gs.length ? `<div class="opts" style="margin-top:8px">${Q.map(q => `<button type="button" class="op ${F('bk_note', '') === q ? 'on' : ''}" data-a="setf" data-arg="bk_note|${esc(q)}">${esc(q)}</button>`).join('')}</div>${fld('想说的话（选填）', 'bk_note', { max: 60, ph: '点上面的，或自己写' })}` : ''}
  ${btn(sel.length ? '转回 ' + sel.length + ' 张名片' : '先选人', 'backGo', s.id + '|' + s.aid, 'block', sel.length ? '' : 'disabled')}`;
};
Object.assign(ACT, {
  openBackCards: a => { const [oid, aid] = String(a).split('|'); openSheet('backCards', { id: oid, aid }); },
  backGo: async a => {
    const [oid, aid] = String(a).split('|'); if (!canPostDm(oid, aid)) return toast('现在不能发');
    const sel = vals('signups').filter(g => g.orderId === oid && g.agentId === aid && F('bk_' + g.id, false));
    if (!sel.length) return toast('先选人');
    const note = F('bk_note', '').trim().slice(0, 60);
    if (note && bannedHit(note)) return toast('里面有不能出现的词');
    await postMsg(oid, '', { t: 'person', back: true, title: '企业转回的名片 · ' + sel.length + ' 人', note, snap: sel.map(g => ({ sid: g.id, name: g.name, want: g.want || '' })) }, aid);
    closeSheet(); ui.forceBottom = true; render(); toast('名片已转回给中介');
  }
});

/* + 菜单、聊天框上方的快捷按钮 */
SHEETS.plus = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const isE = sess.role === 'ent', ctx = s.id + '|' + (s.aid || ''), it = [];
  const row = (i, t, sub, a, arg) => `<button class="li" data-a="${a}" data-arg="${esc(arg)}"><span class="oi sm">${ic(i, 20)}</span><span class="t"><b>${t}</b><span>${sub}</span></span>${ic('chevR', 18)}</button>`;
  if (!s.aid && isE) it.push(row('alert', '要回复的通知', '改价、改到岗时间、急需人：中介各自点回复', 'openGask', s.id));
  if (s.aid && !isE) it.push(row('users', '报给企业', '从“我的人选”里选人，一点就报，名片也会发到这里', 'openSendCards', s.id));
  if (isE) it.push(row('briefcase', '订单卡', s.aid ? '发一张订单给这位中介' : '把另一张订单发进群里', 'openSendOrder', ctx));
  if (isE) it.push(row('file', '通知单', '面试、入职、取消……先建好，点一下就发', 'openNotices', ctx));
  if (s.aid && isE) it.push(row('users', '转回名片', '把他报给你的人转回来，说清楚在聊谁', 'openBackCards', ctx));
  if (s.aid && !isE) it.push(row('briefcase', '订单卡', '把你接的订单发给企业', 'openSendOrder', ctx));
  it.push(row('pin', '位置', '发一个地址，对方点一下打开地图', 'openSendLoc', ctx));
  it.push(row('image', '图片', '拍照或从相册选', 'chatPic', ''));
  if (s.aid && isE) it.push(row('user', '转一个我手上的求职者', '企业自己有人选，想交给这位中介跟进（不是上面的转回）', 'openSendLead', ctx));
  return `<h2>发送</h2><div class="grp">${it.join('')}</div>${!s.aid && isE ? '<div class="hint">人选名片只能在私聊里发。群里所有中介都看得到，名片会暴露别家的人。</div>' : ''}`;
};
const quickActs = (oid, aid) => {
  const L = [];
  if (sess.role === 'agent') { L.push(['openSendCards', oid, '＋ 报给企业']); L.push(['openSendLoc', oid + '|' + aid, '位置']); }
  else if (aid) { L.push(['openNotices', oid + '|' + aid, '通知单']); L.push(['openBackCards', oid + '|' + aid, '转回名片']); L.push(['openSendLoc', oid + '|' + aid, '位置']); }
  else { L.push(['openNotices', oid + '|', '通知单']); L.push(['openSendLoc', oid + '|', '位置']); L.push(['openSendOrder', oid + '|', '订单卡']); }
  return L.map(([a, arg, t]) => `<button class="qc act" data-a="${a}" data-arg="${esc(arg)}">${t}</button>`).join('');
};
(function () {
  const d0 = dmComposer, c0 = chatComposer;
  dmComposer = function (oid, aid) { const h = d0(oid, aid); return canPostDm(oid, aid) ? h.replace('<div class="qr">', '<div class="qr">' + quickActs(oid, aid)) : h; };
  chatComposer = function (oid) { const h = c0(oid); return sess.role === 'ent' && canPostPub(oid) ? h.replace('<div class="qr">', '<div class="qr">' + quickActs(oid, '')) : h; };
})();

/* ---------- 人选资料更详细（中介编辑、求职者自己也能填） ---------- */
const EDU = ['初中及以下', '高中/中专', '大专', '本科及以上'];
function infoSection(p) {
  const inf = infoSnap(p) || {}, bits = bitsOf(inf), cn = Object.keys(inf.certs || {});
  const n = (inf.photo ? 1 : 0) + cn.length;
  return `<div class="grp">${li('基本资料', bits.length ? esc(bits.join(' · ')) : '<span class="meta">还没填</span>')}${inf.exp ? li('工作经历', esc(inf.exp)) : ''}${li('照片 / 证件', n ? esc([inf.photo ? '本人近照' : ''].concat(cn).filter(Boolean).join('、')) : '<span class="meta">还没有</span>')}${li('身份证', p.idno || (p.idImgs && p.idImgs.length) ? '已存（只在企业要、本人同意时才给）' : '<span class="meta">没存</span>')}${li('本人同意', esc(consentLine(p)))}</div>
  <button class="btn sec block" data-a="openPplInfo" data-arg="${esc(p.id)}">${ic('user', 18)}补充 / 修改资料</button>`;
}
const moreInfoFields = p => `<div class="two">${fld('体重（kg）', 'pi_w', { type: 'number', im: 'numeric', def: p.weight || '', ph: 'kg' })}${fld('现居地', 'pi_city', { def: p.city || '', ph: '例如：东莞', max: 12 })}</div>
  <div class="fld"><label>学历</label>${opts('pi_edu', EDU.map(x => [x, x]), p.edu || '')}</div>
  ${fld('工作经历（选填）', 'pi_exp', { area: true, rows: 2, def: p.exp || '', ph: '例如：电子厂 2 年、做过叉车', max: 120 })}`;
(function () {
  const s0 = SHEETS.pplInfo;
  SHEETS.pplInfo = s => {
    let h = s0(s); const p = D.people[s.id]; if (!p) return h;
    h = h.replace('<div class="fld"><label>性别</label>', fld('名字', 'pi_name', { def: p.name || '', ph: '本人姓名', max: 10 }) + fld('想做什么（选填）', 'pi_want', { def: p.want || '', ph: '例如：电子厂普工、保安', max: 30 }) + '<div class="fld"><label>性别</label>');
    return h.replace('<!--photos-->', moreInfoFields(p));
  };
  const sv0 = ACT.pplInfoSave;
  ACT.pplInfoSave = async function (id) {
    const p = D.people[id]; if (!p) return;
    const w = F('pi_w', p.weight || '');
    if (w !== '' && !(+w >= 30 && +w <= 200)) return toast('体重请填 30～200 公斤');
    const exp = F('pi_exp', p.exp || '').trim(), city = F('pi_city', p.city || '').trim(), want = F('pi_want', p.want || '').trim(), nm = F('pi_name', p.name || '').trim();
    if (bannedHit([exp, city, want, nm].join(' '))) return toast('里面有不能出现的词，请改一下');
    const upd = { weight: w === '' ? null : +w, edu: F('pi_edu', p.edu || '') || null, city: city || null, exp: exp || null, want };
    if (nm) upd.name = nm;
    await patch('people', id, upd); D.people[id] = Object.assign({}, p, upd);
    return sv0.apply(this, arguments);
  };
})();

/* 求职者端：我的资料（自己填，中介和企业少问几遍） */
SHEETS.wProfile = s => {
  const w = sess.worker || {}, pid = pplId(sess.wAgent, w.phone), p = D.people[pid] || {};
  return `<h2>我的资料</h2><div class="hint">填得越全，中介越好帮你找岗位。只有你的中介能看到；报给企业时，企业要什么才给什么。</div>
  <div class="fld"><label>性别</label>${opts('wp_g', [['男', '男'], ['女', '女']], p.gender || '')}</div>
  <div class="two">${fld('年龄', 'wp_age', { type: 'number', im: 'numeric', def: p.age || '', ph: '岁' })}${fld('身高（cm）', 'wp_h', { type: 'number', im: 'numeric', def: p.height || '', ph: 'cm' })}</div>
  <div class="two">${fld('体重（kg）', 'wp_w', { type: 'number', im: 'numeric', def: p.weight || '', ph: 'kg' })}${fld('现居地', 'wp_city', { def: p.city || '', ph: '例如：东莞', max: 12 })}</div>
  <div class="fld"><label>学历</label>${opts('wp_edu', EDU.map(x => [x, x]), p.edu || '')}</div>
  ${fld('想做什么', 'wp_want', { def: p.want || '', ph: '例如：电子厂普工、保安', max: 30 })}
  ${fld('工作经历（选填）', 'wp_exp', { area: true, rows: 2, def: p.exp || '', ph: '例如：电子厂 2 年', max: 120 })}
  ${btn('保存', 'wProfileGo', null, 'block')}`;
};
Object.assign(ACT, {
  openWProfile: () => openSheet('wProfile'),
  wProfileGo: async () => {
    const w = sess.worker; if (!w || !sess.wAgent) return;
    const pid = pplId(sess.wAgent, w.phone), p = D.people[pid] || {};
    const age = F('wp_age', p.age || ''), h = F('wp_h', p.height || ''), wt = F('wp_w', p.weight || '');
    if (age !== '' && !(+age >= 14 && +age <= 80)) return toast('年龄请填 14～80');
    if (h !== '' && !(+h >= 100 && +h <= 230)) return toast('身高请填 100～230');
    if (wt !== '' && !(+wt >= 30 && +wt <= 200)) return toast('体重请填 30～200 公斤');
    const txt = [F('wp_city', ''), F('wp_want', ''), F('wp_exp', '')].join(' ');
    if (bannedHit(txt)) return toast('里面有不能出现的词，请改一下');
    const upd = { gender: F('wp_g', p.gender || '') || null, age: age === '' ? null : +age, height: h === '' ? null : +h, weight: wt === '' ? null : +wt, edu: F('wp_edu', p.edu || '') || null, city: F('wp_city', p.city || '').trim() || null, want: F('wp_want', p.want || '').trim(), exp: F('wp_exp', p.exp || '').trim() || null, infoAt: T() };
    if (D.people[pid]) await patch('people', pid, upd); else await upsertPerson(sess.wAgent, w.name, w.phone, 'worker', Object.assign({ consent: true, consentAt: T(), consentVia: 'worker' }, upd));
    D.people[pid] = Object.assign({}, D.people[pid] || {}, upd);
    await refreshInfo(pid, upd); closeSheet(); toast('已保存，中介能看到了');
  }
});
(function () {
  const wm0 = workerMine;
  workerMine = function () {
    const h = wm0(); const w = sess.worker || {}, p = D.people[pplId(sess.wAgent, w.phone)] || {};
    const bits = bitsOf(infoSnap(p) || {});
    const card = `<button class="card rowx wp" data-a="openWProfile"><span class="oi sm">${ic('user', 20)}</span><span class="sp"><b>我的资料</b><span class="meta">${bits.length ? esc(bits.join(' · ')) : '还没填：性别、年龄、身高、学历…填一次，中介和企业都能用'}</span></span>${ic('chevR', 18)}</button>`;
    return h.replace('<div class="stack">', card + '<div class="stack">');
  };
})();

/* 求职者到场打卡：企业 24 小时没处理，默认到岗 */
const checkinBox = g => {
  if (g.status !== 'recommended') return '';
  if (g.checkinAt) return `<div class="alert g">${ic('check', 18)}<div>你已打卡到场（${fmtDate(g.checkinAt)}）。企业确认后算到岗；企业 24 小时内没处理，系统默认你已到岗。</div></div>`;
  return `<div class="alert i">${ic('pin', 18)}<div><b>到了现场？点一下打卡</b><div class="btns" style="margin-top:8px">${btn('我到场了，打卡', 'wCheckin', g.id, 'sm')}</div><div class="hint">打卡后企业更好确认；企业 24 小时没处理，默认你已到岗，不用担心没人认账。</div></div></div>`;
};
const wConfirmBox = g => wConfirmBox0(g) + checkinBox(g);
Object.assign(ACT, {
  wCheckin: async id => {
    const g = D.signups[id]; if (!g || g.phone !== (sess.worker && sess.worker.phone) || g.status !== 'recommended' || g.checkinAt) return;
    const o = D.orders[g.orderId] || {};
    await patch('signups', id, { checkinAt: T() });
    notify('ent', g.entId, '求职者打卡到场', `${g.name} 已在「${o.title}」现场打卡，请在订单里确认到岗；24 小时没处理会默认到岗。`, null, false, { oid: g.orderId });
    notify('agent', g.agentId, '求职者打卡到场', `${g.name} 已打卡到场（${o.title}）。企业确认后可以对账。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    say(g.orderId, `${g.name} 打卡到场，等企业确认`, null, g.agentId); toast('已打卡，企业会看到');
  }
});

/* =====================================================================
   四、为你推荐 · 搜索（订单 / 中介）
   ===================================================================== */
function trackView(oid) {
  const a = A(), o = D.orders[oid]; if (sess.role !== 'agent' || !a || !o) return;
  const b = a.beh || {}, seen = b.seen || []; if (seen.includes(oid)) return;
  const cat = Object.assign({}, b.cat), area = Object.assign({}, b.area), ent = Object.assign({}, b.ent);
  const k = kwOf(o.title), ar = String(o.area || '').slice(0, 2), up = (m, key) => { m[key] = Math.min(10, (m[key] || 0) + 1); };
  up(cat, k); up(area, ar); up(ent, o.entId);
  const nb = { cat, area, ent, seen: [oid].concat(seen).slice(0, 30) };
  a.beh = nb; patch('agents', a.id, { beh: nb });
}
(function () { const o0 = ACT.openOrder; ACT.openOrder = function (a) { try { trackView(a); } catch (e) { } return o0.apply(this, arguments); }; })();
function behProfile(a) {
  const b = a.beh || {}, cat = Object.assign({}, b.cat), area = Object.assign({}, b.area), ent = Object.assign({}, b.ent), fees = [];
  myClaims(a, true).forEach(c => {
    const o = D.orders[c.orderId]; if (!o) return;
    const up = (m, k, n) => { m[k] = (m[k] || 0) + n; };
    up(cat, kwOf(o.title), 4); up(area, String(o.area || '').slice(0, 2), 3); up(ent, o.entId, 4); fees.push(feeEst(c.lockedFee || o.fee));
  });
  return { cat, area, ent, avgFee: fees.length ? sum(fees) / fees.length : 0, has: Object.keys(cat).length > 0 };
}
function recommend(a, n) {
  const P = behProfile(a), mineIds = myClaims(a, true).map(c => c.orderId);
  const scored = vals('orders').filter(o => visibleOrder(o, a) && orderLeft(o) > 0 && !mineIds.includes(o.id)).map(o => {
    let s = 0; const why = [], k = kwOf(o.title), ar = String(o.area || '').slice(0, 2), e = D.ents[o.entId] || {};
    if (P.cat[k]) { s += Math.min(6, P.cat[k]); why.push('你常看或接「' + k + '」类'); }
    if (P.area[ar]) { s += Math.min(4, P.area[ar]); why.push('你常看的' + ar + '一带'); }
    if (isFollow(a.id, o.entId)) { s += 3; why.push('你关注的企业'); } else if (P.ent[o.entId]) { s += 2; why.push('合作过的企业'); }
    const fe = feeEst(o.fee); if (P.avgFee && fe > P.avgFee * 1.15) { s += 2; why.push('返费比你平均高'); } else if (fe >= 500) { s += 1; why.push('返费高'); }
    const hn = entStats(e).honor; if (hn >= 90) { s += 1; why.push('企业守信率 ' + hn + '%'); }
    if (o.urgent) { s += 1; why.push('加急'); }
    if (hotN(o)) { s += 1; why.push('火爆'); }
    if (smartFor(o, a)) { s += 8; why.unshift('平台推荐给你'); }
    return { o, s, why };
  });
  scored.sort((x, y) => y.s - x.s || byNew(x.o, y.o));
  return scored.slice(0, n);
}
const recCard = r => { const o = r.o; return `<button class="rcm" data-a="openOrder" data-arg="${esc(o.id)}"><span class="oi sm">${ic(orderIcon(o.title), 20)}</span><span class="sp"><b>${esc(o.title)}</b><span class="meta">${esc(o.entName)} · ${esc(o.area)}</span><span class="chips">${r.why.slice(0, 2).map(w => chip(esc(w), 'g')).join('')}</span></span><span class="rf"><b class="num">${o.fee.amount}</b><i>${feeUnit(o.fee)}</i></span></button>`; };
function recSection(a, n) {
  if (a.cert !== 'verified' && !a.beh) return '';
  const L = recommend(a, n); if (!L.length) return '';
  const P = behProfile(a), hasS = L.some(r => r.why[0] === '平台推荐给你'), mine = P.has || (a.beh && a.beh.seen);
  return `${sech(mine || hasS ? '为你推荐' : '大家都在看', mine ? '根据你接过、看过的单子' : hasS ? '平台觉得你合适的单' : '返费高、企业守信的新单')}<div class="stack">${L.map(recCard).join('')}</div>`;
}
const hayOf = o => [o.title, o.entName, o.area, (o.tags || []).join(' '), o.desc, o.when, o.loc && o.loc.addr, o.loc && o.loc.name].filter(Boolean).join(' ');
const qMatch = (hay, q) => { const h = ntext(hay); return String(q).trim().split(/\s+/).filter(Boolean).every(t => h.includes(ntext(t))); };
(function () {
  const p0 = poolBody;
  poolBody = function (a) {
    const q = F('psq', '').trim(), box = searchBox('psq', '搜索岗位、企业、地区、福利，例如“保安 东莞”');
    if (q) {
      const list = vals('orders').filter(o => visibleOrder(o, a) && qMatch(hayOf(o), q)).sort((x, y) => (orderLeft(y) > 0) - (orderLeft(x) > 0) || byNew(x, y));
      return `${box}${sech('搜到 ' + list.length + ' 个订单')}${list.length ? `<div class="stack">${list.map(o => poolCard(o, a)).join('')}</div>` : empty('没搜到', '换个词试试，例如“保安”“东莞”“包住”')}`;
    }
    return box + (ui.filter === 'all' ? recSection(a, 3) : '') + p0(a);
  };
})();
/* 企业：搜订单、搜中介（可以直接邀请接单） */
const arrRate = aid => { const gs = vals('signups').filter(g => g.agentId === aid), arr = gs.filter(g => g.status === 'arrived').length, no = gs.filter(g => g.status === 'noshow').length; return arr + no ? Math.round(100 * arr / (arr + no)) + '%' : '新'; };
(function () {
  const e0 = entOrders;
  entOrders = function (e) {
    const q = F('esq', '').trim(), box = searchBox('esq', '搜我的订单，或搜中介（名字、持证、个人）'), base = e0(e), h = hdr('订单', esc(e.name), bellBtn());
    if (!q) return base.replace(h, h + box);
    const os = vals('orders').filter(o => o.entId === e.id && qMatch(hayOf(o), q)).sort(byNew);
    const ags = vals('agents').filter(a => a.cert === 'verified' && qMatch([a.name, tierOf(a) === 'licensed' ? '持证机构 许可证 ' + (a.licNo || '') : '个人推荐人 已实名', a.area || ''].join(' '), q));
    return `${h}${box}${sech('订单', os.length + ' 个')}${os.length ? `<div class="grp">${os.map(o => `<button class="li" data-a="goOrder" data-arg="${esc(o.id)}"><span class="t"><b>${esc(o.title)}</b><span>${esc(o.area)} · 招 ${o.qty} 人 · ${esc(payTxt(o.pay))}</span></span>${ORDER_CHIP(o)}${ic('chevR', 18)}</button>`).join('')}</div>` : empty('没有匹配的订单')}
    ${sech('中介', ags.length + ' 家')}${ags.length ? `<div class="grp">${ags.map(a => `<button class="li" data-a="openProfile" data-arg="${esc(['agent', a.id, '', 0].join('|'))}"><span class="t"><b>${esc(a.name)} ${CERT_CHIP(a)}</b><span>到岗率 ${arrRate(a.id)} · 跟你合作过 ${coopN(a.id, e.id)} 次</span></span>${ic('chevR', 18)}</button>`).join('')}</div>` : empty('没搜到中介', '试试输入名字，或“持证”“个人”')}`;
  };
  const pf0 = SHEETS.profile;
  SHEETS.profile = s => { const h = pf0(s); return s.kind === 'agent' && sess.role === 'ent' && !s.oid ? h + btn('邀请他接我的订单', 'openInvite', s.id, 'block') : h; };
})();
SHEETS.invite = s => {
  const e = E(), a = D.agents[s.id]; if (!e || !a) return '';
  const L = vals('orders').filter(o => o.entId === e.id && o.status === 'open' && !isExpired(o)).sort(byNew);
  return `<h2>邀请 ${esc(a.name)}</h2><div class="hint">选一张订单，发给他。只有他看得到，他可以在私聊里回你。</div>${L.length ? `<div class="grp">${L.map(o => `<button class="li" data-a="inviteGo" data-arg="${esc(o.id + '|' + a.id)}"><span class="t"><b>${esc(o.title)}</b><span>${esc(o.area)} · 还缺 ${orderLeft(o)} 人</span></span>${ic('send', 18)}</button>`).join('')}</div>` : empty('没有招聘中的订单', '先发布一张订单')}`;
};
Object.assign(ACT, {
  openInvite: id => openSheet('invite', { id }),
  inviteGo: async a => {
    const [oid, aid] = String(a).split('|'), o = D.orders[oid]; if (!o || !canPostDm(oid, aid)) return toast('现在不能发给他');
    await postMsg(oid, '', { t: 'order', title: '订单卡：' + o.title, oid2: oid }, aid);
    closeSheet(); toast('已邀请，他会收到订单卡'); ACT.openDm(oid + '|' + aid);
  }
});

/* =====================================================================
   五、中介收款方式（款项还是平台外结算，平台只展示收款信息）
   ===================================================================== */
const PAY_TYPES = { bank: '银行卡', wechat: '微信', alipay: '支付宝' };
const maskAcct = s => { s = String(s || ''); return s.length > 8 ? s.slice(0, 4) + ' **** ' + s.slice(-4) : s.length > 4 ? '**** ' + s.slice(-4) : s; };
SHEETS.payacct = s => {
  const a = A(); if (!a) return ''; const p = a.pay || {}, t = F('pa_t', p.type || 'bank');
  return `<h2>收款方式</h2><div class="hint">企业确认对账单后，会在单子里看到这个账号，直接转给你。<b>钱不经过平台</b>。户名要和你实名认证的名字一致；换账号时，有未结对账的企业会收到提醒，防止被冒充。</div>
  <div class="fld"><label>收款方式</label>${opts('pa_t', Object.entries(PAY_TYPES), p.type || 'bank')}</div>
  ${fld('户名', 'pa_n', { def: p.name || '', ph: '和实名一致', max: 20 })}
  ${fld(t === 'bank' ? '银行卡号' : t === 'wechat' ? '微信号或绑定手机号' : '支付宝账号', 'pa_a', { def: p.acct || '', ph: t === 'bank' ? '16～19 位卡号' : '账号', max: 32, im: t === 'bank' ? 'numeric' : '' })}
  ${t === 'bank' ? fld('开户行（选填）', 'pa_b', { def: p.bank || '', ph: '例如：工商银行东莞长安支行', max: 30 }) : ''}
  ${chk('pa_ok', '户名与我实名认证的名字一致', '', false)}
  ${btn('保存', 'payGo', null, 'block')}
  <div class="hint">以后可以对接持牌的发薪 / 分账服务，由它们代发、开票，平台仍不碰钱。</div>`;
};
const payBlock = (s, role) => {
  const ag = D.agents[s.agentId] || {}, p = ag.pay;
  if (role === 'ent') {
    if (s.status === 'draft') return '';
    if (!p) return alertBox('中介还没填写收款方式，请在私聊里请他补上。', 'w', 'alert');
    const chg = ag.payChangedAt && T() - ag.payChangedAt < 3 * DAY;
    return `<div class="grp">${li('付款给', `${esc(p.name)} · ${PAY_TYPES[p.type] || ''}`)}${p.acct ? li('账号', `<b class="num">${esc(maskAcct(p.acct))}</b> <button class="lnk" data-a="copyPayOf" data-arg="${esc(ag.id)}">复制</button>`) : ''}${p.qr && D.media[p.qr] ? li('收款码', `${mediaImg(p.qr, 'qr')} <span class="meta">点一下放大，扫码付款</span>`) : ''}${p.bank ? li('开户行', esc(p.bank)) : ''}</div>${chg ? alertBox(`这位中介 ${fmtLeft(T() - ag.payChangedAt).replace(/ \d+ 分钟.*/, '')}前更换过收款方式。打款前请先电话或当面向中介本人核实，防止被冒充。`, 'w', 'alert') : ''}<div class="hint">款项在平台外直接转给中介本人，平台不经手；打款后由中介在平台标记已收款。</div>`;
  }
  return p ? `<div class="grp">${li('企业会看到的收款方式', `${esc(p.name)} · ${PAY_TYPES[p.type] || ''} ${esc(maskAcct(p.acct))}`)}</div>` : `<button class="btn sec block" data-a="openPayAcct">${ic('coin', 18)}填写收款方式，企业才好打款</button>`;
};
(function () { const s0 = stmtPage; stmtPage = function (sid, role) { const h = s0(sid, role), s = D.statements[sid]; return s ? h.replace('<div class="stepper">', payBlock(s, role) + '<div class="stepper">') : h; }; })();
Object.assign(ACT, {
  openPayAcct: () => { const a = A(); openSheet('payacct', { form: a && a.pay ? { pa_t: a.pay.type, pa_n: a.pay.name, pa_a: a.pay.acct, pa_b: a.pay.bank || '' } : {} }); },
  payGo: async () => {
    const a = A(); if (!a) return; const t = F('pa_t', 'bank'), nm = F('pa_n', '').trim(), ac = F('pa_a', '').replace(/\s+/g, ''), bk = F('pa_b', '').trim();
    if (!nm) return toast('写上户名'); if (ac.length < 6) return toast('账号太短了');
    if (t === 'bank' && !/^\d{12,19}$/.test(ac)) return toast('银行卡号是 12～19 位数字');
    if (!F('pa_ok', false)) return toast('请确认户名和实名一致');
    const old = a.pay, upd = { pay: { type: t, name: nm, acct: ac, bank: bk, at: T() } };
    if (old && old.acct !== ac) {
      upd.payChangedAt = T();
      vals('statements').filter(x => x.agentId === a.id && ['sent', 'confirmed'].includes(x.status)).forEach(x => notify('ent', x.entId, '中介更换了收款方式', `${a.name} 更换了收款账号。打款前请先电话或当面核实本人，防止被冒充。`, 'n-pay-' + x.id + '-' + T(), false, { stmt: x.id }));
    }
    await patch('agents', a.id, upd); closeSheet(); toast('已保存');
  }
});

/* =====================================================================
   六、到岗确认默认 · 订单有效期（到期不再接新单，可续期）
   ===================================================================== */
function expBar(o, live) {
  if (!live || o.status !== 'open') return '';
  return `<div class="card stack"><div class="rowx"><div class="sp"><b>招聘有效期</b><div class="meta">${o.expireAt ? (isExpired(o) ? '已到期，不再接受新接单（已接的不受影响）' : '到 ' + fmtDate(o.expireAt) + '，还剩 ' + fmtLeft(o.expireAt - T())) : '还没设置有效期'}</div></div>${btn(o.expireAt ? '续期 7 天' : '设为 7 天', 'renewGo', o.id + '|7', 'sec sm')}</div>
  <div class="rowx"><div class="sp"><b>上班地址</b><div class="meta">${o.loc ? esc(locText(o.loc)) : '还没填，求职者看不到在哪'}</div></div>${btn(o.loc ? '修改' : '添加', 'openOrderLoc', o.id, 'sec sm')}</div></div>`;
}
Object.assign(ACT, {
  renewGo: async a => {
    const [id, d] = String(a).split('|'), o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return;
    const base = Math.max(T(), o.expireAt || 0), nx = base + (+d || 7) * DAY;
    await patch('orders', id, { expireAt: nx, expWarned: null, expNotified: null });
    say(id, `企业延长了招聘有效期，到 ${fmtDate(nx)}`); toast('已续期到 ' + fmtDate(nx));
  }
});
async function autoArrive(g) {
  const cur = D.signups[g.id]; if (!cur || cur.status !== 'recommended') return;
  const o = D.orders[g.orderId] || {};
  await patch('signups', g.id, { status: 'arrived', confirmedAt: T(), via: 'auto' });
  notify('agent', g.agentId, '已默认到岗', `${g.name} 打卡到场后，企业 24 小时没处理，系统已按到岗处理（${o.title}），可以对账了。`, 'n-aa-' + g.id, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
  notify('ent', g.entId, '已默认确认到岗', `${g.name}（${o.title}）打卡到场后 24 小时没有处理，系统已默认到岗。如果不对，请在订单里反馈或联系平台。`, 'n-ae-' + g.id);
  if (g.remind) notify('worker', g.phone, '已确认你到岗', `${o.entName}（${o.title}）：系统已确认你到岗，祝工作顺利。`, 'n-aw-' + g.id);
  say(g.orderId, `${g.name} 打卡到场，企业 24 小时没处理，已默认到岗`, 'm-aa-' + g.id, g.agentId);
}
let v6Busy = false;
async function sweepV6() {
  if (v6Busy || !db || !ready) return; v6Busy = true;
  try {
    const t = T();
    for (const o of vals('orders')) {
      if (o.status !== 'open' || !o.expireAt) continue;
      if (t >= o.expireAt && !o.expNotified) {
        await patch('orders', o.id, { expNotified: true });
        notify('ent', o.entId, '订单已到期', `「${o.title}」过了招聘有效期，不再接受新接单；已接的名额不受影响。要继续招人，在订单里点“续期”。`, 'n-exp-' + o.id);
        liveClaims(o.id).forEach(c => notify('agent', c.agentId, '订单已过招聘有效期', `「${o.title}」不再接受新接单，你已接的名额不受影响，继续报人就行。`, 'n-expa-' + c.id));
        say(o.id, '这张订单已过招聘有效期，不再接受新接单');
      } else if (t < o.expireAt && o.expireAt - t < DAY && !o.expWarned) {
        await patch('orders', o.id, { expWarned: true });
        notify('ent', o.entId, '订单明天到期', `「${o.title}」不到 24 小时就到期，还缺 ${orderLeft(o)} 人。需要继续招，点“续期”。`, 'n-expw-' + o.id);
      }
    }
    for (const g of vals('signups')) {
      if (g.status !== 'recommended') continue;
      if (g.checkinAt && t >= g.checkinAt + DAY) { await autoArrive(g); continue; }
      if (!g.entRemindAt && g.recAt && t >= g.recAt + DAY) {
        await patch('signups', g.id, { entRemindAt: T() });
        const o = D.orders[g.orderId] || {};
        notify('ent', g.entId, '有人等你确认到岗', `${g.name}（${o.title}）已报给你一天了，到岗后请在订单里确认。`, 'n-er-' + g.id, false, { oid: g.orderId });
      }
    }
  } catch (e) { } finally { v6Busy = false; }
}
(function () { const sw = sweep; sweep = function () { sw.apply(this, arguments); sweepV6(); }; setInterval(sweepV6, 15000); setTimeout(sweepV6, 2500); })();

/* =====================================================================
   七、首页 / 我的 更人性化：先让中介看到“钱”和“要办的事”
   ===================================================================== */
const monthEst = f => !f ? 0 : f.mode === 'hour' ? f.amount * 160 : f.mode === 'day' ? f.amount * 26 : f.mode === 'month' ? f.amount : 0;
function agentMoney(a) {
  const sts = vals('statements').filter(x => x.agentId === a.id), d = new Date(T()), m0 = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const paidM = sum(sts.filter(x => x.status === 'paid' && (x.paidAt || x.createdAt || 0) >= m0).map(x => x.total));
  const paidAll = sum(sts.filter(x => x.status === 'paid').map(x => x.total));
  const wait = sum(sts.filter(x => x.status === 'confirmed' || x.status === 'sent').map(x => x.total));
  let arr = 0, est = 0; myClaims(a).forEach(c => { const o = D.orders[c.orderId]; if (!o) return; const n = cstat(c.id).arr; arr += n; est += n * monthEst(c.lockedFee || o.fee); });
  return { paidM, paidAll, wait, arr, est };
}
function agentHome(a) {
  const L = todos(a), shown = L.slice(0, 3), M = agentMoney(a);
  const hr = new Date().getHours(), greet = hr < 11 ? '早上好' : hr < 13 ? '中午好' : hr < 18 ? '下午好' : '晚上好';
  return `${hdr(`${greet}，${esc(a.name)}`, L.length ? `现在有 ${L.length} 件事等你` : '现在没有要办的事，去看看新单', bellBtn())}
  ${certBanner(a)}${frozenBanner(a)}
  <button class="money slim" data-a="openMoney"><span class="m1"><span>本月已收返费</span><b class="num">${money(M.paidM)}</b></span><span class="m2"><span><i>待收</i><b class="num">${money(M.wait)}</b></span><span><i>在岗</i><b class="num">${M.arr} 人</b></span></span></button>
  ${sech('要办的事', L.length ? `${L.length} 件` : '')}
  ${shown.length ? `<div class="stack">${shown.map(x => `<button class="todo ${x.k}" data-a="${x.a}" data-arg="${esc(x.arg)}"><span class="ti">${ic(x.i, 20)}</span><span class="sp"><b>${esc(x.t)}</b><span class="s">${esc(x.s)}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>` : empty('现在没有要办的事', '去“单子”看看新单，或者先把求职者录进“人选”')}
  ${L.length > 3 ? `<button class="lnk" data-a="tab" data-arg="chats">还有 ${L.length - 3} 件，去消息里看看 ›</button>` : ''}
  ${refTodo(a)}${matchSection(a, 2)}${recSection(a, 1)}`;
}
function agentMe(a) {
  const sigs = vals('signups').filter(g => g.agentId === a.id), M = agentMoney(a);
  const arr = sigs.filter(g => g.status === 'arrived').length, no = sigs.filter(g => g.status === 'noshow').length;
  const sts = vals('statements').filter(x => x.agentId === a.id).sort(byNew);
  const p = a.pay;
  return `${hdr('我的', '', bellBtn())}
  <div class="card rowx">${avatar(a.name)}<div class="sp"><b style="font-size:18px">${esc(a.name)}</b><div class="chips" style="margin-top:4px">${CERT_CHIP(a)}${a.vip ? chip('VIP', 'v') : ''}</div></div></div>
  <div class="kp"><div><div class="n num">${money(M.paidAll)}</div><div class="l">累计已收返费</div></div><div><div class="n num">${money(M.wait)}</div><div class="l">待收</div></div><div><div class="n num">${arr + no ? Math.round(arr / (arr + no) * 100) + '%' : '--'}</div><div class="l">到岗率</div></div></div>
  <div class="grp"><button class="li" data-a="openPayAcct"><span class="t"><b>收款方式</b><span>${p ? esc(p.name) + ' · ' + (PAY_TYPES[p.type] || '') + (p.acct ? ' ' + esc(maskAcct(p.acct)) : '') + (p.qr ? ' · 有收款码' : '') : '还没填，企业打款时要用'}</span></span>${p ? '' : chip('去填写', 'w')}${ic('chevR', 18)}</button>
  <button class="li" data-a="openCert"><span class="t"><b>中介认证</b><span>${a.cert === 'verified' ? '许可证 ' + esc(a.licNo) : '认证后才能接单'}</span></span>${CERT_CHIP(a)}${ic('chevR', 18)}</button>
  <button class="li" data-a="openVip"><span class="t"><b>会员</b><span>${a.vip ? '已开通 VIP' : '看企业信用、新单提醒、人选匹配'}</span></span>${a.vip ? chip('VIP', 'v') : ''}${ic('chevR', 18)}</button>
  <button class="li" data-a="openFollows"><span class="t"><b>我关注的企业</b><span>它们发新单时会特别提醒你，还可以屏蔽不想看的企业</span></span>${ic('chevR', 18)}</button>
  <button class="li" data-a="openAddrBook"><span class="t"><b>常用地址</b><span>聊天里发位置、接人集合点，一点就发</span></span><span class="meta">${myAddrs().length} 个</span>${ic('chevR', 18)}</button>
  <button class="li" data-a="togNotif"><span class="t"><b>新订单微信提醒</b><span>企业发新订单时，通过服务号通知你（模拟）</span></span>${a.notifyOrder === false ? chip('已关闭') : chip('已开启', 'g')}</button></div>
  ${sech('对账与收款', `待收 ${money(M.wait)}`)}
  ${sts.length ? `<div class="grp">${sts.map(x => `<button class="li" data-a="goStmt" data-arg="${esc(x.id)}"><span class="t"><b>${esc(x.title)}</b><span>${money(x.total)}</span></span>${stmtChip(x)}${ic('chevR', 18)}</button>`).join('')}</div>` : empty('还没有对账单', '求职者到岗后，在“我接的”里生成')}
  ${ui.prod ? '<button class="btn sec block" data-a="openRoles">切换身份（测试用）</button>' : ''}
  <button class="btn sec block" data-a="logout">切换账号</button>`;
}
(function () {
  const m0 = entMe;
  entMe = function (e) {
    const rows = `<button class="li" data-a="openNotices" data-arg="|"><span class="t"><b>通知单</b><span>面试、入职、取消……先建好，聊天里点一下就发</span></span><span class="meta">${tplList().length} 个</span>${ic('chevR', 18)}</button><button class="li" data-a="openAddrBook"><span class="t"><b>常用地址</b><span>发位置、发单时一点就用</span></span><span class="meta">${myAddrs().length} 个</span>${ic('chevR', 18)}</button>`;
    return m0(e).replace('<button class="li" data-a="openVerifyE">', rows + '<button class="li" data-a="openVerifyE">');
  };
})();
SHEETS.addrBook = s => {
  const L = myAddrs();
  return `<h2>常用地址</h2><div class="hint">像收货地址一样：新建、编辑、删除。发订单、发位置、发通知单时，点一下就能用。</div>
  ${L.length ? `<div class="grp">${L.map(a => `<div class="li"><span class="t"><b>${esc(a.name || '地址')}</b><span>${esc(a.addr)}</span></span><button class="btn sm sec" data-a="addrEdit" data-arg="${esc(a.id + '||')}">编辑</button></div>`).join('')}</div>` : empty('还没有常用地址')}
  ${btn(ic('plus', 18) + '新建地址', 'addrNew', '|', 'sec block')}`;
};
Object.assign(ACT, {
  openMoney: () => { ui.tab.agent = 'me'; ui.nav.agent = []; ui.sheet = null; render(); },
  openAddrBook: () => openSheet('addrBook')
});

/* =====================================================================
   八、订单群看板：一眼看到进度、地址、最新通知（企业和中介各看各的）
   ===================================================================== */
function groupBoard(oid) {
  const o = D.orders[oid]; if (!o) return '';
  const p = orderProgress(o), isE = sess.role === 'ent', pin = pinNotice(oid);
  const me = sess.role === 'agent' && A() ? liveClaims(oid).find(c => c.agentId === A().id) : null, ms = me ? cstat(me.id) : null;
  const cells = isE ? [[p.agents, '家中介'], [p.claimed + '/' + o.qty, '已接'], [p.signup, '报名'], [p.arr + '/' + o.qty, '到岗']]
    : me ? [[me.qty, '我接了'], [ms.filled, '我报名'], [ms.arr, '我到岗'], [Math.min(100, Math.round(100 * p.claimed / Math.max(1, o.qty))) + '%', '全群已接']]
      : [[p.agents, '家在接'], [p.claimed + '/' + o.qty, '已接'], [orderLeft(o), '还缺'], [o.expireAt ? (isExpired(o) ? '已到期' : fmtLeft(o.expireAt - T()).split(' ').slice(0, 2).join('')) : '—', '剩余时间']];
  let pr = '';
  if (pin) {
    const c = pin.card, acks = noticeAcks(pin), mine = sess.role === 'agent' && A() ? D.replies[ackId(pin.id, A().id)] : null;
    const total = members(oid).length;
    pr = `<button class="pinr" data-a="openNoticeView" data-arg="${esc(pin.id)}">${ic('file', 16)}<span class="sp"><b>最新通知 · ${esc(c.title)}</b><span>${esc((c.rows || []).slice(0, 2).map(r => r[1]).join(' · '))}</span></span>${isE ? chip('收到 ' + acks.length + '/' + total, acks.length >= total && total ? 'g' : 'w') : mine ? chip('已收到', 'g') : chip('点开收到', 'w')}</button>`;
  }
  return `<div class="board"><div class="sts">${cells.map(([n, l]) => `<div><b class="num">${n}</b><span>${l}</span></div>`).join('')}</div>${(hotN(o) || isExpired(o) || (o.expireAt && o.expireAt - T() < 3 * DAY)) ? `<div class="chips">${hotChip(o, isE).trim()}${expChip(o).trim()}</div>` : ''}${locLine(o)}${pr}</div>`;
}
(function () { const c0 = chatPage; chatPage = function (oid) { const h = c0(oid), o = D.orders[oid]; if (!o) return h; const oh = orderHead(o); return h.replace(oh, oh + groupBoard(oid)); }; })();
