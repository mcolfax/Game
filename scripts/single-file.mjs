// Bundle the Vite build into one self-contained HTML file (fonts as data URIs), for the
// hosted playtest page and anywhere else a single file is easiest. Run after `vite build`.
// Usage: node scripts/single-file.mjs [out.html]
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const assets = 'dist/assets';
const files = readdirSync(assets);
const pick = (ext) => files.filter((f) => f.endsWith(ext)).map((f) => join(assets, f));
const [cssFile] = pick('.css');
const [jsFile] = pick('.js');
if (!cssFile || !jsFile) throw new Error('Run `vite build` first.');

let css = readFileSync(cssFile, 'utf8').replace(/url\(\.?\/?([^)'"]+\.woff2)\)/g, (_, name) => {
  const data = readFileSync(join(assets, name.replace(/^assets\//, ''))).toString('base64');
  return `url(data:font/woff2;base64,${data})`;
});
const js = readFileSync(jsFile, 'utf8').replace(/<\/script/g, '<\\/script');

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Debt to the Moon</title>
<style>:root{color-scheme:dark} html,body{background:#0e0c1d}
${css}</style></head><body><div id="app"></div><script type="module">${js}</script></body></html>`;

const out = process.argv[2] ?? 'dist-single/debt-to-the-moon.html';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`${out} (${(html.length / 1024).toFixed(0)} KB)`);
