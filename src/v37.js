/* ===== 第十五轮（v37）：同类行情（比价） ===== */
/* 目的：让企业发招聘时心里有数——同类岗位工资、返费大概多少；让工资高的单被中介一眼看到。
   规矩：只给汇总（中位数、排位），永远不列是哪家企业；同类不到 5 条、或不足 3 家企业时不显示，避免“一家企业的数据被反推出来”。 */
const MKT_MIN = 5, MKT_ENTS = 3, MKT_DAYS = 60;
const MKT_KINDS = [
  ['保安', /保安|安保|门卫|护卫/],
  ['仓储', /仓库|分拣|叉车|搬运|理货|装卸/],
  ['保洁', /保洁|清洁/],
  ['餐饮', /服务员|后厨|洗碗|厨师|配菜|传菜|帮厨/],
  ['司机', /司机/],
  ['快递', /快递|分拨/],
  ['普工', /普工|操作工|组装|包装|质检|缝纫|电子厂|流水线|工厂/]
];
const mktKind = t => { const s = String(t || ''), k = MKT_KINDS.find(x => x[1].test(s)); return k ? k[0] : ''; };
const mktMed = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mktLo = (v, a) => Math.round(100 * a.filter(x => x < v).length / a.length), mktHi = (v, a) => Math.round(100 * a.filter(x => x > v).length / a.length);
const mktCmp = (lo, hi) => lo === 100 ? '是同类里最高的' : hi === 100 ? '是同类里最低的' : lo > hi ? `高于 ${lo}% 的同类` : hi > lo ? `低于 ${hi}% 的同类` : '和同类持平';
/* o 可以是还没发出去的单：{ title, pay:{amount,unit}, fee:{mode,amount,months} } */
function mktOf(o) {
  if (!o || !o.pay || !(+o.pay.amount > 0)) return null;
  const kind = mktKind(o.title), unit = o.pay.unit; if (!kind || !unit) return null;
  const t0 = T() - MKT_DAYS * 86400000;
  const pool = vals('orders').filter(x => x.id !== o.id && (x.status === 'open' || x.status === 'closed') && x.pay && +x.pay.amount > 0 && x.pay.unit === unit && mktKind(x.title) === kind && (x.createdAt || 0) > t0);
  const ents = new Set(pool.map(x => x.entId)).size;
  if (pool.length < MKT_MIN || ents < MKT_ENTS) return { short: true, kind, unit, n: pool.length, ents };
  const pays = pool.map(x => +x.pay.amount), fees = pool.filter(x => x.fee && +x.fee.amount > 0).map(x => feeEst(x.fee));
  const r = { kind, unit, n: pool.length, ents, payMine: +o.pay.amount, payMed: mktMed(pays), payLo: mktLo(+o.pay.amount, pays), payHi: mktHi(+o.pay.amount, pays) };
  if (o.fee && +o.fee.amount > 0 && fees.length >= MKT_MIN) { r.feeMine = feeEst(o.fee); r.feeMed = mktMed(fees); r.feeLo = mktLo(r.feeMine, fees); r.feeHi = mktHi(r.feeMine, fees); }
  return r;
}
const mktPay = (x, u) => money(x) + '/' + u;
function mktLines(m) {
  const L = [`${m.kind}岗位、按${m.unit}算工资的，近 ${MKT_DAYS} 天平台上有 ${m.n} 条同类招聘（只显示汇总，看不到是哪家）`];
  L.push(`工资：${mktPay(m.payMine, m.unit)}，同类中位数 ${mktPay(m.payMed, m.unit)}，${mktCmp(m.payLo, m.payHi)}`);
  if (m.feeMed != null) L.push(`返费：约 ${money(m.feeMine)}/人，同类中位数约 ${money(m.feeMed)}/人，${mktCmp(m.feeLo, m.feeHi)}`);
  return L;
}
const mktLow = m => m && !m.short && (m.payHi > m.payLo || (m.feeHi != null && m.feeHi > m.feeLo));

/* 发招聘时：在核对卡下面给一小块行情（同类不够就不显示，不打扰） */
(function () {
  const pf0 = pubFoot;
  pubFoot = function () {
    const h = pf0.apply(this, arguments);
    let m = null;
    try {
      const f = formOrder();
      if (f.title && f.pay > 0 && f.payUnit) m = mktOf({ title: f.title, pay: { amount: f.pay, unit: f.payUnit }, fee: f.fee > 0 ? { mode: f.mode, amount: f.fee, months: f.months } : null });
    } catch (_) { }
    if (!m || m.short) return h;
    const L = mktLines(m);
    return `<div class="card stack mkt" id="mkt-pub"><div class="rowx"><b>同类行情</b>${chip('仅汇总', 'i')}</div>${L.map(t => `<div class="meta">${esc(t)}</div>`).join('')}${mktLow(m) ? '<div class="hint">想更快招满，可以参考中位数调一调；发出去以后也能在群里改价。</div>' : ''}</div>` + h;
  };
})();

/* 这条招聘的设置里：企业随时能看到自己和同类比 */
(function () {
  const ps0 = SHEETS.postSet;
  SHEETS.postSet = function (s) {
    const h = ps0.apply(this, arguments);
    const o = D.orders[s.id]; if (!o || typeof h !== 'string') return h;
    const m = mktOf(o);
    const row = !m ? '' : m.short
      ? `<div class="wk"><div class="t"><b>同类行情</b><span>同类${esc(m.kind)}招聘还不够：要 ${MKT_MIN} 条以上、来自 ${MKT_ENTS} 家以上企业才显示，现在 ${m.n} 条</span></div></div>`
      : `<div class="wk"><div class="t"><b>同类行情</b><span>${mktLines(m).slice(1).map(esc).join('<br>')}${mktLow(m) ? '<br>想更快招满，可以参考中位数调一调' : ''}</span></div></div>`;
    return row ? h.replace('<div class="grp">', '<div class="grp">' + row) : h;
  };
})();

/* 中介看单：工资高于同类 8 成的，贴一个“高于同类工资”的小标签（求职者拿得多，也更容易带人） */
(function () {
  const pc0 = poolCard;
  poolCard = function (o, a) {
    const h = pc0.apply(this, arguments);
    try {
      const m = mktOf(o);
      if (m && !m.short && m.payLo >= 80 && typeof h === 'string' && h.includes('一手单</span>')) return h.replace('一手单</span>', '一手单</span>' + chip('工资高于同类', 'g'));
    } catch (_) { }
    return h;
  };
})();
