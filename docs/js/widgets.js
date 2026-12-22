/* SlipStream widget replicas (HTML versions of the overlay widgets).
   Palettes match the presets in the app. */
(function () {
  const P = {
    black:   { acc: '#FFFFFF', row: '#000000', alt: '#0D0D0D', head: '#000000', player: '#3A3A3A', ahead: '#7A1A1A', behind: '#1A3A7A', text: '#FFFFFF', dim: '#A0A0A0', pos: '#00E676', neg: '#FF3B30', purple: '#D05CFF', cr: 1 },
    iracing: { acc: '#2E6CF6', row: '#0D1119', alt: '#131824', head: '#070A10', player: '#1E2B40', ahead: '#5A1F27', behind: '#1C2D4F', text: '#FFFFFF', dim: '#8D95A5', pos: '#2FD26B', neg: '#E8333F', purple: '#B44CFF', cr: 0.25 },
    blue:    { acc: '#4D8DF0', row: '#12161D', alt: '#181D26', head: '#0B0E13', player: '#2B4A78', ahead: '#6E2228', behind: '#1F3F6E', text: '#F2F4F8', dim: '#8A93A3', pos: '#35D07F', neg: '#FF5A5F', purple: '#B45CFF', cr: 1 },
    red:     { acc: '#E8333F', row: '#161012', alt: '#1D1518', head: '#0C0809', player: '#3A1E24', ahead: '#5A1F27', behind: '#1C2D4F', text: '#FFFFFF', dim: '#A8969C', pos: '#2FD26B', neg: '#FF5A5F', purple: '#B44CFF', cr: 0.6 },
    green:   { acc: '#3DDC97', row: '#101A16', alt: '#15211C', head: '#0A120F', player: '#1E5A44', ahead: '#6A2626', behind: '#26405E', text: '#EFF7F3', dim: '#8FA69B', pos: '#3DDC97', neg: '#F0646A', purple: '#B57CF2', cr: 1 },
    brown:   { acc: '#D97757', row: '#1C1B19', alt: '#232220', head: '#121211', player: '#5A3426', ahead: '#6A2626', behind: '#26405E', text: '#F5F4EF', dim: '#9C978C', pos: '#5CCB86', neg: '#F0646A', purple: '#B57CF2', cr: 1 },
  };
  const ORDER = ['black', 'iracing', 'blue', 'red', 'green', 'brown'];
  const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const luma = h => { const c = hex(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; };

  function setPalette(el, a, b, t, alpha) {
    const A = P[a], B = P[b || a], s = el.style;
    for (const k of Object.keys(A)) {
      if (k === 'cr') { s.setProperty('--cr', A.cr + (B.cr - A.cr) * t); continue; }
      let v = mix(A[k], B[k], t);
      if (alpha && ['row', 'alt', 'head', 'player', 'ahead', 'behind'].includes(k)) v += Math.round(alpha * 255).toString(16).padStart(2, '0');
      s.setProperty('--' + k, v);
    }
    const acc = mix(A.acc, B.acc, t);
    s.setProperty('--acctext', luma(acc) > 0.6 ? '#111' : '#fff');
    return acc;
  }

  const L = {
    ru: { rel: 'Релатив', left: 'Ост. ≈17 кр.', lap: 'Круг 5', air: 'Возд', track: 'Трасса', hum: 'Влаж', race: 'Гонка', drv: 'пил.', gap: 'ОТСТ', int: 'ИНТ',
      fuel: 'ТОПЛИВО', fcells: ['Средн/круг', 'Посл. круг', 'Хватит на', 'До финиша', 'Нужно до финиша', 'Не хватит', 'Залить в пите', 'Пит-стопов'], laps: 'кр.',
      pitOn: 'ПИТ-ЛИМИТЕР ВКЛЮЧЁН', limit: 'лимит', toLine: 'До линии пит-лейна', names: { standings: 'Таблица', relative: 'Релатив', fuel: 'Топливо', inputs: 'Инпуты', pit: 'Пит-лимитер', spotter: 'Спотер' } },
    en: { rel: 'Relative', left: '≈17 laps left', lap: 'Lap 5', air: 'Air', track: 'Track', hum: 'Hum', race: 'Race', drv: 'drv', gap: 'GAP', int: 'INT',
      fuel: 'FUEL', fcells: ['Avg/lap', 'Last lap', 'Laps in tank', 'Laps to go', 'Needed to finish', 'Short by', 'Add at pit', 'Pit stops'], laps: 'laps',
      pitOn: 'PIT LIMITER ON', limit: 'limit', toLine: 'To pit lane line', names: { standings: 'Standings', relative: 'Relative', fuel: 'Fuel', inputs: 'Inputs', pit: 'Pit limiter', spotter: 'Spotter' } },
  };

  const BASE = (window.SS_BASE || '') + 'assets/';
  /* class and licence colours as the app draws them (DemoSource / Visuals.LicenseBadge) */
  const CLS = { LMP2: '#2F80ED', GTE: '#F2C94C', GT3: '#EB5757' };
  const LIC = { A: '#1957C2', B: '#1E8A3C', C: '#FEEC04', D: '#FC8A27', P: '#1B1B1B', R: '#C2303A' };
  const lic = s => `<span class="lic" style="background:${LIC[s[0]]};color:${luma(LIC[s[0]]) > 0.6 ? '#111' : '#fff'}">${s}</span>`;
  const flag = iso => `<img class="flag" src="${BASE}flags/${iso}.png" alt="" loading="lazy">`;
  const logo = b => b ? `<img class="logo" src="${BASE}brands/${b}.png" alt="" loading="lazy">` : '';

  /* the relative exactly as in the in-game screenshot (fs 13, 4 ahead, 4 behind) */
  const REL = [
    [3, 'GTE', 73, 'cz', 'Ollie Horvat', 'porsche', 'A 2.8', 3840, 46, 4, 8.24],
    [4, 'GTE', 23, 'fi', 'Valtteri Kaya', 'ferrari', 'B 1.9', 1752, 74, 4, 3.16],
    [5, 'GTE', 85, 'pl', 'Pierre Nowak', 'ford', 'A 4.1', 4911, -15, 4, 1.33],
    [6, 'GTE', 60, 'dk', 'Kimi Smith', 'porsche', 'P 4.9', 5209, -40, 4, 0.52],
    [7, 'GTE', 48, 'ua', 'You Driver', 'chevrolet', 'D 1.8', 1029, 35, 4, null],
    [8, 'GTE', 35, 'br', 'George Lopez', 'chevrolet', 'B 3.4', 1544, 1, 4, -1.50],
    [9, 'GTE', 97, 'it', 'Dmitry Costa', 'bmw', 'C 2.1', 5746, -109, 4, -12.66],
    [10, 'GTE', 72, 'jp', 'Alex Jensen', 'ford', 'D 2.4', 5888, -131, 4, -13.56],
    [1, 'GT3', 10, 'se', 'Liam Muller', 'mercedes-amg', 'B 4.7', 5219, 63, 4, -29.90],
  ];
  function relative(l) {
    let h = `<div class="panel rel"><div class="rel-h"><div class="rel-h1"><b>0:34:11</b><b>${l.left}</b><span class="dim">14:35</span><span>${l.lap}</span><span>${l.air} 24.6°</span><span>${l.track} 33.9°</span><span>${l.hum} 55%</span></div><div class="rel-h2 dim">Circuit de Spa-Francorchamps, Grand Prix Pits</div></div>`;
    REL.forEach((r, i) => {
      const me = r[10] === null, d = r[10];
      const dc = me ? '' : Math.abs(d) < 1 ? 'var(--text)' : d > 0 ? '#FF8A80' : '#8FD3FF';
      const pc = CLS[r[1]];
      h += `<div class="rr${me ? ' me' : i % 2 ? ' alt' : ''}"><i class="rs" style="background:${pc}"></i>
      <span class="rp"><span style="background:${pc};color:${luma(pc) > 0.55 ? '#0B0E13' : '#fff'}">${r[0]}</span></span>
      <span class="rn dim">#${r[2]}</span><span class="rf">${flag(r[3])}</span><span class="rnm">${r[4]}</span>
      <span class="rb">${logo(r[5])}</span><span class="rl">${lic(r[6])}</span><span class="ri">${r[7]}</span>
      <span class="rd ${r[8] >= 0 ? 'up' : 'dn'}">${r[8] >= 0 ? '▲' : '▼'}${Math.abs(r[8])}</span><span class="rst">${r[9]}</span>
      <span class="rg" style="color:${dc}">${me ? '' : (d > 0 ? '+' : '') + d.toFixed(2)}</span></div>`;
    });
    return h + '</div>';
  }

  const ST = [
    ['LMP2', 'SOF 2.4k', '6/6', '2:08.858', [
      [1, 0, 12, 'de', 'Lando Hansen', 'dallara', 'A 4.1', '2.9k', 75, '+1L', '', '', '2:11.299', '2:11.699', 5],
      [2, 0, 49, 'pl', 'Esteban Bianchi', 'dallara', 'B 1.9', '1.2k', 94, '1:30.3', '1:30.3', '+52.18', '2:09.677', '2:10.077', 4],
      [3, 2, 61, 'at', 'Ivan Lindqvist', 'dallara', 'B 3.4', '3.2k', 1, '1:30.9', '0.63', '+51.08', '2:08.858p', '2:09.258', 4]]],
    ['GTE', 'SOF 3.1k', '10/10', '2:16.285', [
      [1, 0, 36, 'mx', 'Daniel Silva', 'ferrari', 'B 4.7', '5.4k', 55, '', '', '+12.06', '2:16.285p', '2:16.685', 4],
      [2, 1, 11, 'gb', 'Ayrton Andersen', 'bmw', 'C 3.1', '2.9k', 86, '3.39', '3.39', '+8.58', '2:16.297', '2:16.697', 4],
      [3, -1, 73, 'cz', 'Ollie Horvat', 'porsche', 'A 2.8', '3.8k', 46, '4.04', '0.63', '+8.04', '2:16.796', '2:17.196', 4],
      [7, -3, 48, 'ua', 'You Driver', 'chevrolet', 'A 1.0', '1.0k', 35, '12.06', '0.20', '', '2:17.835', '2:18.235', 4, true],
      [8, 1, 35, 'br', 'George Lopez', 'chevrolet', 'B 3.4', '1.5k', 1, '13.84', '1.79', '-1.79', '2:16.423', '2:16.823', 4]]],
    ['GT3', 'SOF 3.4k', '12/12', '2:20.840', [
      [1, 0, 10, 'se', 'Liam Muller', 'mercedes-amg', 'B 4.7', '5.2k', 63, '', '', '-29.75', '2:21.311', '2:21.311g', 4],
      [2, 3, 59, 'no', 'Nico Schmidt', 'aston-martin', 'A 4.1', '4.7k', 58, '4.77', '4.77', '-34.39', '2:20.840p', '2:20.840p', 4]]],
  ];
  const tm = v => v.endsWith('p') ? `<span class="purple ulp">${v.slice(0, -1)}</span>` : v.endsWith('g') ? `<span class="up">${v.slice(0, -1)}</span>` : v;
  function standings(l) {
    let h = `<div class="panel" style="width:900px"><div class="hdr" style="height:28px"><span class="tag">${l.race}</span><span class="b">0:34:32</span><span class="b">${l.left}</span><span class="dim">14:35</span><span class="b">24.6° / 33.9°</span><span class="b">${l.hum} 55%</span><span class="b">SOF 3.1k</span><span class="dim">28/28 ${l.drv}</span><span class="dim">Circuit de Spa-Francorchamps</span></div>`;
    for (const [c, sof, cnt, best, rows] of ST) {
      h += `<div class="classh"><span class="ctag" style="background:${CLS[c]};${c !== 'GTE' ? 'color:#fff' : ''}">${c}</span><span class="b">${sof}</span><span class="dim">${cnt}</span><span class="purple b">${best}</span></div>`;
      for (const r of rows) {
        const me = r[15];
        h += `<div class="row${me ? ' me' : ''}"><span class="cls" style="background:${CLS[c]}"></span><span class="c ctr b" style="width:28px">${r[0]}</span>
        <span class="c" style="width:34px;font-size:11.5px">${r[1] > 0 ? `<span class="up">▲${r[1]}</span>` : r[1] < 0 ? `<span class="dn">▼${-r[1]}</span>` : ''}</span>
        <span class="c r" style="width:30px;padding-right:8px">${r[2]}</span><span class="c" style="width:26px">${flag(r[3])}</span>
        <span class="c b" style="width:160px">${r[4]}</span><span class="c" style="width:46px">${logo(r[5])}</span><span class="c ctr" style="width:52px">${lic(r[6])}</span>
        <span class="c r b" style="width:40px">${r[7]}</span><span class="c r" style="width:42px"><span class="up">▲${r[8]}</span></span>
        <span class="c r" style="width:62px">${r[9] || `<span class="dim" style="font-size:10px">${l.gap}</span>`}</span><span class="c r" style="width:56px">${r[10] || `<span class="dim" style="font-size:10px">${l.int}</span>`}</span>
        <span class="c r" style="width:70px;color:${r[11].startsWith('-') ? 'var(--dim)' : 'var(--text)'}">${r[11]}</span>
        <span class="c r b" style="width:84px">${tm(r[12])}</span><span class="c r b" style="width:74px">${tm(r[13])}</span><span class="c r" style="width:34px;padding-right:10px">${r[14]}</span></div>`;
      }
    }
    return h + '</div>';
  }

  function fuel(l) {
    const v = ['2.74', '2.69', '13.2 ' + l.laps, '15.6 ' + l.laps, '42.7 L', '<span class="dn">6.5 L</span>', '<span class="dn">6.5 L</span>', '1'];
    return `<div class="panel" style="width:250px"><div class="hdr" style="height:32px;justify-content:space-between"><span class="b" style="font-size:12.5px">${l.fuel}</span><span class="b" style="font-size:19px" data-fuel>36.2 L</span></div>
    <div class="bar"><i data-fuelbar style="width:46%"></i></div><div class="fgrid">${l.fcells.map((c, i) => `<div><div class="fl">${c}</div><div class="fv">${v[i]}</div></div>`).join('')}</div></div>`;
  }

  /* inputs as InputsWidget.cs draws it: fs 13, height 90, trace 300, clutch/brake/throttle bars, wheel, gear + speed */
  function inputs() {
    const bars = [['#3D9BE9', 'clu'], ['#E5484D', 'brk'], ['#2ECC71', 'thr']];
    return `<div class="panel inp">
    <div class="inp-tr"><i></i><i></i><i></i><svg width="300" height="78" viewBox="0 0 300 78" preserveAspectRatio="none"><polyline data-thr fill="none" stroke="#2ECC71" stroke-width="2"/><polyline data-brk fill="none" stroke="#E5484D" stroke-width="2"/></svg></div>
    <div class="inp-bars">${bars.map((c, i) => `<div><span data-v="${i}">0</span><b><em data-bar="${i}" style="background:${c[0]}"></em></b></div>`).join('')}</div>
    <svg class="inp-wh" data-wheel width="78" height="78" viewBox="0 0 78 78"><circle cx="39" cy="39" r="33.15" fill="none" stroke="#E6E9EF" stroke-width="6.24"/><line x1="7.8" y1="39" x2="70.2" y2="39" stroke="#E6E9EF" stroke-width="5.46"/><line x1="39" y1="39" x2="39" y2="70.2" stroke="#E6E9EF" stroke-width="5.46"/><rect x="36.27" y="1.95" width="5.46" height="10.92" rx="1" fill="#E5484D"/></svg>
    <div class="inp-g"><b data-gear>3</b><span data-speed>126</span><small>km/h</small></div></div>`;
  }

  function pit(l) {
    return `<div class="panel" style="width:210px"><div style="background:var(--acc);color:var(--acctext);height:34px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px">${l.pitOn}</div>
    <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 10px;height:40px"><span class="b up" style="font-size:26px">78</span><span class="dim" style="font-size:12px">${l.limit} 80 km/h</span></div>
    <div style="padding:0 10px 10px"><div class="b" style="font-size:11.5px">${l.toLine}: <span data-pitd>120</span> m</div><div style="height:5px;border-radius:3px;margin-top:5px;background:var(--alt);position:relative"><i data-pitbar style="position:absolute;left:0;top:0;bottom:0;width:40%;border-radius:3px;background:var(--acc)"></i></div></div></div>`;
  }

  function spotter(l, o) {
    /* "Capsule" spotter: block at the real gap, bright ticks for my nose and tail, red above 25% overlap */
    o = o || {}; const w = o.w || 16, h = o.h || 170, sh = o.share || 1 / 3, bh = h * sh;
    return `<div class="spot" style="width:${w}px;height:${h}px;border-radius:${w / 2}px" data-h="${h}" data-share="${sh}"><div data-spot style="height:${bh}px"></div><i style="top:${h * (1 - sh) / 2}px"></i><i style="top:${h * (1 + sh) / 2}px"></i></div>`;
  }

  const W = { relative, standings, fuel, inputs, pit, spotter };

  /* A synthetic lap: throttle / brake traces that loop smoothly. */
  function lap(t) {
    const c = 9, x = ((t % c) + c) % c;
    let th, br;
    if (x < 3.2) { th = 1; br = 0; }
    else if (x < 3.35) { th = 1 - (x - 3.2) / 0.15; br = (x - 3.2) / 0.15 * 0.95; }
    else if (x < 4.6) { th = 0; br = Math.max(0, 0.95 - (x - 3.35) * 0.72); }
    else if (x < 5.0) { th = 0.15 * (x - 4.6) / 0.4; br = 0; }
    else if (x < 6.0) { th = 0.15 + 0.85 * (x - 5) ; br = 0; }
    else if (x < 7.4) { th = 1; br = 0; }
    else if (x < 7.5) { th = 1 - (x - 7.4) / 0.1 * 0.6; br = (x - 7.4) / 0.1 * 0.5; }
    else if (x < 8.2) { th = 0.4; br = Math.max(0, 0.5 - (x - 7.5) * 0.9); }
    else { th = 0.4 + 0.6 * (x - 8.2) / 0.8; br = 0; }
    th = Math.min(1, Math.max(0, th));
    const steer = Math.sin(x / c * Math.PI * 2 * 2) * 0.6 * (br > 0.05 || (x > 4.2 && x < 5.6) ? 1 : 0.35);
    return { th, br, steer, x };
  }

  function animate(root, t) {
    const thr = root.querySelector('[data-thr]');
    if (thr) {
      let a = '', b = '';
      for (let i = 0; i <= 60; i++) {
        const s = lap(t - (60 - i) * 0.07);
        a += `${i * 5},${76 - s.th * 74} `; b += `${i * 5},${76 - s.br * 74} `;
      }
      thr.setAttribute('points', a); root.querySelector('[data-brk]').setAttribute('points', b);
      const s = lap(t);
      const bars = root.querySelectorAll('[data-bar]');
      if (bars.length === 3) {
        bars[1].style.height = (s.br * 100) + '%'; bars[2].style.height = (s.th * 100) + '%';
        const v = root.querySelectorAll('[data-v]'); v[1].textContent = Math.round(s.br * 100); v[2].textContent = Math.round(s.th * 100);
      } else { bars[0].style.height = (s.th * 100) + '%'; bars[1].style.height = (s.br * 100) + '%'; }
      root.querySelector('[data-wheel]').style.transform = `rotate(${s.steer * 90}deg)`;
      const sp = Math.round(s.x < 3.35 ? 150 + s.x * 30 : s.x < 4.8 ? 250 - (s.x - 3.35) * 95 : s.x < 7.4 ? 112 + (s.x - 4.8) * 45 : 229 - (s.x - 7.4) * 30);
      root.querySelector('[data-speed]').textContent = sp;
      root.querySelector('[data-gear]').textContent = sp < 100 ? 2 : sp < 140 ? 3 : sp < 180 ? 4 : sp < 220 ? 5 : 6;
    }
    root.querySelectorAll('[data-spot]').forEach((b, i) => {
      const bar = b.parentElement, H = +bar.dataset.h || 170, bh = H * (+bar.dataset.share || 1 / 3);
      const off = Math.max(-1, Math.min(1, Math.sin(t * 0.7 + i * 2.1) * 1.3));   /* car lengths, + = ahead */
      b.style.top = ((H - bh) / 2 - off * bh).toFixed(1) + 'px';
      b.style.background = Math.abs(off) < 0.75 ? '#F0646A' : '#F0B35A';
    });
    const pd = root.querySelector('[data-pitd]');
    if (pd) { const k = (t * 0.12) % 1; pd.textContent = Math.round(200 * (1 - k)); root.querySelector('[data-pitbar]').style.width = (k * 100) + '%'; }
    const fb = root.querySelector('[data-fuelbar]');
    if (fb) { const f = 36.2 - ((t * 0.05) % 3); fb.style.width = (f / 78 * 100) + '%'; root.querySelector('[data-fuel]').textContent = f.toFixed(1) + ' L'; }
  }

  window.SSW = { P, ORDER, L, W, setPalette, animate, mix };
})();
