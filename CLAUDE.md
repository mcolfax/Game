# Debt to the Moon: notes for Claude

## Studies and artifacts

Every claude.ai artifact made for this game (option boards, before-and-after checks, tuners, ideas boards,
validation pages, design canvases) is kept in one place, in three forms that must stay in step:

- **`docs/studies.json`**: the registry and the source of truth. `docs/studies.md` and
  `docs/studies/index.html` are generated from it by `npm run studies`; never edit those two by hand.
- **The hub artifact "Debt to the Moon studies"**: built from `docs/studies/index.html`. Its slug is `hub.slug`
  in the registry. It is pinned in the user's claude.ai sidebar.
- **The claude.ai folder "Debt to the Moon"**: its id is `folderId` in the registry.

**Whenever you publish a new artifact for this game**, in the same session, before you finish:

1. Add an entry to `studies` in `docs/studies.json`: `title`, `slug`, `url` (the claude.ai link from the
   publish result), `date` (YYYY-MM-DD), `area` (an `id` from `areas`; add a new area only if none fits),
   `kind` (`page`, `design` for an artifact made from a type, or `repo` for a study kept only in the repo),
   and `about` (one plain sentence on what it compares or checks). Add `repo` if a copy is committed.
2. Run `npm run studies`. It validates the registry and rewrites the two generated files.
3. If `docs/studies/index.html` changed, republish the hub: `publish_files` with the hub's slug, `base_version`
   from `get_artifact`, and `files: [{as: "index.html", path: "<repo>/docs/studies/index.html"}]`.
4. File the new artifact into the folder: `move_to_folder` with the registry's `folderId`.
5. Commit the registry and generated files with the rest of the work.

When a study's option ships or is dropped, fill in its `outcome` (cite the commit or doc), rerun
`npm run studies` and republish the hub. Republishing an artifact that is already listed needs no registry
change unless its title or purpose changed.

A PostToolUse hook (`.claude/hooks/studies-reminder.mjs`) reminds you after any artifact publish whose slug is
not in the registry yet. Artifacts for other projects do not belong here; ignore the reminder for those.
