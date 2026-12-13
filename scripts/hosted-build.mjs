// Build the hosted game page (the "Debt to the Moon" artifact, `build` in docs/artifacts.json) as one HTML file, from the
// commit that released the version now in package.json. When main has moved on since the release, the page still
// matches the release: the build runs in a temporary worktree at the release commit.
// Usage: npm run hosted   → dist-single/debt-to-the-moon.html, stamped <meta name="dttm:version" content="v1.2.3 · abc1234">
// Then republish it to the build's slug (CLAUDE.md, "Hosted build").
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const root = git('rev-parse', '--show-toplevel');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
// The newest commit that put this version into package.json is the release commit.
const release = git('-C', root, 'log', '-1', '--format=%H', `-S"version": "${version}"`, '--', 'package.json');
const head = git('-C', root, 'rev-parse', 'HEAD');
if (!release) console.warn(`No commit sets version ${version} in this clone's history (shallow clone?); building HEAD.`);

let dir = root;
let worktree = null;
if (release && release !== head) {
  worktree = mkdtempSync(join(tmpdir(), 'dttm-hosted-'));
  git('-C', root, 'worktree', 'add', '--detach', worktree, release);
  symlinkSync(join(root, 'node_modules'), join(worktree, 'node_modules'), 'dir');
  dir = worktree;
}
console.log(`Building v${version} from ${(release || head).slice(0, 7)}${worktree ? ' (the release commit; HEAD has moved on)' : ''}.`);
try {
  execFileSync('npx', ['vite', 'build', '--logLevel', 'warn'], { cwd: dir, stdio: 'inherit' });
  // This repo's own single-file script, so an older release commit still gets the version stamp.
  execFileSync(process.execPath, [join(root, 'scripts/single-file.mjs'), join(root, 'dist-single/debt-to-the-moon.html')], { cwd: dir, stdio: 'inherit' });
} finally {
  if (worktree) git('-C', root, 'worktree', 'remove', '--force', worktree);
}
