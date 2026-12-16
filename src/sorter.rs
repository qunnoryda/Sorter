//! Ядро «Сортировщика загрузок»: раскладка файлов по папкам в зависимости от размера.
//!
//! Здесь нет привязки к веб-серверу: это обычные функции, которые вызывают
//! Tauri-команды из `main.rs`.

use chrono::{Local, SecondsFormat};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};

pub const APP_NAME: &str = "DownloadsSorter";
pub const VERSION: &str = env!("CARGO_PKG_VERSION");
pub const MB: u64 = 1024 * 1024;
pub const UNFINISHED_SUFFIXES: &[&str] = &[
    ".crdownload", // Chrome / Edge
    ".part",       // Firefox
    ".partial",    // IE / Edge legacy
    ".opdownload", // Opera
    ".download",   // общий вариант
    ".tmp",        // временные файлы
    ".!ut",        // uTorrent
    ".bc!",        // BitComet
];
pub const DEFAULT_THRESHOLDS: [f64; 5] = [1.0, 10.0, 50.0, 100.0, 500.0];
pub const MIN_THRESHOLDS: usize = 1;
pub const MAX_THRESHOLDS: usize = 12;

fn default_true() -> bool {
    true
}

fn default_lang() -> String {
    "en".to_string()
}

fn valid_lang(code: &str) -> bool {
    matches!(code, "en" | "ru" | "zh")
}

// --------------------------------------------------------------------------- //
//  Модели данных (имена полей совпадают с тем, что ждёт интерфейс)
// --------------------------------------------------------------------------- //

#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub struct Options {
    #[serde(default = "default_true")]
    pub skip_unfinished: bool,
    #[serde(default = "default_true")]
    pub skip_hidden: bool,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            skip_unfinished: true,
            skip_hidden: true,
        }
    }
}

#[derive(Clone, Debug, Serialize)]
pub struct Preset {
    pub id: &'static str,
    pub name: &'static str,
    pub thresholds: Vec<f64>,
}

