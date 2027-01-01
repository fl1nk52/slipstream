/* SlipStream site: snow behind the page that settles on top of buttons and cards.
   Hover a pile (or click) and it falls off. Off with prefers-reduced-motion and the snow button. */
(function () {
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const back = document.createElement('canvas'), front = document.createElement('canvas');
  back.className = 'snow-back'; front.className = 'snow-front';
  document.body.prepend(back); if (!(window.SS_SNOW || {}).light) document.body.appendChild(front);
  const bg = back.getContext('2d'), fg = front.getContext('2d');
  const opt = window.SS_SNOW || {};       // the voice page: { light: only falls, settles on nothing, hold: () => true while recording }
  const SEL = '.btn, .lw, .panel, .steps li, .window .still, .alt a, .blist li.on';
  const BIN = 3, MAXH = 9;
  let W = 0, H = 0, dpr = 1, flakes = [], falls = [], piles = new Map(), last = 0, on = true, raf = 0;

  function size() {
    dpr = opt.light ? 1 : Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    for (const c of [back, front]) { c.width = W * dpr; c.height = H * dpr; }
    bg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(opt.light ? 90 : 160, W * H / 9000));
    while (flakes.length < n) flakes.push(flake(true));
    flakes.length = n;
  }
  function flake(any) {
    const z = Math.random();
    return { x: Math.random() * W, y: any ? Math.random() * H : -10, r: 0.8 + z * 2.2, v: 18 + z * 42, s: Math.random() * 6.28, w: 0.4 + Math.random() * 0.8, z };
  }
  function pile(el) { let p = piles.get(el); if (!p) { p = { h: new Float32Array(Math.ceil(el.offsetWidth / BIN) + 1), el }; piles.set(el, p); } return p; }
  /* the cursor brushes snow off only where it passes, and throws it the way it moves */
  const M = { x: -99, y: -99, px: -99, py: -99, vx: 0, vy: 0 };
  addEventListener('pointermove', e => { M.x = e.clientX; M.y = e.clientY; }, { passive: true });
  function brush(tg, dt) {
    if (!dt) return;
    M.vx = (M.x - M.px) / dt; M.vy = (M.y - M.py) / dt;
    const steps = Math.max(1, Math.ceil(Math.hypot(M.x - M.px, M.y - M.py) / 6));
    for (let k = 1; k <= steps; k++) {
      const x = M.px + (M.x - M.px) * k / steps, y = M.py + (M.y - M.py) * k / steps;
      for (const [el, r] of tg) {
        const p = piles.get(el); if (!p || x < r.left - 10 || x > r.right + 10 || y < r.top - MAXH - 10 || y > r.top + 10) continue;
        const i0 = Math.max(0, Math.floor((x - r.left - 10) / BIN)), i1 = Math.min(p.h.length - 1, Math.ceil((x - r.left + 10) / BIN));
        for (let i = i0; i <= i1; i++) {
          if (p.h[i] < 0.4 || y < r.top - p.h[i] - 8) continue;
          const n = Math.ceil(p.h[i] / 2.5);
          for (let q = 0; q < n; q++) falls.push({ x: r.left + i * BIN + Math.random() * BIN, y: r.top - Math.random() * p.h[i], vx: Math.max(-600, Math.min(600, M.vx)) * (0.25 + Math.random() * 0.3) + (Math.random() - 0.5) * 40, vy: Math.max(-400, Math.min(0, M.vy * 0.3)) - 30 - Math.random() * 70, r: 0.9 + Math.random() * 1.4, t: 0 });
          p.h[i] = 0;
        }
      }
    }
  }
  function shake(el) {
    const p = piles.get(el); if (!p) return; const r = el.getBoundingClientRect();
    for (let i = 0; i < p.h.length; i++) if (p.h[i] > 0.5) {
      const n = Math.ceil(p.h[i] / 2);
      for (let k = 0; k < n; k++) falls.push({ x: r.left + i * BIN + Math.random() * BIN, y: r.top - Math.random() * p.h[i], vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 60, r: 0.9 + Math.random() * 1.4, t: 0 });
      p.h[i] = 0;
    }
  }
  function targets() {
    const out = [];
    document.querySelectorAll(SEL).forEach(el => {
      if (el.closest('.demo') || el.offsetParent === null) return;
      const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > H || r.width < 20) return;
      out.push([el, r]);
    });
    return out;
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    if (opt.hold && opt.hold()) return;
    /* cleared once: clearing every frame would make the browser compose the whole screen again for nothing */
    if (root.classList.contains('demo-on')) { if (!frame.clean) { bg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H); frame.clean = true; } return; }
    frame.clean = false;
    if (opt.light) return fall(dt);
    const light = root.dataset.theme === 'light';
    const col = light ? '255,255,255' : '235,238,245';
    const tg = targets();
    if (M.px > -90) brush(tg, dt); M.px = M.x; M.py = M.y;
    bg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H);
    if (light) { bg.shadowColor = 'rgba(0,0,0,.18)'; bg.shadowBlur = 3; fg.shadowColor = 'rgba(0,0,0,.22)'; fg.shadowBlur = 3; } else { bg.shadowBlur = 0; fg.shadowBlur = 0; }
    for (const f of flakes) {
      f.s += dt * f.w; f.y += f.v * dt; f.x += Math.sin(f.s) * 14 * dt;
      // the closer (bigger) flakes can land on a top edge
      if (f.z > 0.3) for (const [el, r] of tg) {
        if (f.x > r.left + 2 && f.x < r.right - 2 && f.y >= r.top - 2 && f.y <= r.top + 6) {
          const p = pile(el), i = Math.floor((f.x - r.left) / BIN);
          if (i >= 0 && i < p.h.length && p.h[i] < MAXH) {
            p.h[i] += f.r * 0.9;
            for (let k = 1; k < 4; k++) { const a = p.h[i] * (1 - k * 0.25); if (i - k >= 0 && p.h[i - k] < a) p.h[i - k] = Math.min(MAXH, a); if (i + k < p.h.length && p.h[i + k] < a) p.h[i + k] = Math.min(MAXH, a); }
          }
          Object.assign(f, flake(false)); break;
        }
      }
      if (f.y > H + 10) Object.assign(f, flake(false));
      if (f.x < -10) f.x += W + 20; else if (f.x > W + 10) f.x -= W + 20;
      bg.fillStyle = 'rgba(' + col + ',' + (0.25 + f.z * 0.55) + ')';
      bg.beginPath(); bg.arc(f.x, f.y, f.r, 0, 6.283); bg.fill();
    }
    // piles: a soft white cap along the top edge
    fg.fillStyle = 'rgba(' + col + ',.96)';
    for (const [el, r] of tg) {
      const p = piles.get(el); if (!p) continue;
      let any = false; for (const v of p.h) if (v > 0.4) { any = true; break; }
      if (!any) continue;
      fg.save(); fg.beginPath(); fg.rect(r.left, r.top - MAXH - 4, r.width, MAXH + 7); fg.clip();
      fg.beginPath(); fg.moveTo(r.left, r.top + 1.5);
      for (let i = 0; i < p.h.length; i++) fg.lineTo(Math.min(r.right, r.left + i * BIN + BIN / 2), r.top + 1.5 - p.h[i]);
      fg.lineTo(r.right, r.top + 1.5); fg.closePath(); fg.fill(); fg.restore();
    }
    for (let i = falls.length - 1; i >= 0; i--) {
      const s = falls[i]; s.t += dt; s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.y > H + 10 || s.t > 3) { falls.splice(i, 1); continue; }
      fg.beginPath(); fg.arc(s.x, s.y, s.r, 0, 6.283); fg.fill();
    }
  }
  /* the light one: small, no shadows, wipes only the spots where the flakes were instead of the whole screen */
  function fall(dt) {
    for (const f of flakes) if (f.px !== undefined) bg.clearRect(f.px - 5, f.py - 5, 10, 10);
    bg.fillStyle = root.dataset.theme === 'light' ? '#fff' : '#EBEEF5';
    for (const f of flakes) {
      f.s += dt * f.w; f.y += f.v * dt; f.x += Math.sin(f.s) * 14 * dt;
      if (f.y > H + 10) { f.y = -10; f.x = Math.random() * W; }
      if (f.x < -10) f.x += W + 20; else if (f.x > W + 10) f.x -= W + 20;
      bg.globalAlpha = 0.25 + f.z * 0.55; bg.beginPath(); bg.arc(f.x, f.y, f.r, 0, 6.283); bg.fill(); f.px = f.x; f.py = f.y;
    }
  }
  function set(v) {
    on = v; root.classList.toggle('no-snow', !v);
    try { localStorage.setItem('ss-snow', v ? '1' : '0'); } catch (e) {}
    if (v && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!v && raf) { cancelAnimationFrame(raf); raf = 0; bg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H); piles.forEach(p => p.h.fill(0)); falls = []; }
  }
  let saved = null; try { saved = localStorage.getItem('ss-snow'); } catch (e) {}
  const m = new Date().getMonth(), season = m === 11 || m === 0;
  addEventListener('resize', size); size();
  const b = document.getElementById('snow'); if (b) b.addEventListener('click', () => set(!on));
  set(saved ? saved === '1' : season);
  document.addEventListener('visibilitychange', () => { last = 0; });
})();
