#!/usr/bin/env node
/* 把 src/ 里的页面代码、演示数据和数据适配器拼成 public/index.html（一个自包含的页面）。
 * 纯 Node，没有任何依赖。Vercel 部署时会自动运行它（见 vercel.json）。 */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const S = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const FILES = ['app.js', 'v5.js', 'v6.js', 'v7.js', 'v8.js', 'v9.js', 'v10.js', 'v11.js', 'v12.js', 'v13.js', 'v14.js', 'v15.js', 'v16.js', 'v17.js', 'v18.js', 'v19.js', 'v20.js', 'v21.js', 'v22.js', 'v23.js', 'v24.js', 'v25.js', 'v26.js', 'v27.js', 'v28.js', 'v29.js', 'v30.js', 'v31.js', 'v32.js', 'v33.js', 'v34.js', 'v35.js', 'v36.js', 'v37.js', 'v38.js', 'v39.js', 'v40.js', 'boot.js'];

let head = S('head.html');
const m = head.match(/<title>([\s\S]*?)<\/title>/);
const title = m ? m[1].trim() : '中介招聘平台';
head = head.replace(/<title>[\s\S]*?<\/title>\s*/, '');

const app = FILES.map(S).join('\n');
const adapter = S('db-adapter.js');
for (const [n, code] of [['app', app], ['adapter', adapter]]) {
  if (/<\/script/i.test(code)) throw new Error(n + ' 里含有 </script，会截断页面');
}
const seed = JSON.stringify(JSON.parse(S('seed.json'))).replace(/</g, '\\u003c');

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#06AE56">
<meta name="robots" content="noindex,nofollow">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="中介招聘">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" href="/icon-192.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<title>${title}</title>
<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px/1.4 system-ui,-apple-system,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style>
${head}
<div id="root"></div>
<script id="seed-data" type="application/json">${seed}</script>
<script>
${adapter}
</script>
<script>
${app}
</script>
</body>
</html>
`;
fs.mkdirSync(path.join(root, 'public'), { recursive: true });
fs.writeFileSync(path.join(root, 'public', 'index.html'), html);
console.log('build ok: public/index.html ' + Buffer.byteLength(html) + ' bytes');
