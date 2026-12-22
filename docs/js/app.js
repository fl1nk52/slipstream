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
    pit: 'PitSettings', safety: 'SafetySettings', wind: 'WindSettings', chat: 'ChatSettings', p2p: 'P2PSettings', stopped: 'StoppedCarSettings', pace: 'PaceSettings', meme: 'MemeSettings' };
  Object.keys(W).forEach(k => S[k] = cls(W[k]));
  S.Obs = cls('ObsSettings'); S.Paints = cls('PaintsSettings');
  S.Colors = Object.assign({}, D.pal[2]);
  S.Hotkeys = ['Ctrl+Shift+L', 'Ctrl+Shift+H', 'Ctrl+Shift+S'];
  S.Language = document.documentElement.lang === 'en' ? 'en' : 'ru';
  if (!S.Font) S.Font = 'Bahnschrift';

  const ru = () => S.Language !== 'en';
  const L = k => { const v = D.loc[k]; return v ? (ru() ? v[0] : v[1]) || v[0] : k; };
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
  function ui() { return S.AppPalette >= 0 && S.AppPalette <= 5 ? D.pal[S.AppPalette] : S.Colors; }
  function theme(el) {
    const c = ui(), row = hex(c.RowBg), head = hex(c.HeaderBg), text = hex(c.Text), dim = hex(c.DimText), raw = hex(c.Accent), Wt = 0xffffff;
    const acc = luma(raw) > 0.62 ? 0x4A4A4E : raw;
    let la = raw; if (luma(la) < 0.35) la = mix(la, Wt, 0.35);
    const v = {
      bg: mix(row, Wt, .03), nav: mix(head, row, .6), card: mix(row, Wt, .08), hov: mix(row, Wt, .13), line: mix(row, Wt, .15),
      k4: mix(row, Wt, .21), k5: mix(row, Wt, .28), k6: mix(row, Wt, .35), acc, acc2: mix(acc, Wt, .3), tx: text, tx2: mix(text, dim, .3),
      tx3: mix(text, dim, .55), dim, pos: hex(c.Positive), swon: raw, knob: luma(raw) > 0.62 ? mix(head, row, .6) : Wt, lacc: la,
    };
    for (const k in v) el.style.setProperty('--' + k, h6(v[k]));
    el.style.setProperty('--font', `"${S.Font}", ${S.Font === 'Bahnschrift' ? '"Barlow Semi Condensed", ' : ''}"Segoe UI", sans-serif`);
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
  const PAGES = ['widgets', 'look', 'colors', '#nav.tools', 'paints', 'obs', '#nav.app', 'hotkeys', 'behaviour', 'updates'];
  const WPAGES = ['standings', 'relative', 'fuel', 'spotter', 'inputs', 'pit', 'safety', 'wind', 'chat', 'p2p', 'stopped', 'pace'];

  function mount(host, hooks = {}) {
    const B = window.SS_BASE || '', V = '?v=202';
    const root = E('div', 'ssapp'); host.appendChild(root);
    const nav = E('div', 'sa-nav'), main = E('div', 'sa-main'), top = E('div', 'sa-top'), page = E('div', 'sa-page');
    main.appendChild(page); root.append(nav, main, top);
    let cur = 'widgets', hidden = false;
    const back = [], fwd = [];

    /* building blocks, same names as in SettingsWindow.cs */
    const changed = () => hooks.changed && hooks.changed(S);
    function note(t) { return E('div', 'sa-note', t); }
    function label(l, d) { const s = E('div', 'sa-lbl'); s.appendChild(E('div', 'sa-l', l)); if (d) s.appendChild(E('div', 'sa-d', d)); return s; }
    function withTip(r, l) { const t = Tip(l); if (t) r.title = t; return r; }
    function Row(l, ctl, d) { const r = E('div', 'sa-row'); r.append(label(l, d), ctl); return withTip(r, l); }
    function group(title) {
      const card = E('div', 'sa-card');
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
    function Common(w) {
      const g = group(L('c.common'));
      g.appendChild(Check(L('c.enabled'), () => w.Enabled, v => { w.Enabled = v; widgetChanged(); }));
      g.appendChild(Row(L('c.scale'), Slider(() => w.Scale, v => w.Scale = v, 0.4, 3, '0.00')));
      if (w !== S.meme) g.appendChild(Row(L('c.bgopacity'), Slider(() => w.BgOpacity, v => w.BgOpacity = v, 0, 1, '0%', true)));
      if (w !== S.spotter && w !== S.meme) g.appendChild(Row(L('c.fontsize'), Number_(() => w.FontSize, v => w.FontSize = v, 8, 28, 1)));
      const al = E('div', 'sa-wrap'); ['al.left', 'al.hcenter', 'al.right', 'al.top', 'al.vcenter', 'al.bottom'].forEach(k => al.appendChild(Btn(L(k), () => hooks.align && hooks.align(cur, k))));
      g.appendChild(Row(L('c.align'), al));
      if (w !== S.meme) g.appendChild(Row(L('mon.row'), Segment([L('mon.free'), L('mon.left'), L('mon.center'), L('mon.right')], Math.max(-1, Math.min(2, w.Monitor)) + 1, i => w.Monitor = i - 1), L('mon.rowd')));
      g.appendChild(Row(L('c.position'), E('div', 'sa-val', 'X ' + Math.round(w.X) + '  Y ' + Math.round(w.Y) + '  ·  ' + Math.round(w.Scale * 100) + '%')));
      g.appendChild(Btn(L('c.resetpos'), () => hooks.reset && hooks.reset(cur)));
      g.appendChild(note(L('c.edithint')));
    }
    const NF = () => [L('nf.0'), L('nf.1'), L('nf.2'), L('nf.3')];
    const DECS = ['0.1', '0.01', '0.001'], RS = [0, .1, .2, .5, 1];
    const RN = () => [L('c.refresh.live'), '0.1 s', '0.2 s', '0.5 s', '1 s'];
    const ri = v => RS.reduce((b, x, i) => Math.abs(x - v) < Math.abs(RS[b] - v) ? i : b, 0);
    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    function TableStyle(w, set) {
      const g = group(L('ts.title'));
      g.appendChild(Segment([L('ts.0'), L('ts.1'), L('ts.2'), L('ts.3')], cl(w.Style, 0, 3), i => { w.Style = i; }));
      g.appendChild(livePrev(set, 230));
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
      widgets() {
        const st = E('div', 'sa-status', ru() ? 'Демо: iRacing не запущен, оверлеи показывают пример гонки' : 'Demo: iRacing is not running, overlays show a sample race');
        page.appendChild(st);
        group(L('st.title')).appendChild(streak());
        const g = group(null);
        ['standings', 'relative', 'fuel', 'pit', 'spotter', 'inputs', 'safety', 'wind', 'stopped', 'p2p', 'pace', 'chat'].forEach(k => {
          const w = S[k];
          const s = sw(() => w.Enabled, v => { w.Enabled = v; widgetChanged(k); });
          const ctl = E('div', 'sa-ctl'); ctl.append(Btn(L('w.setup'), e => { e.stopPropagation(); open(k); }), s);
          const lb = E('div', 'sa-wl'); lb.append(icon(k), label(L('w.' + k), L('wdesc.' + k)));
          const r = E('div', 'sa-row sa-click'); r.append(lb, ctl); r.addEventListener('click', () => s.click());
          g.appendChild(r);
        });
      },
      look() {
        const pg = group(L('lk.app')), pw = E('div', 'sa-wrap');
        pw.appendChild(tile(S.Colors, L('lk.follow'), () => { S.AppPalette = -1; retheme(); }, S.AppPalette < 0));
        [2, 4, 1, 0, 5, 3].forEach(k => pw.appendChild(tile(D.pal[k], L('theme.' + k), () => { S.AppPalette = k; retheme(); }, S.AppPalette === k)));
        pg.append(pw, note(L('lk.appd')));
        const t = group(L('lk.text')), fonts = ['Bahnschrift', 'Segoe UI', 'Roboto', 'Arial', 'Consolas'];
        t.appendChild(Row(L('g.font'), Segment(fonts, Math.max(0, fonts.indexOf(S.Font)), i => { S.Font = fonts[i]; retheme(); }), L('lkd.font')));
        t.appendChild(Row(L('g.language'), Segment(['Русский', 'English'], ru() ? 0 : 1, i => setLang(i ? 'en' : 'ru'))));
      },
      colors() {
        const th = group(L('c.theme')), tp = E('div', 'sa-wrap');
        [2, 4, 1, 0, 5, 3].forEach(k => tp.appendChild(tile(D.pal[k], L('theme.' + k), () => { S.Colors = Object.assign({}, D.pal[k]); hooks.pal && hooks.pal(k); retheme(); })));
        const save = E('div', 'sa-save'), nm = E('input'); nm.value = L('my.default') + ' 1';
        save.append(nm, Btn(L('my.save'), () => say(ru() ? 'В программе палитра сохранится под этим именем' : 'In the app the palette is saved under this name')));
        tp.appendChild(save); th.appendChild(tp);
        const g = group(L('tab.colors')), c = S.Colors;
        [['accent', 'Accent'], ['rowbg', 'RowBg'], ['rowalt', 'RowAltBg'], ['header', 'HeaderBg'], ['player', 'PlayerBg'], ['lapahead', 'LapAheadBg'], ['lapbehind', 'LapBehindBg'],
          ['text', 'Text'], ['dim', 'DimText'], ['pos', 'Positive'], ['neg', 'Negative'], ['purple', 'Purple'], ['pit', 'PitText']]
          .forEach(([k, p]) => g.appendChild(Row(L('col.c.' + k), ColorCtl(() => c[p], v => { c[p] = v; if (S.AppPalette < 0) theme(root); }))));
      },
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
        ['standings', 'relative', 'fuel', 'inputs', 'spotter', 'safety', 'chat'].forEach(k => {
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
        g.appendChild(Check(L('g.demo'), () => S.DemoWhenDisconnected, v => S.DemoWhenDisconnected = v, L('bhd.demo')));
        g.appendChild(Check(L('g.demoalways'), () => S.DemoAlways, v => S.DemoAlways = v, L('bhd.demoalways')));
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
        c.appendChild(livePrev('standings', 230));
        c.appendChild(Order([['Pos', 'col.pos', 'ColPos'], ['Gained', 'col.gained', 'ColGained'], ['Number', 'col.number', 'ColNumber'], ['Country', 'col.country', 'ColCountry'], ['Name', 'col.name', 'ColName'],
          ['Brand', 'col.brand', 'ColBrand'], ['License', 'col.license', 'ColLicense'], ['IRating', 'col.irating', 'ColIRating'], ['IrDelta', 'col.irdelta', 'ColIrDelta'], ['Gap', 'col.gap', 'ColGap'],
          ['Interval', 'col.interval', 'ColInterval'], ['Pace', 'col.pace', 'ColPace'], ['ToMe', 'col.tome', 'ColToMe'], ['Best', 'col.best', 'ColBest'], ['Last', 'col.last', 'ColLast'], ['Laps', 'col.laps', 'ColLaps'],
          ['Stint', 'col.stint', 'ColStint'], ['Pit', 'col.pit', 'ColPit'], ['Tyre', 'col.tyre', 'ColTyre'], ['Flags', 'col.flags', 'ColFlags']], 'ColOrder', s));
        c.appendChild(Check(L('col.tometrend'), () => s.ColToMeTrend, v => s.ColToMeTrend = v));
        MyIr(c, s);
        c.appendChild(Check(L('ir.track'), () => s.IrTrack, v => s.IrTrack = v, L('ir.trackd')));
        const a = group(L('c.anim'));
        a.appendChild(Row(L('c.animdur'), Number_(() => s.AnimDuration, v => s.AnimDuration = v, 0, 2, .05)));
        a.appendChild(Check(L('c.flash'), () => s.PosFlash, v => s.PosFlash = v));
        a.appendChild(Row(L('c.decimals'), Segment(DECS, cl(s.Decimals, 1, 3) - 1, i => s.Decimals = i + 1)));
        a.appendChild(Check(L('c.smooth'), () => s.SmoothTimes, v => s.SmoothTimes = v));
        a.appendChild(Row(L('c.refresh'), Segment(RN(), ri(s.TimeRefresh), i => s.TimeRefresh = RS[i])));
        const h = group(L('c.header'));
        h.appendChild(Check(L('c.showheader'), () => s.ShowHeader, v => s.ShowHeader = v));
        h.appendChild(livePrev(cur, 120));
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
        c.appendChild(livePrev('relative', 230));
        c.appendChild(Order([['Pos', 'col.pos', 'ColPos'], ['Number', 'col.number', 'ColNumber'], ['Country', 'col.country', 'ColCountry'], ['Name', 'col.name'], ['Brand', 'col.brand', 'ColBrand'],
          ['License', 'col.license', 'ColLicense'], ['IRating', 'col.irating', 'ColIRating'], ['IrDelta', 'col.irdelta', 'ColIrDelta'], ['Stint', 'col.stint', 'ColStint'], ['Tyre', 'col.tyre', 'ColTyre'],
          ['Flags', 'col.flags', 'ColFlags'], ['Pace', 'col.pace', 'ColPace'], ['Delta', 'col.delta']], 'ColOrder', s));
        MyIr(c, s);
        c.appendChild(Check(L('ir.track'), () => s.IrTrack, v => s.IrTrack = v, L('ir.trackd')));
        const a = group(L('c.anim'));
        a.appendChild(Row(L('c.animdur'), Number_(() => s.AnimDuration, v => s.AnimDuration = v, 0, 2, .05)));
        a.appendChild(Row(L('c.decimals'), Segment(DECS, cl(s.Decimals, 1, 3) - 1, i => s.Decimals = i + 1)));
        a.appendChild(Check(L('c.smooth'), () => s.SmoothTimes, v => s.SmoothTimes = v));
        a.appendChild(Row(L('c.refresh'), Segment(RN(), ri(s.TimeRefresh), i => s.TimeRefresh = RS[i])));
        const h = group(L('c.header'));
        h.appendChild(Check(L('c.showheader'), () => s.ShowHeader, v => s.ShowHeader = v));
        h.appendChild(livePrev(cur, 120));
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
        const s = S.spotter; Common(s); const radar = s.Style === 4;
        const sg = group(L('sp.style'));
        sg.appendChild(Segment([L('sp.style.3'), L('sp.style.4')], radar ? 1 : 0, i => { s.Style = i ? 4 : 3; hooks.spotter && hooks.spotter(i === 1); rebuild(); }));
        if (radar) sg.appendChild(note(L('sp.radard')));
        const g = group(L('tab.spotter'));
        g.appendChild(Row(L(radar ? 'sp.radar' : 'sp.height'), Number_(() => s.BarHeight, v => s.BarHeight = v, 60, 800, 10)));
        if (!radar) {
          g.appendChild(Row(L('sp.width'), Number_(() => s.BarWidth, v => s.BarWidth = v, 3, 60, 1)));
          g.appendChild(Row(L('sp.spacing'), Number_(() => s.Spacing, v => s.Spacing = v, 20, 2000, 20)));
          g.appendChild(Row(L('sp.share'), Slider(() => s.CarShare || 1 / 3, v => s.CarShare = v, .2, .65, '0%', true), L('spd.share')));
        }
        g.appendChild(Row(L('sp.carlen'), Number_(() => s.CarLengthM, v => s.CarLengthM = v, 3, 6, .1)));
        g.appendChild(Check(L('sp.guides'), () => s.ShowGuides, v => s.ShowGuides = v));
        g.appendChild(Row(L('sp.car'), ColorCtl(() => s.CarColor, v => s.CarColor = v)));
        g.appendChild(Row(L('sp.danger'), ColorCtl(() => s.DangerColor, v => s.DangerColor = v)));
      },
      inputs() {
        const s = S.inputs; Common(s); const g = group(L('tab.inputs'));
        g.appendChild(Check(L('i.replay'), () => s.ShowInReplay, v => s.ShowInReplay = v, L('i.replayd')));
        g.appendChild(Check(L('i.tach'), () => s.ShowTach, v => s.ShowTach = v, L('i.tachd')));
        g.appendChild(Check(L('i.bb'), () => s.ShowBrakeBias, v => s.ShowBrakeBias = v, L('i.bbd')));
        const wp = E('div', 'sa-wrap sa-boxes');
        [['i.trace', 'ShowTrace'], ['i.bars', 'ShowBars'], ['i.clutch', 'ShowClutch'], ['i.steering', 'ShowSteering'], ['i.gear', 'ShowGearSpeed'], ['i.kmh', 'Kmh']].forEach(([k, p]) => wp.appendChild(Box(L(k), () => s[p], v => s[p] = v)));
        g.appendChild(wp);
        g.appendChild(Row(L('i.wheel'), Segment([L('i.wh.round'), L('i.wh.gt')], cl(s.WheelStyle, 0, 1), i => s.WheelStyle = i)));
        g.appendChild(Row(L('i.seconds'), Number_(() => s.TraceSeconds, v => s.TraceSeconds = v, 2, 30, 1)));
        g.appendChild(Row(L('i.tracewidth'), Number_(() => s.TraceWidth, v => s.TraceWidth = v, 60, 1200, 20)));
        g.appendChild(Row(L('i.height'), Number_(() => s.Height, v => s.Height = v, 40, 400, 5)));
        g.appendChild(Row(L('i.throttle'), ColorCtl(() => s.ThrottleColor, v => s.ThrottleColor = v)));
        g.appendChild(Row(L('i.brake'), ColorCtl(() => s.BrakeColor, v => s.BrakeColor = v)));
        g.appendChild(Row(L('i.abs'), ColorCtl(() => s.AbsColor, v => s.AbsColor = v)));
        const sty = [L('i.st.line'), L('i.st.marks'), L('i.st.both')];
        g.appendChild(Row(L('i.absstyle'), Segment(sty, cl(s.AbsStyle, 0, 2), i => s.AbsStyle = i)));
        g.appendChild(Check(L('i.showtc'), () => s.ShowTc, v => s.ShowTc = v));
        g.appendChild(Row(L('i.tc'), ColorCtl(() => s.TcColor, v => s.TcColor = v)));
        g.appendChild(Row(L('i.tcstyle'), Segment(sty, cl(s.TcStyle, 0, 2), i => s.TcStyle = i)));
        g.appendChild(Row(L('i.clutch'), ColorCtl(() => s.ClutchColor, v => s.ClutchColor = v)));
        g.appendChild(Row(L('i.labels'), Segment([L('i.top'), L('i.bottom')], s.BarLabelsTop ? 0 : 1, i => s.BarLabelsTop = i === 0)));
        g.appendChild(Check(L('i.fps'), () => s.ShowFps, v => s.ShowFps = v));
        const tg = group(L('i.tachgroup'));
        tg.appendChild(tachPrev());
        tg.appendChild(Row(L('i.tachstyle'), Segment([L('i.ts.squares'), L('i.ts.strip'), L('i.ts.dots')], cl(s.TachStyle, 0, 2), i => s.TachStyle = i)));
        tg.appendChild(Row(L('i.tachsize'), Slider(() => s.TachSize, v => s.TachSize = v, 0.4, 2.5, '0%', true), L('i.tachsized')));
        tg.appendChild(Check(L('i.tachcustom'), () => s.TachCustom, v => s.TachCustom = v, L('i.tachcustomd')));
        [['low', 'TachLowColor'], ['green', 'TachGreenColor'], ['amber', 'TachAmberColor'], ['red', 'TachRedColor'], ['blink', 'TachBlinkColor'], ['off', 'TachOffColor']]
          .forEach(([k, p]) => tg.appendChild(Row(L('i.tl.' + k), ColorCtl(() => s[p], v => s[p] = v))));
        const sg = group(L('i.shift'));
        sg.appendChild(Check(L('i.shiftglow'), () => s.ShiftGlow, v => s.ShiftGlow = v));
        [['up', 'ShiftUpColor'], ['down', 'ShiftDownColor'], ['fail', 'ShiftFailColor']].forEach(([k, p]) => sg.appendChild(Row(L('i.shift' + k), ColorCtl(() => s[p], v => s[p] = v))));
      },
      pit() {
        const s = S.pit; Common(s); const g = group(L('tab.pit'));
        g.appendChild(Check(L('p.anywhere'), () => s.LimiterAnywhere, v => s.LimiterAnywhere = v));
        g.appendChild(Check(L('i.kmh'), () => s.Kmh, v => s.Kmh = v));
        g.appendChild(note(L('p.help')));
      },
      safety() {
        const s = S.safety; Common(s); const g = group(L('w.safety'));
        g.appendChild(Check(L('sr.details'), () => s.ShowDetails, v => s.ShowDetails = v));
        g.appendChild(Check(L('sr.showfinish'), () => s.ShowFinish, v => s.ShowFinish = v));
        g.appendChild(note(L('sr.help')));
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
        g.appendChild(Check(L('chat.always'), () => s.ShowAlways, v => s.ShowAlways = v));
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
    function widgetChanged(k) { if (k) hooks.widget && hooks.widget(k, S[k].Enabled); else if (WPAGES.includes(cur)) hooks.widget && hooks.widget(cur, S[cur].Enabled); }

    /* ---------- sidebar, top bar, page switching ---------- */
    function rebuild() {
      const y = main.scrollTop;
      theme(root);
      nav.innerHTML = '';
      const logo = E('div', 'sa-logo'); logo.append(E('span', null, 'Slip'), E('b', null, 'Stream')); nav.appendChild(logo);
      const pages = ru() ? PAGES.concat('meme') : PAGES;
      pages.forEach(p => {
        if (p[0] === '#') { nav.appendChild(E('div', 'sa-sec', L(p.slice(1)).toUpperCase())); return; }
        const on = p === cur || (p === 'widgets' && WPAGES.includes(cur));
        const b = E('button', 'sa-nb' + (on ? ' on' : '')); b.type = 'button'; b.title = L('tab.' + p);
        b.append(icon(p), E('span', null, L('tab.' + p))); b.onclick = () => open(p); nav.appendChild(b);
      });
      const lock = Btn(S.Locked ? L('unlock') : L('lock'), () => { S.Locked = !S.Locked; hooks.lock && hooks.lock(!S.Locked); rebuild(); });
      lock.classList.add('sa-big'); if (!S.Locked) lock.classList.add('acc');
      const hide = Btn(L(hidden ? 'showov' : 'hideov'), () => { hidden = !hidden; hooks.hide && hooks.hide(hidden); rebuild(); });
      hide.classList.add('sa-big'); if (hidden) hide.classList.add('acc');
      lock.prepend(glyph(S.Locked ? 'M4.5,7.5 H11.5 V13.5 H4.5 Z M6,7.5 V5 A2.5,2.5 0 0 1 11,4.5' : 'M4.5,7.5 H11.5 V13.5 H4.5 Z M6,7.5 V5 A2,2 0 0 1 10,5 V7.5'));
      hide.prepend(glyph('M1.5,8 C3.5,4.5 12.5,4.5 14.5,8 C12.5,11.5 3.5,11.5 1.5,8 Z M8,6 A2,2 0 1 0 8,10 A2,2 0 1 0 8,6 Z'));
      nav.append(lock, hide);
      top.innerHTML = '';
      top.appendChild(Segment(['RU', 'EN'], ru() ? 0 : 1, i => setLang(i ? 'en' : 'ru')));
      const snow = Btn('❄'); snow.classList.add('sa-snow'); snow.classList.toggle('off', !S.Snow);
      snow.onclick = () => { S.Snow = !S.Snow; snow.classList.toggle('off', !S.Snow); flakes.style.display = S.Snow ? '' : 'none'; };
      top.appendChild(snow);
      page.innerHTML = '';
      header(cur);
      (P[cur] || P.widgets)();
      main.scrollTop = y;
    }
    function open(p) { if (p === cur) return; back.push(cur); fwd.length = 0; cur = p; rebuild(); main.scrollTop = 0; }
    function retheme() { rebuild(); }
    function setLang(l) { S.Language = l; rebuild(); hooks.lang && hooks.lang(l); }
    /* mouse back / forward buttons, like in the app */
    root.addEventListener('mouseup', e => {
      if (e.button === 3 && back.length) { fwd.push(cur); cur = back.pop(); rebuild(); }
      if (e.button === 4 && fwd.length) { back.push(cur); cur = fwd.pop(); rebuild(); }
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

    rebuild();
    return { S, open, rebuild, setLang, say };
  }
  window.SSApp = { mount, S };
})();
