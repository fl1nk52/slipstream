(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = t => t * t * (3 - 2 * t);
  /* keyframes: [[p, value], ...] -> eased value at p */
  function kf(p, k) {
    if (p <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) {
      if (p <= k[i][0]) {
        const [p0, v0] = k[i - 1], [p1, v1] = k[i];
        return v0 + (v1 - v0) * smooth((p - p0) / (p1 - p0));
      }
    }
    return k[k.length - 1][1];
  }
  const lang = () => root.lang === 'en' ? 'en' : 'ru';

  /* ---------- language ---------- */
  $('#lang').addEventListener('click', (e) => {
    if (window.SS_PAGE) {
      /* separate /ru/ and /en/ pages: go to the other one, same scroll spot */
      const to = lang() === 'ru' ? 'en' : 'ru';
      try { localStorage.setItem('ss-lang', to); } catch (er) {}
      e.stopImmediatePropagation();
      location.href = '../' + to + '/' + location.hash;
      return;
    }
    root.lang = lang() === 'ru' ? 'en' : 'ru';
    try { localStorage.setItem('ss-lang', root.lang); } catch (e) {}
    buildHero(); buildStage(); lastP = -1; palKey = '';
  });

  /* ---------- release info ---------- */
  fetch('https://api.github.com/repos/fl1nk52/slipstream/releases/latest')
    .then(r => r.ok ? r.json() : null).then(j => {
      if (!j || !j.tag_name) return;
      const v = j.tag_name.startsWith('v') ? j.tag_name : 'v' + j.tag_name;
      $$('[data-version]').forEach(e => e.textContent = v);
      /* exact size of the exe in MB as Windows shows it (1 MB = 1024 x 1024 bytes) */
      const a = (j.assets || []).find(x => /\.exe$/i.test(x.name));
      if (a && a.size) {
        const mb = (a.size / 1048576).toFixed(1);
        $$('[data-size]').forEach(e => e.textContent = e.hasAttribute('data-dot') ? mb : mb.replace('.', ','));
      }
    }).catch(() => {});

  /* ---------- nav, reveal, toast ---------- */
  const nav = $('.nav');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$('.reveal').forEach((e, i) => { e.style.transitionDelay = (e.closest('.cards,.install') ? (i % 3) * 90 : 0) + 'ms'; io.observe(e); });
  setTimeout(() => $$('.hero .reveal').forEach((e, i) => setTimeout(() => e.classList.add('in'), i * 110)), 80);
  let toastT;
  $$('[data-dl]').forEach(a => a.addEventListener('click', () => {
    const t = $('#toast'); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 5000);
  }));

  /* ---------- cursor ----------
     The dot is moved inside the pointer event itself (no easing, no lag).
     A comet tail behind it follows the real path of the pointer. */
  const mouse = { x: -100, y: -100, nx: 0, ny: 0, px: -100, py: -100, vx: 0, vy: 0 };
  const cur = $('.cur'), cdot = $('.cur-dot'), trail = $('.cur-trail'), tctx = trail.getContext('2d');
  const pts = []; let trailDirty = false;
  function sizeTrail() { const d = Math.min(2, devicePixelRatio || 1); trail.width = innerWidth * d; trail.height = innerHeight * d; tctx.setTransform(d, 0, 0, d, 0, 0); }
  sizeTrail(); addEventListener('resize', sizeTrail);
  const useCur = fine;
  if (useCur) root.classList.add('has-cur');
  let lastT = 0, lastEv = 0;
  function setHover(el) {
    const h = !!(el && el.closest && el.closest('a,button,[data-pal]'));
    if (h !== root.classList.contains('cur-hover')) root.classList.toggle('cur-hover', h);
  }
  addEventListener('pointermove', e => {
    const dx = e.clientX - mouse.x, dy = e.clientY - mouse.y;
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = e.clientX / innerWidth - 0.5; mouse.ny = e.clientY / innerHeight - 0.5;
    if (!useCur || e.pointerType !== 'mouse') return;
    cdot.style.translate = `${mouse.x}px ${mouse.y}px`;
    const now = performance.now();
    if (!cur.classList.contains('live')) { cur.classList.add('live'); mouse.vx = mouse.vy = 0; }
    else {
      const dt = Math.min(0.1, Math.max(0.004, (now - lastT) / 1000));
      const k = 1 - Math.exp(-dt * 14);
      mouse.vx += (dx / dt - mouse.vx) * k; mouse.vy += (dy / dt - mouse.vy) * k;
    }
    lastT = lastEv = now;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const c of (evs.length ? evs : [e])) pts.push({ x: c.clientX, y: c.clientY, t: now });
    if (pts.length > 80) pts.splice(0, pts.length - 80);
    setHover(e.target);
  }, { passive: true });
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
    if (trailDirty) { tctx.clearRect(0, 0, innerWidth, innerHeight); trailDirty = false; }
    if (pts.length < 2 || root.classList.contains('cur-hover') || !cur.classList.contains('live')) return;
    const acc = '#8A8A8A';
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
    tctx.beginPath(); tctx.moveTo(L[0], L[1]);
    for (let i = 2; i < L.length; i += 2) tctx.lineTo(L[i], L[i + 1]);
    const hx = P[n - 1].x, hy = P[n - 1].y;
    tctx.arc(hx, hy, Math.max(head, 0.01), Math.atan2(L[L.length - 1] - hy, L[L.length - 2] - hx), Math.atan2(R[R.length - 1] - hy, R[R.length - 2] - hx), true);
    for (let i = R.length - 2; i >= 0; i -= 2) tctx.lineTo(R[i], R[i + 1]);
    tctx.closePath();
    const g = tctx.createLinearGradient(P[0].x, P[0].y, hx, hy);
    g.addColorStop(0, hexA(acc, 0)); g.addColorStop(0.55, hexA(acc, 0.6)); g.addColorStop(1, 'rgba(255,255,255,.9)');
    tctx.fillStyle = g; tctx.fill();
    /* cut the tail out under the dot: the dot inverts colours, so white under it would show as a black spot */
    tctx.globalCompositeOperation = 'destination-out';
    tctx.beginPath(); tctx.arc(mouse.x, mouse.y, 6.6, 0, Math.PI * 2); tctx.fill();
    tctx.globalCompositeOperation = 'source-over';
    trailDirty = true;
  }
  function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, a).toFixed(3)})`; }

  /* magnetic buttons + card spotlight */
  if (fine) {
    $$('.magnetic').forEach(b => {
      b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px,${(e.clientY - r.top - r.height / 2) * 0.28}px)`; });
      b.addEventListener('mouseleave', () => b.style.transform = '');
    });
    $$('.card').forEach(c => c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));
  }

  /* ---------- hero widgets ---------- */
  const heroRel = $('#heroRel'), heroIn = $('#heroInputs'), heroVis = $('#heroVisual');
  function buildHero() {
    /* real animations rendered by the app (Black theme) */
    const sfx = lang() === 'en' ? '-en' : '';
    heroRel.innerHTML = `<img src="${window.SS_BASE||''}assets/anim/relative${sfx}.webp?v=152" alt="" width="500" height="277" decoding="async" style="display:block">`;
    heroIn.innerHTML = `<img src="${window.SS_BASE||''}assets/anim/inputs${sfx}.webp?v=152" alt="" width="470" height="81.5" decoding="async" style="display:block">`;
    fitHero();
  }
  function fitHero() {
    const w = heroVis.clientWidth, s = Math.min(1.08, w / 580);
    heroRel.style.transform = `scale(${s})`; heroIn.style.transform = `scale(${s})`;
    heroIn.style.left = (90 * s) + 'px'; heroIn.style.top = (330 * s) + 'px'; heroRel.style.top = (20 * s) + 'px';
    heroVis.style.height = (430 * s) + 'px';
  }

  /* ---------- speed lines ---------- */
  const cv = $('#speed'), cx = cv.getContext('2d');
  let CW = 0, CH = 0, DPR = 1;
  const lines = [];
  function sizeCanvas() {
    DPR = Math.min(1.5, devicePixelRatio || 1); CW = cv.clientWidth; CH = cv.clientHeight;
    cv.width = CW * DPR; cv.height = CH * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  for (let i = 0; i < 160; i++) lines.push({ a: Math.random() * Math.PI * 2, d: Math.random(), s: 0.25 + Math.random() * 0.9, w: Math.random() < 0.15 ? 2 : 1, hue: Math.random() });
  function drawSpeed(dt) {
    /* the page can load inside a frame that has no size yet (embedded previews): re-measure until it has one */
    if (cv.clientWidth !== CW || cv.clientHeight !== CH) sizeCanvas();
    if (!CW || !CH) return;
    cx.clearRect(0, 0, CW, CH);
    const vx = CW * (0.66 + mouse.nx * 0.06), vy = CH * (0.46 + mouse.ny * 0.06), R = Math.hypot(CW, CH) * 0.75;
    for (const L of lines) {
      L.d += dt * L.s * (0.25 + L.d * 1.6) * 0.42;
      if (L.d > 1) { L.d = 0.02 + Math.random() * 0.05; L.a = Math.random() * Math.PI * 2; }
      const d0 = L.d * L.d * R, d1 = d0 + (20 + L.d * 180) * L.s;
      const c = Math.cos(L.a), s = Math.sin(L.a) * 0.62;
      const al = clamp(L.d * 1.4, 0, 1) * 0.4;
      cx.strokeStyle = L.hue < 0.18 ? `rgba(255,255,255,${al})` : `rgba(${140 + L.hue * 70 | 0},${140 + L.hue * 70 | 0},${140 + L.hue * 70 | 0},${al})`;
      cx.lineWidth = L.w * (0.5 + L.d);
      cx.beginPath(); cx.moveTo(vx + c * d0, vy + s * d0); cx.lineTo(vx + c * d1, vy + s * d1); cx.stroke();
    }
  }

  /* ---------- tour stage ---------- */
  const stage = $('#stage'), screen = $('#screen'), bgImg = $('.track-bg img');
  /* the backdrop is a clean in-game screenshot; every widget on it is a real animation from the app,
     only the relative swaps to a live copy for the palette and size steps */
  const LAYOUT = {
    standings: { x: 2, y: 2, anim: 'standings', w: 539.5 },
    sr: { x: 24, y: 372, anim: 'safety', w: 234 },
    fuel: { x: 280, y: 710, anim: 'fuel', w: 229.5 },
    inputs: { x: 614, y: 522, anim: 'inputs', w: 373.7 },
    wind: { x: 1465, y: 104, anim: 'wind', w: 132.6 },
    chat: { x: 1280, y: 284, anim: 'chat', w: 319.2 },
    relReal: { x: 1095, y: 619, anim: 'relative', w: 503 },
    spotL: { x: 488.75, y: 296.25, anim: 'spotter', w: 249, h: 227, clip: 12, side: 'l' },
    spotR: { x: 1102.5, y: 296.25, anim: 'spotter', w: 249, h: 227, clip: 12, side: 'r' },
    relative: { x: 1600 - 496, y: 900 - 259.5, s: 0.946, anchor: 'br' },
  };
  const els = {};
  function buildStage() {
    const l = SSW.L[lang()];
    stage.innerHTML = '';
    for (const [id, o] of Object.entries(LAYOUT)) {
      const k = o.k || id;
      const d = document.createElement('div');
      d.className = 'w'; d.style.left = o.x + 'px'; d.style.top = o.y + 'px';
      if (o.anchor === 'br') d.style.transformOrigin = '100% 100%';
      if (o.anim) {
        /* real frames rendered by the app itself (SlipStream.exe --shots), one animated WebP per widget */
        const src = `${window.SS_BASE||''}assets/anim/${o.anim}${lang() === 'en' ? '-en' : ''}.webp?v=152`;
        const sz = o.h ? `width:${o.w}px;height:${o.h}px` : `width:${o.w}px`;
        const img = `<img src="${src}" alt="" decoding="async" loading="lazy" style="${sz};display:block;max-width:none${o.side === 'r' ? `;margin-left:${o.clip - o.w}px` : ''}">`;
        d.innerHTML = o.clip ? `<div style="width:${o.clip}px;overflow:hidden">${img}</div>` : img;
        stage.appendChild(d); els[id] = { el: d, base: o }; continue;
      }
      d.innerHTML = SSW.W[k](l, o.o);
      const p = d.firstElementChild;
      if (k !== 'spotter') {
        const br = o.anchor === 'br';
        p.insertAdjacentHTML('beforeend', '<div class="editbox"></div>');
        d.insertAdjacentHTML('beforeend', `<div class="ed" style="opacity:0;position:absolute;inset:0;pointer-events:none"><div class="nametag" style="${br ? 'left:auto;right:-1px' : ''}">${l.names[k]}</div><div class="grip" style="${br ? 'left:-6px;top:-6px' : 'right:-6px;bottom:-6px'}"></div>${br ? '<svg class="fakecursor" viewBox="0 0 22 22" style="left:-2px;top:-2px"><path d="M2 2 L2 18 L6.5 13.5 L9.5 20 L12 19 L9 12.5 L15 12.5 Z" fill="#fff" stroke="#000" stroke-width="1.2"/></svg>' : ''}</div>`);
      }
      stage.appendChild(d);
      els[id] = { el: d, ed: d.querySelector('.ed'), box: d.querySelector('.editbox'), cur: d.querySelector('.fakecursor'), base: o };
    }
    lastP = -1;
  }

  const tour = $('#tour'), stepsEls = $$('.step'), stepNum = $('#stepNum'), bar = $('#tourBar'), scaleVal = $('#scaleVal'), chips = $$('#chips button');
  const ORDER = [...SSW.ORDER, 'black'];
  const PAL0 = 0.21, PAL1 = 0.39;
  let palKey = '', accNow = '';
  const setAccent = a => { if (a !== accNow) { accNow = a; root.style.setProperty('--accent', a); } };
  let pTarget = 0, pNow = 0, lastP = -1, curStep = -1, counted = false, screenScale = 1;
  function readScroll() {
    const r = tour.getBoundingClientRect();
    pTarget = clamp(-r.top / (r.height - innerHeight), 0, 1);
    nav.classList.toggle('scrolled', scrollY > 30);
  }
  addEventListener('scroll', readScroll, { passive: true });

  chips.forEach((c, i) => c.addEventListener('click', () => {
    const r = tour.getBoundingClientRect(), top = scrollY + r.top, span = r.height - innerHeight;
    const p = PAL0 + (PAL1 - PAL0) * (i / (ORDER.length - 1)) + 0.004;
    scrollTo({ top: top + p * span, behavior: 'smooth' });
  }));

  function countUp() {
    $$('[data-count]').forEach(b => {
      const to = +b.dataset.count, t0 = performance.now();
      const f = now => { const k = clamp((now - t0) / 1200, 0, 1); b.textContent = Math.round(to * smooth(k)); if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  }

  function renderTour(p) {
    /* steps text */
    const st = clamp(Math.floor(p * 5), 0, 4);
    if (st !== curStep) {
      stepsEls.forEach((e, i) => { e.classList.toggle('on', i === st); e.classList.toggle('past', i < st); });
      stepNum.textContent = '0' + (st + 1); curStep = st;
      if (st === 4 && !counted) { counted = true; countUp(); }
    }
    bar.style.width = (p * 100) + '%';

    /* palette */
    const pp = clamp((p - PAL0) / (PAL1 - PAL0), 0, 1) * (ORDER.length - 1);
    let i = Math.floor(pp), f = pp - i;
    if (i >= ORDER.length - 1) { i = ORDER.length - 2; f = 1; }
    f = clamp((f - 0.55) / 0.45, 0, 1);           /* hold each palette, then blend */
    const pk = i + ':' + f.toFixed(3);
    if (pk !== palKey) { palKey = pk; SSW.setPalette(stage, ORDER[i], ORDER[i + 1], smooth(f), 1); }
    const ci = (f > 0.5 ? i + 1 : i) % SSW.ORDER.length;
    chips.forEach((c, k) => c.classList.toggle('on', k === ci && p > PAL0 - 0.02 && p < PAL1 + 0.03));

    /* camera */
    const camX = kf(p, [[0, 560], [0.16, 800], [0.2, 800], [0.25, 1330], [0.58, 1330], [0.63, 800]]);
    const camY = kf(p, [[0, 260], [0.16, 450], [0.2, 450], [0.25, 700], [0.58, 700], [0.63, 450]]);
    const camZ = kf(p, [[0, 1.45], [0.16, 1], [0.2, 1], [0.25, 1.5], [0.58, 1.5], [0.63, 1]]);
    const S = screenScale * camZ, W = screen.clientWidth, H = screen.clientHeight;
    let tx = W / 2 - camX * S, ty = H / 2 - camY * S;
    tx = clamp(tx, W - 1600 * S, 0); ty = clamp(ty, H - 900 * S, 0);
    if (S * 1600 < W) tx = (W - 1600 * S) / 2;
    stage.style.transform = bgImg.style.transform = `translate(${tx}px,${ty}px) scale(${S})`;

    /* widget visibility */
    const dimOthers = kf(p, [[0.19, 1], [0.23, 0.3], [0.58, 0.3], [0.62, 1]]);
    const edit = kf(p, [[0.425, 0], [0.455, 1], [0.575, 1], [0.6, 0]]);
    const relScale = kf(p, [[0.465, 1], [0.5, 1.32], [0.52, 1.32], [0.55, 1.12], [0.56, 1.12], [0.585, 1]]);
    scaleVal.textContent = Math.round(relScale * 100);
    const appear = (a, b) => kf(p, [[a, 0], [b, 1]]);
    const vis = {
      standings: appear(0.0, 0.03), relReal: appear(0.015, 0.045), sr: appear(0.03, 0.06), fuel: appear(0.045, 0.075), inputs: appear(0.06, 0.09),
      spotL: appear(0.075, 0.1), spotR: appear(0.08, 0.105), wind: appear(0.09, 0.12), chat: appear(0.105, 0.135), relative: kf(p, [[0.17, 0], [0.2, 1]]),
    };
    for (const [id, e] of Object.entries(els)) {
      const v = vis[id], o = e.base;
      const s = (id === 'relative' ? relScale : 1) * (o.s || 1);
      e.el.style.opacity = id === 'relReal' ? v * (1 - vis.relative) : v * (id === 'relative' ? 1 : dimOthers);
      e.el.style.transform = `translateY(${id === 'relative' ? 0 : (1 - v) * 24}px) scale(${s})`;
      if (e.ed) { e.ed.style.opacity = edit; e.box.style.opacity = edit; }
      if (e.cur) e.cur.style.transform = `scale(${1 / s})`;
    }
  }

  function fitStage() {
    screenScale = screen.clientWidth / 1600;
    lastP = -1;
  }

  function onResize() { sizeCanvas(); fitHero(); fitStage(); readScroll(); }
  addEventListener('resize', onResize);

  /* ---------- loop ---------- */
  let last = performance.now(), heroOn = true, tourOn = false;
  new IntersectionObserver(es => es.forEach(e => heroOn = e.isIntersecting)).observe($('.hero'));
  new IntersectionObserver(es => es.forEach(e => tourOn = e.isIntersecting)).observe(tour);
  const tilt = $('#tilt');
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (useCur) drawCursor();
    if (heroOn || scrollY < innerHeight) {
      drawSpeed(reduce ? dt * 0.35 : dt);
      tilt.style.transform = `rotateY(${-14 + mouse.nx * 10}deg) rotateX(${6 - mouse.ny * 8}deg)`;
    }
    if (tourOn || lastP < 0) {
      pNow += (pTarget - pNow) * (reduce ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.abs(pNow - pTarget) < 0.0002) pNow = pTarget;
      if (pNow !== lastP) { renderTour(pNow); lastP = pNow; }
      SSW.animate(stage, now / 1000);
    }
    requestAnimationFrame(frame);
  }

  buildHero(); buildStage(); onResize();
  requestAnimationFrame(frame);
})();
