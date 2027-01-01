# Contributing

Use Node 24 (`.nvmrc`) and npm. Run `npm ci`, then `npm run check` for Obsidian ESLint rules, Node tests, TypeScript, bundling and release verification. `npm run build` produces `main.js` and the files in `dist/`. The host supplies Obsidian and CodeMirror. ESLint stays on 9 while the Obsidian rules' dependencies require it.

For bugs, include the app version, platform, editing mode, a synthetic example and expected versus observed behavior. Avoid sharing private queries or notes.

## Desktop smoke test

Install the ZIP into a copy of `demo-vault`. Assign the suggested keys. Sort by filename ascending and search for `path:demo узел`.

1. Verify A₁ → A₂ → A₃ → B₁ → A₁. Reverse twice to reach A₃.
2. At A₂ hide the sidebar, replace the selection with `объект большого размера`, then verify A₃ → B₁ → A₃ → A₁ using two forward and two backward steps.
3. Restore the fixture. Check `file:A /узел/`, an empty query, no matches, collapsed groups, rapid commands and changing the query mid-open.
4. Check pinned and split tabs, Reading view, Source mode and Live Preview. Repeat with Workspace Word Highlight enabled and disabled. Try long wrapped notes and confirm the selected text stays visible without fighting manual scrolling.
5. Disable and re-enable the plugin. Confirm there is one command per direction and no delayed scroll after disabling.

Automated tests use fixtures and simulated editor state. Record native results separately.
