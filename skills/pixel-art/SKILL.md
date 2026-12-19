---
name: pixel-art
description: >-
  Generate clean, crisp pixel art sprites, Minecraft 16x16/32x32 item and block
  textures, and game UI icons using the built-in image-generator subagent plus
  local nearest-neighbor pixelization, flood-fill background removal, and
  palette quantization. Use whenever creating or redoing pixel art, sprites, or
  Minecraft textures instead of hand-coding pixels in Python/JS.
---

# Pixel Art Pipeline (`image-generator` + `pixelize.mjs`)

Never hand-code complex pixel art sprites by writing raw `(x, y)` coordinates in
Python or JS — LLMs cannot see the grid while writing code. Always use this
3-step visual pipeline instead.

## Quota Conservation Rule (Always Follow)

`image-generator` consumes significantly more weekly quota than text turns:
1. **Placeholders first**: During prototyping or feature development, use simple
   lightweight placeholder textures instead of calling `image-generator` for a
   single item.
2. **Always suggest batching**: Proactively recommend waiting until there are
   multiple items/icons ready, then generate a **single `3x3` (9 items) or `4x4`
   (16 items) sprite sheet** in **one** `image-generator` call and slice each
   cell into individual `16x16`/`32x32` PNGs.
3. **Single visual check**: Inspect only 1 final preview sheet/image unless
   something actually looks broken.

## Step 1: Generate the Base Sprite (`image-generator`)

Delegate base art generation to the built-in `image-generator` subagent via
`invoke_subagent(TypeName: "image-generator", Role: "Pixel Art Generator")`.

Use a focused prompt with these mandatory constraints:
- **Subject & angle**: e.g. *"Minecraft-style 16x16 pixel art item sprite of [item], centered, classic 45-degree diagonal item angle"* (or *"flat front-facing"* for UI icons / *"seamless tileable top-down texture"* for blocks).
- **Readability**: *"bold, simple, instantly recognizable silhouette, crisp dark outline, limited 12-16 color palette, clean cel shading, no blur, no anti-aliasing, no text, no drop shadow, no ground"*.
- **Background**:
  - For **items/sprites (transparent output)**: *"isolated on a completely flat, solid bright magenta `#FF00FF` background"* (use pure white `#FFFFFF` if the sprite itself contains pink/magenta).
  - For **tileable block textures (opaque output)**: *"edge-to-edge seamless square texture filling the entire frame, no border"*.

## Step 2: Pixelize & Quantize (`pixelize.mjs`)

Run the local post-processor to remove the solid background (border flood-fill),
crop tightly, resize with nearest-neighbor, enforce binary alpha (zero fuzzy
edges), quantize the palette without dithering, and emit a `256x256` preview:

```powershell
node "~\.gemini\config\skills\pixel-art\scripts\pixelize.mjs" `
  --in "<path-from-image-generator.png>" `
  --out "<final-texture-path.png>" `
  --size 16 `
  --colors 16 `
  --bg auto `
  --pad 1 `
  --preview "<artifact-dir>\pixel-preview.png"
```

### Presets
- **Minecraft item (`16x16`)**: `--size 16 --colors 16 --bg auto --pad 1`
- **Detailed item / UI icon (`32x32`)**: `--size 32 --colors 24 --bg auto --pad 1`
- **Tileable Minecraft block (`16x16`, opaque)**: `--size 16 --colors 16 --bg none --pad 0`
- **Adjusting background keying**: if faint background fringe remains, raise `--tolerance` (default `42`, try `65`).

## Step 3: Mandatory Visual Verification

Always inspect `<artifact-dir>\pixel-preview.png` with `read_file` before
delivering the texture:
1. Confirm the silhouette is immediately readable at target resolution.
2. Confirm there are no stray background pixels or broken transparency.
3. If it fails either check, refine the prompt or `--tolerance`/`--colors` and
   re-run once before finishing.
