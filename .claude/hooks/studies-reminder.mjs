// PostToolUse hook for artifact publishes (see .claude/settings.json).
// If the artifact just published or created is not in docs/studies.json yet, tell Claude to register it.
// Silent for artifacts already listed (republishing a study, the hub or the game). Never blocks: always exits 0.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;

let input = '';
process.stdin.on('data', (c) => { input += c; });
process.stdin.on('end', () => {
  try {
    const ev = JSON.parse(input || '{}');
    const dir = process.env.CLAUDE_PROJECT_DIR || ev.cwd || process.cwd();
    const reg = JSON.parse(readFileSync(join(dir, 'docs/studies.json'), 'utf8'));
    const known = new Set([reg.hub?.slug, reg.game?.slug, ...(reg.studies ?? []).map((s) => s.slug)].filter(Boolean));

    // The slug comes from the call (a republish) or from the result (a new artifact).
    // create_from_type's input slug names the type, not an artifact, so only its result counts.
    const slugs = new Set();
    const fromType = String(ev.tool_name ?? '').endsWith('create_from_type');
    const fromInput = !fromType && typeof ev.tool_input?.slug === 'string' && ev.tool_input.slug.match(UUID);
    if (fromInput) slugs.add(fromInput[0]);
    const resp = typeof ev.tool_response === 'string' ? ev.tool_response : JSON.stringify(ev.tool_response ?? '');
    for (const m of resp.matchAll(/\\*"slug\\*"\s*:\s*\\*"([0-9a-f-]{36})/g)) slugs.add(m[1]);

    const unknown = [...slugs].filter((s) => !known.has(s));
    if (slugs.size && !unknown.length) return;

    const which = unknown.length ? `Artifact ${unknown.join(', ')} is` : 'The artifact just published is';
    const msg = `${which} not in docs/studies.json. If it is for Debt to the Moon, register it now ` +
      '(CLAUDE.md, "Studies and artifacts"): add an entry to docs/studies.json, run `npm run studies`, ' +
      `republish the hub (slug ${reg.hub?.slug || 'in docs/studies.json'}) with publish_files from docs/studies/index.html, ` +
      `and move the artifact into the "${reg.folder}" folder (folder id ${reg.folderId || 'from list_folders'}). ` +
      'Commit the registry with the rest of the work. Skip this if the artifact belongs to another project.';
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: msg } }));
  } catch {
    // No registry on this branch, or input we can't read: stay quiet rather than get in the way.
  }
});
