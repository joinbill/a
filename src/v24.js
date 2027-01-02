/* =====================================================================
   第七版第七轮
   - 群设置 / 邀请进群 只管整个群；每条招聘自己有“设置”（谁能看、推广、海报、改内容）
   - 邀请海报：整个群一张，每条招聘一张；带二维码、扫码步骤、邀请码，返费和联系方式不上海报
   - 企业一次同意 / 不同意多家进群申请
   - 扫海报进来，加入后直接定位到那条招聘
   ===================================================================== */

/* 写进数据库后，页面里的数据要隔一小会儿才跟上；要读刚写的东西，先等它跟上 */
const waitUntil = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 1500)) { if (f()) return true; await new Promise(r => setTimeout(r, 50)); } return !!f(); };

/* ---------- 每条招聘的“谁能看”小标签、设置弹层 ---------- */
const visChip = o => { const k = visState(o); return k === 'some' ? ' ' + chip(`指定 ${o.visTo.length} 家`) : k === 'core' ? ' ' + chip('核心先看') : ''; };

SHEETS.postSet = s => {
  const e = E(), o = D.orders[s.id]; if (!e || !o) return '';
  const k = visState(o), vt = k === 'some' ? `只有你选的 ${o.visTo.length} 家能看` : k === 'core' ? `核心中介先看，还剩 ${leftTxt(o.priorityUntil)}` : '群里的中介都能看';
  const off = !o.pub && promoOff(o);
  const row = (t, sub, ac) => `<div class="wk"><div class="t"><b>${t}</b><span>${sub}</span></div><div class="ac">${ac}</div></div>`;
  return `<h2>这条招聘的设置</h2><div class="hint">「${esc(o.title)}」${areaOf(o) ? ' · ' + esc(areaOf(o)) : ''} · 招 ${o.qty} 人。下面只管这一条；整个群的设置在群页右上角的“群设置”。</div>
  <div class="grp">
    ${row('谁能看', vt, btn('改', 'grpVisOpen', o.id, 'sm sec'))}
    ${row('推广到群外', o.pub ? '已推广：群外的中介能在“单子”里看到（看不到联系方式）' : off ? '这个群不是“开放”的，不能推广' : '现在只有群里的中介看得到', btn(o.pub ? '取消推广' : '推广', 'grpPromote', o.id, 'sm sec', off ? 'aria-disabled="true"' : ''))}
    ${row('海报', '做成带二维码的图，发到微信群、朋友圈', btn('做海报', 'openPoster', o.id, 'sm sec'))}
    ${canPostPub(o.id) ? row('招聘内容', '改工资、人数、说明', btn('改', 'openEdit', o.id, 'sm sec')) : ''}
    ${row('标签', o.tag ? '现在是“' + esc(o.tag) + '”' : '用城市或品牌区分招聘，比如“深圳站”', btn(o.tag ? '改' : '加', 'openTag', o.id, 'sm sec'))}
    ${grpLive(o) && !o.stopNew ? row('刷新', refreshWait(o) ? '刚发（或刚刷新）不久，' + leftTxt(T() + refreshWait(o)) + '后才能再刷新' : '推到群里最新，再招 7 天；不会新增一条', btn('刷新', 'postRefresh', o.id, 'sm sec', refreshWait(o) ? 'aria-disabled="true"' : '')) : ''}
    ${canPostPub(o.id) && grpLive(o) ? (o.stopNew ? row('重新招', '现在不再招新人，已接的照常做', btn('重新招', 'openEndPost', o.id, 'sm sec')) : row('下架', liveClaims(o.id).length ? '不再招新人，已接的照常做。不算撤单' : '这条不再招人，收起来。不算撤单', btn('下架', 'openEndPost', o.id, 'sm sec'))) : ''}
  </div>`;
};

