// Collects one platform's Steam build into a folder that becomes its Steam depot.
//
//   node scripts/steam-stage.mjs <windows|macos|linux> <outDir>   run after `tauri build` (see docs/steam.md)
//   node scripts/steam-stage.mjs redist <windows|macos|linux>      print the folder holding Steam's library for that system
//
// Steam's client library (steam_api64.dll / libsteam_api.dylib / libsteam_api.so) ships inside the `steamworks-sys`
// crate that the Steam build compiles against, so it always matches the code; it is copied from there.
import { execFileSync } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tauri = join(root, 'src-tauri');
const LIB = { windows: ['win64', 'steam_api64.dll'], macos: ['osx', 'libsteam_api.dylib'], linux: ['linux64', 'libsteam_api.so'] };

function redistDir(platform) {
  const meta = JSON.parse(execFileSync('cargo', ['metadata', '--format-version', '1', '--manifest-path', join(tauri, 'Cargo.toml'), '--features', 'steam'], { encoding: 'utf8', maxBuffer: 1 << 28 }));
  const pkg = meta.packages.find((p) => p.name === 'steamworks-sys');
  if (!pkg) throw new Error('steamworks-sys is not in the dependency tree (is the "steam" feature set up in src-tauri/Cargo.toml?)');
  return join(dirname(pkg.manifest_path), 'lib', 'steam', 'redistributable_bin', LIB[platform][0]);
}

const need = (path, what) => { if (!existsSync(path)) throw new Error(`${what} not found at ${path}. Run the Steam build first (docs/steam.md).`); return path; };

function stage(platform, out) {
  const [, lib] = LIB[platform];
  const libPath = need(join(redistDir(platform), lib), "Steam's library");
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  if (platform === 'windows') {
    copyFileSync(need(join(tauri, 'target', 'release', 'debt-to-the-moon.exe'), 'The game'), join(out, 'debt-to-the-moon.exe'));
    copyFileSync(libPath, join(out, lib));
  } else if (platform === 'macos') {
    const app = need(join(tauri, 'target', 'universal-apple-darwin', 'release', 'bundle', 'macos', 'Debt to the Moon.app'), 'The Mac app');
    const dest = join(out, 'Debt to the Moon.app');
    cpSync(app, dest, { recursive: true, verbatimSymlinks: true });
    // Steam's library is found next to the executable (its install name is @loader_path/libsteam_api.dylib).
    copyFileSync(libPath, join(dest, 'Contents', 'MacOS', lib));
  } else {
    const dir = need(join(tauri, 'target', 'release', 'bundle', 'appimage'), 'The AppImage folder');
    const found = readdirSync(dir).filter((f) => f.endsWith('.AppImage'));
    if (found.length !== 1) throw new Error(`expected one AppImage in ${dir}, found ${found.length}`);
    const dest = join(out, 'DebtToTheMoon.AppImage');
    copyFileSync(join(dir, found[0]), dest);
    chmodSync(dest, 0o755);
    // The library itself is inside the AppImage (the bundler copies it in); the workflow checks that it is.
  }
  console.log(`Staged ${platform} in ${out}: ${readdirSync(out).join(', ')}`);
}

const [a, b] = process.argv.slice(2);
try {
  if (a === 'redist' && LIB[b]) console.log(redistDir(b));
  else if (LIB[a] && b) stage(a, resolve(b));
  else { console.error('Usage: node scripts/steam-stage.mjs <windows|macos|linux> <outDir>\n       node scripts/steam-stage.mjs redist <windows|macos|linux>'); process.exit(2); }
} catch (err) { console.error(`::error::${err.message}`); process.exit(1); }
