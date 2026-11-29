export function createAudio() {
  let ctx = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    } catch { ctx = null; }
    return ctx;
  }
  function beep(freq, dur, type = 'sine', gain = 0.08) {
    const c = ensure();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.value = gain;
      o.connect(g); g.connect(c.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.stop(c.currentTime + dur);
    } catch {}
  }
  return { ensure, beep, ambient() {}, swing() { beep(220, 0.08, 'square', 0.06); }, hit() { beep(120, 0.12, 'sawtooth', 0.08); }, roar() { beep(60, 0.6, 'sawtooth', 0.12); }, purify() { beep(440, 0.2, 'sine', 0.08); beep(660, 0.2, 'sine', 0.06); }, dash() { beep(330, 0.06, 'triangle', 0.05); } };
}