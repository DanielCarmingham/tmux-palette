import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  historyTitlesForPalette,
  itemsWithRecentHistory,
  readHistory,
  recordHistoryEntry,
  writeHistory,
  type HistoryEntry,
} from "../src/history";
import type { Item } from "../src/types";

const action = { shell: ":" } as const;
const items: Item[] = [
  { title: "Split Horizontal", action },
  { title: "Next Pane", action },
  { title: "Rename Window", action },
];

describe("recordHistoryEntry", () => {
  test("stores most recent commands first and deduplicates by palette and title", () => {
    const entries: HistoryEntry[] = [
      { palette: "commands", title: "Next Pane", at: 1 },
      { palette: "themes", title: "Tokyo Night", at: 2 },
      { palette: "commands", title: "Split Horizontal", at: 3 },
    ];

    expect(recordHistoryEntry(entries, { palette: "commands", title: "Next Pane", at: 4 })).toEqual(
      [
        { palette: "commands", title: "Next Pane", at: 4 },
        { palette: "themes", title: "Tokyo Night", at: 2 },
        { palette: "commands", title: "Split Horizontal", at: 3 },
      ],
    );
  });

  test("keeps the configured maximum number of entries", () => {
    const entries: HistoryEntry[] = [
      { palette: "commands", title: "A", at: 1 },
      { palette: "commands", title: "B", at: 2 },
    ];

    expect(recordHistoryEntry(entries, { palette: "commands", title: "C", at: 3 }, 2)).toEqual([
      { palette: "commands", title: "C", at: 3 },
      { palette: "commands", title: "A", at: 1 },
    ]);
  });
});

describe("historyTitlesForPalette", () => {
  test("returns existing current-palette items in recent order", () => {
    expect(
      historyTitlesForPalette(
        [
          { palette: "commands", title: "Missing", at: 4 },
          { palette: "themes", title: "Tokyo Night", at: 3 },
          { palette: "commands", title: "Rename Window", at: 2 },
          { palette: "commands", title: "Next Pane", at: 1 },
        ],
        "commands",
        items,
      ),
    ).toEqual(["Rename Window", "Next Pane"]);
  });

  test("ignores non-selectable rows", () => {
    expect(
      historyTitlesForPalette([{ palette: "commands", title: "Section", at: 1 }], "commands", [
        { title: "Section", selectable: false, action },
      ]),
    ).toEqual([]);
  });
});

describe("itemsWithRecentHistory", () => {
  test("prepends recent current-palette commands as normal selectable Recent rows", () => {
    expect(
      itemsWithRecentHistory(
        [
          { palette: "commands", title: "Rename Window", at: 3 },
          { palette: "themes", title: "Tokyo Night", at: 2 },
          { palette: "commands", title: "Next Pane", at: 1 },
        ],
        "commands",
        items,
      ).map((item) => [item.category, item.title]),
    ).toEqual([
      ["Recent", "Rename Window"],
      ["Recent", "Next Pane"],
      [undefined, "Split Horizontal"],
      [undefined, "Next Pane"],
      [undefined, "Rename Window"],
    ]);
  });

  test("returns original items when there is no current-palette history", () => {
    expect(
      itemsWithRecentHistory(
        [{ palette: "themes", title: "Tokyo Night", at: 1 }],
        "commands",
        items,
      ),
    ).toEqual(items);
  });
});

describe("history file", () => {
  test("writes pretty JSON with a trailing newline and reads valid entries back", () => {
    const file = join(mkdtempSync(join(tmpdir(), "tmux-palette-history-")), "history.json");
    const entries: HistoryEntry[] = [{ palette: "commands", title: "Next Pane", at: 1 }];

    writeHistory(entries, file);

    expect(readFileSync(file, "utf8")).toBe(`${JSON.stringify(entries, null, 2)}\n`);
    expect(readHistory(file)).toEqual(entries);
  });
});
