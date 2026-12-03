// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
  // Before anything else starts a thread: the environment is only safe to change while single-threaded.
  #[cfg(target_os = "linux")]
  app_lib::fast_media_startup();
  app_lib::run();
}
