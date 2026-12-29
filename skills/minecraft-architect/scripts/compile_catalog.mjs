#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// ============================================================================
// MINECRAFT ARCHITECT — UNIVERSAL MODPACK CATALOG COMPILER (Zero Dependencies)
// ============================================================================
// Usage:
//   node compile_catalog.mjs <packs_dir_with_jars> <output_catalog_dir>
//
// Outputs:
//   1. blockstate_defaults.json  -> Canonical neutral defaults (NEVER alphabetical traps like shape=inner_left!)
//   2. blockstate_schema.json    -> Exact valid property values per block from JAR assets/*/blockstates/*.json
//   3. orientation_hints.json    -> Automated facing polarity analysis from assets/*/models/block/*.json
// ============================================================================

const PACKS_DIR = process.argv[2];
const OUT_DIR = process.argv[3];

if (!PACKS_DIR || !OUT_DIR) {
  console.error('Usage: node compile_catalog.mjs <packs_dir_with_jars> <output_catalog_dir>');
  process.exit(1);
}

const CANONICAL_PREF = {
  shape: ['straight', 'single', 'default', 'north_south', 'plain', 'none'],
  connection: ['single', 'none', 'default'],
  type: ['bottom', 'single', 'default', 'normal'],
  half: ['bottom', 'lower'],
  waterlogged: ['false'],
  open: ['false'],
  powered: ['false'],
  occupied: ['false'],
  in_wall: ['false'],
  lit: ['false'],
  attached: ['false'],
  hanging: ['false'],
  axis: ['y', 'x', 'z'],
  facing: ['north', 'south', 'east', 'west'],
  hinge: ['left'],
  north: ['false', 'none'],
  south: ['false', 'none'],
  east: ['false', 'none'],
  west: ['false', 'none'],
  up: ['false', 'none'],
  down: ['false', 'none'],
  left: ['false', 'none'],
  right: ['false', 'none'],
  front: ['false', 'none'],
  back: ['false', 'none'],
  primary: ['true'],
  part: ['0', 'foot', 'bottom', 'lower'],
  segment: ['0'],
};

function pickCanonical(prop, values) {
  if (CANONICAL_PREF[prop]) {
    for (const cand of CANONICAL_PREF[prop]) {
      if (values.includes(cand)) return cand;
    }
  }
  return values[0];
}

function* iterZipFiles(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd === -1) return;
  const cdEntries = buf.readUInt16LE(eocd + 10);
  let pos = buf.readUInt32LE(eocd + 16);

  for (let n = 0; n < cdEntries; n++) {
    if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commLen = buf.readUInt16LE(pos + 32);
    const localOff = buf.readUInt32LE(pos + 42);
    const filename = buf.toString('utf8', pos + 46, pos + 46 + nameLen);
    pos += 46 + nameLen + extraLen + commLen;

    yield {
      filename,
      readBuffer() {
        const lNameLen = buf.readUInt16LE(localOff + 26);
        const lExtraLen = buf.readUInt16LE(localOff + 28);
        const dataStart = localOff + 30 + lNameLen + lExtraLen;
        const slice = buf.subarray(dataStart, dataStart + compSize);
        if (method === 0) return slice;
        if (method === 8) return zlib.inflateRawSync(slice);
        throw new Error(`Unsupported ZIP method ${method}`);
      },
    };
  }
}

