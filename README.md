<p align="center"><strong>English</strong> · <a href="README_CN.md">简体中文</a></p>
<p align="center"><img src="public/192.png" width="88" alt="Everyday tear-off calendar icon"></p>
<h1 align="center">Everyday</h1>
<p align="center">Plan a project, see what’s due today, and pick up where you left off.</p>
<p align="center">
  <a href="https://github.com/PeanutsDai/Everyday/releases/latest/download/Everyday-Mac.zip"><strong>↓ Download for Mac</strong></a> ·
  <a href="https://github.com/PeanutsDai/Everyday/releases/latest">Release notes</a> ·
  <a href="LICENSE">MIT license</a>
</p>

Everyday is an offline personal planner for macOS and the local web. It groups tasks by project and keeps your plans in a SQLite database on your device. No account or internet connection is required to use it.

![Daily view with five tasks grouped under Product design, Reading list, and Health & fitness](docs/day-en.png)

## From a project to a daily list

A **project** holds **events**, and each event can have **sub-events**. For example, in *Product design*, the *Home page* event includes *Reader interviews*. Schedule a task called *Summarize interview notes* and it appears in Daily with the label **1.1 Reader interviews**. If you skip sub-events, Everyday puts tasks in the default group, **1.0**.

- **Daily** includes overdue tasks with their original dates. Click a numbered label to open its project. After editing, choose **Back to daily list** or press <kbd>⌘</kbd> + <kbd>[</kbd> to return to your place. Print a compact A4 checklist when you want a paper copy.
- **Projects** lets you move tasks between sub-events of the same event. Postpone a task and the later pending tasks in its group by days or hours. Hourly shifts skip tasks without a time.
- **Calendar** shows color-coded numbers by month and adds sub-event titles by week. Each sub-event appears once per day. Select a date to see its tasks.

| Project details | Month view |
| --- | --- |
| ![Home page project hierarchy in dark mode](docs/project-en.png) | ![Monthly calendar with color-coded sub-events](docs/calendar-en.png) |

![Week view with sub-event numbers and titles for each day](docs/week-en.png)

All screenshots use sample data. On first launch, start with an empty project or load the examples. Use the language menu at the top right to switch between English and Simplified Chinese. The adjacent appearance menu offers Light, Dark and System. Changing the interface language leaves your own text untouched.

## Install or update on Mac

Requires macOS 13 or later. Supports Apple silicon and Intel Macs. The desktop app includes everything it needs.

1. [Download Everyday-Mac.zip](https://github.com/PeanutsDai/Everyday/releases/latest/download/Everyday-Mac.zip) and unzip it.
2. If updating, quit Everyday with <kbd>⌘</kbd> + <kbd>Q</kbd> and back up the data folder listed below.
3. Drag **Everyday.app** into **Applications**. Choose **Replace** if prompted, then reopen the app and check your projects.

The app is ad hoc signed and has not been notarized by Apple. macOS may block the first launch. Verify the source before opening it.

## Data and backups

The desktop and web apps use separate databases and do not sync automatically.

| Edition | Database location |
| --- | --- |
| Mac | `~/Library/Application Support/Everyday/everyday.sqlite` |
| Local web | `data/everyday.sqlite` in the repository |

Quit the desktop app or stop the local server before copying its data folder to a safe location. The databases are unencrypted. Keep them and their backups private.

Items in Trash can be restored for 30 days. Permanently deleting a parent also removes its contents, including items separately moved to Trash.

## Run the web app locally

Install Node.js 24 and run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:4173](http://localhost:4173/) and leave the terminal running. Use `npm start` for subsequent launches or `npm run dev` to rebuild after source changes.

- `npm test` runs browser tests with Google Chrome and a temporary database.
- `npm run mac` builds the desktop app in `release/` on a Mac with Xcode Command Line Tools installed.

## License

[MIT](LICENSE)
