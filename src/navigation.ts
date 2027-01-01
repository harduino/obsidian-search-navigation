export type Direction = 1 | -1;
export type Hit<F> = { file: F; from: number; to: number };
export type Anchor<F> = Hit<F> & { order: F[]; removed?: boolean };

export function next<F>(
  hits: Hit<F>[],
  anchor: Anchor<F> | undefined,
  dir: Direction,
) {
  const ordered = dir === 1 ? hits : hits.slice().reverse();
  if (!anchor) return ordered[0];
  const { file, from, order, removed } = anchor;
  const first = ordered.findIndex((h) => h.file === file);
  if (first !== -1) {
    return (
      ordered
        .slice(first)
        .find(
          (h) =>
            h.file !== file ||
            (dir === 1
              ? h.from > from || (removed && h.from === from)
              : h.from < from),
        ) ?? ordered[0]
    );
  }
  // The entire file disappeared. Use the nearest surviving group on that side.
  const at = order.indexOf(file);
  const neighbors =
    dir === 1 ? order.slice(at + 1) : order.slice(0, at).reverse();
  const surviving = new Set(hits.map((h) => h.file));
  const target = neighbors.find((f) => surviving.has(f));
  return ordered.find((h) => h.file === target) ?? ordered[0];
}

export class Steps {
  private tail = Promise.resolve();
  private generation = 0;
  cancel() {
    this.generation++;
  }
  add(
    task: (valid: () => boolean) => Promise<void>,
    fail: (error: unknown) => void,
  ) {
    const generation = this.generation;
    const valid = () => generation === this.generation;
    this.tail = this.tail
      .then(() => (valid() ? task(valid) : undefined))
      .catch((error) => {
        if (valid()) fail(error);
      });
    return this.tail;
  }
}