function collectProps(data) {
  const props = new Map();
  const add = (k, v) => {
    if (!props.has(k)) props.set(k, new Set());
    props.get(k).add(v);
  };
  if (data.variants && typeof data.variants === 'object') {
    for (const k of Object.keys(data.variants)) {
      if (!k) continue;
      for (const pair of k.split(',')) {
        const eq = pair.indexOf('=');
        if (eq > 0) add(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
      }
    }
  }
  if (Array.isArray(data.multipart)) {
    const walkWhen = w => {
      if (Array.isArray(w)) w.forEach(walkWhen);
      else if (w && typeof w === 'object') {
        for (const [pk, pv] of Object.entries(w)) {
          if (pk === 'OR' || pk === 'AND') walkWhen(pv);
          else if (typeof pv === 'string' || typeof pv === 'boolean' || typeof pv === 'number') {
            for (const part of String(pv).toLowerCase().split('|')) add(pk.trim(), part.trim());
          }
        }
      }
    };
    for (const mp of data.multipart) {
      if (mp && mp.when) walkWhen(mp.when);
    }
    // Multipart blockstates only list active `when` values (e.g., `true` or `low|tall`) and omit the neutral state (`false` or `none`).
    for (const [k, set] of props.entries()) {
      if (set.has('true')) set.add('false');
      if (set.has('false')) set.add('true');
      if (set.has('low') || set.has('tall')) set.add('none');
    }
  }
  return props;
}

function resolveModelElements(modelKey, modelsMap, depth = 0) {
  if (!modelKey || depth > 8) return null;
  const m = modelsMap.get(modelKey);
  if (!m) return null;
  if (Array.isArray(m.elements) && m.elements.length > 0) return m.elements;
  if (m.parent) {
    const ns = modelKey.split(':')[0];
    const pKey = m.parent.includes(':') ? m.parent : `${ns}:${m.parent}`;
    return resolveModelElements(pKey, modelsMap, depth + 1);
  }
  return null;
}

// Inspect `facing=north` variant's model rotation (y) + upper-half geometry Z centroid
// If backrest/tall mass sits at Z < 8 (North) when facing=north (with y=0), then FRONT faces SOUTH (inverted 180)!
// If backrest/tall mass sits at Z > 8 (South) when facing=north (with y=0), then FRONT faces NORTH (direct)!
function analyzeFacingPolarity(blockstateJson, modelsMap, ns) {
  if (!blockstateJson?.variants) return null;
  let northEntry = null;
  for (const [k, v] of Object.entries(blockstateJson.variants)) {
    if (k.split(',').includes('facing=north')) {
      northEntry = Array.isArray(v) ? v[0] : v;
      break;
    }
  }
  if (!northEntry || !northEntry.model) return null;
  const modelKey = northEntry.model.includes(':') ? northEntry.model : `${ns}:${northEntry.model}`;
  const elements = resolveModelElements(modelKey, modelsMap);
  if (!elements || elements.length === 0) return null;

  const yRot = ((northEntry.y || 0) % 360 + 360) % 360;
  let sumZ = 0, weight = 0;
  for (const el of elements) {
    if (!el.from || !el.to) continue;
    const [x1, y1, z1] = el.from;
    const [x2, y2, z2] = el.to;
    if (y2 <= 9) continue;
    const vol = Math.max(0.1, (x2 - x1) * (y2 - y1) * (z2 - z1));
    const cx = (x1 + x2) / 2 - 8;
    const cz = (z1 + z2) / 2 - 8;
    let rz = cz;
    if (yRot === 90) rz = cx;
    else if (yRot === 180) rz = -cz;
    else if (yRot === 270) rz = -cx;
    sumZ += rz * vol;
    weight += vol;
  }
  if (weight === 0) return null;
  const avgZ = sumZ / weight;
  if (Math.abs(avgZ) < 1.2) return null;
  return {
    frontMode: avgZ < 0 ? 'inverted' : 'direct',
    upperMassZWhenFacingNorth: Number(avgZ.toFixed(2)),
    yRot,
  };
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const jars = fs.readdirSync(PACKS_DIR).filter(f => f.endsWith('.jar')).sort();

const schema = {};
const defaults = {};
const rawBlockstates = new Map();
const modelsMap = new Map();

for (const jarName of jars) {
  const buf = fs.readFileSync(path.join(PACKS_DIR, jarName));
  for (const entry of iterZipFiles(buf)) {
    const fn = entry.filename;
    if (!fn.startsWith('assets/') || !fn.endsWith('.json')) continue;
    const parts = fn.split('/');
    if (parts.length < 4) continue;
    const ns = parts[1];

    if (parts[2] === 'blockstates' && parts.length === 4) {
      const blockId = `${ns}:${parts[3].slice(0, -5)}`;
      try {
        const json = JSON.parse(entry.readBuffer().toString('utf8').replace(/^\uFEFF/, ''));
        rawBlockstates.set(blockId, { ns, json });
        const propsMap = collectProps(json);
        if (propsMap.size === 0) continue;
        const sc = {};
        const df = {};
        for (const k of [...propsMap.keys()].sort()) {
          const vals = [...propsMap.get(k)].sort();
          sc[k] = vals;
          df[k] = pickCanonical(k, vals);
        }
        schema[blockId] = sc;
        defaults[blockId] = df;
      } catch {}
    } else if (parts[2] === 'models') {
      const relModel = parts.slice(3).join('/').slice(0, -5);
      const key = `${ns}:${relModel}`;
      try {
        const json = JSON.parse(entry.readBuffer().toString('utf8').replace(/^\uFEFF/, ''));
        if (json.elements || json.parent) modelsMap.set(key, json);
      } catch {}
    }
  }
}

const orientationHints = {};
for (const [blockId, { ns, json }] of rawBlockstates.entries()) {
  const hint = analyzeFacingPolarity(json, modelsMap, ns);
  if (hint) orientationHints[blockId] = hint;
}

fs.writeFileSync(path.join(OUT_DIR, 'blockstate_defaults.json'), JSON.stringify(defaults, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'blockstate_schema.json'), JSON.stringify(schema, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'orientation_hints.json'), JSON.stringify(orientationHints, null, 2), 'utf8');

console.log(`Catalog compiled from ${jars.length} JARs into ${OUT_DIR}:`);
console.log(`  - blockstate_defaults.json : ${Object.keys(defaults).length} blocks`);
console.log(`  - blockstate_schema.json   : ${Object.keys(schema).length} blocks`);
console.log(`  - orientation_hints.json   : ${Object.keys(orientationHints).length} directional models analyzed`);
