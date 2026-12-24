//! "Save image" on the printed cards (src/ui/share-card.ts). The web view is no help here: on a Mac a download link does
//! nothing unless the app handles it, and nowhere does the page hear whether the file was written.
//!
//! The page hands over the picture and a name to suggest; the app does the asking and the writing, so the page never
//! names a path and holds no dialog or file permission (capabilities/default.json). Only a PNG is ever written.
use std::fs::{self, OpenOptions};
use std::io::{self, ErrorKind, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

use tauri::ipc::{InvokeBody, Request};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

const PNG: &[u8] = b"\x89PNG\r\n\x1a\n";
/// Far above any card (about 100 KB).
const MAX_BYTES: usize = 32 << 20;

/// Where the picture went, for the message on the card.
#[derive(Debug, PartialEq, serde::Serialize)]
pub struct Saved {
  file: String,
  folder: String,
}

/// Save the PNG in the request's body, suggesting the name in its `file-name` header. `None` when the player cancelled;
/// an error is the reason in a few words.
#[tauri::command]
pub async fn save_image(window: tauri::WebviewWindow, request: Request<'_>) -> Result<Option<Saved>, String> {
  static ASKING: AtomicBool = AtomicBool::new(false);
  let png = png_of(request.body())?;
  let name = safe_name(request.headers().get("file-name").and_then(|v| v.to_str().ok()).unwrap_or(""));
  let downloads = window.path().download_dir().ok();

  if no_dialogs(|k| std::env::var(k).ok()) {
    let dir = downloads.ok_or("there is no Downloads folder")?;
    return save_in(&dir, &name, &png).map(|p| Some(saved(&p))).map_err(reason);
  }
  // One save window at a time, whatever the page asks for.
  if ASKING.swap(true, Ordering::SeqCst) {
    return Err("a save window is already open".into());
  }
  let mut dialog = window.dialog().file().set_parent(&window).set_title("Save image").set_file_name(&name).add_filter("PNG image", &["png"]);
  if let Some(dir) = downloads.filter(|d| d.is_dir()) {
    dialog = dialog.set_directory(dir);
  }
  let picked = tauri::async_runtime::spawn_blocking(move || dialog.blocking_save_file()).await;
  ASKING.store(false, Ordering::SeqCst);
  let Some(picked) = picked.map_err(|_| "the save window did not open")? else { return Ok(None) };
  let path = picked.into_path().map_err(|_| "that is not a folder on this computer")?;
  save_at(&path, &png).map(|p| Some(saved(&p))).map_err(reason)
}

/// The request's picture. It arrives as raw bytes, or as a list of numbers where the web view falls back to messages.
fn png_of(body: &InvokeBody) -> Result<Vec<u8>, String> {
  let bytes = match body {
    InvokeBody::Raw(b) => b.clone(),
    InvokeBody::Json(v) => serde_json::from_value(v.clone()).map_err(|_| "there was no picture to save")?,
  };
  if !bytes.starts_with(PNG) || bytes.len() > MAX_BYTES {
    return Err("there was no picture to save".into());
  }
  Ok(bytes)
}

/// A plain `something.png`, whatever was asked for: no folders, no dots, nothing a file system could trip over.
fn safe_name(asked: &str) -> String {
  let stem = asked.strip_suffix(".png").unwrap_or(asked);
  let clean: String = stem.chars().map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '-' }).take(100).collect();
  let clean = clean.trim_matches('-');
  format!("{}.png", if clean.is_empty() { "debt-to-the-moon" } else { clean })
}

/// Steam Deck and Big Picture: a system window cannot be worked with a controller there, so the picture goes straight to
/// Downloads.
fn no_dialogs(env: impl Fn(&str) -> Option<String>) -> bool {
  ["SteamDeck", "SteamTenfoot"].iter().any(|k| env(k).as_deref() == Some("1")) || env("GAMESCOPE_WAYLAND_DISPLAY").is_some()
}

/// Write where the player chose. The save window has already asked about replacing a file of that name, but not about the
/// name with `.png` put on the end, so then nothing is replaced.
fn save_at(path: &Path, png: &[u8]) -> io::Result<PathBuf> {
  if path.extension().is_some_and(|e| e.eq_ignore_ascii_case("png")) {
    fs::write(path, png)?;
    return Ok(path.to_path_buf());
  }
  let (Some(dir), Some(name)) = (path.parent(), path.file_name()) else { return Err(ErrorKind::InvalidInput.into()) };
  save_new(dir, &name.to_string_lossy(), png)
}

/// Write into a folder under this name.
fn save_in(dir: &Path, name: &str, png: &[u8]) -> io::Result<PathBuf> {
  fs::create_dir_all(dir)?;
  save_new(dir, name.strip_suffix(".png").unwrap_or(name), png)
}

