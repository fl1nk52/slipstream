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
  /* ---------- compare sliders ----------
     Drag (or hover with a mouse) to move the split. For the style sliders, whenever one side is fully
     hidden it turns into the next style, so swiping back and forth walks through all four. */
  const SNAMES = [['Классика', 'Classic'], ['Карточки', 'Cards'], ['Эфир', 'Broadcast'], ['Линии', 'Lines']];
  function compare(el, opt) {
    if (!el) return;
    const tl = $('.tag-l', el), tr = $('.tag-r', el), ia = $('.a', el), ib = $('.b', el);
    let p = 50, target = 50, a = 0, b = 1, user = false, hover = false, vis = false;
    const names = el.dataset.set ? $('.snames[data-for="' + el.id + '"]') : null;
    function label() {
      if (!el.dataset.set) return;
      const k = lang() === 'en' ? 1 : 0;
      tl.textContent = SNAMES[a][k]; tr.textContent = SNAMES[b][k];
      if (names) $$(':scope > span', names).forEach((s, i) => s.className = i === a || i === b ? 'on' : '');
    }
    function src(i) { return B + 'assets/styles/' + el.dataset.set + '-' + i + '.webp' + V; }
    function next(skip, from) { let n = (from + 1) % 4; if (n === skip) n = (n + 1) % 4; return n; }
    function edge() {
      if (!el.dataset.set) return;
      if (p <= 2 && !el.dataset.lockA) { a = next(b, Math.max(a, b)); ia.src = src(a); el.dataset.lockA = 1; label(); }
      if (p >= 98 && !el.dataset.lockB) { b = next(a, Math.max(a, b)); ib.src = src(b); el.dataset.lockB = 1; label(); }
      if (p > 10) delete el.dataset.lockA;
      if (p < 90) delete el.dataset.lockB;
    }
    function set(v) { p = Math.max(0, Math.min(100, v)); el.style.setProperty('--p', p.toFixed(2) + '%'); edge(); }
    const at = e => { const r = el.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
    let dragging = false;
    el.addEventListener('pointerdown', e => { user = true; dragging = true; el.setPointerCapture(e.pointerId); target = at(e); });
    el.addEventListener('pointermove', e => {
      if (dragging) { target = at(e); return; }
      if (opt.hover && e.pointerType === 'mouse') { user = true; hover = true; target = at(e) < 50 ? 100 : 0; }
    });
    const up = () => { dragging = false; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', () => { if (opt.hover && hover) { hover = false; target = 50; } });
    new IntersectionObserver(es => vis = es[0].isIntersecting).observe(el);
    label();
    const t0 = performance.now();
    (function loop(now) {
      requestAnimationFrame(loop);
      if (!vis) return;
      if (!user && !reduce && opt.sweep) target = 50 + 62 * Math.sin((now - t0) / 2600);   /* goes past the edges, so it rests there a moment */
      if (Math.abs(target - p) > .05) set(p + (Math.max(0, Math.min(100, target)) - p) * (dragging ? .3 : user ? .15 : .08));
    })(t0);
  }
  compare($('#cmpS'), { sweep: true });
  compare($('#cmpR'), { sweep: true });
  compare($('#cmpSpot'), { sweep: true });

  /* ---------- palette and font: a new one every 2 s, cross-faded ---------- */
  const pv = $('#palView');
  if (pv) {
    const keys = $$('#palChips button, #fontChips button');
    const imgs = $$('img', pv);
    let cur = 0, front = 0, pause = 0, pvis = false;
    new IntersectionObserver(es => pvis = es[0].isIntersecting).observe(pv);
    function show(i) {
      cur = i; keys.forEach((k, j) => k.classList.toggle('on', j === i));
      const back = imgs[1 - front];
      back.onload = () => { back.classList.add('on'); imgs[front].classList.remove('on'); front = 1 - front; };
      back.src = B + 'assets/styles/' + keys[i].dataset.k + '.webp' + V;
    }
    keys.forEach((k, i) => k.addEventListener('click', () => { pause = performance.now() + 6000; show(i); }));
    setInterval(() => { if (pvis && !document.hidden && !reduce && performance.now() > pause) show((cur + 1) % keys.length); }, 2000);
  }

  /* settings tabs */
  chips('#appTabs', d => { const i = $('#appImg'); i.dataset.app = d.t; i.src = `${B}assets/app/settings-${d.t}${sfx()}.webp${V}`; });


  /* ---------- motion ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('.hi').forEach((e, i) => setTimeout(() => e.classList.add('in'), 120 + i * 140));
  $$('.bento .tile').forEach((e, i) => e.style.transitionDelay = (i % 4) * 80 + 'ms');
  $$('.tl li, .steps li').forEach((e, i) => e.style.transitionDelay = (i % 4) * 90 + 'ms');
  /* story: the cockpit pins, the camera flies to each widget while you scroll */
  const screen = $('#screen'), story = $('#tour'), pin = $('.story-pin'), ws = $$('#screen .w'), caps = $$('#storyCap .cap-step'), bar = $('#storyBar');
  const STEPS = 8;
  let lastStep = -1;
  function focus(step) {
    const group = ws.filter(w => +w.dataset.step === step);
    screen.classList.toggle('zoom', group.length > 0);
    if (!group.length) { screen.style.setProperty('--z', 1); screen.style.setProperty('--x', '0px'); screen.style.setProperty('--y', '0px'); return; }
    const SW = screen.offsetWidth, SH = screen.offsetHeight, PW = pin.clientWidth, PH = pin.clientHeight;
    let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
    /* from the inline % position and the file's own aspect, so it works before the image has loaded */
    group.forEach(w => {
      const L = parseFloat(w.style.left) / 100 * SW, T = parseFloat(w.style.top) / 100 * SH, Wd = parseFloat(w.style.width) / 100 * SW;
      const Hd = Wd * (+w.getAttribute('height') || 1) / (+w.getAttribute('width') || 1);
      l = Math.min(l, L); t = Math.min(t, T); r = Math.max(r, L + Wd); b = Math.max(b, T + Hd);
    });
    const wide = PW > 820, onLeft = (l + r) / 2 < SW / 2;
    $('#storyCap').classList.toggle('right', wide && onLeft);   /* the caption goes to the other side */
    const room = wide ? PW * .5 : PW * .9;
    const z = Math.max(1, Math.min(2.2, room / (r - l), (wide ? PH * .8 : PH * .5) / (b - t)));
    const tx = wide ? (onLeft ? PW * .3 : PW * .7) : PW * .5, ty = wide ? PH * .5 : PH * .33;   /* where the widget should end up in the view */
    let x = tx - PW / 2 - ((l + r) / 2 - SW / 2) * z;
    let y = ty - PH / 2 - ((t + b) / 2 - SH / 2) * z;
    const mx = Math.max(0, (SW * z - PW) / 2), my = Math.max(0, (SH * z - PH) / 2);
    x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
    screen.style.setProperty('--z', z.toFixed(3)); screen.style.setProperty('--x', x.toFixed(1) + 'px'); screen.style.setProperty('--y', y.toFixed(1) + 'px');
  }
  function storyTick() {
    const r = story.getBoundingClientRect(), pinTop = 61;
    const p = Math.max(0, Math.min(.9999, (pinTop - r.top) / (r.height - (innerHeight - pinTop))));
    bar.style.width = (p * 100).toFixed(1) + '%';
    const step = Math.floor(p * STEPS);
    if (step === lastStep) return; lastStep = step;
    ws.forEach(w => { const s = +w.dataset.step; w.classList.toggle('show', s <= step); w.classList.toggle('now', s === step); });
    caps.forEach(c => c.classList.toggle('on', +c.dataset.step === step));
    focus(step);
  }
  addEventListener('scroll', storyTick, { passive: true });
  addEventListener('resize', () => { lastStep = -1; storyTick(); });
  ws.forEach(w => w.addEventListener('load', () => { if (+w.dataset.step === lastStep) focus(lastStep); }));
  storyTick();

  /* radar spotter: the app's DrawRadar ported 1:1 (same geometry and colours), driven by a 12 s demo loop */
  $$('.radar-cv').forEach(rc => {
    const g = rc.getContext('2d'), H = 400, W = 360, cx = W / 2, cy = H / 2;
    const carH = H * .25, carW = H * .125, lane = H * .21, cr = carW * .22, carLen = 4.6;
    const CAR = '#F0B35A', DANGER = '#F0646A';
    /* offsets in metres along the track (+ = ahead) for each car over time */
    const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
    const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
    function scene(t) {
      const L = [], R = [], Q = [];
      /* a car comes up on the right, sits alongside, then drops back */
      if (t > 1 && t < 9) R.push(t < 3 ? lerp(-9, -2, ease((t - 1) / 2)) : t < 6 ? lerp(-2, 1.2, ease((t - 3) / 3)) : lerp(1.2, -9, ease((t - 6) / 3)));
      /* a car on the left for a while */
      if (t > 4 && t < 11) L.push(t < 6 ? lerp(8, 0.6, ease((t - 4) / 2)) : t < 9 ? lerp(0.6, -.8, ease((t - 6) / 3)) : lerp(-.8, 9, ease((t - 9) / 2)));
      /* queue ahead and behind while someone is alongside */
      if ((t > 2 && t < 10)) { Q.push(lerp(9.5, 7.5, ease((t - 2) / 4))); }
      if (t > 5 && t < 10) Q.push(lerp(-12, -7, ease((t - 5) / 3)));
      return { L, R, Q };
    }
    function rr(x, y, w, h, r, fill) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); }
    function car(x, off, fill) {
      const l = x - carW / 2, t = cy - carH / 2 - off / carLen * carH;
      g.beginPath(); g.roundRect(l - 1, t - 1, carW + 2, carH + 2, cr); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.stroke();
      rr(l, t, carW, carH, cr, fill);
    }
    let t0 = performance.now(), radarVis = false;
    new IntersectionObserver(es => radarVis = es[0].isIntersecting).observe(rc);
    (function draw(now) {
      requestAnimationFrame(draw);
      if (!radarVis || document.hidden) return;
      const t = ((now - t0) / 1000) % 12, s = scene(t);
      g.clearRect(0, 0, W, H);
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      g.fillStyle = 'rgba(255,255,255,.16)';
      for (const y of [cy - carH / 2, cy + carH / 2]) g.fillRect(H * .08, Math.round(y), W - H * .16, 2);
      const barW = Math.max(3, H * .03) * 2, barH = H * .62;
      [[s.L, -1], [s.R, 1]].forEach(([cars, side]) => {
        let closest = 0;
        cars.forEach(o => { const v = Math.max(-carLen, Math.min(carLen, o)); const ov = 1 - Math.abs(v) / carLen; closest = Math.max(closest, ov); car(cx + side * lane, v, ov > .25 ? DANGER : CAR); });
        const fill = cars.length ? (closest > .25 ? DANGER : CAR) : 'rgba(255,255,255,.12)';
        const bx = side < 0 ? H * .04 : W - H * .04 - barW;
        rr(bx, cy - barH / 2, barW, barH, barW / 2, fill);
      });
      if (s.L.length || s.R.length) s.Q.forEach(o => car(cx, o, 'rgba(255,255,255,.45)'));
      car(cx, 0, '#fff');
      g.restore();
    })(t0);
  });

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

  /* ---------- try it: a full-screen demo with the real settings window ---------- */
  const demo = $('#demo');
  if (demo) {
    const win = $('#dWin'), note = $('#dNote');
    let noteT;
    function say(ru, en) { note.textContent = lang() === 'en' ? en : ru; note.classList.add('show'); clearTimeout(noteT); noteT = setTimeout(() => note.classList.remove('show'), 2200); }
    function open() { demo.hidden = false; root.classList.add('demo-on'); startApp(); setTimeout(() => say('Включай виджеты переключателями', 'Turn widgets on with the switches'), 700); }
    function close(toDownload) {
      if (demo.classList.contains('out')) return;
      /* jump while the demo still covers the page, then fade it out: no visible scrolling or jerk */
      if (toDownload) scrollTo({ top: $('#download').offsetTop - 61, behavior: 'instant' });
      demo.classList.add('out');
      setTimeout(() => { demo.hidden = true; demo.classList.remove('out'); root.classList.remove('demo-on'); }, 450);
    }
    $('#tryYes').addEventListener('click', open);
    $('#tryNo').addEventListener('click', () => $('#download').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }));
    $('#dExit').addEventListener('click', () => close(true));
    addEventListener('keydown', e => { if (e.key === 'Escape' && !demo.hidden) close(false); });

    /* scrolling stays inside the app window; the demo is left only with the Exit button or Esc */
    /* the settings window: the app rebuilt in HTML (js/app.js); the widgets: the app's own drawing code on canvas (js/wlive.js) */
    const scr = $('#dScreen');
    const box = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const hit = (a, b, m) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m;
    /* a widget switched on goes to its own spot, or to the first free spot left of the window, so it never hides under it */
    function place(w) {
      if (w.dataset.moved || w.classList.contains('off')) return;
      const S = scr.getBoundingClientRect(), ww = w.offsetWidth, wh = w.offsetHeight;
      if (!ww) return;
      const busy = $$('.dw', demo).filter(o => o !== w && !o.classList.contains('off') && o.offsetWidth).map(box);
      const hard = [box($('.d-exit button', demo))];
      if (!win.classList.contains('closed')) hard.push(box(win));
      const at = (x, y) => ({ l: S.left + x, t: S.top + y, r: S.left + x + ww, b: S.top + y + wh });
      const inside = a => a.r <= S.right - 4 && a.b <= S.bottom - 4 && !hard.some(o => hit(a, o, 8));
      const over = a => busy.reduce((n, o) => n + Math.max(0, Math.min(a.r, o.r + 8) - Math.max(a.l, o.l - 8)) * Math.max(0, Math.min(a.b, o.b + 8) - Math.max(a.t, o.t - 8)), 0);
      const set = (x, y) => { w.style.left = (x / S.width * 100) + '%'; w.style.top = (y / S.height * 100) + '%'; };
      const dx = parseFloat(w.dataset.l) / 100 * S.width, dy = parseFloat(w.dataset.t) / 100 * S.height;
      if (inside(at(dx, dy)) && !over(at(dx, dy))) return set(dx, dy);
      /* the first free spot, column by column; with a full screen the spot that covers the least of the others */
      let best = null, bestN = Infinity;
      const sx = S.width * 0.01, sy = S.height * 0.02;
      for (let x = sx; x + ww < S.width; x += sx) for (let y = sy; y + wh < S.height; y += sy) {
        const a = at(x, y); if (!inside(a)) continue;
        const n = over(a); if (!n) return set(x, y);
        if (n < bestN) { bestN = n; best = [x, y]; }
      }
      best ? set(best[0], best[1]) : set(dx, dy);
    }
    function showW(k, on) {
      const w = $('.dw[data-w="' + k + '"]', demo); if (!w) return;
      if (on && !w.dataset.live && window.SSW) { SSW.overlay(w, k); w.dataset.live = '1'; }
      w.classList.toggle('off', !on);
      if (on) requestAnimationFrame(() => requestAnimationFrame(() => place(w)));
    }
    function align(k, how) {
      const w = $('.dw[data-w="' + k + '"]', demo); if (!w || w.classList.contains('off')) return;
      const S = scr.getBoundingClientRect(), r = w.getBoundingClientRect(); let x = r.left - S.left, y = r.top - S.top;
      if (how === 'al.left') x = 0; if (how === 'al.hcenter') x = (S.width - r.width) / 2; if (how === 'al.right') x = S.width - r.width;
      if (how === 'al.top') y = 0; if (how === 'al.vcenter') y = (S.height - r.height) / 2; if (how === 'al.bottom') y = S.height - r.height;
      w.style.left = (x / S.width * 100) + '%'; w.style.top = (y / S.height * 100) + '%'; w.dataset.moved = '1'; remember(w);
    }
    function remember(w) { const S = window.SSApp && window.SSApp.S, s = S && S[w.dataset.w]; if (s) { s.X = Math.round(parseFloat(w.style.left) * 19.2); s.Y = Math.round(parseFloat(w.style.top) * 10.8); } }
    let app = null;
    function startApp() {
      if (app || !window.SSApp) return;
      const S = window.SSApp.S;
      ['standings', 'relative', 'fuel', 'spotter', 'inputs', 'pit', 'safety', 'wind', 'chat', 'p2p', 'stopped', 'pace', 'meme'].forEach(k => S[k] && (S[k].Enabled = false));
      S.Locked = true; S.Language = lang();
      app = window.SSApp.mount($('#dApp'), {
        widget: showW,
        align,
        lock: moving => { demo.classList.toggle('move', moving); if (moving) say('Тяни виджеты мышкой', 'Drag the widgets with the mouse'); },
        hide: h => demo.classList.toggle('hidden-ov', h),
        reset: k => { const w = $('.dw[data-w="' + k + '"]', demo); if (w) { w.style.left = w.dataset.l; w.style.top = w.dataset.t; delete w.dataset.moved; remember(w); } },
      });
    }
    $$('.dw', demo).forEach(w => { w.dataset.l = w.style.left; w.dataset.t = w.style.top; });
    /* the window: close to "tray", drag by its title bar */
    $('#dClose').addEventListener('click', () => { win.classList.add('closed'); $('#dOpen').hidden = false; });
    $('#dOpen').addEventListener('click', () => { win.classList.remove('closed'); $('#dOpen').hidden = true; });
    function drag(handle, el, onMove) {
      handle.addEventListener('pointerdown', e => {
        if (e.target.closest('button')) return;
        if (onMove === null) return;
        e.preventDefault(); handle.setPointerCapture(e.pointerId);
        const sx = e.clientX, sy = e.clientY, start = onMove.start();
        const mv = ev => onMove.move(start, ev.clientX - sx, ev.clientY - sy);
        const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); };
        handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up);
      });
    }
    drag($('#dBar'), win, {
      start: () => { const r = win.getBoundingClientRect(); win.style.right = 'auto'; win.style.bottom = 'auto'; win.style.translate = 'none'; return r; },
      move: (r, dx, dy) => { win.style.left = Math.max(-r.width + 80, Math.min(innerWidth - 80, r.left + dx)) + 'px'; win.style.top = Math.max(0, Math.min(innerHeight - 40, r.top + dy)) + 'px'; }
    });
    $$('.dw', demo).forEach(w => drag(w, w, {
      start: () => ({ l: parseFloat(w.style.left), t: parseFloat(w.style.top), W: scr.offsetWidth, H: scr.offsetHeight }),
      move: (s, dx, dy) => { if (!demo.classList.contains('move')) return; w.style.left = (s.l + dx / s.W * 100) + '%'; w.style.top = (s.t + dy / s.H * 100) + '%'; w.dataset.moved = '1'; remember(w); }
    }));
  }

  /* ---------- cursor ----------
     The dot is moved inside the pointer event itself (no easing, no lag).
     A comet tail behind it follows the real path of the pointer. */
  const mouse = { x: -100, y: -100, nx: 0, ny: 0, px: -100, py: -100, vx: 0, vy: 0 };
  const cur = $('.cur'), cdot = $('.cur-dot'), trail = $('.cur-trail'), tctx = trail.getContext('2d');
  const pts = []; let trailDirty = false;
  /* the bitmap follows the canvas's own box: with scrollbar-gutter: stable, 100vw and innerWidth include the scrollbar
     but the box does not, and a stretched bitmap drifts away from the pointer towards the right edge */
  function sizeTrail() {
    const d = Math.min(2, devicePixelRatio || 1), r = trail.getBoundingClientRect();
    trail.width = Math.round(r.width * d); trail.height = Math.round(r.height * d);
    tctx.setTransform(trail.width / r.width, 0, 0, trail.height / r.height, 0, 0);
  }
  const useCur = fine;
  if (useCur) root.classList.add('has-cur');
  sizeTrail(); addEventListener('resize', sizeTrail);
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
    const hx = P[n - 1].x, hy = P[n - 1].y;
    tctx.beginPath();
    /* the ribbon as quads, all in one path and one fill with the nonzero rule: sharp turns cannot leave gaps or wedges */
    for (let i = 0; i < L.length - 2; i += 2) {
      tctx.moveTo(L[i], L[i + 1]); tctx.lineTo(L[i + 2], L[i + 3]); tctx.lineTo(R[i + 2], R[i + 3]); tctx.lineTo(R[i], R[i + 1]); tctx.closePath();
    }
    tctx.moveTo(hx + head, hy); tctx.arc(hx, hy, Math.max(head, 0.01), 0, Math.PI * 2);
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
