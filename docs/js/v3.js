/* SlipStream site 3: theme, language, live widget cards, the demo with the 2.0 window, cursor */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const fine = matchMedia('(pointer: fine)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lang = () => root.lang === 'en' ? 'en' : 'ru';
  const D = window.SS_APP, A = window.SSApp;
  let app = null;

  /* ---------- theme: the site and the overlays take the app's light or dark look ---------- */
  /* recordings from the real app (assets/rec): light or dark, Russian or English, loaded only when shown */
  const recSrc = k => (window.SS_BASE || '') + 'assets/' + k + '-' + (root.dataset.theme === 'light' ? 'light' : 'dark') + (lang() === 'en' ? '-en' : '') + '.webp?v=405';
  function recSet(im) { const v = recSrc(im.dataset.rec); if (im.getAttribute('src') !== v) im.src = v; }
  function applyTheme() {
    const light = root.dataset.theme === 'light';
    if (A && D) { const S = A.S; S.AppPalette = light ? 6 : 2; S.Colors = Object.assign({}, D.pal[light ? 6 : 2]); if (app) app.rebuild(); }
    $$('img.rec[data-rec]').forEach(recSet);
    const m = $('meta[name="theme-color"]'); if (m) m.content = light ? '#DFE0E2' : '#0E0E10';
  }
  $('#theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('ss-theme', root.dataset.theme); } catch (e) {}
    applyTheme();
  });

  /* ---------- language ---------- */
  $('#lang').addEventListener('click', () => {
    const to = lang() === 'ru' ? 'en' : 'ru';
    try { localStorage.setItem('ss-lang', to); } catch (er) {}
    if (window.SS_PAGE) { location.href = '../' + to + '/' + location.hash; return; }
    root.lang = to; if (A) { A.S.Language = to; if (app) app.setLang(to); }
  });
  if (A) A.S.Language = lang();

  /* ---------- release: version on the button ---------- */
  fetch('https://api.github.com/repos/fl1nk52/slipstream/releases?per_page=20')
    .then(r => r.ok ? r.json() : null).then(list => {
      if (!Array.isArray(list)) return;
      const j = list.find(x => !x.draft && !x.prerelease); if (!j) return;
      $$('[data-version]').forEach(e => e.textContent = j.tag_name.startsWith('v') ? j.tag_name : 'v' + j.tag_name);
      const ex = (j.assets || []).find(x => x.name === 'SlipStream.exe'); if (ex) $$('[data-size]').forEach(e => e.textContent = Math.round(ex.size / 1048576));
    }).catch(() => {});

  /* ---------- reveal, help after the download ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$('.try, .dl h2, .dl .steps, .dl .btn.xl, .rl').forEach(el => { el.classList.add('rv'); io.observe(el); });
  // the file downloads by the link itself; the dialog tells what to do with the blue Windows window
  const ssd = $('#ssd');
  const help = started => { $('#ssdOn').hidden = !started; if (ssd.showModal && !ssd.open) ssd.showModal(); };
  $$('[data-dl]').forEach(a => a.addEventListener('click', () => help(true)));
  $('#ssdShow').addEventListener('click', () => help(false));
  ssd.addEventListener('click', e => { if (e.target === ssd || e.target.closest('[data-close]')) ssd.close(); });

  /* ---------- live widget cards: the app's own drawing on canvas, the demo race ---------- */
  if (window.SSW && A) {
    const S = A.S;
    ['standings', 'relative', 'fuel', 'spotter', 'inputs', 'pit', 'wind', 'chat', 'p2p', 'stopped', 'pace'].forEach(k => S[k] && (S[k].Enabled = false));
    if (S.spotter) S.spotter.Style = 4;
    $$('.lw').forEach(box => { const cv = $('canvas', box); if (!cv) return; SSW.card(cv, box.dataset.w, +box.dataset.h || 300, box.closest('.hero') ? 1.5 : 1.25); });
  }

  /* ---------- tour: the app's big list, driven by scrolling ---------- */
  const tour = $('#tour'), items = $$('#blist li'), panel = $('#panel');
  if (tour) {
    let cur = -1, turn = 0;
    const show = i => {
      if (i === cur) return;
      const dir = i > cur ? 'u' : 'd'; cur = i;
      const li = items[i];
      items.forEach((x, k) => { x.classList.toggle('on', k === i); if (k < i) x.classList.add('seen'); });
      $('#blist').style.setProperty('--i', i);
      $('#pnum').textContent = String(i + 1).padStart(2, '0'); $('#ptot').textContent = '/ ' + items.length;
      const d = $('#pdesc'), em = li.querySelector('em[data-' + lang() + ']') || li.querySelector('em');
      d.textContent = em ? em.textContent : ''; d.classList.remove('sw'); void d.offsetWidth; d.classList.add('sw');
      // the new picture wipes in only once it is decoded, the old one stays under it until then
      const pv = document.createElement('div'); pv.className = 'pv wait';
      const im = document.createElement('img'); im.className = 'rec'; im.alt = ''; im.dataset.rec = 'rec/' + li.dataset.w; recSet(im);
      if (li.dataset.w === 'spotter' && window.SSW) {
        /* both looks of the spotter: capsules (recording) and the radar (live) */
        pv.classList.add('two');
        const fig = (el, ru, en) => { const f = document.createElement('figure'); f.appendChild(el); const c = document.createElement('figcaption'); c.textContent = lang() === 'en' ? en : ru; f.appendChild(c); pv.appendChild(f); };
        /* the radar is the main look, capsules next to it */
        const rd = document.createElement('img'); rd.className = 'rec'; rd.alt = ''; rd.dataset.rec = 'rec/radar'; recSet(rd); fig(rd, 'Радар', 'Radar');
        const bo = document.createElement('img'); bo.className = 'rec'; bo.alt = ''; bo.dataset.rec = 'rec/both'; recSet(bo); fig(bo, 'Оба', 'Both');
        fig(im, 'Капсулы', 'Capsules');
      } else pv.appendChild(im);
      panel.appendChild(pv);
      const me = ++turn;
      const go = () => {
        if (me !== turn) { pv.remove(); return; }
        pv.classList.remove('wait'); if (!reduce) pv.classList.add(dir);
        const olds = $$('.pv', panel).filter(o => o !== pv);
        setTimeout(() => olds.forEach(o => o.remove()), reduce ? 0 : 560);
      };
      (im.decode ? im.decode() : Promise.resolve()).then(go, go);
    };
    const step = () => {
      const r = tour.getBoundingClientRect(), span = tour.offsetHeight - innerHeight;
      const p = Math.min(0.9999, Math.max(0, -r.top / Math.max(1, span)));
      show(Math.floor(p * items.length));
    };
    addEventListener('scroll', step, { passive: true }); addEventListener('resize', step);
    new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); items.forEach(li => { if (li.dataset.w !== 'inputs') { const p = new Image(); p.src = recSrc('rec/' + li.dataset.w); } }); }, { rootMargin: '600px 0px' }).observe(tour);
    items.forEach((li, k) => li.addEventListener('click', () => {
      const span = tour.offsetHeight - innerHeight;
      scrollTo({ top: tour.offsetTop + span * (k + 0.5) / items.length, behavior: reduce ? 'auto' : 'smooth' });
    }));
    step();
  }

  /* ---------- try it: the 2.0 window over an empty screen ---------- */
  const demo = $('#demo');
  if (demo) {
    const win = $('#dWin'), note = $('#dNote');
    let noteT;
    function say(ru, en) { note.textContent = lang() === 'en' ? en : ru; note.classList.add('show'); clearTimeout(noteT); noteT = setTimeout(() => note.classList.remove('show'), 2200); }
    function open() { demo.hidden = false; root.classList.add('demo-on'); startApp();
      /* the window comes up like the app's: a short spring from a little smaller */
      const host = $('#dWin');
      if (host && host.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) host.animate([{ opacity: 0, transform: 'translateY(18px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.22,1.18,.36,1)' });
      /* once the demo covers the page, the page stops drawing: its recordings and live cards would take frames from the window */
      clearTimeout(open.t); open.t = setTimeout(() => { if (!demo.hidden) root.classList.add('demo-full'); }, 600);
      setTimeout(() => say('Включай виджеты переключателями справа от названий', 'Turn widgets on with the switches next to the names'), 700); }
    function close(toDownload) {
      if (demo.classList.contains('out')) return;
      /* jump while the demo still covers the page, then fade it out: no visible scrolling or jerk */
      
      clearTimeout(open.t); root.classList.remove('demo-full');
      demo.classList.add('out');
      setTimeout(() => { demo.hidden = true; demo.classList.remove('out'); root.classList.remove('demo-on'); }, 450);
    }
    $('#tryYes').addEventListener('click', open);
    $$('[data-demo]').forEach(b => b.addEventListener('click', e => { if (root.classList.contains('touch') || innerWidth < 1000) return; e.preventDefault(); open(); }));
    const still = $('#still'); if (still) still.addEventListener('click', () => { if (!root.classList.contains('touch') && innerWidth >= 1000) open(); });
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
      const set = (x, y) => { w.style.left = (x / S.width * 100) + '%'; w.style.top = (y / S.height * 100) + '%'; remember(w); };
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
      if (on && !w.dataset.live && window.SSW) { SSW.overlay(w, k); w.dataset.live = '1'; if (k === 'radio') SSW.radio(w); }
      w.classList.toggle('off', !on);
      if (on) { if (w.dataset.moved) fromS(w); else requestAnimationFrame(() => requestAnimationFrame(() => place(w))); }
    }
    function align(k, how) {
      const w = $('.dw[data-w="' + k + '"]', demo); if (!w || w.classList.contains('off')) return;
      const S = scr.getBoundingClientRect(), r = w.getBoundingClientRect(); let x = r.left - S.left, y = r.top - S.top;
      if (how === 'al.left') x = 0; if (how === 'al.hcenter') x = (S.width - r.width) / 2; if (how === 'al.right') x = S.width - r.width;
      if (how === 'al.top') y = 0; if (how === 'al.vcenter') y = (S.height - r.height) / 2; if (how === 'al.bottom') y = S.height - r.height;
      w.style.left = (x / S.width * 100) + '%'; w.style.top = (y / S.height * 100) + '%'; w.dataset.moved = '1'; remember(w);
    }
    /* the Profiles screen and the desktop share one position (S.X, S.Y on a 1920x1080 screen) */
    function fromS(w) { const s = window.SSApp && window.SSApp.S && window.SSApp.S[w.dataset.w]; if (!s) return; w.style.left = (s.X / 19.2) + '%'; w.style.top = (s.Y / 10.8) + '%'; w.dataset.moved = '1'; }
    function remember(w) { const S = window.SSApp && window.SSApp.S, s = S && S[w.dataset.w]; if (s) { s.X = Math.round(parseFloat(w.style.left) * 19.2); s.Y = Math.round(parseFloat(w.style.top) * 10.8); $$('.w2-pw[data-k="' + w.dataset.w + '"]', demo).forEach(c => c._pos && c._pos()); } }
    function startApp() {
      if (app || !window.SSApp) return;
      const S = window.SSApp.S;
      ['standings', 'relative', 'fuel', 'spotter', 'inputs', 'pit', 'wind', 'chat', 'p2p', 'stopped', 'pace', 'meme', 'radio'].forEach(k => S[k] && (S[k].Enabled = false));
      S.Locked = true; S.Language = lang();
      app = window.SSApp.mount($('#dApp'), {
        widget: showW,
        align,
        moved: k => { const w = $('.dw[data-w="' + k + '"]', demo); if (w) fromS(w); },
        lock: moving => { demo.classList.toggle('move', moving); if (moving) say('Тяни виджеты мышкой', 'Drag the widgets with the mouse'); },
        hide: h => demo.classList.toggle('hidden-ov', h),
        reset: k => { const w = $('.dw[data-w="' + k + '"]', demo); if (w) { w.style.left = w.dataset.l; w.style.top = w.dataset.t; delete w.dataset.moved; remember(w); } },
        close: () => { win.classList.add('closed'); $('#dOpen').hidden = false; },
        min: () => { win.classList.add('closed'); $('#dOpen').hidden = false; },
        max: () => win.classList.toggle('max'),
      });
      /* the window moves by its title bar (the 3.0 shell calls it .w3-head), a double click maximises it */
      const head = $('.w3-head', win) || $('.w2-head', win);
      if (head) { drag(head, win, winMove); head.addEventListener('dblclick', e => { if (!e.target.closest('button')) win.classList.toggle('max'); }); }
      /* and is resized by its edges and corners, like a real window */
      ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].forEach(d => {
        const h = document.createElement('i'); h.className = 'd-rs ' + d; win.appendChild(h);
        drag(h, win, {
          start: () => { const r = winMove.start(); win.classList.add('sizing'); return r; },
          move: (r, dx, dy) => {
            if (win.classList.contains('max')) return;
            const MW = 720, MH = 450;
            let l = r.left, t = r.top, w = r.width, hh = r.height;
            if (d.includes('e')) w = Math.max(MW, Math.min(innerWidth - l, r.width + dx));
            if (d.includes('s')) hh = Math.max(MH, Math.min(innerHeight - t, r.height + dy));
            if (d.includes('w')) { w = Math.max(MW, Math.min(r.right, r.width - dx)); l = r.right - w; }
            if (d.includes('n')) { hh = Math.max(MH, Math.min(r.bottom, r.height - dy)); t = r.bottom - hh; }
            win.style.left = l + 'px'; win.style.top = t + 'px'; win.style.width = w + 'px'; win.style.height = hh + 'px';
          },
          end: () => win.classList.remove('sizing')
        });
      });
    }
    $$('.dw', demo).forEach(w => { w.dataset.l = w.style.left; w.dataset.t = w.style.top; });
    /* the window: close to "tray", drag by its title bar */
    $('#dOpen').addEventListener('click', () => { win.classList.remove('closed'); $('#dOpen').hidden = true; });
    function drag(handle, el, onMove) {
      handle.addEventListener('pointerdown', e => {
        if (e.target.closest('button,a,input')) return;
        if (onMove === null) return;
        e.preventDefault(); handle.setPointerCapture(e.pointerId);
        const sx = e.clientX, sy = e.clientY, start = onMove.start();
        const mv = ev => onMove.move(start, ev.clientX - sx, ev.clientY - sy);
        const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); onMove.end && onMove.end(); };
        handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up);
      });
    }
    const winMove = {
      start: () => { const r = win.getBoundingClientRect(); if (!win.classList.contains('max')) { win.style.left = r.left + 'px'; win.style.top = r.top + 'px'; win.style.right = 'auto'; win.style.bottom = 'auto'; win.style.translate = 'none'; } return r; },
      move: (r, dx, dy) => { if (win.classList.contains('max')) return; win.style.left = Math.max(-r.width + 80, Math.min(innerWidth - 80, r.left + dx)) + 'px'; win.style.top = Math.max(0, Math.min(innerHeight - 40, r.top + dy)) + 'px'; }
    };
    $$('.dw', demo).forEach(w => drag(w, w, {
      start: () => ({ l: parseFloat(w.style.left), t: parseFloat(w.style.top), W: scr.offsetWidth, H: scr.offsetHeight }),
      move: (s, dx, dy) => { if (!demo.classList.contains('move')) return; w.style.left = Math.max(0, Math.min(100 - w.offsetWidth / s.W * 100, s.l + dx / s.W * 100)) + '%'; w.style.top = Math.max(0, Math.min(100 - w.offsetHeight / s.H * 100, s.t + dy / s.H * 100)) + '%'; w.dataset.moved = '1'; remember(w); }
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

  /* inside the demo the system cursor is used: resize arrows show, and no full-screen trail is redrawn on every mouse move */
  function loop() {
    requestAnimationFrame(loop);
    if (root.classList.contains('demo-on')) {
      if (!loop.off) { loop.off = true; root.classList.remove('has-cur'); cur.classList.remove('live'); tctx.clearRect(0, 0, trail.width, trail.height); pts.length = 0; }
      return;
    }
    if (loop.off) { loop.off = false; root.classList.add('has-cur'); }
    drawCursor();
  }
  if (useCur) requestAnimationFrame(loop);

  applyTheme();
})();
