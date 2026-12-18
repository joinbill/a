/* =====================================================================
   第七批：行内新增、成员多选移出、通知单升级、证件正反面、需求折叠、
   超报提示、收款码、防私下联系、转名额、经办人、留存、冻结与门槛
   ===================================================================== */

/* ---------- 一、行内新增人选：先名字、再手机号、点“新增”就多一行 ---------- */
const addRowHTML = (act, arg) => `<div class="qa"><div class="qa2"><input class="in" id="f-qa_nm" data-f="qa_nm" maxlength="10" placeholder="名字" value="${esc(F('qa_nm', ''))}" autocomplete="off"><input class="in" id="f-qa_ph" data-f="qa_ph" inputmode="numeric" maxlength="11" placeholder="手机号" value="${esc(F('qa_ph', ''))}" autocomplete="off"><button type="button" class="btn sm" data-a="${act}" data-arg="${esc(arg)}">${ic('plus', 16)}新增</button></div></div>`;
Object.assign(ACT, {
  pkAdd: async cid => {
    const a = A(); if (!a) return; const ph = F('qa_ph', '').trim(), nm = F('qa_nm', '').trim();
    if (!nm) return toast('先写名字');
    if (!isPhone(ph)) return toast('手机号要 11 位');
    if (bannedHit(nm)) return toast('名字里有不能出现的词');
    const r = await upsertPerson(a.id, nm, ph, 'manual');
    ui.form['pk_' + r.id] = true; ui.form.qa_ph = ''; ui.form.qa_nm = ''; render(); toast(r.isNew ? '已新增，并选中' : '这个人已经在人选里，已选中');
  }
});


/* ---------- 通用：一键填入的小标签 ---------- */
const QL = {};
const chipsRow = (key, list, mode) => {
  list = list.map(t => String(t).replace(/、/g, '和')); /* 标签里不能带“、”，否则会被当成分隔符，点不动 */
  QL[key] = list;
  const cur = String(F(key, '') || '');
  return `<div class="qchips">${list.map((t, i) => { const on = mode === 'add' ? cur.split('、').includes(t) : cur === t; return `<button type="button" class="qch ${on ? 'on' : ''}" data-a="qfill" data-arg="${esc(key + '|' + i + '|' + (mode || 'set'))}">${esc(t)}</button>`; }).join('')}</div>`;
};
Object.assign(ACT, {
  qfill: a => {
    const [key, i, mode] = String(a).split('|'), v = (QL[key] || [])[+i]; if (v == null) return;
    if (mode === 'add') { const cur = String(F(key, '') || '').split('、').filter(Boolean), at = cur.indexOf(v); if (at >= 0) cur.splice(at, 1); else cur.push(v); ui.form[key] = cur.join('、'); }
    else ui.form[key] = F(key, '') === v ? '' : v;
    render();
  }
});
const ckb = (key, on, label) => `<button type="button" class="ckb" data-a="togf" data-arg="${key}|0" role="checkbox" aria-checked="${on}" aria-label="${label || '选择'}"><span class="ck ${on ? 'on' : ''}">${on ? ic('check', 14, 3.2) : ''}</span></button>`;

/* ---------- 二、群成员：多选移出；被移出后可以申请回来 ---------- */
const rejoinBox = (oid, aid) => {
  const b = (D.blocks || {})[blockId(oid, aid)]; if (!b) return '';
  if (b.reqAt) return alertBox('已经申请重新加入，等企业回复。企业同意后你会收到通知。', 'i', 'clock');
  const wait = b.deniedAt && T() - b.deniedAt < 7 * DAY;
  return `${b.deniedAt ? alertBox('企业暂时没同意你回来' + (wait ? '，7 天后可以再申请。' : '，你可以再申请一次。'), 'w', 'alert') : ''}${wait ? '' : btn('申请重新加入', 'openRejoin', oid, 'block')}`;
};
SHEETS.rejoin = s => {
  const o = D.orders[s.id]; if (!o) return '';
  return `<h2>申请重新加入</h2><div class="hint">${esc(o.entName)}「${esc(o.title)}」。企业同意后，你可以再问、再接这张单。说一句理由，企业更容易同意。</div>
  ${chipsRow('rj_note', ['之前没沟通清楚，这次一定到岗', '我手上有合适的人，想再试试', '可以按原来的条件接'])}
  ${fld('想对企业说（选填）', 'rj_note', { area: 1, rows: 2, max: 60 })}${btn('发送申请', 'rejoinGo', s.id, 'block')}`;
};
SHEETS.members = s => {
  const o = D.orders[s.id]; if (!o) return '<h2>订单不存在</h2>';
  const ms = members(o.id), bl = vals('blocks').filter(b => b.oid === o.id && D.agents[b.agentId]);
  const reqs = bl.filter(b => b.reqAt).sort((x, y) => y.reqAt - x.reqAt), gone = bl.filter(b => !b.reqAt);
  const removable = ms.filter(aid => !claimedBy(o.id, aid)), sel = removable.filter(aid => F('mk_' + aid, false)), allOn = removable.length > 0 && sel.length === removable.length;
  const row = aid => {
    const a = D.agents[aid], got = claimedBy(o.id, aid), on = F('mk_' + aid, false);
    return `<div class="wk" style="flex-wrap:wrap">${got ? '' : ckb('mk_' + aid, on, '选择 ' + a.name)}${avatarBtn(a.name, 'agent', aid, o.id, 0)}<div class="t"><b>${esc(a.name)} ${got ? chip('接单 ' + got + ' 人', 'g') : chip('只问过')}</b><span>${a.cert === 'verified' ? '已认证 · ' + esc(a.licNo || '') : '未认证'}</span></div><div class="ac">${btn('私聊', 'openDm', o.id + '|' + aid, 'sec sm')}</div>${got ? '<div class="hint" style="width:100%;margin-top:6px">已接单的中介受保护（接单时的条件不变），不能直接移出。有问题请联系运营。</div>' : ''}</div>`;
  };
  return `<h2>群成员 · ${ms.length} 家中介</h2><div class="hint">成员是问过或接过这张订单的中介。他们互相看不到对方，只有你能看到名单。点左边的圆圈可以多选，一次移出几家。</div>
  ${reqs.length ? `${sech('想回来的中介', reqs.length + ' 家')}<div class="grp">${reqs.map(b => `<div class="wk" style="flex-wrap:wrap">${avatar(D.agents[b.agentId].name)}<div class="t"><b>${esc(D.agents[b.agentId].name)}</b><span>${ago(b.reqAt)}申请${b.reqNote ? '：' + esc(b.reqNote) : ''}</span></div><div class="ac">${btn('拒绝', 'rejoinNo', o.id + '|' + b.agentId, 'sec sm')}${btn('同意', 'rejoinYes', o.id + '|' + b.agentId, 'sm')}</div></div>`).join('')}</div>` : ''}
  ${removable.length > 1 ? `<div class="rowx" style="justify-content:space-between;margin:2px 2px 6px"><span class="meta">已选 ${sel.length} 家</span><button class="lnk" data-a="mkAll" data-arg="${esc(o.id)}">${allOn ? '全不选' : '全选还没接单的'}</button></div>` : ''}
  ${ms.length ? `<div class="grp">${ms.map(row).join('')}</div>` : empty('群里还没有中介')}
  ${sel.length ? btn('移出所选的 ' + sel.length + ' 家', 'openKickMany', o.id, 'bad block') : ''}
  ${gone.length ? `${sech('已移出', gone.length + ' 家')}<div class="grp">${gone.map(b => `<div class="wk">${avatar(D.agents[b.agentId].name)}<div class="t"><b>${esc(D.agents[b.agentId].name)}</b><span>${ago(b.at)}移出${b.deniedAt ? ' · 拒绝过他的申请' : ''}</span></div><div class="ac">${btn('恢复', 'unkickGo', o.id + '|' + b.agentId, 'sec sm')}</div></div>`).join('')}</div>` : ''}`;
};
SHEETS.kickMany = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const L = (s.aids || []).filter(aid => D.agents[aid]);
  return `<h2>移出 ${L.length} 家中介？</h2><div class="alert">${ic('alert', 18)}<div>${L.map(aid => esc(D.agents[aid].name)).join('、')}<br>移出后，他们不能再问或接这张订单，也看不到订单群。其他中介不受影响，群里不会公布。他们想回来可以申请，由你决定同意或拒绝；你也可以随时恢复。</div></div><div class="btns">${btn('再想想', 'openMembers', o.id, 'sec')}${btn('移出', 'kickManyGo', s.id + '|' + L.join(','), 'bad')}</div>`;
};
async function kickOne(o, aid, e) {
  await put('blocks', blockId(o.id, aid), { oid: o.id, agentId: aid, at: T(), by: e.id });
  notify('agent', aid, '你已被企业移出一张订单', `${o.entName}「${o.title}」：你不能再问或接这张订单，其他订单不受影响。想回来的话，点开申请重新加入。`, null, false, { oid: o.id, chat: 'dm', aid });
}
Object.assign(ACT, {
  openRejoin: oid => openSheet('rejoin', { id: oid }),
  rejoinGo: async oid => {
    const a = A(), o = D.orders[oid], b = (D.blocks || {})[blockId(oid, a && a.id)]; if (!a || !o || !b || b.reqAt) return;
    if (b.deniedAt && T() - b.deniedAt < 7 * DAY) return toast('7 天后才能再申请');
    await patch('blocks', blockId(oid, a.id), { reqAt: T(), reqNote: F('rj_note', '').trim().slice(0, 60), deniedAt: null });
    notify('ent', o.entId, a.name + ' 想回到订单群', `「${o.title}」：${a.name} 申请重新加入${F('rj_note', '').trim() ? '，他说：' + F('rj_note', '').trim() : ''}。在“群成员”里同意或拒绝。`, null, false, { oid });
    closeSheet(); toast('已申请，等企业回复');
  },
  rejoinYes: async a => {
    const [oid, aid] = String(a).split('|'), o = D.orders[oid]; if (!o) return;
    await del('blocks', blockId(oid, aid));
    notify('agent', aid, '企业同意你回来了', `${o.entName}「${o.title}」：你可以重新问、重新接这张订单。`, null, false, { oid, chat: 'dm', aid });
    toast('已同意，他可以回来了');
  },
  rejoinNo: async a => {
    const [oid, aid] = String(a).split('|'), o = D.orders[oid]; if (!o) return;
    await patch('blocks', blockId(oid, aid), { reqAt: null, reqNote: null, deniedAt: T() });
    notify('agent', aid, '企业暂时没同意你回来', `${o.entName}「${o.title}」：7 天后可以再申请一次。`, null, false, { oid, chat: 'dm', aid });
    toast('已拒绝');
  },
  mkAll: oid => {
    const o = D.orders[oid]; if (!o) return; const rm = members(oid).filter(aid => !claimedBy(oid, aid)), on = rm.length && rm.every(aid => F('mk_' + aid, false));
    rm.forEach(aid => { ui.form['mk_' + aid] = !on; }); render();
  },
  openKickMany: oid => { const aids = members(oid).filter(aid => !claimedBy(oid, aid) && F('mk_' + aid, false)); if (!aids.length) return; openSheet('kickMany', { id: oid, aids }); },
  kickManyGo: async a => {
    const [oid, list] = String(a).split('|'), o = D.orders[oid], e = E(); if (!o || !e || o.entId !== e.id) return;
    const aids = String(list || '').split(',').filter(x => x && D.agents[x] && !claimedBy(oid, x)); let n = 0;
    for (const aid of aids) { await kickOne(o, aid, e); n++; }
    const nv = nav(), t = nv[nv.length - 1]; if (t && t.p === 'dm' && aids.some(x => t.id === oid + '|' + x)) nv.pop();
    ui.sheet = null; render(); toast('已移出 ' + n + ' 家');
  },
  kickGo: async a => {
    const [oid, aid] = String(a).split('|'), o = D.orders[oid], e = E();
    if (!o || !e || o.entId !== e.id || !D.agents[aid]) return;
    if (claimedBy(oid, aid)) return toast('该中介已接单，不能直接移出');
    await kickOne(o, aid, e);
    const n = nav(), t = n[n.length - 1];
    if (t && t.p === 'dm' && t.id === oid + '|' + aid) n.pop();
    ui.sheet = null; render(); toast('已移出 ' + D.agents[aid].name);
  }
});

