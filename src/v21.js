/* =====================================================================
   第七版第四轮
   - 邀请码生成二维码：中介用微信扫一扫，直接打开“加入企业群”
   - 私聊里点“关于「订单」”可以看这条招聘的全文
   - 私聊底部的待办条（到岗确认、对账、收款）按“企业 × 中介”这一对汇总，不只看当前这一单
   ===================================================================== */

/* ---------- 二维码生成（字节模式，纠错等级 M，版本 1–10，够放一条网址） ---------- */
const QR = (function () {
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], NB = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const bit = (x, i) => ((x >>> i) & 1) !== 0;
  const rawModules = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const na = Math.floor(v / 7) + 2; r -= (25 * na - 10) * na - 55; if (v >= 7) r -= 36; } return r; };
  const dataCw = v => Math.floor(rawModules(v) / 8) - ECC[v] * NB[v];
  const gmul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; };
  const rsDiv = deg => { const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1; for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = gmul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = gmul(root, 2); } return r; };
  const rsRem = (data, div) => { const r = new Array(div.length).fill(0); data.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); }); return r; };
  const utf8 = s => Array.from(unescape(encodeURIComponent(s)), c => c.charCodeAt(0));

  function matrix(text) {
    const bytes = utf8(text); let ver = 0;
    for (let v = 1; v <= 10; v++) if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dataCw(v) * 8) { ver = v; break; }
    if (!ver) return null;
    const bits = [], push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(4, 4); push(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => push(b, 8));
    const cap = dataCw(ver) * 8; push(0, Math.min(4, cap - bits.length)); push(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) push(pad, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
    const nb = NB[ver], eccLen = ECC[ver], raw = Math.floor(rawModules(ver) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDiv(eccLen), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const len = shortLen - eccLen + (i < nShort ? 0 : 1), dat = data.slice(k, k + len); k += len; const ecc = rsRem(dat, div); if (i < nShort) dat.push(0); blocks.push(dat.concat(ecc)); }
    const out = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= nShort) out.push(b[i]); });

    const size = ver * 4 + 17, mod = [], fn = [];
    for (let y = 0; y < size; y++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    const setFn = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const pos = ALIGN[ver], n = pos.length;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0))) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setFn(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    const drawFormat = mask => {
      const d = mask; let rem = d; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bs = ((d << 10) | rem) ^ 0x5412;
      for (let i = 0; i <= 5; i++) setFn(8, i, bit(bs, i)); setFn(8, 7, bit(bs, 6)); setFn(8, 8, bit(bs, 7)); setFn(7, 8, bit(bs, 8));
      for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(bs, i));
      for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(bs, i));
      for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(bs, i));
      setFn(8, size - 8, true);
    };
    drawFormat(0);
    if (ver >= 7) { let rem = ver; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25); const bs = (ver << 12) | rem; for (let i = 0; i < 18; i++) { const c = bit(bs, i), a = size - 11 + i % 3, b = Math.floor(i / 3); setFn(a, b, c); setFn(b, a, c); } }
    for (let i = 0, right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert; if (!fn[y][x] && i < out.length * 8) { mod[y][x] = bit(out[i >>> 3], 7 - (i & 7)); i++; } }
    }
    const applyMask = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { if (fn[y][x]) continue; let inv; switch (m) { case 0: inv = (x + y) % 2 === 0; break; case 1: inv = y % 2 === 0; break; case 2: inv = x % 3 === 0; break; case 3: inv = (x + y) % 3 === 0; break; case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break; case 5: inv = x * y % 2 + x * y % 3 === 0; break; case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break; default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0; } if (inv) mod[y][x] = !mod[y][x]; } };
    const penalty = () => {
      let r = 0;
      const line = get => { let run = 1, last = get(0), hist = [get(0) ? 1 : 0]; for (let i = 1; i < size; i++) { const c = get(i); if (c === last) { run++; if (run === 5) r += 3; else if (run > 5) r++; } else { run = 1; last = c; } hist.push(c ? 1 : 0); }
        const s = hist.join(''); for (const pat of ['10111010000', '00001011101']) { let k = -1; while ((k = s.indexOf(pat, k + 1)) >= 0) r += 40; } };
      for (let y = 0; y < size; y++) line(i => mod[y][i]); for (let x = 0; x < size; x++) line(i => mod[i][x]);
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) r += 3; }
      let dark = 0; mod.forEach(row => row.forEach(c => { if (c) dark++; })); const tot = size * size; r += (Math.ceil(Math.abs(dark * 20 - tot * 10) / tot) - 1) * 10;
      return r;
    };
    let best = 0, bestP = 1e9;
    for (let m = 0; m < 8; m++) { applyMask(m); drawFormat(m); const p = penalty(); if (p < bestP) { bestP = p; best = m; } applyMask(m); }
    applyMask(best); drawFormat(best);
    return mod;
  }
  /* 画成一张 PNG 图（data: 地址），长按能保存 */
  function dataUrl(text, target) {
    const m = matrix(text); if (!m) return '';
    const n = m.length, sc = Math.max(3, Math.floor((target || 240) / (n + 8))), px = (n + 8) * sc;
    const cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, px, px); g.fillStyle = '#000';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) g.fillRect((x + 4) * sc, (y + 4) * sc, sc, sc);
    return cv.toDataURL('image/png');
  }
  return { matrix, dataUrl };
})();

