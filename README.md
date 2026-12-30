<p align="center"><img src="public/192.png" width="100" alt="老黄历图标"></p>

<h1 align="center">Everyday</h1>

<p align="center">把项目拆成每天能做的小事。</p>
<p align="center"><a href="#快速开始">快速开始</a> · <a href="https://github.com/PeanutsDai/Everyday/releases">Mac 版本</a> · <a href="LICENSE">MIT 许可</a></p>

Everyday 是一款支持中文和英文的个人计划工具。你可以从一个长期项目开始，给每个阶段安排日期，再打开每日待办，看看今天该做什么。无需注册，支持离线使用，记录保存在本机 SQLite 数据库中。

右上角可以切换语言，并选择浅色、深色或跟随系统。界面语言不会改变你填写的内容。

![每日待办按项目分组展示当天安排](docs/day.png)

## 从项目到每天

例如，准备一次旅行时，先建「春游」项目，在「交通」事件下建「火车」和「大巴」两个子事件，再给「火车」添加「比较车次」和「确认订票」两个节点。

- **每日待办**按项目列出当天节点和逾期未完成事项。点击编号与标题可跳转至项目，编辑后用「返回每日待办」回到原位置。支持紧凑 A4 打印。
- **我的项目**支持分层折叠，在同一事件的子事件之间移动节点，或单独顺延一个子事件的后续待办。
- **日历**可以切换月和周。月视图显示项目色和子事件编号，周视图按天列出编号与标题。点击日期查看当天清单。

| 项目详情 · 深色 | 日历 · 月视图 |
| --- | --- |
| ![项目详情](docs/project.png) | ![月视图](docs/calendar.png) |

![周视图](docs/week.png)

以上截图均使用示例数据。首次启动时，可以从空白项目开始，也可以选择「载入示例项目」。

## 快速开始

### Mac 桌面版

适用于 macOS 13 及以上，支持 Apple 芯片和 Intel。前往 [Releases](https://github.com/PeanutsDai/Everyday/releases) 查看已发布的版本。下载 Everyday-Mac.zip 后解压，将 Everyday.app 拖入「应用程序」。桌面版无需安装 Node.js。

升级前请先退出 Everyday 并备份数据。下载新版后替换「应用程序」中的 Everyday.app，重新打开即可。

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
