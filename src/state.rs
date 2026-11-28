use std::sync::Arc;
use tokio::sync::RwLock;

pub struct AppState {
    pub http: reqwest::Client,
    pub site_version: Arc<RwLock<Option<String>>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            http: reqwest::Client::builder()
                .user_agent(concat!("Diary/", env!("CARGO_PKG_VERSION")))
                .build()
                .expect("http client"),
            site_version: Arc::new(RwLock::new(None)),
        }
    }
}

impl Default for AppState {
    fn default() -> Self { Self::new() }
}