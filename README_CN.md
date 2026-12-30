<p align="center"><a href="README.md">English</a> · <strong>简体中文</strong></p>
<p align="center"><img src="public/192.png" width="88" alt="Everyday 老黄历图标"></p>
<h1 align="center">Everyday</h1>
<p align="center">把项目拆成每天能做的小事，随时回到上次看到的地方。</p>
<p align="center">
  <a href="https://github.com/PeanutsDai/Everyday/releases/latest/download/Everyday-Mac.zip"><strong>↓ 下载 Mac 版</strong></a> ·
  <a href="https://github.com/PeanutsDai/Everyday/releases/latest">更新说明</a> ·
  <a href="LICENSE">MIT 许可证</a>
</p>

Everyday 是一款离线个人计划工具，提供 Mac 桌面版和本地网页版。它按项目整理每天的待办，把记录保存在本机 SQLite 数据库中。使用时无需注册或联网。

![每日待办按产品设计、阅读计划和生活与运动分组显示五个节点](docs/day.png)

## 从项目到每天

一个**项目**可以包含多个**事件**，每个事件还可以细分为**子事件**。例如，在「产品设计」项目中，给「首页改版」事件添加「读者访谈」子事件，再安排「整理访谈记录」节点。到了指定日期，你就能在每日待办里看到标有 **1.1 读者访谈** 的这一项。如果直接在父事件下添加节点，它会自动归入默认分组 **1.0**。

- **每日待办**会列出逾期未完成的节点，并保留原定日期。点击编号和标题可跳转到项目。编辑后点击「返回每日待办」，或按 <kbd>⌘</kbd> + <kbd>[</kbd> 回到原来的位置。也可以把当天清单紧凑地打印在 A4 纸上。
- **我的项目**支持在同一事件的不同子事件之间移动节点。需要调整计划时，可以按天或小时顺延当前节点及同组后续待办。按小时延期会跳过未设时间的节点。
- **日历**的月视图显示带项目颜色的编号，周视图同时显示子事件标题。同一个子事件每天只列一次，点击日期可查看当天的全部节点。

| 项目详情 | 月视图 |
| --- | --- |
| ![深色模式下的首页改版事件和读者访谈子事件](docs/project.png) | ![用项目颜色区分子事件的月视图](docs/calendar.png) |

![周视图逐日显示子事件编号与标题](docs/week.png)

截图均使用示例数据。首次打开时，可以从空白项目开始，也可以载入示例项目。右上角的语言菜单可切换简体中文和英文，旁边的外观菜单可以选择浅色、深色或跟随系统。切换语言不会改变你填写的内容。

## 安装或升级 Mac 版

适用于 macOS 13 及以上，支持 Apple 芯片和 Intel Mac。桌面版无需另装运行环境。

1. [下载 Everyday-Mac.zip](https://github.com/PeanutsDai/Everyday/releases/latest/download/Everyday-Mac.zip) 并解压。
2. 如果是升级，先按 <kbd>⌘</kbd> + <kbd>Q</kbd> 退出 Everyday，备份下方列出的数据文件夹。
3. 将 **Everyday.app** 拖入「应用程序」。如果提示已有同名应用，选择「替换」，然后重新打开并核对项目。

当前版本仅使用本地签名，未经 Apple 公证。macOS 可能会阻止首次打开，请先确认文件来源。

## 数据与备份

桌面版和网页版分别保存数据，不会自动同步。

| 版本 | 数据库位置 |
| --- | --- |
| Mac 桌面版 | `~/Library/Application Support/Everyday/everyday.sqlite` |
| 本地网页版 | 仓库目录下的 `data/everyday.sqlite` |

备份前请退出桌面应用或停止本地服务，再将对应的数据文件夹复制到安全位置。数据库未加密，请勿公开上传数据库或备份。

垃圾桶中的记录可在 30 天内恢复。永久删除上级时会一并清除其下全部内容，包括已单独移入垃圾桶的记录。

## 从源码运行网页版

安装 Node.js 24，在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开 [localhost:4173](http://localhost:4173/)，保持终端运行。下次启动可执行 `npm start`，修改源码后重新执行 `npm run dev`。

- `npm test` 使用本机 Google Chrome 和临时数据库运行浏览器测试。
- `npm run mac` 在安装了 Xcode Command Line Tools 的 Mac 上构建桌面版，输出位于 `release/`。

## 许可

[MIT 许可证](LICENSE)
