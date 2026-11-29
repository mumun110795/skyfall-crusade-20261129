export function createBoss(world) {
  const cx = Math.floor(world.width * 0.65);
  const cz = Math.floor(world.depth * 0.5);
  const surf = world.heightAt(cx, cz);
  const boss = {
    x: cx, y: surf + 1, z: cz,
    hp: 600, maxHp: 600,
    phase: 1,
    weakOpen: false,
    weakTimer: 0,
    attackCooldown: 2,
    meteorCooldown: 4,
    enrage: false,
    dead: false,
    hitFlash: 0,
    meteorList: [],
    slamWave: 0,
  };
  for (let dx = -8; dx <= 8; dx++)
    for (let dz = -8; dz <= 8; dz++) {
      const x = cx + dx, z = cz + dz;
      const s = world.heightAt(x, z);
      for (let y = s - 2; y <= s + 6; y++) {
        if (world.inside(x, y, z)) world.set(x, y, z, 0);
      }
      if (world.inside(x, s, z)) world.set(x, s, z, 10);
    }

  function update(dt, world, player, game) {
    if (boss.dead) return;
    const pb = player.body;
    boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    const dist = Math.hypot(pb.x - boss.x, pb.z - boss.z);
    if (boss.hp < boss.maxHp * 0.66 && boss.phase === 1) { boss.phase = 2; boss.meteorCooldown = 2; }
    if (boss.hp < boss.maxHp * 0.33 && boss.phase === 2) { boss.phase = 3; boss.enrage = true; }

    boss.attackCooldown -= dt;
    if (boss.attackCooldown <= 0) {
      boss.attackCooldown = boss.phase === 3 ? 1.2 : 2.0;
      if (dist < 4) {
        player.body.hp -= boss.phase === 3 ? 28 : 18;
        game.shake = 0.5;
      } else {
        boss.slamWave = 0.6;
        if (dist < 7) player.body.hp -= boss.phase === 3 ? 16 : 10;
      }
    }
    if (boss.phase >= 2) {
      boss.meteorCooldown -= dt;
      if (boss.meteorCooldown <= 0) {
        boss.meteorCooldown = boss.phase === 3 ? 1.8 : 3.0;
        boss.meteorList.push({ x: pb.x + (Math.random() - 0.5) * 3, y: 18, z: pb.z + (Math.random() - 0.5) * 3, vy: -18, life: 2 });
      }
    }
    if (boss.weakOpen) {
      boss.weakTimer -= dt;
      if (boss.weakTimer <= 0) boss.weakOpen = false;
    }
    for (const m of boss.meteorList) {
      m.y += m.vy * dt;
      m.vy += 40 * dt;
      if (m.y <= world.heightAt(Math.floor(m.x), Math.floor(m.z))) {
        const ix = Math.floor(m.x), iz = Math.floor(m.z);
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
          const x = ix + dx, z = iz + dz;
          const s = world.heightAt(x, z);
          for (let y = s - 1; y <= s + 2; y++) {
            if (world.inside(x, y, z) && world.get(x, y, z) !== 10) world.set(x, y, z, AIR);
          }
        }
        if (Math.hypot(pb.x - m.x, pb.z - m.z) < 3) player.body.hp -= 20;
        game.shake = 0.6;
        m.life = 0;
      }
    }
    for (let i = boss.meteorList.length - 1; i >= 0; i--) if (boss.meteorList[i].life <= 0 || boss.meteorList[i].y < -5) boss.meteorList.splice(i, 1);
  }

  function hit(dmg, withCrystal) {
    if (boss.dead) return;
    if (withCrystal) {
      boss.weakOpen = true;
      boss.weakTimer = 3;
    }
    if (boss.weakOpen) boss.hp -= dmg * 2;
    else boss.hp -= dmg * 0.4;
    boss.hitFlash = 0.2;
    if (boss.hp <= 0) { boss.hp = 0; boss.dead = true; }
  }

  return { boss, update, hit };
}