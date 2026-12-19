## 2026-11-30 晚（续 6）活动页细修：11-22 封面换合照 + 照片被拉伸的根因

**用户反馈**：① 11-22 的封面别用 PPT 首页，用图集里那张合照；② 28 号图集里有的竖图被拉成横图、横图被压成竖图，「不能擅自改图片比例」。

**封面（11-22）**：从 20 张现场照里挑出合照 `photo-15.jpg`（1600×900，孩子们在「热烈欢迎」屏前比耶，构图最正；`photo-09` 是竖幅合影但上方三分之一全是天花板，不适合当封面）。`data/events/camp-2026-11-22.json` 的 `cover` 与 `data/past-events.json` 里这一场的 `cover` 都指向 `photo-15.jpg`，首页卡片与活动页顶部视频卡同时生效；`renderGallery(event, poster)` 会把 poster 那张从图集里跳过，所以不会出现同一张图两次，图集从 20 张变 19 张。

**比例问题根因**：照片墙的宽高比是 JSON 里的 `w/h` 写死成 inline `aspect-ratio` 的。生成时用 `sips -Z 1600` 转图、`sips -g pixelWidth/pixelHeight` 读尺寸——**sips 读的是旋转前的原始像素**，而手机竖拍照片带 EXIF 方向标记，浏览器会先转 90° 再显示。于是同一张图：JSON 里 1600×1200，浏览器 `naturalWidth/naturalHeight` 是 1200×1600，宽高比正好反了，页面就按 1.33 去撑一张 0.75 的竖图 → 竖图被拉宽。三场共 7 张中招（22 两张、28 五张），29 恰好没有。

**改动**
- `site/tools/build-events-from-base.mjs`：`placePhoto()` 从 sips 换成 `magick -auto-orient -strip -resize '1600x1600>' -quality 82`，再用 `identify -format '%w %h'` 读宽高——方向烧进像素，读到的就是浏览器看到的。另加 `.override.json` 支持（`cover/summary/body/channelsUrl/articleUrl`），避免下次重跑把手工换的封面刷回 PPT。
- 新建 `site/tools/fix-photo-orientation.mjs`：就地修已生成的场次，`-auto-orient -strip` 重写文件并按真实尺寸回写 JSON 的 `w/h`，不重新下载。
- `data/events/camp-2026-11-22.override.json`：固定 `cover` = 合照。

**验证**
- 三场逐张比对 `naturalWidth/naturalHeight` 与显示框宽高比：29 的 24 张、22 的 20 张全部一致；28 的 11 张现场照一致，剩下 1 张「不一致」是顶部视频卡（`is-contain` + `object-fit:contain`，等比缩放留边，不是拉伸）。
- 首页顺序 29 → 28 → 22，22 卡片封面已是合照。
- 整页截图在 `docs/preview/2026-11-30-活动页预览/`：`11-22-封面换成合照.jpg`、`28-照片墙-比例修复.jpg`、`00-首页顺序-22封面对照.jpg`。截图脚本要先强制 `loading=eager` 并逐屏滚动，否则懒加载的图没进来，会截出空白格。

**仍未做**：线上 `main` 还是旧版；11-28 正文仍是通用两段话术（未提「太阳系工作台」「卡丁车」）；作品卡是否公开孩子真名未定。

## 2026-11-30 晚（续 5）首屏不再空等：静态品牌图占位，粒子就绪后淡入（已发布）

**用户反馈**：「刷新出网页之后，过一会儿才刷新出来（logo 才出现）」。

**原因**：粒子包 729 KB，是刻意排在 `load` 之后、空闲时才取的（`requestIdleCallback` timeout 2500ms），为了不拖首屏绘制。国内网络到 GitHub Pages 实测：HTML DOMContentLoaded 3.3s、load 9.8s，24 KB 的品牌图从 0.6s 发起到 1.4s 才下完，729 KB 的粒子包更靠后——所以中间那一段时间那块区域是完完全全的空白。

**改动（三个文件）**
- `index.html`：`#hero-object` 内加 `<img class="hero-object-poster" src="./assets/brand-wave-512.png" width="512" height="512" alt="" decoding="async">`。
- `site.css`：`.hero-object-poster` 绝对铺满宿主、`object-fit:contain`、`opacity .92`、500ms 淡出；`.hero-object[data-state="ready"] .hero-object-poster{opacity:0}`。
- `site.js`：`requestIdleCallback(load, { timeout: 2500 })` → `800`，粒子提前开始取。

**发布**：commit `5731c35`，只动 `index.html` / `site.css` / `site.js` 三个文件，`?v=` 按 sha256 前 12 位更新（`site.css?v=…`、`site.js?v=af698c823c06`），bundle 未重建。

**验证**
- 线上 390×844：0.9s 时占位图已显示（opacity 0.92），粒子 ready 后占位图 opacity 0、粒子接管，视觉上是从静态标「点亮」成粒子，没有空白期。
- 线上 1280×800：滚到第二屏再回顶部，宿主中心仍在 (640,343)，内联样式 `transform: translate(0px, 0px)`，本次改动没有回退之前的居中修复。
- 注意：无头 Chrome + SwiftShader 软渲染下 ready 要 26–44s，这是软件光栅化造成的，不代表真机；真机预计几秒。

**尚未验证**：真机 iOS Safari / 微信内置浏览器；低端安卓（4800 颗粒子）帧率。若卡，把 `PARTICLE_COMPACT.count` 再降到 3000。


## 2026-11-30 晚（续 4）首页品牌标补上手机端 + 已发布到线上

**用户反馈**：刷新线上没看到变化（当时只改了本地源码）；并要求手机端必须也有粒子标，不能只有桌面。

**先说明**：桌面端和手机端从来不是两套页面，是同一个 `index.html` + 同一套 `site.css` / `site.js`，靠 `@media` 分断点。之前手机端是「降级」：`<961px` 时 `.hero-object{display:none}` 且 `initHeroObject()` 直接 return，hover 类效果包在 `@media (hover:hover)` 里。

**这次改动**
- `site.js`：`initHeroObject()` 去掉桌面判断，所有宽度都挂载；`hero-object` 跨 960px 断点重挂（粒子数不同）；`initHeroOcean()` 的 `updateOceanLayout()` 在手机端把 `--composer-mobile-top` 整体下移「标志高度 + 46」，同时写 `--hero-grid-mobile-gap`，输入框和下面卡片区一起让开。
- `site.css`：`.hero-object` 基础样式（canvas、`data-state`）提到媒体查询外；`≤960px` 用 `left:0;right:0;margin-inline:auto` 居中、`top: calc(var(--composer-mobile-top) - 尺寸 - 40px)`，尺寸 `clamp(150px,44vw,210px)`；`.hero-grid` 手机端 gap 改读变量。
- `site/components/hero-object/index.ts`：新增 `PARTICLE_COMPACT`（4800 颗、推开半径 90、`orbit:false`）；挂载后把 canvas 的 `touch-action` 改回 `pan-y`（OrbitControls 构造时写死 `none`，手机手指落在标志上会滚不动页）；补 `pointerup/pointercancel` → 合成 `pointerleave`，否则触摸抬起后粒子以为指针还按着、回不了原位。`bundle.js` 已重建（729 KB）。
- **为什么手机端关 orbit**：开了以后在手机上拖一下就把相机拧歪，标志再也回不到正面，品牌标看起来是歪的；桌面保留 orbit（鼠标拖动才触发）。

**发布**：线上是 GitHub Pages（`main` 根目录）。只把 `site.css` / `site.js` / `index.html`（版本号）/ `components/hero-object/bundle.js` 四个文件提交到 `main`（commit `2fa50bf`），**没有**带上工作区里未验收的活动页、作品墙等改动。推送后实测 `https://youngmakers.com.cn/` 的新版本号与内容已生效。

**验证**
- 线上桌面 1280×800：滚轮下滑 720px 再回顶，`#hero-object` 中心 (640,343) 前后一致，内联样式 `transform: translate(0px, 0px)`。
- 线上手机 390×844（触屏模拟）：标志 172px 居中在 y 454，输入框顶 666，间距 40；横划标志页面不滚、竖划页面正常滚动（scrollY 129）；拖动后松手粒子回到正面形态。
- 平板 768×1024、桌面 1024/1440/1920/1000 均无重叠、滚回不位移。

**未验证**：真机 iOS Safari / 微信内置浏览器；低端安卓机的粒子性能（4800 颗 + 字符鲨鱼同时跑）。

## 2026-11-30 晚（续 3）修复首页粒子 logo 滚动后掉位；核对手机端效果

**现象**：桌面首屏中央的粒子品牌标，刷新时居中；滚到第二屏再滚回顶部，logo 往下掉约半个高度，横向仍居中，只有刷新才恢复。线上已存在（线上 `site.js` / `site.css` 的 hero 段与本地一致）。

**根因**：不是渲染内核（three / OrbitControls / 粒子模拟都没动相机和 DOM），是 GSAP 3.15 与 CSS `translate` 属性的交互。`.hero-object` 原来用 `left:50%; top:37%; translate:-50% -50%` 居中；GSAP 的滚动淡出第一次渲染时会把元素上的 translate/rotate/scale 折进自己的 transform，并且只在 `Math.round(offsetWidth/2) === Math.round(-矩阵平移量)` 时才把 `-50%` 还原成 `xPercent/yPercent`。logo 宽是 `clamp(260px, 26vw, 380px)`：1440 宽 → 374.4px 判断成立（无头 Chrome 1440 复现不出来），1280 宽 → 332.8px 取整后不相等，y 被当成普通像素，`site.js` 里 `fromTo('.hero-object', {y: 0, …})` 又把 y 钉成 0，于是竖直方向那半个高度（1280 宽时 167px）永久丢失。

**改动**（仅 2 个文件，未发布）：
- `site/public/site.css`：`.hero-object` 改为 `--hero-object-size` 变量 + `width/height` + 负 `margin` 走布局居中，去掉 `translate` 和 `aspect-ratio`；注释写明原因。
- `site/public/site.js`：`fromTo` 起止值都补 `x: 0`（居中已在布局里，GSAP 的 x/y 起点就是 0）。
- `site/components/hero-object/README.md` 「页面侧」段同步更正。

**验证**（无头 Chrome + CDP，滚轮慢滑 720px 再滑回，对比 `#hero-object` 的 `getBoundingClientRect` 与截图）：修复前 1280×800 滚回后中心 y 343 → 510（掉 167px，截图里 logo 压在输入框上）；修复后 1280×800 / 1440×790 / 1100×700 / 1920×1080 / 1000×900 五种宽度滚回后中心与初始完全一致，内联样式为 `transform: translate(0px, 0px)`。**未验证**：真机 Safari / 有 GPU 的 Chrome 的合成表现；Aha 浏览器本次视口为 0×0 无法截图，以上截图都是无头软件渲染。