/* ---------- 三、通知单升级：面试方式 · 联系人/电话分开 · 一键标签 · 选日期时间 · 默认和排序 ---------- */
IC.up = 'M6 15l6-6 6 6'; IC.down = 'M6 9l6 6 6-6';
IC.star = 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z';
const moveIn = (list, id, d) => { const L = list.slice(), i = L.findIndex(x => x.id === id), j = i + d; if (i < 0 || j < 0 || j >= L.length) return L; const x = L[i]; L[i] = L[j]; L[j] = x; return L; };
const setDefIn = (list, id) => { const L = list.map(x => Object.assign({}, x, { def: x.id === id })); const i = L.findIndex(x => x.id === id); if (i > 0) L.unshift(L.splice(i, 1)[0]); return L; };
const defOf = list => list.find(x => x.def) || null;
const orgBar = (idx, n, defOn, acts) => `<div class="orgbar"><button type="button" class="btn sm sec" ${idx === 0 ? 'disabled' : ''} data-a="${acts.mv}" data-arg="${esc(acts.arg(-1))}" aria-label="上移">${ic('up', 16, 2.6)}上移</button><button type="button" class="btn sm sec" ${idx === n - 1 ? 'disabled' : ''} data-a="${acts.mv}" data-arg="${esc(acts.arg(1))}" aria-label="下移">${ic('down', 16, 2.6)}下移</button>${defOn ? `<span class="chip g">${ic('star', 12, 2.4)} 默认</span>` : `<button type="button" class="btn sm" data-a="${acts.df}" data-arg="${esc(acts.arg(0))}">设为默认</button>`}</div>`;

