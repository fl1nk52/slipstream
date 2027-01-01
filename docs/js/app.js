/* SlipStream settings window, rebuilt for the browser from the app's own code (UI/SettingsWindow.cs).
   Texts, defaults and palettes come from js/app-data.js, generated from the app source by tools/app_sync.py.
   SSApp.mount(host, hooks) builds the window; hooks: widget(key, on), lock(moving), hide(hidden), pal(index). */
(function () {
  const D = window.SS_APP;
  if (!D) return;
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- settings: the app's defaults ---------- */
  function cls(name) {
    const c = D.def[name]; if (!c) return {};
    return Object.assign({}, c.base ? cls(c.base) : {}, JSON.parse(JSON.stringify(c.p)));
  }
  const S = cls('AppSettings');
  const W = { standings: 'StandingsSettings', relative: 'RelativeSettings', fuel: 'FuelSettings', spotter: 'SpotterSettings', inputs: 'InputsSettings',
    pit: 'PitSettings', wind: 'WindSettings', chat: 'ChatSettings', p2p: 'P2PSettings', stopped: 'StoppedCarSettings', pace: 'PaceSettings', meme: 'MemeSettings', radio: 'RadioSettings' };
  Object.keys(W).forEach(k => S[k] = cls(W[k]));
  S.Obs = cls('ObsSettings'); S.Paints = cls('PaintsSettings');
  S.Colors = Object.assign({}, D.pal[2]);
  S.Hotkeys = ['Ctrl+Shift+L', 'Ctrl+Shift+H', 'Ctrl+Shift+S'];
  S.Language = document.documentElement.lang === 'en' ? 'en' : 'ru';
  if (!S.Font) S.Font = 'Bahnschrift';

  window.SS_TR = window.SS_TR || {};
  const trv = (k, v, lg) => lg === 'ru' ? v[0] || v[1] : lg === 'en' || !window.SS_TR[lg] ? v[1] || v[0] : window.SS_TR[lg]['#' + k] || window.SS_TR[lg][v[1]] || v[1] || v[0];
  const ru = () => S.Language === 'ru';
  const L = k => { const v = D.loc[k]; return v ? trv(k, v, S.Language) : k; };
  const LANGS = D.langs && D.langs.length ? D.langs : [['ru', 'Русский'], ['en', 'English']];
  function loadLang(c) {
    if (c === 'ru' || c === 'en' || window.SS_TR[c]) return Promise.resolve();
    return fetch((window.SS_BASE || '') + 'assets/lang/' + c + '.txt').then(r => r.ok ? r.text() : '').then(t => {
      const m = {}; t.split(/\r?\n/).forEach(l => { const i = l.indexOf('\t'); if (i > 0) m[l.slice(0, i)] = l.slice(i + 1); }); window.SS_TR[c] = m;
    }).catch(() => {});
  }
  const tipOf = {};
  function Tip(label) {
    const key = ru() ? 'ru' : 'en';
    if (!tipOf[key]) { tipOf[key] = {}; for (const k in D.tips) { const t = D.tips[k][ru() ? 0 : 1], l = D.loc[k] && D.loc[k][ru() ? 0 : 1]; if (t && l) tipOf[key][l] = t; } }
    return tipOf[key][label];
  }

  /* ---------- colours: the window is derived from the palette exactly like T() in the app ---------- */
  const hex = s => parseInt(String(s).replace('#', '').slice(-6), 16);
  const h6 = n => '#' + (n & 0xffffff).toString(16).padStart(6, '0').toUpperCase();
  const mix = (a, b, t) => { let r = 0; for (const sh of [16, 8, 0]) r |= Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t) << sh; return r; };
  const luma = a => (0.299 * ((a >> 16) & 255) + 0.587 * ((a >> 8) & 255) + 0.114 * (a & 255)) / 255;
  const LT = { bg: 0xDFE0E2, nav: 0xF4F4F5, btn: 0xCFD0D3, line: 0xBCBDC1, k4: 0xB4B5B9, k5: 0x9B9CA0, off: 0x8B8C90, ink: 0x0A0A0B, tx: 0x0A0A0B, acc2: 0x3A3B3F, tx2: 0x2A2B2E, tx3: 0x4B4C50, dim: 0x66676B, pos: 0x22763A, oni: 0xFFFFFF, offi: 0x9C9DA2 };
  const DT = { bg: 0x0E0E10, nav: 0x1C1C1F, btn: 0x29292D, line: 0x35353A, k4: 0x414147, k5: 0x55565C, off: 0x606168, ink: 0xFFFFFF, tx: 0xFFFFFF, acc2: 0xD0D1D4, tx2: 0xDADBDE, tx3: 0xB9BABF, dim: 0x96979D, pos: 0x3DD68C, oni: 0x0A0A0B, offi: 0x96979D };
  /* T() in SettingsWindow.cs: the light and dark looks have their own tables, the other palettes are mixed from the overlay colours */
  /* 2.10 SettingsWindow.Themes: paper, ink, quiet text, lines, buttons, accent, text on the accent */
  const TH = { 6: ['#FFFFFF', '#0A0A0A', '#737880', '#E4E6E9', '#EFF0F2', '#0A0A0A', '#FFFFFF'], 2: ['#0E0E10', '#FFFFFF', '#8A8F97', '#26282C', '#1E2024', '#FFFFFF', '#0A0A0A'],
    4: ['#0B1222', '#FFFFFF', '#8592B3', '#1C2944', '#17223B', '#2F6BFF', '#FFFFFF'], 1: ['#0F1A2C', '#FFFFFF', '#8A9ABA', '#213250', '#1B2A45', '#5B97FF', '#06101F'],
    0: ['#211C17', '#FFF6EE', '#A89887', '#3A322A', '#322A23', '#E0805A', '#1C0F08'], 5: ['#1D0C10', '#FFFFFF', '#B58F95', '#3D1C22', '#33161C', '#F5384A', '#FFFFFF'],
    3: ['#0B1A14', '#FFFFFF', '#87A799', '#1B3529', '#162C22', '#2FE08A', '#04150C'] };
  const THO = [6, 2, 4, 1, 0, 5, 3];
  function theme(el) {
    const t = TH[S.AppPalette] || TH[2], n = t.map(hex), light = S.AppPalette === 6, far = light ? 0x1A2230 : 0xFFFFFF;
    const v = { bg: n[0], tx: n[1], dim: n[2], line: n[3], btn: n[4], ink: n[5], oni: n[6], nav: mix(n[0], n[4], light ? .55 : .6),
      k4: light ? 0xC9CDD3 : mix(n[0], far, .19), k5: light ? 0xB4B9C1 : mix(n[0], far, .27), off: light ? 0xA0A5AD : mix(n[0], far, .36),
      tx2: mix(n[1], n[2], .3), tx3: mix(n[1], n[2], .55), acc2: mix(n[5], light ? 0xFFFFFF : 0, .2), pos: light ? 0x1C8443 : 0x3DD68C, offi: n[2] };
    for (const k in v) el.style.setProperty('--' + k, h6(v[k]));
    el.classList.toggle('light', light);
  }
  /* ---------- tiny DOM helpers ---------- */
  function E(tag, cl, txt) { const e = document.createElement(tag); if (cl) e.className = cl; if (txt != null) e.textContent = txt; return e; }
  const ICON = {
    widgets: 'M2.5,2.5 H7 V7 H2.5 Z M9,2.5 H13.5 V7 H9 Z M2.5,9 H7 V13.5 H2.5 Z M9,9 H13.5 V13.5 H9 Z',
    look: 'M8,2 A6,6 0 1 0 8,14 A6,6 0 1 0 8,2 Z M8,2 V14 M8,5 H12.6 M8,8 H14 M8,11 H12.6',
    colors: 'M8,1.8 C8,1.8 3.2,7.6 3.2,10.2 A4.8,4.8 0 0 0 12.8,10.2 C12.8,7.6 8,1.8 8,1.8 Z',
    hotkeys: 'M1.5,4.5 H14.5 V12 H1.5 Z M4,7 H4.5 M7,7 H9 M11.5,7 H12 M4.5,9.5 H11.5',
    standings: 'M2,3.5 H14 M2,8 H14 M2,12.5 H14 M5,2 V14', relative: 'M2,8 H14 M5,5 L2,8 L5,11 M11,5 L14,8 L11,11',
    fuel: 'M3,14 V2.5 H9.5 V14 M3,7 H9.5 M9.5,5 L12.5,7 V11.5 A1,1 0 0 0 14.5,11.5 V6', spotter: 'M2.5,2.5 V13.5 M13.5,2.5 V13.5 M6.2,4.5 H9.8 V11.5 H6.2 Z',
    inputs: 'M3,13.5 V7 M8,13.5 V2.5 M13,13.5 V9.5', pit: 'M5,14 V2 H9.5 A3,3 0 0 1 9.5,8 H5',
    safety: 'M8,1.5 L13.5,3.5 V8 C13.5,11 11.2,13.4 8,14.5 C4.8,13.4 2.5,11 2.5,8 V3.5 Z M5.5,8 L7.3,9.8 L10.7,6.3',
    wind: 'M2,6 H10 A2,2 0 1 0 8,4 M2,10 H12 A2,2 0 1 1 10,12', chat: 'M2,3 H14 V11 H7 L4,14 V11 H2 Z', p2p: 'M9,1.5 L3.5,9 H8 L7,14.5 L12.5,7 H8 Z',
    stopped: 'M8,2 L14.5,13.5 H1.5 Z M8,6.5 V9.5 M8,11.5 V11.8', pace: 'M2,13 L6,8 L9,10 L14,3 M10.5,3 H14 V6.5',
    radio: 'M1.5,5.5 H14.5 V13.5 H1.5 Z M3.5,5.5 L11,2 M5.2,8 A1.7,1.7 0 1 0 5.2,11.4 A1.7,1.7 0 1 0 5.2,8 Z M9,8.5 H12.5 M9,11 H12.5',
    obs: 'M8,1.5 A6.5,6.5 0 1 0 8,14.5 A6.5,6.5 0 1 0 8,1.5 Z M6,5.5 V10.5 L10.5,8 Z',
    behaviour: 'M8,5.5 A2.5,2.5 0 1 0 8,10.5 A2.5,2.5 0 1 0 8,5.5 Z M8,1.5 V3.5 M8,12.5 V14.5 M1.5,8 H3.5 M12.5,8 H14.5 M3.4,3.4 L4.8,4.8 M11.2,11.2 L12.6,12.6 M3.4,12.6 L4.8,11.2 M11.2,4.8 L12.6,3.4',
    paints: 'M3,13 C3,10.5 5,10.5 5.5,9.5 L11.5,2.5 A1.4,1.4 0 0 1 13.5,4.5 L6.5,10.5 C5.5,11 5.5,13 3,13 Z',
    meme: 'M8,1.5 A6.5,6.5 0 1 0 8,14.5 A6.5,6.5 0 1 0 8,1.5 Z M5.6,6 V6.6 M10.4,6 V6.6 M4.8,9.4 C6.4,11.8 9.6,11.8 11.2,9.4',
    updates: 'M13,8 A5,5 0 1 1 11.5,4.5 M11.5,1.5 V4.5 H8.5',
  };
  function icon(p) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('class', 'ic');
    const pa = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pa.setAttribute('d', ICON[p] || 'M3,8 H13'); s.appendChild(pa); return s;
  }

  function glyph(d) { ICON._g = d; const s = icon('_g'); return s; }
  const SLOT = { accent: 'Accent', rowbg: 'RowBg', rowalt: 'RowAltBg', header: 'HeaderBg', player: 'PlayerBg', lapahead: 'LapAheadBg', lapbehind: 'LapBehindBg', lapaheadt: 'LapAheadText', lapbehindt: 'LapBehindText', pit: 'PitText', text: 'Text', dim: 'DimText', pos: 'Positive', neg: 'Negative', purple: 'Purple', warn1: 'Warn1', warn2: 'Warn2', active: 'Active', recharge: 'Recharge' };
  const WCL = (...a) => a.map(i => { const p = i.indexOf('='); return p < 0 ? [i, 'col.c.' + i] : [i.slice(0, p), 'col.c.' + i.slice(p + 1)]; });
  const WCOL = {
    standings: WCL('text', 'dim', 'accent', 'header', 'rowbg', 'rowalt', 'player', 'pos', 'neg', 'purple', 'pit'),
    relative: WCL('text', 'dim', 'accent', 'header', 'rowbg', 'rowalt', 'player', 'lapahead', 'lapaheadt', 'lapbehind', 'lapbehindt', 'pit', 'pos', 'neg'),
    fuel: WCL('text', 'dim', 'accent', 'header', 'rowbg=bg', 'rowalt=track', 'pos=enough', 'neg=short'),
    pace: WCL('text', 'dim', 'accent', 'header', 'rowbg', 'rowalt', 'player', 'pos=faster', 'neg=slower'),
    stopped: WCL('text', 'dim', 'header', 'rowbg=bg', 'warn1', 'warn2', 'neg=now'),
    chat: WCL('text', 'dim', 'accent', 'header', 'rowbg=bg', 'neg=offline'),
    radio: WCL('text', 'dim', 'accent', 'header=bg', 'rowbg=display', 'neg=nosignal'),
    pit: WCL('text', 'dim', 'accent', 'header', 'rowbg=bg', 'rowalt=track', 'pos=speedok', 'neg=toofast'),
    p2p: WCL('text', 'dim', 'accent', 'header', 'rowbg=bg', 'rowalt=track', 'pos=ready', 'active', 'recharge'),
    wind: WCL('text', 'dim', 'accent', 'header', 'rowbg=bg', 'rowalt=dial'),
    inputs: WCL('text', 'dim', 'rowbg=bg', 'neg=hot', 'lapaheadt', 'lapbehindt'),
    spotter: WCL('text=lines', 'rowalt=track'),
  };
  const WEXTRA = {
    spotter: [['sp.car', 'CarColor'], ['sp.danger', 'DangerColor']],
    inputs: [['i.throttle', 'ThrottleColor'], ['i.brake', 'BrakeColor'], ['i.clutch', 'ClutchColor'], ['i.abs', 'AbsColor'], ['i.tc', 'TcColor'], ['i.shiftup', 'ShiftUpColor'], ['i.shiftdown', 'ShiftDownColor'], ['i.shiftfail', 'ShiftFailColor']],
  };
  const sameC = (a, b) => String(a || '').toUpperCase() === String(b || '').toUpperCase();
  const wGet = (w, k) => w.Own && w.Own[k] ? w.Own[k] : S.Colors[SLOT[k]];
  function wSet(w, k, v) { const o = Object.assign({}, w.Own || {}); if (v == null || sameC(v, S.Colors[SLOT[k]])) delete o[k]; else o[k] = v; w.Own = Object.keys(o).length ? o : null; }
  /* 3.0.1: eight words, of them these six without the experimental switch (talk and devices are experimental, the garage holds only paints) */
  const TABS = ['widgets', 'profiles', 'obs', 'paints', 'community', 'behaviour'];
  const WPAGES = ['standings', 'relative', 'fuel', 'inputs', 'spotter', 'wind', 'pace', 'chat', 'radio', 'pit', 'p2p', 'stopped'];
  const FLAME = 'M8,1.5 C8.6,4 11.5,5.2 11.5,9 A3.5,3.5 0 0 1 4.5,9 C4.5,7.2 5.6,6.1 6.2,4.9 C6.4,6.1 7,6.8 7.6,6.8 C7.6,5 7,3.6 8,1.5 Z';
  const SNOW = 'M8,1.5 V14.5 M2.4,4.75 L13.6,11.25 M2.4,11.25 L13.6,4.75 M6,2.6 L8,4.4 L10,2.6 M6,13.4 L8,11.6 L10,13.4';

  function mount(host, hooks = {}) {
    const B = window.SS_BASE || '', V = '?v=405';
    const root = E('div', 'ssapp w3'); host.appendChild(root);
    const head = E('div', 'w3-head'), menu = E('div', 'w3-menu'), body = E('div', 'w3-body'), bar = E('div');
    root.append(head, menu, body);
    let cur = 'widgets', lastW = 'standings', hidden = false, page = E('div'), scroll = null, live = null, list = null, near = false;
    const back = [], fwd = [];
    const SETP = () => ru() ? ['behaviour', 'hotkeys', 'updates', 'meme'] : ['behaviour', 'hotkeys', 'updates'];
    const view = p => p === 'widgets' ? 'l' : WPAGES.includes(p) ? 'w' : p === 'profiles' ? 'p' : 'g';
    /* the contents grow and shrink with the window, like UpdateContentScale: base 1280 x 800, the spare side goes right */
    let K = 1;
    function fit() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      const k = Math.max(0.5, Math.min(2.2, Math.floor(Math.min(w / 1280, h / 800) * 100) / 100));
      const nw = Math.round(w / k), nh = Math.round(h / k), was = root.offsetHeight;
      K = k; root.style.transform = 'scale(' + k + ')'; root.style.width = nw + 'px'; root.style.height = nh + 'px';
      /* while the window is being resized only the scale follows; the page is laid out again once it stops */
      if (Math.abs(was - nh) > 1 && view(cur) !== 'g') { clearTimeout(fit.t); fit.t = setTimeout(rebuildView, 160); }
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(host);

    /* building blocks, same names as in SettingsWindow.cs */
    const changed = () => hooks.changed && hooks.changed(S);
    function note(t) { return E('div', 'sa-note', t); }
    function label(l, d) { const s = E('div', 'sa-lbl'); s.appendChild(E('div', 'sa-l', l)); if (d) s.appendChild(E('div', 'sa-d', d)); return s; }
    function withTip(r, l) { const t = Tip(l); if (t) r.title = t; return r; }
    function Row(l, ctl, d) { const r = E('div', 'sa-row'); r.append(label(l, d), ctl); withTip(r, l); if (d && !r.title) r.title = d; return r; }
    function group(title) {
      const card = E('div', 'sa-card');
      card.dataset.t = title || '';
      if (title) card.appendChild(E('div', 'sa-gh', title));
      const rows = E('div', 'sa-rows'); card.appendChild(rows); page.appendChild(card); return rows;
    }
    function sw(get, set) {
      const s = E('button', 'sa-sw' + (get() ? ' on' : '')); s.type = 'button';
      s.onclick = e => { e.stopPropagation(); const v = !get(); set(v); s.classList.toggle('on', v); changed(); };
      return s;
    }
    function Check(l, get, set, d) {
      const s = sw(get, set), r = Row(l, s, d); r.classList.add('sa-click');
      r.addEventListener('click', () => s.click()); return r;
    }
    function Box(l, get, set) {
      const b = E('label', 'sa-box'); const i = E('i', get() ? 'on' : ''); b.append(i, E('span', null, l));
      b.onclick = e => { e.preventDefault(); const v = !get(); set(v); i.className = v ? 'on' : ''; changed(); }; return b;
    }
    function Btn(t, fn, accent) { const b = E('button', 'sa-btn' + (accent ? ' acc' : ''), t); b.type = 'button'; if (fn) b.onclick = fn; return b; }
    function Segment(opts, sel, pick) {
      const w = E('div', 'sa-seg');
      opts.forEach((o, i) => { const b = E('button', i === sel ? 'on' : '', o); b.type = 'button'; b.onclick = () => { [...w.children].forEach((x, k) => x.classList.toggle('on', k === i)); pick(i); changed(); }; w.appendChild(b); });
      return w;
    }
    const show = v => Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(+v.toFixed(2));
    function Number_(get, set, min, max, step) {
      const w = E('div', 'sa-num'), m = Btn('−'), p = Btn('+'), tb = E('input'); tb.value = show(get());
      const apply = v => { v = Math.min(max, Math.max(min, Math.round(v / step) * step)); set(v); tb.value = show(v); changed(); };
      m.onclick = () => apply(get() - step); p.onclick = () => apply(get() + step);
      tb.onchange = () => { const v = parseFloat(tb.value.replace(',', '.')); isNaN(v) ? tb.value = show(get()) : apply(v); };
      w.append(m, tb, p); return w;
    }
    function Slider(get, set, min, max, fmt, pct) {
      const w = E('div', 'sa-sl'), r = E('input'), t = E('span');
      r.type = 'range'; r.min = min; r.max = max; r.step = (max - min) / 100; r.value = get();
      const txt = v => pct ? Math.round(v * 100) + '%' : v.toFixed(fmt === '0' ? 0 : 2) + (fmt.indexOf('x') > 0 ? 'x' : '');
      const paint = () => r.style.setProperty('--f', ((r.value - min) / (max - min) * 100) + '%');
      t.textContent = txt(get()); paint();
      r.oninput = () => { const v = Math.round(r.value * 100) / 100; set(v); t.textContent = txt(v); paint(); changed(); };
      w.append(r, t); return w;
    }
    function ColorCtl(get, set) {
      const w = E('div', 'sa-col'), s = E('i'), tb = E('input'), pick = Btn(L('pick')), inp = E('input');
      inp.type = 'color'; inp.className = 'sa-hidden';
      const sync = () => { s.style.background = '#' + get().slice(-6); tb.value = get(); inp.value = '#' + get().slice(-6).toLowerCase(); };
      const apply = h => { h = h.trim(); if (h[0] !== '#') h = '#' + h; if (h.length === 7) h = '#FF' + h.slice(1); if (/^#[0-9a-f]{8}$/i.test(h)) { set(h.toUpperCase()); changed(); } sync(); };
      tb.onchange = () => apply(tb.value); pick.onclick = () => inp.click(); inp.oninput = () => apply(get().slice(0, 3) + inp.value.slice(1));
      sync(); w.append(s, tb, pick, inp); return w;
    }
    /* WidgetPreview: the real widget drawn live (js/wlive.js), scaled to fit, cut with a fade below maxH */
    function livePrev(key, maxH) {
      const f = E('div', 'sa-prev sa-live'), cv = E('canvas'); f.appendChild(cv);
      if (window.SSW && SSW.has(key)) SSW.preview(cv, key, maxH); return f;
    }
    function tachPrev() { const f = E('div', 'sa-prev sa-live sa-tach'), cv = E('canvas'); f.appendChild(cv); if (window.SSW) SSW.tach(cv); return f; }
    function preview(src, h) { const f = E('div', 'sa-prev'); const i = E('img'); i.src = src; i.alt = ''; if (h) f.style.maxHeight = h + 'px'; f.appendChild(i); return { el: f, img: i }; }
    const anim = k => B + 'assets/anim/' + k + (ru() ? '' : '-en') + '.webp' + V;
    function Order(items, keyName, w) {
      const wrap = E('div', 'sa-ord'), chips = E('div', 'sa-chips');
      const def = items.map(i => i[0]);
      const order = () => { const o = (w[keyName] || '').split(',').filter(k => def.includes(k)); def.forEach(k => { if (!o.includes(k)) o.push(k); }); return o; };
      function build() {
        chips.innerHTML = '';
        order().forEach(k => {
          const it = items.find(i => i[0] === k), prop = it[2];
          const c = E('div', 'sa-chip' + (!prop || w[prop] ? ' on' : '') + (!prop ? ' fixed' : ''), L(it[1])); c.dataset.k = k;
          c.addEventListener('pointerdown', e => startDrag(e, c, prop));
          chips.appendChild(c);
        });
      }
      /* drag = move the chip to the reading-order slot under the pointer (like OrderChips in the app);
         the listeners sit on the window: moving the chip in the DOM would drop a pointer capture */
      function startDrag(e, c, prop) {
        if (e.button !== 0) return;
        e.preventDefault();
        const x0 = e.clientX, y0 = e.clientY; let moved = false;
        const save = () => { w[keyName] = [...chips.children].map(n => n.dataset.k).join(','); changed(); };
        const mv = ev => {
          if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
          if (!moved) { moved = true; c.classList.add('drag'); root.classList.add('sa-dragging'); }
          let ref = null;
          for (const n of chips.children) {
            if (n === c) continue;
            const r = n.getBoundingClientRect();
            if (ev.clientY < r.top) { ref = n; break; }
            if (ev.clientY <= r.bottom && ev.clientX < r.left + r.width / 2) { ref = n; break; }
          }
          if (ref !== c.nextSibling) { chips.insertBefore(c, ref); save(); }
        };
        const up = () => {
          removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
          c.classList.remove('drag'); root.classList.remove('sa-dragging');
          if (moved) save();
          else if (prop) { w[prop] = !w[prop]; c.classList.toggle('on', w[prop]); changed(); }
        };
        addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      }
      build();
      const bottom = E('div', 'sa-ordb'); bottom.append(note(L(keyName === 'HdrOrder' ? 'ord.hdr' : 'ord.cols')), Btn(L('ord.reset'), () => { w[keyName] = ''; build(); changed(); }));
      wrap.append(chips, bottom); return wrap;
    }

    /* ---------- pages ---------- */
    function header(p) {
      const h = E('div', 'sa-head');
      if (WPAGES.includes(p)) { const b = E('a', 'sa-back', '‹ ' + L('tab.widgets')); b.onclick = () => open('widgets'); h.appendChild(b); }
      h.appendChild(E('div', 'sa-h1', L('tab.' + p)));
      const d = L('pg.' + p); if (d !== 'pg.' + p) h.appendChild(E('div', 'sa-h2', d));
      page.appendChild(h);
    }
    function streak() {
      /* the Streak tab in the demo: nine days in a row, the last 17 weeks, hours (the app shows its own demo numbers too) */
      const c = E('div', 'sa-streak'), days = 9, en = S.Language !== 'ru';
      c.innerHTML = '<div class="fire"><svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3-1-5 1-8z"/></svg></div>';
      const t = E('div', 'st'), big = E('div', 'days'); big.append(E('b', null, String(days)), E('span', null, en ? 'days in a row' : 'дней подряд'));
      t.append(big, E('div', 'l1', L('st.best').replace('{0}', days).replace('{1}', days)));
      const cal = E('div', 'cal'), today = new Date(), wd = (today.getDay() + 6) % 7, weeks = 18, start = new Date(today); start.setDate(today.getDate() - wd - (weeks - 1) * 7);
      const mon = E('div', 'mon'), grid = E('div', 'grid'), lab = E('div', 'wd');
      (en ? ['Mo', '', 'We', '', 'Fr', '', ''] : ['Пн', '', 'Ср', '', 'Пт', '', '']).forEach(x => lab.appendChild(E('span', null, x)));
      let lastM = -1;
      for (let w = 0; w < weeks; w++) {
        const d0 = new Date(start); d0.setDate(start.getDate() + w * 7);
        const m = E('span'); if (d0.getMonth() !== lastM && d0.getDate() <= 7) { m.textContent = d0.toLocaleDateString(en ? 'en-GB' : 'ru-RU', { month: 'short' }).replace('.', ''); lastM = d0.getMonth(); } mon.appendChild(m);
        for (let i = 0; i < 7; i++) {
          const d = new Date(d0); d.setDate(d0.getDate() + i); const ago = Math.round((today - d) / 864e5);
          const cell = E('i', ago < 0 ? 'fut' : ago < days ? (ago === 4 ? 'frz' : 'on') : ''); grid.appendChild(cell);
        }
      }
      cal.append(E('span'), mon, lab, grid);
      const fz = E('div', 'l2', '❄ ❄ ❄  ' + L('st.freezes').replace('{0}', 1).replace('{1}', 3) + ' · ' + L('st.nextfreeze').replace('{0}', 5));
      const hrs = E('div', 'hrs'); [['16 h 27 min', 'st.total'], ['16 h 27 min', 'st.month'], ['12 h 42 min', 'st.week']].forEach(([v, k]) => { const x = E('div'); x.append(E('b', null, en ? v : v.replace(' h ', ' ч ').replace('min', 'мин')), E('span', null, L(k))); hrs.appendChild(x); });
      const since = new Date(today); since.setDate(today.getDate() - 8);
      c.append(t, cal, fz, hrs, E('div', 'w3-note', L('st.since').replace('{0}', since.toLocaleDateString(en ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }))));
      return c;
    }
    /* Colours(): every colour of one widget as tiles, a per-colour undo, back to the preset, same for all */
    function Colours(w) {
      const key = WPAGES.find(k => S[k] === w); if (!key || (!WCOL[key] && !WEXTRA[key])) return;
      const g = group(L('tab.colors')), grid = E('div', 'sa-ctiles'), refresh = [];
      const def = D.def[{ inputs: 'InputsSettings', spotter: 'SpotterSettings' }[key]];
      const stock = p => def && def.p[p];
      const back = Btn(L('col.reset')), all = Btn(L('col.all')); all.title = L('col.alld');
      const look = () => { const own = !!w.Own, more = (WEXTRA[key] || []).some(([, p]) => !sameC(w[p], stock(p))); back.disabled = !(own || more); all.disabled = !own; };
      const edited = () => { changed(); look(); };
      const tileC = (label, get, set, isOwn) => {
        const t = E('div', 'sa-ctile'), sw = E('button', 'sw'), inp = E('input', 'sa-hidden'), code = E('input', 'code'), undo = E('button', 'undo', '↺');
        sw.type = undo.type = 'button'; inp.type = 'color'; undo.title = L('col.back'); sw.title = L('pick');
        const sync = () => { const v = get(); sw.style.background = '#' + v.slice(-6); code.value = v; inp.value = '#' + v.slice(-6).toLowerCase(); undo.style.visibility = isOwn() ? 'visible' : 'hidden'; };
        const apply = h => { h = h.trim(); if (h[0] !== '#') h = '#' + h; if (h.length === 7) h = '#FF' + h.slice(1); if (/^#[0-9a-f]{8}$/i.test(h) && !sameC(h, get())) { set(h.toUpperCase()); edited(); } sync(); };
        sw.onclick = () => inp.click(); inp.oninput = () => apply(get().slice(0, 3) + inp.value.slice(1)); code.onchange = () => apply(code.value);
        undo.onclick = () => { set(null); edited(); sync(); };
        const tx = E('div'); tx.append(E('span', null, L(label)), E('div', 'ln')); tx.lastChild.append(code, undo);
        t.append(sw, tx, inp); refresh.push(sync); sync(); return t;
      };
      (WEXTRA[key] || []).forEach(([l, p]) => grid.appendChild(tileC(l, () => w[p], v => w[p] = v == null ? stock(p) : v, () => !sameC(w[p], stock(p)))));
      (WCOL[key] || []).forEach(([k, l]) => grid.appendChild(tileC(l, () => wGet(w, k), v => wSet(w, k, v), () => !!(w.Own && w.Own[k]))));
      back.onclick = () => { w.Own = null; (WEXTRA[key] || []).forEach(([, p]) => w[p] = stock(p)); refresh.forEach(f => f()); edited(); };
      all.onclick = () => { if (!w.Own) return; const keys = Object.keys(w.Own), c = Object.assign({}, S.Colors); keys.forEach(k => c[SLOT[k]] = w.Own[k]); S.Colors = c; WPAGES.forEach(n => { const x = S[n]; if (x && x.Own) { keys.forEach(k => { if (x.Own) wSet(x, k, null); }); } }); refresh.forEach(f => f()); edited(); };
      const bt = E('div', 'sa-wrap'); bt.appendChild(back); if (WCOL[key]) bt.appendChild(all);
      g.append(grid, bt, note(L('col.note'))); look();
    }
    function Common(w) { Common0(w); Colours(w); }
    function Common0(w) {
      if (w === S.meme) return;
      const g = group(null);
      g.appendChild(Row(L('c.bgopacity'), Slider(() => w.BgOpacity, v => w.BgOpacity = v, 0, 1, '0%', true)));
      if (w !== S.spotter) g.appendChild(Row(L('c.fontsize'), Number_(() => w.FontSize, v => w.FontSize = v, 8, 28, 1)));
    }
    /* SettingsWidgets.Place: size, alignment, coordinates, reset, move over the game */
    function PlaceCard(w) {
      const g = group(L('one.place'));
      g.appendChild(Row(L('one.size'), Slider(() => w.Scale, v => { w.Scale = v; hooks.moved && hooks.moved(cur); drawScreen(); }, 0.4, 3, '0.00')));
      const al = E('div', 'sa-align'); ['al.left', 'al.hcenter', 'al.right', 'al.top', 'al.vcenter', 'al.bottom'].forEach(k => al.appendChild(Btn(L(k), () => { hooks.align && hooks.align(cur, k); setTimeout(() => { drawScreen(); xy.textContent = 'X ' + Math.round(w.X) + '   Y ' + Math.round(w.Y); }, 30); })));
      const ab = E('div', 'sa-ablock'); ab.append(E('div', 'sa-l', L('c.align')), al); g.appendChild(ab);
      const xy = E('div', 'sa-val', 'X ' + Math.round(w.X) + '   Y ' + Math.round(w.Y)); g.appendChild(Row(L('one.xy'), xy)); g._xy = xy;
      g.appendChild(Row(L('c.resetpos'), Btn(L('bt.reset'), () => { hooks.reset && hooks.reset(cur); setTimeout(() => { drawScreen(); xy.textContent = 'X ' + Math.round(w.X) + '   Y ' + Math.round(w.Y); }, 30); })));
      g.appendChild(Row(L('one.desk'), Btn(L(S.Locked ? 'act.move' : 'win.moved'), () => { S.Locked = !S.Locked; hooks.lock && hooks.lock(!S.Locked); fillPage(); }), L('c.edithint')));
    }
    const NF = () => [L('nf.0'), L('nf.1'), L('nf.2'), L('nf.3')];
    const DECS = ['0.1', '0.01', '0.001'], RS = [0, .1, .2, .5, 1];
    const RN = () => [L('c.refresh.live'), '0.1 s', '0.2 s', '0.5 s', '1 s'];
    const ri = v => RS.reduce((b, x, i) => Math.abs(x - v) < Math.abs(RS[b] - v) ? i : b, 0);
    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    function Pictures(items, sel, pick, cls) {
      const w = E('div', 'sa-pics ' + (cls || ''));
      items.forEach(([v, name, src], i) => {
        const b = E('button', 'sa-pic' + (v === sel ? ' on' : '')); b.type = 'button';
        const f = E('div', 'pf');
        if (src) { const im = E('img'); im.src = src; im.alt = ''; im.loading = 'lazy'; f.appendChild(im); }
        b.append(f, E('span', null, name));
        b.onclick = () => { [...w.children].forEach(x => x.classList.toggle('on', x === b)); pick(v); changed(); };
        w.appendChild(b);
      });
      return w;
    }
    function Rating(s) {
      const rf = group(L('lk.rating')), nf = ['', 'ru', 'by'];
      rf.appendChild(Row(L('g.irfmt'), Segment(['1.8k', '1800', '1k'], cl(s.IrFormat, 0, 2), i => s.IrFormat = i)));
      rf.appendChild(Row(L('g.licfmt'), Segment(['A 4.1', 'A', '4.1'], cl(s.LicFormat, 0, 2), i => s.LicFormat = i)));
      rf.appendChild(Row(L('g.neutral'), Segment([L('g.neutral.n'), L('g.neutral.ru'), L('g.neutral.by')], Math.max(0, nf.indexOf(s.NeutralFlag || '')), i => s.NeutralFlag = nf[i])));
    }
    function MyIr(c, s) {
      c.appendChild(Row(L('ir.row'), Segment([L('ir.off'), L('ir.top'), L('ir.bottom')], cl(s.MyIr, 0, 2), i => s.MyIr = i), L('ir.rowd')));
      c.appendChild(Check(L('ir.onlyme'), () => s.IrDeltaOnlyMe, v => s.IrDeltaOnlyMe = v, L('ir.onlymed')));
    }
    const P = {
      look() {
        /* 3.0 SettingsLook.PageLook: window cards, overlay cards, then two halves */
        const th = S.AppPalette === 6 ? 'light' : 'dark';
        const cards = (list) => { const w = E('div', 'w3-themes'); list.forEach(([src, name, on, pick]) => { const b = E('button', 'w3-th' + (on ? ' on' : '')); b.type = 'button'; const im = E('img', 'pf'); im.src = src; im.alt = ''; b.append(im, E('span', null, name)); b.onclick = pick; w.appendChild(b); }); return w; };
        page.appendChild(E('div', 'w3-h2', L('lk.window')));
        page.appendChild(cards(THO.map(k => [B + 'assets/w3/win-' + k + '-' + th + '.webp' + V, L('theme.' + k), S.AppPalette === k, () => { S.AppPalette = k; retheme(); }])));
        page.appendChild(E('div', 'w3-h2', L('lk.overlays')));
        const same = (a, b) => ['RowBg', 'Text', 'Accent', 'PlayerBg', 'HeaderBg'].every(p => sameC(a[p], b[p]));
        page.appendChild(cards(THO.map(k => [B + 'assets/w3/pal-' + k + '-' + th + '.webp' + V, L('theme.' + k), same(S.Colors, D.pal[k]), () => { S.Colors = Object.assign({}, D.pal[k]); hooks.pal && hooks.pal(k); changed(); rebuildView(); }])));
        const halves = E('div', 'w3-halves'), A = E('div'), Bh = E('div'); halves.append(A, Bh); page.appendChild(halves);
        const keep = page; page = A;
        const t = group(null), fonts = ['Bahnschrift', 'Segoe UI', 'Roboto', 'Arial', 'Consolas'];
        t.appendChild(Row(L('g.font'), Segment(fonts, Math.max(0, fonts.indexOf(S.Font)), i => { S.Font = fonts[i]; }), L('lkd.font')));
        page = Bh;
        const r = group(null);
        r.appendChild(Check(L('lk.icon'), () => S.ThemeIcon, v => S.ThemeIcon = v, L('lk.icond')));
        r.appendChild(Check(L('lk.cursor'), () => S.AppCursor, v => S.AppCursor = v, L('lk.cursord')));
        const save = E('div', 'sa-save'), nm = E('input'); nm.value = L('my.default') + ' 1';
        save.append(nm, Btn(L('pf.asksave'), () => say(ru() ? 'В программе цвета сохранятся под этим именем' : 'In the app the colours are saved under this name')));
        r.appendChild(Row(L('my.save'), save, L('my.namehint')));
        const own = WPAGES.filter(k => S[k] && S[k].Own);
        if (own.length) r.appendChild(Row(L('lk.own'), Btn(L('lk.ownreset'), () => { own.forEach(k => S[k].Own = null); changed(); rebuildView(); }), own.map(k => L('w.' + k)).join(', ')));
        page = keep;
      },
      streak() {
        /* 3.0: flame, calendar and hours on the left, recent races on the right (demo numbers, like the app's own demo) */
        const halves = E('div', 'w3-halves w3-st'), A = E('div'), Bh = E('div'); halves.append(A, Bh); page.appendChild(halves);
        A.appendChild(streak());
        const rc = E('div', 'w3-rc'); Bh.appendChild(rc);
        rc.append(E('div', 'w3-h2', L('rc.title')), E('div', 'w3-note', L('rc.wait')));
        const day = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString(S.Language === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long' }); };
        [[2, 'Mount Panorama Circuit', 'Liam Murphy', '2:02.951', 2, 23, 0, null, 'soon'], [1, 'Nürburgring Grand-Prix-Strecke', null, '1:54.206', 1, 25, 1, 67],
         ['DNF', 'Watkins Glen International', 'left', '1:45.630', 0, 24, 1, -36], [5, 'Red Bull Ring', 'Anna Kowalska', '1:29.744', 5, 12, 1, null, 'norate'],
         [2, 'Suzuka International Racing Course', 'Kenji Sato', '2:01.377', 5, 21, 2, 42], [3, 'Circuit de Spa-Francorchamps', 'Alexander van der Westhuizen', '2:18.402', 3, 24, 4, 35]]
          .forEach(([p, track, win, lap, pos, of, ago, ir, tag]) => {
            const c = E('div', 'w3-race' + (p === 1 ? ' gold' : p === 3 ? ' bronze' : p === 'DNF' ? ' dnf' : '')), n = E('div', 'n', String(p)), m = E('div', 'm');
            m.append(E('b', null, track), E('span', null, win === 'left' ? L('rc.left') : win ? L('rc.winner').replace('{0}', win) : L('rc.win')),
              E('span', 'q', lap + ' · ' + L('rc.place').replace('{0}', pos || of).replace('{1}', of) + ' · ' + day(ago)));
            const r = E('div', 'r');
            if (tag) r.appendChild(E('span', 'q', L(tag === 'soon' ? 'rc.soon' : 'rc.norate')));
            else r.appendChild(E('span', ir > 0 ? 'up' : 'dn', 'iR ' + (ir > 0 ? '+' : '') + ir));
            c.append(n, m, r); rc.appendChild(c);
          });
      },
      paints() {
        /* 3.0 SettingsPaints: the paints on the left, the settings on the right */
        const s = S.Paints, halves = E('div', 'w3-halves w3-pt'), A = E('div'), Bh = E('div'); halves.append(A, Bh); page.appendChild(halves);
        A.appendChild(E('div', 'w3-note w3-lead', L(s.Enabled ? 'tp.empty' : 'tp.start')));
        const keep = page; page = Bh;
        const m = E('div', 'w3-master'); m.append(E('span', null, L('tp.on')), sw(() => s.Enabled, v => { s.Enabled = v; fillPage(); })); page.appendChild(m);
        const g = group(null);
        g.appendChild(E('div', 'sa-val sa-txt', s.Enabled ? L('tp.s.wait') : L('tp.s.off')));
        g.appendChild(Check(L('tp.helmets'), () => s.Helmets, v => s.Helmets = v, L('tp.helmetsd')));
        g.appendChild(Check(L('tp.suits'), () => s.Suits, v => s.Suits = v));
        g.appendChild(Check(L('tp.clean'), () => s.CleanUp, v => s.CleanUp = v, L('tp.cleand')));
        g.appendChild(Row(L('tp.mine'), Btn(L('bt.update'), () => say(L('tp.nomine'))), L('tp.mined')));
        g.appendChild(Row(L('tp.siterow'), Btn(L('obs.open'), () => window.open('https://www.tradingpaints.com', '_blank', 'noopener')), L('tp.site')));
        g.appendChild(Row(L('bt.paints'), Btn(L('obs.open')), L('tp.folder')));
        g.appendChild(Row(L('tp.delete'), Btn(L('vo.del'))));
        g.appendChild(note(L('tp.note')));
        page = keep;
      },
      obs() {
        /* 3.0: a picture of the screen with numbered steps on the left, the switch and the links on the right */
        const o = S.Obs, halves = E('div', 'w3-halves w3-ob'), A = E('div'), Bh = E('div'); halves.append(A, Bh); page.appendChild(halves);
        A.appendChild(makeScreen('obs', 'obs'));
        const steps = E('ol', 'w3-steps'); [1, 2, 3].forEach(i => steps.appendChild(E('li', null, L('obs.step' + i)))); A.append(steps, E('div', 'w3-note', L('obs.same')));
        const keep = page; page = Bh;
        const m = E('div', 'w3-master'); m.append(E('span', null, L('obs.server')), sw(() => o.Enabled, v => { o.Enabled = v; fillPage(); })); page.appendChild(m);
        page.appendChild(E('div', 'w3-note', o.Enabled ? L('obs.running').replace('{0}', o.Port).replace('{1}', 0) : L('obs.off')));
        page.appendChild(E('div', 'w3-h2', L('obs.urls')));
        const u = group(null), ofold = folds();
        (ofold ? WPAGES.filter(k => S[k].Enabled).concat(unfolded.has('obs') ? offOnes() : []) : WPAGES).forEach(k => {
          const url = 'http://localhost:' + o.Port + '/w/' + k, sp = E('div', 'sa-wrap');
          const cp = Btn(L('obs.copy'), () => { navigator.clipboard && navigator.clipboard.writeText(url); o.Enabled = true; cp.textContent = '✓ ' + L('obs.copy'); });
          const op = Btn(L('obs.open')); op.disabled = !o.Enabled;
          sp.append(cp, op); u.appendChild(Row(L('w.' + k), sp));
        });
        if (ofold) u.appendChild(moreLine('obs', 'w3-more small', fillPage));
        page = keep;
      },
      hotkeys() {
        const hk = group(L('hk.title'));
        for (let i = 0; i < 3; i++) {
          const b = Btn(S.Hotkeys[i] || '—'); b.classList.add('sa-hk');
          b.onclick = () => { b.textContent = ru() ? 'Нажми сочетание…' : 'Press the keys…'; b.classList.add('wait'); const f = e => { e.preventDefault(); if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return; removeEventListener('keydown', f, true); b.classList.remove('wait'); if (e.key === 'Escape') { b.textContent = S.Hotkeys[i]; return; } if (e.key === 'Backspace' || e.key === 'Delete') { S.Hotkeys[i] = ''; b.textContent = '—'; return; } const k = [e.ctrlKey && 'Ctrl', e.shiftKey && 'Shift', e.altKey && 'Alt', e.key.length === 1 ? e.key.toUpperCase() : e.key].filter(Boolean).join('+'); S.Hotkeys[i] = k; b.textContent = k; }; addEventListener('keydown', f, true); };
          hk.appendChild(Row(L('hk.a' + i), b));
        }
        hk.appendChild(Btn(L('hk.reset'), () => { S.Hotkeys = ['Ctrl+Shift+L', 'Ctrl+Shift+H', 'Ctrl+Shift+S']; rebuild(); }));
        hk.appendChild(note(L('hk.help')));
        const c = group(L('close.setting'));
        c.appendChild(Row(L('close.row'), Segment([L('close.ask'), L('close.tray'), L('close.quit')], cl(S.CloseAction, 0, 2), i => S.CloseAction = i), L('close.help').replace('{0}', S.Hotkeys[2])));
      },
      behaviour() {
        /* 3.0.1 SettingsParts: Главное, Вид, Горячие клавиши, Эксперименты, Дополнительно */
        const keep = page;
        const part = (key, fill) => { const w = E('div', 'sa-card w3-part'); w.dataset.t = L(key); keep.appendChild(w); page = w; fill(); page = keep; };
        const halves = (a, b) => { const h = E('div', 'w3-halves'), A = E('div'), Bh = E('div'); h.append(A, Bh); page.appendChild(h); const k = page; page = A; a(); page = Bh; b(); page = k; };
        const hotkey = i => { const b = Btn(S.Hotkeys[i] || '—'); b.classList.add('sa-hk');
          b.onclick = () => { b.textContent = ru() ? 'Нажми сочетание…' : 'Press the keys…'; const f = e => { e.preventDefault(); if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return; removeEventListener('keydown', f, true); S.Hotkeys[i] = [e.ctrlKey && 'Ctrl', e.shiftKey && 'Shift', e.altKey && 'Alt', e.key.length === 1 ? e.key.toUpperCase() : e.key].filter(Boolean).join('+'); b.textContent = S.Hotkeys[i]; }; addEventListener('keydown', f, true); };
          return b; };
        part('one.main', () => halves(() => {
          const g = group(null), sel = E('select', 'sa-sel');
          LANGS.forEach(([c, n]) => { const o = E('option', null, n); o.value = c; if (c === S.Language) o.selected = true; sel.appendChild(o); });
          sel.onchange = () => setLang(sel.value);
          g.appendChild(Row(L('g.language'), sel));
          const st = group(L('bh.start'));
          st.appendChild(Check(L('g.autostart'), () => S.AutoStart, v => S.AutoStart = v, L('bhd.autostart')));
          st.appendChild(Check(L('g.incar'), () => S.OnlyWhenInCar, v => S.OnlyWhenInCar = v, L('bhd.incar')));
          st.appendChild(Row(L('close.row'), Segment([L('close.ask'), L('close.tray'), L('close.quit')], cl(S.CloseAction, 0, 2), i => S.CloseAction = i), L('close.help').replace('{0}', S.Hotkeys[2])));
        }, () => {
          const u = group(L('u.title')), t = E('span', 'sa-d');
          u.appendChild(Row(L('u.version').replace('{0}', D.ver || ''), Btn(L('u.check'), () => { t.textContent = ru() ? 'У тебя последняя версия' : 'You have the latest version'; u.appendChild(t); })));
          u.appendChild(Check(L('u.auto'), () => S.AutoUpdate, v => S.AutoUpdate = v, L('ud.auto')));
          u.appendChild(Row(L('news.title'), Btn(L('bt.show'), () => say(ru() ? 'В программе откроется окно «Что нового»' : 'In the app the What\'s new window opens'))));
        }));
        part('tab.look', () => P.look());
        part('hk.title', () => halves(() => {
          const g = group('SlipStream');
          for (let i = 0; i < 3; i++) g.appendChild(Row(L('hk.a' + i), hotkey(i), L('hk.help')));
          g.appendChild(Row(L('hk.reset'), Btn(L('bt.reset'), () => { S.Hotkeys = ['Ctrl+Shift+L', 'Ctrl+Shift+H', 'Ctrl+Shift+S']; fillPage(); })));
        }, () => {
          const g = group(L('tab.widgets'));
          const r = Row(L('hk.radio'), svg('M6,3 L11,8 L6,13', 'chev')); r.classList.add('sa-nav'); r.onclick = () => go('radio'); g.appendChild(r);
        }));
        part('more', () => halves(() => {
          const pf = group(L('bh.perf'));
          pf.appendChild(Row(L('g.refresh'), Number_(() => S.RefreshHz, v => S.RefreshHz = v, 2, 60, 1), L('bhd.refresh')));
          pf.appendChild(Check(L('g.hw'), () => S.HardwareRendering, v => S.HardwareRendering = v, L('bhd.hw')));
          const mg = group(L('mon.title')), sw_ = window.screen.width, sh = window.screen.height;
          mg.appendChild(E('div', 'sa-val sa-txt', ru() ? `Один монитор ${sw_}×${sh}` : `One display ${sw_}×${sh}`));
          mg.appendChild(Row(L('mon.redetect'), Btn(L('mon.redetect')))); mg.appendChild(note(L('mon.help')));
        }, () => {
          const f = group(L('bh.files'));
          f.appendChild(Row(L('bt.folder'), Btn(L('obs.open')), L('g.openfolder')));
          f.appendChild(Row(L('g.shortcut'), Btn(L('bt.make'))));
          f.appendChild(Row(L('tour.again'), Btn(L('bt.show'))));
          f.appendChild(Row(L('g.reset'), Btn(L('bt.reset'), () => say(ru() ? 'В программе всё вернётся к стандартным настройкам' : 'In the app everything goes back to the defaults'))));
          if (ru() && S.meme) { const r = Row(L('tab.meme'), svg('M6,3 L11,8 L6,13', 'chev')); r.classList.add('sa-nav'); r.onclick = () => go('meme'); f.appendChild(r); }
        }));
      },
      community() {
        /* 3.0.1 SettingsCommunity without a server: my cards or a friend's file */
        const th = S.AppPalette === 6 ? 'light' : 'dark', en = ru() ? '' : '-en', got = cmTab === 1;
        const halves = E('div', 'w3-halves w3-cm'), A = E('div'), Bh = E('div'); halves.append(A, Bh); page.appendChild(halves);
        const on = WPAGES.filter(k => S[k].Enabled), n = on.length;
        const count = ru() ? n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'виджет' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'виджета' : 'виджетов') : n + (n === 1 ? ' widget' : ' widgets');
        const cards = [['now', L('cm.now'), 'overlay'], ['col', L('cm.nowcol'), 'colors']];
        const pick = cards.find(c => c[0] === cmPick) || cards[0];
        if (got) {
          const d = E('div', 'w3-drop'); d.append(E('div', 'w3-h1', L('cm.empty')), E('div', 'w3-note', L('cm.emptyd'))); A.appendChild(d);
        } else {
          if (pick[0] === 'now') A.appendChild(makeScreen('cm', 'cm'));
          else { const im = E('img', 'w3-cmbig'); im.src = B + 'assets/w3/cm-colors-' + th + en + '.webp' + V; im.alt = ''; A.appendChild(im); }
          A.appendChild(E('div', 'w3-h1', pick[1]));
          A.appendChild(E('div', 'w3-note', pick[0] === 'now' ? L('cm.k.overlay') + '. ' + count + (n ? ': ' + on.map(k => L('w.' + k).toLowerCase()).join(', ') : '') : L('cm.k.palette')));
          const sh = Btn(L('cm.share'), () => say(ru() ? 'В программе карточка сохранится в файл .slipshare: его можно отправить другу или выложить в наш Discord' : 'In the app the card is saved as a .slipshare file to send to a friend or post in our Discord'), true); sh.classList.add('w3-big'); A.appendChild(sh);
        }
        const keep = page; page = Bh;
        page.appendChild(Segment([L('cm.mine'), L('cm.got')], cmTab, i => { cmTab = i; fillPage(); }));
        if (!got) {
          const grid = E('div', 'w3-cards');
          cards.forEach(([k, name, pic]) => { const b = E('button', 'w3-card' + (k === pick[0] ? ' on' : '')); b.type = 'button'; const im = E('img'); im.src = B + 'assets/w3/cm-' + pic + '-' + th + en + '.webp' + V; im.alt = ''; b.append(im, E('span', null, name)); b.onclick = () => { cmPick = k; fillPage(); }; grid.appendChild(b); });
          page.appendChild(grid);
          page.appendChild(E('div', 'w3-h2', L('cm.how')));
          const steps = E('ol', 'w3-steps'); [1, 2, 3].forEach(i => steps.appendChild(E('li', null, L('cm.step' + i)))); page.appendChild(steps);
          page.appendChild(E('div', 'w3-note', L('cm.private')));
        }
        const g = group(null);
        g.appendChild(Row(L('cm.file'), Btn(L('su.pick'), () => say(ru() ? 'В программе здесь выбирается файл .slipshare' : 'In the app you pick a .slipshare file here'))));
        g.appendChild(Row(L('cm.find'), Btn(L('obs.open'), () => window.open('https://discord.gg/cHj5M7EyY', '_blank', 'noopener'))));
        g.appendChild(note(L('cm.safe')));
        page = keep;
      },
      updates() {
        const u = group(L('u.title'));
        u.appendChild(E('div', 'sa-val sa-txt sa-b', L('u.version').replace('{0}', D.ver || '')));
        u.appendChild(Check(L('u.auto'), () => S.AutoUpdate, v => S.AutoUpdate = v, L('ud.auto')));
        const up = E('div', 'sa-wrap'), t = E('span', 'sa-d');
        up.append(Btn(L('u.check'), () => { t.textContent = ru() ? 'У тебя последняя версия' : 'You have the latest version'; }), t); u.appendChild(up);
      },
      meme() {
        const s = S.meme, g = group(L('tab.meme'));
        g.appendChild(Check(L('tab.meme'), () => s.Enabled, v => s.Enabled = v, L('mm.ondesc')));
        g.appendChild(Row(L('mm.preview'), Btn('▶ ' + L('mm.show'), () => say('В программе здесь выскочит картинка'), true), L('mm.previewdesc')));
        g.appendChild(Row(L('mm.zone'), Slider(() => s.Zone, v => s.Zone = v, 0, 400, '0'), L('mm.zonedesc')));
        g.appendChild(Row(L('mm.speed'), Slider(() => s.Speed, v => s.Speed = v, .25, 3, '0.00x'), L('mm.speeddesc')));
        g.appendChild(Row(L('mm.dur'), Number_(() => s.Duration, v => s.Duration = v, 1, 10, .5)));
        g.appendChild(Row(L('mm.min'), Segment(['1x', '2x', '4x'], s.MinIncident >= 4 ? 2 : s.MinIncident >= 2 ? 1 : 0, i => s.MinIncident = i === 2 ? 4 : i + 1), L('mm.mindesc')));
        g.appendChild(Check(L('mm.count'), () => s.ShowCount, v => s.ShowCount = v));
        Common(s);
      },
      standings() {
        const s = S.standings; Common(s);
        const r = group(L('c.rows'));
        r.appendChild(Row(L('s.order'), Segment([L('s.order.live'), L('s.order.line')], s.LiveStandings ? 0 : 1, i => s.LiveStandings = i === 0)));
        r.appendChild(Row(L('s.leaders'), Number_(() => s.Leaders, v => s.Leaders = v, 0, 20, 1)));
        r.appendChild(Row(L('s.around'), Number_(() => s.AroundMe, v => s.AroundMe = v, 0, 20, 1)));
        r.appendChild(Check(L('s.otherclasses'), () => s.ShowOtherClasses, v => s.ShowOtherClasses = v));
        r.appendChild(Row(L('s.otherrows'), Number_(() => s.OtherClassRows, v => s.OtherClassRows = v, 0, 20, 1)));
        r.appendChild(Check(L('s.classheaders'), () => s.ShowClassHeaders, v => s.ShowClassHeaders = v));
        r.appendChild(Check(L('s.condensed'), () => s.Condensed, v => s.Condensed = v));
        r.appendChild(Row(L('c.nameformat'), Segment(NF(), s.NameFormat, i => s.NameFormat = i)));
        r.appendChild(Row(L('c.namewidth'), Number_(() => s.NameWidth, v => s.NameWidth = v, 60, 400, 10)));
        Rating(s);
        const c = group(L('c.columns'));
        c.appendChild(Order([['Pos', 'col.pos', 'ColPos'], ['Gained', 'col.gained', 'ColGained'], ['Number', 'col.number', 'ColNumber'], ['Country', 'col.country', 'ColCountry'], ['Name', 'col.name', 'ColName'],
          ['Brand', 'col.brand', 'ColBrand'], ['License', 'col.license', 'ColLicense'], ['IRating', 'col.irating', 'ColIRating'], ['IrDelta', 'col.irdelta', 'ColIrDelta'], ['Gap', 'col.gap', 'ColGap'],
          ['Interval', 'col.interval', 'ColInterval'], ['Pace', 'col.pace', 'ColPace'], ['ToMe', 'col.tome', 'ColToMe'], ['Best', 'col.best', 'ColBest'], ['Last', 'col.last', 'ColLast'], ['Laps', 'col.laps', 'ColLaps'],
          ['Stint', 'col.stint', 'ColStint'], ['Pit', 'col.pit', 'ColPit'], ['Tyre', 'col.tyre', 'ColTyre'], ['Flags', 'col.flags', 'ColFlags']], 'ColOrder', s));
        c.appendChild(Check(L('col.tometrend'), () => s.ColToMeTrend, v => s.ColToMeTrend = v));
        MyIr(c, s);
        c.appendChild(Check(L('ir.track'), () => s.IrTrack, v => s.IrTrack = v, L('ir.trackd')));
        if (s === S.relative) c.appendChild(Row(L('inc.row'), Segment([L('ir.off'), L('ir.top'), L('ir.bottom')], cl(s.Incidents, 0, 2), i => s.Incidents = i), L('inc.rowd')));
        const a = group(L('c.anim'));
        a.appendChild(Row(L('c.animdur'), Number_(() => s.AnimDuration, v => s.AnimDuration = v, 0, 2, .05)));
        a.appendChild(Check(L('c.flash'), () => s.PosFlash, v => s.PosFlash = v));
        a.appendChild(Row(L('c.decimals'), Segment(DECS, cl(s.Decimals, 1, 3) - 1, i => s.Decimals = i + 1)));
        a.appendChild(Check(L('c.smooth'), () => s.SmoothTimes, v => s.SmoothTimes = v));
        a.appendChild(Row(L('c.refresh'), Segment(RN(), ri(s.TimeRefresh), i => s.TimeRefresh = RS[i])));
        const h = group(L('c.header'));
        h.appendChild(Check(L('c.showheader'), () => s.ShowHeader, v => s.ShowHeader = v));
        h.appendChild(Order([['Session', 'h.session', 'HdrSession'], ['Time', 'h.time', 'HdrTime'], ['LapsLeft', 'h.lapsleft', 'HdrLapsLeft'], ['TimeOfDay', 'h.tod', 'HdrTimeOfDay'], ['Temp', 'h.temp', 'HdrTemp'],
          ['Humidity', 'h.humidity', 'HdrHumidity'], ['BrakeBias', 'h.bb', 'HdrBrakeBias'], ['Sof', 'h.sof', 'HdrSof'], ['Drivers', 'h.drivers', 'HdrDrivers'], ['Rubber', 'h.rubber', 'HdrRubber'], ['Track', 'h.track', 'HdrTrack']], 'HdrOrder', s));
      },
      relative() {
        const s = S.relative; Common(s);
        const r = group(L('c.rows'));
        r.appendChild(Row(L('r.ahead'), Number_(() => s.Ahead, v => s.Ahead = v, 0, 15, 1)));
        r.appendChild(Row(L('r.behind'), Number_(() => s.Behind, v => s.Behind = v, 0, 15, 1)));
        r.appendChild(Check(L('r.pitcars'), () => s.ShowPitCars, v => s.ShowPitCars = v));
        r.appendChild(Row(L('c.nameformat'), Segment(NF(), s.NameFormat, i => s.NameFormat = i)));
        r.appendChild(Row(L('c.namewidth'), Number_(() => s.NameWidth, v => s.NameWidth = v, 60, 400, 10)));
        Rating(s);
        const c = group(L('c.columns'));
        c.appendChild(Order([['Pos', 'col.pos', 'ColPos'], ['Number', 'col.number', 'ColNumber'], ['Country', 'col.country', 'ColCountry'], ['Name', 'col.name'], ['Brand', 'col.brand', 'ColBrand'],
          ['License', 'col.license', 'ColLicense'], ['IRating', 'col.irating', 'ColIRating'], ['IrDelta', 'col.irdelta', 'ColIrDelta'], ['Stint', 'col.stint', 'ColStint'], ['Tyre', 'col.tyre', 'ColTyre'],
          ['Flags', 'col.flags', 'ColFlags'], ['Pace', 'col.pace', 'ColPace'], ['Delta', 'col.delta']], 'ColOrder', s));
        MyIr(c, s);
        c.appendChild(Check(L('ir.track'), () => s.IrTrack, v => s.IrTrack = v, L('ir.trackd')));
        if (s === S.relative) c.appendChild(Row(L('inc.row'), Segment([L('ir.off'), L('ir.top'), L('ir.bottom')], cl(s.Incidents, 0, 2), i => s.Incidents = i), L('inc.rowd')));
        const a = group(L('c.anim'));
        a.appendChild(Row(L('c.animdur'), Number_(() => s.AnimDuration, v => s.AnimDuration = v, 0, 2, .05)));
        a.appendChild(Row(L('c.decimals'), Segment(DECS, cl(s.Decimals, 1, 3) - 1, i => s.Decimals = i + 1)));
        a.appendChild(Check(L('c.smooth'), () => s.SmoothTimes, v => s.SmoothTimes = v));
        a.appendChild(Row(L('c.refresh'), Segment(RN(), ri(s.TimeRefresh), i => s.TimeRefresh = RS[i])));
        const h = group(L('c.header'));
        h.appendChild(Check(L('c.showheader'), () => s.ShowHeader, v => s.ShowHeader = v));
        h.appendChild(Order([['Time', 'h.time', 'HdrTimeRemain'], ['LapsLeft', 'h.lapsleft', 'HdrLapsLeft'], ['TimeOfDay', 'h.tod', 'HdrTimeOfDay'], ['Laps', 'h.laps', 'HdrLaps'], ['AirTemp', 'h.airtemp', 'HdrAirTemp'],
          ['TrackTemp', 'h.tracktemp', 'HdrTrackTemp'], ['Humidity', 'h.humidity', 'HdrHumidity'], ['BrakeBias', 'h.bb', 'HdrBrakeBias'], ['Rubber', 'h.rubber', 'HdrRubber']], 'HdrOrder', s));
        h.appendChild(Check(L('h.trackrow'), () => s.HdrTrack, v => s.HdrTrack = v, L('h.trackrowd')));
      },
      fuel() {
        const s = S.fuel; Common(s); const g = group(L('tab.fuel'));
        g.appendChild(Row(L('f.units'), Segment([L('f.litres'), L('f.gallons')], s.Gallons ? 1 : 0, i => s.Gallons = i === 1)));
        g.appendChild(Row(L('f.avglaps'), Number_(() => s.AvgLaps, v => s.AvgLaps = v, 1, 20, 1)));
        g.appendChild(Row(L('f.margin'), Number_(() => s.MarginLaps, v => s.MarginLaps = v, 0, 5, .5)));
        g.appendChild(Check(L('f.showlast'), () => s.ShowLastLap, v => s.ShowLastLap = v));
        g.appendChild(Check(L('f.showsave'), () => s.ShowSaveTarget, v => s.ShowSaveTarget = v));
      },
      spotter() {
        const s = S.spotter; Common(s); const radar = s.Style === 4, both = s.Style === 5, th = 'dark';
        const g = group(L('tab.spotter'));
        g.appendChild(Row(L(radar ? 'sp.radar' : 'sp.height'), Number_(() => s.BarHeight, v => s.BarHeight = v, 60, 800, 10)));
        if (!radar) {
          g.appendChild(Row(L('sp.width'), Number_(() => s.BarWidth, v => s.BarWidth = v, 3, 60, 1)));
          g.appendChild(Row(L('sp.spacing'), Number_(() => s.Spacing, v => s.Spacing = v, 20, 2000, 20)));
          g.appendChild(Row(L('sp.share'), Slider(() => s.CarShare || 1 / 3, v => s.CarShare = v, .2, .65, '0%', true), L('spd.share')));
        }
        if (both) g.appendChild(Row(L('sp.radar'), Number_(() => s.RadarHeight || 170, v => s.RadarHeight = v, 60, 800, 10)));
        if (radar || both) g.appendChild(Row(L('sp.range'), Number_(() => s.RangeM || 20, v => s.RangeM = v, 5, 60, 1)));
        g.appendChild(Row(L('sp.carlen'), Number_(() => s.CarLengthM, v => s.CarLengthM = v, 3, 6, .1)));
        g.appendChild(Check(L('sp.guides'), () => s.ShowGuides, v => s.ShowGuides = v));
        g.appendChild(note(L('sp.quali')));
        if (both) g.appendChild(note(L('sp.both')));
        if (radar || both) g.appendChild(note(L('sp.radard')));
      },
      inputs() {
        const s = S.inputs; Common(s); const g = group(L('tab.inputs'));
        g.appendChild(Check(L('i.replay'), () => s.ShowInReplay, v => s.ShowInReplay = v, L('i.replayd')));
        g.appendChild(Check(L('i.fps'), () => s.ShowFps, v => s.ShowFps = v));
        const pd = group(L('section.pedals')), wp = E('div', 'sa-wrap sa-boxes');
        [['i.trace', 'ShowTrace'], ['i.bars', 'ShowBars'], ['i.clutch', 'ShowClutch']].forEach(([k, p]) => wp.appendChild(Box(L(k), () => s[p], v => s[p] = v)));
        pd.appendChild(wp);
        pd.appendChild(Row(L('i.labels'), Segment([L('i.top'), L('i.bottom')], s.BarLabelsTop ? 0 : 1, i => s.BarLabelsTop = i === 0)));
        pd.appendChild(Row(L('i.smooth'), Segment([L('i.sm.0'), L('i.sm.1'), L('i.sm.2'), L('i.sm.3')], cl(s.Smoothing || 0, 0, 3), i => s.Smoothing = i)));
        pd.appendChild(note(L('i.smoothd')));
        pd.appendChild(Row(L('i.seconds'), Number_(() => s.TraceSeconds, v => s.TraceSeconds = v, 2, 30, 1)));
        pd.appendChild(Row(L('i.tracewidth'), Number_(() => s.TraceWidth, v => s.TraceWidth = v, 60, 1200, 20)));
        pd.appendChild(Row(L('i.height'), Number_(() => s.Height, v => s.Height = v, 40, 400, 5)));
        const ab = group('ABS / TC'), sty = [L('i.st.line'), L('i.st.marks'), L('i.st.both')];
        ab.appendChild(Row(L('i.absstyle'), Segment(sty, cl(s.AbsStyle, 0, 2), i => s.AbsStyle = i)));
        ab.appendChild(Check(L('i.showtc'), () => s.ShowTc, v => s.ShowTc = v));
        ab.appendChild(Row(L('i.tcstyle'), Segment(sty, cl(s.TcStyle, 0, 2), i => s.TcStyle = i)));
        const wh = group(L('section.wheel')), ww = E('div', 'sa-wrap sa-boxes');
        ww.appendChild(Box(L('i.steering'), () => s.ShowSteering, v => s.ShowSteering = v)); wh.appendChild(ww);
        wh.appendChild(Check(L('i.steerline'), () => s.ShowSteerLine, v => s.ShowSteerLine = v, L('i.steerlined')));
        wh.appendChild(Row(L('i.wheel'), Segment([L('i.wh.round'), L('i.wh.gt')], cl(s.WheelStyle, 0, 1), i => s.WheelStyle = i)));
        const rd = group(L('section.readings')), rw = E('div', 'sa-wrap sa-boxes');
        [['i.gear', 'ShowGearSpeed'], ['i.kmh', 'Kmh']].forEach(([k, p]) => rw.appendChild(Box(L(k), () => s[p], v => s[p] = v))); rd.appendChild(rw);
        rd.appendChild(Check(L('i.bb'), () => s.ShowBrakeBias, v => s.ShowBrakeBias = v, L('i.bbd')));
        rd.appendChild(Check(L('i.water'), () => s.ShowWater, v => s.ShowWater = v, L('i.waterd')));
        rd.appendChild(Check(L('i.oil'), () => s.ShowOil, v => s.ShowOil = v, L('i.oild')));
        rd.appendChild(Check(L('i.wet'), () => s.ShowWetness, v => s.ShowWetness = v, L('i.wetd')));
        rd.appendChild(Check(L('i.gaps'), () => s.ShowGaps, v => s.ShowGaps = v, L('i.gapsd')));
        rd.appendChild(Row(L('i.gapunit'), Segment([L('i.gu.sec'), L('i.gu.m')], cl(s.GapUnit, 0, 1), i => s.GapUnit = i)));
        const tg = group(L('i.tachgroup'));
        tg.appendChild(tachPrev());
        tg.appendChild(Check(L('i.tach'), () => s.ShowTach, v => s.ShowTach = v, L('i.tachd')));
        tg.appendChild(Row(L('chat.look'), Segment([L('i.ts.squares'), L('i.ts.strip'), L('i.ts.dots')], cl(s.TachStyle, 0, 2), i => s.TachStyle = i)));
        tg.appendChild(Row(L('i.tachsize'), Slider(() => s.TachSize, v => s.TachSize = v, 0.4, 2.5, '0%', true), L('i.tachsized')));
        tg.appendChild(Check(L('i.tachcustom'), () => s.TachCustom, v => s.TachCustom = v, L('i.tachcustomd')));
        [['low', 'TachLowColor'], ['green', 'TachGreenColor'], ['amber', 'TachAmberColor'], ['red', 'TachRedColor'], ['blink', 'TachBlinkColor'], ['off', 'TachOffColor']]
          .forEach(([k, p]) => tg.appendChild(Row(L('i.tl.' + k), ColorCtl(() => s[p], v => s[p] = v))));
        const sg = group(L('i.shift'));
        sg.appendChild(Check(L('i.shiftglow'), () => s.ShiftGlow, v => s.ShiftGlow = v));
      },
      radio() {
        const s = S.radio, R_ = window.SSW && SSW.radioState;
        const mine = group(L('rd.mine'));
        if (R_) R_.st.forEach(([n], i) => mine.appendChild(Row((i + 1) + '.  ' + n, E('span', 'sa-d', i === R_.idx ? '♪' : ''))));
        mine.appendChild(note(ru() ? 'В программе станции ищутся по названию в каталоге Radio Browser, можно вставить и прямую ссылку на поток. На сайте играют выдуманные станции и без звука.' : 'In the app, stations are found by name in the Radio Browser directory, or you paste a direct stream link. On the site the stations are made up and silent.'));
        const g = group(L('w.radio'));
        if (R_) g.appendChild(Row(L('rd.volume'), Slider(() => R_.vol, v => { R_.vol = v; }, 0, 1, '0%', true)));
        g.appendChild(Check(L('rd.mouse'), () => s.Mouse, v => s.Mouse = v, L('rd.moused')));
        g.appendChild(Check(L('rd.auto'), () => s.AutoPlay, v => s.AutoPlay = v));
        g.appendChild(Check(L('rd.always'), () => s.ShowAlways, v => s.ShowAlways = v, L('rd.alwaysd')));
        g.appendChild(Check(L('rd.bars'), () => s.Bars, v => s.Bars = v));
        Common(s);
      },
      pit() {
        const s = S.pit; Common(s); const g = group(L('tab.pit'));
        g.appendChild(Check(L('p.anywhere'), () => s.LimiterAnywhere, v => s.LimiterAnywhere = v));
        g.appendChild(Check(L('i.kmh'), () => s.Kmh, v => s.Kmh = v));
        g.appendChild(note(L('p.help')));
      },
      wind() {
        const s = S.wind; Common(s); const g = group(L('tab.wind'));
        g.appendChild(Row(L('wd.unit'), Segment([L('wd.kmh'), L('wd.ms'), 'mph'], cl(s.Unit, 0, 2), i => s.Unit = i)));
        g.appendChild(Check(L('wd.flow'), () => s.Flow, v => s.Flow = v));
        g.appendChild(Check(L('wd.label'), () => s.ShowLabel, v => s.ShowLabel = v));
        g.appendChild(note(L('wd.help')));
      },
      chat() {
        const s = S.chat, ch = group(L('chat.channels'));
        ch.appendChild(note(L('chat.help')));
        [['Twitch', 'Twitch'], ['YouTube', 'YouTube'], ['VK Video Live', 'Vk']].forEach(([n, p]) => { const i = E('input', 'sa-in'); i.value = s[p]; i.placeholder = ru() ? 'канал' : 'channel'; i.onchange = () => s[p] = i.value; ch.appendChild(Row(n, i)); });
        ch.appendChild(Check(L('chat.always'), () => s.ShowAlways, v => s.ShowAlways = v, L('chat.alwaysd')));
        Common(s);
        const g = group(L('chat.look'));
        g.appendChild(Row(L('chat.width'), Number_(() => s.Width, v => s.Width = v, 160, 1600, 10)));
        g.appendChild(Row(L('chat.height'), Number_(() => s.Height, v => s.Height = v, 80, 1600, 10)));
        g.appendChild(Row(L('chat.style'), Segment([L('chat.style.0'), L('chat.style.1')], cl(s.Style, 0, 1), i => s.Style = i)));
        g.appendChild(Row(L('chat.icons'), Segment([L('chat.icons.0'), L('chat.icons.1'), L('chat.icons.2')], cl(s.Icons, 0, 2), i => s.Icons = i)));
        g.appendChild(Row(L('chat.nicks'), Segment([L('chat.nicks.0'), L('chat.nicks.1'), L('chat.nicks.2')], cl(s.NickColors, 0, 2), i => s.NickColors = i)));
        g.appendChild(Row(L('chat.hide'), Number_(() => s.HideAfter, v => s.HideAfter = v, 0, 600, 5)));
        g.appendChild(Check(L('chat.emotes'), () => s.ShowEmotes, v => s.ShowEmotes = v));
        g.appendChild(Check(L('chat.header'), () => s.ShowHeader, v => s.ShowHeader = v));
        g.appendChild(Btn(L('chat.clearall')));
      },
      p2p() {
        const s = S.p2p; Common(s); const g = group(L('w.p2p'));
        g.appendChild(Check(L('p2p.autohide'), () => s.AutoHide, v => s.AutoHide = v, L('p2p.autohided')));
        g.appendChild(Check(L('p2p.others'), () => s.ShowOthers, v => s.ShowOthers = v, L('p2p.othersd')));
        g.appendChild(Row(L('r.ahead'), Number_(() => s.OthersAhead, v => s.OthersAhead = v, 0, 6, 1)));
        g.appendChild(Row(L('r.behind'), Number_(() => s.OthersBehind, v => s.OthersBehind = v, 0, 6, 1)));
        g.appendChild(note(L('p2p.help')));
        const cars = group(L('p2p.cars'));
        [['Dallara IR18', 'Push to Pass  ·  200 s'], ['Super Formula SF23', 'Overtake System  ·  200 s  ·  ' + L('p2p.cd').replace('{0}', 100)], ['Dallara IL-15', 'Push to Pass']]
          .forEach(([n, t]) => cars.appendChild(Row(n, E('div', 'sa-val', t))));
      },
      stopped() {
        const s = S.stopped; Common(s); const g = group(L('w.stopped'));
        g.appendChild(Row(L('sc.slow'), Number_(() => s.SlowKph, v => s.SlowKph = v, 5, 80, 5), L('sc.slowd')));
        g.appendChild(Row(L('sc.rel'), Number_(() => s.RelPct, v => s.RelPct = v, 0, 90, 5), L('sc.reld')));
        g.appendChild(Row(L('sc.ahead'), Number_(() => s.LookAheadM, v => s.LookAheadM = v, 100, 3000, 50), L('sc.aheadd')));
        g.appendChild(Row(L('sc.minown'), Number_(() => s.MinOwnKph, v => s.MinOwnKph = v, 0, 150, 5), L('sc.minownd')));
        g.appendChild(Check(L('sc.incoff'), () => s.IncludeOffTrack, v => s.IncludeOffTrack = v, L('sc.incoffd')));
        g.appendChild(Check(L('sc.name'), () => s.ShowName, v => s.ShowName = v));
        g.appendChild(note(L('sc.help')));
      },
      pace() {
        const s = S.pace; Common(s); const g = group(L('w.pace')), laps = [3, 5, 10];
        g.appendChild(Row(L('pc.laps'), Segment(['3', '5', '10'], Math.max(0, laps.indexOf(s.Laps)), i => s.Laps = laps[i]), L('pc.lapsd')));
        g.appendChild(Check(L('pc.sameclass'), () => s.SameClass, v => s.SameClass = v, L('pc.sameclassd')));
        g.appendChild(Row(L('pc.rows'), Number_(() => s.Rows, v => s.Rows = v, 2, 12, 1)));
        g.appendChild(Row(L('c.decimals'), Segment(DECS, cl(s.Decimals, 1, 3) - 1, i => s.Decimals = i + 1)));
        g.appendChild(note(L('pc.help')));
      },
    };

    /* ---------- the 2.10 shell (UI/SettingsShell.cs, TitleStrip.cs, ScreenView.cs) ---------- */
    function svg(d, cls) { const s = glyph(d); if (cls) s.classList.add(cls); return s; }
    const MENU = TABS;
    const tabOf = p => WPAGES.includes(p) ? 'widgets' : p === 'meme' || p === 'look' ? 'behaviour' : p;
    function buildHead() {
      head.innerHTML = '';
      const logo = E('div', 'w3-logo');
      logo.innerHTML = '<svg viewBox="0 0 24 22"><path d="M7,1 H24 L22,6 H5 Z" class="m2"/><path d="M4.5,8.5 H21.5 L19.5,13.5 H2.5 Z" class="m1"/><path d="M2,16 H16.5 L14.5,21 H0 Z" class="m2"/></svg>';
      logo.append(E('span', null, 'SlipStream'), E('i', 'w3-dot'));
      logo.lastChild.title = L('g.demoon');
      const wb = E('div', 'w3-win');
      /* 3.0.1: the streak lives in the flame at the top, a click opens its page */
      const fl = E('button', 'w3-flame'); fl.type = 'button'; fl.title = L('tab.streak'); fl.append(svg(FLAME), E('b', null, '9')); fl.onclick = () => go('streak'); wb.appendChild(fl);
      const sn = E('button', 'w3-ib' + (S.Snow ? '' : ' dim')); sn.type = 'button'; sn.title = ru() ? 'Снег' : 'Snow';
      sn.appendChild(svg(SNOW)); sn.onclick = () => { S.Snow = !S.Snow; sn.classList.toggle('dim', !S.Snow); flakes.style.display = S.Snow ? '' : 'none'; }; wb.appendChild(sn);
      [['M3,8 H13', 'min'], ['M3,3 H13 V13 H3 Z', 'max'], ['M3,3 L13,13 M13,3 L3,13', 'close']].forEach(([d, h]) => { const b = E('button', 'w3-ib'); b.type = 'button'; b.appendChild(svg(d)); b.onclick = () => hooks[h] && hooks[h](); wb.appendChild(b); });
      head.append(logo, wb);
    }
    /* TitleStrip: the chosen word is the title, the others follow it in small letters */
    /* ---------- motion (Motion.cs): only transform and opacity, springs, the chosen word flies into the title ---------- */
    const SPRING = 'cubic-bezier(.22,1.18,.36,1)', EASE = 'cubic-bezier(.2,.8,.2,1)';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const kNow = () => { const r = root.getBoundingClientRect(); return r.width / (root.offsetWidth || 1) || 1; };
    /* where the words of the title and of the widget list stand now */
    function grab() { const m = new Map(), k = kNow(); root.querySelectorAll('.w3-t, .w3-wr > span').forEach(e => { const r = e.getBoundingClientRect(); if (r.width) m.set(e.textContent, { r, fs: parseFloat(getComputedStyle(e).fontSize), k }); }); return m; }
    function play(el, from, to, ms, ease, origin) {
      if (reduce || !el.animate) return;
      el.animate([from, to || { transform: 'none', opacity: 1 }], { duration: ms, easing: ease || SPRING, fill: 'backwards' }).onfinish = null;
      if (origin) el.style.transformOrigin = origin;
    }
    /* each word that was on the screen before moves from where it stood, the others come in quietly */
    function flyMenu(was) {
      if (!was) return;
      const k = kNow();
      menu.querySelectorAll('.w3-t').forEach((e, i) => {
        const o = was.get(e.textContent), r = e.getBoundingClientRect();
        if (o && r.width) {
          const sc = o.fs / parseFloat(getComputedStyle(e).fontSize);
          play(e, { transform: `translate(${(o.r.left - r.left) / k}px, ${(o.r.bottom - r.bottom) / k}px) scale(${sc})`, opacity: 1 }, null, 520, SPRING, '0 100%');
          e.style.transformOrigin = '0 100%';
        } else play(e, { transform: 'translateY(14px)', opacity: 0 }, null, 380 + i * 18, EASE);
      });
      const bk = menu.querySelector('.w3-back'); if (bk) play(bk, { transform: 'translateX(-16px)', opacity: 0 }, null, 360, EASE);
    }
    function buildMenu() {
      menu.innerHTML = '';
      const strip = E('div', 'w3-strip');
      if (WPAGES.includes(cur)) {
        const bk = E('button', 'w3-back'); bk.type = 'button'; bk.appendChild(svg('M10,3 L5,8 L10,13')); bk.title = L('tab.widgets'); bk.onclick = () => go('widgets');
        strip.appendChild(bk);
        WPAGES.forEach(k => { const b = E('button', 'w3-t' + (k === cur ? ' on' : '') + (S[k].Enabled ? '' : ' off'), L('w.' + k)); b.type = 'button'; b.onclick = () => go(k); strip.appendChild(b); });
      } else {
        const on = tabOf(cur);
        MENU.concat(on === 'streak' ? ['streak'] : []).forEach(t => { const b = E('button', 'w3-t' + (t === on ? ' on' : ''), L('tab.' + t)); b.type = 'button'; b.onclick = () => go(t); strip.appendChild(b); });
      }
      menu.appendChild(strip);
      requestAnimationFrame(() => { const o = strip.querySelector('.on'); if (o && o.offsetLeft + o.offsetWidth > strip.clientWidth) strip.scrollLeft = o.offsetLeft - 60; });
    }
    let noteT; const toast = E('div', 'sa-toast'); root.appendChild(toast);
    function say(t) { toast.textContent = t; toast.classList.add('show'); clearTimeout(noteT); noteT = setTimeout(() => toast.classList.remove('show'), 2400); }
    function widgetChanged(k) { if (list && list.refresh) list.refresh(); const key = k || cur; if (WPAGES.includes(key)) hooks.widget && hooks.widget(key, S[key].Enabled); }
    function tile(pc, name, apply, current) {
      if (current === undefined) current = ['Accent', 'RowBg', 'PlayerBg', 'Text'].every(k => pc[k] === S.Colors[k]);
      const t = E('button', 'sa-tile' + (current ? ' on' : '')); t.type = 'button';
      const c = k => '#' + String(pc[k]).slice(-6);
      t.style.background = c('RowBg'); t.style.borderColor = current ? c('Accent') : c('HeaderBg'); t.style.color = c('Text');
      const a = E('i'), b = E('i'); a.style.background = c('Accent'); b.style.background = c('PlayerBg');
      t.append(a, b, E('span', null, name)); t.onclick = apply; return t;
    }
    function newScroll(right) {
      scroll = E('div', 'w3-scroll'); page = E('div', 'w3-page'); scroll.appendChild(page); right.appendChild(scroll);
      return scroll;
    }
    function fillPage() {
      if (!page) return;
      page.innerHTML = '';
      if (WPAGES.includes(cur)) master();
      (P[cur] || (() => {}))();
      if (WPAGES.includes(cur) && cur !== 'meme') PlaceCard(S[cur]);
      if (cur === 'standings' || cur === 'relative') { const g = group(L('lb.own')); g.appendChild(note(ru() ? 'В программе здесь рисуется свой лидерборд, как ливрея в iRacing: фон, строки, рамки. В демо на сайте этого нет.' : 'In the app you draw your own leaderboard here, like an iRacing livery: background, rows, frames. The demo on the site does not have it.')); }
      tabify();
    }
    /* SettingsWidgets.Master: the widget's switch in big letters above its parts */
    function master() {
      const w = S[cur], r = E('div', 'w3-master'); r.appendChild(E('span', null, L('c.enabled')));
      const t = sw(() => w.Enabled, v => { w.Enabled = v; widgetChanged(cur); buildMenu(); drawScreen(); }); r.appendChild(t);
      r.onclick = e => { if (e.target === r || e.target.tagName === 'SPAN') t.click(); };
      page.appendChild(r);
    }
    /* SettingsWidgets.WidgetSections: one.main, one.place, then the widget's own parts */
    const MAIN = 'one.main', PL = ['one.place', ['one.place']], COL = ['tab.colors', ['tab.colors']];
    const TBL = [[MAIN, [null, 'ts.title']], PL, ['c.rows', ['c.rows']], ['c.columns', ['c.columns']], ['c.header', ['c.header']], ['section.rating', ['lk.rating']], ['c.anim', ['c.anim']], ['lb.own', ['lb.own']], COL];
    const ONE = (...more) => [[MAIN, [null, ...more]], PL, COL];
    const WTABS = {
      standings: TBL, relative: TBL,
      fuel: ONE('tab.fuel'), spotter: ONE('tab.spotter'), pit: ONE('tab.pit'), wind: ONE('tab.wind'), pace: ONE('w.pace'),
      inputs: [[MAIN, [null, 'tab.inputs']], PL, ['section.pedals', ['section.pedals', 'ABS / TC']], ['section.wheel', ['section.wheel']], ['i.tachgroup', ['i.tachgroup', 'i.shift']], ['section.readings', ['section.readings']], COL],
      p2p: [[MAIN, [null]], PL, ['section.p2p', ['w.p2p', 'p2p.cars']], COL],
      stopped: [[MAIN, [null]], PL, ['section.alerts', ['w.stopped']], COL],
      chat: [[MAIN, [null]], PL, ['chat.channels', ['chat.channels']], ['chat.look', ['chat.look']], COL],
      radio: [[MAIN, [null]], PL, ['rd.stations', ['rd.mine']], ['section.player', ['w.radio']], COL],
      behaviour: [['one.main', ['one.main']], ['tab.look', ['tab.look']], ['hk.title', ['hk.title']], ['more', ['more']]],
    };
    const tabSel = {}; let cmTab = 0, cmPick = 'now';
    /* 3.0.1: widgets that are off wait behind one "Ещё N" line, when some are on and at least two are off (SettingsWidgets.FoldFrom) */
    const unfolded = new Set();
    const offOnes = () => WPAGES.filter(k => !S[k].Enabled);
    const folds = () => { const n = offOnes().length; return n >= 2 && n < WPAGES.length; };
    function moreLine(where, cls, redraw) {
      const open = unfolded.has(where), b = E('button', cls); b.type = 'button';
      b.append(E('span', null, open ? L('wl.less') : L('wl.more').replace('{0}', offOnes().length)), svg(open ? 'M3,10.5 L8,5.5 L13,10.5' : 'M3,5.5 L8,10.5 L13,5.5', 'chev'));
      b.onclick = () => { if (open) unfolded.delete(where); else unfolded.add(where); redraw(); };
      return b;
    }
    function tabify() {
      const spec = WTABS[cur]; if (!spec) return;
      const cards = [...page.children].filter(c => c.classList.contains('sa-card'));
      const of = c => { const t = c.dataset.t; const i = spec.findIndex(([, ks]) => ks.some(k => k === null ? t === '' : L(k) === t || k === t)); return i < 0 ? 0 : i; };
      const used = spec.map((_, i) => cards.some(c => of(c) === i)), idx = spec.map((_, i) => i).filter(i => used[i]);
      let sel = tabSel[cur] || 0; if (!idx.includes(sel)) sel = idx[0];
      /* the title of the first card is said already by the chosen part */
      cards.forEach(c => { c.style.display = of(c) === sel ? '' : 'none'; const h = c.querySelector(':scope > .sa-gh'); if (h) h.style.display = c.dataset.t === L(spec[sel][0]) || (sel === 1 && c.dataset.t === L('one.place')) ? 'none' : ''; });
      const t = E('div', 'w3-seg');
      idx.forEach(i => { const b = E('button', i === sel ? 'on' : '', L(spec[i][0])); b.type = 'button'; b.onclick = () => { window.SSW && SSW.hold(420); tabSel[cur] = i; const was = near; fillPage(); if ((i === 1) !== (sel === 1) && !was) buildLeft(); }; t.appendChild(b); });
      page.insertBefore(t, cards[0]);
      atPlace = sel === 1;
      const pill = E('i', 'w3-pill'); t.appendChild(pill);
      requestAnimationFrame(() => {
        const on = t.querySelector('button.on'); if (!on) return;
        const g = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight }, o = segWas[cur];
        Object.assign(pill.style, { width: g.w + 'px', height: g.h + 'px', transform: `translate(${g.x}px, ${g.y}px)` });
        if (o && (o.x !== g.x || o.y !== g.y)) play(pill, { transform: `translate(${o.x}px, ${o.y}px)`, width: o.w + 'px' }, { transform: `translate(${g.x}px, ${g.y}px)`, width: g.w + 'px' }, 420, SPRING);
        else if (o) {} 
        segWas[cur] = g;
        if (o && o.sel !== sel) cards.forEach(c => { if (c.style.display !== 'none') play(c, { transform: 'translateY(8px)', opacity: 0 }, null, 320, EASE); });
        segWas[cur].sel = sel;
      });
    }
    let atPlace = false; const segWas = {};

    /* ---------- ScreenView: the game picture with the widgets on it ---------- */
    let scrn = null;
    function makeScreen(mode, cls) {
      const scr = E('div', 'w3-screen ' + (cls || '')), layer = E('div', 'w3-layer');
      scr.appendChild(layer); scr._mode = mode; scr._layer = layer; scrn = scr;
      requestAnimationFrame(drawScreen);
      return scr;
    }
    function drawScreen() {
      const scr = scrn; if (!scr || !scr.isConnected) return;
      const layer = scr._layer, W_ = scr.clientWidth, H_ = scr.clientHeight; if (!W_) return;
      const k = W_ / 1920; layer._k = k; const had = layer._had; layer._had = new Set(); layer.innerHTML = '';
      const mode = scr._mode, one = mode === 'place';
      WPAGES.filter(key => S[key].Enabled || mode === 'obs' || (one && key === cur)).forEach(key => {
        const w = S[key], cv = E('canvas', 'w3-pw' + (one && key !== cur ? ' dim' : '')); cv.dataset.k = key;
        const fitIn = () => { w.X = Math.round(Math.max(0, Math.min(1920 - cv.offsetWidth / k, w.X))); w.Y = Math.round(Math.max(0, Math.min(1080 - cv.offsetHeight / k, w.Y))); };
        const pos = () => { cv.style.left = Math.max(0, Math.min(1920 - cv.offsetWidth / k, w.X)) * k + 'px'; cv.style.top = Math.max(0, Math.min(1080 - cv.offsetHeight / k, w.Y)) * k + 'px'; };
        cv._pos = pos; pos(); layer.appendChild(cv); layer._had.add(key);
        if (had && !had.has(key)) play(cv, { transform: 'scale(.86)', opacity: 0 }, null, 460, SPRING);
        if (window.SSW) SSW.scaled(cv, key, () => k * Math.max(0.4, Math.min(3, w.Scale)));
        if ((one && key !== cur) || mode === 'cm') return;
        cv.addEventListener('pointerdown', e => {
          e.preventDefault(); const x0 = e.clientX, y0 = e.clientY, X0 = w.X, Y0 = w.Y; let moved = false;
          if (mode === 'edit') select(layer, key, cv);
          let last = null, raf = 0;
          /* one move per frame, however often the mouse reports */
          const step = () => { raf = 0; const ev = last, dx = (ev.clientX - x0) / K / k, dy = (ev.clientY - y0) / K / k; w.X = Math.round(X0 + dx); w.Y = Math.round(Y0 + dy); fitIn(); pos(); hooks.moved && hooks.moved(key); if (mode !== 'list') select(layer, key, cv); xyNow(); };
          const mv = ev => { last = ev; if (!moved && Math.hypot((ev.clientX - x0) / K / k, (ev.clientY - y0) / K / k) < 3) return; if (!moved) { moved = true; cv.classList.add('drag'); } if (!raf) raf = requestAnimationFrame(step); };
          const up = () => { if (raf) { cancelAnimationFrame(raf); step(); } cv.classList.remove('drag'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (!moved && mode === 'list') go(key); };
          addEventListener('pointermove', mv); addEventListener('pointerup', up);
        });
        if (one) requestAnimationFrame(() => requestAnimationFrame(() => handles(layer, key, cv)));
      });
      if (mode === 'edit' && picked && S[picked] && S[picked].Enabled) { const cv = layer.querySelector('[data-k="' + picked + '"]'); if (cv) requestAnimationFrame(() => requestAnimationFrame(() => select(layer, picked, cv))); }
    }
    function xyNow() { const x = page.querySelector('.sa-card[data-t="' + L('one.place') + '"] .sa-val'); if (x && S[cur]) x.textContent = 'X ' + Math.round(S[cur].X) + '   Y ' + Math.round(S[cur].Y); }
    let picked = null;
    function select(layer, key, cv) {
      picked = key;
      layer.querySelectorAll('.w3-pw').forEach(c => c.classList.toggle('sel', c === cv));
      let pop = layer.querySelector('.w3-pop');
      if (!pop) { pop = E('div', 'w3-pop'); layer.appendChild(pop); }
      pop.innerHTML = '';
      pop.append(E('b', null, S[key].Scale.toFixed(2)), Btn(L('pf.setup'), () => go(key), true));
      const x = Btn('×', () => { S[key].Enabled = false; widgetChanged(key); picked = null; rebuildView(); }); x.title = L('pf.remove'); x.classList.add('x'); pop.appendChild(x);
      const pw = pop.offsetWidth, ph = pop.offsetHeight, LW = layer.clientWidth, LH = layer.clientHeight;
      const px = Math.max(6, Math.min(LW - pw - 6, cv.offsetLeft + cv.offsetWidth - pw));
      let y = cv.offsetTop + cv.offsetHeight + 10;
      if (y + ph > LH - 4) y = cv.offsetTop - 10 - ph;
      if (y < 4) y = LH - ph - 10;
      pop.style.left = Math.round(px) + 'px'; pop.style.top = Math.round(y) + 'px';
      handles(layer, key, cv);
    }
    /* drag a corner of the chosen widget to scale it, the opposite corner stays */
    function handles(layer, key, cv) {
      let hs = [...layer.querySelectorAll('.w3-hd')];
      if (hs.length !== 4 || hs[0]._cv !== cv) {
        hs.forEach(h => h.remove()); hs = [];
        for (let i = 0; i < 4; i++) {
          const h = E('div', 'w3-hd c' + i); h._cv = cv; layer.appendChild(h); hs.push(h);
          h.addEventListener('pointerdown', e => {
            e.preventDefault(); e.stopPropagation();
            const w = S[key], k = layer._k, x0 = e.clientX, y0 = e.clientY, s0 = Math.max(0.4, Math.min(3, w.Scale));
            const wd = cv.offsetWidth / k, hd = cv.offsetHeight / k, X0 = w.X, Y0 = w.Y, left = i % 2 === 0, top = i < 2;
            const ax = left ? X0 + wd : X0, ay = top ? Y0 + hd : Y0, bw = wd / s0, bh = hd / s0;
            const mv = ev => {
              const cx = (left ? X0 : X0 + wd) + (ev.clientX - x0) / K / k, cy = (top ? Y0 : Y0 + hd) + (ev.clientY - y0) / K / k;
              const sc = Math.max(0.4, Math.min(3, Math.round(s0 * (Math.abs(cx - ax) / wd + Math.abs(cy - ay) / hd) / 2 * 100) / 100));
              w.Scale = sc; w.X = Math.round(left ? ax - bw * sc : ax); w.Y = Math.round(top ? ay - bh * sc : ay);
              cv._pos(); hooks.moved && hooks.moved(key);
              requestAnimationFrame(() => requestAnimationFrame(() => layer.querySelector('.w3-pop') ? select(layer, key, cv) : handles(layer, key, cv)));
            };
            const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); changed(); xyNow(); };
            addEventListener('pointermove', mv); addEventListener('pointerup', up);
          });
        }
      }
      const L0 = cv.offsetLeft, T0 = cv.offsetTop, W0 = cv.offsetWidth, H0 = cv.offsetHeight;
      hs.forEach((h, i) => { h.style.left = (i % 2 ? L0 + W0 : L0) + 'px'; h.style.top = (i < 2 ? T0 : T0 + H0) + 'px'; });
    }

    /* ---------- the pages ---------- */
    function acts() {
      const r = E('div', 'w3-acts');
      const demoOn = S.DemoWhenDisconnected !== false;
      r.append(Btn(L(demoOn ? 'act.demooff' : 'act.demo'), () => { S.DemoWhenDisconnected = !demoOn; hooks.demo && hooks.demo(!demoOn); rebuildView(); }, demoOn),
        Btn(L(S.Locked ? 'act.move' : 'win.moved'), () => { S.Locked = !S.Locked; hooks.lock && hooks.lock(!S.Locked); rebuildView(); }, !S.Locked),
        Btn(L(hidden ? 'act.show' : 'act.hide'), () => { hidden = !hidden; hooks.hide && hooks.hide(hidden); rebuildView(); }, hidden));
      return r;
    }
    function buildList() {
      const left = E('div', 'w3-left'); body.appendChild(left);
      left.appendChild(makeScreen('list'));
      const u = E('div', 'w3-under'); u.append(E('span', null, L('hint.list')), E('span')); /* 3.0.1 shows no count under the picture */
      left.append(u, acts());
      const l = E('div', 'w3-wl'); body.appendChild(l);
      const fold = folds(), shown = fold ? WPAGES.filter(k => S[k].Enabled).concat(unfolded.has('list') ? offOnes() : []) : WPAGES;
      const again = () => { const sc = body.querySelector('.w3-wl').scrollTop; rebuildView(); const x = body.querySelector('.w3-wl'); if (x) x.scrollTop = sc; };
      shown.forEach(k => {
        const r = E('div', 'w3-wr' + (S[k].Enabled ? '' : ' off')); r.appendChild(E('span', null, L('w.' + k)));
        r.appendChild(svg('M6,3 L11,8 L6,13', 'chev'));
        const t = sw(() => S[k].Enabled, v => { S[k].Enabled = v; r.classList.toggle('off', !v); widgetChanged(k); drawScreen();  });
        r.appendChild(t); r.onclick = e => { if (!t.contains(e.target)) go(k); };
        l.appendChild(r);
      });
      if (fold) l.insertBefore(moreLine('list', 'w3-wr w3-more', again), unfolded.has('list') ? l.children[WPAGES.filter(k => S[k].Enabled).length] : null);
    }
    /* the left side of a widget page: its picture, or the scrn while «Место и размер» is open or zoomed out */
    function buildLeft() {
      const left = body.querySelector('.w3-left'); if (!left) return;
      left.innerHTML = ''; live = null; scrn = null;
      const out = near || atPlace;
      if (out) left.appendChild(makeScreen('place'));
      else {
        const box = E('div', 'w3-screen w3-prev'), cv = E('canvas'); box.appendChild(cv); left.appendChild(box);
        requestAnimationFrame(() => { if (window.SSW && SSW.has(cur)) live = SSW.card(cv, cur, box.clientHeight - 40, 2, cur === 'spotter' ? { ShowGuides: true } : null); });
      }
      const u = E('div', 'w3-under');
      u.appendChild(E('span', null, L(out ? 'hint.place' : 'hint.one')));
      const b = Btn('', () => { near = !near; if (!near && atPlace) { tabSel[cur] = 0; fillPage(); } buildLeft(); });
      b.append(svg(out ? 'M7,2.5 A4.5,4.5 0 1 0 7,11.5 A4.5,4.5 0 1 0 7,2.5 Z M10.3,10.3 L14,14 M5,7 H9 M7,5 V9' : 'M8,1.5 V14.5 M1.5,8 H14.5 M8,1.5 L6,3.5 M8,1.5 L10,3.5 M8,14.5 L6,12.5 M8,14.5 L10,12.5 M1.5,8 L3.5,6 M1.5,8 L3.5,10 M14.5,8 L12.5,6 M14.5,8 L12.5,10'), E('span', null, L(out ? 'one.near' : 'one.far')));
      b.classList.add('w3-ico'); u.appendChild(b); left.appendChild(u);
      const st = styles(); if (st) left.appendChild(st);
    }
    /* the widget grows out of its place on the screen into the big picture (ScreenView zoom) */
    function zoomFrom(r0) {
      const box = body.querySelector('.w3-prev'); if (!box || reduce) return;
      let n = 0;
      const wait = () => {
        const cv = box.querySelector('canvas'), r = cv && cv.getBoundingClientRect();
        if (!r || r.width < 4) { if (++n < 20) requestAnimationFrame(wait); return; }
        const k = kNow(), sx = r0.width / r.width, sy = r0.height / r.height;
        play(cv, { transform: `translate(${(r0.left - r.left) / k}px, ${(r0.top - r.top) / k}px) scale(${sx}, ${sy})`, opacity: .9 }, null, 620, SPRING, '0 0');
        cv.style.transformOrigin = '0 0';
        play(box, { opacity: .55 }, { opacity: 1 }, 380, EASE);
      };
      requestAnimationFrame(wait);
    }
    /* the looks of a widget, chosen from pictures under it */
    /* the app's own style pictures, cut from its window: dark or light window, Russian or English names */
    function stylePic(w, i) { return B + 'assets/styles/' + w + '-' + i + '-' + (S.AppPalette === 6 ? 'light' : 'dark') + (S.Language === 'ru' ? '' : '-en') + '.webp' + V; }
    function styles() {
      const s = S[cur]; let items = null, sel = 0, set = null;
      if (cur === 'standings' || cur === 'relative') { items = [0, 1, 2, 3, 5, 6].map(i => [i, L('ts.' + i), stylePic(cur, i)]); sel = [0, 1, 2, 3, 5, 6].indexOf(s.Style) < 0 ? 0 : s.Style; set = v => s.Style = v; }
      if (cur === 'spotter') { items = [3, 4, 5].map(v => [v, L('sp.style.' + v), B + 'assets/styles/spotter-' + v + '-' + (S.AppPalette === 6 ? 'light' : 'dark') + '.webp' + V]); sel = s.Style === 4 || s.Style === 5 ? s.Style : 3;
        set = v => { if (v === 5 && s.Style !== 5 && !s.RadarPlaced) { s.RadarHeight = s.BarHeight; s.RadarPlaced = true; } s.Style = v; fillPage(); }; }
      if (!items) return null;
      const w = E('div', 'w3-looks' + (cur === 'spotter' ? ' wide' : ''));
      items.forEach(([v, name, src]) => {
        const b = E('button', 'w3-look' + (v === sel ? ' on' : '')); b.type = 'button';
        const f = E('div', 'pf'), im = E('img'); im.src = src; im.alt = ''; f.appendChild(im);
        b.append(f, E('span', null, name));
        b.onclick = () => { [...w.children].forEach(x => x.classList.toggle('on', x === b)); set(v); changed(); if (!near && !atPlace) buildLeft(); };
        w.appendChild(b);
      });
      return w;
    }
    function buildOne() {
      lastW = cur;
      const left = E('div', 'w3-left'); body.appendChild(left);
      const right = E('div', 'w3-right'); body.appendChild(right);
      newScroll(right); fillPage(); buildLeft();
    }
    function buildProfiles() {
      const left = E('div', 'w3-left wide'); body.appendChild(left);
      left.appendChild(makeScreen('edit', 'big'));
      const u = E('div', 'w3-under'); u.appendChild(E('span', null, L('pf.hint'))); left.appendChild(u);
      const chips = E('div', 'w3-chips');
      const pfold = folds(), pshown = pfold ? WPAGES.filter(k => S[k].Enabled).concat(unfolded.has('prof') ? offOnes() : []) : WPAGES;
      pshown.forEach(k => { const b = E('button', 'w3-chip' + (S[k].Enabled ? ' on' : '')); b.type = 'button'; b.append(E('i'), E('span', null, L('w.' + k))); b.onclick = () => { S[k].Enabled = !S[k].Enabled; b.classList.toggle('on', S[k].Enabled); widgetChanged(k); drawScreen(); }; chips.appendChild(b); });
      if (pfold) chips.appendChild(moreLine('prof', 'w3-chip w3-more', rebuildView));
      left.appendChild(chips);
      const right = E('div', 'w3-pside'); body.appendChild(right);
      const sv = Btn(L('pf.save'), () => saveProfile(false), true); sv.classList.add('w3-save'); right.appendChild(sv);
      right.appendChild(E('div', 'w3-ptxt', profiles.length ? L('pf.s.free') : L('pf.s.none')));
      profiles.forEach(p => { const b = Btn(p.name, () => { Object.keys(p.data).forEach(k => { Object.assign(S[k], p.data[k]); hooks.moved && hooks.moved(k); widgetChanged(k); }); rebuildView(); }); b.classList.add('w3-prof'); right.appendChild(b); });
      const ie = E('div', 'w3-two');
      ie.append(Btn(L('pf.export'), () => say(ru() ? 'В программе все профили и настройки сохранятся в один файл' : 'In the app all profiles and settings go to one file')),
        Btn(L('pf.import'), () => say(ru() ? 'В программе здесь выбирается файл SlipStream' : 'In the app you pick a SlipStream file here')));
      right.appendChild(ie);
    }
    const profiles = [];
    function snapshot() { const o = {}; WPAGES.forEach(k => { const w = S[k]; o[k] = { Enabled: w.Enabled, X: w.X, Y: w.Y, Scale: w.Scale }; }); return o; }
    function saveProfile() { profiles.push({ name: L('pf.default') + ' ' + (profiles.length + 1), data: snapshot() }); say(L('pf.saved')); rebuildView(); }
    function buildPages() {
      const right = E('div', 'w3-full' + ''); body.appendChild(right);
      newScroll(right); fillPage();
    }

    function rebuildView() {
      body.innerHTML = ''; page = E('div'); scroll = null; scrn = null; live = null;
      const v = view(cur);
      if (v === 'l') buildList(); else if (v === 'w') buildOne(); else if (v === 'p') buildProfiles(); else buildPages();
    }
    function rebuild() { theme(root); buildHead(); buildMenu(); rebuildView(); }
    function go(p) {
      if (p === cur) return;
      back.push(cur); fwd.length = 0;
      if (WPAGES.includes(cur) && !WPAGES.includes(p)) near = false;
      window.SSW && SSW.hold(560);
      const deeper = WPAGES.includes(p) && !WPAGES.includes(back[back.length - 1]), up = !WPAGES.includes(p) && WPAGES.includes(back[back.length - 1]);
      const was = grab(), from = root.querySelector(`.w3-pw[data-k="${p}"]`), fromR = from && from.getBoundingClientRect();
      cur = p; if (WPAGES.includes(p)) lastW = p;
      buildMenu(); rebuildView();
      flyMenu(was);
      const dx = deeper ? 40 : up ? -40 : 0, kids = [...body.children];
      kids.forEach((c, i) => play(c, { transform: `translate(${dx}px, ${dx ? 0 : 10}px)`, opacity: 0 }, null, 420 + i * 40, EASE));
      if (deeper && fromR) zoomFrom(fromR);
    }
    function open(p) { go(p); }
    function retheme() { rebuild(); }
    function setLang(l) { loadLang(l).then(() => { S.Language = l; rebuild(); hooks.lang && hooks.lang(l); }); }
    /* mouse back / forward buttons, like in the app */
    root.addEventListener('mouseup', e => {
      if (e.button === 3 && back.length) { fwd.push(cur); go(back.pop()); }
      if (e.button === 4 && fwd.length) { back.push(cur); go(fwd.pop()); }
    });

    /* snow over the window, like the app's SnowLayer: a few slow flakes, never takes clicks */
    /* drawn by the compositor alone (CSS transform animations): no canvas to redraw, no frame taken from the window */
    const flakes = E('div', 'sa-flakes'); root.appendChild(flakes); flakes.style.display = S.Snow ? '' : 'none';
    for (let i = 0; i < 40; i++) {
      const b = E('b'), f = E('i'), r = 1.6 + Math.random() * 3.2, dur = 18 + Math.random() * 30;
      b.style.left = (Math.random() * 100).toFixed(2) + '%';
      b.style.animationDuration = dur.toFixed(1) + 's'; b.style.animationDelay = (-Math.random() * dur).toFixed(1) + 's';
      f.style.width = f.style.height = r.toFixed(1) + 'px'; f.style.animationDuration = (4 + Math.random() * 4).toFixed(1) + 's'; f.style.animationDelay = (-Math.random() * 8).toFixed(1) + 's';
      b.appendChild(f); flakes.appendChild(b);
    }

    fit(); rebuild();
    /* the pictures of the pages are fetched and decoded while nobody clicks, so the first visit of a page does not stall */
    (function warm() {
      const th = S.AppPalette === 6 ? 'light' : 'dark', en = S.Language === 'ru' ? '' : '-en', urls = [B + 'assets/w2/profiles-bg.webp' + V];
      ['standings', 'relative'].forEach(w => [0, 1, 2, 3, 5, 6].forEach(i => urls.push(B + 'assets/styles/' + w + '-' + i + '-' + th + en + '.webp' + V)));
      [3, 4, 5].forEach(v => urls.push(B + 'assets/styles/spotter-' + v + '-' + th + '.webp' + V));
      [0, 1, 2, 3, 4, 5, 6].forEach(k => urls.push(B + 'assets/w3/win-' + k + '-' + th + '.webp' + V, B + 'assets/w3/pal-' + k + '-' + th + '.webp' + V));
      const keep = window.__ssWarm = [];
      const next = () => { const u = urls.shift(); if (!u) return; const im = new Image(); im.src = u; keep.push(im); (im.decode ? im.decode() : Promise.resolve()).catch(() => { }).then(() => (window.requestIdleCallback || setTimeout)(next)); };
      (window.requestIdleCallback || setTimeout)(next);
    })();
    return { S, open, rebuild, setLang, say };
  }
  window.SSApp = { mount, S };
})();
