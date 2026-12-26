# RoboCup China HSL

中国人形机器人足球联赛中英文网站。公开版包含赛事日历、新闻、联赛规则、队伍名录、成绩、技术资源和比赛影像。当前收录 27 支中国队伍，15 届赛事共 90 条参赛记录，其中 1 条为中国赛外籍参赛队伍。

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

| 位置 | 内容 |
| --- | --- |
| [docs/index.html](./docs/index.html) | 中英文文案、赛历、导航和主样式 |
| [docs/media.js](./docs/media.js) | 新闻、画廊顺序、中英文图注、来源与许可 |
| [docs/roster.js](./docs/roster.js) | 队伍、参赛用名、名次、比分及来源 |
| [docs/teams.js](./docs/teams.js) | 队名归并、分组筛选、搜索、主页与成绩表 |
| [docs/teams.css](./docs/teams.css) | 队伍及成绩页的桌面和手机样式 |
| [docs/photos](./docs/photos) 和 [docs/fonts](./docs/fonts) | 本站图片、标识、字体和字体许可文件 |

队伍名录按 `clubs` 中的英文名排序，每队只显示一次。添加参赛记录时，在 `rows` 中保留原始参赛名，用 `team` 指向固定的队伍 ID。联队用 `teams` 存放各成员队的 ID。例如，长沙的 CSN 在成绩表中占一行，BigHeroX 和 JLU AIM 的详情页都能查到这条记录。

中国赛页按年份切换，旧届赛事可直接访问 `#china/2025` 或 `#results/china-2025`。2023–2025 年中国赛均为 `KidSize`，赛事和队伍详情使用当年组别。历史赛历、报道链接和双方共享的比分维护在 `roster.chinaArchive`。外籍队伍用 `guest` 记录国别，仅列入比赛成绩。没有确切名次时留空，按赛报推定的名次标记 `inferred`。

世界杯页 `#world` 链接历届中国队成绩。2023–2025 年世界杯收录 10 条分组成绩及 53 场足球正赛，可按 `#results/world-2025` 的格式直接访问。每条参赛记录的 `pool` 为中英文循环赛排名，`record` 依次为胜、平、负场数。比赛按年份和组别存放在 `roster.worldArchive` 的 `games` 中，每场依次记录阶段、队伍一、比分、队伍二和当地时间。两支中国队交手只存一次。比分中的星号表示扩展点球。

历届海外公开赛的成绩可在比赛成绩页和队伍详情中查询，赛事日历直接链接到国际官网。2025 年德国公开赛（`#results/germany-2025`）在 `roster.openArchive` 中收录了清华火神队的 AdultSize 冠军和决赛比分。仅有部分比分时，用 `note` 说明收录范围，未核实整届战绩时不填 `record`。

`roster.games2026` 收录中国赛 36 场比分，以及中国队在德国公开赛 6 场、意大利公开赛 5 场、RCAP 澳门 12 场和长沙 19 场的比分。

每场沿用世界杯的前五项，打过加时的场次再附常规时间比分和加时阶段比分，主比分为总分。长沙按 `Foundation` 和 `Advanced` 区分，其余按组别区分。队伍详情自动将本队得分放在前面，包括加时赛的分项比分。中国赛的三个原始对阵表链接见 `sources.chinaScores`。

中国队伍名录暂以 2026 年参赛的 27 支队伍为范围。默认浏览或只搜索队名、曾用名、学校时，赛事列展示完整参赛历史，组别列只统计 2026 年实际参加的 S、M、L。2025 年及以前的参赛记录保留 `KidSize` 和 `AdultSize`，两者均不折算为 S、M、L。

选择赛事或输入赛事、组别关键词后，组别和赛事列都只展示符合条件的参赛记录。同队参加多个组别时合并到一行。组别菜单根据相关赛事的实际记录生成，只有一个选项时隐藏。切换赛事时清除不适用的组别，清除筛选后恢复默认名录。

澳门的 Major 和 U19 中型组都归入 M。长沙的两种赛制都归入大型组（`division: "Large"`），名录可按 `configuration` 筛选 Foundation（3v3）与 Advanced（5v5），两种赛制分别列出成绩。新增赛事时，同时更新 `docs/teams.js` 中的 `competitions` 和 `sourceFor`。

画廊按 `galleryPhotos` 中的顺序显示。仅用作新闻封面的图片放在 `photos` 中，新闻与画廊可共用同一张图。照片的 `file` 指向原始文件，`ratio` 使用原图宽高。可选的 `preview` 仅供列表和导航预览，点击画廊图片即可查看原图。新闻按日期从新到旧维护在 `stories()` 中。

修改后运行 `npm test`，再提交到 `main`。照片来源见网页的“图片来源”栏目。

## 历史备份

[第 3 版完整快照和原部署说明](https://github.com/RoboCup-China-HSL/robocup-china-hsl.github.io/tree/8f24d545317e782623caab151dba78e8ef086381) 保存了早期报名及审核实现。当前仓库中的 `site/`、`standalone/`、`snapshot/` 用于归档，不在 Pages 发布目录内，本地默认启动和容器也不会运行旧接口。

运行 `npm run verify` 可校验原站 145 个文件，`npm run test:archive` 可使用临时测试数据检查旧版逻辑。备份时两张业务表均为空。仓库内容和历史在公开后均可访问，请勿提交个人资料、报名附件、数据库、密码或密钥。