/* 日期、时间：点选 */
const WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const dateOpts = () => {
  const out = [], base = new Date(T());
  for (let i = 0; i < 7; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    out.push({ label: i === 0 ? '今天' : i === 1 ? '明天' : i === 2 ? '后天' : WD[d.getDay()], value: (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WD[d.getDay()] });
  }
  return out;
};
const TIME_OPTS = ['8:00', '9:00', '10:00', '14:00', '15:00', '16:00'];
const composeWhen = () => { ui.form.nt_when = [F('nt_d', ''), F('nt_t', '')].filter(Boolean).join(' '); };
const whenField = () => {
  const ds = dateOpts(), d = F('nt_d', ''), t = F('nt_t', '');
  return `<div class="fld"><label>时间</label>
  <div class="qchips">${ds.map((x, i) => `<button type="button" class="qch ${d === x.value ? 'on' : ''}" data-a="ntD" data-arg="${i}">${x.label}</button>`).join('')}</div>
  <div class="qchips">${TIME_OPTS.map((x, i) => `<button type="button" class="qch ${t === x ? 'on' : ''}" data-a="ntT" data-arg="${i}">${x}</button>`).join('')}</div>
  <input class="in" id="f-nt_when" data-f="nt_when" placeholder="点上面选日期和时间，也可以自己写" value="${esc(F('nt_when', ''))}" maxlength="30" autocomplete="off">
  <div class="hint">先点日期，再点时间，会自动填好。</div></div>`;
};

/* 常用联系人：点一下，名字和电话一起填 */
const QC = [];
const contactList = () => {
  const e = E(), seen = {}, out = [];
  const add = (n, p) => { n = (n || '').trim(); p = (p || '').trim(); if (!n && !p) return; const k = n + '|' + p; if (seen[k]) return; seen[k] = 1; out.push({ n, p }); };
  if (e) add(e.contact, e.phone);
  ((e && e.staff) || []).forEach(x => add(x.name, x.phone));
  tplList().forEach(t => add(t.cname, t.cphone));
  return out.slice(0, 6);
};
const contactFields = md => {
  const L = contactList(); QC.length = 0; L.forEach(x => QC.push(x));
  const cn = F('nt_cname', ''), cp = F('nt_cphone', '');
  return `<div class="fld"><label>${md === 'phone' ? '谁来打电话' : '联系人'}</label>
  ${L.length ? `<div class="qchips">${L.map((x, i) => `<button type="button" class="qch ${cn === x.n && cp === x.p ? 'on' : ''}" data-a="ntC" data-arg="${i}">${esc(x.n || '联系人')}${x.p ? ' ' + esc(x.p.slice(-4)) : ''}</button>`).join('')}</div>` : ''}
  <div class="qa2 two"><input class="in" id="f-nt_cname" data-f="nt_cname" maxlength="10" placeholder="联系人，例如：李经理" value="${esc(cn)}" autocomplete="off"><input class="in" id="f-nt_cphone" data-f="nt_cphone" inputmode="tel" maxlength="14" placeholder="${md === 'phone' ? '来电号码' : '电话'}" value="${esc(cp)}" autocomplete="off"></div>
  <div class="hint">${md === 'phone' ? '求职者会看到这个号码，接到来电请接听。' : '联系人和电话分开写，点上面的名字可以一起填入。'}</div></div>`;
};

const BRING_OPTS = ['身份证', '银行卡', '一寸照片', '本人手机', '工作服', '健康证', '学历证明'];
const NOTE_OPTS = { interview: ['请准时到场', '路上注意安全', '到了先找门卫登记', '请穿长裤和平底鞋'], onboard: ['到厂后先找门卫登记', '请穿长裤和平底鞋', '宿舍请自带被褥'], other: ['请知悉', '有变化会及时通知'], cancel: ['这次名额取消了，抱歉打扰', '后面有新岗位会第一时间通知'] };
const NOTE_PH = { phone: ['请保持手机畅通', '接到陌生来电请接听', '请在安静的地方接听'], video: ['请提前 10 分钟进入会议', '请保持网络稳定', '请找安静的地方，打开摄像头'] };
const PLATS = ['腾讯会议', '微信视频', '钉钉', '飞书', '企业微信', 'Zoom'];
const defTitle = (ty, md) => ty === 'interview' ? (NT_MODES[md || 'off'][0] + '通知') : (NT_TYPES[ty] || NT_TYPES.other)[0];
const isAutoTitle = tt => !tt || Object.keys(NT_TYPES).some(k => k === 'interview' ? Object.keys(NT_MODES).some(m => tt === defTitle('interview', m)) : tt === defTitle(k));

/* 列表 */
SHEETS.notices = s => {
  const L = tplList(), ctx = s.id + '|' + (s.aid || ''), org = F('nt_org', false), df = defOf(L);
  const row = (t, i) => {
    const md = ntModeOf(t);
    return `<div class="li" style="flex-wrap:wrap"><span class="t" style="flex:1 1 0;min-width:0"><b>${chip(md ? md[0] : NT_TYPES[t.type][0], NT_TYPES[t.type][1])} ${esc(t.title)}${t.def && !org ? ' ' + chip('默认', 'g') : ''}</b><span>${esc(ntSummary(t))}</span></span>${org ? '' : `<button class="btn sm sec" data-a="ntEdit" data-arg="${esc(t.id + '|' + ctx)}">编辑</button>${s.id ? `<button class="btn sm" data-a="ntSend" data-arg="${esc(t.id + '|' + ctx)}">发送</button>` : ''}`}${org ? `<div style="flex:1 1 100%">${orgBar(i, L.length, !!t.def, { mv: 'ntMove', df: 'ntDef', arg: d => t.id + '|' + d + '|' + ctx })}</div>` : ''}</div>`;
  };
  return `<div class="rowx" style="justify-content:space-between"><h2 style="margin:0">通知单</h2>${L.length > 1 ? `<button class="lnk" data-a="togf" data-arg="nt_org|0">${org ? '完成' : '整理'}</button>` : ''}</div>
  <div class="hint">${org ? '用“上移、下移”调顺序；“设为默认”的会排在最前面，发送时第一个就是它。' : '先建好，用的时候点“发送”就发出去。想建几个建几个，不要的删掉。' + (s.aid ? '只有这位中介看得到。' : '订单群里每家中介各自点“收到”，你能看到谁收到了。')}</div>
  ${s.id && df && !org ? `<button class="btn block" data-a="ntSend" data-arg="${esc(df.id + '|' + ctx)}">${ic('send', 18)}发送默认：${esc(df.title)}</button>` : ''}
  ${L.length ? `<div class="grp">${L.map(row).join('')}</div>` : empty('还没有通知单', '点下面“新建通知单”')}
  ${btn(ic('plus', 18) + '新建通知单', 'ntNew', ctx, 'sec block')}`;
};

/* 编辑 */
SHEETS.ntEdit = s => {
  const ed = !!s.tid, ctx = s.id + '|' + (s.aid || ''), ty = F('nt_type', 'interview'), md = F('nt_mode', 'off');
  const isI = ty === 'interview', cancel = ty === 'cancel', showAddr = !cancel && (!isI || md === 'off');
  const noteList = (isI && md !== 'off' ? NOTE_PH[md] : NOTE_OPTS[ty]) || NOTE_OPTS.other;
  return `<h2>${ed ? '编辑通知单' : '新建通知单'}</h2>
  <div class="fld"><label>类型</label><div class="opts">${Object.entries(NT_TYPES).map(([k, v]) => `<button type="button" class="op ${ty === k ? 'on' : ''}" data-a="ntType" data-arg="${k}">${v[0]}</button>`).join('')}</div></div>
  ${isI ? `<div class="fld"><label>面试方式</label><div class="opts">${Object.entries(NT_MODES).map(([k, v]) => `<button type="button" class="op ${md === k ? 'on' : ''}" data-a="ntMode" data-arg="${k}">${v[0]}</button>`).join('')}</div></div>` : ''}
  ${fld('标题', 'nt_title', { ph: '例如：周五上午面试通知', max: 20 })}
  ${cancel ? '' : whenField()}
  ${showAddr ? addrField('nt_', '地点') : ''}
  ${isI && md === 'video' ? `<div class="fld"><label>会议平台</label>${chipsRow('nt_plat', PLATS)}</div>${fld('会议号或链接', 'nt_room', { ph: '例如：123 456 789', max: 60 })}` : ''}
  ${cancel ? '' : contactFields(isI ? md : '')}
  ${cancel || (isI && md !== 'off') ? '' : `<div class="fld"><label>需要带什么（选填）</label>${chipsRow('nt_bring', BRING_OPTS, 'add')}<input class="in" id="f-nt_bring" data-f="nt_bring" maxlength="40" placeholder="点上面选，也可以自己写" value="${esc(F('nt_bring', ''))}" autocomplete="off"></div>`}
  <div class="fld"><label>${cancel ? '说明' : '补充说明（选填）'}</label>${chipsRow('nt_note', noteList, 'add')}<textarea class="in" id="f-nt_note" data-f="nt_note" rows="3" maxlength="120" placeholder="点上面选，也可以自己写">${esc(F('nt_note', ''))}</textarea></div>
  ${sbtn('保存', 'ntSave', (s.tid || '') + '|' + ctx, 'block')}
  ${s.id ? sbtn('保存并发送', 'ntSave', (s.tid || '') + '|' + ctx + '|send', 'sec block', '正在发送…') : ''}
  ${ed ? `<button class="lnk" style="color:var(--bad-ink)" data-a="ntDel" data-arg="${esc(s.tid + '|' + ctx)}">删除这个通知单</button>` : ''}`;
};
/* 发送前选时间（模板里没写时间时） */
SHEETS.ntWhen = s => {
  const t = tplList().find(x => x.id === s.tid); if (!t) return '<h2>这个通知单不在了</h2>';
  const md = ntModeOf(t);
  return `<h2>这次什么时候？</h2><div class="hint">「${esc(t.title)}」${md ? '（' + md[0] + '）' : ''}还没写时间。选一下，点“发送”就发出去，不会改动你保存的通知单。</div>
  ${whenField()}${btn('发送', 'ntSendGo', s.tid + '|' + s.id + '|' + (s.aid || ''), 'block')}`;
};

const ntFromForm = tid => {
  const type = F('nt_type', 'interview'), mode = type === 'interview' ? F('nt_mode', 'off') : '';
  return { id: tid || F('nt_id', '') || 'nt' + uid(), type, mode: mode || undefined, title: F('nt_title', '').trim(), when: F('nt_when', '').trim(), addr: F('nt_addr', '').trim(), name: F('nt_name', '').trim(), plat: F('nt_plat', '').trim(), room: F('nt_room', '').trim(), cname: F('nt_cname', '').trim(), cphone: F('nt_cphone', '').trim(), bring: F('nt_bring', '').trim(), note: F('nt_note', '').trim() };
};
const ntFormOf = t => ({ nt_type: t.type, nt_mode: t.mode || 'off', nt_title: t.title, nt_when: t.when || '', nt_addr: t.addr || '', nt_name: t.name || '', nt_plat: t.plat || '', nt_room: t.room || '', nt_cname: t.cname != null && (t.cname || t.cphone) ? t.cname : (t.contact || ''), nt_cphone: t.cphone || '', nt_bring: t.bring || '', nt_note: t.note || '' });
function ntRows(t, when) {
  const md = ntModeOf(t), m = t.type === 'interview' ? (t.mode || 'off') : '';
  const loc = m === 'off' || (t.type !== 'interview') ? (t.name && t.name !== t.addr ? t.name + '（' + t.addr + '）' : t.addr) : '';
  const how = md ? md[0] + (m === 'video' && t.plat ? ' · ' + t.plat : m === 'phone' ? '（我们会打电话给你）' : '') : '';
  return [['方式', how], ['时间', when != null ? when : t.when], ['地点', loc], ['会议号', m === 'video' ? t.room : ''], [m === 'phone' ? '来电号码' : '电话', t.cphone], ['联系人', t.cname || (t.contact && !t.cphone ? t.contact : '')], ['带什么', m === 'off' || t.type !== 'interview' ? t.bring : ''], ['说明', t.note]].filter(r => r[1]);
}
async function sendNotice(t, oid, aid, when) {
  if (aid ? !canPostDm(oid, aid) : !canPostPub(oid)) return toast('现在不能发');
  const card = { t: 'notice', title: t.title, ntype: t.type, mode: t.type === 'interview' ? (t.mode || 'off') : undefined, tid: t.id, rows: ntRows(t, when) };
  const loc = (t.type !== 'interview' || (t.mode || 'off') === 'off') && t.addr; if (loc) { card.addr = t.addr; card.name = t.name || ''; }
  await postMsg(oid, '', card, aid || undefined);
  closeSheet(); ui.forceBottom = true; render(); toast(aid ? '通知单已发出' : '通知单已发进群里');
}
Object.assign(ACT, {
  ntD: i => { const x = dateOpts()[+i]; if (!x) return; ui.form.nt_d = F('nt_d', '') === x.value ? '' : x.value; composeWhen(); render(); },
  ntT: i => { const x = TIME_OPTS[+i]; if (!x) return; ui.form.nt_t = F('nt_t', '') === x ? '' : x; composeWhen(); render(); },
  ntC: i => { const x = QC[+i]; if (!x) return; if (F('nt_cname', '') === x.n && F('nt_cphone', '') === x.p) { ui.form.nt_cname = ''; ui.form.nt_cphone = ''; } else { ui.form.nt_cname = x.n; ui.form.nt_cphone = x.p; } render(); },
  ntType: k => { const was = F('nt_type', 'interview'); if (was === k) return; if (isAutoTitle(F('nt_title', '').trim())) ui.form.nt_title = defTitle(k, F('nt_mode', 'off')); ui.form.nt_type = k; if (k === 'interview' && !ui.form.nt_mode) ui.form.nt_mode = 'off'; render(); },
  ntMode: k => { if (!NT_MODES[k]) return; if (isAutoTitle(F('nt_title', '').trim())) ui.form.nt_title = defTitle('interview', k); if (k === 'video' && !F('nt_plat', '')) ui.form.nt_plat = '腾讯会议'; ui.form.nt_mode = k; render(); },
  ntNew: a => {
    const [oid, aid] = String(a).split('|'), e = E(), ad = defOf(myAddrs());
    openSheet('ntEdit', { id: oid, aid, form: { nt_id: 'nt' + uid(), nt_type: 'interview', nt_mode: 'off', nt_title: '线下面试通知', nt_cname: (e && e.contact) || '', nt_cphone: (e && e.phone) || '', nt_addr: ad ? ad.addr : '', nt_name: ad ? ad.name || '' : '' } });
  },
  ntEdit: a => {
    const [id, oid, aid] = String(a).split('|'), t = tplList().find(x => x.id === id); if (!t) return;
    openSheet('ntEdit', { id: oid, aid, tid: id, form: ntFormOf(t) });
  },
  ntSave: async a => {
    const [tid, oid, aid, send] = String(a).split('|'), t = ntFromForm(tid);
    if (!t.title) return toast('先写个标题');
    if (t.cphone && !/^[0-9\-+ ]{7,16}$/.test(t.cphone)) return toast('电话号码不对，请检查');
    if (bannedHit([t.title, t.when, t.addr, t.name, t.plat, t.room, t.cname, t.cphone, t.bring, t.note].join(' '))) return toast('里面有不能出现的词（押金、报名费这类），请改一下');
    const old = tplList().find(x => x.id === t.id); if (old && old.def) t.def = true;
    const L = tplList().slice(), i = L.findIndex(x => x.id === t.id); if (i >= 0) L[i] = t; else L.push(t);
    await saveTpls(L); if (t.addr && (t.type !== 'interview' || (t.mode || 'off') === 'off')) await rememberAddr({ name: t.name, addr: t.addr });
    if (send === 'send') return ACT.ntSend(t.id + '|' + oid + '|' + (aid || ''));
    ui.ntLock = Date.now() + 700; openSheet('notices', { id: oid, aid }); toast('已保存');
  },
  ntSend: async a => {
    if (Date.now() < (ui.ntLock || 0)) return; /* 刚保存完回到列表，防止连点的那一下误点到“发送” */
    const [id, oid, aid] = String(a).split('|'), t = tplList().find(x => x.id === id); if (!t) return;
    if ((t.type === 'interview' || t.type === 'onboard') && !t.when) return openSheet('ntWhen', { id: oid, aid, tid: id, form: {} });
    return sendNotice(t, oid, aid);
  },
  ntSendGo: async a => {
    const [id, oid, aid] = String(a).split('|'), t = tplList().find(x => x.id === id); if (!t) return;
    const w = F('nt_when', '').trim(); if (!w) return toast('先选一个时间');
    if (bannedHit(w)) return toast('时间里有不能出现的词');
    return sendNotice(t, oid, aid, w);
  },
  ntMove: async a => { const [id, d] = String(a).split('|'); await saveTpls(moveIn(tplList(), id, +d)); render(); },
  ntDef: async a => { const [id] = String(a).split('|'); await saveTpls(setDefIn(tplList(), id)); render(); toast('已设为默认'); },
  adMove: async a => { const [id, d] = String(a).split('|'), [col, dd] = ownerRef(); if (!dd) return; const next = moveIn(myAddrs(), id, +d); await patch(col, dd.id, { addrs: next }); dd.addrs = next; render(); },
  adDef: async a => { const [id] = String(a).split('|'), [col, dd] = ownerRef(); if (!dd) return; const next = setDefIn(myAddrs(), id); await patch(col, dd.id, { addrs: next }); dd.addrs = next; render(); toast('已设为默认地址'); }
});

/* 常用地址：默认 + 排序；地址选择里多一个“订单地址” */
function addrField(pre, label) {
  const L = myAddrs().slice(), cur = F(pre + 'addr', ''), o = ui.sheet && ui.sheet.id && D.orders[ui.sheet.id], ol = o && o.loc && o.loc.addr ? o.loc : null;
  const items = L.map(a => ({ k: a.id, n: (a.name || a.addr.slice(0, 8)) + (a.def ? ' ★' : ''), addr: a.addr }));
  if (ol && !L.some(a => a.addr === ol.addr)) items.unshift({ k: '__order', n: '订单地址', addr: ol.addr });
  return `<div class="fld"><label>${label}</label>
  ${items.length ? `<div class="opts">${items.map(a => `<button type="button" class="op ${cur && cur === a.addr ? 'on' : ''}" data-a="pickAddr" data-arg="${pre}|${esc(a.k)}">${esc(a.n)}</button>`).join('')}</div>` : ''}
  <input class="in" id="f-${pre}addr" data-f="${pre}addr" placeholder="省市区 + 路名门牌，例如：东莞市长安镇振安路 88 号" value="${esc(cur)}" autocomplete="off" maxlength="80">
  <input class="in" style="margin-top:8px" id="f-${pre}name" data-f="${pre}name" placeholder="起个名字（选填），例如：A 厂区东门" value="${esc(F(pre + 'name', ''))}" autocomplete="off" maxlength="20">
  <div class="hint">${items.length ? '点上面的名字可以直接用常用地址。' : '填过一次，下次点一下就能用。'}</div></div>`;
}
ACT.pickAddr = a => {
  const [pre, id] = String(a).split('|'); let x = myAddrs().find(y => y.id === id);
  if (!x && id === '__order') { const o = ui.sheet && D.orders[ui.sheet.id]; x = o && o.loc ? { addr: o.loc.addr, name: o.loc.name || '' } : null; }
  if (!x) return; ui.form[pre + 'addr'] = x.addr; ui.form[pre + 'name'] = x.name || ''; render();
};
const addrRows = (L, ctx, org, send) => L.map((a, i) => `<div class="li" style="flex-wrap:wrap"><span class="t" style="flex:1 1 0;min-width:0"><b>${esc(a.name || '地址')}${a.def && !org ? ' ' + chip('默认', 'g') : ''}</b><span>${esc(a.addr)}</span></span>${org ? `<div style="flex:1 1 100%">${orgBar(i, L.length, !!a.def, { mv: 'adMove', df: 'adDef', arg: d => a.id + '|' + d })}</div>` : `<button class="btn sm sec" data-a="addrEdit" data-arg="${esc(a.id + '|' + ctx)}">编辑</button>${send ? `<button class="btn sm" data-a="sendLocGo" data-arg="${esc(a.id + '|' + ctx)}">发送</button>` : ''}`}</div>`).join('');
SHEETS.addrBook = s => {
  const L = myAddrs(), org = F('ad_org', false);
  return `<div class="rowx" style="justify-content:space-between"><h2 style="margin:0">常用地址</h2>${L.length > 1 ? `<button class="lnk" data-a="togf" data-arg="ad_org|0">${org ? '完成' : '整理'}</button>` : ''}</div>
  <div class="hint">${org ? '用“上移、下移”调顺序；“设为默认”的地址，新建通知单、订单地址时会自动填好。' : '像收货地址一样：新建、编辑、删除。发订单、发位置、发通知单时，点一下就能用。'}</div>
  ${L.length ? `<div class="grp">${addrRows(L, '|', org, false)}</div>` : empty('还没有常用地址')}
  ${btn(ic('plus', 18) + '新建地址', 'addrNew', '|', 'sec block')}`;
};
SHEETS.sendLoc = s => {
  const L = myAddrs(), ctx = s.id + '|' + (s.aid || ''), org = F('ad_org', false);
  return `<div class="rowx" style="justify-content:space-between"><h2 style="margin:0">发位置</h2>${L.length > 1 ? `<button class="lnk" data-a="togf" data-arg="ad_org|0">${org ? '完成' : '整理'}</button>` : ''}</div><div class="hint">点“发送”就发出去，对方点一下就能打开地图。地址存在你的常用地址里，想加几个加几个。</div>
  ${L.length ? `<div class="grp">${addrRows(L, ctx, org, true)}</div>` : empty('还没有常用地址', '点下面“新建地址”，以后一点就能发')}
  ${btn(ic('plus', 18) + '新建地址', 'addrNew', ctx, 'sec block')}`;
};

/* ---------- 四、身份证：正面、反面各一个框 ---------- */
function idSides(p) {
  p = p || {}; const L = p.idImgs || [];
  if (p.idFront || p.idBack) return { front: p.idFront || null, back: p.idBack || null };
  return { front: L[0] || null, back: L[1] || null };
}
function idBoxes(p) {
  const sd = idSides(p);
  const box = (side, id, label, hint) => {
    const m = id && D.media[id], has = !!(m && okImg(m.data));
    return `<button type="button" class="idbox ${has ? 'has' : ''}" data-a="pplPic" data-arg="${esc(p.id + '|id' + side)}" aria-label="${label}">${has ? `<img src="${m.data}" alt="${label}">` : `<span class="ip">${ic('image', 28, 1.8)}<b>${label}</b><span>${hint}</span></span>`}${has ? `<span class="tag">${label} · 点一下更换</span>` : ''}</button>`;
  };
  return `<div class="meta" style="margin-top:8px">身份证照片：正面、反面各拍一张（${sd.front && sd.back ? '已齐' : sd.front || sd.back ? '还缺' + (sd.front ? '反面' : '正面') : '还没有'}）</div><div class="idrow">${box('front', sd.front, '正面', '人像面，点这里拍照 / 选图')}${box('back', sd.back, '反面', '国徽面，点这里拍照 / 选图')}</div>`;
}

/* ---------- 五、求职者登录：名字、手机号之外，可以顺手填详细资料 ---------- */
function wLoginMore() {
  const open = !!F('wl_open', false), filled = ['wl_g', 'wl_age', 'wl_h', 'wl_w', 'wl_edu', 'wl_city', 'wl_want', 'wl_exp'].filter(k => F(k, '') !== '').length;
  if (!open) return `<button type="button" class="more" data-a="togf" data-arg="wl_open|0" aria-expanded="false"><span><b>补充更多资料</b><span class="meta">选填：性别、年龄、身高、学历、想做什么${filled ? '（已填 ' + filled + ' 项）' : ''}</span></span>${ic('down', 18, 2.4)}</button>`;
  return `<button type="button" class="more on" data-a="togf" data-arg="wl_open|0" aria-expanded="true"><span><b>补充更多资料</b><span class="meta">选填，以后也能改。点一下收起</span></span>${ic('up', 18, 2.4)}</button><div class="morebox">
  <div class="fld"><label>性别</label>${opts('wl_g', [['男', '男'], ['女', '女']], '')}</div>
  <div class="two">${fld('年龄', 'wl_age', { type: 'number', im: 'numeric', ph: '岁' })}${fld('身高（cm）', 'wl_h', { type: 'number', im: 'numeric', ph: 'cm' })}</div>
  <div class="two">${fld('体重（kg）', 'wl_w', { type: 'number', im: 'numeric', ph: 'kg' })}${fld('现居地', 'wl_city', { ph: '例如：东莞', max: 12 })}</div>
  <div class="fld"><label>学历</label>${opts('wl_edu', EDU.map(x => [x, x]), '')}</div>
  ${fld('想做什么', 'wl_want', { ph: '例如：电子厂普工、保安', max: 30 })}
  ${fld('工作经历', 'wl_exp', { area: true, rows: 2, max: 120, ph: '例如：电子厂 2 年、做过叉车' })}
  <div class="hint">这些资料只有你的中介能看到；报给企业时，企业要什么才给什么。</div></div>`;
}
function wLoginInfo() {
  const age = F('wl_age', ''), h = F('wl_h', ''), wt = F('wl_w', '');
  if (age !== '' && !(+age >= 14 && +age <= 80)) { toast('年龄请填 14～80'); return false; }
  if (h !== '' && !(+h >= 100 && +h <= 230)) { toast('身高请填 100～230'); return false; }
  if (wt !== '' && !(+wt >= 30 && +wt <= 200)) { toast('体重请填 30～200 公斤'); return false; }
  const city = F('wl_city', '').trim(), want = F('wl_want', '').trim(), exp = F('wl_exp', '').trim();
  if (bannedHit([city, want, exp].join(' '))) { toast('里面有不能出现的词，请改一下'); return false; }
  const o = { gender: F('wl_g', '') || null, age: age === '' ? null : +age, height: h === '' ? null : +h, weight: wt === '' ? null : +wt, edu: F('wl_edu', '') || null, city: city || null, want: want || '', exp: exp || null };
  return Object.keys(o).some(k => o[k]) ? o : null;
}
async function flushWInfo() {
  const w = sess.worker; if (!w || !w.info || !sess.wAgent || !D.agents[sess.wAgent]) return;
  const info = w.info, aid = sess.wAgent, pid = pplId(aid, w.phone);
  delete w.info; saveSess();
  const upd = Object.assign({}, info, { infoAt: T() });
  const r = await upsertPerson(aid, w.name, w.phone, 'worker', Object.assign({ consent: true, consentAt: T(), consentVia: 'worker' }, upd));
  D.people[pid] = Object.assign({}, D.people[pid] || {}, upd);
  try { await refreshInfo(pid, upd); } catch (e) { }
}

/* ---------- 六、企业订单页：招聘需求可以展开 / 收起（默认收起，页面先看进展） ---------- */
function reqFold(id, o, live, inner) {
  const open = !!(ui.reqOpen && ui.reqOpen[id]);
  const sm = [payTxt(o.pay), '返费 ' + feeTxt(o.fee), o.expireAt && !isExpired(o) ? '到 ' + fmtDate(o.expireAt) : isExpired(o) ? '已到期' : ''].filter(Boolean).join(' · ');
  return `<div class="grp"><button class="li" data-a="togReq" data-arg="${esc(id)}" aria-expanded="${open}"><span class="t"><b>招聘需求</b><span>${esc(open ? '点一下收起' : sm)}</span></span><span class="meta">${open ? '收起' : '展开'}</span>${ic(open ? 'up' : 'down', 18, 2.4)}</button></div>${open ? inner + (live ? `<div class="btns" style="margin-top:-4px">${btn('补充 / 修改需求', 'openEdit', id, 'sec sm')}</div>` : '') : ''}`;
}
Object.assign(ACT, { togReq: id => { ui.reqOpen = ui.reqOpen || {}; ui.reqOpen[id] = !ui.reqOpen[id]; render(); } });

/* ---------- 七、超报温馨提示：报名这么多了，还要加报吗？ ---------- */
const liveSigCount = oid => vals('signups').filter(g => g.orderId === oid && LIVE.includes(g.status)).length;
function spareWarn(c, n) {
  const o = D.orders[c.orderId]; if (!o) return '';
  const q = c.origQty || c.qty, lo = Math.max(1, Math.ceil(q * 0.1)), filled = countFilled(c.id), sp = spareOf(c.id).length;
  const newSp = Math.min(Math.max(0, filled + n - c.qty), Math.max(0, spareCap(c) - sp)); if (!newSp) return '';
  const total = sp + newSp, crowd = liveSigCount(o.id) >= Math.ceil(o.qty * 1.2);
  if (total <= lo && !crowd) return '';
  return `你已经报了 ${Math.min(filled + n, c.qty)} 个人（接了 ${c.qty} 个名额），超报${sp ? '已有 ' + sp + ' 个，再加就是' : '会有'} ${total} 个，建议超报 ${spareHint(c)} 个左右。${crowd ? '这张单所有中介报上来的人，已经比企业需要的多了。' : ''}超报太多，排不上的人会白等一场。`;
}
const spareNudge = (c, s) => {
  const lo = Math.max(1, Math.ceil((c.origQty || c.qty) * 0.1));
  return s.filled >= c.qty && s.spare >= lo ? `<br><b style="color:var(--bad-ink)">超报已经不少了。</b>再加之前想一想：报名这么多了，还需要加报吗？` : '';
};
function spareGate(kind, cid, n) {
  const c = D.claims[cid], key = kind + ':' + cid + ':' + n;
  if (ui.spOk === key) { ui.spOk = null; return false; }
  const w = c && spareWarn(c, n); if (!w) return false;
  ui.spStash = { form: ui.form, sheet: ui.sheet }; openSheet('spareAsk', { id: cid, n, kind, warn: w }); return true;
}
SHEETS.spareAsk = s => `<h2>报名这么多了，还要加报吗？</h2>${alertBox(esc(s.warn), 'w', 'alert')}
  <div class="hint">加报的人只在有人没到时才会顶上，没用上不算爽约，企业也看不到名单。</div>
  <div class="btns">${btn('再想想', 'spareBack', null, 'sec')}${btn('还要加报', 'spareYes', s.kind + '|' + s.id + '|' + s.n)}</div>`;
(function () {
  const p0 = ACT.pplPickGo, w0 = ACT.addwGo;
  ACT.pplPickGo = function (cid) {
    const a = A(); if (a) {
      const sel = myPeople(a).filter(p => F('pk_' + p.id, false));
      if (sel.length && !(needDeclare(sel) && !F('declare', false)) && spareGate('pplPick', cid, sel.length)) return;
    }
    return p0.apply(this, arguments);
  };
  ACT.addwGo = function (cid) {
    if (!F('wn', '').trim()) return toast('先写名字');
    if (spareGate('addw', cid, 1)) return;
    return w0.apply(this, arguments);
  };
})();
Object.assign(ACT, {
  spareBack: () => { const st = ui.spStash; ui.spStash = null; if (!st) return closeSheet(); ui.sheet = st.sheet; ui.form = st.form; render(); },
  spareYes: a => {
    const [kind, cid, n] = String(a).split('|'), st = ui.spStash; ui.spStash = null; if (!st) return closeSheet();
    ui.sheet = st.sheet; ui.form = st.form; ui.spOk = kind + ':' + cid + ':' + n;
    const f = kind === 'pplPick' ? ACT.pplPickGo : ACT.addwGo; render(); return f(cid);
  }
});

/* ---------- 八、收款方式：可以上传微信 / 支付宝收款码 ---------- */
(function () {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.id = 'imgpickQ'; i.hidden = true; document.body.appendChild(i);
  i.addEventListener('change', async () => {
    const f = (i.files || [])[0]; i.value = ''; if (!f) return;
    const a = A(); if (!a) return;
    const u = await shrinkImg(f, 900); if (!u) return toast('这张图片打不开或太大，换一张试试');
    const mid = 'q' + uid(); await put('media', mid, { agentId: a.id, kind: 'payqr', data: u, at: T() });
    const prev = F('pa_qr', ''); if (prev && prev !== (a.pay || {}).qr) await del('media', prev);
    ui.form.pa_qr = mid; render(); toast('收款码已选好，记得点“保存”');
  });
})();
const qrBox = a => {
  const id = F('pa_qr', (a.pay || {}).qr || ''), m = id && D.media[id], has = !!(m && okImg(m.data));
  return `<div class="fld"><label>收款码（选填，企业直接扫码付款）</label><div class="qrrow"><button type="button" class="idbox qr ${has ? 'has' : ''}" data-a="payQr" aria-label="上传收款码">${has ? `<img src="${m.data}" alt="收款码">` : `<span class="ip">${ic('image', 28, 1.8)}<b>上传收款码</b><span>${F('pa_t', 'bank') === 'alipay' ? '支付宝' : '微信'}里“收付款 → 二维码收款”截图</span></span>`}</button><div class="hint" style="flex:1">${has ? '已上传。点图片可以更换；下面的账号可以不填。' : '只放收款码，不要放身份证、银行卡照片。有收款码，下面的账号可以不填。'}</div></div>${has ? '<button type="button" class="lnk" style="color:var(--bad-ink)" data-a="payQrClear">去掉收款码</button>' : ''}</div>`;
};
(function () {
  const s0 = SHEETS.payacct;
  SHEETS.payacct = s => {
    const a = A(); if (!a) return ''; const t = F('pa_t', (a.pay || {}).type || 'bank');
    let h = s0(s);
    if (t === 'bank') return h;
    h = h.replace('<div class="fld"><label for="f-pa_a">', qrBox(a) + '<div class="fld"><label for="f-pa_a">');
    return h.replace('>微信号或绑定手机号</label>', '>微信号或绑定手机号（有收款码可不填）</label>').replace('>支付宝账号</label>', '>支付宝账号（有收款码可不填）</label>');
  };
})();
Object.assign(ACT, {
  openPayAcct: () => { const a = A(); openSheet('payacct', { form: a && a.pay ? { pa_t: a.pay.type, pa_n: a.pay.name, pa_a: a.pay.acct || '', pa_b: a.pay.bank || '', pa_qr: a.pay.qr || '' } : {} }); },
  payQr: () => { const el = document.getElementById('imgpickQ'); if (el) el.click(); },
  payQrClear: () => { ui.form.pa_qr = ''; ui.form.pa_noqr = true; render(); },
  payGo: async () => {
    const a = A(); if (!a) return; const t = F('pa_t', 'bank'), nm = F('pa_n', '').trim(), ac = F('pa_a', '').replace(/\s+/g, ''), bk = F('pa_b', '').trim();
    const qr = t === 'bank' ? '' : (F('pa_qr', '') || '');
    if (!nm) return toast('写上户名');
    if (!(t !== 'bank' && qr) && ac.length < 6) return toast(t === 'bank' ? '账号太短了' : '填账号，或者上传收款码');
    if (ac && t === 'bank' && !/^\d{12,19}$/.test(ac)) return toast('银行卡号是 12～19 位数字');
    if (!F('pa_ok', false)) return toast('请确认户名和实名一致');
    const old = a.pay, upd = { pay: { type: t, name: nm, acct: ac, bank: bk, qr: qr || null, at: T() } };
    if (old && ((old.acct || '') !== ac || (old.qr || '') !== qr)) {
      upd.payChangedAt = T();
      vals('statements').filter(x => x.agentId === a.id && ['sent', 'confirmed'].includes(x.status)).forEach(x => notify('ent', x.entId, '中介更换了收款方式', `${a.name} 更换了收款账号或收款码。打款前请先电话或当面核实本人，防止被冒充。`, 'n-pay-' + x.id + '-' + T(), false, { stmt: x.id }));
    }
    if (old && old.qr && old.qr !== qr && D.media[old.qr]) await del('media', old.qr);
    await patch('agents', a.id, upd); closeSheet(); toast('已保存');
  }
});

/* =====================================================================
   九、信任靠记录长出来：到岗率 → 接单额度 / 门槛；连续没到 → 冻结
   ===================================================================== */
function outcomesOf(aid) { return vals('signups').filter(g => g.agentId === aid && ['arrived', 'noshow'].includes(g.status)).sort((x, y) => (x.confirmedAt || 0) - (y.confirmedAt || 0)); }
function relOf(a) {
  const L = a ? outcomesOf(a.id) : [], n = L.length, arr = L.filter(g => g.status === 'arrived').length;
  return { n, arr, rate: n ? Math.round(100 * arr / n) : null };
}
function frozenInfo(a) {
  if (!a) return null; const last = outcomesOf(a.id).slice(-3);
  if (last.length < 3 || !last.every(g => g.status === 'noshow')) return null;
  const at = last[2].confirmedAt || 0, until = at + 7 * DAY;
  if (T() >= until || (a.thawAt && a.thawAt >= at)) return null;
  return { at, until };
}
function relCap(a) { const r = relOf(a); if (r.n < 5) return 10; return r.rate >= 85 ? 10 : r.rate >= 70 ? 6 : 3; }
function relNote(a) { const r = relOf(a), c = relCap(a); return c < 10 && r.n >= 5 ? `（到岗率 ${r.rate}%，暂时每单最多 ${c} 人；回到 85% 以上自动恢复）` : ''; }
const frozenBanner = a => { const f = frozenInfo(a); return f ? alertBox(`最近连续 3 个人没到岗，接新单暂停到 ${fmtDate(f.until)}。已经接的单照常做；想提前解除，请联系运营说明情况。`, 'b', 'alert') : ''; };
function gateBlock(a, o) {
  const g = o && o.gate; if (!g || !g.rate) return ''; const r = relOf(a);
  if (r.n < 3) return `这张单要求到岗率 ${g.rate}% 以上。你的记录还不够：先在别的单子带到岗 3 个人，就能看到自己的到岗率了。`;
  return r.rate < g.rate ? `这张单要求到岗率 ${g.rate}% 以上，你现在是 ${r.rate}%。` : '';
}
const gateRow = (o, a) => o && o.gate && o.gate.rate ? li('接单门槛', `到岗率 ${o.gate.rate}% 以上` + (a && gateBlock(a, o) ? ' ' + chip('你暂时不够', 'w') : ' ' + chip('你可以接', 'g'))) : '';
(function () {
  const pc0 = poolCard;
  poolCard = function (o, a) {
    let h = pc0(o, a);
    const extra = (o.gate && o.gate.rate ? ' ' + chip('到岗率 ≥' + o.gate.rate + '%', 'i') : '') + ((o.topUntil || 0) > T() ? ' ' + chip('置顶', 'v') : '');
    return extra ? h.replace('一手单</span>', '一手单</span>' + extra) : h;
  };
  const cg0 = ACT.claimGo;
  ACT.claimGo = function (id) {
    const a = A(), o = D.orders[id];
    if (a && a.cert === 'verified') {
      const f = frozenInfo(a); if (f) return toast('连续 3 人没到岗，接新单暂停到 ' + fmtDate(f.until) + '，可联系运营申诉');
      const gb = o && gateBlock(a, o); if (gb) return toast(gb, 4500);
    }
    return cg0.apply(this, arguments);
  };
  const am0 = agentMe;
  agentMe = function (a) {
    const r = relOf(a), c = relCap(a), row = `<div class="grp"><div class="li"><span class="t"><b>接单额度</b><span>${r.n >= 3 ? '到岗率 ' + r.rate + '%（' + r.arr + '/' + r.n + '）' : '到岗记录还不够 3 条'} · 每单最多 ${c} 个人${c < 10 ? '，到 85% 以上恢复' : ''}。记录越好，越能接返费高的单。</span></span></div></div>`;
    return am0(a).replace('<div class="grp"><button class="li" data-a="openPayAcct">', row + frozenBanner(a) + '<div class="grp"><button class="li" data-a="openPayAcct">');
  };
})();
Object.assign(ACT, {
  opsThaw: async id => { const a = D.agents[id]; if (!a) return; await patch('agents', id, { thawAt: T() }); notify('agent', id, '运营已解除冻结', '你可以继续接新单了。请注意核实好求职者再报名。', null, false, {}); toast('已解冻'); }
});
SHEETS.gate = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const cur = (o.gate && o.gate.rate) || 0;
  return `<h2>接单门槛</h2><div class="hint">只让到岗率高的中介接这张单。到岗率 = 他带来的人里，你确认到岗的比例。记录少于 3 条的新中介，先在别的单子积累记录。</div>
  <div class="opts">${[[0, '不限'], [70, '到岗率 ≥ 70%'], [80, '到岗率 ≥ 80%'], [90, '到岗率 ≥ 90%']].map(([v, t]) => `<button type="button" class="op ${cur === v ? 'on' : ''}" data-a="gateSet" data-arg="${s.id}|${v}">${t}</button>`).join('')}</div>
  <div class="hint">门槛越高，能接的中介越少，但来的人更靠谱。已经接了这张单的中介不受影响。</div>`;
};
Object.assign(ACT, {
  openGate: id => openSheet('gate', { id }),
  gateSet: async a => { const [id, v] = String(a).split('|'), o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return; await patch('orders', id, { gate: +v ? { rate: +v } : null }); closeSheet(); toast(+v ? '已设置：到岗率 ' + v + '% 以上才能接' : '已取消门槛'); },
  topGo: async id => {
    const o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return; const on = (o.topUntil || 0) > T();
    await patch('orders', id, { topUntil: on ? null : T() + 3 * DAY }); toast(on ? '已取消置顶' : '已置顶 3 天（测试期免费，正式版按天收费）');
  }
});
const reqTools = o => `<div class="grp"><button class="li" data-a="openGate" data-arg="${esc(o.id)}"><span class="t"><b>接单门槛</b><span>${o.gate && o.gate.rate ? '到岗率 ' + o.gate.rate + '% 以上才能接' : '不限，谁都能接'}</span></span>${ic('chevR', 18)}</button></div>`;
function reqFold(id, o, live, inner) {
  const open = !!(ui.reqOpen && ui.reqOpen[id]);
  const sm = [payTxt(o.pay), '返费 ' + feeTxt(o.fee), o.expireAt && !isExpired(o) ? '到 ' + fmtDate(o.expireAt) : isExpired(o) ? '已到期' : ''].filter(Boolean).join(' · ');
  return `<div class="grp"><button class="li" data-a="togReq" data-arg="${esc(id)}" aria-expanded="${open}"><span class="t"><b>招聘需求</b><span>${esc(open ? '点一下收起' : sm)}</span></span><span class="meta">${open ? '收起' : '展开'}</span>${ic(open ? 'up' : 'down', 18, 2.4)}</button></div>${open ? inner + (live && o.status === 'open' ? reqTools(o) : '') + (live ? `<div class="btns" style="margin-top:-4px">${btn('补充 / 修改需求', 'openEdit', id, 'sec sm')}</div>` : '') : ''}`;
}

