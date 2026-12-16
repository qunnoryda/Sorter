## Downloads Sorter 1.1.0

A native Windows app that sorts files into subfolders by size — with a full
preview, safe name handling, undo, and three interface languages.

### Downloads

- **`DownloadsSorter-Setup-1.1.0.exe`** — installer for the current user.
  No administrator rights required; adds a Start Menu shortcut and an
  uninstaller.
- **`DownloadsSorter-Portable-1.1.0.exe`** — portable single-file build.
  Run it from anywhere; settings are still stored in `%LOCALAPPDATA%`.
- **`SHA256SUMS.txt`** — checksums for both executables.

Windows 10/11 x64. WebView2 is included in Windows 11; the installer can
bootstrap it on Windows 10. The binaries are unsigned, so SmartScreen may ask
you to confirm with **More info → Run anyway**.

### What's new in 1.1.0

- **English, Russian, and Chinese interfaces.** English is the default. The
  language switcher is in the top-right corner and every string, message,
  error, dialog, date, and plural form is translated.
- **Native window title follows the language**, as does the version label.
- **Language is remembered** in `settings.json` and `localStorage`.
- **Language-neutral folder names** (`0-1 MB`, `1-10 MB`, `500+ MB`) so the
  sorted structure stays readable in any language.
- **Installer and portable builds** prepared for GitHub Releases, with
  checksums and CI/release workflows.

### Highlights

- Preview every move before it happens; confirm the destination folders.
- Existing files are never overwritten — conflicts become `photo (1).jpg`.
- Undo any sort, even after restarting the app.
- Skip unfinished downloads and hidden/system files by default.
- Light and dark themes; the native frame follows the theme.
- Fully offline: no server, no telemetry, no network requests.

**Full changelog:** [CHANGELOG.md](https://github.com/qunnoryda/sorter/blob/main/CHANGELOG.md)
