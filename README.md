# RoboCup China HSL

本仓库保存 2026 年 12 月 26 日线上第 3 版的全部源码和静态资源。独立入口复用同一份页面、队伍数据与报名审核逻辑。使用 Node.js 24 即可运行，无需访问 ChatGPT 或安装 npm 依赖。

## 本机查看

```sh
git clone https://github.com/YiranWang2004/RoboCup_China_HSL_Website.git
cd RoboCup_China_HSL_Website
node --version
npm run verify
npm test
npm start
```

如果使用 ZIP，解压后直接在有本文件的根目录运行最后四条命令。只有 Node.js 时可直接用 `node standalone/server.mjs` 启动。SQLite 模块可能显示实验性功能提示。

打开 [首页](http://127.0.0.1:3000/)、[中国队伍](http://127.0.0.1:3000/#teams)、[比赛成绩](http://127.0.0.1:3000/#results)、[JLU AIM](http://127.0.0.1:3000/#team/jlu-aim)、[报名资料](http://127.0.0.1:3000/#desk) 或 [审核后台](http://127.0.0.1:3000/#review)。所有页面支持中英文切换，图片和字体从本机加载。原文、赛事官方申请系统等外部链接仍需联网。

## 账号与权限

公开页面无需账号。独立版由服务器管理员开通账号，不继承原站登录会话。请把下面的示例邮箱换成实际邮箱，终端会提示输入密码。

```sh
node standalone/account.mjs reviewer admin@example.org
node standalone/account.mjs team captain@example.org
```

- `team` 可以为名录中的队伍上传报名资料、提交成绩补充和更正，查看自己的文件，撤回待审提交。队伍身份由审核人核实。
- `reviewer` 可以查看所有提交，在 `/#review` 接收文件、退回申请、批准发布成绩。报名文件不会公开，也不会被自动转交给外部赛事系统。
- 对同一邮箱重新执行命令会设置新密码和角色，并撤销旧会话。请用独立的账号分别测试提交者和审核人。所有命令须使用同一 `DATA_DIR`。默认没有账号和预设密码。

## 备份内容

| 所在位置 | 用途 |
| --- | --- |
| `site/` | 线上 v3 的 145 个原始文件，保留原有构建配置和锁文件 |
| `site/lib/shell.html` | 全站 HTML、红色样式、导航、新闻、赛事及双语交互 |
| `site/lib/roster.json` | 22 个队伍主页、51 条成绩与奖项记录、已知比分和来源 |
| `site/public/` | 11 张照片及标识、8 份字体文件、许可说明、资料管理脚本和样式 |
| `site/lib/portal.mjs`、`site/drizzle/` | 上传、授权、审核及成绩更新逻辑和数据库结构 |
| `snapshot/production.json` | 来源版本、提交标识和两张业务表的初始快照 |
| `snapshot/files.json` | 逐文件 SHA-256 校验值 |
| `standalone/` | 自托管 HTTP 服务、账号、SQLite、本地文件存储、备份和恢复测试 |

线上源码提交为 `e3002df3e4de9574798619bc95aa18126ef0281b`。原始子目录的 Git tree 为 `543d30e3dc6c4fe50108d59d5b9c7b3ad0a8c05b`。本仓库初始版本可运行 `git rev-parse HEAD:site` 进行比对。`npm run verify` 也能在 ZIP 解压目录校验源码。修改原版文件后，校验会报告与快照的差异。

| 2026 赛事 | 记录数 |
| --- | ---: |
| 中国赛 | 24 |
| RCAP 天津 | 5 |
| 仁川世界杯 | 14 |
| RCAP 澳门 | 5 |
| RCAP 长沙 | 3 |

以上数字按组别、原报名名和奖项计数。跨组别队伍共享主页。原站已审核更新表 `history` 和提交表 `submissions` 在此次备份时均为空，没有需要迁移的报名附件记录。初始队伍与成绩从 `roster.json` 加载。

## 迁移至自有域名

服务支持单台服务器和持久化磁盘。需要 Node.js 进程或容器来提供登录、上传和审核接口。请保持网站挂载在域名根路径。

1. 将域名解析到服务器，在服务器上克隆仓库。独立版启动前，设置外部访问地址和持久化目录。将示例域名替换为实际值。
2. 在服务器上使用下面任一方式启动服务。将配置写入进程管理器或容器部署配置，确保重启后仍有效。
3. 在宿主机通过 HTTPS 反向代理将该域名转发给 `127.0.0.1:3000`。仓库附有 `Caddyfile.example` 模板。代理的请求体上限应至少为 26 MiB，应用单文件上限为 25 MiB。
4. 访问 `/#teams`，检查图片与队伍主页，创建两类账号后测试上传、审核、文件下载和服务重启。新站确认无误后再切换正式流量。

### Node.js

```sh
export PUBLIC_ORIGIN=https://hsl.example.org
export DATA_DIR="$HOME/robocup-hsl-data"
export BACKUP_DIR="$HOME/robocup-hsl-backups"
node standalone/account.mjs reviewer admin@example.org
npm start
```

`HOST` 默认是 `127.0.0.1`，`PORT` 默认是 `3000`。本地试用可不设 `PUBLIC_ORIGIN`。远程部署时该变量需要和浏览器看到的 HTTPS 地址一致。

### Docker Compose

```sh
export PUBLIC_ORIGIN=https://hsl.example.org
docker compose up --build -d
docker compose exec hsl node standalone/account.mjs reviewer admin@example.org
docker compose exec hsl node standalone/account.mjs team captain@example.org
docker compose exec hsl node standalone/backup.mjs
```

容器将私有数据保存在 `hsl-data` 卷、备份保存在 `hsl-backups` 卷。保留这两个卷，并在其他存储位置另存加密副本。

## 以后更新和恢复业务数据

这是一次性快照。当前线上网站、仓库和自托管实例不会互相自动同步。如果旧站在切换前有新增报名或成绩，先暂停写入，重新导出最新的业务表与关联附件，核对上传者和新账号的对应关系，再切换域名。旧站身份标识不能直接当作独立版账号。

自托管版默认使用根目录下的 `data/hsl.sqlite` 和 `data/registrations/`。运行 `npm run backup` 复制数据库和有关联的附件，检查完整性和文件大小，并清除备份中的会话。备份保存在 `backups/` 下的独立时间目录，可通过 `BACKUP_DIR` 更改。恢复时先停服，将 `DATA_DIR` 指向选定的备份目录的**工作副本**，再重启。应将备份放在仓库和公开静态目录之外，限制访问并定期演练恢复。

本仓库没有包含用户账号、密码、管理员邮箱配置、原站密钥或私人报名文件。请勿把后续产生的私有数据提交到 Git。

