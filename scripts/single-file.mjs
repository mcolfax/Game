// Bundle the Vite build into one self-contained HTML file (fonts and music as data URIs), for the
// hosted playtest page and anywhere else a single file is easiest. Run after `vite build`.
// Usage: node scripts/single-file.mjs [out.html]
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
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
const MIME = { mp3: 'audio/mpeg', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };
const js = readFileSync(jsFile, 'utf8')
  .replace(/new URL\("([^"]+\.(mp3|webp|png|jpg))",import\.meta\.url\)\.href/g, (_, name, ext) =>
    JSON.stringify(`data:${MIME[ext]};base64,${readFileSync(join(assets, name)).toString('base64')}`))
  .replace(/<\/script/g, '<\\/script');

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><title>Debt to the Moon</title>
<style>:root{color-scheme:dark} html,body{background:#0e0c1d}
${css}</style></head><body><div id="app"></div><script type="module">${js}</script></body></html>`;

const out = process.argv[2] ?? 'dist-single/debt-to-the-moon.html';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`${out} (${(html.length / 1024).toFixed(0)} KB)`);
