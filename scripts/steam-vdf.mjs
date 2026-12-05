// Writes the SteamPipe build scripts (app_build.vdf and one depot_build_<id>.vdf per platform).
//
//   node scripts/steam-vdf.mjs <contentRoot> <workDir>
//
// <contentRoot> holds the staged files, one folder per platform: windows/, macos/ and linux/ (scripts/steam-stage.mjs).
// Settings come from the environment (the repo's Actions variables, see docs/steam.md):
//   STEAM_APP_ID, STEAM_DEPOT_WINDOWS, STEAM_DEPOT_MACOS, STEAM_DEPOT_LINUX   Steamworks ids (numbers)
//   STEAM_BRANCH   a Steam branch to set live after uploading, e.g. "beta". Empty: upload only.
//                  ("default" can never be set live from a script; promote it on the Steamworks site.)
//   STEAM_DESC     the build description shown in Steamworks
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** A VDF string: quoted, with backslashes and quotes escaped. */
export const q = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

const isId = (v) => /^[1-9]\d{0,9}$/.test(String(v ?? ''));

/**
 * @param {{ appId: string, depots: { id: string, dir: string }[], outputDir: string, desc?: string, branch?: string }} o
 *   `dir` is the absolute folder whose whole contents become that depot.
 * @returns {Record<string, string>} file name -> contents
 */
export function buildVdfs(o) {
  if (!isId(o.appId)) throw new Error(`STEAM_APP_ID must be a number, got ${JSON.stringify(o.appId)}`);
  if (!o.depots?.length) throw new Error('no depots');
  const ids = new Set();
  for (const d of o.depots) {
    if (!isId(d.id)) throw new Error(`depot id for ${d.dir} must be a number, got ${JSON.stringify(d.id)}`);
    if (ids.has(d.id)) throw new Error(`depot id ${d.id} is used twice: each platform needs its own depot`);
    ids.add(d.id);
  }
  if (o.branch && !/^[A-Za-z0-9_.-]{1,64}$/.test(o.branch)) throw new Error(`bad branch name ${JSON.stringify(o.branch)}`);
  if (o.branch === 'default') throw new Error('Steam does not let a script set the "default" branch live: use a beta branch, then promote it on the Steamworks site');

  const files = {};
  for (const d of o.depots) {
    files[`depot_build_${d.id}.vdf`] = [
      '"DepotBuildConfig"', '{',
      `  "DepotID" ${q(d.id)}`,
      `  "ContentRoot" ${q(d.dir)}`,
      '  "FileMapping"', '  {',
      '    "LocalPath" "*"',
      '    "DepotPath" "."',
      '    "recursive" "1"',
      '  }',
      '}', '',
    ].join('\n');
  }
  files['app_build.vdf'] = [
    '"AppBuild"', '{',
    `  "AppID" ${q(o.appId)}`,
    `  "Desc" ${q((o.desc ?? '').slice(0, 200))}`,
    `  "BuildOutput" ${q(o.outputDir)}`,
    ...(o.branch ? [`  "SetLive" ${q(o.branch)}`] : []),
    '  "Depots"', '  {',
    ...o.depots.map((d) => `    ${q(d.id)} ${q(`depot_build_${d.id}.vdf`)}`),
    '  }',
    '}', '',
  ].join('\n');
  return files;
}

function main() {
  const [contentRoot, workDir] = process.argv.slice(2);
  if (!contentRoot || !workDir) { console.error('Usage: node scripts/steam-vdf.mjs <contentRoot> <workDir>'); process.exit(2); }
  const e = process.env;
  const root = resolve(contentRoot);
  const work = resolve(workDir);
  const files = buildVdfs({
    appId: e.STEAM_APP_ID,
    depots: [
      { id: e.STEAM_DEPOT_WINDOWS, dir: join(root, 'windows') },
      { id: e.STEAM_DEPOT_MACOS, dir: join(root, 'macos') },
      { id: e.STEAM_DEPOT_LINUX, dir: join(root, 'linux') },
    ],
    outputDir: join(work, 'output'),
    desc: e.STEAM_DESC,
    branch: e.STEAM_BRANCH,
  });
  mkdirSync(join(work, 'output'), { recursive: true });
  for (const [name, text] of Object.entries(files)) writeFileSync(join(work, name), text);
  console.log(`Wrote ${Object.keys(files).join(', ')} to ${work}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); } catch (err) { console.error(`::error::${err.message}`); process.exit(1); }
}
