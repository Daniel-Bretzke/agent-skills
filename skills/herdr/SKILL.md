---
name: herdr
description: >-
  Control Herdr (`hc` / `herdr-core` and `herdr-app`) to run persistent terminals,
  spawn and coordinate coding agents, inspect screens, send input, wait on child
  agents, and arrange Herdr spaces, tabs, and panes. Use this skill whenever the
  user mentions Herdr, `hc`, `herdr-app`, or asks to run, inspect, or coordinate
  terminals and agents in Herdr.
---

# Herdr Integration (`hc` + `herdr-app`)

Herdr has two CLI binaries on `PATH` (installed under `%LOCALAPPDATA%\Programs\herdr-core` and `%LOCALAPPDATA%\Programs\herdr-app`):

- **`hc` (`herdr-core`)**: Runs programs and coding agents in persistent terminals that stay alive even when the window closes. Use `hc` to start, read, send input to, wait on, message, and clean up terminals/agents.
- **`herdr-app`**: Controls the Herdr desktop window (spaces, tabs, panes, layout, screenshots). Use `herdr-app` only to inspect or change what the user sees in the UI.

## Quick Reference

### Terminals & Agents (`hc`)

```powershell
hc ls                                  # List live terminals (--all includes finished)
hc templates                           # List available agent templates
hc run --bg --name <name> --cwd <dir> <cmd|template> "<task>"
hc get <t>                             # Inspect terminal status/state
hc read --lines 100 <t>                # Read screen + scrollback history
hc send <t> "<text>"                   # Paste text and press Enter
hc keys <t> enter                      # Send raw keys (enter, esc, up, ctrl+c)
hc wait <t>                            # Wait until idle/done/exit (--output X, --children all|any)
hc interrupt <t>                       # Interrupt current turn without killing the process
hc kill <t>                            # End the program
hc rm <t>                              # Remove a finished terminal
```

Key rules for `hc`:
- Always launch agents with `--bg` and interactively (never one-shot print mode).
- Pass the first task in `hc run` so it is delivered after startup readiness; check `first_message.sent`.
- Never poll or sleep; use `hc wait <t>` or `hc wait --children all|any`.
- Never run `hc server stop` or `hc server restart` unless the user explicitly asks.

### Desktop Window (`herdr-app`)

```powershell
herdr-app ls                           # List spaces, tabs, terminals, and pane IDs
herdr-app status                       # Current layout, focus, overlays, errors
herdr-app commands                     # List all available window commands
herdr-app do <command> [args]          # Execute a window command (e.g., space.new)
herdr-app shot [file.png]              # Capture the current window frame
```

Key rules for `herdr-app`:
- Do not launch bare `herdr-app` just to inspect state (it opens/raises the window).
- Use `--focus false` when creating spaces/tabs the user will inspect later.

## Full Up-to-Date Manuals

For complete command details, edge cases, remote machines (`hc machine`), and layout commands:
- Read [references/hc-skill.md](./references/hc-skill.md) or run `hc --skill` for the live version.
- Read [references/herdr-app-skill.md](./references/herdr-app-skill.md) or run `herdr-app --skill` for the live version.
