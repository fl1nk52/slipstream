/* light snowfall like the app's settings window; the ❄ button in the nav turns it off (remembered) */
(() => {
  const btn = document.getElementById('snowBtn');
  const cv = document.createElement('canvas');
  cv.className = 'snow'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let saved = null;
  try { saved = localStorage.getItem('ss-snow'); } catch (e) {}
  let on = saved ? saved === '1' : !reduce;
  let W = 0, H = 0, dpr = 1, flakes = [], raf = 0, last = 0;

  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const n = Math.round(Math.min(110, W * H / 14000));
    while (flakes.length < n) flakes.push(make(true));
    flakes.length = n;
  }
  function make(any) {
    const z = Math.random();                       /* depth: far flakes are small, dim and slow */
    return { x: Math.random() * W, y: any ? Math.random() * H : -6, r: 0.8 + z * 1.9, v: 18 + z * 42,
             a: 0.25 + z * 0.55, ph: Math.random() * 6.3, sw: 6 + Math.random() * 14 };
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    const t = now / 1000;
    for (const f of flakes) {
      f.y += f.v * dt;
      if (f.y > H + 6) Object.assign(f, make(false));
      const x = f.x + Math.sin(t * 0.6 + f.ph) * f.sw;
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill();
    }
  }
  function start() { if (!raf && on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function apply() {
    cv.style.opacity = on ? '1' : '0';
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on);
    if (on) start(); else { stop(); ctx.clearRect(0, 0, cv.width, cv.height); }
  }
  btn.addEventListener('click', () => {
    on = !on;
    try { localStorage.setItem('ss-snow', on ? '1' : '0'); } catch (e) {}
    apply();
  });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  addEventListener('resize', size);
  size(); apply();
})();
