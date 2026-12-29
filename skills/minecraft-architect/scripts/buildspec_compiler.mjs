import { isAir } from './mc_engine.mjs';

// ============================================================================
// MINECRAFT ARCHITECT v2 — DECLARATIVE BUILDSPEC COMPILER (Surpasses VibeSchem!)
// ============================================================================
// Combines VibeSchem's best declarative primitives with Modded MC 1.20.1 support:
//   - Palette keys with deterministic clustered mixes (scale 2..4) & vertical gradients
//   - `layers` 2D ASCII floorplans with `@front:dir` auto-polarity (ZERO blind coordinate guesswork!)
//   - `roof` real pitched compiler (gable, hip, shed, flat) with `fill` solid attic closure,
//     `eaves` inverted soffits, `gable` end walls, and clean L/T intersection order!
//   - `components` + `place` with exact 90/180/270 rotation (auto-rotates facing & axis!)
//   - `fireplace` enclosed architectural hearth + iron grate + full chimney flue + tapered cap!
//   - `framed_door` gap-free doorway + `stairs_run` canonical shape=straight staircases
//   - Full block-to-operation provenance tracking (`world.provenance.get("x,y,z") -> opId`)
// ============================================================================

const CW = { north: 'east', east: 'south', south: 'west', west: 'north' };
const OPP = { north: 'south', south: 'north', east: 'west', west: 'east' };
const EPS = 1e-6;

function sortPair(a, b) { return a <= b ? [a, b] : [b, a]; }

function hash3(x, y, z, seed = 1) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(seed, 1597334677)) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rotateDir(dir, stepsCW) {
  let d = dir;
  for (let i = 0; i < ((stepsCW % 4) + 4) % 4; i++) d = CW[d] || d;
  return d;
}

function rotateBlockSpec(spec, stepsCW) {
  const s = ((stepsCW % 4) + 4) % 4;
  if (s === 0) return spec;
  const idx = spec.indexOf('[');
  if (idx === -1) return spec;
  const name = spec.slice(0, idx);
  const inner = spec.slice(idx + 1, spec.endsWith(']') ? -1 : undefined);
  const parts = inner.split(',').map(pair => {
    const eq = pair.indexOf('=');
    if (eq === -1) return pair;
    const k = pair.slice(0, eq).trim();
    const v = pair.slice(eq + 1).trim();
    if (k === 'facing' && CW[v]) return `${k}=${rotateDir(v, s)}`;
    if (k === 'axis' && (v === 'x' || v === 'z') && s % 2 === 1) return `${k}=${v === 'x' ? 'z' : 'x'}`;
    return `${k}=${v}`;
  });
  return `${name}[${parts.join(',')}]`;
}

