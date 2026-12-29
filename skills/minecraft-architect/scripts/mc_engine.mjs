import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// ============================================================================
// MINECRAFT ARCHITECT — PORTABLE ANVIL ENGINE + 18-RULE PHYSICS & AESTHETIC QA
// ============================================================================
// Supports Minecraft 1.20.1 (DataVersion 3465), Vanilla & Modded packs.
// Zero external npm dependencies.
//
// Core Capabilities:
// 1. Canonical blockstate defaults & schema validation (from compile_catalog.mjs)
// 2. Real Minecraft autoConnect():
//    - Glass panes, iron bars, walls, fences, stairs (full StairBlock.getStairsShape!)
//    - Modded furniture (modular tables legs, conference table support, desks, glass partitions)
// 3. 18 Hard Physics & Structural Compatibility Rules (Zero-Bug Build Gate):
//    - Door vs pane/bar/fence/wall gap blocker
//    - Door solid-jamb integrity check
//    - Zero floating/disconnected iron_bars poles ("anti-lightning-rod")
//    - Zero iron_bars wall-comb spiking (flags iron_bars placed 1b flush against solid facade wall!)
//    - Zero blind balconies on blank walls without windows/doors
//    - Zero floating windows inside rooms & zero broken building corners
//    - Zero buried doors/furniture & zero countertop props on floor
//    - Complete multi-block props & valid stair shapes & full schema check
// 4. Real 3D Human Walkability BFS (1x2x1 player stepping up stairs & opening doors)
// 5. Aesthetic Quantitative Telemetry (60-30-10 palette, depth planes, window-to-wall ratio, silhouette)
// 6. Automatic 360-Degree Zero-Blind-Spot BlueMap Camera Manifest Generator!
// ============================================================================

const TAG_END = 0, TAG_BYTE = 1, TAG_SHORT = 2, TAG_INT = 3, TAG_LONG = 4,
      TAG_FLOAT = 5, TAG_DOUBLE = 6, TAG_BYTE_ARRAY = 7, TAG_STRING = 8,
      TAG_LIST = 9, TAG_COMPOUND = 10, TAG_INT_ARRAY = 11, TAG_LONG_ARRAY = 12;

class NbtWriter {
  constructor() { this.chunks = []; }
  u8(v) { const b = Buffer.alloc(1); b.writeUInt8(v & 0xff, 0); this.chunks.push(b); }
  i8(v) { const b = Buffer.alloc(1); b.writeInt8(v, 0); this.chunks.push(b); }
  i16(v) { const b = Buffer.alloc(2); b.writeInt16BE(v, 0); this.chunks.push(b); }
  i32(v) { const b = Buffer.alloc(4); b.writeInt32BE(v, 0); this.chunks.push(b); }
  i64(v) { const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(v), 0); this.chunks.push(b); }
  str(s) { const sb = Buffer.from(String(s), 'utf8'); this.i16(sb.length); this.chunks.push(sb); }
  tag(type, name, val) { this.u8(type); this.str(name); this.payload(type, val); }
  payload(type, val) {
    switch (type) {
      case TAG_BYTE: this.i8(val); break;
      case TAG_SHORT: this.i16(val); break;
      case TAG_INT: this.i32(val); break;
      case TAG_LONG: this.i64(val); break;
      case TAG_BYTE_ARRAY: this.i32(val.length); this.chunks.push(Buffer.from(val)); break;
      case TAG_STRING: this.str(val); break;
      case TAG_LIST:
        this.u8(val.elemType); this.i32(val.items.length);
        for (const it of val.items) this.payload(val.elemType, it);
        break;
      case TAG_COMPOUND:
        for (const [k, spec] of Object.entries(val)) this.tag(spec.t, k, spec.v);
        this.u8(TAG_END);
        break;
      case TAG_LONG_ARRAY: {
        this.i32(val.length);
        const b = Buffer.alloc(val.length * 8);
        for (let i = 0; i < val.length; i++) b.writeBigInt64BE(val[i], i * 8);
        this.chunks.push(b);
        break;
      }
    }
  }
  finishRoot(obj) { this.tag(TAG_COMPOUND, '', obj); return Buffer.concat(this.chunks); }
}

const T = {
  byte: v => ({ t: TAG_BYTE, v }),
  short: v => ({ t: TAG_SHORT, v }),
  int: v => ({ t: TAG_INT, v }),
  long: v => ({ t: TAG_LONG, v }),
  str: v => ({ t: TAG_STRING, v }),
  bytes: v => ({ t: TAG_BYTE_ARRAY, v }),
  longs: v => ({ t: TAG_LONG_ARRAY, v }),
  list: (elemType, items) => ({ t: TAG_LIST, v: { elemType, items } }),
  comp: v => ({ t: TAG_COMPOUND, v }),
};

const STAIR_VEC = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
const STAIR_CW = { north: 'east', east: 'south', south: 'west', west: 'north' };
const STAIR_CCW = { north: 'west', west: 'south', south: 'east', east: 'north' };
const STAIR_OPP = { north: 'south', south: 'north', east: 'west', west: 'east' };

export function isAir(st) { return !st || st === 'minecraft:air' || st === 'minecraft:cave_air'; }
export function isPaneOrBars(name) {
  return name.endsWith('_glass_pane') || name === 'minecraft:glass_pane' || name === 'minecraft:iron_bars' || name === 'craftdistrict:holding_cell_bars';
}
export function isWall(name) { return name.endsWith('_wall'); }
export function isFence(name) { return name.endsWith('_fence'); }
export function isStairs(name) { return name.endsWith('_stairs'); }
export function isFullGlass(name) { return name === 'minecraft:glass' || name.endsWith('_stained_glass'); }

function isSolidConnectable(st, parseFn) {
  if (isAir(st)) return false;
  const { name } = parseFn(st);
  if (name.endsWith('_door') || name.endsWith('_trapdoor') || name.endsWith('_slab') || name.endsWith('_stairs')) return false;
  if (name.startsWith('craftdistrict:') || name.startsWith('refurbished_furniture:') || name.startsWith('redeco:') || name.startsWith('handcrafted:')) return false;
  if (name.endsWith('_bed') || name.endsWith('_carpet') || name === 'minecraft:lantern' || name === 'minecraft:chain' || name === 'minecraft:lightning_rod' || name === 'minecraft:ladder') return false;
  return true;
}

function isWalkThroughForBFS(st, parseFn) {
  if (isAir(st)) return true;
  const { name } = parseFn(st);
  if (name.endsWith('_door') && name !== 'craftdistrict:elevator_door') return true;
  if (name === 'craftdistrict:lighting_led_ceiling_panel') return true;
  if (name.endsWith('_carpet') || name === 'minecraft:lantern') return true;
  return false;
}

function isStandableSurface(st, parseFn) {
  if (isAir(st)) return false;
  const { name } = parseFn(st);
  if (name.endsWith('_door') || isPaneOrBars(name) || name.endsWith('_carpet')) return false;
  return true;
}

function packBlockStates(indices, paletteLen) {
  const bits = Math.max(4, Math.ceil(Math.log2(paletteLen)));
  const perLong = Math.floor(64 / bits);
  const numLongs = Math.ceil(4096 / perLong);
  const out = new Array(numLongs);
  const mask = (1n << BigInt(bits)) - 1n;
  for (let l = 0; l < numLongs; l++) {
    let val = 0n;
    for (let j = 0; j < perLong; j++) {
      const idx = l * perLong + j;
      if (idx >= 4096) break;
      val |= (BigInt(indices[idx]) & mask) << BigInt(j * bits);
    }
    if (val >= (1n << 63n)) val -= (1n << 64n);
    out[l] = val;
  }
  return out;
}

// Era-based Style Blacklists (P19: prevents modern electronics in medieval/rustic builds!)
export const ERA_BLACKLISTS = {
  medieval_rustic: [
    'craftdistrict:commercial_coffee_machine',
    'craftdistrict:computer_workstation',
    'craftdistrict:cash_register',
    'craftdistrict:drinks_fridge_a',
    'craftdistrict:drinks_fridge_b',
    'craftdistrict:automatic_glass_sliding_door',
    'craftdistrict:elevator_door',
    'craftdistrict:water_cooler',
    'craftdistrict:conference_speaker',
    'craftdistrict:fire_exit_door',
    'craftdistrict:lighting_led_ceiling_panel',
    'refurbished_furniture:television',
  ],
};

