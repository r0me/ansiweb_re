# ░▒▓ ansiWeb

[Open the editor](https://r0me.github.io/ansiweb_re/) and draw ANSI art in an 80-column grid with the original bitmap fonts.

## Draw without a function row

Click or tap the canvas to place the cursor. Pick foreground and background colors, choose a character set, then tap a glyph to stamp it. The cursor advances as you draw.

| Action | Keyboard |
| --- | --- |
| Move the cursor | Arrow keys |
| Toggle glyph mode | Ctrl+Space or the **1–0** button |
| Stamp glyphs in glyph mode | 1 through 9, then 0 |
| Cycle character sets in glyph mode | `[` and `]` |
| Return to ordinary typing | Esc |
| Stamp glyphs with a function row | F1–F10 |
| Undo / redo | Ctrl+Z / Ctrl+Shift+Z, or use ⌘ on Mac |

Open **help** for block editing, line commands, and color shortcuts.

## Keep your artwork

**Save** downloads an editable `ansiweb.json` project. Use **open** to load it again. **PNG** exports an image for sharing. Save a project copy before closing the tab. Files stay on your device.

## Run locally

From the repository root, run `python3 -m http.server 8000 --directory ansiweb` and open [localhost:8000](http://localhost:8000/). No build step or backend is required.

GitHub Pages serves a snapshot of the contents of `ansiweb/` at the root of the `gh-pages` branch. Source changes go live when that snapshot is updated.

Original ansiWeb editor © 2009 Thomas Kombüchen and Björn Odendahl. [GNU GPL v3 or later](https://www.gnu.org/licenses/gpl-3.0.html).
