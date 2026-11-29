import { MODE_PLAY, MODE_TITLE } from './game.js';

export function stageShot(name, game) {
  game.reset();
  if (name === 'title') {
    game.run.mode = MODE_TITLE;
    game.camera.zoom = 1;
    game.camera.x = 0;
    game.camera.y = 0;
    return;
  }
  game.run.mode = MODE_PLAY;
  // move hero to a good spot
  const sp = game.world.state.spawn;
  game.player.spawn(sp.x, sp.y, sp.z);

  if (name === 'island') {
    game.camera.zoom = 0.45;
    game.camera.x = 0;
    game.camera.y = 0;
    game.world.corruptBlock(Math.floor(game.world.width*0.5), game.world.heightAt(Math.floor(game.world.width*0.5), Math.floor(game.world.depth*0.5)), Math.floor(game.world.depth*0.5));
    return;
  }

  if (name === 'battle') {
    // find a flat open meadow patch with no trees/crystals/blocks within 3 tiles
    const W = game.world.width, D = game.world.depth;
    let bx = -1, bz = -1, bs = -1;
    outer: for (let x = 4; x < W - 4; x++) {
      for (let z = 4; z < D - 4; z++) {
        if (game.world.zone(x, z) !== 'meadow') continue;
        const s = game.world.heightAt(x, z);
        let ok = true;
        for (let dx = -3; dx <= 3 && ok; dx++) {
          for (let dz = -3; dz <= 3 && ok; dz++) {
            const xx = x + dx, zz = z + dz;
            if (!game.world.inside(xx, 0, zz)) { ok = false; break; }
            if (game.world.heightAt(xx, zz) !== s) { ok = false; break; }
            for (let y = s + 1; y <= s + 4; y++) {
              if (game.world.get(xx, y, zz) !== 0) { ok = false; break; }
            }
            if (!ok) break;
          }
        }
        if (ok) { bx = x; bz = z; bs = s; break outer; }
      }
    }
    if (bx < 0) { bx = Math.floor(W * 0.2); bz = Math.floor(D * 0.5); bs = game.world.heightAt(bx, bz); }
    // clear any stray blocks above the patch
    for (let dx = -3; dx <= 3; dx++)
      for (let dz = -3; dz <= 3; dz++)
        for (let y = bs + 1; y <= bs + 6; y++)
          if (game.world.inside(bx + dx, y, bz + dz)) game.world.set(bx + dx, y, bz + dz, 0);
    const x = bx, z = bz, s = bs;
    game.player.spawn(x, s + 2, z);
    // enemies: 3 bright-red imps and 1 large dark-red brute within 2 tiles
    game.enemies.list.length = 0;
    game.enemies.spawn('imp', x + 1, s + 1, z);
    game.enemies.spawn('imp', x - 1, s + 1, z + 1);
    game.enemies.spawn('imp', x, s + 1, z - 1);
    game.enemies.spawn('brute', x + 2, s + 1, z);
    game.camera.zoom = 1.5;
    const hw = 20 * game.camera.zoom, hh = 10 * game.camera.zoom, th = 20 * game.camera.zoom;
    const fx = x + 0.5, fz = z + 0.5, fy = s + 1;
    game.camera.x = (fx - fz) * hw;
    game.camera.y = (fx + fz) * hh - fy * th;
    for (let i = 0; i < 5; i++) game.step(1/60, { moveX:0, moveZ:0, jump:false, dash:false, slot:-1, clicks:{dig:false,place:false,attack:false}, mouse:{x:640,y:360}, purify:false });
    return;
  }

  if (name === 'boss') {
    const bx = Math.floor(game.world.width * 0.65);
    const bz = Math.floor(game.world.depth * 0.5);
    const bs = game.world.heightAt(bx, bz);
    // hero 3 tiles in front of boss (toward the camera)
    const hx = bx - 3;
    const hz = bz;
    const hs = game.world.heightAt(hx, hz);
    game.player.spawn(hx, hs + 2, hz);
    game.boss.boss.hp = 260;
    game.boss.boss.phase = 2;
    game.boss.boss.meteorList = [];
    game.camera.zoom = 1.0;
    const hw = 20 * game.camera.zoom, hh = 10 * game.camera.zoom, th = 20 * game.camera.zoom;
    const fx = bx + 0.5, fz = bz + 0.5, fy = bs + 6;
    game.camera.x = (fx - fz) * hw;
    game.camera.y = (fx + fz) * hh - fy * th;
    for (let i = 0; i < 5; i++) game.step(1/60, { moveX:0, moveZ:0, jump:false, dash:false, slot:-1, clicks:{dig:false,place:false,attack:false}, mouse:{x:640,y:360}, purify:false });
    return;
  }
}