/* ---------- 海报：用画布直接画成图片 ---------- */
const PFONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC","Source Han Sans SC",sans-serif';
const posterCache = {};
function pWrap(g, s, maxW, font, maxLines) {
  g.font = font; const out = [];
  String(s == null ? '' : s).split(/\r?\n/).forEach(par => {
    let cur = '';
    for (const ch of Array.from(par)) { if (cur && g.measureText(cur + ch).width > maxW && !/[，。、；：！？）」』】》”’…\/]/.test(ch)) { out.push(cur); cur = ch; } else cur += ch; }   /* 标点不放在行首 */
    out.push(cur);
  });
  if (maxLines && out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].replace(/.?$/, '…'); }
  return out;
}
function pRR(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* 海报版式：圆角渐变头图 + 头像压边 + 名称 + 说明 + 分隔线 + 左下品牌和扫码说明 + 右下二维码
   sp: {label, head:[名称], name, initial, bio:[], blocks:[{t:'p'|'rows'|'chips'|'box'}], steps:[], qr, code, scan:[], codeNote, foot} */
function qrDots(g, m, x, y, sc) {
  const n = m.length, inF = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  g.fillStyle = '#16191C';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c] && !inF(r, c)) { g.beginPath(); g.arc(x + c * sc + sc / 2, y + r * sc + sc / 2, sc * 0.5, 0, 7); g.fill(); }
  [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([r0, c0]) => {
    const fx = x + c0 * sc, fy = y + r0 * sc;
    /* 定位块保持方正：圆角的定位块有些扫码软件认不出，数据点才用圆点 */
    g.fillStyle = '#16191C'; g.fillRect(fx, fy, 7 * sc, 7 * sc);
    g.fillStyle = '#fff'; g.fillRect(fx + sc, fy + sc, 5 * sc, 5 * sc);
    g.fillStyle = '#16191C'; g.fillRect(fx + 2 * sc, fy + 2 * sc, 3 * sc, 3 * sc);
  });
}
function posterDraw(sp) {
  const W = 750, M = 20, HH = 300, HR = 46, X0 = 64, IW = W - 2 * X0, AD = 190;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = 200;
  const run = (g, dry, L) => {
    let y = 0;
    const txt = (s, x, yy, size, color, weight, align) => { if (dry) return; g.font = `${weight || 400} ${size}px ${PFONT}`; g.fillStyle = color; g.textAlign = align || 'left'; g.textBaseline = 'top'; g.fillText(s, x, yy); };
    const para = (s, size, color, weight, lh, maxLines, align) => {
      const ls = pWrap(g, s, IW, `${weight || 400} ${size}px ${PFONT}`, maxLines);
      ls.forEach((l, i) => txt(l, align === 'center' ? W / 2 : X0, y + i * lh + (lh - size) / 2, size, color, weight, align));
      y += ls.length * lh; return ls.length;
    };
    const rule = () => { if (!dry) { g.fillStyle = '#ECECEC'; g.fillRect(X0, y, IW, 2); } y += 30; };
    if (!dry) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, L.H);
      /* 头图：深绿渐变，右上深、左下浅，加几圈淡淡的装饰 */
      g.save(); pRR(g, M, M, W - 2 * M, HH, HR); g.clip();
      const gr = g.createLinearGradient(M, M + HH, W - M, M); gr.addColorStop(0, '#3DB885'); gr.addColorStop(.5, '#138A5B'); gr.addColorStop(1, '#0A3B2C');
      g.fillStyle = gr; g.fillRect(M, M, W - 2 * M, HH);
      const rg = g.createRadialGradient(M + 120, M + HH, 10, M + 120, M + HH, 380); rg.addColorStop(0, 'rgba(255,255,255,.22)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.fillRect(M, M, W - 2 * M, HH);
      g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 2;
      [150, 230, 310].forEach(r => { g.beginPath(); g.arc(W - M - 70, M + 40, r, 0, 7); g.stroke(); });
      g.restore();
    }
    txt(sp.label, M + 44, M + 44, 26, 'rgba(255,255,255,.92)', 500);
    /* 头像：白圈 + 绿底首字，压在头图下沿 */
    const ax = X0 + AD / 2, ay = M + HH - 130 + AD / 2;
    if (!dry) {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ax, ay, AD / 2 + 9, 0, 7); g.fill();
      const ag = g.createLinearGradient(ax - AD / 2, ay + AD / 2, ax + AD / 2, ay - AD / 2); ag.addColorStop(0, '#07C160'); ag.addColorStop(1, '#0E7A4B');
      g.fillStyle = ag; g.beginPath(); g.arc(ax, ay, AD / 2, 0, 7); g.fill();
    }
    txt(Array.from(sp.initial || sp.head[0] || '企')[0], ax, ay - 46, 92, '#fff', 700, 'center');
    y = ay + AD / 2 + 34;
    /* 名称 */
    pWrap(g, sp.head[0], IW, `700 56px ${PFONT}`, 2).forEach(l => { txt(l, X0, y, 56, '#1F2329', 700); y += 70; });
    /* 邀请码行：像“某某号”那样的灰字 */
    if (sp.code) {
      g.font = `400 28px ${PFONT}`; let cx = X0 + g.measureText('邀请码：').width;
      txt('邀请码：', X0, y + 4, 28, '#9AA0A6', 400);
      Array.from(sp.code).forEach(c => { g.font = `700 34px ${PFONT}`; txt(c, cx, y, 34, '#1F2329', 700); cx += g.measureText(c).width + 5; });
      y += 56;
    }
    (sp.bio || []).forEach(b => { pWrap(g, b, IW, `400 30px ${PFONT}`, 2).forEach(l => { txt(l, X0, y, 30, '#3C4043', 400); y += 46; }); });
    y += 18; rule();
    /* 内容块 */
    sp.blocks.forEach(b => {
      if (b.t === 'p') { para(b.s, b.size || 28, b.color || '#333', b.w || 400, b.lh || 42, b.max); y += b.gap == null ? 14 : b.gap; }
      else if (b.t === 'rows') { b.rows.forEach(r => { const ls = pWrap(g, r, IW - 30, `400 28px ${PFONT}`, 2); if (!dry) { g.fillStyle = '#07C160'; g.beginPath(); g.arc(X0 + 8, y + 21, 6, 0, 7); g.fill(); } ls.forEach((l, i) => txt(l, X0 + 30, y + i * 42 + 7, 28, '#333', 400)); y += ls.length * 42 + 6; }); y += 8; }
      else if (b.t === 'chips') { let x = X0, h = 44; b.items.forEach(t => { g.font = `400 24px ${PFONT}`; const w = g.measureText(t).width + 30; if (x + w > X0 + IW) { x = X0; y += h + 10; } if (!dry) { g.fillStyle = '#E8F8EF'; pRR(g, x, y, w, h, 22); g.fill(); } txt(t, x + 15, y + 9, 24, '#06A050', 400); x += w + 10; }); y += h + 18; }
      else if (b.t === 'box') {
        const ls = pWrap(g, b.s, IW - 44, `400 27px ${PFONT}`, b.max || 9), h = ls.length * 41 + 40;
        if (!dry) { g.fillStyle = '#F5F6F7'; pRR(g, X0, y, IW, h, 16); g.fill(); }
        ls.forEach((l, i) => txt(l, X0 + 22, y + 20 + i * 41 + 7, 27, '#333', 400)); y += h + 18;
      }
    });
    /* 怎么加入 */
    if (sp.steps && sp.steps.length) {
      if (sp.blocks.length) rule();
      sp.steps.forEach((s, i) => {
        const ls = pWrap(g, s, IW - 58, `400 26px ${PFONT}`, 3), h = Math.max(ls.length * 38, 38);
        if (!dry) { g.strokeStyle = '#07C160'; g.lineWidth = 2.5; g.beginPath(); g.arc(X0 + 16, y + 19, 15, 0, 7); g.stroke(); }
        txt(String(i + 1), X0 + 16, y + 7, 21, '#07A150', 700, 'center');
        ls.forEach((l, j) => txt(l, X0 + 52, y + j * 38 + 5, 26, '#4A4F55', 400)); y += h + 12;
      });
      y += 8;
    }
    rule();
    /* 底部：左边品牌和扫码说明，右边二维码 */
    const m = sp.qr ? QR.matrix(sp.qr) : null;
    if (m) {
      const n = m.length, sc = Math.max(5, Math.floor(280 / n)), qs = n * sc, qx = W - X0 - qs + 6, top = y;
      const lw = qx - X0 - 30;
      const pillW = 232, pillH = 60, scanLs = pWrap(g, (sp.scan || ['微信扫一扫']).join('，'), lw, `400 28px ${PFONT}`, 4), leftH = pillH + 20 + scanLs.length * 42;
      const ly = top + Math.max(0, (qs - leftH) / 2);
      if (!dry) {
        g.fillStyle = '#07C160'; pRR(g, X0, ly, pillW, pillH, 30); g.fill();
        g.fillStyle = '#fff'; pRR(g, X0 + 14, ly + 14, 32, 32, 9); g.fill();
        g.fillStyle = '#07C160'; g.beginPath(); g.arc(X0 + 30, ly + 30, 7, 0, 7); g.fill();
        qrDots(g, m, qx, top, sc);
      }
      txt('中介招聘平台', X0 + 58, ly + 14, 27, '#fff', 700);
      scanLs.forEach((l, i) => txt(l, X0, ly + pillH + 20 + i * 42, 28, '#6B7075', 400));
      y = top + qs + 14;
    }
    if (sp.codeNote) { para(sp.codeNote, 23, '#9AA0A6', 400, 34, 2, 'center'); }
    y += 14;
    (sp.foot || []).forEach(f => { pWrap(g, f, W - 2 * X0, `400 23px ${PFONT}`).forEach(l => { txt(l, W / 2, y, 23, '#9AA0A6', 400, 'center'); y += 34; }); });
    return { H: y + 40 };
  };
  const L0 = run(cv.getContext('2d'), true, {});
  cv.width = W; cv.height = L0.H; const g = cv.getContext('2d');
  run(g, false, L0);
  return cv.toDataURL('image/png');
}

