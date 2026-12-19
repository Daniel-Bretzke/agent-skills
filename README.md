# agent-skills

Personal collection of reusable AI coding agent skills for **Google Antigravity**, **Claude Code**, **Codex**, and **Cursor** — covering pixel art generation, Obsidian project mapping, persistent QA checklists, Windows desktop vision/control, Herdr multi-agent orchestration, and disciplined engineering workflows.

## Skills Included (11)

| Skill | What it does |
| --- | --- |
| [`pixel-art`](skills/pixel-art/SKILL.md) | Generates crisp `16x16`/`32x32` Minecraft textures, sprites, and UI icons via `image-generator` + [`pixelize.mjs`](skills/pixel-art/scripts/pixelize.mjs) (flood-fill background removal, magenta despill, nearest-neighbor resize, palette quantization, binary alpha, `256x256` preview) with built-in quota-saving batch rules. |
| [`project-map`](skills/project-map/SKILL.md) | Maps codebases into interlinked Obsidian vaults (`Graph View`) with automatic public-safe (`-public`) sanitization. |
| [`checkforge`](skills/checkforge/SKILL.md) | Generates interactive, persistent HTML checklists for QA rounds, audits, and deployments with local disk auto-save and one-click Markdown failure reports. |
| [`big-task-workflow`](skills/big-task-workflow/SKILL.md) | Routes non-trivial builds and refactors (`R0`–`R4`) by risk with executable verification and hard caps on agent calls. |
| [`feature-assessment`](skills/feature-assessment/SKILL.md) | Honest pre-build feasibility and security risk verdict with percentages, reasons, and cheapest spike before coding. |
| [`win-screenshot`](skills/win-screenshot/SKILL.md) | Token-efficient Windows desktop/window screenshots and window-locked safe input control via local MCP. |
| [`herdr`](skills/herdr/SKILL.md) | Controls Herdr (`hc` / `herdr-app`) for persistent terminals and live multi-agent orchestration. |
| [`repo-howto`](skills/repo-howto/SKILL.md) | Researches external open-source GitHub repositories and turns their architecture into a concise replication plan. |
| [`readme-design`](skills/readme-design/SKILL.md) | Designs scannable, portfolio-ready GitHub repository READMEs. |
| [`github-profile-readme`](skills/github-profile-readme/SKILL.md) | Builds and revamps GitHub profile READMEs with real screenshots, badges, and clean layout. |
| [`humanize-loop`](skills/humanize-loop/SKILL.md) | Polishes prose to read naturally across up to 3 measured revision rounds without altering facts. |

## Quick Start

1. Clone this repository:
   ```bash
   git clone https://github.com/Daniel-Bretzke/agent-skills.git
   ```
2. Copy the skills you want into your agent's skills directory (for Google Antigravity: `~/.gemini/config/skills/`).
3. If using `pixel-art`, install `sharp` inside `skills/pixel-art`:
   ```bash
   cd skills/pixel-art
   npm install
   ```

## License

MIT
