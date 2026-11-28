use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;

/// JS: await window.__TAURI__.core.invoke('save_text_file', { filename, content })
/// Полностью заменяет window.AmoreApp.saveTextFile из DiaryWebClient.kt
#[tauri::command]
pub async fn save_text_file(
    app: AppHandle,
    filename: String,
    content: String,
) -> Result<Option<String>, String> {
    // Санитизация имени: только basename, без ../ и абсолютных путей
    let safe = std::path::Path::new(&filename)
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| "invalid filename".to_string())?
        .to_string();

    let picked = app
        .dialog()
        .file()
        .set_file_name(&safe)
        .add_filter("Text", &["txt"])
        .blocking_save_file();

    let Some(target) = picked else {
        return Ok(None); // пользователь отменил
    };
    let path = target.into_path().map_err(|e| e.to_string())?;
    tokio::fs::write(&path, content.as_bytes())
        .await
        .map_err(|e| e.to_string())?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

/// Доступ к встроенным ассетам сайта (OfflineView.kt / AssetsHelper.kt)
#[tauri::command]
pub async fn read_asset(app: AppHandle, path: String) -> Result<Vec<u8>, String> {
    let resolver = app.path();
    let base = resolver
        .resource_dir()
        .map_err(|e| e.to_string())?
        .join("site");
    let full = base.join(&path);
    // защита от path traversal
    let canon_base = dunce::canonicalize(&base).map_err(|e| e.to_string())?;
    let canon = dunce::canonicalize(&full).map_err(|e| e.to_string())?;
    if !canon.starts_with(&canon_base) {
        return Err("path traversal".into());
    }
    tokio::fs::read(&canon).await.map_err(|e| e.to_string())
}