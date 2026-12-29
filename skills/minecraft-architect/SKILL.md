---
name: minecraft-architect
description: >-
  Universal, zero-error Minecraft map & architectural building system (v2 — BuildSpec + Watertight 3D + cutY)
  for Vanilla or Modded 1.20.1+ worlds. Use whenever designing, generating, auditing, or building any Minecraft
  map, city, village, house, dungeon, castle, or interior — combining declarative BuildSpec JSON + 2D ASCII
  layers floorplans, VibeSchem-grade pitched roof compiler with solid fill, 24 hard block-physics & watertight
  3D flood-fill gates, instant cutY top-down PNG slices, BlueMap 3D real-mod rendering, WorldEdit .schem export,
  and mandatory 8-angle + interior visual critique with zero blind spots.
---

# Minecraft Architect v2 — Declarative Zero-Error Building System

Inspired by and surpassing `VibeSchem` (`SimoneRecchia/minecraft-schematic-lab`) and `CraftGPT` — adding full **Modded MC 1.20.1+ JAR support**, **Watertight 3D Flood-Fill (`P21`)**, **Furniture Brand & Drawer Orientation Locks (`P22`, `P24`)**, **Corbel Contact Physics (`P23`/`P23b`)**, **Instant `cutY` Top-Down Floorplan Slices**, and **3D Human Walkability BFS (`P17`)**.

## Non-Negotiable Core Laws

1. **NEVER author interiors or complex L/U/T floorplans by blind coordinate arithmetic (`x0+7`).** Use declarative `BuildSpec` JSON with **2D visual ASCII `layers`** ([buildspec_compiler.mjs](./scripts/buildspec_compiler.mjs)) and `@front:dir` auto-polarity so walls, counters, doors, and furniture alignment are visually verifiable before compiling.
2. **NEVER ship an unsealed shell or hollow attic.** Every pitched roof uses `type: "roof"` with `fill` solid backing (and wing-first L/T compilation order), and EVERY room + attic MUST pass **`P21 verifyWatertight()`** (3D exterior air flood-fill proves zero holes in walls or roofs).
3. **Compile real JAR catalogs first.** Run [compile_catalog.mjs](./scripts/compile_catalog.mjs) on your vanilla + mod JARs to extract canonical defaults (`shape=straight`), valid schemas, and `parent`-resolved `models/block/*.json` front-face polarity (`orientation_hints.json`).
4. **Respect user mod & style preferences strictly.** Lock `allowedFurnitureMods` (e.g., `['refurbished_furniture']` for pure MrCrayfish furniture), use `era` style blacklists (`P19`), never invent unrequested street lamps, and never place decorative exterior stairs that lack real doors or ground connection.
5. **Inspect `cutY` slices BEFORE 3D, then 8 exterior angles + EVERY room.** Generate top-down PNG slices via [render_slices.mjs](./scripts/render_slices.mjs), inspect them with `read_file`, render in BlueMap 3D, and shoot **ALL 4 sides + ALL 4 diagonal corners (NE/NW/SE/SW) + roof + EVERY interior room & close-up detail** — then pass all screenshots to an independent Art Director Critic ([aesthetic-critic-rubric.md](./references/aesthetic-critic-rubric.md)).

---

## 7-Stage Pipeline

1. **Brief & Constraints:** Confirm style/era, scale, orthogonal vs. curved walls, allowed furniture mod (`allowedFurnitureMods`), official street lamps, and blacklist. Select methods from [building-methods.md](./references/building-methods.md).
2. **Catalog Compile:** `node scripts/compile_catalog.mjs "<packs_dir>" "<catalog_dir>"`.
3. **Declarative Authoring (`BuildSpec` + `layers` 2D):** Write walls, continuous counters, furniture (`@front:dir`), `framed_door`, `fireplace` (enclosed hearth + iron grate + mantel + tapered chimney), and `roof` (`fill` + `eaves` + `gable`) in [buildspec_compiler.mjs](./scripts/buildspec_compiler.mjs). Register every building, entrance, room, and watertight enclosure seed (`registerEnclosure`, including attic!).
4. **24 Hard Physics, Watertight & BFS Gates:** `w.exportToAnvil(...)` automatically runs full `autoConnect()` (including real `StairBlock.getStairsShape()` & all `refurbished_furniture` tables/desks), all 24 assertions ([block-physics-and-compat.md](./references/block-physics-and-compat.md)), `verifyWatertight()`, and `verifyWalkability()`. Optionally export `.schem` via `w.exportToSchem()`.
5. **Instant `cutY` Floorplan Inspection:** Call `renderCutYSlices()` ([render_slices.mjs](./scripts/render_slices.mjs)) and inspect EVERY floor & attic PNG via `read_file` (white directional dots confirm facing of every chair, drawer, and counter!).
6. **BlueMap 3D Render & Zero-Blind-Spot 8-Angle + Interior Sweep:** Render offline (`bluemap-cli.jar -c config -mc 1.20.1 -r -f`), capture all 8 exterior angles (including back corners NE/NW!), roof, entrances, underside brackets, fireplaces, chimneys, and every furnished room, and read every screenshot directly.
7. **Independent Art Director Critic:** Submit all prints + `cutY` slices to the Critic using [aesthetic-critic-rubric.md](./references/aesthetic-critic-rubric.md). Fix any defect at the **engine/gate level** so it can never recur, re-render, and ship only on `VEREDITO: APROVADO` (>= 8.5/10, Axis 1 >= 9.0/10, 0 blocking defects).
