//! Steamworks: achievements and Steam Cloud.
//!
//! Only the Steam build has the real thing (`--features steam`, see docs/steam.md). Every other build gets the stub
//! at the bottom, whose `start()` is always `None`, so the game code calls the same commands everywhere and simply
//! finds Steam unavailable.
//!
//! This file knows nothing about Tauri: lib.rs wraps it in commands.

/// Steam's own test app ("Spacewar"). Used when no real app id was given at build time, so a developer build can
/// still talk to a running Steam client.
#[cfg_attr(not(feature = "steam"), allow(dead_code))]
pub const DEV_APP_ID: u32 = 480;

/// The app id baked in at build time (`STEAM_APP_ID=… npm run desktop:build`), or the test app.
#[cfg_attr(not(feature = "steam"), allow(dead_code))]
pub fn configured_app_id() -> Option<u32> {
  option_env!("STEAM_APP_ID").and_then(|s| s.trim().parse().ok())
}

/// The biggest cloud file we will write or read (the profile is a few kilobytes; this is only a sanity limit).
#[cfg_attr(not(feature = "steam"), allow(dead_code))]
pub const MAX_CLOUD_BYTES: usize = 2 * 1024 * 1024;

/// Achievement ids and cloud file names come from the page. Steam turns them into C strings (a stray NUL would
/// panic) and cloud names become real paths, so accept only plain names: letters, digits, `_`, `-` and `.`, not
/// starting with a dot and without `..`.
#[cfg_attr(not(feature = "steam"), allow(dead_code))]
pub fn valid_name(name: &str) -> bool {
  !name.is_empty()
    && name.len() <= 100
    && !name.starts_with('.')
    && !name.contains("..")
    && name.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'-' | b'.'))
}

#[cfg(feature = "steam")]
mod real {
  use super::{configured_app_id, valid_name, DEV_APP_ID, MAX_CLOUD_BYTES};
  use std::io::{Read, Write};
  use std::time::Duration;
  use steamworks::{AppId, Client};

  pub struct Steam {
    client: Client,
  }

  /// Connect to the running Steam client. `None` when the game was not started with Steam running (or the player
  /// does not own it): the game then plays on as if it were any other build.
  ///
  /// Call this first thing in `run()`, before any thread exists: Steam sets environment variables.
  pub fn start() -> Option<Steam> {
    let id = configured_app_id();
    // A release build (real app id baked in) started outside Steam is relaunched through Steam, so ownership and
    // the overlay work. A developer build (no id) skips this and uses the test app.
    if let Some(id) = id {
      if steamworks::restart_app_if_necessary(AppId(id)) {
        std::process::exit(0);
      }
    }
    let client = match Client::init_app(id.unwrap_or(DEV_APP_ID)) {
      Ok(c) => c,
      Err(e) => {
        log::warn!("Steam is not available: {e}");
        return None;
      }
    };
    // Steam only delivers its results (stats stored, cloud synced) while callbacks are pumped.
    let pump = client.clone();
    std::thread::spawn(move || loop {
      pump.run_callbacks();
      std::thread::sleep(Duration::from_millis(100));
    });
    log::info!("Steam is available (app {})", id.unwrap_or(DEV_APP_ID));
    Some(Steam { client })
  }

  impl Steam {
    /// Whether the player has Steam Cloud on, for the account and for this game.
    pub fn cloud_enabled(&self) -> bool {
      let rs = self.client.remote_storage();
      rs.is_cloud_enabled_for_account() && rs.is_cloud_enabled_for_app()
    }

    /// Unlock these achievements (idempotent: ones already unlocked, or unknown to Steam, are skipped).
    /// Returns how many were newly unlocked.
    pub fn unlock(&self, ids: &[String]) -> Result<u32, String> {
      let stats = self.client.user_stats();
      let mut newly = 0;
      for id in ids.iter().filter(|id| valid_name(id)) {
        let ach = stats.achievement(id);
        match ach.get() {
          Ok(true) => {}
          Ok(false) => {
            if ach.set().is_ok() {
              newly += 1;
            }
          }
          // Not defined in Steamworks (yet): not an error worth failing the rest for.
          Err(()) => log::warn!("Steam does not know achievement {id}"),
        }
      }
      if newly > 0 {
        stats.store_stats().map_err(|_| "Steam could not store the achievements".to_string())?;
      }
      Ok(newly)
    }

    /// The text of a cloud file, or `None` when it does not exist.
    pub fn cloud_read(&self, name: &str) -> Result<Option<String>, String> {
      if !valid_name(name) {
        return Err("bad cloud file name".into());
      }
      let file = self.client.remote_storage().file(name);
      if !file.exists() {
        return Ok(None);
      }
      let mut text = String::new();
      file
        .read()
        .take(MAX_CLOUD_BYTES as u64 + 1)
        .read_to_string(&mut text)
        .map_err(|e| format!("could not read the cloud file: {e}"))?;
      if text.len() > MAX_CLOUD_BYTES {
        return Err("the cloud file is too big".into());
      }
      Ok(Some(text))
    }

    /// Write (replace) a cloud file. Steam uploads it in the background.
    pub fn cloud_write(&self, name: &str, text: &str) -> Result<(), String> {
      if !valid_name(name) {
        return Err("bad cloud file name".into());
      }
      if text.len() > MAX_CLOUD_BYTES {
        return Err("the cloud file is too big".into());
      }
      if !self.cloud_enabled() {
        return Err("Steam Cloud is turned off".into());
      }
      let mut writer = self.client.remote_storage().file(name).write();
      writer.write_all(text.as_bytes()).map_err(|e| format!("could not write the cloud file: {e}"))?;
      // Dropping the writer closes the stream, which is what commits the file.
      drop(writer);
      Ok(())
    }
  }
}

#[cfg(feature = "steam")]
pub use real::{start, Steam};

#[cfg(not(feature = "steam"))]
mod stub {
  /// No Steam in this build. It has no values, so a `Steam` can never exist and its methods can never run.
  pub enum Steam {}

  pub fn start() -> Option<Steam> {
    None
  }

  impl Steam {
    pub fn cloud_enabled(&self) -> bool {
      match *self {}
    }
    pub fn unlock(&self, _ids: &[String]) -> Result<u32, String> {
      match *self {}
    }
    pub fn cloud_read(&self, _name: &str) -> Result<Option<String>, String> {
      match *self {}
    }
    pub fn cloud_write(&self, _name: &str, _text: &str) -> Result<(), String> {
      match *self {}
    }
  }
}

#[cfg(not(feature = "steam"))]
pub use stub::{start, Steam};

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn names_are_plain() {
    for ok in ["ACH_WIN", "profile.json", "a-b_c.1"] {
      assert!(valid_name(ok), "{ok}");
    }
    for bad in ["", ".hidden", "a..b", "../x", "a/b", "a\\b", "a\0b", "a b", "é", &"x".repeat(101)] {
      assert!(!valid_name(bad), "{bad:?}");
    }
  }
}
