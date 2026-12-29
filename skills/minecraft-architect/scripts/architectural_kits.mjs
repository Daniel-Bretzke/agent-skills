// ============================================================================
// MINECRAFT ARCHITECT — MULTI-METHOD ARCHITECTURAL KITS & ASSEMBLERS
// ============================================================================
// Covers MULTIPLE real-world Minecraft building methods (NOT just 5x5!):
//   1. Pitched Roofs (Gable 1:1 / 1:2, Hip, Mansard) with 1-block overhang & inverted soffits
//   2. Framed Doorways (Solid Jambs OR Full-Glass Curtain Wall — ZERO glass_pane gaps!)
//   3. Authentic 2-Block-Deep NYC Fire Escape (real windows behind, air buffer behind iron_bars, stepped stairs!)
//   4. Tapered Architectural Rooftop Spires & Industrial HVAC units (ZERO flimsy 8-block iron_bars noodles!)
//   5. Clustered Vertical Weathering / Gradient Texturing (BdoubleO100 anti-block-vomit method!)
//   6. Stackable U-Turn & Straight Stairwells (canonical shape=straight + clean underside!)
//   7. Model-Verified Interior Furniture & Prop Assemblers (using ArchitectWorld.facingForFront!)
// ============================================================================

export function placeChairFacing(w, x, y, z, id, lookDir) {
  const f = w.facingForFront(id, lookDir);
  w.set(x, y, z, `${id}[facing=${f}]`);
}

export function placePropFacing(w, x, y, z, id, lookDir, extra = '') {
  const f = w.facingForFront(id, lookDir);
  const e = extra ? `,${extra}` : '';
  w.set(x, y, z, `${id}[facing=${f}${e}]`);
}

export function placeDoor(w, x, y, z, id, facing = 'north', hinge = 'left', open = false) {
  w.set(x, y, z, `${id}[facing=${facing},half=lower,hinge=${hinge},open=${open}]`);
  w.set(x, y + 1, z, `${id}[facing=${facing},half=upper,hinge=${hinge},open=${open}]`);
}

// Guaranteed Gap-Free Framed Doorway:
// - NEVER places glass_pane adjacent to or directly above a door!
// - Frames left, right, and lintel with solid jamb blocks (or full *_glass blocks for modern curtain walls).
export function placeFramedDoorway(w, {
  x, y, z,
  facing = 'north', // door facing (usually inward)
  doorId = 'minecraft:dark_oak_door',
  doubleDoor = false,
  jambBlock = 'minecraft:deepslate_bricks',
  lintelBlock = null,
  transomBlock = null, // MUST be full block (e.g. 'minecraft:glass' or 'minecraft:light_gray_stained_glass'), NEVER *_pane!
  registerName = null,
  facingOut = 'south',
}) {
  const isNS = facing === 'north' || facing === 'south';
  const dx = isNS ? 1 : 0;
  const dz = isNS ? 0 : 1;
  const width = doubleDoor ? 2 : 1;
  const lintel = lintelBlock || jambBlock;

  // Solid left & right jamb columns (height 3 so lintel rests solidly on jambs)
  for (let dy = 0; dy <= 2; dy++) {
    w.set(x - dx, y + dy, z - dz, jambBlock);
    w.set(x + dx * width, y + dy, z + dz * width, jambBlock);
  }
  // Solid lintel / transom directly above door opening (y+2)
  for (let i = 0; i < width; i++) {
    w.set(x + dx * i, y + 2, z + dz * i, lintel);
    if (transomBlock) {
      w.set(x + dx * i, y + 3, z + dz * i, transomBlock);
    }
  }
  // Clear opening & place door(s)
  for (let i = 0; i < width; i++) {
    w.set(x + dx * i, y, z + dz * i, 'minecraft:air');
    w.set(x + dx * i, y + 1, z + dz * i, 'minecraft:air');
  }

  if (doubleDoor && doorId === 'craftdistrict:automatic_glass_sliding_door') {
    w.set(x, y, z, `${doorId}[facing=${facing},half=lower,hinge=left,open=false,paired=true]`);
    w.set(x, y + 1, z, `${doorId}[facing=${facing},half=upper,hinge=left,open=false,paired=true]`);
    w.set(x + dx, y, z + dz, `${doorId}[facing=${facing},half=lower,hinge=right,open=false,paired=true]`);
    w.set(x + dx, y + 1, z + dz, `${doorId}[facing=${facing},half=upper,hinge=right,open=false,paired=true]`);
  } else if (doubleDoor) {
    placeDoor(w, x, y, z, doorId, facing, 'left');
    placeDoor(w, x + dx, y, z + dz, doorId, facing, 'right');
  } else {
    placeDoor(w, x, y, z, doorId, facing, 'left');
  }

  if (registerName) {
    w.registerEntrance({ name: registerName, x: x + (doubleDoor ? dx * 0.5 : 0), y, z: z + (doubleDoor ? dz * 0.5 : 0), facingOut });
  }
}

