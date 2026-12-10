/* =====================================================================
   第十四批（12-10）：消息管理
   消息列表：左滑 → 置顶 / 隐藏；右上“管理”多选，批量置顶 / 隐藏。
     隐藏只是不在列表里显示；对方再发新消息，它会自己回来。聊天记录不会被删。
   对话里：长按一条消息 → 删除（只删我这边）/ 多选 / 复制。
     订单卡、必看卡、通知单、改价记录等“订单记录”不能删。
   这些偏好存在服务器上（meta/cv-角色-id），换手机、换电脑也一样。
   ===================================================================== */
const CVW = 144;                                    // 左滑露出的两个按钮的总宽度
const cvDoc = () => { const id = myId(); return id ? 'cv-' + sess.role + '-' + id : null; };
const cvPrefs = () => { const k = cvDoc(); return (k && D.meta[k]) || {}; };
async function cvSave(upd) { const k = cvDoc(); if (!k) return; await put('meta', k, Object.assign({}, D.meta[k] || {}, upd)); }
const cvKey = c => c.oid + '|' + (c.aid || '');
const cvKeyOf = (act, arg) => act === 'openChat' ? arg + '|' : (sess.role === 'ent' ? arg : arg + '|' + myId());

/* ---------- 一、消息列表 ---------- */
(function () {
  const cv0 = convs;
  convs = function () {
    const P = cvPrefs(), pin = P.pin || {}, hide = P.hide || {};
    return cv0.apply(this, arguments)
      .filter(c => { const h = hide[cvKey(c)]; return !(h && (!c.last || c.last.createdAt <= h)); })     // 隐藏的：有新消息才回来
      .sort((x, y) => ((pin[cvKey(y)] ? 1 : 0) - (pin[cvKey(x)] ? 1 : 0)) || ((y.last ? y.last.createdAt : 0) - (x.last ? x.last.createdAt : 0)));
  };
  const cp0 = chatsPage;
  chatsPage = function () {
    let h = cp0.apply(this, arguments);
    const P = cvPrefs(), pin = P.pin || {}, sel = ui.cvSel, vis = convs();
    h = h.replace(/<button class="cv" data-a="(openDm|openChat)" data-arg="([^"]*)">([\s\S]*?)<\/button>/g, (m, act, arg, inner) => {
      const k = cvKeyOf(act, arg), pinned = !!pin[k], on = sel && sel[k];
      const inner2 = pinned ? inner.replace('<b><span>', '<b><span>' + ic('pin', 13) + ' ') : inner;
      const row = sel
        ? `<button class="cv" data-a="cvPick" data-arg="${esc(k)}">${inner2}</button>`
        : `<button class="cv" data-a="${act}" data-arg="${arg}">${inner2}</button>`;
      return `<div class="cvw ${ui.cvOpen === k && !sel ? 'open' : ''} ${pinned ? 'pin' : ''} ${on ? 'picked' : ''}" data-ck="${esc(k)}">${sel ? `<button class="ckb" data-a="cvPick" data-arg="${esc(k)}" aria-label="选择"><span class="ck ${on ? 'on' : ''}">${on ? ic('check', 14, 3) : ''}</span></button>` : `<div class="cvact"><button class="cvb p" data-a="cvPin" data-arg="${esc(k)}">${pinned ? '取消置顶' : '置顶'}</button><button class="cvb h" data-a="cvHide" data-arg="${esc(k)}">隐藏</button></div>`}${row}</div>`;
    });
    const mg = vis.length ? `<button class="lnk" data-a="${sel ? 'cvDone' : 'cvManage'}">${sel ? '完成' : '管理'}</button>` : '';
    h = h.replace(/(<button class="bell"[\s\S]*?<\/button>)/, '<div class="rowx" style="gap:0;flex:none">' + mg + '$1</div>');
    if (vis.length && !sel) h = h.replace(/(<div class="grp">)(<div class="cvw)/, '<div class="hint" style="margin:-4px 2px 0">左滑一行：置顶或隐藏</div>$1$2');
    return h;
  };
  /* 选择模式的底栏：替换底部的标签栏 */
  const wrapView = (name, get, set) => { const f0 = get(); set(function () { const r = f0.apply(this, arguments); return cvBottom(r); }); };
  wrapView('agentView', () => agentView, f => { agentView = f; });
  wrapView('entView', () => entView, f => { entView = f; });
  function cvBottom(r) {
    if (!ui.cvSel || ui.tab[sess.role] !== 'chats' || (ui.nav[sess.role] || []).length) return r;
    const vis = convs(), keys = vis.map(cvKey), n = keys.filter(k => ui.cvSel[k]).length, all = keys.length > 0 && n === keys.length, pin = cvPrefs().pin || {};
    const allPinned = n > 0 && keys.filter(k => ui.cvSel[k]).every(k => pin[k]);
    return [r[0], `<div class="selbar"><button class="btn sec sm" data-a="cvAll" ${keys.length ? '' : 'disabled'}>${all ? '取消全选' : '全选 ' + keys.length}</button><span class="n">已选 <b>${n}</b></span><button class="btn sec sm" data-a="cvPinSel" ${n ? '' : 'disabled'}>${allPinned ? '取消置顶' : '置顶'}</button><button class="btn sm" data-a="cvHideSel" ${n ? '' : 'disabled'}>隐藏</button></div>`];
  }
  /* 离开消息页就退出选择模式 */
  const tab0 = ACT.tab, back0 = ACT.back;
  ACT.tab = function () { ui.cvSel = null; ui.cvOpen = null; ui.msgSel = null; return tab0.apply(this, arguments); };
  ACT.back = function () { ui.msgSel = null; return back0.apply(this, arguments); };
})();
Object.assign(ACT, {
  cvManage: () => { ui.cvSel = {}; ui.cvOpen = null; render(); },
  cvDone: () => { ui.cvSel = null; render(); },
  cvPick: k => { if (!ui.cvSel) return; if (ui.cvSel[k]) delete ui.cvSel[k]; else ui.cvSel[k] = 1; render(); },
  cvAll: () => { const keys = convs().map(cvKey); const all = keys.every(k => ui.cvSel && ui.cvSel[k]); ui.cvSel = {}; if (!all) keys.forEach(k => { ui.cvSel[k] = 1; }); render(); },
  cvPin: async k => { const pin = Object.assign({}, cvPrefs().pin || {}); if (pin[k]) delete pin[k]; else pin[k] = T(); ui.cvOpen = null; await cvSave({ pin }); toast(pin[k] ? '已置顶' : '已取消置顶'); },
  cvHide: async k => { const hide = Object.assign({}, cvPrefs().hide || {}); hide[k] = T(); ui.cvOpen = null; await cvSave({ hide }); toast('已隐藏。对方有新消息，会自己回来'); },
  cvPinSel: async () => {
    const ks = Object.keys(ui.cvSel || {}); if (!ks.length) return;
    const pin = Object.assign({}, cvPrefs().pin || {}), allP = ks.every(k => pin[k]);
    ks.forEach(k => { if (allP) delete pin[k]; else pin[k] = T(); }); ui.cvSel = null; await cvSave({ pin }); toast(allP ? '已取消置顶' : '已置顶 ' + ks.length + ' 个');
  },
  cvHideSel: async () => {
    const ks = Object.keys(ui.cvSel || {}); if (!ks.length) return;
    const hide = Object.assign({}, cvPrefs().hide || {}); ks.forEach(k => { hide[k] = T(); }); ui.cvSel = null; await cvSave({ hide }); toast('已隐藏 ' + ks.length + ' 个。对方有新消息，会自己回来');
  }
});
/* 左滑：手指横着拖，露出“置顶 / 隐藏” */
(function () {
  let el = null, sx = 0, sy = 0, dir = 0, base = 0, swipedAt = 0;
  const btnOf = w => w.querySelector(':scope>.cv');
  root0.addEventListener('pointerdown', e => {
    el = null; const w = e.target.closest('.cvw'); if (!w || ui.cvSel || e.target.closest('.cvact')) return;
    el = w; sx = e.clientX; sy = e.clientY; dir = 0; base = w.classList.contains('open') ? -CVW : 0;
  });
  root0.addEventListener('pointermove', e => {
    if (!el) return; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!dir) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) dir = 1; else { if (Math.abs(dy) > 12) el = null; return; } }
    const b = btnOf(el); if (!b) return; b.style.transition = 'none'; b.style.transform = `translateX(${Math.max(-CVW, Math.min(0, base + dx))}px)`;
  });
  const end = () => {
    if (!el) return; const w = el; el = null; if (!dir) return;
    const b = btnOf(w), x = b ? parseFloat((b.style.transform.match(/-?[\d.]+/) || [0])[0]) : 0;
    if (b) { b.style.transition = ''; b.style.transform = ''; }
    ui.cvOpen = x < -CVW / 2 ? w.dataset.ck : (ui.cvOpen === w.dataset.ck ? null : ui.cvOpen); swipedAt = Date.now(); render();
  };
  ['pointerup', 'pointercancel'].forEach(n => root0.addEventListener(n, end));
  root0.addEventListener('click', e => {
    if (Date.now() - swipedAt < 350) { e.stopPropagation(); e.preventDefault(); return; }
    if (ui.cvOpen && !e.target.closest('.cvact')) { ui.cvOpen = null; render(); e.stopPropagation(); e.preventDefault(); }
  }, true);
})();

