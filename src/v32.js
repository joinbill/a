/* ============ 一单的“证据包”：把这单所有记录导出成一份文字（第七版 · 第八轮） ============
   纠纷来了（工资、返费、谁说过什么、谁点过“收到”），靠的就是记录。这里把一张订单的所有来龙去脉按时间整理出来：
   招聘原文 → 订单群里的消息（改单、改价、通知单、必看卡）→ 谁点了“收到 / 已看完” → 接单 → 报名和到岗 → 对账 → 私聊
   · 企业：这张订单的全部；中介：只有自己接的那一份和自己的私聊，看不到别家
   · 手机号只留前 3 位和后 4 位；这份记录是平台根据订单里的操作自动整理的，可复制、可下载
   ================================================================ */
const evMask = t => String(t == null ? '' : t).replace(/\d{11,}/g, x => x.length === 11 && /^1[3-9]/.test(x) ? x.slice(0, 3) + '****' + x.slice(7) : x);
const evTime = ts => { if (!ts) return '—'; const d = new Date(ts + 8 * H), p = n => String(n).padStart(2, '0'); return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };
const evCan = oid => {
  const o = D.orders[oid]; if (!o) return false;
  if (sess.role === 'ent') return !!E() && o.entId === E().id;
  if (sess.role === 'agent') return !!A() && vals('claims').some(c => c.orderId === oid && c.agentId === A().id);
  return false;
};
function evMsgLine(m) {
  const who = m.role === 'ent' ? (m.name || '企业') + '（企业）' : m.role === 'agent' ? (m.name || '中介') + '（中介）' : '系统';
  let body = '';
  if (m.recalled) body = '（撤回了一条消息）';
  else if (m.kind === 'card') { const arr = []; flatText(m.card, true, arr); body = '[' + ((m.card || {}).title || '卡片') + '] ' + arr.filter(x => x && x !== (m.card || {}).title).join(' / '); }
  else if (m.img) body = '[图片]';
  else body = m.text || '';
  return `  ${evTime(m.createdAt)}  ${who}：${evMask(body).replace(/\s*\n\s*/g, ' ⏎ ')}`;
}
function evidenceText(oid) {
  const o = D.orders[oid]; if (!o || !evCan(oid)) return '';
  const isE = sess.role === 'ent', me = isE ? E() : A(), L = [], sec = t => { L.push(''); L.push('■ ' + t); };
  const claims = vals('claims').filter(c => c.orderId === oid && (isE || c.agentId === me.id)).sort((x, y) => (x.createdAt || 0) - (y.createdAt || 0));
  L.push(`【订单记录】${o.title}${areaOf(o) ? ' · ' + areaOf(o) : ''} · 招 ${o.qty} 人`);
  L.push(`企业：${o.entName}　订单号：${o.id}`);
  L.push(`导出时间：${evTime(T())}　导出人：${me.name}（${isE ? '企业' : '中介'}）`);
  L.push('说明：这份记录由平台根据订单里的消息和操作自动整理，只包含你能看到的内容；手机号只保留前 3 位和后 4 位。');
  sec('招聘信息');
  L.push(`  岗位：${o.title}　地区：${areaOf(o) || '见原文'}　招 ${o.qty} 人`);
  L.push(`  工资：${payTxt(o.pay)}　返费：${feeTxt(o.fee)}`);
  L.push(`  发布：${evTime(o.createdAt)}${o.refreshedAt ? '　最近刷新：' + evTime(o.refreshedAt) : ''}${o.expireAt ? '　截止：' + evTime(o.expireAt) : ''}`);
  if (o.when) L.push(`  到岗 / 面试：${o.when}`);
  if (o.status === 'cancelled') L.push(`  状态：企业已撤单（${evTime(o.cancelledAt)}）`); else if (o.endedAt) L.push(`  状态：企业已停招（${evTime(o.endedAt)}）`);
  if (o.repriceCount) L.push(`  改价次数：${o.repriceCount}`);
  const mm = mustMsg(oid), src = mm && mm.card && mm.card.src;
  if (src) { L.push('  企业发布的原文：'); evMask(src).split(/\r?\n/).forEach(x => L.push('    ' + x)); }
  const pub = pubMsgs(oid);
  sec(`订单群里的记录（${pub.length} 条）`); if (!pub.length) L.push('  （没有）'); pub.forEach(m => L.push(evMsgLine(m)));
  const reps = vals('replies').filter(r => r.oid === oid && (isE || r.aid === me.id)).sort((x, y) => (x.at || 0) - (y.at || 0));
  sec(`收到 / 已看完的回执（${reps.length} 条）`); if (!reps.length) L.push('  （没有）');
  reps.forEach(r => { const ag = (D.agents[r.aid] || {}).name || r.aid, m = D.msgs[r.mid], t = m && m.card ? (m.card.title || '') : ''; L.push(`  ${evTime(r.at)}  ${ag}：${r.ans === 'ack' ? '点了“收到 / 已看完”' : r.ans === 'fw' ? '转发了' : r.choice === 'yes' ? '选了“是”' : r.choice === 'no' ? '选了“否”' : '回复了'}${t ? '　[' + t + ']' : ''}${r.ver ? '　（第 ' + r.ver + ' 版）' : ''}`); });
  sec(`接单（${claims.length} 家）`); if (!claims.length) L.push('  （还没有中介接单）');
  claims.forEach(c => L.push(`  ${evTime(c.createdAt)}  ${(D.agents[c.agentId] || {}).name || c.agentId}：接 ${c.qty} 个名额，状态 ${c.status}`));
  const sigs = claims.flatMap(c => sigsOf(c.id).map(g => Object.assign({ c }, g))).sort((x, y) => (x.createdAt || 0) - (y.createdAt || 0));
  sec(`报名和到岗（${sigs.length} 人）`); if (!sigs.length) L.push('  （没有）');
  sigs.forEach(g => L.push(`  ${evTime(g.createdAt)}  ${g.name}　${maskPhone(g.phone)}　${(SIG_CHIP[g.status] || [g.status])[0]}　由 ${(D.agents[g.agentId] || {}).name || ''} 报${g.recAt ? '，报给企业 ' + evTime(g.recAt) : ''}`));
  const sts = vals('statements').filter(x => x.orderId === oid && (isE || x.agentId === me.id)).sort((x, y) => (x.createdAt || 0) - (y.createdAt || 0));
  sec(`对账（${sts.length} 张）`); if (!sts.length) L.push('  （没有）');
  sts.forEach(x => L.push(`  ${evTime(x.createdAt)}  ${x.title}：${x.rows.length} 人，合计 ${money(x.total)}，状态 ${x.status}${x.disputeNote ? '，异议：' + evMask(x.disputeNote) : ''}`));
  const dmAgents = isE ? Array.from(new Set(vals('msgs').filter(m => m.oid === oid && m.ch === 'dm').map(m => m.aid))) : [me.id];
  dmAgents.forEach(aid => {
    const ms = dmMsgs(oid, aid); if (!ms.length && !isE) return; if (!ms.length) return;
    sec(`私聊：${isE ? '和「' + ((D.agents[aid] || {}).name || aid) + '」' : '和「' + o.entName + '」'}（${ms.length} 条）`); ms.forEach(m => L.push(evMsgLine(m)));
  });
  L.push(''); L.push('—— 记录结束 ——');
  return L.join('\n');
}
SHEETS.evi = s => {
  const o = D.orders[s.id]; if (!o || !evCan(s.id)) return '<h2>看不到这单的记录</h2>';
  const t = evidenceText(s.id), n = t.split('\n').length;
  return `<h2>导出这单的记录</h2><div class="hint">「${esc(o.title)}」从发布到现在的所有记录，按时间排好：招聘原文、群里的消息、谁点了“收到”、接单、报名到岗、对账、私聊。出纠纷时用来对质。${sess.role === 'agent' ? '你只能导出自己接的那一份和自己的私聊。' : ''}</div>
  <pre class="evi" data-rm-skip>${esc(t)}</pre>
  <div class="hint">共 ${n} 行。手机号只留前 3 位和后 4 位。导出的是此刻的记录，之后有新消息要重新导出。</div>
  <div class="btns">${btn('复制文字', 'eviCopy', s.id, '')}${btn('下载文件', 'eviSave', s.id, 'sec')}</div>${btn('关闭', 'closeSheet', null, 'sec block')}`;
};
Object.assign(ACT, {
  openEvi: oid => { if (!evCan(oid)) return toast('只有这张订单的企业，或接了单的中介能导出'); openSheet('evi', { id: oid }); },
  eviCopy: async oid => {
    if (!evCan(oid)) return; const t = evidenceText(oid);
    /* 记录很长：复制不成功时不能像别处那样把全文弹成提示，改成告诉去哪儿拿 */
    try { await navigator.clipboard.writeText(t); return toast('已复制，可以粘到微信或文档里保存'); } catch (e) { }
    try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(ta); ta.select(); const okc = document.execCommand && document.execCommand('copy'); ta.remove(); if (okc) return toast('已复制，可以粘到微信或文档里保存'); } catch (e) { }
    toast('这里复制不了：点“下载文件”，或长按上面的文字手动复制', 4200);
  },
  eviSave: async oid => {
    const o = D.orders[oid]; if (!o || !evCan(oid)) return;
    const d = new Date(T() + 8 * H), ymd = d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
    const r = await saveFile('订单记录_' + o.title.replace(/[\\/:*?"<>|\s]+/g, '_') + '_' + ymd + '.txt', evidenceText(oid), 'text/plain;charset=utf-8', 'order-record-' + oid + '-' + ymd + '.txt');
    toast(r === 'declined' ? '已取消' : r === 'ok' ? '文件已生成（若没有下载，请改用“复制文字”）' : '这里不能直接下载，请用“复制文字”');
  },
});
/* ---------- 入口：企业订单页、中介接单页、群里招聘设置 ---------- */
(function () {
  const e0 = entOrderPage;
  entOrderPage = function (id) {
    const h = e0.apply(this, arguments);
    const row = `<button class="rowx evibtn" data-a="openEvi" data-arg="${esc(id)}"><span class="sp"><b>这单的记录</b><span class="meta">改单、通知、接单、到岗、聊天，一次导出，出纠纷时用</span></span><span class="lnk" style="min-height:0">导出</span></button>`;
    return h.indexOf('<div class="kp">') >= 0 ? h.replace('<div class="kp">', row + '<div class="kp">') : h + row;
  };
  const c0 = claimPage;
  claimPage = function (cid) {
    const h = c0.apply(this, arguments), c = D.claims[cid];
    return c && D.orders[c.orderId] ? h + `<button class="lnk" data-a="openEvi" data-arg="${esc(c.orderId)}">导出这单的记录（留作凭证）</button>` : h;
  };
  const p0 = SHEETS.postSet;
  SHEETS.postSet = function (s) {
    const h = p0.apply(this, arguments), o = D.orders[s.id];
    return h && o ? h.replace(/<\/div>\s*$/, `<div class="wk"><div class="t"><b>导出记录</b><span>这单的消息、通知回执、接单、到岗，留作凭证</span></div><div class="ac">${btn('导出', 'openEvi', o.id, 'sm sec')}</div></div></div>`) : h;
  };
})();