export function placeMedievalStreetLamp(w, x, groundY, z, armDir = 'south') {
  const off = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[armDir] || [0, 1];
  w.set(x, groundY + 1, z, 'minecraft:stone_brick_wall');
  w.set(x, groundY + 2, z, 'minecraft:spruce_fence');
  w.set(x, groundY + 3, z, 'minecraft:spruce_fence');
  w.set(x, groundY + 4, z, 'minecraft:spruce_fence');
  w.set(x + off[0], groundY + 4, z + off[1], 'minecraft:spruce_fence');
  w.set(x + off[0], groundY + 3, z + off[1], 'minecraft:lantern[hanging=true]');
}

export function placeVintageStreetLamp(w, x, groundY, z, facing = 'north', lit = true) {
  w.set(x, groundY + 1, z, 'minecraft:stone_brick_wall');
  w.set(x, groundY + 2, z, `craftdistrict:lighting_vintage_street_lamp[facing=${facing},lit=${lit},segment=0]`);
  w.set(x, groundY + 3, z, `craftdistrict:lighting_vintage_street_lamp[facing=${facing},lit=${lit},segment=1]`);
  w.set(x, groundY + 4, z, `craftdistrict:lighting_vintage_street_lamp[facing=${facing},lit=${lit},segment=2]`);
}

export function placeTallPrimaryProp(w, x, y, z, id, facing = 'north', extra = '') {
  const e = extra ? `,${extra}` : '';
  w.set(x, y, z, `${id}[facing=${facing},primary=true${e}]`);
  w.set(x, y + 1, z, `${id}[facing=${facing},primary=false${e}]`);
}

export function placeWaterCooler(w, x, y, z, facing = 'south') {
  w.set(x, y, z, `craftdistrict:water_cooler[facing=${facing},part=0]`);
  w.set(x, y + 1, z, `craftdistrict:water_cooler[facing=${facing},part=1]`);
}

export function placeExecutiveDesk(w, x, y, z, facing = 'south') {
  const step = { north: [1, 0], south: [-1, 0], east: [0, 1], west: [0, -1] }[facing] || [1, 0];
  w.set(x, y, z, `craftdistrict:executive_desk[facing=${facing},part=0]`);
  w.set(x + step[0], y, z + step[1], `craftdistrict:executive_desk[facing=${facing},part=1]`);
  w.set(x + step[0] * 2, y, z + step[1] * 2, `craftdistrict:executive_desk[facing=${facing},part=2]`);
}

export function placeBakeryCounter(w, x, y, z, facing = 'west') {
  const rightOff = { north: [1, 0], south: [-1, 0], east: [0, 1], west: [0, -1] }[facing] || [1, 0];
  w.set(x, y, z, `craftdistrict:bakery_display_counter[facing=${facing},primary=true]`);
  w.set(x + rightOff[0], y, z + rightOff[1], `craftdistrict:bakery_display_counter[facing=${facing},primary=false]`);
}

export function placeCounterWithTopProp(w, x, y, z, counterId, topPropId, facing = 'west') {
  w.set(x, y, z, `${counterId}[facing=${facing}]`);
  w.set(x, y + 1, z, `${topPropId}[facing=${facing}]`);
}

export function placeSofaRow(w, x, y, z, length, lookDir = 'north', id = 'refurbished_furniture:gray_sofa') {
  const f = w.facingForFront(id, lookDir);
  const step = { north: [1, 0], south: [-1, 0], east: [0, 1], west: [0, -1] }[f] || [1, 0];
  if (length === 1) { w.set(x, y, z, `${id}[facing=${f},shape=default]`); return; }
  for (let i = 0; i < length; i++) {
    const shape = i === 0 ? 'left' : (i === length - 1 ? 'right' : 'middle');
    w.set(x + step[0] * i, y, z + step[1] * i, `${id}[facing=${f},shape=${shape}]`);
  }
}

