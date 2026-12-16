# Downloads Sorter

[![License: MIT](https://img.shields.io/badge/license-MIT-3ddc97.svg)](LICENSE)
[![Platform: Windows 10/11 x64](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-3ddc97.svg)](#requirements)
[![Tauri 2](https://img.shields.io/badge/Tauri-2-24c8db.svg)](tauri.conf.json)
[![Rust](https://img.shields.io/badge/Rust-stable-b7410e.svg)](Cargo.toml)
[![Languages: EN / RU / 中文](https://img.shields.io/badge/languages-EN%20%2F%20RU%20%2F%20%E4%B8%AD%E6%96%87-3ddc97.svg)](#languages)
[![Release](https://img.shields.io/github/v/release/qunnoryda/sorter?label=download)](https://github.com/qunnoryda/sorter/releases/latest)

**Downloads Sorter** (Russian: **Сортировщик загрузок**) is a small native Windows app that tidies a folder by file size. It previews every move, never deletes anything, and any sort can be undone with one click.

The app is built with **Rust + Tauri 2** and uses the WebView2 runtime that ships with Windows 11 (and is installed on virtually every Windows 10 machine). There is no local server, no browser tab, no Electron, and no network access.

![Downloads Sorter main window](docs/screenshots/main-en.png)

## Download

Get the latest build from **[Releases](https://github.com/qunnoryda/sorter/releases/latest)**:

| File | Description |
| --- | --- |
| `DownloadsSorter-Setup-1.1.0.exe` | **Installer** — per-user install, Start Menu shortcut, uninstaller. Does not require administrator rights. |
| `DownloadsSorter-Portable-1.1.0.exe` | **Portable** — a single exe, no installation. Settings are still stored in `%LOCALAPPDATA%`. |
| `SHA256SUMS.txt` | SHA-256 checksums for both files. |

> The executables are not code-signed. Windows SmartScreen may show “Windows protected your PC” on first launch — choose **More info → Run anyway**. You can verify the download with the checksums above.

### Requirements

- Windows 10 or Windows 11, 64-bit.
- Microsoft Edge WebView2 Runtime (included in Windows 11; on Windows 10 the installer can bootstrap it).
- No Python, Node.js, browser, or admin rights required to run.

## Features

- **Sort by size.** Files are placed into folders such as `0-1 MB`, `1-10 MB`, `10-50 MB`, `50-100 MB`, `100-500 MB`, `500+ MB`.
- **Flexible size bounds.** Use the **Standard**, **Simple**, or **Detailed** preset, or add your own bounds (for example `25`, `100`, `1000`). The exact folders that will be created are shown live.
- **Preview before moving.** See how many files and how much data will go into each folder. Expand any folder, search files, and inspect the total size and share per bucket.
- **Confirmation dialog.** Before anything is moved, the app shows the destination folders and asks for confirmation.
- **Safe name handling.** If a file with the same name already exists, the new one becomes `photo (1).jpg` — visible in the preview in advance. Existing files are never overwritten.
- **Undo any sort.** One button in the result banner or in **Sort history**. Files return to their original places, and empty folders created by the sort are removed. Undo survives an app restart.
- **Skip unfinished and hidden files.** `.crdownload`, `.part`, `.tmp`, `.opdownload`, and similar unfinished downloads, plus hidden/system files, are skipped by default and can be included in **Options**.
- **Built-in folder picker.** Browse drives and quick-access folders, or type a path directly. The **Explorer** button opens the current folder in Windows Explorer.
- **Three languages.** English (default), Russian, and Simplified Chinese. The switch is in the top-right corner; every label, message, error, and notification is translated, and the native window title follows the selected language.
- **Light and dark themes.** The native window frame follows the selected theme.
- **Everything is local.** No telemetry, no network requests, no uploads.

## Languages

| English (default) | Русский | 中文 |
| :---: | :---: | :---: |
| <img src="docs/screenshots/main-en.png" width="420" alt="English interface"> | <img src="docs/screenshots/main-ru.png" width="420" alt="Русский интерфейс"> | <img src="docs/screenshots/main-zh.png" width="420" alt="中文界面"> |

Folder names are language-neutral (`1-10 MB`) so that a folder structure created by one language stays readable in another.

## How it works

- A file goes into the range `[from, to)`: exactly 1 MB goes to `1-10 MB`, not to `0-1 MB`. Sizes use 1 MB = 1024 × 1024 bytes, matching Windows Explorer.
- Only files directly inside the selected folder are sorted. Nested folders are left untouched.
- Files are **moved**, never deleted or copied outside the selected folder.
- Settings (folder, size bounds, options, language) live in `%LOCALAPPDATA%\DownloadsSorter\settings.json`; sort journals live in `%LOCALAPPDATA%\DownloadsSorter\history\`. These files are outside the sorted folders and survive restarts.
- The app runs as a single instance: launching it again brings the existing window to the front.

## Build from source

### Requirements

- Rust stable with the MSVC toolchain.
- Visual Studio Build Tools with the **Desktop development with C++** workload.
- Node.js 20+ (only for the Tauri CLI and release scripts).
- WebView2 (already present on Windows 11).

### Commands

```powershell
npm install
npm test                 # cargo test + JS syntax checks
npm run build:portable   # release/DownloadsSorter-Portable-<version>.exe
npm run build:installer  # release/DownloadsSorter-Setup-<version>.exe
npm run build:release    # both files + SHA256SUMS.txt
```

The raw binaries are produced in `target\release\` and the NSIS installer in `target\release\bundle\nsis\`; the scripts copy them into `release\` with stable names.

You can also build without Node.js for development:

```powershell
cargo build --release
cargo test
```

The installer requires the Tauri CLI (`npm run build:installer`).

## Project structure

```
sorter/
├── src/
│   ├── main.rs                 — Tauri window, IPC commands, single-instance
│   └── sorter.rs               — sorting, sizes, history, undo, settings, tests
├── static/
│   ├── index.html              — UI markup
│   ├── style.css               — themes and layout
│   ├── i18n.js                 — English / Russian / Chinese dictionaries
│   └── app.js                  — UI logic, calls Rust via Tauri IPC
├── icons/                      — application icons
├── capabilities/default.json   — window permissions
├── scripts/collect-artifacts.mjs — names release files, writes checksums
├── docs/screenshots/           — screenshots used in this README
├── .github/workflows/          — CI and tagged release automation
├── tauri.conf.json             — window, bundle, and installer configuration
├── Cargo.toml / Cargo.lock     — Rust dependencies and release profile
├── package.json                — Tauri CLI and release scripts
└── build.rs                    — Tauri build hook
```

The frontend never talks to a server: it calls Rust directly through Tauri IPC (`get_settings`, `save_settings`, `get_locations`, `get_history`, `scan_folder`, `sort_folder`, `undo_session`, `browse_folder`, `open_in_explorer`). The sorting logic in `sorter.rs` is independent of the UI and covered by tests.

## Privacy

Downloads Sorter does not use the network, does not send analytics, and does not modify files outside the folder you select. All data stays on your computer.

## License

[MIT](LICENSE)

---

## Русский

**Сортировщик загрузок** — настольная программа для Windows, которая раскладывает файлы из выбранной папки по подпапкам в зависимости от размера. Есть предпросмотр до перемещения, защита от перезаписи имён, отмена любой сортировки и три языка интерфейса: английский (по умолчанию), русский и китайский.

Скачать последнюю версию: **[Releases](https://github.com/qunnoryda/sorter/releases/latest)**.

- `DownloadsSorter-Setup-1.1.0.exe` — установщик для текущего пользователя (без прав администратора).
- `DownloadsSorter-Portable-1.1.0.exe` — портативная версия одним файлом.

Программа не удаляет файлы и не отправляет данные в сеть. Настройки и история хранятся в `%LOCALAPPDATA%\DownloadsSorter\`. Имена папок не зависят от языка: `0-1 MB`, `1-10 MB`, `500+ MB`.

Переключатель языка находится в правом верхнем углу окна (кнопка `EN` / `RU` / `ZH`).
