# Search Navigation

Jump between text matches in Obsidian's vault search. Edit a match, hide the sidebar, and keep going from the editor. Two matches on one line are two separate stops.

![Illustration of F4 moving through four matches in two notes and Shift+F4 going back](docs/navigation.gif)

## Set up the shortcuts

Enable the **Search** core plugin. In **Settings → Hotkeys**, find **Search Navigation** and assign your preferred keys:

| Command | Suggested shortcut |
| --- | --- |
| Go to next search result | `F4` |
| Go to previous search result | `Shift+F4` |

Check for conflicts before assigning keys. The commands also work from the command palette. **Upgrading from 0.1.x?** Assign the shortcuts once if you relied on the old defaults. Explicit bindings keep their command IDs.

## Try it

1. Open Search (`Ctrl+Shift+F` on Windows), enter a query, and wait for the results.
2. Press `F4` to select the first text match, or `Shift+F4` to start at the last one.
3. Edit the selected text or dismiss the selection. Continue in either direction, even with the sidebar hidden.

Navigation follows the file order in Search and the text order within each note. It wraps at both ends. A new query or sort order starts a new sequence. Clicking a result can set the starting point when Search selects its exact range. Local find shortcuts stay unchanged.

The plugin reuses the most recent Markdown or empty tab. It opens another tab when switching files would replace a pinned note. Reading view switches to editing. Cross-file jumps center the match and check once for a late scroll reset.

## Install

Desktop only, tested on Windows with Obsidian 1.16.2. Download the `search-navigation-<version>.zip` asset from [GitHub Releases](https://github.com/harduino/obsidian-search-navigation/releases), extract it into `<vault>/.obsidian/plugins/`, and check that `search-navigation/` contains `manifest.json` and `main.js`. Restart Obsidian and enable **Search Navigation** under Community plugins. Avoid GitHub's automatic source archives.

For BRAT, add `harduino/obsidian-search-navigation` after a GitHub release is available.

## Limits and privacy

- Only Markdown results with nonempty text ranges are included. Filename-only or metadata-only hits are skipped. Search handles filters, regex, case and exclusions.
- Keep the Search tab open. Hiding the sidebar works after Search finishes. If an unfinished search pauses, reopen the sidebar. With multiple Search tabs the first one is used.
- The plugin reads internal Search data and uses the editor's CodeMirror instance. Obsidian updates can change either interface. An already-started file open can finish after the query changes; stale navigation skips selection and focus.
- No network requests, separate index, query history or note logging. The plugin changes the selection; typing replaces selected text.

See [development and testing](CONTRIBUTING.md), [release notes](CHANGELOG.md) and the [MIT license](LICENSE).
