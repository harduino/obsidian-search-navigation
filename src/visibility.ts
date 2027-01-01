import type { EditorView } from "@codemirror/view";

// Obsidian can restore a previous scroll offset after openFile resolves.
// Allow one correction, only while the original selection is still active.
export function watchVisibility(
  cm: EditorView,
  current: () => boolean,
  center: () => void,
) {
  const { doc, selection } = cm.state;
  const win = cm.dom.ownerDocument.defaultView!;
  const controller = new AbortController();
  const inputs = ["pointerdown", "wheel", "touchstart", "keydown"];
  const timer = win.setTimeout(check, 220);
  function cancel() {
    controller.signal.removeEventListener("abort", cancel);
    win.clearTimeout(timer);
    for (const event of inputs) win.removeEventListener(event, cancel, true);
  }
  function check() {
    cancel();
    if (
      !cm.dom.isConnected ||
      cm.state.doc !== doc ||
      !selection.eq(cm.state.selection) ||
      !current()
    )
      return;
    const box = cm.scrollDOM.getBoundingClientRect();
    const pos = cm.coordsAtPos(selection.main.from);
    if (
      box.height > 0 &&
      (!pos || pos.top < box.top || pos.bottom > box.bottom)
    )
      center();
  }
  for (const event of inputs) win.addEventListener(event, cancel, true);
  controller.signal.addEventListener("abort", cancel);
  return controller.abort.bind(controller);
}
