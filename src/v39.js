/* ===== v39 求职者反悔：早点知道、有人顶上
   1) 到岗前分级确认：报名后、到岗前 1 天、到岗当天，各问一次“我会到 / 来不了”（一键）。
      当天还没回的人，系统提醒中介打电话。选“来不了”，中介（和已经看过名片的企业）马上知道，超报自动顶上。
   2) 提前说不算爽约：到岗前 12 小时以上说“来不了”，只记“提前退出”，并问一句原因；
      不足 12 小时说，记“临时来不了”；到点没来、也没说，才由企业标“没来”。（12 小时是我定的，没有数据）
   3) 超报建议按离到岗的天数调整：越近越少，越远越多（比例是估计，上线后按真实到岗率调）。
   求职者没开“面试提醒”的，只在“我的报名”页面里看到询问，不会有微信推送（这个原型没有）。 */
const CF_EARLY_H = 12;
const WD_WHY = { other: '找到别的工作了', far: '路太远 / 不方便', time: '时间对不上', pay: '工资不合适', no: '其他原因' };

/* 离到岗还有多久（毫秒）；订单没写具体时间就是 null */
const cfLeft = g => { const o = D.orders[g.orderId], s = o && slotOf(o); return s && s.start ? s.start - T() : null; };
/* 0 报名后　1 到岗前 24 小时内　2 到岗前 8 小时内（当天） */
const cfStage = g => { const l = cfLeft(g); return l === null || l > 24 * H ? 0 : l > 8 * H ? 1 : 2; };
/* 能问：报名中或已报给企业的正式名额（超报不用问）；有具体时间的，到点以后不再问 */
const cfAskable = g => ['signup', 'recommended'].includes(g.status) && !g.spare && (cfLeft(g) === null ? g.status === 'recommended' : cfLeft(g) > 0);
/* 这一轮已经答过“会到”了吗：答过的轮次比现在的轮次低，就要再问一次 */
const cfFresh = g => g.confirm === 'yes' && (g.cfOk || 0) >= cfStage(g);

function cfBox(g) {
  if (!cfAskable(g)) return '';
  const o = D.orders[g.orderId] || {}, st = cfStage(g), when = o.when ? '到岗：' + esc(o.when) : '';
  if (cfFresh(g)) return `<div class="alert g">${ic('check', 18)}<div>你已确认会到。${when}<br><button class="lnk" data-a="wConfirm" data-arg="${esc(g.id)}|no">临时来不了？点这里告诉中介</button></div></div>`;
  const q = st === 2 ? '今天到岗，还能去吗？' : st === 1 ? '明天到岗，还能去吗？' : '能按时到岗吗？';
  const prev = g.confirm === 'yes' ? '<br>你之前说会到，再确认一下。' : '';
  const rule = cfLeft(g) === null ? '提前说一声，别人能补上，不算爽约。' : `提前说一声，别人能补上。到岗前 ${CF_EARLY_H} 小时以上说“来不了”，不算爽约；到点没来、也没说，才记“没来”。`;
  return `<div class="alert w">${ic('clock', 18)}<div><b>${q}</b>${when ? '<br>' + when : ''}${prev}<div class="btns" style="margin-top:10px">${btn('来不了', 'wConfirm', g.id + '|no', 'sec sm')}${btn('我会到', 'wConfirm', g.id + '|yes', 'sm')}</div><div class="hint">${rule}</div></div></div>`;
}

