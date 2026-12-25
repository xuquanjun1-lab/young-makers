# 少年创想家官网

正式网址 [youngmakers.com.cn](https://youngmakers.com.cn/)。该域名已绑定到本仓库的 GitHub Pages。

GitHub Pages 发布 `main` 分支根目录。通过 Codex 或 Git 修改时，将验证过的改动推送或合并到 `main`，GitHub Pages 会自动部署。活动列表在 `data/past-events.json`，单场详情在 `data/events/<slug>.json`，现场照片位于 `assets/events/`，站内作品位于 `works/`。

页面源码、技术文档和静态构建命令见 [source 分支](https://github.com/xuquanjun1-lab/young-makers/tree/source)。重新构建发布文件时，保留已有的活动数据、素材、作品以及 Pages 生成的 `CNAME`。

首页把样式、开场、鱼群和往期活动摘要嵌入 HTML，方便慢网直接显示。修改 `site.css`、`site.js`、玻璃或鱼群组件、`data/past-events.json` 后，在仓库根目录运行 `node refresh-home.mjs`，将生成的 HTML 一并提交。用 `node refresh-home.mjs --check` 核对生成内容。首页仍会在后台读取活动数据，保持与线上列表同步。

加载优化：`media.js` 将屏幕外图片推迟到距离视口 240px 时请求；活动列表优先使用 `thumbnail`，详情继续使用高清素材。开场首次访问保留，当前会话再次进入时跳过。活动页内嵌样式、脚本和已发布活动数据，减少慢网下的串行请求。修改 `media.js`、`event.js`、`data/events/*.json` 后也要运行 `node refresh-home.mjs`；`--check` 同时检查首页与活动页生成内容。
