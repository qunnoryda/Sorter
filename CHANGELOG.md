# Changelog

All notable changes to Downloads Sorter are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [1.1.0] — 2026-12-16

### Added

- English and Simplified Chinese interfaces alongside Russian. English is now
  the default language.
- Language switcher in the header, in the top-right corner (replacing the theme
  toggle position; the theme button and version pill moved left).
- Language selection is saved in `settings.json` and `localStorage`, and the
  native window title follows the selected language.
- NSIS installer build and a named portable build:
  `DownloadsSorter-Setup-<version>.exe` and
  `DownloadsSorter-Portable-<version>.exe`, plus SHA-256 checksums.
- GitHub Actions workflows for CI and tagged releases.

### Changed

- All interface strings, validation messages, backend errors, notifications,
  dialogs, dates, and plural forms are localized for English, Russian, and
  Chinese.
- Size-folder names are now language-neutral (`0-1 MB`, `500+ MB`) so a folder
  structure stays consistent when the interface language changes.
- Preset names come from the selected language instead of the backend.

### Fixed

- Native window title stays in sync with the interface language.
- Backend error messages are translated on the frontend for all supported
  languages.

## [1.0.0]

- First public Rust + Tauri release: native window, preview, confirmation,
  conflict-safe renaming, undo history, folder picker, light/dark themes, and
  the Russian interface.
