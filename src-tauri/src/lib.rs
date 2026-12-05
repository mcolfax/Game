mod steam;

// Updates are checked and shown in the game itself (src/ui/updater.ts), with a progress banner and a
// "Restart now" button, so a big download or a failure is visible rather than silent.
/// Linux AppImage (Steam Deck): make the audio system start fast.
///
/// The AppImage carries its own GStreamer plugins, and GStreamer scans every plugin the first time anything
/// plays a sound, caching the result in a "registry" keyed by each plugin's path. An AppImage is mounted at a
/// new random path (/tmp/.mount_XXXX) on every launch, so that cache never matched and every launch stalled
/// the game for seconds. Here the plugins are reached through a fixed link in the user's cache folder that is
/// re-pointed at the current mount, so the registry stays valid: only the first launch of a new version
/// scans. That scan also runs in-process (no helper process per plugin), about 3 times faster.
/// Called from main() before any thread exists. Anything unexpected just leaves the defaults.
#[cfg(target_os = "linux")]
pub fn fast_media_startup() {
  use std::env;
  use std::path::PathBuf;
  let Ok(appdir) = env::var("APPDIR") else { return };
  // SAFETY: called first thing in main(), before any other thread is started.
  unsafe { env::set_var("GST_REGISTRY_FORK", "no") };
  let cache = env::var_os("XDG_CACHE_HOME")
    .map(PathBuf::from)
    .or_else(|| env::var_os("HOME").map(|h| PathBuf::from(h).join(".cache")));
  let Some(dir) = cache.map(|c| c.join("debt-to-the-moon")) else { return };
  if std::fs::create_dir_all(&dir).is_err() {
    return;
  }
  // The whole AppDir is linked (not just the plugin folder), so a plugin's "$ORIGIN/.." library paths
  // still lead to the libraries bundled beside it.
  let link = dir.join("appdir");
  let _ = std::fs::remove_file(&link);
  if std::os::unix::fs::symlink(&appdir, &link).is_err() {
    return;
  }
  let link_s = link.to_string_lossy().into_owned();
  for var in ["GST_PLUGIN_SYSTEM_PATH_1_0", "GST_PLUGIN_SYSTEM_PATH", "GST_PLUGIN_PATH_1_0", "GST_PLUGIN_PATH"] {
    if let Ok(v) = env::var(var) {
      if v.contains(&appdir) {
        // SAFETY: as above, still single-threaded.
        unsafe { env::set_var(var, v.replace(&appdir, &link_s)) };
      }
    }
  }
  // Our own registry file, so the system's cache (used by other apps) isn't rewritten with our paths.
  let reg = dir.join("gst-registry.bin");
  unsafe {
    env::set_var("GST_REGISTRY_1_0", &reg);
    env::set_var("GST_REGISTRY", &reg);
  }
}

/// What the page can ask Steam for. `None` in every build but the Steam one (and when Steam is not running).
struct SteamState(Option<steam::Steam>);

#[derive(serde::Serialize)]
struct SteamStatus {
  /// Steam is running and the game is connected to it.
  available: bool,
  /// Steam Cloud is on for this player, so saves can be mirrored there.
  cloud: bool,
}

#[tauri::command]
fn steam_status(steam: tauri::State<SteamState>) -> SteamStatus {
  match &steam.0 {
    Some(s) => SteamStatus { available: true, cloud: s.cloud_enabled() },
    None => SteamStatus { available: false, cloud: false },
  }
}

/// Unlock achievements by id. Returns how many were new.
#[tauri::command(async)]
fn steam_unlock(steam: tauri::State<SteamState>, ids: Vec<String>) -> Result<u32, String> {
  steam.0.as_ref().ok_or("Steam is not available")?.unlock(&ids)
}

#[tauri::command(async)]
fn steam_cloud_read(steam: tauri::State<SteamState>, name: String) -> Result<Option<String>, String> {
  steam.0.as_ref().ok_or("Steam is not available")?.cloud_read(&name)
}

#[tauri::command(async)]
fn steam_cloud_write(steam: tauri::State<SteamState>, name: String, text: String) -> Result<(), String> {
  steam.0.as_ref().ok_or("Steam is not available")?.cloud_write(&name, &text)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  // Before the window or any thread exists: Steam sets environment variables, and a copy started outside Steam
  // relaunches through it and exits here.
  let steam = steam::start();
  tauri::Builder::default()
    .manage(SteamState(steam))
    .invoke_handler(tauri::generate_handler![steam_status, steam_unlock, steam_cloud_read, steam_cloud_write])
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(tauri_plugin_process::init())
    .plugin(tauri_plugin_dialog::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