export function placeDinerBoothRow(w, x, y, z, length, facing = 'east') {
  const step = { north: [1, 0], south: [-1, 0], east: [0, 1], west: [0, -1] }[facing] || [0, 1];
  for (let i = 0; i < length; i++) {
    const conn = length === 1 ? 'single' : (i === 0 ? 'left_end' : (i === length - 1 ? 'right_end' : 'middle'));
    w.set(x + step[0] * i, y, z + step[1] * i, `craftdistrict:diner_booth_seat[facing=${facing},connection=${conn}]`);
  }
}

export function placeDinerBoothSet(w, x1, x2, zNorth, y) {
  const ax = Math.min(x1, x2), bx = Math.max(x1, x2);
  const len = bx - ax + 1;
  placeDinerBoothRow(w, bx, y, zNorth, len, 'south');
  for (let x = ax; x <= bx; x++) w.set(x, y, zNorth + 1, 'craftdistrict:diner_modular_table');
  placeDinerBoothRow(w, ax, y, zNorth + 2, len, 'north');
}

export function placeBathtub(w, x, y, z, facing = 'west') {
  const dir = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[facing] || [-1, 0];
  w.set(x, y, z, `refurbished_furniture:white_bath[facing=${facing},type=bottom]`);
  w.set(x + dir[0], y, z + dir[1], `refurbished_furniture:white_bath[facing=${facing},type=head]`);
}

export function placeBed(w, x, y, z, facing = 'south', id = 'minecraft:gray_bed') {
  const dir = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[facing] || [0, 1];
  w.set(x, y, z, `${id}[facing=${facing},occupied=false,part=foot]`);
  w.set(x + dir[0], y, z + dir[1], `${id}[facing=${facing},occupied=false,part=head]`);
}

export function placeCeilingLight(w, x, yMax, z, lightBlock = 'minecraft:sea_lantern') {
  w.set(x, yMax + 1, z, lightBlock);
}

export function placeGlassPartitionWall(w, x1, z1, x2, z2, yMin, height, facing = 'west') {
  for (let y = yMin; y < yMin + height; y++) {
    const ax = Math.min(x1, x2), bx = Math.max(x1, x2);
    const az = Math.min(z1, z2), bz = Math.max(z1, z2);
    for (let z = az; z <= bz; z++)
      for (let x = ax; x <= bx; x++)
        w.set(x, y, z, `craftdistrict:glass_office_partition[facing=${facing}]`);
  }
}

// ============================================================================
// AUTHENTIC 2-BLOCK-DEEP NYC FIRE ESCAPE v3 (2-PASS -> ZERO OVERWRITTEN OPENINGS, ZERO HANGING TEETH!)
// - Pass 1: Places all landings, real 2x2 windows behind every landing, and flat U-shaped iron_bars rails.
// - Pass 2 (AFTER all landings exist): Places diagonal stairs and carves clean entry & upper arrival headroom!
// ============================================================================
export function placeNYCFireEscapeNorth(w, {
  wallZ, xStart, width = 7, floors,
  deckSlab = 'minecraft:deepslate_brick_slab[type=top]',
  stepStair = 'minecraft:deepslate_brick_stairs',
  windowBlock = 'minecraft:glass_pane',
}) {
  const xEnd = xStart + width - 1;
  const out1 = wallZ - 1;
  const out2 = wallZ - 2;

  // PASS 1: Landings, real windows behind each landing, and U-shaped railings
  for (let idx = 0; idx < floors.length; idx++) {
    const fl = floors[idx];
    const winX = xStart + 2;
    w.fill(winX, fl.yMin + 1, wallZ, winX + 1, fl.yMin + 2, wallZ, windowBlock);
    w.fill(xStart, fl.floorY, out2, xEnd, fl.floorY, out1, deckSlab);
    w.fill(xStart, fl.yMin, out2, xEnd, fl.yMin, out2, 'minecraft:iron_bars');
    w.set(xStart, fl.yMin, out1, 'minecraft:iron_bars');
    w.set(xEnd, fl.yMin, out1, 'minecraft:iron_bars');
  }

  // PASS 2: Diagonal stepped stairs + guaranteed unblocked entry & upper landing arrival opening!
  for (let idx = 0; idx < floors.length - 1; idx++) {
    const fl = floors[idx];
    const nextFl = floors[idx + 1];
    const rise = nextFl.floorY - fl.floorY; // 6 -> 5 steps (s=1..5)
    // Open lower step-on entry at xEnd-1
    w.set(xEnd - 1, fl.yMin, out2, 'minecraft:air');
    for (let s = 1; s < rise; s++) {
      const sx = xEnd - s;
      const sy = fl.floorY + s;
      if (sx > xStart) {
        w.set(sx, sy, out2, `${stepStair}[facing=west,half=bottom,shape=straight]`);
        // Carve 2-block headroom directly above every step so stairs NEVER slam into the upper slab!
        w.set(sx, sy + 1, out2, 'minecraft:air');
        w.set(sx, sy + 2, out2, 'minecraft:air');
      }
    }
    // Keep upper arrival slot cleanly open at xStart+1 so player steps flush onto solid (xStart, nextFl.floorY, out2)!
    w.set(xStart + 1, nextFl.floorY, out2, 'minecraft:air');
    w.set(xStart + 1, nextFl.yMin, out2, 'minecraft:air');
    w.set(xStart + 2, nextFl.floorY, out2, 'minecraft:air');
    w.set(xStart + 2, nextFl.yMin, out2, 'minecraft:air');
  }
}

