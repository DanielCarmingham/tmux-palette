import { describe, expect, test } from "bun:test";
import { clampScroll } from "../src/palette";
import { buildRows } from "../src/render";
import type { Item } from "../src/types";

const action = { tmux: "noop" };

// Recent header at row 0, its item at row 1, then the ungrouped rest.
const items: Item[] = [
  { title: "Rename Window", category: "Recent", action },
  { title: "Next Pane", category: "Commands", action },
  { title: "Split Horizontal", category: "Commands", action },
];

function rows() {
  return buildRows(items, true, false);
}

describe("clampScroll", () => {
  test("keeps a category header visible when scrolling up onto the item below it", () => {
    // Wrapping from the bottom of the list back to the first item: the item
    // sits at row 1, so clamping to the item alone would hide "Recent".
    expect(clampScroll(rows(), 3, 0, 2)).toBe(0);
  });

  test("clamps to the item itself when no header precedes it", () => {
    // "Split Horizontal" is item 2 at row 4, directly under item 1.
    expect(clampScroll(rows(), 2, 2, 4)).toBe(3);
  });

  test("prefers showing the selected item when the header cannot also fit", () => {
    expect(clampScroll(rows(), 1, 0, 2)).toBe(1);
  });
});
