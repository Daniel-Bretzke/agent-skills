# Professional Minecraft Building Methods Reference

Never default blindly to a single method (such as 5x5 boxes). Select and combine the architectural methods below based on the user's style, scale, and environment.

---

## 1. Massing & Volume Composition (Breaking the Box)

Amateurs build one rectangular prism. Professionals sculpt intersecting volumes first:
- **L-Shape / U-Shape / T-Shape / Courtyard Footprints:** Combine a primary hall/wing with a perpendicular lower or taller secondary wing. Even strictly orthogonal X/Z builds look dynamic when footprints step in and out.
- **Stepped Setbacks & Vertical Massing (Urban/Art Deco):** Taller buildings step inward at upper stories (e.g., 16x16 base -> 12x12 setback -> mechanical penthouse + tapered spire) creating terraces and iconic skylines.
- **Asymmetrical Balance:** Balance a tall tower or gable wing on one side with a lower porch, bay window, chimney, or courtyard extension on the opposite side.
- **Grian's 5 B's:** *Blueprint* (footprint), *Body* (massing silhouette), *Blocks* (palette), *Bulk* (depth), *Balance* (scale/proportion).

---

## 2. Structural Workflows (Choose by Building Type)

- **Inside-Out Workflow (Best for Functional Interiors, Cities, Houses, Hospitals, Shops):**
  1. Place vertical circulation core (stairwell/elevator) and main corridor first.
  2. Size rooms for real furniture envelopes + walking clearance (`>= 2` blocks wide corridors in public spaces; `>= 4` blocks clear ceiling height in modern/urban, `3–4` in cozy medieval).
  3. Wrap structural walls around the floorplan so windows align naturally with rooms (zero walls cutting through windows).
- **Wireframe-First Workflow (Best for Landmarks, Bridges, Cathedrals, Towers):**
  1. Erect corner columns, primary arches, and roof ridge lines first.
  2. Verify silhouette and ratios (`1:2`, `2:3`, Golden Ratio) from afar before filling walls.
- **Modular Framing & Kitbashing (Best for Dense Districts & Multi-Story Buildings):**
  - **Odd-vs-Even Bays:** Odd bay widths (`3`, `5`, `7`) center single doors and peaked gables cleanly; even widths (`4`, `6`) frame double doors and twin windows.
  - **5x5 Coupled Grid (Urban/Industrial):** Structural pilasters repeat every 5 blocks (4-block clear bay + shared 1-block pilaster). Good for NYC/industrial streets — combine with varied heights, setbacks, awnings, cornices, and L-wings so blocks never look uniform.
  - **Tripartite Elevation (Base – Shaft – Crown):** Heavy dark stone ground base (taller, 5–6b clear) + middle shaft with repeating rhythmic windows (4b clear) + articulated cornice/parapet/roof crown.

---

## 3. 4-Plane Depth Layering

Flat 1-plane walls always read as "procedural boxes". Every visible facade should articulate 3–4 physical planes:
1. **Plane +1 (Fore-frame):** Corner pilasters, buttresses, vertical structural piers, protruding cornices, window sills, awnings, roof overhangs.
2. **Plane 0 (Primary Wall):** Main facade masonry/plaster/timber infill.
3. **Plane -0.5 (Recessed Openings):** `glass_pane` windows mounted strictly IN the Plane 0 wall (inherently recessed 0.44 blocks from the facade face without floating inside the room!), or inset full-glass curtain walls behind outer piers.
4. **Plane -1 (Interior Lining / Deep Reveals):** On 2-block-thick monumental walls (castles, libraries, city halls), recess windows and doors a full block inward for deep realistic shadows.

---

## 4. Roof Geometry & Slope Math (Up to 50% of Visual Weight)

Never put a flat lid on a residential/medieval/suburban build, and never make flat urban roofs empty slabs:
- **Gable Roof (1:1 Steep Medieval / 1:2 Standard Residential):** Two sloping planes meeting at a central ridge. ALWAYS extend `1` block past all exterior walls (**1-block overhang**) with contrasting gable trim stairs and **inverted underside soffit stairs** so overhangs never look paper-thin.
- **Intersecting L/T Gable Roofs:** When two wings meet, run the secondary ridge cleanly into the primary slope; align ridge heights or step the secondary ridge 1–2 blocks lower for hierarchy.
- **Hip Roof:** Slopes inward on all 4 sides using mitered outer-corner stairs (auto-computed cleanly by `computeStairShape()`).
- **Mansard Roof (French / Victorian / Beaux-Arts):** Steep lower slope (full blocks or 2:1 rise) breaking sharply into a flat/low-pitch upper deck with dormer windows.
- **Gambrel Roof (Barn / Dutch Colonial):** Shallow upper slope + steep lower slope on two sides for spacious attic volume.
- **Pagoda / Curved Eaves:** Standard hip base transitioning to upturned slab/stair tips at corners.
- **Dome / Tower Cone:** Plot circles mathematically (never eyeball); step concentric arches cleanly to apex.
- **Urban Flat Industrial Roof:** Raised parapet wall (`1–2` blocks + slab coping), stairwell access bulkhead with real door, concrete/iron HVAC units, water tower (stone/steel/planked barrel only when authentic to style), and **tapered** comms spires (wide wall base -> iron bars -> lightning rod tip).

---

## 5. Palette Theory (60-30-10) & Clustered Weathering (Anti-Block-Vomit)

- **60-30-10 Rule:**
  - `60%` Primary wall/mass material (clean, readable from distance).
  - `30%` Secondary framing, roof, trim, foundation material.
  - `10%` High-contrast accent (lanterns, signage, oxidized copper, awnings, hardware).
- **Anti-Block-Vomit Law:** NEVER randomly scatter 5+ high-contrast textures across a wall in checkerboard noise.
- **Clustered Weathering & Value Gradients (BdoubleO100 / PearlescentMoon method):**
  - Order materials by **luminance (value)** from dark/heavy at ground moisture level -> medium mid-wall -> clean/light near sunlit eaves.
  - Apply in **organic 2–4 block clusters** with jagged dithering fingers along transitions (`applyClusteredGradient()`), concentrating dark/cracked/mossy wear near foundations, under overhangs, and around corners.
- **Bordered Blocks Discipline:** Blocks with visible per-block borders (`polished_deepslate`, `polished_andesite`, `smooth_stone`, `chiseled_*`) belong on **pilasters, curbs, lintels, trims, and foundations** — NEVER as large flat wall fills.

---

## 6. Diagonals, Curves, Interiors & Lighting

- **Diagonals (when theme allows):** Use consistent stepping patterns (`2-2-1-1` or `3-2-1`) rather than jagged random steps; recess windows inside the steps. *(If the project enforces strictly orthogonal building walls, keep curves/diagonals strictly in streets, rivers, coastlines, and bridges.)*
- **Interior Realism:** Every building must have a functional purpose with coherent rooms, real furniture orientation (`facingForFront()`), rugs/accent walls/shelves breaking bare white walls, and realistic circulation (`1x2x1` BFS verified).
- **Lighting Mood & Temperature:**
  - *Modern / Office / Clinical:* Neutral clean white (`sea_lantern` flush in ceiling, modern fixtures). Avoid neon-tinted blocks or yellow `shroomlight` in clean modern rooms.
  - *Medieval / Warm Cozy / Tavern:* Warm lanterns hung on chains or brackets, fireplaces, hidden glow behind stairs/slabs/carpets.
  - *Urban Street:* Authentic street lamps with proper post + illuminated lantern head (all segments complete).