/// Write `stem.png`, or `stem (1).png` and so on, never over a file that is there.
fn save_new(dir: &Path, stem: &str, png: &[u8]) -> io::Result<PathBuf> {
  for n in 0..1000 {
    let path = dir.join(if n == 0 { format!("{stem}.png") } else { format!("{stem} ({n}).png") });
    match OpenOptions::new().write(true).create_new(true).open(&path) {
      Ok(mut file) => {
        if let Err(e) = file.write_all(png) {
          let _ = fs::remove_file(&path); // half a picture is no use
          return Err(e);
        }
        return Ok(path);
      }
      Err(e) if e.kind() == ErrorKind::AlreadyExists => {}
      Err(e) => return Err(e),
    }
  }
  Err(ErrorKind::AlreadyExists.into())
}

fn saved(path: &Path) -> Saved {
  let name = |p: Option<&std::ffi::OsStr>| p.map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
  Saved { file: name(path.file_name()), folder: name(path.parent().and_then(Path::file_name)) }
}

/// Why it failed, in the player's words.
fn reason(e: io::Error) -> String {
  match e.kind() {
    ErrorKind::PermissionDenied | ErrorKind::ReadOnlyFilesystem => "that folder does not allow it".into(),
    ErrorKind::NotFound => "that folder is not there".into(),
    ErrorKind::StorageFull | ErrorKind::QuotaExceeded => "the disk is full".into(),
    other => other.to_string(),
  }
}

#[cfg(test)]
mod tests {
  use super::*;

  fn folder(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("dttm-save-{name}-{}", std::process::id()));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).unwrap();
    dir
  }
  fn png(tail: &str) -> Vec<u8> {
    [PNG, tail.as_bytes()].concat()
  }

  #[test]
  fn takes_a_png_and_nothing_else() {
    assert_eq!(png_of(&InvokeBody::Raw(png("x"))), Ok(png("x")));
    assert_eq!(png_of(&InvokeBody::Json(serde_json::json!(png("x")))), Ok(png("x")));
    for bad in [InvokeBody::Raw(b"#!/bin/sh".to_vec()), InvokeBody::Raw(vec![]), InvokeBody::Json(serde_json::json!({ "path": "/etc" }))] {
      assert!(png_of(&bad).is_err());
    }
    let mut big = png("");
    big.resize(MAX_BYTES + 1, 0);
    assert!(png_of(&InvokeBody::Raw(big)).is_err());
  }

  #[test]
  fn names_cannot_leave_the_folder() {
    assert_eq!(safe_name("debt-to-the-moon-paid-7e4je7m.png"), "debt-to-the-moon-paid-7e4je7m.png");
    assert_eq!(safe_name("../../.bashrc"), "bashrc.png");
    assert_eq!(safe_name("C:\\Windows\\x.exe"), "C--Windows-x-exe.png");
    assert_eq!(safe_name(""), "debt-to-the-moon.png");
    assert_eq!(safe_name(&"a".repeat(500)).len(), 104);
  }

  #[test]
  fn never_replaces_a_file_the_player_was_not_asked_about() {
    let dir = folder("new");
    assert_eq!(save_in(&dir, "a.png", &png("1")).unwrap(), dir.join("a.png"));
    assert_eq!(save_in(&dir, "a.png", &png("2")).unwrap(), dir.join("a (1).png"));
    assert_eq!(fs::read(dir.join("a.png")).unwrap(), png("1"));
    // A name typed without .png gets it; one typed with it was confirmed in the save window.
    assert_eq!(save_at(&dir.join("a"), &png("3")).unwrap(), dir.join("a (2).png"));
    assert_eq!(save_at(&dir.join("v1.2"), &png("3")).unwrap(), dir.join("v1.2.png"));
    assert_eq!(save_at(&dir.join("a.PNG"), &png("4")).unwrap(), dir.join("a.PNG"));
    assert_eq!(save_at(&dir.join("a.png"), &png("4")).unwrap(), dir.join("a.png"));
    assert_eq!(fs::read(dir.join("a.png")).unwrap(), png("4"));
    fs::remove_dir_all(&dir).unwrap();
  }

  #[test]
  fn says_where_it_went_and_why_not() {
    let dir = folder("why");
    let path = save_in(&dir.join("Downloads"), "a.png", &png("1")).unwrap();
    assert_eq!(saved(&path), Saved { file: "a.png".into(), folder: "Downloads".into() });
    assert_eq!(reason(save_at(&dir.join("gone/a.png"), &png("1")).unwrap_err()), "that folder is not there");
    fs::remove_dir_all(&dir).unwrap();
  }

  #[test]
  fn asks_except_where_only_a_controller_works() {
    assert!(!no_dialogs(|_| None));
    assert!(!no_dialogs(|k| (k == "SteamDeck").then(|| "0".into())));
    for (key, value) in [("SteamDeck", "1"), ("SteamTenfoot", "1"), ("GAMESCOPE_WAYLAND_DISPLAY", "gamescope-0")] {
      assert!(no_dialogs(|k| (k == key).then(|| value.into())));
    }
  }
}
