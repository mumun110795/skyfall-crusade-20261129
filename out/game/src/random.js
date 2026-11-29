export function createRandom(seed) {
  let a = (seed | 0) || 1;
  const rng = function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const perm = new Uint8Array(512);
  const base = new Float32Array(256);
  for (let i = 0; i < 256; i++) { base[i] = rng(); perm[i] = i; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  rng.noise2d = function noise2d(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf), v = fade(yf);
    const a = perm[X] + Y;
    const b = perm[X + 1] + Y;
    const aa = perm[a & 255];
    const ab = perm[(a + 1) & 255];
    const ba = perm[b & 255];
    const bb = perm[(b + 1) & 255];
    const v00 = base[aa % 256];
    const v10 = base[ba % 256];
    const v01 = base[ab % 256];
    const v11 = base[bb % 256];
    return lerp(lerp(v00, v10, u), lerp(v01, v11, u), v);
  };
  return rng;
}