/* =====================================================================
   十、转名额给同行（企业同意才生效）
   ===================================================================== */
const activeClaims = aid => vals('claims').filter(c => c.agentId === aid && c.status === 'active').length;
function xferTargets(c) {
  const o = D.orders[c.orderId], me = A(); if (!o || !me) return [];
  return vals('agents').filter(b => b.id !== me.id && b.cert === 'verified' && !b.banned && !isBlocked(o.id, b.id) && !blocksEnt(b.id, o.entId) && !frozenInfo(b) && !tierBlock(b, o) && !gateBlock(b, o) && activeClaims(b.id) < (b.vip ? 20 : 5)).sort((x, y) => (relOf(y).rate || 0) - (relOf(x).rate || 0));
}
SHEETS.xfer = s => {
  const c = D.claims[s.id], o = c && D.orders[c.orderId]; if (!c || !o) return '';
  const free = c.qty - countFilled(c.id), L = xferTargets(c), to = F('xf_to', ''), q = Math.min(free, +F('xf_q', 1) || 1);
  return `<h2>转给同行</h2><div class="hint">「${esc(o.title)}」你接了 ${c.qty} 个，还有 ${free} 个没报满的名额可以转给别的中介。转出去后，对方自己报名、自己对账，和你无关；要企业同意才生效。</div>
  <div class="fld"><label>转几个</label><div class="opts">${Array.from({ length: Math.min(free, 8) }, (_, i) => i + 1).map(n => `<button type="button" class="op ${q === n ? 'on' : ''}" data-a="setf" data-arg="xf_q|${n}">${n} 个</button>`).join('')}</div></div>
  <div class="fld"><label>转给谁</label>${L.length ? `<div class="grp">${L.map(b => { const r = relOf(b); return `<button type="button" class="li" data-a="setf" data-arg="xf_to|${esc(b.id)}"><span class="t"><b>${esc(b.name)}</b><span>${CERT_CHIP(b) ? '已认证' : ''}${r.n >= 3 ? ' · 到岗率 ' + r.rate + '%' : ' · 新中介'}</span></span><span class="ck ${to === b.id ? 'on' : ''}">${to === b.id ? ic('check', 14, 3.2) : ''}</span></button>`; }).join('')}</div>` : empty('暂时没有合适的同行', '对方要已认证、没被这家企业移出、没被冻结')}</div>
  ${fld('想对企业说（选填）', 'xf_note', { ph: '例如：我手上人满了，这位同行有现成的人', max: 40 })}
  ${btn('提交给企业', 'xferGo', s.id, 'block', !to || !free)}`;
};
Object.assign(ACT, {
  openXfer: cid => openSheet('xfer', { id: cid, form: { xf_q: '1' } }),
  xferGo: async cid => {
    const c = D.claims[cid], me = A(), to = D.agents[F('xf_to', '')], o = c && D.orders[c.orderId]; if (!c || !me || !to || !o) return toast('先选一位同行');
    const free = c.qty - countFilled(cid), q = Math.min(free, +F('xf_q', 1) || 1); if (q < 1) return toast('没有可转的名额');
    if (vals('xfers').some(x => x.cid === cid && x.status === 'pending')) return toast('这单已经有一个转单在等企业回复');
    const note = F('xf_note', '').trim(); if (bannedHit(note)) return toast('里面有不能出现的词');
    const id = 'x' + uid();
    await put('xfers', id, { oid: o.id, cid, from: me.id, to: to.id, qty: q, note, status: 'pending', at: T() });
    notify('ent', o.entId, `${me.name} 想把名额转给同行`, `「${o.title}」：${me.name} 想把 ${q} 个名额转给 ${to.name}${note ? '，说：' + note : ''}。同意后，${to.name} 会成为这张单的接单中介。`, null, false, { oid: o.id });
    say(o.id, `你申请把 ${q} 个名额转给 ${to.name}，等企业回复`, null, me.id);
    closeSheet(); toast('已提交，等企业同意');
  },
  xferYes: async id => {
    const x = D.xfers[id], e = E(); if (!x || x.status !== 'pending') return; const o = D.orders[x.oid]; if (!o || !e || o.entId !== e.id) return;
    const c = D.claims[x.cid], to = D.agents[x.to], from = D.agents[x.from];
    const fail = async why => { await patch('xfers', id, { status: 'cancelled', note2: why }); if (from) notify('agent', from.id, '转单没有成功', `「${o.title}」转给 ${to ? to.name : '同行'} 的申请已失效：${why}`, null, false, { oid: o.id }); toast('这个转单已失效：' + why); };
    if (!c || c.status !== 'active' || !to || !from) return fail('接单状态变了');
    const q = Math.min(x.qty, c.qty - countFilled(c.id)); if (q < 1) return fail('这些名额已经被报满了');
    if (isBlocked(o.id, to.id) || blocksEnt(to.id, o.entId) || to.banned || frozenInfo(to)) return fail('对方现在不能接这张单');
    const t = T(), ncid = 'c' + uid();
    await patch('claims', c.id, Object.assign({ qty: c.qty - q }, c.origQty ? { origQty: Math.max(c.qty - q, c.origQty - q) } : {}));
    await put('claims', ncid, { orderId: o.id, entId: o.entId, agentId: to.id, qty: q, createdAt: t, deadline: t + DAY, status: 'active', lockedPay: c.lockedPay, lockedFee: c.lockedFee, xfrom: from.id });
    await patch('xfers', id, { status: 'done', doneAt: t, qty: q, cid2: ncid });
    notify('agent', from.id, '企业同意了转单', `「${o.title}」：${q} 个名额已转给 ${to.name}。之后这些名额的报名、对账都算 ${to.name}。`, null, false, { oid: o.id });
    notify('agent', to.id, '你接到一个转来的名额', `${o.entName}「${o.title}」：${q} 个名额，24 小时内报名。返费按企业原来的条件，由你自己对账。`, null, false, { oid: o.id });
    say(o.id, `企业同意了转单：${q} 个名额已转给 ${to.name}`, null, from.id); say(o.id, `你接了 ${q} 个名额（企业同意的转单）`, null, to.id);
    toast('已同意，名额转过去了');
  },
  xferNo: async id => {
    const x = D.xfers[id], e = E(); if (!x || x.status !== 'pending') return; const o = D.orders[x.oid]; if (!o || !e || o.entId !== e.id) return;
    await patch('xfers', id, { status: 'rejected', doneAt: T() });
    notify('agent', x.from, '企业没同意转单', `「${o.title}」：企业没有同意把名额转给 ${(D.agents[x.to] || {}).name || '同行'}，名额还是你的。`, null, false, { oid: o.id }); toast('已拒绝');
  },
  xferCancel: async id => { const x = D.xfers[id]; if (!x || x.status !== 'pending' || x.from !== (A() || {}).id) return; await patch('xfers', id, { status: 'cancelled' }); toast('已撤回转单申请'); }
});
const xferBoxEnt = oid => {
  const L = vals('xfers').filter(x => x.oid === oid && x.status === 'pending'); if (!L.length) return '';
  return `<div class="card stack"><b>转单申请</b>${L.map(x => { const f = D.agents[x.from] || {}, t = D.agents[x.to] || {}, r = relOf(t); return `<div class="wk" style="flex-wrap:wrap"><div class="t"><b>${esc(f.name)} → ${esc(t.name)}</b><span>${x.qty} 个名额 · ${t.cert === 'verified' ? '对方已认证' : '对方未认证'}${r.n >= 3 ? ' · 到岗率 ' + r.rate + '%' : ' · 新中介'}${x.note ? ' · ' + esc(x.note) : ''}</span></div><div class="ac">${btn('不同意', 'xferNo', x.id, 'sec sm')}${btn('同意', 'xferYes', x.id, 'sm')}</div></div>`; }).join('')}<div class="hint">同意后，对方成为这张单的接单中介，之后的报名和对账都和他单独算。</div></div>`;
};
const xferBoxAgent = c => {
  const x = vals('xfers').find(y => y.cid === c.id && y.status === 'pending'); if (!x) return '';
  return alertBox(`你申请转给 ${esc((D.agents[x.to] || {}).name || '同行')} 的 ${x.qty} 个名额，等企业回复。<div style="margin-top:8px">${btn('撤回', 'xferCancel', x.id, 'sm sec')}</div>`, 'i', 'clock');
};
(function () {
  const e0 = entOrderPage, c0 = claimPage;
  entOrderPage = function (id) { const h = e0(id), b = xferBoxEnt(id); return b ? h.replace('<div class="card stack">', b + '<div class="card stack">') : h; };
  claimPage = function (cid) {
    let h = c0(cid); const c = D.claims[cid]; if (!c || c.agentId !== (A() || {}).id || c.status !== 'active') return h;
    const free = c.qty - countFilled(cid), pend = xferBoxAgent(c);
    const btnX = free >= 1 && !pend ? `<button class="lnk" data-a="openXfer" data-arg="${esc(cid)}">名额太多、人手不够？转给同行 ›</button>` : '';
    return h.replace('<div class="card stack">', pend + '<div class="card stack">') + (btnX ? '<div style="text-align:center;margin:6px 0 14px">' + btnX + '</div>' : '');
  };
})();

