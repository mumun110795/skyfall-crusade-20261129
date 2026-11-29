import { AIR, BRICK, CHEST, CORRUPTED, CRYSTAL, CRYSTALBLUE, DIRT, FLOWER, GOLD, GRASS, LAMP, LAVA, LEAVES, OBSIDIAN, PLANKS, PURIFIED, SAND, SNOW, STONE, TOWER, WATER, WOOD, WORLD, CORRUPT_SPREAD_EVERY, CRUMBLE_TIME, TOWER_RADIUS, PURIFY_RADIUS } from './config.js';

const W = WORLD.w, D = WORLD.d, H = WORLD.h;
const idx = (x, y, z) => (y * W * D + z * W + x);
const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D;

export function createWorld(random) {
  const cells = new Uint8Array(W * D * H);
  const state = { cells, towers: [], chests: [], spawn: { x: 10, y: 12, z: 28 }, corruptionTimer: 0, corruptCells: new Set(), crumbleTimers: new Map(), crystals: 0, totalSolid: 0, purifiedCount: 0 };
  const get = (x, y, z) => (inside(x, y, z) ? cells[idx(x, y, z)] : 0);
  const set = (x, y, z, id) => { if (inside(x, y, z)) cells[idx(x, y, z)] = id; };
  const solid = (x, y, z) => { const b = get(x, y, z); return b !== AIR && b !== WATER && b !== LAVA && b !== FLOWER; };

  function zone(x, z) {
    const cx = W / 2, cz = D / 2;
    if (x < cx - 8) return 'meadow';
    if (z < cz - 8) return 'forest';
    if (z > cz + 8) return 'temple';
    if (x > cx - 4) return 'crater';
    return 'meadow';
  }

  function heightAt(x, z) {
    const cx = W / 2, cz = D / 2;
    const dx = (x - cx) / (W / 2);
    const dz = (z - cz) / (D / 2);
    const r = Math.sqrt(dx * dx + dz * dz);
    const falloff = Math.max(0, 1 - r * r);
    const n = random.noise2d(x * 0.07, z * 0.07);
    const n2 = random.noise2d(x * 0.15 + 50, z * 0.15 + 50);
    let h = Math.round(7 + falloff * 10 + (n - 0.5) * 5 + (n2 - 0.5) * 2);
    if (zone(x, z) === 'crater') h = Math.max(4, h - 3);
    return Math.max(3, Math.min(H - 4, h));
  }

  function generate() {
    cells.fill(AIR);
    state.towers = [];
    state.chests = [];
    state.corruptCells = new Set();
    state.crumbleTimers = new Map();
    state.crystals = 0;
    state.totalSolid = 0;
    state.purifiedCount = 0;

    for (let x = 0; x < W; x++) {
      for (let z = 0; z < D; z++) {
        const surf = heightAt(x, z);
        const cx = W / 2, cz = D / 2;
        const dx = (x - cx) / (W / 2), dz = (z - cz) / (D / 2);
        if (dx * dx + dz * dz > 1.05) continue;
        const thick = 4 + Math.floor(random() * 4);
        const bottom = Math.max(1, surf - thick);
        const zn = zone(x, z);
        for (let y = bottom; y <= surf; y++) {
          let id = STONE;
          if (y === surf) {
            if (zn === 'crater') id = OBSIDIAN;
            else if (zn === 'forest') id = Math.random() < 0.6 ? GRASS : DIRT;
            else if (zn === 'temple') id = Math.random() < 0.4 ? SAND : STONE;
            else if (zn === 'meadow') id = GRASS;
            if (surf > 16 && zn !== 'crater') id = SNOW;
          } else if (y >= surf - 2) {
            if (zn === 'crater') id = OBSIDIAN;
            else id = DIRT;
          } else if (y === bottom) {
            id = (zn === 'crater') ? OBSIDIAN : STONE;
          }
          set(x, y, z, id);
          state.totalSolid++;
        }
        if (random() < 0.08 && surf - 4 > 0) {
          for (let dy = 0; dy < 2; dy++) for (let dx2 = -1; dx2 <= 1; dx2++) for (let dz2 = -1; dz2 <= 1; dz2++) {
            const yy = surf - 3 - dy, xx = x + dx2, zz = z + dz2;
            if (inside(xx, yy, zz) && get(xx, yy, zz) === STONE) set(xx, yy, zz, SAND);
          }
        }
        if (zn === 'meadow' || zn === 'forest') {
          if (random() < 0.06) { set(x, surf + 1, z, FLOWER); }
        }
      }
    }

    for (let c = 0; c < 3; c++) {
      const cx = 8 + Math.floor(random() * (W - 16));
      const cy = 6 + Math.floor(random() * 6);
      const cz = 8 + Math.floor(random() * (D - 16));
      const r = 3 + Math.floor(random() * 3);
      for (let x = cx - r; x <= cx + r; x++)
        for (let y = cy - r; y <= cy + r; y++)
          for (let z = cz - r; z <= cz + r; z++) {
            if ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 < r * r) {
              if (inside(x, y, z)) { if (get(x, y, z) !== AIR) { set(x, y, z, AIR); state.totalSolid = Math.max(0, state.totalSolid - 1); } }
            }
          }
    }

    function placeTree(x, z, surf) {
      const h = 4 + Math.floor(random() * 3);
      for (let i = 1; i <= h; i++) set(x, surf + i, z, WOOD);
      for (let dx = -2; dx <= 2; dx++)
        for (let dz = -2; dz <= 2; dz++)
          for (let dy = 0; dy <= 2; dy++) {
            if (Math.abs(dx) + Math.abs(dz) + dy > 5) continue;
            const lx = x + dx, ly = surf + h - 1 + dy, lz = z + dz;
            if (inside(lx, ly, lz) && get(lx, ly, lz) === AIR) set(lx, ly, lz, LEAVES);
          }
    }
    for (let x = 0; x < W; x += 3) for (let z = 0; z < D; z += 3) {
      const surf = heightAt(x, z);
      const cx = W / 2, cz = D / 2;
      const dx = (x - cx) / (W / 2), dz = (z - cz) / (D / 2);
      if (dx * dx + dz * dz > 0.95) continue;
      const zn = zone(x, z);
      if ((zn === 'forest' || zn === 'meadow') && random() < (zn === 'forest' ? 0.18 : 0.06)) {
        if (get(x, surf, z) === GRASS || get(x, surf, z) === DIRT) placeTree(x, z, surf);
      }
    }

    for (let i = 0; i < 18; i++) {
      const x = 4 + Math.floor(random() * (W - 8));
      const z = 4 + Math.floor(random() * (D - 8));
      if (zone(x, z) !== 'forest') continue;
      const surf = heightAt(x, z);
      const y = surf - 1 - Math.floor(random() * 3);
      if (inside(x, y, z) && get(x, y, z) === STONE) { set(x, y, z, CRYSTAL); }
    }
    for (let i = 0; i < 12; i++) {
      const x = 4 + Math.floor(random() * (W - 8));
      const z = 4 + Math.floor(random() * (D - 8));
      if (zone(x, z) !== 'temple') continue;
      const surf = heightAt(x, z);
      const y = surf - 2 - Math.floor(random() * 4);
      if (inside(x, y, z) && get(x, y, z) === STONE) { set(x, y, z, GOLD); }
    }
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
      if (zone(x, z) !== 'crater') continue;
      const surf = heightAt(x, z);
      for (let y = surf - 4; y <= surf; y++) {
        if (inside(x, y, z) && get(x, y, z) === STONE && random() < 0.35) set(x, y, z, OBSIDIAN);
      }
    }

    const ccx = Math.floor(W * 0.65), ccz = Math.floor(D * 0.5);
    for (let dx = -6; dx <= 6; dx++)
      for (let dz = -6; dz <= 6; dz++) {
        if (dx * dx + dz * dz > 36) continue;
        const x = ccx + dx, z = ccz + dz;
        const surf = heightAt(x, z);
        for (let y = surf - 2; y <= surf; y++) {
          if (inside(x, y, z)) set(x, y, z, LAVA);
        }
      }

    const tcx = Math.floor(W * 0.5), tcz = Math.floor(D * 0.75);
    for (let i = 0; i < 6; i++) {
      const px = tcx + Math.floor((random() - 0.5) * 14);
      const pz = tcz + Math.floor((random() - 0.5) * 14);
      const surf = heightAt(px, pz);
      for (let y = surf + 1; y <= surf + 4; y++) {
        if (inside(px, y, pz)) set(px, y, pz, BRICK);
        if (inside(px + 1, y, pz)) set(px + 1, y, pz, BRICK);
      }
    }

    const vcx = Math.floor(W * 0.25), vcz = Math.floor(D * 0.5);
    function placeHouse(hx, hz) {
      const surf = heightAt(hx, hz);
      for (let dx = 0; dx < 3; dx++) for (let dz = 0; dz < 3; dz++) {
        const y = surf + 1;
        if (inside(hx + dx, y, hz + dz)) set(hx + dx, y, hz + dz, PLANKS);
      }
      for (let y = surf + 2; y <= surf + 3; y++) {
        for (let dx = 0; dx < 3; dx++) {
          if (inside(hx + dx, y, hz)) set(hx + dx, y, hz, WOOD);
          if (inside(hx + dx, y, hz + 2)) set(hx + dx, y, hz + 2, WOOD);
        }
        for (let dz = 0; dz < 3; dz++) {
          if (inside(hx, y, hz + dz)) set(hx, y, hz + dz, WOOD);
          if (inside(hx + 2, y, hz + dz)) set(hx + 2, y, hz + dz, WOOD);
        }
      }
      for (let dx = -1; dx <= 3; dx++) for (let dz = -1; dz <= 3; dz++) {
        const y = surf + 4;
        if (inside(hx + dx, y, hz + dz)) set(hx + dx, y, hz + dz, LEAVES);
      }
      if (inside(hx + 4, surf + 1, hz + 1)) set(hx + 4, surf + 1, hz + 1, LAMP);
    }
    for (let i = 0; i < 4; i++) {
      const hx = vcx + Math.floor((random() - 0.5) * 12);
      const hz = vcz + Math.floor((random() - 0.5) * 12);
      placeHouse(hx, hz);
    }
    for (let i = 0; i < 20; i++) {
      const fx = vcx + Math.floor((random() - 0.5) * 16);
      const fz = vcz + Math.floor((random() - 0.5) * 16);
      const surf = heightAt(fx, fz);
      if (inside(fx, surf + 1, fz)) set(fx, surf + 1, fz, WOOD);
    }

    for (let i = 0; i < 3; i++) {
      const tx = 6 + Math.floor(random() * (W - 12));
      const tz = 6 + Math.floor(random() * (D - 12));
      if (zone(tx, tz) === 'crater') continue;
      const surf = heightAt(tx, tz);
      if (inside(tx, surf + 1, tz)) { set(tx, surf + 1, tz, TOWER); state.towers.push({ x: tx, y: surf + 1, z: tz }); }
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        if (inside(tx + dx, surf, tz + dz) && get(tx + dx, surf, tz + dz) === AIR) set(tx + dx, surf, tz + dz, STONE);
      }
    }

    function placeChest(x, z) {
      const surf = heightAt(x, z);
      if (inside(x, surf + 1, z) && get(x, surf + 1, z) === AIR) {
        set(x, surf + 1, z, CHEST);
        state.chests.push({ x, y: surf + 1, z, opened: false });
      }
    }
    const islets = [
      { cx: 6, cz: 6, r: 4 },
      { cx: W - 7, cz: 7, r: 4 },
      { cx: W / 2, cz: D - 7, r: 3 },
    ];
    for (const isl of islets) {
      for (let x = isl.cx - isl.r; x <= isl.cx + isl.r; x++)
        for (let z = isl.cz - isl.r; z <= isl.cz + isl.r; z++) {
          const dx = x - isl.cx, dz = z - isl.cz;
          if (dx * dx + dz * dz > isl.r * isl.r) continue;
          const surf = 12 + Math.floor(random() * 2);
          const bottom = surf - 3;
          for (let y = bottom; y <= surf; y++) {
            let id = STONE;
            if (y === surf) id = GRASS;
            else if (y === bottom) id = OBSIDIAN;
            else id = DIRT;
            if (inside(x, y, z)) { set(x, y, z, id); state.totalSolid++; }
          }
          if (random() < 0.3) {
            const y = surf - 1;
            if (inside(x, y, z) && get(x, y, z) === STONE) set(x, y, z, CRYSTALBLUE);
          }
        }
      let cx = isl.cx, cz = isl.cz;
      const targetX = Math.floor(W / 2), targetZ = Math.floor(D / 2);
      while (Math.abs(cx - targetX) > 2 || Math.abs(cz - targetZ) > 2) {
        if (Math.abs(cx - targetX) > Math.abs(cz - targetZ)) cx += (targetX > cx ? 1 : -1);
        else cz += (targetZ > cz ? 1 : -1);
        const surf = heightAt(Math.max(0, Math.min(W - 1, cx)), Math.max(0, Math.min(D - 1, cz)));
        const by = surf + 1;
        if (inside(cx, by, cz)) set(cx, by, cz, PLANKS);
        if (inside(cx, by - 1, cz) && get(cx, by - 1, cz) === AIR) set(cx, by - 1, cz, PLANKS);
      }
      placeChest(isl.cx, isl.cz);
    }

    const wx = 2, wz = Math.floor(D / 2);
    const surfw = heightAt(wx, wz);
    for (let y = surfw; y >= 0; y--) {
      if (inside(wx - 1, y, wz)) set(wx - 1, y, wz, WATER);
    }

    const sx = Math.floor(W * 0.22), sz = Math.floor(D * 0.5);
    state.spawn = { x: sx, y: heightAt(sx, sz) + 2, z: sz };

    for (let i = 0; i < 8; i++) {
      const x = 4 + Math.floor(random() * (W - 8));
      const z = 4 + Math.floor(random() * (D - 8));
      if (zone(x, z) === 'crater') continue;
      placeChest(x, z);
    }

    let ts = 0;
    for (let i = 0; i < cells.length; i++) if (cells[i] !== AIR && cells[i] !== WATER && cells[i] !== LAVA && cells[i] !== FLOWER) ts++;
    state.totalSolid = ts;
  }

  function corruptBlock(x, y, z) {
    if (!inside(x, y, z)) return;
    const id = get(x, y, z);
    if (id === AIR || id === WATER || id === LAVA || id === FLOWER || id === CORRUPTED || id === PURIFIED || id === CRYSTAL || id === CRYSTALBLUE || id === CHEST || id === TOWER) return;
    set(x, y, z, CORRUPTED);
    const key = idx(x, y, z);
    state.corruptCells.add(key);
    state.crumbleTimers.set(key, CRUMBLE_TIME + Math.random() * 4);
  }

  function purifyBlock(x, y, z) {
    if (!inside(x, y, z)) return;
    if (get(x, y, z) === CORRUPTED) {
      set(x, y, z, PURIFIED);
      const key = idx(x, y, z);
      state.corruptCells.delete(key);
      state.crumbleTimers.delete(key);
      state.purifiedCount++;
    }
  }

  function update(dt) {
    state.corruptionTimer += dt;
    if (state.corruptionTimer >= CORRUPT_SPREAD_EVERY) {
      state.corruptionTimer -= CORRUPT_SPREAD_EVERY;
      const current = Array.from(state.corruptCells);
      for (const key of current) {
        const y = Math.floor(key / (W * D));
        const rem = key - y * W * D;
        const z = Math.floor(rem / W);
        const x = rem - z * W;
        const dirs = [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]];
        for (const [dx,dy,dz] of dirs) {
          const nx = x+dx, ny = y+dy, nz = z+dz;
          if (!inside(nx,ny,nz)) continue;
          const id = get(nx,ny,nz);
          if (id === AIR || id === WATER || id === LAVA || id === FLOWER || id === CORRUPTED || id === PURIFIED || id === CRYSTAL || id === CRYSTALBLUE || id === CHEST || id === TOWER) continue;
          let isProtected = false;
          for (const t of state.towers) {
            const dd = Math.hypot(nx - t.x, ny - t.y, nz - t.z);
            if (dd <= TOWER_RADIUS) { isProtected = true; break; }
          }
          if (isProtected) continue;
          if (Math.random() < 0.35) corruptBlock(nx, ny, nz);
        }
      }
    }
    for (const t of state.towers) {
      for (const key of Array.from(state.corruptCells)) {
        const y = Math.floor(key / (W * D));
        const rem = key - y * W * D;
        const z = Math.floor(rem / W);
        const x = rem - z * W;
        const dd = Math.hypot(x - t.x, y - t.y, z - t.z);
        if (dd <= TOWER_RADIUS && Math.random() < 0.02) purifyBlock(x, y, z);
      }
    }
    for (const [key, t] of Array.from(state.crumbleTimers.entries())) {
      const nt = t - dt;
      if (nt <= 0) {
        const y = Math.floor(key / (W * D));
        const rem = key - y * W * D;
        const z = Math.floor(rem / W);
        const x = rem - z * W;
        if (get(x, y, z) === CORRUPTED) set(x, y, z, AIR);
        state.corruptCells.delete(key);
        state.crumbleTimers.delete(key);
      } else {
        state.crumbleTimers.set(key, nt);
      }
    }
  }

  function purifyRadius(cx, cy, cz, r) {
    for (let x = cx - r; x <= cx + r; x++)
      for (let y = cy - r; y <= cy + r; y++)
        for (let z = cz - r; z <= cz + r; z++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 > r * r) continue;
          if (!inside(x, y, z)) continue;
          purifyBlock(x, y, z);
        }
  }

  function corruptionPercent() {
    const total = state.totalSolid || 1;
    return Math.min(100, Math.round((state.corruptCells.size / total) * 100));
  }

  generate();
  const ccx2 = Math.floor(W * 0.65), ccz2 = Math.floor(D * 0.5);
  const surf2 = heightAt(ccx2, ccz2);
  corruptBlock(ccx2, surf2, ccz2);
  corruptBlock(ccx2 + 1, surf2, ccz2);
  corruptBlock(ccx2, surf2, ccz2 + 1);

  return { state, get, set, solid, inside, width: W, depth: D, height: H, zone, heightAt, generate, update, corruptBlock, purifyBlock, purifyRadius, corruptionPercent };
}