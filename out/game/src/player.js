import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, onGround: false, facing: 1, facingZ: 0, hp: 100, maxHp: 100, stamina: 100, maxStamina: 100, dashCooldown: 0 };

  function spawn(x, y, z) {
    body.x = x; body.y = y; body.z = z;
    body.vx = 0; body.vy = 0; body.vz = 0;
    body.onGround = false;
  }

  function solidAt(x, y, z) {
    const x0 = Math.floor(x), x1 = Math.floor(x + PLAYER.w - 1e-4);
    const y0 = Math.floor(y), y1 = Math.floor(y + PLAYER.h - 1e-4);
    const z0 = Math.floor(z), z1 = Math.floor(z + PLAYER.d - 1e-4);
    for (let yy = y0; yy <= y1; yy++)
      for (let xx = x0; xx <= x1; xx++)
        for (let zz = z0; zz <= z1; zz++)
          if (world.solid(xx, yy, zz)) return true;
    return false;
  }

  function update(dt, moveX, moveZ, jump, dash) {
    body.stamina = Math.min(body.maxStamina, body.stamina + 18 * dt);
    body.dashCooldown = Math.max(0, body.dashCooldown - dt);

    let speed = PLAYER.speed;
    if (dash && body.stamina >= 25 && body.dashCooldown <= 0) {
      speed *= 2.2;
      body.stamina -= 25;
      body.dashCooldown = 0.6;
    }

    const len = Math.hypot(moveX, moveZ);
    let mx = moveX, mz = moveZ;
    if (len > 1) { mx /= len; mz /= len; }
    body.vx = mx * speed;
    body.vz = mz * speed;
    if (mx !== 0 || mz !== 0) {
      body.facing = mx !== 0 ? (mx > 0 ? 1 : -1) : body.facing;
      if (mz !== 0) body.facingZ = mz > 0 ? 1 : -1;
    }

    if (jump && body.onGround) { body.vy = -PLAYER.jump; body.onGround = false; }
    body.vy = Math.min(body.vy + PLAYER.gravity * dt, 30);

    let nx = body.x + body.vx * dt;
    if (!solidAt(nx, body.y, body.z)) body.x = nx; else body.vx = 0;
    let nz = body.z + body.vz * dt;
    if (!solidAt(body.x, body.y, nz)) body.z = nz; else body.vz = 0;
    let ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!solidAt(body.x, ny, body.z)) body.y = ny;
    else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.h) - PLAYER.h - 0.001;
        body.onGround = true;
      } else {
        body.y = Math.ceil(ny);
      }
      body.vy = 0;
    }
    if (solidAt(body.x, body.y, body.z)) body.y -= 0.1;
    if (body.y < -5) return 'void';
    const fx = Math.floor(body.x + PLAYER.w / 2);
    const fy = Math.floor(body.y + 0.1);
    const fz = Math.floor(body.z + PLAYER.d / 2);
    if (world.get(fx, fy, fz) === 11) return 'lava';
    return null;
  }

  function reaches(bx, by, bz) {
    const mx = body.x + PLAYER.w / 2;
    const my = body.y + PLAYER.h / 2;
    const mz = body.z + PLAYER.d / 2;
    return Math.hypot(bx + 0.5 - mx, by + 0.5 - my, bz + 0.5 - mz) <= PLAYER.reach;
  }

  function overlaps(bx, by, bz) {
    return bx + 1 > body.x && bx < body.x + PLAYER.w &&
           by + 1 > body.y && by < body.y + PLAYER.h &&
           bz + 1 > body.z && bz < body.z + PLAYER.d;
  }

  return { body, spawn, update, reaches, overlaps, solidAt };
}