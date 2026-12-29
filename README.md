# agent-skills

Personal collection of reusable AI coding agent skills for **Google Antigravity**, **Claude Code**, **Codex**, and **Cursor** — covering pixel art generation, Minecraft architectural building & visual QA, Obsidian project mapping, persistent QA checklists, Windows desktop vision/control, Herdr multi-agent orchestration, deep research protocols, and disciplined engineering workflows.

## Core Engineering & Workflow Skills (12)

| Skill | What it does |
| --- | --- |
| [`pixel-art`](skills/pixel-art/SKILL.md) | Generates crisp `16x16`/`32x32` Minecraft textures, sprites, and UI icons via `image-generator` + [`pixelize.mjs`](skills/pixel-art/scripts/pixelize.mjs) (flood-fill background removal, magenta despill, nearest-neighbor resize, palette quantization, binary alpha, `256x256` preview) with built-in quota-saving batch rules. |
| [`pesquisa-e-solucao`](skills/pesquisa-e-solucao/SKILL.md) | Read-only external research, root-cause comparison, deterministic guardrails, and phased planning before modifying code. |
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

## Minecraft Architecture & Visual QA Suite (7)

| Skill | What it does |
| --- | --- |
| [`minecraft-architect`](skills/minecraft-architect/SKILL.md) | Universal Minecraft 1.20.1+ architectural building system (`BuildSpec` JSON + 2D ASCII floorplans, watertight 3D flood-fill gates, `cutY` top-down PNG slices, BlueMap 3D rendering, WorldEdit `.schem` export). |
| [`mc-urban-design-ny`](skills/mc-urban-design-ny/SKILL.md) | Urban design, district zoning, street hierarchy, skyline silhouette, and environmental storytelling for dense New York / Brooklyn Minecraft cities. |
| [`mc-architectural-facade`](skills/mc-architectural-facade/SKILL.md) | Modular facade composition, 4-plane depth layering, NY rooftops, fire escapes, and elevated viaduct design. |
| [`mc-interior-architecture`](skills/mc-interior-architecture/SKILL.md) | Functional interior floorplans, vertical circulation cores, modded furniture placement, and sealed apartment/shop layouts. |
| [`mc-palette-curator`](skills/mc-palette-curator/SKILL.md) | Material palette curation, Block Swatch Lab visual verification, vanilla harmony, and anti-block-vomit enforcement. |
| [`mc-visual-qa-inspector`](skills/mc-visual-qa-inspector/SKILL.md) | Closed-loop visual inspection protocol using BlueMap 3D, local Minecraft client (Embeddium/Oculus), RCON camera rig, and `win-screenshot`. |
| [`mc-art-director-critic`](skills/mc-art-director-critic/SKILL.md) | Independent Art Director & Quality Gate Critic auditing 360-degree exterior and interior BlueMap renders before delivery. |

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
