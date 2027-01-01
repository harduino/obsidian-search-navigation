# Project instructions

- Keep Search Navigation independent of other plugins. Isolate Core Search access in `src/search.ts`. Do not log queries or note text.
- Preserve command IDs. Cover traversal, edits, cancellation and visibility regressions with tests. Avoid repeated editor dispatches.
- Run `npm ci` on a fresh checkout and `npm run check` before handoff. Keep runtime code readable and host modules external. Do not track generated bundles.
- See `docs/RELEASING.md`. Obtain owner authorization before pushing, tagging, publishing or submitting. Never install into a personal vault for testing.