/* 求职者说“来不了”（确认框、退出报名都走这里） */
async function wQuit(g) {
  const o = D.orders[g.orderId] || {}, l = cfLeft(g), early = l === null || l >= CF_EARLY_H * H, wasRec = g.status === 'recommended';
  await patch('signups', g.id, { status: 'withdrawn', wdBy: 'worker', wdAt: T(), wdKind: early ? 'early' : 'late', confirm: 'no', confirmAt: T() });
  const when = l === null ? '' : l >= H ? `，离到岗约 ${Math.round(l / H)} 小时` : '，离到岗不到 1 小时';
  const ag = (D.agents[g.agentId] || {}).name || '中介';
  notify('agent', g.agentId, early ? '求职者提前退出了' : '求职者临时来不了',
    `${g.name} 说来不了（${o.title || ''}${when}）。${early ? '提前说的，不算爽约。' : '离到岗不到 ' + CF_EARLY_H + ' 小时，记一次“临时来不了”，不算没来。'}名额已空出，有超报会自动顶上，没有就可以补人。`,
    null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
  if (wasRec && o.entId) notify('ent', o.entId, '有人来不了了', `${ag} 报的 ${g.name} 来不了了（${o.title || ''}），名额已空出，中介会补人。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
  say(g.orderId, `${g.name} ${early ? '提前' : '临时'}说来不了，名额已空出，可以补人`, null, g.agentId);
  openSheet('wdReason', { id: g.id });
}

ACT.wConfirm = async function (a) {
  const [id, v] = String(a).split('|'), g = D.signups[id];
  if (!g || g.phone !== (sess.worker && sess.worker.phone) || !['signup', 'recommended'].includes(g.status)) return;
  const o = D.orders[g.orderId] || {};
  if (v === 'yes') {
    await patch('signups', id, { confirm: 'yes', confirmAt: T(), cfOk: cfStage(g) });
    notify('agent', g.agentId, '求职者确认会到', `${g.name} 确认会按时到岗（${o.title || ''}）。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    say(g.orderId, `${g.name} 确认会到岗`, null, g.agentId); toast('已告诉中介你会到'); return;
  }
  await wQuit(g);
};
ACT.wWithdraw = async function (id) {
  const g = D.signups[id]; if (!g || g.phone !== (sess.worker && sess.worker.phone) || g.status !== 'signup') return;
  await wQuit(g);
};

SHEETS.wdReason = s => {
  const g = D.signups[s.id]; if (!g) return '<h2>已记录</h2>';
  return `<div class="meta">${g.wdKind === 'late' ? '已告诉中介。' : '已告诉中介，谢谢你提前说。'}</div><h2>能说一下原因吗？</h2><div class="hint">选一个就行，只有你的中介看得到，他以后能给你找更合适的岗位。不想说就点“跳过”。</div>
  <div class="stack">${Object.entries(WD_WHY).map(([k, t]) => btn(t, 'wdReason', g.id + '|' + k, 'sec block')).join('')}${btn('跳过', 'closeSheet', null, 'block')}</div>`;
};
ACT.wdReason = async function (a) {
  const [id, k] = String(a).split('|'), g = D.signups[id];
  if (!g || g.phone !== (sess.worker && sess.worker.phone) || !WD_WHY[k]) return closeSheet();
  const o = D.orders[g.orderId] || {};
  await patch('signups', id, { wdReason: k });
  notify('agent', g.agentId, '他说了来不了的原因', `${g.name}（${o.title || ''}）：${WD_WHY[k]}。只有你看得到。`, 'n-wdr-' + id, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
  closeSheet(); toast('谢谢，已告诉中介');
};

/* 求职者第一屏的“下一步”：到岗前最该做的就是回一下“还去不去” */
(function () {
  const wn0 = workerNext;
  workerNext = function () {
    const far = 1e15, ask = mySigs().filter(g => cfAskable(g) && !cfFresh(g)).sort((a, b) => (cfLeft(a) === null ? far : cfLeft(a)) - (cfLeft(b) === null ? far : cfLeft(b)))[0];
    if (!ask) return wn0.apply(this, arguments);
    const o = D.orders[ask.orderId] || {}, st = cfStage(ask);
    return { i: 'clock', t: st === 2 ? '下一步：今天到岗，确认还能去' : st === 1 ? '下一步：明天到岗，确认还能去' : '下一步：确认能不能按时到岗', s: `「${o.title || '这个岗位'}」${o.when ? '到岗：' + o.when : '企业在等你回复'}`, btns: btn('我会到', 'wConfirm', ask.id + '|yes', '') + btn('来不了', 'wConfirm', ask.id + '|no', 'sec') };
  };
})();

/* 到岗前分级提醒：只对开了“面试提醒”的人发通知；当天还没回的，提醒中介打电话 */
function cfSweep() {
  if (!ready || !db) return;
  const t = T();
  vals('claims').forEach(c => {
    if (c.status !== 'active' && c.status !== 'closed') return;
    const o = D.orders[c.orderId]; if (!o) return;
    const s = slotOf(o); if (!s || !s.start) return;
    const left = s.start - t; if (left <= 0 || left > 8 * H) return;
    const gs = vals('signups').filter(g => g.claimId === c.id && ['signup', 'recommended'].includes(g.status) && !g.spare);
    if (!gs.length) return;
    gs.filter(g => g.remind && !cfFresh(g)).forEach(g => {
      const id = 'n-cf2-' + g.id; if (D.notices[id]) return;
      notify('worker', g.phone, '今天到岗，还能去吗？', `${o.entName}（${o.title}）${o.when ? '：' + o.when : ''}。请在“我的报名”里点“我会到”或“来不了”，来不了早点说，别人能补上。`, id);
    });
    const wait = gs.filter(g => !cfFresh(g)), nid = 'n-cf2a-' + c.id;
    if (wait.length && !D.notices[nid]) notify('agent', c.agentId, '今天到岗，还有人没回',
      `${o.entName} · ${o.title}：${wait.map(g => g.name).join('、')} 还没确认今天会不会来。建议现在打电话问一下，来不了的话早点补人。`,
      nid, false, { oid: o.id, chat: 'pub', aid: '' });
  });
}
(function () { const sw0 = sweep; sweep = function () { sw0.apply(this, arguments); cfSweep(); }; })();
