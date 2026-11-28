// Diary/src/lib.rs
mod commands;
mod state;
use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "diary=info,tauri=warn".into()),
        )
        .init();

    tauri::Builder::default()
        .plugin(tauri_plugin_safe_area_insets_css::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_os::init())
        .manage(AppState::new())
        .manage(commands::offline::OfflineCache::default())
        .invoke_handler(tauri::generate_handler![
            commands::fs::save_text_file,
            commands::fs::read_asset,
            commands::net::is_online,
            commands::updates::check_site_update,
            commands::updates::apply_site_update,
            commands::offline::cache_get,
            commands::offline::cache_put,
            commands::offline::cache_clear,
        ])
        .setup(|_app| {
            #[cfg(desktop)]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                _app.deep_link().register_all()?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}