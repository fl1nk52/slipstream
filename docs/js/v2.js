(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const fine = matchMedia('(pointer: fine)').matches;
  const B = window.SS_BASE || '';
  const V = '?v=202';
  const lang = () => root.lang === 'en' ? 'en' : 'ru';
  const sfx = () => lang() === 'en' ? '-en' : '';

  /* real app renders have RU and EN versions */
  function langImgs() {
    $$('img[data-anim]').forEach(i => i.src = `${B}assets/anim/${i.dataset.anim}${sfx()}.webp${V}`);
    $$('img[data-app]').forEach(i => i.src = `${B}assets/app/settings-${i.dataset.app}${sfx()}.webp${V}`);
  }
  if (!window.SS_PAGE && lang() === 'en') langImgs();

  /* ---------- language ---------- */
  $('#lang').addEventListener('click', () => {
    const to = lang() === 'ru' ? 'en' : 'ru';
    try { localStorage.setItem('ss-lang', to); } catch (er) {}
    if (window.SS_PAGE) { location.href = '../' + to + '/' + location.hash; return; }
    root.lang = to; langImgs();
  });

  /* ---------- release info ---------- */
  fetch('https://api.github.com/repos/fl1nk52/slipstream/releases?per_page=100')
    .then(r => r.ok ? r.json() : null).then(list => {
      if (!Array.isArray(list) || !list.length) return;
      const rel = list.filter(x => !x.draft && !x.prerelease);
      $$('[data-count]').forEach(e => e.textContent = rel.length);
      const j = rel[0];
      const v = j.tag_name.startsWith('v') ? j.tag_name : 'v' + j.tag_name;
      $$('[data-version]').forEach(e => e.textContent = v);
      const a = (j.assets || []).find(x => /\.exe$/i.test(x.name));
      if (a && a.size) {
        const mb = (a.size / 1048576).toFixed(1);
        $$('[data-size]').forEach(e => e.textContent = lang() === 'en' ? mb : mb.replace('.', ','));
      }
    }).catch(() => {});

  /* ---------- reveal, toast ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$('.tile, .row, .lab, .card, .tl li, .steps li, .head, .mon-row').forEach(e => { e.classList.add('rv'); io.observe(e); });
  let toastT;
  $$('[data-dl]').forEach(a => a.addEventListener('click', () => {
    const t = $('#toast'); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 5000);
  }));

  /* ---------- chips ---------- */
  function chips(sel, fn) {
    const box = $(sel); if (!box) return;
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', box).forEach(x => x.classList.toggle('on', x === b));
      fn(b.dataset);
    });
  }
  /* style compare: Classic on the left, the chosen style on the right */
  const cmp = $('#cmpStyle'), range = $('input', cmp);
  let sty = '1', wid = 'standings';
  const names = { 1: ['Карточки', 'Cards'], 2: ['Эфир', 'Broadcast'], 3: ['Линии', 'Lines'] };
  function setStyle() {
    $('.a', cmp).src = `${B}assets/styles/${wid}-0.webp${V}`;
    $('.b', cmp).src = `${B}assets/styles/${wid}-${sty}.webp${V}`;
    $('#cmpName').textContent = names[sty][lang() === 'en' ? 1 : 0];
  }
  chips('#styleChips', d => { sty = d.s; setStyle(); });
  chips('#styleWidget', d => { wid = d.w; setStyle(); });
  range.addEventListener('input', () => cmp.style.setProperty('--p', range.value + '%'));
  /* palette and font */
  const pal = $('#palImg');
  let pIdx = '2', font = '';
  function setPal() { pal.src = font ? `${B}assets/styles/font-${font}.webp${V}` : `${B}assets/styles/pal-${pIdx}.webp${V}`; }
  chips('#palChips', d => { pIdx = d.p; font = ''; $$('#fontChips button').forEach((x, i) => x.classList.toggle('on', i === 0)); setPal(); });
  chips('#fontChips', d => { font = d.f; pIdx = '2'; $$('#palChips button').forEach(x => x.classList.toggle('on', x.dataset.p === '2')); setPal(); });
  /* spotter */
  chips('#spotChips', d => $('#spotView').classList.toggle('radar', d.v === 'radar'));
  /* settings tabs */
  chips('#appTabs', d => { const i = $('#appImg'); i.dataset.app = d.t; i.src = `${B}assets/app/settings-${d.t}${sfx()}.webp${V}`; });


  /* ---------- motion ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('.hi').forEach((e, i) => setTimeout(() => e.classList.add('in'), 120 + i * 140));
  $$('.bento .tile').forEach((e, i) => e.style.transitionDelay = (i % 4) * 80 + 'ms');
  $$('.tl li, .steps li').forEach((e, i) => e.style.transitionDelay = (i % 4) * 90 + 'ms');
  /* story: the cockpit straightens up, pins, and widgets arrive one by one while you scroll */
  const screen = $('#screen'), story = $('#tour'), ws = $$('#screen .w'), caps = $$('#storyCap .cap-step'), bar = $('#storyBar');
  let lastStep = -1;
  function storyTick() {
    const r = story.getBoundingClientRect(), pinTop = 61;
    const t = Math.max(0, Math.min(1, (r.top - pinTop) / (innerHeight * .7)));
    screen.style.setProperty('--t', reduce ? 0 : t.toFixed(3));
    const p = Math.max(0, Math.min(.9999, (pinTop - r.top) / (r.height - (innerHeight - pinTop))));
    bar.style.width = (p * 100).toFixed(1) + '%';
    const step = Math.floor(p * 8);
    if (step === lastStep) return; lastStep = step;
    ws.forEach(w => { const s = +w.dataset.step; w.classList.toggle('show', s <= step); w.classList.toggle('cur', s === step); });
    screen.classList.toggle('all', step >= 7);
    caps.forEach(c => c.classList.toggle('on', +c.dataset.step === step));
  }
  addEventListener('scroll', storyTick, { passive: true }); addEventListener('resize', storyTick); storyTick();

  /* switching pictures must be instant: load every variant up front */
  addEventListener('load', () => setTimeout(() => {
    const L = sfx(), list = [];
    ['standings', 'relative'].forEach(w => [0, 1, 2, 3].forEach(i => list.push('assets/styles/' + w + '-' + i + '.webp')));
    [0, 1, 2, 3, 4, 5].forEach(i => list.push('assets/styles/pal-' + i + '.webp'));
    ['Arial', 'Consolas', 'Roboto', 'Segoe_UI'].forEach(f => list.push('assets/styles/font-' + f + '.webp'));
    $$('#appTabs button').forEach(b => list.push('assets/app/settings-' + b.dataset.t + L + '.webp'));
    list.forEach(u => { const i = new Image(); i.src = B + u + V; });
  }, 600));

  /* counters */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, to = +el.textContent || +el.dataset.to, t0 = performance.now();
    if (reduce) return;
    (function step(now) { const k = Math.min(1, (now - t0) / 1200); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0);
  }), { threshold: .6 });
  $$('.stats b').forEach(b => cio.observe(b));

  /* speed lines behind the logo */
  const cv = $('#speed'), cx = cv.getContext('2d');
  let lines = [], cw = 0, ch = 0;
  function sizeSpeed() { const d = Math.min(2, devicePixelRatio || 1); cw = cv.clientWidth; ch = cv.clientHeight; cv.width = cw * d; cv.height = ch * d; cx.setTransform(d, 0, 0, d, 0, 0);
    lines = Array.from({ length: Math.round(cw / 22) }, () => mk(true)); }
  function mk(any) { return { x: any ? Math.random() * cw : -400, y: Math.pow(Math.random(), 1.4) * ch * .75, l: 80 + Math.random() * 320, v: 500 + Math.random() * 1400, a: .05 + Math.random() * .22 }; }
  sizeSpeed(); addEventListener('resize', sizeSpeed);
  let heroVis = true;
  new IntersectionObserver(es => heroVis = es[0].isIntersecting).observe(cv);
  let lt = performance.now();
  function speed(now) {
    const dt = Math.min(.05, (now - lt) / 1000); lt = now;
    if (heroVis && !document.hidden) {
      cx.clearRect(0, 0, cw, ch);
      const sp = 1 + Math.min(3, Math.abs(scrollY) / 300);
      for (const s of lines) {
        s.x += s.v * dt * sp; if (s.x - s.l > cw) Object.assign(s, mk(false));
        const g = cx.createLinearGradient(s.x - s.l, 0, s.x, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${s.a})`);
        cx.strokeStyle = g; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(s.x - s.l, s.y); cx.lineTo(s.x, s.y); cx.stroke();
      }
    }
    requestAnimationFrame(speed);
  }
  if (!reduce) requestAnimationFrame(speed);

  /* things that play by themselves until you touch them */
  function auto(box, ms, when) {
    let stop = false, el = $(box); if (!el) return;
    el.addEventListener('pointerdown', () => stop = true, { capture: true });
    let vis = false; new IntersectionObserver(es => vis = es[0].isIntersecting, { threshold: .3 }).observe(el);
    setInterval(() => { if (!stop && vis && !document.hidden) when(); }, ms);
    return () => stop;
  }
  function nextChip(sel) { const bs = $$(sel + ' button'); const i = bs.findIndex(b => b.classList.contains('on')); bs[(i + 1) % bs.length].click(); }
  /* settings tabs every 4.5 s with a progress line */
  const shot = $('.app-shot');
  function restartProg() { shot.classList.remove('run'); void shot.offsetWidth; shot.classList.add('run'); }
  let appStopped = false;
  $('#appTabs').addEventListener('pointerdown', () => { appStopped = true; shot.classList.remove('run'); });
  let appVis = false; new IntersectionObserver(es => { appVis = es[0].isIntersecting; if (appVis && !appStopped) restartProg(); }, { threshold: .3 }).observe(shot);
  setInterval(() => { if (!appStopped && appVis && !document.hidden) { nextChip('#appTabs'); restartProg(); } }, 4500);
  /* style compare: the handle sweeps and the style changes until you grab it */
  let sweep = !reduce, sw0 = performance.now();
  ['pointerdown', 'keydown'].forEach(ev => cmp.addEventListener(ev, () => sweep = false));
  $('#styleChips').addEventListener('pointerdown', () => sweep = false);
  let lastStyle = 0;
  (function sw(now) {
    if (sweep) {
      const p = 50 + 32 * Math.sin((now - sw0) / 1300);
      cmp.style.setProperty('--p', p.toFixed(1) + '%'); range.value = p;
      if (now - lastStyle > 8200) { if (lastStyle) nextChip('#styleChips'); lastStyle = now; }
      requestAnimationFrame(sw);
    }
  })(sw0);
  /* spotter flips between capsule and radar */
  auto('#spotView', 3500, () => nextChip('#spotChips'));
  $('#spotChips').addEventListener('pointerdown', () => { const v = $('#spotView'); v.dispatchEvent(new PointerEvent('pointerdown')); });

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

  function loop() { drawCursor(); requestAnimationFrame(loop); }
  if (useCur) requestAnimationFrame(loop);
})();
