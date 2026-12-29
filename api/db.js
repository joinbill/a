'use strict';
/**
 * 演示用的云端数据接口（Vercel 无服务器函数）。
 * 数据放在 Upstash Redis（Vercel 市场里一键添加）。没有配置 Redis 时，接口会告诉页面“没有云端存储”，
 * 页面就退回到“只存在本机浏览器”的模式，所以不配也能打开、能玩。
 *
 * 数据结构（NS 默认 zj）：
 *   {NS}:c:{集合名}   哈希，字段 = 文档 id，值 = 文档 JSON
 *   {NS}:vers         哈希，字段 = 集合名，值 = 该集合的版本号（每次有写入就 +1）
 *   {NS}:ver          整数，全局版本号（页面每次轮询只读这一个，没变化就不再读别的，省额度）
 *
 * 注意：这是演示环境，接口没有登录。任何打开这个网址的人都能读写演示数据，
 * 所以不要往里面填真实的姓名、手机号、身份证件。
 */
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
const NS = (process.env.DB_NS || 'zj').replace(/[^A-Za-z0-9_-]/g, '') || 'zj';

const COLS = new Set(['agents', 'ents', 'orders', 'claims', 'signups', 'statements', 'notices', 'priceReqs', 'tickets', 'msgs', 'blocks', 'people', 'replies', 'follows', 'media', 'xfers', 'logs', 'looks', 'watches', 'gmem', 'gmsgs', 'greqs', 'invites', 'meta']);
const ID_RE = /^[A-Za-z0-9_\-.:@]{1,160}$/;
const MAX_OPS = 200;
const MAX_DOC = 300 * 1024; // 单个文档上限（照片已在页面里压到 150KB 以内）

async function redis(cmds) {
  const r = await fetch(URL_.replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error('redis http ' + r.status);
  const arr = await r.json();
  return arr.map(x => { if (x && x.error) throw new Error('redis ' + x.error); return x ? x.result : null; });
}
const pairs = a => {
  if (!a) return {};
  if (!Array.isArray(a)) return a;
  const o = {};
  for (let i = 0; i + 1 < a.length; i += 2) o[a[i]] = a[i + 1];
  return o;
};
const num = x => { const n = parseInt(x, 10); return Number.isFinite(n) ? n : 0; };
const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
const bodyOf = req => {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  return b && typeof b === 'object' ? b : null;
};

async function handleGet(req, res) {
  const q = req.query || {};
  if (q.ping) {
    if (!URL_ || !TOKEN) return res.status(200).json({ ok: true, store: false });
    try { await redis([['PING']]); return res.status(200).json({ ok: true, store: true }); }
    catch (e) { return res.status(200).json({ ok: true, store: false, error: 'redis' }); }
  }
  if (!URL_ || !TOKEN) return res.status(503).json({ ok: false, store: false });

  const cgv = q.gv === undefined ? -1 : num(q.gv);
  let cvers = {};
  if (q.vers) { const v = parse(q.vers); if (v && typeof v === 'object') cvers = v; }

  // 先读全局版本；没变就直接返回（每次轮询只花 1 条命令）
  const [gvRaw] = await redis([['GET', NS + ':ver']]);
  const gv = num(gvRaw);
  if (gv === cgv) return res.status(200).json({ ok: true, same: true, gv });

  const [versRaw] = await redis([['HGETALL', NS + ':vers']]);
  const vers = pairs(versRaw);
  const want = Object.keys(vers).filter(c => COLS.has(c) && String(vers[c]) !== String(cvers[c]));
  const cols = {};
  if (want.length) {
    const out = await redis(want.map(c => ['HGETALL', NS + ':c:' + c]));
    want.forEach((c, i) => {
      const h = pairs(out[i]), m = {};
      Object.keys(h).forEach(id => { const d = parse(h[id]); if (d && typeof d === 'object') m[id] = d; });
      cols[c] = m;
    });
  }
  const vout = {};
  Object.keys(vers).forEach(c => { vout[c] = num(vers[c]); });
  return res.status(200).json({ ok: true, gv, vers: vout, cols });
}

async function handlePost(req, res) {
  if (!URL_ || !TOKEN) return res.status(503).json({ ok: false, store: false });
  const b = bodyOf(req);
  if (!b || !Array.isArray(b.ops)) return res.status(400).json({ ok: false, error: 'bad body' });
  if (b.ops.length > MAX_OPS) return res.status(400).json({ ok: false, error: 'too many ops' });

  const ops = [];
  for (const o of b.ops) {
    if (!o || !COLS.has(o.c) || typeof o.id !== 'string' || !ID_RE.test(o.id)) return res.status(400).json({ ok: false, error: 'bad op' });
    if (o.op !== 'set' && o.op !== 'update' && o.op !== 'delete') return res.status(400).json({ ok: false, error: 'bad op' });
    if (o.op !== 'delete') {
      if (!o.data || typeof o.data !== 'object' || Array.isArray(o.data)) return res.status(400).json({ ok: false, error: 'bad data' });
      if (JSON.stringify(o.data).length > MAX_DOC) return res.status(413).json({ ok: false, error: 'doc too large' });
    }
    ops.push(o);
  }
  if (!ops.length) return res.status(200).json({ ok: true });

  // update 需要在服务器上合并：先读出这些文档当前的样子
  const key = o => o.c + '/' + o.id;
  const cur = new Map(); // key -> 对象 | null
  const needRead = [];
  const seen = new Set();
  for (const o of ops) {
    const k = key(o);
    if (seen.has(k)) continue;
    seen.add(k);
    if (o.op === 'update') needRead.push(o);   // 该文档第一次出现就是 update，才需要读
  }
  if (needRead.length) {
    const got = await redis(needRead.map(o => ['HGET', NS + ':c:' + o.c, o.id]));
    needRead.forEach((o, i) => cur.set(key(o), got[i] ? parse(got[i]) : null));
  }
  const touched = new Map(); // key -> {c,id}
  for (const o of ops) {
    const k = key(o);
    touched.set(k, { c: o.c, id: o.id });
    if (o.op === 'set') cur.set(k, o.data);
    else if (o.op === 'delete') cur.set(k, null);
    else cur.set(k, Object.assign({}, cur.get(k) || {}, o.data));
  }
  const cmds = [];
  const cols = new Set();
  touched.forEach((t, k) => {
    const v = cur.get(k);
    cols.add(t.c);
    if (v === null || v === undefined) cmds.push(['HDEL', NS + ':c:' + t.c, t.id]);
    else cmds.push(['HSET', NS + ':c:' + t.c, t.id, JSON.stringify(v)]);
  });
  cols.forEach(c => cmds.push(['HINCRBY', NS + ':vers', c, '1']));
  cmds.push(['INCR', NS + ':ver']);
  const out = await redis(cmds);
  return res.status(200).json({ ok: true, gv: num(out[out.length - 1]) });
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') return await handleGet(req, res);
    if (req.method === 'POST') return await handlePost(req, res);
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'method' });
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'server' });
  }
};