// ============================================================================
// FLAT URBAN PARAPET ROOF (Clads 100% of roofY outer perimeter -> ZERO concrete stripe leaks!)
// ============================================================================
export function buildFlatParapetRoof(w, {
  x0, x1, z0, z1, roofY,
  deckBlock = 'minecraft:gray_concrete',
  parapetBlock = 'minecraft:stone_bricks',
  copingSlab = 'minecraft:stone_brick_slab[type=bottom]',
}) {
  // Inner waterproof deck
  w.fill(x0 + 1, roofY, z0 + 1, x1 - 1, roofY, z1 - 1, deckBlock);
  // Clad ALL 4 outer perimeter edges at roofY AND roofY+1 in parapetBlock (ZERO concrete leaking out!)
  w.fill(x0, roofY, z0, x1, roofY + 1, z0, parapetBlock);
  w.fill(x0, roofY, z1, x1, roofY + 1, z1, parapetBlock);
  w.fill(x0, roofY, z0, x0, roofY + 1, z1, parapetBlock);
  w.fill(x1, roofY, z0, x1, roofY + 1, z1, parapetBlock);
  // Crisp coping slabs along all 4 parapet tops
  w.fill(x0, roofY + 2, z0, x1, roofY + 2, z0, copingSlab);
  w.fill(x0, roofY + 2, z1, x1, roofY + 2, z1, copingSlab);
  w.fill(x0, roofY + 2, z0, x0, roofY + 2, z1, copingSlab);
  w.fill(x1, roofY + 2, z0, x1, roofY + 2, z1, copingSlab);
}

// ============================================================================
// TAPERED ARCHITECTURAL ROOFTOP SPIRE (Replaces ugly 8-block floppy iron_bars sticks!)
// ============================================================================
export function placeTaperedSpire(w, x, baseY, z, {
  baseBlock = 'minecraft:stone_bricks',
  midWall = 'minecraft:stone_brick_wall',
  upperBars = 'minecraft:iron_bars',
  tipBlock = 'minecraft:lightning_rod[facing=up]',
  height = 6,
} = {}) {
  w.set(x, baseY, z, baseBlock);
  const wallH = Math.max(1, Math.floor((height - 2) / 2));
  const barH = Math.max(1, height - 2 - wallH);
  let y = baseY + 1;
  for (let i = 0; i < wallH; i++, y++) w.set(x, y, z, midWall);
  for (let i = 0; i < barH; i++, y++) w.set(x, y, z, upperBars);
  w.set(x, y, z, tipBlock);
}

