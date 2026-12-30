// Bundle the Vite build into one self-contained HTML file (fonts and music as data URIs), for the
// hosted playtest page and anywhere else a single file is easiest. Run after `vite build`.
// Usage: node scripts/single-file.mjs [out.html]
// The head carries <meta name="dttm:version" content="v1.2.3 · abc1234">, read from package.json and git in the current
// folder: the scheduled check that keeps the hosted page on the latest release compares it with package.json.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';

const assets = 'dist/assets';
const files = readdirSync(assets);
const pick = (ext) => files.filter((f) => f.endsWith(ext)).map((f) => join(assets, f));
const [cssFile] = pick('.css');
// The entry script (index-*.js). The build also has small chunks (the desktop app's Tauri plugins, loaded only inside the
// app) whose names can sort first, and picking one of those left the page with no game in it.
const jsFile = pick('.js').find((f) => /[\\/]index-[^\\/]+\.js$/.test(f));
if (!cssFile || !jsFile) throw new Error('Run `vite build` first.');

let css = readFileSync(cssFile, 'utf8').replace(/url\(\.?\/?([^)'"]+\.woff2)\)/g, (_, name) => {
  const data = readFileSync(join(assets, name.replace(/^assets\//, ''))).toString('base64');
  return `url(data:font/woff2;base64,${data})`;
});
// Music and art are referenced by URL at runtime: swap each `new URL("x.mp3", import.meta.url).href`
// for a data URI.
// The hosted page plays a 64 kbps copy of the track (theme-64k.mp3, half the size; the desktop app keeps the full file).
// With no such file it carries the full track, and with no track at all there is nothing to inline.
const MUSIC_DIR = 'src/assets/music';
const music64kFile = existsSync(MUSIC_DIR) ? readdirSync(MUSIC_DIR).find((f) => f.endsWith('-64k.mp3')) : undefined;
const music64k = music64kFile ? readFileSync(join(MUSIC_DIR, music64kFile)) : null;
const MIME = { mp3: 'audio/mpeg', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };
const js = readFileSync(jsFile, 'utf8')
  .replace(/new URL\("([^"]+\.(mp3|webp|png|jpg))",import\.meta\.url\)\.href/g, (_, name, ext) =>
    JSON.stringify(`data:${MIME[ext]};base64,${(music64k && ext === 'mp3' ? music64k : readFileSync(join(assets, name))).toString('base64')}`))
  .replace(/<\/script/g, '<\\/script');

// The loading screen (#boot) from the built index.html: its inline style and markup, so the page shows it from the first
// bytes instead of an empty gradient while the rest downloads. The logo (small) becomes a data URI. Until src/ui/boot.ts
// takes the bar over (it sets an inline width), the bar slides back and forth. The studio card is left out.
const builtIndex = readFileSync('dist/index.html', 'utf8');
const bootStyle = (builtIndex.match(/<style>([\s\S]*?)<\/style>/) ?? [])[1] ?? '';
const bootMarkup = ((builtIndex.match(/<div id="boot">[\s\S]*?<\/small><\/div>/) ?? [])[0] ?? '')
  .replace(/src="\.?\/?(assets\/[^"]+\.png)"/, (_, f) => `src="data:image/png;base64,${readFileSync(join('dist', f)).toString('base64')}"`);
if (!bootMarkup) throw new Error('No #boot block in dist/index.html.');
const bootAnim = '#boot .bar i:not([style]){width:38%;animation:bootSlide 1.3s ease-in-out infinite}'
  + '@keyframes bootSlide{from{transform:translateX(-100%)}to{transform:translateX(265%)}}';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const commit = (() => {
  try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return 'dev'; }
})();
const stamp = `v${version} · ${commit}`;
const search = 'Debt to the Moon, a pixel-art night-market roguelike you play in the browser, on a phone or a computer. '
  + 'Place tiles on a 3×3 Loom, score every row, column and diagonal as Chips × Mult, shop the Night Market between rounds '
  + 'and pay the Moon her debt before dawn. A Balatro-like tile game in deep indigo with lacquered tiles.';

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="dttm:version" content="${stamp}"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><title>Debt to the Moon</title><meta name="claude:search" content="${search}">
<style>:root{color-scheme:dark} html,body{background:#0e0c1d}
${bootStyle}${bootAnim}
${css}</style></head><body>${bootMarkup}<div id="app"></div><script type="module">${js}</script></body></html>`;

const out = process.argv[2] ?? 'dist-single/debt-to-the-moon.html';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`${out} (${(html.length / 1024).toFixed(0)} KB, ${stamp})`);
