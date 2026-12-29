<p align="center"><img src="public/192.png" width="100" alt="老黄历图标"></p>

<h1 align="center">Everyday</h1>

<p align="center">把项目拆成每天能做的小事。</p>
<p align="center"><a href="#快速开始">快速开始</a> · <a href="https://github.com/PeanutsDai/Everyday/releases">Mac 版本</a> · <a href="LICENSE">MIT 许可</a></p>

Everyday 是一款以中式老黄历为灵感的个人计划工具。你可以从一个长期项目开始，给每个阶段安排日期，再打开每日待办，看看今天该做什么。无需注册，支持离线使用，记录保存在本机 SQLite 数据库中。

![每日待办按项目分组展示当天安排](docs/day.png)

## 从项目到每天

比如，准备一次旅行时，可以把「春游」建成一个**项目**，把「交通」和「住宿」分别建成**事件**。再给「交通」添加两个**节点**，周一比较车次，周三确认订票。

- **每日待办**按项目列出当天节点，自动带上逾期未完成的事项，保留原定日期。支持打印当天清单。
- **我的项目**按事件查看计划。行程变化时，可从选中的节点开始，按天或小时顺延后续待办。按小时延期会跳过未设置时间的节点。
- **月历**用项目颜色和事件编号标出安排。点击日期即可查看当天清单。

| 项目详情 | 月历 |
| --- | --- |
| ![项目事件与节点](docs/project.png) | ![月历中的项目标签](docs/calendar.png) |

以上截图均使用示例数据。首次启动时，可以从空白项目开始，也可以选择「载入示例项目」。

## 快速开始

### Mac 桌面版

适用于 macOS 13 及以上，支持 Apple 芯片和 Intel。前往 [Releases](https://github.com/PeanutsDai/Everyday/releases) 查看已发布的版本。下载 Everyday-Mac.zip 后解压，将 Everyday.app 拖入「应用程序」。桌面版无需安装 Node.js。

当前构建仅使用本地签名，未经 Apple 公证。macOS 可能会阻止首次打开，请先确认文件来源。

### 从源码运行网页版

安装 Node.js 24，在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开 [localhost:4173](http://localhost:4173/)，保持终端运行。下次启动可执行 `npm start`。修改源码后重新执行 `npm run dev`。

### 测试与打包

- `npm test` 使用本机 Google Chrome 和临时数据库运行浏览器测试。
- `npm run mac` 在安装了 Xcode Command Line Tools 的 Mac 上构建桌面版。请先运行 `npm ci`。输出位于 `release/`。

## 数据与备份

两个版本独立存储，不自动同步。清理浏览器缓存不会删除已写入 SQLite 的记录。

| 版本 | 数据库位置 |
| --- | --- |
| Mac 桌面版 | `~/Library/Application Support/Everyday/everyday.sqlite` |
| 本地网页版 | 仓库目录下的 `data/everyday.sqlite` |

备份前请退出桌面应用或停止本地服务，再将对应的数据目录复制到安全位置。数据库未加密，请勿公开上传。项目移入垃圾桶后可在 30 天内恢复，过期后会在读取数据时清理。

## 许可

本项目采用 [MIT 许可证](LICENSE)。
