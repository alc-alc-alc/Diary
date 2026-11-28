use tauri::{AppHandle, Manager, Runtime};

#[tauri::command]
pub async fn is_online<R: Runtime>(app: AppHandle<R>) -> Result<bool, String> {
    // Простейший вариант — ping через HTTP HEAD на ваш домен.
    // На Android правильнее использовать connectivity plugin,
    // но для совместимости с desktop оставим так.
    let state = app.state::<crate::state::AppState>();
    match state
        .http
        .head("/homework.html/")
        .timeout(std::time::Duration::from_secs(3))
        .send()
        .await
    {
        Ok(r) => Ok(r.status().is_success() || r.status().is_redirection()),
        Err(_) => Ok(false),
    }
}