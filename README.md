# RoboCup China HSL

中国人形机器人足球联赛中英文网站。公开版包含赛事日历、新闻、联赛规则、队伍名录、成绩、技术资源和比赛影像。当前页面展示 11 届已完成赛事、67 条参赛记录和 205 场比赛。名录涵盖 27 支中国队伍，默认展示 2026 年参赛的 26 支。完整档案保留 34 支中国队伍、16 届赛事、108 条参赛记录和 329 场比赛，含 1 条中国赛外籍队伍记录。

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

### 自动化检查

`npm test` 只需要 Node.js，检查中英文页面、数据一致性、预览服务器和图片处理脚本。完整测试还会使用 jsdom 模拟筛选、浏览器历史记录、本地文件打开和赛季切换。首次运行完整测试时安装开发依赖。

```sh
npm ci --ignore-scripts
npm run test:all
```

[GitHub Actions](./.github/workflows/test.yml) 在推送和拉取请求时执行完整测试。开发依赖不会加载到公开网页。

## 维护内容

网站无需构建。浏览器按 [docs/index.html](./docs/index.html) 中的顺序加载普通脚本，模块通过 `globalThis.HSL` 共享数据，支持 `file://`、站点根路径和项目子路径。

| 位置 | 内容 |
| --- | --- |
| [config.js](./docs/data/config.js) | 当前赛季、世界杯通知和规则、联赛链接、尚未产生参赛记录的赛事 |
| [events.js](./docs/data/events.js) | 赛事 ID、日期、举办地、成绩来源、赛历链接和旧网址别名 |
| [matches.js](./docs/data/matches.js) | 各赛事按组别或赛制组织的比分 |
| [clubs.js](./docs/data/clubs.js) 和 [entries.js](./docs/data/entries.js) | 队伍及其别名、参赛记录、名次、证据链接 |
| [media.js](./docs/media.js) | 画廊、图注、图片来源和新闻 |
| [core.js](./docs/core.js) | 语言切换、DOM、链接和通用页面组件 |
| [catalog.js](./docs/catalog.js) | 按赛事系列选择页面可用的赛事、参赛记录、队伍、图片和新闻 |
| [model.js](./docs/model.js) | 赛事名称、队伍索引、联队成员和比分查询 |
| [search.js](./docs/search.js) | 年份、赛事、队名和组别筛选 |
| [router.js](./docs/router.js) | 地址解析、旧链接兼容和历史记录中的筛选条件 |
| [results.js](./docs/results.js) | 成绩表、队伍详情和逐场比分 |
| [teams.js](./docs/teams.js) | 队伍名录、中国赛年份导航、筛选控件和赛历 |
| [app.js](./docs/app.js) | 页面组装、导航、首屏轮播、灯箱和交互 |
| [main.css](./docs/main.css) 和 [teams.css](./docs/teams.css) | 主布局、响应式样式、名录和成绩表 |
| [photos](./docs/photos) 和 [fonts](./docs/fonts) | 展示图、预览图、标识与字体 |

### 控制赛事展示范围

在 [config.js](./docs/data/config.js) 中设置 `visibility.rcap`。当前为 `false`，恢复展示时改为 `true` 并重新发布。每届亚太赛使用 `series: "rcap"` 标记，参赛记录、比分、图片和来源沿用所属赛事的设置。新闻默认跟随封面图所属的赛事。若报道使用了其他赛事的配图，可在新闻数组第六项填写报道对应的赛事 ID。新闻和封面均可展示时才会出现在页面上。

原始资料保留在 `HSL.roster` 和 `HSL.media`。新增页面和搜索功能从 `HSL.catalog` 取数。仅有隐藏赛事记录的队伍不进入名录，相关赛事旧链接转到赛事日历。首页直接移除隐藏照片，不补图。运行 `npm run test:all` 会分别检查隐藏和恢复两种状态。

此设置只控制网页展示。公开仓库、静态脚本及照片文件仍可直接访问。

### 添加赛事和切换赛季

