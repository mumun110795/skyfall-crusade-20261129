import { AIR, CHEST, CRYSTAL, CRYSTALBLUE, HOTBAR, PURIFIED, TOWER, VIEW, TOWER_RADIUS, PLAYER } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createEnemies } from './enemies.js';
import { createBoss } from './boss.js';
import { createParticles } from './particles.js';
import { createAudio } from './audio.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const enemies = createEnemies();
  const boss = createBoss(world);
  const particles = createParticles();
  const audio = createAudio();

  const run = {
    mode: MODE_TITLE, time: 0, crystals: 0, enemiesDefeated: 0,
    blocksMined: 0, blocksPlaced: 0, blocksPurified: 0,
    slot: 0, hp: 100, stamina: 100,
    message: '', shake: 0,
    started: false, bossActive: false,
    corruptionHeld: 100,
  };
  const camera = { x: 0, y: 0, shakeX: 0, shakeY: 0, zoom: 1 };

  function populateEnemies() {
    enemies.list.length = 0;
    enemies.projectiles.length = 0;
    for (let i = 0; i < 14; i++) {
      const x = 4 + Math.floor(Math.random() * (world.width - 8));
      const z = 4 + Math.floor(Math.random() * (world.depth - 8));
      if (world.zone(x, z) === 'crater') continue;
      const s = world.heightAt(x, z);
      enemies.spawn('imp', x, s + 1, z);
    }
    for (let i = 0; i < 3; i++) {
      const x = 6 + Math.floor(Math.random() * (world.width - 12));
      const z = 6 + Math.floor(Math.random() * (world.depth - 12));
      if (world.zone(x, z) === 'crater') continue;
      const s = world.heightAt(x, z);
      enemies.spawn('brute', x, s + 1, z);
    }
    for (let i = 0; i < 4; i++) {
      const x = 6 + Math.floor(Math.random() * (world.width - 12));
      const z = 6 + Math.floor(Math.random() * (world.depth - 12));
      if (world.zone(x, z) === 'crater') continue;
      const s = world.heightAt(x, z);
      enemies.spawn('archer', x, s + 1, z);
    }
    for (let i = 0; i < 2; i++) {
      const x = 10 + Math.floor(Math.random() * (world.width - 20));
      const z = 10 + Math.floor(Math.random() * (world.depth - 20));
      if (world.zone(x, z) !== 'temple' && world.zone(x, z) !== 'crater') continue;
      const s = world.heightAt(x, z);
      enemies.spawn('spawner', x, s + 1, z);
    }
  }

  function reset() {
    world.generate();
    const ccx = Math.floor(world.width * 0.65), ccz = Math.floor(world.depth * 0.5);
    const surf = world.heightAt(ccx, ccz);
    world.corruptBlock(ccx, surf, ccz);
    world.corruptBlock(ccx + 1, surf, ccz);
    world.corruptBlock(ccx, surf, ccz + 1);
    Object.assign(boss.boss, { hp: boss.boss.maxHp, phase: 1, dead: false, weakOpen: false, meteorList: [], enrage: false });
    player.body.hp = player.body.maxHp;
    player.body.stamina = player.body.maxStamina;
    const sp = world.state.spawn;
    player.spawn(sp.x, sp.y, sp.z);
    Object.assign(run, {
      time: 0, crystals: 0, enemiesDefeated: 0,
      blocksMined: 0, blocksPlaced: 0, blocksPurified: 0,
      slot: 0, message: '', shake: 0, started: true,
      corruptionHeld: 100,
    });
    camera.zoom = 1;
    populateEnemies();
    follow(1);
  }

  function follow(rate) {
    const b = player.body;
    const tx = (b.x) * 40 - VIEW.width / 2;
    const ty = (b.z) * 20 - VIEW.height / 3;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
  }

  const HW = 20, HH = 10, TH = 20;
  function aimCell(px, py) {
    const z = camera.zoom || 1;
    const hw = HW * z, hh = HH * z, th = TH * z;
    const sx = px - VIEW.width / 2 + camera.x;
    const sy = py - VIEW.height / 3 + camera.y;
    const A = sx / hw;
    let hit = null, place = null;
    for (let y = world.height - 1; y >= 0; y--) {
      const C = (sy + y * th) / hh;
      const x = Math.round((A + C) / 2);
      const zc = Math.round((C - A) / 2);
      if (!world.inside(x, y, zc)) continue;
      const id = world.get(x, y, zc);
      if (id !== AIR && id !== 11 && id !== 12 && id !== 14) {
        hit = { x, y, z: zc };
        break;
      } else {
        if (!place) place = { x, y, z: zc };
      }
    }
    if (!place && hit) place = { x: hit.x, y: hit.y + 1, z: hit.z };
    return { hit, place };
  }

  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    const mult = (boss.boss.phase === 3) ? 2.0 : 1.0;
    world.update(dt * mult);
    const res = player.update(dt, controls.moveX, controls.moveZ, controls.jump, controls.dash);
    if (res === 'void' || res === 'lava') {
      run.mode = MODE_LOST;
      run.message = res === 'void' ? 'Fell into the void' : 'Burned in lava';
      return;
    }
    if (player.body.hp <= 0) {
      run.mode = MODE_LOST;
      run.message = 'You have fallen';
      return;
    }
    run.hp = Math.round(player.body.hp);
    run.stamina = Math.round(player.body.stamina);
    if (controls.dash && player.body.stamina > 25) audio.dash();

    if (controls.slot >= 0 && controls.slot < HOTBAR.length) run.slot = controls.slot;

    const { hit, place } = aimCell(controls.mouse.x, controls.mouse.y);
    if (controls.purify) {
      if (player.body.stamina >= 20) {
        player.body.stamina -= 20;
        world.purifyRadius(Math.floor(player.body.x), Math.floor(player.body.y + 1), Math.floor(player.body.z), PURIFY_RADIUS);
        particles.emit(player.body.x + 0.3, player.body.y + 1, player.body.z + 0.3, '#f2c230', 20, 5);
        audio.purify();
        run.blocksPurified += 5;
      }
    }

    const clicks = controls.clicks;
    if (clicks.attack || clicks.dig) {
      let attacked = false;
      let nearest = -1, ndist = 4;
      for (let i = 0; i < enemies.list.length; i++) {
        const e = enemies.list[i];
        if (e.dead) continue;
        const d = Math.hypot(e.x - (player.body.x + 0.3), e.z - (player.body.z + 0.3));
        if (d < ndist) { ndist = d; nearest = i; }
      }
      const bd = Math.hypot(boss.boss.x - (player.body.x + 0.3), boss.boss.z - (player.body.z + 0.3));
      if (nearest >= 0 && ndist <= 3.5) {
        enemies.damageEnemy(nearest, 25, run);
        audio.hit();
        const e = enemies.list[nearest];
        if (e) particles.emit(e.x, e.y + 1, e.z, '#ff6a6a', 10, 4);
        attacked = true;
      } else if (bd <= 6) {
        const withCrystal = run.crystals > 0;
        boss.hit(20, withCrystal);
        audio.hit();
        particles.emit(boss.boss.x, boss.boss.y + 4, boss.boss.z, '#f2c230', 14, 5);
        attacked = true;
      }
      if (!attacked && hit) {
        if (player.reaches(hit.x, hit.y, hit.z)) {
          const id = world.get(hit.x, hit.y, hit.z);
          if (id !== AIR && id !== 11 && id !== 12) {
            world.set(hit.x, hit.y, hit.z, AIR);
            run.blocksMined++;
            if (id === CRYSTAL || id === CRYSTALBLUE) run.crystals++;
            if (id === CHEST) { run.crystals += 3; }
            if (id === CORRUPTED) run.blocksPurified++;
            particles.emit(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, '#aaa', 6, 3);
            audio.beep(180, 0.05, 'square', 0.04);
          }
        }
      }
    }
    if (clicks.place) {
      const id = HOTBAR[run.slot];
      const target = place || hit;
      if (target && player.reaches(target.x, target.y, target.z) && !player.overlaps(target.x, target.y, target.z)) {
        if (world.get(target.x, target.y, target.z) === AIR) {
          world.set(target.x, target.y, target.z, id);
          if (id === TOWER) world.state.towers.push({ x: target.x, y: target.y, z: target.z });
          run.blocksPlaced++;
          audio.beep(260, 0.04, 'triangle', 0.04);
        }
      }
    }

    enemies.update(dt, world, player, run);
    boss.update(dt, world, player, run);
    if (boss.boss.dead && run.mode === MODE_PLAY) {
      run.enemiesDefeated++;
      run.mode = MODE_WON;
      run.message = 'Malgrath falls!';
    }
    particles.update(dt);
    run.shake = Math.max(0, run.shake - dt * 2);
    if (run.shake > 0) {
      camera.shakeX = (Math.random() - 0.5) * run.shake * 10;
      camera.shakeY = (Math.random() - 0.5) * run.shake * 10;
    } else { camera.shakeX = 0; camera.shakeY = 0; }
    run.corruptionHeld = 100 - world.corruptionPercent();
    follow(0.12);
    camera.x = Math.max(0, Math.min(world.width * 40 - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.depth * 20 - VIEW.height, camera.y));
  }

  const gameObj = { world, player, run, camera, enemies, boss, particles, audio, reset, step, follow, aimCell };
  // fix damageEnemy closure to use run (already passed)
  return gameObj;
}