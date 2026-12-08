# Debt to the Moon: notes for Claude

## Artifacts

Every claude.ai artifact made for this game (the hosted build, option boards, before-and-after checks, tuners,
ideas boards, validation pages, design canvases) is kept in one place, in three forms that must stay in step:

- **`docs/artifacts.json`**: the registry and the source of truth. `docs/artifacts.md` and
  `docs/artifacts/index.html` are generated from it by `npm run artifacts`; never edit those two by hand.
- **The hub artifact "Debt to the Moon artifacts"**: built from `docs/artifacts/index.html`. Its slug is
  `hub.slug` in the registry. It is pinned in the user's claude.ai sidebar.
- **The claude.ai folder "Debt to the Moon"**: its id is `folderId` in the registry.

**Whenever you publish a new artifact for this game**, in the same session, before you finish:

1. Add an entry to `artifacts` in `docs/artifacts.json`: `title`, `slug`, `url` (the claude.ai link from the
   publish result), `date` (YYYY-MM-DD), `area` (an `id` from `areas`; add a new area only if none fits),
   `kind` (`page`, or `design` for an artifact made from a type), and `about` (one plain sentence on what it
   shows or compares). Add `repo` if a copy is committed to the repository.
2. Run `npm run artifacts`. It validates the registry and rewrites the two generated files.
3. If `docs/artifacts/index.html` changed, republish the hub: `publish_files` with the hub's slug,
   `base_version` from `get_artifact`, and `files: [{as: "index.html", path: "<repo>/docs/artifacts/index.html"}]`.
4. File the new artifact into the folder: `move_to_folder` with the registry's `folderId`.
5. Commit the registry and generated files with the rest of the work.

When an option shown in an artifact ships or is dropped, fill in that entry's `outcome` (cite the commit or
doc), rerun `npm run artifacts` and republish the hub. Republishing an artifact that is already listed needs no
registry change unless its title or purpose changed.

A PostToolUse hook (`.claude/hooks/artifacts-reminder.mjs`) reminds you after any artifact publish whose slug
is not in the registry yet. Artifacts for other projects do not belong here; ignore the reminder for those.