/* =====================================================================
   十一、防私下换联系方式跳单：发联系方式前提醒一次，留痕给运营
   ===================================================================== */
const CONTACT_RE = /(?<!\d)1[3-9]\d{9}(?!\d)|(?:微信|薇信|威信|vx|v信|wx|weixin|qq|扣扣|加我|私聊我|线下|私下)/i;
const maskNums = t => String(t || '').replace(/(?<!\d)(1[3-9]\d)\d{6}(\d{2})(?!\d)/g, '$1******$2').slice(0, 60);
SHEETS.contactGuard = s => `<h2>先别急着私下联系</h2>${alertBox('你要发的消息里有手机号或“微信 / 私下”这类字眼。<br>在平台里沟通有记录，对账、守信率、纠纷核实都靠它；私下联系出了问题，平台没法替你证明，也不保护。', 'w', 'alert')}
  <div class="hint">求职者的号码，企业要联系时通过“请中介联系 / 开放号码”，每次都有记录。如果只是普通沟通，可以直接发送。</div>
  <div class="btns">${btn('改一改', 'cgBack', null, 'sec')}${btn('仍要发送', 'cgSend')}</div>`;
Object.assign(ACT, {
  cgBack: () => { const st = ui.cgStash; ui.cgStash = null; if (!st) return closeSheet(); ui.sheet = st.sheet; ui.form = st.form; render(); },
  cgSend: () => { const st = ui.cgStash; ui.cgStash = null; if (!st) return closeSheet(); ui.sheet = st.sheet; ui.form = st.form; ui.cgOk = true; render(); return ACT.chatSend(); }
});
(function () {
  const cs0 = ACT.chatSend;
  ACT.chatSend = async function () {
    const txt = String(F('cmsg', '') || '').trim();
    const nv = nav(), top = nv && nv[nv.length - 1];
    if (txt && CONTACT_RE.test(txt) && top && (top.p === 'chat' || top.p === 'dm')) {
      if (!ui.cgOk) { ui.cgStash = { form: ui.form, sheet: ui.sheet }; return openSheet('contactGuard', {}); }
      ui.cgOk = false;
      const oid = String(top.id).split('|')[0], o = D.orders[oid] || {};
      try { await add('tickets', { type: 'report', fromRole: 'system', fromId: myId(), fromName: (myName() || '') + '（系统自动记录）', orderId: oid, orderTitle: o.title || '', entName: o.entName || '', reason: '私下联系', text: '发送了联系方式并选择仍发送：' + maskNums(txt), status: 'open', createdAt: T() }); } catch (e) { }
    }
    return cs0.apply(this, arguments);
  };
})();

