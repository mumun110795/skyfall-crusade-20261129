export function createParticles() {
  const list = [];
  function emit(x, y, z, color, count = 8, speed = 4) {
    for (let i = 0; i < count; i++) {
      list.push({ x, y, z, vx: (Math.random() - 0.5) * speed, vy: Math.random() * speed, vz: (Math.random() - 0.5) * speed, life: 0.6 + Math.random() * 0.4, color, size: 0.08 + Math.random() * 0.12 });
    }
  }
  function update(dt) {
    for (const p of list) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy -= 12 * dt;
      p.life -= dt;
    }
    for (let i = list.length - 1; i >= 0; i--) if (list[i].life <= 0) list.splice(i, 1);
  }
  return { list, emit, update };
}