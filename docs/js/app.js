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
  function theme(el) {
    let v;
    if (S.AppPalette === 6) v = LT;
    else if (S.AppPalette === 2 || !(S.AppPalette >= 0 && D.pal[S.AppPalette])) v = DT;
    else {
      const c = D.pal[S.AppPalette], row = hex(c.RowBg), head = hex(c.HeaderBg), text = hex(c.Text), dim = hex(c.DimText), raw = hex(c.Accent), Wt = 0xffffff;
      const acc = luma(raw) > 0.62 ? 0x4A4A4E : raw;
      v = { bg: mix(row, Wt, .03), nav: mix(head, row, .6), btn: mix(row, Wt, .13), line: mix(row, Wt, .15), k4: mix(row, Wt, .21), k5: mix(row, Wt, .28), off: mix(row, Wt, .35),
        ink: raw, tx: text, acc2: mix(acc, Wt, .3), tx2: mix(text, dim, .3), tx3: mix(text, dim, .55), dim, pos: hex(c.Positive), oni: luma(raw) > 0.62 ? mix(head, row, .6) : Wt, offi: dim };
    }
    for (const k in v) el.style.setProperty('--' + k, h6(v[k]));
    el.classList.toggle('light', luma(v.bg) > 0.5);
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
  const TABS = ['widgets', 'profiles', 'look', 'paints', 'obs', 'behaviour'];
  const WPAGES = ['standings', 'relative', 'fuel', 'inputs', 'spotter', 'wind', 'pace', 'chat', 'radio', 'pit', 'p2p', 'stopped'];
  const FLAME = 'M8,1.5 C8.6,4 11.5,5.2 11.5,9 A3.5,3.5 0 0 1 4.5,9 C4.5,7.2 5.6,6.1 6.2,4.9 C6.4,6.1 7,6.8 7.6,6.8 C7.6,5 7,3.6 8,1.5 Z';
  const SNOW = 'M8,1.5 V14.5 M2.4,4.75 L13.6,11.25 M2.4,11.25 L13.6,4.75 M6,2.6 L8,4.4 L10,2.6 M6,13.4 L8,11.6 L10,13.4';

  function mount(host, hooks = {}) {
    const B = window.SS_BASE || '', V = '?v=381';
    const root = E('div', 'ssapp w2'); host.appendChild(root);
    const head = E('div', 'w2-head'), body = E('div', 'w2-body'), bar = E('div', 'w2-bar');
    root.append(head, body, bar);
    let cur = 'standings', lastW = 'standings', hidden = false, page = E('div'), scroll = null, live = null, list = null;
    const back = [], fwd = [];
    const SETP = () => ru() ? ['behaviour', 'hotkeys', 'updates', 'meme'] : ['behaviour', 'hotkeys', 'updates'];
    const view = p => WPAGES.includes(p) ? 'w' : p === 'profiles' ? 'p' : 'g';
    /* the contents grow and shrink with the window, like UpdateContentScale: base 1280 x 800, the spare side goes right */
    let K = 1;
    function fit() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      const k = Math.max(0.5, Math.min(2.2, Math.floor(Math.min(w / 1280, h / 800) * 100) / 100));
      const nw = Math.round(w / k), nh = Math.round(h / k), was = root.offsetHeight;
      K = k; root.style.transform = 'scale(' + k + ')'; root.style.width = nw + 'px'; root.style.height = nh + 'px';
      if (Math.abs(was - nh) > 1 && view(cur) !== 'g') rebuildView();
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(host);

    /* building blocks, same names as in SettingsWindow.cs */
    const changed = () => hooks.changed && hooks.changed(S);
    function note(t) { return E('div', 'sa-note', t); }
    function label(l, d) { const s = E('div', 'sa-lbl'); s.appendChild(E('div', 'sa-l', l)); if (d) s.appendChild(E('div', 'sa-d', d)); return s; }
    function withTip(r, l) { const t = Tip(l); if (t) r.title = t; return r; }
    function Row(l, ctl, d) { const r = E('div', 'sa-row'); r.append(label(l, d), ctl); return withTip(r, l); }
    function group(title) {
      const card = E('div', 'sa-card');
      card.dataset.t = title || '';
      if (title) card.appendChild(E('div', 'sa-gh', title.toUpperCase()));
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
      const c = E('div', 'sa-streak');
      c.innerHTML = '<div class="fire"><svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3-1-5 1-8z"/></svg></div>';
      const t = E('div', 'st'); t.appendChild(E('div', 'big')).innerHTML = '0 <span></span>';
      $('span', t).textContent = ru() ? 'дней подряд' : 'days in a row';
      const lines = ru() ? ['Огонёк ещё не зажжён', 'Лучший стрик: 0 · в этом месяце: 0 дн.', '❄ ❄ ❄  Заморозки 0/3 · новая через 7 дн.', 'Заезжай в iRacing, чтобы зажечь огонёк. Каждый день подряд делает его ярче.']
        : ['The flame is not lit yet', 'Best streak: 0 · this month: 0 days', '❄ ❄ ❄  Freezes 0/3 · next in 7 days', 'Drive in iRacing to light the flame. Every day in a row makes it brighter.'];
      lines.forEach((l, i) => t.appendChild(E('div', 'l' + i, l)));
      const g = E('div', 'grid'); for (let i = 0; i < 7 * 20; i++) g.appendChild(E('i'));
      c.append(t, g); return c;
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
      const g = group(null);
      g.appendChild(Check(L('c.enabled'), () => w.Enabled, v => { w.Enabled = v; widgetChanged(); if (list) list.refresh(); }));
      g.appendChild(Row(L('c.scale'), Slider(() => w.Scale, v => w.Scale = v, 0.4, 3, '0.00')));
      if (w !== S.meme) g.appendChild(Row(L('c.bgopacity'), Slider(() => w.BgOpacity, v => w.BgOpacity = v, 0, 1, '0%', true)));
      if (w !== S.meme) g.appendChild(Row(L('mon.row'), Segment([L('mon.free'), L('mon.left'), L('mon.center'), L('mon.right')], Math.max(-1, Math.min(2, w.Monitor)) + 1, i => w.Monitor = i - 1), L('mon.rowd')));
      if (w !== S.spotter && w !== S.meme) g.appendChild(Row(L('c.fontsize'), Number_(() => w.FontSize, v => w.FontSize = v, 8, 28, 1)));
      const al = E('div', 'sa-wrap'); ['al.left', 'al.hcenter', 'al.right', 'al.top', 'al.vcenter', 'al.bottom'].forEach(k => al.appendChild(Btn(L(k), () => hooks.align && hooks.align(cur, k))));
      g.appendChild(Row(L('c.align'), al));
      g.appendChild(Row(L('c.position'), E('div', 'sa-val', 'X ' + Math.round(w.X) + '  Y ' + Math.round(w.Y) + '  ·  ' + Math.round(w.Scale * 100) + '%')));
      g.appendChild(Btn(L('c.resetpos'), () => hooks.reset && hooks.reset(cur)));
      g.appendChild(note(L('c.edithint')));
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
    function TableStyle(w, set) {
      const g = group(L('ts.title'));
      g.appendChild(Pictures([0, 1, 2, 3].map(i => [i, L('ts.' + i), B + 'assets/styles/' + set + '-' + i + '.webp' + V]), cl(w.Style, 0, 3), i => { w.Style = i; }, 'two'));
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
        const pg = group(L('lk.app')), pw = E('div', 'sa-wrap');
        pw.appendChild(tile(D.pal[6], L('theme.6'), () => { S.AppPalette = 6; retheme(); }, S.AppPalette === 6));
        pw.appendChild(tile(D.pal[2], L('theme.dark'), () => { S.AppPalette = 2; retheme(); }, S.AppPalette === 2));
        [4, 1, 0, 5, 3].forEach(k => pw.appendChild(tile(D.pal[k], L('theme.' + k), () => { S.AppPalette = k; retheme(); }, S.AppPalette === k)));
        pg.append(pw, note(L('lk.appd')));
        pg.appendChild(Check(L('lk.icon'), () => S.ThemeIcon, v => S.ThemeIcon = v, L('lk.icond')));
        pg.appendChild(Check(L('lk.cursor'), () => S.AppCursor, v => S.AppCursor = v, L('lk.cursord')));
        const pr = group(L('lk.presets')), pt = E('div', 'sa-wrap');
        [6, 2, 4, 1, 0, 5, 3].forEach(k => pt.appendChild(tile(D.pal[k], L('theme.' + k), () => { S.Colors = Object.assign({}, D.pal[k]); hooks.pal && hooks.pal(k); changed(); rebuildView(); })));
        const save = E('div', 'sa-save'), nm = E('input'); nm.value = L('my.default') + ' 1';
        save.append(nm, Btn(L('my.save'), () => say(ru() ? 'В программе пресет сохранится под этим именем' : 'In the app the preset is saved under this name')));
        pt.appendChild(save); pr.append(pt, note(L('lk.presetsd')));
        const own = WPAGES.filter(k => S[k] && S[k].Own);
        if (own.length) pr.appendChild(Row(L('lk.own'), Btn(L('lk.ownreset'), () => { own.forEach(k => S[k].Own = null); changed(); rebuildView(); }), own.map(k => L('w.' + k)).join(', ')));
        const t = group(L('lk.text')), fonts = ['Bahnschrift', 'Segoe UI', 'Roboto', 'Arial', 'Consolas'];
        t.appendChild(Row(L('g.font'), Segment(fonts, Math.max(0, fonts.indexOf(S.Font)), i => { S.Font = fonts[i]; }), L('lkd.font')));
        const lw = E('div', 'sa-langs'); LANGS.forEach(([c, n]) => { const b = Btn(n, () => setLang(c), S.Language === c); lw.appendChild(b); });
        t.appendChild(Row(L('g.language'), lw));
      },
      streak() { group(null).appendChild(streak()); },
      paints() {
        const s = S.Paints, g = group(L('tp.title'));
        g.appendChild(Check(L('tp.on'), () => s.Enabled, v => s.Enabled = v, L('tp.ond')));
        g.appendChild(Check(L('tp.helmets'), () => s.Helmets, v => s.Helmets = v, L('tp.helmetsd')));
        g.appendChild(Check(L('tp.suits'), () => s.Suits, v => s.Suits = v));
        g.appendChild(Check(L('tp.clean'), () => s.CleanUp, v => s.CleanUp = v, L('tp.cleand')));
        g.appendChild(Row(L('tp.state'), E('div', 'sa-val', s.Enabled ? (ru() ? 'Ждёт сессию в iRacing' : 'Waiting for an iRacing session') : L('tp.s.off'))));
        const b = E('div', 'sa-wrap'); b.append(Btn(L('tp.mine'), () => say(ru() ? 'В программе скачаются твои ливреи' : 'In the app this downloads your paints'), true), Btn(L('tp.folder')), Btn(L('tp.delete')));
        g.appendChild(b); g.appendChild(note(L('tp.mined')));
        group(null).appendChild(note(L('tp.note')));
      },
      obs() {
        const o = S.Obs, g = group(L('obs.server'));
        g.appendChild(Check(L('obs.on'), () => o.Enabled, v => { o.Enabled = v; rebuild(); }, L('obs.ond')));
        g.appendChild(Row(L('obs.port'), Number_(() => o.Port, v => o.Port = v, 1024, 65535, 1), L('obs.portd')));
        g.appendChild(Row(L('obs.fps'), Number_(() => o.Fps, v => o.Fps = v, 5, 60, 5), L('obs.fpsd')));
        g.appendChild(Row(L('obs.scale'), Slider(() => o.Scale, v => o.Scale = v, .5, 3, '0.00'), L('obs.scaled')));
        g.appendChild(Row(L('obs.opacity'), Slider(() => o.Opacity, v => o.Opacity = v, .1, 1, '0%', true)));
        const st = E('div', 'sa-status' + (o.Enabled ? '' : ' off'), o.Enabled ? L('obs.running').replace('{0}', o.Port).replace('{1}', 0) : L('obs.off')); g.appendChild(st);
        const u = group(L('obs.urls'));
        ['standings', 'relative', 'fuel', 'inputs', 'spotter', 'chat'].forEach(k => {
          const url = 'http://localhost:' + o.Port + '/w/' + k, sp = E('div', 'sa-wrap sa-url'), tb = E('input'); tb.value = url; tb.readOnly = true;
          const cp = Btn(L('obs.copy'), () => { navigator.clipboard && navigator.clipboard.writeText(url); cp.textContent = '✓ ' + L('obs.copy'); });
          const op = Btn(L('obs.open')); op.disabled = !o.Enabled;
          sp.append(tb, cp, op); u.appendChild(Row(L('w.' + k), sp));
        });
        u.appendChild(note(L('obs.help')));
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
        const st = group(L('bh.start'));
        st.appendChild(Check(L('g.autostart'), () => S.AutoStart, v => S.AutoStart = v, L('bhd.autostart')));
        const g = group(L('bh.show'));
        g.appendChild(Check(L('g.locked'), () => S.Locked, v => { S.Locked = v; rebuild(); hooks.lock && hooks.lock(!v); }, L('bhd.locked')));
        g.appendChild(Check(L('g.incar'), () => S.OnlyWhenInCar, v => S.OnlyWhenInCar = v, L('bhd.incar')));
        const mg = group(L('mon.title')), sw_ = screen.width, sh = screen.height;
        mg.appendChild(E('div', 'sa-val sa-txt', ru() ? `Один монитор ${sw_}×${sh}` : `One display ${sw_}×${sh}`));
        [['mon.left', 0], ['mon.center', 1], ['mon.right', 0]].forEach(([k, real]) => mg.appendChild(Row(L(k), E('div', 'sa-val', real ? `X 0, Y 0, ${sw_}×${sh}` : L('mon.none')))));
        mg.appendChild(Btn(L('mon.redetect'))); mg.appendChild(note(L('mon.help')));
        const p = group(L('bh.perf'));
        p.appendChild(Row(L('g.refresh'), Number_(() => S.RefreshHz, v => S.RefreshHz = v, 2, 60, 1), L('bhd.refresh')));
        p.appendChild(Check(L('g.hw'), () => S.HardwareRendering, v => S.HardwareRendering = v, L('bhd.hw')));
        const f = group(L('bh.files')), bp = E('div', 'sa-wrap');
        bp.append(Btn(L('g.openfolder')), Btn(L('g.shortcut')), Btn(L('g.reset'), () => { if (confirm(L('g.resetask'))) say(ru() ? 'В программе всё вернётся к стандартным настройкам' : 'In the app everything goes back to defaults'); }));
        f.appendChild(bp);
        /* the last thing on the page (2.5+), with LMU and ACC in 2.8: the experimental widgets are not in the web copy */
        const ex = group(L('bh.exp'));
        ex.appendChild(Check(L('g.exp'), () => !!S.Experimental, v => { S.Experimental = v; if (v) say(ru() ? 'В программе внизу списка появится группа «Экспериментальные». В демо на сайте их нет' : 'In the app an Experimental group appears at the bottom of the widget list. The demo on the site does not have them'); }, L('bhd.exp')));
        ex.appendChild(note(L('bhd.exp2')));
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
        g.appendChild(Check(L('mm.on'), () => s.Enabled, v => s.Enabled = v, L('mm.ondesc')));
        g.appendChild(Row(L('mm.preview'), Btn('▶ ' + L('mm.show'), () => say('В программе здесь выскочит картинка'), true), L('mm.previewdesc')));
        g.appendChild(Row(L('mm.zone'), Slider(() => s.Zone, v => s.Zone = v, 0, 400, '0'), L('mm.zonedesc')));
        g.appendChild(Row(L('mm.speed'), Slider(() => s.Speed, v => s.Speed = v, .25, 3, '0.00x'), L('mm.speeddesc')));
        g.appendChild(Row(L('mm.dur'), Number_(() => s.Duration, v => s.Duration = v, 1, 10, .5)));
        g.appendChild(Row(L('mm.min'), Segment(['1x', '2x', '4x'], s.MinIncident >= 4 ? 2 : s.MinIncident >= 2 ? 1 : 0, i => s.MinIncident = i === 2 ? 4 : i + 1), L('mm.mindesc')));
        g.appendChild(Check(L('mm.count'), () => s.ShowCount, v => s.ShowCount = v));
        Common(s);
      },
      standings() {
        const s = S.standings; Common(s); TableStyle(s, 'standings');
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
        const s = S.relative; Common(s); TableStyle(s, 'relative');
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
        const sg = group(L('sp.style'));
        sg.appendChild(note(L('sp.quali')));
        sg.appendChild(Pictures([[3, L('sp.style.3'), B + 'assets/rec/spotter-' + th + '.webp' + V], [4, L('sp.style.4'), B + 'assets/rec/radar-' + th + '.webp' + V], [5, L('sp.style.5'), B + 'assets/rec/both-' + th + '.webp' + V]], both ? 5 : radar ? 4 : 3, v => {
          if (v === 5 && s.Style !== 5 && !s.RadarPlaced) { s.RadarHeight = s.BarHeight; s.RadarPlaced = true; }
          s.Style = v; setTimeout(fillPage, 0); }, 'three'));
        if (both) sg.appendChild(note(L('sp.both')));
        if (radar || both) sg.appendChild(note(L('sp.radard')));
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
        tg.appendChild(Row(L('i.tachstyle'), Segment([L('i.ts.squares'), L('i.ts.strip'), L('i.ts.dots')], cl(s.TachStyle, 0, 2), i => s.TachStyle = i)));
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
    function tile(pc, name, apply, current) {
      if (current === undefined) current = ['Accent', 'RowBg', 'PlayerBg', 'Text'].every(k => pc[k] === S.Colors[k]);
      const t = E('button', 'sa-tile' + (current ? ' on' : '')); t.type = 'button';
      const c = k => '#' + String(pc[k]).slice(-6);
      t.style.background = c('RowBg'); t.style.borderColor = current ? c('Accent') : c('HeaderBg'); t.style.color = c('Text');
      const a = E('i'), b = E('i'); a.style.background = c('Accent'); b.style.background = c('PlayerBg');
      t.append(a, b, E('span', null, name)); t.onclick = apply; return t;
    }
    let noteT; const toast = E('div', 'sa-toast'); root.appendChild(toast);
    function say(t) { toast.textContent = t; toast.classList.add('show'); clearTimeout(noteT); noteT = setTimeout(() => toast.classList.remove('show'), 2400); }
    function widgetChanged(k) { if (list && list.refresh) list.refresh(); if (k) hooks.widget && hooks.widget(k, S[k].Enabled); else if (WPAGES.includes(cur)) hooks.widget && hooks.widget(cur, S[cur].Enabled); }

    /* ---------- the 2.0 shell (UI/SettingsShell.cs): header, big lists, live widget, profiles ---------- */
    function svg(d, cls) { const s = glyph(d); if (cls) s.classList.add(cls); return s; }
    function buildHead() {
      head.innerHTML = '';
      const logo = E('div', 'w2-logo');
      logo.innerHTML = '<svg viewBox="0 0 24 22"><path d="M7,1 H24 L22,6 H5 Z" class="m2"/><path d="M4.5,8.5 H21.5 L19.5,13.5 H2.5 Z" class="m1"/><path d="M2,16 H16.5 L14.5,21 H0 Z" class="m2"/></svg>';
      logo.appendChild(E('span', null, 'SlipStream'));
      const nav = E('div', 'w2-nav');
      const on = WPAGES.includes(cur) ? 'widgets' : SETP().includes(cur) ? 'behaviour' : cur;
      TABS.forEach(t => { const b = E('button', t === on ? 'on' : '', L('tab.' + t)); b.type = 'button'; b.onclick = () => go(t === 'widgets' ? lastW : t); nav.appendChild(b); });
      const st = E('button', 'w2-streak'); st.type = 'button'; st.title = L('tab.streak') + ': 0';
      st.append(svg(FLAME, 'fl'), E('b', null, '0')); st.onclick = () => go('streak'); nav.appendChild(st);
      const lg = E('button', 'w2-lang'); lg.type = 'button'; lg.title = 'Язык / Language';
      lg.append(E('b', 'on', S.Language.toUpperCase()));
      lg.onclick = e => {
        e.stopPropagation(); let m = root.querySelector('.w2-langs'); if (m) { m.remove(); return; }
        m = E('div', 'w2-langs'); LANGS.forEach(([c, n]) => { const b = E('button', c === S.Language ? 'on' : '', n); b.type = 'button'; b.onclick = () => { m.remove(); setLang(c); }; m.appendChild(b); });
        const r = lg.getBoundingClientRect(), rr = root.getBoundingClientRect(), k = rr.width / root.offsetWidth;
        m.style.left = ((r.left - rr.left) / k - 60) + 'px'; m.style.top = ((r.bottom - rr.top) / k + 8) + 'px';
        root.appendChild(m); setTimeout(() => addEventListener('click', function off(ev) { if (!m.contains(ev.target)) { m.remove(); removeEventListener('click', off); } }), 0);
      };
      nav.appendChild(lg);
      const sn = E('button', 'w2-ib' + (S.Snow ? '' : ' dim')); sn.type = 'button'; sn.title = ru() ? 'Снег' : 'Snow';
      sn.appendChild(svg(SNOW)); sn.onclick = () => { S.Snow = !S.Snow; sn.classList.toggle('dim', !S.Snow); flakes.style.display = S.Snow ? '' : 'none'; }; nav.appendChild(sn);
      const wb = E('div', 'w2-win');
      [['M3,8 H13', 'min'], ['M3,3 H13 V13 H3 Z', 'max'], ['M3,3 L13,13 M13,3 L3,13', 'close']].forEach(([d, h]) => { const b = E('button', 'w2-ib'); b.type = 'button'; b.appendChild(svg(d)); b.onclick = () => hooks[h] && hooks[h](); wb.appendChild(b); });
      head.append(logo, nav, wb);
    }
    function buildBar() {
      bar.innerHTML = ''; bar.className = 'w2-bar' + (cur === 'profiles' ? ' pf' : '');
      const st = E('div', 'w2-status'); st.append(E('i'), E('span', null, L('g.demoon'))); bar.appendChild(st);
      const row = E('div', 'w2-row');
      if (cur === 'profiles') {
        const ex = Btn(L('pf.export'), () => say(ru() ? 'В программе все профили и настройки сохранятся в один файл' : 'In the app all profiles and settings go to one file'));
        const im = Btn(L('pf.import'), () => say(ru() ? 'В программе здесь выбирается файл SlipStream' : 'In the app you pick a SlipStream file here'));
        ex.title = L('pf.exporth'); im.title = L('pf.importh'); row.append(ex, im);
      } else {
        const demoOn = S.DemoWhenDisconnected !== false;
        const d = E('button', 'sa-btn w2-demo' + (demoOn ? ' acc' : '')); d.type = 'button'; d.title = L(demoOn ? 'win.demooff' : 'win.demoon');
        d.appendChild(svg(demoOn ? 'M1.5,2.5 H14.5 V11.5 H1.5 Z M6.5,4.8 L10.3,7 L6.5,9.2 Z M5.5,14 H10.5' : 'M1.5,2.5 H14.5 V11.5 H1.5 Z M5.5,14 H10.5 M2.5,14.5 L13.5,0.5'));
        d.onclick = () => { S.DemoWhenDisconnected = !demoOn; buildBar(); };
        const moving = !S.Locked;
        const mv = Btn(L(moving ? 'win.moved' : 'win.move'), () => { S.Locked = !S.Locked; hooks.lock && hooks.lock(!S.Locked); buildBar(); }, moving);
        const hd = Btn(L(hidden ? 'win.show' : 'win.hide'), () => { hidden = !hidden; hooks.hide && hooks.hide(hidden); buildBar(); }, hidden);
        mv.title = L('win.moveh') + ' (' + S.Hotkeys[0] + ')'; hd.title = L('win.hideh') + ' (' + S.Hotkeys[1] + ')';
        row.append(d, mv, hd);
      }
      bar.appendChild(row);
    }
    /* BigList: names in the display font, the picked one on an ink bar, a dot to switch a widget on or off */
    function bigList(items, sel, rowH, font, pick, cls) {
      const l = E('div', 'bl ' + (cls || '')); l.style.setProperty('--rh', rowH + 'px'); l.style.setProperty('--fs', font + 'px');
      const bar_ = E('i', 'bl-bar'); l.appendChild(bar_);
      items.forEach((it, i) => {
        const r = E('div', 'bl-it'); r.dataset.k = it.key; r.appendChild(E('span', null, it.text.toUpperCase()));
        if (it.on) { const dot = E('button', 'bl-dot'); dot.type = 'button'; dot.title = L('win.dot'); dot.onclick = e => { e.stopPropagation(); it.toggle(); l.refresh(); }; r.appendChild(dot); }
        r.onclick = () => pick(it.key);
        l.appendChild(r);
      });
      l.refresh = () => [...l.querySelectorAll('.bl-it')].forEach((r, i) => { const it = items[i]; r.classList.toggle('off', !!it.on && !it.on()); });
      l.select = (k, anim) => {
        const i = items.findIndex(x => x.key === k);
        [...l.querySelectorAll('.bl-it')].forEach((r, j) => r.classList.toggle('sel', j === i));
        bar_.style.transition = anim ? '' : 'none'; bar_.style.transform = 'translateY(' + (i * rowH) + 'px)'; bar_.style.opacity = i < 0 ? 0 : 1;
        if (!anim) { void bar_.offsetWidth; bar_.style.transition = ''; }
      };
      l.select(sel, false); l.refresh();
      return l;
    }
    function newScroll(right) {
      scroll = E('div', 'w2-scroll'); page = E('div', 'w2-page'); scroll.appendChild(page); right.appendChild(scroll);
      return scroll;
    }
    function fillPage() {
      if (!page) return;
      page.innerHTML = '';
      const about = L('pg.' + cur);
      if ((WPAGES.includes(cur) || SETP().includes(cur)) && about !== 'pg.' + cur) page.appendChild(E('div', 'w2-about', about));
      (P[cur] || (() => {}))();
      tabify();
    }
    /* 2.7.3+: every widget page is split into tabs (SettingsWindow.WidgetSections): the same cards, one tab shown at a time */
    const GEN = 'section.general', COL = ['tab.colors', ['tab.colors']];
    const TBL = [[GEN, [null, 'ts.title', 'c.anim']], ['c.rows', ['c.rows']], ['c.columns', ['c.columns']], ['c.header', ['c.header']], ['section.rating', ['lk.rating']], COL];
    const WTABS = {
      standings: TBL, relative: TBL,
      fuel: [[GEN, [null]], ['tab.fuel', ['tab.fuel']], COL],
      spotter: [[GEN, [null]], ['sp.style', ['sp.style', 'tab.spotter']], COL],
      inputs: [[GEN, [null, 'tab.inputs']], ['section.pedals', ['section.pedals', 'ABS / TC']], ['section.wheel', ['section.wheel']], ['i.tachgroup', ['i.tachgroup', 'i.shift']], ['section.readings', ['section.readings']], COL],
      pit: [[GEN, [null]], ['section.pit', ['tab.pit']], COL],
      wind: [[GEN, [null]], ['tab.wind', ['tab.wind']], COL],
      p2p: [[GEN, [null]], ['section.p2p', ['w.p2p', 'p2p.cars']], COL],
      stopped: [[GEN, [null]], ['section.alerts', ['w.stopped']], COL],
      pace: [[GEN, [null]], ['w.pace', ['w.pace']], COL],
      chat: [[GEN, [null]], ['chat.channels', ['chat.channels']], ['chat.look', ['chat.look']], COL],
      radio: [[GEN, [null]], ['rd.mine', ['rd.mine']], ['section.player', ['w.radio']], COL],
      meme: [[GEN, [null]], ['section.image', ['tab.meme']]],
    };
    const tabSel = {};
    function tabify() {
      const spec = WTABS[cur]; if (!spec) return;
      const cards = [...page.children].filter(c => c.classList.contains('sa-card'));
      const of = c => { const t = c.dataset.t; const i = spec.findIndex(([, ks]) => ks.some(k => k === null ? t === '' : L(k) === t || k === t)); return i < 0 ? 0 : i; };
      const used = spec.map((_, i) => cards.some(c => of(c) === i)), idx = spec.map((_, i) => i).filter(i => used[i]);
      let sel = tabSel[cur] || 0; if (!idx.includes(sel)) sel = idx[0];
      cards.forEach(c => c.style.display = of(c) === sel ? '' : 'none');
      const t = Segment(idx.map(i => L(spec[i][0])), idx.indexOf(sel), k => { tabSel[cur] = idx[k]; fillPage(); });
      t.classList.add('sa-tabs'); if (idx.length === 4) t.classList.add('c2');
      page.insertBefore(t, cards[0]);
    }
    let panel = null, panelFull = 0, panelMin = 0;
    function livePanel(wipe) {
      if (!panel) return;
      const olds = [...panel.querySelectorAll('.w2-live')];
      const box = E('div', 'w2-live');
      {
        const cv = E('canvas'); box.appendChild(cv);
        if (window.SSW && SSW.has(cur)) live = SSW.card(cv, cur, Math.max(60, panel.clientHeight - 56), 2);
      }
      panel.appendChild(box);
      if (wipe && olds.length) {
        box.classList.add('wipe' + (wipe > 0 ? 'd' : 'u'));
        olds.slice(0, -1).forEach(o => o.remove());
        const last = olds[olds.length - 1]; setTimeout(() => last.remove(), 430);
      } else olds.forEach(o => o.remove());
    }
    function fitPanel() {
      if (!panel || !scroll) return;
      const h = Math.round(Math.max(panelMin, panelFull - Math.max(0, scroll.scrollTop)));
      if (panel._h !== h) { panel._h = h; panel.style.height = h + 'px'; if (live) live.maxH = Math.max(60, h - 56); }
    }
    function buildWidgets() {
      lastW = cur;
      list = bigList(WPAGES.map(k => ({ key: k, text: L('big.' + k), on: () => S[k].Enabled, toggle: () => { S[k].Enabled = !S[k].Enabled; widgetChanged(k); if (k === cur) fillPage(); } })), cur, 48, 40, k => go(k), 'w2-list');
      body.appendChild(list);
      const right = E('div', 'w2-right'); body.appendChild(right);
      const bh = Math.max(800 - 76, body.clientHeight || (root.offsetHeight - 76));
      panelFull = Math.round(bh * 0.594); panelMin = Math.round(bh * 0.33);
      newScroll(right);
      const room = E('div', 'w2-room'); room.style.height = (panelFull + 6) + 'px'; scroll.insertBefore(room, page);
      const under = E('div', 'w2-under'); under.style.height = (panelFull + 7) + 'px';
      panel = E('div', 'w2-panel'); panel.style.height = panelFull + 'px'; panel._h = panelFull;
      right.append(under, panel);
      scroll.addEventListener('scroll', () => { fitPanel(); under.style.height = (panel._h + 7) + 'px'; }, { passive: true });
      panel.addEventListener('wheel', e => { scroll.scrollTop += e.deltaY; e.preventDefault(); }, { passive: false });
      livePanel();
      fillPage();
    }
    function switchWidget(old) {
      const i = WPAGES.indexOf(cur), was = WPAGES.indexOf(old);
      list.select(cur, true);
      livePanel(i > was ? 1 : -1);
      fillPage();
      scroll.scrollTo({ top: 0, behavior: 'smooth' });
      page.classList.remove('fade'); void page.offsetWidth; page.classList.add('fade');
    }
    function buildPages() {
      list = null; panel = null; live = null;
      const sp = SETP();
      if (sp.includes(cur)) body.appendChild(bigList(sp.map(k => ({ key: k, text: L('big.' + k) })), cur, 50, 42, k => go(k), 'w2-list'));
      else {
        const t = E('div', 'w2-title'); t.appendChild(E('h2', null, L('tab.' + cur).toUpperCase()));
        const d = L('pg.' + cur); if (d !== 'pg.' + cur) t.appendChild(E('p', null, d));
        body.appendChild(t);
      }
      const right = E('div', 'w2-right'); body.appendChild(right);
      newScroll(right); fillPage();
    }

    /* ---------- profiles (ProfileScreen.cs): the screen with the widgets, a dock to switch them, save and load ---------- */
    const profiles = [];
    let picked = null;
    function snapshot() { const o = {}; WPAGES.forEach(k => { const w = S[k]; o[k] = { Enabled: w.Enabled, X: w.X, Y: w.Y, Scale: w.Scale }; }); return o; }
    function buildProfiles() {
      list = null; panel = null; live = null;
      const left = E('div', 'w2-pleft');
      const nw = E('button', 'w2-new', L('pf.new').toUpperCase()); nw.type = 'button';
      nw.onclick = () => saveProfile(true);
      left.appendChild(nw);
      profiles.forEach((p, i) => {
        const b = E('button', 'w2-prof' + (p === picked ? ' on' : ''), p.name.toUpperCase()); b.type = 'button';
        b.onclick = () => { picked = p; Object.keys(p.data).forEach(k => { Object.assign(S[k], p.data[k]); hooks.moved && hooks.moved(k); widgetChanged(k); }); rebuildView(); };
        left.appendChild(b);
      });
      body.appendChild(left);
      const right = E('div', 'w2-pright'); body.appendChild(right);
      const scr = E('div', 'w2-screen'), road = E('canvas', 'w2-road'), layer = E('div', 'w2-layer');
      scr.append(road, layer); right.appendChild(scr);
      const dock = E('div', 'w2-dock');
      WPAGES.forEach(k => {
        const b = E('button', 'w2-dk' + (S[k].Enabled ? ' on' : '')); b.type = 'button'; b.title = L('pf.drag');
        const lab = L('dock.' + k); b.append(icon(k), E('span', null, lab !== 'dock.' + k ? lab : L('big.' + k)));
        b.onclick = () => { S[k].Enabled = !S[k].Enabled; widgetChanged(k); rebuildView(); };
        dock.appendChild(b);
      });
      right.appendChild(dock);
      const foot = E('div', 'w2-foot');
      const txt = E('div', 'w2-ftxt', picked ? L('pf.s.saved').replace('{0}', picked.name) : profiles.length ? L('pf.s.free') : L('pf.s.none'));
      const sv = Btn(L('pf.save'), () => saveProfile(false), true); sv.classList.add('w2-save');
      foot.append(txt, sv); right.appendChild(foot);
      requestAnimationFrame(() => placeScreen(scr, road, layer));
    }
    function saveProfile(asNew) {
      if (!asNew && picked) { picked.data = snapshot(); say(L('pf.saved')); rebuildView(); return; }
      const p = { name: L('pf.default') + ' ' + (profiles.length + 1), data: snapshot() };
      profiles.push(p); picked = p; say(L('pf.saved')); rebuildView();
    }
    function placeScreen(scr, road, layer) {
      const W_ = scr.clientWidth, H_ = scr.clientHeight; if (!W_ || !H_) return;
      const sw = Math.min(W_, H_ * 16 / 9), sh = sw * 9 / 16, ox = (W_ - sw) / 2, oy = (H_ - sh) / 2, k = sw / 1920;
      layer.style.cssText = 'left:' + ox + 'px;top:' + oy + 'px;width:' + sw + 'px;height:' + sh + 'px';
      road.style.cssText = layer.style.cssText; /* 2.8: a plain black screen with a thin edge, no road */ road.width = road.height = 1;
      WPAGES.filter(key => S[key].Enabled).forEach(key => {
        const w = S[key], cv = E('canvas', 'w2-pw' + (picked === key ? ' sel' : '') + (key !== 'spotter' && key !== 'stopped' ? ' edge' : '')); cv.dataset.k = key;
        /* the widget never leaves the screen, same as an overlay window */
        const fitIn = () => { w.X = Math.round(Math.max(0, Math.min(1920 - cv.offsetWidth / k, w.X))); w.Y = Math.round(Math.max(0, Math.min(1080 - cv.offsetHeight / k, w.Y))); };
        const pos = () => { cv.style.left = Math.max(0, Math.min(1920 - cv.offsetWidth / k, w.X)) * k + 'px'; cv.style.top = Math.max(0, Math.min(1080 - cv.offsetHeight / k, w.Y)) * k + 'px'; };
        cv._pos = pos; layer._k = k;
        pos(); layer.appendChild(cv);
        if (window.SSW) SSW.scaled(cv, key, () => k * Math.max(0.4, Math.min(3, w.Scale)));
        cv.addEventListener('pointerdown', e => {
          e.preventDefault(); const x0 = e.clientX, y0 = e.clientY, X0 = w.X, Y0 = w.Y; let moved = false;
          select(layer, key, cv);
          const mv = ev => { const dx = (ev.clientX - x0) / K / k, dy = (ev.clientY - y0) / K / k; if (!moved && Math.hypot(dx, dy) < 3) return; moved = true; w.X = Math.round(X0 + dx); w.Y = Math.round(Y0 + dy); fitIn(); pos(); hooks.moved && hooks.moved(key); select(layer, key, cv); };
          const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
          addEventListener('pointermove', mv); addEventListener('pointerup', up);
        });
      });
    }
    function select(layer, key, cv) {
      layer.querySelectorAll('.w2-pw').forEach(c => c.classList.toggle('sel', c === cv));
      let pop = layer.querySelector('.w2-pop');
      if (!pop) { pop = E('div', 'w2-pop'); layer.appendChild(pop); }
      pop.innerHTML = '';
      pop.append(E('b', null, S[key].Scale.toFixed(2) + 'x'), Btn(L('pf.setup'), () => go(key), true));
      const x = Btn('×', () => { S[key].Enabled = false; widgetChanged(key); rebuildView(); }); x.title = L('pf.remove'); x.classList.add('x'); pop.appendChild(x);
      /* ProfileScreen.PlaceTip: under the widget, right-aligned; above it when there is no room below; never over it */
      const pw = pop.offsetWidth, ph = pop.offsetHeight, LW = layer.clientWidth, LH = layer.clientHeight;
      const px = Math.max(6, Math.min(LW - pw - 6, cv.offsetLeft + cv.offsetWidth + 4 - pw));
      let y = cv.offsetTop + cv.offsetHeight + 14;
      if (y + ph > LH - 4) y = cv.offsetTop - 14 - ph;
      if (y < 4) y = LH - ph - 14;
      pop.style.left = Math.round(px) + "px"; pop.style.top = Math.round(y) + 'px';
      handles(layer, key, cv);
    }
    /* ProfileScreen: drag a corner of the selected widget to scale it, the opposite corner stays */
    function handles(layer, key, cv) {
      let hs = [...layer.querySelectorAll('.w2-hd')];
      if (hs.length !== 4 || hs[0]._cv !== cv) {
        hs.forEach(h => h.remove()); hs = [];
        for (let i = 0; i < 4; i++) {
          const h = E('div', 'w2-hd c' + i); h._cv = cv; layer.appendChild(h); hs.push(h);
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
              requestAnimationFrame(() => requestAnimationFrame(() => select(layer, key, cv)));
            };
            const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); changed(); };
            addEventListener('pointermove', mv); addEventListener('pointerup', up);
          });
        }
      }
      const L0 = cv.offsetLeft, T0 = cv.offsetTop, W0 = cv.offsetWidth, H0 = cv.offsetHeight;
      hs.forEach((h, i) => { h.style.left = (i % 2 ? L0 + W0 : L0) + 'px'; h.style.top = (i < 2 ? T0 : T0 + H0) + 'px'; });
    }
    /* RoadView: an empty road to put the widgets on, in the window's greys */
    function drawRoad(cv, w, h) {
      const d = Math.min(2, devicePixelRatio || 1) * K; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
      const cs = getComputedStyle(root), c = n => cs.getPropertyValue('--' + n).trim();
      const light = root.classList.contains('light');
      const sky = g.createLinearGradient(0, 0, 0, h * 0.5); sky.addColorStop(0, light ? '#C9CACD' : '#17171A'); sky.addColorStop(1, light ? '#B4B5B9' : '#222226');
      g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.5);
      g.fillStyle = light ? '#A9AAAE' : '#2A2A2F'; g.fillRect(0, h * 0.5, w, h * 0.5);
      const hx = w * 0.62, hy = h * 0.5;
      g.fillStyle = light ? '#7E7F84' : '#3A3A40';
      g.beginPath(); g.moveTo(hx - 4, hy); g.lineTo(hx + 4, hy); g.lineTo(w * 1.05, h); g.lineTo(w * 0.05, h); g.closePath(); g.fill();
      g.strokeStyle = light ? '#F4F4F5' : '#9B9CA0'; g.lineWidth = 1.5;
      g.setLineDash([]); g.beginPath(); g.moveTo(hx - 3, hy); g.lineTo(w * 0.09, h); g.moveTo(hx + 3, hy); g.lineTo(w * 1.01, h); g.stroke();
      for (let i = 0; i < 9; i++) {
        const a = Math.pow(i / 9, 2), b = Math.pow((i + 0.45) / 9, 2);
        g.lineWidth = 1 + 5 * b; g.beginPath(); g.moveTo(hx + (w * 0.58 - hx) * a, hy + (h - hy) * a); g.lineTo(hx + (w * 0.58 - hx) * b, hy + (h - hy) * b); g.stroke();
      }
    }

    function rebuildView() {
      body.innerHTML = ''; page = E('div'); scroll = null;
      const v = view(cur);
      if (v === 'w') buildWidgets(); else if (v === 'p') buildProfiles(); else buildPages();
    }
    function rebuild() { theme(root); buildHead(); buildBar(); rebuildView(); }
    function go(p) {
      if (p === 'widgets') p = lastW;
      if (p === cur) return;
      const old = cur, same = view(p) === 'w' && view(old) === 'w' && list;
      back.push(old); fwd.length = 0;
      cur = p; if (WPAGES.includes(p)) lastW = p;
      if (same) { buildHead(); switchWidget(old); return; }
      buildHead(); buildBar(); rebuildView();
      body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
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
    const flakes = E('canvas', 'sa-flakes'); root.appendChild(flakes);
    (function snowLoop() {
      const g = flakes.getContext('2d'); let fl = [], w = 0, h = 0;
      function frame() {
        requestAnimationFrame(frame);
        if (!S.Snow || !root.isConnected || root.offsetParent === null) return;
        const r = root.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
        if (Math.round(r.width * dpr) !== w || Math.round(r.height * dpr) !== h) {
          w = flakes.width = Math.round(r.width * dpr); h = flakes.height = Math.round(r.height * dpr);
          fl = Array.from({ length: 40 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: (0.8 + Math.random() * 1.6) * dpr, v: (0.15 + Math.random() * 0.35) * dpr, p: Math.random() * 6 }));
        }
        g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.55)';
        fl.forEach(f => { f.y += f.v; f.p += 0.01; if (f.y > h) { f.y = -4; f.x = Math.random() * w; } g.beginPath(); g.arc(f.x + Math.sin(f.p) * 6 * dpr, f.y, f.r, 0, 7); g.fill(); });
      }
      frame();
    })();

    fit(); rebuild();
    return { S, open, rebuild, setLang, say };
  }
  window.SSApp = { mount, S };
})();
