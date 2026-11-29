import { AIR } from './config.js';

export function createEnemies() {
  const list = [];
  const projectiles = [];

  function spawn(type, x, y, z) {
    const base = {
      imp: { hp: 18, speed: 3.2, dmg: 8, h: 1.6, w: 0.6 },
      brute: { hp: 90, speed: 1.4, dmg: 22, h: 2.8, w: 1.0 },
      archer: { hp: 28, speed: 1.8, dmg: 12, h: 1.8, w: 0.6 },
      spawner: { hp: 60, speed: 0, dmg: 0, h: 1.4, w: 1.2 },
    }[type];
    list.push({ type, x, y, z, vx: 0, vz: 0, hp: base.hp, maxHp: base.hp, speed: base.speed, dmg: base.dmg, h: base.h, w: base.w, cooldown: Math.random() * 2, hitFlash: 0, dead: false });
  }

  function update(dt, world, player, game) {
    const pb = player.body;
    for (const e of list) {
      if (e.dead) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      const dx = pb.x + 0.3 - e.x;
      const dz = pb.z + 0.3 - e.z;
      const dist = Math.hypot(dx, dz);
      if (e.type === 'spawner') {
        e.cooldown -= dt;
        if (e.cooldown <= 0) {
          e.cooldown = 4;
          spawn('imp', e.x + 1, e.y, e.z);
          spawn('imp', e.x - 1, e.y, e.z);
        }
        continue;
      }
      if (e.type === 'archer') {
        if (dist > 9) { e.x += (dx / (dist || 1)) * e.speed * dt; e.z += (dz / (dist || 1)) * e.speed * dt; }
        else if (dist < 5) { e.x -= (dx / (dist || 1)) * e.speed * dt; e.z -= (dz / (dist || 1)) * e.speed * dt; }
        e.cooldown -= dt;
        if (e.cooldown <= 0 && dist < 14) {
          e.cooldown = 1.6;
          const nd = Math.hypot(dx, dz) || 1;
          projectiles.push({ x: e.x, y: e.y + 1.2, z: e.z, vx: (dx / nd) * 12, vz: (dz / nd) * 12, vy: 0, life: 3, dmg: e.dmg });
        }
        continue;
      }
      if (dist > 0.8) {
        e.x += (dx / (dist || 1)) * e.speed * dt;
        e.z += (dz / (dist || 1)) * e.speed * dt;
      }
      e.cooldown -= dt;
      if (dist < 1.4 && e.cooldown <= 0) {
        e.cooldown = e.type === 'brute' ? 2.0 : 0.9;
        if (e.type === 'brute') {
          if (Math.hypot(pb.x - e.x, pb.z - e.z) < 3.5) {
            player.body.hp -= e.dmg;
            game.shake = 0.4;
          }
        } else {
          if (Math.hypot(pb.x - e.x, pb.z - e.z) < 1.6) player.body.hp -= e.dmg;
        }
      }
    }
    for (const p of projectiles) {
      p.x += p.vx * dt; p.z += p.vz * dt; p.life -= dt;
      const bx = Math.floor(p.x), by = Math.floor(p.y), bz = Math.floor(p.z);
      if (world.solid(bx, by, bz)) {
        if (world.get(bx, by, bz) !== AIR && world.get(bx, by, bz) !== 10) {
          world.set(bx, by, bz, AIR);
        }
        p.life = 0;
      }
      if (Math.hypot(p.x - (pb.x + 0.3), p.z - (pb.z + 0.3)) < 0.6 && Math.abs(p.y - (pb.y + 1)) < 1.2) {
        player.body.hp -= p.dmg;
        p.life = 0;
      }
    }
    for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].life <= 0) projectiles.splice(i, 1);
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].dead) {
        game.crystals += list[i].type === 'brute' ? 3 : 1;
        if (list[i].type === 'spawner') {
          world.purifyRadius(Math.floor(list[i].x), Math.floor(list[i].y), Math.floor(list[i].z), 6);
        }
        list.splice(i, 1);
      }
    }
  }

  function damageEnemy(i, dmg, run) {
    const e = list[i];
    if (!e || e.dead) return;
    e.hp -= dmg;
    e.hitFlash = 0.15;
    if (e.hp <= 0) { e.dead = true; if (run) run.enemiesDefeated++; }
  }

  return { list, projectiles, spawn, update, damageEnemy };
}