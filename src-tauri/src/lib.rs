use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};
use tauri_plugin_updater::UpdaterExt;

/// Look for a newer release; if there is one, download and install it in the background,
/// then offer to restart. Saying "Later" is fine too: the new version is used on the next launch.
async fn update_quietly(app: AppHandle) -> tauri_plugin_updater::Result<()> {
  let Some(update) = app.updater()?.check().await? else { return Ok(()) };
  let version = update.version.clone();
  update.download_and_install(|_, _| {}, || {}).await?;
  let handle = app.clone();
  app
    .dialog()
    .message(format!("Debt to the Moon {version} is installed. Restart now to play it?"))
    .title("Update ready")
    .buttons(MessageDialogButtons::OkCancelCustom("Restart".into(), "Later".into()))
    .show(move |restart| {
      if restart {
        handle.restart();
      }
    });
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(tauri_plugin_dialog::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      } else {
        // Release builds only: dev runs never try to update themselves.
        let handle = app.handle().clone();
        tauri::async_runtime::spawn(async move {
          // No network, or no release yet: just keep playing.
          let _ = update_quietly(handle).await;
        });
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