/* ---------- 邀请链接、扫码进来 ---------- */
const SITE_ART = 'https://claude.ai/artifact/HAz8JYUGeDhcexo6TL2J1a';   /* 测试站（嵌在 Claude 里打开时用这个地址） */
function inviteLink(code, oid) {
  let framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed) return SITE_ART + '#join-' + code + (oid ? '-' + oid : '');
  return String(location.href || '').split(/[?#]/)[0] + '?join=' + encodeURIComponent(code) + (oid ? '&post=' + encodeURIComponent(oid) : '');
}
(function () {
  let code = '';
  let post = '';
  try { const sp = new URLSearchParams(location.search), q = sp.get('join'); const h = String(location.hash || '').match(/^#join-([A-Za-z0-9]+)(?:-([A-Za-z0-9]+))?$/); code = q || (h ? h[1] : ''); post = sp.get('post') || (h && h[2]) || ''; } catch (e) {}
  if (code) { ui.pendJoin = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20); if (post) ui.pendPost = String(post).replace(/[^A-Za-z0-9]/g, '').slice(0, 30); }
})();
/* 扫码进来的一定是中介：切到中介，直接弹出“加入企业群”，邀请码已填好 */
(function () {
  const r0 = render;
  render = function () {
    if (ui.pendJoin && ready && COLS.every(n => got[n]) && !seeding && vals('agents').length && vals('ents').length) {   /* 等数据都到齐、首次装演示数据结束后再弹，不然会被“装数据”清掉 */
      if (sess.role !== 'agent') { sess.role = 'agent'; try { saveSess(); } catch (e) {} }
      if (sess.agent && D.agents[sess.agent]) {
        const c = ui.pendJoin; ui.pendJoin = null;
        ui.tab.agent = 'chats'; ui.nav.agent = [];
        ui.sheet = { k: 'grpJoin' }; ui.form = { jcode: c };
      } else if (!ui.joinTip) { ui.joinTip = 1; setTimeout(() => toast('先点一下你是哪家中介，选好后会自动打开“加入企业群”', 4200), 500); }
    }
    return r0.apply(this, arguments);
  };
  const j0 = SHEETS.grpJoin;
  SHEETS.grpJoin = function () {
    const h = j0.apply(this, arguments), c = String((ui.form || {}).jcode || '').trim().toUpperCase(), e = c && vals('ents').find(x => entCode(x) === c);
    return e ? h.replace('<div class="hint">', `<div class="alert g">${ic('check', 18)}<div>扫到的是「<b>${esc(e.name)}</b>」的招聘群，点下面“加入”就行。</div></div><div class="hint">`) : h;
  };
  const i0 = SHEETS.grpInvite;
  SHEETS.grpInvite = function () {
    const h = i0.apply(this, arguments), e = E(); if (!h || !e) return h;
    const link = inviteLink(entCode(e)), img = QR.dataUrl(link, 220);
    const box = img ? `<div class="qrbox"><img src="${img}" alt="邀请二维码" width="200" height="200"><div class="meta">让中介用微信扫一扫，直接加入「${esc(e.name)}」的群。长按图片可以保存</div><div class="meta qrl">${esc(link)}</div></div>` : '';
    return h.replace(/(<button[^>]*data-a="grpCopyInvite")/, box + '$1');
  };
})();
Object.assign(ACT, {
  grpCopyInvite: () => { const e = E(); if (!e) return; copyText(`邀请你加入「${e.name}」的招聘群：用微信打开 ${inviteLink(entCode(e))} 就能直接加入（也可以进“消息”点“加入企业群”，输入邀请码 ${entCode(e)}）。进群后能直接看到我们的招聘，点“接这单”就能报名。`, '已复制，发给合作的中介吧'); },
});

/* ---------- 私聊里点“关于「订单」”：看这条招聘的全文 ---------- */
SHEETS.postInfo = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const isE = sess.role === 'ent', a = A(), claimed = !isE && a && liveClaims(o.id).some(c => c.agentId === a.id);
  return `<h2>${esc(postLabel(o))}</h2><div class="piBox"><div class="mc fpc">${postInner(o, { maskPhone: !isE && !claimed })}</div></div>
  <div class="btns">${s.cur === o.id ? '' : btn('聊这一单', 'dmFocus', o.id + '|' + s.aid, 'block')}${isE ? btn('看这单的报名', 'goOrder', o.id, 'sec block') : ''}${btn('关闭', 'closeSheet', null, 'sec block')}</div>`;
};
Object.assign(ACT, {
  openPostInfo: a => { const [oid, aid] = String(a).split('|'), n = nav(), t = n[n.length - 1]; if (!D.orders[oid]) return; openSheet('postInfo', { id: oid, aid, cur: t && t.p === 'dm' ? String(t.id).split('|')[0] : '' }); },
});

/* ---------- 待办条：这一对之间所有订单里最要紧的一件 ---------- */
(function () {
  const t0 = todoOf;
  todoOf = function (oid, aid) {
    const d0 = t0.apply(this, arguments); if (d0) return d0;
    const o = D.orders[oid]; if (!o || !aid) return null;
    for (const x of pairOrders(o.entId, aid)) { if (x.id === oid) continue; const d = t0.call(this, x.id, aid); if (d) { d.s = (d.s ? d.s + ' · ' : '') + '「' + esc(x.title) + '」'; return d; } }
    return null;
  };
})();