**手机端（390×844，触屏模拟）核对**：① 粒子 logo 在 <961px 根本不挂载（`.hero-object{display:none}`，`initHeroObject` 直接返回），首屏那块位置被「你想做出什么?」输入框填满，所以手机端没有这个 logo、也不存在这个 bug；② 导师卡 hover 放大包在 `@media (hover: hover)` 里，触屏不生效，手机端是静态海报；③ 其它 `:hover`（导航、按钮、课程行、活动卡）在触屏上变成「点一下后保持高亮」，只是样式，不影响功能；④ 字符鲨鱼海洋触屏时鱼群不跟手指，但 `pointerdown` 有点击水花；卡片堆叠 `card-swap` 支持 pointer 拖动。结论：手机端不是「做不到」，是前面同事已经按触屏做了降级，但粒子 logo 手机端目前是空白，要不要补一个触屏版（手指推开粒子 / 自动漂浮）待用户决定。

**下一步**：用户决定是否发布（`npm run build:static` → `dist/static` 覆盖到 `main` 根，流程见 README）。本次只改了 2 个文件，发布时注意本地工作区还有大量未提交改动（活动页、作品墙等），先确认要一起带上线的内容。


## 2026-11-30 晚（续 5）11-28 视频号链接更正

28 号与 29 号各发了一条视频，此前 28 误用了 29 的链接（`AMQ1sVM72V`）。已在活动表 28 行（`reczz28fqlryW9RN`）改回 `https://weixin.qq.com/sph/A1JONJyCYA`，并同步 `data/events/camp-2026-11-28.json` 与 `past-events.json`。核对后三场卡片实际 href 分别为：29 = `AMQ1sVM72V`、28 = `A1JONJyCYA`、22 = `AwtVM1OP01`。**以后从素材行搬数据到场次时，视频号一定要逐场核对。**

## 2026-11-30 晚（续 4）首页排序修正、11-28 落地、封面不裁标题

- **排序**：`build-events-from-base.mjs` 写 `past-events.json` 时不再「插到最前」，改为按 slug 里的日期倒序；`site.js` 的 `renderEvents` 给 history 加了按 `date`（「2026年11月29日」）提取年月日的排序。现在 29 → 28 → 22，先跑哪一场都不影响。
- **11-28**：从 Base 跑出 12 张照片 + 4 件作品（彭一一每日英练 / 龚博武侏罗纪斗兽场 / 谢知益植物大战僵尸融合版 / 澳尼植物大战僵尸）。谢知益同一作品有两条记录（1785B 的壳 HTML 和 100KB 的 ZIP），脚本按提交时间保留最新的 ZIP。
- **附件重试**：一场连下十几件时飞书会偶发 `invalid_response`，`downloadAttachment` 现在重试 3 次（等待 1s、2s）。注意：重跑会先删该场 `works/`，没重试的旧版本会把作品跑丢（29 号曾从 6 件掉到 2 件，已重跑恢复）。
- **视频封面**：`renderVideo` 在图片 load 后测宽高比，<1.5 时加 `is-contain`，配合 `.event-video-card.is-contain img{object-fit:contain}`，竖版海报不再被 16:9 裁掉标题。
- **数据变化**：29 号素材又进了一批，照片 15 → 24 张，作品仍 6 件。

## 2026-11-30 晚（续 3）照片墙重做（真瀑布流）+ 整页截图工具

`renderGallery` 改为「按顺序切段 + DP 让最高列最矮」的三列瀑布流（`packColumns/buildGallery/galleryFigure`），`site.css` 的 `.event-gallery` 从 CSS columns 改成 grid 三列 + `.event-gallery-col`；每张 `<img>` 写入 `aspect-ratio`，否则未下载完时高度为 0、分配全乱（这是「末尾一大块空白」的真正原因）。新增 `site/tools/shot.mjs`（CDP `captureBeyondViewport` 整页截图，自动把 lazy 图改 eager；调试端口可能只在 `[::1]`）。预览图在 `docs/preview/2026-11-30-活动页预览/`。

## 2026-11-30 晚（续 2）两场活动页落地：11-22 / 11-29 从 Base 一条命令生成，11-29 带作品墙

**新脚本** `site/tools/build-events-from-base.mjs`（+ `tools/unzip-gbk.py`）：读「官网活动信息收集表单」的活动表 + 素材表、读「收集线下营作品」的作品表 → 照片压缩到 `assets/events/<slug>/`、作品解压托管到 `works/<slug>/wNN/` 并无头 Chrome 截封面 → 写 `data/events/<slug>.json`、更新 `data/past-events.json`。用法 / 定制点 / 过滤规则见 `docs/EVENT-WORKFLOW.md`「架构」节。

**渲染**：`event.js` 新增 `readDetail()`（先读轻索引再拉单场 JSON）和 `renderSections()`（按 `sections` 顺序排 video → text → works → photos），作品墙 `renderWorks()` 每卡 = 截图 + 「点开玩」+ 作品名 + 作者，新标签打开；`event.html` 加 `#event-sections` 容器；`site.css` 加 `.event-section-head / .event-works-grid / .event-work*`；`build-static.mjs` 复制 `works/`（optional）。

**结果**：11-29 = 视频卡 → 正文 → 6 件作品（雷霆战机 / 糖果世界 / 三角洲 / 服装设计店 / 火影忍者 3D / 一键打开mc）→ 15 张照片；11-22 = 视频卡 → 正文 → 20 张照片（作品表 0 条）。家长向简介 / 正文已写回活动表（rev 3），素材表种子行的占位文案已清空。本地 `http://127.0.0.1:8791/event.html?slug=camp-2026-11-29` 已验证桌面与 500px 宽。

**踩坑**：① Windows ZIP 路径带反斜杠，解压成带 `\` 的文件名，`unzip-gbk.py` 统一替换为 `/`；② 无头 Chrome 不开 swiftshader 时 three.js 作品截图是黑屏；③ 同事把 mp4/mov 传进「现场照片」，脚本现在跳过并提示；④ 无头 Chrome 最小窗宽约 500，390 截图是被裁的假溢出；⑤ `event.js` 原来只读 `past-events.json`，索引去掉 body/works 后页面空白——必须再拉单场 JSON。

**未做**：11-28（素材上传中）；三场都未发布，线上仍是旧版；作品表「官网展示 / 展示昵称」等隐藏字段未建；`build-recap-from-base.mjs` 旧脚本仍在（指向旧 Base，可删）。11-22 正文是我按一日营流程写的，需要用户确认。

**下一步**：用户看两场效果 → 28 号素材齐后跑同一条命令 → 决定是否发布 → 发布按 README 流程（`dist/static` 覆盖到 `main` 根）。


用户改口：不要「同事填表 → 固定模板自动渲染」，要「表单只做收件箱，每场由智能体定制版式」。设计写进 `docs/EVENT-WORKFLOW.md`「工作模式」节（表单收 → 智能体编 → 确认发；`event.js` 改按 `sections[]` 渲染）。

**授权排查**：lark-cli 当前身份最初为「小许呀」（企业租户 `1a5e80b4…`），读「少年创想家官网内容」Base（`LIe4b…`，my.feishu.cn 个人租户）全部 91403；本机 `~/.lark-cli` 本地档（11-21 登录）token 已失效（99991668）。用户重新登录后身份变为「飞书用户7599ML(宝剑 Killian)」（`ou_f4c2a49a…`），它名下有「问卷」`MbMxbLX9…`（作品表）和「Form」`JyqpbF8V…`（天赋测评），但 `LIe4b…` 仍 91403 且网盘搜不到 → 该 Base 不在用户当前账号下。

**落地（全部在用户账号下，`fcnulw7a3y1f.feishu.cn` 租户）**：
- 改名：Base「问卷」→「收集线下营作品」（表→「作品」），Base「Form」→「天赋报告」（表→「答卷」）。脚本均按 ID 引用，不受影响。
- 新建 Base「官网活动信息收集表单」`S2hGbKT9VazCxys6sWkcfSocnIg`：表「活动素材」`tblyVcVt2Sz0IPZD`（所属活动 / 现场照片 / 视频号链接 / 文案 / 家长反馈截图 / 孩子作品截图 / 备注 / 整理状态 / 提交时间 / 提交人）；表单「交活动素材」`vew4GIJIcq`，7 题、仅「哪一场活动」必填，分享 = anyone + require_login，链接 https://fcnulw7a3y1f.feishu.cn/share/base/shrcnI1xph3hRo5tb4U0T5ESfnb ；表「活动」`tblpOla1ylzCMDwZ` 重建 11-22 / 11-28 / 11-29 三行（11-22 带封面）。
- 种子：活动素材 3 行（11-28：9 张照片 + 文案 + 视频号；11-29：视频号；11-22：封面 + 视频号），整理状态「待整理」。

**未验证**：同事用自己账号打开表单并上传附件；表单在手机飞书的显示；新 Base 的 `build-recap-from-base.mjs` 坐标未改（仍指旧 Base）。

**文档**：`EVENT-WORKFLOW.md`（工作模式 + 飞书资产表）、`接手说明` 第 0 节、`FEISHU.md` 顶部过时提示、`研究记录/…/06_后台分场次整理.md`、`作品收集/README.md`。

## 2026-11-30 晚 接手：活动页 v2 架构（推文 + 作品墙 + 相册），只写文档未改代码

老板新需求：活动点进去要「完整」——每个孩子的作品截图、点开能直接玩、现场照片、推文文字。用户问是否必须做后端、是否需要腾讯云服务器。

**结论**：不做后端。作品 = 孩子交的 HTML/ZIP（官网直接托管到 `works/<slug>/<作品id>/`）或外部链接；推文 = 活动表「活动正文」文字 + 公众号链接；全部是静态文件。后端只在登录 / 付费 / 评论 / 审核流出现时才需要。腾讯云只有 DNSPod 解析记录，仓库里没有任何服务器；静态站不需要服务器，「服务器」≠「后端」。

**核对素材**（`lark-cli --as user` 读作品表 `tblwLLMIkgGVutx0`，16 条）：11-22 作品 0 条；11-28 9 条中 5 条可展示，另 2 条作者写「不想展示」「我不想展示!!!」、1 条「不想上传」、1 条测试、1 条壳文件；11-29 7 条中 6 条可用（1 条空记录）。活动表三场均已发布；11-22 仅封面，11-29 无照片。

**产出**：`docs/EVENT-WORKFLOW.md` 重写为 v2 设计（两张表 → `build-events.mjs` → 每场一个 `data/events/<slug>.json` + 照片 + 解压作品；版式、JSON 结构、作品托管安全规则、隐私红线、作品表要补的 4 个隐藏字段、自动化路线、开工前需用户提供的素材清单）；`docs/接手说明-活动素材流.md` 加第 0 节与待办 0；`docs/ARCHITECTURE.md` 加 v2 段。

**未做 / 未验证**：未改 `event.js`、未建飞书字段、未发布；作品表所在租户未确认（影响以后 CI 一个应用读两张表）；三场页面等用户给照片和推文文字后开工。

**下一步**：作品表补「作品链接 / 作品截图 / 官网展示 / 展示昵称」并从表单隐藏 → 写 `build-events.mjs` → `event.js` 加作品墙与推文区 → 三场验收 → 用户定线上策略后发布。

## 2026-11-28 晚 发布：活动改成 11 月 28–29 日两场

用户要「明天来的孩子也能领资料、交作品、填问卷」，所以活动从单日改成两场。改 `site/public/site.js` 的 `CAMP_DAY`（标题「11 月 28–29 日 · 青少年 AI 线下一日营（两场）」、`end` 推到 11-30、summary 加「两天各一场，任选一天来」），`event.html` 的 meta / h1 / summary 与问卷段加「两场都可以填，填过一次就不用再填」，`event.js` 的 `document.title` 同步。

发布分支 `main` 为 `577eaad`，Pages 构建 `built`。线上已验证 `https://youngmakers.com.cn/event.html?slug=camp-2026-11-28&v=577eaad` 含「11 月 28 日 — 29 日 · 两场」「（两场）」「两场都可以填」，`site.js?v=31790d187fb2` 的卡片标题为「11 月 28–29 日 · 青少年 AI 线下一日营（两场）」，首页 200。

