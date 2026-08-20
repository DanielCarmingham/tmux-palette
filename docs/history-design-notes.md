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

## Raycast-Inspired Search History

Raycast's closer behavior is search-query history: restore previous search text
at list boundaries. This is separate from command execution history. It updates
the search input and filtered results rather than teleporting the highlighted
row.

`Up` and `Down` both drove it at first, which read well but cost wrap-around
navigation at the top of the list: `Up` on the first row stopped moving the
selection and rewrote the search box instead, and because the palette opens on
the first row, that fired on the very first keypress. It also clobbered text
that had just been typed. That version is tagged `search-history-up-down`.

Now only `Down` at the bottom of the list drives it, stepping newest to oldest
and clearing the search box past the oldest entry, so `Up` stays purely
navigational. Note that issue #18 asks for recalling recently *run commands*
from `Up` with an empty filter, which is a different feature from restoring
search text; the visible `Recent` section above is what serves that need today.
