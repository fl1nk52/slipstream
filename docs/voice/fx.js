/* Voice changer: pitch, throat size and manner of speech (PSOLA, or WSOLA when only pitch and speed move),
   a 7-band equaliser or the studio chain (own bands, gate, de-esser, compressor, saturation), density, robot. Characters are our own, not copies of real or cartoon voices.
   VoiceFX.render(Float32Array, fx) -> Promise<Float32Array>. The recording itself is never changed. */
window.VoiceFX = (() => {
  const SR = 48000;
  const BANDS = [[100, 'Бас'], [250, 'Объём'], [500, 'Гул'], [1000, 'Центр'], [2200, 'Речь'], [4500, 'Звон'], [9000, 'Воздух']];
  const flat = () => ({ eq: [0, 0, 0, 0, 0, 0, 0], aim: 0, pitch: 0, throat: 0, speed: 1, tone: 1, shake: 0, rasp: 0, dense: 0, robot: 0, pro: null });
  /* aim: the character's own pitch in Hz (0: the speaker's), pitch and throat: semitones, tone: 0 flat, 1 as spoken, 2 exaggerated */
  const P = (name, o) => ({ name, fx: { ...flat(), ...o } });
  const PRESETS = [
    P('Как записано', {}),
    P('Радиоведущий', { eq: [5, 3, -3, 0, 3, 3, 3], pitch: -1, throat: -1, dense: .7 }),
    P('Чётко в бою', { eq: [-6, -3, -2, 2, 6, 4, 0], speed: 1.12, dense: .8 }),
    P('Бас', { eq: [8, 5, 0, -1, 1, 0, -2], pitch: -3, throat: -3, dense: .5 }),
    P('Из-под шлема', { eq: [2, 5, 5, 0, -8, -12, -14], dense: .5 }),
  ];
  const C = (name, about, o) => ({ ...P(name, o), about });
  const CHARS = [
    C('Рестлер', 'Низкий, мощный, с напором', { eq: [7, 4, 0, 1, 4, 2, 0], aim: 88, throat: -2.5, speed: .98, tone: 1.35, rasp: .2, dense: .9 }),
    C('Крутой мужик', 'Хриплый, спокойный, жёсткий', { eq: [3, 3, -2, 1, 4, 3, 1], aim: 96, throat: -1, speed: .96, tone: .55, rasp: .5, dense: .8 }),
    C('Хохотун', 'Звонкий и смешливый', { eq: [-8, -4, 0, 3, 4, 2, 0], aim: 310, throat: 4, speed: 1.1, tone: 1.6, shake: .45, dense: .5 }),
    C('Малыш', 'Маленький и писклявый', { eq: [-8, -3, 0, 2, 3, 2, 0], aim: 350, throat: 6.5, speed: 1.05, tone: 1.2, dense: .3 }),
    C('Великан', 'Огромный и медленный', { eq: [9, 5, 0, 0, 5, 4, 0], aim: 66, throat: -5, speed: .88, tone: .9, dense: .7 }),
    C('Тролль', 'Рычит на каждом слове', { eq: [5, 3, 1, 1, 4, 2, 0], aim: 78, throat: -3.5, speed: .95, tone: 1.2, rasp: .9, dense: .8 }),
    C('Дед', 'Голос дрожит', { eq: [-4, 0, 2, 3, 2, 0, -4], aim: 150, throat: 1, speed: .9, tone: 1.2, shake: .8, rasp: .3, dense: .4 }),
    C('Дроид', 'Ровный, без эмоций', { eq: [-3, 0, 2, 4, 3, 0, -4], aim: 130, throat: 1, tone: 0, dense: .8, robot: .35 }),
  ];
  const psola = fx => fx.aim || fx.throat !== fx.pitch || fx.tone !== 1 || fx.shake || fx.rasp;

  /* ---------- the studio chain: gate, bands, de-esser, compressor, saturation. In use when fx.pro.on ---------- */
  const TYPES = { cut: 'highpass', low: 'lowshelf', bell: 'peaking', notch: 'notch', high: 'highshelf', top: 'lowpass' }, MAXBANDS = 10;
  /* what each setting may be: [least, most, at first] */
  const LIMITS = {
    gate: { thr: [-80, -10, -48], cut: [3, 40, 12], att: [.5, 50, 2], rel: [20, 800, 120] },
    ess: { f: [2500, 12000, 6000], thr: [-60, -6, -34], cut: [1, 18, 6] },
    comp: { thr: [-60, 0, -24], ratio: [1, 20, 3], att: [.1, 100, 5], rel: [10, 1000, 120], knee: [0, 30, 8] },
    sat: { amt: [0, 1, .25] },
  };
  const num = (v, [a, b, d]) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  const band = b => ({ t: TYPES[b.t] ? b.t : 'bell', f: Math.round(num(b.f, [20, 20000, 1000])), g: num(b.g, [-18, 18, 0]), q: num(b.q, [.1, 18, 1]), s: [12, 24, 48].includes(b.s) ? b.s : 12, on: b.on !== false });
  const safePro = p => { const o = { on: !!p.on, from: typeof p.from === 'string' ? p.from.slice(0, 200) : '', bands: (Array.isArray(p.bands) ? p.bands : []).slice(0, MAXBANDS).filter(b => b && typeof b === 'object').map(band) };
    for (const k in LIMITS) { const v = p[k] && typeof p[k] === 'object' ? p[k] : {}; o[k] = { on: v.on === true }; for (const n in LIMITS[k]) o[k][n] = num(v[n], LIMITS[k][n]); } return o; };
  /* settings from a file or an older visit: only known names and numbers within their limits */
  const RANGE = { aim: [0, 500], pitch: [-12, 12], throat: [-8, 8], speed: [.5, 2], tone: [0, 2], shake: [0, 1], rasp: [0, 1], dense: [0, 1], robot: [0, 1] };
  function safe(x) {
    const o = flat(); if (!x || typeof x !== 'object') return o;
    for (const k in RANGE) o[k] = num(x[k], [...RANGE[k], o[k]]);
    if (Array.isArray(x.eq) && x.eq.length === 7 && x.eq.every(Number.isFinite)) o.eq = x.eq.map(v => Math.max(-15, Math.min(15, v)));
    if (x.pro && typeof x.pro === 'object') o.pro = safePro(x.pro); return o;
  }
  const mark = fx => JSON.stringify([fx.eq, fx.dense]);
  /* the same sound as the simple equaliser, as bands that can be changed */
  function toPro(fx) {
    const b = fx.eq.map((g, i) => ({ t: i === 0 ? 'low' : i === 6 ? 'high' : 'bell', f: i === 0 ? 150 : i === 6 ? 7000 : BANDS[i][0], g, q: 1.1 })).filter(x => x.g);
    const bands = [{ t: 'cut', f: 80, on: false }, ...(b.length ? b : [{ t: 'low', f: 150 }, { t: 'bell', f: 400, q: 1.4 }, { t: 'bell', f: 3000, q: 1 }, { t: 'high', f: 8000 }])];
    const d = fx.dense; return safePro({ on: true, from: mark(fx), bands, comp: d ? { on: true, thr: Math.round(-18 - 22 * d), ratio: 1 + 9 * d, att: 4, rel: 90, knee: 8 } : {} });
  }
  const works = b => b.on && (b.t === 'cut' || b.t === 'top' || b.t === 'notch' || b.g !== 0);
  const pro = fx => fx.pro && fx.pro.on ? fx.pro : null;
  const proPlain = p => !p.bands.some(works) && !p.gate.on && !p.ess.on && !p.comp.on && !(p.sat.on && p.sat.amt);
  const plain = fx => !psola(fx) && !fx.pitch && fx.speed === 1 && !fx.robot && !fx.solo && (pro(fx) ? proPlain(pro(fx)) : !fx.dense && fx.eq.every(v => !v));

  const dB = v => 20 * Math.log10(Math.max(v, 1e-6)), lin = d => 10 ** (d / 20);
  /* the peak of the last moments: falls slowly enough not to follow each wave of a low voice */
  function follow(x) { const k = Math.exp(-1 / (SR * .008)), e = new Float32Array(x.length); let v = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); v = a > v ? a : v * k; e[i] = v; } return e; }
  /* turns the level down by want(level in dB) dB; att: how fast it goes down, rel: how fast it comes back, ms. Works on y, listens to e */
  function ride(y, e, want, att, rel, ahead = 0) {
    const a = Math.exp(-1 / (SR * att / 1000)), r = Math.exp(-1 / (SR * rel / 1000)); let now = want(dB(e[Math.min(ahead, e.length - 1)] || 0)), most = 0, w = now;
    for (let i = 0; i < y.length; i++) { if (i % 8 === 0) w = want(dB(e[Math.min(e.length - 1, i + ahead)])); now = w + (now - w) * (w > now ? a : r); if (now > most) most = now; if (now > .001) y[i] *= lin(-now); }
    return most;
  }
  const gate = (x, p) => { const e = follow(x); const y = x.slice(); return [y, ride(y, e, l => Math.min(p.cut, Math.max(0, p.thr - l) * 2), p.rel, p.att, SR * .003 | 0)]; };
  const squeeze = (x, p) => { const y = x.slice(), k = 1 - 1 / p.ratio; return [y, ride(y, follow(x), l => { const o = l - p.thr; return o <= -p.knee / 2 ? 0 : o >= p.knee / 2 ? o * k : (o + p.knee / 2) ** 2 / (2 * p.knee) * k; }, p.att, p.rel)]; };
  /* second order Butterworth; twice in a row it makes a crossover whose two halves add up to an even sound */
  function pass(x, f, high) {
    const w = Math.tan(Math.PI * f / SR), n = 1 / (1 + Math.SQRT2 * w + w * w), a1 = 2 * (w * w - 1) * n, a2 = (1 - Math.SQRT2 * w + w * w) * n, b0 = high ? n : w * w * n, b1 = high ? -2 * n : 2 * b0, y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
  }
  function ess(x, p) {
    const hi = pass(pass(x, p.f, true), p.f, true), y = pass(pass(x, p.f, false), p.f, false);
    const most = ride(hi, follow(hi), l => Math.min(p.cut, Math.max(0, l - p.thr) * .8), 1, 60, SR * .001 | 0); for (let i = 0; i < x.length; i++) y[i] += hi[i]; return [y, most];
  }
  async function warm(x, amt) {
    let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); if (!pk) return x; const d = .4 + 5.6 * amt * amt + 1.5 * amt, bias = .12 * amt, t0 = Math.tanh(bias * d);
    const c = new OfflineAudioContext(1, x.length, SR), b = c.createBuffer(1, x.length, SR), s = c.createBufferSource(), w = c.createWaveShaper(), hp = c.createBiquadFilter(); b.getChannelData(0).set(x.map(v => v / pk)); s.buffer = b;
    w.curve = Float32Array.from({ length: 4097 }, (_, i) => (Math.tanh((i / 2048 - 1 + bias) * d) - t0) / Math.tanh(d)); w.oversample = '4x'; hp.type = 'highpass'; hp.frequency.value = 20;
    s.connect(w); w.connect(hp); hp.connect(c.destination); s.start(); return (await c.startRendering()).getChannelData(0).map(v => v * pk);
  }
  /* steep cuts are several soft ones in a row, these are their widths */
  const STEPS = { 12: [.7071], 24: [.5412, 1.3066], 48: [.5098, .6013, .9, 2.5629] };
  function bandNodes(c, b) {
    const make = q => { const n = c.createBiquadFilter(); n.type = TYPES[b.t]; n.frequency.value = b.f; n.gain.value = b.g; n.Q.value = q; return n; };
    return b.t === 'cut' || b.t === 'top' ? STEPS[b.s].map(q => make(dB(q))) : [make(b.q)];      // the browser counts Q of a cut in dB
  }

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
  /* pitch of the voice every 10 ms, 0 where there is none (s, sh, silence) */
  function track(x) {
    const D = 6, n = Math.floor(x.length / D), d = new Float32Array(n), R = SR / D, W = 240, L0 = Math.floor(R / 420), L1 = Math.ceil(R / 65), out = [];
    for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < D; j++) v += x[i * D + j]; d[i] = v / D; }
    for (let k = 0; k < 3; k++) for (let i = 0; i + 3 < n; i++) d[i] = (d[i] + d[i + 1] + d[i + 2] + d[i + 3]) / 4;   // only the low part, so a peak between two samples is not missed
    let top = 0; for (const v of d) top = Math.max(top, Math.abs(v));
    for (let p = 0; p < n; p += 80) {
      const s = Math.max(0, Math.min(n - W - L1, p - (W + L1 >> 1))), c = new Float32Array(L1 + 2); let e0 = 0; if (s < 0 || n < W + L1) { out.push(0); continue; }
      for (let i = 0; i < W; i++) e0 += d[s + i] ** 2; let best = 0;
      for (let l = L0; l <= L1; l++) { let a = 0, e = 0; for (let i = 0; i < W; i++) { a += d[s + i] * d[s + i + l]; e += d[s + i + l] ** 2; } c[l] = a / Math.sqrt(e0 * e + 1e-9); if (c[l] > best) best = c[l]; }
      if (best < .55 || Math.sqrt(e0 / W) < top * .03) { out.push(0); continue; }
      let l = L0; while (c[l] < best * .87 || c[l] < c[l + 1]) l++;          // the first good peak, so the octave is right
      const y0 = c[l - 1] || c[l], y2 = c[l + 1] || c[l], q = y0 - 2 * c[l] + y2; out.push(R / (l + (q ? (y0 - y2) / (2 * q) : 0)));
    }
    const m = out.map((v, i) => { const w = out.slice(Math.max(0, i - 2), i + 3).sort((a, b) => a - b); return v ? w[w.length >> 1] || v : 0; });
    return m;
  }
  const median = l => { const v = l.filter(Boolean).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : 0; };
  /* cuts the voice into single beats of the vocal cords and lays them out again: spacing gives the pitch, stretching a beat gives the throat */
  function character(x, fx) {
    const f0 = track(x), mid = median(f0), at = i => { const p = Math.max(0, Math.min(f0.length - 1, i / 480)), a = f0[Math.floor(p)], b = f0[Math.min(f0.length - 1, Math.ceil(p))], z = p % 1; return a && b ? a * (1 - z) + b * z : z < .5 ? a : b; }, marks = [];
    let sign = 0; for (const v of x) sign += v ** 3; sign = sign < 0 ? -1 : 1;
    for (let i = 0; i < x.length;) {
      const f = at(i), T = f ? SR / f : 360; let m = i;
      const last = marks.at(-1);
      if (f && last && last.v) {          // the beat that looks most like the one before: steadier than looking for a peak
        const h = T * .75 | 0, r = Math.max(4, T * .12 | 0); let b = -Infinity;
        for (let k = i - r; k <= i + r; k++) { let c = 0, e = 1e-9; for (let q = -h; q <= h; q += 3) { const u = x[last.m + q] || 0, v = x[k + q] || 0; c += u * v; e += v * v; } c /= Math.sqrt(e); if (c > b) { b = c; m = k; } }
      } else if (f) { let b = -Infinity; for (let k = i; k < i + T && k < x.length; k++) if (x[k] * sign > b) { b = x[k] * sign; m = k; } }
      if (marks.length && m <= marks.at(-1).m) m = marks.at(-1).m + (T >> 1) + 1; marks.push({ m, T, v: !!f }); i = Math.round(m + T);
    }
    let base = mid && fx.aim ? fx.aim / mid : 1; base = Math.max(.4, Math.min(3.6, base)) * 2 ** (fx.pitch / 12);
    const k = 2 ** (fx.throat / 12), n = Math.round(x.length / fx.speed), y = new Float32Array(n + 4000), sum = new Float32Array(n + 4000); let j = 0, odd = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
    for (let t = 0; t < n;) {
      const src = t * fx.speed; while (j + 1 < marks.length && Math.abs(marks[j + 1].m - src) <= Math.abs(marks[j].m - src)) j++;
      const g = marks[j]; let step = g.T, amp = 1;
      if (g.v) {
        const f = SR / g.T, vib = 1 + .06 * fx.shake * Math.sin(2 * Math.PI * 6.8 * t / SR), hz = Math.max(45, Math.min(700, mid * (f / mid) ** fx.tone * base * vib)); step = SR / hz * (1 + rnd() * .09 * fx.rasp);
        odd ^= 1; if (odd) amp = 1 - .6 * fx.rasp;
        amp *= 1 - .22 * fx.shake * (1 + Math.sin(2 * Math.PI * 6.8 * t / SR)) / 2;
      }
      const h = g.v ? Math.min(g.T / k, step * 1.6) : g.T; const c = Math.floor(t), fr = t - c;
      for (let i = Math.max(-c, Math.ceil(-h)); i <= h; i++) { const w = .5 + .5 * Math.cos(Math.PI * Math.min(1, Math.abs(i - fr) / h)), p = g.m + (i - fr) * k, q = Math.floor(p), z = p - q; if (q < 0 || q + 1 >= x.length || c + i >= y.length) continue; y[c + i] += (x[q] * (1 - z) + x[q + 1] * z) * w * amp; sum[c + i] += w; }
      t += step;
    }
    for (let i = 0; i < n; i++) if (sum[i] > 1) y[i] /= sum[i]; return y.slice(0, n);
  }
  function filters(c, fx) {
    if (fx.solo) return [0, 1].map(() => { const n = c.createBiquadFilter(); n.type = 'bandpass'; n.frequency.value = fx.solo.f; n.Q.value = fx.solo.q; return n; });
    if (pro(fx)) return pro(fx).bands.filter(works).flatMap(b => bandNodes(c, b));
    const eq = fx.eq; return BANDS.map(([f], i) => { const b = c.createBiquadFilter(); b.type = i === 0 ? 'lowshelf' : i === 6 ? 'highshelf' : 'peaking'; b.frequency.value = i === 0 ? 150 : i === 6 ? 7000 : f; b.Q.value = 1.1; b.gain.value = eq[i]; return b; });
  }
  /* loudness as the ear hears it: bass counts little, so turning the bass up does not push everything else down */
  function loud(x) {
    const w = new Float32Array(x.length); let lp = 0; for (let i = 0; i < x.length; i++) { lp += (x[i] - lp) * .038; w[i] = x[i] - lp; }
    let m = 0; const h = 480, e = []; for (let i = 0; i + h <= w.length; i += h) { let s = 0; for (let j = i; j < i + h; j++) s += w[j] * w[j]; e.push(s / h); m = Math.max(m, s / h); }
    const on = e.filter(v => v > m * .02); return on.length ? Math.sqrt(on.reduce((s, v) => s + v, 0) / on.length) : 0;
  }
  /* back to the loudness of the recording, never over the top */
  function level(x, want) {
    const now = loud(x); let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); if (!now || !pk) return x;
    const g = Math.min(want / now, .92 / pk), f = 240; return Float32Array.from(x, (v, i) => v * g * Math.min(1, i / f, (x.length - 1 - i) / f));
  }
  async function render(x, fx) {
    if (!x.length || plain(fx)) return x; const want = loud(x);
    if (psola(fx)) x = character(x, fx); else { const r = 2 ** (fx.pitch / 12); x = resample(stretch(x, r / fx.speed), r); }
    const p = fx.solo ? null : pro(fx), info = {}; if (p && p.gate.on) [x, info.gate] = gate(x, p.gate);
    x = Float32Array.from(x, (v, i) => v * Math.min(1, i / 240, (x.length - 1 - i) / 480));   // no click where the stretched sound is cut
    const c = new OfflineAudioContext(1, x.length + 1200, SR), b = c.createBuffer(1, x.length, SR), s = c.createBufferSource(); b.getChannelData(0).set(x); s.buffer = b;
    let n = s; for (const f of filters(c, fx)) { n.connect(f); n = f; }
    if (fx.robot) {
      const dry = c.createGain(), ring = c.createGain(), osc = c.createOscillator(), sum = c.createGain(), amt = c.createGain(); dry.gain.value = 1 - fx.robot; ring.gain.value = 0; amt.gain.value = fx.robot * 1.4; osc.type = 'triangle'; osc.frequency.value = 62;
      osc.connect(ring.gain); osc.start(); n.connect(dry); n.connect(ring); ring.connect(amt); dry.connect(sum); amt.connect(sum); n = sum;
    }
    if (fx.dense && !pro(fx)) { const k = c.createDynamicsCompressor(); k.threshold.value = -18 - 22 * fx.dense; k.ratio.value = 1 + 9 * fx.dense; k.knee.value = 8; k.attack.value = .004; k.release.value = .09; n.connect(k); n = k; }
    n.connect(c.destination); s.start(); let y = (await c.startRendering()).getChannelData(0);
    if (p) { if (p.ess.on) [y, info.ess] = ess(y, p.ess); if (p.comp.on) [y, info.comp] = squeeze(y, p.comp); if (p.sat.on && p.sat.amt) y = await warm(y, p.sat.amt); }
    y = level(y, want); y.info = info; return y;      // info: how many dB each part took away at most
  }
  /* loudness in dB at each frequency, for the picture */
  function curve(fx, freqs) {
    if (Array.isArray(fx)) fx = { eq: fx };
    const c = new OfflineAudioContext(1, 1, SR), f = Float32Array.from(freqs), m = new Float32Array(f.length), p = new Float32Array(f.length), sum = new Float32Array(f.length);
    for (const b of filters(c, fx)) { b.getFrequencyResponse(f, m, p); m.forEach((v, i) => sum[i] += 20 * Math.log10(v)); } return sum;
  }
  return { BANDS, PRESETS, CHARS, LIMITS, MAXBANDS, resample, track, median, flat, plain, safe, toPro, mark, render, curve };
})();
