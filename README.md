# 少年创想家官网

正式网址 [youngmakers.com.cn](https://youngmakers.com.cn/)。该域名已绑定到本仓库的 GitHub Pages。

GitHub Pages 发布 `main` 分支根目录。通过 Codex 或 Git 修改时，将验证过的改动推送或合并到 `main`，GitHub Pages 会自动部署。活动列表在 `data/past-events.json`，单场详情在 `data/events/<slug>.json`，现场照片位于 `assets/events/`，站内作品位于 `works/`。

页面源码、技术文档和静态构建命令见 [source 分支](https://github.com/xuquanjun1-lab/young-makers/tree/source)。重新构建发布文件时，保留已有的活动数据、素材、作品以及 Pages 生成的 `CNAME`。

首页把样式、基础交互、鱼群、品牌粒子和活动摘要嵌入 HTML，减少首次访问的串行下载。修改 `site.css`、`site.js`、`course.js`、`particles.js`、`events-list.js`、`media.js`、组件或活动数据后，运行 `node refresh-home.mjs`，并提交生成的 HTML。`node refresh-home.mjs --check` 检查首页与活动页是否同步。静态站的近期活动与往期活动都使用随部署更新的快照，不再重复请求 JSON；有独立数据服务的非静态环境保留后台读取。

默认首屏使用轻量 Canvas 品牌粒子，滚动进入动画使用浏览器原生 API；课程弹窗、练习输入和滑块无需额外下载框架。`?intro=1` 可查看原开场，`?hero=glass` 保留原玻璃效果。屏幕外和后台页的粒子会暂停；手机鱼群数量较少。不要把大型可选动画脚本放回页面的 `defer` 队列，否则慢文件会推迟 DOMContentLoaded。

`media.js` 将屏幕外图片推迟到距离视口 240px 时请求。活动卡优先使用 `thumbnail`；相册使用每张照片的 `preview`（最长边 800px WebP），点击放大仍使用 `src` 原图。新增照片时同时提供预览和原始尺寸，避免列表下载全尺寸图片。

`live/` 的隐藏图片使用懒加载，视频点击后才下载，实验室进入对应章节时才加载。`live/lab.html` 的识字引擎、内置 WASM worker 和中文数据包保存在 `live/ocr/`，仅点击“识别题干”时请求，仍在浏览器本地处理照片。不要重新把引擎与语言包编码进 HTML。

验证命令：`node refresh-home.mjs --check`、`node test-performance.mjs`。后者约束首屏 gzip 体积、基础脚本依赖、内嵌脚本语法、活动数据同步、相册预览大小和 OCR 按需加载。发布后还需在电脑和手机验证课程弹窗、活动筛选、相册放大及实验室识字。

GitHub Pages 仍使用原托管与域名配置。跨境网络延迟需通过面向国内访客的静态托管/CDN 进一步解决；代码优化不保证所有运营商、所有地点都达到相同耗时。
