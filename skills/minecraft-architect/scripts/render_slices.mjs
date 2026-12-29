import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// ============================================================================
// MINECRAFT ARCHITECT v2 — INSTANT CUT-Y HORIZONTAL SLICE PNG RENDERER (Zero Deps!)
// ============================================================================
// Generates crisp, high-contrast top-down PNG floorplan slices (`cutY`) for EVERY floor
// and attic of a build in < 100ms using pure Node.js zlib PNG encoding!
// Makes it IMPOSSIBLE to miss disconnected counters, open wall holes, roof leaks, or
// misaligned furniture before rendering 3D!
// ============================================================================

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePngRGBA(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function blockColor(name) {
  if (!name || name === 'minecraft:air') return [22, 26, 34]; // dark background air
  if (name.includes('glass')) return [120, 210, 245]; // bright cyan glass
  if (name.includes('_door')) return [255, 196, 54]; // bright gold doors
  if (name.includes('campfire') || name.includes('lantern') || name.includes('candle')) return [255, 120, 30]; // warm orange fire/light
  if (name.includes('brick') && !name.includes('stone') && !name.includes('deepslate')) return [175, 76, 58]; // red bricks
  if (name.includes('deepslate')) return [68, 72, 82]; // dark deepslate
  if (name.includes('stone') || name.includes('andesite') || name.includes('cobblestone')) return [132, 138, 146]; // stone gray
  if (name.includes('white_concrete') || name.includes('smooth_quartz')) return [236, 236, 240]; // crisp white
  if (name.includes('gray_concrete')) return [90, 95, 104];
  if (name.includes('dark_oak')) return [76, 52, 32];
  if (name.includes('spruce')) return [120, 84, 50];
  if (name.includes('oak') || name.includes('barrel') || name.includes('bookshelf')) return [172, 132, 84];
  if (name.includes('chair') || name.includes('sofa') || name.includes('booth')) return [215, 72, 82]; // red seating
  if (name.includes('table') || name.includes('desk') || name.includes('cabinet') || name.includes('drawer') || name.includes('counter')) return [196, 148, 74]; // warm furniture amber
  if (name.includes('fridge') || name.includes('register') || name.includes('coffee') || name.includes('display')) return [92, 200, 168]; // teal appliances
  if (name.includes('iron_bars') || name.includes('iron_block')) return [178, 188, 198];
  if (name.includes('carpet') || name.includes('bed')) return [196, 56, 68];
  return [150, 110, 175];
}

export function renderCutYSlices(world, { outDir, x0, x1, z0, z1, slices, scale = 16 }) {
  fs.mkdirSync(outDir, { recursive: true });
  const wBlocks = x1 - x0 + 1;
  const hBlocks = z1 - z0 + 1;
  const pw = wBlocks * scale;
  const ph = hBlocks * scale;
  const written = [];

  for (const sl of slices) {
    const rgba = Buffer.alloc(pw * ph * 4);
    for (let bz = 0; bz < hBlocks; bz++) {
      for (let bx = 0; bx < wBlocks; bx++) {
        const wx = x0 + bx, wz = z0 + bz;
        // Show block at sl.y; if air, show dimmed floor block at sl.y - 1 for clear room outline!
        const st = world.get(wx, sl.y, wz);
        const p = world.parseBlockState(st);
        let rgb;
        let isFloorBg = false;
        if (p.name === 'minecraft:air') {
          const below = world.parseBlockState(world.get(wx, sl.y - 1, wz));
          if (below.name !== 'minecraft:air') {
            const bRgb = blockColor(below.name);
            rgb = [Math.round(bRgb[0] * 0.42), Math.round(bRgb[1] * 0.42), Math.round(bRgb[2] * 0.42)];
            isFloorBg = true;
          } else {
            rgb = [18, 22, 28]; // open void/air
          }
        } else {
          rgb = blockColor(p.name);
        }

        // Draw cell with subtle 1px grid border
        for (let py = 0; py < scale; py++) {
          for (let px = 0; px < scale; px++) {
            const gx = bx * scale + px;
            const gy = bz * scale + py;
            const idx = (gy * pw + gx) * 4;
            const isGrid = px === 0 || py === 0;
            const k = isGrid ? (isFloorBg ? 0.85 : 0.72) : 1.0;
            rgba[idx] = Math.round(rgb[0] * k);
            rgba[idx + 1] = Math.round(rgb[1] * k);
            rgba[idx + 2] = Math.round(rgb[2] * k);
            rgba[idx + 3] = 255;
          }
        }

        // Draw directional arrow dot for facing blocks (chairs, drawers, counters, doors, stairs) so orientation is visible!
        if (p.props?.facing && !isFloorBg) {
          const front = world.facingForFront(p.name, p.props.facing);
          const off = { north: [0.5, 0.2], south: [0.5, 0.8], east: [0.8, 0.5], west: [0.2, 0.5] }[front];
          if (off) {
            const dx = Math.floor(off[0] * scale), dy = Math.floor(off[1] * scale);
            for (let oy = -1; oy <= 1; oy++) {
              for (let ox = -1; ox <= 1; ox++) {
                const gx = bx * scale + Math.max(1, Math.min(scale - 2, dx + ox));
                const gy = bz * scale + Math.max(1, Math.min(scale - 2, dy + oy));
                const idx = (gy * pw + gx) * 4;
                rgba[idx] = 255; rgba[idx + 1] = 255; rgba[idx + 2] = 255; rgba[idx + 3] = 255;
              }
            }
          }
        }
      }
    }

    const outPath = path.join(outDir, `${sl.name}_Y${sl.y}.png`);
    fs.writeFileSync(outPath, encodePngRGBA(pw, ph, rgba));
    written.push(outPath);
  }
  return written;
}
