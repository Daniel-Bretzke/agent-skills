import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

function parseArgs(argv) {
  const args = { size: 16, colors: 16, tolerance: 42, pad: 1, bg: "auto" };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === "--in") { args.in = v; i++; }
    else if (k === "--out") { args.out = v; i++; }
    else if (k === "--preview") { args.preview = v; i++; }
    else if (k === "--size") { args.size = parseInt(v, 10) || 16; i++; }
    else if (k === "--colors") { args.colors = parseInt(v, 10) || 16; i++; }
    else if (k === "--tolerance") { args.tolerance = parseInt(v, 10) || 42; i++; }
    else if (k === "--pad") { args.pad = parseInt(v, 10); i++; }
    else if (k === "--bg") { args.bg = (v || "auto").toLowerCase(); i++; }
  }
  return args;
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2, dg = g1 - g2, db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

// Flood-fill background removal from image borders so interior colors matching bg are preserved
function removeBackgroundFloodFill(data, width, height, bgMode, tolerance) {
  if (bgMode === "none") return;

  let bgR = 255, bgG = 0, bgB = 255;
  if (bgMode === "white") { bgR = 255; bgG = 255; bgB = 255; }
  else if (bgMode === "black") { bgR = 0; bgG = 0; bgB = 0; }
  else if (bgMode === "magenta") { bgR = 255; bgG = 0; bgB = 255; }
  else {
    // Auto: average the 4 corners
    const corners = [
      0,
      (width - 1) * 4,
      ((height - 1) * width) * 4,
      ((height - 1) * width + (width - 1)) * 4,
    ];
    let sr = 0, sg = 0, sb = 0, count = 0;
    for (const idx of corners) {
      if (data[idx + 3] > 200) {
        sr += data[idx]; sg += data[idx + 1]; sb += data[idx + 2];
        count++;
      }
    }
    if (count === 0) return; // already transparent corners
    bgR = Math.round(sr / count);
    bgG = Math.round(sg / count);
    bgB = Math.round(sb / count);
  }

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0, tail = 0;

  const tryPush = (x, y) => {
    const pos = y * width + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (data[idx + 3] < 20 || colorDist(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB) <= tolerance) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < width; x++) { tryPush(x, 0); tryPush(x, height - 1); }
  for (let y = 0; y < height; y++) { tryPush(0, y); tryPush(width - 1, y); }

  while (head < tail) {
    const pos = queue[head++];
    const idx = pos * 4;
    data[idx + 3] = 0;
    const x = pos % width;
    const y = (pos - x) / width;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < width) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < height) tryPush(x, y + 1);
  }

  // If background is magenta-like, remove any residual anti-aliased purple/magenta fringe touching transparent pixels
  if (bgR > 180 && bgB > 180 && bgG < 80) {
    for (let pass = 0; pass < 2; pass++) {
      const toClear = [];
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const pos = y * width + x;
          const idx = pos * 4;
          if (data[idx + 3] === 0) continue;
          const r = data[idx], g = data[idx + 1], b = data[idx + 2];
          if (r > 90 && b > 90 && g < Math.min(r, b) * 0.65) {
            const hasTransNeighbor =
              (x > 0 && data[(pos - 1) * 4 + 3] === 0) ||
              (x + 1 < width && data[(pos + 1) * 4 + 3] === 0) ||
              (y > 0 && data[(pos - width) * 4 + 3] === 0) ||
              (y + 1 < height && data[(pos + width) * 4 + 3] === 0);
            if (hasTransNeighbor) toClear.push(idx);
          }
        }
      }
      for (const idx of toClear) data[idx + 3] = 0;
    }
  }
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.in || !args.out) {
    console.error("Usage: node pixelize.mjs --in <src.png> --out <dst.png> [--size 16] [--colors 16] [--bg auto|magenta|white|black|none] [--pad 1] [--preview <preview.png>]");
    process.exit(1);
  }

  // 1. Load as RGBA raw buffer
  const { data, info } = await sharp(args.in)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const buf = Buffer.from(data);
  removeBackgroundFloodFill(buf, info.width, info.height, args.bg, args.tolerance);

  // 2. Find tight bounding box of opaque pixels
  let minX = info.width, minY = info.height, maxX = -1, maxY = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (buf[(y * info.width + x) * 4 + 3] > 128) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  let cropped = sharp(buf, { raw: { width: info.width, height: info.height, channels: 4 } });
  if (maxX >= minX && maxY >= minY) {
    cropped = cropped.extract({
      left: minX,
      top: minY,
      width: maxX - minX + 1,
      height: maxY - minY + 1,
    });
  }

  // 3. Resize to inner target size (preserving aspect ratio inside square) + pad
  const pad = Math.max(0, Math.min(Math.floor(args.size / 4), args.pad));
  const inner = Math.max(1, args.size - pad * 2);

  const smallPng = await cropped
    .resize(inner, inner, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: sharp.kernel.nearest,
    })
    .extend({
      top: pad,
      bottom: pad,
      left: pad,
      right: pad,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png({ palette: true, colors: Math.max(4, Math.min(64, args.colors)), dither: 0, compressionLevel: 9 })
    .toBuffer();

  // 4. Clean semi-transparent alpha edges (strict binary alpha for crisp Minecraft pixel art)
  const { data: qData, info: qInfo } = await sharp(smallPng)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const cleanBuf = Buffer.from(qData);
  for (let i = 0; i < cleanBuf.length; i += 4) {
    cleanBuf[i + 3] = cleanBuf[i + 3] >= 128 ? 255 : 0;
  }

  fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
  await sharp(cleanBuf, { raw: { width: qInfo.width, height: qInfo.height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(args.out);

  if (args.preview) {
    fs.mkdirSync(path.dirname(path.resolve(args.preview)), { recursive: true });
    await sharp(args.out)
      .resize(256, 256, { kernel: sharp.kernel.nearest })
      .png()
      .toFile(args.preview);
  }

  console.log(JSON.stringify({
    ok: true,
    out: path.resolve(args.out),
    size: `${qInfo.width}x${qInfo.height}`,
    colors: args.colors,
    preview: args.preview ? path.resolve(args.preview) : null,
  }));
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
