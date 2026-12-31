/* Voice changer: pitch and speed (WSOLA), a 7-band equaliser, density, robot.
   VoiceFX.render(Float32Array, fx) -> Promise<Float32Array>. The recording itself is never changed. */
window.VoiceFX = (() => {
  const SR = 48000;
  const BANDS = [[100, 'Бас'], [250, 'Объём'], [500, 'Гул'], [1000, 'Центр'], [2200, 'Речь'], [4500, 'Звон'], [9000, 'Воздух']];
  const flat = () => ({ eq: [0, 0, 0, 0, 0, 0, 0], pitch: 0, speed: 1, dense: 0, robot: 0 });
  const P = (name, o) => ({ name, fx: { ...flat(), ...o } });
  const PRESETS = [
    P('Как записано', {}),
    P('Радиоведущий', { eq: [5, 3, -3, 0, 3, 3, 3], pitch: -1, dense: .7 }),
    P('Чётко в бою', { eq: [-6, -3, -2, 2, 6, 4, 0], speed: 1.12, dense: .8 }),
    P('Бас', { eq: [8, 5, 0, -1, 1, 0, -2], pitch: -3, dense: .5 }),
    P('Громила', { eq: [9, 4, 0, 0, 3, 2, 0], pitch: -6, speed: .94, dense: .6 }),
    P('Мультяшный', { eq: [-6, -2, 0, 2, 3, 2, 0], pitch: 6, speed: 1.08, dense: .3 }),
    P('Робот', { eq: [0, 0, 2, 4, 3, 0, -4], pitch: -1, dense: .8, robot: .8 }),
    P('Из-под шлема', { eq: [2, 5, 5, 0, -8, -12, -14], dense: .5 }),
  ];
  const plain = fx => !fx.pitch && fx.speed === 1 && !fx.dense && !fx.robot && fx.eq.every(v => !v);

  /* longer or shorter without changing the pitch: overlapping pieces placed where the wave continues best */
  function stretch(x, k) {
    if (Math.abs(k - 1) < .005 || x.length < 4000) return x;
    const H = 960, S = 420, n = Math.round(x.length * k), y = new Float32Array(n + 2 * H), at = i => i >= 0 && i < x.length ? x[i] : 0;
    let prev = 0; for (let i = 0; i < 2 * H; i++) y[i] = at(i) * (i < H ? 1 : 1 - (i - H) / H);
    for (let o = H; o < n; o += H) {
      const want = Math.round(o / k), next = prev + H; let best = 0, top = -Infinity;
      const score = d => { let c = 0, e = 1e-9; for (let i = 0; i < H; i += 4) { const v = at(want + d + i); c += v * at(next + i); e += v * v; } return c / Math.sqrt(e); };
      for (let d = -S; d <= S; d += 6) { const c = score(d); if (c > top) { top = c; best = d; } }
      for (let d = best - 5, b = best; d <= b + 5; d++) { const c = score(d); if (c > top) { top = c; best = d; } }
      prev = want + best;
      for (let i = 0; i < 2 * H && o + i < y.length; i++) y[o + i] += at(prev + i) * (i < H ? i / H : 1 - (i - H) / H);
    }
    return y.slice(0, n);
  }
  function resample(x, r) {
    if (r === 1) return x; const y = new Float32Array(Math.floor(x.length / r));
    for (let i = 0; i < y.length; i++) { const p = i * r, j = p | 0, f = p - j; y[i] = x[j] * (1 - f) + (j + 1 < x.length ? x[j + 1] : 0) * f; } return y;
  }
  function filters(c, eq) {
    return BANDS.map(([f], i) => { const b = c.createBiquadFilter(); b.type = i === 0 ? 'lowshelf' : i === 6 ? 'highshelf' : 'peaking'; b.frequency.value = i === 0 ? 150 : i === 6 ? 7000 : f; b.Q.value = 1.1; b.gain.value = eq[i]; return b; });
  }
  /* same loudness for every phrase, whatever the settings */
  function level(x) {
    let m = 0, pk = 0; const h = 480; for (let i = 0; i + h <= x.length; i += h) { let s = 0; for (let j = i; j < i + h; j++) s += x[j] * x[j]; m = Math.max(m, Math.sqrt(s / h)); }
    let s = 0, c = 0; for (const v of x) { const a = Math.abs(v); if (a > m * .1) { s += v * v; c++; } if (a > pk) pk = a; }
    if (!c || !pk) return x; const g = Math.min(.12 / Math.sqrt(s / c), .92 / pk), f = 240, y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) y[i] = x[i] * g * Math.min(1, i / f, (x.length - 1 - i) / f); return y;
  }
  async function render(x, fx) {
    if (plain(fx)) return x;
    const r = 2 ** (fx.pitch / 12); x = resample(stretch(x, r / fx.speed), r);
    const c = new OfflineAudioContext(1, x.length + 1200, SR), b = c.createBuffer(1, x.length, SR), s = c.createBufferSource(); b.getChannelData(0).set(x); s.buffer = b;
    let n = s; for (const f of filters(c, fx.eq)) { n.connect(f); n = f; }
    if (fx.robot) {
      const dry = c.createGain(), ring = c.createGain(), osc = c.createOscillator(), sum = c.createGain(), amt = c.createGain(); dry.gain.value = 1 - fx.robot; ring.gain.value = 0; amt.gain.value = fx.robot * 1.4; osc.type = 'triangle'; osc.frequency.value = 62;
      osc.connect(ring.gain); osc.start(); n.connect(dry); n.connect(ring); ring.connect(amt); dry.connect(sum); amt.connect(sum); n = sum;
    }
    if (fx.dense) { const k = c.createDynamicsCompressor(); k.threshold.value = -18 - 22 * fx.dense; k.ratio.value = 1 + 9 * fx.dense; k.knee.value = 8; k.attack.value = .004; k.release.value = .09; n.connect(k); n = k; }
    n.connect(c.destination); s.start(); return level((await c.startRendering()).getChannelData(0));
  }
  /* loudness in dB at each frequency, for the picture */
  function curve(eq, freqs) {
    const c = new OfflineAudioContext(1, 1, SR), f = Float32Array.from(freqs), m = new Float32Array(f.length), p = new Float32Array(f.length), sum = new Float32Array(f.length);
    for (const b of filters(c, eq)) { b.getFrequencyResponse(f, m, p); m.forEach((v, i) => sum[i] += 20 * Math.log10(v)); } return sum;
  }
  return { BANDS, PRESETS, flat, plain, render, curve };
})();