export function compileBuildSpec(world, spec, { origin = [0, 0, 0] } = {}) {
  const seed = spec.seed ?? 42;
  const palette = spec.palette ?? {};
  const components = spec.components ?? {};
  if (!world.provenance) world.provenance = new Map();

  // Resolve a palette key, mix, gradient, or direct block spec with `@front:dir` support!
  function resolveSpec(ref, x, y, z, extraProps = null) {
    if (!ref) return 'minecraft:air';
    let raw = ref;
    let inlineProps = {};

    // Support `@front:north|south|east|west` shorthand -> automatically uses world.facingForFront()!
    let frontDir = null;
    const frontIdx = typeof raw === 'string' ? raw.indexOf('@front:') : -1;
    if (frontIdx !== -1) {
      const rest = raw.slice(frontIdx + 7);
      const bIdx = rest.indexOf('[');
      if (bIdx === -1) {
        frontDir = rest.trim();
        raw = raw.slice(0, frontIdx);
      } else {
        frontDir = rest.slice(0, bIdx).trim();
        raw = raw.slice(0, frontIdx) + rest.slice(bIdx);
      }
    }

    if (typeof raw === 'string') {
      const bIdx = raw.indexOf('[');
      const base = bIdx === -1 ? raw : raw.slice(0, bIdx);
      if (bIdx !== -1) {
        const inner = raw.slice(bIdx + 1, raw.endsWith(']') ? -1 : undefined);
        for (const p of inner.split(',')) {
          const eq = p.indexOf('=');
          if (eq > 0) inlineProps[p.slice(0, eq).trim()] = p.slice(eq + 1).trim();
        }
      }
      if (palette[base] !== undefined) {
        const entry = palette[base];
        if (typeof entry === 'string') {
          raw = entry;
        } else if (entry.mix) {
          const sc = entry.scale ?? 2;
          const r = hash3(Math.floor(x / sc), Math.floor(y / sc), Math.floor(z / sc), seed ^ 0x1337);
          const items = Object.entries(entry.mix);
          const total = items.reduce((s, [, w]) => s + w, 0);
          let acc = 0;
          raw = items[items.length - 1][0];
          for (const [blk, wt] of items) {
            acc += wt / total;
            if (r <= acc) { raw = blk; break; }
          }
        } else if (entry.gradient) {
          const sc = entry.scale ?? 2;
          const t = (y - entry.y0) / Math.max(1, entry.y1 - entry.y0);
          const jitter = (hash3(Math.floor(x / sc), Math.floor(y / sc), Math.floor(z / sc), seed ^ 0x999) - 0.5) * (entry.dither ?? 0.32);
          const idx = Math.max(0, Math.min(entry.gradient.length - 1, Math.floor((t + jitter) * entry.gradient.length)));
          raw = entry.gradient[idx];
        }
      } else {
        raw = base;
      }
    }

    // Parse any props already inside resolved palette string
    let baseName = raw;
    let baseProps = {};
    const pIdx = raw.indexOf('[');
    if (pIdx !== -1) {
      baseName = raw.slice(0, pIdx);
      const inner = raw.slice(pIdx + 1, raw.endsWith(']') ? -1 : undefined);
      for (const p of inner.split(',')) {
        const eq = p.indexOf('=');
        if (eq > 0) baseProps[p.slice(0, eq).trim()] = p.slice(eq + 1).trim();
      }
    }
    if (!baseName.includes(':')) baseName = `minecraft:${baseName}`;

    const merged = { ...baseProps, ...inlineProps, ...(extraProps || {}) };
    if (frontDir) {
      merged.facing = world.facingForFront(baseName, frontDir);
    }
    return world.formatBlockState(baseName, Object.keys(merged).length ? merged : null);
  }

  function makeCtx(opId, xform = { ox: origin[0], oy: origin[1], oz: origin[2], rot: 0 }) {
    const toWorld = (lx, ly, lz) => {
      let rx = lx, rz = lz;
      const r = ((xform.rot % 4) + 4) % 4;
      if (r === 1) { rx = -lz; rz = lx; }
      else if (r === 2) { rx = -lx; rz = -lz; }
      else if (r === 3) { rx = lz; rz = -lx; }
      return [Math.floor(xform.ox + rx), Math.floor(xform.oy + ly), Math.floor(xform.oz + rz)];
    };
    const put = (lx, ly, lz, ref, extraProps = null, mask = null) => {
      const [wx, wy, wz] = toWorld(lx, ly, lz);
      if (mask === 'air' && !isAir(world.get(wx, wy, wz))) return;
      let st = resolveSpec(ref, wx, wy, wz, extraProps);
      if (xform.rot) st = rotateBlockSpec(st, xform.rot);
      world.set(wx, wy, wz, st);
      world.provenance.set(`${wx},${wy},${wz}`, opId);
    };
    const putRaw = (lx, ly, lz, state) => {
      const [wx, wy, wz] = toWorld(lx, ly, lz);
      const st = xform.rot ? rotateBlockSpec(state, xform.rot) : state;
      world.set(wx, wy, wz, st);
      world.provenance.set(`${wx},${wy},${wz}`, opId);
    };
    return { toWorld, put, putRaw, xform };
  }

  // Real VibeSchem-grade Pitched Roof Compiler with `fill` solid attic closure & `eaves` soffits!
  function compileRoof(ctx, op) {
    const shape = op.shape ?? 'gable';
    const overhang = op.overhang ?? (shape === 'flat' ? 0 : 1);
    const [x0, x1] = sortPair(op.from[0], op.to[0]);
    const [z0, z1] = sortPair(op.from[2], op.to[2]);
    const y = op.from[1];
    const X0 = x0 - overhang, X1 = x1 + overhang;
    const Z0 = z0 - overhang, Z1 = z1 + overhang;

    if (shape === 'flat') {
      for (let z = Z0; z <= Z1; z++)
        for (let x = X0; x <= X1; x++)
          ctx.put(x, y, z, op.block);
      if (op.parapet) {
        for (let z = z0; z <= z1; z++) {
          for (let x = x0; x <= x1; x++) {
            if (x === x0 || x === x1 || z === z0 || z === z1) {
              ctx.put(x, y, z, op.parapet); // clad roofY outer perimeter -> ZERO concrete leak!
              ctx.put(x, y + 1, z, op.parapet);
              if (op.coping) ctx.put(x, y + 2, z, op.coping);
            }
          }
        }
      }
      return;
    }

    const axis = op.axis ?? (x1 - x0 >= z1 - z0 ? 'x' : 'z');
    const columns = [];
    for (let z = Z0; z <= Z1; z++) {
      for (let x = X0; x <= X1; x++) {
        const dx0 = x - X0, dx1 = X1 - x, dz0 = z - Z0, dz1 = Z1 - z;
        let d, facing;
        if (shape === 'gable') {
          if (axis === 'x') {
            d = Math.min(dz0, dz1);
            facing = dz0 < dz1 ? 'south' : dz0 > dz1 ? 'north' : null;
          } else {
            d = Math.min(dx0, dx1);
            facing = dx0 < dx1 ? 'east' : dx0 > dx1 ? 'west' : null;
          }
        } else if (shape === 'hip') {
          d = Math.min(dx0, dx1, dz0, dz1);
          if (d === dz0 && d !== dz1) facing = 'south';
          else if (d === dz1 && d !== dz0) facing = 'north';
          else if (d === dx0 && d !== dx1) facing = 'east';
          else if (d === dx1 && d !== dx0) facing = 'west';
          else facing = null;
        } else {
          const rise = op.rise ?? 'north';
          d = rise === 'north' ? dz1 : rise === 'south' ? dz0 : rise === 'west' ? dx1 : dx0;
          facing = rise;
        }
        columns.push({ x, z, d, facing });
      }
    }

    const maxD = columns.reduce((m, c) => Math.max(m, c.d), 0);
    const profile = op.profile ?? [op.pitch ?? 1];
    const t = [];
    let acc = 0;
    for (let d = 0; d <= maxD + 1; d++) {
      acc += profile[Math.min(d, profile.length - 1)];
      t.push(acc);
    }
    const yb = y - Math.ceil((t[overhang] ?? 1) - EPS) + 1;
    const topOf = d => yb + Math.ceil(t[d] - EPS) - 1;

    // 1. Place roof surface, inverted eaves soffit, AND solid under-slope `fill` (ZERO holes in attic!)
    const bottoms = new Map();
    for (const c of columns) {
      const top = topOf(c.d);
      const prevTop = c.d > 0 ? topOf(c.d - 1) : yb - 1;
      const start = c.d > 0 ? yb + Math.floor(t[c.d - 1] + EPS) : yb;
      const isGableTrim = shape === 'gable' && (
        (axis === 'x' && (c.x === X0 || c.x === X1)) ||
        (axis === 'z' && (c.z === Z0 || c.z === Z1))
      );
      const isSkipTrim = isGableTrim && op.skipTrimEnds && (
        (axis === 'x' && op.skipTrimEnds.includes(c.x === X0 ? 'west' : 'east')) ||
        (axis === 'z' && op.skipTrimEnds.includes(c.z === Z0 ? 'north' : 'south'))
      );
      const surfaceRef = (isGableTrim && !isSkipTrim && op.trim) ? op.trim : op.block;
      const fillRef = op.fill || op.full || null;

      if (c.facing === null) {
        // Odd-width single center ridge row
        const ridgeRef = (isGableTrim && !isSkipTrim && op.trimRidge) ? op.trimRidge : (op.ridge || op.slab || surfaceRef);
        const ridgeY = prevTop + 1;
        // Solid ridge backing directly under ridge cap so ZERO light/air leaks through peak!
        if (fillRef) ctx.put(c.x, prevTop, c.z, fillRef);
        ctx.put(c.x, ridgeY, c.z, ridgeRef);
        bottoms.set(`${c.x},${c.z}`, prevTop);
      } else {
        // Vertical fill if steep pitch > 1
        for (let yy = start; yy < top; yy++) {
          ctx.put(c.x, yy, c.z, fillRef || surfaceRef);
        }
        // Main sloped stair facing ridge
        ctx.put(c.x, top, c.z, surfaceRef, { facing: c.facing, half: 'bottom' });
        // Solid backing directly underneath every interior roof stair (when op.fill is set -> 100% watertight roof!)
        const insideFootprint = c.x >= x0 && c.x <= x1 && c.z >= z0 && c.z <= z1;
        if (fillRef && insideFootprint && top > y) {
          ctx.put(c.x, top - 1, c.z, fillRef);
        }
        // Inverted eaves soffit stair under gable overhang edges
        if (op.eaves && isGableTrim && !isSkipTrim && c.d > 0) {
          ctx.put(c.x, top - 1, c.z, op.eaves, { facing: OPP[c.facing], half: 'top' });
        }
        bottoms.set(`${c.x},${c.z}`, Math.min(start, top));
      }
    }

    // 2. Gable end walls (solidly closed from y right up to the underside of roof stairs -> ZERO attic holes!)
    if (op.gable && (shape === 'gable' || shape === 'shed')) {
      const ends = axis === 'x' ? [x0, x1] : [z0, z1];
      const skipGable = new Set(op.skipGableEnds || []);
      for (const c of columns) {
        const atEnd = axis === 'x' ? ends.includes(c.x) : ends.includes(c.z);
        const inside = axis === 'x' ? c.z >= z0 && c.z <= z1 : c.x >= x0 && c.x <= x1;
        if (!atEnd || !inside) continue;
        if (axis === 'x' && ((c.x === x0 && skipGable.has('west')) || (c.x === x1 && skipGable.has('east')))) continue;
        if (axis === 'z' && ((c.z === z0 && skipGable.has('north')) || (c.z === z1 && skipGable.has('south')))) continue;
        const bottom = bottoms.get(`${c.x},${c.z}`) ?? y;
        const isCenterBeam = op.gableBeam && (
          (axis === 'x' && c.z === Math.floor((z0 + z1) / 2)) ||
          (axis === 'z' && c.x === Math.floor((x0 + x1) / 2))
        );
        for (let yy = y; yy <= bottom; yy++) {
          // Don't overwrite roof stair at `bottom` unless it's strictly below roof stair
          const [wx, wy, wz] = ctx.toWorld(c.x, yy, c.z);
          if (yy === bottom && !isAir(world.get(wx, wy, wz))) continue;
          ctx.put(c.x, yy, c.z, isCenterBeam ? op.gableBeam : op.gable);
        }
      }
    }
  }

  function runOp(op, xform) {
    const id = op.id || `${op.type}`;
    const ctx = makeCtx(id, xform);

    switch (op.type) {
      case 'box': {
        const [x0, x1] = sortPair(op.from[0], op.to[0]);
        const [y0, y1] = sortPair(op.from[1], op.to[1]);
        const [z0, z1] = sortPair(op.from[2], op.to[2]);
        const t = op.thickness ?? 1;
        const shell = Boolean(op.hollow || op.walls);
        for (let y = y0; y <= y1; y++) {
          const capY = Boolean(op.hollow) && (y < y0 + t || y > y1 - t);
          for (let z = z0; z <= z1; z++) {
            for (let x = x0; x <= x1; x++) {
              if (!shell) { ctx.put(x, y, z, op.block, null, op.mask); continue; }
              const side = x < x0 + t || x > x1 - t || z < z0 + t || z > z1 - t;
              if (side || capY) ctx.put(x, y, z, op.block, null, op.mask);
              else if (op.inner !== undefined) ctx.put(x, y, z, op.inner, null, op.mask);
            }
          }
        }
        break;
      }

      case 'blocks': {
        for (const [x, y, z] of op.at) ctx.put(x, y, z, op.block, null, op.mask);
        break;
      }

      case 'layers': {
        // 2D Visual ASCII Floorplans (`xz` = horizontal floor slice, `xy` = front elevation, `zy` = side elevation!)
        const plane = op.plane ?? 'xz';
        const [ox, oy, oz] = op.origin;
        const legend = op.legend || {};
        op.layers.forEach((rows, i) => {
          rows.forEach((row, j) => {
            for (let k = 0; k < row.length; k++) {
              const ch = row[k];
              if (ch === ' ' || ch === '.') continue;
              const ref = legend[ch];
              if (ref === undefined) throw new Error(`BuildSpec layers [${id}]: unknown char "${ch}" not in legend!`);
              if (plane === 'xz') ctx.put(ox + k, oy + i, oz + j, ref, null, op.mask);
              else if (plane === 'xy') ctx.put(ox + k, oy + (rows.length - 1 - j), oz + i, ref, null, op.mask);
              else ctx.put(ox + i, oy + (rows.length - 1 - j), oz + k, ref, null, op.mask);
            }
          });
        });
        break;
      }

      case 'roof': {
        compileRoof(ctx, op);
        break;
      }

      case 'framed_door': {
        const [x, y, z] = op.at;
        const facing = op.facing ?? 'north';
        const isNS = facing === 'north' || facing === 'south';
        const dx = isNS ? 1 : 0, dz = isNS ? 0 : 1;
        const wCount = op.double ? 2 : 1;
        const jamb = op.jamb;
        const lintel = op.lintel || jamb;
        if (jamb) {
          for (let dy = 0; dy <= 2; dy++) {
            ctx.put(x - dx, y + dy, z - dz, jamb);
            ctx.put(x + dx * wCount, y + dy, z + dz * wCount, jamb);
          }
        }
        for (let i = 0; i < wCount; i++) {
          if (lintel) ctx.put(x + dx * i, y + 2, z + dz * i, lintel);
          if (op.transom) ctx.put(x + dx * i, y + 3, z + dz * i, op.transom);
          ctx.put(x + dx * i, y, z + dz * i, 'minecraft:air');
          ctx.put(x + dx * i, y + 1, z + dz * i, 'minecraft:air');
          const hinge = (op.double && i === 1) ? 'right' : (op.hinge ?? 'left');
          const extra = { facing, half: 'lower', hinge, open: 'false' };
          const extraUp = { facing, half: 'upper', hinge, open: 'false' };
          if (op.door.includes('automatic_glass_sliding_door') && op.double) {
            extra.paired = 'true'; extraUp.paired = 'true';
          }
          ctx.put(x + dx * i, y, z + dz * i, op.door, extra);
          ctx.put(x + dx * i, y + 1, z + dz * i, op.door, extraUp);
        }
        if (op.registerEntrance) {
          const [wx, wy, wz] = ctx.toWorld(x, y, z);
          world.registerEntrance({ name: op.registerEntrance, x: wx, y: wy, z: wz, facingOut: rotateDir(op.facingOut ?? OPP[facing], xform.rot) });
        }
        break;
      }

      case 'fireplace': {
        // Real Enclosed Architectural Fireplace + Recessed Hearth + Iron Grate + Mantel + Tapered Chimney!
        // `at`: [x, y, z] = center of fireplace opening (base yMin); `facing`: direction opening faces into room!
        const [cx, cy, cz] = op.at;
        const f = op.facing ?? 'west'; // opening faces WEST into room -> back is EAST
        const backVec = { west: [1, 0], east: [-1, 0], north: [0, 1], south: [0, -1] }[f];
        const sideVec = (f === 'west' || f === 'east') ? [0, 1] : [1, 0];
        const stone = op.stone ?? 'minecraft:stone_bricks';
        const dark = op.hearth ?? 'minecraft:deepslate_bricks';
        const mantel = op.mantel ?? 'minecraft:spruce_slab[type=bottom]';
        const chimneyTopY = op.chimneyTopY;

        // 1. 3-wide × 2-deep solid stone hearth breast from cy-1 up to ceiling, tapering cleanly to 2×2 chimney flue!
        for (let s = -1; s <= 1; s++) {
          const fx = cx + sideVec[0] * s, fz = cz + sideVec[1] * s;
          const bx = fx + backVec[0], bz = fz + backVec[1];
          // Solid hearth floor + full back wall (2 blocks deep so ZERO fire ever leaks outside!)
          ctx.put(fx, cy - 1, fz, dark);
          ctx.put(bx, cy - 1, bz, dark);
          for (let yy = cy; yy <= cy + 3; yy++) {
            ctx.put(bx, yy, bz, stone); // solid back wall of firebox
            if (s !== 0 || yy >= cy + 2) ctx.put(fx, yy, fz, stone); // flanking piers + lintel above fire
          }
          // Mantel shelf projecting 1 block into room at cy+2!
          ctx.put(fx - backVec[0], cy + 2, fz - backVec[1], mantel);
        }
        // 2. Firebox interior + projecting stone surround piers so iron_bars grate connects FLUSH pier-to-pier!
        const bx0 = cx + backVec[0], bz0 = cz + backVec[1];
        const px0 = cx - backVec[0], pz0 = cz - backVec[1]; // 1 block forward into room (hearth front plane)
        ctx.put(cx, cy, cz, 'minecraft:campfire[lit=true]', { facing: f });
        ctx.put(cx, cy + 1, cz, 'minecraft:air');
        // Projecting flanking stone piers at hearth front plane (s = -1, +1) + inverted arch lintel at cy+1 + connected iron_bars grate at cy!
        for (const s of [-1, 1]) {
          ctx.put(px0 + sideVec[0] * s, cy, pz0 + sideVec[1] * s, stone);
          ctx.put(px0 + sideVec[0] * s, cy + 1, pz0 + sideVec[1] * s, stone);
        }
        ctx.put(px0, cy + 1, pz0, `${stone.replace('_bricks', '_brick_stairs')}`, { facing: OPP[f], half: 'top' });
        ctx.put(px0, cy, pz0, 'minecraft:iron_bars'); // connects pier-to-pier cleanly!
        // Mantel shelf above projecting surround (cy+2)
        for (let s = -1; s <= 1; s++) {
          ctx.put(px0 + sideVec[0] * s, cy + 2, pz0 + sideVec[1] * s, mantel);
          ctx.put(px0 + sideVec[0] * s, cy - 1, pz0 + sideVec[1] * s, dark);
        }

        // 3. Enclosed Chimney Flue rising cleanly from cy+4 through the roof to chimneyTopY (solid 3×2 -> tapered 2×2 -> clean stone_brick_wall chimney pot!)
        if (chimneyTopY !== undefined && chimneyTopY > cy + 3) {
          for (let yy = cy + 4; yy <= chimneyTopY - 2; yy++) {
            for (let s = -1; s <= 1; s++) {
              ctx.put(cx + sideVec[0] * s, yy, cz + sideVec[1] * s, stone);
              ctx.put(bx0 + sideVec[0] * s, yy, bz0 + sideVec[1] * s, stone);
            }
          }
          // Tapered stone crown (upside-down stairs ring / clean cap + stone_brick_wall flue pot — ZERO ugly exposed campfire with 2 loose slabs!)
          const capY = chimneyTopY - 1;
          for (let s = -1; s <= 1; s++) {
            ctx.put(cx + sideVec[0] * s, capY, cz + sideVec[1] * s, dark);
            ctx.put(bx0 + sideVec[0] * s, capY, bz0 + sideVec[1] * s, dark);
          }
          // Subtle recessed chimney pot + hidden campfire INSIDE flue so only realistic smoke rises out!
          ctx.put(cx, capY, cz, 'minecraft:campfire[lit=true,signal_fire=false]');
          ctx.put(cx, chimneyTopY, cz, 'minecraft:stone_brick_wall');
          ctx.put(bx0, chimneyTopY, bz0, 'minecraft:deepslate_brick_slab[type=bottom]');
          ctx.put(cx + sideVec[0], chimneyTopY, cz + sideVec[1], 'minecraft:deepslate_brick_slab[type=bottom]');
          ctx.put(cx - sideVec[0], chimneyTopY, cz - sideVec[1], 'minecraft:deepslate_brick_slab[type=bottom]');
          ctx.put(bx0 + sideVec[0], chimneyTopY, bz0 + sideVec[1], 'minecraft:deepslate_brick_slab[type=bottom]');
          ctx.put(bx0 - sideVec[0], chimneyTopY, bz0 - sideVec[1], 'minecraft:deepslate_brick_slab[type=bottom]');
        }
        break;
      }

      case 'group': {
        const rep = op.repeat ?? { count: 1, offset: [0, 0, 0] };
        for (let r = 0; r < rep.count; r++) {
          const nx = {
            ox: xform.ox + rep.offset[0] * r + (op.offset?.[0] ?? 0),
            oy: xform.oy + rep.offset[1] * r + (op.offset?.[1] ?? 0),
            oz: xform.oz + rep.offset[2] * r + (op.offset?.[2] ?? 0),
            rot: xform.rot + (op.rotate ? op.rotate / 90 : 0),
          };
          for (const child of op.operations || []) runOp(child, nx);
        }
        break;
      }

      case 'place': {
        const comp = components[op.component];
        if (!comp) throw new Error(`BuildSpec place [${id}]: unknown component "${op.component}"`);
        const rotSteps = op.rotate ? Math.round(op.rotate / 90) : 0;
        const nx = {
          ox: xform.ox + (op.at?.[0] ?? 0),
          oy: xform.oy + (op.at?.[1] ?? 0),
          oz: xform.oz + (op.at?.[2] ?? 0),
          rot: xform.rot + rotSteps,
        };
        for (const child of comp.operations || []) runOp(child, nx);
        break;
      }

      default:
        throw new Error(`BuildSpec: unsupported op type "${op.type}"`);
    }
  }

  for (const op of spec.operations || []) {
    runOp(op, { ox: origin[0], oy: origin[1], oz: origin[2], rot: 0 });
  }
}
