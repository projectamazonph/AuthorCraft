//! Native shell for AuthorCraft.
//!
//! The v0.1 backend exposes app metadata to the webview. Manuscript storage,
//! filesystem export, and AI proxy commands will be added behind the same
//! command boundary in later sprints.

use serde::Serialize;

/// Basic application metadata returned to the frontend.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct AppInfo {
    /// Product name shown in the UI.
    pub name: String,
    /// Semantic version from `Cargo.toml` and `tauri.conf.json`.
    pub version: String,
}

/// Returns the product name and version of the running desktop app.
#[tauri::command]
fn app_info() -> AppInfo {
    AppInfo {
        name: "AuthorCraft".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

/// Starts the Tauri application with the default plugins and command handlers.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![app_info])
        .run(tauri::generate_context!())
        .expect("error while running AuthorCraft");
}

#[cfg(test)]
mod tests {
    use super::app_info;

    #[test]
    fn app_info_reports_product_name_and_version() {
        let info = app_info();
        assert_eq!(info.name, "AuthorCraft");
        assert_eq!(info.version, env!("CARGO_PKG_VERSION"));
    }
}
