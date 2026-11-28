// Diary/src/commands/offline.rs
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::Mutex;
use tauri::Manager; // <-- ОБЯЗАТЕЛЬНО для метода .state()

#[derive(Clone)]
pub struct CachedEntry {
    pub body: Vec<u8>,
    pub etag: Option<String>,
    pub stored_at: std::time::Instant,
}

// Реализуем Default, чтобы можно было вызвать .manage(OfflineCache::default())
pub struct OfflineCache(pub Arc<Mutex<HashMap<String, CachedEntry>>>);

impl Default for OfflineCache {
    fn default() -> Self {
        Self(Arc::new(Mutex::new(HashMap::new())))
    }
}

#[tauri::command]
pub async fn cache_get(
    app: tauri::AppHandle,
    key: String,
) -> Result<Option<Vec<u8>>, String> {
    // ИСПРАВЛЕНО: OfflineCache вместо OfflineCacheState
    let cache = app.state::<OfflineCache>();
    let guard = cache.0.lock().await;
    Ok(guard.get(&key).map(|e| e.body.clone()))
}

#[tauri::command]
pub async fn cache_put(
    app: tauri::AppHandle,
    key: String,
    body: Vec<u8>,
    etag: Option<String>,
) -> Result<(), String> {
    let cache = app.state::<OfflineCache>();
    let mut guard = cache.0.lock().await;
    guard.insert(key, CachedEntry {
        body, etag, stored_at: std::time::Instant::now(),
    });
    Ok(())
}

#[tauri::command]
pub async fn cache_clear(app: tauri::AppHandle) -> Result<(), String> {
    let cache = app.state::<OfflineCache>();
    cache.0.lock().await.clear();
    Ok(())
}