# Command History Design Notes

Notes for issue #18 and the eventual PR.

## Original Issue Questions

### How should Up disambiguate between history recall and list navigation?

Avoid making `Up` jump the selected row to a previous command. That made the
highlight move non-spatially, so pressing `Up` could appear to move down the
list if the previous command lived lower in the palette.

For the first implementation, keep arrow keys as normal list navigation and
surface recent commands as visible rows at the top of the empty palette.

Keep Raycast-style search-query history as a later option: at the top or bottom
boundary of the list, `Up`/`Down` could cycle previous search text in the input
instead of jumping command rows.

### How many recent commands should we keep?

Keep 20 entries.

That is enough for useful recall without making the state file noisy or
requiring a history-management UI.

### Where should history be persisted?

Persist to:

```text
~/.config/tmux-palette/history.json
```

This matches the project's existing local config/state location and keeps
runtime state outside source files.

### Should history be global or per-palette?

Use one global history file, but display recent commands per palette.

Each entry records `palette` and `title`. When a palette is open, only entries
for that palette that still exist and are selectable should be shown.

### Should this be default on or opt-in?

Default on.

The visible-recent-commands model keeps the behavior discoverable and preserves
normal arrow-key navigation. Users can clear history by deleting
`history.json`.

## Raycast-Inspired Follow-Up

Raycast's closer behavior is search-query history: restore previous search text
with `Up`/`Down` at list boundaries. That is still worth considering, but it is
separate from command execution history. If added later, it should update the
search input and filtered results rather than teleporting the highlighted row.