**发布时剔掉的部分**：工作区里未定稿的首屏粒子品牌标（`hero-object` 的 `data-src`、`<div id="hero-object">`、`assets/brand-wave-512.png`、`components/hero-object/` 整包）没有随这次发布上线，线上首页中间仍是空的；`site.css` 里那段 `.hero-object{display:none}` 无害，已随包发出。`course-community.html` / `course-growth.html` 仍排除。下次要发品牌标时，记得把这三处一起放回去。

问卷文案同步成 28 题（18 情境 + 6 任务），与飞书表单一致。

## 2026-11-28 首屏中间加品牌标（粒子 / 玻璃，未发布）

用户反馈：首页中间（左文案、右作品堆之间）是空的，想把 logo 放大一点做成 LeiBox「玻璃物体」或粒子效果放中间。本地已做完，**未提交、未发布**，线上无变化。

**做法**：LeiBox 目录里的「玻璃物体」「粒子物体」是上游 [Canvas UI](https://canvasui.dev/docs/components/glass-object) 的引用（MIT + Commons Clause，不可再分发，按文档 copy source）。从文档页提取 Vanilla 版源码放到 `site/components/hero-object/`（`ParticleObjectVanilla.ts`、`GlassObjectVanilla.ts`，只改了玻璃的 `RASTER_SIZE` 256→512），加薄封装 `index.ts`（`window.HeroObject.mount`），用 esbuild 连 three.js 0.187 打成 IIFE：`site/public/components/hero-object/bundle.js`（729 KB，gzip 前体积；重建命令 `node site/build-hero-object.mjs <node_modules>`，three 与 esbuild 不在仓库里）。素材 `assets/brand-wave-512.png` 由品牌矢量 SVG 导出。

**接入**：`index.html` 在 `.hero-sticky` 内加 `#hero-object`；`site.js` 新增 `initHeroObject()`：仅 ≥961px，`load` 后 `requestIdleCallback` 懒加载，默认粒子，`?hero=glass` 切玻璃；`site.css` 的 `.hero-object` 绝对定位居中（`top:37%`，宽 `clamp(260px,26vw,380px)`），用 `translate` 居中以兼容 GSAP 滚动淡出（改为 `fromTo` 固定起点，否则挂载前的 opacity 0 会被 GSAP 当起始值导致永远不显示——这次踩到了）。`build-static.mjs` 白名单加了 bundle 与 PNG；`build-demo.mjs` 把 bundle 内联为 `#offline-hero-object`。

**验证**：`node --check`、`npm run build:static`、`node site/build-demo.mjs` 通过。Aha 浏览器 1280 实看：粒子版与玻璃版都出图（`data-state=ready`），滚动 480px 时品牌标与 `.hero-grid` 同步淡到 opacity 0.18；1440（iframe 等比包裹）两版居中不压文案和作品堆；390 / 768 下不挂载、无横向溢出；离线单文件 `site-demo.html` 也能挂载。**未验证**：真机与微信内置浏览器、低端机帧率、`prefers-reduced-motion` 实机表现、headless Chrome 截图（虚拟时间下 idle 回调不跑，截不到）。另一个已知点：three 的 DRACOLoader 在模块顶层用 `import.meta.url`，IIFE 里要用 esbuild `define` 给一个脚本地址，否则加载即抛 Invalid URL。

**待用户定**：默认用粒子还是玻璃（当前默认粒子）；要发布的话按 README 流程走。

## 2026-11-27 长期课接入官网（AI少年创想家养成计划）

用户给定：长期课名称暂定「AI少年创想家养成计划」，形态「线上为主 + 线下活动」，价格只写半年卡/年卡、不写金额；要求把全年 12 大类大纲先归档进项目、并替换官网原来的「敬请期待」。

**归档**：`../长期课/01-全年12大类课程大纲-定稿版.md`（桌面同名文件复制，md5 `9952f56…` 一致）；`../长期课/README.md` 记结构速读、12 大类速查、官网落地口径与待确认清单。核对口径：34 个小项目按 4+4+3+4+2+4｜3+2+2+3+3 与表格逐类一致；13 条综合路线 = 01–11 的 12 条（05 类 2 条）＋ 第 12 类年度收官 1 条，第 12 类 A/B/C 三条选题不计入。

**官网**：`site/public/index.html` 课程列表第三项改标题/副行/状态为「AI少年创想家养成计划 · 全年 12 大类 · 线上为主 + 线下活动 · 半年卡 / 年卡 · 查看体系」；`data-detail="online-coaching"` 由 `.course-simple` 换成完整版式（intro ＋ 卡型块 ＋ 12 大类统计 ＋ 三层结构说明 ＋ 两个默认展开的折叠列出 01–06 / 07–12 ＋ 作品集与验收说明 ＋ 咨询按钮）。`site/public/site.css` 新增 `.plan-card/.plan-list/.plan-item/.plan-note`；卡型块刻意不用 `.course-price` 类——`course.js` 的 `initScratchCard` 会在该类的元素里取 `.scratch-foil`，缺元素直接抛错。课程板块引导句改为「线下项目课、线上社群与全年长期课」；`docs/PRD.md` 课程入口行同步改名。

**验证**：`npm run build:static`、`node site/build-demo.mjs` 均通过，`dist/static/index.html` 与 `site-demo.html` 已含新文案；Chrome headless 截图 1440 与 500 宽检查面板顶部/折叠区/底部/竖排，500 宽下 `scrollWidth=500` 无横向溢出；截图用的临时页已删除。**未验证**：真机与微信内置浏览器、带完整动效的真实点击流程（截图页去掉了 gsap 与进场动画）。**发布（用户确认「可以推上去了」后执行）**：源码 `e32261b` 推 `origin/source`；`dist/static/` 全量同步到 `main` 得 `7fa6cc8`（保留 `CNAME`/`README.md`/`event-demo.html`，排除未入库的 `course-community.html`/`course-growth.html`）。线上已验证 `https://youngmakers.com.cn/?v=7fa6cc8`：页面含「AI少年创想家养成计划」「陪孩子完成」「34 个独立小项目」，「长期线上营」为 0；`site.css?v=19dee3a5e422`、`data/events.json` 均 200。本次一并上线了并行提交 `f71fcb0` 的飞书活动同步与数据驱动活动列表，`data/events.json` 当前 `count: 0`，线上活动区为空状态文案由 JS 写入（「近期暂无公开场次…」，静态 HTML 里查不到属正常）。

**注意**：新增的 `.plan-card` 等样式已随 `f71fcb0` 提交，改样式不必再动。真机与微信内置浏览器仍未验证。
**文案改写（同日，用户反馈「AI 味」）**：用户要求标语从「有一本作品集」改为「养成 AI 领域的体系知识 / 变成真正的 AI Native」。面板标题改「一年时间 / 陪孩子长成 / AI Native。」，intro 用「不是会用几个工具，而是碰到新问题知道怎么和 AI 一起拆开、做完、验一遍」定义 AI Native；统计块右侧改「先给方法，再让孩子自己用」；板块标题改「12 大类，一条路径」；结尾改「一年下来，孩子长出自己的 AI 体系」，作品集降级为「这套体系的证据」，验收口径改成「不看 AI 生成得多漂亮，看能不能自己讲清、换个题目再用一次」。源码 `9007bac` 推 `origin/source`，`main` 发布 `2b6474d`，线上已验证 `?v=2b6474d` 含新文案、旧标题「陪孩子完成」为 0。

## 2026-11-27 飞书活动同步立项（feat/feishu-events）

分支 `feat/feishu-events`（从 `39d18e1` 起），**未合并、未发布**，线上站点无变化。

**飞书侧**：新建多维表「少年创想家官网内容」https://my.feishu.cn/base/LIe4bCQtqagOXRsse4ace1UQnCY ，`base_token=LIe4bCQtqagOXRsse4ace1UQnCY`，活动表 `tblVLvZqoOwoS6LT`。13 个字段（标题/简介/形式/开始/结束/地点/封面附件/公众号原文/视频号链接/报名状态/报名链接/活动状态/发布状态）。视图：封面墙（gallery）、按发布状态（kanban，已设分组）。表单「填写活动」已设必填与题序，组织内可填：https://my.feishu.cn/share/base/shrcn3Pw2rp94mhBNCquA07tb7f 。写了 5 条「【示例】」草稿做样例，未发布，可删。

**代码**：
- `site/tools/sync-feishu-events.mjs`：飞书 → 静态数据。两套数据源：`--source=lark-cli`（本机已登录身份，验收用）、默认 HTTP 应用凭据（CI 用）。输出 `site/public/data/events.json` 与 `site/public/assets/events/<record_id>-cover.jpg`；`--out` 可改输出根目录（发布分支传 `.`）。
- `site/public/site.js`：活动区改为 `fetch('./data/events.json')`，内置第一期回顾仍固定留在往期；新增空态文案；卡片跳转优先级 公众号原文 → 视频号 → 报名链接，三者皆空则不可点。
- `site/public/site.css`：卡片改 `160px | 1fr | auto` 三列（带封面为 `150px 150px 1fr auto`），修掉不同长度文案把版式推开、以及外链卡片文字变蓝的问题；新增 `.event-empty`、`.is-static`。
- `site/build-static.mjs`：白名单外补拷 `data/` 与 `assets/events/`。
- `.github/workflows/sync-feishu-events.yml`：30 分钟一次 + 手动触发，凭据走 Secrets，无变化不提交，提交回 `main` 由 Pages 重建。

**本地验证**：临时把一条示例改成已发布并上传封面，`--source=lark-cli` 跑通（读到 5 条、输出 1 条、封面落盘 87KB），1440 与 390（iframe 包裹）截图确认卡片排版、封面、跳转箭头、空态与「更新于 …」文案。发现并修掉四处：`href`/`cover` 字段名对不上、lark-cli 超链接字段返回 `[文案](链接)` 需再解析、附件下载受 lark-cli 输出目录白名单限制（改为仓库内暂存再拷贝）、`event-item` 有两套冲突的 grid 定义。验证后已把该记录改回草稿、删掉临时封面，仓库内 `events.json` 为空态。

**阻碍**：定时任务需要飞书自建应用的 `FEISHU_APP_ID` / `FEISHU_APP_SECRET`，只能在开放平台网页建应用并授权多维表后才有；当前未配置，workflow 会打印提示并跳过。配置步骤写在 `docs/FEISHU.md`。未验证：真机、微信内置浏览器、Actions 实跑、CI 模式的附件下载（`/drive/v1/medias` 接口需应用有云空间下载权限）。

**下一步**：拿到应用凭据 → 配 Secrets → 手动跑一次 workflow → 按 `docs/FEISHU.md` 的七条验收 → 合并并发布（发布时记得把 `site/tools/` 与 `.github/workflows/` 一并放进 `main`）。

## 2026-11-27 发布小许老师新头衔

源码 `39d18e1`（推 `origin/source`），发布 `main` 为 `8ee578b`（`dist/static/` 全量）。线上已验证：`https://youngmakers.com.cn/` 的 `mentor-02` alt 为「小许老师，少年创想家 CEO、青少年 AI 讲师，自媒体内容创作者、个人开发者」，`assets/mentor-02.jpg` 与本地 md5 一致（185,981 字节）。Pages 构建耗时约 1.5 分钟，构建完成前 CDN 仍返回旧图，需等 `gh api .../pages/builds/latest` 显示 built 后再验。真机与微信内未验。

## 2026-11-27 小许老师头衔更新

用户指定：横线以上两行「少年创想家 CEO」在上、「青少年 AI 讲师」在下，横线下「自媒体内容创作者 / 个人开发者」（原为「少年创想家 CEO」+「湖南工商大学」）。改 `concepts/teachers/index.html` 的 02 卡文案，标签拆两行以免压到头发；Chrome headless 重出 `讲师海报_v3/单人卡片/02_小许老师_海报.png`（1200×1800）、`_3600.png`、三联 `三联讲师人物视觉稿_v7.png`（v6 保留），官网 `site/public/assets/mentor-02.jpg` 重出为 900×1349，`index.html` 的 alt 同步改。`npm run build:static` 与 `node site/build-demo.mjs` 已重跑。

## 2026-11-27 正式发布讲师团队板块

源码提交 `76c3787`（`origin/source`，分支 `feat/course-content` 已 rebase 到 origin/source 后推送）；发布分支 `main` 为 `edacc66`，内容为 `dist/static/` 全量 + 保留 `CNAME` / `README.md` / `event-demo.html`。`site/public/course-growth.html`、`course-community.html` 未被任何页面引用且未入库，发布时已排除，仍留在本地。线上验证：https://youngmakers.com.cn/?v=edacc66 已含 `#mentors`，标题「团队成员」，三张 `assets/mentor-0X.jpg` 返回 200（900×1349）。真机与微信内置浏览器未验证；三位讲师肖像公开待本人确认。

## 2026-11-27 讲师卡左上品牌标放大

用户反馈左上「少年创想家」+ 图标太小：`.card-top img` 3.2cqw→5.2cqw，`.symbol span` 1.75cqw→2.9cqw 加粗，颜色 c4→e8。三张成片、3600 版、三联、桌面 PNG、官网 JPG 全部重出。

## 2026-11-27 讲师板块文案精简

用户要求删掉自拟文案：板块标题「带孩子动手的人」改为「团队成员」，右侧说明句（课程设计/心理与家庭沟通/一起上课）整段删除。`#mentors` 的 `.section-head` 只剩 h2。

## 2026-11-27 讲师卡 V6（按用户 V1 基准重做光影/清晰度，宝剑文案调整）

用户给出最初 GPT 生成的 V1 三联图作为基准，指出：V5 整体偏暗、背景没有高级感；小许那张太糊，V1 里是 AI 提清过的可直接用；宝剑卡「中南大学」压在头上，应移到横线下。

做法：V1 裁成三块，mediakit `remove-image-background --scene human` 抠出 V1 小许人像、宝剑（01_base）、西西（02_zoom）；两张底图由 image_edit 对 V1 块「去人补全」得到（深藏蓝斜光带 / 暖灰），本地路径需先 FileBatchUpload 才能喂 image_edit。magick 合成到 1200×1800：宝剑缩到 1104×1656 贴左下、西西 1128×1692 贴底并做底部羽化（CopyOpacity 会覆盖原 alpha，必须先 `-alpha extract` 再 Multiply）、小许放大到 1480 高贴底右偏 40 并 unsharp；三者 modulate 103–104 提亮。宝剑文案：身份行「少年创想家核心成员 / 美团 AI 产品 Builder」，标签「中南大学 · 个人开发者」。

**用户反馈"越做越黑、西西越来越小"后修正**：根因是预览页 `.poster:after` 整幅暗色渐变（顶部 52% 黑、底部 50% 黑）+ `:before` 全幅 scrim 把成片压暗了一半（p_2 灰度均值 13 vs V1 27）；现改为 `:before` 只在右上角做径向 scrim、`:after` 只留底部 14% 轻微压暗，底图再 modulate 108–115 提亮，成片灰度均值 西西 44.7 / 小许 21.2 / 宝剑 17.1，与 V1（47 / 27 / 18）基本持平。西西放大到 1.18 倍（1331×1997 贴底）。**以后不要再给海报叠整幅暗色遮罩。**

产物：`讲师海报_v3/单人卡片/` 1200×1800 + `_3600`、`三联讲师人物视觉稿_v6.png`、`官网讲师板块_预览.png`（重截）、桌面三张 PNG；`site/public/assets/mentor-01/02/03.jpg` 已替换并重跑 `build:static`。旧版在 `讲师海报_v3/旧版_v5_旧底图/`。本地预览 `http://localhost:8765/index.html`（后台 python http.server，目录 `site/public`）。官网截图要隔离：复制 index.html 为临时页，删掉 gsap/site.js 等 defer 脚本并隐藏其它 section，否则卡片被进场动画压暗。未提交、未发布；真机与微信未验证。小许 V1 人像非原生像素，公开前需本人确认。

## 2026-11-27 讲师团队板块接入正式首页（#mentors）

把三张讲师卡接进 `site/public/index.html`：新增 `<section class="mentors-chapter" id="mentors">`，位置在 `#programs`（课程）之后、`#capability`（三步）之前；主导航加一项「讲师团队」（首页 / 课程 / 讲师团队 / 活动与作品 / 联系与合作）。板块标题「带孩子动手的人」，右侧一句说明，卡下不放任何介绍文字（用户要求简介暂不写）。

动效按用户反复强调的 LeiBox「品牌海报三联卡片」口径：**图片轻缓放大、文字固定不动**——卡片图片 `transform: scale(1.045)`、过渡 1400ms `--ease-out`，卡片本体 hover 时 `translateY(-3px)` + 加深投影；因为姓名与标签是烧进图片的，放大时文字随图同步位移，视觉上仍是"图动字静"的海报感。另加 IntersectionObserver/GSAP 进场：`.mentor-card` 依次 `y:18 → 0` 淡入（stagger 0.08），`prefers-reduced-motion` 下全部关闭。老师变多时只需把 `.mentor-grid` 换成横向轮播（旋转卡片），卡片结构不用改。

资源：`site/public/assets/mentor-01.jpg`（西西）/ `mentor-02.jpg`（小许）/ `mentor-03.jpg`（宝剑），900×1349 JPG，由 `讲师海报_v3/单人卡片/` 的 1200×1800 PNG 压出。**注意 `site/build-static.mjs` 的文件白名单必须同步加这三张**，否则 GitHub Pages 静态包会 404——已加并重跑 `npm run build:static` 验证（`dist/static/assets/mentor-0X.jpg` 与 `dist/static/index.html` 中的引用均在）。

响应式：>640px 三列，≤640px 单列。已用隔离截图核对 1440 版式（`讲师海报_v3/官网讲师板块_预览.png`）。未提交、未发布；真机与微信内置浏览器仍未验证。

## 2026-11-27 讲师卡 V5（顺序改为西西/小许/宝剑，身份行统一以「少年创想家」打头，小许提清晰并缩小）

用户要求：卡片顺序改为 01 西西老师 → 02 小许老师 → 03 宝剑老师；三人身份行都先写「少年创想家」角色再写外部头衔（宝剑的「少年创想家核心成员」上移，中南大学·美团放第二行，标签只留「个人开发者」）；小许照片太糊要更清晰并稍微缩小；西西偏小要放大一点。

做法：`index.html` 的 grid 三段 article 整体重排，`assets/card-01/02/03.jpg` 与之一一对应改号。宝剑身份行改为「少年创想家核心成员 / 中南大学 · 美团 AI 产品 Builder」。西西底图放大 12%（1200×1800 中心裁 1071×1611 再放大），右肩仍在画内。小许重新走抠像合成：人物层从 1520 高降到 1300 高（缩小约 14%，同时降低放大倍率，观感更实），改用 `-adaptive-sharpen 0x1.4+0.9` + `0x4.5+0.5` 双段锐化替代普通 unsharp，位置 x+165 / y+500，底部仍贴画布下沿。

注意：小许原照只有 1080×1920、JPEG 体积 145KB，人物本体原生像素约 449×629，放到 1200×1800 卡上必然要放大 2 倍以上，清晰度已到源头上限；试过用生成模型「提清晰」，结果直接换成了另一个人，**禁止再走 AI 修脸**。若要更清晰只能要更高的原片。

重出 `讲师海报_v3/单人卡片/` 的 1200×1800 与 3600×5400（按新顺序命名）、三联 `三联讲师人物视觉稿_v5.png`；旧顺序文件移入 `旧版_v4_顺序旧/`。官网接入位置建议：`#programs`（课程）之后、`#events`（活动与作品）之前，新增 `#mentors` 章节 + 导航「讲师团队」，不放联系区。尚未接入 `site/public/`、未提交、未发布。

## 2026-11-27 讲师卡 V4（字号放大、底部不留字、三人真实信息、小许改回原照像素）

用户连开四条：右上角字太小（"HTML 里 SIZE 合适、导出的图里却很小"）；底部不要留字，占位删掉；小许脸 AI 味太重、要像本人；文案要按给定信息改，且卡片下方不写简介。

字号问题根因是上一版 `clamp(…, 5.2cqw, 34px)` 的 px 上限——900 宽导出时被 34px 钳住，网页里卡宽只有 ~415px 反而接近上限。现改为 `max(20px, 8.6cqw)` 姓名 / `max(10px,3cqw)` 身份 / `max(9px,2.65cqw)` 标签，彻底去掉 px 上限；网页列宽、`?poster=N`、`?triple=1` 与 900/1200/3600 导出全部同一比例。另加 `.poster:before` 右上角斜向暗色 scrim，文字压在头发上也清晰。

删掉 `.tagline`（`TAGLINE / 一行大字 · 待定` 与细线）与 `.details` 简介段落，底部完全不留字。文案：01 宝剑 = 中南大学 · 美团 AI 产品 Builder / 个人开发者、少年创想家核心成员；02 西西老师 = 少年创想家创始人、心智愈信息科技有限公司 CEO / 心理咨询师、高净值家庭咨询私人顾问；03 小许老师 = 少年创想家 CEO / 湖南工商大学。身份行放职务、标签放属性，避免上一版"身份与标签重复"的问题。

小许改走确定性路线：用原始讲课照做 `mediakit-cli image remove-image-background --scene human` 原生像素抠像，`magick` 把 alpha 先腐蚀 5px 再模糊、RGB 先压到 `#0e1522` 再套 alpha（去蓝边），合成到同款深灰蓝影棚底图（光带放在右侧、左侧留暗给人物），仅做 unsharp 与轻微提亮，不用任何生成模型碰脸。西西卡重做一次：人物缩小到画幅内、右肩完整入画。重出 `讲师海报_v3/单人卡片/` 的 1200×1800 与 3600×5400 单卡、三联 2400×1200，旧版全部移入 `旧版_v3_字号偏小/`。桌面 1440 与 iframe 390 已目视检查；未接入正式官网、未提交、未发布；真机与微信未验证。

## 2026-11-27 讲师卡信息层级改版（姓名移右上角，标签只留一个）

用户指出三点：一是文字不该堆在卡片底部又小又看不见，参考人物海报应把姓名与身份放右上角；二是底部那行大字暂时留空，待确认写「少年创业家讲师」还是别的；三是身份与标签重复（中南大学/美团既在身份又在标签），标签只保留「个人开发者」一个。

`concepts/teachers/index.html` 已改：左上品牌标，右上姓名 → 一行身份「中南大学 · 美团 AI 产品 Builder」→ 细线 → 一行标签「个人开发者」，左下只留极小的 `TAGLINE / 一行大字 · 待定` 与一条细线作为大字占位，右下编号。字号改为 `.poster` 容器查询单位 `cqw`，网页三列、`?poster=N`、`?triple=1` 三种尺寸比例一致，不再压到脸。同时修掉 `.note` 类与页脚同名导致的标签错位，窄屏隐藏页眉英文标注。

人物尺寸也按用户反馈重排：女讲师用「整体缩到画布宽 62%＋背景延伸」重做，右肩完整入画，并清掉误生成的白色布块；小许用裁切放大到与另两位头部等大，仍留出右侧文字位。重新导出 `讲师海报_v3/` 的 1200×1800 人物卡、三张带字海报与三联图；被替换的构图存入 `旧版_v3_初始构图/`。`docs/讲师信息填写表.md` 同步改成新层级（姓名 / 身份一行 / 标签一个 / 大字待定 / 简介）。桌面 1440 与 iframe 390 已目视检查，无横向溢出；真机与微信未验证；未接入正式官网、未提交、未发布。

## 2026-11-27 讲师人物卡 V3（原照只换背景，脸不再重画）

用户反馈 V2 脸不像本人。改为直接编辑原照：先用 sips 把三张原照裁成 2:3，再用 `image_edit` 单图编辑、提示词限定「只换背景，人物原样保留，不要重画面部」。宝剑卡只去背包带（肩上衬衫保留，背景细光弧），女讲师卡只换暖灰背景，小许卡去画/水壶/电脑/观众/水印并补下半身后再裁紧。输出替换 `concepts/teachers/assets/card-01/02/03.jpg` 与项目目录 `讲师海报_v3/`，V2 移入其 `旧版_v2_脸不像/`。重新截出单卡海报与三联图，1440 三联已看。接收文档与 README 已改为 V3 做法并标注「多参考生成会重画脸，不要再走」。仍未接入正式官网、未提交、未发布；真机与微信未验证。

## 2026-11-27 讲师人物卡 V2（按第一版构图重做）

用户确认要的是第一版三联的构图与人物大小（人物略小、露出更多身体），但左卡有背包背带、中卡闭眼，需用三张指定原照重做。本轮用图片编辑模型逐张生成：参考第一版取构图与背景光弧，参考原照取脸、衣服与姿态；左卡去背带、中卡睁眼、右卡去画/水壶/电脑/观众。输出 1254×1881 PNG 三张，网页用 900×1349 JPG 放入 `concepts/teachers/assets/card-01/02/03.jpg`；旧遮罩稿移至 `assets/_old/`。同时发现原 `teacher-02/03.jpg` 用的是旧版女讲师照与会议照，已替换为交接包中「最新指定」与「讲课指定」两份。

`concepts/teachers/index.html` 重写：原生实现 LeiBox 品牌海报三联卡片的交互（图片悬停放大、文字固定），卡内放姓名、拼音、身份、标签，卡下放简介。左卡「宝剑老师」信息已填（美团 AI 产品 Builder · 中南大学；四个标签；简介见页面），中、右两张留结构化占位。新增 `?poster=N`、`?triple=1` 导出模式，用 Chrome headless 截出单卡海报与三联图，存于项目根目录 `讲师海报_v2/`。1440 与 390 宽截图检查无横向溢出。

新增接收文档 `concepts/teachers/README.md`、讲师填表 `docs/讲师信息填写表.md`、交付目录说明。未接入正式官网，未提交、未发布；三位讲师肖像公开与相似度待本人确认；真机与微信未验证。

## 2026-11-27 正式发布课程弹卡

发布分支 main 为 ff0bcdc，源码分支 source 为 47e3cfc。本地课程提交为 5c8afe9。远程源码分支比原版本新增 3 个提交，核对了全部 8 个变更文件。静态和 Worker 构建通过。Chrome 打开 https://youngmakers.com.cn/?v=ff0bcdc#programs，确认新版课程入口与 2980 元弹卡加载，99 元体验课入口已撤。手机真机未验证。

## 2026-11-27 双课程价格擦拭

线下成长营和线上社群共用原生擦拭实现，复用银膜、手绘小刮片和 Georgia 斜体英文，打开弹卡时重置。直接查看按钮保留，读屏提示引用各自金额。更新离线预览及设计规范。桌面 Chrome 检查社群银膜、新排版、拖动及直接揭晓 365 元，并检查线下课弹卡的 2980 元和直接查看入口。静态和 Worker 构建通过。手机真机待验，线上未发布。

## 2026-11-27 体验课下架与统一价格区

从课程索引及弹卡移除 99 元体验课，保留往期活动回顾。2980 元线下课和 365 元社群共用弹卡概览内的价格区与样式，均在课纲前；线下课每次打开重置擦拭，社群直接显示。更新 `docs/DESIGN.md` 记录价格布局。刷新 `course-preview.html` 离线预览。Chrome 桌面验证下架、首屏拖动擦除、直接查看、社群价格及重新打开后的擦拭入口。手机真机未测试，分支未发布。

## 2026-11-27 首页课程弹卡与学费擦拭

四项课程入口统一打开首页弹卡，卡内独立滚动；关闭按钮、遮罩或 Esc 退出后回到课程条目。完整课纲继续分组折叠，原试验的两个独立页已撤下。12 节线下课总学费 2980 元，价格区有原创拉丝银膜擦拭、倾斜及退场，支持直接查看；社群保持 365 元。现有企微入口保留。使用静态页面，无需后端。

桌面 Chrome 验证成长营弹卡、鼠标擦除、直接揭晓学费、Esc 返回原条目及社群价格。手机真机触摸和微信环境未实测。本次用 site/public/index.html#programs 预览，旧 course-preview.html 为前一版。分支未推送、未上线。

## 2026-11-27 课程独立详情页

课程列表改为点击进入 `course-growth.html` 和 `course-community.html`；悬停不再切换下方内容。一日营及长期线上营保留点击切换简介。详情页以原生 details 分组折叠，提供课程之间切换、返回与企微二维码咨询；本次保留静态架构，无后端。社群价格直接显示，先移除未达到参考效果的自行模拟刮卡。已在用户 Chrome 原站实际核对 Dissolve ScratchCard：金属涂层、倾斜、碎屑、刮过阈值后消散；源代码许可和接入仍待验证，本次未声称接入原组件。

实际用 Chrome 打开两张本地详情页，检查桌面显示及线下课分组点击展开，社群价格显示正确；未完成手机/平板尺寸、二维码弹窗、主页往返以及原版刮卡接入测试。构建、JS 语法与差异检查见本次会话。分支未推送，线上未更新。离线旧版 course-preview.html 仍是上一版本，不应当作本次预览；可直接打开 `site/public/index.html` 使用相对路径查看多页面。

## 2026-11-27 离线课程预览

生成独立预览 `course-preview.html`，活动详情对应 `course-event-preview.html`，均为单文件且未覆盖原有 `preview/` 等未跟踪文件。可在本机浏览器打开课程预览后滚动到「我们的课程」。本地 HTTP 服务器仍被沙箱拒绝，Codex 内嵌浏览器打开本地文件失败；未完成浏览器交互及移动端验收。未部署、未推送。

## 2026-11-27 课程详情实现（feat/course-content）

已按用户提供的两张海报与线上社群文案更新首页课程区：12 节线下课程及 7 个线上学习模块展开详情；社群 365 元、60+ 案例、会员权益与增值包；手势刮卡和点击直接揭示价格；两项课程接入现有企微二维码弹窗。线下课程费用和排期未获确认，展示咨询。实现使用原生 HTML/CSS/JS，刮卡为自行实现的概念参考，并非已验证的 Dissolve 组件。保留工作区原有未提交改动，未发布线上。

验证：`node --check site/public/site.js`、`npm run build:static`、`git diff --check` 通过，构建 HTML 无重复 ID，12 节课均存在。本环境启动本地 HTTP 服务被系统拒绝（Operation not permitted），内置浏览器不可用，尚未实测 390/768/1440 布局、触控刮卡、课程切换、企微弹窗或减少动态效果；需在有浏览器的环境补验。当前静态构建产物位于 `dist/static/`。

## 2026-11-27 课程内容准备（feat/course-content）

基于本地 `design/fast-first-paint` 建立 `feat/course-content`，保留工作区已有改动和未跟踪文件。本次仅核对现有课程入口并分析用户提供的两张课程海报，未修改或发布官网。12 节课海报提供课纲、8–18 岁、线下小班和每节 2 小时；线上俱乐部海报提供七大模块及社群权益。两张海报均未提供价格，正式价格、排期等需等待用户后续文字，不能使用旧文档中的数字作为已确认价格。Dissolve ScratchCard 指定链接通过网页检索工具无法打开，效果与许可尚未验证。后续收到补充资料后，确定内容层级、实现课程详情及动效，验证移动端、无障碍和静态构建。线上未更新。

# 少年创想家官网交接

更新时间：2026-11-27

## 当前状态

- 正式网址：https://youngmakers.com.cn/ （CNAME 指向 GitHub Pages）。公开仓库：https://github.com/xuquanjun1-lab/young-makers ，main 分支根目录发布 `dist/static/` 全量 + `CNAME` / `README.md` / `.nojekyll` / `event-demo.html`。当前线上版本 `8ee578b`（2026-11-27）。
- 项目目录为本文件的上两级。前端源码在 `site/public/`（index.html、site.css、site.js、course.js、event.js、event.html、assets/）。`site-demo.html` 与 `preview/index.html` 是同一源码生成的离线单文件，改完运行 `node site/build-demo.mjs`。`npm run build` 生成 Worker 产物。
- 首页已上线的内容：首屏、课程（12 节线下课 + 线上社群，含详情弹卡与刮卡价格）、团队成员 `#mentors`（西西/小许/宝剑三张卡）、活动与作品、联系与合作（长沙地址 + 企微/视频号二维码）。预览仍是单页连续滚动，禁止改成互相隐藏的页面。
- 发布流程：源码改在 `feat/course-content`（与 `origin/source` 同步）→ `git push origin HEAD:source` → 用 `origin/main` 建 worktree，把 `dist/static/` 覆盖进去（排除未被引用的 `course-community.html`、`course-growth.html`，保留 CNAME/README/.nojekyll/event-demo.html）→ commit 并 push main → 等 Pages 构建（约 1–2 分钟）→ 用 md5 比对线上资源确认生效。CDN 有缓存，验证时加 `?v=` 或强刷。
- 活动区仍是静态空态：`site/public/site.js` 里写死 `REAL_PAST`（第一期一日营视频号回顾）和 `SAMPLE_EVENTS` 占位。线上 `data-standalone-demo` 分支不读取任何接口。GitHub Pages 无后端。
- `site/src/worker.mjs` 已实现只读飞书活动接口（`GET /api/events`，含筛选、缓存、stale 兜底），仅源码和模拟验证，未配置真实应用、未部署联调。请勿把"代码存在"说成"飞书已接通"。
- 联系方式、二维码、讲师肖像已上线；三位讲师头衔与肖像仍待本人最终确认。

## 后续产品和内容

1. 活动由运营自助维护（飞书多维表 → 定时构建生成静态数据），见 `docs/FEISHU.md`；当前未接通，流程见交接《2026-11-27 飞书活动同步立项》。
2. 活动卡片进入独立详情，提供正文、时间地点、状态、公众号原文和报名链接，区分近期与往期。同一活动可关联预告和回顾。当前列表卡片为外链直跳，无独立详情网址。
3. 公众号全文自动导入需确认账号类型、权限与发文路径，未验证前由运营粘贴原文链接，官网只做跳转，不得声称已自动获得正文。
4. 完成后用运营账号验证新增、改期、关闭报名、补回顾、撤下；检查移动端与微信内打开。

## 本次交接

新增每次工作结束更新交接的要求，修正飞书说明中的过时演示描述。未修改或重新发布线上网站。下次开发开始前检查此文件、AGENTS.md、源码与线上实际状态，工作结束后更新此节。

## 2026-11-26 内容录入需求补充

用户希望实际填写飞书表并验证线上更新，尤其要求活动卡片显示封面，详情展示正文及照片，并支持公众号原文、报名及作品提交链接。当前未找到已接入官网的活动表，线上 GitHub Pages 为静态空态，不能实时读取飞书。未创建任何正式表，也未进行真实同步验证。现有 Worker 没有照片、封面、作品提交字段，正文仅纯文本，须补齐结构化内容、图片访问和独立详情页。需确认团队飞书空间并创建或授权活动多维表，配置应用读取权限、部署服务端或安全构建，再完成真实录入验收。公众号全文和图片自动同步须核实官方接口权限与日常发文路径，不能保证现成可用。飞书附件需处理鉴权及临时链接，不能直接假定永久公开。

## 本次飞书表准备

用户授权先在自己飞书中建立演示表。已扩充 docs/FEISHU_EVENTS.csv，新增简介、封面、照片和作品提交字段，示例为草稿。尚未在飞书创建：本轮飞书连接器不可用，Magpie Browser 未连接，独立浏览器没有飞书登录。新增字段是规划，Worker 和官网尚未支持，飞书表不会自动同步到当前 GitHub Pages。需要恢复用户已登录的飞书控制后创建表、再实现并验证连接。

## 2026-11-26 官网资料收集

用户希望今天填写联系方式、往期回顾、即将开展的活动与课程、各课程详情。新增 docs/官网内容填写表.md 作为可直接填写的资料收集表；它不连接网站，也不是飞书在线表。飞书连接器未暴露，Magpie Browser 显示未连接，独立浏览器没有飞书登录。待获得可用飞书操作后，将这些字段建成可维护的多维表并接通官网，按真实内容验证。

## 2026-11-26 晚间动效与首期回顾检查

本轮发现另一个智能体同时在修改同一目录，页面已接入 ThinkingParticles / ThinkingOrb 和三张学员作品、work-soon.svg，以及 2026-11-22 回顾封面与视频号地址。保留这些更新。修复 build-demo.mjs 对 SVG 的 MIME 判断，否则独立预览中的敬请期待图会被标成 JPEG。重新生成两套预览并构建通过。390/768/1440 页面未发现横向溢出，粒子球画布在 Shadow DOM 中已验证存在。手机真机流畅度尚未验证。视频号外部链接已配置，但检索服务无法打开，未确认实际视频播放。GitHub 写入尝试返回 403 Resource not accessible by integration，终端 gh 凭据失效，独立浏览器未登录，公网未成功更新。需要有写入权限的 GitHub 授权或已登录浏览器完成上传，勿将本地变更误述为线上发布。

## 三栏对齐与课程更名

按用户反馈统一 capability 三栏的图片区高度和网格行，桌面三个 h3 顶部均实测 2583px；390/768/1440 未发现横向溢出。指挥智能体由粒子球改为要求、任务拆解、生成代码、运行检查的 GSAP 顺序动效，进入可见区域播放，离开暂停，支持减少动态效果。移除页面与预览构建中未使用的 ThinkingOrb 引用。产品更名为「少年创想家·青少年AI实战成长营」「AI 高效育儿俱乐部·线上社群」。本地预览已重新生成，构建通过。公网发布仍受 GitHub 写入权限阻碍，需已登录且可写入的浏览器或授权。未声称线上已更新。

## README 与公网版本核对

仓库 API 再次确认 main 只有旧 index.html，尚无 README。已在本地新增 README.md，写清公司项目预览地址、账号根站与自定义域名绑定方式。尝试创建线上 README 返回 403 Resource not accessible by integration。当前 GitHub 连接器可读不可写，Magpie Browser 未连接。用户说已登录上传，但当前线上仓库内容尚无变化，应以实际构建和站点结果为准。

2026-11-26 正式版小修：按用户要求暂停 design/motion-refinement，切回本地 main 的正式版源码。首页保持原 CardSwap 翻页。提出问题组件移除整套 1200px 演示界面的缩放布局，只将粒子画布以 240px（手机220px）居中展示。课程行改为按钮，其他课程暂不跳转，第三项打开原企微名片弹窗并说明了解和加入社群。企微/视频号原有弹窗共用下载按钮，允许图片原生长按与缩放。已在390/768/1440验证弹窗、无横向溢出和画布宽度；浏览器实际触发下载并确认文件名。手机Safari和微信长按保存菜单需真机验收。构建及JS语法检查通过。待将 preview/index.html 上传远端main并确认Pages。
发布补记：正式远端 main 提交 bd8bf41d85eb0235017d7a528b46cf24b007c850 已上传。Pages 公网已验证出现 qr-download，链接 历史 Pages 版本 `bd8bf41b` 。本地源码提交 c40ba8f，远端为生成页面，继续避免强推本地历史覆盖远端。

2026-11-26 修复截图反馈：用户截图显示提出问题粒子区几乎空白，之前仅检查尺寸未覆盖真实呈现。已在本地main移除该组件挂载与加载，改用原生HTML的「我想做一个赛车游戏 → 谁来玩/怎么玩/怎样算赢 → 选好车手，跑完赛道，比一比谁更快」逐步显现动效，和中栏需求及右栏实际赛车图统一。同高240px视觉区与标题基线规则保留，静态/减少动态时全部信息可读。生成preview/index.html与site-demo.html，构建、JS语法和diff检查通过。尝试真实浏览器截图时工具返回 user rejected MCP tool call，未取得截图，未发布这次修复。下次先查看三栏截图和390/768/1440，再上传preview/index.html到远端main并确认公网。线上仍为bd8bf41，不能将本次修复说成已上线。

2026-11-26 用户明确要求使用LeiBox完整鲨鱼场景取代原三栏，并加入输入框、蓝色棱纹开场。已下载实时库ascii-sharks与blue-fluted-glass的vanilla完整源码到site/components，保留内嵌MIT/OFL/ISC与参考声明。通过node:module.stripTypeScriptTypes生成原生IIFE bundle（node site/build-motion.mjs，需要支持该API的Node）；生成文件位于site/public/components。鲨鱼上游 https://github.com/stackedlol/ascii-sharks MIT；蓝色背景为LeiBox独立WebGL重建，原始设计授权未核实，来源 https://x.com/sashabirukoff/status/2113002960892649916/video/1 ，原站logo已移除换原波浪图片与少年创想家文字。未使用Deep Agent整套权限/模型选择控件，当前直接使用鲨鱼组件原生输入框，隐藏无后端用途的附件和语音，发送仅本页内存保存且有明确互动演示标注。
本轮已用实际浏览器截图检查整个大场景，390/768/1440无横向溢出，测试输入发送反馈、暂停、1.4秒开场自动退场和品牌出现。首次开场同标签页会话只展示一次，减少动态偏好跳过。鲨鱼组件自动停止离屏动画。手机真机微信未验证。构建、JS语法和diff检查通过，准备上传preview/index.html至远端main。
发布结果：远端main提交23ca66e04e946dff8f63decf83f6bad154973814，Pages第5次部署成功（42秒）。正式预览链接 历史 Pages 版本 `23ca66e` 。本地源码7560d04。仍保持远端生成HTML与本地源码历史独立，勿强推。

2026-11-26 整站流转研究：用户要求当前正式版先这样，在分支先研究LeiBox、Dissolve及整站流转资源并沟通后再做UI。已从main e5092f9新建本地design/site-flow-research。新增docs/SITE-FLOW-RESEARCH.md，含资源取舍、课程与活动详情、图集、企微、外链返回和状态恢复路径、技术对照、内容字段及分期验收。真实浏览器读Dissolve主页和SweepTransition，区分Pro组件与免费目录。已读Swup官方Demo/滚动恢复/脚本重挂载，Barba hooks和Chrome跨文档View Transitions。建议首轮正常多页链接加原生共享封面过渡，保留Swup备选。尚未实现新UI或发布。本轮中途exec/browser断开，环境恢复后已完成本地文件保存。下一步按方案先做一条活动卡片→详情→放大照片→返回的完整样张。
2026-11-26 正式版交互小修：按用户新要求切回main，移除鲨鱼场景右下角暂停按钮与其监听/CSS。保留组件原有键盘空格与减少动态支持。输入作品想法后发送，派发站内事件并复用现有企微二维码dialog，标题为「添加企业微信，聊聊你的作品想法」，提示加企微后把想法发给老师。现有下载/长按图片入口继续有效。输入文本没有发到后台或企业微信，界面明确引导添加后发送给老师。用户正在寻找首页背景参考，本轮先完成咨询闭环。构建、JS语法和diff检查通过。研究方案仍保存在design/site-flow-research分支。
验证补记：实际浏览器390/1440输入并点击发送均打开企微dialog，关闭后再试可重复打开，右下角按钮不存在，无横向溢出；社群第三项的弹窗标题仍正确。远端main上传提交bcb311cdefff023863a532874b19613016e21847，等待Pages发布验证。
发布确认：Pages run 45815324602 成功，43秒。公网 历史 Pages 版本 `bcb311c` 已实际输入并发送，确认企微咨询弹窗打开且暂停按钮已移除。

## 2026-11-26 域名解析

GitHub Pages 设置中已绑定 youngmakers.com.cn。腾讯云 DNSPod 为该域名添加 @ A 185.199.108.153、@ A 185.199.109.153、www CNAME xuquanjun1-lab.github.io，控制台显示添加成功。尝试添加第三个 @ A 185.199.110.153 时提示子域名负载均衡数量超出套餐限制，因此未添加 110 和 111 两条。GitHub 检查时仍显示 DNS check unsuccessful，HTTPS 强制选项不可用；记录刚添加，传播和真实访问、证书均尚未验证。后续检查权威 NS、解析生效和 GitHub Pages 检测，证书签发后启用 HTTPS，并验证根域名及 www 跳转、页面资源；不要假定两个 A 记录一定满足检测要求。GitHub Pages 仍是静态预览，飞书未上线。

2026-11-26 实验分支首屏衔接：已在design/site-flow-research合并当前main，手工保留双方HANDOFF及其他会话新增域名记录。真实浏览器打开Codrops SeamTransitions并滚动截图，查看Swup Reveal演示。参考其遮罩与章节衔接，未复制源码或素材。修复开场闪现原因：此前defer运行后才展示蓝层、1400ms直接hidden且首页入场已提前结束。现head首帧决定intro-pending，CSS暂停首页入场，等首屏图像decode/字体（最多等待1.6秒）及短驻留后，用700ms透明度过渡交接，结束才销毁WebGL。加入6秒启动失败回退、Esc/跳过、会话跳过与减少动态跳过。删除和CSS重复的GSAP首页入场。新增原生canvas品牌波浪线背景（随滚动缓动）、作品轻视差、理念文字逐行加深。首屏作品仍保留CardSwap。
实际检查：1440截图查看首屏；启动时间样本76/578ms开场不透明且标题paused，1233ms开场透明度0.157且标题running，1941ms隐藏；390/768跳过、会话刷新、减少动态通过，无横向溢出。新页初始等待、缺图兜底及返回需公网分支再测，手机真机未验。本轮只在实验分支，正式页未发布这些改动。
分支预览已上传：远端design/site-flow-research提交ae74e180799d1e83fc6583cb3ae9a48a9dceda15（index.html生成文件）。预览 https://github.com/xuquanjun1-lab/young-makers/blob/ae74e180799d1e83fc6583cb3ae9a48a9dceda15/index.html 。正式域名不变。远端和本地历史仍不同，勿强推。

2026-11-26 分支首屏重排：按用户构思将ASCII鲨鱼移到hero铺满背景，左文案/右CardSwap保留，原生海洋composer放中下方，发送继续打开企微。桌面至少一个视口高；手机采用文案→输入框→作品的自然顺序，输入框首屏可见。海洋底边随滚动产生浅波浪裁切，衔接理念段，不锁滚动。删除上一轮仅线纹的背景函数。后段恢复提出真问题/指挥智能体/做出真作品三栏。
已从LeiBox下载deep-agent-composer和reasoning-effort-slider实时vanilla包检查，原包依赖完整React生态，进一步下载库提供的独立HTML（自带全部依赖）。保存未改源码site/components/deep-agent/original-standalone.html，从共享原始renderer导出两个mount入口到一个本地bundle（保留所有原始声明），site/build-motion.mjs可重建。无外部CDN依赖。下方输入框发送给出需求细化提示，思考强度可拖动/键盘切换并更新解释，成果展示实际单词卡截图。隐藏不适用于官网的权限/附件/上下文控件。不是远程Agent执行。
验证：390/768/1440无横向溢出，首屏发送打开企微，下方输入发送/slider End键均成功；桌面三栏标题基线一致。手机测得输入框y475，文案底445，作品y675，无重叠。实际截图看过桌面首屏和三栏、手机首屏；滑动后有浅波浪clip-path；重载+滚动无pageerror。构建、源码语法、生成bundle语法、diff检查通过。手机真机未验。开场交接沿用前轮分支修复。接下来上传该分支预览。
分支发布确认：远端design/site-flow-research生成页面提交315a93e3c2ef5ab0037cf841405da7a19a495228。预览 https://github.com/xuquanjun1-lab/young-makers/blob/315a93e3c2ef5ab0037cf841405da7a19a495228/index.html ，首次可需点Open the page。本地源码98c3cc6。公网390宽实际测试发送打开企微、slider键盘Home更新解释、无横向溢出。

## 2026-11-26 深夜：衔接动效与鲨鱼可见性

用户反馈：首屏翻到理念段没有动效感、鲨鱼游到大字底下会消失、要求先推当前版再做修改、记录用过的动效库、作品图用卡丁车。
- 先把上一轮未提交的正式版改动（hero sticky、波浪接缝、做出真作品换卡丁车图）提交 0b04e3c 推送 origin/source，并发布 Pages main（0e0d051）。
- 随后修改：移除 hero-title/英文/lead 的白色 text-shadow 光晕（鲨鱼游到大字底下不再被遮没）；接缝加高到 clamp(150px,14vw,220px)、颜色改 #e7edfd 与理念段顶部渐变同色、SVG viewBox 改 1440x220；GSAP 驱动波浪振幅 46→92、理念段入场 y36、hero-grid 随覆盖淡出上移缩小（scrub .45）。动效库记录新建 docs/MOTION-LIBS.md。
- 修改提交 aa52e0f 推送 origin/source，Pages 发布提交 67abd74。site-demo.html 与 preview/index.html 已重新生成，node --check 通过。本地无 playwright/puppeteer，本轮未做浏览器截图验证，390/768/1440 与真机待下次验证。
- 待验证：Pages 构建结果与公网实际效果（衔接动效、鲨鱼可见性、横向溢出）。

## 2026-11-26 深夜补：断层与刷新体验修复

用户反馈：第二页底部与第三页衔接处露出一条鲨鱼海洋带（断层）、刷新时先渲染旧版样子、开场动效有时不出现。
- 断层原因：桌面端 hero sticky 层盖在理念段 -72vh 区域内，理念段实际内容高度不足 72vh 时，sticky 的海洋画布露出并盖在「我们的课程」上方（positioned 元素盖过普通流背景）。修复：.manifesto-sheet 桌面端 min-height:72vh + flex 居中，保证完全覆盖；提交 763024f 推送 origin/source，Pages 发布 536e00c。
- 刷新闪旧版：GitHub Pages CDN 对 index.html 有 10 分钟缓存，部署后短时间刷新可能命中旧缓存；连续两次发布叠加会出现新旧交替观感，10 分钟后自愈。已向用户说明，必要时强刷。
- 开场动效：移除 sessionStorage「会话只播一次」限制，每次刷新（非前进/后退、非减少动态）都播放蓝色开场，加载期间由开场层盖住页面，避免裸渲染。min-height 修好的覆盖效果未做浏览器截图验证，待真机确认。

## 2026-11-27 首屏加载与开场

- 从其他智能体收尾后的 main cb33523 建立 design/fast-first-paint。线上 youngmakers.com.cn 实测 HTML 4,790,011 字节，gzip 2,007,057 字节，单次正文下载约 7.8 秒，响应 Cache-Control: max-age=600。源码在脚本就绪前显示旧迷宫占位，再切换当前卡片，解释了同一次打开时的视觉变化。发布切换期间仍可能缓存旧 HTML。
- 新增 npm run build:static 输出 dist/static，脚本、样式和图片单独加载，CSS/JS 链接附内容版本，学习区 2.85 MB 组件接近视口再请求。离线单文件仍自包含，组件延后执行。完整静态部署包 dist/youngmakers-static.zip，保留样例活动和相对子路径导航。
- 开场用 CSS 实现蓝色棱纹，首帧可跳过；首页就绪且已展示约 1.6 秒后淡出 560ms。断网或脚本失败有 4 秒兜底。减少动态、前进后退及直达子章节跳过。首屏换成与正式卡片一致的卡丁车占位，文案收短并保留课程主按钮。
- 章节接缝沿用 Codrops 的滚动覆盖思路，原波浪为前一轮自绘。本轮改为两层浅色曲线，固定覆盖层位置，仅让内文与首页内容随滚动交接，避免课程顶部露缝。修正海洋画布点击层级，短屏改用正常滚动。
- 浏览器检查 390×844、768×900、1440×900 和 1440×700，首屏未请求学习区脚本，二维码与滑块正常，无横向溢出。人工延迟鲨鱼脚本 3.2 秒仍可点跳过，首屏占位为当前卡丁车图。桌面实际截图检查接缝，理念内容与课程区域间距为零。静态、Worker 和离线构建均成功。改动为实验分支，尚未上线，国内部署后需复测真实网络及微信。
- 最终复测：手机宽度自动退出过程中读到遮罩 opacity 0.302，随后隐藏；减少动态直接进入。静态活动回顾样例能打开并返回相对首页地址。离线单文件在滚到学习区后可操作滑块。

## 2026-11-27 Chrome 预览与文档更新

- 在 Google Chrome 新标签页打开本地静态构建，确认开场退出后显示新版首屏与输入框。本地地址 http://127.0.0.1:8767/?preview=4d58759 。
- 同轮复核正式域名返回 HTTP 200，仍是带 sticky 海洋的旧内联入口，没有本地新版的开场就绪标识。本轮交付为本地文档提交与预览。
- 更新 README、AGENTS、视觉、架构、开发、PRD 与飞书说明，早期重设计提案标为历史。MOTION-LIBS.md 记录当前加载组件、历史实验和流转参考。FRONTEND-WORKFLOW.md 提供后续可复用的 skill 选用顺序与验收流程。

## 2026-11-27 正式发布静态新版

- 按用户要求发布当前版本。保留远端 main 的既有历史和 CNAME，将 dist/static 的目录结构发布到根目录。远端 main 为 fe4e6273b414683819578f53b377c46d23074371，更新前为 536e00c。源码及更新后的文档从 5b780d3 推到远端 source。两个分支均为快进推送。
- GitHub Pages 运行 历史运行 #45949945834 。在 https://youngmakers.com.cn/?v=fe4e627-verify 实测静态标记、鲨鱼输入框和跳过开场入口，首页 HTML 为 17728 字节，首屏没有请求学习区组件。

## 2026-11-27 恢复 LeiBox 开场

按用户反馈恢复原有 LeiBox BlueFlutedGlass WebGL 组件，移除 CSS 棱纹仿制。组件仅在播放开场时请求，保留少年创想家标志及跳过按钮。背景淡入 240ms，正常自动退出在首页就绪及原动效已有可见播放窗口后开始，680ms 交叠淡出后释放组件。减少动态及直达章节仍跳过开场。桌面 1440 与手机 390 宽度实测 WebGL 时钟推进，分别检查自动和手动退出，退出后组件释放。减少动态无组件请求。实际桌面截图已核对。静态、离线和 Worker 构建通过。
发布完成：远端 main 为 3248747，source 的实现为 55358a8。Pages 运行 45950568557 成功。公网 https://youngmakers.com.cn/?v=3248747 在 390px 宽度验证 WebGL 动画帧推进、正常退场、组件释放和首页显示。离线预览实际挂载了原版 WebGL，模拟资源请求失败可正常进入首页。

2026-11-27 联系信息补充：在联系与合作区增加「地址：长沙 · 世界计算长沙智谷 A5 栋」，复用原有两列联系样式。静态、离线、Worker 构建通过。待发布并核验公网。

## 2026-11-27 讲师展示设计预览

用户要求参照人物海报和 LeiBox 品牌海报三联卡片设计三个讲师展示，并预留后续工牌用途。新增 `concepts/teachers/index.html` 与预览照片，单独提供本机预览，不接入公开官网，也未发布。三张原照使用裁切和轻微悬停放大，未做人像抠图或统一背景，姓名、职务、履历待用户确认；预览中的「小许老师」采用用户称呼。参考 LeiBox 品牌海报三联卡片的三联排版和图片放大，未下载或接入其源码；该站注明第三方素材及设计权利需核实。预览经内置浏览器打开并检查窄屏首屏，桌面、平板及手机真机未验证。需下一位继续核对肖像使用、照片清晰度、讲师真实姓名与介绍，完善人物抠图和详情后再决定正式集成及上线。

## 讲师页原照合成预览

本机 `concepts/teachers/` 已替换为原照遮罩合成版。左为深蓝衬衫坐姿照，保留脸和肩部比例，背带已在衣服区域局部修补，建议预览确认衣料细节。中为新版正面托腮照，右为讲课照。三张透明 WebP 与 CSS 背景独立，原始照片保留。此次仅更新本机讲师预览，未发布到正式站。

讲师页遮罩返工。使用人物分割与原照边缘细化替换三张手描遮罩。女讲师白衣靠近白底，重新保留右袖，左侧沿用局部背带修补。检查三张合成图并为预览资源更新版本参数。

讲师预览再次返工。按用户指出的光影质感，用最新三张原照作人物参考制作棚拍合成稿，统一轮廓光、背景光弧与底部收暗。三张裁切图作为 studio WebP 放入本机 `concepts/teachers/`，旧遮罩资产仍可回退。新稿存在生成式修饰，人物相似度由用户确认。正式站未发布。

## 2026-11-27 发布 11 月 28 日青少年 AI 线下一日营

- 首页「近期活动」新增一日营卡片，沿用 11 月 22 日封面。卡片以北京时间在 11 月 29 日零点转入往期，活动详情地址继续可用。现场活动保存在内置记录中，飞书活动表的同步不会覆盖它。
- 活动页 https://youngmakers.com.cn/event.html?slug=camp-2026-11-28 接入课程资料和独立作品表单。两个复制按钮分别提供提示词和正式活动页链接。提示词让智能体检查、整理 HTML 或打包 ZIP，由学员本人选择文件并提交。
- 飞书问卷对访客开放填写，结果保存在飞书。三项必填为学员编号或课堂昵称、作品名、作品文件，不收手机号。老师从飞书云文档的「问卷 → 收集结果」查看作品。延续此流程时，可为每期活动创建独立问卷，只将问卷填写链接放在官网。
- 无痕 Chrome 已打开课程资料并成功提交测试 HTML。登录飞书后的收集结果显示访客「验收测试」记录。测试记录保留作验收标记。正式域名实际验证近期活动筛选、详情页两个飞书入口及两个复制按钮。手机与微信内浏览器未验证。
- 静态、离线、Worker 构建和差异检查通过。Worker 构建补充了现有活动 JSON 的 MIME 类型。正式 Pages 分支 main 为 3ae7e0c，发布运行 历史运行 #46000880643 。

- 本地源码和交接已更新。远端 source 尚未同步，终端的 GitHub 请求无法解析域名，GitHub 连接器写入返回 403，Chrome 在同步时切回用户操作。下次从 source 发版时，先把本次本地源码变更合入，然后重新构建，避免覆盖已上线活动。


## 2026-11-27 调整学员姓名与作品提交流程

- 在原飞书问卷就地把第一题改为「学员姓名」。名称与附件继续必填。刷新填写链接后，已验证三项题目。
- 官网简化 WorkBuddy 提示词。WorkBuddy 负责准备 HTML、ZIP 或其他成品并告诉学员保存位置，学员自行打开原飞书表单填写和上传。
- 飞书「收集结果」后台与填写链接分别使用独立地址。检查后台分享时，已设置为「互联网获得链接的人可阅读」，未修改权限。无痕浏览器实测能进入结果视图。
- 正式 main 提交为 1384a21。公网已确认姓名文案和新提示词，且实测复制成功。远端 source 尚未同步，本地已留源码和交接。


## 2026-11-27 调整 WorkBuddy 成品存放位置

- 活动页说明飞书问卷无需登录。提示词要求 WorkBuddy 保留原件，把以作品命名的成品优先放到桌面，无法写入时放到「下载」，并给出可直接照着选文件的路径示例。学员仍在浏览器完成提交，无需配置飞书 CLI。
- 静态构建和差异检查通过。正式 main 提交 ff487fb，远端 source 尚未同步。
- 公网活动页已确认免登录、桌面和「下载」文案，复制提示词实测成功。WorkBuddy 在学员设备上的文件写入权限尚未实测。


## 2026-11-28 发布创作角色探索问卷

- 用户确认后发布 12 题飞书问卷。公开填写链接为 https://fcnulw7a3y1f.feishu.cn/share/base/form/shrcn3jVVyLnRahwgIcHj7NZ2rf ，答卷后台的文档链接设为组织内可读。
- 11 月 28 日一日营页面在课程资料前增加问卷入口，正式 main 提交 03fc324。使用远端 main 最新活动页作为发布基础，并同步修改本地源码。远端 source 尚未包含该入口。
- 静态构建与 git diff --check 通过。无痕 Chrome 已核对官网入口顺序、实际目标地址和飞书未登录页面。未提交测试答卷。

## 2026-11-28 问卷改为 18 题「创作天赋问卷」（就地修改）

- 用户授权后，在原飞书表单（vewoiUIlNk）就地改题，公开填写链接不变：https://fcnulw7a3y1f.feishu.cn/share/base/form/shrcn3jVVyLnRahwgIcHj7NZ2rf 。旧 12 题移出表单但保留字段和 2 条已有答卷；新增年级、01–18 情境题（每题含「不太确定」）、19 兴趣多选、20 开放题。
- 本地 `site/public/event.html` 问卷入口文案改为「10 分钟答 18 道情境题」，标题改为「创作天赋问卷」。**未构建、未提交、未部署**，线上页面文案仍是旧版，待发布时一并带上。
- 题目、判读规则和报告生成器在 `../研究记录/01_一日营_2026-11/天赋报告_v4/`。
- 追加修改：年级由单选改为自定义文本（覆盖小学到高中）；新增「任务1–6」6 道有答案的任务题，用于区分「会不会」与「想不想做」；表单现共 28 题。
