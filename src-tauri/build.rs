fn main() {
  // The Steam build loads libsteam_api.so from the folder the game is in (Linux). On Windows the DLL is found beside
  // the exe, and on a Mac the Steam library's own install name already points beside the executable.
  println!("cargo:rerun-if-env-changed=STEAM_APP_ID");
  if std::env::var_os("CARGO_FEATURE_STEAM").is_some() && std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("linux") {
    println!("cargo:rustc-link-arg=-Wl,-rpath,$ORIGIN");
  }
  tauri_build::build()
}
