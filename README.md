# RoboCup China HSL

中国人形机器人足球联赛中英文网站。公开版包含赛事日历、新闻、联赛规则、队伍名录、成绩、技术资源和比赛影像。当前收录 22 支中国队伍、5 项赛事、51 条参赛成绩及奖项记录。

## GitHub Pages

发布目录为 [docs](./docs)。在仓库 **Settings → Pages** 选择 **Deploy from a branch**，分支为 `main`，目录为 `/docs`。保存后，GitHub 会在该目录有变动时重新发布。

项目网址为 [yiranwang2004.github.io/RoboCup_China_HSL_Website/](https://yiranwang2004.github.io/RoboCup_China_HSL_Website/)。页面使用相对资源路径，也可以把 `docs/` 的内容直接放到独立域名的静态服务器上。

公开版暂时关闭报名、上传、登录、成绩修改和审核。浏览网站无需账号、数据库、服务器端接口或 ChatGPT。国际联赛参赛通知和赛事报道继续保留。

## 本机预览

直接用浏览器打开 [docs/index.html](./docs/index.html)，或使用 Node.js 24 运行以下命令。无需安装依赖。

```sh
npm test
npm start
```

访问 [首页](http://127.0.0.1:3000/)、[队伍](http://127.0.0.1:3000/#teams)、[成绩](http://127.0.0.1:3000/#results) 或 [项目路径预览](http://127.0.0.1:3000/RoboCup_China_HSL_Website/)。也可以运行 `docker compose up --build -d` 预览同一版本。

## 维护内容

| 位置 | 内容 |
| --- | --- |
| [docs/index.html](./docs/index.html) | 中英文文案、赛历、新闻、导航和主样式 |
| [docs/roster.js](./docs/roster.js) | 队伍、参赛用名、名次、比分及来源 |
| [docs/teams.js](./docs/teams.js) | 队名归并、分组筛选、搜索、主页与成绩表 |
| [docs/teams.css](./docs/teams.css) | 队伍及成绩页的桌面和手机样式 |
| [docs/photos](./docs/photos) 和 [docs/fonts](./docs/fonts) | 本站图片、标识、字体和字体许可文件 |

各队使用固定的队伍 ID。更名或跨组参赛时，保留原参赛名并引用同一 ID。例见 `jlu-aim`、`cau-mountain-sea` 和 `sjtu-szsh`。修改后运行 `npm test`，再提交到 `main`。照片来源见网页的“图片来源”栏目。

## 历史备份

[第 3 版完整快照和原部署说明](https://github.com/YiranWang2004/RoboCup_China_HSL_Website/tree/8f24d545317e782623caab151dba78e8ef086381) 保存了早期报名及审核实现。当前仓库中的 `site/`、`standalone/`、`snapshot/` 用于归档，不在 Pages 发布目录内，本地默认启动和容器也不会运行旧接口。

运行 `npm run verify` 可校验原站 145 个文件，`npm run test:archive` 可使用临时测试数据检查旧版逻辑。备份时两张业务表均为空。仓库内容和历史在公开后均可访问，请勿提交个人资料、报名附件、数据库、密码或密钥。
