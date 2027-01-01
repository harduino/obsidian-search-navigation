import type { TFile } from "obsidian";
import type { Hit } from "./navigation.ts";

type Result = { content?: unknown };
type Group = { file: TFile; result: Result; content: string };
type Core = {
  getQuery(): string;
  matchingCase: boolean;
  searchQuery?: {
    query: string;
    caseSensitive: boolean;
    match(file: TFile, text: string): Result | null;
  };
  dom: {
    working: boolean;
    sortOrder: string;
    vChildren: { children: Group[] };
  };
};
export class NavigationError extends Error {}
const incompatible =
  "Search results are incompatible with this plugin version.";
export function ranges<F>(file: F, text: string, parts: unknown): Hit<F>[] {
  if (parts === undefined) return [];
  if (!Array.isArray(parts)) throw new NavigationError(incompatible);
  const hits: Hit<F>[] = [];
  let offset = 0,
    cr = 0,
    newline = text.indexOf("\r\n");
  for (const pair of parts) {
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      !pair.every(Number.isInteger)
    )
      throw new NavigationError(incompatible);
  }
  function normalize(end: number) {
    while (newline !== -1 && newline < end) {
      cr++;
      newline = text.indexOf("\r\n", newline + 2);
    }
    offset = end;
    return end - cr;
  }
  const pairs = parts as [number, number][];
  for (const [a, b] of pairs.slice().sort((x, y) => x[0] - y[0])) {
    if (a < offset || b < a || b > text.length)
      throw new NavigationError("Search returned an invalid text range.");
    if (a !== b) hits.push({ file, from: normalize(a), to: normalize(b) });
  }
  return hits;
}

export function inspect(view: unknown) {
  const v = view as Core;
  if (!v) throw new NavigationError("Open the Search tab first.");
  if (typeof v.getQuery !== "function") throw new NavigationError(incompatible);
  const query = v.getQuery();
  if (!query?.trim()) throw new NavigationError("Enter a search query first.");
  const groups = v.dom?.vChildren?.children;
  const engine = v.searchQuery;
  if (
    !Array.isArray(groups) ||
    typeof v.dom.working !== "boolean" ||
    typeof v.dom.sortOrder !== "string"
  )
    throw new NavigationError(incompatible);
  if (
    v.dom.working ||
    !engine ||
    engine.query !== query ||
    engine.caseSensitive !== v.matchingCase
  )
    throw new NavigationError("Wait for Search to finish updating.");
  if (typeof engine.match !== "function")
    throw new NavigationError(incompatible);
  return { groups, engine, sort: v.dom.sortOrder };
}

export function snapshot(
  view: unknown,
  live: Map<TFile, string>,
  exists: (f: TFile) => boolean,
) {
  const { groups, engine, sort } = inspect(view);
  const hits: Hit<TFile>[] = [];
  const order: TFile[] = [];
  for (const group of groups) {
    if (
      !group?.file ||
      typeof group.file.extension !== "string" ||
      !group.result ||
      typeof group.content !== "string"
    )
      throw new NavigationError(incompatible);
    const { file, content, result } = group;
    if (file.extension !== "md" || !exists(file)) continue;
    order.push(file);
    const buffer = live.get(file);
    const current = buffer !== undefined && buffer !== content;
    const parts = current
      ? engine.match(file, buffer)?.content
      : result.content;
    for (const hit of ranges(file, current ? buffer : content, parts))
      hits.push(hit);
  }
  return { hits, order, engine, sort };
}