pub fn presets() -> Vec<Preset> {
    vec![
        Preset {
            id: "standard",
            name: "Standard",
            thresholds: vec![1.0, 10.0, 50.0, 100.0, 500.0],
        },
        Preset {
            id: "simple",
            name: "Simple",
            thresholds: vec![10.0, 100.0, 1000.0],
        },
        Preset {
            id: "detailed",
            name: "Detailed",
            thresholds: vec![1.0, 5.0, 10.0, 25.0, 50.0, 100.0, 250.0, 500.0, 1000.0],
        },
    ]
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Settings {
    pub folder: String,
    pub thresholds: Vec<f64>,
    pub options: Options,
    /// Язык интерфейса: en (по умолчанию), ru или zh.
    #[serde(default = "default_lang")]
    pub lang: String,
}

#[derive(Clone, Debug, Serialize)]
pub struct SettingsBundle {
    pub settings: Settings,
    pub presets: Vec<Preset>,
    pub defaults: Settings,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct FileInfo {
    pub name: String,
    pub size: u64,
    pub mtime: i64,
    pub target_name: String,
    pub renamed: bool,
    pub bucket: String,
    pub bucket_index: usize,
}

#[derive(Clone, Debug, Serialize)]
pub struct SkippedItem {
    pub name: String,
    pub reason: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
}

#[derive(Clone, Debug, Serialize)]
pub struct Bucket {
    pub index: usize,
    pub min_mb: f64,
    pub max_mb: Option<f64>,
    pub name: String,
    pub count: usize,
    pub total_size: u64,
    pub files: Vec<FileInfo>,
}

#[derive(Clone, Debug, Serialize)]
pub struct ScanResult {
    pub folder: String,
    pub folder_name: String,
    pub thresholds: Vec<f64>,
    pub buckets: Vec<Bucket>,
    pub skipped: Vec<SkippedItem>,
    pub total_files: usize,
    pub total_size: u64,
    pub options: Options,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct MovedItem {
    pub name: String,
    pub target_name: String,
    pub from: String,
    pub to: String,
    pub size: u64,
    pub bucket: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct FailedItem {
    pub name: String,
    pub error: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct BucketStat {
    pub name: String,
    pub count: usize,
    pub total_size: u64,
}

#[derive(Clone, Debug, Serialize)]
pub struct SortResult {
    pub id: String,
    pub timestamp: String,
    pub folder: String,
    pub moved: Vec<MovedItem>,
    pub failed: Vec<FailedItem>,
    pub moved_count: usize,
    pub moved_size: u64,
    pub failed_count: usize,
    pub buckets: Vec<BucketStat>,
    pub undo_available: bool,
}

fn default_status() -> String {
    "done".to_string()
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Journal {
    #[serde(default)]
    pub id: String,
    #[serde(default)]
    pub app: String,
    #[serde(default)]
    pub version: String,
    #[serde(default)]
    pub timestamp: String,
    #[serde(default)]
    pub folder: String,
    #[serde(default)]
    pub thresholds: Vec<f64>,
    #[serde(default)]
    pub buckets: Vec<String>,
    #[serde(default)]
    pub moved: Vec<MovedItem>,
    #[serde(default)]
    pub failed: Vec<FailedItem>,
    #[serde(default)]
    pub moved_count: usize,
    #[serde(default)]
    pub moved_size: u64,
    #[serde(default)]
    pub failed_count: usize,
    #[serde(default)]
    pub created_dirs: Vec<String>,
    #[serde(default = "default_status")]
    pub status: String,
    #[serde(default)]
    pub undone_at: Option<String>,
    #[serde(default)]
    pub restored: usize,
    #[serde(default)]
    pub undo_failed: Vec<FailedItem>,
}

#[derive(Clone, Debug, Serialize)]
pub struct HistoryItem {
    pub id: String,
    pub timestamp: String,
    pub folder: String,
    pub folder_name: String,
    pub moved_count: usize,
    pub moved_size: u64,
    pub failed_count: usize,
    pub thresholds: Vec<f64>,
    pub buckets: Vec<BucketStat>,
    pub status: String,
    pub undone_at: Option<String>,
    pub restored: usize,
    pub can_undo: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct UndoResult {
    pub id: String,
    pub folder: String,
    pub restored: usize,
    pub failed: Vec<FailedItem>,
    pub failed_count: usize,
    pub removed_dirs: Vec<String>,
    pub summary: HistoryItem,
}

#[derive(Clone, Debug, Serialize)]
pub struct QuickLocation {
    pub id: &'static str,
    pub title: &'static str,
    pub path: String,
    pub exists: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct Locations {
    pub quick: Vec<QuickLocation>,
    pub drives: Vec<String>,
    pub home: String,
    pub home_name: String,
}

#[derive(Clone, Debug, Serialize)]
pub struct DirItem {
    pub name: String,
    pub path: String,
}

#[derive(Clone, Debug, Serialize)]
pub struct BrowseResult {
    pub path: String,
    pub name: String,
    pub parent: Option<String>,
    pub dirs: Vec<DirItem>,
    pub drives: Vec<String>,
}

// --------------------------------------------------------------------------- //
//  Пути и настройки
// --------------------------------------------------------------------------- //

pub fn home_dir() -> PathBuf {
    dirs::home_dir().unwrap_or_else(|| PathBuf::from("."))
}

fn default_base() -> PathBuf {
    if cfg!(windows) {
        match std::env::var("LOCALAPPDATA") {
            Ok(value) if !value.trim().is_empty() => PathBuf::from(value).join(APP_NAME),
            _ => home_dir().join("AppData").join("Local").join(APP_NAME),
        }
    } else {
        home_dir().join(".downloads-sorter")
    }
}

/// Папка с настройками и историей сортировок (вне сортируемой папки).
pub fn data_dir() -> Result<PathBuf, String> {
    let base = match std::env::var("DOWNLOADS_SORTER_DATA") {
        Ok(value) if !value.trim().is_empty() => PathBuf::from(value),
        _ => default_base(),
    };
    fs::create_dir_all(&base).map_err(|error| format!("Не удалось создать папку данных: {error}"))?;
    Ok(base)
}

fn history_dir() -> Result<PathBuf, String> {
    let dir = data_dir()?.join("history");
    fs::create_dir_all(&dir).map_err(|error| format!("Не удалось создать папку истории: {error}"))?;
    Ok(dir)
}

fn settings_path() -> Result<PathBuf, String> {
    Ok(data_dir()?.join("settings.json"))
}

pub fn default_folder() -> String {
    let downloads = home_dir().join("Downloads");
    if downloads.is_dir() {
        display_path(&downloads)
    } else {
        display_path(&home_dir())
    }
}

pub fn default_settings() -> Settings {
    Settings {
        folder: default_folder(),
        thresholds: DEFAULT_THRESHOLDS.to_vec(),
        options: Options::default(),
        lang: default_lang(),
    }
}

pub fn load_settings() -> Settings {
    let mut settings = default_settings();
    let path = match settings_path() {
        Ok(path) => path,
        Err(_) => return settings,
    };
    let raw = match fs::read_to_string(&path) {
        Ok(text) => serde_json::from_str::<serde_json::Value>(&text).unwrap_or(serde_json::Value::Null),
        Err(_) => return settings,
    };
    if let Some(folder) = raw.get("folder").and_then(|v| v.as_str()) {
        if !folder.trim().is_empty() {
            settings.folder = folder.to_string();
        }
    }
    if let Some(value) = raw.get("thresholds") {
        if !value.is_null() {
            if let Ok(list) = serde_json::from_value::<Vec<f64>>(value.clone()) {
                if let Ok(normalized) = normalize_thresholds(&list) {
                    settings.thresholds = normalized;
                }
            }
        }
    }
    if let Some(options) = raw.get("options").and_then(|v| v.as_object()) {
        if let Some(value) = options.get("skip_unfinished").and_then(|v| v.as_bool()) {
            settings.options.skip_unfinished = value;
        }
        if let Some(value) = options.get("skip_hidden").and_then(|v| v.as_bool()) {
            settings.options.skip_hidden = value;
        }
    }
    if let Some(lang) = raw.get("lang").and_then(|v| v.as_str()) {
        if valid_lang(lang) {
            settings.lang = lang.to_string();
        }
    }
    settings
}

pub fn get_settings_bundle() -> SettingsBundle {
    SettingsBundle {
        settings: load_settings(),
        presets: presets(),
        defaults: default_settings(),
    }
}

pub fn save_settings(
    folder: Option<String>,
    thresholds: Option<Vec<f64>>,
    options: Option<Options>,
    lang: Option<String>,
) -> Result<Settings, String> {
    let mut current = load_settings();
    if let Some(folder) = folder {
        if !folder.trim().is_empty() {
            current.folder = folder.trim().to_string();
        }
    }
    if let Some(values) = thresholds {
        current.thresholds = normalize_thresholds(&values)?;
    }
    if let Some(opts) = options {
        current.options = opts;
    }
    if let Some(code) = lang {
        if valid_lang(&code) {
            current.lang = code;
        }
    }
    let path = settings_path()?;
    atomic_write_json(&path, &current)?;
    Ok(current)
}

fn unique_suffix() -> String {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.subsec_nanos())
        .unwrap_or(0);
    format!("{:08x}", nanos)
}

fn atomic_write_json<T: Serialize>(path: &Path, payload: &T) -> Result<(), String> {
    let text = serde_json::to_string_pretty(payload).map_err(|e| e.to_string())?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Не удалось создать папку: {e}"))?;
    }
    let file_name = path
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "data.json".to_string());
    let tmp = path.with_file_name(format!("{file_name}.{}.tmp", unique_suffix()));
    fs::write(&tmp, text.as_bytes()).map_err(|e| format!("Не удалось записать файл: {e}"))?;
    if let Err(error) = fs::rename(&tmp, path) {
        let _ = fs::remove_file(&tmp);
        return Err(format!("Не удалось сохранить файл: {error}"));
    }
    Ok(())
}

// --------------------------------------------------------------------------- //
//  Пороги и корзины размеров
// --------------------------------------------------------------------------- //

/// Проверяет и упорядочивает границы корзин (в мегабайтах).
pub fn normalize_thresholds(values: &[f64]) -> Result<Vec<f64>, String> {
    let mut result: Vec<f64> = Vec::new();
    for &value in values {
        if !value.is_finite() {
            return Err("Граница размера — некорректное число.".to_string());
        }
        if value <= 0.0 {
            return Err("Граница размера должна быть больше нуля.".to_string());
        }
        if value > 1_000_000.0 {
            return Err("Слишком большая граница размера.".to_string());
        }
        let rounded = (value * 10000.0).round() / 10000.0;
        if !result.iter().any(|v| (v - rounded).abs() < 1e-9) {
            result.push(rounded);
        }
    }
    result.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    result.dedup_by(|a, b| (*a - *b).abs() < 1e-9);
    if result.len() < MIN_THRESHOLDS {
        return Err("Нужна хотя бы одна граница размера.".to_string());
    }
    if result.len() > MAX_THRESHOLDS {
        return Err(format!("Слишком много границ — максимум {MAX_THRESHOLDS}."));
    }
    Ok(result)
}

pub fn format_mb(value: f64) -> String {
    let value = (value * 1000.0).round() / 1000.0;
    if (value - value.round()).abs() < 1e-9 {
        return format!("{}", value.round() as i64);
    }
    let mut text = format!("{value:.3}");
    while text.ends_with('0') {
        text.pop();
    }
    if text.ends_with('.') {
        text.pop();
    }
    text
}

fn make_bucket(index: usize, min_mb: f64, max_mb: Option<f64>) -> Bucket {
    // Имена папок не зависят от языка интерфейса: «0-1 MB», «500+ MB».
    let name = match max_mb {
        Some(max) => format!("{}-{} MB", format_mb(min_mb), format_mb(max)),
        None => format!("{}+ MB", format_mb(min_mb)),
    };
    Bucket {
        index,
        min_mb,
        max_mb,
        name,
        count: 0,
        total_size: 0,
        files: Vec::new(),
    }
}

/// Превращает границы [1, 10, 50] в корзины 0-1, 1-10, 10-50, 50+ MB.
pub fn build_buckets(thresholds: &[f64]) -> Vec<Bucket> {
    let values = normalize_thresholds(thresholds).unwrap_or_else(|_| DEFAULT_THRESHOLDS.to_vec());
    let mut buckets = Vec::with_capacity(values.len() + 1);
    let mut prev = 0.0;
    for (index, &upper) in values.iter().enumerate() {
        buckets.push(make_bucket(index, prev, Some(upper)));
        prev = upper;
    }
    buckets.push(make_bucket(values.len(), prev, None));
    buckets
}

/// Индекс корзины: файл попадает в [min, max), последняя корзина — без верха.
pub fn bucket_index_for_size(size_bytes: u64, thresholds: &[f64]) -> usize {
    let size_mb = size_bytes as f64 / MB as f64;
    for (index, &upper) in thresholds.iter().enumerate() {
        if size_mb < upper {
            return index;
        }
    }
    thresholds.len()
}

// --------------------------------------------------------------------------- //
//  Вспомогательные функции для файлов
// --------------------------------------------------------------------------- //

fn case_key(name: &str) -> String {
    name.to_lowercase()
}

fn exists_in(name: &str, taken: &HashSet<String>) -> bool {
    taken.contains(&case_key(name))
}

fn split_ext(filename: &str) -> (&str, &str) {
    if let Some(index) = filename.rfind('.') {
        if index > 0 {
            return (&filename[..index], &filename[index..]);
        }
    }
    (filename, "")
}

/// Подбирает свободное имя: «photo (1).jpg», если такое уже занято.
pub fn unique_target_name(filename: &str, taken: &HashSet<String>) -> String {
    if !exists_in(filename, taken) {
        return filename.to_string();
    }
    let (stem, suffix) = split_ext(filename);
    let mut counter = 1usize;
    loop {
        let candidate = format!("{stem} ({counter}){suffix}");
        if !exists_in(&candidate, taken) {
            return candidate;
        }
        counter += 1;
    }
}

fn names_in_dir(directory: &Path) -> HashSet<String> {
    let mut names = HashSet::new();
    if let Ok(iterator) = fs::read_dir(directory) {
        for entry in iterator.flatten() {
            names.insert(case_key(&entry.file_name().to_string_lossy()));
        }
    }
    names
}

pub fn display_path(path: &Path) -> String {
    let text = path.to_string_lossy().to_string();
    if let Some(rest) = text.strip_prefix(r"\\?\UNC\") {
        format!(r"\\{rest}")
    } else if let Some(rest) = text.strip_prefix(r"\\?\") {
        rest.to_string()
    } else {
        text
    }
}

fn expand_input(raw: &str) -> String {
    let mut text = raw.trim().trim_matches('"').trim().to_string();
    if text == "~" || text.starts_with("~/") || text.starts_with("~\\") {
        let home = display_path(&home_dir());
        text = format!("{}{}", home, &text[1..]);
    }
    if cfg!(windows) && text.contains('%') {
        let mut out = String::new();
        let chars: Vec<char> = text.chars().collect();
        let mut i = 0;
        while i < chars.len() {
            if chars[i] == '%' {
                if let Some(rel_end) = chars[i + 1..].iter().position(|&c| c == '%') {
                    let end = i + 1 + rel_end;
                    let name: String = chars[i + 1..end].iter().collect();
                    if let Ok(value) = std::env::var(&name) {
                        out.push_str(&value);
                        i = end + 1;
                        continue;
                    }
                }
            }
            out.push(chars[i]);
            i += 1;
        }
        text = out;
    }
    text
}

fn resolve_dir(folder: &str) -> Result<PathBuf, String> {
    let trimmed = folder.trim();
    if trimmed.is_empty() {
        return Err("Укажите папку для сортировки.".to_string());
    }
    let expanded = expand_input(trimmed);
    let candidate = PathBuf::from(&expanded);
    if !candidate.exists() {
        return Err(format!("Папка не найдена: {expanded}"));
    }
    let root = fs::canonicalize(&candidate)
        .map_err(|_| format!("Некорректный путь: {expanded}"))?;
    if !root.is_dir() {
        return Err(format!("Это не папка: {}", display_path(&root)));
    }
    Ok(root)
}

#[cfg(windows)]
fn is_hidden(name: &str, meta: &fs::Metadata) -> bool {
    use std::os::windows::fs::MetadataExt;
    if name.starts_with('.') {
        return true;
    }
    let attrs = meta.file_attributes();
    attrs & 0x2 != 0 || attrs & 0x4 != 0
}

#[cfg(not(windows))]
fn is_hidden(name: &str, _meta: &fs::Metadata) -> bool {
    name.starts_with('.')
}

fn friendly_error(error: &std::io::Error) -> String {
    match error.kind() {
        ErrorKind::PermissionDenied => "Нет доступа (файл занят другой программой?)".to_string(),
        ErrorKind::NotFound => "Файл не найден".to_string(),
        _ => match error.raw_os_error() {
            Some(5) | Some(32) | Some(33) => {
                "Нет доступа (файл занят другой программой?)".to_string()
            }
            Some(2) | Some(3) => "Файл не найден".to_string(),
            _ => error.to_string(),
        },
    }
}

fn now_iso() -> String {
    Local::now().to_rfc3339_opts(SecondsFormat::Secs, false)
}

fn new_session_id() -> String {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.subsec_nanos())
        .unwrap_or(0);
    format!("{}-{:06x}", Local::now().format("%Y%m%d-%H%M%S"), nanos & 0xFF_FFFF)
}

// --------------------------------------------------------------------------- //
//  Сканирование (предпросмотр)
// --------------------------------------------------------------------------- //

/// Просматривает папку и строит план: какой файл в какую папку переедет.
pub fn scan_folder(folder: &str, thresholds: &[f64], options: Options) -> Result<ScanResult, String> {
    let limits = normalize_thresholds(thresholds)?;
    let root = resolve_dir(folder)?;
    let mut buckets = build_buckets(&limits);
    let mut skipped: Vec<SkippedItem> = Vec::new();
    let mut taken_cache: HashMap<usize, HashSet<String>> = HashMap::new();
    let mut entries: Vec<(String, FileInfo)> = Vec::new();

    let iterator = fs::read_dir(&root).map_err(|error| {
        if error.kind() == ErrorKind::PermissionDenied {
            format!("Нет доступа к папке: {}", display_path(&root))
        } else {
            format!("Не удалось открыть папку: {error}")
        }
    })?;

    for entry_result in iterator {
        let entry = match entry_result {
            Ok(entry) => entry,
            Err(_) => continue,
        };
        let name = entry.file_name().to_string_lossy().to_string();
        let file_type = match entry.file_type() {
            Ok(t) => t,
            Err(error) => {
                skipped.push(SkippedItem {
                    name,
                    reason: "unreadable".to_string(),
                    detail: Some(error.to_string()),
                });
                continue;
            }
        };
        if !file_type.is_file() {
            continue;
        }
        let meta = match entry.metadata() {
            Ok(meta) => meta,
            Err(error) => {
                skipped.push(SkippedItem {
                    name,
                    reason: "unreadable".to_string(),
                    detail: Some(error.to_string()),
                });
                continue;
            }
        };

        let suffix = Path::new(&name)
            .extension()
            .map(|ext| format!(".{}", ext.to_string_lossy().to_lowercase()))
            .unwrap_or_default();

        if options.skip_unfinished && UNFINISHED_SUFFIXES.contains(&suffix.as_str()) {
            skipped.push(SkippedItem {
                name,
                reason: "unfinished".to_string(),
                detail: None,
            });
            continue;
        }
        if options.skip_hidden && is_hidden(&name, &meta) {
            skipped.push(SkippedItem {
                name,
                reason: "hidden".to_string(),
                detail: None,
            });
            continue;
        }

        let size = meta.len();
        let index = bucket_index_for_size(size, &limits);
        let bucket_name = buckets[index].name.clone();
        if !taken_cache.contains_key(&index) {
            taken_cache.insert(index, names_in_dir(&root.join(&bucket_name)));
        }
        let taken = taken_cache.get_mut(&index).expect("taken cache entry");
        let target_name = unique_target_name(&name, taken);
        taken.insert(case_key(&target_name));

        let mtime = meta
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_secs() as i64)
            .unwrap_or(0);

        let info = FileInfo {
            name: name.clone(),
            size,
            mtime,
            target_name: target_name.clone(),
            renamed: target_name != name,
            bucket: bucket_name,
            bucket_index: index,
        };
        entries.push((case_key(&name), info));
    }

    entries.sort_by(|a, b| a.0.cmp(&b.0));
    let mut total_size = 0u64;
    for (_, info) in entries.iter() {
        let bucket = &mut buckets[info.bucket_index];
        bucket.files.push(info.clone());
        bucket.count += 1;
        bucket.total_size += info.size;
        total_size += info.size;
    }

    let folder_display = display_path(&root);
    let folder_name = root
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .filter(|n| !n.is_empty())
        .unwrap_or_else(|| folder_display.clone());

    Ok(ScanResult {
        folder: folder_display,
        folder_name,
        thresholds: limits,
        buckets,
        skipped,
        total_files: entries.len(),
        total_size,
        options,
    })
}

// --------------------------------------------------------------------------- //
//  Сортировка
// --------------------------------------------------------------------------- //

fn summarize_moved(moved: &[MovedItem], buckets: &[Bucket]) -> Vec<BucketStat> {
    let mut stats: HashMap<String, BucketStat> = HashMap::new();
    for bucket in buckets {
        stats.insert(
            bucket.name.clone(),
            BucketStat {
                name: bucket.name.clone(),
                count: 0,
                total_size: 0,
            },
        );
    }
    for item in moved {
        let entry = stats
            .entry(item.bucket.clone())
            .or_insert_with(|| BucketStat {
                name: item.bucket.clone(),
                count: 0,
                total_size: 0,
            });
        entry.count += 1;
        entry.total_size += item.size;
    }
    let mut result = Vec::new();
    for bucket in buckets {
        if let Some(stat) = stats.remove(&bucket.name) {
            result.push(stat);
        }
    }
    let mut extra: Vec<BucketStat> = stats.into_values().collect();
    extra.sort_by(|a, b| a.name.cmp(&b.name));
    result.extend(extra);
    result
}

/// Перемещает файлы по папкам-корзинам и сохраняет журнал для отмены.
pub fn sort_folder(folder: &str, thresholds: &[f64], options: Options) -> Result<SortResult, String> {
    let scan = scan_folder(folder, thresholds, options)?;
    let root = resolve_dir(folder)?;
    let session_id = new_session_id();
    let timestamp = now_iso();
    let mut created_dirs: Vec<String> = Vec::new();
    let mut moved: Vec<MovedItem> = Vec::new();
    let mut failed: Vec<FailedItem> = Vec::new();

    for bucket in &scan.buckets {
        if bucket.files.is_empty() {
            continue;
        }
        let target_dir = root.join(&bucket.name);
        if !target_dir.exists() {
            match fs::create_dir_all(&target_dir) {
                Ok(()) => created_dirs.push(display_path(&target_dir)),
                Err(error) => {
                    for info in &bucket.files {
                        failed.push(FailedItem {
                            name: info.name.clone(),
                            error: format!("Не удалось создать папку: {error}"),
                        });
                    }
                    continue;
                }
            }
        } else if !target_dir.is_dir() {
            for info in &bucket.files {
                failed.push(FailedItem {
                    name: info.name.clone(),
                    error: "На месте папки назначения находится файл".to_string(),
                });
            }
            continue;
        }

        for info in &bucket.files {
            let src = root.join(&info.name);
            if !src.is_file() {
                failed.push(FailedItem {
                    name: info.name.clone(),
                    error: "Файл исчез во время сортировки".to_string(),
                });
                continue;
            }
            let taken = names_in_dir(&target_dir);
            let target_name = unique_target_name(&info.name, &taken);
            let dst = target_dir.join(&target_name);
            match fs::rename(&src, &dst) {
                Ok(()) => {
                    moved.push(MovedItem {
                        name: info.name.clone(),
                        target_name,
                        from: display_path(&src),
                        to: display_path(&dst),
                        size: info.size,
                        bucket: bucket.name.clone(),
                    });
                }
                Err(error) => {
                    failed.push(FailedItem {
                        name: info.name.clone(),
                        error: friendly_error(&error),
                    });
                }
            }
        }
    }

    let moved_size: u64 = moved.iter().map(|item| item.size).sum();
    let journal = Journal {
        id: session_id.clone(),
        app: APP_NAME.to_string(),
        version: VERSION.to_string(),
        timestamp: timestamp.clone(),
        folder: scan.folder.clone(),
        thresholds: scan.thresholds.clone(),
        buckets: scan.buckets.iter().map(|b| b.name.clone()).collect(),
        moved: moved.clone(),
        failed: failed.clone(),
        moved_count: moved.len(),
        moved_size,
        failed_count: failed.len(),
        created_dirs,
        status: "done".to_string(),
        undone_at: None,
        restored: 0,
        undo_failed: Vec::new(),
    };

    if !moved.is_empty() {
        if let Ok(dir) = history_dir() {
            let path = dir.join(format!("{session_id}.json"));
            if let Err(error) = atomic_write_json(&path, &journal) {
                eprintln!("Не удалось сохранить журнал сортировки: {error}");
            }
        }
    }

    Ok(SortResult {
        id: session_id,
        timestamp,
        folder: scan.folder.clone(),
        moved_count: moved.len(),
        moved_size,
        failed_count: failed.len(),
        buckets: summarize_moved(&moved, &scan.buckets),
        undo_available: !moved.is_empty(),
        moved,
        failed,
    })
}

// --------------------------------------------------------------------------- //
//  История и отмена
// --------------------------------------------------------------------------- //

fn valid_session_id(id: &str) -> bool {
    !id.is_empty()
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

fn load_journal(session_id: &str) -> Result<Journal, String> {
    if !valid_session_id(session_id) {
        return Err("Некорректный идентификатор сортировки.".to_string());
    }
    let dir = history_dir()?;
    let path = dir.join(format!("{session_id}.json"));
    if !path.is_file() {
        return Err("Запись о сортировке не найдена.".to_string());
    }
    let text = fs::read_to_string(&path).map_err(|_| "Не удалось прочитать историю сортировки.".to_string())?;
    serde_json::from_str::<Journal>(&text).map_err(|_| "Не удалось прочитать историю сортировки.".to_string())
}

fn summarize_journal(journal: &Journal) -> HistoryItem {
    let mut counts: HashMap<String, BucketStat> = HashMap::new();
    for item in &journal.moved {
        let entry = counts
            .entry(item.bucket.clone())
            .or_insert_with(|| BucketStat {
                name: item.bucket.clone(),
                count: 0,
                total_size: 0,
            });
        entry.count += 1;
        entry.total_size += item.size;
    }
    let mut buckets = Vec::new();
    for name in &journal.buckets {
        if let Some(stat) = counts.remove(name) {
            buckets.push(stat);
        }
    }
    let mut extra: Vec<BucketStat> = counts.into_values().collect();
    extra.sort_by(|a, b| a.name.cmp(&b.name));
    buckets.extend(extra);

    let folder = journal.folder.clone();
    let folder_name = Path::new(&folder)
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .filter(|n| !n.is_empty())
        .unwrap_or_else(|| folder.clone());
    let moved_count = if journal.moved_count != 0 {
        journal.moved_count
    } else {
        journal.moved.len()
    };
    let moved_size = if journal.moved_size != 0 {
        journal.moved_size
    } else {
        journal.moved.iter().map(|item| item.size).sum()
    };
    let failed_count = if journal.failed_count != 0 {
        journal.failed_count
    } else {
        journal.failed.len()
    };

    HistoryItem {
        id: journal.id.clone(),
        timestamp: journal.timestamp.clone(),
        folder,
        folder_name,
        moved_count,
        moved_size,
        failed_count,
        thresholds: journal.thresholds.clone(),
        buckets,
        status: journal.status.clone(),
        undone_at: journal.undone_at.clone(),
        restored: journal.restored,
        can_undo: !journal.moved.is_empty() && journal.undone_at.is_none(),
    }
}

pub fn list_history(limit: usize) -> Vec<HistoryItem> {
    let mut items: Vec<HistoryItem> = Vec::new();
    let dir = match history_dir() {
        Ok(dir) => dir,
        Err(_) => return items,
    };
    let mut files: Vec<PathBuf> = match fs::read_dir(&dir) {
        Ok(iterator) => iterator
            .flatten()
            .map(|entry| entry.path())
            .filter(|path| path.extension().map(|e| e.eq_ignore_ascii_case("json")).unwrap_or(false))
            .collect(),
        Err(_) => return items,
    };
    files.sort_by(|a, b| b.file_name().cmp(&a.file_name()));
    for path in files.into_iter().take(limit) {
        let text = match fs::read_to_string(&path) {
            Ok(text) => text,
            Err(_) => continue,
        };
        if let Ok(journal) = serde_json::from_str::<Journal>(&text) {
            let mut item = summarize_journal(&journal);
            if item.id.is_empty() {
                item.id = path
                    .file_stem()
                    .map(|s| s.to_string_lossy().to_string())
                    .unwrap_or_default();
            }
            items.push(item);
        }
    }
    items.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));
    items
}

pub fn get_history() -> Vec<HistoryItem> {
    list_history(50)
}

/// Возвращает файлы из последней сортировки обратно в исходную папку.
pub fn undo_session(session_id: &str) -> Result<UndoResult, String> {
    let mut journal = load_journal(session_id)?;
    if journal.undone_at.is_some() {
        return Err("Эта сортировка уже отменена.".to_string());
    }
    let mut restored = 0usize;
    let mut failed: Vec<FailedItem> = Vec::new();
    let mut touched_dirs: HashSet<String> = HashSet::new();
    let folder_path = PathBuf::from(&journal.folder);
    let folder_canon = fs::canonicalize(&folder_path).unwrap_or_else(|_| folder_path.clone());

    for item in journal.moved.iter().rev() {
        let src = PathBuf::from(&item.to);
        let mut dst = PathBuf::from(&item.from);
        if let Some(parent) = src.parent() {
            touched_dirs.insert(display_path(parent));
        }
        if !src.exists() {
            failed.push(FailedItem {
                name: if item.target_name.is_empty() {
                    item.name.clone()
                } else {
                    item.target_name.clone()
                },
                error: "Файл не найден на новом месте".to_string(),
            });
            continue;
        }
        if let Some(parent) = dst.parent() {
            if let Err(error) = fs::create_dir_all(parent) {
                failed.push(FailedItem {
                    name: if item.target_name.is_empty() {
                        item.name.clone()
                    } else {
                        item.target_name.clone()
                    },
                    error: friendly_error(&error),
                });
                continue;
            }
            if dst.exists() {
                let taken = names_in_dir(parent);
                let file_name = dst
                    .file_name()
                    .map(|n| n.to_string_lossy().to_string())
                    .unwrap_or_else(|| item.name.clone());
                let unique = unique_target_name(&file_name, &taken);
                dst = parent.join(unique);
            }
        }
        match fs::rename(&src, &dst) {
            Ok(()) => restored += 1,
            Err(error) => failed.push(FailedItem {
                name: if item.target_name.is_empty() {
                    item.name.clone()
                } else {
                    item.target_name.clone()
                },
                error: friendly_error(&error),
            }),
        }
    }

    let mut removed_dirs: Vec<String> = Vec::new();
    let mut candidates: Vec<String> = journal.created_dirs.clone();
    for dir in touched_dirs {
        if !candidates.contains(&dir) {
            candidates.push(dir);
        }
    }
    candidates.sort_by_key(|dir| std::cmp::Reverse(dir.len()));
    for directory in candidates {
        let path = PathBuf::from(&directory);
        if !path.is_dir() {
            continue;
        }
        let canon = match fs::canonicalize(&path) {
            Ok(canon) => canon,
            Err(_) => continue,
        };
        let is_bucket_dir = canon.parent().map(|p| p == folder_canon).unwrap_or(false);
        let empty = fs::read_dir(&canon)
            .map(|mut it| it.next().is_none())
            .unwrap_or(false);
        if is_bucket_dir && empty && fs::remove_dir(&canon).is_ok() {
            removed_dirs.push(directory);
        }
    }

    journal.undone_at = Some(now_iso());
    journal.restored = restored;
    journal.undo_failed = failed.clone();
    journal.status = "undone".to_string();
    if let Ok(dir) = history_dir() {
        let path = dir.join(format!("{session_id}.json"));
        if let Err(error) = atomic_write_json(&path, &journal) {
            eprintln!("Не удалось обновить журнал сортировки: {error}");
        }
    }

    let summary = summarize_journal(&journal);
    Ok(UndoResult {
        id: session_id.to_string(),
        folder: journal.folder.clone(),
        restored,
        failed_count: failed.len(),
        failed,
        removed_dirs,
        summary,
    })
}

// --------------------------------------------------------------------------- //
//  Обзор файловой системы для выбора папки
// --------------------------------------------------------------------------- //

pub fn quick_locations() -> Vec<QuickLocation> {
    let home = home_dir();
    let candidates: [(&'static str, &'static str, PathBuf); 7] = [
        ("downloads", "Загрузки", home.join("Downloads")),
        ("desktop", "Рабочий стол", home.join("Desktop")),
        ("documents", "Документы", home.join("Documents")),
        ("pictures", "Изображения", home.join("Pictures")),
        ("videos", "Видео", home.join("Videos")),
        ("music", "Музыка", home.join("Music")),
        ("home", "Домашняя папка", home.clone()),
    ];
    let mut result: Vec<QuickLocation> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    for (id, title, path) in candidates {
        let key = display_path(&path).to_lowercase();
        if seen.contains(&key) {
            continue;
        }
        seen.insert(key.clone());
        result.push(QuickLocation {
            id,
            title,
            path: display_path(&path),
            exists: path.is_dir(),
        });
    }
    result
}

pub fn list_drives() -> Vec<String> {
    if !cfg!(windows) {
        return vec!["/".to_string()];
    }
    let mut drives = Vec::new();
    for letter in b'C'..=b'Z' {
        let candidate = format!("{}:\\", letter as char);
        if Path::new(&candidate).exists() {
            drives.push(candidate);
        }
    }
    drives
}

pub fn get_locations() -> Locations {
    let home = home_dir();
    Locations {
        quick: quick_locations(),
        drives: list_drives(),
        home: display_path(&home),
        home_name: home
            .file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or_else(|| display_path(&home)),
    }
}

pub fn browse_folder(path: Option<String>) -> Result<BrowseResult, String> {
    let target = match path {
        Some(value) if !value.trim().is_empty() => PathBuf::from(expand_input(&value)),
        _ => home_dir(),
    };
    let canonical = fs::canonicalize(&target).map_err(|_| format!("Папка не найдена: {}", display_path(&target)))?;
    if !canonical.exists() {
        return Err(format!("Папка не найдена: {}", display_path(&canonical)));
    }
    if !canonical.is_dir() {
        return Err(format!("Это не папка: {}", display_path(&canonical)));
    }

    let iterator = fs::read_dir(&canonical).map_err(|error| {
        if error.kind() == ErrorKind::PermissionDenied {
            format!("Нет доступа к папке: {}", display_path(&canonical))
        } else {
            format!("Не удалось открыть папку: {error}")
        }
    })?;

    let mut dirs: Vec<DirItem> = Vec::new();
    for entry in iterator.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if name.starts_with('.') {
            continue;
        }
        let file_type = match entry.file_type() {
            Ok(t) => t,
            Err(_) => continue,
        };
        if !file_type.is_dir() {
            continue;
        }
        if let Ok(meta) = entry.metadata() {
            if is_hidden(&name, &meta) {
                continue;
            }
        }
        let dir_path = display_path(&canonical.join(&name));
        dirs.push(DirItem { name, path: dir_path });
    }
    dirs.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));

    let parent = match canonical.parent() {
        Some(p) if p != canonical.as_path() => Some(display_path(p)),
        _ => None,
    };
    let drives = if parent.is_none() { list_drives() } else { Vec::new() };
    let display = display_path(&canonical);
    let name = canonical
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .filter(|n| !n.is_empty())
        .unwrap_or_else(|| display.clone());

    Ok(BrowseResult {
        path: display,
        name,
        parent,
        dirs,
        drives,
    })
}

