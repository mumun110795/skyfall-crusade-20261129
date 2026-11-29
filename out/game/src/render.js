import { AIR, BLOCKS, HOTBAR, PLAYER, VIEW, WORLD, LAVA, WATER, CORRUPTED, PURIFIED, CRYSTAL, CRYSTALBLUE, TOWER } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export function formatTime(s) { const sec = Math.floor(s); return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`; }

export function createRenderer(canvas) {
  canvas.width = VIEW.width; canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  function zoomCam(camera) { return camera.zoom || 1; }
  function HW(camera) { return 20 * zoomCam(camera); }
  function HH(camera) { return 10 * zoomCam(camera); }
  function TH(camera) { return 20 * zoomCam(camera); }

  function project(x, y, z, camera) {
    const hw = HW(camera), hh = HH(camera), th = TH(camera);
    return {
      x: (x - z) * hw + VIEW.width / 2 - camera.x + (camera.shakeX || 0),
      y: (x + z) * hh - y * th + VIEW.height / 3 - camera.y + (camera.shakeY || 0),
    };
  }

  function blockColor(id, t) {
    if (id === CORRUPTED) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 4);
      return pulse > 0.5 ? '#4a1a5a' : '#2a0a3a';
    }
    if (id === PURIFIED) return '#f2c230';
    return BLOCKS[id].color || '#888';
  }

  function drawCube(x, y, z, id, camera, t) {
    const hw = HW(camera), hh = HH(camera), th = TH(camera);
    const c0 = project(x, y, z, camera);
    const c1 = project(x + 1, y, z, camera);
    const c2 = project(x + 1, y, z + 1, camera);
    const c3 = project(x, y, z + 1, camera);
    const t0 = project(x, y + 1, z, camera);
    const t1 = project(x + 1, y + 1, z, camera);
    const t2 = project(x + 1, y + 1, z + 1, camera);
    const t3 = project(x, y + 1, z + 1, camera);
    const color = blockColor(id, t);
    g.beginPath();
    g.moveTo(t0.x, t0.y); g.lineTo(t1.x, t1.y); g.lineTo(t2.x, t2.y); g.lineTo(t3.x, t3.y); g.closePath();
    g.fillStyle = color; g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.stroke();
    g.beginPath();
    g.moveTo(c0.x, c0.y); g.lineTo(t0.x, t0.y); g.lineTo(t3.x, t3.y); g.lineTo(c3.x, c3.y); g.closePath();
    g.fillStyle = color; g.fill();
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill();
    g.beginPath();
    g.moveTo(c1.x, c1.y); g.lineTo(t1.x, t1.y); g.lineTo(t2.x, t2.y); g.lineTo(c2.x, c2.y); g.closePath();
    g.fillStyle = color; g.fill();
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fill();
    if (id === PURIFIED || id === CRYSTAL || id === CRYSTALBLUE || id === TOWER) {
      g.save();
      g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 3);
      g.fillStyle = id === PURIFIED ? '#f2c230' : (id === TOWER ? '#d4a017' : '#43d1e0');
      g.beginPath();
      g.moveTo(t0.x, t0.y); g.lineTo(t1.x, t1.y); g.lineTo(t2.x, t2.y); g.lineTo(t3.x, t3.y); g.closePath();
      g.fill();
      g.restore();
    }
    if (id === CORRUPTED) {
      g.save();
      g.globalAlpha = 0.3 + 0.3 * Math.sin(t * 5);
      g.fillStyle = '#8a2aff';
      g.beginPath();
      g.moveTo(t0.x, t0.y); g.lineTo(t1.x, t1.y); g.lineTo(t2.x, t2.y); g.lineTo(t3.x, t3.y); g.closePath();
      g.fill();
      g.restore();
    }
  }

  function drawColoredCube(x, y, z, color, camera, t, alpha = 1) {
    const c0 = project(x, y, z, camera);
    const c1 = project(x + 1, y, z, camera);
    const c2 = project(x + 1, y, z + 1, camera);
    const c3 = project(x, y, z + 1, camera);
    const t0 = project(x, y + 1, z, camera);
    const t1 = project(x + 1, y + 1, z, camera);
    const t2 = project(x + 1, y + 1, z + 1, camera);
    const t3 = project(x, y + 1, z + 1, camera);
    g.globalAlpha = alpha;
    g.beginPath(); g.moveTo(t0.x,t0.y); g.lineTo(t1.x,t1.y); g.lineTo(t2.x,t2.y); g.lineTo(t3.x,t3.y); g.closePath();
    g.fillStyle = color; g.fill();
    g.beginPath(); g.moveTo(c0.x,c0.y); g.lineTo(t0.x,t0.y); g.lineTo(t3.x,t3.y); g.lineTo(c3.x,c3.y); g.closePath();
    g.fillStyle = color; g.fill(); g.fillStyle='rgba(0,0,0,0.3)'; g.fill();
    g.beginPath(); g.moveTo(c1.x,c1.y); g.lineTo(t1.x,t1.y); g.lineTo(t2.x,t2.y); g.lineTo(c2.x,c2.y); g.closePath();
    g.fillStyle = color; g.fill(); g.fillStyle='rgba(0,0,0,0.2)'; g.fill();
    g.globalAlpha = 1;
  }

  function drawHero(game) {
    const b = game.player.body;
    const x = Math.floor(b.x), y = Math.floor(b.y), z = Math.floor(b.z);
    drawColoredCube(x, y, z, '#8b5a2b', game.camera, game.run.time);
    drawColoredCube(x, y + 1, z, '#f2d14b', game.camera, game.run.time);
    drawColoredCube(x, y + 2, z, '#f5e6a3', game.camera, game.run.time);
  }

  function drawEnemies(game) {
    for (const e of game.enemies.list) {
      if (e.dead) continue;
      const color = e.type === 'imp' ? '#c23a3a' : e.type === 'brute' ? '#6a1a1a' : e.type === 'archer' ? '#7a3aa0' : '#5a4a3a';
      const h = Math.ceil(e.h);
      const w = e.type === 'brute' ? 2 : 1;
      for (let yy = 0; yy < h; yy++) {
        for (let dx = 0; dx < w; dx++) {
          for (let dz = 0; dz < w; dz++) {
            if (w > 1 && yy > 0 && yy < h - 1 && dx === 1 && dz === 1) continue;
            drawColoredCube(Math.floor(e.x) + dx, Math.floor(e.y) + yy, Math.floor(e.z) + dz, color, game.camera, game.run.time, e.hitFlash > 0 ? 0.6 : 1);
          }
        }
      }
      if (e.type === 'spawner') {
        drawColoredCube(Math.floor(e.x) + 1, Math.floor(e.y), Math.floor(e.z), '#3a2a1a', game.camera, game.run.time);
      }
    }
    for (const p of game.enemies.projectiles) {
      drawColoredCube(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z), '#ff8a3a', game.camera, game.run.time);
    }
  }

  function drawBoss(game) {
    const b = game.boss.boss;
    if (b.dead) return;
    const cx = Math.floor(b.x), cz = Math.floor(b.z), baseY = Math.floor(b.y);
    const color = b.hitFlash > 0 ? '#ffffff' : '#1a0a1a';
    const t = game.run.time;
    // legs
    for (let yy = 0; yy < 3; yy++) {
      drawColoredCube(cx - 2, baseY + yy, cz, color, game.camera, t);
      drawColoredCube(cx - 2, baseY + yy, cz + 1, color, game.camera, t);
      drawColoredCube(cx + 1, baseY + yy, cz, color, game.camera, t);
      drawColoredCube(cx + 1, baseY + yy, cz + 1, color, game.camera, t);
    }
    // torso (wide)
    for (let yy = 3; yy < 8; yy++) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -1; dz <= 2; dz++) {
          if (dx === 0 && dz === 0 && yy >= 4 && yy <= 6) continue; // hollow for core
          drawColoredCube(cx + dx, baseY + yy, cz + dz, color, game.camera, t);
        }
      }
    }
    // arms
    for (let yy = 4; yy < 7; yy++) {
      drawColoredCube(cx - 3, baseY + yy, cz, color, game.camera, t);
      drawColoredCube(cx - 3, baseY + yy, cz + 1, color, game.camera, t);
      drawColoredCube(cx + 3, baseY + yy, cz, color, game.camera, t);
      drawColoredCube(cx + 3, baseY + yy, cz + 1, color, game.camera, t);
    }
    // hands
    drawColoredCube(cx - 3, baseY + 3, cz, color, game.camera, t);
    drawColoredCube(cx + 3, baseY + 3, cz, color, game.camera, t);
    // head
    for (let yy = 8; yy < 11; yy++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = 0; dz <= 1; dz++) {
          drawColoredCube(cx + dx, baseY + yy, cz + dz, color, game.camera, t);
        }
      }
    }
    // horns
    drawColoredCube(cx - 2, baseY + 11, cz, '#4a2a0a', game.camera, t);
    drawColoredCube(cx - 2, baseY + 12, cz, '#4a2a0a', game.camera, t);
    drawColoredCube(cx + 2, baseY + 11, cz + 1, '#4a2a0a', game.camera, t);
    drawColoredCube(cx + 2, baseY + 12, cz + 1, '#4a2a0a', game.camera, t);
    // eyes (glowing orange, bigger)
    g.save();
    const eyeL = project(cx - 1, baseY + 9, cz - 0.1, game.camera);
    const eyeR = project(cx + 1, baseY + 9, cz - 0.1, game.camera);
    g.fillStyle = '#ff8a1a'; g.globalAlpha = 0.95;
    g.fillRect(eyeL.x - 6, eyeL.y - 6, 12, 10);
    g.fillRect(eyeR.x - 6, eyeR.y - 6, 12, 10);
    g.fillStyle = '#ffff6a'; g.globalAlpha = 0.7;
    g.fillRect(eyeL.x - 3, eyeL.y - 3, 6, 5);
    g.fillRect(eyeR.x - 3, eyeR.y - 3, 6, 5);
    g.restore();
    // chest core (glowing gold crystal)
    const corePulse = 0.6 + 0.4 * Math.sin(t * 4);
    g.save();
    g.globalAlpha = corePulse;
    const core = project(cx, baseY + 5, cz - 0.5, game.camera);
    g.fillStyle = '#f2c230';
    g.beginPath(); g.arc(core.x, core.y, 14, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.5;
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(core.x, core.y, 8, 0, Math.PI * 2); g.fill();
    g.restore();
    if (b.weakOpen) {
      const wp = project(cx, baseY + 5, cz - 1, game.camera);
      g.save();
      g.globalAlpha = 0.9;
      g.fillStyle = '#43d1e0';
      g.beginPath(); g.arc(wp.x, wp.y, 18, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    for (const m of b.meteorList) {
      drawColoredCube(Math.floor(m.x), Math.floor(m.y), Math.floor(m.z), '#ff6a1a', game.camera, game.run.time);
    }
  }

  function drawParticles(game) {
    for (const p of game.particles.list) {
      const pr = project(p.x, p.y, p.z, game.camera);
      g.fillStyle = p.color;
      g.globalAlpha = Math.max(0, p.life);
      g.fillRect(pr.x - 2, pr.y - 2, 4, 4);
      g.globalAlpha = 1;
    }
  }

  function drawHud(game) {
    const { run, player } = game;
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(20, 20, 220, 18);
    g.fillStyle = '#e2541c';
    g.fillRect(20, 20, 220 * (player.body.hp / player.body.maxHp), 18);
    g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(20, 20, 220, 18);
    g.fillStyle = '#fff'; g.font = `bold 12px ${FONT}`; g.textAlign = 'left';
    g.fillText(`HP ${Math.round(player.body.hp)}/${player.body.maxHp}`, 24, 34);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(20, 44, 220, 12);
    g.fillStyle = '#43d1e0';
    g.fillRect(20, 44, 220 * (player.body.stamina / player.body.maxStamina), 12);
    g.strokeStyle = '#fff'; g.strokeRect(20, 44, 220, 12);
    g.fillStyle = '#fff'; g.font = `bold 16px ${FONT}`;
    g.fillText(`Crystals: ${run.crystals}`, 20, 78);
    g.fillText(`Time ${formatTime(run.time)}`, 20, 100);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(VIEW.width - 260, 20, 240, 18);
    g.fillStyle = '#8a2aff';
    g.fillRect(VIEW.width - 260, 20, 240 * (1 - run.corruptionHeld / 100), 18);
    g.strokeStyle = '#fff'; g.strokeRect(VIEW.width - 260, 20, 240, 18);
    g.fillStyle = '#fff'; g.font = `bold 12px ${FONT}`; g.textAlign = 'center';
    g.fillText(`Corruption ${100 - run.corruptionHeld}%  (Held ${run.corruptionHeld}%)`, VIEW.width - 140, 34);
    HOTBAR.forEach((id, i) => {
      const x = VIEW.width / 2 - (HOTBAR.length * 64) / 2 + i * 64;
      const y = VIEW.height - 72;
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(x, y, 56, 56);
      g.fillStyle = BLOCKS[id].color || '#888';
      g.fillRect(x + 14, y + 10, 28, 28);
      g.strokeStyle = i === run.slot ? '#f2c230' : '#555';
      g.lineWidth = 3;
      g.strokeRect(x, y, 56, 56);
      g.fillStyle = '#fff';
      g.font = `12px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(String(i + 1), x + 8, y + 14);
    });
    if (run.message) {
      g.textAlign = 'center'; g.font = `bold 20px ${FONT}`; g.fillStyle = '#fff';
      g.fillText(run.message, VIEW.width / 2, 110);
    }
    const bossNear = game.boss && !game.boss.boss.dead && Math.hypot(game.player.body.x - game.boss.boss.x, game.player.body.z - game.boss.boss.z) < 25 && (new URLSearchParams(window.location.search).get('shot') === 'boss' || game.world.zone(Math.floor(game.player.body.x), Math.floor(game.player.body.z)) === 'crater');
    if (bossNear) {
      const b = game.boss.boss;
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(VIEW.width / 2 - 200, 50, 400, 16);
      g.fillStyle = '#ff2a2a';
      g.fillRect(VIEW.width / 2 - 200, 50, 400 * (b.hp / b.maxHp), 16);
      g.strokeStyle = '#fff'; g.strokeRect(VIEW.width / 2 - 200, 50, 400, 16);
      g.fillStyle = '#fff'; g.font = `bold 12px ${FONT}`; g.textAlign = 'center';
      g.fillText(`MALGRATH  Phase ${b.phase}`, VIEW.width / 2, 46);
    }
  }

  function card(lines) {
    g.fillStyle = 'rgba(0,0,0,0.65)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.textAlign = 'center';
    lines.forEach(([text, size, y, color]) => {
      g.fillStyle = color || '#fff';
      g.font = `${size >= 40 ? 'bold ' : ''}${size}px ${FONT}`;
      g.fillText(text, VIEW.width / 2, y);
    });
  }

  function draw(game, mouse, best) {
    const t = game.run.time || 0;
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, '#ff8a6a');
    grad.addColorStop(0.4, '#f2c230');
    grad.addColorStop(0.7, '#6a9fd0');
    grad.addColorStop(1, '#2a4a7a');
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    g.fillStyle = 'rgba(255,255,255,0.35)';
    const ct = t * 8;
    for (let i = 0; i < 8; i++) {
      const cx = (i * 180 + ct) % (VIEW.width + 200) - 100;
      const cy = 60 + (i * 47) % 200;
      g.fillRect(cx, cy, 120 + i * 20, 24);
      g.fillRect(cx + 30, cy - 12, 80, 20);
    }
    g.fillStyle = 'rgba(255,255,255,0.2)';
    for (let i = 0; i < 6; i++) {
      const cx = (i * 220 - ct * 0.5) % (VIEW.width + 200);
      const cy = VIEW.height - 80 - (i * 30) % 60;
      g.fillRect(cx, cy, 160, 18);
    }

    const blocks = [];
    const { world, camera } = game;
    for (let x = 0; x < world.width; x++) {
      for (let z = 0; z < world.depth; z++) {
        for (let y = 0; y < world.height; y++) {
          const id = world.get(x, y, z);
          if (id === AIR) continue;
          const p = project(x + 0.5, y + 0.5, z + 0.5, camera);
          if (p.x < -100 || p.x > VIEW.width + 100 || p.y < -100 || p.y > VIEW.height + 100) continue;
          blocks.push({ x, y, z, id, depth: x + z + y * 0.5 });
        }
      }
    }
    blocks.sort((a, b) => a.depth - b.depth);
    for (const b of blocks) drawCube(b.x, b.y, b.z, b.id, camera, t);

    drawParticles(game);
    drawHero(game);
    drawEnemies(game);
    drawBoss(game);

    const { run } = game;
    if (run.mode === MODE_PLAY) {
      drawHud(game);
    } else if (run.mode === MODE_TITLE) {
      card([
        ['SKYFALL CRUSADE', 64, 230, '#f2c230'],
        ['The sky has cracked. Malgrath has risen.', 22, 290, '#fff'],
        ['Purify the floating island before it crumbles into the void.', 18, 320, '#ddd'],
        ['WASD move, Space jump, Shift dash, F Purify Pulse, 1-9 hotbar', 18, 360, '#ddd'],
        ['Left click mine/attack, right click place', 18, 385, '#ddd'],
        ['Press Space or click to begin', 24, 450, '#f2c230'],
      ]);
    } else if (run.mode === MODE_PAUSED) {
      drawHud(game);
      card([['Paused', 48, 330], ['Press P or Space to continue', 22, 380]]);
    } else if (run.mode === MODE_WON) {
      card([
        ['VICTORY', 64, 200, '#f2c230'],
        ['Malgrath has fallen. The island is purified.', 22, 260, '#fff'],
        [`Time ${formatTime(run.time)}`, 26, 310, '#fff'],
        [`Blocks mined ${run.blocksMined}   placed ${run.blocksPlaced}   purified ${run.blocksPurified}`, 18, 350, '#ddd'],
        [`Enemies defeated ${run.enemiesDefeated}   Crystals ${run.crystals}`, 18, 380, '#ddd'],
        [`Corruption held ${run.corruptionHeld}%`, 18, 410, '#ddd'],
        ['Press Space to play again', 22, 470, '#f2c230'],
      ]);
    } else if (run.mode === MODE_LOST) {
      card([
        [run.message || 'Defeated', 48, 260, '#ff6a6a'],
        [`Time ${formatTime(run.time)}   Crystals ${run.crystals}`, 22, 320, '#fff'],
        ['Press Space to try again', 22, 400, '#f2c230'],
      ]);
    }
  }

  return { draw };
}