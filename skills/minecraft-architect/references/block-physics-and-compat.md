# Minecraft Block Physics & Compatibility Matrix (The 18 Zero-Bug Gates)

Every rule below corresponds to a real physical rendering/geometry failure mode in Minecraft 1.20.1 (Vanilla + Modded). All 18 gates are enforced deterministically by [mc_engine.mjs](../scripts/mc_engine.mjs).

---

## 1. Doorway & Thin-Block Incompatibility (`P02`, `P03`, `P04`)

- **Why it breaks physically:** Doors (`*_door`) sit flush along one edge of a block and do **not** connect to thin centered blocks (`glass_pane`, `iron_bars`, `*_fence`, `*_wall`). Placing a glass pane directly beside or directly above a door creates an ugly open air slit and mismatched plane.
- **Hard Rule (`P03`):** NEVER place `*_glass_pane`, `iron_bars`, `*_fence`, or `*_wall` adjacent horizontally (`y` or `y+1`) or directly above (`y+2`) any `*_door` (only exception: `craftdistrict:glass_office_partition_door` pairing specifically with `craftdistrict:glass_office_partition`).
- **Hard Rule (`P04`):** Every doorway MUST be framed on both left and right sides by **full solid blocks** (jambs/columns), **full `minecraft:glass` / `*_stained_glass` blocks** (for modern curtain-wall entrances), or a paired double door — NEVER open air or thin panes.
- **Hard Rule (`P02`):** Every door requires both `half=lower` and `half=upper`, and MUST sit at `yMin` (never buried inside `floorY`).
- **Safe Builder:** Always use `placeFramedDoorway()` in [architectural_kits.mjs](../scripts/architectural_kits.mjs).

---

## 2. Iron Bars, Glass Panes & Wall-Comb Spiking (`P07`, `P10`, `P11`, `P12`)

- **Wall-Comb Spiking (`P11`):** Placing a row of `iron_bars` at 1 block flush in front of a solid facade wall causes EVERY bar block to connect backward into the wall (`north/south/east/west=true`), creating an ugly spiky metal comb!
  - **Fix:** Make balconies/fire escapes **2 blocks deep**: `out1` is the clear walkway (AIR at `yMin`), and `out2` holds the flat `iron_bars` railing (with air behind it, bars connect ONLY laterally into a clean flat wrought-iron rail!). Only the two end blocks turn 90° at `out1` into the wall.
- **Disconnected Floating Poles / "Weird Lightning Rods" (`P10`):** Never hang vertical `iron_bars` sticks in mid-air with gaps at floor slabs or cantilevered 2 blocks off a wall. For rooftop antennas/spires, use `placeTaperedSpire()` (solid base -> `*_wall` -> `iron_bars` -> `lightning_rod[facing=up]`).
- **Blind Exterior Balconies (`P12`):** Never glue a projecting balcony or fire escape onto a completely blank windowless wall. Every balcony MUST have a real window or door opening behind it.
- **No Floating Windows Inside Rooms (`P07`):** Always mount window `glass_pane` strictly IN the exterior wall plane (`x0`, `x1`, `z0`, `z1`), never inset 1 block inside the interior room.

---

## 3. Stair Shape Physics & Canonical Defaults (`P09`, `P14`)

- **The Alphabetical-First Trap:** Reading the first variant key of Minecraft's `*_stairs.json` yields `shape=inner_left` (because `i` precedes `s`), twisting every straight step into an L-shaped corner! Similar alphabetical traps hit sofas (`corner_left`), tables (`center`), drawers (`left`), and rails (`ascending_east`).
- **Hard Rule:** ALWAYS compile catalogs with [compile_catalog.mjs](../scripts/compile_catalog.mjs) (canonical preference table) AND let `mc_engine.mjs` compute exact Minecraft `StairBlock.getStairsShape()` in `autoConnect()`.
- **Hard Rule (`P09`):** Straight stair runs must ALWAYS have `shape=straight`; `inner_*`/`outer_*` is only valid when a perpendicular neighbor stair genuinely forms a corner.
- **Hard Rule (`P14`):** Every blockstate property value is checked against `blockstate_schema.json` compiled directly from the pack JARs.

---

## 4. Multi-Block Props, Orientation & Clearances (`P01`, `P05`, `P06`, `P08`, `P15`, `P17`)

- **Facing Polarity Law:** Mod authors disagree on whether `facing=north` points the FRONT or the BACKREST north (e.g., `refurbished_furniture:*` uses `facing` for the rear/backrest = inverted 180°, while `craftdistrict:*` and `redeco:*` use `facing` for the front = direct). ALWAYS resolve orientation via `compile_catalog.mjs` (`orientation_hints.json`) + `w.facingForFront(id, lookDir)`.
- **Complete Multi-Block Contracts (`P05`):**
  - Street lamps (`lighting_vintage_street_lamp`): all 3 segments `0, 1, 2` atop `stone_brick_wall`.
  - Tall 2-block props (`drinks_fridge_a/b`, `elevator_door`, `document_cabinet`): `primary=true` at `y` + `primary=false` at `y+1`.
  - Water cooler: `part=0` at `y` + `part=1` at `y+1`.
  - Bathtub: `type=bottom` + `type=head`; Bed: `part=foot` + `part=head`.
  - Modular tables (`wooden_modular_table`, `diner_modular_table`): compute `leg_nw/ne/se/sw=true` on exposed corners.
  - Conference tables: `support=true` + relative `front/back/left/right`.
- **Countertop & Slab Hygiene (`P01`, `P06`, `P16`):** Registers, PCs, lamps, coffee machines, and flower pots MUST rest on counters/desks (never on bare floors or air). Furniture must never sit inside `floorY`/`ceilY`. Exterior edges of `floorY`/`ceilY` must be clad in facade material so interior planks/white concrete never stripe the outside wall.
- **Solid Corners (`P08`) & Playable Scale (`P15`, `P17`):** Keep all structural exterior corners solid (zero corner window cutouts). Maintain clear ceiling height `>= 4` (`>= 3` only for explicitly small medieval cottages). Prove 100% reachability from street to every room, floor, and roof via real `1x2x1` 3D walkability BFS (`verifyWalkability`).
