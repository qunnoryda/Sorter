#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! «Сортировщик загрузок» — настольное приложение (Tauri + Rust + WebView2).
//!
//! Вся логика работы с файлами находится в `sorter.rs`, интерфейс — в `static/`.
//! Приложение не поднимает локальный сервер и не открывает браузер: окно
//! создаётся нативно, а вызовы идут напрямую в Rust через Tauri IPC.

mod sorter;

use sorter::{BrowseResult, HistoryItem, Locations, Options, ScanResult, Settings, SettingsBundle, SortResult, UndoResult};
use tauri::Manager;

#[tauri::command]
fn get_settings() -> SettingsBundle {
    sorter::get_settings_bundle()
}

#[tauri::command]
fn save_settings(
    folder: Option<String>,
    thresholds: Option<Vec<f64>>,
    options: Option<Options>,
    lang: Option<String>,
) -> Result<Settings, String> {
    sorter::save_settings(folder, thresholds, options, lang)
}

#[tauri::command]
fn get_locations() -> Locations {
    sorter::get_locations()
}

#[tauri::command]
fn get_history() -> Vec<HistoryItem> {
    sorter::get_history()
}

#[tauri::command]
fn scan_folder(folder: String, thresholds: Vec<f64>, options: Option<Options>) -> Result<ScanResult, String> {
    sorter::scan_folder(&folder, &thresholds, options.unwrap_or_default())
}

#[tauri::command]
fn sort_folder(folder: String, thresholds: Vec<f64>, options: Option<Options>) -> Result<SortResult, String> {
    sorter::sort_folder(&folder, &thresholds, options.unwrap_or_default())
}

#[tauri::command]
fn undo_session(id: String) -> Result<UndoResult, String> {
    sorter::undo_session(&id)
}

#[tauri::command]
fn browse_folder(path: Option<String>) -> Result<BrowseResult, String> {
    sorter::browse_folder(path)
}

#[tauri::command]
fn open_in_explorer(path: String) -> Result<(), String> {
    sorter::open_in_explorer(&path)
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .invoke_handler(tauri::generate_handler![
            get_settings,
            save_settings,
            get_locations,
            get_history,
            scan_folder,
            sort_folder,
            undo_session,
            browse_folder,
            open_in_explorer,
        ])
        .run(tauri::generate_context!())
        .expect("Не удалось запустить приложение «Сортировщик загрузок»");
}
