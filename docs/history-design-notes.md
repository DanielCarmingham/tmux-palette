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

## Raycast-Inspired Search History (Shelved)

Raycast's closer behavior is search-query history: restore previous search text
at list boundaries. Two versions were built and both are shelved. Each is
tagged, so `git checkout <tag>` brings one back.

`search-history-up-down` drove it from both keys: `Up` on the first row
restored older search text, `Down` on the last row moved back toward newer
text. It read well, but `Up` stopped moving the selection, and since the
palette opens on the first row it fired on the very first keypress and
overwrote text that had just been typed.

`search-history-down-only` left `Up` alone and triggered on `Down` at the last
row. That moved the collision without removing it. `step()` wraps with a
modulo, so `Up` on the first row lands on the last row — exactly the trigger
condition — and `Up` then `Down` injected history two keypresses after opening
the palette. Worse, a restored query matching a single row made that row both
the first and last selectable one, so every further `Down` walked another step
through the MRU.

The lesson is that a boundary-triggered gesture cannot coexist with
wrap-around navigation: with wrap on, both edges are always one keypress away
during ordinary browsing, so a deliberate edge press is indistinguishable from
simply moving around. Reviving this needs an explicit key or chord that does
not overload the arrows at all.

Note also that issue #18 asks to recall recently *run commands*, which is a
different feature from restoring search text. The visible `Recent` section
above is what serves that need today.
