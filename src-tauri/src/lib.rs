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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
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
