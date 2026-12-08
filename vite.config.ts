import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const commit = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim(); } catch { return 'dev'; } })();
const day = new Date().toISOString().slice(0, 10);

// base './' keeps asset paths relative so the build runs from file:// inside a Tauri/Electron wrapper later.
export default defineConfig({
  base: './',
  // The version label on the title screen and in playtest feedback: "v0.9.0 · 2026-12-02 · abc1234".
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD__: JSON.stringify(`${day} · ${commit}`),
  },
  build: {
    // Item art (src/assets/art) stays as separate files. Inlined (Vite's default for files under 4 KB) its ~300 pictures were
    // half the game's script as base64 text, and every redraw carried that text through the HTML it builds and compares.
    // The loading screen already preloads each file (boot.ts), and build:single still inlines them (scripts/single-file.mjs).
    assetsInlineLimit: (file: string) => (/[\\/]src[\\/]assets[\\/]art[\\/]/.test(file) ? false : undefined),
  },
});
