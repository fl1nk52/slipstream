/* New in 1.2 demos: wind dial, "Capsule" spotter, settings window. Same maths as the app; animate only on screen. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const root = document.documentElement;
  const ru = () => root.lang !== 'en';
  if (!window.SSW) return;
  const wind = $('#windDemo'), spL = $('#spotDemoL'), spR = $('#spotDemoR'), set = $('#setDemo');
  if (!wind) return;

  /* ---------- wind (WindWidget.cs) ---------- */
  const WL = {
    ru: { t: 'ВЕТЕР', u: 'км/ч', calm: 'Штиль', s: ['Встречный', 'Встречный справа', 'Справа', 'Попутный справа', 'Попутный', 'Попутный слева', 'Слева', 'Встречный слева'] },
    en: { t: 'WIND', u: 'km/h', calm: 'Calm', s: ['Headwind', 'Head, from the right', 'From the right', 'Tail, from the right', 'Tailwind', 'Tail, from the left', 'From the left', 'Head, from the left'] },
  };
  const TAU = Math.PI * 2;
  const wrap = a => { a %= TAU; if (a > Math.PI) a -= TAU; if (a <= -Math.PI) a += TAU; return a; };
  const sector = rel => { let d = wrap(rel) * 180 / Math.PI; if (d < 0) d += 360; return Math.floor((d + 22.5) / 45) % 8; };
  let wc, wx, wSpeed, wLabel, DPR = 1;
  function buildWind() {
    const l = WL[ru() ? 'ru' : 'en'];
    wind.innerHTML = `<div class="panel wind"><div class="hdr wind-h"><span class="b">${l.t}</span><b>0 ${l.u}</b></div><canvas></canvas><div class="wind-l"></div></div>`;
    wc = $('canvas', wind); wx = wc.getContext('2d'); wSpeed = $('.wind-h b', wind); wLabel = $('.wind-l', wind);
    DPR = Math.min(3, (devicePixelRatio || 1) * 1.3);
    wc.width = 240 * DPR; wc.height = 248 * DPR; wx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  let ang = NaN, vel = 0, flow = 0, lastTxt = '', lastLab = '';
  function drawWind(t, dt) {
    const cs = getComputedStyle(wind);
    const col = k => cs.getPropertyValue('--' + k).trim().slice(0, 7);
    /* a lap: the car heading turns through the track, wind from a fixed bearing, gusting */
    const yaw = t * 0.32 + Math.sin(t * 0.7) * 0.6;
    const target = wrap(0.9 - yaw), v = 4.2 + Math.sin(t * 0.23) * 2.4 + Math.sin(t * 1.3) * 0.5;
    if (isNaN(ang)) { ang = target; vel = v; }
    ang = wrap(ang + wrap(target - ang) * (1 - Math.exp(-dt / 0.18)));
    vel += (v - vel) * (1 - Math.exp(-dt / 0.5));
    const l = WL[ru() ? 'ru' : 'en'];
    const txt = Math.round(vel * 3.6) + ' ' + l.u, lab = vel < 0.5 ? l.calm : l.s[sector(ang)];
    if (txt !== lastTxt) { wSpeed.textContent = lastTxt = txt; }
    if (lab !== lastLab) { wLabel.textContent = lastLab = lab; }

    const fs = 20, pad = 16, W = 240, R = (W - pad * 2) / 2, c = { x: pad + R, y: 14 + R };
    const ctx = wx; ctx.clearRect(0, 0, 240, 248);
    const text = col('text') || '#ffffff', dim = col('dim') || '#a0a0a0', acc = col('acc') || '#ffffff';
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(c.x, c.y, R - 1, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
    ctx.strokeStyle = hexA(dim, 0.35); ctx.lineWidth = Math.max(1, fs * 0.08); ctx.stroke();
    ctx.strokeStyle = hexA(dim, 0.55);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, s = Math.sin(a), co = -Math.cos(a), r0 = R * (i % 3 === 0 ? 0.84 : 0.89);
      ctx.beginPath(); ctx.moveTo(c.x + s * r0, c.y + co * r0); ctx.lineTo(c.x + s * R * 0.95, c.y + co * R * 0.95); ctx.stroke();
    }
    const sa = Math.sin(ang), ca = Math.cos(ang), fx = -sa, fy = ca, nx = ca, ny = sa;
    if (vel >= 0.5) {
      const speedPx = R * Math.min(2.5, 0.25 + vel * 0.14);
      flow = (flow + dt * speedPx) % (R * 24);
      const N = 9, L = R * 0.28, span = R * 2.6;
      ctx.lineWidth = Math.max(1, fs * 0.1);
      for (let i = 0; i < N; i++) {
        const vv = (i / (N - 1) * 2 - 1) * R * 0.78, phase = (i * 0.618 % 1) * span;
        const u = (flow + phase) % span - span / 2 + L / 2, mid = u - L / 2;
        const fade = Math.min(1, Math.max(0, (R * 0.9 - Math.hypot(mid, vv)) / (R * 0.3)));
        if (fade <= 0.02) continue;
        ctx.strokeStyle = hexA(text, 0.32 * fade);
        ctx.beginPath(); ctx.moveTo(c.x + fx * (u - L) + nx * vv, c.y + fy * (u - L) + ny * vv); ctx.lineTo(c.x + fx * u + nx * vv, c.y + fy * u + ny * vv); ctx.stroke();
      }
    }
    const cw = Math.round(R * 0.30), ch = Math.round(R * 0.62);
    rr(ctx, c.x - cw / 2, c.y - ch / 2, cw, ch, cw * 0.38, mix(text, col('row') || '#000000', 0.25));
    rr(ctx, c.x - cw * 0.36, c.y - ch * 0.22, cw * 0.72, ch * 0.2, cw * 0.12, col('head') || '#000');
    rr(ctx, c.x - cw * 0.32, c.y + ch * 0.22, cw * 0.64, ch * 0.12, cw * 0.1, col('head') || '#000');
    const sx = sa, sy = -ca, rTip = R * 0.5, rBase = R * 0.8, head = R * 0.17;
    const tip = { x: c.x + sx * rTip, y: c.y + sy * rTip }, hb = { x: c.x + sx * (rTip + head), y: c.y + sy * (rTip + head) };
    ctx.strokeStyle = ctx.fillStyle = acc; ctx.lineWidth = Math.max(2, fs * 0.22); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(c.x + sx * rBase, c.y + sy * rBase); ctx.lineTo(hb.x, hb.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(hb.x + nx * head * 0.62, hb.y + ny * head * 0.62); ctx.lineTo(hb.x - nx * head * 0.62, hb.y - ny * head * 0.62); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(c.x + sx * R * 0.9, c.y + sy * R * 0.9, Math.max(2, fs * 0.25), 0, TAU); ctx.fill();
  }
  function rr(ctx, x, y, w, h, r, fill) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fillStyle = fill; ctx.fill(); }
  const hx = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) || 0); };
  const hexA = (h, a) => { const c = hx(h); return `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`; };
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

  /* ---------- capsule spotter ---------- */
  const SPO = { w: 12, h: 290, share: 0.5 };
  spL.innerHTML = SSW.W.spotter(null, SPO); spR.innerHTML = SSW.W.spotter(null, SPO);

  /* ---------- settings window ---------- */
  const SL = {
    ru: { wset: 'Настройка виджетов', app: 'Программа', w: ['Таблица', 'Релатив', 'Топливо', 'Спотер', 'Инпуты', 'Пит-лимитер', 'Safety Rating', 'Ветер', 'Чат стрима'],
      a: ['Виджеты', 'Внешний вид', 'Цвета', 'Горячие клавиши', 'Поведение', 'Обновления'], h: 'Горячие клавиши',
      hint: 'Нажми на сочетание и набери новое. Если оно занято, программа предупредит.',
      k: ['Зафиксировать или двигать оверлеи', 'Скрыть или показать все оверлеи', 'Открыть настройки'], press: 'Нажми сочетание…',
      close: 'Кнопка закрытия окна', ask: 'Спрашивать', reset: 'Вернуть клавиши по умолчанию',
      note: 'Например Ctrl+Shift+буква. Подойдёт и одна клавиша от F1 до F24.' },
    en: { wset: 'Widget settings', app: 'Program', w: ['Standings', 'Relative', 'Fuel', 'Spotter', 'Inputs', 'Pit limiter', 'Safety Rating', 'Wind', 'Stream chat'],
      a: ['Widgets', 'Appearance', 'Colors', 'Hotkeys', 'Behaviour', 'Updates'], h: 'Hotkeys',
      hint: 'Click a combination and press a new one. If it is taken, you will be told.',
      k: ['Lock or move overlays', 'Hide or show all overlays', 'Open settings'], press: 'Press a combination…',
      close: 'Window close button', ask: 'Ask every time', reset: 'Restore default hotkeys',
      note: 'For example Ctrl+Shift+letter. A single F1 to F24 key works too.' },
  };
  const KEYS = ['Ctrl+Shift+L', 'Ctrl+Shift+H', 'Ctrl+Shift+S'];
  let snowOn = true, sc, sx, flakes = [];
  function buildSet() {
    const r = ru(), l = SL[r ? 'ru' : 'en'];
    set.innerHTML = `<div class="sw">
      <div class="sw-top"><img src="assets/logo.svg" alt=""><span class="sp">SlipStream</span>
        <span class="sw-snow${snowOn ? ' on' : ''}">❄</span><span class="sw-lang"><span class="${r ? 'on' : ''}">RU</span><span class="${r ? '' : 'on'}">EN</span></span><span class="sw-x">✕</span></div>
      <div class="sw-nav"><div class="sw-g">${l.wset}</div>${l.w.map(x => `<div class="sw-i">${x}</div>`).join('')}
        <div class="sw-gap"></div><div class="sw-g">${l.app}</div>${l.a.map((x, i) => `<div class="sw-i${i === 3 ? ' on' : ''}">${x}</div>`).join('')}</div>
      <div class="sw-main"><h4>${l.h}</h4><div class="sw-hint">${l.hint}</div>
        <div class="sw-card">${l.k.map((x, i) => `<div class="sw-row"><span>${x}</span><span class="sw-key" data-k="${i}">${KEYS[i]}</span></div>`).join('')}
          <div class="sw-row"><span>${l.close}</span><span class="sw-sel">${l.ask}<span>▾</span></span></div></div>
        <div class="sw-note" style="margin-top:10px">${l.note}</div>
        <span class="sw-btn">${l.reset}</span></div>
      <canvas class="snow"></canvas></div>`;
    sc = $('canvas.snow', set); sx = sc.getContext('2d');
    sc.width = 760 * 1.5; sc.height = 520 * 1.5; sx.setTransform(1.5, 0, 0, 1.5, 0, 0);
    sc.style.opacity = snowOn ? 1 : 0;
    if (!flakes.length) for (let i = 0; i < 70; i++) flakes.push({ x: Math.random() * 760, y: Math.random() * 520, r: 0.6 + Math.random() * 1.2, v: 14 + Math.random() * 26, w: Math.random() * TAU });
  }
  function drawSnow(t, dt) {
    if (!snowOn && sc.style.opacity === '0') return;
    sx.clearRect(0, 0, 760, 520); sx.fillStyle = 'rgba(255,255,255,.55)';
    for (const f of flakes) {
      f.y += f.v * dt; f.x += Math.sin(t * 0.8 + f.w) * 8 * dt;
      if (f.y > 522) { f.y = -4; f.x = Math.random() * 760; }
      sx.beginPath(); sx.arc(f.x, f.y, f.r, 0, TAU); sx.fill();
    }
  }
  /* scripted demo: rebind "hide all" to Ctrl+Shift+F and back, toggle snow */
  const SCRIPT = 12;
  let lastPhase = -1;
  function runScript(t) {
    const k = t % SCRIPT, ph = k < 2.5 ? 0 : k < 4.2 ? 1 : k < 7.5 ? 2 : k < 8.4 ? 3 : k < 10.5 ? 4 : 5;
    if (ph === lastPhase) return; lastPhase = ph;
    const key = $('[data-k="1"]', set), l = SL[ru() ? 'ru' : 'en'];
    if (!key) return;
    key.classList.toggle('rec', ph === 1 || ph === 3);
    key.textContent = ph === 1 || ph === 3 ? l.press : ph === 2 ? 'Ctrl+Shift+F' : KEYS[1];
    const sn = $('.sw-snow', set);
    snowOn = !(ph === 4); sn.classList.toggle('on', snowOn); sc.style.opacity = snowOn ? 1 : 0;
  }

  /* palette: follow the streamer palette dots */
  function pal(p) { for (const el of [wind, spL, spR, set]) if (el) SSW.setPalette(el, p, null, 0, el === set ? 1 : 0.94); }
  pal('black');
  document.querySelectorAll('#palDots button').forEach(b => b.addEventListener('click', () => pal(b.dataset.p)));

  function fit() {
    const w = set.parentElement, s = Math.min(1, w.clientWidth / 760);
    set.style.transform = `scale(${s})`; w.style.height = (520 * s) + 'px';
  }
  if (set) addEventListener('resize', fit);

  const vis = { w: false, s: false, st: false };
  const io = new IntersectionObserver(es => es.forEach(e => { vis[e.target === wind ? 'w' : e.target === set ? 'st' : 's'] = e.isIntersecting; kick(); }), { threshold: 0.1 });
  io.observe(wind); io.observe(spL); if (set) io.observe(set);
  let raf = 0, last = 0;
  function kick() { if (!raf && (vis.w || vis.s || vis.st)) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0;
    if (!(vis.w || vis.s || vis.st)) return;
    const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
    if (vis.w) drawWind(t, dt);
    if (vis.s) { SSW.animate(spL, t); SSW.animate(spR, t + 1.7); }
    if (vis.st) { runScript(t); drawSnow(t, dt); }
    raf = requestAnimationFrame(loop);
  }
  function build() { buildWind(); if (set) { buildSet(); fit(); } lastPhase = -1; lastTxt = lastLab = ''; }
  $('#lang').addEventListener('click', () => setTimeout(build, 0));
  build();
})();
