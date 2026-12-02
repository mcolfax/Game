// Set the game's version everywhere it lives: `npm run release -- 0.9.1`
// Then commit and push the tag it prints; the Desktop release workflow builds and publishes it.
import { readFileSync, writeFileSync } from 'node:fs';

const v = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(v ?? '')) {
  console.error('Usage: npm run release -- 1.2.3');
  process.exit(1);
}
const edit = (path, fn) => writeFileSync(path, fn(readFileSync(path, 'utf8')));
edit('package.json', (s) => s.replace(/"version": "[^"]+"/, `"version": "${v}"`));
edit('src-tauri/tauri.conf.json', (s) => s.replace(/"version": "[^"]+"/, `"version": "${v}"`));
edit('src-tauri/Cargo.toml', (s) => s.replace(/^version = "[^"]+"/m, `version = "${v}"`));
edit('src-tauri/Cargo.lock', (s) => s.replace(/(name = "debt-to-the-moon"\nversion = )"[^"]+"/, `$1"${v}"`));
edit('package-lock.json', (s) => s.replace(/^(\s{2}"version": )"[^"]+"/m, `$1"${v}"`).replace(/("packages": \{\s*"": \{\s*"name": "[^"]+",\s*"version": )"[^"]+"/, `$1"${v}"`));
console.log(`Version set to ${v}. Now:\n  git commit -am "Release v${v}" && git tag v${v} && git push && git push origin v${v}`);
