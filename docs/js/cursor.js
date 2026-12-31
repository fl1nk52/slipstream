/* The cursor of the main page (js/v3.js) for other pages: an inverting dot and a comet tail. Change both together. */
(function () {
  if (!matchMedia('(pointer: fine)').matches) return;
  const root = document.documentElement;
  /* ---------- cursor ----------
     The dot is moved inside the pointer event itself (no easing, no lag).
     A comet tail behind it follows the real path of the pointer. */
  const mouse = { x: -100, y: -100, nx: 0, ny: 0, px: -100, py: -100, vx: 0, vy: 0 };
  const make = (t, k) => { const e = document.createElement(t); e.className = k; return e; };
  const cur = make('div', 'cursor'), cdot = make('div', 'cur-dot'), trail = make('canvas', 'cur-trail'), tctx = trail.getContext('2d');
  cur.setAttribute('aria-hidden', 'true'); cur.append(trail, cdot); document.body.append(cur);
  const pts = []; let trailDirty = false;
  /* the bitmap follows the canvas's own box: with scrollbar-gutter: stable, 100vw and innerWidth include the scrollbar
     but the box does not, and a stretched bitmap drifts away from the pointer towards the right edge */
  function sizeTrail() {
    const d = Math.min(2, devicePixelRatio || 1), r = trail.getBoundingClientRect();
    trail.width = Math.round(r.width * d); trail.height = Math.round(r.height * d);
    tctx.setTransform(trail.width / r.width, 0, 0, trail.height / r.height, 0, 0);
  }
  const useCur = true;
  if (useCur) root.classList.add('has-cur');
  sizeTrail(); addEventListener('resize', sizeTrail);
  let lastT = 0, lastEv = 0;
  function setHover(el) {
    const h = !!(el && el.closest && el.closest('a,button,summary,label,select'));
    if (h !== root.classList.contains('cur-hover')) root.classList.toggle('cur-hover', h);
  }
  addEventListener('pointermove', e => {
    const dx = e.clientX - mouse.x, dy = e.clientY - mouse.y;
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = e.clientX / innerWidth - 0.5; mouse.ny = e.clientY / innerHeight - 0.5;
    if (!useCur || e.pointerType !== 'mouse') return;
    if (offAds(e.target)) return;
    cdot.style.translate = `${mouse.x}px ${mouse.y}px`;
    const now = performance.now();
    if (!cur.classList.contains('live')) { cur.classList.add('live'); mouse.vx = mouse.vy = 0; pts.length = 0; }
    else {
      const dt = Math.min(0.1, Math.max(0.004, (now - lastT) / 1000));
      const k = 1 - Math.exp(-dt * 14);
      mouse.vx += (dx / dt - mouse.vx) * k; mouse.vy += (dy / dt - mouse.vy) * k;
    }
    lastT = lastEv = now;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const c of (evs.length ? evs : [e])) {
      const q = pts[pts.length - 1];
      if (q && Math.hypot(c.clientX - q.x, c.clientY - q.y) > 260) pts.length = 0;   /* a jump (window switch, touchpad lift): no streak across the page */
      pts.push({ x: c.clientX, y: c.clientY, t: now });
    }
    if (pts.length > 80) pts.splice(0, pts.length - 80);
    setHover(e.target);
  }, { passive: true });
  /* over an advertisement there is only the usual cursor: nothing of ours may cover it */
  function offAds(el) { const ad = !!(el && el.closest && el.closest('.ad, .adm')); if (ad) { cur.classList.remove('live'); pts.length = 0; } return ad; }
  addEventListener('pointerover', e => offAds(e.target), { passive: true });
  addEventListener('scroll', () => { if (useCur && cur.classList.contains('live')) setHover(document.elementFromPoint(mouse.x, mouse.y)); }, { passive: true });
  addEventListener('pointerdown', e => {
    root.classList.add('cur-down');
    if (!useCur || e.pointerType !== 'mouse') return;
    const r = document.createElement('div'); r.className = 'cur-ripple';
    r.style.translate = `${e.clientX}px ${e.clientY}px`;
    if (e.button === 2) r.style.borderColor = '#fff';
    cur.appendChild(r); setTimeout(() => r.remove(), 600);
  });
  const up = () => root.classList.remove('cur-down');
  addEventListener('pointerup', up); addEventListener('contextmenu', () => setTimeout(up, 120)); addEventListener('pointercancel', up);
  root.addEventListener('mouseleave', () => { cur.classList.remove('live'); mouse.vx = mouse.vy = 0; });
  addEventListener('blur', () => { up(); cur.classList.remove('live'); mouse.vx = mouse.vy = 0; });
  const LIFE = 220;
  function drawCursor() {
    const now = performance.now();
    while (pts.length && now - pts[0].t > LIFE) pts.shift();
    if (!trail.width && useCur) sizeTrail();
    if (trailDirty) { tctx.clearRect(0, 0, trail.width, trail.height); trailDirty = false; }
    if (pts.length < 2 || root.classList.contains('cur-hover') || !cur.classList.contains('live')) return;
    const acc = root.dataset.theme === 'light' ? '#55565C' : '#8A8A8A';
    /* one filled, tapered ribbon (no overlapping segment strokes, so no beads) */
    let P = [];
    for (const p of pts) { const q = P[P.length - 1]; if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 0.8) P.push({ x: p.x, y: p.y, t: p.t }); }
    P.push({ x: mouse.x, y: mouse.y, t: now });
    if (P.length < 3) { trailDirty = true; return; }
    for (let it = 0; it < 2; it++) {                    /* Chaikin smoothing, ends kept */
      const Q = [P[0]];
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1];
        Q.push({ x: a.x * .75 + b.x * .25, y: a.y * .75 + b.y * .25, t: a.t * .75 + b.t * .25 },
               { x: a.x * .25 + b.x * .75, y: a.y * .25 + b.y * .75, t: a.t * .25 + b.t * .75 });
      }
      Q.push(P[P.length - 1]); P = Q;
    }
    const n = P.length, L = [], R = [];
    let head = 0;
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
      const f = i / (n - 1), k = Math.max(0, 1 - (now - P[i].t) / LIFE);
      const w = 3 * Math.pow(f, 1.2) * Math.sqrt(k);    /* half width, 0 at the tail */
      if (i === n - 1) head = w;
      L.push(P[i].x - ty * w, P[i].y + tx * w); R.push(P[i].x + ty * w, P[i].y - tx * w);
    }
    const hx = P[n - 1].x, hy = P[n - 1].y;
    tctx.beginPath();
    /* the ribbon as quads, all in one path and one fill with the nonzero rule: sharp turns cannot leave gaps or wedges */
    for (let i = 0; i < L.length - 2; i += 2) {
      tctx.moveTo(L[i], L[i + 1]); tctx.lineTo(L[i + 2], L[i + 3]); tctx.lineTo(R[i + 2], R[i + 3]); tctx.lineTo(R[i], R[i + 1]); tctx.closePath();
    }
    tctx.moveTo(hx + head, hy); tctx.arc(hx, hy, Math.max(head, 0.01), 0, Math.PI * 2);
    const g = tctx.createLinearGradient(P[0].x, P[0].y, hx, hy);
    g.addColorStop(0, hexA(acc, 0)); g.addColorStop(0.55, hexA(acc, 0.6)); g.addColorStop(1, root.dataset.theme === 'light' ? 'rgba(10,10,11,.9)' : 'rgba(255,255,255,.9)');
    tctx.fillStyle = g; tctx.fill();
    /* cut the tail out under the dot: the dot inverts colours, so white under it would show as a black spot */
    tctx.globalCompositeOperation = 'destination-out';
    tctx.beginPath(); tctx.arc(mouse.x, mouse.y, 6.6, 0, Math.PI * 2); tctx.fill();
    tctx.globalCompositeOperation = 'source-over';
    trailDirty = true;
  }
  function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, a).toFixed(3)})`; }

  function loop() { drawCursor(); requestAnimationFrame(loop); }
  if (useCur) requestAnimationFrame(loop);
})();
