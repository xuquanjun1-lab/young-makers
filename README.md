# 少年创想家官网

面向青少年的 AI 实践课程官网。正式网址 [youngmakers.com.cn](https://youngmakers.com.cn/)。

更新日期 2026-12-12。

| 需求 | 命令或位置 |
| --- | --- |
| 365 天 AI 家庭学习系统 | 首页「我们的课程」第二项，正文和 50 个课位在 `site/public/index.html` 的 `data-detail="community"`。口径来自团队飞书 V2 大纲 2026-12-11 版本，课程分批开放。 |
| 365 课程海报 | `site/public/assets/community/` 内 4 张 JPG，正文后展示，可点击查看原图。3 张 935×1683、1 张 1280×1599，sRGB，原图等比展示。 |
| 官网客服微信 | `site/public/assets/wechat-support-card.jpg`，888×1131，sRGB。联系区、首页作品想法、课程咨询和二维码下载共用许老师客服名片。 |
| 修改官网 | `site/public/index.html`、`site.css`、`site.js`，活动详情为 `event.html`、`event.js` |
| 本地静态预览 | `npm run build:static`，再运行 `python3 -m http.server 8767 --bind 127.0.0.1 -d dist/static`，Chrome 打开 [127.0.0.1:8767](http://127.0.0.1:8767/) |
| 离线 HTML | `node site/build-demo.mjs` 生成 `site-demo.html` 和 `event-demo.html`，另有 `preview/` 副本 |
| 国内静态服务器 | `npm run build:static` 后，把 `dist/static/` 的全部内容部署到站点根目录 |
| 飞书接口 | `npm run build` 生成 Worker 的 `dist/server/index.js`，服务端配置见 [飞书接入](docs/FEISHU.md) |
| 首屏品牌标（粒子 / 玻璃） | 源码 `site/components/hero-object/`，说明见其 [README](site/components/hero-object/README.md)；`node site/build-hero-object.mjs <含 three 与 esbuild 的 node_modules>` 重建 `site/public/components/hero-object/bundle.js`。`?hero=glass` 切玻璃版 |

静态构建将样式、图片和脚本拆开传输。HTML 可使用 `Cache-Control: no-cache`，CSS 和 JS 带内容版本参数，发布时保持资源目录结构，并为文本资源开启 gzip 或 Brotli。离线单文件包含完整资源，适合本地分享。静态官网展示内置活动内容，团队活动表需要 Worker 部署和真实授权。

## 一日营现场入口

截至 2026-11-27，11 月 28 日场次可从[官网活动区](https://youngmakers.com.cn/#events)或[活动详情](https://youngmakers.com.cn/event.html?slug=camp-2026-11-28)打开。资料链接和收件表单在 `site/public/event.html`，卡片排期在 `site/public/site.js`。官网负责指引，飞书问卷收取作品附件。学员填姓名、作品名并上传附件。WorkBuddy 帮忙准备文件并优先保存到桌面，无法写入时改存「下载」。学员从浏览器以访客身份提交。老师从飞书问卷的「收集结果」查看记录。

11 月 28 日活动新增「创作角色探索问卷」，由飞书收答，入口在课程资料之前。

## 发布与域名

源码与发布文件均位于 [young-makers](https://github.com/xuquanjun1-lab/young-makers)。`source` 是开发分支，`main` 根目录存放静态发布文件。正式域名的 GitHub Pages 绑定仍待切换。自定义域名通过仓库 Pages 配置关联，发布时保留 `CNAME`。本地源码与远端发布分支曾使用不同历史，先核对目标分支和站点产物再更新。最新验证记录见 [交接](docs/HANDOFF.md)。

切换国内托管前，先用新服务的预览地址检查首屏、客服微信二维码和活动返回，再根据新托管方要求变更 DNS 和 HTTPS。

## 开发入口

先读 [AGENTS.md](AGENTS.md)。网页视觉以 [设计基线](docs/DESIGN.md) 为准，技术选择查 [动效组件台账](docs/MOTION-LIBS.md) 和 [前端工作流](docs/FRONTEND-WORKFLOW.md)，部署形态见 [技术架构](docs/ARCHITECTURE.md)。
