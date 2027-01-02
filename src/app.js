
'use strict';
/* ================= 基础工具 ================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = a => a.reduce((x, y) => x + (+y || 0), 0);
const H = 3600e3, DAY = 24 * H;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const money = n => '¥' + (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US');
const pad2 = n => String(n).padStart(2, '0');
const fmtDate = ts => { const d = new Date(ts); return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const ymd = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const monthLabel = ts => { const d = new Date(ts); return `${d.getFullYear()}年${d.getMonth() + 1}月`; };
const isPhone = p => /^1\d{10}$/.test(String(p || '').trim());
const maskPhone = p => String(p || '').replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
/* 点一下直接拨打（手机上会唤起拨号；logId 有值时记一次“拨打”留痕） */
const telLink = (p, o = {}) => isPhone(p) ? `<a class="tel ${o.big ? 'big' : ''}" href="tel:${esc(String(p).trim())}"${o.log ? ` data-a="callLog" data-arg="${esc(o.log)}"` : ''}>${ic('phone', o.big ? 18 : 14)}${esc(String(p).trim())}</a>` : esc(p);

const IC = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  list: 'M4 6h16M4 12h16M4 18h10',
  briefcase: 'M3 8h18v12H3zM8 8V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M3 13h18',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a7 7 0 0 1 4 6',
  bell: 'M6 16v-5a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  chevR: 'M9 6l6 6-6 6',
  chevL: 'M15 6l-6 6 6 6',
  x: 'M6 6l12 12M18 6L6 18',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  file: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4',
  image: 'M4 5h16v14H4zM8 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM4 17l5-5 4 4 3-3 4 4',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  building: 'M4 21V5l8-2v18M12 9h8v12M7 9h2M7 13h2M7 17h2M15 13h2M15 17h2',
  crown: 'M3 8l4 4 5-7 5 7 4-4-2 11H5z',
  chart: 'M4 19V9M10 19V5M16 19v-7M22 19H2',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  alert: 'M12 9v4M12 17h.01M10.3 3.9L2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  send: 'M4 12l16-8-6 16-3-7z',
  refresh: 'M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4',
  pin: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  link: 'M4 12h6M14 12h6M10 8v8M14 8v8',
  msg: 'M4 5h16v11H10l-6 4z'
};
const ic = (n, s = 20, sw = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n] || ''}"/></svg>`;
const LOGO = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M8.2 11l7.6-4M8.2 13l7.6 4"/></svg>`;

/* ================= 状态 ================= */
const COLS = ['agents', 'ents', 'orders', 'claims', 'signups', 'statements', 'notices', 'priceReqs', 'tickets', 'msgs', 'blocks', 'people', 'replies', 'follows', 'media', 'xfers', 'gmem', 'gmsgs', 'greqs', 'invites', 'meta'];
const D = {}; COLS.forEach(c => { D[c] = {}; });
const got = {}, defin = {};
let db = null, ready = false, dbState = 'loading';
const vals = c => c === 'ents' ? Object.values(D.ents).filter(x => !x.merged) : Object.values(D[c]);   /* 并回主群的旧分群不再出现 */
const byNew = (a, b) => (b.createdAt || 0) - (a.createdAt || 0);
const ui = { toast: '', busy: '', sheet: null, form: {}, nav: { agent: [], ent: [], worker: [] }, tab: { agent: 'chats', ent: 'chats', worker: 'jobs', ops: 'overview' }, filter: 'all', seg: {}, lastKey: '', lastSk: '' };
let sess = { role: 'agent', agent: null, ent: null, worker: null, wAgent: null };
const ROLES = ['agent', 'ent', 'worker', 'ops'];
const ROLE_META = { agent: ['中介', 'briefcase'], ent: ['企业', 'building'], worker: ['求职者', 'user'], ops: ['运营', 'shield'] };
try { const s = JSON.parse(sessionStorage.getItem('zj.sess') || 'null'); if (s) sess = Object.assign(sess, s); } catch (e) { }
try { const h = (location.hash || '').replace('#', ''); if (ROLES.includes(h)) sess.role = h; } catch (e) { }
const saveSess = () => { try { sessionStorage.setItem('zj.sess', JSON.stringify(sess)); } catch (e) { } };
const A = () => D.agents[sess.agent];
const E = () => D.ents[sess.ent];
const T = () => Date.now() + ((D.meta.clock && D.meta.clock.offsetH) || 0) * H;

function ago(ts) { const d = T() - ts; if (d < 60e3) return '刚刚'; if (d < H) return Math.floor(d / 60e3) + ' 分钟前'; if (d < DAY) return Math.floor(d / H) + ' 小时前'; if (d < 30 * DAY) return Math.floor(d / DAY) + ' 天前'; return fmtDate(ts); }
function fmtLeft(ms) { if (ms <= 0) return '已到期'; const h = Math.floor(ms / H); if (h >= 24) return Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 小时'; const m = Math.floor((ms % H) / 60e3); return h > 0 ? h + ' 小时 ' + m + ' 分钟' : m + ' 分钟'; }

/* ================= 数据库 ================= */
async function w(fn) {
  for (let i = 0; i < 4; i++) {
    try { return await fn(); } catch (e) {
      if (e && e.code === 'resource_exhausted' && i < 3) { await sleep(500 * (i + 1)); continue; }
      console.error(e);
      toast(e && e.code === 'quota_exceeded' ? '数据量已满，请到运营端恢复初始演示数据' : '保存失败，请再试一次');
      return null;
    }
  }
}
const put = (c, id, d) => w(() => db.doc(c + '/' + id).set(d));
const patch = (c, id, d) => w(() => db.doc(c + '/' + id).update(d));
const del = (c, id) => w(() => db.doc(c + '/' + id).delete());
async function add(c, d) { const id = uid(); await put(c, id, d); return id; }

async function connect() {
  const cl = window.claude;
  if (!cl || !cl.use) { dbState = 'none'; render(); return; }
  try { db = await cl.use('db'); } catch (e) { db = null; }
  if (!db) { dbState = 'none'; render(); return; }
  COLS.forEach(n => {
    db.collection(n).onSnapshot(snap => {
      const m = {};
      snap.docs.forEach(d => { m[d.id] = Object.assign({ id: d.id }, d.data()); });
      D[n] = m; got[n] = true;
      if (!snap.metadata.fromCache) defin[n] = true;
      afterData();
    }, () => { dbState = 'error'; render(); });
  });
  setTimeout(() => { if (!ready && COLS.every(n => got[n])) { ready = true; dbState = 'ok'; schedule(); } }, 3500);
}
let seeding = false;
function afterData() {
  if (!ready && COLS.every(n => got[n])) { ready = true; dbState = 'ok'; }
  if (ready && !seeding && COLS.every(n => defin[n]) && !vals('agents').length && D.meta.seed && !D.meta.inited) { seeding = true; resetDemo(true); }
  schedule(true); sweepSoon();
}

/* ================= 衍生数据 ================= */
const LIVE = ['signup', 'recommended', 'arrived'];
const sigsOf = cid => vals('signups').filter(s => s.claimId === cid);
const countFilled = cid => sigsOf(cid).filter(s => LIVE.includes(s.status) && !s.spare).length;
/* 超报：企业没看到名单，只是中介手里多备的人。主名额出现空位时，最早报的超报自动顶上 */
const spareOf = cid => sigsOf(cid).filter(s => LIVE.includes(s.status) && s.spare);
const spareCap = c => Math.max(1, Math.floor((c.origQty || c.qty) * 0.2));
/* 超报建议：离到岗越近越少，越远越多（比例是估计，上线后按真实到岗率调）；订单没写具体时间就按 10%～20% 给个范围 */
const spareDays = c => { const o = D.orders[c.orderId], s = o && slotOf(o); return s && s.start ? (s.start - T()) / DAY : null; };
const spareNum = c => { const q = c.origQty || c.qty, d = spareDays(c); if (d === null || d <= 0) return Math.max(1, Math.ceil(q * 0.1)); return Math.min(spareCap(c), Math.max(1, Math.ceil(q * (d <= 1 ? 0.1 : d <= 3 ? 0.15 : 0.2)))); };
const spareHint = c => { const d = spareDays(c); if (d !== null && d > 0) return String(spareNum(c)); const q = c.origQty || c.qty, lo = Math.max(1, Math.ceil(q * 0.1)), hi = spareCap(c); return lo >= hi ? String(hi) : lo + '～' + hi; };
const spareWhy = c => { const d = spareDays(c); return d === null || d <= 0 ? '' : d <= 1 ? '到岗就在明天，少备几个' : d <= 3 ? `到岗还有 ${Math.ceil(d)} 天，适中备` : `到岗还有 ${Math.round(d)} 天，时间长，反悔的人会多些，多备几个`; };
const liveClaims = oid => vals('claims').filter(c => c.orderId === oid && (c.status === 'active' || c.status === 'closed'));
const claimedQty = oid => sum(liveClaims(oid).map(c => c.qty));
const orderLeft = o => o.stopNew ? 0 : Math.max(0, o.qty - claimedQty(o.id));
function cstat(cid) {
  const s = sigsOf(cid), n = k => s.filter(x => x.status === k).length;
  const sp = s.filter(x => x.spare && LIVE.includes(x.status)).length;
  return { all: s, spare: sp, signup: s.filter(x => x.status === 'signup' && !x.spare).length, rec: n('recommended'), arr: n('arrived'), no: n('noshow'), dup: n('dup'), dec: n('declined'), wd: n('withdrawn'), filled: countFilled(cid) };
}
function entStats(e) {
  const os = vals('orders').filter(o => o.entId === e.id), h = e.hist || {};
  const nc = os.filter(o => o.status === 'cancelled').length, nr = sum(os.map(o => o.repriceCount || 0));
  const base = h.honor == null ? 100 : h.honor;
  const fl = h.fault || 0;
  return { cancel: (h.cancel || 0) + nc, reprice: (h.reprice || 0) + nr, fault: fl, honor: Math.max(50, Math.min(100, base - 3 * nc - nr - 5 * fl)), done: h.done || 0 };
}
const UNIT_TXT = { hour: '小时', day: '天', month: '月' };
const payTxt = p => `${p.amount} 元/${p.unit}`;
const feeTxt = f => f.mode === 'hour' ? `${f.amount} 元/小时` : f.mode === 'day' ? `${f.amount} 元/天` : f.mode === 'once' ? `一次性 ${f.amount} 元/人` : `${f.amount} 元/人/月，连返 ${f.months || 6} 个月`;
const feeUnit = f => ({ hour: '元/小时', day: '元/天', once: '元/人 一次性', month: '元/人/月' })[f.mode];
const feeEst = f => f.mode === 'hour' ? f.amount * 160 : f.mode === 'day' ? f.amount * 26 : f.mode === 'once' ? f.amount : f.amount * (f.months || 6);
const feeEstNote = f => f.mode === 'hour' ? '按每月 160 小时估' : f.mode === 'day' ? '按每月 26 天估' : f.mode === 'once' ? '到岗后一次结算' : `连返 ${f.months || 6} 个月合计`;
const feeSettle = f => f.mode === 'once' ? '到岗确认后对账一次' : f.mode === 'month' ? '每月对账一次，连续返' : f.mode === 'hour' ? '按每人工时，每月对账' : '按出勤天数，每月对账';
const qtyUnit = f => ({ hour: '小时', day: '天', once: '次', month: '月' })[f.mode];
const defQty = f => ({ hour: 160, day: 26, once: 1, month: 1 })[f.mode];
function orderIcon(t) { t = t || ''; if (/保安|安保/.test(t)) return 'shield'; if (/仓|分拣|搬运|快递|物流/.test(t)) return 'box'; if (/服务员|餐|厨|保洁|洗碗/.test(t)) return 'users'; return 'briefcase'; }

/* ================= 通知（模拟微信） ================= */
function notify(toRole, toId, title, body, id, lock, extra) {
  return put('notices', id || uid(), Object.assign({ toRole, toId, title, body, createdAt: T(), read: false, lock: !!lock, ch: toRole === 'worker' ? '订阅消息' : toRole === 'ops' ? '运营后台' : '服务号' }, extra || {}));
}
function myNotices() {
  const r = sess.role;
  const id = r === 'agent' ? sess.agent : r === 'ent' ? sess.ent : r === 'worker' ? (sess.worker && sess.worker.phone) : 'ops';
  if (!id) return [];
  return vals('notices').filter(n => n.toRole === r && n.toId === id).sort(byNew);
}
const unreadCount = () => myNotices().filter(n => !n.read).length;
function markRead(list) { list.filter(n => !n.read).forEach(n => patch('notices', n.id, { read: true })); }
function noticeList(list, un) {
  if (!list.length) return `<div class="empty"><b>还没有消息</b>有新订单、报名、对账进展时，这里会收到和微信里一样的提醒</div>`;
  return `<div class="wx">${list.slice(0, 40).map(n => { const d = noteDest(n); const inner = `<div class="h">${ic('bell', 14)}<span>${esc(n.ch)}</span><span>·</span><span>${ago(n.createdAt)}</span>${n.lock ? '<span class="chip w">不可关闭</span>' : ''}</div><b>${esc(n.title)}</b><p>${esc(n.body)}</p>${d ? '<div class="go">' + d.label + '</div>' : ''}`; return d ? `<button class="nt-i ${un && un.includes(n.id) ? 'un' : ''}" data-a="${d.a}" data-arg="${esc(d.arg)}">${inner}</button>` : `<div class="nt-i ${un && un.includes(n.id) ? 'un' : ''}">${inner}</div>`; }).join('')}</div>`;
}

/* ================= 自动规则（任何窗口都会跑，结果相同） ================= */
let sweepTm = 0;
const sweepSoon = () => { clearTimeout(sweepTm); sweepTm = setTimeout(sweep, 500); };
function sweep() {
  if (!ready || !db) return;
  const t = T();
  vals('claims').forEach(c => {
    if (c.status === 'active' && t >= c.deadline) {
      const f = countFilled(c.id), u = { status: 'closed' };
      if (f < c.qty) { u.origQty = c.qty; u.qty = f; u.releasedQty = c.qty - f; }
      patch('claims', c.id, u);
      const o = D.orders[c.orderId];
      if (u.releasedQty) { notify('agent', c.agentId, '名额已自动释放', `${o ? o.title : '订单'}：24 小时内报名 ${f}/${u.origQty} 人，未报满的 ${u.releasedQty} 个名额已释放给其他中介。`, 'n-rel-' + c.id); if (o) { say(c.orderId, `有中介的接单超时没报满，释放了 ${u.releasedQty} 个名额`, 'm-rel-' + c.id); say(c.orderId, `${(D.agents[c.agentId] || {}).name || '中介'} 的接单超时没报满，释放了 ${u.releasedQty} 个名额`, 'm-reld-' + c.id, c.agentId); } }
    }
  });
  vals('statements').forEach(s => {
    if (s.status === 'sent' && t >= s.autoConfirmAt) {
      patch('statements', s.id, { status: 'confirmed', via: 'auto', confirmedAt: s.autoConfirmAt });
      notify('agent', s.agentId, '对账单已默认确认', `${s.title} ${money(s.total)}：企业 5 天内没有提出异议，已默认确认。`, 'n-auto-' + s.id);
      notify('ent', s.entId, '对账单已默认确认', `${s.title} ${money(s.total)}：5 天内无异议，系统已默认确认。`, 'n-autoe-' + s.id);
    }
  });
}
setInterval(sweep, 15000);

/* ================= 演示数据（存放在 meta/seed，页面里不写死） ================= */
function expand(x, base) {
  if (Array.isArray(x)) return x.map(v => expand(v, base));
  if (x && typeof x === 'object') {
    if ('$ago' in x) return base - x.$ago * H;
    const o = {}; Object.keys(x).forEach(k => { o[k] = expand(x[k], base); }); return o;
  }
  return x;
}
async function resetDemo(auto) {
  const seed = D.meta.seed;
  if (!seed || !seed.docs) { toast('没有找到初始演示数据'); seeding = false; return; }
  ui.busy = auto ? '正在准备演示数据…' : '正在恢复演示数据…'; render();
  const jobs = [];
  COLS.forEach(c => Object.keys(D[c]).forEach(id => { if (!(c === 'meta' && id === 'seed')) jobs.push([c, id]); }));
  for (const [c, id] of jobs) { await del(c, id); await sleep(12); }
  const base = Date.now();
  for (const path of Object.keys(seed.docs)) { const [c, id] = path.split('/'); await put(c, id, expand(seed.docs[path], base)); await sleep(12); }
  await put('meta', 'clock', { offsetH: 0 });
  await put('meta', 'inited', { at: base });
  ui.busy = ''; seeding = false; ui.nav = { agent: [], ent: [], worker: [] }; ui.sheet = null;
  toast(auto ? '演示数据已准备好' : '已恢复初始演示数据'); render();
}

/* ================= 渲染引擎 ================= */
let rq = false, rcTm = 0;
/* schedule(true)：数据自己更新引起的后台刷新。手指按着的时候先不刷，页面没变化就不动页面——免得刷新把正要点的按钮换掉，点了没反应 */
const schedule = bg => { if (!bg) ui.fgq = true; if (rq) return; rq = true; requestAnimationFrame(() => { rq = false; const b = !ui.fgq; ui.fgq = false; render(b ? 'bg' : undefined); }); };
let toastTm = 0;
function toast(m, ms = 2400) { ui.toast = m; clearTimeout(toastTm); toastTm = setTimeout(() => { ui.toast = ''; render(); }, ms); render(); }
const nav = () => ui.nav[sess.role] || [];
const skey = () => sess.role + '|' + ui.tab[sess.role] + '|' + nav().map(n => n.p + (n.id || '')).join('/');
function render(bg) {
  const root = $('#root'); if (!root) return;
  if (ui.comp) { ui.pend = true; return; }
  if (bg && ui.down && Date.now() - ui.down < 2500) { ui.bgDef = true; return; }
  const scr = $('.scr', root), sh = $('.sh', root);
  const prevA = scr ? scr.scrollTop : 0, prevS = sh ? sh.scrollTop : 0;
  const wasBottom = scr ? scr.scrollHeight - scr.scrollTop - scr.clientHeight < 140 : false;
  const ae = document.activeElement;
  const fid = ae && ae.id && root.contains(ae) ? ae.id : null;
  const selr = fid && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
  const html = shell();
  const sig = typeof renderSig === 'function' ? renderSig() : '';
  if (bg && html === ui.lastHtml && sig === ui.lastSig && root.firstChild) {   /* 后台刷新、页面一点没变：什么都不动 */
    clearTimeout(rcTm); if (ui.rcExp) { rcTm = setTimeout(schedule, Math.max(800, ui.rcExp - T() + 400)); } ui.rcExp = 0; return;
  }
  ui.lastHtml = html; ui.lastSig = sig; root.innerHTML = html;
  root.querySelectorAll('textarea.cta').forEach(el => growTa(el, true));
  const key = skey(), sk = ui.sheet ? ui.sheet.k + (ui.sheet.id || '') : '';
  const s2 = $('.scr', root);
  if (s2 && key === ui.lastKey) s2.scrollTop = prevA;
  const co = chatCtx();
  /* 只是点开 / 关掉长按小菜单时，不要把聊天拉到底，否则被按的那条消息会跑走，菜单就对不上了 */
  const menuFlip = sk !== ui.lastSk && (sk.indexOf('msgMenu') === 0 || String(ui.lastSk || '').indexOf('msgMenu') === 0);
  if (s2 && co && (key !== ui.lastKey || ui.forceBottom || (wasBottom && !menuFlip))) s2.scrollTop = s2.scrollHeight;
  ui.forceBottom = false;
  const h2 = $('.sh', root); if (h2 && sk === ui.lastSk) h2.scrollTop = prevS;
  ui.lastKey = key; ui.lastSk = sk;
  clearTimeout(rcTm); if (ui.rcExp) { rcTm = setTimeout(schedule, Math.max(800, ui.rcExp - T() + 400)); } ui.rcExp = 0;
  if (co) markChatRead(co);
  if (fid) { const n = document.getElementById(fid); if (n) { try { n.focus({ preventScroll: true }); if (selr) n.setSelectionRange(selr[0], selr[1]); else if (n.tagName === 'INPUT' && n.value) { const v0 = n.value; n.value = ''; n.value = v0; } } catch (e) { } } }
}
const acctName = r => r === 'agent' ? (A() ? A().name : '未登录') : r === 'ent' ? (E() ? E().name : '未登录') : r === 'worker' ? (sess.worker ? sess.worker.name : '未登录') : '平台运营';
const ROUTE = [
  ['ent', '企业群：在群里发招聘', '选「恒安保安服务公司」，底部点“群”，点“发招聘”，把招聘话术整段贴进去发布；也可以直接在群里贴，系统会问“发成招聘吗”。默认只发在群里，点“推广到群外”才会进单子市场。'],
  ['agent', '中介在群里直接接单', '选「老周劳务」，消息里点带“招聘群”小标签的“恒安保安服务公司”，每条招聘上都有“接这单”和“问企业”。没有邀请码的企业，接了推广的单会自动进群；也可以用邀请码 HA2026 加入。'],
  ['agent', '中介先录人选', '另开窗口选「老周劳务」，底部点“人选”，点“粘贴一段话”，贴进“张三 13800000011，李四 13800000012”，识别后加入。录一次，以后每张单都能直接用。'],
  ['agent', '接单，从人选里勾人', '“单子”里点“接这单”，勾好你手里合适的人，一键接单并报给企业。没填名字的人，报给企业前会提醒补上。'],
  ['ent', '改价格或到岗时间 → 群里点同意', '企业窗口：订单里点“修改订单”，改工资、返费或到岗时间保存。已接单的中介会在订单群里看到一张卡，各自点“同意 / 不同意 / 不接这单了”，互相看不到。企业能看到汇总和名单，还能“催一下”。'],
  ['ent', '群里发“要回复的通知”', '企业窗口：订单里点“要回复的通知”，选“急需人”或“其他”，发到群里。中介点“我来报人”会直接弹出人选。'],
  ['agent', '私聊里发名片和图片', '中介在私聊里点输入框左边的“＋”，选“发人选名片”（发出就等于报给企业）或“图片”。企业在私聊里点“＋”可以发“订单卡”。'],
  ['ent', '联系求职者', '企业窗口：订单里“待确认到岗”的人点“联系”。默认只能“请中介联系我”；中介在自己那边点“开放号码”后，企业才看得到完整号码，并留记录。'],
  ['agent', '关注企业 / 企业收藏中介', '中介在单子上点企业名前的星标关注，“单子”里可以只看关注的。企业在“接单的中介”里点星标收藏，发单时可选“先发给收藏的中介”。'],
  ['agent', '看企业信用档案（VIP）', '点单子上的企业名看信用档案，付款快慢、逾期、对账异议是 VIP 功能。到“我的 → 会员”可免费开通体验。'],
  ['agent', '把人报给企业，确认到岗，对账收款', '“我接的”里把报名的人报给企业；企业确认到岗；中介填工时发对账单，企业确认，款项在平台外结算。']
];
const EXTRA = [
  ['聊天规则', '订单群只有企业能发言，中介只能看，也看不到别的中介。私聊只有企业和那一家中介看得到。发“收费、押金”之类的话会被拦住，求职者不在群里。'],
  ['撞单提醒', '用「阿梅人力」已报名的求职者张三（13800000001），让「老周劳务」把他录进人选，再报给同一家企业，会被标记为重复。'],
  ['企业核验', '选「新到企业」发布订单，提交证件后到运营端通过。'],
  ['中介认证', '选「新来的小林」，到“我的”提交许可证，再到运营端通过。'],
  ['自动放出名额', '接单后到运营端把时间快进 1 天，没报满的名额会自动放出来。']
];
const routeHTML = () => `<div class="rt">${ROUTE.map((s, i) => `<button class="rtl" data-a="role" data-arg="${s[0]}"><span class="no">${i + 1}</span><span><b><span class="who ${s[0]}">${ROLE_META[s[0]][0]}</span>${s[1]}</b><p>${s[2]}</p></span></button>`).join('')}</div><div class="sec-t" style="margin-top:6px">还可以试</div><div class="rt">${EXTRA.map(s => `<div class="rtl"><span class="no">+</span><span><b>${s[0]}</b><p>${s[1]}</p></span></div>`).join('')}</div>`;
const clockHTML = () => { const o = (D.meta.clock && D.meta.clock.offsetH) || 0; return `<div class="clk">平台时间 <b>${fmtDate(T())}</b>${o ? `（已快进 ${o >= 24 ? Math.floor(o / 24) + ' 天' : ''}${o % 24 ? ' ' + (o % 24) + ' 小时' : ''}）` : ''}<br>微信、短信和实名核验都是模拟。${storeNote()}</div>`; };
function sideHTML() {
  return `<div class="brand"><div class="mark">${LOGO}</div><div><div class="bn">中介招聘平台</div><div class="bs">在线测试站 · 第七版（企业群）</div></div></div>
  <div class="rolebox"><div class="sec-t" style="margin-bottom:6px">我现在是</div>${ROLES.map(r => `<button class="rl ${sess.role === r ? 'on' : ''}" data-a="role" data-arg="${r}"><span class="ri">${ic(ROLE_META[r][1], 20)}</span><span style="min-width:0"><b>${ROLE_META[r][0]}</b><span class="s">${esc(acctName(r))}</span></span></button>`).join('')}</div>
  <div><div class="sec-t" style="margin-bottom:6px">测试路线（可多开窗口）</div>${routeHTML()}</div>${clockHTML()}`;
}
function shell() {
  return `<div class="shell ${ui.prod ? 'prod' : ''}"><header class="top"><div class="rs">${ROLES.map(r => `<button class="rb ${sess.role === r ? 'on' : ''}" data-a="role" data-arg="${r}">${ROLE_META[r][0]}</button>`).join('')}</div><button class="ibtn" data-a="openRoute" aria-label="测试路线">${ic('map')}</button></header><aside class="side">${sideHTML()}</aside><main class="stage">${phoneHTML()}</main></div>`;
}
function phoneHTML() {
  const wide = sess.role === 'ops';
  const toastH = ui.toast ? `<div class="toast" role="status">${esc(ui.toast)}</div>` : '';
  if (dbState === 'none') return `<div class="phone"><div class="scr"><div class="empty"><b>这个页面需要在 Claude 里打开</b>数据库只在 Claude 的 Artifact 窗口里可用。请从 Claude 里的链接打开本站。</div></div></div>`;
  if (dbState === 'error') return `<div class="phone"><div class="scr"><div class="empty"><b>数据库连接中断</b>请刷新页面再试。</div></div></div>`;
  if (!ready) return `<div class="phone"><div class="scr"><div class="empty"><b>正在连接…</b>首次打开会自动准备演示数据</div></div></div>`;
  const v = ({ agent: agentView, ent: entView, worker: workerView, ops: opsView })[sess.role]();
  const sheet = ui.sheet && ui.sheet.k === 'msgMenu' && SHEETS.msgPop ? SHEETS.msgPop(ui.sheet) : ui.sheet && ui.sheet.k === 'gmMenu' && SHEETS.gmPop ? SHEETS.gmPop(ui.sheet) : ui.sheet && SHEETS[ui.sheet.k] ? `<div class="sw" data-a="closeSheet" data-self="1"><div class="sh" role="dialog" aria-modal="true"><div class="gb"></div>${SHEETS[ui.sheet.k](ui.sheet)}</div></div>` : '';
  return `<div class="phone ${wide ? 'wide' : ''}"><div class="scr">${v[0]}</div>${v[1] || ''}${sheet}${ui.busy ? `<div class="busy">${esc(ui.busy)}</div>` : ''}${toastH}</div>`;
}
const SHEETS = {};

/* ---------- 通用组件 ---------- */
/* 每页顶上一句大白话：看懂了点“知道了”，以后不再出现（只记在本机） */
const TIP_KEY = 'zj.tips', tipMem = {};
function tipsOff() { try { return Object.assign({}, JSON.parse(localStorage.getItem(TIP_KEY) || '{}'), tipMem); } catch (e) { return Object.assign({}, tipMem); } }
const tip = (k, t) => tipsOff()[k] ? '' : `<div class="tip">${ic('info', 16)}<span>${t}</span><button data-a="tipOff" data-arg="${k}">知道了</button></div>`;
const chip = (t, k = '') => `<span class="chip ${k}">${t}</span>`;
const btn = (t, a, arg, k = '', x = '') => `<button class="btn ${k}" data-a="${a}"${arg != null ? ` data-arg="${esc(arg)}"` : ''} ${x}>${t}</button>`;
const hdr = (t, s, r = '') => `<div class="hd"><div style="min-width:0"><div class="ttl">${t}</div>${s ? `<div class="sub">${s}</div>` : ''}</div>${r}</div>`;
const navbar = (t, r = '') => `<div class="nb"><button class="back" data-a="back">${ic('chevL', 22)}返回</button><div class="nt">${esc(t)}</div><span class="nbr">${r}</span></div>`;
const bellBtn = () => { const n = unreadCount(); return `<button class="bell" data-a="openMsgs" aria-label="微信消息">${ic('bell', 22)}${n ? `<span class="badge">${n}</span>` : ''}</button>`; };
const sech = (t, s = '') => `<div class="sech"><h3>${t}</h3>${s ? `<span>${s}</span>` : ''}</div>`;
const li = (k, v) => `<div class="li"><span class="k">${k}</span><span class="v">${v}</span></div>`;
const empty = (t, s = '') => `<div class="empty"><b>${t}</b>${s}</div>`;
const alertBox = (t, k = '', i = 'info') => `<div class="alert ${k}">${ic(i, 18)}<div>${t}</div></div>`;
const F = (k, d = '') => ui.form[k] != null ? ui.form[k] : d;
function fld(label, name, o = {}) {
  const v = F(name, o.def != null ? o.def : '');
  const a = `id="f-${name}" data-f="${name}"${o.r ? ' data-r="1"' : ''} placeholder="${esc(o.ph || '')}"`;
  const inner = o.area ? `<textarea class="in" ${a} rows="${o.rows || 4}">${esc(v)}</textarea>` : `<input class="in" ${a} type="${o.type || 'text'}" ${o.im ? `inputmode="${o.im}"` : ''} ${o.max ? `maxlength="${o.max}"` : ''} value="${esc(v)}" autocomplete="off">`;
  return `<div class="fld"><label for="f-${name}">${label}</label>${inner}${o.hint ? `<div class="hint">${o.hint}</div>` : ''}</div>`;
}
const opts = (name, list, def) => `<div class="opts">${list.map(([v, t]) => `<button type="button" class="op ${F(name, def) === v ? 'on' : ''}" data-a="setf" data-arg="${name}|${esc(v)}">${t}</button>`).join('')}</div>`;
const chk = (name, t, s, def) => `<button type="button" class="chk ${F(name, def) ? 'on' : ''}" data-a="togf" data-arg="${name}|${def ? 1 : 0}" role="checkbox" aria-checked="${F(name, def) ? 'true' : 'false'}"><span class="bx">${ic('check', 16, 3)}</span><span><b>${t}</b>${s ? `<span class="s">${s}</span>` : ''}</span></button>`;
const prog = (a, b) => `<div class="prog"><i style="width:${b ? Math.min(100, Math.round(a / b * 100)) : 0}%"></i></div>`;
const avatar = n => `<span class="av">${esc(String(n || '?').slice(0, 1))}</span>`;
const tabbar = (role, items, active, badges = {}) => `<nav class="tabbar">${items.map(([k, t, i]) => `<button class="tb ${active === k ? 'on' : ''}" data-a="tab" data-arg="${k}">${ic(i, 24, 1.6)}${t}${badges[k] ? `<span class="badge">${badges[k]}</span>` : ''}</button>`).join('')}</nav>`;

/* ================= 事件 ================= */
const ACT = {};
function openSheet(k, p = {}) { ui.sheet = Object.assign({ k }, p); ui.form = Object.assign({}, p.form || {}); render(); }
function closeSheet() { ui.sheet = null; ui.form = {}; render(); }
function go(p, id) { ui.nav[sess.role].push({ p, id }); ui.form = {}; render(); }
function setRole(r) { sess.role = r; saveSess(); ui.sheet = null; ui.form = {}; try { history.replaceState(null, '', '#' + r); } catch (e) { } render(); }
Object.assign(ACT, {
  role: a => setRole(a),
  tab: a => { ui.tab[sess.role] = a; ui.nav[sess.role] = []; ui.form = {}; if (sess.role === 'worker' && a === 'msgs') markRead(myNotices()); render(); },
  back: () => { ui.nav[sess.role].pop(); ui.form = {}; render(); },
  closeSheet: () => closeSheet(),
  openMsgs: () => { const l = myNotices(); openSheet('msgs', { un: l.filter(n => !n.read).map(n => n.id) }); markRead(l); },
  openRoute: () => openSheet('route'),
  tipOff: k => { tipMem[k] = 1; try { const o = JSON.parse(localStorage.getItem(TIP_KEY) || '{}'); o[k] = 1; localStorage.setItem(TIP_KEY, JSON.stringify(o)); } catch (e) { } render(); },
  setf: a => { const i = a.indexOf('|'); ui.form[a.slice(0, i)] = a.slice(i + 1); render(); },
  togf: a => { const [k, d] = a.split('|'); ui.form[k] = !F(k, d === '1'); render(); },
  logout: () => { if (sess.role === 'agent') sess.agent = null; if (sess.role === 'ent') sess.ent = null; if (sess.role === 'worker') { sess.worker = null; sess.wAgent = null; } saveSess(); ui.nav[sess.role] = []; ui.sheet = null; ui.form = {}; render(); },
  pickAgent: a => { sess.agent = a; saveSess(); ui.tab.agent = 'chats'; ui.nav.agent = []; render(); },
  pickEnt: a => { sess.ent = a; saveSess(); ui.tab.ent = 'chats'; ui.nav.ent = []; render(); },
  regAgent: async () => {
    const name = F('rname').trim(); if (!name) return toast('请填写中介名称');
    const id = 'a' + uid(); await put('agents', id, { name, cert: 'none', vip: false, createdAt: T(), phone: F('rphone').trim() });
    ACT.pickAgent(id); toast('注册成功，先去“我的”完成认证');
  },
  regEnt: async () => {
    const name = F('rname').trim(), contact = F('rcontact').trim();
    if (!name || !contact) return toast('请填写企业名称和经办人');
    const id = 'e' + uid(); await put('ents', id, { name, contact, phone: F('rphone').trim(), verify: 'none', docs: { license: false, realname: false, authz: false }, hist: { done: 0, cancel: 0, reprice: 0, honor: 100 }, createdAt: T() });
    ACT.pickEnt(id); toast('注册成功');
  },
  workerIn: () => {
    const name = F('wname', '王小明').trim(), phone = F('wphone', '13900000001').trim();
    if (!name) return toast('请填写姓名'); if (!isPhone(phone)) return toast('请填写 11 位手机号');
    const info = wLoginInfo(); if (info === false) return;
    sess.worker = { name, phone }; if (info) sess.worker.info = info; saveSess(); ui.form = {}; flushWInfo(); render();
  },
  pickWAgent: a => { sess.wAgent = a; saveSess(); ui.tab.worker = 'jobs'; flushWInfo(); render(); },
  resetAsk: () => openSheet('resetAsk'),
  resetGo: () => { closeSheet(); resetDemo(false); }
});
const root0 = document.getElementById('root');
function runAct(el) {
  const f = ACT[el.dataset.a];
  if (f) { try { const r = f(el.dataset.arg, el); if (r && r.catch) r.catch(err => { console.error(err); toast('出错了，请再试一次'); }); } catch (err) { console.error(err); toast('出错了，请再试一次'); } }
}
root0.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  if (el.dataset.self && e.target !== el) return;
  runAct(el);
});
/* 手机上输入框还开着键盘时，点按钮：键盘一收起页面会跳一下，第一下经常点空（要点两三次才保存）。
   这里在手指抬起的那一刻就执行，不等键盘收起；紧跟着补发的那次 click 丢掉，免得执行两遍。 */
(function () {
  let dn = null, sx = 0, sy = 0, swallowAt = 0, swallowEl = null;
  const typing = () => { const a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && root0.contains(a)); };
  root0.addEventListener('pointerdown', e => {
    dn = null; if (e.pointerType !== 'touch' || !typing()) return;
    const b = e.target.closest('button[data-a]'); if (!b || b.disabled || b.dataset.self) return;
    dn = b; sx = e.clientX; sy = e.clientY;
  });
  root0.addEventListener('pointerup', e => {
    const b = dn; dn = null; if (!b) return;
    if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) return;
    const up = e.target.closest && e.target.closest('button[data-a]'); if (up !== b) return;
    swallowAt = Date.now(); swallowEl = b.dataset.a + '|' + (b.dataset.arg || '');
    runAct(b);
  });
  root0.addEventListener('click', e => {
    if (!swallowAt || Date.now() - swallowAt > 900) return;
    const b = e.target.closest('button[data-a]'); if (!b) return;
    if (b.dataset.a + '|' + (b.dataset.arg || '') === swallowEl) { swallowAt = 0; e.stopPropagation(); e.preventDefault(); }
  }, true);
})();
root0.addEventListener('compositionstart', () => { ui.comp = true; });
root0.addEventListener('compositionend', () => { setTimeout(() => { ui.comp = false; if (ui.pend) { ui.pend = false; schedule(); } }, 30); });
root0.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target && e.target.id === 'f-cmsg') { e.preventDefault(); ACT.chatSend(); } });
root0.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.f) { ui.form[t.dataset.f] = t.value; if (t.classList.contains('cta')) growTa(t); const gm = { area: '地区', qty: '人数', pay: '工资', title: '岗位' }[t.dataset.f]; if (gm && ui.form._guess && ui.form._guess.length) ui.form._guess = ui.form._guess.filter(g => g.indexOf(gm) !== 0); if (t.dataset.r) render(); } });
root0.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.f && t.tagName === 'SELECT') { ui.form[t.dataset.f] = t.value; render(); } });
window.addEventListener('hashchange', () => { try { const h = location.hash.replace('#', ''); if (ROLES.includes(h) && h !== sess.role) setRole(h); } catch (e) { } });

/* ================= 通用弹层 ================= */
SHEETS.msgs = s => `<h2>微信消息</h2><div class="hint">模拟微信提醒：正式版通过服务号和订阅消息推送，这里展示会收到的内容。</div>${noticeList(myNotices(), s.un)}`;
SHEETS.route = () => `<h2>测试路线</h2><div class="grp"><button class="li" data-a="togProd"><span class="t"><b>正式版视角</b><span>隐藏顶部的角色切换，像真实用户一样只看到自己的页面；换身份请到“我的”里</span></span>${ui.prod ? chip('已开启', 'g') : chip('已关闭')}</button></div><div class="hint">点步骤可切换到对应角色。多开浏览器窗口，各扮一个角色，操作会实时同步。</div>${routeHTML()}${clockHTML()}`;
SHEETS.resetAsk = () => `<h2>恢复初始演示数据？</h2><div class="alert b">${ic('alert', 18)}<div>会清空所有人在测试站里做过的操作（订单、接单、报名、对账、消息），回到刚开始的样子。</div></div><div class="btns">${btn('取消', 'closeSheet', null, 'sec')}${btn('确认恢复', 'resetGo', null, 'bad')}</div>`;

/* ================= 登录页 ================= */
function loginView(r) {
  if (r === 'agent') {
    const list = vals('agents').sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return [`${hdr('中介端', '选一个测试账号进入，或注册新的')}
    <div class="grp">${list.map(a => `<button class="li" data-a="pickAgent" data-arg="${esc(a.id)}">${avatar(a.name)}<span class="t"><b>${esc(a.name)}</b><span>${a.cert === 'verified' ? '已认证中介' : a.cert === 'pending' ? '认证审核中' : '还没有认证'}</span></span>${ic('chevR', 18)}</button>`).join('') || empty('还没有中介账号')}</div>
    ${sech('注册新中介')}<div class="card stack">${fld('中介名称', 'rname', { ph: '例如：小林人力' })}${fld('手机号（选填）', 'rphone', { im: 'numeric', ph: '11 位手机号', max: 11 })}${btn('注册并进入', 'regAgent', null, 'block')}</div>`];
  }
  if (r === 'ent') {
    const list = vals('ents').sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return [`${hdr('企业端', '选一个测试账号进入，或注册新的')}
    <div class="grp">${list.map(e => `<button class="li" data-a="pickEnt" data-arg="${esc(e.id)}">${avatar(e.name)}<span class="t"><b>${esc(e.name)}</b><span>${e.verify === 'verified' ? '已核验企业' : e.verify === 'pending' ? '核验审核中' : e.verify === 'rejected' ? '核验未通过' : '还没有核验'}</span></span>${ic('chevR', 18)}</button>`).join('') || empty('还没有企业账号')}</div>
    ${sech('注册新企业')}<div class="card stack">${fld('企业名称', 'rname', { ph: '例如：恒达电子厂' })}${fld('经办人姓名', 'rcontact', { ph: '负责招聘的人' })}${fld('经办人手机（选填）', 'rphone', { im: 'numeric', max: 11 })}${btn('注册并进入', 'regEnt', null, 'block')}</div>`];
  }
  return [`${hdr('求职者端', '正式版里，求职者是扫中介发的海报进来的')}
  <div class="card stack">${fld('你的姓名（必填）', 'wname', { def: '王小明' })}${fld('手机号', 'wphone', { def: '13900000001', im: 'numeric', max: 11 })}${wLoginMore()}${btn('登录', 'workerIn', null, 'block')}<div class="hint">测试站：名字和手机号随便填。不同窗口用不同的名字和手机号，就是不同的求职者。</div></div>`];
}
function workerPickAgent() {
  const list = vals('agents').sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  return [`${hdr('你是从哪里来的？', '模拟：你扫了哪个中介发的海报')}
  <div class="grp">${list.map(a => `<button class="li" data-a="pickWAgent" data-arg="${esc(a.id)}">${avatar(a.name)}<span class="t"><b>${esc(a.name)}</b><span>${a.cert === 'verified' ? '平台认证中介' : '未认证'}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>
  <button class="lnk" data-a="logout">换一个身份</button>`];
}
/* ================= 中介端 ================= */
const TABS = {
  agent: [['chats', '消息', 'msg'], ['pool', '单子', 'list'], ['people', '人选', 'users'], ['me', '我的', 'user']],
  ent: [['chats', '消息', 'msg'], ['orders', '订单', 'list'], ['stmts', '对账', 'file'], ['me', '我的', 'building']],
  worker: [['jobs', '岗位', 'briefcase'], ['mine', '我的报名', 'file'], ['msgs', '消息', 'bell']]
};
const amountOf = (f, q) => Math.round(f.amount * (f.mode === 'once' ? 1 : q) * 100) / 100;
const CERT_CHIP = a => a.cert === 'verified' ? chip(TIERS[tierOf(a)][0], TIERS[tierOf(a)][1]) : a.cert === 'pending' ? chip('认证审核中', 'w') : a.cert === 'rejected' ? chip('认证未通过', 'b') : chip('未认证');
const SIG_CHIP = { signup: ['已报名', ''], recommended: ['待企业确认', 'i'], arrived: ['已到岗', 'g'], noshow: ['没来', 'b'], declined: ['企业说不合适', 'w'], withdrawn: ['已退出', ''], dup: ['重复报名', 'w'], released: ['超报未用上', ''] };
const myClaims = (a, all) => vals('claims').filter(c => c.agentId === a.id && (all || c.status === 'active' || c.status === 'closed')).sort(byNew);

function todos(a) {
  const L = [], t = T();
  vals('orders').forEach(o => { const n = members(o.id).includes(a.id) ? pendingAsks(o.id, a.id) : 0; if (n) L.push({ p: 0, k: 'w', i: 'alert', t: `${o.title}：企业有 ${n} 件事等你回复`, s: '在订单群里点按钮回复，只有企业看得到', a: 'openChat', arg: o.id, u: 1, o: o.id, lab: `企业等你回复 ${n} 件` }); });
  unreadThreads().forEach(c => {
    if (c.pair) { const lo = c.last && D.orders[c.last.oid], nm = sess.role === 'ent' ? (D.agents[c.aid] || {}).name : (D.ents[c.pair] || {}).name; L.push({ p: 1, k: 'i', i: 'msg', t: `${nm || '对方'}：${c.un} 条新消息`, s: lo ? `「${lo.title}」私聊，点开回复` : '私聊，点开回复', a: 'openDm', arg: sess.role === 'ent' ? c.oid + '|' + c.aid : c.oid, u: 1, o: lo ? lo.id : c.oid, lab: '私聊 ' + c.un + ' 条新消息' }); return; }
    const o = D.orders[c.oid]; if (o) L.push({ p: 1, k: 'i', i: 'msg', t: c.aid ? `${o.entName}：${c.un} 条新消息` : `${o.title} 订单群：${c.un} 条新消息`, s: c.aid ? `「${o.title}」私聊，点开回复` : '企业在群里发了消息或改了订单，点开看看', a: c.aid ? 'openDm' : 'openChat', arg: c.oid, u: 1, o: c.oid, lab: (c.aid ? '私聊 ' : '订单群 ') + c.un + ' 条新消息' }); });
  myClaims(a).forEach(c => {
    const o = D.orders[c.orderId]; if (!o) return;
    const s = cstat(c.id), sts = vals('statements').filter(x => x.claimId === c.id);
    if (s.signup) L.push({ p: 1, k: '', i: 'send', t: `${o.title}：${s.signup} 位求职者待报给企业`, s: '报给企业后才会留痕，企业才能确认到岗', a: 'goClaim', arg: c.id, u: 1, o: o.id, lab: `${s.signup} 人待报给企业` });
    if (c.status === 'active') { const rest = c.deadline - t; if (s.filled < c.qty && rest > 0 && rest < 8 * H) L.push({ p: 2, k: 'w', i: 'clock', t: `${o.title}：还差 ${c.qty - s.filled} 人报满`, s: `还剩 ${fmtLeft(rest)}，超时没报满的名额会自动释放`, a: 'goClaim', arg: c.id, u: 1, o: o.id, lab: `还差 ${c.qty - s.filled} 人报满` }); }
    const dsp = sts.find(x => x.status === 'dispute'), drf = sts.find(x => x.status === 'draft');
    if (dsp) L.push({ p: 0, k: 'w', i: 'alert', t: `${o.title}：企业对账有异议`, s: '核对后重新发送', a: 'goStmt', arg: dsp.id, u: 1, o: o.id, lab: '对账有异议' });
    else if (drf) L.push({ p: 2, k: '', i: 'file', t: `${o.title}：对账单草稿待发送`, s: '核对工时后发给企业确认', a: 'goStmt', arg: drf.id, u: 1, o: o.id, lab: '对账单草稿待发送' });
    else if (s.arr && !sts.length) L.push({ p: 2, k: '', i: 'file', t: `${o.title}：${s.arr} 人已到岗，可以对账`, s: '生成对账单，填工时发给企业', a: 'goClaim', arg: c.id, u: 1, o: o.id, lab: `${s.arr} 人已到岗，可以对账` });
    sts.filter(x => x.status === 'confirmed').forEach(x => L.push({ p: 1, k: '', i: 'coin', t: `${x.title}：待标记收款 ${money(x.total)}`, s: '企业已确认，收到款后在这里记一笔', a: 'goStmt', arg: x.id, u: 1, o: o.id, lab: `待标记收款 ${money(x.total)}` }));
  });
  return L.sort((x, y) => x.p - y.p);
}

function agentView() {
  const a = A(); if (!a) return loginView('agent');
  const n = nav(), top = n[n.length - 1];
  if (top && top.p === 'chat') return [chatPage(top.id), chatComposer(top.id)];
  if (top && top.p === 'dm') { const [o_, a_] = String(top.id).split('|'); return [dmPage(o_, a_), dmComposer(o_, a_)]; }
  if (top && top.p === 'grp') return [grpPage(top.id), grpBar(top.id)];
  if (top && top.p === 'claim') return [claimPage(top.id), claimBar(top.id)];
  if (top && top.p === 'stmt') return [stmtPage(top.id, 'agent'), ''];
  const tab = ui.tab.agent;
  const body = ({ home: agentHome, pool: agentPool, people: peoplePage, chats: chatsPage, me: agentMe })[tab](a);
  const td = (typeof homeTodos === 'function' ? homeTodos(a) : todos(a)).length;
  const sb = tab === 'people' && typeof pplBar === 'function' ? pplBar(a) : '';
  return [body, sb || tabbar('agent', TABS.agent, tab, { chats: unreadThreads().length || '' })];
}

function certBanner(a) {
  if (a.cert === 'verified') return '';
  if (a.cert === 'pending') return alertBox('认证资料已提交，等平台审核。通过后才能接单。（测试：到运营端点“通过”）', 'i', 'clock');
  return `<div class="alert">${ic('lock', 18)}<div>${a.cert === 'rejected' ? '认证没有通过：' + esc(a.certNote || '资料不清晰') + '。' : ''}完成中介许可证认证，才能接单。没认证可以先浏览。<div style="margin-top:8px">${btn('去认证', 'openCert', null, 'sm dark')}</div></div></div>`;
}

function agentHome(a) {
  const cl = myClaims(a), L = todos(a), all = !!ui.seg.homeAll, shown = all ? L : L.slice(0, 3);
  const st = cl.map(c => cstat(c.id));
  const confirmed = vals('statements').filter(x => x.agentId === a.id && x.status === 'confirmed');
  const poolN = vals('orders').filter(o => visibleOrder(o, a) && orderLeft(o) > 0 && !cl.some(c => c.orderId === o.id)).length;
  return `${hdr(`你好，${esc(a.name)}`, a.vip ? 'VIP 会员' : '今天只看这几件事', bellBtn())}
  ${certBanner(a)}
  ${tip('agent-home', '这里只列现在要你动手的事，办完就消失。想接新单，点下面的绿色按钮。')}
  <div class="kp four"><div><div class="n num">${cl.filter(c => c.status === 'active').length}</div><div class="l">接着的单</div></div><div><div class="n num">${sum(st.map(s => s.signup))}</div><div class="l">等报给企业</div></div><div><div class="n num">${sum(st.map(s => s.arr))}</div><div class="l">已到岗</div></div><div><div class="n num">${Math.round(sum(confirmed.map(x => x.total)))}</div><div class="l">待收返费</div></div></div>
  ${sech('要办的事', L.length ? `${L.length} 件` : '')}
  ${shown.length ? `<div class="stack">${shown.map(x => `<button class="todo ${x.k}" data-a="${x.a}" data-arg="${esc(x.arg)}"><span class="ti">${ic(x.i, 20)}</span><span class="sp"><b>${esc(x.t)}</b><span class="s">${esc(x.s)}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>` : empty('现在没有要办的事', '去“单子”看看新单，或者先把求职者录进“人选”')}
  ${L.length > 3 ? `<button class="lnk" data-a="seg" data-arg="homeAll|${all ? '' : '1'}">${all ? '收起 ›' : `还有 ${L.length - 3} 件，全部看看 ›`}</button>` : ''}
  <button class="btn block" data-a="tab" data-arg="pool">${ic('list', 20)}看新单子（${poolN} 张可接）</button>
  ${a.vip ? '' : `<button class="vipb" data-a="openVip"><span class="vi">${ic('crown', 20)}</span><span class="sp"><b>升级 VIP</b><span class="s">看企业付款信用，新单自动提醒，人选自动匹配</span></span>${chip('VIP', 'v')}</button>`}`;
}

function poolBody(a) {
  const f = ui.filter;
  const FL = [['all', '全部'], ['fav', '我关注的'], ['urgent', '加急'], ['stay', '包吃住'], ['high', '高返费']];
  let list = vals('orders').filter(o => visibleOrder(o, a));
  if (f === 'fav') list = list.filter(o => isFollow(a.id, o.entId));
  if (f === 'urgent') list = list.filter(o => o.urgent);
  if (f === 'stay') list = list.filter(o => (o.tags || []).some(t => /包吃|包住/.test(t)));
  if (f === 'high') list = list.filter(o => feeEst(o.fee) >= 500);
  list.sort((x, y) => (orderLeft(y) > 0) - (orderLeft(x) > 0) || ((y.topUntil || 0) > T()) - ((x.topUntil || 0) > T()) || (smartFor(y, a) ? 1 : 0) - (smartFor(x, a) ? 1 : 0) || byNew(x, y));
  return `<div class="fch">${FL.map(([k, t]) => `<button class="fc ${f === k ? 'on' : ''}" data-a="filter" data-arg="${k}">${t}</button>`).join('')}</div>
  ${a.cert !== 'verified' ? alertBox('你还没通过认证，可以浏览订单，但不能接单。', '', 'lock') : ''}
  ${list.length ? `<div class="stack">${list.map(o => poolCard(o, a)).join('')}</div>` : empty('这个分类里暂时没有订单', '企业发布新订单后会立刻出现在这里')}`;
}
/* 钱的两块分开标清：返费 = 中介赚的；工资 = 求职者拿的（企业直接发） */
function moneyBlock(o, role) {
  const cell = (k, v, sub, big) => `<div><span class="k">${k}</span><span class="v ${big ? 'g' : ''}">${v}</span><span class="s">${sub}</span></div>`;
  const earn = big => cell(role === 'agent' ? '返费 · 你赚' : '返费 · 付给中介', big ? `<b class="num">${o.fee.amount}</b><span class="u">${feeUnit(o.fee)}</span>` : `<b class="num">${o.fee.amount}</b> ${feeUnit(o.fee)}`, big ? `约 ${money(feeEst(o.fee))}/人<br>${feeEstNote(o.fee)}` : `约 ${money(feeEst(o.fee))}/人`, big);
  const pay = big => cell(role === 'agent' ? '工资 · 求职者拿' : '工资 · 你发给求职者', big ? `<b class="num">${esc(o.pay.amount)}</b><span class="u">元/${esc(o.pay.unit)}</span>` : `<b class="num">${esc(o.pay.amount)}</b> 元/${esc(o.pay.unit)}`, role === 'agent' ? '企业直接发给他' : '平台不经手', big);
  return `<div class="mny">${role === 'agent' ? pay(false) + earn(true) : earn(false) + pay(true)}</div>`;
}
function poolCard(o, a) {
  const e = D.ents[o.entId] || {}, st = entStats(e), left = orderLeft(o), got = o.qty - left;
  const mine = liveClaims(o.id).find(c => c.agentId === a.id && c.status === 'active');
  const tg = (o.tags || []).map(t => chip(esc(t))).join('') + (needShort(o) ? chip(needShort(o), 'w') : '') + ((o.imgs || []).length ? chip('有照片 ' + o.imgs.length) : '');
  return `<div class="card oc" style="${left ? '' : 'opacity:.6'}">
    <div class="rowx"><div class="oi">${ic(orderIcon(o.title), 24)}</div><div class="sp"><div class="rowx" style="gap:6px;flex-wrap:wrap"><span class="ot">${esc(o.title)}</span>${chip('一手单', 'g')}${o.urgent ? chip('加急', 'w') : ''}${hotChip(o)}${expChip(o)}</div><div class="meta">${esc(o.area)} · 招 ${o.qty} 人 · ${ago(o.createdAt)}发布</div>${locLine(o)}</div><button class="star ${isFollow(a.id, e.id) ? 'on' : ''}" data-a="follow" data-arg="${esc(e.id)}" aria-label="关注这家企业" title="关注这家企业">${ic('star', 20)}</button></div>
    ${moneyBlock(o, 'agent')}
    ${tg ? `<div class="chips">${tg}</div>` : ''}
    <button class="coline" data-a="openCredit" data-arg="${esc(e.id)}"><b>${esc(e.name)}</b><span>守信率 ${st.honor}%${coopN(a.id, e.id) ? ' · 合作过 ' + coopN(a.id, e.id) + ' 次' : ''}</span><i>信用档案 ›</i></button>${o.priorityUntil && T() < o.priorityUntil ? `<div class="chips">${chip('收藏你的企业先发给你，别家暂时看不到', 'v')}</div>` : ''}
    <div class="pg">${prog(got, o.qty)}<div><span>已接 ${got}/${o.qty} 人</span><b>${left ? '还缺 ' + left + ' 人' : '已接完'}</b></div></div>
    <div class="btns">${btn(ic('msg', 18) + '问企业' + (threadUnread(o.id) ? `（${threadUnread(o.id)}）` : ''), 'openDm', o.id, 'sec', 'style="flex:1"')}${mine ? btn('看我接的单', 'goClaim', mine.id, '', 'style="flex:2"') : left ? btn('看看并接单', 'openOrder', o.id, '', 'style="flex:2"') : btn('已经被接完了', 'noop', null, '', 'disabled style="flex:2"')}</div></div>`;
}

SHEETS.order = s => {
  const o = D.orders[s.id], a = A(); if (!o) return `<h2>订单已下架</h2>`;
  const e = D.ents[o.entId] || {}, st = entStats(e), left = orderLeft(o), mx = maxQty(a, left), tb = a ? tierBlock(a, o) : '';
  const q = Math.max(1, Math.min(mx || 1, +F('qty', Math.min(5, mx) || 1)));
  const ok = a && a.cert === 'verified';
  return `<div class="rowx"><div class="oi">${ic(orderIcon(o.title), 24)}</div><div class="sp"><h2>${esc(o.title)}</h2><div class="meta">${esc(e.name)} · ${esc(o.area)} · 招 ${o.qty} 人</div></div></div>
  ${photoStrip(o)}
  <div class="fee"><div><span class="big num">${o.fee.amount}</span><span class="u">${feeUnit(o.fee)}</span></div><div class="r"><b>约 ${money(feeEst(o.fee))}/人</b>${feeEstNote(o.fee)}</div></div>
  <div class="grp">${needShort(o) ? li('对中介的要求', needTxt(o)) : ''}${li('工资', esc(payTxt(o.pay)) + '（企业直接发给求职者）')}${li('返费方式', esc(feeTxt(o.fee)))}${gateRow(o, a)}${li('对账', esc(feeSettle(o.fee)))}${li('接单后价格', '接单就定下了。企业想改价，要你同意才算，不同意仍按原价')}${li('30 天保护', '报名后 30 天，这个人算先报的中介的，别家再报同一个人会被标记')}${li('时间', '接单后 24 小时内把人报满，没报满的名额会自动放出来')}${li('企业', `守信率 ${st.honor}% · 撤单 ${st.cancel} · 改价 ${st.reprice}`)}${o.when ? li('到岗 / 面试', esc(o.when)) : ''}${locRow(o)}${expRow(o)}${tagRow(o)}${o.desc ? li('说明', esc(o.desc)) : ''}${reqRows(o)}</div>
  <button class="lnk" data-a="openCredit" data-arg="${esc(e.id)}">看这家企业的信用档案（付款快慢、对账异议）›</button>
  <button class="lnk" data-a="openDm" data-arg="${esc(o.id)}">有疑问？先私聊问问企业（别家中介看不到）›</button>
  ${ok ? '' : alertBox('需要先通过中介认证才能接单。', '', 'lock')}${ok && tb ? alertBox(tb, '', 'lock') : ''}
  ${left > 0 ? `<div class="card flat rowx"><div class="sp"><b>接几个人</b><div class="meta">一次最多 ${maxQty(a, 99)} 个${relNote(a)}，还剩 ${left} 个</div></div><div class="stp"><button data-a="qtyStep" data-arg="-1|${mx}" aria-label="减少">−</button><b class="num">${q}</b><button data-a="qtyStep" data-arg="1|${mx}" aria-label="增加">+</button></div></div>` : ''}
  <div class="btns">${btn(ic('flag', 18) + '举报', 'openReport', o.id, 'sec')}${left > 0 ? (ok && tb ? btn('补交证件', 'openCert') : btn(ok ? `接单 ${q} 人` : '先去认证', ok ? 'claimGo' : 'openCert', o.id)) : btn('已接完', 'noop', null, '', 'disabled')}</div>`;
};
SHEETS.report = s => {
  const o = D.orders[s.id]; if (!o) return '<h2>订单不存在</h2>';
  return `<h2>举报这张订单</h2><div class="hint">${esc(o.title)} · ${esc((D.ents[o.entId] || {}).name)}</div>
  ${opts('reason', [['收费', '向求职者收费/押金'], ['不接待', '人到了，企业不接待/不收'], ['不认账', '企业说人没来，不认账'], ['不实', '信息不实'], ['联系不上', '企业联系不上'], ['其他', '其他']], '收费')}
  ${fld('补充说明（选填）', 'rtext', { area: 1, rows: 3, ph: '说一下发生了什么' })}
  ${btn('提交举报', 'reportGo', o.id, 'block')}`;
};
SHEETS.cert = s => {
  const a = A(); if (!a) return '';
  if (a.cert === 'verified') return `<h2>中介认证</h2>${alertBox('已通过认证。许可证信息会自动写进你的海报和报名页，求职者能看到。', 'g', 'shield')}<div class="grp">${li('许可证编号', esc(a.licNo))}${li('有效期至', esc(a.licExpire))}${li('监督电话', esc(a.supPhone))}</div><div class="hint">到期前 30 天会提醒你更新，过期后不能接单新订单。</div>`;
  if (a.cert === 'pending') return `<h2>中介认证</h2>${alertBox('已提交，等平台审核。（测试：到运营端点“通过”）', 'i', 'clock')}<div class="grp">${li('许可证编号', esc(a.licNo))}${li('有效期至', esc(a.licExpire))}${li('监督电话', esc(a.supPhone))}</div>`;
  return `<h2>中介认证</h2><div class="hint">提交《人力资源服务许可证》信息。通过后，编号、有效期和监督电话会自动印到海报和报名页上。测试站里证件照片只是模拟。</div>
  ${a.cert === 'rejected' ? alertBox('上次没通过：' + esc(a.certNote || '资料不清晰'), 'b', 'alert') : ''}
  ${fld('许可证编号', 'licNo', { ph: '例如：演示-粤东-0099' })}${fld('有效期至', 'licExpire', { type: 'date' })}${fld('监督电话', 'supPhone', { im: 'tel', ph: '许可证上的监督电话' })}
  ${chk('licFile', '上传许可证照片（模拟）', '测试站不会真的上传', false)}
  ${btn('提交认证', 'certGo', null, 'block')}`;
};
SHEETS.addw = s => {
  const c = D.claims[s.id]; if (!c) return '';
  return `<h2>新增求职者</h2><div class="hint">先写名字，再写手机号。报上去后，这个人 30 天内算你的：别的中介再报同一个人，会被标记。他也会自动存进你的“人选”。</div>
  ${fld('名字', 'wn', { ph: '求职者姓名', max: 10 })}${fld('手机号', 'wp', { im: 'numeric', max: 11, ph: '11 位手机号' })}
  ${btn('添加', 'addwGo', c.id, 'block')}`;
};
SHEETS.appeal = s => {
  const g = D.signups[s.id]; if (!g) return '';
  const days = g.ownerAt ? Math.max(1, Math.round((T() - g.ownerAt) / DAY)) : 0;
  return `<h2>申诉</h2><div class="alert i">${ic('info', 18)}<div>${esc(g.name)} 在 ${days} 天内已被其他中介先报给这家企业。平台只记录报名和报给企业的时间，不判定你们之间的私下约定。${g.regAt ? `<br>你在 ${fmtDate(g.regAt)} 把这个人登记进了“人选”，申诉时会一并记录。` : ''}</div></div>
  ${fld('说明情况', 'atext', { area: 1, rows: 4, ph: '例如：求职者是我先联系的，有聊天记录' })}${btn('提交申诉', 'appealGo', g.id, 'block')}`;
};
SHEETS.withdrawClaim = s => `<h2>不接这单了？</h2><div class="hint">未到岗的名额会释放给其他中介，已报名的求职者会被标记为退出。</div><div class="btns">${btn('再想想', 'closeSheet', null, 'sec')}${btn('确认放弃', 'wdClaimGo', s.id, 'bad')}</div>`;
SHEETS.paid = s => { const x = D.statements[s.id]; if (!x) return ''; return `<h2>标记已收款？</h2><div class="hint">${esc(x.title)} · ${money(x.total)}。款项在平台外结算，这里只记一笔，企业会收到通知，也会计入企业的守信率。</div><div class="btns">${btn('还没收到', 'closeSheet', null, 'sec')}${btn('已收到，标记', 'paidGo', x.id)}</div>`; };

function claimCard(c) {
  const o = D.orders[c.orderId]; if (!o) return '';
  const s = cstat(c.id), t = T();
  const st = c.status === 'active' ? (c.deadline > t ? chip('报名中', 'g') : chip('结算中')) : chip('报名已结束');
  const hint = c.status === 'active' ? (s.filled >= c.qty ? '已报满，去报给企业' : `还剩 ${fmtLeft(c.deadline - t)} 报满，超时自动释放`) : (c.releasedQty ? `已释放 ${c.releasedQty} 个名额` : '');
  return `<button class="card oc" style="border:0;text-align:left;width:100%;color:inherit" data-a="goClaim" data-arg="${esc(c.id)}">
    <div class="rowx"><div class="oi">${ic(orderIcon(o.title), 24)}</div><div class="sp"><div class="rowx" style="gap:6px;flex-wrap:wrap"><span class="ot">${esc(o.title)}</span>${st}</div><div class="meta">${esc(o.entName)} · ${esc(o.area)}</div></div>${ic('chevR', 18)}</div>
    <div class="sts"><div><b class="num">${c.qty}</b><span>接单</span></div><div><b class="num ${s.filled >= c.qty ? 'g' : ''}">${s.filled}</b><span>已报名</span></div><div><b class="num">${s.rec}</b><span>已报企业</span></div><div><b class="num ${s.arr ? 'g' : ''}">${s.arr}</b><span>已到岗</span></div></div>
    ${s.signup || threadUnread(c.orderId) ? `<div class="chips">${s.signup ? chip(s.signup + ' 人待报给企业', 'w') : ''}${threadUnread(c.orderId) ? chip(threadUnread(c.orderId) + ' 条新消息', 'w') : ''}</div>` : ''}
    ${hint ? `<div class="meta">${esc(hint)}</div>` : ''}</button>`;
}
function claimsBody(a) {
  const seg = ui.seg.claims || 'run';
  const all = myClaims(a, true);
  const run = all.filter(c => (c.status === 'active' || c.status === 'closed') && D.orders[c.orderId] && D.orders[c.orderId].status === 'open');
  const end = all.filter(c => !run.includes(c));
  const list = seg === 'run' ? run : end;
  return `<div class="fch"><button class="fc ${seg === 'run' ? 'on' : ''}" data-a="seg" data-arg="claims|run">进行中 ${run.length}</button><button class="fc ${seg === 'end' ? 'on' : ''}" data-a="seg" data-arg="claims|end">已结束 ${end.length}</button></div>
  ${list.length ? `<div class="stack">${list.map(claimCard).join('')}</div>` : empty(seg === 'run' ? '还没有接单' : '没有已结束的订单', seg === 'run' ? '去找一张单子' : '')}
  ${seg === 'run' && !run.length ? btn('去找单子', 'seg', 'pool|new', 'block') : ''}`;
}
function agentPool(a) {
  const seg = ui.seg.pool || 'new';
  const mineN = myClaims(a).filter(c => c.status === 'active' && D.orders[c.orderId] && D.orders[c.orderId].status === 'open').length;
  return `${hdr('单子', seg === 'new' ? '企业直接发的单，没有中间商' : seg === 'deck' ? '一张一张刷，看中的点“接这单”' : '你接的单、报名的人、对账都在这里', bellBtn())}
  ${seg === 'deck' ? '' : tip('agent-pool2', '看到合适的单，点“进群看看”：在群里看完整招聘，再点“接这单”。变化想知道，点右上角“提醒我”。')}
  <div class="segc"><button class="${seg === 'new' ? 'on' : ''}" data-a="seg" data-arg="pool|new">找单子</button><button class="${seg === 'deck' ? 'on' : ''}" data-a="seg" data-arg="pool|deck">刷卡</button><button class="${seg === 'mine' ? 'on' : ''}" data-a="seg" data-arg="pool|mine">我接的${mineN ? ' ' + mineN : ''}</button></div>
  ${seg === 'mine' ? claimsBody(a) : seg === 'deck' ? deckAgent(a) : poolBody(a)}`;
}

function sigRow(g, c) {
  let [txt, k] = SIG_CHIP[g.status] || [g.status, ''];
  if (g.spare && g.status === 'signup') { txt = '超报'; k = 'w'; }
  let acts = '';
  if (g.status === 'signup' && !g.spare) acts = `<button class="btn sm" data-a="sigRec" data-arg="${esc(g.id)}">报给企业</button>`;
  if (g.status === 'dup') acts = `<button class="btn sm sec" data-a="openAppeal" data-arg="${esc(g.id)}">申诉</button>`;
  const sub = g.status === 'dup' ? `已被其他中介先报（${Math.max(1, Math.round((T() - g.ownerAt) / DAY))} 天内），你这边不能再报` : g.spare && g.status === 'signup' ? `${telLink(g.phone)} · 超报：有空位会自动顶上，现在不用报给企业` : `${telLink(g.phone)} · ${g.from === 'worker' ? '求职者自己报名' : '你添加'} · ${ago(g.createdAt)}${g.recAt ? ' · 报给企业于 ' + fmtDate(g.recAt) : ''}`;
  if (g.status === 'recommended' || g.status === 'arrived') acts = contactAct(g) + acts;
  if (g.status === 'recommended' && g.confirm !== 'yes') acts = `<button class="btn sm sec" data-a="remindWorker" data-arg="${esc(g.id)}">提醒他确认</button>` + acts;
  const more = (g.status === 'signup' || g.status === 'recommended') ? `<button class="lnk" data-a="sigWd" data-arg="${esc(g.id)}" aria-label="标记退出">退出</button>` : '';
  return `<div class="wk wr">${avatar(g.name)}<div class="t"><b>${esc(g.name)} ${chip(txt, k)}${contactChip(g)}${confirmChip(g)}</b><span>${g.status === 'dup' ? esc(sub) : sub}</span>${infoRowA(g)}</div><div class="ac">${acts}${more}</div></div>`;
}
function claimPage(cid) {
  const c = D.claims[cid], o = c && D.orders[c.orderId], a = A();
  if (!c || !o) return navbar('接单') + empty('找不到这条接单');
  const s = cstat(cid), t = T();
  const pr = vals('priceReqs').filter(r => r.claimId === cid && r.status === 'pending');
  const sts = vals('statements').filter(x => x.claimId === cid).sort(byNew);
  const canAdd = c.status === 'active' && (s.filled < c.qty || s.spare < spareCap(c));
  const f = c.lockedFee, freed = claimFreed(c), again = freed && canRejoin(o, a);
  const grpRows = (title, list) => list.length ? `${sech(title, list.length + ' 人')}<div class="grp">${list.map(g => sigRow(g, c)).join('')}</div>` : '';
  const by = k => s.all.filter(g => g.status === k && !g.spare).sort(byNew);
  const spl = s.all.filter(g => g.spare && g.status === 'signup').sort((x, y) => x.createdAt - y.createdAt);
  const flt = ui.seg[segKey('c', cid)] || '';
  const open = sts.some(x => x.status === 'draft' || x.status === 'sent' || x.status === 'dispute');
  const canStmt = s.arr > 0 && !open && (f.mode !== 'once' || !sts.length) && (f.mode !== 'month' || sts.length < (f.months || 6));
  return `${navbar(o.title, c.status === 'active' ? chip('报名中', 'g') : freed ? chip('名额已释放', 'w') : chip('已结束'))}
  ${freed ? `<div class="alert">${ic('alert', 18)}<div><b>名额已释放</b><br>接单后 24 小时内没有报人，${c.releasedQty} 个名额已经还给企业。${again ? '企业还在招，可以重新接。' : '企业现在不招新人了，这里只能看记录。'}</div></div>${again ? btn('重新接这单', 'peekClaim', o.id, 'block') : ''}` : ''}
  <div class="card stack">
    <div class="rowx"><div class="oi">${ic(orderIcon(o.title), 24)}</div><div class="sp"><div class="ot">${esc(o.title)}</div><div class="meta">${esc(o.entName)} · ${esc(o.area)}</div></div></div>
    ${freed ? '' : `<div class="kp four">${kpTile('c', cid, 'q', c.qty, '接了')}${kpTile('c', cid, 'live', s.filled, '报名', flt === 'live')}${kpTile('c', cid, 'arr', s.arr, '到岗', flt === 'arr')}${kpTile('c', cid, 'sp', s.spare, '超报', flt === 'sp')}</div>
    ${prog(s.filled, c.qty)}`}
    ${c.status === 'active' ? `<div class="spare-bar">${ic('fire', 16)}<span>超报 <b>${s.spare}</b>/${spareCap(c)}　<i>名额满了也能多报几个人（建议超报 ${spareHint(c)} 人${spareWhy(c) ? '，' + spareWhy(c) : ''}）：有人没到，超报的自动顶上。企业只看到“火爆”，看不到名单；没用上不算爽约。</i>${spareNudge(c, s)}</span></div>` : ''}
    <div class="meta">${freed ? '' : c.status === 'active' ? (s.filled >= c.qty ? '已报满，去报给企业。' : `还剩 ${fmtLeft(c.deadline - t)} 报满，超时没报满的名额自动释放。`) : (c.releasedQty ? `报名期已结束，释放了 ${c.releasedQty} 个名额。` : '报名期已结束。')}</div>
  </div>
  ${chatLink(c.orderId)}
  ${photoStrip(o)}
  <div class="grp">${li('工资', esc(payTxt(c.lockedPay)) + '（企业直发）')}${li('返费', esc(feeTxt(f)) + ' · 接单后不变')}${li('对账', esc(feeSettle(f)))}${li('30 天保护', '报名后 30 天，这个人算先报的中介的，别家再报同一个人会被标记')}${o.when ? li('到岗 / 面试', esc(o.when)) : ''}${locRow(o)}${expRow(o)}${tagRow(o)}${o.desc ? li('说明', esc(o.desc)) : ''}${reqRows(o)}</div>
  ${pr.map(r => { const lb = r.kind === 'pay' ? '工资' : '返费'; return `<div class="alert"><div>${ic('alert', 18)}</div><div><b>企业申请调整${lb}</b><br>${lb} ${r.from} → ${r.to} ${esc(r.unit)}。同意才按新条件，不同意仍按原条件。<div class="btns" style="margin-top:10px">${btn('不同意', 'priceAns', r.id + '|0', 'sec sm')}${btn('同意', 'priceAns', r.id + '|1', 'sm dark')}</div></div></div>`; }).join('')}
  ${s.signup > 1 ? btn(`全部报给企业（${s.signup} 人）`, 'sigRecAll', cid, 'dark block') : ''}
  ${kpBar('c', cid, flt === 'sp' ? '超报的人' : flt === 'arr' ? '已到岗的人' : '报了名的人')}
  ${s.all.length || c.status !== 'active' ? '' : empty('还没有求职者报名', '点“从人选里加人”，或者把海报发到微信群让求职者自己报')}
  ${flt && s.all.length && !(flt === 'arr' ? s.arr : s.signup + s.rec + s.arr) ? empty(flt === 'arr' ? '还没有人到岗' : '还没有人报名', '求职者到岗后，企业确认了就会出现在这里') : ''}
  ${flt === 'sp' ? grpRows('超报名单（有人没来，自动顶上）', spl) : flt === 'arr' ? grpRows('已到岗', by('arrived')) : flt === 'live' ? grpRows('待报给企业', by('signup')) + grpRows('待企业确认', by('recommended')) + grpRows('已到岗', by('arrived')) + grpRows('超报（有空位自动顶上）', spl) : grpRows('待报给企业', by('signup')) + grpRows('待企业确认', by('recommended')) + grpRows('已到岗', by('arrived')) + grpRows('超报（有空位自动顶上）', spl) + grpRows('重复报名', by('dup')) + grpRows('没来 / 不合适 / 退出', [...by('noshow'), ...by('declined'), ...by('withdrawn')])}
  ${sech('对账', sts.length ? sts.length + ' 张' : '')}
  ${sts.length ? `<div class="grp">${sts.map(x => `<button class="li" data-a="goStmt" data-arg="${esc(x.id)}"><span class="t"><b>${esc(x.period)}</b><span>${money(x.total)} · ${x.rows.length} 人</span></span>${stmtChip(x)}${ic('chevR', 18)}</button>`).join('')}</div>` : ''}
  ${canStmt ? btn(ic('file', 18) + '生成对账单', 'stmtNew', cid, 'block') : (s.arr ? `<div class="hint">${open ? '有一张对账单还没走完，处理后才能生成下一张。' : f.mode === 'once' ? '一次性返费，对账单已生成。' : '这一单的对账期数已经生成完。'}</div>` : `<div class="hint">求职者到岗后才能对账。</div>`)}
  ${!s.arr && !freed && c.status !== 'cancelled' && c.status !== 'withdrawn' ? `<button class="lnk" style="color:var(--bad-ink)" data-a="openWd" data-arg="${esc(cid)}">不接这单了</button>` : ''}`;
}
function claimBar(cid) {
  const c = D.claims[cid], me = A(); if (!c || !me) return '';
  const s = cstat(cid), canAdd = c.status === 'active' && (s.filled < c.qty || s.spare < spareCap(c)), un = unreadIn(c.orderId, me.id);
  if (c.status !== 'active') return `<div class="bbar">${btn(ic('msg', 18) + '私聊企业' + (un ? ' ' + un : ''), 'openDm', c.orderId, 'sec')}</div>`;   /* 报名期结束：不再摆点不动的按钮 */
  return `<div class="bbar">${btn(ic('msg', 18) + '私聊企业' + (un ? ' ' + un : ''), 'openDm', c.orderId, 'sec sm')}${btn(ic('image', 18) + '海报', 'openPoster', cid, 'sec sm')}${btn(ic('users', 18) + '从人选里加人', 'openPick', cid, canAdd ? 'sm' : 'sec sm', canAdd ? '' : 'disabled')}</div>`;
}
/* 名额被系统收回、一个人都没报上的接单 */
const claimFreed = c => !!c && c.status === 'closed' && !!c.releasedQty && !sigsOf(c.id).some(g => LIVE.includes(g.status));
const canRejoin = (o, a) => !!o && !!a && o.status === 'open' && !isExpired(o) && !o.stopNew && orderLeft(o) > 0 && !isBlocked(o.id, a.id) && !blocksEnt(a.id, o.entId);
const stmtChip = x => ({ draft: chip('草稿'), sent: chip('待企业确认', 'i'), dispute: chip('有异议', 'w'), confirmed: chip('已确认', 'g'), paid: chip('已收款', 'g') })[x.status] || '';

/* ---------- 对账单页（中介和企业共用） ---------- */
function stmtPage(sid, role) {
  const s = D.statements[sid];
  if (!s) return navbar('对账单') + empty('找不到这张对账单');
  const f = s.fee, isA = role === 'agent', edit = isA && (s.status === 'draft' || s.status === 'dispute');
  const rows = s.rows.map(r => { const q = edit ? Math.max(0, +F('q_' + r.signupId, r.qty) || 0) : r.qty; return Object.assign({}, r, { q, amount: amountOf(f, q) }); });
  const total = edit ? sum(rows.map(r => r.amount)) : s.total;
  const rank = { draft: 1, sent: 2, dispute: 2, confirmed: 3, paid: 4 }[s.status];
  const steps = ['生成', '企业确认', '已确认', '已收款'];
  const t = T();
  let note = '';
  if (s.status === 'sent') note = alertBox(`已发给企业。${fmtLeft(s.autoConfirmAt - t)}内企业没有异议，会默认确认。`, 'i', 'clock');
  if (s.status === 'dispute') note = alertBox(`企业提出异议：${esc(s.disputeNote || '工时对不上')}${isA ? '。核对工时后重新发送。' : '。等中介核对后重新发送。'}`, '', 'alert');
  if (s.status === 'confirmed') note = alertBox(s.via === 'auto' ? '企业 5 天内没有异议，已默认确认。' : '企业已确认。', 'g', 'check');
  if (s.status === 'paid') note = alertBox(`中介已标记收款（${fmtDate(s.paidAt)}）。款项在平台外结算，这里只做记录，并计入企业守信率。`, 'g', 'check');
  if (s.lastDispute && s.status === 'sent') note += `<div class="hint">上次异议：${esc(s.lastDispute)}</div>`;
  let bar = '';
  if (isA) {
    if (s.status === 'draft') bar = btn(ic('send', 18) + '发给企业确认', 'stmtSend', sid, 'block') + `<button class="lnk" style="color:var(--bad-ink)" data-a="stmtDel" data-arg="${esc(sid)}">删除草稿</button>`;
    if (s.status === 'dispute') bar = btn(ic('send', 18) + '核对后重新发送', 'stmtSend', sid, 'block');
    if (s.status === 'sent') bar = btn('等企业确认', 'noop', null, 'block', 'disabled');
    if (s.status === 'confirmed') bar = btn(ic('coin', 18) + '标记已收款', 'openPaid', sid, 'block');
  } else {
    if (s.status === 'sent') bar = `<div class="btns">${btn('有异议', 'openDispute', sid, 'sec')}${btn('确认无误', 'stmtOk', sid)}</div>`;
  }
  return `${navbar('对账单')}
  <div class="hero"><div class="l">${esc(s.title)}</div><div class="b num">${money(total)}</div><div class="f">${rows.length} 人 · ${esc(feeTxt(f))}</div></div>
  <div class="stepper">${steps.map((x, i) => `<div class="${i < rank ? 'on' : ''}"><i></i>${x}</div>`).join('')}</div>
  ${note}
  <div class="grp">${rows.map(r => `<div class="wk">${avatar(r.name)}<div class="t"><b>${esc(r.name)}</b><span>${f.mode === 'once' ? '一次性返费' : `${esc(feeTxt(f))}`}</span></div>${edit && f.mode !== 'once' ? `<input class="in qin" id="f-q_${esc(r.signupId)}" data-f="q_${esc(r.signupId)}" data-r="1" type="number" inputmode="decimal" min="0" value="${esc(F('q_' + r.signupId, r.qty))}" aria-label="${esc(r.name)} ${qtyUnit(f)}数"><span class="meta">${qtyUnit(f)}</span>` : (f.mode === 'once' ? '' : `<span class="meta">${r.q} ${qtyUnit(f)}</span>`)}<b class="num" style="min-width:72px;text-align:right">${money(r.amount)}</b></div>`).join('')}</div>
  <div class="grp">${li('订单', esc(s.orderTitle))}${li(isA ? '企业' : '中介', esc(isA ? s.entName : s.agentName))}${li('对账期', esc(s.period))}${s.sentAt ? li('发出时间', fmtDate(s.sentAt)) : ''}</div>
  ${bar ? `<div class="stack">${bar}</div>` : ''}`;
}

/* ---------- 我的 ---------- */
function agentMe(a) {
  const cl = myClaims(a, true), sigs = vals('signups').filter(g => g.agentId === a.id);
  const arr = sigs.filter(g => g.status === 'arrived').length, no = sigs.filter(g => g.status === 'noshow').length;
  const sts = vals('statements').filter(x => x.agentId === a.id).sort(byNew);
  const paid = sum(sts.filter(x => x.status === 'paid').map(x => x.total)), wait = sum(sts.filter(x => x.status === 'confirmed' || x.status === 'sent').map(x => x.total));
  return `${hdr('我的', '', bellBtn())}
  <div class="card rowx">${avatar(a.name)}<div class="sp"><b style="font-size:18px">${esc(a.name)}</b><div class="chips" style="margin-top:4px">${CERT_CHIP(a)}${a.vip ? chip('VIP', 'v') : ''}</div></div></div>
  <div class="kp"><div><div class="n num">${cl.length}</div><div class="l">接过的单</div></div><div><div class="n num">${arr + no ? Math.round(arr / (arr + no) * 100) : '--'}${arr + no ? '%' : ''}</div><div class="l">到岗率</div></div><div><div class="n num">${Math.round(paid)}</div><div class="l">已收返费</div></div></div>
  <div class="grp"><button class="li" data-a="openCert"><span class="t"><b>中介认证</b><span>${a.cert === 'verified' ? '许可证 ' + esc(a.licNo) : '认证后才能接单'}</span></span>${CERT_CHIP(a)}${ic('chevR', 18)}</button>
  <button class="li" data-a="openVip"><span class="t"><b>会员</b><span>${a.vip ? '已开通 VIP' : '看企业信用、新单提醒、人选匹配'}</span></span>${a.vip ? chip('VIP', 'v') : ''}${ic('chevR', 18)}</button>
  <button class="li" data-a="openFollows"><span class="t"><b>我关注的企业</b><span>它们发新单时会特别提醒你，还可以屏蔽不想看的企业</span></span>${ic('chevR', 18)}</button>
  <button class="li" data-a="togNotif"><span class="t"><b>新订单微信提醒</b><span>企业发新订单时，通过服务号通知你（模拟）</span></span>${a.notifyOrder === false ? chip('已关闭') : chip('已开启', 'g')}</button>
  <button class="li" data-a="openMsgs"><span class="t"><b>微信消息</b><span>查看收到的提醒</span></span>${unreadCount() ? chip(unreadCount() + ' 条未读', 'w') : ''}${ic('chevR', 18)}</button></div>
  ${sech('对账与收款', `待收 ${money(wait)}`)}
  ${sts.length ? `<div class="grp">${sts.map(x => `<button class="li" data-a="goStmt" data-arg="${esc(x.id)}"><span class="t"><b>${esc(x.title)}</b><span>${money(x.total)}</span></span>${stmtChip(x)}${ic('chevR', 18)}</button>`).join('')}</div>` : empty('还没有对账单', '求职者到岗后，在“我接的”里生成')}
  ${ui.prod ? '<button class="btn sec block" data-a="openRoles">切换身份（测试用）</button>' : ''}
  <button class="btn sec block" data-a="logout">切换账号</button>`;
}

/* ---------- 海报 ---------- */
function qrSvg(seed, x0, y0, size, color) {
  const n = 25, cs = size / n; let h = 7; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
  const inFinder = (i, j) => (i < 8 && j < 8) || (i < 8 && j >= n - 8) || (i >= n - 8 && j < 8);
  let out = '';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (inFinder(i, j)) continue; if (rnd() > 0.52) out += `<rect x="${(x0 + j * cs).toFixed(1)}" y="${(y0 + i * cs).toFixed(1)}" width="${(cs + .2).toFixed(1)}" height="${(cs + .2).toFixed(1)}" fill="${color}"/>`; }
  [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([i, j]) => { const x = x0 + j * cs, y = y0 + i * cs; out += `<rect x="${x}" y="${y}" width="${7 * cs}" height="${7 * cs}" fill="${color}"/><rect x="${x + cs}" y="${y + cs}" width="${5 * cs}" height="${5 * cs}" fill="#fff"/><rect x="${x + 2 * cs}" y="${y + 2 * cs}" width="${3 * cs}" height="${3 * cs}" fill="${color}"/>`; });
  return out;
}
function posterSVG(o, a, c, dark) {
  const pay = (c && c.lockedPay) || o.pay;
  const bg = dark ? '#191919' : '#06AE56', accent = dark ? '#FFC300' : '#D9F7E7', ink = '#191919';
  const tags = (o.tags || []).slice(0, 4); let x = 36;
  const tg = tags.map(t => { const wd = String(t).length * 15 + 26; const r = `<rect x="${x}" y="470" width="${wd}" height="34" rx="17" fill="rgba(255,255,255,.16)"/><text x="${x + wd / 2}" y="493" text-anchor="middle" font-size="16" fill="#fff" font-weight="600">${esc(t)}</text>`; x += wd + 10; return r; }).join('');
  const lic = a.cert === 'verified' ? `许可证 ${a.licNo} · 有效期至 ${a.licExpire}` : '该中介尚未完成平台认证';
  const sup = a.cert === 'verified' ? `监督电话 ${a.supPhone}` : '';
  return `<svg viewBox="0 0 540 720" xmlns="http://www.w3.org/2000/svg" font-family="Inter,'Noto Sans SC','PingFang SC',sans-serif" role="img" aria-label="招工海报预览"><rect width="540" height="720" fill="${bg}"/>
  <text x="36" y="70" font-size="20" fill="${accent}" font-weight="700" letter-spacing="4">诚聘</text><text x="504" y="70" text-anchor="end" font-size="18" fill="#fff" opacity=".85">${esc(a.name)}</text>
  <text x="36" y="170" font-size="64" fill="#fff" font-weight="700">${esc(o.title)}</text>
  <text x="36" y="220" font-size="24" fill="#fff" opacity=".9">招 ${o.qty} 人 · ${esc(o.area)}</text>
  <text x="36" y="330" font-size="20" fill="${accent}">工资</text><text x="36" y="410" font-size="76" fill="#fff" font-weight="700">${esc(pay.amount)}<tspan font-size="26" dx="8">元/${esc(pay.unit)}</tspan></text>
  <text x="36" y="445" font-size="15" fill="#fff" opacity=".75">工资由企业直接发放，报名不收任何费用</text>${tg}
  <rect x="0" y="540" width="540" height="180" fill="#fff"/>
  ${qrSvg(a.id + o.id, 36, 556, 120, ink)}
  <text x="180" y="590" font-size="26" fill="${ink}" font-weight="700">扫码报名</text><text x="180" y="618" font-size="15" fill="#7F7F7F">报名即绑定 ${esc(a.name)}</text><text x="180" y="640" font-size="13" fill="#B2B2B2">演示二维码，正式版自动生成</text>
  <text x="36" y="696" font-size="12.5" fill="#7F7F7F">${esc(lic)}</text><text x="36" y="712" font-size="12.5" fill="#7F7F7F">${esc(sup)}</text></svg>`;
}
SHEETS.poster = s => {
  const c = D.claims[s.id], o = c && D.orders[c.orderId], a = A(); if (!c || !o || !a) return '';
  const tpl = F('tpl', 'light'), dark = tpl === 'dark' && a.vip;
  return `<h2>报名页和海报</h2><div class="hint">海报里的许可证信息来自你的认证资料。求职者扫码进入你的报名页，只看到工资，看不到返费。</div>
  <div class="segc"><button class="${tpl === 'light' ? 'on' : ''}" data-a="setf" data-arg="tpl|light">浅色</button><button class="${tpl === 'dark' ? 'on' : ''}" data-a="setf" data-arg="tpl|dark">深色 ${a.vip ? '' : '· VIP'}</button></div>
  ${tpl === 'dark' && !a.vip ? `<div class="alert">${ic('crown', 18)}<div>深色模板是 VIP 功能。${btn('看看 VIP', 'openVip', null, 'sm dark')}</div></div>` : ''}
  <div class="poster">${posterSVG(o, a, c, dark)}</div>
  ${a.cert !== 'verified' ? alertBox('你还没通过认证，海报上不会有许可证信息，不能对外发布。', 'b', 'lock') : ''}
  <div class="hint">测试站里海报只做预览；正式版可以一键保存图片，并生成带你标识的真实二维码。</div>`;
};

/* ---------- 中介动作 ---------- */
async function addSignup({ claimId, name, phone, from, remind, declared }) {
  const c = D.claims[claimId]; if (!c || c.status !== 'active') return { err: '这个岗位已过报名期' };
  const o = D.orders[c.orderId]; if (!o || o.status !== 'open') return { err: '这个岗位已下架' };
  name = String(name || '').trim(); phone = String(phone || '').trim();
  if (!isPhone(phone)) return { err: '请填写 11 位手机号' };
  const raw = name; name = name || '尾号' + phone.slice(-4);
  let spare = false;
  if (countFilled(claimId) >= c.qty) { if (spareOf(claimId).length < spareCap(c)) spare = true; else return { err: '名额和超报都满了' }; }
  const all = vals('signups'), t = T();
  if (all.some(g => g.agentId === c.agentId && g.phone === phone && g.entId === c.entId && LIVE.includes(g.status))) return { err: '这位求职者已经在这家企业报过名了' };
  const other = all.filter(g => g.entId === c.entId && g.phone === phone && g.agentId !== c.agentId && LIVE.includes(g.status) && t - g.createdAt < 30 * DAY).sort((x, y) => x.createdAt - y.createdAt)[0];
  const id = 's' + uid();
  const pr = await upsertPerson(c.agentId, raw, phone, from === 'worker' ? 'worker' : 'manual');
  await put('signups', id, { claimId, orderId: c.orderId, entId: c.entId, agentId: c.agentId, name, phone, from, remind: !!remind, createdAt: t, regAt: pr.at, status: other ? 'dup' : 'signup', ownerAt: other ? other.createdAt : null, recAt: null, declared: !!declared, consentAt: from === 'worker' ? t : null, spare: !!spare && !other, info: infoSnap(D.people[pplId(c.agentId, phone)]) });
  if (from === 'worker') notify('agent', c.agentId, other ? '有重复报名（已标记）' : '新报名', other ? `${name} 报名了「${o.title}」，但 30 天内已被其他中介先报给这家企业，已标记。` : `${name} 报名了「${o.title}」，去报给企业。`);
  return { id, dup: !!other, spare: !!spare && !other };
}
Object.assign(ACT, {
  noop: () => { },
  filter: a => { ui.filter = a; render(); },
  seg: a => { const [k, v] = a.split('|'); ui.seg[k] = v; render(); },
  goClaim: a => { ui.tab.agent = 'pool'; ui.seg.pool = 'mine'; ui.nav.agent = [{ p: 'claim', id: a }]; ui.sheet = null; ui.form = {}; render(); },
  goStmt: a => { if (sess.role === 'ent') ui.tab.ent = 'stmts'; if (sess.role === 'agent') ui.tab.agent = 'me'; ui.nav[sess.role] = [{ p: 'stmt', id: a }]; ui.sheet = null; ui.form = {}; render(); },
  openOrder: a => openSheet('order', { id: a }),
  qtyStep: a => { const [d, mx] = a.split('|'); const o = D.orders[ui.sheet.id]; const cur = Math.max(1, Math.min(+mx || 1, +F('qty', Math.min(5, +mx) || 1))); ui.form.qty = Math.max(1, Math.min(+mx || 1, cur + (+d))); render(); },
  openReport: a => openSheet('report', { id: a }),
  openCert: () => openSheet('cert'),
  openVip: () => openSheet('vip'),
  openPoster: a => openSheet('poster', { id: a }),
  openAddw: a => openSheet('addw', { id: a }),
  openAppeal: a => openSheet('appeal', { id: a }),
  openWd: a => openSheet('withdrawClaim', { id: a }),
  openPaid: a => openSheet('paid', { id: a }),
  claimGo: async id => {
    const a = A(), o = D.orders[id]; if (!a || !o) return;
    if (a.cert !== 'verified') return toast('请先完成中介认证再接单');
    if (o.status !== 'open') return toast('这张订单已下架');
    if (isExpired(o)) return toast('这张订单已过招聘有效期，不能再接');
    if (isBlocked(id, a.id)) return toast('企业已将你移出这张订单，不能接单');
    if (blocksEnt(a.id, o.entId)) return toast('你已屏蔽这家企业');
    if (!prio(o, a.id)) return toast('这张单正在先发给企业收藏的中介，稍后开放');
    { const tb = tierBlock(a, o); if (tb) return toast(tb); }
    const cap = a.vip ? 20 : 5, active = vals('claims').filter(c => c.agentId === a.id && c.status === 'active').length;
    if (active >= cap) return openSheet('vip', { why: `同时接单已到上限（${cap} 单）。` });
    const left = orderLeft(o); if (left < 1) return toast('名额已经被接单完了');
    const mx = maxQty(a, left), q = Math.max(1, Math.min(mx, +F('qty', Math.min(5, mx) || 1)));
    const t = T(), cid = 'c' + uid();
    await put('claims', cid, { orderId: id, entId: o.entId, agentId: a.id, qty: q, createdAt: t, deadline: t + DAY, status: 'active', lockedPay: o.pay, lockedFee: o.fee });
    notify('ent', o.entId, '有中介接了你的订单', `${a.name} 接了「${o.title}」${q} 个名额，24 小时内报名。`);
    say(id, `有中介接了 ${q} 个名额`); say(id, `${a.name} 接了 ${q} 个名额`, null, a.id);
    ui.sheet = null; ui.form = {}; ui.tab.agent = 'pool'; ui.seg.pool = 'mine'; ui.nav.agent = [{ p: 'claim', id: cid }]; render();
    toast(`已接 ${q} 个名额，24 小时内把人报满`);
  },
  reportGo: async id => {
    const o = D.orders[id], a = A(); if (!o || !a) return;
    await add('tickets', { type: 'report', fromRole: 'agent', fromId: a.id, fromName: a.name, orderId: id, orderTitle: o.title, entName: o.entName, reason: F('reason', '收费'), text: F('rtext').trim(), status: 'open', createdAt: T() });
    notify('ops', 'ops', '收到举报', `${a.name} 举报了「${o.title}」（${F('reason', '收费')}）`);
    closeSheet(); toast('已提交举报，平台会核查');
  },
  certGo: async () => {
    const a = A(); const no = F('licNo').trim(), ex = F('licExpire'), sp = F('supPhone').trim();
    if (!no || !ex || !sp) return toast('编号、有效期、监督电话都要填'); if (!F('licFile')) return toast('请勾选上传许可证照片（模拟）');
    await patch('agents', a.id, { cert: 'pending', licNo: no, licExpire: ex, supPhone: sp, certNote: null });
    notify('ops', 'ops', '有中介提交认证', `${a.name} 提交了许可证认证，待审核。`);
    closeSheet(); toast('已提交，等待审核');
  },
  vipGo: async a => { await patch('agents', sess.agent, { vip: a === '1' }); toast(a === '1' ? 'VIP 已开通（测试）' : '已取消 VIP'); },
  togNotif: async () => { const a = A(); await patch('agents', a.id, { notifyOrder: a.notifyOrder === false }); },
  addwGo: async cid => {
    if (!F('wn', '').trim()) return toast('先写名字');
    const r = await addSignup({ claimId: cid, name: F('wn'), phone: F('wp'), from: 'agent' });
    if (r.err) return toast(r.err);
    closeSheet(); toast(r.dup ? '已记录，但这个人 30 天内已被别家中介先报给这家企业，已标记为重复' : '已报名，也存进了你的人选');
  },
  sigRec: async id => {
    const g = D.signups[id]; if (!g || g.status !== 'signup' || g.spare) return;
    if (isUnnamed(g)) return openSheet('needName', { ids: id });
    if (await recOne(g)) toast('已报给企业，时间已留痕');
  },
  sigRecAll: async cid => {
    const list = sigsOf(cid).filter(g => g.status === 'signup' && !g.spare), un = list.filter(isUnnamed);
    if (un.length) return openSheet('needName', { ids: un.map(g => g.id).join('|'), all: cid });
    await recMany(cid, list); toast(`已报 ${list.length} 人，时间已留痕`);
  },
  sigWd: async id => { await patch('signups', id, { status: 'withdrawn' }); toast('已标记退出，名额空出来了'); },
  appealGo: async id => {
    const g = D.signups[id], a = A(); if (!g) return;
    await add('tickets', { type: 'appeal', fromRole: 'agent', fromId: a.id, fromName: a.name, signupId: id, orderTitle: (D.orders[g.orderId] || {}).title, entName: (D.ents[g.entId] || {}).name, reason: '重复报名申诉', text: `${g.name}（${maskPhone(g.phone)}）：${F('atext').trim() || '未填写'}`, status: 'open', createdAt: T() });
    notify('ops', 'ops', '收到重复报名申诉', `${a.name} 对 ${g.name} 的重复报名提出申诉。`);
    closeSheet(); toast('已提交申诉，平台只做记录');
  },
  wdClaimGo: async id => {
    const c = D.claims[id]; if (!c) return;
    for (const g of sigsOf(id)) if (LIVE.includes(g.status)) await patch('signups', g.id, { status: 'withdrawn' });
    await patch('claims', id, { status: 'withdrawn' });
    say(c.orderId, '有中介不接了，名额已释放'); say(c.orderId, `${A().name} 不接了，名额已释放`, null, A().id);
    ui.sheet = null; ui.nav.agent = []; ui.form = {}; render(); toast('已放弃，名额已释放');
  },
  priceAns: async a => {
    const [id, yes] = a.split('|'), r = D.priceReqs[id]; if (!r) return;
    await patch('priceReqs', id, { status: yes === '1' ? 'agreed' : 'rejected', answeredAt: T() });
    const lb = r.kind === 'pay' ? '工资' : '返费';
    if (yes === '1') { const cc = D.claims[r.claimId]; if (cc) await patch('claims', r.claimId, r.kind === 'pay' ? { lockedPay: Object.assign({}, cc.lockedPay, { amount: r.to }) } : { lockedFee: Object.assign({}, cc.lockedFee, { amount: r.to }) }); }
    notify('ent', r.entId, yes === '1' ? `中介同意了${lb}调整` : `中介不同意${lb}调整`, `${A().name} ${yes === '1' ? '同意' : '不同意'}「${r.orderTitle}」${lb} ${r.from} → ${r.to} ${r.unit}${yes === '1' ? '。' : '，该中介仍按原条件。'}`);
    say(r.orderId, `${A().name} ${yes === '1' ? '同意' : '不同意'}了${lb}调整（${r.from} → ${r.to} ${r.unit}）`, null, A().id);
    toast(yes === '1' ? '已同意，按新条件' : '已拒绝，仍按原条件');
  },
  stmtNew: async cid => {
    const c = D.claims[cid], o = c && D.orders[c.orderId], a = A(); if (!c || !o) return;
    const arr = sigsOf(cid).filter(g => g.status === 'arrived'); if (!arr.length) return toast('还没有到岗的求职者');
    const f = c.lockedFee, n = vals('statements').filter(x => x.claimId === cid).length + 1, q = defQty(f);
    const rows = arr.map(g => ({ signupId: g.id, name: g.name, qty: q, amount: amountOf(f, q) }));
    const period = f.mode === 'once' ? '一次性返费' : f.mode === 'month' ? `第 ${n} 期 · ${monthLabel(T())}` : monthLabel(T());
    const id = 't' + uid();
    await put('statements', id, { claimId: cid, orderId: c.orderId, orderTitle: o.title, entId: c.entId, entName: o.entName, agentId: a.id, agentName: a.name, title: `${o.title} · ${period}`, period, fee: f, rows, total: sum(rows.map(r => r.amount)), status: 'draft', createdAt: T(), disputeNote: null, lastDispute: null });
    ui.nav.agent = [{ p: 'stmt', id }]; ui.form = {}; render();
  },
  stmtSend: async sid => {
    const s = D.statements[sid]; if (!s) return;
    const rows = s.rows.map(r => { const q = Math.max(0, +F('q_' + r.signupId, r.qty) || 0); return { signupId: r.signupId, name: r.name, qty: q, amount: amountOf(s.fee, q) }; });
    const total = sum(rows.map(r => r.amount)); if (total <= 0) return toast('请填写工时/天数');
    const t = T();
    await patch('statements', sid, { rows, total, status: 'sent', sentAt: t, autoConfirmAt: t + 5 * DAY, lastDispute: s.disputeNote || s.lastDispute || null, disputeNote: null });
    notify('ent', s.entId, '收到对账单', `${s.agentName} 发来「${s.title}」${money(total)}，请确认。5 天内无异议会默认确认。`);
    ui.form = {}; toast('已发给企业确认');
  },
  stmtDel: async sid => { await del('statements', sid); ui.nav.agent = []; ui.form = {}; render(); toast('草稿已删除'); },
  paidGo: async sid => {
    const s = D.statements[sid]; if (!s) return;
    await patch('statements', sid, { status: 'paid', paidAt: T() });
    notify('ent', s.entId, '中介已标记收款', `${s.agentName} 已记录收到「${s.title}」${money(s.total)}。`);
    closeSheet(); toast('已标记收款');
  }
});
/* ================= 我的人选：录一次，所有单子都能用 =================
   中介把手上的求职者存进来（手动 / 粘贴一段话 / 求职者扫码自己登记），接单后直接勾选报名，不用每次再打字。
   录入时间只作为日后申诉的记录，不自动占位：真正的 30 天保护，从“报给某家企业”那一刻起算。 */
const pplId = (aid, phone) => 'p_' + aid + '_' + phone;
const myPeople = a => vals('people').filter(p => p.agentId === a.id).sort(byNew);
const pname = p => (p.name && String(p.name).trim()) || '尾号' + String(p.phone).slice(-4);
const SRC_TXT = { manual: '手动加的', paste: '粘贴导入', worker: '求职者自己填' };

/* 这个人现在的状态：从报名记录里算出来，不另外存 */
function pplState(a, p) {
  const gs = vals('signups').filter(g => g.agentId === a.id && g.phone === p.phone && LIVE.includes(g.status));
  const arr = gs.find(g => g.status === 'arrived'), rec = gs.find(g => g.status === 'recommended'), su = gs.find(g => g.status === 'signup' && !g.spare) || gs.find(g => g.status === 'signup');
  if (!arr && !rec && !su) return { k: 'g', t: '空闲', busy: false };
  if (!arr && !rec && su.spare) return { k: 'w', t: '超报 · ' + ((D.orders[su.orderId] || {}).title || ''), busy: false };
  const g = arr || rec || su;
  const o = D.orders[g.orderId], n = o ? o.title : '', sl = o && slotOf(o), tm = sl ? ' · ' + sl.label : '';
  return arr ? { k: 'g', t: '已到岗 · ' + n, busy: true } : rec ? { k: 'i', t: '等企业确认 · ' + n + tm, busy: true } : { k: 'w', t: '已报名 · ' + n + tm, busy: true };
}

/* 存一个人（同一个手机号只存一份）。返回登记时间，给申诉留记录 */
async function upsertPerson(aid, name, phone, from, extra) {
  const id = pplId(aid, phone), ex = D.people[id];
  name = String(name || '').trim();
  if (ex) {
    const u = {}; if (!ex.name && name) u.name = name; if (extra) Object.assign(u, extra);
    if (Object.keys(u).length) await patch('people', id, u);
    return { id, isNew: false, at: ex.createdAt };
  }
  const t = T();
  await put('people', id, Object.assign({ agentId: aid, name, phone, from, createdAt: t }, extra || {}));
  return { id, isNew: true, at: t };
}

/* 从一段话里认出“姓名 + 手机号”（微信 / 表格里复制来的都行） */
function parsePeople(text) {
  let s = String(text || '').replace(/(手机号码|手机号|联系电话|电话|号码|微信|姓名|名字|手机)/g, ' ');
  s = s.replace(/(1[3-9]\d)[\s\-]?(\d{4})[\s\-]?(\d{4})/g, '$1$2$3');
  const toks = s.match(/[一-龥·]{2,4}|\d{7,}/g) || [];
  const isP = t => /^1[3-9]\d{9}$/.test(t), isN = t => !/^\d/.test(t);
  const used = toks.map(() => false), out = [], seen = new Set(); let bad = 0;
  toks.forEach(t => { if (/^\d/.test(t) && !isP(t)) bad++; });
  toks.forEach((t, i) => {
    if (!isP(t)) return;
    let name = '';
    if (i > 0 && isN(toks[i - 1]) && !used[i - 1]) { name = toks[i - 1]; used[i - 1] = true; }
    else if (i + 1 < toks.length && isN(toks[i + 1]) && !used[i + 1]) { name = toks[i + 1]; used[i + 1] = true; }
    if (seen.has(t)) return; seen.add(t); out.push({ name, phone: t });
  });
  return { list: out, bad };
}

/* ---------- 人选页 ---------- */
function peoplePage(a) {
  const all = myPeople(a), seg = ui.seg.ppl || 'all', st = {};
  all.forEach(p => { st[p.id] = pplState(a, p); });
  const free = all.filter(p => !st[p.id].busy), busy = all.filter(p => st[p.id].busy);
  const list = seg === 'free' ? free : seg === 'busy' ? busy : all;
  const fc = (k, t, n) => `<button class="fc ${seg === k ? 'on' : ''}" data-a="seg" data-arg="ppl|${k}">${t} ${n}</button>`;
  return `${hdr('我的人选', all.length ? `共 ${all.length} 人，${free.length} 人空闲` : '录一次，接哪个单都能直接用', bellBtn())}
  ${tip('agent-ppl', '把手上的求职者录进来，一次就够。以后接任何单，直接勾选，不用再打字。')}
  <div class="btns">${btn(ic('plus', 18) + '加一个人', 'openPplAdd', null, '')}${btn(ic('file', 18) + '粘贴一段话', 'openPplPaste', null, 'sec')}</div>
  <button class="card chatlink" data-a="openPplInvite"><span class="ci">${ic('image', 22)}</span><span class="sp"><b>让求职者自己填</b><span class="meta ell">发二维码给求职者，他自己填，你不用打字</span></span>${ic('chevR', 18)}</button>
  ${all.length ? `<div class="fch">${fc('all', '全部', all.length)}${fc('free', '空闲', free.length)}${fc('busy', '在忙', busy.length)}</div>` : ''}
  ${list.length ? `<div class="grp">${list.map(p => `<button class="li" data-a="openPplOne" data-arg="${esc(p.id)}">${avatar(pname(p))}<span class="t"><b>${esc(pname(p))} ${chip(esc(st[p.id].t), st[p.id].k)}</b><span>${esc(p.phone)} · ${SRC_TXT[p.from] || '手动加的'}${p.want ? ' · 想做：' + esc(p.want) : ''}${trackTxt(a.id, p) ? ' · ' + trackTxt(a.id, p) : ''}</span>${a.vip && trackAll(p.phone) ? `<span class="meta" style="color:var(--bad-ink)">平台上有 ${trackAll(p.phone)} 次没到岗记录</span>` : ''}</span>${ic('chevR', 18)}</button>`).join('')}</div>`
    : empty(all.length ? '这个分类里没有人' : '还没有录入求职者', all.length ? '' : '例如：点“粘贴一段话”，把“张三 13800000001，李四 13800000002”贴进来，一次录几十个')}`;
}

/* ---------- 弹层 ---------- */
SHEETS.pplAdd = () => `<h2>新增人选</h2><div class="hint">先写名字，再写手机号，两个都要填。</div>
  ${fld('名字', 'pnm', { ph: '例如：张三', max: 10 })}${fld('手机号', 'pph', { im: 'numeric', max: 11, ph: '11 位手机号' })}
  ${btn('保存', 'pplAddGo', null, 'block')}`;

SHEETS.pplPaste = () => {
  const r = ui.form._pp;
  const body = r ? `${sech('认出了 ' + r.list.length + ' 人', r.bad ? r.bad + ' 段号码位数不对，已跳过' : '')}
    <div class="grp">${r.list.map((x, i) => { const ex = D.people[pplId(sess.agent, x.phone)]; return `<div class="wk">${avatar(x.name || '?')}<div class="t"><b>${esc(x.name || '没写名字')} ${ex ? chip('已有，不重复加') : chip('新', 'g')}</b><span>${esc(x.phone)}</span></div><div class="ac"><button class="lnk" data-a="pplDrop" data-arg="${i}" aria-label="去掉这个人">去掉</button></div></div>`; }).join('')}</div>
    ${btn('加入 ' + r.list.filter(x => !D.people[pplId(sess.agent, x.phone)]).length + ' 个新人', 'pplPasteGo', null, 'block')}` : '';
  return `<h2>粘贴一段话</h2><div class="hint">从微信或表格里复制“姓名 手机号”，一行一个、或者挤在一起都行，系统自己拆开。</div>
  ${fld('把名单贴在这里', 'pptxt', { area: 1, rows: 5, ph: '张三 13800000011\n李四 13800000012\n王五 13800000013' })}
  ${btn('识别', 'pplParse', null, 'sec block')}${body}`;
};

SHEETS.pplOne = s => {
  const p = D.people[s.id], a = A(); if (!p || !a) return '<h2>找不到这个人</h2>';
  const st = pplState(a, p), hist = vals('signups').filter(g => g.agentId === a.id && g.phone === p.phone).sort(byNew);
  return `<h2>${esc(pname(p))}</h2><div class="grp">${li('手机号', telLink(p.phone, { big: 1 }))}${li('现在', chip(esc(st.t), st.k))}${li('来源', esc(SRC_TXT[p.from] || '手动加的'))}${li('登记时间', fmtDate(p.createdAt))}${p.want ? li('想做', esc(p.want)) : ''}</div>
  ${infoSection(p)}
  ${fld('名字', 'pnm', { def: p.name || '', ph: '填上名字，报名时更好认' })}
  ${btn('保存名字', 'pplSaveName', p.id, 'block')}
  ${hist.length ? `${sech('报过的单', hist.length + ' 次')}<div class="grp">${hist.map(g => { const o = D.orders[g.orderId] || {}, c = SIG_CHIP[g.status] || [g.status, '']; return `<div class="li"><span class="t"><b>${esc(o.title || '')} ${chip(c[0], c[1])}</b><span>${esc(o.entName || '')} · ${ago(g.createdAt)}</span></span></div>`; }).join('')}</div>` : ''}
  <button class="lnk" style="color:var(--bad-ink)" data-a="pplDel" data-arg="${esc(p.id)}">从人选里删除</button>`;
};

SHEETS.pplInvite = () => {
  const a = A(); if (!a) return '';
  return `<h2>让求职者自己填</h2><div class="hint">求职者扫这个码，自己填名字和手机号，直接进你的人选。他会先看到你的名字和许可证，并同意被你联系。不收任何费用。</div>
  <div class="poster"><svg viewBox="0 0 540 420" xmlns="http://www.w3.org/2000/svg" font-family="Inter,'Noto Sans SC','PingFang SC',sans-serif" role="img" aria-label="求职者登记二维码"><rect width="540" height="420" fill="#06AE56"/><text x="36" y="70" font-size="22" fill="#D9F7E7" font-weight="700" letter-spacing="4">找工作</text><text x="36" y="130" font-size="44" fill="#fff" font-weight="700">扫码登记，等中介联系</text><text x="36" y="168" font-size="18" fill="#fff" opacity=".85">${esc(a.name)} · 报名不收任何费用</text><rect x="0" y="200" width="540" height="220" fill="#fff"/>${qrSvg(a.id + 'reg', 36, 216, 150, '#191919')}<text x="216" y="262" font-size="26" fill="#191919" font-weight="700">扫码登记</text><text x="216" y="294" font-size="15" fill="#7F7F7F">填名字和手机号就行</text><text x="216" y="318" font-size="13" fill="#B2B2B2">演示二维码，正式版自动生成</text><text x="216" y="372" font-size="12.5" fill="#7F7F7F">${esc(a.cert === 'verified' ? '许可证 ' + a.licNo : '该中介尚未完成平台认证')}</text></svg></div>
  ${btn('试一试：我扮演求职者去填', 'pplAsWorker', null, 'sec block')}
  <div class="hint">测试站里点上面的按钮，会切到“求职者”窗口，用同一个账号体验求职者扫码后看到的页面。</div>`;
};

SHEETS.pplPick = s => {
  const c = D.claims[s.id], a = A(); if (!c || !a) return '';
  const o = D.orders[c.orderId] || {}, left = Math.max(0, c.qty - countFilled(c.id)), spLeft = Math.max(0, spareCap(c) - spareOf(c.id).length), room = left + spLeft;
  const all = myPeople(a), mine = sigsOf(c.id).filter(g => LIVE.includes(g.status));
  const inClaim = p => mine.some(g => g.phone === p.phone);
  const sameEnt = p => !inClaim(p) && vals('signups').some(g => g.agentId === a.id && g.phone === p.phone && g.entId === c.entId && LIVE.includes(g.status));
  const sel = all.filter(p => !inClaim(p) && !sameEnt(p) && pplFit(a, p, o).ok && F('pk_' + p.id, false));
  const rows = all.map(p => {
    const stt = pplState(a, p), ft = pplFit(a, p, o);
    if (inClaim(p)) return offRow(esc(pname(p)), chip('已在这单里'), esc(p.phone));
    if (sameEnt(p)) return offRow(esc(pname(p)), chip('这家企业已报过', 'w'), esc(p.phone));
    if (!ft.ok) return offRow(esc(pname(p)), chip(esc(ft.why), 'w'), esc(p.phone) + ' · 时间错开了才能再报');
    return chk('pk_' + p.id, esc(pname(p)) + ' ' + fitChip(ft, stt) + (a.vip && matchP(p, o) ? ' ' + chip('合适', 'g') : ''), esc(p.phone), false);
  }).join('');
  const mt = all.filter(p => !inClaim(p) && !sameEnt(p) && matchP(p, o));
  return `<h2>从人选里加人</h2><div class="hint">「${esc(o.title)}」还能报 ${left} 个人${spLeft ? `，另外还能超报 ${spLeft} 个（建议超报 ${spareHint(c)} 个${spareWhy(c) ? '：' + spareWhy(c) : ''}，有人没来时自动顶上）` : ''}。勾选后一键报名，不用再打字。</div>
  ${mt.length ? (a.vip ? `<div class="hint">已给 ${mt.length} 个适合这单的人选标了“合适”。</div>` : `<button class="lnk" data-a="openVip">有 ${mt.length} 个人选看起来适合这单，开通 VIP 会自动标出来 ›</button>`) : ''}
  ${addRowHTML('pkAdd', c.id)}
  ${all.length ? `<button class="lnk" data-a="pplPickAll" data-arg="${esc(c.id)}">帮我勾选时间不冲突的人（最多 ${room} 个）›</button><div class="stack">${rows}</div>` : empty('人选里还没有人', '在上面写名字和手机号，点“新增”就加进来')}
  ${sel.length > room ? alertBox(`这单主名额还剩 ${left} 个、还能超报 ${spLeft} 个，请少选几个。`, '', 'alert') : sel.length > left ? alertBox(`主名额只剩 ${left} 个，其余 ${sel.length - left} 人会记为超报：有人没来时自动顶上，企业看不到超报名单。`, 'i', 'users') : ''}
  ${declareBox(sel)}
  ${btn(sel.length ? '报名 ' + sel.length + ' 人' : '先勾选要报名的人', 'pplPickGo', c.id, 'block', !sel.length || sel.length > room ? 'disabled' : '')}`;
};

SHEETS.wReg = () => {
  const a = D.agents[sess.wAgent], w = sess.worker; if (!a || !w) return '';
  return `<h2>先登记一下</h2><div class="hint">留下名字和电话，${esc(a.name)} 有合适的岗位会直接联系你。不收任何费用。</div>
  ${fld('名字', 'rgn', { def: w.name || '' })}
  <div class="grp">${li('手机号', esc(maskPhone(w.phone)))}${li('中介', esc(a.name))}</div>
  ${fld('想做什么（选填）', 'rgw', { ph: '例如：仓库、保安、餐饮' })}
  ${chk('rgok', '同意这位中介联系我，并保存我的姓名和手机号', '只用来联系你、给你推荐岗位，不会向你收任何费用；你随时可以要求删除', false)}<button type="button" class="lnk" data-a="openPrivacy">个人信息怎么用 ›</button>
  ${btn('登记', 'wRegGo', null, 'block')}`;
};

/* ---------- 动作 ---------- */
Object.assign(ACT, {
  openPplAdd: () => openSheet('pplAdd'),
  openPplPaste: () => openSheet('pplPaste'),
  openPplInvite: () => openSheet('pplInvite'),
  openPplOne: id => openSheet('pplOne', { id }),
  openPick: cid => openSheet('pplPick', { id: cid }),
  openWReg: () => openSheet('wReg'),
  pplAddGo: async () => {
    const a = A(), ph = F('pph').trim(), nm = F('pnm').trim(); if (!a) return;
    if (!nm) return toast('先写名字');
    if (!isPhone(ph)) return toast('请填写 11 位手机号');
    if (D.people[pplId(a.id, ph)]) return toast('这个号码已经在你的人选里了');
    await upsertPerson(a.id, F('pnm'), ph, 'manual');
    closeSheet(); toast('已加入人选');
  },
  pplParse: () => {
    const r = parsePeople(F('pptxt'));
    if (!r.list.length) return toast(r.bad ? '没找到 11 位手机号，检查一下位数' : '没认出手机号，请把“姓名 手机号”贴进来');
    ui.form._pp = r; render();
  },
  pplDrop: i => { const r = ui.form._pp; if (!r) return; r.list.splice(+i, 1); render(); },
  pplPasteGo: async () => {
    const a = A(), r = ui.form._pp; if (!a || !r) return;
    let n = 0; for (const x of r.list) { if (D.people[pplId(a.id, x.phone)]) continue; await upsertPerson(a.id, x.name, x.phone, 'paste'); n++; }
    closeSheet(); toast(n ? `已加入 ${n} 人` : '这些人都已经在人选里了');
  },
  pplSaveName: async id => { const p = D.people[id]; if (!p) return; await patch('people', id, { name: F('pnm', p.name || '').trim() }); closeSheet(); toast('已保存'); },
  pplDel: async id => {
    const a = A(), p = D.people[id]; if (!a || !p) return;
    if (pplState(a, p).busy) return toast('这个人正在报名中，先处理完那一单再删');
    await del('people', id); closeSheet(); toast('已删除');
  },
  pplPickAll: cid => {
    const c = D.claims[cid], a = A(); if (!c || !a) return;
    const left = Math.max(0, c.qty - countFilled(cid)) + Math.max(0, spareCap(c) - spareOf(cid).length), mine = sigsOf(cid).filter(g => LIVE.includes(g.status));
    const ok = p => !mine.some(g => g.phone === p.phone) && !vals('signups').some(g => g.agentId === a.id && g.phone === p.phone && g.entId === c.entId && LIVE.includes(g.status));
    const o = D.orders[c.orderId], f = {}; myPeople(a).filter(p => ok(p) && ['free', 'ok'].includes(pplFit(a, p, o).k)).sort((x, y) => (pplFit(a, x, o).k === 'free' ? 0 : 1) - (pplFit(a, y, o).k === 'free' ? 0 : 1)).slice(0, left).forEach(p => { f['pk_' + p.id] = true; });
    Object.assign(ui.form, f); render();
  },
  pplPickGo: async cid => {
    const a = A(), c = D.claims[cid]; if (!a || !c) return;
    const oo = D.orders[c.orderId], sel = myPeople(a).filter(p => F('pk_' + p.id, false) && (!oo || pplFit(a, p, oo).ok));
    if (needDeclare(sel) && !F('declare', false)) return toast('请先勾选“已征得本人同意”');
    let ok = 0, dup = 0, err = '', sp = 0;
    for (const p of sel) { const r = await addSignup({ claimId: cid, name: p.name, phone: p.phone, from: 'agent', declared: needDeclare([p]) }); if (r.err) { err = r.err; if (/报满|都满/.test(err)) break; continue; } ok++; if (r.dup) dup++; if (r.spare) sp++; }
    closeSheet();
    toast(ok ? `已报名 ${ok} 人${sp ? `（其中 ${sp} 人是超报）` : ''}${dup ? `，其中 ${dup} 人 30 天内已被别家先报，已标记` : ''}，接着“报给企业”` : (err || '没有报名成功'));
  },
  pplAsWorker: () => { const a = A(); if (!a) return; sess.wAgent = a.id; saveSess(); ui.tab.worker = 'jobs'; ui.nav.worker = []; setRole('worker'); },
  wRegGo: async () => {
    const a = D.agents[sess.wAgent], w = sess.worker; if (!a || !w) return;
    if (!F('rgok', false)) return toast('请先勾选同意，中介才能联系你');
    const nm = F('rgn', w.name || '').trim(), want = F('rgw').trim();
    const ex = D.people[pplId(a.id, w.phone)];
    await upsertPerson(a.id, nm, w.phone, 'worker', want ? { want, consent: true, consentAt: T() } : { consent: true, consentAt: T() });
    if (ex && nm && ex.name !== nm) await patch('people', ex.id, { name: nm });
    notify('agent', a.id, '有求职者自己登记了', `${nm || '一位求职者'} 扫码登记到了你的人选里，可以直接联系或报名。`);
    closeSheet(); toast('登记好了，中介有合适的岗位会联系你');
  }
});
/* ================= 企业端 ================= */
const AREA_NONE = '见招聘信息';   /* 企业没填地区时的占位：地区是选填，写在招聘原文里就行 */
const areaOf = o => (o && o.area && o.area !== AREA_NONE) ? o.area : '';
const TAGS = ['包吃', '包住', '五险', '有宿舍', '长白班', '夜班', '加班多', '可日结'];
const BANNED = /(收费|押金|保证金|培训费|报名费|体检费|服装费|工服费|先交|交钱|转账给|刷单|垫资|会员费|(?:求职者|应聘者|员工|本人)[^,;。]{0,4}(?:承担|自付|自理|自己出|缴纳|交纳))/;
const ORDER_CHIP = o => ({ review: chip('审核中', 'w'), open: chip('招聘中', 'g'), cancelled: chip('已撤单', 'b'), rejected: chip('未通过', 'b'), closed: chip('已下架', 'b') })[o.status] || '';
const VERIFY_CHIP = e => e.verify === 'verified' ? chip('已核验', 'g') : e.verify === 'pending' ? chip('核验审核中', 'w') : e.verify === 'rejected' ? chip('核验未通过', 'b') : chip('未核验');
const oSigs = oid => vals('signups').filter(g => g.orderId === oid);

function entView() {
  const e = E(); if (!e) return loginView('ent');
  const n = nav(), top = n[n.length - 1];
  if (top && top.p === 'chat') return [chatPage(top.id), chatComposer(top.id)];
  if (top && top.p === 'dm') { const [o_, a_] = String(top.id).split('|'); return [dmPage(o_, a_), dmComposer(o_, a_)]; }
  if (top && top.p === 'order') return [entOrderPage(top.id), ''];
  if (top && top.p === 'grp') return [grpPage(top.id), grpComposer(e)];
  if (top && top.p === 'newpost') { ui.pubPage = true; try { return [navbar('发招聘') + entPublish(e), '']; } finally { ui.pubPage = false; } }
  if (top && top.p === 'stmt') return [stmtPage(top.id, 'ent'), ''];
  if (ui.tab.ent === 'grp' || ui.tab.ent === 'publish') { ui.tab.ent = ui.tab.ent === 'grp' ? 'chats' : 'orders'; if (ui.tab.ent === 'chats') { ui.nav.ent = [{ p: 'grp', id: e.id }]; return [grpPage(e.id), grpComposer(e)]; } }
  const tabs_ = { orders: entOrders, chats: chatsPage, stmts: entStmts, me: entMe };
  const tab = tabs_[ui.tab.ent] ? ui.tab.ent : 'chats';
  const body = tabs_[tab](e);
  const mine = vals('orders').filter(o => o.entId === e.id).map(o => o.id);
  const rec = vals('signups').filter(g => mine.includes(g.orderId) && g.status === 'recommended').length;
  const st = vals('statements').filter(x => x.entId === e.id && x.status === 'sent').length;
  return [body, tabbar('ent', TABS.ent, tab, { orders: rec || '', chats: unreadThreads().length || '', stmts: st || '' })];
}

function verifyBanner(e) {
  if (e.verify === 'verified') return '';
  if (e.verify === 'pending') return alertBox('核验资料已提交，平台人工复核中。通过后你的订单会自动上线并通知中介。（测试：到运营端点“通过”）', 'i', 'clock');
  return `<div class="alert">${ic('shield', 18)}<div>${e.verify === 'rejected' ? '核验没有通过：' + esc(e.verifyNote || '资料不清晰') + '。' : ''}首次发布需要核验营业执照、经办人实名和委托证明，平台人工复核，证件不会展示给中介和求职者。</div></div>`;
}
function orderProgress(o) {
  const cl = liveClaims(o.id), sg = oSigs(o.id);
  const n = k => sg.filter(g => g.status === k).length;
  return { claimed: sum(cl.map(c => c.qty)), agents: cl.length, signup: sg.filter(g => LIVE.includes(g.status)).length, rec: n('recommended'), arr: n('arrived') };
}
function entOrders(e) {
  const all = vals('orders').filter(o => o.entId === e.id).sort(byNew);
  const list = all.slice().sort((x, y) => (orderProgress(y).rec > 0) - (orderProgress(x).rec > 0) || byNew(x, y));   /* 有人待确认的排最前 */
  const pend = sum(list.map(o => orderProgress(o).rec));
  return `${hdr('订单', esc(e.name), bellBtn())}
  ${verifyBanner(e)}
  ${tip('ent-orders', '你发的每张单都在这里：几家中介接了、报了几个人、人到了没有，一眼看清。')}
  ${pend ? `<div class="pendbar"><span class="rpill">${pend}</span><span>人等你确认，在下面带红标的订单里</span></div>` : ''}
  ${list.length ? `<div class="stack">${list.map(o => { const p = orderProgress(o); return `<button class="card oc" style="border:0;text-align:left;width:100%;color:inherit" data-a="goOrder" data-arg="${esc(o.id)}">
    <div class="rowx"><div class="oi">${ic(orderIcon(o.title), 24)}</div><div class="sp"><div class="rowx" style="gap:6px;flex-wrap:wrap"><span class="ot">${esc(o.title)}</span>${ORDER_CHIP(o)}${o.urgent ? chip('加急', 'w') : ''}${hotChip(o, 1)}${expChip(o)}${threadUnread(o.id) ? chip(threadUnread(o.id) + ' 条新消息', 'w') : ''}</div><div class="meta">${esc(areaOf(o) || '见招聘信息')} · 招 ${o.qty} 人 · ${ago(o.createdAt)}发布</div></div>${p.rec ? `<span class="rpill">${p.rec} 人待确认</span>` : ''}${ic('chevR', 18)}</div>
    <div class="prow"><div class="meta">工资 ${esc(payTxt(o.pay))} · 返费 ${esc(feeTxt(o.fee))}</div>${promoPill(o, 'span')}</div>
    ${o.status === 'open' ? `<div class="sts"><div><b class="num">${p.agents}</b><span>家中介</span></div><div><b class="num">${p.claimed}/${o.qty}</b><span>已接</span></div><div><b class="num">${p.signup}</b><span>报名</span></div><div><b class="num ${p.arr ? 'g' : ''}">${p.arr}/${o.qty}</b><span>到岗</span></div></div>${p.rec ? `<div class="chips">${chip(p.rec + ' 人待确认到岗', 'w')}</div>` : ''}` : o.status === 'review' ? '<div class="meta">平台复核中，通过后上线</div>' : ''}</button>`; }).join('')}</div>` : empty('还没有发布过订单', '贴一段招聘文字，几秒就能发出去')}
  ${btn(ic('plus', 20) + '发招聘', 'openNewPost', null, 'block')}
  ${all.length ? btn(ic('refresh', 18) + '再发一单（照着最近一张）', 'repost', all[0].id, 'sec block') : ''}`;
}

function entOrderPage(id) {
  const o = D.orders[id], e = E();
  if (!o) return navbar('订单') + empty('找不到这张订单');
  const p = orderProgress(o), cl = liveClaims(id), sg = oSigs(id);
  const by = k => sg.filter(g => g.status === k).sort(byNew);
  const sts = vals('statements').filter(x => x.orderId === id).sort(byNew);
  const agentOf = g => (D.agents[g.agentId] || {}).name || '中介';
  const rec = by('recommended').sort((a, b) => (a.recAt || 0) - (b.recAt || 0));
  const doneRows = list => list.length ? `<div class="grp">${list.map(g => `<div class="wk">${avatar(g.name)}<div class="t"><b>${esc(g.name)} ${chip(SIG_CHIP[g.status][0], SIG_CHIP[g.status][1])}</b><span>${esc(agentOf(g))} 报来 · ${maskPhone(g.phone)}</span></div></div>`).join('')}</div>` : '';
  const live = o.status === 'open' || o.status === 'review', flt = ui.seg[segKey('o', id)] || '';
  return `${navbar(o.title, ORDER_CHIP(o))}
  <div class="card stack"><div class="rowx"><div class="oi">${ic(orderIcon(o.title), 24)}</div><div class="sp"><div class="ot">${esc(o.title)}</div><div class="meta">${esc(o.area)} · ${ago(o.createdAt)}发布</div></div>${promoPill(o)}</div>${promoStrip(o)}
  <div class="kp">${kpTile('o', id, 'q', o.qty, '需要')}${kpTile('o', id, 'live', p.signup, '已报名', flt === 'live')}${kpTile('o', id, 'arr', p.arr, '已到岗', flt === 'arr')}</div>${prog(p.arr, o.qty)}</div>
  ${kpBar('o', id, flt === 'arr' ? '已到岗的人' : '报了名的人')}
  ${entActs(o, live)}
  ${reqFold(id, o, live, `${photoStrip(o, live)}${expBar(o, live)}
  <div class="grp">${needShort(o) ? li('对中介的要求', needTxt(o)) : ''}${li('工资', esc(payTxt(o.pay)) + '（你直接发给求职者）')}${li('中介返费', esc(feeTxt(o.fee)))}${o.when ? li('到岗 / 面试', esc(o.when) + whenTag(o)) : ''}${locRow(o)}${expRow(o)}${tagRow(o)}${o.desc ? li('说明', esc(o.desc)) : ''}${reqRows(o)}${li('改价次数', (o.repriceCount || 0) + ' 次')}${spareRow(o)}</div>`)}
  ${o.status === 'review' ? alertBox('平台复核中，通过后订单上线。', 'i', 'clock') : ''}
  ${flt === 'arr' ? '' : rec.length ? `${sech('待确认到岗', rec.length + ' 人')}<div class="grp">${rec.map(g => `<div class="wk" style="flex-wrap:wrap">${avatar(g.name)}<div class="t"><b>${esc(g.name)}${confirmChip(g)}</b><span>${esc(agentOf(g))} 于 ${fmtDate(g.recAt)} 报来 · ${phoneShown(g) ? '号码已开放，点右边“联系”拨打' : maskPhone(g.phone)}</span></div><button class="lnk" data-a="openContact" data-arg="${esc(g.id)}">联系 ›</button>${infoBlock(g, o)}${idBlockEnt(g, o)}<div class="btns" style="width:100%;margin-top:8px">${btn('不合适', 'arrive', g.id + '|declined', 'sec sm')}${btn('没来', 'arrive', g.id + '|noshow', 'sec sm')}${btn('已到岗', 'arrive', g.id + '|arrived', 'sm')}</div></div>`).join('')}</div><div class="hint">同一个人被多家中介报来时，算最先报的那家。</div>` : (o.status === 'open' ? empty('暂时没有待确认的人', '中介报人后，会在这里等你确认到岗') : '')}
  ${by('arrived').length ? sech('已到岗', by('arrived').length + ' 人') + doneRows(by('arrived')) : ''}
  ${flt ? (flt === 'arr' && !by('arrived').length ? empty('还没有人到岗', '你确认到岗后会出现在这里') : '') : (by('noshow').length + by('declined').length ? sech('没来 / 不合适') + doneRows([...by('noshow'), ...by('declined')]) : '')}
  ${flt ? '' : agentsBlock(id, o)}
  ${flt ? '' : sts.length ? sech('对账') + `<div class="grp">${sts.map(x => `<button class="li" data-a="goStmt" data-arg="${esc(x.id)}"><span class="t"><b>${esc(x.period)}</b><span>${esc(x.agentName)} · ${money(x.total)}</span></span>${stmtChip(x)}${ic('chevR', 18)}</button>`).join('')}</div>` : ''}
  ${flt ? '' : btn(ic('refresh', 18) + '再发一单', 'repost', id, live ? 'sec block' : 'block')}
  ${flt ? '' : live ? `<div class="btns">${btn('修改订单', 'openEdit', id, 'sec')}${btn('撤单', 'openCancel', id, 'bad')}</div>` : ''}`;
}
SHEETS.cancel = s => `<h2>撤销这张订单？</h2><div class="alert b">${ic('alert', 18)}<div>撤单会计入你的撤单次数，并降低守信率。已接单的中介会收到通知，已经到岗的求职者仍可以对账。</div></div><div class="btns">${btn('再想想', 'closeSheet', null, 'sec')}${btn('确认撤单', 'cancelGo', s.id, 'bad')}</div>`;
SHEETS.dispute = s => `<h2>对账有异议</h2><div class="hint">说明哪里不对，中介核对后会重新发送。</div>${opts('dr', [['工时对不上', '工时对不上'], ['人数不对', '人数不对'], ['有人没上班', '有人没上班'], ['其他', '其他']], '工时对不上')}${fld('补充（选填）', 'dtext', { area: 1, rows: 3, ph: '例如：张三只做了 8 天' })}${btn('提交异议', 'disputeGo', s.id, 'block')}`;

/* ---------- 发布 ---------- */
function formOrder() {
  const mode = F('feeMode', 'day');
  return { title: F('title').trim(), area: F('area').trim(), qty: Math.round(+F('qty') || 0), pay: +F('pay') || 0, payUnit: F('payUnit', '天'), mode, fee: +F('fee') || 0, months: Math.max(1, Math.round(+F('months', 6) || 6)), tags: TAGS.filter(t => F('tag_' + t)).concat(ctags('tag_')), urgent: !!F('urgent'), desc: F('desc').trim(), when: F('when').trim(), minTier: F('minTier', 'any') };
}
function checkOrder(f, e) {
  const items = [];
  const lack = [!f.title && '岗位', !(f.qty > 0 && f.qty <= 500) && '人数（1–500）', !(f.pay > 0) && '工资', !(f.fee > 0) && '返费'].filter(Boolean);
  items.push({ ok: !lack.length, t: lack.length ? '还缺：' + lack.join('、') : '岗位、人数、工资、返费都已填写' });
  const bad = bannedHit([f.title, f.area, f.desc, f.tags.join(' ')].join(' '));
  items.push({ ok: !bad, t: bad ? '含有收费、押金类字样，平台不允许向求职者收费' : '没有向求职者收费、押金的内容' });
  if ((f.need || []).some(needSens)) items.push({ ok: true, t: '身份证资料不在报名时收，到岗前由本人同意后再提供' });
  const docs = F('v_license', e.docs && e.docs.license) && F('v_realname', e.docs && e.docs.realname) && F('v_authz', e.docs && e.docs.authz);
  if (e.verify === 'verified') items.push({ ok: true, t: '企业已核验，发布后直接上线' });
  else if (e.verify === 'pending') items.push({ ok: true, t: '核验审核中，订单会在通过后上线' });
  else items.push({ ok: !!docs, t: docs ? '核验材料已齐，提交后人工复核' : '首次发布需要提交三项核验材料' });
  return { ok: items.every(i => i.ok), items };
}
function verifyBlock(e) {
  if (e.verify === 'verified' || e.verify === 'pending') return '';
  const d = e.docs || {};
  return `<div class="card stack"><div><b>企业核验</b><div class="hint">首次发布需要。证件只给平台复核，不展示给中介和求职者。测试站里上传只是模拟。</div></div>
  ${chk('v_license', '营业执照', '上传营业执照照片', !!d.license)}${chk('v_realname', '经办人实名', '经办人身份证实名认证', !!d.realname)}${chk('v_authz', '委托证明', '企业授权经办人招聘的证明', !!d.authz)}</div>`;
}
function entPublish(e) {
  const f = formOrder(), c = checkOrder(f, e), verified = e.verify === 'verified';
  const mode = F('feeMode', 'day'), manual = pubManual(), more = !!(ui.form || {})._more;
  const feeLab = { hour: '元/小时', day: '元/天', month: '元/人/月', once: '元/人（一次性）' }[mode];
  /* 基本几项：识别缺了哪一项，哪一项就标出来；其余选填的收进“更多设置” */
  const miss = k => manual && (ui.form || {})._n != null && !f[k] ? ' miss' : '';
  const basic = `<div class="card stack"><div class="rowx"><b>基本信息</b><span class="meta">就这几项，其他都不用填</span></div>
    <div class="${miss('title').trim()}">${fld('岗位', 'title', { ph: '例如：仓库分拣', r: 1 })}</div>
    <div class="two"><div class="${miss('qty').trim()}">${fld('招聘人数', 'qty', { type: 'number', im: 'numeric', ph: '人', r: 1 })}</div><div class="${miss('pay').trim()}">${fld('工资', 'pay', { type: 'number', im: 'decimal', ph: '数字', r: 1 })}</div></div>
    <div class="fld"><label>工资单位</label>${opts('payUnit', [['小时', '元/小时'], ['天', '元/天'], ['月', '元/月']], '天')}</div>
    <div class="fld"><label>中介返费方式</label>${opts('feeMode', [['hour', '按小时'], ['day', '按天'], ['month', '按月连返'], ['once', '一次性']], 'day')}</div>
    <div class="two"><div class="${miss('fee').trim()}">${fld('返费金额（' + feeLab + '）', 'fee', { type: 'number', im: 'decimal', ph: '数字', r: 1 })}</div>${mode === 'month' ? fld('连续几个月', 'months', { type: 'number', im: 'numeric', def: '6', r: 1 }) : '<div></div>'}</div>${lastFeeHint()}</div>`;
  const moreBox = `<button type="button" class="lnk" data-a="pubMore">${more ? '收起更多设置' : '更多设置（选填）：地址、福利、照片、要求、有效期…'} ›</button>` + (more ? `<div class="card stack">
    ${fld('地区（选填）', 'area', { ph: '例如：东莞长安，写在招聘原文里也行', r: 1 })}
    ${fld('标签（选填）', 'ptag', { ph: '例如：深圳站、餐饮线', max: 8, r: 1 })}
    ${tagField('tag_')}
    ${photoField()}
    ${fld('视频链接（选填）', 'video', { ph: '视频号 / 抖音 / 腾讯视频的分享链接' })}
    ${tierPicker()}
    ${chk('urgent', '加急', '会在单子列表里标记“加急”', false)}
    ${visPicker(e)}
    ${addrField('lc_', '上班地址（选填，中介和求职者都能看到，可以点地图）')}
    <div class="fld"><label>招聘有效期</label>${opts('exp', [['3', '3 天'], ['7', '7 天'], ['15', '15 天'], ['30', '30 天']], '7')}</div>
  </div>
  ${needReqCard()}` : '');
  return `${ui.pubPage ? '' : hdr('发布订单', verified ? '像发微信群一样，贴一段话就能发出去' : '贴一段招聘文字，自动识别，核对后提交', bellBtn())}
  ${verifyBanner(e)}
  ${pubTop(e, c, verified)}
  ${pubSummary(f, e)}
  ${manual ? basic + moreBox : ''}
  ${pubFoot(e, c, verified)}`;
}
function broadcastNewOrder(o, skipSent) {
  if (!o) return; const oid = o.id, pri = o.priorityUntil && o.priorityUntil > T() ? (o.priorityAgents || []) : null;
  vals('agents').filter(a => a.cert === 'verified' && a.notifyOrder !== false && !blocksEnt(a.id, o.entId) && ordSeen(o, a)).forEach(a => {
    if (pri && !pri.includes(a.id)) return;
    if (skipSent && D.notices[`n-new-${oid}-${a.id}`]) return;
    const fol = isFollow(a.id, o.entId), sub = !!a.vip && subMatch(a, o);
    if (a.notifyMode === 'follow' && !fol && !sub && !pri) return;
    if (!pri && isFull(a.id, o.entId) && !isCoreOf(o.entId, a.id)) { mergeNewPost(a, o); return; }   /* 群里的普通成员：一天只收一条“今天新发 N 条”，核心中介和先看的单仍然一条条通知 */
    const title = pri ? '企业先发给你（核心中介）' : isFull(a.id, o.entId) ? `${o.entName} 群里发了新招聘` : fol ? '你关注的企业发新单了' : sub ? '符合你订阅的新单' : '新订单';
    notify('agent', a.id, title, `${o.entName} 招 ${o.qty} 人「${o.title}」（${o.area}），返费 ${feeTxt(o.fee)}。${pri ? '先给核心中介看一段时间，别家暂时看不到。' : ''}`, `n-new-${oid}-${a.id}`);
  });
}

/* ---------- 对账 / 我的 ---------- */
function entStmts(e) {
  const list = vals('statements').filter(x => x.entId === e.id).sort((a, b) => (b.status === 'sent') - (a.status === 'sent') || byNew(a, b));
  return `${hdr('对账', '中介发来的返费对账单', bellBtn())}
  ${tip('ent-stmt', '求职者上班后，中介会按工时发账单给你。核对没问题点“确认”；5 天没回应也会默认确认。')}
  ${list.length ? `<div class="grp">${list.map(x => `<button class="li" data-a="goStmt" data-arg="${esc(x.id)}"><span class="t"><b>${esc(x.title)}</b><span>${esc(x.agentName)} · ${money(x.total)}</span></span>${stmtChip(x)}${ic('chevR', 18)}</button>`).join('')}</div>` : empty('还没有对账单', '求职者到岗后，中介会发来')}
  <div class="hint">5 天内没有异议，对账单会默认确认。款项由你和中介在平台外结算，中介收到后会在这里标记。</div>`;
}
function entMe(e) {
  const s = entStats(e);
  return `${hdr('我的', '', bellBtn())}
  <div class="card rowx">${avatar(e.name)}<div class="sp"><b style="font-size:18px">${esc(e.name)}</b><div class="chips" style="margin-top:4px">${VERIFY_CHIP(e)}</div><div class="meta" style="margin-top:4px">经办人 ${esc(e.contact)}</div></div></div>
  <div class="kp"><div><div class="n num">${s.honor}%</div><div class="l">守信率</div></div><div><div class="n num">${s.cancel}</div><div class="l">撤单</div></div><div><div class="n num">${s.reprice}</div><div class="l">改价</div></div><div><div class="n num">${s.fault}</div><div class="l">被核实爽约</div></div></div>
  <div class="hint">守信率、撤单和改价次数会显示在你的每张订单上，中介据此决定接不接。撤单和改价会降低守信率。</div>
  <div class="grp"><button class="li" data-a="openFavs"><span class="t"><b>我收藏的中介</b><span>发单时可以先发给他们；也可以屏蔽不想合作的中介</span></span>${ic('chevR', 18)}</button>
  <button class="li" data-a="openVerifyE"><span class="t"><b>企业核验</b><span>营业执照、经办人实名、委托证明</span></span>${VERIFY_CHIP(e)}${ic('chevR', 18)}</button>
  <button class="li" data-a="togEnotif"><span class="t"><b>微信通知</b><span>中介接单、报人、对账时通知你（模拟）</span></span>${e.notifyOff ? chip('已关闭') : chip('已开启', 'g')}</button>
  <button class="li" data-a="openMsgs"><span class="t"><b>微信消息</b><span>查看收到的提醒</span></span>${unreadCount() ? chip(unreadCount() + ' 条未读', 'w') : ''}${ic('chevR', 18)}</button></div>
  ${ui.prod ? '<button class="btn sec block" data-a="openRoles">切换身份（测试用）</button>' : ''}
  <button class="btn sec block" data-a="logout">切换账号</button>`;
}
SHEETS.verifyE = () => {
  const e = E(); if (!e) return '';
  if (e.verify === 'verified') return `<h2>企业核验</h2>${alertBox('已通过核验。', 'g', 'shield')}`;
  if (e.verify === 'pending') return `<h2>企业核验</h2>${alertBox('已提交，平台复核中。（测试：到运营端点“通过”）', 'i', 'clock')}`;
  return `<h2>企业核验</h2>${verifyBlock(e)}${btn('提交核验', 'verifyGo', null, 'block')}`;
};

/* 发布：quickPub（一句话直接发）和 publishGo（核对后发）共用 */
async function doPublish(f, e, src) {
  const vid = F('video', '').trim(); if (vid && !okVideo(vid)) { toast('视频链接要以 https:// 开头'); return; }
  if (e.verify !== 'verified' && e.verify !== 'pending') {
    await patch('ents', e.id, { verify: 'pending', docs: { license: true, realname: true, authz: true }, verifyAt: T(), verifyNote: null });
    notify('ops', 'ops', '有企业提交核验', `${e.name} 提交了核验材料和首张订单，待复核。`);
  }
  const verified = e.verify === 'verified', oid = 'o' + uid();
  const fee = { mode: f.mode, amount: f.fee }; if (f.mode === 'month') fee.months = f.months;
  const doc = { entId: e.id, entName: e.name, title: f.title, area: f.area || AREA_NONE, qty: f.qty, pay: { amount: f.pay, unit: f.payUnit }, fee, tags: f.tags, urgent: f.urgent, firstHand: true, desc: f.desc, when: f.when || '', slot: f.slot !== undefined ? f.slot : whenSlot(f.when || '', T()), minTier: f.minTier || 'any', tiers: f.tiers || null, needCands: !!f.needCands, need: f.need || [], req: f.req || {}, status: verified ? 'open' : 'review', createdAt: T(), repriceCount: 0 };
  if (vid) doc.video = vid;
  { const tg = String(F('ptag', '')).trim().slice(0, 8); if (tg && !bannedHit(tg)) doc.tag = tg; }
  doc.expireAt = T() + Math.max(1, +F('exp', '7') || 7) * DAY;
  if (src) { const sk = srcKeyOf(src); if (sk) doc.srcKey = sk; }   /* 原文指纹：同一段话再贴一遍时能认出来 */
  { const want = gOpen(e) && F('pubOut', grpMembers(e.id).length === 0); doc.pub = !!want && (!!e.vip || promoUsed(e.id) < GRP_FREE_PROMO); if (doc.pub) doc.pubAt = T(); ui.promoDenied = !!want && !doc.pub; }
  { const lc = locFromForm('lc_'); if (lc) { doc.loc = lc; await rememberAddr(lc); } }
  const imgs = ui.form._imgs || []; if (imgs.length) doc.imgs = await saveMedia(oid, e.id, imgs.slice(0, 6));
  { const vf = visFields(e); if (vf.visTo.length || vf.priorityUntil) { Object.assign(doc, vf); if (vf.visTo.length) { doc.pub = false; delete doc.pubAt; } } }
  await put('orders', oid, doc);
  /* 群里有一条一样的普通消息（不管是点“转成招聘”来的，还是企业又把原文贴了一遍）：把它收起来，免得群里出现两份；想报名的中介收到通知 */
  try {
    const nz = t => String(t || '').replace(/[\s\u3000，。,.;；:：!！?？、]/g, ''), k = src ? nz(src) : '';
    const hits = k ? vals('gmsgs').filter(m => m.entId === e.id && !m.conv && !m.recalled && nz(m.text) === k) : [];
    for (const m of hits) {
      await patch('gmsgs', m.id, { conv: oid });
      for (const aid of Object.keys(m.asks || {})) if (D.agents[aid]) notify('agent', aid, '你想报的那条，企业已转成招聘', `${e.name}：${f.title} · 招 ${f.qty} 人，点开就能接单。`, 'gconv-' + oid + '-' + aid, false, { oid, chat: 'grp' });
    }
  } catch (e2) { }
  ui.gConv = null;
  const first = (src ? stripFee(src) : '') || `招 ${f.qty} 个${f.title}${f.area ? '，' + f.area : ''}，${f.pay} 元/${f.payUnit}${f.tags.length ? '，' + f.tags.join('、') : ''}，返 ${f.fee} ${feeUnit(fee)}${f.when ? '，' + f.when : ''}`;
  ui.feeCut = !!src && stripFee(src) !== String(src).trim();
  await put('msgs', 'm-must-' + oid, { oid, ch: 'pub', kind: 'card', role: 'ent', fromId: e.id, name: e.name, text: '', card: mustCard(src ? first : ''), createdAt: T() + 1 });
  if (verified) broadcastNewOrder(Object.assign({ id: oid }, doc)); else notify('ops', 'ops', '待复核订单', `${e.name} 的首张订单「${f.title}」待复核。`);
  ui.form = {}; ui.tab.ent = 'chats'; ui.nav.ent = [{ p: 'grp', id: e.id }]; ui.gJump = oid; render();   /* 发完直接进订单群（从招聘信息的开头看起），返回一次就是订单页 */
  toast((verified ? (doc.pub ? '已发到群里，并推广到群外。发布后随时可以改' : '已发到群里，群里的中介能直接接单。发布后随时可以改') : '已提交审核，通过后上线') + (ui.promoDenied ? '。本月推广名额用完了，这条只发在群里' : '') + (ui.feeCut ? '。原文里的收费内容已去掉，没有发进群里' : ''), ui.feeCut || ui.promoDenied ? 4500 : undefined);
}

/* ---------- 企业动作 ---------- */
Object.assign(ACT, {
  repost: oid => {
    const o = D.orders[oid]; if (!o) return;
    const f = { title: o.title, area: o.area, qty: String(o.qty), pay: String(o.pay.amount), payUnit: o.pay.unit, feeMode: o.fee.mode, fee: String(o.fee.amount), desc: o.desc || '', ptext: (typeof postOf === 'function' ? postOf(o) : ''), _from: o.title + '（' + o.area + '）' };
    if (o.fee.mode === 'month') f.months = String(o.fee.months || 6);
    if (o.loc) { f.lc_addr = o.loc.addr; f.lc_name = o.loc.name || ''; }
    f.minTier = o.minTier || 'any'; f.tiers = needTiers(o) ? needTiers(o).slice() : []; f.needCands = !!o.needCands; f.need = (o.need || []).slice(); { const q = o.req || {}; f.rq_gender = q.gender || ''; f.rq_amin = q.ageMin || ''; f.rq_amax = q.ageMax || ''; f.rq_h = q.height || ''; f.rq_cert = q.cert || ''; if (q.certs && q.certs.length) { f.certs = q.certs.slice(); f.certPhoto = !!q.certPhoto; f._certInit = true; } }
    (o.tags || []).forEach(t => { if (TAGS.includes(t)) f['tag_' + t] = true; });
    f['_c_tag_'] = (o.tags || []).filter(t => !TAGS.includes(t));
    ui.form = f; ui.tab.ent = 'chats'; ui.nav.ent = [{ p: 'grp', id: E().id }, { p: 'newpost' }]; ui.sheet = null; render();
  },
  repostOff: () => { ui.form = {}; render(); },
  pubMore: () => { ui.form._more = !ui.form._more; render(); },
  goOrder: a => { ui.tab.ent = 'orders'; ui.nav.ent = [{ p: 'order', id: a }]; ui.sheet = null; ui.form = {}; render(); },
  openCancel: a => openSheet('cancel', { id: a }),
  openVerifyE: () => openSheet('verifyE'),
  openDispute: a => openSheet('dispute', { id: a }),
  togEnotif: async () => { const e = E(); await patch('ents', e.id, { notifyOff: !e.notifyOff }); },
  parseGo: () => {
    const t = F('ptext').trim(); if (!t) return toast('先贴一段招聘文字');
    const r = parseJob(t); const n = r._n; applyParsed(r); ui.form._parsedText = t; ui.form._pasteOpen = false;
    if (!n) toast('没识别出内容，请手动填写'); else toast(`识别出 ${n} 项，请核对${r._guess.length ? '（有几项是猜的）' : ''}`); render(); pubLook(r._miss.concat(r._guess.map(x => x.split('（')[0])));
  },
  verifyGo: async () => {
    const e = E(); if (!(F('v_license', e.docs && e.docs.license) && F('v_realname', e.docs && e.docs.realname) && F('v_authz', e.docs && e.docs.authz))) return toast('三项材料都要提供');
    await patch('ents', e.id, { verify: 'pending', docs: { license: true, realname: true, authz: true }, verifyAt: T(), verifyNote: null });
    notify('ops', 'ops', '有企业提交核验', `${e.name} 提交了核验材料，待复核。`);
    closeSheet(); toast('已提交核验');
  },
  quickPub: async () => {
    const e = E(), t = F('ptext').trim(); if (!t) return toast('先贴一段招聘文字');
    /* 原文没改过：不再重新识别（重新识别会把你补好、改好的又盖回去，才会“总停在核对页”），直接按下面填的发布 */
    if (ui.form._n != null && ui.form._parsedText === t) {
      const f0 = formOrder(), c0 = checkOrder(f0, e); if (!c0.ok) { toast(c0.items.find(i => !i.ok).t); render(); pubLook([]); return; }
      return doPublish(f0, e, t);
    }
    const r = parseJob(t), miss = r._miss.slice();
    applyParsed(r); ui.form._parsedText = t; ui.form._pasteOpen = false;
    if (miss.length) { toast(`没认出：${miss.join('、')}。已把认出的填到下面，补一下再发布`); render(); pubLook(miss); return; }
    if (r._guess.length) { toast(`有几项是猜的：${r._guess.map(x => x.split('（')[0]).join('、')}。请核对后再发布`); render(); pubLook(r._guess.map(x => x.split('（')[0])); return; }
    const f = formOrder(), c = checkOrder(f, e); if (!c.ok) { toast(c.items.find(i => !i.ok).t); render(); return; }
    await doPublish(f, e, t);
  },
  publishGo: async () => {
    const e = E(), f = formOrder(), c = checkOrder(f, e); if (!c.ok) return toast(c.items.find(i => !i.ok).t);
    await doPublish(f, e, F('ptext').trim());
  },
  arrive: async a => {
    const [id, res] = a.split('|'), g = D.signups[id]; if (!g || g.status !== 'recommended') return;
    const o = D.orders[g.orderId] || {};
    await patch('signups', id, { status: res, confirmedAt: T() });
    if (res === 'arrived') {
      notify('agent', g.agentId, '求职者已到岗', `${g.name} 已在 ${o.entName} 确认到岗（${o.title}），可以生成对账单。`);
      say(g.orderId, `企业确认 1 人到岗（${(D.agents[g.agentId] || {}).name || '中介'}）`, null, g.agentId);
      if (g.remind) notify('worker', g.phone, '企业已确认你到岗', `${o.entName} 已确认你到岗（${o.title}），祝工作顺利。`);
    } else { say(g.orderId, `企业标记 1 人${res === 'noshow' ? '没来' : '不合适'}（${(D.agents[g.agentId] || {}).name || '中介'}），名额空出，可以补人`, null, g.agentId); notify('agent', g.agentId, res === 'noshow' ? '求职者没到岗' : '企业认为不合适', `${g.name}（${o.title}）：${res === 'noshow' ? '企业标记没来，名额已空出，可以补人。' : '企业认为不合适，名额已空出，可以补人。'}`); }
    toast(res === 'arrived' ? '已确认到岗' : res === 'noshow' ? '已标记没来' : '已标记不合适');
  },
  cancelGo: async id => {
    const o = D.orders[id]; if (!o) return;
    await patch('orders', id, { status: 'cancelled', cancelledAt: T() });
    say(id, '企业撤销了这张订单');
    for (const c of liveClaims(id)) {
      const s = cstat(c.id);
      if (s.arr > 0) await patch('claims', c.id, { status: 'closed' });
      else { await patch('claims', c.id, { status: 'cancelled' }); for (const g of sigsOf(c.id)) if (LIVE.includes(g.status)) await patch('signups', g.id, { status: 'withdrawn' }); }
      notify('agent', c.agentId, '企业撤单了', `${o.entName} 撤销了「${o.title}」。${s.arr ? '已到岗的求职者仍可对账。' : '你接的名额已释放。'}`);
    }
    closeSheet(); toast('已撤单');
  },
  stmtOk: async sid => {
    const s = D.statements[sid]; if (!s) return;
    await patch('statements', sid, { status: 'confirmed', via: 'ent', confirmedAt: T() });
    notify('agent', s.agentId, '企业已确认对账', `${s.entName} 确认了「${s.title}」${money(s.total)}。收到款后记得标记已收款。`);
    toast('已确认');
  },
  disputeGo: async sid => {
    const s = D.statements[sid]; if (!s) return;
    const note = F('dr', '工时对不上') + (F('dtext').trim() ? '：' + F('dtext').trim() : '');
    await patch('statements', sid, { status: 'dispute', disputeNote: note });
    notify('agent', s.agentId, '企业对账有异议', `${s.entName} 对「${s.title}」提出异议：${note}`);
    closeSheet(); toast('已提交异议');
  }
});
/* ================= 订单群（只有企业发言）+ 一对一私聊 ================= */
/* 每张订单两层：
   1) 订单群（公开）：企业的公告、订单改动、匿名的事件（“有中介接了 N 个名额”）。只有企业能发言，中介只能看。
   2) 私聊（企业 ⇄ 某一家中介）：谈人选、谈价格、改价确认。别家中介看不到。
   企业能看到群里有几家、都是谁，并可把还没接单的中介移出；已接单的中介受保护（接单时的条件不变），不能被直接移出。 */
const MSG_MAX = 2000;   /* 企业从别处粘贴整段招聘话术，300 字会被悄悄截断 */
const myId = () => sess.role === 'agent' ? sess.agent : sess.role === 'ent' ? sess.ent : null;
const myName = () => sess.role === 'agent' ? (A() || {}).name : sess.role === 'ent' ? (E() || {}).name : '';
const cmpT = (a, b) => (a.createdAt - b.createdAt) || String(a.id).localeCompare(String(b.id));
const pubMsgs = oid => vals('msgs').filter(m => m.oid === oid && m.ch !== 'dm').sort(cmpT);
const dmMsgs = (oid, aid) => vals('msgs').filter(m => m.oid === oid && m.ch === 'dm' && m.aid === aid).sort(cmpT);
/* 第七版：私聊按“一家企业 × 一家中介”只有一个。这家企业所有订单里和这家中介的私聊合在一起，伪订单号 d-企业id */
const pairOrders = (eid, aid) => { const seen = {}; vals('msgs').forEach(m => { if (m.ch === 'dm' && m.aid === aid) { const o = D.orders[m.oid]; if (o && o.entId === eid && !isBlocked(o.id, aid)) seen[o.id] = Math.max(seen[o.id] || 0, m.createdAt || 0); } }); return Object.keys(seen).sort((a, b) => seen[b] - seen[a]).map(id => D.orders[id]); };
const pairMsgs = (eid, aid) => { const ok = {}; pairOrders(eid, aid).forEach(o => { ok[o.id] = 1; }); return vals('msgs').filter(m => m.ch === 'dm' && m.aid === aid && ok[m.oid]).sort(cmpT); };
/* 点进私聊时默认聊哪一张订单：最近有消息且还在招的，没有就最近有消息的 */
const pairFocus = (eid, aid) => { const os = pairOrders(eid, aid); const live = os.find(o => orderLive(o)); return (live || os[0] || {}).id || null; };
const convMsgs = (oid, aid) => String(oid).indexOf('d-') === 0 ? pairMsgs(String(oid).slice(2), aid) : (typeof grpConvMsgs === 'function' && String(oid).indexOf('g-') === 0) ? grpConvMsgs(String(oid).slice(2)) : (aid ? dmMsgs(oid, aid) : pubMsgs(oid));
const isMine = m => m.role === sess.role && m.fromId === myId();
const hm = ts => { const d = new Date(ts); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
const tlabel = ts => ymd(ts) === ymd(T()) ? hm(ts) : fmtDate(ts);
let _ts = 0;
const stamp = () => (_ts = Math.max(T(), _ts + 1));  /* 同一毫秒发的几条也保持先后顺序 */

/* 当前打开的聊天：{oid, aid}，aid 为 null 表示订单群 */
function chatCtx() {
  const n = nav(), t = n[n.length - 1]; if (!t) return null;
  if (t.p === 'chat') return { oid: t.id, aid: null };
  if (t.p === 'dm') { const [oid, aid] = String(t.id).split('|'); return { oid, aid }; }
  return null;
}

/* ---------- 成员、移出 ---------- */
const blockId = (oid, aid) => oid + '_' + aid;
const isBlocked = (oid, aid) => !!(D.blocks || {})[blockId(oid, aid)] || gBlocked(oid, aid);
/* 消息预览：卡片显示标题，图片显示[图片] */
const mpv = m => m.recalled ? '撤回了一条消息' : m.kind === 'card' ? '[' + ((m.card || {}).title || '订单变更') + ']' : m.img ? '[图片]' : m.text;
const dmAgents = oid => [...new Set(vals('msgs').filter(m => m.oid === oid && m.ch === 'dm').map(m => m.aid))];
function members(oid) {
  const s = new Set();
  vals('claims').forEach(c => { if (c.orderId === oid && c.status !== 'cancelled' && c.status !== 'withdrawn') s.add(c.agentId); });
  dmAgents(oid).forEach(a => s.add(a));
  return [...s].filter(a => D.agents[a] && !isBlocked(oid, a));
}
const claimedBy = (oid, aid) => sum(liveClaims(oid).filter(c => c.agentId === aid).map(c => c.qty));

/* ---------- 未读：只记在本机（每个人看到的未读不同），读不到存储时退回内存 ---------- */
const RD_KEY = 'zj.rd2';
const rdMem = {};
function rdAll() { try { return Object.assign({}, JSON.parse(localStorage.getItem(RD_KEY) || '{}'), rdMem); } catch (e) { return Object.assign({}, rdMem); } }
const rdK = (oid, aid) => sess.role + ':' + myId() + ':' + oid + ':' + (aid || 'pub');
const rdGet = (oid, aid) => rdAll()[rdK(oid, aid)] || 0;
function rdSet(oid, aid, ts) { rdMem[rdK(oid, aid)] = ts; try { const o = JSON.parse(localStorage.getItem(RD_KEY) || '{}'); o[rdK(oid, aid)] = ts; localStorage.setItem(RD_KEY, JSON.stringify(o)); } catch (e) { } }
const unreadIn = (oid, aid) => { const r = rdGet(oid, aid); return convMsgs(oid, aid).filter(m => m.kind !== 'sys' && !m.recalled && !isMine(m) && m.createdAt > r).length; };
/* 一张订单上我的未读总数：企业 = 所有私聊；中介 = 订单群 + 自己的私聊 */
function threadUnread(oid) {
  if (sess.role === 'ent') return sum(dmAgents(oid).map(a => unreadIn(oid, a)));
  if (sess.role === 'agent' && A()) return unreadIn(oid, null) + unreadIn(oid, A().id);
  return 0;
}
/* 我的会话列表（企业：每家中介一个私聊；中介：和企业的私聊 + 所在的订单群） */
function convs() {
  const out = [], last = ms => ms.length ? ms[ms.length - 1] : null;
  if (sess.role === 'ent' && E()) {
    /* 第七版：企业的“消息”= 自己的群（一行，置顶在前）+ 每家中介的私聊 */
    /* 一家企业一个群（famOf 只会返回自己这一个） */
    const fam = typeof famOf === 'function' ? famOf(E()) : [E()];
    fam.forEach(g => { const ms = convMsgs('g-' + g.id, null); out.push({ oid: 'g-' + g.id, aid: null, grp: g.id, last: last(ms), un: g.id !== E().id && typeof sibBadge === 'function' ? sibBadge(g) : 0, top: 1 }); });
    fam.forEach(g => { const by = {}; vals('orders').filter(o => o.entId === g.id).forEach(o => dmAgents(o.id).forEach(aid => { if (D.agents[aid] && !isBlocked(o.id, aid)) by[aid] = 1; }));
      Object.keys(by).forEach(aid => { const oid = 'd-' + g.id; out.push({ oid, aid, pair: g.id, last: last(pairMsgs(g.id, aid)), un: unreadIn(oid, aid) }); }); });
  } else if (sess.role === 'agent' && A()) {
    const me = A().id;
    /* 第七版：每家企业一个群，一行（原来每张订单一个群的行并进来了） */
    if (typeof myGroups === 'function') myGroups().forEach(e => { const ms = convMsgs('g-' + e.id, null); out.push({ oid: 'g-' + e.id, aid: null, grp: e.id, last: last(ms), un: unreadIn('g-' + e.id, null) }); });
    { const by = {}; vals('orders').forEach(o => { if (!isBlocked(o.id, me) && dmMsgs(o.id, me).length) by[o.entId] = 1; });
      Object.keys(by).forEach(eid => { const oid = 'd-' + eid; out.push({ oid, aid: me, pair: eid, last: last(pairMsgs(eid, me)), un: unreadIn(oid, me) }); }); }
  }
  return out.sort((x, y) => ((y.top || 0) - (x.top || 0)) || ((y.last ? y.last.createdAt : 0) - (x.last ? x.last.createdAt : 0)));
}
const unreadThreads = () => convs().filter(c => c.un > 0);
function markChatRead(ctx) {
  const ms = convMsgs(ctx.oid, ctx.aid), last = ms.length ? ms[ms.length - 1].createdAt : 0;
  if (last > rdGet(ctx.oid, ctx.aid)) rdSet(ctx.oid, ctx.aid, last);
  const nid = ctx.aid ? (sess.role === 'ent' ? `msg-${ctx.oid}-dm-ent-${ctx.aid}` : `msg-${ctx.oid}-dm-agent-${myId()}`) : `msg-${ctx.oid}-pub-${myId()}`;
  if (D.notices[nid] && !D.notices[nid].read) patch('notices', nid, { read: true });
}

/* ---------- 写入 ---------- */
/* 系统消息：aid 为空 = 订单群（匿名，不写中介名字）；有 aid = 只写进那一家的私聊（可以写名字） */
const say = (oid, text, id, aid) => put('msgs', id || 'm' + uid(), Object.assign({ oid, ch: aid ? 'dm' : 'pub', kind: 'sys', text, createdAt: stamp() }, aid ? { aid } : {}));
/* 微信提醒按“会话”折叠：同一个会话里的新消息只留一条最新的未读提醒，不刷屏 */
function ping(oid, aid, text) {
  const o = D.orders[oid]; if (!o) return;
  if (aid) {
    if (sess.role === 'ent') notify('agent', aid, `${o.entName} 发来消息`, text, `msg-${oid}-dm-agent-${aid}`, false, { oid, chat: 'dm', aid });
    else { const e = D.ents[o.entId]; if (e && !e.notifyOff) notify('ent', o.entId, `${myName()} 发来消息`, text, `msg-${oid}-dm-ent-${aid}`, false, { oid, chat: 'dm', aid }); }
  } else if (sess.role === 'ent') members(oid).forEach(a => notify('agent', a, `「${o.title}」企业在群里发了消息`, text, `msg-${oid}-pub-${a}`, false, { oid, chat: 'pub' }));
}
const orderLive = o => !!o && (o.status === 'open' || o.status === 'review');
const canPostPub = oid => { const o = D.orders[oid]; return orderLive(o) && sess.role === 'ent' && !!E() && o.entId === E().id; };
const canPostDm = (oid, aid) => {
  const o = D.orders[oid]; if (!orderLive(o) || !D.agents[aid] || isBlocked(oid, aid)) return false;
  if (sess.role === 'ent') return !!E() && o.entId === E().id;
  if (sess.role === 'agent') return !!A() && A().id === aid && A().cert === 'verified';
  return false;
};
async function postMsg(oid, text, card, aid, quiet, img) {
  const doc = { oid, ch: aid ? 'dm' : 'pub', kind: card ? 'card' : 'text', role: sess.role, fromId: myId(), name: myName(), text: text || '', createdAt: stamp() };
  if (aid) doc.aid = aid;
  if (card) doc.card = card;
  if (img) doc.img = img;
  const id = 'm' + uid();
  await put('msgs', id, doc);
  if (!quiet) ping(oid, aid, `${myName()}：${card ? '[' + (card.title || '订单变更') + ']' : img ? '[图片]' : text}`.slice(0, 80));
  return id;
}

/* ---------- 入口卡片 ---------- */
function chatLink(oid) {
  const ms = pubMsgs(oid).filter(m => m.kind !== 'sys'), last = ms[ms.length - 1], me = A() ? A().id : null;
  const un = sess.role === 'agent' ? unreadIn(oid, null) : 0, ask = sess.role === 'agent' && me ? pendingAsks(oid, me) : 0;
  const prev = last ? `${last.name}：${mpv(last)}` : '企业还没在群里发过消息';
  return `<button class="glink" data-a="openChat" data-arg="${esc(oid)}"><span class="gi">${ic('user', 18)}</span><span class="gt"><b>订单群</b><span>${esc(prev)}</span></span>${ask ? chip(ask + ' 条要你回复', 'w') : un ? chip(un + ' 条新消息', 'w') : ''}${ic('chevR', 16)}</button>`;
}
/* 中介：和企业的私聊入口 */
function dmLink(oid) {
  const me = A() ? A().id : null; if (!me) return '';
  const ms = dmMsgs(oid, me).filter(m => m.kind !== 'sys'), last = ms[ms.length - 1], un = unreadIn(oid, me);
  const prev = last ? `${isMine(last) ? '我' : last.name}：${mpv(last)}` : '有问题直接问企业，别家中介看不到';
  return `<button class="card chatlink" data-a="openDm" data-arg="${esc(oid)}"><span class="ci">${ic('msg', 22)}</span><span class="sp"><b>私聊企业${un ? ' ' + chip(un + ' 条新消息', 'w') : ''}</b><span class="meta ell">${esc(prev)}</span></span>${ic('chevR', 18)}</button>`;
}
/* 企业：这张订单下每家中介的私聊 */
function dmList(oid) {
  const ms = members(oid);
  return `${sech('中介私聊', ms.length ? ms.length + ' 家' : '')}
  ${ms.length ? `<div class="grp">${ms.map(aid => {
    const a = D.agents[aid], lst = dmMsgs(oid, aid).filter(m => m.kind !== 'sys'), last = lst[lst.length - 1], un = unreadIn(oid, aid), got = claimedBy(oid, aid);
    return `<button class="li" data-a="openDm" data-arg="${esc(oid + '|' + aid)}"><span class="t"><b>${esc(a.name)} ${got ? chip('接单 ' + got + ' 人', 'g') : chip('只问过')}${isFav(aid) ? ' ' + chip('★ 已收藏', 'v') : ''}${un ? ' ' + chip(un + ' 条新消息', 'w') : ''}</b><span class="ell">${last ? esc((isMine(last) ? '我：' : '') + mpv(last)) : '还没说话'}</span></span>${ic('chevR', 18)}</button>`;
  }).join('')}</div>` : empty('还没有中介找你', '中介来问或接单后，会在这里出现')}
  <button class="lnk" data-a="openMembers" data-arg="${esc(oid)}">群成员管理（查看名单 / 移出中介）›</button>`;
}

/* ---------- 消息气泡 ---------- */
function askFoot(m) {
  const r = D.priceReqs[((m.card || {}).reqs || [])[0]], h = t => `<div class="hint" style="margin-top:8px">${t}</div>`;
  if (!r) return '';
  if (sess.role === 'agent') {
    if (r.agentId !== sess.agent) return '';
    if (r.status === 'pending') return `<div class="btns" style="margin-top:10px">${btn('不同意', 'priceAns', r.id + '|0', 'sec sm')}${btn('同意', 'priceAns', r.id + '|1', 'sm')}</div>${h('不处理就按原条件。')}`;
    return h(r.status === 'agreed' ? '你已同意，按新条件。' : '你不同意，仍按原条件。');
  }
  return h(r.status === 'pending' ? '等对方回复，没回复就仍按原条件。' : r.status === 'agreed' ? '对方已同意，按新条件。' : '对方不同意，仍按原条件。');
}
function cardHTML(m) {
  const c = m.card || {};
  const rows = (c.rows || []).map(r => `<div class="cr"><span class="k">${esc(r.k)}</span><span class="v">${r.from != null ? `<s>${esc(r.from)}</s> → ` : ''}<b>${esc(r.to)}</b></span></div>`).join('');
  if (c.t === 'gask') return gaskHTML(m);
  if (c.t === 'person') return personCardHTML(m);
  if (c.t === 'contact') return contactCardHTML(m);
  if (c.t === 'order') return orderCardHTML(m);
  if (c.t === 'lead') return leadCardHTML(m);
  if (c.t === 'loc') return locCardHTML(m);
  if (c.t === 'notice') return noticeCardHTML(m);
  if (c.t === 'ask') return `<div class="mc ask"><div class="mh">${ic('alert', 16)}<b>${esc(c.title)}</b></div>${rows}${askFoot(m)}</div>`;
  if (c.t === 'change') return `<div class="mc"><div class="mh">${ic('refresh', 16)}<b>${esc(c.title || '订单有更新')}</b></div>${rows}${c.note ? `<div class="hint" style="margin-top:8px">${esc(c.note)}</div>` : ''}</div>`;
  return `<div class="bub">${esc(m.text)}</div>`;
}
function bubbles(list, first) {
  const all = first ? [first].concat(list) : list;
  let last = 0, out = '';
  all.forEach(m => {
    if (m.createdAt - last > 5 * 60e3) out += `<div class="tm">${tlabel(m.createdAt)}</div>`;
    last = m.createdAt;
    if (m.kind === 'sys') { out += `<div class="sysm">${esc(m.text)}</div>`; return; }
    const mine = isMine(m), who = m.role === 'ent' ? chip('企业', 'i') : chip('中介', 'g');
    if (m.recalled) { out += `<div class="sysm">${mine ? '你撤回了一条消息' : esc(m.name) + ' 撤回了一条消息'}${mine && m.kind !== 'card' && m.text && !m.img && T() - m.recalledAt < 10 * 60e3 ? ` <button class="lnk" data-a="reedit" data-arg="${esc(m.id)}">重新编辑</button>` : ''}</div>`; return; }
    const rc = mine ? recallState(m) : null;
    if (rc && rc.ok) ui.rcExp = Math.min(ui.rcExp || Infinity, m.createdAt + RECALL_MS);
    out += `<div class="cm ${mine ? 'me' : ''}">${mine ? avatar(m.name) : avatarBtn(m.name, m.role === 'ent' ? 'ent' : 'agent', m.fromId || (m.role === 'ent' ? (D.orders[m.oid] || {}).entId : m.aid), m.oid, m.ch === 'dm')}<div class="cb">${mine ? '' : `<div class="cn">${esc(m.name)} ${who}</div>`}<div class="lpw" ${mine ? `data-lp="msgMenu" data-lpa="${esc(m.id)}"` : ''}>${m.kind === 'card' ? cardHTML(m) : bodyHTML(m)}</div>${rc && rc.ok ? `<button class="rcl" data-a="recall" data-arg="${esc(m.id)}">撤回</button>` : ''}</div></div>`;
  });
  return `<div class="chat">${out}</div>`;
}
function orderHead(o) {
  return `<button class="card sumb" data-a="chatSum" data-arg="${esc(o.id)}"><div class="rowx"><div class="oi sm">${ic(orderIcon(o.title), 20)}</div><div class="sp"><div><b>${esc(o.title)}</b> <span class="meta">${esc(o.entName)} · ${esc(o.area)}</span></div><div class="meta">招 ${o.qty} 人 · 已接单 ${claimedQty(o.id)} · 工资 ${esc(payTxt(o.pay))} · 返费 ${esc(feeTxt(o.fee))}${o.when ? ' · ' + esc(o.when) : ''}</div></div>${ic('chevR', 18)}</div></button>`;
}

/* ---------- 订单群页（公开，只有企业能发言） ---------- */
function chatPage(oid) {
  const o = D.orders[oid]; if (!o) return navbar('订单群') + empty('找不到这张订单');
  const isE = sess.role === 'ent';
  if (sess.role === 'agent' && A() && isBlocked(oid, A().id)) return navbar('订单群') + empty('你已被企业移出这张订单', '其他订单不受影响') + rejoinBox(oid, A().id);
  const msgs = pubMsgs(oid), n = members(oid).length;
  const bar = isE
    ? `<button class="card sumb" data-a="openMembers" data-arg="${esc(oid)}"><div class="rowx">${ic('user', 20)}<div class="sp"><b>${n} 家中介在群里</b><div class="meta">点开看名单，可以移出还没接单的中介</div></div>${ic('chevR', 18)}</div></button>`
    : `<div class="hint" style="text-align:center">${n} 家中介在群里 · 群里只有企业能发言，有问题请私聊企业</div>`;
  return `<div class="nb stick"><button class="back" data-a="back">${ic('chevL', 22)}返回</button><div class="nt">${esc(o.title)} · 订单群</div><span class="nbr">${isE && canPostPub(oid) ? `<button class="lnk" data-a="openEdit" data-arg="${esc(oid)}">改订单</button>` : (orderLive(o) ? '' : chip('已结束'))}</span></div>
  ${gbar(oid)}
  ${bubbles(msgs, { kind: 'sys', text: `${o.entName} 发布了订单`, createdAt: o.createdAt })}
  ${msgs.some(m => m.kind !== 'sys') ? '' : `<div class="hint" style="text-align:center">${isE ? '这里发的消息，所有接了单的中介都能看到。谈具体的人和价格，请用每家中介的私聊。' : '企业还没有在群里发过消息。'}</div>`}`;
}
function chatComposer(oid) {
  const o = D.orders[oid]; if (!o) return '';
  if (sess.role === 'agent') {
    if (A() && isBlocked(oid, A().id)) return '';
    return `<div class="cmp"><div class="hint" style="flex:1">群里只有企业能发言</div>${tabsOn(oid) ? btn(ic('msg', 18) + '私聊企业', 'tabGo', oid + '|dm', 'sm') : btn(ic('msg', 18) + '私聊企业', 'openDm', oid, 'sm')}</div>`;
  }
  if (!canPostPub(oid)) return `<div class="cmp"><div class="hint" style="flex:1;text-align:center">${orderLive(o) ? '' : '订单已结束，聊天已关闭'}</div></div>`;
  const Q = ['还缺几个人，尽快安排', '明早 8 点到岗', '今天紧急加人', '名额满了，谢谢', '工资按时发'];
  const toN = members(oid).length;
  return `<div class="qr">${Q.map(t => `<button class="qc" data-a="chatQuick" data-arg="${esc(t)}">${esc(t)}</button>`).join('')}</div>
  <div class="sendto">${toN ? `这里发的话，只有这一单的 ${toN} 家中介看得到` : '还没有中介接这单，现在发了没人看到'}</div>
  <div class="cmp mlt"><button class="plus" data-a="openPlus" data-arg="pub" aria-label="更多">${ic('plus', 22)}</button><textarea class="in cta" id="f-cmsg" data-f="cmsg" rows="1" maxlength="${MSG_MAX}" placeholder="发订单群消息" autocomplete="off" enterkeyhint="send">${esc(F('cmsg'))}</textarea><button class="btn sm" data-a="chatSend">发送</button></div>`;
}

/* ---------- 私聊页（企业 ⇄ 一家中介） ---------- */
function dmPage(oid, aid) {
  const o = D.orders[oid], ag = D.agents[aid]; if (!o || !ag) return navbar('私聊') + empty('找不到这个会话');
  const isE = sess.role === 'ent';
  if (sess.role === 'agent' && isBlocked(oid, aid)) return navbar('私聊') + empty('你已被企业移出这张订单', '其他订单不受影响') + rejoinBox(oid, aid);
  const peer = isE ? ag.name : o.entName, ors = pairOrders(o.entId, aid), msgs = pairMsgs(o.entId, aid);
  const many = ors.length > 1 || (ors.length === 1 && ors[0].id !== oid);   /* 这一对之间不止一张订单：消息按订单分段，上面可以切换“现在聊哪一单” */
  const right = isE ? `<button class="lnk" data-a="openDmMore" data-arg="${esc(oid + '|' + aid)}">更多</button>` : (tabsOn(oid) ? '' : `<button class="lnk" data-a="openChat" data-arg="${esc(oid)}">订单群</button>`);
  return `<div class="nb stick"><button class="back" data-a="back">${ic('chevL', 22)}返回</button><div class="nt">${esc(peer)}</div><span class="nbr">${right}</span></div>
  ${dbar(oid, aid)}
  ${many ? dmRuns(msgs, oid, aid) : bubbles(msgs)}
  ${msgs.some(m => m.kind !== 'sys') ? '' : `<div class="hint" style="text-align:center">${isE ? '还没说话。' : '问问企业：年龄、班次、宿舍、能不能先上岗。'}</div>`}`;
}
/* 一对私聊里有几张订单的消息：按订单分成几段，每段上面写“关于「订单」”，点一下就把现在聊的订单换成它 */
function dmRuns(msgs, cur, aid) {
  const runs = []; msgs.forEach(m => { const r = runs[runs.length - 1]; if (r && r.oid === m.oid) r.ms.push(m); else runs.push({ oid: m.oid, ms: [m] }); });
  return runs.map(r => `<button class="gtag" data-a="openPostInfo" data-arg="${esc(r.oid + '|' + aid)}">关于「${esc(postLabel(D.orders[r.oid] || {}))}」 ›</button>` + bubbles(r.ms)).join('');
}
SHEETS.dmFocus = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const seen = {}, L = [];
  pairOrders(o.entId, s.aid).concat([o]).concat(vals('orders').filter(x => x.entId === o.entId && orderLive(x) && members(x.id).includes(s.aid))).forEach(x => { if (!seen[x.id]) { seen[x.id] = 1; L.push(x); } });
  return `<h2>现在聊哪一张订单</h2><div class="hint">你们之间只有一个私聊。选一张订单，发出的名片、通知、对账就关联到它。</div><div class="grp">${L.map(x => `<button class="li" data-a="dmFocus" data-arg="${esc(x.id + '|' + s.aid)}"><span class="t"><b>${esc(postLabel(x))}</b><span>${orderLive(x) ? '招聘中' : '已结束'}${x.id === s.id ? ' · 现在聊的' : ''}</span></span>${x.id === s.id ? ic('check', 18) : ic('chevR', 18)}</button>`).join('')}</div>${btn('关闭', 'closeSheet', null, 'sec block')}`;
};
function dmComposer(oid, aid) {
  const o = D.orders[oid]; if (!o) return '';
  if (!canPostDm(oid, aid)) {
    const why = !orderLive(o) ? '订单已结束，聊天已关闭' : (sess.role === 'agent' && isBlocked(oid, aid)) ? '企业已将你移出这张订单' : (sess.role === 'agent' && A() && A().cert !== 'verified') ? '通过中介认证后才能发言' : '';
    return `<div class="cmp"><div class="hint" style="flex:1;text-align:center">${why}</div></div>`;
  }
  const Q = sess.role === 'ent' ? ['收到', '可以，今天能到吗？', '年龄放宽到 45 岁', '我再确认一下', '谢谢'] : ['还缺几个人？', '明天能到岗吗？', '有宿舍吗？', '年龄要求？', '工价能提高吗？'];
  return `<div class="qr">${Q.map(t => `<button class="qc" data-a="chatQuick" data-arg="${esc(t)}">${esc(t)}</button>`).join('')}</div>
  <div class="cmp mlt"><button class="plus" data-a="openPlus" data-arg="dm" aria-label="更多">${ic('plus', 22)}</button><textarea class="in cta" id="f-cmsg" data-f="cmsg" rows="1" maxlength="${MSG_MAX}" placeholder="说点什么…" autocomplete="off" enterkeyhint="send">${esc(F('cmsg'))}</textarea><button class="btn sm" data-a="chatSend">发送</button></div>`;
}

/* ---------- 消息列表（像微信：所有会话按最新时间排在一起） ---------- */
function chatsPage() {
  /* 第七版：消息 = 企业群（每家企业一行）+ 私聊（每张订单、每家中介一行） */
  const isE = sess.role === 'ent', L = convs();
  const row = c => {
    const l = c.last;
    if (c.grp) {
      const e = D.ents[c.grp] || {}, live = vals('orders').filter(o => o.entId === c.grp && grpLive(o) && (isE || ordSeen(o, A()))).length;
      const pv = l ? (l.kind === 'sys' ? l.text : (isE && isMine(l) ? '我：' : '') + mpv(l)) : (isE ? '还没发招聘，点进来发第一条' : '企业还没发招聘');
      return `<button class="cv" data-a="openChat" data-arg="${esc(c.oid)}">${avatar(e.name)}<span class="t"><b><span>${esc(isE ? gRowName(e) : e.name)}${e.gdis ? '（已解散）' : ''}${isE ? '' : ' <i class="gtag">招聘群</i>'}</span><small>${l ? ago(l.createdAt) : ''}</small></b><span class="s">招聘中 ${live} 条${isE && greqPending(c.grp).length ? ` · <b class="rq">${greqPending(c.grp).length} 家中介申请进群</b>` : ''}</span><span class="s">${esc(pv)}</span></span>${c.un ? `<span class="n">${c.un}</span>` : ''}</button>`;
    }
    if (c.pair) {
      const e = D.ents[c.pair] || {}, title = isE ? (D.agents[c.aid] || {}).name : e.name, os = pairOrders(c.pair, c.aid), lo = l && D.orders[l.oid] || os[0] || {};
      const pv = l ? (l.kind === 'sys' ? l.text : (isMine(l) ? '我：' : '') + mpv(l)) : '暂无消息', arg = isE ? c.oid + '|' + c.aid : c.oid;
      const sub = lo.title ? lo.title + (os.length > 1 ? ' 等 ' + os.length + ' 张订单' : '') : '';
      return `<button class="cv" data-a="openDm" data-arg="${esc(arg)}">${avatar(title)}<span class="t"><b><span>${esc(title)}</span><small>${l ? ago(l.createdAt) : ''}</small></b><span class="s">${esc(sub)}</span><span class="s">${esc(pv)}</span></span>${c.un ? `<span class="n">${c.un}</span>` : ''}</button>`;
    }
    const o = D.orders[c.oid] || {};
    const title = isE ? (D.agents[c.aid] || {}).name : o.entName;
    const pv = l ? (l.kind === 'sys' ? l.text : (isMine(l) ? '我：' : '') + mpv(l)) : '暂无消息';
    const arg = isE ? c.oid + '|' + c.aid : c.oid;
    return `<button class="cv" data-a="openDm" data-arg="${esc(arg)}">${avatar(title)}<span class="t"><b><span>${esc(title)}</span><small>${l ? ago(l.createdAt) : ''}</small></b><span class="s">${esc(o.title)}</span><span class="s">${esc(pv)}</span></span>${c.un ? `<span class="n">${c.un}</span>` : ''}</button>`;
  };
  return `${hdr('消息', isE ? '你的招聘群和每家中介的私聊' : '企业群和私聊', bellBtn())}
  ${isE ? '' : agentTop(A())}
  ${tip(sess.role + '-chats2', isE ? '第一行是你的招聘群：发招聘、发群消息都在里面。下面是和每家中介的私聊，别家看不到。' : '企业群里每条招聘都能直接点“接这单”；有问题点“问企业”，私聊里问，别家中介看不到。')}
  ${isE ? '' : `<button class="lnk" data-a="openGrpJoin">+ 扫了企业的二维码、或有邀请码？加入企业群</button>`}
  ${L.length ? `<div class="grp">${L.map(row).join('')}</div>` : empty('还没有消息', isE ? '中介来问或接了你的招聘后，会在这里出现' : '企业给你邀请码，就能加入它的群；或者去“单子”里点“问企业”')}
  ${!isE && !L.length ? `<div class="btns">${btn('去“单子”里找一张', 'tab', 'pool', 'block')}${btn('输入邀请码加入企业群', 'openGrpJoin', null, 'sec block')}</div>` : ''}`;
}

/* ---------- 群成员管理 ---------- */
SHEETS.members = s => {
  const o = D.orders[s.id]; if (!o) return '<h2>订单不存在</h2>';
  const ms = members(o.id), bl = vals('blocks').filter(b => b.oid === o.id && D.agents[b.agentId]);
  return `<h2>群成员 · ${ms.length} 家中介</h2><div class="hint">成员是问过或接过这张订单的中介。他们互相看不到对方，只有你能看到名单。</div>
  ${ms.length ? `<div class="grp">${ms.map(aid => {
    const a = D.agents[aid], got = claimedBy(o.id, aid);
    return `<div class="wk" style="flex-wrap:wrap">${avatarBtn(a.name, 'agent', aid, o.id, 0)}<div class="t"><b>${esc(a.name)} ${got ? chip('接单 ' + got + ' 人', 'g') : chip('只问过')}</b><span>${a.cert === 'verified' ? '已认证 · ' + esc(a.licNo || '') : '未认证'}</span></div><div class="ac">${btn('私聊', 'openDm', o.id + '|' + aid, 'sec sm')}${got ? '' : btn('移出', 'openKick', o.id + '|' + aid, 'bad sm')}</div>${got ? '<div class="hint" style="width:100%;margin-top:6px">已接单的中介受保护（接单时的条件不变），不能直接移出。有问题请联系运营。</div>' : ''}</div>`;
  }).join('')}</div>` : empty('群里还没有中介')}
  ${bl.length ? `${sech('已移出', bl.length + ' 家')}<div class="grp">${bl.map(b => `<div class="wk">${avatar(D.agents[b.agentId].name)}<div class="t"><b>${esc(D.agents[b.agentId].name)}</b><span>${ago(b.at)}移出</span></div><div class="ac">${btn('恢复', 'unkickGo', o.id + '|' + b.agentId, 'sec sm')}</div></div>`).join('')}</div>` : ''}`;
};
SHEETS.kick = s => {
  const a = D.agents[s.aid]; if (!a) return '';
  return `<h2>移出 ${esc(a.name)}？</h2><div class="alert">${ic('alert', 18)}<div>移出后，对方不能再问或接这张订单，也看不到订单群。其他中介不受影响，群里不会公布这件事。你仍能看到以前的聊天记录，之后可以随时恢复。</div></div><div class="btns">${btn('再想想', 'closeSheet', null, 'sec')}${btn('移出', 'kickGo', s.id + '|' + s.aid, 'bad')}</div>`;
};
SHEETS.dmMore = s => {
  const o = D.orders[s.id], a = D.agents[s.aid]; if (!o || !a) return '';
  const got = claimedBy(o.id, s.aid);
  return `<h2>${esc(a.name)}</h2><div class="grp">
    <button class="li" data-a="openProfile" data-arg="${esc(['agent', s.aid, o.id, 1].join('|'))}"><span class="t"><b>看资料 / 收藏 / 屏蔽</b><span>${isFav(s.aid) ? '★ 已收藏' : '认证、合作过几次、到岗率'}</span></span>${ic('chevR', 18)}</button>
    <button class="li" data-a="openChat" data-arg="${esc(o.id)}"><span class="t"><b>订单群</b><span>看看发给所有中介的消息</span></span>${ic('chevR', 18)}</button>
    ${canPostPub(o.id) ? `<button class="li" data-a="openEdit" data-arg="${esc(o.id)}"><span class="t"><b>修改订单</b><span>加人、改到岗时间、调工资或返费</span></span>${ic('chevR', 18)}</button>` : ''}
    ${got ? `<div class="li"><span class="t"><b>已接单 ${got} 人</b><span>受保护（接单时的条件不变），不能直接移出</span></span></div>` : `<button class="li" data-a="openKick" data-arg="${esc(o.id + '|' + s.aid)}"><span class="t"><b style="color:var(--bad-ink)">移出本订单</b><span>对方不能再问或接这张订单</span></span>${ic('chevR', 18)}</button>`}</div>`;
};

/* ---------- 改订单（发布后随时可改） ---------- */
SHEETS.edit = s => {
  const o = D.orders[s.id]; if (!o) return '<h2>订单不存在</h2>';
  const cl = liveClaims(o.id), got = sum(cl.map(c => c.qty)), act = cl.filter(c => c.status === 'active').length;
  const q = Math.max(got, Math.min(500, Math.round(+F('eqty', o.qty) || o.qty)));
  return `<h2>修改订单</h2><div class="hint">改完会发到订单群。涉及工资、返费或到岗时间的改动，已接单的中介会在群里各自点“同意 / 不同意”，互相看不到。</div>
  <div class="card flat rowx"><div class="sp"><b>招聘人数</b><div class="meta">已被接单 ${got} 人，不能少于这个数</div></div><div class="stp"><button data-a="eqStep" data-arg="-1" aria-label="减少">−</button><b class="num">${q}</b><button data-a="eqStep" data-arg="1" aria-label="增加">+</button></div></div>
  ${whenPick('e')}
  ${fld('补充说明', 'edesc', { area: 1, rows: 3, def: o.desc || '', ph: '班次、年龄、要求等' })}
  ${tagField('etag_', o.tags || [])}
  ${chk('eurgent', '加急', '单子列表里会标记“加急”', !!o.urgent)}
  <div class="alert">${ic('alert', 18)}<div><b>涉及钱的两项</b><br>${act ? `已有 ${act} 家中介接单，需要他们同意才按新条件，不同意的仍按原条件。` : '暂时没有中介接单，改了直接生效。'}工资调低、返费调整都会计入你的改价次数。</div></div>
  <div class="two">${fld('工资（元/' + o.pay.unit + '）', 'epay', { type: 'number', im: 'decimal', def: String(o.pay.amount) })}${fld('返费（' + feeUnit(o.fee) + '）', 'efee', { type: 'number', im: 'decimal', def: String(o.fee.amount) })}</div>
  ${btn('保存并通知', 'editGo', o.id, 'block')}`;
};

/* ---------- 动作 ---------- */
function goChat(page) {
  /* 打开聊天页，并让“返回”回到合理的地方 */
  ui.sheet = null; ui.form = {}; ui.forceBottom = true;
  const n = nav(), t = n[n.length - 1];
  if (t && ((t.p === 'chat' && page.p === 'dm' && String(page.id).split('|')[0] === t.id) || (t.p === 'dm' && page.p === 'chat' && String(t.id).split('|')[0] === page.id))) { n.push(page); render(); return; }
  const oid = String(page.id).split('|')[0];
  if (t && ((t.p === 'order' && t.id === oid) || (t.p === 'claim' && (D.claims[t.id] || {}).orderId === oid))) { n.push(page); render(); return; }
  if (sess.role === 'ent') {
    if (ui.tab.ent === 'chats') ui.nav.ent = [page];
    else { ui.tab.ent = 'orders'; ui.nav.ent = [{ p: 'order', id: oid }, page]; }
  } else {
    const c = A() ? myClaims(A()).find(x => x.orderId === oid) : null;
    if (ui.tab.agent === 'chats' || (ui.tab.agent === 'pool' && ui.seg.pool !== 'mine')) ui.nav.agent = [page];
    else { ui.tab.agent = 'pool'; if (c) ui.seg.pool = 'mine'; ui.nav.agent = c ? [{ p: 'claim', id: c.id }, page] : [page]; }
  }
  render();
}
Object.assign(ACT, {
  openChat: oid => goChat({ p: 'chat', id: oid }),
  openDm: a => {
    let [oid, aid0] = String(a).split('|'); const aid = sess.role === 'agent' ? sess.agent : aid0;
    if (!oid || !aid) return;
    if (oid.indexOf('d-') === 0) oid = pairFocus(oid.slice(2), aid);   /* 从消息列表点进来：落在这家最近的一张订单上 */
    if (!oid) return;
    goChat({ p: 'dm', id: oid + '|' + aid });
  },
  openNote: a => { const [oid, ch, aid] = String(a).split('|'); if (ch === 'dm') ACT.openDm(sess.role === 'ent' ? oid + '|' + aid : oid); else ACT.openChat(oid); },
  chatSum: oid => {
    if (sess.role === 'ent') return ACT.goOrder(oid);
    const c = A() ? myClaims(A()).find(x => x.orderId === oid) : null;
    if (c) ACT.goClaim(c.id); else openSheet('order', { id: oid });
  },
  cardOpen: oid => { if (!D.orders[oid]) return toast('这张订单已不在了'); ACT.chatSum(oid); },
  openEdit: oid => openSheet('edit', { id: oid }),
  openMembers: oid => openSheet('members', { id: oid }),
  openKick: a => { const [oid, aid] = String(a).split('|'); openSheet('kick', { id: oid, aid }); },
  openDmFocus: a => { const [oid, aid] = String(a).split('|'); openSheet('dmFocus', { id: oid, aid }); },
  dmFocus: a => { const [oid, aid] = String(a).split('|'), n = nav(), t = n[n.length - 1]; if (!t || t.p !== 'dm' || !D.orders[oid]) return; t.id = oid + '|' + aid; ui.sheet = null; ui.form = {}; render(); toast('现在聊的是「' + postLabel(D.orders[oid]) + '」'); },
  openDmMore: a => { const [oid, aid] = String(a).split('|'); openSheet('dmMore', { id: oid, aid }); },
  kickGo: async a => {
    const [oid, aid] = String(a).split('|'), o = D.orders[oid], e = E();
    if (!o || !e || o.entId !== e.id || !D.agents[aid]) return;
    if (claimedBy(oid, aid)) return toast('该中介已接单，不能直接移出');
    await put('blocks', blockId(oid, aid), { oid, agentId: aid, at: T(), by: e.id });
    notify('agent', aid, '你已被企业移出一张订单', `${o.entName}「${o.title}」：你不能再问或接这张订单，其他订单不受影响。`);
    const n = nav(), t = n[n.length - 1];
    if (t && t.p === 'dm' && t.id === oid + '|' + aid) n.pop();
    ui.sheet = null; render(); toast('已移出 ' + D.agents[aid].name);
  },
  unkickGo: async a => {
    const [oid, aid] = String(a).split('|'); await del('blocks', blockId(oid, aid));
    toast('已恢复 ' + ((D.agents[aid] || {}).name || ''));
  },
  eqStep: a => {
    const o = D.orders[ui.sheet.id]; if (!o) return;
    const got = sum(liveClaims(o.id).map(c => c.qty)), cur = Math.round(+F('eqty', o.qty) || o.qty);
    ui.form.eqty = Math.max(got, Math.min(500, cur + (+a))); render();
  },
  chatSend: async () => {
    const ctx = chatCtx(), text = F('cmsg').trim(); if (!ctx || !text) return;
    if (!(ctx.aid ? canPostDm(ctx.oid, ctx.aid) : canPostPub(ctx.oid))) return toast('现在不能发言');
    if (bannedHit(text)) return toast('含有收费、押金类字样，平台不允许向求职者收费，这条没有发出');
    ui.form.cmsg = ''; ui.forceBottom = true; render();
    await postMsg(ctx.oid, text, null, ctx.aid);
  },
  chatQuick: async t => { ui.form.cmsg = t; await ACT.chatSend(); },
  editGo: async oid => {
    const o = D.orders[oid], e = E(); if (!o || !e || o.entId !== e.id) return;
    if (o.status !== 'open' && o.status !== 'review') return toast('订单已结束，不能修改');
    const cl = liveClaims(oid), got = sum(cl.map(c => c.qty)), active = cl.filter(c => c.status === 'active');
    const qty = Math.round(+F('eqty', o.qty));
    if (!(qty >= 1 && qty <= 500)) return toast('招聘人数不对');
    if (qty < got) return toast(`招聘人数不能少于已接单的 ${got} 人`);
    const pay = +F('epay', o.pay.amount), fee = +F('efee', o.fee.amount);
    if (!(pay > 0) || !(fee > 0)) return toast('工资和返费要大于 0');
    const wo = wpOut('e', wpSrc('e')), when = wpTouched('e') ? wo.text.trim() : (o.when || ''), desc = F('edesc', o.desc || '').trim();
    if (bannedHit(when + ' ' + desc)) return toast('含有收费、押金类字样，平台不允许');
    const tags = TAGS.filter(t => F('etag_' + t, (o.tags || []).includes(t))).concat(ctags('etag_', (o.tags || []).filter(t => !TAGS.includes(t))));
    const urgent = !!F('eurgent', !!o.urgent);
    const rows = [], upd = {};
    if (qty !== o.qty) { rows.push({ k: '招聘人数', from: o.qty + ' 人', to: qty + ' 人' }); upd.qty = qty; }
    if (when !== (o.when || '')) { rows.push({ k: '到岗 / 面试', from: o.when || null, to: when || '（已清空）' }); upd.when = when; upd.slot = wo.slot; }
    if (desc !== (o.desc || '')) { rows.push({ k: '补充说明', from: o.desc || null, to: desc || '（已清空）' }); upd.desc = desc; }
    if ((o.tags || []).slice().sort().join() !== tags.slice().sort().join()) { rows.push({ k: '福利', from: (o.tags || []).join('、') || '无', to: tags.join('、') || '无' }); upd.tags = tags; }
    if (urgent !== !!o.urgent) { rows.push({ k: '加急', from: o.urgent ? '是' : '否', to: urgent ? '是' : '否' }); upd.urgent = urgent; }
    const payCh = pay !== o.pay.amount, feeCh = fee !== o.fee.amount;
    if (!rows.length && !payCh && !feeCh) return toast('没有改动');
    const payUnit = '元/' + o.pay.unit, feeU = feeUnit(o.fee);
    if (payCh) { upd.pay = Object.assign({}, o.pay, { amount: pay }); rows.push({ k: '工资', from: o.pay.amount + ' ' + payUnit, to: pay + ' ' + payUnit }); }
    if (feeCh) { upd.fee = Object.assign({}, o.fee, { amount: fee }); rows.push({ k: '返费', from: o.fee.amount + ' ' + feeU, to: fee + ' ' + feeU }); }
    if (feeCh || (payCh && pay < o.pay.amount)) upd.repriceCount = (o.repriceCount || 0) + 1;
    await patch('orders', oid, upd);
    /* 订单群：改动写成一张卡。涉及钱或到岗时间且已有中介接单时，变成“要回复”的卡：每家中介各自点同意 / 不同意 / 不接了，互相看不到 */
    const money = payCh || feeCh, timeCh = upd.when !== undefined;
    const to = [...new Set(cl.map(x => x.agentId))];
    const asking = to.length > 0 && (money || timeCh);
    const card = { t: asking ? 'gask' : 'change', title: asking ? (money ? '企业申请调整' + [payCh ? '工资' : '', feeCh ? '返费' : ''].filter(Boolean).join('和') : '企业改了到岗时间，请回复') : '企业修改了订单', rows, mode: money ? 'money' : 'time', quit: true, to, reqs: [], note: asking ? (money ? '同意才按新条件，不同意仍按原条件。你的回复只有企业看得到。' : '能按新时间到岗就点同意。你的回复只有企业看得到。') : (money ? '暂时没有中介接单，工资 / 返费直接生效。' : '') };
    if (asking && money) {
      const unitOf = { pay: payUnit, fee: feeU };
      for (const c of cl) {
        if (payCh) card.reqs.push(await add('priceReqs', { kind: 'pay', orderId: oid, orderTitle: o.title, claimId: c.id, agentId: c.agentId, entId: o.entId, from: o.pay.amount, to: pay, unit: unitOf.pay, status: 'pending', createdAt: T() }));
        if (feeCh) card.reqs.push(await add('priceReqs', { kind: 'fee', orderId: oid, orderTitle: o.title, claimId: c.id, agentId: c.agentId, entId: o.entId, from: o.fee.amount, to: fee, unit: unitOf.fee, status: 'pending', createdAt: T() }));
      }
    }
    await postMsg(oid, '', card, null, true);
    if (asking) to.forEach(aid => notify('agent', aid, '要你回复：' + card.title, `${o.entName}「${o.title}」${rows.map(r => `${r.k}${r.from != null ? ' ' + r.from + ' →' : ''} ${r.to}`).join('；')}。点开订单群，选同意或不同意。`, null, true, { oid, chat: 'pub' }));
    else ping(oid, null, `${myName()}：[${card.title}]`);
    closeSheet(); toast(asking ? `已发到订单群，${to.length} 家中介会各自回复` : '已保存，已发到订单群');
  }
});
/* ================= 求职者端 ================= */
function workerView() {
  if (!sess.worker) return loginView('worker');
  if (!sess.wAgent || !D.agents[sess.wAgent]) return workerPickAgent();
  const tab = ui.tab.worker;
  const body = ({ jobs: workerJobs, mine: workerMine, msgs: workerMsgs })[tab]();
  return [body, tabbar('worker', TABS.worker, tab, { msgs: unreadCount() || '' })];
}
const mySigs = () => vals('signups').filter(g => g.phone === (sess.worker && sess.worker.phone)).sort(byNew);

function workerJobs() {
  const a = D.agents[sess.wAgent], mine = mySigs();
  const ok = a.cert === 'verified';
  const jobs = ok ? vals('claims').filter(c => c.agentId === a.id && c.status === 'active' && D.orders[c.orderId] && D.orders[c.orderId].status === 'open').sort(byNew) : [];
  const reg = D.people[pplId(a.id, sess.worker.phone)];
  if ((ui.seg.wjobs || 'list') === 'deck') return `${hdr('岗位', `你好，${esc(sess.worker.name)}`)}${wjSeg()}${deckWorker(a, ok, jobs, mine)}`;
  return `${hdr('岗位', `你好，${esc(sess.worker.name)}`)}
  ${wjSeg()}
  ${tip('worker-jobs', '这是你的中介现在在招的岗位。看中哪个，点“我要报名”就行，不收任何费用。')}
  ${reg ? `<div class="alert g">${ic('check', 18)}<div>你已登记给 ${esc(a.name)}，有合适的岗位他会联系你。</div></div>` : `<button class="card chatlink" data-a="openWReg"><span class="ci">${ic('user', 22)}</span><span class="sp"><b>先登记一下</b><span class="meta">留下名字和电话，中介有合适的岗位会联系你</span></span>${ic('chevR', 18)}</button>`}
  <div class="card stack"><div class="rowx">${avatar(a.name)}<div class="sp"><b style="font-size:17px">${esc(a.name)}</b><div class="chips" style="margin-top:4px">${ok ? CERT_CHIP(a) : chip('未认证', 'w')}</div></div><button class="lnk" data-a="wSwitch">换中介</button></div>
  ${ok ? `<div class="grp" style="box-shadow:none;border:1px solid var(--line)">${certRows(a, true)}</div><div class="hint">报名不收任何费用。工资由企业直接发给你。${tierOf(a) === 'solo' ? '这位是个人推荐人（不是职业中介机构），没有营业执照；如果有人向你收钱或押金，请不要给，并向平台举报。' : ''}</div>` : '<div class="hint">这位中介还没有通过平台认证，暂时不能报名。</div>'}</div>
  ${jobs.length ? `<div class="stack">${jobs.map(c => {
    const o = D.orders[c.orderId], s = cstat(c.id), full = s.filled >= c.qty;
    const done = mine.some(g => g.claimId === c.id && g.status !== 'withdrawn');
    return `<div class="card oc"><div class="rowx"><div class="oi">${ic(orderIcon(o.title), 24)}</div><div class="sp"><div class="rowx" style="gap:6px;flex-wrap:wrap"><span class="ot">${esc(o.title)}</span>${o.urgent ? chip('急招', 'w') : ''}</div><div class="meta">${esc(o.entName)} · ${esc(o.area)}</div></div></div>
    <div class="rowx"><span class="num" style="font-size:34px;font-weight:700;color:var(--accent)">${esc((c.lockedPay || o.pay).amount)}</span><span style="font-weight:600;color:var(--accent)">元/${esc((c.lockedPay || o.pay).unit)}</span></div>
    ${(o.tags || []).length ? `<div class="chips">${o.tags.map(t => chip(esc(t))).join('')}</div>` : ''}
    ${o.when ? `<div class="meta">到岗：${esc(o.when)}</div>` : ''}<div class="meta">招 ${c.qty} 人，已报名 ${s.filled} 人${o.desc ? ' · ' + esc(o.desc) : ''}</div>
    ${done ? btn('已报名', 'noop', null, 'sec block', 'disabled') : full && s.spare < spareCap(c) ? btn('名额已满，报名超报', 'openSignup', c.id, 'sec block') : full ? btn('报名已满', 'noop', null, 'sec block', 'disabled') : btn('我要报名', 'openSignup', c.id, 'block')}</div>`;
  }).join('')}</div>` : (ok ? empty('这位中介暂时没有在招的岗位', '等中介接单后，这里会出现岗位') : '')}`;
}
SHEETS.signup = s => {
  const c = D.claims[s.id], o = c && D.orders[c.orderId]; if (!c || !o) return '';
  return `<h2>报名「${esc(o.title)}」</h2>
  <div class="grp">${li('报名人', esc(sess.worker.name))}${li('手机号', esc(maskPhone(sess.worker.phone)))}${li('中介', esc((D.agents[c.agentId] || {}).name))}</div>
  ${countFilled(c.id) >= c.qty ? alertBox('主名额已满，你会先排在超报：有人没去时自动顶上。不一定要去，没排上也不算爽约。', 'i', 'users') : ''}
  ${chk('remind', '开启面试提醒', '授权微信订阅消息后，中介报给企业、企业确认到岗时会提醒你（演示）', true)}
  <div class="hint">报名后 30 天内，你对这家企业的报名算这位中介的。</div>
  ${btn('提交报名', 'signupGo', c.id, 'block')}`;
};
function workerMine() {
  const list = mySigs();
  return `${hdr('我的报名', '看进展，不用到处问')}
  ${tip('worker-mine', '你报过的每个岗位，进展都在这里：中介报给企业了没有、企业确认你到岗了没有。')}
  ${list.length ? `<div class="stack">${list.map(g => {
    const o = D.orders[g.orderId] || {}, a = D.agents[g.agentId] || {};
    const st = g.status; const recd = g.recAt || ['recommended', 'arrived', 'noshow', 'declined'].includes(st);
    const last = st === 'arrived' ? ['企业已确认到岗', '祝工作顺利', 1] : st === 'noshow' ? ['企业标记没到岗', '如有疑问请联系中介', 1] : st === 'declined' ? ['企业认为不合适', '中介会帮你看别的岗位', 1] : ['等企业确认到岗', '', 0];
    return `<div class="card stack"><div class="rowx"><div class="oi">${ic(orderIcon(o.title), 22)}</div><div class="sp"><div class="ot" style="font-size:17px">${esc(o.title)}</div><div class="meta">${esc(o.entName)} · 中介 ${esc(a.name)}</div></div>${st === 'withdrawn' ? chip('已退出') : ''}</div>
    ${st === 'recommended' || st === 'signup' ? wConfirmBox(g) : ''}${st === 'withdrawn' ? '' : `<div class="tl"><div class="on"><span class="d">${ic('check', 12, 3)}</span><span class="t"><b>已报名</b><span>${ago(g.createdAt)}</span></span></div>
    <div class="${recd ? 'on' : ''}"><span class="d">${recd ? ic('check', 12, 3) : ''}</span><span class="t"><b>${recd ? '中介已报给企业' : '等中介报给企业'}</b><span>${g.recAt ? fmtDate(g.recAt) : ''}</span></span></div>
    <div class="${last[2] ? 'on' : ''}"><span class="d">${last[2] ? ic('check', 12, 3) : ''}</span><span class="t"><b>${last[0]}</b><span>${last[1]}</span></span></div></div>
    ${st === 'signup' ? `<div class="meta">${g.spare ? '你是超报：不一定要去。有空位中介会通知你，没排上也不算爽约。' : '中介还没把你报给企业。'}${o.when ? '到岗：' + esc(o.when) + '。' : ''}不想去了可以随时退出。</div><button class="btn sm sec" data-a="wWithdraw" data-arg="${esc(g.id)}">退出报名</button>` : ''}<div class="rowx"><div class="sp meta">面试提醒：${g.remind ? '已开启' : '未开启，进展不会自动提醒你'}</div><button class="btn sm sec" data-a="wRemind" data-arg="${esc(g.id)}">${g.remind ? '关闭' : '开启'}</button></div>`}</div>`;
  }).join('')}</div>` : empty('还没有报名', '去“岗位”里看看')}`;
}
function workerMsgs() {
  return `${hdr('消息', '模拟微信订阅消息')}
  ${alertBox('只有你开启了“面试提醒”的报名，才会收到进展提醒。一次授权对应一次提醒，这是微信订阅消息的规则。', 'i', 'info')}
  ${noticeList(myNotices())}`;
}
Object.assign(ACT, {
  wSwitch: () => { sess.wAgent = null; saveSess(); render(); },
  openSignup: a => openSheet('signup', { id: a }),
  signupGo: async cid => {
    const r = await addSignup({ claimId: cid, name: sess.worker.name, phone: sess.worker.phone, from: 'worker', remind: F('remind', true) });
    if (r.err) return toast(r.err);
    ui.sheet = null; ui.form = {}; ui.tab.worker = 'mine'; render(); toast(r.spare ? '已排进超报，有空位会通知你' : '报名成功，中介会联系你');
  },
  wRemind: async id => { const g = D.signups[id]; if (g) await patch('signups', id, { remind: !g.remind }); }
});

/* ================= 平台运营 ================= */
const whoName = (r, id) => r === 'agent' ? (D.agents[id] || {}).name || '中介' : r === 'ent' ? (D.ents[id] || {}).name || '企业' : r === 'worker' ? '求职者 ' + maskPhone(id) : '运营';
const ROLE_TXT = { agent: '中介', ent: '企业', worker: '求职者', ops: '运营' };
function opsView() {
  const tab = ui.tab.ops;
  const pe = vals('ents').filter(e => e.verify === 'pending').length, pa = vals('agents').filter(a => a.cert === 'pending').length, tk = vals('tickets').filter(t => t.status === 'open').length;
  const TB = [['overview', '概览', 0], ['ents', '企业核验', pe], ['agents', '中介认证', pa], ['orders', '订单', 0], ['tickets', '举报与申诉', tk], ['demo', '演示控制', 0]];
  const body = ({ overview: opsOverview, ents: opsEnts, agents: opsAgents, orders: opsOrders, tickets: opsTickets, demo: opsDemo })[tab]();
  return [`${hdr('平台运营', '审核、监督、演示控制。测试站不需要登录。', bellBtn())}
  <div class="ops-tabs">${TB.map(([k, t, n]) => `<button class="fc ${tab === k ? 'on' : ''}" data-a="opsTab" data-arg="${k}">${t}${n ? ` · ${n}` : ''}</button>`).join('')}</div>${body}`, ''];
}
function opsOverview() {
  const ents = vals('ents'), ags = vals('agents'), os = vals('orders'), sg = vals('signups'), st = vals('statements');
  const k = (key, n, l, d = '') => opsTile(key, n, l, d);
  const ns = vals('notices').sort(byNew).slice(0, 14);
  return `<div class="hint" style="margin:0 2px 8px">点每个数字，可以看是哪几个、谁的。</div><div class="kpi">
  ${k('ents', ents.length, '企业', `${ents.filter(e => e.verify === 'verified').length} 已核验 · ${ents.filter(e => e.verify === 'pending').length} 待核验`)}
  ${k('agents', ags.length, '中介', `${ags.filter(a => a.cert === 'verified').length} 已认证 · ${ags.filter(a => a.cert === 'pending').length} 待认证`)}
  ${k('open', os.filter(o => o.status === 'open').length, '在招订单', `${os.filter(o => o.status === 'review').length} 待复核 · ${os.filter(o => o.status === 'cancelled').length} 已撤单`)}
  ${k('claims', sum(vals('claims').filter(c => c.status === 'active' || c.status === 'closed').map(c => c.qty)), '已接名额')}
  ${k('live', sg.filter(g => LIVE.includes(g.status)).length, '有效报名')}
  ${k('rec', sg.filter(g => g.status === 'recommended').length, '待确认到岗')}
  ${k('arr', sg.filter(g => g.status === 'arrived').length, '已到岗')}
  ${k('noshow', sg.filter(g => g.status === 'noshow').length, '没来的人')}
  ${k('dup', sg.filter(g => g.status === 'dup').length, '重复报名', '30 天内被别家先报')}
  ${k('stmts', Math.round(sum(st.map(x => x.total))), '对账金额（元）', `${st.filter(x => x.status === 'paid').length} 张已收款 · ${st.filter(x => x.status === 'confirmed').length} 张已确认`)}</div>
  ${sech('平台动态', '最近发出的微信提醒')}
  ${ns.length ? `<div class="tw"><table><thead><tr><th>时间</th><th>发给</th><th>内容</th></tr></thead><tbody>${ns.map(n => `<tr><td style="white-space:nowrap">${ago(n.createdAt)}</td><td style="white-space:nowrap"><span class="who ${n.toRole}">${ROLE_TXT[n.toRole]}</span>${esc(whoName(n.toRole, n.toId))}</td><td><b>${esc(n.title)}</b><div class="meta">${esc(n.body)}</div></td></tr>`).join('')}</tbody></table></div>` : empty('还没有动态', '在其他窗口操作后，这里会实时出现')}`;
}
const docChip = (t) => chip('✓ ' + t + '（模拟）', 'g');
function opsEnts() {
  const pend = vals('ents').filter(e => e.verify === 'pending').sort(byNew);
  return `${sech('待核验企业', pend.length + ' 家')}
  ${pend.length ? `<div class="cols2">${pend.map(e => { const os = vals('orders').filter(o => o.entId === e.id && o.status === 'review'); return `<div class="card stack"><div class="rowx">${avatar(e.name)}<div class="sp"><b style="font-size:17px">${esc(e.name)}</b><div class="meta">经办人 ${esc(e.contact)} ${esc(maskPhone(e.phone))}</div></div></div>
    <div class="chips">${docChip('营业执照')}${docChip('经办人实名')}${docChip('委托证明')}</div>
    ${os.length ? `<div class="grp" style="box-shadow:none;border:1px solid var(--line)">${os.map(o => li(esc(o.title), `招 ${o.qty} 人 · ${esc(payTxt(o.pay))} · 返费 ${esc(feeTxt(o.fee))}`)).join('')}</div>` : '<div class="hint">没有待复核订单</div>'}
    <div class="btns">${btn('驳回', 'openRejE', e.id, 'sec')}${btn('通过并上线订单', 'entApprove', e.id)}</div></div>`; }).join('')}</div>` : empty('没有待核验的企业', '企业提交核验后会出现在这里')}
  ${sech('全部企业')}<div class="tw"><table><thead><tr><th>企业</th><th>经办人</th><th>状态</th><th>订单</th><th></th></tr></thead><tbody>${vals('ents').sort(byNew).map(e => `<tr><td><b>${esc(e.name)}</b></td><td>${esc(e.contact)}</td><td>${VERIFY_CHIP(e)}${e.banned ? ' ' + chip('已停用', 'b') : ''}</td><td>${vals('orders').filter(o => o.entId === e.id).length}</td><td style="white-space:nowrap">${btn('详情', 'opsOpen', 'ent|' + e.id, 'sm sec')} ${btn(e.banned ? '恢复' : '停用', 'opsBan', 'ent|' + e.id, 'sm sec')}</td></tr>`).join('')}</tbody></table></div>`;
}
function opsAgents() {
  const pend = vals('agents').filter(a => a.cert === 'pending' || a.upReq).sort(byNew);
  return `${sech('待认证中介', pend.length + ' 家')}
  ${pend.length ? `<div class="cols2">${pend.map(a => `<div class="card stack"><div class="rowx">${avatar(a.name)}<div class="sp"><b style="font-size:17px">${esc(a.name)}</b></div></div>
    <div class="chips">${chip(TIERS[tierOf(a.upReq ? a.upReq : a)][0], 'b')}${a.upReq ? chip('升级申请', 'w') : ''}</div><div class="grp" style="box-shadow:none;border:1px solid var(--line)">${certRows(a.upReq ? Object.assign({}, a, a.upReq) : a)}</div><div class="chips">${docChip(tierOf(a.upReq ? a.upReq : a) === 'solo' ? '身份证实名' : tierOf(a.upReq ? a.upReq : a) === 'biz' ? '营业执照照片' : '许可证照片')}</div>
    <div class="btns">${btn('驳回', 'openRejA', a.id, 'sec')}${btn('通过认证', 'agentApprove', a.id)}</div></div>`).join('')}</div>` : empty('没有待认证的中介', '中介提交许可证后会出现在这里')}
  ${sech('全部中介')}<div class="tw"><table><thead><tr><th>中介</th><th>身份</th><th>编号</th><th>会员</th><th>接单</th><th></th></tr></thead><tbody>${vals('agents').sort(byNew).map(a => `<tr><td><b>${esc(a.name)}</b></td><td>${CERT_CHIP(a)}${a.banned ? ' ' + chip('已停用', 'b') : ''}${frozenInfo(a) ? ' ' + chip('冻结中', 'b') : ''}</td><td>${esc(a.licNo || '-')}</td><td>${a.vip ? chip('VIP', 'v') : '-'}</td><td>${vals('claims').filter(c => c.agentId === a.id && c.status === 'active').length}</td><td style="white-space:nowrap">${btn('详情', 'opsOpen', 'agent|' + a.id, 'sm sec')} ${btn(a.banned ? '恢复' : '停用', 'opsBan', 'agent|' + a.id, 'sm sec')} ${frozenInfo(a) ? btn('解冻', 'opsThaw', a.id, 'sm sec') : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
function opsOrders() {
  const os = vals('orders').sort(byNew);
  return `${sech('全部订单', os.length + ' 张')}${os.length ? `<div class="tw"><table><thead><tr><th>订单</th><th>企业</th><th>状态</th><th>人数</th><th>接单</th><th>到岗</th><th>返费</th><th></th></tr></thead><tbody>${os.map(o => { const p = orderProgress(o); return `<tr><td><b>${esc(o.title)}</b><div class="meta">${esc(o.area)}</div></td><td>${esc(o.entName)}</td><td>${ORDER_CHIP(o)}</td><td class="num">${o.qty}</td><td class="num">${p.claimed}</td><td class="num">${p.arr}</td><td>${esc(feeTxt(o.fee))}</td><td style="white-space:nowrap">${btn('详情', 'opsOrder', o.id, 'sm sec')}${o.status === 'open' ? ' ' + btn('下架', 'opsTakedown', o.id, 'sm sec') : ''}</td></tr>`; }).join('')}</tbody></table></div>` : empty('没有订单')}`;
}
function opsTickets() {
  const ts = vals('tickets').sort((a, b) => (b.status === 'open') - (a.status === 'open') || byNew(a, b));
  return `${alertBox('平台只记录报名和报给企业的时间，不判定中介和企业、求职者之间的私下约定。处理结论会通知提交人。', 'i', 'info')}
  ${ts.length ? `<div class="cols2">${ts.map(t => `<div class="card stack"><div class="rowx"><div class="sp"><div class="chips">${chip(t.type === 'report' ? '举报' : '重复报名申诉', t.type === 'report' ? 'b' : 'w')}${chip(t.status === 'open' ? '待处理' : '已处理', t.status === 'open' ? 'w' : 'g')}</div></div><span class="meta">${ago(t.createdAt)}</span></div>
    <div><b>${esc(t.reason)}</b> · ${esc(t.orderTitle || '')} · ${esc(t.entName || '')}</div>${t.targetName ? `<div class="meta">被举报：${esc(t.targetName)}（${t.targetRole === 'ent' ? '企业' : '中介'}）${(D[t.targetRole === 'ent' ? 'ents' : 'agents'][t.targetId] || {}).banned ? ' · 已停用' : ''}</div>` : ''}<div class="meta">提交人：${esc(t.fromName)}</div>${t.text ? `<div>${esc(t.text)}</div>` : ''}
    ${t.status === 'open' ? btn('记录处理结论', 'openResolve', t.id, 'sm') : `<div class="hint">结论：${esc(t.resolution || '')}</div>`}</div>`).join('')}</div>` : empty('没有举报或申诉', '中介在订单上点“举报”，或对重复报名点“申诉”后，会出现在这里')}`;
}
function opsDemo() {
  const total = COLS.reduce((n, c) => n + Object.keys(D[c]).length, 0);
  return `<div class="cols2"><div class="card stack"><b>模拟平台时间</b>${clockHTML()}<div class="btns">${btn('+1 小时', 'clock', '1', 'sec sm')}${btn('+1 天', 'clock', '24', 'sec sm')}${btn('+5 天', 'clock', '120', 'sec sm')}${btn('回到现在', 'clock', 'r', 'sec sm')}</div>
  <div class="hint">快进 1 天：接单超过 24 小时没报满的名额自动释放。快进 5 天：已发出且没人回应的对账单自动默认确认。</div></div>
  <div class="card stack"><b>恢复初始演示数据</b><div class="hint">清空所有人在测试站里做过的操作，回到刚开始的样子（企业、中介、订单和几个求职者）。当前共 ${total} 条数据，上限 5000。</div>${btn('恢复初始演示数据', 'resetAsk', null, 'bad')}</div></div>
  <div class="card stack"><b>哪些是模拟的</b><div class="hint">微信服务号和订阅消息：用“微信消息”面板展示会推送的内容。短信：不做。实名核验、营业执照、许可证照片：勾选代替上传，人工复核由这里的“通过/驳回”代替。海报二维码：示意图案。款项：平台不经手，中介自己记账。</div><div class="hint">真实保存、多窗口实时同步的：订单、接单、报名、报人、到岗确认、对账、改价、举报申诉、认证核验。</div></div>`;
}
SHEETS.rejE = s => `<h2>驳回企业核验</h2>${opts('rr', [['证件不清晰', '证件不清晰'], ['经办人信息不符', '经办人信息不符'], ['缺少委托证明', '缺少委托证明']], '证件不清晰')}${btn('确认驳回', 'entReject', s.id, 'bad block')}`;
SHEETS.rejA = s => `<h2>驳回中介认证</h2>${opts('rr', [['许可证不清晰', '许可证不清晰'], ['许可证已过期', '许可证已过期'], ['编号对不上', '编号对不上']], '许可证不清晰')}${btn('确认驳回', 'agentReject', s.id, 'bad block')}`;
SHEETS.resolve = s => { const t = D.tickets[s.id]; if (!t) return ''; return `<h2>记录处理结论</h2><div class="hint">${esc(t.reason)} · ${esc(t.text || '')}</div>${fld('结论', 'res', { area: 1, rows: 3, ph: t.type === 'appeal' ? '例如：已记录双方报名和报给企业的时间，请双方自行协商' : '例如：已核实并下架订单' })}${t.type === 'report' && t.orderId ? chk('takedown', '同时下架这张订单', '', false) : ''}${t.type === 'report' && t.orderId && ['不接待', '不认账'].includes(t.reason) ? chk('fault', '核实属实：扣这家企业守信分（每次 5 分）', '企业会收到通知；多次属实，可以停用账号', false) : ''}${t.targetId ? chk('banTarget', '同时停用被举报的' + (t.targetRole === 'ent' ? '企业' : '中介') + '账号', '停用后不能接单、发单，可以随时恢复', false) : ''}${btn('归档并通知', 'resolveGo', s.id, 'block')}`; };
Object.assign(ACT, {
  opsTab: a => { ui.tab.ops = a; ui.form = {}; render(); },
  openRejE: a => openSheet('rejE', { id: a }),
  openRejA: a => openSheet('rejA', { id: a }),
  openResolve: a => openSheet('resolve', { id: a }),
  entApprove: async id => {
    const e = D.ents[id]; if (!e) return;
    await patch('ents', id, { verify: 'verified', verifiedAt: T(), verifyNote: null });
    const os = vals('orders').filter(o => o.entId === id && o.status === 'review');
    for (const o of os) { await patch('orders', o.id, { status: 'open', createdAt: T() }); }
    notify('ent', id, '核验通过', os.length ? `你的企业已通过核验，${os.length} 张订单已上线并推送给中介。` : '你的企业已通过核验，现在可以直接发布订单。');
    toast(os.length ? `已通过，${os.length} 张订单上线` : '已通过');
    os.forEach(o => broadcastNewOrder(Object.assign({}, o, { status: 'open' })));
  },
  entReject: async id => {
    const e = D.ents[id]; if (!e) return; const why = F('rr', '证件不清晰');
    await patch('ents', id, { verify: 'rejected', verifyNote: why });
    for (const o of vals('orders').filter(o => o.entId === id && o.status === 'review')) await patch('orders', o.id, { status: 'rejected' });
    notify('ent', id, '核验未通过', `原因：${why}。请重新提交材料。`);
    closeSheet(); toast('已驳回');
  },
  agentApprove: async id => { await patch('agents', id, { cert: 'verified', certNote: null, certAt: T() }); notify('agent', id, '认证通过', '你的中介许可证已通过认证，现在可以接单了。'); toast('已通过认证'); },
  agentReject: async id => { const why = F('rr', '许可证不清晰'); await patch('agents', id, { cert: 'rejected', certNote: why }); notify('agent', id, '认证未通过', `原因：${why}。请重新提交。`); closeSheet(); toast('已驳回'); },
  opsTakedown: async id => {
    const o = D.orders[id]; if (!o) return;
    await patch('orders', id, { status: 'closed' });
    for (const c of liveClaims(id)) { notify('agent', c.agentId, '订单被平台下架', `「${o.title}」（${o.entName}）已被平台下架。`); if (cstat(c.id).arr === 0) await patch('claims', c.id, { status: 'cancelled' }); }
    toast('已下架');
  },
  resolveGo: async id => {
    const t = D.tickets[id]; if (!t) return; const res = F('res').trim() || '已记录';
    await patch('tickets', id, { status: 'resolved', resolution: res, resolvedAt: T() });
    if (F('takedown') && t.orderId) ACT.opsTakedown(t.orderId);
    if (F('fault') && t.orderId) {
      const o = D.orders[t.orderId], e = o && D.ents[o.entId];
      if (e) { const h = Object.assign({}, e.hist || {}); h.fault = (h.fault || 0) + 1; await patch('ents', e.id, { hist: h }); notify('ent', e.id, '平台核实：扣守信分', `「${o.title}」${t.reason === '不接待' ? '人到了企业不接待、不收' : '企业说人没来、不认账'}，平台核实属实，守信分扣 5 分（累计 ${h.fault} 次）。多次属实会限制发单。`, null, false, { oid: o.id }); }
    }
    if (F('banTarget') && t.targetId && !((D[t.targetRole === 'ent' ? 'ents' : 'agents'][t.targetId]) || {}).banned) ACT.opsBan(t.targetRole + '|' + t.targetId);
    notify(t.fromRole, t.fromId, t.type === 'appeal' ? '申诉已处理' : '举报已处理', res);
    closeSheet(); toast('已归档，已通知提交人');
  },
  clock: async a => {
    const cur = (D.meta.clock && D.meta.clock.offsetH) || 0;
    await put('meta', 'clock', { offsetH: a === 'r' ? 0 : cur + (+a) });
    sweepSoon(); toast(a === 'r' ? '已回到现在' : `已快进 ${+a >= 24 ? (+a / 24) + ' 天' : a + ' 小时'}`);
  }
});
/* ================= 第四版新增 ================= */

/* ---------- 关注 / 收藏 / 屏蔽 ----------
   follows 文档：k = fa 中介关注企业 · ce 企业收藏中介 · ba 中介屏蔽企业 · be 企业屏蔽中介 */
const fid = (k, from, to) => k + '_' + from + '_' + to;
const hasF = (k, from, to) => !!(D.follows || {})[fid(k, from, to)];
const isFollow = (aid, eid) => hasF('fa', aid, eid);
const isFav = aid => !!E() && hasF('ce', E().id, aid);
const myFavs = eid => vals('follows').filter(f => f.k === 'ce' && f.from === eid && D.agents[f.to] && !hasF('be', eid, f.to)).map(f => f.to);
const blocksEnt = (aid, eid) => hasF('ba', aid, eid);
const gBlocked = (oid, aid) => { const o = D.orders[oid]; return !!o && hasF('be', o.entId, aid); };
/* 企业选了“先发给收藏的中介”时，15 分钟内别家看不到、也接不了 */
const prio = (o, aid) => !o.priorityUntil || T() >= o.priorityUntil || (o.priorityAgents || []).includes(aid) || liveClaims(o.id).some(c => c.agentId === aid);
const visibleOrder = (o, a) => o.status === 'open' && !isExpired(o) && !blocksEnt(a.id, o.entId) && ordSeen(o, a);
const coopN = (aid, eid) => vals('claims').filter(c => c.agentId === aid && c.entId === eid && c.status !== 'withdrawn' && c.status !== 'cancelled').length;
const subMatch = (a, o) => { const s = a.subs || {}; if (!s.kw && !s.area) return false; return (!s.kw || String(o.title).includes(s.kw)) && (!s.area || String(o.area).includes(s.area)); };

SHEETS.follows = () => {
  const a = A(); if (!a) return '';
  const fs = vals('follows').filter(f => f.k === 'fa' && f.from === a.id && D.ents[f.to]), bs = vals('follows').filter(f => f.k === 'ba' && f.from === a.id && D.ents[f.to]);
  const mode = a.notifyMode === 'follow' ? 'follow' : 'all';
  return `<h2>我关注的企业</h2><div class="hint">在“单子”里点企业名前的星标就能关注。关注的企业发新单，会特别提醒你，“单子”里也能只看它们。${a.vip ? '' : '免费最多关注 3 家。'}</div>
  <div class="fld"><label>新订单微信提醒</label><div class="opts"><button type="button" class="op ${mode === 'all' ? 'on' : ''}" data-a="notifyMode" data-arg="all">所有新单</button><button type="button" class="op ${mode === 'follow' ? 'on' : ''}" data-a="notifyMode" data-arg="follow">只提醒关注的</button></div></div>
  ${fs.length ? `<div class="grp">${fs.map(f => `<div class="li"><span class="t"><b>${esc(D.ents[f.to].name)}</b><span>${coopN(a.id, f.to) ? '合作过 ' + coopN(a.id, f.to) + ' 次' : '还没合作过'}</span></span><button class="btn sec sm" data-a="follow" data-arg="${esc(f.to)}">取消关注</button><button class="btn bad sm" data-a="blockEnt" data-arg="${esc(f.to)}">屏蔽</button></div>`).join('')}</div>` : empty('还没有关注的企业', '在“单子”里点企业名前的星标')}
  ${bs.length ? `${sech('已屏蔽', bs.length + ' 家')}<div class="grp">${bs.map(f => `<div class="li"><span class="t"><b>${esc(D.ents[f.to].name)}</b><span>它的订单不会出现在你的“单子”里</span></span><button class="btn sec sm" data-a="blockEnt" data-arg="${esc(f.to)}">恢复</button></div>`).join('')}</div>` : ''}`;
};
SHEETS.favs = () => {
  const e = E(); if (!e) return '';
  const fs = vals('follows').filter(f => f.k === 'ce' && f.from === e.id && D.agents[f.to]), bs = vals('follows').filter(f => f.k === 'be' && f.from === e.id && D.agents[f.to]);
  return `<h2>我收藏的中介</h2><div class="hint">在订单里的“接单的中介”点星标就能收藏。发新单时可以选“先发给我收藏的中介”，15 分钟后再对所有中介开放。</div>
  ${fs.length ? `<div class="grp">${fs.map(f => `<div class="li"><span class="t"><b>${esc(D.agents[f.to].name)}</b><span>${D.agents[f.to].cert === 'verified' ? '已认证' : '未认证'}</span></span><button class="btn sec sm" data-a="fav" data-arg="${esc(f.to)}">取消收藏</button><button class="btn bad sm" data-a="blockAgent" data-arg="${esc(f.to)}">屏蔽</button></div>`).join('')}</div>` : empty('还没有收藏的中介', '合作顺利的中介，点星标收藏')}
  ${bs.length ? `${sech('已屏蔽', bs.length + ' 家')}<div class="grp">${bs.map(f => `<div class="li"><span class="t"><b>${esc(D.agents[f.to].name)}</b><span>他不能再看到、接你的订单</span></span><button class="btn sec sm" data-a="blockAgent" data-arg="${esc(f.to)}">恢复</button></div>`).join('')}</div>` : ''}`;
};
SHEETS.roles = () => `<h2>切换身份（测试用）</h2><div class="hint">正式版里每个人登录后只有一个身份，不会有这个入口。这里只是方便你一个人试。</div>${ROLES.map(r => btn(ROLE_META[r][0], 'role', r, 'sec block')).join('')}`;

/* ---------- 订单群里“要回复的通知” ---------- */
const repId = (mid, aid) => mid + '_' + aid;
function askState(m, aid) {
  const c = m.card || {}, r = (D.replies || {})[repId(m.id, aid)]; if (r) return r.choice;
  if (c.mode === 'money') {
    const rs = (c.reqs || []).map(id => D.priceReqs[id]).filter(x => x && x.agentId === aid);
    if (rs.length && rs.every(x => x.status !== 'pending')) return rs.some(x => x.status === 'rejected') ? 'no' : 'yes';
  }
  const cl = vals('claims').filter(x => x.orderId === m.oid && x.agentId === aid);
  if (cl.length && cl.every(x => x.status === 'withdrawn' || x.status === 'cancelled')) return 'quit';
  return null;
}
const asksOf = oid => pubMsgs(oid).filter(m => m.kind === 'card' && !m.recalled && (m.card || {}).t === 'gask');
const pendingAsks = (oid, aid) => orderLive(D.orders[oid]) ? asksOf(oid).filter(m => (m.card.to || []).includes(aid) && !askState(m, aid)).length : 0;
function askTally(m) { const r = { yes: [], no: [], quit: [], wait: [] }; ((m.card || {}).to || []).forEach(aid => { if (D.agents[aid]) r[askState(m, aid) || 'wait'].push(aid); }); return r; }
const askOpts = c => c.opts || ['同意', '不同意'];
function gaskHTML(m) {
  const c = m.card || {}, ops = askOpts(c);
  const rows = (c.rows || []).map(r => `<div class="cr"><span class="k">${esc(r.k)}</span><span class="v">${r.from != null ? `<s>${esc(r.from)}</s> → ` : ''}<b>${esc(r.to)}</b></span></div>`).join('');
  let foot = '';
  if (sess.role === 'agent' && A()) {
    const me = A().id, st = askState(m, me), live = orderLive(D.orders[m.oid]);
    if ((c.to || []).includes(me)) {
      if (st) {
        const t = st === 'yes' ? (c.mode === 'money' ? '你已同意，按新条件。' : '你已选：' + ops[0] + ' ✅') : st === 'no' ? (c.mode === 'money' ? '你不同意，仍按原条件。' : '你已选：' + ops[1]) : '你已不接这单了。';
        foot = `<div class="hint" style="margin-top:8px">${t}</div>`;
      } else if (!live) foot = '<div class="hint" style="margin-top:8px">订单已结束。</div>';
      else foot = `<div class="btns"><button class="btn sec sm" data-a="gAns" data-arg="${esc(m.id)}|no">${esc(ops[1])}</button><button class="btn sm" data-a="gAns" data-arg="${esc(m.id)}|yes">${esc(ops[0])} ✅</button></div>${c.quit ? `<button class="lnk" style="color:var(--bad-ink)" data-a="gAns" data-arg="${esc(m.id)}|quit">不接这单了</button>` : ''}<div class="hint" style="margin-top:6px">只有企业能看到你的回复，别家中介看不到。</div>`;
    }
  } else if (sess.role === 'ent') {
    const t = askTally(m);
    foot = `<div class="tally">${chip('✅ ' + ops[0] + ' ' + t.yes.length, t.yes.length ? 'g' : '')}${chip(ops[1] + ' ' + t.no.length, t.no.length ? 'w' : '')}${c.quit ? chip('不接了 ' + t.quit.length, t.quit.length ? 'b' : '') : ''}${chip('还没回 ' + t.wait.length, t.wait.length ? 'i' : '')}</div><button class="lnk" data-a="openAskWho" data-arg="${esc(m.id)}">看谁回复了 ›</button>`;
  }
  return `<div class="mc ask"><div class="mh">${ic('alert', 16)}<b>${esc(c.title)}</b>${chip('要回复', 'w')}</div>${rows}${c.body ? `<div style="margin-top:6px;white-space:pre-wrap;overflow-wrap:anywhere">${esc(c.body)}</div>` : ''}${c.note ? `<div class="hint" style="margin-top:8px">${esc(c.note)}</div>` : ''}${foot}</div>`;
}
SHEETS.askWho = s => {
  const m = D.msgs[s.id]; if (!m) return '<h2>找不到这条通知</h2>';
  const c = m.card || {}, t = askTally(m), ops = askOpts(c);
  const row = (aid, lab, k) => `<div class="wk">${avatar(D.agents[aid].name)}<div class="t"><b>${esc(D.agents[aid].name)}</b></div>${chip(lab, k)}</div>`;
  return `<h2>谁回复了</h2><div class="hint">${esc(c.title)}。每家中介只看得到自己的回复，看不到别家的。</div>
  <div class="grp">${t.yes.map(a => row(a, ops[0], 'g')).join('')}${t.no.map(a => row(a, ops[1], 'w')).join('')}${t.quit.map(a => row(a, '不接了', 'b')).join('')}${t.wait.map(a => row(a, '还没回', '')).join('')}</div>
  ${t.wait.length && orderLive(D.orders[m.oid]) ? btn('催一下（' + t.wait.length + ' 家还没回）', 'askNudge', m.id, 'block') : ''}`;
};
SHEETS.gaskNew = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const ty = F('gtype', 'need'), n = new Set(liveClaims(o.id).map(c => c.agentId)).size;
  return `<h2>发一条要回复的通知</h2><div class="hint">发到订单群，已接单的 ${n} 家中介会各自点按钮回复。他们互相看不到，只有你能看到谁回了什么。</div>
  <div class="fld"><label>这条通知是</label>${opts('gtype', [['need', '急需人'], ['time', '改到岗时间'], ['custom', '其他问题']], 'need')}</div>
  ${ty === 'time' ? whenPick('g') : ''}
  ${fld(ty === 'time' ? '补充说明（选填）' : '想说什么', 'gtext', { area: 1, rows: 3, ph: ty === 'need' ? '例如：明天急需 5 个人，能报吗？' : ty === 'time' ? '例如：厂里临时调整了班次' : '例如：这周六能加班吗？' })}
  <div class="hint">${ty === 'need' ? '中介会看到“我来报人 / 这次不行”，点“我来报人”会直接弹出人选。' : ty === 'time' ? '到岗时间会立刻改成新的，中介点“同意”或“不同意”，也可以选“不接这单了”。' : '中介会看到“可以 / 不行”。'}</div>
  ${btn('发到订单群', 'gaskGo', o.id, 'block')}`;
};

/* ---------- 私聊 / 群里的“＋”菜单：名片、订单卡、图片 ---------- */
SHEETS.plus = s => {
  const o = D.orders[s.id]; if (!o) return '';
  const isE = sess.role === 'ent', items = [];
  if (!s.aid && isE) items.push(['alert', '要回复的通知', '改时间、急需人、问大家一句，每家中介各自回复', 'openGask', s.id]);
  if (s.aid && !isE) items.push(['users', '人选名片', '从“我的人选”里选，发出就等于报给企业', 'openSendCards', s.id]);
  if (s.aid && isE) items.push(['briefcase', '订单卡', '把一张订单发给这一家中介，别家看不到', 'openSendOrder', s.id + '|' + s.aid]);
  items.push(['image', '图片', '发一张照片，会自动压缩', 'pickImg', '']);
  return `<h2>发送</h2><div class="grp">${items.map(([i, t, sub, a, arg]) => `<button class="li" data-a="${a}" data-arg="${esc(arg)}"><span class="ci2">${ic(i, 22)}</span><span class="t"><b>${t}</b><span>${sub}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>`;
};
/* 这个人在这张订单（这次接单）里的报名记录 */
const sigOfPerson = (c, p) => sigsOf(c.id).find(g => g.phone === p.phone && LIVE.includes(g.status));
SHEETS.sendCards = s => {
  const a = A(), o = D.orders[s.id]; if (!a || !o) return '';
  const c = myClaims(a).find(x => x.orderId === s.id && x.status === 'active');
  if (!c) return `<h2>发人选名片</h2>${alertBox('先接单，才能把人选发给企业。发名片就等于“报给企业”。', '', 'lock')}`;
  const left = Math.max(0, c.qty - countFilled(c.id));
  /* 在这家企业别的订单里已经报过的人，这张单就不再列了 */
  const elsewhere = p => !sigOfPerson(c, p) && vals('signups').some(g => g.agentId === a.id && g.entId === c.entId && g.phone === p.phone && LIVE.includes(g.status));
  const list = myPeople(a).filter(p => !elsewhere(p));
  const sel = list.filter(p => F('cd_' + p.id, false) && p.name && String(p.name).trim());
  const need = sel.filter(p => !sigOfPerson(c, p)).length;
  const row = p => {
    const nm = p.name && String(p.name).trim(), g = sigOfPerson(c, p), on = F('cd_' + p.id, false);
    const st = !g ? '' : g.status === 'signup' ? '已报名，还没报给企业' : g.status === 'recommended' ? '已报给企业 · 可再发一次名片' : '已到岗';
    if (!nm) return `<button class="li lk" data-a="openPplOne" data-arg="${esc(p.id)}"><span class="t"><b>${esc(pname(p))}</b><span>${esc(p.phone)} · 先补名字 ›</span></span></button>`;
    if (g && g.status === 'arrived') return `<div class="li"><span class="t"><b>${esc(pname(p))}</b><span>${esc(p.phone)} · 已到岗</span></span>${chip('已到岗', 'g')}</div>`;
    if (g && g.spare) return `<div class="li"><span class="t"><b>${esc(pname(p))}</b><span>${esc(p.phone)} · 超报，有空位自动顶上</span></span>${chip('超报', 'w')}</div>`;
    return `<button class="li" data-a="togf" data-arg="cd_${esc(p.id)}|0"><span class="t"><b>${esc(pname(p))}</b><span>${esc(p.phone)}${st ? ' · ' + st : p.want ? ' · 想做：' + esc(p.want) : ''}</span></span>${on ? chip('已选', 'g') : chip('选')}</button>`;
  };
  return `<h2>发人选名片</h2><div class="hint">发出名片，就是把这个人报给企业，时间会留痕；已经报过的人也可以再发一次名片。新报的人还能报 ${left} 个。没名字的人要先补上名字。</div>
  ${list.length ? `<div class="grp">${list.map(row).join('')}</div>` : empty('没有可以发的人选', '先到“人选”里录入')}
  ${btn(sel.length ? '发出 ' + sel.length + ' 张名片' : '先勾选要发的人', 'sendCardsGo', s.id, 'block', !sel.length || need > left ? 'disabled' : '')}${need > left ? `<div class="hint" style="margin-top:6px">新报的人超过了剩余名额（${left}），少选几个。</div>` : ''}`;
};
SHEETS.sendOrder = s => {
  const e = E(); if (!e) return '';
  const L = vals('orders').filter(o => o.entId === e.id && o.status === 'open').sort(byNew);
  return `<h2>发订单卡</h2><div class="hint">选一张订单，发给 ${esc((D.agents[s.aid] || {}).name || '这家中介')}。这条消息只有他看得到。</div>
  ${L.length ? `<div class="grp">${L.map(o => `<button class="li" data-a="sendOrderGo" data-arg="${esc(o.id)}"><span class="t"><b>${esc(o.title)}</b><span>${esc(o.area)} · 还缺 ${orderLeft(o)} 人 · ${esc(payTxt(o.pay))}</span></span>${ic('chevR', 18)}</button>`).join('')}</div>` : empty('没有招聘中的订单')}`;
};
SHEETS.img = s => { const m = D.msgs[s.id]; return m && okImg(m.img) ? `<img src="${m.img}" alt="图片" style="display:block;max-width:100%;max-height:70vh;margin:0 auto;border-radius:6px">` : ''; };

const okImg = u => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(String(u || ''));
function bodyHTML(m) {
  const im = okImg(m.img) ? `<div class="bub" style="padding:4px"><img class="pic" src="${m.img}" alt="图片" data-a="openImg" data-arg="${esc(m.id)}"></div>` : '';
  return im + (m.text ? `<div class="bub">${esc(m.text)}</div>` : im ? '' : '<div class="bub"><span class="hint">图片无法显示</span></div>');
}
function personCardHTML(m) {
  const c = m.card || {}, isE = sess.role === 'ent';
  const rows = (c.snap || []).map(p => {
    const g = D.signups[p.sid], st = g ? (SIG_CHIP[g.status] || [g.status, '']) : ['', ''];
    const acts = isE && g && g.status === 'recommended' ? `<div class="btns">${btn('不合适', 'arrive', g.id + '|declined', 'sec sm')}${btn('问一下', 'askAbout', p.name, 'sec sm')}${g.accepted ? '' : btn('收下', 'cardAccept', g.id, 'sm')}</div>` : '';
    return `<div class="pcd">${avatar(p.name)}<div class="sp"><b>${esc(p.name)}</b> ${g ? chip(st[0], st[1]) : ''}${g && g.accepted ? chip('企业已收下', 'g') : ''}${p.want ? `<div class="meta">想做：${esc(p.want)}</div>` : ''}</div></div>${acts}`;
  }).join('<div style="height:8px"></div>');
  return `<div class="mc"><div class="mh">${ic('users', 16)}<b>${esc(c.title)}</b></div>${rows}<div class="hint" style="margin-top:8px">${isE ? '发名片就是中介把人报给你，到岗后请在订单里确认。' : '已报给企业，时间已留痕。'}</div></div>`;
}
function orderCardHTML(m) {
  const c = m.card || {}, o = D.orders[c.oid2]; if (!o) return `<div class="mc"><div class="mh">${ic('briefcase', 16)}<b>${esc(c.title || '订单卡')}</b></div><div class="hint">这张订单已不在了。</div></div>`;
  const me = A() ? A().id : null, mine = me && liveClaims(o.id).find(x => x.agentId === me && x.status === 'active');
  const left = orderLeft(o), got = Math.max(0, o.qty - left), pct = Math.min(100, Math.round(100 * got / Math.max(1, o.qty)));
  const tags = (o.tags || []).slice(0, 5).map(t => `<span class="tg">${esc(t)}</span>`).join('');
  const acts = sess.role === 'agent' && o.status === 'open' ? `<div class="btns">${btn(ic('msg', 16) + '问一下', 'openDm', o.id, 'sec sm')}${mine ? btn('看我接的单', 'goClaim', mine.id, 'sm') : left > 0 ? btn('看看并接单', 'openOrder', o.id, 'sm') : btn('已接完', 'noop', null, 'sm', 'disabled')}</div>` : '';
  const foot = sess.role === 'agent' && o.status === 'open' ? '' : `<div class="ofoot"><span>${o.status === 'open' ? '点开看订单详情' : '这张订单已下架'}</span>${ic('chevR', 14)}</div>`;
  return `<div class="ocd" data-a="cardOpen" data-arg="${esc(o.id)}" role="button" tabindex="0" aria-label="打开订单：${esc(o.title)}">
    <div class="oh"><span class="oi2">${ic(orderIcon(o.title), 20)}</span><div class="ot2"><b>${esc(o.title)}</b><span>${esc(o.entName)}</span></div>${o.status !== 'open' ? chip('已下架', 'b') : o.urgent ? chip('加急', 'w') : chip('招聘中', 'g')}</div>
    ${moneyBlock(o, sess.role === 'agent' ? 'agent' : 'ent')}
    <div class="ometa"><span>${ic('pin', 14)}${esc(o.area)}</span><span>${ic('users', 14)}招 ${o.qty} 人</span>${o.when ? `<span>${ic('clock', 14)}${esc(o.when)}</span>` : ''}</div>
    ${locLine(o)}<div class="obar"><i style="width:${pct}%"></i></div><div class="osub"><span>已接 ${got} 人</span><span>${left > 0 ? '还缺 <b>' + left + '</b> 人' : '已招满'}</span></div>
    ${tags ? `<div class="otags">${tags}</div>` : ''}${reqLine(o)}${acts}${foot}</div>`;
}

/* ---------- 联系求职者：默认请中介联系；中介可开放号码（留痕） ---------- */
const phoneShown = g => !!g.phoneOpen && (g.status === 'recommended' || g.status === 'signup');
const contactChip = g => sess.role !== 'agent' ? '' : (g.contactAt && !g.phoneOpen && (g.status === 'recommended' || g.status === 'arrived')) ? ' ' + chip('企业想联系', 'w') : (g.phoneOpen && g.status === 'recommended') ? ' ' + chip('号码已开放' + (g.phoneViews ? ' · 被看 ' + g.phoneViews + ' 次' : ''), 'i') : '';
const contactAct = g => g.phoneOpen && g.status === 'recommended' ? `<button class="btn sec sm" data-a="phoneOff" data-arg="${esc(g.id)}">收回号码</button>` : g.contactAt && g.status === 'recommended' ? `<button class="btn sm" data-a="openPhone" data-arg="${esc(g.id)}">开放号码</button>` : '';
SHEETS.contactW = s => {
  const g = D.signups[s.id]; if (!g) return '';
  const ag = D.agents[g.agentId] || {};
  if (phoneShown(g)) return `<h2>${esc(g.name)}</h2><div class="grp">${li('手机号', telLink(g.phone, { big: 1, log: g.id }))}${li('中介', esc(ag.name))}</div><a class="btn block" href="tel:${esc(g.phone)}" data-a="callLog" data-arg="${esc(g.id)}">${ic('phone', 18)}拨打电话</a><div class="hint">中介已开放这个号码，只限这张订单。你每次查看、拨打都会留记录，到岗确认后自动隐藏。${g.phoneCalls ? '已拨打 ' + g.phoneCalls + ' 次。' : ''}手机上点号码或上面的按钮就能直接拨打。正式版会换成隐私号码，企业打的是中转号，看不到真实号码。</div>`;
  const asked = g.contactAt ? `<div class="alert i">${ic('clock', 18)}<div>已提醒 ${esc(ag.name)}（${ago(g.contactAt)}）。中介回复或开放号码后，这里会更新。</div></div>` : '';
  return `<h2>联系 ${esc(g.name)}</h2><div class="grp">${li('手机号', esc(maskPhone(g.phone)))}${li('中介', esc(ag.name))}</div><div class="hint">求职者是中介带来的，号码由中介保管。点下面的按钮，中介会收到提醒，马上联系求职者，或者把号码开放给你。</div>${asked}${btn(g.contactAt ? '再提醒一次' : '请中介联系我', 'contactReq', g.id, 'block')}`;
};
SHEETS.phoneOpen = s => {
  const g = D.signups[s.id]; if (!g) return '';
  return `<h2>把号码开放给企业？</h2><div class="alert i">${ic('info', 18)}<div>开放后，${esc(g.entId && (D.ents[g.entId] || {}).name || '企业')} 能在这张订单里看到 ${esc(g.name)} 的完整号码。号码只对这一单显示，到岗确认后自动隐藏，企业每次查看都会留记录，你随时可以收回。</div></div><div class="btns">${btn('再想想', 'closeSheet', null, 'sec')}${btn('开放号码', 'phoneGo', g.id)}</div>`;
};

/* ---------- 报给企业前必须有名字 ---------- */
const isUnnamed = g => !g.name || /^尾号\d{4}$/.test(g.name);
/* 报给企业 = 在这家中介和企业的私聊里自动发一张“人选名片”，企业在私聊里直接 收下 / 不合适 */
async function postPersonCard(oid, aid, gs) {
  const snap = gs.map(g => ({ sid: g.id, name: String(g.name).trim(), want: ((D.people || {})[pplId(g.agentId, g.phone)] || {}).want || '' }));
  if (!snap.length) return;
  await postMsg(oid, '', { t: 'person', title: '人选名片 · ' + snap.length + ' 人', snap }, aid, true);
}
async function recOne(g) {
  const o = D.orders[g.orderId]; if (!o || o.status !== 'open') { toast('订单已下架'); return false; }
  await patch('signups', g.id, { status: 'recommended', recAt: T() });
  notify('ent', g.entId, '新报来的人待确认', `${A().name} 报了 ${g.name}（${o.title}），到岗后请在订单里确认。`, null, false, { oid: o.id, chat: 'dm', aid: A().id });
  await postPersonCard(g.orderId, A().id, [g]);
  if (g.remind) notify('worker', g.phone, '中介已把你报给企业', `${A().name} 已把你报给 ${o.entName}（${o.title}），请留意到岗通知。`);
  return true;
}
async function recMany(cid, list) {
  const a = A();
  for (const g of list) { const o = D.orders[g.orderId]; await patch('signups', g.id, { status: 'recommended', recAt: T() }); if (g.remind) notify('worker', g.phone, '中介已把你报给企业', `${a.name} 已把你报给 ${o.entName}（${o.title}）。`); }
  if (list.length) { const o = D.orders[list[0].orderId]; notify('ent', list[0].entId, '新报来的人待确认', `${a.name} 报了 ${list.length} 位求职者（${o.title}），到岗后请在订单里确认。`, null, false, { oid: o.id, chat: 'dm', aid: a.id }); await postPersonCard(o.id, a.id, list); }
}
SHEETS.needName = s => {
  const gs = String(s.ids).split('|').map(id => D.signups[id]).filter(Boolean);
  return `<h2>先补上名字</h2><div class="hint">企业要按名字安排入职，没有名字没法报给企业。名字和号码是求职者的个人信息，只用于这次报名。</div>
  ${gs.map(g => fld(maskPhone(g.phone) + ' 的名字', 'nm_' + g.id, { ph: '求职者真实姓名' })).join('')}
  ${btn('保存并报给企业', 'needNameGo', null, 'block')}`;
};

/* ---------- VIP：卖“少被坑、省时间、多接单”，不卖装饰 ---------- */
const KW = ['保安', '安保', '仓库', '分拣', '叉车', '保洁', '服务员', '后厨', '洗碗', '司机', '搬运', '缝纫', '质检', '包装', '组装', '普工', '操作工', '快递', '厨师', '配菜'];
const matchP = (p, o) => !!p.want && KW.some(k => String(p.want).includes(k) && String(o.title).includes(k));
SHEETS.vip = s => {
  const a = A(); if (!a) return '';
  return `<div class="card" style="background:var(--dark);color:#fff"><div class="rowx"><span class="chip v">VIP</span><b style="font-size:20px">少被坑，省时间，多接单</b></div><div style="margin-top:6px;font-size:14px;opacity:.8">发单、接单、报人、对账这条主流程永远免费。VIP 是帮你判断得更准、办得更快的工具。${s.why ? '<br>' + esc(s.why) : ''}</div></div>
  <div class="grp">${li('企业信用档案', a.vip ? '已解锁：平均几天对账、逾期、对账异议' : '免费看守信率；VIP 另看付款快慢、逾期、对账异议')}${li('人选自动匹配', a.vip ? '已解锁：接单时标出适合这单的人选' : '新单来了，从“我的人选”里标出合适的人')}${li('新单订阅提醒', a.vip ? '已解锁：按岗位、地区订阅' : '设置岗位和地区，符合的新单第一时间微信提醒')}${li('关注企业', a.vip ? '不限数量' : '免费最多 3 家')}${li('同时接单', a.vip ? '20 单' : '5 单')}${li('团队账号', '计划中：几个招聘员共用人选库')}${li('对账单导出', '计划中')}</div>
  ${a.vip ? `<div class="card stack"><b>新单订阅</b><div class="hint">只填一项也行，留空表示不限。有符合的新单，会用“符合你订阅的新单”提醒你。</div>${fld('岗位（选填）', 'sub_kw', { def: (a.subs || {}).kw || '', ph: '例如：保安' })}${fld('地区（选填）', 'sub_area', { def: (a.subs || {}).area || '', ph: '例如：东莞' })}${btn('保存订阅', 'subGo', null, 'sec block')}</div>` : ''}
  <div class="hint">测试站里 VIP 免费开通，只用来体验升级路径；不涉及真实付款。价格、哪些功能值得付费，要靠真实中介来验证。</div>
  ${a.vip ? btn('取消 VIP（测试用）', 'vipGo', '0', 'sec block') : btn('免费开通 VIP（测试）', 'vipGo', '1', 'gold block')}`;
};
SHEETS.entCredit = s => {
  const e = D.ents[s.id], a = A(); if (!e || !a) return '<h2>找不到这家企业</h2>';
  const st = entStats(e), cr = e.credit || {}, live = vals('statements').filter(x => x.entId === e.id);
  const stm = (cr.stmts || 0) + live.length, dis = (cr.disputes || 0) + live.filter(x => x.lastDispute || x.status === 'dispute').length;
  const lock = (k, v) => a.vip ? li(k, v) : `<button class="li lk" data-a="openVip"><span class="k">${k}</span><span class="v">${ic('lock', 14)} VIP</span></button>`;
  return `<h2>${esc(e.name)}</h2><div class="hint">接单前先看看这家企业过去怎么对待中介。</div>
  <div class="grp">${li('身份', VERIFY_CHIP(e))}${li('守信率', st.honor + '%')}${li('撤单', st.cancel + ' 次')}${li('改价', st.reprice + ' 次')}${li('被核实的爽约 / 不认账', st.fault + ' 次')}${li('和你合作过', coopN(a.id, e.id) + ' 次')}</div>
  ${sech('付款与对账', a.vip ? '' : 'VIP 可看')}<div class="grp">${lock('平均几天确认对账', cr.payDays != null ? cr.payDays + ' 天' : '暂无数据')}${lock('返费逾期次数', (cr.late || 0) + ' 次')}${lock('对账异议比例', stm ? Math.round(dis / stm * 100) + '%（共 ' + stm + ' 张对账单）' : '暂无数据')}</div>
  ${a.vip ? '<div class="hint">数据来自平台上这家企业的历史对账记录。样本少的时候，只作参考。</div>' : btn('看看 VIP', 'openVip', null, 'dark block')}`;
};

/* ---------- 图片：压缩后随消息存下 ---------- */
function shrinkImg(file, max) {
  return new Promise(res => {
    const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, (max || 640) / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h);
        let q = .62, u = cv.toDataURL('image/jpeg', q); while (u.length > 150000 && q > .3) { q -= .1; u = cv.toDataURL('image/jpeg', q); }
        res(u.length <= 200000 ? u : null);
      };
      im.onerror = () => res(null); im.src = fr.result;
    };
    fr.onerror = () => res(null); fr.readAsDataURL(file);
  });
}
(function () {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.id = 'imgpick'; i.hidden = true; document.body.appendChild(i);
  i.addEventListener('change', async () => {
    const f = i.files && i.files[0]; i.value = ''; const ctx = chatCtx(); if (!f || !ctx) return;
    if (!(ctx.aid ? canPostDm(ctx.oid, ctx.aid) : canPostPub(ctx.oid))) return toast('现在不能发言');
    const u = await shrinkImg(f); if (!u) return toast('这张图片打不开或太大，换一张试试');
    ui.forceBottom = true; await postMsg(ctx.oid, '', null, ctx.aid, false, u);
  });
})();

/* ---------- 动作 ---------- */
Object.assign(ACT, {
  togProd: () => { ui.prod = !ui.prod; render(); },
  openRoles: () => openSheet('roles'),
  openFollows: () => openSheet('follows'),
  openFavs: () => openSheet('favs'),
  openCredit: id => openSheet('entCredit', { id }),
  follow: async eid => {
    const a = A(); if (!a) return; const id = fid('fa', a.id, eid);
    if (D.follows[id]) { await del('follows', id); return toast('已取消关注'); }
    if (!a.vip && vals('follows').filter(f => f.k === 'fa' && f.from === a.id).length >= 3) return openSheet('vip', { why: '免费最多关注 3 家企业。' });
    await put('follows', id, { k: 'fa', from: a.id, to: eid, at: T() }); toast('已关注，它发新单会特别提醒你');
  },
  fav: async aid => {
    const e = E(); if (!e) return; const id = fid('ce', e.id, aid);
    if (D.follows[id]) { await del('follows', id); return toast('已取消收藏'); }
    await put('follows', id, { k: 'ce', from: e.id, to: aid, at: T() }); toast('已收藏，发新单时可以先发给他');
  },
  blockEnt: async eid => {
    const a = A(); if (!a) return; const id = fid('ba', a.id, eid);
    if (D.follows[id]) { await del('follows', id); return toast('已恢复'); }
    await put('follows', id, { k: 'ba', from: a.id, to: eid, at: T() }); await del('follows', fid('fa', a.id, eid)); toast('已屏蔽，它的订单不会再出现');
  },
  blockAgent: async aid => {
    const e = E(); if (!e) return; const id = fid('be', e.id, aid);
    if (D.follows[id]) { await del('follows', id); return toast('已恢复'); }
    if (vals('claims').some(c => c.entId === e.id && c.agentId === aid && (c.status === 'active' || c.status === 'closed'))) return toast('他还有在做的单，不能整体屏蔽；可以在订单里移出');
    await put('follows', id, { k: 'be', from: e.id, to: aid, at: T() }); await del('follows', fid('ce', e.id, aid)); toast('已屏蔽，他不能再看到、接你的订单');
  },
  notifyMode: async v => { const a = A(); if (a) await patch('agents', a.id, { notifyMode: v }); },
  subGo: async () => { const a = A(); if (!a) return; await patch('agents', a.id, { subs: { kw: F('sub_kw', (a.subs || {}).kw || '').trim(), area: F('sub_area', (a.subs || {}).area || '').trim() } }); toast('已保存订阅'); },

  /* 订单群：要回复的通知 */
  openGask: oid => openSheet('gaskNew', { id: oid }),
  openAskWho: id => openSheet('askWho', { id }),
  gaskGo: async oid => {
    const o = D.orders[oid]; if (!o || !canPostPub(oid)) return toast('现在不能发言');
    const ty = F('gtype', 'need'), text = F('gtext').trim(), wg = wpOut('g', wpSrc('g')), when = wpTouched('g') ? wg.text.trim() : '';
    if (bannedHit(text + ' ' + when)) return toast('含有收费、押金类字样，平台不允许');
    if (ty !== 'time' && !text) return toast('先写一句想说的话');
    if (ty === 'time' && !wg.slot) return toast('请选新的到岗日期');
    const to = [...new Set(liveClaims(oid).map(c => c.agentId))]; if (!to.length) return toast('还没有中介接单，没人可回复。先发一条群消息吧');
    const card = { t: 'gask', mode: ty, title: ty === 'need' ? '企业急需人，请回复' : ty === 'time' ? '企业改了到岗时间，请回复' : '企业有事要问，请回复', body: text, to, reqs: [], quit: ty === 'time', opts: ty === 'need' ? ['我来报人', '这次不行'] : ty === 'time' ? ['同意', '不同意'] : ['可以', '不行'], rows: [] };
    if (ty === 'time') { card.rows = [{ k: '到岗 / 面试', from: o.when || null, to: when }]; if (when !== (o.when || '')) await patch('orders', oid, { when, slot: wg.slot }); }
    await postMsg(oid, '', card, null, true);
    to.forEach(aid => notify('agent', aid, '要你回复：' + card.title, `${o.entName}「${o.title}」${text || when}。点开订单群回复。`, null, true, { oid, chat: 'pub' }));
    closeSheet(); toast(`已发到订单群，${to.length} 家中介会各自回复`);
  },
  askNudge: async id => {
    const m = D.msgs[id]; if (!m) return; const o = D.orders[m.oid], t = askTally(m);
    t.wait.forEach(aid => notify('agent', aid, '企业在催你回复', `${o.entName}「${o.title}」：${m.card.title}，点开订单群回复。`, null, true, { oid: m.oid, chat: 'pub' }));
    toast(`已提醒 ${t.wait.length} 家`);
  },
  gAns: async a => {
    const [mid, ch] = String(a).split('|'), m = D.msgs[mid], me = A(); if (!m || !me) return;
    const c = m.card || {}, o = D.orders[m.oid]; if (!(c.to || []).includes(me.id) || !o) return;
    if (!orderLive(o)) return toast('订单已结束');
    if (askState(m, me.id)) return toast('你已经回复过了');
    const cl = vals('claims').find(x => x.orderId === m.oid && x.agentId === me.id && (x.status === 'active' || x.status === 'closed'));
    if (ch === 'quit') { if (!cl) return; return openSheet('withdrawClaim', { id: cl.id }); }
    const yes = ch === 'yes', ops = askOpts(c);
    if (c.mode === 'money') for (const rid of c.reqs || []) { const r = D.priceReqs[rid]; if (r && r.agentId === me.id && r.status === 'pending') await ACT.priceAns(rid + '|' + (yes ? 1 : 0)); }
    await put('replies', repId(mid, me.id), { mid, oid: m.oid, aid: me.id, choice: yes ? 'yes' : 'no', at: T() });
    if (c.mode !== 'money') notify('ent', o.entId, `${me.name} 回复了：${ops[yes ? 0 : 1]}`, `「${o.title}」${c.title}：${me.name} 选了“${ops[yes ? 0 : 1]}”。`, null, false, { oid: m.oid, chat: 'pub' });
    if (c.mode === 'need' && yes) { if (cl && cl.status === 'active') return ACT.openPick(cl.id); return toast('已回复。报名期已过，请私聊企业说一声'); }
    toast(yes ? '已回复：' + ops[0] : '已回复：' + ops[1]);
  },

  /* 私聊：名片 / 订单卡 / 图片 */
  openPlus: () => { const ctx = chatCtx(); if (ctx) openSheet('plus', { id: ctx.oid, aid: ctx.aid }); },
  openSendCards: oid => openSheet('sendCards', { id: oid }),
  openSendOrder: a => { const [oid, aid] = String(a).split('|'); openSheet('sendOrder', { id: oid, aid }); },
  pickImg: () => { ui.sheet = null; render(); const el = document.getElementById('imgpick'); if (el) el.click(); },
  openImg: id => openSheet('img', { id }),
  sendCardsGo: async oid => {
    const a = A(), c = a && myClaims(a).find(x => x.orderId === oid && x.status === 'active'); if (!c) return;
    const sel = myPeople(a).filter(p => F('cd_' + p.id, false) && p.name && String(p.name).trim());
    if (!sel.length) return toast('先勾选要发的人');
    const snap = [], fresh = []; let err = '', dups = 0;
    for (const p of sel) {
      const nm = String(p.name).trim(), ex = sigOfPerson(c, p);
      if (ex && ex.spare) continue;
      if (ex) {
        if (ex.status === 'signup') { await patch('signups', ex.id, { status: 'recommended', recAt: T() }); fresh.push(ex); }
        snap.push({ sid: ex.id, name: nm, want: p.want || '' }); continue;
      }
      const r = await addSignup({ claimId: c.id, name: nm, phone: p.phone, from: 'agent' });
      if (r.err) { err = r.err; if (/报满/.test(err)) break; continue; }
      if (r.dup) { dups++; continue; }
      await patch('signups', r.id, { status: 'recommended', recAt: T() }); fresh.push({ id: r.id });
      snap.push({ sid: r.id, name: nm, want: p.want || '' });
    }
    if (!snap.length) return toast(dups ? '这些人 30 天内已被别家中介报给这家企业了，没有发出' : err || '没有发出去');
    const o = D.orders[oid];
    await postMsg(oid, '', { t: 'person', title: '人选名片 · ' + snap.length + ' 人', snap }, a.id, true);
    if (fresh.length) notify('ent', c.entId, '收到人选名片', `${a.name} 在私聊里发来 ${snap.length} 张人选名片（${o.title}），已算报给你，到岗后请在订单里确认。`, null, false, { oid, chat: 'dm', aid: a.id });
    else notify('ent', c.entId, '又收到人选名片', `${a.name} 在私聊里又发来 ${snap.length} 张人选名片（${o.title}）。`, null, false, { oid, chat: 'dm', aid: a.id });
    closeSheet(); ui.forceBottom = true; render(); toast(dups ? `已发出 ${snap.length} 张，${dups} 人因重复没发` : `已发出 ${snap.length} 张名片` + (fresh.length ? '，也算报给了企业' : ''));
  },
  sendOrderGo: async oid2 => {
    const sh = ui.sheet; if (!sh) return; const o2 = D.orders[oid2], oid = sh.id, aid = sh.aid;
    if (!o2) return toast('这张订单不在了');
    if (aid ? !canPostDm(oid, aid) : !canPostPub(oid)) return toast('现在不能发');
    await postMsg(oid, '', { t: 'order', title: '订单卡：' + o2.title, oid2 }, aid || undefined);
    closeSheet(); ui.forceBottom = true; render(); toast(aid ? '订单卡已发出' : '订单卡已发进群里');
  },
  cardAccept: async id => {
    const g = D.signups[id]; if (!g) return;
    await patch('signups', id, { accepted: true, acceptedAt: T() });
    notify('agent', g.agentId, '企业收下了你的人选', `${g.name}（${(D.orders[g.orderId] || {}).title || ''}）：企业已收下，等到岗确认。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    say(g.orderId, `企业收下了 ${g.name}`, null, g.agentId); toast('已收下');
  },
  askAbout: name => { ui.form.cmsg = '关于' + name + '：'; render(); const el = document.getElementById('f-cmsg'); if (el) el.focus(); },

  /* 联系求职者 */
  openContact: async id => {
    const g = D.signups[id]; if (!g) return;
    if (phoneShown(g)) await patch('signups', id, { phoneViews: (g.phoneViews || 0) + 1, phoneLastView: T() });
    openSheet('contactW', { id });
  },
  contactReq: async id => {
    const g = D.signups[id], e = E(); if (!g || !e) return;
    if (phoneShown(g)) return toast('中介已经开放号码了，点“联系”就能看到');
    if (g.contactAt && !g.contactAck && T() - g.contactAt < 30 * 60e3) return toast('刚提醒过中介了，请稍等一会儿');
    await patch('signups', id, { contactAt: T(), contactBy: e.id, contactAck: null });
    notify('agent', g.agentId, '企业想联系求职者', `${e.name} 想联系 ${g.name}（${(D.orders[g.orderId] || {}).title || ''}），请尽快联系求职者，或在私聊里点“开放号码”。`, null, true, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    await postMsg(g.orderId, '', { t: 'contact', sid: g.id, name: g.name }, g.agentId, true);
    closeSheet(); toast('已提醒中介，他会在私聊里收到“开放号码”按钮');
  },
  contactAck: async id => {
    const g = D.signups[id], a = A(); if (!g || !a) return;
    await patch('signups', id, { contactAck: T() });
    say(g.orderId, `${a.name} 说会马上联系 ${g.name}`, null, g.agentId);
    notify('ent', g.entId, '中介说会联系求职者', `${a.name} 会联系 ${g.name}（${(D.orders[g.orderId] || {}).title || ''}）。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    toast('已告诉企业你会联系');
  },
  callLog: async id => { const g = D.signups[id]; if (g && phoneShown(g) && sess.role === 'ent') await patch('signups', id, { phoneCalls: (g.phoneCalls || 0) + 1, phoneLastCall: T() }); },
  openPhone: id => openSheet('phoneOpen', { id }),
  phoneGo: async id => {
    const g = D.signups[id]; if (!g) return;
    await patch('signups', id, { phoneOpen: true, phoneOpenAt: T() });
    notify('ent', g.entId, '中介开放了号码', `${(D.agents[g.agentId] || {}).name} 把 ${g.name} 的号码开放给你，在订单里点“联系”查看。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    closeSheet(); toast('已开放，企业每次查看都会留记录');
  },
  phoneOff: async id => { await patch('signups', id, { phoneOpen: false }); toast('已收回号码'); },
  needNameGo: async () => {
    const sh = ui.sheet; if (!sh) return; const ids = String(sh.ids).split('|'), a = A();
    const names = ids.map(id => [id, F('nm_' + id).trim()]); if (names.some(x => !x[1])) return toast('每个人都要填名字');
    for (const [id, nm] of names) { const g = D.signups[id]; if (!g) continue; await patch('signups', id, { name: nm }); await upsertPerson(g.agentId, nm, g.phone, 'manual'); }
    if (sh.all) { await recMany(sh.all, sigsOf(sh.all).filter(g => g.status === 'signup').map(g => { const x = names.find(n => n[0] === g.id); return x ? Object.assign({}, g, { name: x[1] }) : g; })); } else { const g = D.signups[ids[0]]; if (g) await recOne(Object.assign({}, g, { name: names[0][1] })); }
    closeSheet(); toast('名字已保存，已报给企业');
  }
});
/* ================= 招聘文字识别 · 自定义福利标签 =================
   目标：能读懂微信群里真实的招聘话术（带 emoji、全角冒号、“110/”这种没写单位、“不包吃”这种否定），
   认不准的地方不瞎填，而是标出“猜的 / 缺的”，让企业核对。 */

/* 含“不收费”这类否定说法时，不算违规 */
const BAN_WORDS = /(收费|押金|保证金|培训费|报名费|体检费|服装费|工服费|交钱|会员费|先交钱|先交|转账给|刷单|垫资|(?:求职者|应聘者|员工|本人)[^,;。，；]{0,4}(?:承担|自付|自理|自己出|缴纳|交纳))/g;
const NEG_LEAD = /(?:不收取?|免收|免费|无需|不需要?|不用|没有|不会收取?|不要|不得收取?|禁止收取?|绝不收取?|无|不)(?:任何|一切|各种|相关|其他|额外|的|以下|如下)*[^,;。，；\s]{0,3}$/;
/* 找出没被否定的收费字样：“不收任何押金和报名费”不算，“押金10”算 */
function banHits(s) {
  const t = String(s || ''), out = []; let m; BAN_WORDS.lastIndex = 0;
  while ((m = BAN_WORDS.exec(t))) {
    let pre = t.slice(0, m.index);
    for (let k = 0; k < 6; k++) { const mm = pre.match(/(?:收费|押金|保证金|培训费|报名费|体检费|服装费|工服费|会员费)\s*[,、和及与]\s*$/); if (!mm) break; pre = pre.slice(0, pre.length - mm[0].length); }
    const clause = pre.split(/[,;。，；\n]/).pop();
    if (/(不退|不返|概不|不予)[^,;。，；]{0,3}$/.test(clause) || !NEG_LEAD.test(clause)) out.push(m[0]);
  }
  return out;
}
const bannedHit = s => banHits(s).length > 0;

const normText = raw => String(raw || '')
  .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
  .replace(/([0-9])\uFE0F?\u20E3/g, '$1) ').replace(/[➕＋]/g, '+')
  .replace(/[：﹕]/g, ':').replace(/[／]/g, '/').replace(/[～〜~－—–]/g, '-').replace(/，/g, ',').replace(/（/g, '(').replace(/）/g, ')').replace(/；/g, ';').replace(/、/g, ',')
  .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ').replace(/\r/g, '');

const CITIES = '东莞|深圳|广州|佛山|惠州|中山|珠海|江门|肇庆|清远|汕头|揭阳|茂名|湛江|韶关|河源|梅州|潮州|阳江|云浮|汕尾|苏州|上海|杭州|宁波|无锡|常州|南通|徐州|扬州|镇江|盐城|嘉兴|绍兴|金华|台州|温州|义乌|成都|武汉|长沙|郑州|南京|北京|天津|青岛|烟台|济南|重庆|西安|合肥|福州|厦门|泉州|南昌|昆明|贵阳|南宁|柳州|石家庄|沈阳|大连|哈尔滨|长春|太原|兰州|乌鲁木齐|呼和浩特|株洲|湘潭|岳阳|常德|衡阳';
const DISTRICTS = '望城|宝安|龙华|龙岗|南山|福田|罗湖|盐田|光明|坪山|大鹏|长安|虎门|厚街|大朗|黄江|塘厦|常平|石碣|寮步|东坑|桥头|松山湖|南城|东城|万江|石龙|凤岗|清溪|樟木头|横沥|谢岗|大岭山|道滘|麻涌|沙田|南海|顺德|禅城|三水|高明|白云|天河|番禺|花都|增城|黄埔|海珠|荔湾|从化|昆山|太仓|吴江|常熟|张家港|相城|姑苏|嘉定|松江|青浦|闵行|浦东|奉贤|金山|宝山|余杭|萧山|滨江|拱墅|慈溪|余姚|鄞州|北仑|镇海|岳麓|雨花|开福|天心|芙蓉|长沙县|浏阳|宁乡|渝北|巴南|龙泉驿|双流|新都|温江|郫都|东西湖|江夏|洪山|汉阳|蔡甸|二七|金水|中原|管城|惠济|航空港|经开区|高新区';
const JOB_KW = [['仓库分拣', '仓库分拣'], ['分拣', '分拣员'], ['拣货', '仓库分拣'], ['叉车', '叉车工'], ['保安', '保安'], ['安保', '安保'], ['巡逻', '安保'], ['站岗', '安保'], ['保洁', '保洁'], ['服务员', '服务员'], ['洗碗', '洗碗工'], ['后厨', '后厨'], ['配菜', '配菜'], ['厨师', '厨师'], ['司机', '司机'], ['快递', '快递分拣'], ['搬运', '搬运工'], ['装卸', '装卸工'], ['缝纫', '缝纫工'], ['质检', '质检员'], ['品检', '质检员'], ['包装', '包装工'], ['打包', '打包工'], ['组装', '组装工'], ['操作工', '操作工'], ['电子厂', '电子厂普工'], ['仓库', '仓库普工'], ['普工', '普工']];
const CUSTOM_TAGS = [['含餐补', /餐补|饭补|餐费补贴/], ['有补贴', /高温补贴|交通补贴|补贴(?!.*餐)/], ['发工服', /发工服|提供工服|统一工服|免费工服/]];
const TAG_RULES = [['包吃', /包吃|管饭|管吃|供餐|免费午餐|提供午餐|有工作餐/], ['包住', /包住|管住|包宿舍|免费住宿|提供住宿/], ['五险', /五险|社保/], ['有宿舍', /宿舍/], ['夜班', /夜班|晚班/], ['加班多', /加班多|加班/], ['可日结', /日结|当天结|当日结|当天发/], ['长白班', /长白班/]];

/* 找出所有命中的位置，前面紧挨着“不 / 无 / 没 / 免”就算否定 */
function hitTag(t, re) {
  const g = new RegExp(re.source, 'g'); let m, pos = false, neg = false;
  while ((m = g.exec(t))) { const pre = t.slice(Math.max(0, m.index - 2), m.index); if (/[不无没免]$|没有$|不提供$|不再$/.test(pre)) neg = true; else pos = true; if (m[0] === '') g.lastIndex++; }
  return { pos, neg };
}

/* 多行写法：“工作时间：” 后面换行再列 1. 2. 的，也要归到这一项下面 */
const HEADS = '岗位|职位|招聘岗位|招聘职位|岗位名称|工种|工作内容|岗位职责|职责|工作时间|上班时间|班次|时间|工作地点|上班地点|地点|地址|地区|区域|工作地址|工资待遇|工资|待遇|薪资|薪水|工价|报酬|日薪|时薪|月薪|价格|福利|福利待遇|要求|工作要求|岗位要求|招聘要求|任职要求|报名|报名方式|报名要求|联系方式|联系人|联系电话|人数|招聘人数|需求人数|招聘数量|中介费用|中介费|介绍费|返费|佣金|返佣|备注|说明|到岗时间|面试时间|到岗|年龄|性别|学历|食宿|住宿|吃住|结算|结算方式|发薪|发薪时间';
const HEAD_RE = new RegExp('^[\\s\\-•·*#>【\\[]*(' + HEADS + ')[】\\]]?\\s*:\\s*(.*)$');
function sectionsOf(t) {
  const kv = {}, head = []; let cur = '';
  t.split('\n').forEach(raw => {
    const l = raw.trim(); if (!l) return;
    const m = l.match(HEAD_RE);
    if (m) { cur = m[1]; kv[cur] = ((kv[cur] ? kv[cur] + '\n' : '') + m[2]).trim(); }
    else if (cur) kv[cur] = (kv[cur] + '\n' + l).trim();
    else head.push(l);
  });
  return { kv, head: head.join('\n') };
}
const stripMark = l => l.replace(/^\s*\d{1,2}\)\s*/, '').replace(/^\s*\d{1,2}[.、]\s*(?=\D)/, '').replace(/^[\s\-•·*]+/, '').trim();
const SHIFT_RE = '长白班|白班|晚班|夜班|早班|中班|上午班|下午班|白天班';
const CERT_RE = /(安保证|保安证|保安员证|健康证|叉车证|电工证|焊工证|驾驶证|驾照|从业资格证|上岗证|资格证|特种作业证|厨师证|护工证|育婴师证|月嫂证)/;
/* 报名要提供什么 → 对应“收集哪些资料”的清单项 */
const NEED_MAP = [[/身份证号|证件号/, 'idno'], [/身份证|复印件|正反面/, 'idphoto'], [/性别/, 'gender'], [/年龄|出生/, 'age'], [/姓名|名字/, 'name'], [/电话|手机|联系方式|微信/, 'phone'], [/一寸|证件照|近照|形象照|本人照|^照片$|头像/, 'photo']];
function parseJob(raw) {
  const t = normText(raw), r = { _guess: [], _miss: [], _c: [], _ban: [] }; let n = 0;
  const { kv, head } = sectionsOf(t);
  const pick = (...ks) => { for (const k of ks) if (kv[k]) return kv[k]; return ''; };
  const one = s => String(s || '').split('\n')[0].trim();
  const allLines = t.split('\n').map(s => s.trim()).filter(Boolean);

  /* 收费类字样：先挑出来，不写进订单，提醒企业 */
  allLines.forEach(l => { const hs = banHits(l); if (!hs.length) return; const g = /(押金|保证金|报名费|培训费|体检费|服装费|工服费|会员费|先交钱|交钱|收费)\s*\d*(?:\.\d+)?\s*(?:元|块)?/g; let m; while ((m = g.exec(l))) { const x = m[0].replace(/\s+/g, ''); if (hs.some(h => x.startsWith(h) || h.startsWith(x)) && !r._ban.includes(x)) r._ban.push(x); } });
  const safeLines = allLines.filter(l => !bannedHit(l));

  /* 岗位：写明的 > 工作内容里的 > 全文里的 */
  const tl = pick('岗位', '职位', '招聘岗位', '招聘职位', '岗位名称', '工种');
  const jobIn = s => { for (const [k, v] of JOB_KW) if (s.includes(k)) return v; return ''; };
  if (tl) { r.title = one(tl).replace(/[,。;].*$/, '').slice(0, 10); n++; }
  else { const j = jobIn(pick('工作内容', '岗位职责', '职责')) || jobIn(head) || jobIn(t); if (j) { r.title = j; n++; } }
  if (/兼职/.test(t)) r._c.push('兼职'); else if (/短期|临时工|小时工|零工|临时/.test(t)) r._c.push('短期');

  /* 地区：写明的 > 城市+区镇 > 某某广场/园区/医院 > 第一句开头（猜） */
  const al = pick('工作地点', '上班地点', '地点', '地址', '地区', '区域', '工作地址');
  const dm = t.match(new RegExp('(' + CITIES + ')?\\s*(' + DISTRICTS + ')'));
  const cm = t.match(new RegExp('(' + CITIES + ')([\\u4e00-\\u9fa5]{0,3}?(?:区|县|镇|街道|开发区|产业园|工业园|园区)?)(?=[^\\u4e00-\\u9fa5]|电子|服装|五金|玩具|食品|包装|招|薪|工资|急|普|保|仓|厂|做|需|缺|$)'));
  const vm = (head || t).replace(/\d+[.月]\d+\s*[号日]?|[号日]\s*(?=本?周|星期)|本?周[一二三四五六日天]|星期[一二三四五六日天]|今天|明天|后天|今晚|明晚|本周|下周|周末/g, ' ').match(/([一-龥]{2,8}?(?:广场|商场|购物中心|大厦|中心|产业园|工业园|园区|医院|学校|大学|酒店|工厂|仓库|机场|车站|火车站|公园|小区|商业街|步行街|物流园|市场))/);
  if (al) { r.area = one(al).replace(/[,。;].*$/, '').slice(0, 14); n++; }
  else if (dm) { r.area = (dm[1] || '') + dm[2]; n++; }
  else if (cm) { r.area = (cm[1] + cm[2]).slice(0, 8); n++; }
  else if (vm) { r.area = vm[1].replace(/^(今天|今晚|明天|后天|急招|诚招|招聘|招|紧急|加急)+/, ''); r._guess.push(`地区（只写了“${r.area}”，没写城市，请补上城市）`); n++; }
  else {
    const first = (allLines[0] || '').replace(/^(今天|今晚|明天|后天|急招|诚招|招聘|招|紧急|加急|【[^】]*】|\[[^\]]*\]|[\s!,.:\-])+/, '').split(/需要|招|缺|要|今天|今晚|明天|明晚|后天|,|\s/)[0];
    if (first && first.length >= 2 && first.length <= 10 && !/[0-9０-９《》〈〉“”"'()（）]|[号日月周]|星期/.test(first)) { r.area = first; r._guess.push('地区（按第一句猜的：' + first + '）'); n++; }
  }

  /* 人数 */
  const ql = pick('人数', '招聘人数', '需求人数', '招聘数量');
  const qa = t.match(/(?:诚招|急招|招聘?)\s*(\d{1,3})\s*(?:个|人|名|位)?/), qb = t.match(/(?:需要|需|缺|要)\s*(\d{1,3})\s*(?:个|人|名|位)/), qd = ql && ql.match(/(\d{1,3})/);
  let qc = null; { const g = /(\d{1,3})\s*(?:个|人|名|位)/g; let m; while ((m = g.exec(t))) { const pre = t.slice(Math.max(0, m.index - 1), m.index); if (/[每\/第]/.test(pre)) continue; qc = m; break; } }
  /* 几个班次各写了人数（如“时间1：…（50男）/ 时间2：…（20人）”）：加起来 */
  const qSh = []; t.split('\n').forEach(l => { if (!/时间|班|早|中|晚|夜/.test(l)) return; const m = l.match(/[（(]\s*(\d{1,3})\s*(?:个|人|名|位|男|女)[^）)]*[）)]/); if (m) qSh.push(+m[1]); });
  const qSum = qSh.length >= 2 && !qd && !qa && !qb ? qSh.reduce((a, b) => a + b, 0) : 0;
  if (qSum > 0 && qSum <= 500) { r.qty = String(qSum); n++; r._guess.push(`人数（几个班次加起来：${qSh.join('+')}=${qSum} 人，请核对）`); }
  else { const q = qd || qa || qb || qc; if (q && +q[1] > 0 && +q[1] <= 500) { r.qty = q[1]; n++; } }

  /* 班次：白班 8:00-20:00 / 晚班 20:00-8:00 */
  const shifts = [];
  const timeSec = pick('工作时间', '上班时间', '班次', '时间');
  (timeSec || '').split('\n').forEach(l0 => {
    const l = stripMark(l0), m = l.match(new RegExp('(' + SHIFT_RE + ')?[^\\d]{0,4}(\\d{1,2})\\s*[:.点时]\\s*(\\d{2})?\\s*-\\s*(\\d{1,2})\\s*[:.点时]?\\s*(\\d{2})?'));
    if (m) shifts.push({ name: m[1] || '', s: +m[2], sm: m[3] || '00', e: +m[4], em: m[5] || '00' });
  });
  if (!shifts.length) {
    const m = (timeSec || t).match(/(\d{1,2})\s*[:.点时]\s*(\d{2})?\s*-\s*(\d{1,2})\s*[:.点时]?\s*(\d{2})?/);
    if (m) shifts.push({ name: '', s: +m[1], sm: m[2] || '00', e: +m[3], em: m[4] || '00' });
  }
  shifts.forEach(s => { s.h = ((s.e - s.s) + 24) % 24 || 24; s.txt = `${s.s}:${s.sm}-${s.e}:${s.em}`; });
  const shiftH = shifts.length ? Math.max(...shifts.map(s => s.h)) : 0;

  /* 到岗时间：明天晚上、后天白天 开始，做 7-10 天 */
  const days = []; { const re = /(今天|今晚|明天|明晚|明早|后天|大后天|下周[一二三四五六日]?|本周[一二三四五六日]|周[一二三四五六日])\s*(早上|上午|中午|下午|晚上|白天|夜里)?/g; let m; const src = head || t; while ((m = re.exec(src))) { let s = m[1] + (m[2] || ''); s = s.replace('明早', '明天早上'); if (!days.includes(s)) days.push(s); } }
  const dur = t.match(/(?:做|干|上|共|连续)\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s*(天|个月|月|周)/);
  const wl = one(pick('到岗时间', '面试时间', '到岗'));
  if (wl) { r.when = wl.slice(0, 30); n++; }
  else if (days.length) {
    const sp = days.length === 1 ? t.match(/(早上|上午|中午|下午|晚上)?\s*(\d{1,2})\s*点/) : null;
    r.when = days.length === 1 && sp ? days[0].replace(/(早上|上午|中午|下午|晚上)$/, '') + ' ' + (sp[1] || '') + sp[2] + '点 到岗' : days.slice(0, 3).join('、') + ' 开始';
    n++;
  } else if (shifts.length === 1) { r.when = `${shifts[0].s}:${shifts[0].sm} 到岗`; n++; }
  if (dur) { r.duration = dur[1] + (dur[2] ? '-' + dur[2] : '') + ' ' + dur[3].replace('个月', '个月'); r.when = ((r.when || '').replace(/\s*到岗$/, '') ? (r.when || '') + '，' : '') + '做 ' + r.duration; }
  if (r.when) r.when = r.when.slice(0, 40);

  /* 工资：多班次（每个班一个价）> 单个价 */
  const U = { 小时: '小时', 时: '小时', 天: '天', 日: '天', 月: '月', 个月: '月' };
  const paySec = pick('工资待遇', '工资', '待遇', '薪资', '薪水', '工价', '报酬', '日薪', '时薪', '月薪', '价格');
  const guessUnit = (a) => { const x = +a; return x >= 1500 ? '月' : (shiftH >= 7 || x >= 60) ? '天' : '小时'; };
  const unitNote = (u) => u === '天' ? (shiftH ? `班次约 ${shiftH} 小时，` : '') + '按“元/天”' : '按“元/' + u + '”';
  const shiftPay = [];
  (paySec || '').split('\n').forEach(l0 => {
    const l = stripMark(l0), sm = l.match(new RegExp('(' + SHIFT_RE + ')')); if (!sm) return;
    const body = l.replace(/\([^)]*\)/g, ' '), nm = body.match(/(\d+(?:\.\d+)?)\s*(?:-\s*\d+(?:\.\d+)?)?\s*(?:元|块)?\s*(?:[\/每]\s*(个月|小时|时|天|日|月))?/);
    if (nm) shiftPay.push({ name: sm[1], amt: nm[1], unit: nm[2] ? U[nm[2]] : '', cert: /持证|有证/.test(l), note: (l.match(/\(([^)]*)\)/) || [])[1] || '' });
  });
  let re = /(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*(?:元|块|rmb|RMB)?\s*[\/每一]\s*(个月|小时|时|天|日|月)/g, m;
  const skipFee = pre => /返|佣|中介|介绍|提成/.test(pre);
  if (shiftPay.length >= 2) {
    const lo = shiftPay.slice().sort((a, b) => +a.amt - +b.amt)[0], u = (shiftPay.find(x => x.unit) || {}).unit || guessUnit(lo.amt);
    r.pay = lo.amt; r.payUnit = u; n++;
    if (!shiftPay.some(x => x.unit)) r._guess.push(`工资单位（没写，${unitNote(u)}猜的）`);
    r._guess.push(`有 ${shiftPay.length} 档工资（${shiftPay.map(x => x.name + ' ' + x.amt).join('、')}），订单里先填最低的 ${lo.amt}，各档都已写进说明`);
    r._shiftPay = shiftPay;
  } else {
    while ((m = re.exec(t))) { if (skipFee(t.slice(Math.max(0, m.index - 6), m.index))) continue; r.pay = m[1]; r.payUnit = U[m[3]]; if (m[2]) r._guess.push('工资是一个范围，先填了低的 ' + m[1]); n++; break; }
    if (!r.pay) {
      const src = paySec ? stripMark(paySec.split('\n')[0]).replace(/\([^)]*\)/g, ' ') : '';
      const w2 = paySec ? null : t.match(/(日薪|时薪|月薪|底薪|工资|待遇|薪资|工价|薪水)\s*:?\s*(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*(元|块)?\s*(?:[\/每一]\s*(个月|小时|时|天|日|月))?/);
      const wm = src ? src.match(/(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*(?:元|块)?\s*(?:[\/每一]\s*(个月|小时|时|天|日|月))?/) : null;
      const amt = wm ? wm[1] : w2 ? w2[2] : null, rng = wm ? wm[2] : w2 ? w2[3] : null, unit = wm ? wm[3] : w2 ? w2[5] : null;
      const kind = w2 && ({ 日薪: '天', 时薪: '小时', 月薪: '月' })[w2[1]];
      if (amt) {
        r.pay = amt; n++;
        if (rng) r._guess.push('工资是一个范围，先填了低的 ' + amt);
        if (unit) r.payUnit = U[unit]; else if (kind) r.payUnit = kind;
        else { r.payUnit = guessUnit(amt); r._guess.push(`工资单位（没写，${unitNote(r.payUnit)}猜的）`); }
      }
    }
  }

  /* 钱袋表情后面直接写“120天”“200元”“30一小时”这种，也当工资 */
  if (!r.pay) {
    const em = String(raw || '').replace(/[＋➕]/g, '+').replace(/～/g, '~').match(/[\u{1F4B0}\u{1F4B5}\u{1F4B4}\u{1F4B8}\u{1F9E7}]\uFE0F?\s*(\d+(?:\.\d+)?)(?:\s*[-~到]\s*(\d+(?:\.\d+)?))?\s*(?:元|块)?\s*(?:[\/每一]?\s*(个月|小时|时|天|日|月))?/u);
    if (em) {
      r.pay = em[1]; n++;
      if (em[2]) r._guess.push('工资是一个范围，先填了低的 ' + em[1]);
      if (em[3]) r.payUnit = U[em[3]]; else { r.payUnit = guessUnit(em[1]); r._guess.push(`工资单位（没写，${unitNote(r.payUnit)}猜的）`); }
    }
  }

  /* 返费（给中介的钱）：返费 / 中介费用20一天 / 佣金 */
  const fm = t.match(/(?:返费|返佣|返利|佣金|中介费用?|介绍费用?|中介返|提成|返)\s*:?\s*(?:每月|每人|每天|每小时)?\s*(\d+(?:\.\d+)?)\s*(?:元|块)?\s*(?:[\/每一]\s*(小时|时|天|日|月|人))?/);
  if (fm) {
    r.fee = fm[1]; n++; const u = fm[2];
    r.feeMode = /连返|连续返|每月返|按月返/.test(t) || u === '月' ? 'month' : /一次性|进厂返|到岗返|每人/.test(t) || u === '人' ? 'once' : (u === '天' || u === '日') ? 'day' : (u === '小时' || u === '时') ? 'hour' : 'once';
    const mm = t.match(/(?:连续|连返|共|一共)\s*(\d+)\s*个?月/); if (mm) r.months = mm[1];
    if (!u && !/连返|连续返|每月|每天|每小时|一次性|进厂返|到岗返|每人/.test(t)) r._guess.push(`返费单位（没写，按“${({ day: '元/天', hour: '元/小时', month: '元/人/月', once: '一次性' })[r.feeMode]}”猜的）`);
  }

  /* 福利：不包吃 ≠ 包吃 */
  for (const [k, re2] of TAG_RULES) { const h = hitTag(t, re2); if (h.pos) { r['tag_' + k] = true; n++; } if (h.neg && (k === '包吃' || k === '包住')) r._c.push('不' + k); }
  const hz = hitTag(t, /包吃住/); if (hz.pos) { r.tag_包吃 = true; r.tag_包住 = true; } if (hz.neg) { r._c.push('不包吃'); r._c.push('不包住'); }
  CUSTOM_TAGS.forEach(([k, re3]) => { if (re3.test(t) && !r._c.includes(k)) r._c.push(k); });
  if (/急|尽快|马上|今天|今晚|明天|当天/.test(t)) r.urgent = true;

  /* 对求职者的要求：男 / 年龄 / 身高 / 持证 */
  const reqSec = pick('要求', '工作要求', '岗位要求', '招聘要求', '任职要求') || '';
  const rq = reqSec || t, req = {};
  if (/男女不限|男女均可|不限男女|性别不限/.test(rq)) req.gender = '不限';
  else { const g = rq.match(/(?:^|[,;\s限仅招])(男|女)(?:性|生|士)?(?=[,;\s限满年要]|$)/); if (g) req.gender = g[1]; else { const gs = pick('性别'); if (gs) req.gender = /男女|不限/.test(gs) ? '不限' : /男/.test(gs) ? '男' : /女/.test(gs) ? '女' : ''; } }
  const ar = rq.match(/(\d{2})\s*-\s*(\d{2})\s*(?:周岁|岁)/) || (pick('年龄') || '').match(/(\d{2})\s*-\s*(\d{2})/);
  if (ar) { req.ageMin = +ar[1]; req.ageMax = +ar[2]; }
  else {
    const a1 = rq.match(/(?:满|年满)?\s*(\d{2})\s*(?:周岁|岁)\s*(?:以上|及以上|起)/), a2 = rq.match(/(\d{2})\s*(?:周岁|岁)\s*(?:以内|以下|及以下|内|止)/);
    if (a1) req.ageMin = +a1[1]; if (a2) req.ageMax = +a2[1];
  }
  const hh = rq.match(/身高\s*(?:不低于|大于|至少)?\s*(\d{3})\s*(?:cm|CM|厘米|公分)?\s*(?:以上|及以上)?/); if (hh) req.height = +hh[1];
  const cert = (rq.match(CERT_RE) || (paySec || '').match(CERT_RE) || t.match(CERT_RE) || [])[1];
  if (/持证|有证|须有证|需证|要证/.test(t) || (cert && /持|须|需|要|有/.test(rq))) req.cert = cert || '相关证件';
  if (Object.keys(req).length) { r.req = req; n++; }

  /* 报名要提供什么 → 收集资料清单 */
  const regSec = pick('报名', '报名方式', '报名要求');
  if (regSec) {
    const first = stripMark(regSec.split('\n')[0]), toks = first.split(/[+,/;\s]+/).map(x => x.trim()).filter(Boolean), need = [], other = [];
    toks.forEach(tk => {
      if (bannedHit(tk) || /^(押金|报名费|保证金)/.test(tk)) return;
      const ce = tk.match(CERT_RE);
      if (ce && /照|图|复印|扫描/.test(tk)) { need.push('cert:' + ce[1]); return; }
      let hit = false; for (const [re4, key] of NEED_MAP) if (re4.test(tk)) { if (!need.includes(key)) need.push(key); hit = true; break; }
      if (!hit && tk.length <= 8) other.push(tk);
    });
    if (need.length) { r.need = need; n++; }
    if (other.length) r._guess.push('报名要求里有几项没认出，请核对：' + other.join('、'));
  }
  if (r._ban.length) r._guess.unshift('原文里有“' + r._ban.join('、') + '”，平台不允许向求职者收取任何费用，已经没写进订单');

  /* 补充说明：班次工资 / 工作内容 / 要求（收费的句子不进来） */
  const dl = [];
  if (shifts.length > 1 || r._shiftPay) {
    const pays = r._shiftPay || [];
    const rows = shifts.length ? shifts.map(s => { const p = pays.find(x => x.name === s.name) || pays.find(x => s.name && x.name.includes(s.name.slice(0, 1))); return `${s.name || '班次'} ${s.txt}${p ? '：' + (p.cert ? '持证 ' : '') + p.amt + ' 元/' + (r.payUnit || '天') + (p.note ? '（' + p.note + '）' : '') : ''}`; }) : pays.map(p => `${p.name}：${p.cert ? '持证 ' : ''}${p.amt} 元/${r.payUnit || '天'}${p.note ? '（' + p.note + '）' : ''}`);
    dl.push('班次：' + rows.join('；'));
  } else if (shifts.length === 1) dl.push('工作时间 ' + shifts[0].txt);
  const dk = [['工作内容', '内容'], ['岗位职责', '内容'], ['职责', '内容'], ['工作要求', '要求'], ['岗位要求', '要求'], ['招聘要求', '要求'], ['任职要求', '要求'], ['要求', '要求'], ['福利待遇', '福利'], ['福利', '福利'], ['备注', ''], ['说明', '']];
  dk.forEach(([k, lab]) => { if (kv[k]) { const v = kv[k].split('\n').filter(l => !bannedHit(l)).map(stripMark).join('，').replace(/\s+/g, ' '); if (v && !dl.some(x => x.includes(v))) dl.push((lab ? lab + '：' : '') + v); } });
  if (r.duration) dl.push('时长：' + r.duration);
  if (dl.length) r.desc = dl.join('；').replace(/,/g, '，').slice(0, 400);

  r._c = r._c.filter((x, i, a) => a.indexOf(x) === i);
  if (!r.title) r._miss.push('岗位'); if (!(+r.qty > 0)) r._miss.push('人数'); if (!(+r.pay > 0)) r._miss.push('工资'); if (!(+r.fee > 0)) r._miss.push('返费（给中介的钱）');
  r._n = n; return r;
}

/* 把识别结果放进表单，并记下“猜的 / 缺的” */
function applyParsed(r) {
  Object.keys(r).forEach(k => { if (!k.startsWith('_') && k !== 'req' && k !== 'need' && k !== 'shiftPay') ui.form[k] = r[k]; });
  ui.form._n = r._n; ui.form._guess = r._guess; ui.form._miss = r._miss; ui.form['_c_tag_'] = r._c; ui.form._ban = r._ban || [];
  const q = r.req || {}; ui.form.need = (r.need || []).filter(k => k !== 'name' && k !== 'phone');
  ui.form.rq_gender = q.gender || ''; ui.form.rq_amin = q.ageMin || ''; ui.form.rq_amax = q.ageMax || ''; ui.form.rq_h = q.height || ''; ui.form.rq_cert = q.cert || '';
}

/* ---------- 福利：常用的点选，没有的自己加 ---------- */
const ctags = (pre, init) => { const k = '_c_' + pre; if (ui.form[k] === undefined) ui.form[k] = (init || []).slice(); return ui.form[k]; };
function tagField(pre, orderTags) {
  const isE = pre === 'etag_', cur = ctags(pre, isE ? (orderTags || []).filter(t => !TAGS.includes(t)) : []), open = !!ui.form['_ctag_open_' + pre];
  return `<div class="fld"><label>福利</label><div class="opts">${TAGS.map(t => {
    const def = isE && (orderTags || []).includes(t);
    return `<button type="button" class="op ${F(pre + t, def) ? 'on' : ''}" data-a="togf" data-arg="${pre}${t}|${def ? 1 : 0}">${t}</button>`;
  }).join('')}${cur.map(t => `<button type="button" class="op on" data-a="tagDel" data-arg="${esc(pre + '|' + t)}" aria-label="去掉 ${esc(t)}">${esc(t)} ×</button>`).join('')}<button type="button" class="op" data-a="tagMore" data-arg="${pre}" style="border:1px dashed var(--line);background:none;color:var(--accent)">＋ 自己加一个</button></div>
  ${open ? `<div class="rowx" style="gap:8px;margin-top:8px"><input class="in sp" id="f-newtag" data-f="newtag" maxlength="8" placeholder="例如：有空调、免费体检、可带家属" value="${esc(F('newtag', ''))}" autocomplete="off"><button class="btn sm" data-a="tagAdd" data-arg="${pre}">添加</button></div><div class="hint">最多 8 个字，最多加 6 个。点已加的标签可以去掉。</div>` : ''}</div>`;
}
/* 识别结果提示：已识别几项、哪些是猜的、还缺什么 */
const recogHint = () => banAlert() + `<div class="hint">已识别 ${ui.form._n} 项，请核对下面的内容。</div>${(ui.form._guess || []).length ? `<div class="alert">${ic('alert', 18)}<div><b>这几项是猜的，请核对</b><br>${ui.form._guess.map(esc).join('<br>')}</div></div>` : ''}${(ui.form._miss || []).length ? `<div class="alert">${ic('alert', 18)}<div><b>话里没找到：</b>${ui.form._miss.map(esc).join('、')}<br>请在下面补上。</div></div>` : ''}`;
Object.assign(ACT, {
  tagMore: a => { ui.form['_ctag_open_' + a] = !ui.form['_ctag_open_' + a]; render(); setTimeout(() => { const i = document.getElementById('f-newtag'); if (i) i.focus(); }, 30); },
  tagAdd: a => {
    const v = String(F('newtag', '')).trim().replace(/\s+/g, ''), cur = ctags(a, a === 'etag_' ? ((D.orders[(ui.sheet || {}).id] || {}).tags || []).filter(t => !TAGS.includes(t)) : []);
    if (!v) return toast('先写一个标签，比如“有空调”');
    if (v.length > 8) return toast('标签最多 8 个字');
    if (bannedHit(v)) return toast('含有收费、押金类字样，平台不允许');
    if (TAGS.includes(v) || cur.includes(v)) { ui.form.newtag = ''; return toast('这个标签已经有了'); }
    if (cur.length >= 6) return toast('自己加的标签最多 6 个');
    cur.push(v); ui.form.newtag = ''; render(); toast('已添加“' + v + '”');
  },
  tagDel: a => { const [pre, t] = String(a).split('|'), cur = ctags(pre, pre === 'etag_' ? ((D.orders[(ui.sheet || {}).id] || {}).tags || []).filter(x => !TAGS.includes(x)) : []); const i = cur.indexOf(t); if (i >= 0) cur.splice(i, 1); render(); }
});
/* ================= 点头像看资料 · 聊天顶部的关注 / 收藏条 =================
   企业只能看中介、中介只能看企业；中介永远看不到别家中介。 */
const avatarBtn = (name, kind, id, oid, inDm) => {
  const ok = id && (kind === 'ent' ? D.ents[id] : D.agents[id]);
  if (!ok) return avatar(name);
  return `<button class="av avb" data-a="openProfile" data-arg="${esc([kind, id, oid || '', inDm ? 1 : 0].join('|'))}" aria-label="看 ${esc(name)} 的资料">${esc(String(name || '?').slice(0, 1))}</button>`;
};

/* 私聊页顶部：对方是谁 + 一键关注 / 收藏 */
function peerStrip(oid, aid) {
  const o = D.orders[oid]; if (!o) return '';
  if (sess.role === 'ent') {
    const ag = D.agents[aid]; if (!ag) return '';
    const fav = isFav(aid), got = claimedBy(oid, aid), n = coopN(aid, o.entId);
    return `<div class="card rowx peer">${avatarBtn(ag.name, 'agent', aid, oid, 1)}<button class="lnk2 sp" data-a="openProfile" data-arg="${esc(['agent', aid, oid, 1].join('|'))}"><b>${esc(ag.name)}</b><div class="chips" style="margin-top:4px">${CERT_CHIP(ag)}${got ? chip('接单 ' + got + ' 人', 'g') : chip('只问过')}${n ? chip('合作过 ' + n + ' 次') : ''}</div></button><button class="star ${fav ? 'on' : ''}" data-a="fav" data-arg="${esc(aid)}" aria-label="${fav ? '取消收藏' : '收藏这家中介'}">${ic('star', 20)}</button></div>`;
  }
  const e = D.ents[o.entId], a = A(); if (!e || !a) return '';
  const fol = isFollow(a.id, e.id), st = entStats(e), n = coopN(a.id, e.id);
  return `<div class="card rowx peer">${avatarBtn(e.name, 'ent', e.id, oid, 1)}<button class="lnk2 sp" data-a="openProfile" data-arg="${esc(['ent', e.id, oid, 1].join('|'))}"><b>${esc(e.name)}</b><div class="chips" style="margin-top:4px">${VERIFY_CHIP(e)}${chip('守信率 ' + st.honor + '%')}${n ? chip('合作过 ' + n + ' 次') : ''}</div></button><button class="star ${fol ? 'on' : ''}" data-a="follow" data-arg="${esc(e.id)}" aria-label="${fol ? '取消关注' : '关注这家企业'}">${ic('star', 20)}</button></div>`;
}
/* 订单群页顶部（中介）：企业是谁 + 一键关注 */
function groupStrip(oid) {
  const o = D.orders[oid], a = A(); if (sess.role !== 'agent' || !o || !a) return '';
  const e = D.ents[o.entId]; if (!e) return '';
  const fol = isFollow(a.id, e.id);
  return `<div class="card rowx peer">${avatarBtn(e.name, 'ent', e.id, oid, 0)}<button class="lnk2 sp" data-a="openProfile" data-arg="${esc(['ent', e.id, oid, 0].join('|'))}"><b>${esc(e.name)}</b><div class="chips" style="margin-top:4px">${VERIFY_CHIP(e)}${chip('守信率 ' + entStats(e).honor + '%')}</div></button><button class="star ${fol ? 'on' : ''}" data-a="follow" data-arg="${esc(e.id)}" aria-label="${fol ? '取消关注' : '关注这家企业'}">${ic('star', 20)}</button></div>`;
}

SHEETS.profile = s => {
  if (s.kind === 'ent' && sess.role === 'agent') {
    const e = D.ents[s.id], a = A(); if (!e || !a) return '<h2>找不到这家企业</h2>';
    const st = entStats(e), fol = isFollow(a.id, e.id), blk = blocksEnt(a.id, e.id), n = coopN(a.id, e.id);
    const open = vals('orders').filter(o => o.entId === e.id && o.status === 'open').length;
    return `<div class="rowx" style="gap:12px;margin-bottom:12px">${avatar(e.name)}<div class="sp"><b style="font-size:18px">${esc(e.name)}</b><div class="chips" style="margin-top:4px">${VERIFY_CHIP(e)}${fol ? chip('★ 已关注', 'v') : ''}</div></div></div>
    <div class="grp">${li('守信率', st.honor + '%')}${li('撤单', st.cancel + ' 次')}${li('改价', st.reprice + ' 次')}${li('现在招聘的订单', open + ' 张')}${li('和你合作过', n + ' 次')}</div>
    <div class="btns" style="margin-top:12px">${btn(fol ? '取消关注' : '☆ 关注这家企业', 'follow', e.id, fol ? 'sec' : '')}${btn('信用档案', 'openCredit', e.id, 'sec')}</div>
    ${s.oid && !s.inDm ? btn(ic('msg', 18) + '私聊企业', 'openDm', s.oid, 'sec block', 'style="margin-top:8px"') : ''}
    <div class="hint" style="margin-top:8px">关注后，它发新单会特别提醒你，“单子”里也能只看关注的企业。</div>
    <button class="lnk" style="color:var(--bad-ink)" data-a="blockEnt" data-arg="${esc(e.id)}">${blk ? '恢复这家企业（现在已屏蔽）' : '屏蔽这家企业，不再看到它的订单'}</button>
    <button class="lnk" style="color:var(--bad-ink)" data-a="openReportWho" data-arg="${esc(['ent', e.id, s.oid || ''].join('|'))}">${ic('flag', 16)} 举报这家企业</button>`;
  }
  if (s.kind === 'agent' && sess.role === 'ent') {
    const ag = D.agents[s.id], e = E(); if (!ag || !e) return '<h2>找不到这家中介</h2>';
    const fav = isFav(ag.id), blk = hasF('be', e.id, ag.id), n = coopN(ag.id, e.id);
    const sg = vals('signups').filter(g => g.agentId === ag.id && g.entId === e.id);
    const sent = sg.filter(g => ['recommended', 'arrived', 'noshow', 'declined'].includes(g.status)).length, arr = sg.filter(g => g.status === 'arrived').length;
    return `<div class="rowx" style="gap:12px;margin-bottom:12px">${avatar(ag.name)}<div class="sp"><b style="font-size:18px">${esc(ag.name)}</b><div class="chips" style="margin-top:4px">${CERT_CHIP(ag)}${fav ? chip('★ 已收藏', 'v') : ''}</div></div></div>
    <div class="grp">${li('身份', ag.cert === 'verified' ? TIERS[tierOf(ag)][0] : '未认证') + (ag.cert === 'verified' && tierOf(ag) !== 'solo' ? li(tierOf(ag) === 'biz' ? '营业执照' : '许可证', esc(ag.licNo || '')) : '')}${li('和你合作过', n + ' 次')}${li('报给你的人', sent + ' 人')}${li('其中到岗', arr + ' 人' + (sent ? '（' + Math.round(arr / sent * 100) + '%）' : ''))}</div>
    <div class="btns" style="margin-top:12px">${btn(fav ? '取消收藏' : '☆ 收藏这家中介', 'fav', ag.id, fav ? 'sec' : '')}${s.oid && !s.inDm ? btn(ic('msg', 18) + '私聊', 'openDm', s.oid + '|' + ag.id, 'sec') : ''}</div>
    <div class="hint" style="margin-top:8px">收藏后，发新单时可以选“先发给我收藏的中介”，他们先看到 15 分钟。数据只统计他和你之间的合作。</div>
    <button class="lnk" style="color:var(--bad-ink)" data-a="blockAgent" data-arg="${esc(ag.id)}">${blk ? '恢复这家中介（现在已屏蔽）' : '屏蔽这家中介，他不能再接你的订单'}</button>
    <button class="lnk" style="color:var(--bad-ink)" data-a="openReportWho" data-arg="${esc(['agent', ag.id, s.oid || ''].join('|'))}">${ic('flag', 16)} 举报这家中介</button>`;
  }
  return '<h2>看不到这份资料</h2>';
};

Object.assign(ACT, {
  openProfile: a => {
    const [kind, id, oid, inDm] = String(a).split('|');
    if ((kind === 'ent' && sess.role !== 'agent') || (kind === 'agent' && sess.role !== 'ent')) return;
    openSheet('profile', { kind, id, oid: oid || '', inDm: inDm === '1' });
  }
});
/* ================= 数字能点、通知能点、联系卡 =================
   原则：页面上凡是一个数字、一条提醒，点一下都应该能看到“这个数字是哪几个人 / 这条提醒去哪处理”。 */

/* ---------- 通知去哪儿 ---------- */
function noteDest(n) {
  const r = n.toRole, t = n.title || '', id = String(n.id || '');
  if (n.oid && (r === 'agent' || r === 'ent')) return { a: 'openNote', arg: n.oid + '|' + (n.chat || 'pub') + '|' + (n.aid || ''), label: n.chat === 'dm' ? '点开进入私聊 ›' : '点开进入订单群 ›' };
  if (r === 'agent') {
    if (/^n-new-/.test(id)) { const oid = id.split('-')[2]; return { a: 'noteGo', arg: 'ord|' + oid, label: '点开看这张单 ›' }; }
    if (/认证/.test(t)) return { a: 'noteGo', arg: 'sheet|cert', label: '去看认证 ›' };
    if (/对账|收款/.test(t)) return { a: 'noteGo', arg: 'tab|agent|me', label: '去看对账 ›' };
    if (/登记/.test(t)) return { a: 'noteGo', arg: 'tab|agent|people', label: '去看人选 ›' };
    return { a: 'noteGo', arg: 'tab|agent|pool|mine', label: '去我接的单 ›' };
  }
  if (r === 'ent') {
    if (/核验/.test(t)) return { a: 'noteGo', arg: 'sheet|verifyE', label: '去看核验 ›' };
    if (/对账|收款/.test(t)) return { a: 'noteGo', arg: 'tab|ent|stmts', label: '去看对账 ›' };
    return { a: 'noteGo', arg: 'tab|ent|orders', label: '去看订单 ›' };
  }
  if (r === 'ops') {
    if (/认证/.test(t)) return { a: 'noteGo', arg: 'ops|agents', label: '去审核中介 ›' };
    if (/核验|待复核/.test(t)) return { a: 'noteGo', arg: 'ops|ents', label: '去审核企业 ›' };
    if (/举报|申诉/.test(t)) return { a: 'noteGo', arg: 'ops|tickets', label: '去处理 ›' };
    return { a: 'noteGo', arg: 'ops|overview', label: '去概览 ›' };
  }
  if (r === 'worker') return { a: 'noteGo', arg: 'tab|worker|mine', label: '去看我的报名 ›' };
  return null;
}
Object.assign(ACT, {
  noteGo: a => {
    const p = String(a).split('|'), k = p[0];
    ui.sheet = null; ui.form = {};
    if (k === 'tab') { ui.tab[p[1]] = p[2]; if (p[3]) ui.seg[p[2]] = p[3]; ui.nav[p[1]] = []; render(); return; }
    if (k === 'ops') { ui.tab.ops = p[1]; render(); return; }
    if (k === 'sheet') { render(); openSheet(p[1]); return; }
    if (k === 'ord') {
      const me = A(), c = me && myClaims(me).find(x => x.orderId === p[1] && x.status === 'active');
      if (c) return ACT.goClaim(c.id);
      if (!D.orders[p[1]]) return toast('这张单已经不在了');
      ui.tab.agent = 'pool'; ui.seg.pool = 'new'; ui.nav.agent = []; render(); openSheet('order', { id: p[1] });
    }
  }
});

/* ---------- 联系卡：企业想联系求职者 → 私聊里一张带按钮的卡片 ---------- */
function contactCardHTML(m) {
  const c = m.card || {}, g = D.signups[c.sid], isE = sess.role === 'ent';
  if (!g) return `<div class="mc"><div class="mh">${ic('phone', 16)}<b>联系求职者</b></div><div class="hint">这条报名已不在了。</div></div>`;
  const open = phoneShown(g), done = ['arrived', 'noshow', 'declined', 'withdrawn'].includes(g.status);
  let body, acts = '';
  if (open) body = '号码已开放，只限这张订单；企业每次查看都会留记录，到岗确认后自动隐藏。';
  else if (done) body = '这位求职者已经处理完了。';
  else if (g.contactAck) body = isE ? '中介说他会马上联系求职者。' : '你说了会联系求职者。';
  else body = isE ? '已提醒中介，等他回应。' : '企业想联系这位求职者。你可以把号码开放给企业，或者自己联系求职者后回复企业。';
  if (!isE && !done) acts = open ? `<div class="btns">${btn('收回号码', 'phoneOff', g.id, 'sec sm')}</div>` : `<div class="btns">${g.contactAck ? '' : btn('我去联系他', 'contactAck', g.id, 'sec sm')}${btn('开放号码', 'openPhone', g.id, 'sm')}</div>`;
  if (isE && open) acts = `<div class="btns">${btn('查看号码', 'openContact', g.id, 'sm')}</div>`;
  return `<div class="mc"><div class="mh">${ic('phone', 16)}<b>企业想联系 ${esc(c.name)}</b></div><div class="hint">${body}</div>${acts}</div>`;
}

/* ---------- 数字点开看明细 ---------- */
const segKey = (kind, id) => 'f_' + kind + id;
const kpTile = (kind, id, key, n, label, on) => `<button class="${on ? 'on' : ''}" data-a="kpGo" data-arg="${esc(kind + '|' + id + '|' + key)}"><div class="n num">${n}</div><div class="l">${label} ›</div></button>`;
const kpBar = (kind, id, label) => ui.seg[segKey(kind, id)] ? `<div class="rowx" style="justify-content:space-between;margin:4px 2px 8px"><span class="meta">只看：${label}</span><button class="lnk" data-a="kpGo" data-arg="${esc(kind + '|' + id + '|')}">看全部</button></div>` : '';

Object.assign(ACT, {
  kpGo: a => {
    const [kind, id, key] = String(a).split('|');
    if (key === 'q') return openSheet('quota', { kind, id });
    const k = segKey(kind, id); ui.seg[k] = (!key || ui.seg[k] === key) ? '' : key; render();
  }
});
SHEETS.quota = s => {
  if (s.kind === 'c') {
    const c = D.claims[s.id], o = c && D.orders[c.orderId]; if (!c || !o) return '';
    const st = cstat(c.id), left = Math.max(0, c.qty - st.filled);
    return `<h2>你接了 ${c.qty} 个名额</h2><div class="hint">这些名额是你的，别家中介不能占。${c.status === 'active' ? '超时没报满的名额会自动释放。' : ''}</div>
    <div class="grp">${li('已报名', st.filled + ' 人')}${li('　待报给企业', st.signup + ' 人')}${li('　待企业确认', st.rec + ' 人')}${li('　已到岗', st.arr + ' 人')}${li('还差', left + ' 个名额')}${st.no + st.dec + st.wd ? li('没来 / 不合适 / 退出', st.no + st.dec + st.wd + ' 人（名额已空出，可补人）') : ''}${c.status === 'active' ? li('报满期限', fmtLeft(c.deadline - T()) + ' 后') : ''}</div>`;
  }
  const o = D.orders[s.id]; if (!o) return '';
  const cl = liveClaims(o.id), got = sum(cl.map(c => c.qty));
  return `<h2>需要 ${o.qty} 人</h2><div class="grp">${li('已被中介接单', got + ' 人（' + cl.length + ' 家）')}${li('还没人接', Math.max(0, o.qty - got) + ' 人')}</div>
  ${cl.length ? `<div class="grp">${cl.map(c => { const a = D.agents[c.agentId] || {}, st = cstat(c.id); return li(esc(a.name || '中介'), `接 ${c.qty} · 报名 ${st.filled} · 到岗 ${st.arr}`); }).join('')}</div>` : ''}`;
};

/* ---------- 运营：概览数字点开看明细 ---------- */
const opsTile = (key, n, label, d) => `<button data-a="opsDrill" data-arg="${key}"><div class="n num">${n}</div><div class="l">${label} ›</div>${d ? `<div class="d">${d}</div>` : ''}</button>`;
const sigLine = g => `<div class="li"><span class="t"><b>${esc(g.name || maskPhone(g.phone))} ${chip((SIG_CHIP[g.status] || [g.status, ''])[0], (SIG_CHIP[g.status] || ['', ''])[1])}</b><span>${esc((D.orders[g.orderId] || {}).title || '')} · ${esc((D.orders[g.orderId] || {}).entName || '')} · 中介 ${esc((D.agents[g.agentId] || {}).name || '')} · ${maskPhone(g.phone)}${g.recAt && g.status === 'recommended' ? ' · 等企业确认 ' + ago(g.recAt) : ''}</span></span></div>`;
SHEETS.opsList = s => {
  const k = s.key, os = vals('orders'), sg = vals('signups'), cm = vals('claims'), st = vals('statements');
  const L = (title, sub, rows, emptyTxt) => `<h2>${title}</h2>${sub ? `<div class="hint">${sub}</div>` : ''}${rows.length ? `<div class="grp">${rows.slice(0, 60).join('')}</div>${rows.length > 60 ? `<div class="hint">只显示最近 60 条，共 ${rows.length} 条</div>` : ''}` : empty(emptyTxt || '没有')}`;
  if (k === 'open') return L('在招订单', '点一行可以看这张单的接单、报名、对账情况。', os.filter(o => o.status === 'open').sort(byNew).map(o => `<button class="li" data-a="opsOrder" data-arg="${esc(o.id)}"><span class="t"><b>${esc(o.title)}</b><span>${esc(o.entName)} · ${esc(o.area)} · 招 ${o.qty} 人 · ${ago(o.createdAt)}</span></span>${ic('chevR', 18)}</button>`));
  if (k === 'claims') return L('已接名额', '中介接下的名额，一行一个中介。', cm.filter(c => c.status === 'active' || c.status === 'closed').sort(byNew).map(c => { const o = D.orders[c.orderId] || {}, a = D.agents[c.agentId] || {}, x = cstat(c.id); return `<button class="li" data-a="opsOrder" data-arg="${esc(c.orderId)}"><span class="t"><b>${esc(a.name || '')} · 接 ${c.qty} 人</b><span>${esc(o.title || '')} · ${esc(o.entName || '')} · 报名 ${x.filled} · 到岗 ${x.arr}</span></span>${ic('chevR', 18)}</button>`; }));
  if (k === 'live') return L('有效报名', '', sg.filter(g => LIVE.includes(g.status)).sort(byNew).map(sigLine));
  if (k === 'rec') return L('待确认到岗', '中介已报给企业、企业还没确认的人。等得久的可以提醒企业。', sg.filter(g => g.status === 'recommended').sort((a, b) => (a.recAt || 0) - (b.recAt || 0)).map(sigLine));
  if (k === 'arr') return L('已到岗', '', sg.filter(g => g.status === 'arrived').sort(byNew).map(sigLine));
  if (k === 'noshow') return L('没来的人', '', sg.filter(g => g.status === 'noshow').sort(byNew).map(sigLine));
  if (k === 'dup') return L('重复报名', '同一个人 30 天内被两家中介报给同一家企业，后报的被标记。', sg.filter(g => g.status === 'dup').sort(byNew).map(sigLine));
  if (k === 'stmts') return L('对账单', '', st.sort(byNew).map(x => `<div class="li"><span class="t"><b>${esc(x.title)} · ${money(x.total)}</b><span>${esc(x.agentName)} → ${esc(x.entName)}</span></span>${stmtChip(x)}</div>`));
  return '';
};
SHEETS.opsOrder = s => {
  const o = D.orders[s.id]; if (!o) return '<h2>订单不存在</h2>';
  const cl = vals('claims').filter(c => c.orderId === o.id), sts = vals('statements').filter(x => x.orderId === o.id), p = orderProgress(o);
  return `<h2>${esc(o.title)}</h2><div class="hint">${esc(o.entName)} · ${esc(o.area)} · ${ORDER_CHIP(o)}</div>
  <div class="grp">${li('招人', o.qty + ' 人')}${li('工资', esc(payTxt(o.pay)))}${li('返费', esc(feeTxt(o.fee)))}${li('改价次数', (o.repriceCount || 0) + ' 次')}${li('已接 / 报名 / 到岗', p.claimed + ' / ' + p.signup + ' / ' + p.arr)}</div>
  ${sech('接单的中介', cl.length + ' 家')}${cl.length ? `<div class="grp">${cl.map(c => { const a = D.agents[c.agentId] || {}, x = cstat(c.id); return li(esc(a.name || '中介') + ' ' + (c.status === 'active' ? '' : '（' + ({ closed: '已结束', cancelled: '已取消', withdrawn: '已退出' }[c.status] || c.status) + '）'), `接 ${c.qty} · 报名 ${x.filled} · 到岗 ${x.arr}`); }).join('')}</div>` : empty('还没有中介接单')}
  ${sts.length ? sech('对账单', sts.length + ' 张') + `<div class="grp">${sts.map(x => `<div class="li"><span class="t"><b>${esc(x.period)} · ${money(x.total)}</b><span>${esc(x.agentName)}</span></span>${stmtChip(x)}</div>`).join('')}</div>` : ''}
  ${o.status === 'open' ? btn('下架这张订单', 'opsTakedown', o.id, 'bad block') : ''}`;
};
Object.assign(ACT, {
  opsDrill: a => {
    if (a === 'ents') { ui.tab.ops = 'ents'; render(); return; }
    if (a === 'agents') { ui.tab.ops = 'agents'; render(); return; }
    openSheet('opsList', { key: a });
  },
  opsOrder: a => openSheet('opsOrder', { id: a })
});
/* ================= 第五批：中介三档身份 · 防放鸽子 · 订单照片 ================= */

/* ---------- 一、中介三档身份 ----------
   持证机构（人力资源服务许可证）/ 个体户（有营业执照，没许可证）/ 个人（只做实名）。
   不用营业执照把个人挡在门外，而是：身份写清楚、企业可以只接某一档、个人有接单上限。 */
const TIERS = { licensed: ['持证机构', 'g', 3], biz: ['个体户 · 有营业执照', 'g', 2], solo: ['个人推荐人 · 已实名', 'w', 1] };
const SOLO_LIMIT = { claims: 2, qty: 5, month: 30 };
const tierOf = a => (a && TIERS[a.tier]) ? a.tier : 'licensed';
const tierRank = a => TIERS[tierOf(a)][2];
const NEED = { any: ['不限', 0], biz: ['要有营业执照', 2], licensed: ['要有人力资源服务许可证', 3] };
const needRank = o => (NEED[(o && o.minTier) || 'any'] || NEED.any)[1];
const TSHORT = { licensed: '持证机构', biz: '个体户', solo: '个人推荐人' };
/* 企业选了哪几类中介可以接（可多选）；没选或三类都选 = 不限 */
const needTiers = o => (o && Array.isArray(o.tiers) && o.tiers.length && o.tiers.length < 3) ? o.tiers.filter(k => TSHORT[k]) : null;
const needTxt = o => { const L = needTiers(o); return L ? '只接 ' + L.map(k => TSHORT[k]).join('、') : NEED[(o && o.minTier) || 'any'][0]; };
const needShort = o => needTiers(o) ? '限' + needTiers(o).map(k => TSHORT[k]).join('、') : ({ biz: '要营业执照', licensed: '要持证' })[(o && o.minTier) || 'any'] || '';
const maxQty = (a, left) => Math.min(tierOf(a) === 'solo' ? SOLO_LIMIT.qty : 10, relCap(a), left);
/* 能不能接这张单；不能就返回原因 */
function tierBlock(a, o) {
  if (tierRank(a) < needRank(o)) return `这家企业要求接单的中介${needRank(o) === 3 ? '有人力资源服务许可证' : '至少有营业执照'}，你可以去“我的 → 中介认证”补交证件。`;
  if (tierOf(a) === 'solo' && vals('claims').filter(c => c.agentId === a.id && c.status === 'active').length >= SOLO_LIMIT.claims) return `个人推荐人同时最多接 ${SOLO_LIMIT.claims} 张单。补交营业执照后可以多接。`;
  return '';
}
/* 认证信息几行（中介自己 / 企业 / 求职者 / 运营都用这一个） */
function certRows(a, forWorker) {
  const t = tierOf(a);
  if (t === 'solo') return li('身份', '个人推荐人 · 已实名（不是职业中介机构）') + (forWorker ? '' : li('姓名', esc(a.owner || '')) + li('身份证后 4 位', esc(a.idTail || '')) + li('联系电话', esc(a.supPhone || ''))) + li('承诺', '不向求职者收费和押金');
  if (t === 'biz') return li('营业执照', esc(a.licNo || '')) + (forWorker ? '' : li('经营者', esc(a.owner || ''))) + li('联系电话', esc(a.supPhone || ''));
  return li('许可证编号', esc(a.licNo || '')) + li('有效期至', esc(a.licExpire || '')) + li('监督电话', esc(a.supPhone || ''));
}
const tierTip = () => `<div class="alert i">${ic('info', 18)}<div><b>怎么选</b><br>持证机构：有人力资源服务许可证，权限最全。<br>个体户：有营业执照，没有许可证。<br>个人推荐人：只做身份证实名，只能推荐、不收求职者任何费用，同时最多接 ${SOLO_LIMIT.claims} 单、每单最多 ${SOLO_LIMIT.qty} 人、每月最多推荐 ${SOLO_LIMIT.month} 人。<br><span class="meta">企业发单时可以选“只接持证 / 要有营业执照”，所以身份会影响你能接哪些单。国家规定收费介绍工作要有许可证，没有许可证请只做带人、推荐熟人，不要向求职者收费；平台不替你判断是否合法。</span></div></div>`;
SHEETS.cert = s => {
  const a = A(); if (!a) return '';
  if (a.upReq) return `<h2>中介认证</h2>${alertBox('升级申请已提交，等平台审核。审核期间你的接单不受影响。', 'i', 'clock')}<div class="grp">${li('申请的身份', TIERS[a.upReq.tier] ? TIERS[a.upReq.tier][0] : '')}</div>`;
  if (a.cert === 'verified' && !ui.form._redo) return `<h2>中介认证</h2>${alertBox(`已通过：${TIERS[tierOf(a)][0]}。身份会写进你的海报和报名页，求职者和企业都能看到。`, 'g', 'shield')}<div class="grp">${certRows(a)}</div>
    ${tierOf(a) !== 'licensed' ? `<div class="hint">想接“要持证 / 要营业执照”的单，可以补交证件升级身份。</div>${btn('补交证件，升级身份', 'certRedo', null, 'sec block')}` : ''}`;
  if (a.cert === 'pending') return `<h2>中介认证</h2>${alertBox('已提交，等平台审核。（测试：到运营端点“通过”）', 'i', 'clock')}<div class="grp">${li('身份', TIERS[tierOf(a)][0])}${certRows(a)}</div>`;
  const t = F('ctier', a.cert === 'verified' ? 'licensed' : (a.tier || 'licensed'));
  return `<h2>${a.cert === 'verified' ? '升级身份' : '中介认证'}</h2>
  ${a.cert === 'rejected' ? alertBox('上次没通过：' + esc(a.certNote || '资料不清晰'), 'b', 'alert') : ''}
  ${tierTip()}
  <div class="fld"><label>我是</label>${opts('ctier', [['licensed', '持证机构'], ['biz', '个体户（有营业执照）'], ['solo', '个人推荐人（只有身份证实名）']], 'licensed')}</div>
  ${t === 'licensed' ? fld('人力资源服务许可证编号', 'licNo', { ph: '例如：演示-粤东-0099' }) + fld('有效期至', 'licExpire', { type: 'date' }) + fld('监督电话', 'supPhone', { im: 'tel', ph: '人社部门监督电话' }) : ''}
  ${t === 'biz' ? fld('营业执照号（统一社会信用代码）', 'licNo', { ph: '18 位' }) + fld('经营者姓名', 'owner', { ph: '执照上的姓名' }) + fld('联系电话', 'supPhone', { im: 'tel', ph: '11 位手机号' }) : ''}
  ${t === 'solo' ? fld('真实姓名', 'owner', { ph: '身份证上的姓名' }) + fld('身份证号后 4 位', 'idTail', { im: 'numeric', max: 4, ph: '4 位' }) + fld('联系电话', 'supPhone', { im: 'tel', ph: '11 位手机号' }) + chk('promise', '我已看过推荐人守则：只做推荐，不向求职者收任何费用和押金，不替企业招用、管理或派遣人员，自己承担合规责任', '', false) : ''}
  ${chk('licFile', t === 'solo' ? '身份证实名（模拟）' : t === 'biz' ? '上传营业执照照片（模拟）' : '上传许可证照片（模拟）', '测试站不会真的上传；正式版身份证走微信 / 支付宝实名，执照和许可证由平台人工复核', false)}
  ${btn('提交', 'certGo', null, 'block')}`;
};
Object.assign(ACT, {
  certRedo: () => { ui.form = { _redo: true }; render(); },
  certGo: async () => {
    const a = A(); if (!a) return; const t = F('ctier', a.tier || 'licensed');
    const d = { tier: t, licNo: F('licNo').trim(), licExpire: F('licExpire'), supPhone: F('supPhone').trim(), owner: F('owner').trim(), idTail: F('idTail').trim() };
    if (t === 'licensed' && !(d.licNo && d.licExpire && d.supPhone)) return toast('编号、有效期、监督电话都要填');
    if (!F('licFile')) return toast(t === 'solo' ? '请勾选身份证实名（模拟）' : t === 'biz' ? '请勾选上传营业执照照片（模拟）' : '请勾选上传许可证照片（模拟）');
    if (t === 'biz' && !(d.licNo && d.owner && /^1\d{10}$/.test(d.supPhone))) return toast('营业执照号、经营者姓名、11 位手机号都要填');
    if (t === 'solo') {
      if (!(d.owner && /^\d{3}[\dXx]$/.test(d.idTail) && /^1\d{10}$/.test(d.supPhone))) return toast('姓名、身份证后 4 位、11 位手机号都要填');
      if (!F('promise')) return toast('请勾选承诺');
    }
    if (a.cert === 'verified') { await patch('agents', a.id, { upReq: d }); notify('ops', 'ops', '有中介申请升级身份', `${a.name} 申请升级为「${TIERS[t][0]}」，待审核。`); }
    else { await patch('agents', a.id, Object.assign({ cert: 'pending', certNote: null }, d)); notify('ops', 'ops', '有中介提交认证', `${a.name} 提交了认证（${TIERS[t][0]}），待审核。`); }
    ui.form = {}; closeSheet(); toast('已提交，等平台审核');
  },
  agentApprove: async id => {
    const a = D.agents[id]; if (!a) return;
    if (a.upReq) { await patch('agents', id, Object.assign({}, a.upReq, { upReq: null, cert: 'verified', certAt: T() })); notify('agent', id, '认证通过', `你的身份已升级为「${TIERS[a.upReq.tier][0]}」。`); return toast('已通过升级'); }
    await patch('agents', id, { cert: 'verified', certNote: null, certAt: T() }); notify('agent', id, '认证通过', `你已通过认证（${TIERS[tierOf(a)][0]}），现在可以接单了。`); toast('已通过认证');
  }
});

/* ---------- 二、防放鸽子：求职者到岗前确认 + 到岗记录 ---------- */
const track = (aid, phone) => { const gs = vals('signups').filter(g => g.agentId === aid && g.phone === phone); return { arr: gs.filter(g => g.status === 'arrived').length, no: gs.filter(g => g.status === 'noshow').length, wd: gs.filter(g => g.status === 'withdrawn' && g.wdBy === 'worker' && g.wdKind !== 'early').length, early: gs.filter(g => g.status === 'withdrawn' && g.wdBy === 'worker' && g.wdKind === 'early').length }; };
const trackAll = phone => vals('signups').filter(g => g.phone === phone && g.status === 'noshow').length;
const trackTxt = (aid, p) => { const t = track(aid, p.phone); return t.arr + t.no + t.wd + t.early ? `到岗 ${t.arr} · 没来 ${t.no}${t.early ? ' · 提前退出 ' + t.early : ''}${t.wd ? ' · 临时来不了 ' + t.wd : ''}` : ''; };
/* 确认状态小标签 */
const confirmChip = g => !(g.status === 'recommended' || (g.status === 'signup' && !g.spare && cfLeft(g) !== null)) ? '' : g.checkinAt ? ' ' + ckChip(g) : cfFresh(g) ? ' ' + chip('求职者已确认会到', 'g') : ' ' + chip('求职者还没确认', 'w');
Object.assign(ACT, {
  wConfirm: async a => {
    const [id, v] = String(a).split('|'), g = D.signups[id]; if (!g || g.phone !== (sess.worker && sess.worker.phone)) return;
    const o = D.orders[g.orderId] || {};
    if (v === 'yes') {
      await patch('signups', id, { confirm: 'yes', confirmAt: T() });
      notify('agent', g.agentId, '求职者确认会到', `${g.name} 确认会按时到岗（${o.title}）。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
      say(g.orderId, `${g.name} 确认会到岗`, null, g.agentId); toast('已告诉中介你会到'); return;
    }
    await patch('signups', id, { confirm: 'no', confirmAt: T(), status: 'withdrawn', wdBy: 'worker' });
    notify('agent', g.agentId, '求职者来不了', `${g.name} 说来不了（${o.title}），名额已空出，可以补人。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    say(g.orderId, `${g.name} 提前说来不了，名额已空出，可以补人`, null, g.agentId); toast('已告诉中介，名额会空出来');
  },
  remindWorker: async id => {
    const g = D.signups[id]; if (!g) return;
    if (g.remindAt && T() - g.remindAt < 30 * 60e3) return toast('刚提醒过，稍后再试');
    const o = D.orders[g.orderId] || {};
    await patch('signups', id, { remindAt: T() });
    if (g.remind) { notify('worker', g.phone, '请确认能否按时到岗', `${o.entName} · ${o.title}${o.when ? '，' + o.when : ''}。请在“我的报名”里点“我会到”或“来不了”。`); toast('已提醒求职者确认'); }
    else toast('他没开提醒，请直接打电话问一下');
  }
});
const wConfirmBox0 = g => cfBox(g);   /* 内容在 v39.js：报名后、到岗前 1 天、当天各问一次 */

/* ---------- 三、订单现场照片 ---------- */
const photosOf = o => (o && o.imgs || []).map(id => [id, D.media[id]]).filter(([, m]) => m && okImg(m.data));
const okVideo = u => /^https:\/\/[^\s<>"']{4,400}$/.test(String(u || ''));
function photoStrip(o, canAdd) {
  const ms = photosOf(o), vid = okVideo(o && o.video) ? o.video : ''; if (!ms.length && !vid && !canAdd) return '';
  const vrow = vid ? `<a class="li vlink" href="${esc(vid)}" target="_blank" rel="noopener noreferrer"><span class="ci2">${ic('send', 20)}</span><span class="t"><b>看企业发的视频</b><span>在新页面打开（视频号、抖音等）</span></span>${ic('chevR', 18)}</a>${canAdd ? `<button class="lnk" data-a="openVideo" data-arg="${esc(o.id)}">改 / 删视频链接</button>` : ''}` : canAdd ? `<button class="lnk" data-a="openVideo" data-arg="${esc(o.id)}">＋ 加视频链接</button>` : '';
  return `<div class="ph"><div class="rowx" style="justify-content:space-between"><b>现场照片 / 视频</b><span class="meta">${ms.length ? (canAdd ? '点开看大图 · 长按可删除' : ms.length + ' 张照片，点开看大图') : vid ? '' : '企业还没传'}</span></div>${ms.length || canAdd ? `<div class="phs">${ms.map(([id, m]) => canAdd ? `<div class="phi ${ui.picDel === id ? 'on' : ''}" data-lp="picDel" data-lpa="${esc(id)}"><button class="pimg" data-a="openPic" data-arg="${esc(id)}"><img src="${m.data}" alt="现场照片"></button><div class="pdel"><button class="b1" data-a="delPicNow" data-arg="${esc(id)}">删除</button><button class="b2" data-a="picDelOff">取消</button></div></div>` : `<button class="phi" data-a="openPic" data-arg="${esc(id)}"><img src="${m.data}" alt="现场照片"></button>`).join('')}${canAdd && ms.length < 6 ? `<button class="phi add" data-a="addOrderPic" data-arg="${esc(o.id)}"><b>＋</b><span>加照片</span></button>` : ''}</div>` : ''}${vrow}</div>`;
}
SHEETS.videoLink = s => {
  const o = D.orders[s.id]; if (!o) return '';
  return `<h2>视频链接</h2><div class="hint">平台不存视频（太占空间，微信里也播不顺）。把视频发到视频号、抖音或腾讯视频，把分享链接贴在这里，中介点一下就能看。留空保存就是删除。</div>${fld('链接（https 开头）', 'vurl', { def: o.video || '', ph: 'https://…' })}${btn('保存', 'videoGo', o.id, 'block')}`;
};
SHEETS.pic = s => {
  const m = D.media[s.id], o = m && D.orders[m.oid]; if (!m || !okImg(m.data)) return '<h2>这张照片不在了</h2>';
  const mine = sess.role === 'ent' && o && o.entId === (E() || {}).id;
  return `<img src="${m.data}" alt="现场照片" style="display:block;max-width:100%;max-height:68vh;margin:0 auto;border-radius:6px">${mine ? `<button class="lnk" style="color:var(--bad-ink)" data-a="delPic" data-arg="${esc(s.id)}">删除这张照片</button>` : ''}`;
};
const photoField = () => {
  const ims = ui.form._imgs || [];
  return `<div class="fld"><label>现场照片（选填，最多 6 张）</label><div class="phs">${ims.map((u, i) => `<div class="phi"><img src="${u}" alt="已选照片"><button class="x" data-a="dropPic" data-arg="${i}" aria-label="去掉这张">×</button></div>`).join('')}${ims.length < 6 ? `<button class="phi add" data-a="addFormPic"><b>＋</b><span>加照片</span></button>` : ''}</div><div class="hint">宿舍、车间、食堂拍几张，中介更好跟求职者说。视频：下面可以贴视频号 / 抖音等的分享链接；正式版会支持 30 秒内短视频直接上传，点开才加载。</div></div>`;
};
async function saveMedia(oid, entId, list) {
  const ids = [];
  for (const u of list) { const id = 'p' + uid(); await put('media', id, { oid, entId, data: u, at: T() }); ids.push(id); }
  return ids;
}
(function () {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.id = 'imgpickO'; i.hidden = true; document.body.appendChild(i);
  i.addEventListener('change', async () => {
    const fs = Array.from(i.files || []).slice(0, 6); i.value = ''; const target = ui.picFor; ui.picFor = null;
    if (!fs.length) return;
    const us = []; for (const f of fs) { const u = await shrinkImg(f); if (u) us.push(u); }
    if (!us.length) return toast('这些图片打不开或太大，换一张试试');
    if (target) {
      const o = D.orders[target]; if (!o) return; const room = 6 - (o.imgs || []).length; if (room <= 0) return toast('最多 6 张');
      const ids = await saveMedia(target, o.entId, us.slice(0, room));
      await patch('orders', target, { imgs: (o.imgs || []).concat(ids) }); toast('已加 ' + ids.length + ' 张照片');
    } else { ui.form._imgs = (ui.form._imgs || []).concat(us).slice(0, 6); render(); }
  });
})();
Object.assign(ACT, {
  openVideo: id => openSheet('videoLink', { id }),
  videoGo: async id => {
    const o = D.orders[id], e = E(); if (!o || !e || o.entId !== e.id) return; const v = F('vurl', o.video || '').trim();
    if (v && !okVideo(v)) return toast('链接要以 https:// 开头');
    await patch('orders', id, { video: v || null }); closeSheet(); toast(v ? '已保存视频链接' : '已删除视频链接');
  },
  addFormPic: () => { ui.picFor = ''; const el = document.getElementById('imgpickO'); if (el) el.click(); },
  addOrderPic: oid => { ui.picFor = oid; const el = document.getElementById('imgpickO'); if (el) el.click(); },
  dropPic: i => { (ui.form._imgs || []).splice(+i, 1); render(); },
  openPic: id => openSheet('pic', { id }),
  delPic: async id => {
    const m = D.media[id]; if (!m) return; const o = D.orders[m.oid];
    if (o) await patch('orders', o.id, { imgs: (o.imgs || []).filter(x => x !== id) });
    await del('media', id); closeSheet(); toast('已删除');
  }
});
/* 驳回：升级申请被驳回时，不影响原来的认证 */
ACT.agentReject = async id => {
  const a = D.agents[id]; if (!a) return; const why = F('rr', '许可证不清晰');
  if (a.upReq) { await patch('agents', id, { upReq: null }); notify('agent', id, '升级未通过', `原因：${why}。原来的认证不受影响。`); }
  else { await patch('agents', id, { cert: 'rejected', certNote: why }); notify('agent', id, '认证未通过', `原因：${why}。请重新提交。`); }
  closeSheet(); toast('已驳回');
};
/* ================= 第六批：运营能停用账号 · 双向举报 · 求职者退出报名 ================= */
const banMsg = '账号已被平台停用，请联系平台运营';
const isBanned = () => { const x = sess.role === 'agent' ? A() : sess.role === 'ent' ? E() : null; return !!(x && x.banned); };

/* 举报某一家（企业举报中介 / 中介举报企业），运营在“举报与申诉”里处理 */
SHEETS.reportWho = s => {
  const isE = s.kind === 'ent', x = (isE ? D.ents : D.agents)[s.id]; if (!x) return '<h2>找不到对方</h2>';
  const reasons = isE ? [['拖欠工资', '拖欠工资 / 克扣'], ['不实', '岗位信息不实'], ['联系不上', '联系不上'], ['其他', '其他']] : [['收费', '向求职者收费 / 押金'], ['不实', '虚报、冒充'], ['放鸽子', '总是放鸽子'], ['其他', '其他']];
  return `<h2>举报${isE ? '这家企业' : '这家中介'}</h2><div class="hint">${esc(x.name)}。平台会核查，处理结果会通知你。对方不会知道是谁举报的。</div>
  ${opts('wreason', reasons, reasons[0][0])}${fld('补充说明（选填）', 'wtext', { area: 1, rows: 3, ph: '说一下发生了什么' })}${btn('提交举报', 'reportWhoGo', s.kind + '|' + s.id + '|' + (s.oid || ''), 'block')}`;
};
Object.assign(ACT, {
  openReportWho: a => { const [kind, id, oid] = String(a).split('|'); if ((kind === 'ent' && sess.role !== 'agent') || (kind === 'agent' && sess.role !== 'ent')) return; openSheet('reportWho', { kind, id, oid }); },
  reportWhoGo: async a => {
    const [kind, id, oid] = String(a).split('|'), me = sess.role === 'agent' ? A() : E(), x = (kind === 'ent' ? D.ents : D.agents)[id]; if (!me || !x) return;
    const reason = F('wreason', kind === 'ent' ? '拖欠工资' : '收费'), o = oid && D.orders[oid];
    await add('tickets', { type: 'report', fromRole: sess.role, fromId: me.id, fromName: me.name, targetRole: kind, targetId: id, targetName: x.name, orderId: o ? o.id : null, orderTitle: o ? o.title : '', entName: kind === 'ent' ? x.name : (o ? o.entName : ''), reason, text: F('wtext').trim(), status: 'open', createdAt: T() });
    notify('ops', 'ops', '收到举报', `${me.name} 举报了${kind === 'ent' ? '企业' : '中介'}「${x.name}」（${reason}）`);
    closeSheet(); toast('已提交举报，平台会核查');
  },
  /* 运营：停用 / 恢复账号 */
  opsBan: async a => {
    const [kind, id] = String(a).split('|'), col = kind === 'ent' ? 'ents' : 'agents', x = D[col][id]; if (!x) return;
    const on = !x.banned;
    await patch(col, id, { banned: on, bannedAt: on ? T() : null });
    if (on && kind === 'ent') for (const o of vals('orders').filter(o => o.entId === id && o.status === 'open')) await ACT.opsTakedown(o.id);
    notify(kind, id, on ? '账号已被停用' : '账号已恢复', on ? '平台核查后暂停了你的账号：不能接单、发单和报名。有疑问请联系平台运营。' : '你的账号已恢复正常使用。');
    toast(on ? '已停用' : '已恢复');
  },
  wWithdraw: async id => {
    const g = D.signups[id]; if (!g || g.phone !== (sess.worker && sess.worker.phone) || g.status !== 'signup') return;
    const o = D.orders[g.orderId] || {};
    await patch('signups', id, { status: 'withdrawn', wdBy: 'worker', wdAt: T() });
    notify('agent', g.agentId, '求职者退出了报名', `${g.name} 不想去了（${o.title || ''}），名额已空出，可以补人。`, null, false, { oid: g.orderId, chat: 'dm', aid: g.agentId });
    say(g.orderId, `${g.name} 退出了报名，名额已空出`, null, g.agentId); toast('已退出报名');
  }
});
/* 被停用的账号：不能接单、发单、发名片、报名；首页和订单页给一句提示 */
['claimGo', 'sendCardsGo', 'publishGo', 'parseGo', 'quickPublish', 'sendOrderGo', 'gaskGo'].forEach(k => {
  const f = ACT[k]; if (!f) return;
  ACT[k] = function () { if (isBanned()) return toast(banMsg); return f.apply(this, arguments); };
});
if (ACT.signupGo) { const f = ACT.signupGo; ACT.signupGo = function (cid) { const c = D.claims[cid], a = c && D.agents[c.agentId]; if (a && a.banned) return toast('这位中介暂时不能报名'); return f.apply(this, arguments); }; }
(function () {
  const cb = certBanner; certBanner = a => (a.banned ? alertBox(banMsg + '。', 'b', 'lock') : '') + cb(a);
  const vb = verifyBanner; verifyBanner = e => (e.banned ? alertBox(banMsg + '。你的订单已下架。', 'b', 'lock') : '') + vb(e);
})();

/* ================= 第五版：长按、撤回 ================= */
const RECALL_MS = 2 * 60e3;
const LP = {};
/* 通用长按：给元素加 data-lp="动作名" data-lpa="参数"，按住 0.45 秒触发，松手后不再当作点击 */
(function () {
  let tm = 0, fired = false, sx = 0, sy = 0;
  const stop = () => { clearTimeout(tm); tm = 0; };
  root0.addEventListener('pointerdown', e => {
    const t = e.target.closest('[data-lp]'); fired = false; stop(); if (!t || e.target.closest('.pdel,.rcl')) return;
    sx = e.clientX; sy = e.clientY;
    tm = setTimeout(() => { tm = 0; const f = LP[t.dataset.lp]; if (f) { fired = true; ui.lpXY = { x: sx, y: sy }; try { navigator.vibrate && navigator.vibrate(12); } catch (x) { } f(t.dataset.lpa, t); } }, 450);
  });
  root0.addEventListener('pointermove', e => { if (tm && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) stop(); });
  ['pointerup', 'pointercancel'].forEach(n => root0.addEventListener(n, () => { stop(); if (fired) setTimeout(() => { fired = false; }, 400); }));
  root0.addEventListener('contextmenu', e => { if (e.target.closest('[data-lp]')) e.preventDefault(); });
  root0.addEventListener('click', e => { if (fired) { fired = false; e.stopPropagation(); e.preventDefault(); return; } if (ui.picDel && !e.target.closest('.pdel')) { ui.picDel = null; render(); } }, true);
})();
/* 照片：长按出现“删除”，点删除直接删（不用先点开） */
LP.picDel = id => { ui.picDel = id; render(); };
Object.assign(ACT, {
  picDelOff: () => { ui.picDel = null; render(); },
  delPicNow: async id => { ui.picDel = null; await ACT.delPic(id); }
});
/* 撤回：自己发的消息 2 分钟内可撤回。撤回后对方只看到“撤回了一条消息”，原文留在平台里，运营处理举报时能查 */
function recallState(m) {
  if (!m || m.kind === 'sys' || m.recalled) return { ok: false, why: '' };
  if (!(m.role === sess.role && m.fromId === myId())) return { ok: false, why: '只能撤回自己发的消息' };
  const c = m.card || {};
  if (m.kind === 'card') {
    if (c.t === 'order' || c.t === 'loc') { /* 订单卡、位置只是分享，可撤回 */ }
    else if (c.t === 'person' && c.back) { /* 企业转回的名片，不是报名记录 */ }
    else if (c.t === 'notice' && !noticeAcks(m).length) { /* 还没人点“收到”的通知单 */ }
    else if (c.t === 'lead' && !m.taken) { /* 还没被收下的求职者线索 */ }
    else if (c.t === 'gask' && c.mode !== 'time' && c.mode !== 'money' && !asksReplied(m)) { /* 没人回复的“急需人 / 问一句” */ }
    else return { ok: false, why: c.t === 'person' ? '人选名片是报名记录，已留痕，不能撤回。报错了请在订单里点“退出”' : c.t === 'gask' && asksReplied(m) ? '已有中介回复，不能撤回' : '这类消息涉及订单变更或报名，不能撤回；需要改请重新修改订单' };
  }
  const left = m.createdAt + RECALL_MS - T();
  if (left <= 0) return { ok: false, why: '已超过 2 分钟，不能撤回' };
  return { ok: true, left };
}
const asksReplied = m => ((m.card || {}).to || []).some(aid => askState(m, aid));
SHEETS.msgMenu = s => {
  const m = D.msgs[s.id]; if (!m) return '<h2>这条消息不在了</h2>';
  const r = recallState(m);
  return `<h2>这条消息</h2><div class="grp"><div class="li"><span class="t"><b>${esc(m.kind === 'card' ? '[' + ((m.card || {}).title || '卡片') + ']' : m.img ? '[图片]' : m.text).slice(0, 60)}</b><span>${hm(m.createdAt)} 发出</span></span></div></div>
  ${r.ok ? btn('撤回（还剩 ' + Math.max(1, Math.ceil(r.left / 1000)) + ' 秒）', 'recall', m.id, 'bad block') + '<div class="hint">撤回后对方只看到“撤回了一条消息”。平台会留存原文，遇到举报时运营可以核查。</div>' : `<div class="alert i">${ic('info', 18)}<div>${esc(r.why || '这条消息不能撤回')}</div></div>`}
  ${btn('关闭', 'closeSheet', null, 'sec block')}`;
};
LP.msgMenu = id => openSheet('msgMenu', { id });
Object.assign(ACT, {
  recall: async id => {
    const m = D.msgs[id], r = recallState(m);
    if (!r.ok) { if (ui.sheet) closeSheet(); return toast(r.why || '不能撤回'); }
    await patch('msgs', id, { recalled: true, recalledAt: T(), recBy: myId() });
    const nid = m.ch === 'dm' ? (sess.role === 'ent' ? `msg-${m.oid}-dm-agent-${m.aid}` : `msg-${m.oid}-dm-ent-${m.aid}`) : null;
    if (nid && D.notices[nid] && !D.notices[nid].read) await patch('notices', nid, { body: '对方撤回了一条消息' });
    if (m.ch !== 'dm') members(m.oid).forEach(a => { const n = D.notices[`msg-${m.oid}-pub-${a}`]; if (n && !n.read) patch('notices', n.id, { body: '企业撤回了一条消息' }); });
    if (ui.sheet) closeSheet(); toast('已撤回');
  },
  reedit: id => { const m = D.msgs[id]; if (!m || !m.text) return; ui.form.cmsg = m.text; render(); const el = document.getElementById('f-cmsg'); if (el) el.focus(); }
});