/* =====================================================================
   十二、企业经办人（子账号）：主账号管人，经办人只做被允许的事
   ===================================================================== */
const STAFF_ROLES = { hr: ['经办人', '可以发单、回复、确认到岗；不能撤单、确认对账、管理人员'], view: ['只读', '只能查看进展，不能操作'] };
const curStaff = () => { const e = E(); return e && sess.role === 'ent' && sess.staff ? (e.staff || []).find(x => x.id === sess.staff) || null : null; };
const staffRow = e => `<button class="li" data-a="openStaff"><span class="t"><b>经办人</b><span>${(e.staff || []).length ? (e.staff || []).map(x => esc(x.name)).join('、') : '让同事一起管订单，各自用自己的手机号登录'}</span></span><span class="meta">${(e.staff || []).length} 人</span>${ic('chevR', 18)}</button>`;
(function () {
  const em1 = entMe;
  entMe = function (e) { return em1(e).replace('<button class="li" data-a="openVerifyE">', staffRow(e) + '<button class="li" data-a="openVerifyE">'); };
  const ev0 = entView;
  entView = function () {
    const r = ev0(), st = curStaff(); if (!st || !Array.isArray(r)) return r;
    r[0] = `<div class="alert i">${ic('user', 18)}<div>你现在以经办人「${esc(st.name)}」的身份在看（${STAFF_ROLES[st.role][0]}）。${esc(STAFF_ROLES[st.role][1])}。<div style="margin-top:8px">${btn('退出这个身份', 'staffExit', null, 'sm sec')}</div></div></div>` + r[0];
    return r;
  };
})();
SHEETS.staff = s => {
  const e = E(); if (!e) return ''; const L = e.staff || [], role = F('sf_role', 'hr');
  return `<h2>经办人</h2><div class="hint">主账号可以加同事当经办人。经办人用自己的手机号登录同一个企业，所有操作都留记录；主账号随时可以停用。（测试版用“用他的身份看看”模拟。）</div>
  ${L.length ? `<div class="grp">${L.map(x => `<div class="li" style="flex-wrap:wrap"><span class="t" style="flex:1 1 100%;min-width:0"><b>${esc(x.name)} ${chip(STAFF_ROLES[x.role][0], x.role === 'view' ? '' : 'i')}</b><span>${esc(x.phone)}</span></span><div class="orgbar" style="flex:1 1 100%;margin-top:4px"><button class="btn sm sec" data-a="staffAs" data-arg="${esc(x.id)}">用他的身份看看</button><button class="btn sm sec" data-a="staffRole" data-arg="${esc(x.id)}">改成${x.role === 'view' ? '经办人' : '只读'}</button><button class="btn sm sec" data-a="staffDel" data-arg="${esc(x.id)}">移除</button></div></div>`).join('')}</div>` : empty('还没有经办人')}
  ${sech('添加经办人')}<div class="card stack qa"><div class="qa2 two"><input class="in" id="f-sf_name" data-f="sf_name" maxlength="10" placeholder="名字" value="${esc(F('sf_name', ''))}" autocomplete="off"><input class="in" id="f-sf_phone" data-f="sf_phone" inputmode="numeric" maxlength="11" placeholder="手机号" value="${esc(F('sf_phone', ''))}" autocomplete="off"></div>
  <div class="opts">${Object.entries(STAFF_ROLES).map(([k, v]) => `<button type="button" class="op ${role === k ? 'on' : ''}" data-a="setf" data-arg="sf_role|${k}">${v[0]}</button>`).join('')}</div><div class="hint">${esc(STAFF_ROLES[role][1])}。</div>${btn(ic('plus', 18) + '添加', 'staffAdd', null, 'block')}</div>`;
};
async function saveStaff(list) { const e = E(); if (!e) return; await patch('ents', e.id, { staff: list }); e.staff = list; }
Object.assign(ACT, {
  openStaff: () => openSheet('staff', { form: { sf_role: 'hr' } }),
  staffAdd: async () => {
    const e = E(); if (!e) return; const nm = F('sf_name', '').trim(), ph = F('sf_phone', '').trim();
    if (!nm) return toast('先写名字'); if (!isPhone(ph)) return toast('手机号要 11 位');
    if ((e.staff || []).some(x => x.phone === ph)) return toast('这个手机号已经添加过了');
    if ((e.staff || []).length >= 10) return toast('最多 10 位经办人');
    await saveStaff((e.staff || []).concat([{ id: 'sf' + uid(), name: nm, phone: ph, role: F('sf_role', 'hr'), at: T() }]));
    ui.form.sf_name = ''; ui.form.sf_phone = ''; render(); toast('已添加');
  },
  staffDel: async id => { const e = E(); if (!e) return; await saveStaff((e.staff || []).filter(x => x.id !== id)); if (sess.staff === id) { sess.staff = null; saveSess(); } render(); toast('已移除'); },
  staffRole: async id => { const e = E(); if (!e) return; await saveStaff((e.staff || []).map(x => x.id === id ? Object.assign({}, x, { role: x.role === 'view' ? 'hr' : 'view' }) : x)); render(); },
  staffAs: id => { sess.staff = id; saveSess(); ui.sheet = null; ui.nav.ent = []; ui.tab.ent = 'orders'; render(); toast('现在以经办人身份在看'); },
  staffExit: () => { sess.staff = null; saveSess(); render(); toast('已回到主账号'); }
});
const VIEW_OK = /^(role|tab|back|openGrp|gLiveTog|grpJump|closeSheet|openMsgs|openRoute|tipOff|setf|togf|logout|noop|filter|seg|goOrder|goStmt|goClaim|openOrder|openChat|openDm|openNote|cardOpen|openMembers|openCredit|openProfile|noteGo|kpGo|openPic|openImg|openPcard|pcAct|openNoticeView|openFavs|openFollows|openPhone|chatSum|clock|togReq|qfill|openPlus|openGask|ntD|ntT|spareBack|openNotices|openAddrBook|staffExit|openDmMore|resetAsk|togProd|openRoles)$/;
const HR_DENY = new Set(['openCancel', 'cancelGo', 'stmtOk', 'openDispute', 'disputeGo', 'openKick', 'openKickMany', 'kickGo', 'kickManyGo', 'unkickGo', 'rejoinYes', 'rejoinNo', 'openStaff', 'staffAdd', 'staffDel', 'staffRole', 'staffAs', 'openVerifyE', 'verifyGo', 'blockAgent', 'xferYes', 'xferNo', 'gateSet', 'topGo']);
Object.keys(ACT).forEach(k => {
  const f = ACT[k]; if (typeof f !== 'function' || f.__sg) return;
  const g = function () {
    const st = curStaff();
    if (st && (st.role === 'view' ? !VIEW_OK.test(k) : HR_DENY.has(k))) return toast(st.role === 'view' ? '你是“只读”经办人，不能操作，需要主账号来做' : '这一步需要主账号来做');
    return f.apply(this, arguments);
  }; g.__sg = true; ACT[k] = g;
});

