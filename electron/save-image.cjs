// "Save image" on the printed cards: the same rules as the Tauri app's src-tauri/src/save_image.rs. The page hands over
// a PNG and a name to suggest; the app asks where and writes it, so the page never names a path.
const fs = require('node:fs');
const path = require('node:path');

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 32 << 20;

/** A plain `something.png`, whatever was asked for. */
function safeName(asked) {
  const stem = String(asked).replace(/\.png$/, '').replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 100).replace(/^-+|-+$/g, '');
  return `${stem || 'debt-to-the-moon'}.png`;
}

/** Steam Deck and Big Picture: a system window can't be worked with a controller, so pictures go straight to Downloads. */
const noDialogs = (env) => env.SteamDeck === '1' || env.SteamTenfoot === '1' || !!env.GAMESCOPE_WAYLAND_DISPLAY;

/** Write `stem.png`, or `stem (1).png` and so on, never over a file that is there. */
function saveNew(dir, stem, png) {
  fs.mkdirSync(dir, { recursive: true });
  for (let n = 0; n < 1000; n++) {
    const to = path.join(dir, n ? `${stem} (${n}).png` : `${stem}.png`);
    try { fs.writeFileSync(to, png, { flag: 'wx' }); return to; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  throw new Error('too many files of that name');
}

const REASONS = { EACCES: 'that folder does not allow it', EPERM: 'that folder does not allow it', EROFS: 'that folder does not allow it', ENOENT: 'that folder is not there', ENOSPC: 'the disk is full' };

let asking = false;

/** Resolves to `{ file, folder }`, null when cancelled, or `{ error }` with the reason in a few words. */
async function saveImage({ bytes, name, downloads, ask, env = process.env }) {
  const png = Buffer.from(bytes ?? []);
  if (!png.subarray(0, 8).equals(PNG) || png.length > MAX_BYTES) return { error: 'there was no picture to save' };
  const file = safeName(name);
  const stem = file.slice(0, -4);
  try {
    let to;
    if (noDialogs(env)) to = saveNew(downloads, stem, png);
    else {
      if (asking) return { error: 'a save window is already open' };
      asking = true;
      let picked;
      try { picked = await ask({ title: 'Save image', defaultPath: path.join(downloads, file), filters: [{ name: 'PNG image', extensions: ['png'] }] }); } finally { asking = false; }
      if (picked.canceled || !picked.filePath) return null;
      to = picked.filePath;
      // The save window asked about replacing the name the player typed, not that name with .png on the end.
      if (/\.png$/i.test(to)) fs.writeFileSync(to, png);
      else to = saveNew(path.dirname(to), path.basename(to), png);
    }
    return { file: path.basename(to), folder: path.basename(path.dirname(to)) };
  } catch (e) {
    return { error: REASONS[e.code] ?? e.message };
  }
}

module.exports = { saveImage, safeName };