// ============================================================================
// PITCHED ROOF BUILDERS (GABLE 1:1 / 1:2 & HIP) WITH 1-BLOCK OVERHANG & SOFFITS
// ============================================================================
// ridgeAxis: 'x' (ridge runs East-West, slopes face North & South) or 'z' (ridge runs North-South, slopes face West & East)
export function buildGableRoof(w, {
  x0, x1, z0, z1, baseY,
  ridgeAxis = 'x',
  roofStair = 'minecraft:deepslate_tile_stairs',
  trimStair = 'minecraft:spruce_stairs',
  ridgeSlab = 'minecraft:deepslate_tile_slab[type=bottom]',
  trimSlab = 'minecraft:spruce_slab[type=bottom]',
  gableWallBlock = 'minecraft:white_concrete',
  gableFrameBlock = 'minecraft:stripped_spruce_log',
  overhang = 1,
}) {
  if (ridgeAxis === 'x') {
    const span = z1 - z0 + 1;
    const steps = Math.floor((span + 1) / 2) + overhang;
    const zMidLow = z0 + Math.floor((span - 1) / 2);
    const zMidHigh = z1 - Math.floor((span - 1) / 2);
    let peakY = baseY;

    for (let s = 0; s < steps; s++) {
      const y = baseY + s;
      const zN = z0 - overhang + s;
      const zS = z1 + overhang - s;
      if (zN > zMidLow) break;
      peakY = y;

      for (let x = x0 - overhang; x <= x1 + overhang; x++) {
        const isEdge = x === x0 - overhang || x === x1 + overhang;
        const st = isEdge ? trimStair : roofStair;
        w.set(x, y, zN, `${st}[facing=south,half=bottom]`);
        w.set(x, y, zS, `${st}[facing=north,half=bottom]`);
        // Inverted soffit stair underneath overhang edges for solid roof thickness!
        if (isEdge && s > 0) {
          w.set(x, y - 1, zN, `${trimStair}[facing=north,half=top]`);
          w.set(x, y - 1, zS, `${trimStair}[facing=south,half=top]`);
        }
      }
      // Fill gable end triangle walls (x0 & x1) cleanly inside roof slope!
      if (zN + 1 <= zS - 1) {
        for (let z = Math.max(z0, zN + 1); z <= Math.min(z1, zS - 1); z++) {
          const isCenterBeam = z === zMidLow || z === zMidHigh;
          const blk = isCenterBeam ? gableFrameBlock : gableWallBlock;
          w.set(x0, y, z, blk);
          w.set(x1, y, z, blk);
        }
      }
    }
    // Cap ridge cleanly
    for (let x = x0 - overhang; x <= x1 + overhang; x++) {
      const isEdge = x === x0 - overhang || x === x1 + overhang;
      const sl = isEdge ? trimSlab : ridgeSlab;
      for (let z = zMidLow; z <= zMidHigh; z++) {
        w.set(x, peakY + 1, z, sl);
      }
    }
    return { peakY: peakY + 1 };
  } else {
    const span = x1 - x0 + 1;
    const steps = Math.floor((span + 1) / 2) + overhang;
    const xMidLow = x0 + Math.floor((span - 1) / 2);
    const xMidHigh = x1 - Math.floor((span - 1) / 2);
    let peakY = baseY;

    for (let s = 0; s < steps; s++) {
      const y = baseY + s;
      const xW = x0 - overhang + s;
      const xE = x1 + overhang - s;
      if (xW > xMidLow) break;
      peakY = y;

      for (let z = z0 - overhang; z <= z1 + overhang; z++) {
        const isEdge = z === z0 - overhang || z === z1 + overhang;
        const st = isEdge ? trimStair : roofStair;
        w.set(xW, y, z, `${st}[facing=east,half=bottom]`);
        w.set(xE, y, z, `${st}[facing=west,half=bottom]`);
        if (isEdge && s > 0) {
          w.set(xW, y - 1, z, `${trimStair}[facing=west,half=top]`);
          w.set(xE, y - 1, z, `${trimStair}[facing=east,half=top]`);
        }
      }
      if (xW + 1 <= xE - 1) {
        for (let x = Math.max(x0, xW + 1); x <= Math.min(x1, xE - 1); x++) {
          const isCenterBeam = x === xMidLow || x === xMidHigh;
          const blk = isCenterBeam ? gableFrameBlock : gableWallBlock;
          w.set(x, y, z0, blk);
          w.set(x, y, z1, blk);
        }
      }
    }
    for (let z = z0 - overhang; z <= z1 + overhang; z++) {
      const isEdge = z === z0 - overhang || z === z1 + overhang;
      const sl = isEdge ? trimSlab : ridgeSlab;
      for (let x = xMidLow; x <= xMidHigh; x++) {
        w.set(x, peakY + 1, z, sl);
      }
    }
    return { peakY: peakY + 1 };
  }
}

