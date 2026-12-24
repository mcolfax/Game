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

/// Clean quits, for the game's crash reports.
///
/// The game counts a session that ends without saying goodbye as a crash (src/ui/diag.ts). In the desktop app the
/// page never hears that it is closing: Cmd-Q, closing the window and the in-game Quit all end the app without the
/// page's `pagehide`, so every quit was reported as a crash. Every clean quit ends here, at `RunEvent::Exit` (on a
/// Mac even Cmd-Q, through applicationWillTerminate), so the app notes the time in a file, and on the next launch
/// the game asks for it before reporting anything. A crash or a forced kill never gets here.
mod clean_exit {
  use std::path::{Path, PathBuf};
  use std::time::{SystemTime, UNIX_EPOCH};
  use tauri::Manager;

  fn path<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Option<PathBuf> {
    app.path().app_data_dir().ok().map(|d| d.join("last-clean-exit"))
  }

  pub fn write(file: &Path, ms: u128) -> std::io::Result<()> {
    if let Some(dir) = file.parent() {
      std::fs::create_dir_all(dir)?;
    }
    std::fs::write(file, ms.to_string())
  }

  pub fn read(file: &Path) -> Option<u64> {
    std::fs::read_to_string(file).ok()?.trim().parse().ok()
  }

  /// Called as the app exits cleanly.
  pub fn note<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    let Some(file) = path(app) else { return };
    let ms = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0);
    let _ = write(&file, ms);
  }

  /// When the app last quit cleanly, in milliseconds since 1970 (the clock the page's `Date.now()` reads), if ever.
  #[tauri::command]
  pub fn last_clean_exit(app: tauri::AppHandle) -> Option<u64> {
    read(&path(&app)?)
  }

  #[cfg(test)]
  mod tests {
    #[test]
    fn writes_and_reads_the_time() {
      let file = std::env::temp_dir().join(format!("dttm-clean-exit-{}", std::process::id())).join("last-clean-exit");
      assert_eq!(super::read(&file), None);
      super::write(&file, 1_765_241_263_123).unwrap();
      assert_eq!(super::read(&file), Some(1_765_241_263_123));
      super::write(&file, 1_765_241_999_000).unwrap();
      assert_eq!(super::read(&file), Some(1_765_241_999_000));
      let _ = std::fs::remove_dir_all(file.parent().unwrap());
    }
  }
}

mod save_image;

/// Restart the app after an update. On macOS the stock `relaunch()` runs the executable directly, so the system
/// does not tie the new process to the old Dock tile: the old icon closes and a second one opens. Here a helper
/// waits for this process to exit, then reopens the `.app` through LaunchServices (`open`), the way a Dock click
/// does, so the same tile carries over. Returns false (nothing done) when not running from a `.app` bundle.
#[tauri::command]
fn restart_app(app: tauri::AppHandle) -> bool {
  #[cfg(target_os = "macos")]
  {
    let bundle = std::env::current_exe().ok().and_then(|exe| {
      exe.ancestors().find(|p| p.extension().is_some_and(|e| e == "app")).map(|p| p.to_path_buf())
    });
    if let Some(bundle) = bundle {
      let script = format!("while kill -0 {} 2>/dev/null; do sleep 0.2; done; /usr/bin/open \"$1\"", std::process::id());
      if std::process::Command::new("/bin/sh").arg("-c").arg(script).arg("sh").arg(&bundle).spawn().is_ok() {
        app.exit(0);
        return true;
      }
    }
  }
  let _ = app;
  false
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(tauri_plugin_process::init())
    .plugin(tauri_plugin_dialog::init())
    .invoke_handler(tauri::generate_handler![clean_exit::last_clean_exit, restart_app, save_image::save_image])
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
    .build(tauri::generate_context!())
    .expect("error while building tauri application")
    .run(|app, event| {
      if let tauri::RunEvent::Exit = event {
        clean_exit::note(app);
      }
    });
}
