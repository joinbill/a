# 中介招聘平台 · 第五版测试站

面向中介的招聘平台原型：企业发单、中介接单报人、求职者只对接自己的中介；钱、工资、费用都在线下，平台不碰钱。
这个仓库是**可以直接上线给人体验的测试站**，一个网页，手机和电脑都能打开。

> ⚠️ 这是公开的演示环境，**没有登录**。任何拿到网址的人都能看到和修改里面的演示数据。
> 请不要填真实的姓名、手机号、身份证件照片。

## 三分钟上线（Vercel）

1. 打开 <https://vercel.com/new>，用 GitHub 登录，选 **Import** 这个仓库（`joinbill/a`）。
2. 配置页里什么都不用改（框架选 **Other**，`vercel.json` 已经写好了构建命令和输出目录），点 **Deploy**。
3. 一分钟后得到一个 `https://xxx.vercel.app` 网址，手机上直接打开就能用。

这时候数据**只存在每个人自己的浏览器里**（换手机、换电脑看不到彼此的数据），适合一个人先看看。

### 想让多台设备共享同一份数据（推荐）

要体验“企业在电脑上发单、中介在手机上马上收到”，需要一个云端存储，免费就够：

1. Vercel 项目页 → **Storage**（或 Marketplace）→ 添加 **Upstash Redis**（免费档），区域选离你近的（新加坡 / 东京）。
2. 创建后点 **Connect Project**，选这个项目。Vercel 会自动加上 `KV_REST_API_URL` 和 `KV_REST_API_TOKEN` 两个环境变量。
3. 回到 **Deployments**，对最新一次部署点 **Redeploy**。
4. 打开网址，页面里“测试路线”处会写“数据保存在云端，所有设备和窗口约 3 秒内同步”。

建议同时在 **Settings → Functions → Function Region** 选 Hong Kong 或 Singapore，国内访问更快。

## 怎么玩

- 顶部切换 **中介 / 企业 / 求职者 / 运营** 四个身份，一个人可以用两台设备分别扮演两方。
- 运营端可以“快进时间”“恢复初始演示数据”，玩乱了随时重来。
- 手机上用浏览器菜单里的“添加到主屏幕”，会像 App 一样全屏打开。

## 已知限制（测试站，不是正式版）

- 没有真正的登录和权限校验，身份切换是演示用的；正式版要在服务器上校验每一次操作。
- 微信通知、短信、实名核验、电子签都是**模拟**的。
- 数据接口没有限流，也没有防刷；只适合小范围试用。
- 在中国大陆，`vercel.app` 域名有时打不开或很慢。要稳定访问，请在 Vercel 里绑定自己的域名。
- Upstash 免费档有每月命令数上限；页面在前台时每约 2.5 秒查一次（没有变化只花 1 条命令），切到后台会停。

## 目录

```
api/db.js          云端数据接口（Vercel 函数，读写 Upstash Redis；没配 Redis 时自动告诉页面退回本机模式）
src/               页面源码（head.html 样式 + app.js、v5.js … v15.js 功能，按顺序拼接）
src/db-adapter.js  数据适配器：云端模式 / 本机模式（IndexedDB）二选一
src/seed.json      初始演示数据
tools/build.js     把 src/ 拼成 public/index.html（Vercel 部署时自动运行）
tools/dev.js       本地预览：node tools/dev.js → http://localhost:3000
public/            网页、图标、manifest
```

改了 `src/` 里的文件后，运行 `node tools/build.js` 重新生成 `public/index.html`，提交并推送，Vercel 会自动重新部署。

本地想试云端模式：先设置 `UPSTASH_REDIS_REST_URL` 和 `UPSTASH_REDIS_REST_TOKEN` 两个环境变量，再运行 `node tools/dev.js`。

## 上线正式版前必须做的事

见项目文档《12-09更新与讨论结论》：服务器端权限校验、真实的登录与实名、短信/微信对接、数据保存期限（请律师确认）、反欺诈与限流。