const posterPubOrders = e => vals('orders').filter(o => o.entId === e.id && o.pub && o.status === 'open' && grpLive(o)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
function posterGroupSpec(e, inv, tok) {
  const ps = gPromoOK(e) && !inv ? posterPubOrders(e) : [], g = gateOf(e), need = e.codeAsk || g.lvl > 0 && !g.auto;
  const blocks = [];
  if (ps.length) {
    blocks.push({ t: 'p', s: `正在招聘（群外也能看到的）`, size: 25, color: '#888', lh: 36, gap: 8 });
    blocks.push({ t: 'rows', rows: ps.slice(0, 3).map(o => [o.title, areaOf(o), `招 ${o.qty} 人`].filter(Boolean).join(' · ')) });
    if (ps.length > 3) blocks.push({ t: 'p', s: `还有 ${ps.length - 3} 条…`, size: 25, color: '#888', lh: 36 });
  } else blocks.push({ t: 'p', s: '加入后能看到群里在招的全部招聘，点一下就能报名。', size: 28, color: '#333', lh: 42 });
  const sp = {
    label: '企业招聘群 · 邀请你加入', head: [e.name], initial: Array.from(e.name)[0], sub: e.verify === 'verified' ? '已通过平台核验的企业' : '',
    bio: [e.verify === 'verified' ? '已通过平台核验的企业 · 招聘群' : '企业招聘群', '招聘信息直接发在群里，点一下就能报名'],
    scan: ['微信扫一扫', `加入「${e.name}」的招聘群`],
    blocks, qr: inviteLink(entCode(e)), code: entCode(e), codeNote: codeLine(e),
    steps: ['微信扫一扫上面的二维码', '用「中介」身份打开，没有账号先注册' + (g.lvl > 0 ? `（进群要求：${gateText(e)}）` : ''), need ? '点“加入群”，等企业同意后看招聘、点“接这单”报名' : '点“加入群”，看招聘、点“接这单”报名'],
    foot: ['群里只有企业能发消息，中介之间互相看不到'],
  };
  if (inv) {   /* 专属邀请：给某一位中介的，只能用一次 */
    sp.label = `专属邀请 · 给「${inv.label}」`; sp.qr = inviteLink(tok); sp.code = tok;
    sp.bio = [sp.bio[0], '这是专门给你做的邀请，只能用一次'];
    sp.codeNote = `只能用一次 · ${Math.max(1, Math.ceil((inv.exp - T()) / DAY))} 天内有效 · 用它进群，不用再等企业同意`;
    sp.blocks = [{ t: 'p', s: '进群后，能看到群里在招的招聘，点一下“接这单”就能报名。', size: 28, color: '#333', lh: 42 }];
    sp.steps = ['微信扫一扫上面的二维码', '用「中介」身份打开，没有账号先注册', '点“加入群”，进群后看招聘、点“接这单”报名'];
    sp.foot = ['请不要转发：链接用过一次就失效', '群里只有企业能发消息，中介之间互相看不到'];
  }
  return sp;
}
function posterPostSpec(o) {
  const e = D.ents[o.entId], tg = tagList(o).slice(0, 8);
  const raw = postOf(o).replace(PHONE_RE, '').replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  const left = Math.max(0, orderLeft(o)), g = gateOf(e);
  const blocks = [];
  if (tg.length) blocks.push({ t: 'chips', items: tg });
  blocks.push({ t: 'box', s: maskFeeText(raw) || o.title, max: 10 });
  blocks.push({ t: 'p', s: '返费、联系方式：认证中介加入群、接单后可见', size: 24, color: '#888', lh: 34, gap: 4 });
  return {
    label: `${e.name} · 正在招聘`, head: [o.title], initial: Array.from(e.name)[0], sub: [areaOf(o), `招 ${o.qty} 人`, `还剩 ${left} 个名额`].filter(Boolean).join(' · '),
    bio: [e.name, [areaOf(o), `招 ${o.qty} 人`, `还剩 ${left} 个名额`].filter(Boolean).join(' · ')],
    scan: ['微信扫一扫', `加入「${e.name}」的群`],
    blocks, qr: inviteLink(entCode(e), o.id), code: entCode(e), codeNote: codeLine(e),
    steps: ['微信扫一扫上面的二维码', '用「中介」身份打开，加入这家企业的群' + (g.lvl > 0 ? `（进群要求：${gateText(e)}）` : ''), `在群里找到「${o.title}」，点“接这单”报名`],
    foot: ['海报上的内容所有看到海报的人都能看到', '群里只有企业能发消息，中介之间互相看不到'],
  };
}
function posterUrl(spec) {
  const key = JSON.stringify(spec);
  if (!posterCache[key]) { const ks = Object.keys(posterCache); if (ks.length > 6) delete posterCache[ks[0]]; try { posterCache[key] = posterDraw(spec); } catch (er) { posterCache[key] = ''; } }
  return posterCache[key];
}
const posterOf = oid => { const e = E(); if (!e) return null;
  if (/^inv:/.test(oid || '')) { const tok = oid.slice(4), inv = (e.invs || {})[tok]; if (!inv) return null; return { e, o: null, inv, tok, url: posterUrl(posterGroupSpec(e, inv, tok)) }; } const o = oid ? D.orders[oid] : null; if (oid && (!o || o.entId !== e.id)) return null; return { e, o, url: posterUrl(o ? posterPostSpec(o) : posterGroupSpec(e)) }; };
SHEETS.poster = s => {
  const p = posterOf(s.id); if (!p) return '';
  const { e, o, url, inv, tok } = p;
  return `<h2>${o ? '这条招聘的海报' : inv ? '专属邀请海报' : '邀请海报'}</h2><div class="hint">${o ? '发到微信群、朋友圈，想招的中介扫一扫就能进群看这条。' : inv ? `只发给「${esc(inv.label)}」，他扫一扫就能进群，用一次就失效。` : '发给你合作的中介，或者打印贴出来，扫一扫就能加入你的招聘群。'}</div>
  ${url ? `<div class="pstw"><img class="pst" src="${url}" alt="${o ? '招聘海报' : '邀请海报'}"></div>` : '<div class="alert">海报画不出来，请换个浏览器再试，或者直接复制邀请话术。</div>'}
  ${url ? btn('保存图片', 'posterSave', o ? o.id : inv ? 'inv:' + tok : '', 'block') : ''}${btn('复制邀请话术', o ? 'posterCopy' : inv ? 'pinvCopy' : 'grpCopyInvite', o ? o.id : inv ? tok : null, 'sec block')}
  <div class="hint">手机上也可以直接长按图片保存。${o ? '海报上有这条招聘的内容，不含返费和联系方式。' : ''}测试站的链接只有你自己能打开；部署到自己的网址后，别人才能扫。</div>`;
};

Object.assign(ACT, {
  openPostSet: oid => openSheet('postSet', { id: oid }),
  openPoster: oid => openSheet('poster', { id: oid || '' }),
  openGrpPoster: () => openSheet('poster', { id: '' }),
  posterCopy: oid => { const e = E(), o = D.orders[oid]; if (!e || !o) return; copyText(`「${o.title}」${areaOf(o) ? '（' + areaOf(o) + '）' : ''}招 ${o.qty} 人，${e.name} 的招聘群里在招。用微信打开 ${inviteLink(entCode(e), o.id)} 就能加入，邀请码 ${entCode(e)}。`); },
  posterSave: async oid => {
    const p = posterOf(oid); if (!p || !p.url) return toast('海报还没画好');
    const name = (p.o ? p.o.title : p.inv ? '专属邀请-' + p.inv.label : p.e.name + '招聘群') + '-海报.png', fname = 'poster-' + (p.tok || entCode(p.e)) + (p.o ? '-' + p.o.id : '') + '.png';   /* 普通浏览器里中文文件名可能丢，换成英文数字的 */
    const b = atob(p.url.split(',')[1]), u8 = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
    const blob = new Blob([u8], { type: 'image/png' });
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename: name, data: blob }); return toast('图片已保存'); }
    } catch (er) { if (er && er.code === 'declined') return; }
    try { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = fname; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 15000); toast('已开始保存；手机上如果没反应，请长按图片保存', 3600); }
    catch (er) { toast('请长按图片保存'); }
  },
});