1. 在 `events.js` 新建带年份的永久 ID，例如 `world-2026`。填写 `season`、`series`、首日 `start`（YYYY-MM-DD）、双语 `dates`、`venue`、`country` 及资料来源。赛历和队伍履历按首日倒序排列。保留历史 ID 和 `legacyId`，旧链接 `#results/incheon` 会转到 `#results/world-2026`。
2. 在 `clubs.js` 维护固定队伍 ID 与 `aliases`。在 `entries.js` 中保留当届参赛名，用 `team` 指向队伍。联队使用 `teams` 列出成员，成绩表只计一行，各成员履历都显示这条记录。中国赛外籍队伍用 `guest` 记录所属机构，仅列入比赛成绩。推定的名次标记 `inferred`。
3. 在 `matches.js` 为 `events[id].games` 添加分组。每场只录一次，格式为 `[阶段, 队伍一, 总比分, 队伍二, 当地时间?, 常规比分?, 加时比分?]`。时间采用 `MM/DD HH:mm` 或 `MM/DD`，未知时省略。队名应与当届参赛名一致。队伍详情自动按本队在前显示比分。仁川世界杯的 94 场正赛对应 122 条本队出场记录。
4. 换季时更新 `config.js` 的 `currentSeason`。世界杯公告的年份、地点、截止日期和组别限制由 `worldInfo` 提供，相关链接和名录年份分别维护在 `links` 与 `directoryYear`。其他待办赛事放在 `upcoming`，录入正式赛事时移出。`#china` 指向最近一届中国赛，往届使用 `#china/2025` 等地址。保留已发布的新闻和照片所对应的历史赛事。

北京两届混合赛事统一使用 **RCAP Beijing Masters**。只收录中国队参加的正赛，包括中国队之间的比赛和中外对阵。2025 年共 39 场，2026 年共 22 场。

### 查询规则

- 队伍名录默认选择已有赛事的最新年份。可同时选多个年份，全部取消表示不限年份。“中国赛”“World Cup”等赛事词只在选定年份内查询。输入具体年份会暂时覆盖手选年份，清除关键词后恢复。重新勾选年份时会移除关键词中的年份。
- 仅选旧赛季时显示 KidSize 和 AdultSize。跨越 `divisionChangeYear` 的总览显示 S、M、L，选择具体赛事时使用当届组别。澳门的 Major、U19 中型组归入 M。长沙的大型组可按 Foundation（3v3）与 Advanced（5v5）筛选。
- 成绩页优先匹配完整参赛名。例如搜索 CSN 只列出该联队的成绩和比赛。浏览器前进、后退或切换语言时保留该页面的筛选条件。

### 图片与新闻维护

- 在 [media.js](./docs/media.js) 中按展示顺序维护 `galleryPhotos`。仅用于新闻封面的图片放在 `photos`，新闻在 `stories` 中按日期倒序排列。照片使用对应的赛事 ID，来源按赛事汇总，不受当前赛季影响。
- 安装 ffprobe 后运行 `npm run photos:check` 查看处理计划。脚本会拒绝可能共用预览图的同名文件，检查模式不会写入照片或备份。
- 执行 `npm run photos:optimize` 需要 ffmpeg 和 ffprobe。脚本会缩小长边超过 2400 px 的图片，尝试压缩大于 400 KiB 的文件，并为超过 250 KiB 的图片补充预览图。保留原扩展名。所有输出在临时目录中生成并校验后，脚本先备份再替换。备份位于 `backups/photos/run-*`，需要恢复时将该次备份中的同名文件复制回 `docs/photos/`。
- 根据处理结果在 `media.js` 中维护 `ratio`（实际像素宽/高）、`preview` 和 `previewWidth`（默认 970，较小的预览图填写实际宽度）。修改后运行 `npm run test:all`。

## 历史备份

早期包含报名及审核接口的第 3 版动态站点（原 `site/`、`standalone/`、`snapshot/`）及未压缩原始照片已通过 Git 标签 `archive-v3`（以及原快照提交 [`8f24d545`](https://github.com/RoboCup-China-HSL/robocup-china-hsl.github.io/tree/8f24d545317e782623caab151dba78e8ef086381)）归档保存，主分支仅保留当前静态发布内容。仓库内容和历史在公开后均可访问，请勿提交个人资料、报名附件、数据库、密码或密钥。
