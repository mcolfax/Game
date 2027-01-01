#!/usr/bin/env node
// The size of the built game, by kind of file, checked against a budget: run after `vite build`.
//
//   node scripts/bundle-size.mjs [dist] [--base <other dist>]
//
// Prints a table (Markdown, so it reads in a terminal and on GitHub), with the change against `--base` where given
// (the PR checks build the base branch for that), and fails when a budget below is exceeded. The scripts and styles
// are counted gzipped, as they travel over the web; everything else as stored. In CI the table also goes to the job's
// summary page. Raise a budget on purpose, in the same PR that needs it, and say why.
import { appendFileSync, readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { gzipSync } from 'node:zlib';

/** Budgets, in bytes. Set at v0.13.4 with room to grow (then: script 207 KB gzipped, styles 34 KB, everything 4.5 MB).
 *  Script raised from 260 KB to 300 KB at v0.16.0, when it reached 272 KB. The 17 KB that v0.16 added is spread over about
 *  thirty modules of new features (the Tally card, evolutions, trinkets that act, tile and rack effects, stickers, Loom
 *  patterns, Endless Week), none of them over 3 KB; the build holds no inlined data, and terser would save only 1.8 KB.
 *  Raised to 330 KB for the Collectors' painted backgrounds: 31 shaders, 28 KB, which no picture or video could do for less.
 *  Styles raised from 45 KB to 52 KB for the polish pass, when they reached 48.2 KB (main was at 44.6 KB). The 3.6 KB is
 *  the stall, the Collector entrances, the count, the cloth, the title screen, New Run and the cabinet, all drawn in CSS;
 *  unused rules come to under 1 KB, so clearing them would not have made room.
 *  Both raised at v0.25.1 (script to 340 KB at 331.9, styles to 56 KB at 52.8): v0.25.0 had left them almost full, and the
 *  phone layouts, overlapping hands, opened racks and save window are plain code and CSS, with nothing inlined.
 *  Script raised from 340 KB to 355 KB when every Fortune and Erase a tile got its own effect: 345.8 KB, from 334.0. The
 *  11.8 KB is fortune-fx.ts (6), the layer it plays on, fx-stage.ts (4), and four small modules; no data, no library. */
const BUDGET = {
  script: 355 * 1024, // gzipped: the whole game is in here; inlined art or a heavy library shows up at once
  styles: 56 * 1024,  // gzipped
  total: 6 * 1024 * 1024, // everything as stored (the web build; the desktop app bundles the same files)
};

const KIND = {
  '.js': 'script', '.mjs': 'script', '.css': 'styles', '.html': 'page',
  '.webp': 'art', '.png': 'art', '.jpg': 'art', '.jpeg': 'art', '.gif': 'art', '.svg': 'art', '.ico': 'art',
  '.mp3': 'audio', '.ogg': 'audio', '.wav': 'audio', '.m4a': 'audio',
  '.woff2': 'fonts', '.woff': 'fonts', '.ttf': 'fonts', '.otf': 'fonts',
};
const ORDER = ['script', 'styles', 'page', 'art', 'audio', 'fonts', 'other'];
const ZIPPED = new Set(['script', 'styles', 'page']);

function files(dir) {
  const out = [];
  const walk = (d) => readdirSync(d).forEach((n) => { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else out.push(p); });
  walk(dir);
  return out;
}

/** Per kind: how many files, their size as stored, and gzipped (scripts, styles, page). Plus the biggest files. */
function measure(dir) {
  const kinds = Object.fromEntries(ORDER.map((k) => [k, { n: 0, raw: 0, gz: 0 }]));
  const all = [];
  for (const f of files(dir)) {
    const kind = KIND[extname(f).toLowerCase()] ?? 'other', raw = statSync(f).size;
    const gz = ZIPPED.has(kind) ? gzipSync(readFileSync(f), { level: 9 }).length : raw;
    Object.assign(kinds[kind], { n: kinds[kind].n + 1, raw: kinds[kind].raw + raw, gz: kinds[kind].gz + gz });
    all.push({ name: relative(dir, f).replace(/-[\w-]{8}(\.\w+)$/, '$1'), kind, raw, gz }); // (the content hash dropped)
  }
  const total = all.reduce((s, f) => s + f.raw, 0);
  return { kinds, total, biggest: all.sort((a, b) => b.raw - a.raw).slice(0, 5) };
}

const kb = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`);
const delta = (now, was) => {
  if (was === undefined) return '';
  const d = now - was;
  if (Math.abs(d) < 512) return ' (no change)';
  return ` (${d > 0 ? '+' : '−'}${kb(Math.abs(d))}${was ? `, ${d > 0 ? '+' : '−'}${Math.abs((d / was) * 100).toFixed(1)}%` : ''})`;
};

const args = process.argv.slice(2);
const baseAt = args.indexOf('--base');
const baseDir = baseAt >= 0 ? args.splice(baseAt, 2)[1] : null;
const dir = args[0] ?? 'dist';
if (!existsSync(dir)) { console.error(`No build at ${dir}: run vite build first.`); process.exit(2); }
const now = measure(dir);
const was = baseDir && existsSync(baseDir) ? measure(baseDir) : null;

const lines = ['### Bundle size', '', `| | files | size | sent (gzip) |`, '|---|--:|--:|--:|'];
for (const k of ORDER) {
  const c = now.kinds[k];
  if (!c.n && !was?.kinds[k].n) continue;
  const b = was?.kinds[k];
  lines.push(`| ${k} | ${c.n} | ${kb(c.raw)}${delta(c.raw, b?.raw)} | ${ZIPPED.has(k) ? `${kb(c.gz)}${delta(c.gz, b?.gz)}` : ''} |`);
}
lines.push(`| **total** | ${Object.values(now.kinds).reduce((s, c) => s + c.n, 0)} | **${kb(now.total)}**${delta(now.total, was?.total)} | |`);
lines.push('', `Biggest files: ${now.biggest.map((f) => `\`${f.name}\` ${kb(f.raw)}`).join(', ')}.`);
if (baseDir && !was) lines.push('', '_No base build to compare with._');

const over = [
  ['script (gzip)', now.kinds.script.gz, BUDGET.script],
  ['styles (gzip)', now.kinds.styles.gz, BUDGET.styles],
  ['total', now.total, BUDGET.total],
].filter(([, size, max]) => size > max);
lines.push('', over.length
  ? `**Over budget:** ${over.map(([name, size, max]) => `${name} ${kb(size)} > ${kb(max)}`).join('; ')}. If this growth is meant, raise the budget in scripts/bundle-size.mjs and say why.`
  : `Within budget: script ${kb(now.kinds.script.gz)} of ${kb(BUDGET.script)} gzipped, styles ${kb(now.kinds.styles.gz)} of ${kb(BUDGET.styles)}, total ${kb(now.total)} of ${kb(BUDGET.total)}.`);

const md = lines.join('\n') + '\n';
process.stdout.write(md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
if (over.length) {
  for (const [name, size, max] of over) console.error(`::error::Bundle over budget: ${name} is ${kb(size)}, the budget is ${kb(max)}.`);
  process.exit(1);
}
