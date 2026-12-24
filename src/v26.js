/* =====================================================================
   第 26 批：点一下就有反应
   · “我已看完，知道了”：以前要等两次云端保存做完才关，没有任何变化，用户会连点好几下（企业还会收到好几条“收到了通知”）。
     现在点一下立刻关掉并提示，只保存一次；同一个按钮没做完时再点不会重复执行。
   · 其余没做防连点的“保存 / 解散 / 移出 / 重置 / 开通推广”也一并加上：点了按钮马上变“稍等…”，不会执行第二遍。
   ===================================================================== */
Object.assign(ACT, {
  mustAck: async id => {
    const m = D.msgs[id], a = A(); if (!m || !a) return; const o = D.orders[m.oid];
    closeSheet(); toast('已看完，企业能看到你看过了');
    await put('replies', ackId(id, a.id), Object.assign({ mid: id, oid: m.oid, aid: a.id, ans: 'ack', at: T() }, o ? { ver: mustVer(o) } : {}));
    if (o) notify('ent', o.entId, `${a.name} 收到了通知`, `「${o.title}」${(m.card || {}).title}：${a.name} 点了“收到”。`, null, false, { oid: m.oid, chat: m.ch === 'dm' ? 'dm' : 'pub', aid: m.ch === 'dm' ? a.id : undefined });
  }
});
guardAct(['mustAck', 'promoGo', 'grpSetSave', 'grpDissolve', 'grpReopen', 'grpKick', 'grpKickBlack', 'grpCodeReset', 'pinvMake', 'grpApprove', 'grpReject', 'greqBatch', 'grpVisSave']);