/* ---------- 二、对话里：长按 → 删除我这边 / 多选 / 复制 ---------- */
const msgDelSet = () => cvPrefs().del || {};
const msgDeletable = m => !!m && m.kind !== 'card' && m.kind !== 'sys';
(function () {
  const b0 = bubbles;
  bubbles = function (list, first) {
    const del = msgDelSet(), sel = ui.msgSel;
    const keep = m => !(m && m.id && del[m.id]);
    const L2 = list.filter(keep), F2 = first && keep(first) ? first : null;
    let h = b0.call(this, L2, F2);
    const all = F2 ? [F2].concat(L2) : L2, vis = all.filter(m => m.kind !== 'sys' && !m.recalled);
    const parts = h.split('<div class="cm ');
    for (let i = 1; i < parts.length; i++) {
      const m = vis[i - 1]; if (!m || !m.id) continue;
      if (sel) {
        parts[i] = msgDeletable(m)
          ? `<div data-a="msgPick" data-arg="${esc(m.id)}" class="cm selm ${sel.ids[m.id] ? 'on' : ''} ` + parts[i]
          : '<div class="cm selm nosel ' + parts[i];
      } else {
        if (!isMine(m) && msgDeletable(m)) parts[i] = parts[i].replace('<div class="lpw" >', `<div class="lpw" data-lp="msgMenu" data-lpa="${esc(m.id)}">`);
        parts[i] = '<div class="cm ' + parts[i];
      }
    }
    return parts.join('');
  };
  const mm0 = SHEETS.msgMenu;
  SHEETS.msgMenu = s => {
    let h = mm0(s); const m = D.msgs[s.id]; if (!m) return h;
    const ex = msgDeletable(m)
      ? btn('删除（只删我这边）', 'msgDelMine', m.id, 'sec block') + '<div class="hint">只是你这边看不到了，对方那边还在。平台仍会留存记录。</div>' + (m.text ? btn('复制', 'msgCopy', m.id, 'sec block') : '') + btn('多选', 'msgSelStart', m.id, 'sec block')
      : (m.kind === 'card' ? '<div class="hint">订单卡、通知单、必看卡、改价记录是订单的记录，不能删除。</div>' : '');
    return h.replace(/(<button[^>]*data-a="closeSheet"[^>]*>关闭<\/button>)/, ex + '$1');
  };
  /* 多选时，底部输入框换成操作栏 */
  const sel = () => { const n = Object.keys((ui.msgSel || {}).ids || {}).length; return `<div class="selbar"><button class="btn sec sm" data-a="msgSelDone">取消</button><span class="n">已选 <b>${n}</b> 条</span><button class="btn bad sm" data-a="msgDelSel" ${n ? '' : 'disabled'}>删除（只删我这边）</button></div>`; };
  const dc0 = dmComposer, cc0 = chatComposer;
  dmComposer = function () { return ui.msgSel ? sel() : dc0.apply(this, arguments); };
  chatComposer = function () { return ui.msgSel ? sel() : cc0.apply(this, arguments); };
})();
Object.assign(ACT, {
  msgDelMine: async id => { const m = D.msgs[id]; if (!msgDeletable(m)) return toast('这类消息不能删除'); const del = Object.assign({}, msgDelSet()); del[id] = 1; if (ui.sheet) closeSheet(); await cvSave({ del }); toast('已删除（只在你这边）'); },
  msgCopy: async id => { const m = D.msgs[id]; if (!m || !m.text) return; if (ui.sheet) closeSheet(); try { await navigator.clipboard.writeText(m.text); toast('已复制'); } catch (e) { toast('复制失败，请手动选中文字复制'); } },
  msgSelStart: id => { ui.msgSel = { ids: {} }; if (id && msgDeletable(D.msgs[id])) ui.msgSel.ids[id] = 1; if (ui.sheet) closeSheet(); else render(); },
  msgSelDone: () => { ui.msgSel = null; render(); },
  msgPick: id => { if (!ui.msgSel || !msgDeletable(D.msgs[id])) return; if (ui.msgSel.ids[id]) delete ui.msgSel.ids[id]; else ui.msgSel.ids[id] = 1; render(); },
  msgDelSel: async () => {
    const ids = Object.keys((ui.msgSel || {}).ids || {}).filter(id => msgDeletable(D.msgs[id])); if (!ids.length) return;
    const del = Object.assign({}, msgDelSet()); ids.forEach(id => { del[id] = 1; }); ui.msgSel = null; await cvSave({ del }); toast('已删除 ' + ids.length + ' 条（只在你这边）');
  }
});
