use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};
use sha2::{Digest, Sha256};

#[derive(Debug, Serialize, Deserialize)]
pub struct SiteManifest {
    pub version: String,
    pub zip_url: String,
    pub sha256: String,
}

#[derive(Debug, Serialize)]
pub struct UpdateInfo {
    pub available: bool,
    pub current: Option<String>,
    pub remote: Option<String>,
}

#[tauri::command]
pub async fn check_site_update(app: AppHandle) -> Result<UpdateInfo, String> {
    let state = app.state::<crate::state::AppState>();
    let current = state.site_version.read().await.clone();

    // Ожидаемый манифест: /homework.html/site-manifest.json
    let manifest: SiteManifest = state
        .http
        .get("/homework.html/site-manifest.json")
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;

    Ok(UpdateInfo {
        available: current.as_deref() != Some(manifest.version.as_str()),
        current,
        remote: Some(manifest.version),
    })
}

#[tauri::command]
pub async fn apply_site_update(app: AppHandle) -> Result<(), String> {
    let state = app.state::<crate::state::AppState>();

    let manifest: SiteManifest = state
        .http
        .get("/homework.html/site-manifest.json")
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;

    let bytes = state
        .http
        .get(&manifest.zip_url)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .bytes()
        .await
        .map_err(|e| e.to_string())?;

    // Проверка целостности
    let got = hex::encode(Sha256::digest(&bytes));
    if got != manifest.sha256.to_lowercase() {
        return Err(format!("sha256 mismatch: expected {}, got {}", manifest.sha256, got));
    }

    // Куда распаковывать: app_data_dir/site-<version>/
    let data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let target = data_dir.join(format!("site-{}", manifest.version));
    if target.exists() {
        tokio::fs::remove_dir_all(&target).await.map_err(|e| e.to_string())?;
    }
    tokio::fs::create_dir_all(&target).await.map_err(|e| e.to_string())?;

    let cursor = std::io::Cursor::new(bytes.to_vec());
    let mut zip = zip::ZipArchive::new(cursor).map_err(|e| e.to_string())?;
    zip.extract(&target).map_err(|e| e.to_string())?;

    // Атомарная подмена: current → symlink/указатель на site-<version>
    let current_ptr = data_dir.join("site-current");
    let _ = tokio::fs::remove_file(&current_ptr).await;
    tokio::fs::write(&current_ptr, target.to_string_lossy().as_bytes())
        .await
        .map_err(|e| e.to_string())?;

    *state.site_version.write().await = Some(manifest.version);
    Ok(())
}