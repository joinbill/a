/* ===== v15 到岗提醒：到岗/面试前 24 小时，自动提醒中介和已开启提醒的求职者（每人每单只提醒一次） ===== */
function remindSweep() {
  if (!ready || !db) return;
  const t = T();
  vals('claims').forEach(c => {
    if (c.status !== 'active' && c.status !== 'closed') return;
    const o = D.orders[c.orderId]; if (!o) return;
    const s = slotOf(o); if (!s || !s.start) return;
    const left = s.start - t;
    if (left <= 0 || left > 24 * H) return;
    const gs = vals('signups').filter(g => g.claimId === c.id && ['signup', 'recommended'].includes(g.status) && !g.spare);
    if (!gs.length) return;
    const nid = 'n-remc-' + c.id;
    if (!D.notices[nid]) {
      const yes = gs.filter(g => g.confirm === 'yes').length, no = gs.filter(g => g.confirm === 'no').length, wait = gs.length - yes - no;
      const hrs = Math.max(1, Math.round(left / H));
      notify('agent', c.agentId, '明天要到岗的人，请提前确认',
        `${o.entName} · ${o.title}，约 ${hrs} 小时后开始。你的 ${gs.length} 人：${yes} 人已确认能去，${no} 人说去不了，${wait} 人还没回。`,
        nid, false, { oid: o.id, chat: 'pub', aid: '' });
    }
    gs.filter(g => g.remind).forEach(g => {
      const id = 'n-rem24-' + g.id;
      if (D.notices[id]) return;
      if (cfFresh(g)) return;
      notify('worker', g.phone, '明天到岗，还能去吗？',
        `${o.entName}（${o.title}）${o.when ? '：' + o.when : ''}。请在“我的报名”里点“我会到”或“来不了”，来不了早点说，别人能补上。`, id);
    });
  });
}
(function () { const sw0 = sweep; sweep = function () { sw0.apply(this, arguments); remindSweep(); }; })();

/* 数据存放位置的提示（在 Claude 里是原来的说法；放到普通网址上时由数据适配器标明是云端还是本机） */
function storeNote() {
  const m = window.__storeMode;
  if (m === 'cloud') return '数据保存在云端，所有设备和窗口约 3 秒内同步。这是公开的演示环境，请不要填真实的姓名、手机号和证件。';
  if (m === 'local') return '数据只保存在这台设备的浏览器里，换设备或换浏览器看不到；同一浏览器的多个窗口会同步。';
  if (m === 'memory') return '这个浏览器不允许保存数据，刷新页面后会回到初始演示数据。';
  return '其余数据真实保存、所有窗口实时同步。';
}