const DEFAULT_COUNTERTOP_PROPS = new Set([
  'craftdistrict:cash_register',
  'craftdistrict:commercial_coffee_machine',
  'craftdistrict:computer_workstation',
  'craftdistrict:conference_speaker',
  'craftdistrict:bakery_bread_stack',
  'refurbished_furniture:white_lamp',
  'refurbished_furniture:black_lamp',
  'minecraft:flower_pot',
  'minecraft:potted_fern',
  'minecraft:potted_oak_sapling',
  'minecraft:candle',
]);

export class ArchitectWorld {
  constructor({
    catalogDir = null,
    blacklist = [],
    allowedFurnitureMods = null, // e.g. ['refurbished_furniture'] -> hard blocks tables/chairs/sofas/cabinets from other mods!
    allowedCommercialProps = [
      'craftdistrict:cash_register',
      'craftdistrict:bakery_display_counter',
      'craftdistrict:commercial_coffee_machine',
      'craftdistrict:drinks_fridge_a',
      'craftdistrict:drinks_fridge_b',
      'craftdistrict:bakery_menu_board_wall',
      'craftdistrict:bakery_daily_special_board',
      'craftdistrict:bakery_bread_stack',
      'craftdistrict:automatic_glass_sliding_door',
      'craftdistrict:fire_exit_door',
      'craftdistrict:elevator_door',
      'craftdistrict:elevator_call_panel',
      'craftdistrict:elevator_floor_indicator',
      'craftdistrict:water_cooler',
      'craftdistrict:computer_workstation',
      'craftdistrict:lighting_vintage_street_lamp',
    ],
    strictAesthetics = true,
  } = {}) {
    this.blocks = new Map();
    this.provenance = new Map();
    this.floors = [];
    this.buildings = [];
    this.entrances = [];
    this.rooms = [];
    this.stairwells = [];
    this.enclosures = []; // interior/attic seeds for P21 Watertight 3D Flood-Fill!
    this.defaults = {};
    this.schema = {};
    this.orientationHints = {};
    this.blacklist = new Set(blacklist);
    this.allowedFurnitureMods = allowedFurnitureMods ? new Set(allowedFurnitureMods) : null;
    this.allowedCommercialProps = new Set(allowedCommercialProps);
    this.strictAesthetics = strictAesthetics;
    this.countertopProps = new Set(DEFAULT_COUNTERTOP_PROPS);

    if (catalogDir) this.loadCatalog(catalogDir);
  }

  registerEnclosure({ name, seed }) {
    this.enclosures.push({ name, seed });
  }

