import {
  MarkdownView,
  Notice,
  Plugin,
  editorInfoField,
  type TFile,
} from "obsidian";
import { EditorView } from "@codemirror/view";
import { Steps, next, type Anchor, type Direction } from "./navigation.ts";
import { inspect, snapshot, NavigationError } from "./search.ts";
import { watchVisibility } from "./visibility.ts";

export default class SearchNavigation extends Plugin {
  private steps = new Steps();
  private anchor?: Anchor<TFile>;
  private engine?: object;
  private sort?: string;
  private source?: WeakRef<EditorView>;
  private stopWatching?: () => void;

  onload() {
    this.registerDomEvent(
      this.app.workspace.containerEl.ownerDocument,
      "click",
      (event) => {
        const target = event.target as Element | null;
        if (target?.closest?.(".mod-global-search .search-result"))
          this.clicked = true;
      },
      true,
    );
    for (const dir of [1, -1] as const) {
      const name = dir === 1 ? "next" : "previous";
      this.addCommand({
        id: `go-to-${name}-search-result`,
        name: `Go to ${name} search result`,
        callback: () => this.move(dir),
      });
    }
    this.registerEditorExtension(
      EditorView.updateListener.of((update) => {
        const a = this.anchor;
        if (
          !a ||
          update.view !== this.source?.deref() ||
          !update.docChanged ||
          update.startState.field(editorInfoField, false)?.file !== a.file
        )
          return;
        if (a.to > update.startState.doc.length) return;
        update.changes.iterChangedRanges((start, end) => {
          if (start < a.to && end > a.from) a.removed = true;
        });
        a.from = update.changes.mapPos(a.from, a.removed ? -1 : 1);
        a.to = update.changes.mapPos(a.to, -1);
      }),
    );
  }

  onunload() {
    this.stopWatching?.();
    this.steps.cancel();
    this.source = undefined;
    this.engine = this.anchor = undefined;
  }

  private read() {
    const { workspace, vault } = this.app;
    const live = new Map<TFile, string>();
    for (const { view } of workspace.getLeavesOfType("markdown")) {
      if (
        view instanceof MarkdownView &&
        view.file &&
        view.getMode() === "source"
      )
        live.set(view.file, view.editor.getValue());
    }
    return snapshot(
      workspace.getLeavesOfType("search")[0]?.view,
      live,
      (file) => vault.getAbstractFileByPath(file.path) === file,
    );
  }

  private report(error: unknown) {
    new Notice(
      error instanceof NavigationError
        ? error.message
        : "Search navigation failed. Check plugin compatibility.",
    );
  }

  private move(dir: Direction) {
    this.stopWatching?.();
    let initial;
    try {
      initial = inspect(this.app.workspace.getLeavesOfType("search")[0]?.view);
    } catch (error) {
      this.steps.cancel();
      this.report(error);
      return;
    }
    const { engine, sort } = initial;
    if (engine !== this.engine || sort !== this.sort) {
      this.steps.cancel();
      this.engine = engine;
      this.sort = sort;
      this.anchor = undefined;
    }
    void this.steps.add(
      async (valid) => {
        const ws = this.app.workspace;
        for (let attempt = 0; attempt < 3; attempt++) {
          const state = this.read();
          if (state.engine !== engine || state.sort !== sort) return;
          const recent = ws.getMostRecentLeaf();
          const current = recent?.view;
          if (
            !attempt &&
            this.clicked &&
            current instanceof MarkdownView &&
            current.getMode() === "source"
          ) {
            const ed = current.editor;
            const selected = state.hits.find(
              (h) =>
                h.file === current.file &&
                h.from === ed.posToOffset(ed.getCursor("from")) &&
                h.to === ed.posToOffset(ed.getCursor("to")),
            );
            if (selected) this.anchor = { ...selected, order: state.order };
            this.clicked = false;
          }
          const hit = next(state.hits, this.anchor, dir);
          if (!hit) throw new NavigationError("No text matches found.");
          const same =
            current instanceof MarkdownView && current.file === hit.file;
          const leaf =
            recent &&
            (same ||
              (!recent.getViewState().pinned &&
                (current instanceof MarkdownView ||
                  current?.getViewType() === "empty")))
              ? recent
              : ws.getLeaf("tab");
          const opening = !same || current.getMode() !== "source";
          if (opening)
            await leaf.openFile(hit.file, {
              active: false,
              state: { mode: "source" },
            });
          if (!valid()) return;
          const view = leaf.view;
          if (
            !(view instanceof MarkdownView) ||
            view.file !== hit.file ||
            view.getMode() !== "source"
          )
            throw new NavigationError("Could not open the Markdown editor.");
          const fresh = this.read();
          if (fresh.engine !== engine || fresh.sort !== sort) return;
          const target = next(fresh.hits, this.anchor, dir);
          if (target?.file !== hit.file) continue;
          const cm = (view.editor as unknown as { cm?: EditorView }).cm;
          if (
            !cm ||
            target.to > cm.state.doc.length ||
            typeof cm.dispatch !== "function"
          )
            throw new NavigationError("This editor version is incompatible.");
          ws.setActiveLeaf(leaf, { focus: false });
          this.stopWatching?.();
          const center = () =>
            EditorView.scrollIntoView(target.from, { y: "center" });
          cm.dispatch({
            selection: { anchor: target.from, head: target.to },
            ...(opening ? { effects: center() } : { scrollIntoView: true }),
          });
          cm.focus();
          this.source = new WeakRef(cm);
          this.anchor = { ...target, order: fresh.order };
          if (opening)
            this.stopWatching = watchVisibility(
              cm,
              () => {
                if (
                  !valid() ||
                  ws.getMostRecentLeaf() !== leaf ||
                  leaf.view !== view ||
                  view.file !== target.file ||
                  view.getMode() !== "source"
                )
                  return false;
                try {
                  const search = inspect(ws.getLeavesOfType("search")[0]?.view);
                  return search.engine === engine && search.sort === sort;
                } catch {
                  return false;
                }
              },
              () => cm.dispatch({ effects: center() }),
            );
          return;
        }
        throw new NavigationError("Search results changed. Try again.");
      },
      (error) => this.report(error),
    );
  }

  private clicked = false;
}