pub fn open_in_explorer(path: &str) -> Result<(), String> {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Err("Путь не указан.".to_string());
    }
    let target = PathBuf::from(expand_input(trimmed));
    if !target.exists() {
        return Err(format!("Папка не найдена: {}", display_path(&target)));
    }
    #[cfg(windows)]
    {
        Command::new("explorer.exe")
            .arg(&target)
            .spawn()
            .map_err(|error| format!("Не удалось открыть Проводник: {error}"))?;
        Ok(())
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&target)
            .spawn()
            .map_err(|error| format!("Не удалось открыть Finder: {error}"))?;
        Ok(())
    }
    #[cfg(all(not(windows), not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(&target)
            .spawn()
            .map_err(|error| format!("Не удалось открыть файловый менеджер: {error}"))?;
        Ok(())
    }
}

// --------------------------------------------------------------------------- //
//  Тесты
// --------------------------------------------------------------------------- //

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(tag: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("ds_rs_{tag}_{}_{}", std::process::id(), nanos));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn make_file(path: &Path, size: usize) {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).unwrap();
        }
        fs::write(path, vec![b'x'; size]).unwrap();
    }

    #[test]
    fn thresholds_and_buckets() {
        let values = normalize_thresholds(&[50.0, 1.0, 10.0, 10.0, 0.5]).unwrap();
        assert_eq!(values, vec![0.5, 1.0, 10.0, 50.0]);
        let buckets = build_buckets(&values);
        let names: Vec<&str> = buckets.iter().map(|b| b.name.as_str()).collect();
        assert_eq!(names, vec!["0-0.5 MB", "0.5-1 MB", "1-10 MB", "10-50 MB", "50+ MB"]);

        let standard = build_buckets(&DEFAULT_THRESHOLDS);
        let names: Vec<&str> = standard.iter().map(|b| b.name.as_str()).collect();
        assert_eq!(
            names,
            vec!["0-1 MB", "1-10 MB", "10-50 MB", "50-100 MB", "100-500 MB", "500+ MB"]
        );

        assert!(normalize_thresholds(&[]).is_err());
        assert!(normalize_thresholds(&[0.0]).is_err());
        assert!(normalize_thresholds(&[-5.0]).is_err());
        assert!(normalize_thresholds(&[1_000_001.0]).is_err());
        let too_many: Vec<f64> = (1..=13).map(|v| v as f64).collect();
        assert!(normalize_thresholds(&too_many).is_err());
        assert_eq!(format_mb(0.25), "0.25");
        assert_eq!(format_mb(25.0), "25");
        assert_eq!(format_mb(0.0004), "0");
    }

    #[test]
    fn bucket_edges_are_half_open() {
        let limits = DEFAULT_THRESHOLDS.to_vec();
        assert_eq!(bucket_index_for_size(MB - 1, &limits), 0);
        assert_eq!(bucket_index_for_size(MB, &limits), 1);
        assert_eq!(bucket_index_for_size(10 * MB, &limits), 2);
        assert_eq!(bucket_index_for_size(500 * MB, &limits), 5);
        assert_eq!(bucket_index_for_size(5000 * MB, &limits), 5);
    }

    #[test]
    fn unique_names_on_conflict() {
        let mut taken: HashSet<String> = HashSet::new();
        taken.insert(case_key("photo.jpg"));
        taken.insert(case_key("photo (1).jpg"));
        assert_eq!(unique_target_name("photo.jpg", &taken), "photo (2).jpg");
        assert_eq!(unique_target_name("other.txt", &taken), "other.txt");
        let mut taken2: HashSet<String> = HashSet::new();
        taken2.insert(case_key("README"));
        assert_eq!(unique_target_name("README", &taken2), "README (1)");
        let mut taken3: HashSet<String> = HashSet::new();
        taken3.insert(case_key(".env"));
        assert_eq!(unique_target_name(".env", &taken3), ".env (1)");
    }

    #[test]
    fn full_flow_scan_sort_undo() {
        let data = temp_dir("data");
        let folder = temp_dir("folder");
        std::env::set_var("DOWNLOADS_SORTER_DATA", &data);

        let thresholds = vec![0.01, 0.1, 500.0];
        let options = Options::default();
        make_file(&folder.join("notes.txt"), 5120);
        make_file(&folder.join("photo.jpg"), 51200);
        make_file(&folder.join("video.mp4"), 307200);
        make_file(&folder.join("installer.exe"), 1_200_000);
        // незавершённая загрузка и файл с точкой в начале — должны пропускаться
        make_file(&folder.join("movie.mp4.crdownload"), 204800);
        make_file(&folder.join(".secret"), 1024);
        // конфликт имён: в папке назначения уже лежит photo.jpg
        make_file(&folder.join("0.01-0.1 MB").join("photo.jpg"), 12345);
        // вложенная папка не трогается
        make_file(&folder.join("sub").join("nested.txt"), 100);

        let scan = scan_folder(folder.to_str().unwrap(), &thresholds, options).unwrap();
        assert_eq!(scan.total_files, 4);
        assert_eq!(scan.skipped.len(), 2);
        assert!(scan.options.skip_hidden);
        let names: Vec<&str> = scan.buckets.iter().map(|b| b.name.as_str()).collect();
        assert_eq!(names, vec!["0-0.01 MB", "0.01-0.1 MB", "0.1-500 MB", "500+ MB"]);
        let mid = &scan.buckets[1];
        assert_eq!(mid.count, 1);
        let renamed = mid.files.iter().find(|f| f.name == "photo.jpg").unwrap();
        assert!(renamed.renamed);
        assert_eq!(renamed.target_name, "photo (1).jpg");

        // коллизия целевого имени с существующим файлом в корне: video.mp4 → video (1).mp4
        make_file(&folder.join("0.1-500 MB").join("video.mp4"), 100);

        let result = sort_folder(folder.to_str().unwrap(), &thresholds, options).unwrap();
        assert_eq!(result.moved_count, 4);
        assert_eq!(result.failed_count, 0);
        assert!(result.undo_available);
        assert!(folder.join("notes.txt").exists() == false);
        assert!(folder.join("0-0.01 MB").join("notes.txt").is_file());
        assert!(folder.join("0.01-0.1 MB").join("photo (1).jpg").is_file());
        assert!(folder.join("0.01-0.1 MB").join("song.mp3").exists() == false);
        assert!(folder.join("0.1-500 MB").join("video (1).mp4").is_file());
        assert!(folder.join("0.1-500 MB").join("installer.exe").is_file());
        // пропущенное и вложенное остались на месте
        assert!(folder.join("movie.mp4.crdownload").is_file());
        assert!(folder.join(".secret").is_file());
        assert!(folder.join("sub").join("nested.txt").is_file());

        let history = get_history();
        assert_eq!(history.len(), 1);
        assert_eq!(history[0].moved_count, 4);
        assert!(history[0].can_undo);
        assert!(history[0].undone_at.is_none());

        let undo = undo_session(&result.id).unwrap();
        assert_eq!(undo.restored, 4);
        assert_eq!(undo.failed_count, 0);
        assert!(folder.join("notes.txt").is_file());
        assert!(folder.join("photo.jpg").is_file());
        assert!(folder.join("video.mp4").is_file());
        assert!(folder.join("installer.exe").is_file());
        // созданные пустые папки удалены, но папка с чужим файлом осталась
        assert!(folder.join("0-0.01 MB").exists() == false);
        assert!(folder.join("0.01-0.1 MB").join("photo.jpg").is_file());
        assert!(folder.join("0.1-500 MB").join("video.mp4").is_file());

        // повторная отмена невозможна
        assert!(undo_session(&result.id).is_err());
        let history = get_history();
        assert_eq!(history.len(), 1);
        assert!(!history[0].can_undo);
        assert_eq!(history[0].restored, 4);

        // настройки: сохранение и загрузка
        let saved = save_settings(
            Some(folder.to_str().unwrap().to_string()),
            Some(vec![5.0, 1.0, 10.0]),
            Some(Options { skip_unfinished: false, skip_hidden: true }),
            Some("zh".to_string()),
        )
        .unwrap();
        assert_eq!(saved.thresholds, vec![1.0, 5.0, 10.0]);
        assert_eq!(saved.lang, "zh");
        let loaded = load_settings();
        assert_eq!(loaded.folder, folder.to_str().unwrap());
        assert_eq!(loaded.thresholds, vec![1.0, 5.0, 10.0]);
        assert!(!loaded.options.skip_unfinished);
        assert!(loaded.options.skip_hidden);
        assert_eq!(loaded.lang, "zh");

        // просмотр папок
        let browsed = browse_folder(Some(folder.to_str().unwrap().to_string())).unwrap();
        assert!(browsed.parent.is_some());
        assert!(browsed.dirs.iter().any(|d| d.name == "sub"));

        let _ = fs::remove_dir_all(&folder);
        let _ = fs::remove_dir_all(&data);
    }
}