/* =====================================================================
   十三、求职者端留存：出勤记录 + 连续到岗
   ===================================================================== */
(function () {
  const wm0 = workerMine;
  workerMine = function () {
    const h = wm0(), list = mySigs().filter(g => g.status === 'arrived').sort((x, y) => (y.confirmedAt || 0) - (x.confirmedAt || 0));
    const all = mySigs().filter(g => ['arrived', 'noshow'].includes(g.status)).sort((x, y) => (y.confirmedAt || 0) - (x.confirmedAt || 0));
    let streak = 0; for (const g of all) { if (g.status === 'arrived') streak++; else break; }
    const ents = new Set(list.map(g => g.entId || (D.orders[g.orderId] || {}).entId)).size;
    const card = `<div class="card stack"><div class="rowx"><div class="sp"><b>我的出勤</b><div class="meta">到岗记录是你自己的，换中介也带得走（正式版）</div></div>${streak >= 2 ? chip('连续到岗 ' + streak + ' 次', 'g') : ''}</div>
    <div class="kp"><div><div class="n num">${list.length}</div><div class="l">已到岗</div></div><div><div class="n num">${ents}</div><div class="l">合作过的企业</div></div><div><div class="n num">${all.length ? Math.round(100 * list.length / all.length) + '%' : '--'}</div><div class="l">到岗率</div></div></div>
    ${list.length ? `<div class="grp">${list.slice(0, 5).map(g => { const o = D.orders[g.orderId] || {}; return `<div class="li"><span class="t"><b>${esc(o.title || '岗位')}</b><span>${esc(o.entName || '')}</span></span><span class="meta">${fmtDate(g.confirmedAt || g.createdAt)}</span></div>`; }).join('')}</div>` : '<div class="hint">到岗后，企业确认一次，这里记一次。记录好，中介会优先带你去好岗位。</div>'}</div>`;
    return h.replace(/<div class="(stack|empty)"/, card + '<div class="$1"');
  };
})();