/* 邀请页：加一个“邀请海报”按钮，原来的“复制邀请话术”退成次要按钮 */
(function () {
  const i1 = SHEETS.grpInvite;
  SHEETS.grpInvite = function () {
    const h = i1.apply(this, arguments); if (!h) return h;
    return h.replace(/<button class="btn block" data-a="grpCopyInvite"/, btn('做邀请海报 · 带说明和二维码', 'openGrpPoster', null, 'block') + '<button class="btn sec block" data-a="grpCopyInvite"');
  };
})();

/* 扫海报进来：加入后直接定位到那条招聘 */
(function () {
  const j1 = ACT.grpJoin;
  ACT.grpJoin = async function () {
    const r = await j1.apply(this, arguments);
    const oid = ui.pendPost, a = A();
    if (oid) {
      ui.pendPost = null;
      const o = D.orders[oid];
      if (o && a && sess.role === 'agent' && await waitUntil(() => isMember(a.id, o.entId)) && ordSeen(o, a)) { ui.gLive = false; ui.gJump = oid; render(); }
    }
    return r;
  };
})();

/* ---------- 企业：一次同意 / 不同意多家进群申请 ---------- */
(function () {
  const r1 = greqRowsHTML;
  greqRowsHTML = function (eid) {
    const h = r1(eid), list = greqPending(eid); if (!h || list.length < 2) return h;
    const sel = ui.greqSel || {}, n = list.filter(r => sel[r.aid]).length;
    const parts = h.split('<div class="wk" style="flex-wrap:wrap">');
    const rows = parts.slice(1).map(seg => { const m = seg.match(/data-a="grpApprove" data-arg="([^"]+)"/), aid = m ? m[1] : ''; return `<div class="wk" style="flex-wrap:wrap"><button type="button" class="selk${sel[aid] ? ' on' : ''}" data-a="greqTog" data-arg="${esc(aid)}" aria-label="选中这家">${sel[aid] ? '✓' : ''}</button>` + seg; });
    const dis = n ? '' : 'aria-disabled="true"';
    const bar = `<div class="gsel"><button class="lnk" data-a="greqAll">${n === list.length ? '取消全选' : '全选'}</button><span class="meta">已选 ${n} 家</span><span class="gbr">${btn('不同意', 'greqBatch', 'no', 'sm sec', dis)}${btn('同意', 'greqBatch', 'yes', 'sm', dis)}</span></div>`;
    return parts[0].replace(/<div class="grp">$/, bar + '<div class="grp">') + rows.join('');
  };
})();
Object.assign(ACT, {
  greqTog: aid => { ui.greqSel = ui.greqSel || {}; ui.greqSel[aid] = !ui.greqSel[aid]; render(); },
  greqAll: () => { const e = E(); if (!e) return; const list = greqPending(e.id), all = list.every(r => (ui.greqSel || {})[r.aid]); ui.greqSel = {}; if (!all) list.forEach(r => { ui.greqSel[r.aid] = true; }); render(); },
  greqBatch: async k => {
    const e = E(); if (!e) return; const sel = ui.greqSel || {}, ids = greqPending(e.id).map(r => r.aid).filter(aid => sel[aid]);
    if (!ids.length) return toast('先勾选要处理的中介');
    let ok = 0;
    const want = k === 'yes' ? 'approved' : 'rejected';
    for (const aid of ids) { await (k === 'yes' ? ACT.grpApprove(aid) : ACT.grpReject(aid)); if (await waitUntil(() => { const r = greqOf(e.id, aid); return r && r.status === want; })) ok++; }
    ui.greqSel = {}; render();
    toast(`${k === 'yes' ? '已同意' : '已回复不同意'} ${ok} 家` + (ok < ids.length ? `，${ids.length - ok} 家没处理成（可能被移出过）` : ''), 3200);
  },
});
