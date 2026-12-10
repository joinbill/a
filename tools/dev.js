#!/usr/bin/env node
/* 本地预览：node tools/dev.js  →  http://localhost:3000
 * 没设置 Redis 环境变量时是“本机模式”；设置了 UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN 就是“云端模式”。 */
const http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
const handler = require('../api/db.js');
const PUB = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  const u = url.parse(req.url, true);
  if (u.pathname === '/api/db') {
    let raw = '';
    req.on('data', c => raw += c);
    req.on('end', () => {
      req.query = u.query;
      try { req.body = raw ? JSON.parse(raw) : undefined; } catch (e) { req.body = undefined; }
      res.status = c => { res.statusCode = c; return res; };
      res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      handler(req, res);
    });
    return;
  }
  let f = path.join(PUB, u.pathname === '/' ? 'index.html' : u.pathname);
  if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end('not found'); }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
