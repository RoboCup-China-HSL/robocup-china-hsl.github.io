# RoboCup China HSL

中国人形机器人足球联赛中英文网站。公开版包含赛事日历、新闻、联赛规则、队伍名录、成绩、技术资源和比赛影像。当前收录 34 支中国队伍（默认名录展示 2026 年参赛的 33 支），16 届赛事共 108 条参赛记录，其中 1 条为中国赛外籍参赛队伍。

## GitHub Pages

发布目录为 [docs](./docs)。在仓库 **Settings → Pages** 选择 **Deploy from a branch**，分支为 `main`，目录为 `/docs`。保存后，GitHub 会在该目录有变动时重新发布。

联赛官网为 [robocup-china-hsl.github.io](https://robocup-china-hsl.github.io/)。页面使用相对资源路径，也可以把 `docs/` 的内容直接放到独立域名的静态服务器上。

公开版暂时关闭报名、上传、登录、成绩修改和审核。浏览网站无需账号、数据库、服务器端接口或 ChatGPT。国际联赛参赛通知和赛事报道继续保留。

## 本机预览

直接用浏览器打开 [docs/index.html](./docs/index.html)，或使用 Node.js 24 运行以下命令。无需安装依赖。

```sh
npm test
npm start
```

访问 [首页](http://127.0.0.1:3000/)、[队伍](http://127.0.0.1:3000/#teams)或[成绩](http://127.0.0.1:3000/#results)。也可以运行 `docker compose up --build -d` 预览同一版本。

## 维护内容

前端采用无构建单向分层结构（`roster.js` → `media.js` → `core.js` → `teams.js` → `app.js`），所有模块挂载在 `globalThis.HSL` 命名空间下，继续支持直接用浏览器通过 `file://` 打开：

| 位置 | 内容 |
| --- | --- |
| [docs/index.html](./docs/index.html) | 精简 HTML 入口壳文件 |
| [docs/main.css](./docs/main.css) | 字体声明、主布局与响应式样式 |
| [docs/teams.css](./docs/teams.css) | 队伍名录、成绩表与逐场比分样式 |
| [docs/roster.js](./docs/roster.js) | 统一赛事元数据（`events`/`upcoming`/`links`/`currentSeason`）、队伍、成绩与比分 |
| [docs/media.js](./docs/media.js) | 画廊顺序、中英文图注、预览图、图片来源与双语新闻数据 |
| [docs/core.js](./docs/core.js) | 双语切换、DOM/HTML 辅助函数、导航图标与通用渲染工具 |
| [docs/teams.js](./docs/teams.js) | 队名归并、分组筛选、搜索、队伍主页、赛历与成绩表逻辑 |
| [docs/app.js](./docs/app.js) | 页眉页脚、页面路由、首屏按需轮播、灯箱与全局事件委托 |
| [docs/photos](./docs/photos) 和 [docs/fonts](./docs/fonts) | 经 Web 优化的展示图、预览缩略图、标识与字体文件 |

### 赛事与队伍维护

- **统一赛事配置**：所有赛事（当季赛事与历届归档）均维护在 [docs/roster.js](./docs/roster.js) 的 `HSL.roster.events` 中，包含 `season`、`series`、`dates`、`venue`、`country`、`reports`、`games` 等字段。新增赛事只需更新 `docs/roster.js`，赛历表、成绩筛选、年份切换与来源链接会自动同步。
- **跨赛季与年份筛选**：中国队伍名录提供可多选的“参赛年份（Years）”筛选器（默认仅选中最新年份，取消全部勾选等效于“全部年份”）。组别徽章、组别菜单和赛事列均随选中年份联动：仅选中 2025 年及以前时保留 `KidSize` / `AdultSize`；只要包含 2026 年及以后，组别列与组别筛选框仅显示 S、M、L。选择具体赛事或在关键词中输入往届赛事名时会自动放宽年份范围。
- **队伍与联队**：队伍名录按 `clubs` 中的英文名排序，每队只显示一次；曾用名/别名维护在各队的 `aliases` 字段。添加参赛记录时，在 `rows` 中保留原始参赛名，用 `team` 指向固定队伍 ID；联队用 `teams` 存放各成员队 ID（例如长沙 CSN 在成绩表中占一行，BigHeroX 与 JLU AIM 的详情页都能查到）。外籍队伍用 `guest` 记录所属机构，仅列入比赛成绩；按赛报推定的名次标记 `inferred`。
- **比分与加时**：所有赛事的逐场比分统一存放在对应 `events[id].games` 中，按组别或赛制分组。每场前五项为阶段、队伍一、比分、队伍二和当地时间，打过加时的场次再附常规时间比分与加时比分，主比分为总分。队伍详情自动将本队得分放在前面。
- **特殊组别与赛制**：澳门的 Major 和 U19 中型组归入 M；长沙的两种赛制归入大型组（`division: "Large"`），按 `configuration` 筛选 Foundation（3v3）与 Advanced（5v5）。

### 图片与新闻维护

- 画廊按 `galleryPhotos` 中的顺序显示，仅作新闻封面的图片放在 `photos` 中。照片的 `file` 指向经 Web 优化的高清展示图（长边上限 2400px），`preview` 指向宽 970px 的缩略图，供画廊、导航预览及移动端响应式加载；首屏轮播仅即时加载当前展示图，其余幻灯片按需预加载。
- 新增高分辨率照片后，可运行 `npm run photos:optimize`（需本机安装 `ffmpeg` / `ffprobe`）自动压缩超大图并生成缺失的 `-preview.jpg`，随后在 [docs/media.js](./docs/media.js) 中更新 `ratio` 与 `preview`。
- 新闻按日期从新到旧维护在 `HSL.media.stories` 中。照片来源见网页的“图片来源”栏目。

修改后运行 `npm test`，再提交到 `main`。

## 历史备份

早期包含报名及审核接口的第 3 版动态站点（原 `site/`、`standalone/`、`snapshot/`）及未压缩原始照片已通过 Git 标签 `archive-v3`（以及原快照提交 [`8f24d545`](https://github.com/RoboCup-China-HSL/robocup-china-hsl.github.io/tree/8f24d545317e782623caab151dba78e8ef086381)）归档保存，主分支仅保留当前静态发布内容。仓库内容和历史在公开后均可访问，请勿提交个人资料、报名附件、数据库、密码或密钥。