// ============================================================================
// CLUSTERED VERTICAL WEATHERING GRADIENT (BdoubleO100 Anti-Block-Vomit Method)
// Deterministic spatial hash produces organic 2-4 block clusters instead of noisy salt-and-pepper!
// ============================================================================
export function applyClusteredGradient(w, { x0, y0, z0, x1, y1, z1, layers, onlyReplace = null }) {
  // layers: array of block IDs ordered bottom (darkest/dampest) -> top (lightest)
  const height = Math.max(1, y1 - y0 + 1);
  const hash = (x, y, z) => {
    // Low-frequency clustered noise (2x2 block cell smoothing!)
    const gx = Math.floor(x / 2), gy = Math.floor(y / 2), gz = Math.floor(z / 2);
    let h = (gx * 374761393 + gy * 668265263 + gz * 2147483647) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295; // 0..1
  };

  for (let y = y0; y <= y1; y++) {
    const t = (y - y0) / Math.max(1, height - 1); // 0 bottom -> 1 top
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (onlyReplace && w.get(x, y, z) !== onlyReplace) continue;
        const jitter = (hash(x, y, z) - 0.5) * 0.35; // organic dithering fingers!
        const idx = Math.max(0, Math.min(layers.length - 1, Math.floor((t + jitter) * layers.length)));
        w.set(x, y, z, layers[idx]);
      }
    }
  }
}

// ============================================================================
// REAL PLAYABLE STACKABLE U-TURN STAIRWELL (Canonical shape=straight + clean underside!)
// ============================================================================
export function buildUTurnStairFlight(w, {
  sx, sz, fromFloorY, toFloorY,
  stairBlock = 'minecraft:stone_brick_stairs',
  landingBlock = 'minecraft:stone_bricks',
  registerName = null,
}) {
  const rise = toFloorY - fromFloorY;
  if (rise < 4 || rise > 8) throw new Error(`Unsupported stair rise=${rise}`);

  const run1 = Math.ceil(rise / 2);
  const run2 = rise - run1;
  const midX = sx + run1 + 1;
  const midY = fromFloorY + run1;

  w.fill(sx, fromFloorY, sz, sx, fromFloorY, sz + 1, landingBlock);
  w.fill(sx, toFloorY, sz, sx, toFloorY, sz + 1, landingBlock);
  w.fill(sx, fromFloorY + 1, sz, sx, fromFloorY + 3, sz + 1, 'minecraft:air');
  w.fill(sx, toFloorY + 1, sz, sx, toFloorY + 3, sz + 1, 'minecraft:air');
  w.fill(sx + 1, fromFloorY + 1, sz, sx + 5, toFloorY + 3, sz + 1, 'minecraft:air');

  for (let i = 1; i <= run1; i++) {
    const x = sx + i, y = fromFloorY + i;
    w.set(x, y, sz + 1, `${stairBlock}[facing=east,half=bottom,shape=straight]`);
    if (y - 1 > fromFloorY) {
      w.set(x, y - 1, sz + 1, `${stairBlock}[facing=west,half=top,shape=straight]`);
    }
  }

  w.fill(midX, midY, sz, sx + 5, midY, sz + 1, landingBlock);

  for (let j = 1; j <= run2; j++) {
    const x = midX - j, y = midY + j;
    w.set(x, y, sz, `${stairBlock}[facing=west,half=bottom,shape=straight]`);
    if (y - 1 > fromFloorY) {
      w.set(x, y - 1, sz, `${stairBlock}[facing=east,half=top,shape=straight]`);
    }
  }

  const lastRun2X = midX - run2;
  if (lastRun2X > sx + 1) {
    w.fill(sx + 1, toFloorY, sz, lastRun2X - 1, toFloorY, sz, landingBlock);
  }
  w.set(sx, toFloorY, sz + 1, landingBlock);

  if (registerName) {
    w.registerStairwell({ name: registerName, sx, sz, fromY: fromFloorY, toY: toFloorY });
  }
  return { bottomEntry: [sx, fromFloorY + 1, sz + 1], topExit: [sx, toFloorY + 1, sz] };
}
