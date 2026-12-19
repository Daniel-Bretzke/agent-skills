---
name: win-screenshot
description: >-
  Use this skill whenever the user asks to take a screenshot of their Windows
  desktop or an open application/game, reverse-engineer a UI, or safely control
  mouse/keyboard inside an authorized Windows app or game using the local
  win-screenshot MCP server (v2.0).
---

# Windows Screenshot & Safe Desktop Control (`win-screenshot` v2.0)

This skill guides token-efficient desktop/window screenshot capture and safe,
window-locked mouse/keyboard control via the local `win-screenshot` MCP server.

## Available MCP Tools

### Vision (Read-Only)
* **`list_windows`**: Lists visible open Windows apps (`process | title`).
* **`take_screenshot`**: Captures the primary screen or a specific window as a
  resized JPEG (`window?`, `maxWidth` default `1280`, `quality` default `80`).

### Safe Control (Window-Locked + Fail-Safe)
* **`lock_window`** (`window`, `focus` default `true`): Locks all input tools to
  one authorized window and brings it to focus. Returns window bounds.
* **`unlock_window`**: Releases the window automation lock when finished.
* **`mouse_click`** (`x`/`y` + optional `refWidth`/`refHeight`, OR `xNorm`/`yNorm`
  in `0..1`, `button`: `left|right|middle`, `count`: `1..3`): Window-relative click.
* **`mouse_move`** (`x`/`y` or `xNorm`/`yNorm`, OR relative `dx`/`dy` for 3D cameras).
* **`mouse_scroll`** (`delta`: positive = up, negative = down).
* **`key_press`** (`key`, `durationMs` `20..5000`, default `50`): Uses Win32
  hardware scan codes (compatible with games and apps).
* **`type_text`** (`text`): Sends Unicode text into the locked window.

## Mandatory Safety Guardrails
1. **Window Lock**: Never send input without calling `lock_window` for the exact
   app/game authorized by the user. If foreground focus changes, the MCP aborts.
2. **Top-Left Fail-Safe `(0, 0)`**: Moving the cursor to the top-left corner of
   the screen immediately aborts any action or key hold.
3. **Bounds Clamping**: Mouse coordinates are strictly relative to the locked
   window and rejected if outside its bounds.
4. **Always `unlock_window`** when finished, and prefer windowed/borderless mode
   for games. Never attempt to bypass kernel anti-cheat systems.

## Recommended Workflow
1. Capture first (`take_screenshot`), inspect the UI, then call `lock_window`
   only for the authorized target window.
2. Use `xNorm`/`yNorm` (0.0–1.0) or screenshot `x`/`y` with `refWidth`/`refHeight`
   so DPI scaling and JPEG resizing never drift click positions.
3. Keep `maxWidth: 1280` and `quality: 80` by default to save vision tokens.
4. Call `unlock_window` at the end of the session.

## Troubleshooting
* After updating `server.mjs`, reload MCP servers in Antigravity (**MCP Servers >
  Refresh/Reload**) so the new v2.0 tools appear.
* If `list_windows` returns empty in Stdio mode, run `start-http.bat` from
  `win-screenshot-mcp` and switch `mcp_config.json` to `"url": "http://127.0.0.1:3847/mcp"`.
