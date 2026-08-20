import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Item } from "./types";

const CONFIG_DIR = `${process.env.XDG_CONFIG_HOME ?? `${process.env.HOME ?? ""}/.config`}/tmux-palette`;
const HISTORY_FILE = `${CONFIG_DIR}/history.json`;
const HISTORY_LIMIT = 20;

export type HistoryEntry = {
  palette: string;
  title: string;
  query?: string;
  at: number;
};

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.palette === "string" &&
    typeof entry.title === "string" &&
    typeof entry.at === "number"
  );
}

export function readHistory(file = HISTORY_FILE): HistoryEntry[] {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(parsed) ? parsed.filter(isHistoryEntry) : [];
  } catch {
    return [];
  }
}

export function writeHistory(entries: HistoryEntry[], file = HISTORY_FILE): void {
  try {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(entries, null, 2)}\n`);
  } catch {}
}

export function recordHistoryEntry(
  entries: HistoryEntry[],
  entry: HistoryEntry,
  limit = HISTORY_LIMIT,
): HistoryEntry[] {
  return [
    entry,
    ...entries.filter(
      (existing) => existing.palette !== entry.palette || existing.title !== entry.title,
    ),
  ].slice(0, limit);
}

export function recordHistory(palette: string, title: string, query?: string): void {
  writeHistory(recordHistoryEntry(readHistory(), { palette, title, query, at: Date.now() }));
}

export function historyTitlesForPalette(
  entries: HistoryEntry[],
  palette: string,
  items: Item[],
): string[] {
  const available = new Set(
    items.filter((item) => item.selectable !== false).map((item) => item.title),
  );
  return entries
    .filter((entry) => entry.palette === palette && available.has(entry.title))
    .map((entry) => entry.title);
}

export function itemsWithRecentHistory(
  entries: HistoryEntry[],
  palette: string,
  items: Item[],
): Item[] {
  const byTitle = new Map(items.map((item) => [item.title, item]));
  const recent = historyTitlesForPalette(entries, palette, items)
    .map((title) => byTitle.get(title))
    .filter((item): item is Item => Boolean(item))
    .map((item) => ({ ...item, category: "Recent" }));
  return recent.length ? [...recent, ...items] : items;
}

export function queryHistoryForPalette(entries: HistoryEntry[], palette: string): string[] {
  const seen = new Set<string>();
  const queries: string[] = [];
  for (const entry of entries) {
    if (entry.palette !== palette) continue;
    const query = entry.query?.trim();
    if (!query || seen.has(query)) continue;
    seen.add(query);
    queries.push(query);
  }
  return queries;
}

// Steps one place older through the query MRU, newest first. Past the oldest
// it returns the cleared state (index -1, empty query) rather than sticking,
// so repeated presses cycle instead of dead-ending on the last entry.
export function nextSearchHistoryQuery(
  queries: string[],
  currentIndex: number,
): { index: number; query: string } | null {
  if (!queries.length) return null;
  const nextIndex = currentIndex + 1;
  if (nextIndex > queries.length - 1) return { index: -1, query: "" };
  return { index: nextIndex, query: queries[nextIndex]! };
}