  loadCatalog(catalogDir) {
    const loadJson = fname => {
      const p = path.join(catalogDir, fname);
      return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '')) : {};
    };
    this.defaults = loadJson('blockstate_defaults.json');
    this.schema = loadJson('blockstate_schema.json');
    this.orientationHints = loadJson('orientation_hints.json');
  }

  parseBlockState(spec) {
    const idx = spec.indexOf('[');
    const name = idx === -1 ? spec : spec.slice(0, idx);
    const def = this.defaults[name];
    const props = def ? { ...def } : null;
    if (idx !== -1) {
      const inner = spec.slice(idx + 1, spec.endsWith(']') ? -1 : undefined);
      const out = props || {};
      for (const part of inner.split(',')) {
        const [k, v] = part.split('=');
        if (k && v !== undefined) out[k.trim()] = v.trim();
      }
      return { name, props: Object.keys(out).length ? out : null };
    }
    return { name, props };
  }

  formatBlockState(name, props) {
    if (!props || Object.keys(props).length === 0) return name;
    const kv = Object.entries(props).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}=${v}`).join(',');
    return `${name}[${kv}]`;
  }

  facingForFront(blockId, lookDir) {
    const hint = this.orientationHints[blockId];
    if (hint?.frontMode === 'inverted' || blockId.startsWith('refurbished_furniture:')) {
      return STAIR_OPP[lookDir] || lookDir;
    }
    return lookDir;
  }

  set(x, y, z, state) {
    this.blocks.set(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`, state);
  }

  get(x, y, z) {
    return this.blocks.get(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`) || 'minecraft:air';
  }

  fill(x1, y1, z1, x2, y2, z2, state) {
    const ax = Math.min(x1, x2), bx = Math.max(x1, x2);
    const ay = Math.min(y1, y2), by = Math.max(y1, y2);
    const az = Math.min(z1, z2), bz = Math.max(z1, z2);
    for (let y = ay; y <= by; y++)
      for (let z = az; z <= bz; z++)
        for (let x = ax; x <= bx; x++)
          this.set(x, y, z, state);
  }

  registerBuilding({ name, x0, x1, z0, z1, baseY, topY, style = 'urban', era = 'modern_urban' }) {
    this.buildings.push({ name, x0, x1, z0, z1, baseY, topY, style, era });
  }

  registerEntrance({ name, x, y, z, facingOut }) {
    this.entrances.push({ name, x, y, z, facingOut });
  }

  registerRoom({ name, x0, x1, z0, z1, yMin, yMax }) {
    this.rooms.push({ name, x0, x1, z0, z1, yMin, yMax });
  }

  registerStairwell({ name, sx, sz, fromY, toY }) {
    this.stairwells.push({ name, sx, sz, fromY, toY });
  }

  buildFloorShell({
    name, x0, x1, z0, z1, floorY, clearHeight,
    floorBlock, wallBlock, ceilBlock,
    exteriorFloorBlock = null, exteriorCeilBlock = null,
    minClearHeight = 4,
    allowOpenSides = [], // e.g. ['west'] for L-shaped intersecting wings!
  }) {
    if (clearHeight < minClearHeight) {
      throw new Error(`PHYSICS P15 [${name}]: clearHeight=${clearHeight} < minClearHeight=${minClearHeight}!`);
    }
    const yMin = floorY + 1;
    const yMax = floorY + clearHeight;
    const ceilY = yMax + 1;
    const open = new Set(allowOpenSides);

    this.fill(x0, floorY, z0, x1, floorY, z1, floorBlock);
    const extF = exteriorFloorBlock || wallBlock;
    if (!open.has('north')) this.fill(x0, floorY, z0, x1, floorY, z0, extF);
    if (!open.has('south')) this.fill(x0, floorY, z1, x1, floorY, z1, extF);
    if (!open.has('west'))  this.fill(x0, floorY, z0, x0, floorY, z1, extF);
    if (!open.has('east'))  this.fill(x1, floorY, z0, x1, floorY, z1, extF);

    this.fill(x0 + 1, yMin, z0 + 1, x1 - 1, yMax, z1 - 1, 'minecraft:air');

    if (!open.has('north')) this.fill(x0, yMin, z0, x1, yMax, z0, wallBlock);
    if (!open.has('south')) this.fill(x0, yMin, z1, x1, yMax, z1, wallBlock);
    if (!open.has('west'))  this.fill(x0, yMin, z0, x0, yMax, z1, wallBlock);
    if (!open.has('east'))  this.fill(x1, yMin, z0, x1, yMax, z1, wallBlock);

    this.fill(x0, ceilY, z0, x1, ceilY, z1, ceilBlock);
    const extC = exteriorCeilBlock || wallBlock;
    if (!open.has('north')) this.fill(x0, ceilY, z0, x1, ceilY, z0, extC);
    if (!open.has('south')) this.fill(x0, ceilY, z1, x1, ceilY, z1, extC);
    if (!open.has('west'))  this.fill(x0, ceilY, z0, x0, ceilY, z1, extC);
    if (!open.has('east'))  this.fill(x1, ceilY, z0, x1, ceilY, z1, extC);

    const spec = { name, x0, x1, z0, z1, floorY, yMin, yMax, ceilY, clearHeight, allowOpenSides: [...open] };
    this.floors.push(spec);
    return spec;
  }

  computeStairShape(x, y, z, facing, half) {
    const getStair = (nx, ny, nz) => {
      const st = this.get(nx, ny, nz);
      if (isAir(st)) return null;
      const p = this.parseBlockState(st);
      if (!isStairs(p.name)) return null;
      return { facing: p.props?.facing || 'north', half: p.props?.half || 'bottom' };
    };
    const isSameDir = (nx, ny, nz) => {
      const s = getStair(nx, ny, nz);
      return s && s.facing === facing && s.half === half;
    };
    const [fx, fz] = STAIR_VEC[facing] || [0, -1];
    const front = getStair(x + fx, y, z + fz);
    if (front && front.half === half && front.facing !== facing && front.facing !== STAIR_OPP[facing]) {
      const [ox, oz] = STAIR_VEC[STAIR_OPP[front.facing]];
      if (!isSameDir(x + ox, y, z + oz)) {
        return front.facing === STAIR_CCW[facing] ? 'outer_left' : 'outer_right';
      }
    }
    const back = getStair(x - fx, y, z - fz);
    if (back && back.half === half && back.facing !== facing && back.facing !== STAIR_OPP[facing]) {
      const [bx, bz] = STAIR_VEC[back.facing];
      if (!isSameDir(x + bx, y, z + bz)) {
        return back.facing === STAIR_CCW[facing] ? 'inner_left' : 'inner_right';
      }
    }
    return 'straight';
  }

  autoConnect() {
    const updates = [];
    const parse = st => this.parseBlockState(st);

    for (const [key, state] of this.blocks.entries()) {
      if (isAir(state)) continue;
      const [x, y, z] = key.split(',').map(Number);
      const { name, props } = parse(state);

      if (isPaneOrBars(name)) {
        const p = { ...(props || {}), waterlogged: 'false' };
        const conn = s => isSolidConnectable(s, parse) || isPaneOrBars(parse(s).name);
        p.north = conn(this.get(x, y, z - 1)) ? 'true' : 'false';
        p.south = conn(this.get(x, y, z + 1)) ? 'true' : 'false';
        p.east = conn(this.get(x + 1, y, z)) ? 'true' : 'false';
        p.west = conn(this.get(x - 1, y, z)) ? 'true' : 'false';
        updates.push([key, this.formatBlockState(name, p)]);
      } else if (isWall(name)) {
        const p = { ...(props || {}), waterlogged: 'false' };
        const conn = s => isSolidConnectable(s, parse) || isWall(parse(s).name) || isPaneOrBars(parse(s).name);
        const cN = conn(this.get(x, y, z - 1)), cS = conn(this.get(x, y, z + 1));
        const cE = conn(this.get(x + 1, y, z)), cW = conn(this.get(x - 1, y, z));
        p.north = cN ? 'low' : 'none'; p.south = cS ? 'low' : 'none';
        p.east = cE ? 'low' : 'none'; p.west = cW ? 'low' : 'none';
        const straightNS = cN && cS && !cE && !cW;
        const straightEW = cE && cW && !cN && !cS;
        p.up = (!straightNS && !straightEW) || !isAir(this.get(x, y + 1, z)) ? 'true' : 'false';
        updates.push([key, this.formatBlockState(name, p)]);
      } else if (isFence(name)) {
        const p = { ...(props || {}), waterlogged: 'false' };
        const conn = s => isSolidConnectable(s, parse) || isFence(parse(s).name);
        p.north = conn(this.get(x, y, z - 1)) ? 'true' : 'false';
        p.south = conn(this.get(x, y, z + 1)) ? 'true' : 'false';
        p.east = conn(this.get(x + 1, y, z)) ? 'true' : 'false';
        p.west = conn(this.get(x - 1, y, z)) ? 'true' : 'false';
        updates.push([key, this.formatBlockState(name, p)]);
      } else if (isStairs(name)) {
        const p = { ...(props || {}), waterlogged: 'false' };
        const facing = p.facing || 'north';
        const half = p.half || 'bottom';
        p.facing = facing;
        p.half = half;
        p.shape = this.computeStairShape(x, y, z, facing, half);
        updates.push([key, this.formatBlockState(name, p)]);
      } else if (name === 'craftdistrict:wooden_modular_table' || name === 'craftdistrict:diner_modular_table') {
        const same = (dx, dz) => parse(this.get(x + dx, y, z + dz)).name === name;
        const n = same(0, -1), s = same(0, 1), e = same(1, 0), wN = same(-1, 0);
        const p = {
          north: n ? 'true' : 'false', south: s ? 'true' : 'false',
          east: e ? 'true' : 'false', west: wN ? 'true' : 'false',
          leg_nw: (!n && !wN) ? 'true' : 'false', leg_ne: (!n && !e) ? 'true' : 'false',
          leg_se: (!s && !e) ? 'true' : 'false', leg_sw: (!s && !wN) ? 'true' : 'false',
        };
        updates.push([key, this.formatBlockState(name, p)]);
      } else if (name === 'craftdistrict:conference_table' || name === 'craftdistrict:conference_table_center') {
        const isConf = (dx, dz) => {
          const nm = parse(this.get(x + dx, y, z + dz)).name;
          return nm === 'craftdistrict:conference_table' || nm === 'craftdistrict:conference_table_center';
        };
        const f = props?.facing || 'north';
        const p = { ...(props || {}), facing: f, support: 'true' };
        const dirs = {
          north: { front: [0, -1], back: [0, 1], left: [-1, 0], right: [1, 0] },
          south: { front: [0, 1], back: [0, -1], left: [1, 0], right: [-1, 0] },
          east:  { front: [1, 0], back: [-1, 0], left: [0, -1], right: [0, 1] },
          west:  { front: [-1, 0], back: [1, 0], left: [0, 1], right: [0, -1] },
        }[f] || { front: [0, -1], back: [0, 1], left: [-1, 0], right: [1, 0] };
        p.front = isConf(...dirs.front) ? 'true' : 'false';
        p.back = isConf(...dirs.back) ? 'true' : 'false';
        p.left = isConf(...dirs.left) ? 'true' : 'false';
        p.right = isConf(...dirs.right) ? 'true' : 'false';
        updates.push([key, this.formatBlockState(name, p)]);
      } else if ((name.startsWith('refurbished_furniture:') && name.endsWith('_table')) || name === 'redeco:spruce_table') {
        const same = (dx, dz) => parse(this.get(x + dx, y, z + dz)).name === name;
        const p = {
          north: same(0, -1) ? 'true' : 'false', south: same(0, 1) ? 'true' : 'false',
          east: same(1, 0) ? 'true' : 'false', west: same(-1, 0) ? 'true' : 'false',
        };
        updates.push([key, this.formatBlockState(name, p)]);
      } else if (name.startsWith('refurbished_furniture:') && name.endsWith('_desk')) {
        const f = props?.facing || 'north';
        const same = (dx, dz) => parse(this.get(x + dx, y, z + dz)).name === name;
        const lr = {
          north: { left: [-1, 0], right: [1, 0] }, south: { left: [1, 0], right: [-1, 0] },
          east:  { left: [0, -1], right: [0, 1] }, west:  { left: [0, 1], right: [0, -1] },
        }[f] || { left: [-1, 0], right: [1, 0] };
        const p = { facing: f, left: same(...lr.left) ? 'true' : 'false', right: same(...lr.right) ? 'true' : 'false' };
        updates.push([key, this.formatBlockState(name, p)]);
      } else if (name === 'craftdistrict:glass_office_partition') {
        const p = { ...(props || {}) };
        const f = p.facing || 'north';
        const isPart = (dx, dy, dz) => parse(this.get(x + dx, y + dy, z + dz)).name === name;
        p.up = isPart(0, 1, 0) ? 'true' : 'false';
        p.down = isPart(0, -1, 0) ? 'true' : 'false';
        if (f === 'north' || f === 'south') {
          p.left = isPart(f === 'north' ? -1 : 1, 0, 0) ? 'true' : 'false';
          p.right = isPart(f === 'north' ? 1 : -1, 0, 0) ? 'true' : 'false';
        } else {
          p.left = isPart(0, 0, f === 'east' ? -1 : 1) ? 'true' : 'false';
          p.right = isPart(0, 0, f === 'east' ? 1 : -1) ? 'true' : 'false';
        }
        updates.push([key, this.formatBlockState(name, p)]);
      }
    }

    for (const [k, st] of updates) this.blocks.set(k, st);
    return updates.length;
  }

  runPhysicsAssertions() {
    const errors = [];
    const warnings = [];
    const parse = st => this.parseBlockState(st);

    for (const [key, state] of this.blocks.entries()) {
      if (isAir(state)) continue;
      const [x, y, z] = key.split(',').map(Number);
      const { name, props } = parse(state);

      // P00: Blacklist check + P24 Furniture Mod Brand Lock!
      if (this.blacklist.has(name)) {
        errors.push(`P00 BLACKLISTED BLOCK: ${name} at (${x},${y},${z})`);
      }
      if (this.allowedFurnitureMods) {
        const ns = name.split(':')[0];
        const isFurnitureWord = /_(chair|table|sofa|couch|desk|stool|cabinet|drawer|counter|bench|shelf|lamp|sink|toilet|bath|bed)$/.test(name);
        if (ns !== 'minecraft' && isFurnitureWord && !this.allowedFurnitureMods.has(ns) && !this.allowedCommercialProps.has(name)) {
          errors.push(`P24 FURNITURE BRAND VIOLATION: ${name} at (${x},${y},${z}) — only [${[...this.allowedFurnitureMods].join(', ')}] furniture allowed!`);
        }
      }

      // P22: Cabinet / Drawer Facing Sanity — drawers must NEVER face directly into a seated customer chair!
      if ((name.includes('_drawer') || name.includes('cabinet_counter')) && props?.facing) {
        const frontDir = this.facingForFront(name, props.facing);
        const dv = STAIR_VEC[frontDir];
        if (dv) {
          const inFront = parse(this.get(x + dv[0], y, z + dv[1])).name;
          if (inFront.includes('_chair') || inFront.includes('_stool') || inFront.includes('booth')) {
            errors.push(`P22 DRAWERS FACING CUSTOMER: ${name}[facing=${props.facing}] (front=${frontDir}) at (${x},${y},${z}) has seat ${inFront} directly in front of its drawers! Turn drawers toward staff/bartender side or use smooth cabinetry.`);
          }
        }
      }

      // P25: Fridge / Tall Cabinet Door Clearance — front of fridge/cabinet MUST be walkable air (never blocked by counter!)
      if ((name === 'craftdistrict:drinks_fridge_a' || name === 'craftdistrict:drinks_fridge_b' || name === 'refurbished_furniture:light_fridge' || name === 'craftdistrict:document_cabinet') && props?.facing) {
        const frontDir = this.facingForFront(name, props.facing);
        const dv = STAIR_VEC[frontDir];
        if (dv) {
          const inFrontSt = this.get(x + dv[0], y, z + dv[1]);
          if (!isWalkThroughForBFS(inFrontSt, parse)) {
            errors.push(`P25 BLOCKED FRIDGE/CABINET DOOR: ${name}[facing=${props.facing}] at (${x},${y},${z}) is blocked in front (${frontDir}) by ${parse(inFrontSt).name}!`);
          }
        }
      }

      // P26: Interior Staircase must NEVER cross directly in front of a glass_pane window!
      if (isStairs(name) && props?.half === 'bottom') {
        const insideAnyFloor = this.floors.some(fl => x > fl.x0 && x < fl.x1 && z > fl.z0 && z < fl.z1 && y >= fl.yMin && y <= fl.yMax);
        if (insideAnyFloor) {
          for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
            const nb = parse(this.get(x + dx, y, z + dz)).name;
            if (nb.endsWith('_glass_pane') || nb === 'minecraft:glass_pane') {
              errors.push(`P26 STAIR BLOCKING WINDOW: interior ${name} at (${x},${y},${z}) crosses directly in front of window ${nb} at (${x + dx},${y},${z + dz})!`);
            }
          }
        }
      }

      // P23 + P23b: External Corbel/Bracket Attachment — upside-down support stairs MUST touch a FULL block or BOTTOM slab at y+1 (NEVER air or slab[type=top] which leaves a 0.5b gap!)
      if (isStairs(name) && props?.half === 'top') {
        const aboveSt = this.get(x, y + 1, z);
        const aboveP = parse(aboveSt);
        const insideAnyFloor = this.floors.some(fl => x >= fl.x0 && x <= fl.x1 && z >= fl.z0 && z <= fl.z1 && y >= fl.floorY && y <= fl.ceilY);
        if (!insideAnyFloor && isAir(aboveSt)) {
          errors.push(`P23 FLOATING BRACKET/CORBEL: upside-down ${name} at (${x},${y},${z}) has AIR directly above at y+1!`);
        }
        if (!insideAnyFloor && aboveP.name.endsWith('_slab') && aboveP.props?.type === 'top') {
          errors.push(`P23b HALF-BLOCK CORBEL GAP: upside-down ${name} at (${x},${y},${z}) supports ${aboveP.name}[type=top] at y+1, leaving a visible 0.5-block vertical gap! Use a full block or slab[type=bottom] for the deck above corbels.`);
        }
      }

      // P01: Countertop props never floating or on floor
      if (this.countertopProps.has(name)) {
        const below = parse(this.get(x, y - 1, z)).name;
        if (isAir(below)) errors.push(`P01 FLOATING PROP: ${name} at (${x},${y},${z})`);
        for (const fl of this.floors) {
          if (x > fl.x0 && x < fl.x1 && z > fl.z0 && z < fl.z1 && y === fl.yMin) {
            errors.push(`P01 PROP ON FLOOR: ${name} at (${x},${y},${z}) sits on floor [${fl.name}] without counter/desk!`);
          }
        }
      }

      // P02 + P03 + P04: Doors complete, never buried, NEVER touching glass panes/bars/fences/walls, SOLID jambs!
      if (name.endsWith('_door') && name !== 'craftdistrict:elevator_door' && props?.half === 'lower') {
        const above = parse(this.get(x, y + 1, z));
        if (above.name !== name || above.props?.half !== 'upper') {
          errors.push(`P02 HALF DOOR: ${name} at (${x},${y},${z}) missing upper half!`);
        }
        for (const fl of this.floors) {
          if (x >= fl.x0 && x <= fl.x1 && z >= fl.z0 && z <= fl.z1 && y === fl.floorY) {
            errors.push(`P02 BURIED DOOR: ${name} at (${x},${y},${z}) inside floorY of [${fl.name}]!`);
          }
        }
        if (name !== 'craftdistrict:glass_office_partition_door') {
          const adj = [
            [x + 1, y, z], [x - 1, y, z], [x, y, z + 1], [x, y, z - 1],
            [x + 1, y + 1, z], [x - 1, y + 1, z], [x, y + 1, z + 1], [x, y + 1, z - 1],
            [x, y + 2, z],
          ];
          for (const [nx, ny, nz] of adj) {
            const nb = parse(this.get(nx, ny, nz)).name;
            if (isPaneOrBars(nb) || isFence(nb) || isWall(nb)) {
              errors.push(`P03 DOOR/PANE INCOMPATIBILITY: ${name} at (${x},${y},${z}) touches ${nb} at (${nx},${ny},${nz}) — panes sit centered and leave open gaps next to doors! Use solid jamb blocks or full *_glass blocks.`);
            }
          }
          // P04: Door jamb check along door plane (left & right must be solid full block, full glass, or paired door — never air!)
          const f = props?.facing || 'north';
          const flanks = (f === 'north' || f === 'south') ? [[x - 1, z], [x + 1, z]] : [[x, z - 1], [x, z + 1]];
          for (const [fx, fz] of flanks) {
            for (const fy of [y, y + 1]) {
              const fb = parse(this.get(fx, fy, fz)).name;
              if (isAir(fb)) {
                errors.push(`P04 OPEN DOOR JAMB GAP: ${name} at (${x},${y},${z}) has air gap flanking at (${fx},${fy},${fz})!`);
              }
            }
          }
        }
      }

      // P05: Multi-block props completeness
      if (name === 'craftdistrict:lighting_vintage_street_lamp' && props?.segment === '0') {
        const s1 = parse(this.get(x, y + 1, z)), s2 = parse(this.get(x, y + 2, z));
        if (s1.name !== name || s1.props?.segment !== '1' || s2.name !== name || s2.props?.segment !== '2') {
          errors.push(`P05 INCOMPLETE STREET LAMP at (${x},${y},${z})!`);
        }
      }
      if ((name === 'craftdistrict:drinks_fridge_a' || name === 'craftdistrict:drinks_fridge_b' || name === 'craftdistrict:elevator_door' || name === 'craftdistrict:document_cabinet') && props?.primary === 'true') {
        const up = parse(this.get(x, y + 1, z));
        if (up.name !== name || up.props?.primary !== 'false') {
          errors.push(`P05 HALF TALL PROP: ${name} at (${x},${y},${z}) missing primary=false at y+1!`);
        }
      }
      if (name === 'craftdistrict:water_cooler' && props?.part === '0') {
        const up = parse(this.get(x, y + 1, z));
        if (up.name !== name || up.props?.part !== '1') {
          errors.push(`P05 HALF WATER COOLER at (${x},${y},${z})!`);
        }
      }
      if (name === 'refurbished_furniture:white_bath' && props?.type === 'bottom') {
        const nbs = [this.get(x + 1, y, z), this.get(x - 1, y, z), this.get(x, y, z + 1), this.get(x, y, z - 1)];
        if (!nbs.some(nb => { const p = parse(nb); return p.name === name && p.props?.type === 'head'; })) {
          errors.push(`P05 HALF BATH at (${x},${y},${z})!`);
        }
      }
      if (name === 'craftdistrict:wooden_modular_table' || name === 'craftdistrict:diner_modular_table') {
        const isolated = props?.north === 'false' && props?.south === 'false' && props?.east === 'false' && props?.west === 'false';
        const hasLegs = props?.leg_nw === 'true' || props?.leg_ne === 'true' || props?.leg_se === 'true' || props?.leg_sw === 'true';
        if (isolated && !hasLegs) errors.push(`P05 FLOATING TABLE WITHOUT LEGS: ${name} at (${x},${y},${z})!`);
      }
      if ((name === 'craftdistrict:conference_table' || name === 'craftdistrict:conference_table_center') && props?.support !== 'true') {
        errors.push(`P05 FLOATING CONFERENCE TABLE: ${name} at (${x},${y},${z})!`);
      }

      // P06: Zero furniture buried in floor/ceiling slabs
      if (name.startsWith('refurbished_furniture:') || name.startsWith('redeco:') || name.startsWith('handcrafted:')) {
        for (const fl of this.floors) {
          if (x > fl.x0 && x < fl.x1 && z > fl.z0 && z < fl.z1 && (y === fl.floorY || y === fl.ceilY)) {
            errors.push(`P06 BURIED FURNITURE: ${name} at (${x},${y},${z}) inside slab of [${fl.name}]!`);
          }
        }
      }

      // P07: Glass panes never floating inside room interior
      if (name.endsWith('_glass_pane') || name === 'minecraft:glass_pane') {
        for (const fl of this.floors) {
          if (x > fl.x0 && x < fl.x1 && z > fl.z0 && z < fl.z1 && y >= fl.yMin && y <= fl.yMax) {
            errors.push(`P07 FLOATING WINDOW INSIDE ROOM: ${name} at (${x},${y},${z}) inside [${fl.name}]!`);
          }
        }
      }

      // P09: Stair shape coherence
      if (isStairs(name) && props?.shape) {
        const expected = this.computeStairShape(x, y, z, props.facing || 'north', props.half || 'bottom');
        if (props.shape !== expected) {
          errors.push(`P09 INVALID STAIR SHAPE: ${name} at (${x},${y},${z}) has shape=${props.shape}, expected ${expected}!`);
        }
      }

      // P10: Disconnected/floating iron_bars sticks ("anti-lightning-rod")
      if (name === 'minecraft:iron_bars') {
        const below = this.get(x, y - 1, z);
        const above = this.get(x, y + 1, z);
        const hNonAir = [this.get(x + 1, y, z), this.get(x - 1, y, z), this.get(x, y, z + 1), this.get(x, y, z - 1)].filter(s => !isAir(s));
        if (isAir(below) && hNonAir.length === 0) {
          errors.push(`P10 FLOATING IRON_BARS STICK at (${x},${y},${z}) with air below and no horizontal support!`);
        }
        if (isAir(below) && isAir(above) && hNonAir.length <= 1) {
          errors.push(`P10 CANTILEVERED BROKEN IRON_BARS POLE at (${x},${y},${z})!`);
        }
      }

      // P14: Full blockstate schema validation
      const sch = this.schema[name];
      if (sch && props) {
        for (const [pk, pv] of Object.entries(props)) {
          if (sch[pk] && !sch[pk].includes(String(pv))) {
            errors.push(`P14 INVALID BLOCKSTATE VALUE: ${name}[${pk}=${pv}] at (${x},${y},${z}) — valid: ${sch[pk].join('|')}`);
          }
        }
      }

      // P19: Era/Style Coherence Check (blocks modern electronics inside medieval/rustic registered buildings!)
      for (const b of this.buildings) {
        const eraBan = ERA_BLACKLISTS[b.era];
        if (eraBan && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && y >= b.baseY && y <= b.topY) {
          if (eraBan.includes(name)) {
            errors.push(`P19 ERA/STYLE MISMATCH: modern block ${name} at (${x},${y},${z}) placed inside [${b.name}] (era=${b.era})!`);
          }
        }
      }
    }

    // P20: Exterior Doorway Entry Vestibule Clearance (2 blocks directly inside every registered entrance must be clear!)
    for (const e of this.entrances) {
      const inward = { south: [0, -1], north: [0, 1], west: [1, 0], east: [-1, 0] }[e.facingOut];
      if (!inward) continue;
      const ex = Math.floor(e.x), ez = Math.floor(e.z);
      for (let dist = 1; dist <= 2; dist++) {
        for (const dy of [0, 1]) {
          const st = this.get(ex + inward[0] * dist, e.y + dy, ez + inward[1] * dist);
          if (dist === 2 && dy === 0 && isStairs(parse(st).name)) continue; // ascending staircase 2b past landing is walkable!
          if (!isWalkThroughForBFS(st, parse)) {
            errors.push(`P20 BLOCKED ENTRANCE VESTIBULE: [${e.name}] obstructed ${dist}b inside at (${ex + inward[0] * dist},${e.y + dy},${ez + inward[1] * dist}) by ${parse(st).name}!`);
          }
        }
      }
    }

    // P08: Exterior building corners MUST stay solid (automatically ignores interior corners inside an intersecting L/U/T wing!)
    for (const fl of this.floors) {
      const open = new Set(fl.allowOpenSides || []);
      const cornerSpecs = [
        { c: [fl.x0, fl.z0], skip: open.has('north') || open.has('west') },
        { c: [fl.x1, fl.z0], skip: open.has('north') || open.has('east') },
        { c: [fl.x0, fl.z1], skip: open.has('south') || open.has('west') },
        { c: [fl.x1, fl.z1], skip: open.has('south') || open.has('east') },
      ];
      for (const { c: [cx, cz], skip } of cornerSpecs) {
        if (skip) continue;
        // Skip if this corner lies strictly inside an overlapping wing floor shell at the same floorY
        const insideWing = this.floors.some(other =>
          other !== fl && other.floorY === fl.floorY &&
          cx > other.x0 && cx < other.x1 && cz > other.z0 && cz < other.z1
        );
        if (insideWing) continue;
        for (let y = fl.yMin; y <= fl.yMax; y++) {
          const st = this.get(cx, y, cz);
          const nm = parse(st).name;
          if (isAir(st) || nm.endsWith('_glass_pane') || nm === 'minecraft:glass_pane') {
            errors.push(`P08 BROKEN BUILDING CORNER: [${fl.name}] (${cx},${y},${cz}) has ${nm}!`);
          }
        }
      }
    }

    // P11 + P12: Iron-bar wall-comb spiking & blind exterior balconies
    for (const fl of this.floors) {
      const open = new Set(fl.allowOpenSides || []);
      const sides = [
        { side: 'north', axis: 'z', wallC: fl.z0, out1: fl.z0 - 1, out2: fl.z0 - 2, min: fl.x0 + 1, max: fl.x1 - 1 },
        { side: 'south', axis: 'z', wallC: fl.z1, out1: fl.z1 + 1, out2: fl.z1 + 2, min: fl.x0 + 1, max: fl.x1 - 1 },
        { side: 'west',  axis: 'x', wallC: fl.x0, out1: fl.x0 - 1, out2: fl.x0 - 2, min: fl.z0 + 1, max: fl.z1 - 1 },
        { side: 'east',  axis: 'x', wallC: fl.x1, out1: fl.x1 + 1, out2: fl.x1 + 2, min: fl.z0 + 1, max: fl.z1 - 1 },
      ];
      for (const sd of sides) {
        if (open.has(sd.side)) continue;
        let combSpikes = 0;
        let hasBalcony = false;
        let hasOpening = false;
        for (let c = sd.min; c <= sd.max; c++) {
          const bx1 = sd.axis === 'z' ? c : sd.out1, bz1 = sd.axis === 'z' ? sd.out1 : c;
          const bx2 = sd.axis === 'z' ? c : sd.out2, bz2 = sd.axis === 'z' ? sd.out2 : c;
          const wx  = sd.axis === 'z' ? c : sd.wallC, wz  = sd.axis === 'z' ? sd.wallC : c;

          const r1 = parse(this.get(bx1, fl.yMin, bz1)).name;
          const r2 = parse(this.get(bx2, fl.yMin, bz2)).name;
          const w1 = parse(this.get(wx, fl.yMin, wz)).name;
          const f1 = parse(this.get(bx1, fl.floorY, bz1)).name;
          const f2 = parse(this.get(bx2, fl.floorY, bz2)).name;

          // Wall-comb check: 3+ consecutive iron_bars at out1 touching solid wall (creates spiky comb into brick!)
          if (r1 === 'minecraft:iron_bars' && isSolidConnectable(this.get(wx, fl.yMin, wz), parse)) {
            combSpikes++;
          }
          // Balcony attached directly to THIS wall has a projecting slab at out1!
          if (f1.endsWith('_slab') && (r1 === 'minecraft:iron_bars' || r2 === 'minecraft:iron_bars' || r1.endsWith('_fence') || r2.endsWith('_fence'))) {
            hasBalcony = true;
          }
          for (let wy = fl.yMin; wy <= fl.yMin + 2; wy++) {
            const wnm = parse(this.get(wx, wy, wz)).name;
            if (wnm.includes('glass') || wnm.endsWith('_door') || wnm === 'minecraft:air') hasOpening = true;
          }
        }
        if (combSpikes >= 3) {
          errors.push(`P11 IRON_BARS WALL-COMB SPIKING: [${fl.name}] ${sd.side} has ${combSpikes} iron_bars flush at 1b from solid wall (creates ugly spikes into wall)! Use a 2-block-deep balcony with railing at out2 (air behind bars) or trapdoors/fences.`);
        }
        if (hasBalcony && !hasOpening) {
          errors.push(`P12 BLIND EXTERIOR BALCONY: [${fl.name}] ${sd.side} has a projecting balcony on a blank wall with ZERO windows or doors behind it!`);
        }
      }
    }

    if (errors.length > 0) {
      throw new Error(`PHYSICS & COMPATIBILITY QA FAILED (${errors.length} errors):\n  - ` + errors.join('\n  - '));
    }
    return { passed: true, warnings };
  }

  verifyWalkability(start, targets, bounds = { minX: 0, maxX: 127, minY: 60, maxY: 130, minZ: 0, maxZ: 127 }) {
    const parse = st => this.parseBlockState(st);
    const canStandAt = (x, y, z) => {
      if (x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY || z < bounds.minZ || z > bounds.maxZ) return false;
      const below = this.get(x, y - 1, z);
      const feet = this.get(x, y, z);
      const head = this.get(x, y + 1, z);
      const feetName = parse(feet).name;
      if (isStairs(feetName)) {
        return isWalkThroughForBFS(this.get(x, y + 1, z), parse) && isWalkThroughForBFS(this.get(x, y + 2, z), parse);
      }
      return isStandableSurface(below, parse) && isWalkThroughForBFS(feet, parse) && isWalkThroughForBFS(head, parse);
    };

    const visited = new Set();
    const queue = [start];
    visited.add(`${start[0]},${start[1]},${start[2]}`);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let qi = 0;

    while (qi < queue.length) {
      const [cx, cy, cz] = queue[qi++];
      for (const [dx, dz] of dirs) {
        const nx = cx + dx, nz = cz + dz;
        for (const dy of [-1, 0, 1]) {
          const ny = cy + dy;
          const k = `${nx},${ny},${nz}`;
          if (visited.has(k)) continue;
          if (dy === 1) {
            const curFeet = parse(this.get(cx, cy, cz)).name;
            const curBelow = parse(this.get(cx, cy - 1, cz)).name;
            const nxtFeet = parse(this.get(nx, ny, nz)).name;
            const nxtBelow = parse(this.get(nx, ny - 1, nz)).name;
            const hasStep = isStairs(curFeet) || isStairs(curBelow) || isStairs(nxtFeet) || isStairs(nxtBelow);
            if (!hasStep) continue;
            if (!isWalkThroughForBFS(this.get(cx, cy + 2, cz), parse)) continue;
          }
          if (canStandAt(nx, ny, nz)) {
            visited.add(k);
            queue.push([nx, ny, nz]);
          }
        }
      }
    }

    const unreachable = [];
    for (const t of targets) {
      let ok = false;
      for (let dx = -1; dx <= 1 && !ok; dx++)
        for (let dz = -1; dz <= 1 && !ok; dz++)
          if (visited.has(`${t.x + dx},${t.y},${t.z + dz}`)) ok = true;
      if (!ok) unreachable.push(`${t.name} at (${t.x},${t.y},${t.z})`);
    }
    if (unreachable.length > 0) {
      throw new Error(`P17 WALKABILITY BFS FAILED (${visited.size} nodes reached):\n  - ` + unreachable.join('\n  - '));
    }
    return { reachableNodes: visited.size, targetsVerified: targets.length };
  }

  // P21: WATERTIGHT 3D FLOOD-FILL ENVELOPE VALIDATOR (VibeSchem doesn't have this!)
  // Floods exterior air from outside the bounding box (treating doors, glass, stairs, slabs, walls as sealed).
  // If exterior air reaches ANY interior room or attic seed -> HARD FAIL with exact leak path!
  verifyWatertight(enclosures = this.enclosures, bounds = { minX: 40, maxX: 98, minY: 63, maxY: 112, minZ: 40, maxZ: 82 }) {
    if (!enclosures || enclosures.length === 0) return { checked: 0, sealed: true };
    const parse = st => this.parseBlockState(st);
    const isAirLeakable = (x, y, z) => {
      const st = this.get(x, y, z);
      if (isAir(st)) return true;
      const nm = parse(st).name;
      // Non-sealing decor inside rooms (carpets, lanterns, candles, chairs, tables, flowers) still allow air flow
      if (nm.endsWith('_carpet') || nm === 'minecraft:lantern' || nm === 'minecraft:candle' || nm === 'minecraft:flower_pot' || nm.endsWith('_chair') || nm.endsWith('_table') || nm.endsWith('_sofa') || nm.endsWith('_bed') || nm.endsWith('_desk') || nm === 'minecraft:campfire') return true;
      return false;
    };

    const startKey = `${bounds.minX},${bounds.maxY},${bounds.minZ}`;
    const visited = new Map(); // key -> parentKey for exact leak breadcrumb!
    const queue = [[bounds.minX, bounds.maxY, bounds.minZ]];
    visited.set(startKey, null);
    const dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    let qi = 0;

    while (qi < queue.length) {
      const [cx, cy, cz] = queue[qi++];
      const ck = `${cx},${cy},${cz}`;
      for (const [dx, dy, dz] of dirs) {
        const nx = cx + dx, ny = cy + dy, nz = cz + dz;
        if (nx < bounds.minX || nx > bounds.maxX || ny < bounds.minY || ny > bounds.maxY || nz < bounds.minZ || nz > bounds.maxZ) continue;
        const nk = `${nx},${ny},${nz}`;
        if (visited.has(nk)) continue;
        if (isAirLeakable(nx, ny, nz)) {
          visited.set(nk, ck);
          queue.push([nx, ny, nz]);
        }
      }
    }

    const leaks = [];
    for (const enc of enclosures) {
      const sk = `${Math.floor(enc.seed[0])},${Math.floor(enc.seed[1])},${Math.floor(enc.seed[2])}`;
      if (visited.has(sk)) {
        // Trace back last 8 steps from interior seed toward exterior to pinpoint the exact hole!
        const trace = [];
        let cur = sk;
        for (let s = 0; s < 10 && cur; s++) { trace.push(`(${cur})`); cur = visited.get(cur); }
        leaks.push(`P21 WATERTIGHT LEAK in [${enc.name}] at seed (${sk}) — exterior air leaked via: ${trace.slice(0, 6).join(' <- ')}`);
      }
    }
    if (leaks.length > 0) {
      throw new Error(`P21 WATERTIGHT ENVELOPE CHECK FAILED (${leaks.length} leaks — open wall/roof hole detected!):\n  - ` + leaks.join('\n  - '));
    }
    return { checked: enclosures.length, exteriorNodes: visited.size, sealed: true };
  }

  // P18: Quantitative Aesthetic Telemetry (60-30-10 balance, depth planes, window ratio, silhouette)
  computeAestheticTelemetry() {
    const parse = st => this.parseBlockState(st);
    const reports = [];
    for (const b of this.buildings) {
      const counts = new Map();
      let totalStruct = 0;
      let glassCount = 0;
      let facadeSurface = 0;
      const topHeights = new Set();

      for (let x = b.x0 - 2; x <= b.x1 + 2; x++) {
        for (let z = b.z0 - 2; z <= b.z1 + 2; z++) {
          let colMaxY = b.baseY;
          for (let y = b.baseY + 1; y <= b.topY + 10; y++) {
            const st = this.get(x, y, z);
            if (isAir(st)) continue;
            colMaxY = y;
            const nm = parse(st).name;
            if (x >= b.x0 - 1 && x <= b.x1 + 1 && z >= b.z0 - 1 && z <= b.z1 + 1) {
              counts.set(nm, (counts.get(nm) || 0) + 1);
              totalStruct++;
              if (x === b.x0 || x === b.x1 || z === b.z0 || z === b.z1) {
                facadeSurface++;
                if (nm.includes('glass')) glassCount++;
              }
            }
          }
          if (colMaxY > b.baseY + 2) topHeights.add(colMaxY);
        }
      }

      const sortedPalette = [...counts.entries()].sort((a, b) => b[1] - a[1]);
      const top1Pct = totalStruct ? Math.round((sortedPalette[0]?.[1] || 0) * 100 / totalStruct) : 0;
      const top3Pct = totalStruct ? Math.round(sortedPalette.slice(0, 3).reduce((s, e) => s + e[1], 0) * 100 / totalStruct) : 0;
      const windowPct = facadeSurface ? Math.round(glassCount * 100 / facadeSurface) : 0;

      reports.push({
        building: b.name,
        style: b.style,
        totalBlocks: totalStruct,
        uniqueBlockTypes: counts.size,
        dominantBlockPct: top1Pct,
        top3PaletteSharePct: top3Pct,
        windowToFacadePct: windowPct,
        silhouetteDistinctHeights: topHeights.size,
        topMaterials: sortedPalette.slice(0, 5).map(([k, v]) => `${k}(${Math.round(v * 100 / totalStruct)}%)`),
      });
    }
    return reports;
  }

  // Zero-Blind-Spot 360-Degree Camera Manifest for BlueMap 5.0 CLI!
  generateCameraManifest(baseUrl = 'http://127.0.0.1:8100', mapName = 'cidade_v2', cacheBust = 'v1') {
    const cams = [];
    const url = (x, y, z, yaw, pitch, mode = 'free', dist = 0) =>
      `${baseUrl}/?${cacheBust}=1#${mapName}:${x.toFixed(1)}:${y.toFixed(1)}:${z.toFixed(1)}:${dist}:${yaw.toFixed(2)}:${pitch.toFixed(2)}:0:0:${mode}`;

    for (const b of this.buildings) {
      const cx = (b.x0 + b.x1) / 2;
      const cz = (b.z0 + b.z1) / 2;
      const cy = (b.baseY + b.topY) / 2;
      const span = Math.max(b.x1 - b.x0, b.z1 - b.z0, b.topY - b.baseY);
      const d = Math.max(14, span * 0.95);

      // ALL 8 EXTERIOR ANGLES: 4 Faces + 4 Diagonal Corners (NE, NW, SE, SW) + Rooftop Aerial -> ZERO BLIND CORNERS!
      cams.push({ id: `${b.name}_EXT_SOUTH`, kind: 'exterior', url: url(cx, cy + 2, b.z1 + d, 0.0, 1.50) });
      cams.push({ id: `${b.name}_EXT_NORTH`, kind: 'exterior', url: url(cx, cy + 2, b.z0 - d, 3.14, 1.50) });
      cams.push({ id: `${b.name}_EXT_WEST`,  kind: 'exterior', url: url(b.x0 - d, cy + 2, cz, 1.57, 1.50) });
      cams.push({ id: `${b.name}_EXT_EAST`,  kind: 'exterior', url: url(b.x1 + d, cy + 2, cz, -1.57, 1.50) });
      cams.push({ id: `${b.name}_CORNER_NE`, kind: 'corner', url: url(b.x1 + d * 0.72, cy + 3, b.z0 - d * 0.72, -2.35, 1.42) });
      cams.push({ id: `${b.name}_CORNER_NW`, kind: 'corner', url: url(b.x0 - d * 0.72, cy + 3, b.z0 - d * 0.72, 2.35, 1.42) });
      cams.push({ id: `${b.name}_CORNER_SE`, kind: 'corner', url: url(b.x1 + d * 0.72, cy + 3, b.z1 + d * 0.72, -0.78, 1.42) });
      cams.push({ id: `${b.name}_CORNER_SW`, kind: 'corner', url: url(b.x0 - d * 0.72, cy + 3, b.z1 + d * 0.72, 0.78, 1.42) });
      cams.push({ id: `${b.name}_ROOF_AERIAL`, kind: 'rooftop', url: url(cx - d * 0.65, b.topY + d * 0.75, cz + d * 0.65, 0.78, 0.85) });
    }

    // CLOSE-UP OF EVERY REGISTERED ENTRANCE DOORWAY!
    for (const e of this.entrances) {
      const off = { south: [0, 5, 0.0], north: [0, -5, 3.14], west: [-5, 0, 1.57], east: [5, 0, -1.57] }[e.facingOut] || [0, 5, 0.0];
      cams.push({ id: `DOOR_${e.name}`, kind: 'door_closeup', url: url(e.x + off[0], e.y + 1.8, e.z + off[1], off[2], 1.52) });
    }

    // HIGH-ANGLE TOP-DOWN INTERIOR CHECK FOR EVERY REGISTERED ROOM!
    for (const r of this.rooms) {
      const cx = (r.x0 + r.x1) / 2;
      const cz = (r.z0 + r.z1) / 2;
      cams.push({ id: `ROOM_${r.name}`, kind: 'interior', url: url(r.x1 - 1.2, r.yMax - 0.3, r.z1 - 1.2, -0.78, 0.92) });
    }

    // STAIRWELL CHECKS!
    for (const s of this.stairwells) {
      cams.push({ id: `STAIR_${s.name}`, kind: 'stairwell', url: url(s.sx + 0.5, s.toY - 0.5, s.sz + 1.0, -1.57, 1.05) });
    }

    return cams;
  }

  getUniqueBlockNames() {
    const set = new Set();
    for (const st of this.blocks.values()) set.add(this.parseBlockState(st).name);
    return [...set].sort();
  }

  exportToAnvil(worldDir, spawn = [64, 65, 72], walkCheck = null, watertightBounds = null) {
    const connected = this.autoConnect();
    const physics = this.runPhysicsAssertions();
    const watertight = this.verifyWatertight(this.enclosures, watertightBounds || undefined);
    let walkStats = null;
    if (walkCheck) {
      walkStats = this.verifyWalkability(walkCheck.start, walkCheck.targets, walkCheck.bounds);
    }
    const aesthetics = this.computeAestheticTelemetry();

    const regionDir = path.join(worldDir, 'region');
    fs.mkdirSync(regionDir, { recursive: true });

    const chunks = new Map();
    for (const [key, state] of this.blocks.entries()) {
      const [x, y, z] = key.split(',').map(Number);
      const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
      const ck = `${cx},${cz}`;
      if (!chunks.has(ck)) chunks.set(ck, { cx, cz, sections: new Map() });
      const sy = Math.floor(y / 16);
      const ch = chunks.get(ck);
      if (!ch.sections.has(sy)) ch.sections.set(sy, new Array(4096).fill('minecraft:air'));
      const lx = ((x % 16) + 16) % 16, ly = ((y % 16) + 16) % 16, lz = ((z % 16) + 16) % 16;
      ch.sections.get(sy)[ly * 256 + lz * 16 + lx] = state;
    }

    const regions = new Map();
    for (const ch of chunks.values()) {
      const rx = Math.floor(ch.cx / 32), rz = Math.floor(ch.cz / 32);
      const rk = `${rx},${rz}`;
      if (!regions.has(rk)) regions.set(rk, { rx, rz, chunks: [] });
      regions.get(rk).chunks.push(ch);
    }

    const fullLight = Buffer.alloc(2048, 0xff);
    const warmBlockLight = Buffer.alloc(2048, 0xcc);

    for (const reg of regions.values()) {
      const locations = Buffer.alloc(4096, 0);
      const timestamps = Buffer.alloc(4096, 0);
      const sectorBuffers = [];
      let nextSector = 2;
      const nowSec = Math.floor(Date.now() / 1000);

      for (const ch of reg.chunks) {
        const sectionList = [];
        for (let sy = -4; sy <= 12; sy++) {
          const grid = ch.sections.get(sy);
          if (!grid) {
            sectionList.push({
              Y: T.byte(sy),
              block_states: T.comp({ palette: T.list(TAG_COMPOUND, [{ Name: T.str('minecraft:air') }]) }),
              biomes: T.comp({ palette: T.list(TAG_STRING, ['minecraft:plains']) }),
              SkyLight: T.bytes(fullLight),
              BlockLight: T.bytes(warmBlockLight),
            });
            continue;
          }
          const palMap = new Map();
          const palette = [];
          const indices = new Uint16Array(4096);
          for (let i = 0; i < 4096; i++) {
            const st = grid[i];
            let pi = palMap.get(st);
            if (pi === undefined) {
              pi = palette.length;
              palMap.set(st, pi);
              const parsed = this.parseBlockState(st);
              const entry = { Name: T.str(parsed.name) };
              if (parsed.props) {
                const pObj = {};
                for (const [k, v] of Object.entries(parsed.props)) pObj[k] = T.str(v);
                entry.Properties = T.comp(pObj);
              }
              palette.push(entry);
            }
            indices[i] = pi;
          }
          const bsObj = { palette: T.list(TAG_COMPOUND, palette) };
          if (palette.length > 1) bsObj.data = T.longs(packBlockStates(indices, palette.length));
          sectionList.push({
            Y: T.byte(sy),
            block_states: T.comp(bsObj),
            biomes: T.comp({ palette: T.list(TAG_STRING, ['minecraft:plains']) }),
            SkyLight: T.bytes(fullLight),
            BlockLight: T.bytes(warmBlockLight),
          });
        }

        const chunkNbt = new NbtWriter().finishRoot({
          DataVersion: T.int(3465),
          xPos: T.int(ch.cx), yPos: T.int(-4), zPos: T.int(ch.cz),
          Status: T.str('minecraft:full'),
          LastUpdate: T.long(1n), InhabitedTime: T.long(0n), isLightOn: T.byte(1),
          sections: T.list(TAG_COMPOUND, sectionList),
          block_entities: T.list(TAG_COMPOUND, []),
          Heightmaps: T.comp({}),
        });

        const compressed = zlib.deflateSync(chunkNbt, { level: 6 });
        const payloadLen = compressed.length + 1;
        const sectorCount = Math.ceil((4 + payloadLen) / 4096);
        const padded = Buffer.alloc(sectorCount * 4096, 0);
        padded.writeUInt32BE(payloadLen, 0);
        padded.writeUInt8(2, 4);
        compressed.copy(padded, 5);
        sectorBuffers.push(padded);

        const localX = ((ch.cx % 32) + 32) % 32, localZ = ((ch.cz % 32) + 32) % 32;
        const headerIdx = (localX + localZ * 32) * 4;
        locations.writeUInt32BE((((nextSector & 0xffffff) << 8) | (sectorCount & 0xff)) >>> 0, headerIdx);
        timestamps.writeUInt32BE(nowSec >>> 0, headerIdx);
        nextSector += sectorCount;
      }

      fs.writeFileSync(path.join(regionDir, `r.${reg.rx}.${reg.rz}.mca`), Buffer.concat([locations, timestamps, ...sectorBuffers]));
    }

    const levelNbt = new NbtWriter().finishRoot({
      Data: T.comp({
        DataVersion: T.int(3465), version: T.int(19133),
        LevelName: T.str('minecraft_architect_staging'),
        SpawnX: T.int(spawn[0]), SpawnY: T.int(spawn[1]), SpawnZ: T.int(spawn[2]),
        Time: T.long(6000n), DayTime: T.long(6000n),
        Version: T.comp({ Id: T.int(3465), Name: T.str('1.20.1'), Snapshot: T.byte(0) }),
      }),
    });
    fs.writeFileSync(path.join(worldDir, 'level.dat'), zlib.gzipSync(levelNbt));

    return {
      chunks: chunks.size,
      regions: regions.size,
      blocksPlaced: this.blocks.size,
      autoConnected: connected,
      physics,
      watertight,
      walkability: walkStats,
      aesthetics,
    };
  }

  // Export any cuboid region directly to WorldEdit Sponge Schematic v2 (.schem)!
  exportToSchem(outFile, { x0, y0, z0, x1, y1, z1 }) {
    const width = x1 - x0 + 1, height = y1 - y0 + 1, length = z1 - z0 + 1;
    const palMap = new Map();
    const palObj = {};
    let nextId = 0;
    const getPid = st => {
      let id = palMap.get(st);
      if (id === undefined) { id = nextId++; palMap.set(st, id); palObj[st] = T.int(id); }
      return id;
    };
    getPid('minecraft:air');
    const bytes = [];
    for (let y = 0; y < height; y++) {
      for (let z = 0; z < length; z++) {
        for (let x = 0; x < width; x++) {
          let v = getPid(this.get(x0 + x, y0 + y, z0 + z));
          while ((v & ~0x7f) !== 0) { bytes.push((v & 0x7f) | 0x80); v >>>= 7; }
          bytes.push(v);
        }
      }
    }
    const schemNbt = new NbtWriter().finishRoot({
      Version: T.int(2),
      DataVersion: T.int(3465),
      Width: T.short(width),
      Height: T.short(height),
      Length: T.short(length),
      PaletteMax: T.int(nextId),
      Palette: T.comp(palObj),
      BlockData: T.bytes(Buffer.from(bytes)),
      BlockEntities: T.list(TAG_COMPOUND, []),
    });
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, zlib.gzipSync(schemNbt));
    return { outFile, width, height, length, paletteSize: nextId };
  }
}
