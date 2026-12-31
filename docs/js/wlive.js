/* SlipStream widgets drawn live in the browser.
   A port of the app's own drawing code (UI/StandingsWidget.cs, RelativeWidget.cs, the other widgets, TableSkin.cs,
   Painter.cs, Visuals.cs, Anim.cs) onto <canvas>, fed by a port of its demo race (Sdk/DemoSource.cs) and a
   compact Core/RaceModel.cs. Every setting of the web settings window (js/app.js) is read on every frame,
   so a switch, a column, a colour or the font changes the widget at once, the same way it does in the app.
   SSW.overlay(canvas, key), SSW.preview(canvas, key, maxH), SSW.tach(canvas). */
(function () {
  'use strict';
  const D = window.SS_APP;
  if (!D) return;
  const SS = () => window.SSApp && window.SSApp.S;
  const base = () => window.SS_BASE || '';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  window.SS_TR = window.SS_TR || {};
  const trv = (k, v, lg) => lg === 'ru' ? v[0] || v[1] : lg === 'en' || !window.SS_TR[lg] ? v[1] || v[0] : window.SS_TR[lg]['#' + k] || window.SS_TR[lg][v[1]] || v[1] || v[0];
  const L = k => { const v = D.loc[k]; if (!v) return k; const s = SS(); return trv(k, v, s ? s.Language : 'ru'); };
  const fmt = (s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]);

  /* ---------- colours (Br) ---------- */
  const hex = s => { if (typeof s === 'number') return s; let h = String(s == null ? '' : s).trim().replace('#', ''); if (h.length === 6) h = 'FF' + h; const v = parseInt(h, 16); return isNaN(v) ? 0xFFFFFFFF : v; };
  const ch = (c, s) => (c >>> s) & 255;
  const argb = (a, r, g, b) => (a & 255) * 16777216 + ((r & 255) << 16) + ((g & 255) << 8) + (b & 255);
  const mix = (a, b, t) => { a = hex(a); b = hex(b); const m = s => Math.round(ch(a, s) * (1 - t) + ch(b, s) * t); return argb(m(24), m(16), m(8), m(0)); };
  const luma = c => { c = hex(c); return (0.299 * ch(c, 16) + 0.587 * ch(c, 8) + 0.114 * ch(c, 0)) / 255; };
  const CC = new Map();
  function css(c, op = 1) {
    c = hex(c); const k = c * 1000 + Math.round(op * 999);
    let v = CC.get(k);
    if (!v) { const a = clamp(Math.floor(ch(c, 24) * op), 0, 255) / 255; v = `rgba(${ch(c, 16)},${ch(c, 8)},${ch(c, 0)},${+a.toFixed(3)})`; if (CC.size > 4000) CC.clear(); CC.set(k, v); }
    return v;
  }
  const WHITE = 0xFFFFFFFF, BLACK = 0xFF000000;

  /* ---------- Painter ---------- */
  const mc = document.createElement('canvas').getContext('2d');
  const FAM = {
    'Bahnschrift': '"Bahnschrift","Barlow Semi Condensed","Segoe UI",sans-serif', 'Segoe UI': '"Segoe UI","Noto Sans",Arial,sans-serif',
    'Roboto': 'Roboto,"Segoe UI",sans-serif', 'Arial': 'Arial,Helvetica,sans-serif', 'Consolas': 'Consolas,"Courier New",monospace',
  };
  const AL = 0, AC = 1, AR = 2;
  const P = { c: null, dry: true, fam: FAM.Bahnschrift, cs: 1, px: 1 };
  const WC = new Map(), MC = new Map(), NC = new Map();
  const font = (size, bold) => (bold ? '600 ' : '400 ') + (Math.round(size * 20) / 20) + 'px ' + P.fam;
  function tw(s, size, bold) {
    const f = font(size, bold), k = f + '\u0001' + s;
    let w = WC.get(k);
    if (w === undefined) { mc.font = f; w = mc.measureText(s).width; if (WC.size > 8000) WC.clear(); WC.set(k, w); }
    return w;
  }
  function vm(bold) {
    const k = P.fam + bold;
    let m = MC.get(k);
    if (!m) {
      mc.font = (bold ? '600 ' : '400 ') + '100px ' + P.fam;
      const t = mc.measureText('Hg');
      const a = t.fontBoundingBoxAscent || t.actualBoundingBoxAscent * 1.15, d = t.fontBoundingBoxDescent || t.actualBoundingBoxDescent * 1.4;
      m = { a: a / 100, d: d / 100 }; MC.set(k, m);
    }
    return m;
  }
  if (document.fonts) {
    document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { WC.clear(); MC.clear(); NC.clear(); });
    ['400 13px "Barlow Semi Condensed"', '600 13px "Barlow Semi Condensed"', '400 13px Roboto', '600 13px Roboto'].forEach(f => document.fonts.load(f).catch(() => { }));
  }
  function numeric(s) {
    if (!s || s.length > 24) return false;
    let dig = false, letters = 0;
    for (const c of s) {
      if (c >= '0' && c <= '9') dig = true;
      else if (c === '−' || c === '°' || c === '×') continue;
      else if (c.charCodeAt(0) > 127) return false;
      else if (/[A-Za-z]/.test(c) && ++letters > 3) return false;
    }
    return dig;
  }
  function numL(s, size, bold) {
    const k = font(size, bold) + '\u0002' + s;
    let l = NC.get(k);
    if (l) return l;
    let dw = 0; for (let i = 0; i < 10; i++) dw = Math.max(dw, tw(String(i), size, bold));
    const parts = []; let x = 0, i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c >= '0' && c <= '9') { parts.push([c, x + (dw - tw(c, size, bold)) / 2]); x += dw; i++; continue; }
      let j = i; while (j < s.length && !(s[j] >= '0' && s[j] <= '9')) j++;
      const run = s.slice(i, j); parts.push([run, x]); x += tw(run, size, bold); i = j;
    }
    l = { parts, w: x }; if (NC.size > 4000) NC.clear(); NC.set(k, l); return l;
  }
  P.width = (s, size, bold = false) => !s ? 0 : numeric(s) ? numL(s, size, bold).w : tw(s, size, bold);
  const snap = v => Math.round(v * P.px) / P.px;
  P.text = (s, x, y, w, h, size, col, al = AL, bold = false, clip = false) => {
    if (!s || P.dry) return;
    const c = P.c, m = vm(bold);
    c.font = font(size, bold); c.fillStyle = col;
    const by = snap(y + (h - (m.a + m.d) * size) / 2 + m.a * size);
    if (numeric(s)) {
      const nl = numL(s, size, bold);
      if (!clip || nl.w <= w + 0.5) {
        const nx = snap(al === AL ? x : al === AR ? x + w - nl.w : x + (w - nl.w) / 2);
        for (const [t, px] of nl.parts) c.fillText(t, nx + px, by);
        return;
      }
    }
    let t = s, ww = tw(s, size, bold);
    if (clip && ww > w) {
      let lo = 0, hi = s.length;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (tw(s.slice(0, mid).trimEnd() + '…', size, bold) <= w) lo = mid; else hi = mid - 1; }
      t = s.slice(0, lo).trimEnd() + '…'; ww = tw(t, size, bold);
    }
    c.fillText(t, snap(al === AL ? x : al === AR ? x + w - ww : x + (w - ww) / 2), by);
  };
  /* a single letter centred by its real outline (Painter.Glyph) */
  P.glyph = (s, cx, cy, size, col) => {
    if (P.dry) return;
    const c = P.c; c.font = font(size, true); c.fillStyle = col;
    const t = c.measureText(s);
    c.fillText(s, cx - (t.actualBoundingBoxRight - t.actualBoundingBoxLeft) / 2 + t.actualBoundingBoxLeft, cy + (t.actualBoundingBoxAscent - t.actualBoundingBoxDescent) / 2);
  };
  function rr(c, x, y, w, h, r) { if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  P.rect = (col, x, y, w, h, r = 0) => {
    if (P.dry || w <= 0 || h <= 0) return;
    r *= P.cs; if (r < 0.75) r = 0;
    const c = P.c; c.fillStyle = col;
    if (r > 0) { c.beginPath(); rr(c, x, y, w, h, Math.min(r, w / 2, h / 2)); c.fill(); } else c.fillRect(x, y, w, h);
  };
  P.part = (col, x, y, w, h, r, top) => {
    if (P.dry || w <= 0 || h <= 0) return;
    r = Math.min(r * P.cs, w / 2, h);
    const c = P.c; c.fillStyle = col; c.beginPath();
    if (r < 0.75) c.rect(x, y, w, h); else rr(c, x, y, w, h, top ? [r, r, 0, 0] : [0, 0, r, r]);
    c.fill();
  };
  P.srect = (col, lw, x, y, w, h, r = 0) => { if (P.dry) return; const c = P.c; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); rr(c, x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); c.stroke(); };
  P.ell = (fill, cx, cy, rx, ry, stroke, lw) => {
    if (P.dry) return;
    const c = P.c; c.beginPath(); c.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  };
  P.line = (col, lw, x1, y1, x2, y2, cap) => { if (P.dry) return; const c = P.c; c.strokeStyle = col; c.lineWidth = lw; c.lineCap = cap || 'butt'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  P.poly = (col, pts) => { if (P.dry) return; const c = P.c; c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
  P.clip = (x, y, w, h, r = 0) => { if (P.dry) return; const c = P.c; c.save(); c.beginPath(); if (r > 0) rr(c, x, y, w, h, r); else c.rect(x, y, w, h); c.clip(); };
  P.push = (dx, dy, rot, cx, cy) => { if (P.dry) return; const c = P.c; c.save(); if (rot) { c.translate(cx, cy); c.rotate(rot); c.translate(-cx, -cy); } else c.translate(dx, dy); };
  P.pop = () => { if (!P.dry) P.c.restore(); };
  P.alpha = a => { if (!P.dry) P.c.globalAlpha = a; };
  P.grad = (c1, c2, x, y, w, h) => { if (P.dry) return; const g = P.c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, c1); g.addColorStop(1, c2); P.c.fillStyle = g; P.c.fillRect(x, y, w, h); };
  const IMG = new Map();
  function img(path) {
    let i = IMG.get(path);
    if (!i) { i = new Image(); i.decoding = 'async'; i.src = base() + path; IMG.set(path, i); }
    return i.complete && i.naturalWidth ? i : null;
  }
  P.img = (im, x, y, w, h) => { if (P.dry || !im) return; const c = P.c; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(im, x, y, w, h); };

  /* ---------- Fmt ---------- */
  const Fmt = { ir: 0, lic: 0, neutral: 'ru' };
  Fmt.use = (i, l, n) => { Fmt.ir = clamp(i | 0, 0, 2); Fmt.lic = clamp(l | 0, 0, 2); Fmt.neutral = n || ''; };
  const p2 = (v, dec) => { const s = v.toFixed(dec); return (v < 10 ? '0' : '') + s; };
  Fmt.lap = t => { if (!(t > 0)) return ''; const m = Math.floor(t / 60), s = t - m * 60; return m > 0 ? m + ':' + p2(s, 3) : s.toFixed(3); };
  Fmt.gap = (s, laps, dec = 2) => {
    if (laps > 0) return '+' + laps + 'L';
    if (isNaN(s)) return '';
    dec = clamp(dec, 1, 3);
    if (s < 60) return s.toFixed(dec);
    const m = Math.floor(s / 60); return m + ':' + p2(s - m * 60, Math.max(1, dec - 1));
  };
  Fmt.delta = (s, dec = 1) => {
    if (isNaN(s)) return '';
    dec = clamp(dec, 1, 3);
    const r = Math.round(s * 10 ** dec) / 10 ** dec, a = Math.abs(r);
    return (r > 0 ? '+' : r < 0 ? '-' : '') + a.toFixed(a >= 100 ? 1 : dec);
  };
  Fmt.clock = (sec, hours = true) => {
    if (sec < 0 || isNaN(sec) || sec > 3600 * 72) return '--:--';
    const s = Math.floor(sec), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60, z = n => String(n).padStart(2, '0');
    return hours || h > 0 ? `${h}:${z(m)}:${z(ss)}` : `${m}:${z(ss)}`;
  };
  Fmt.tod = sec => { const s = Math.floor(sec), z = n => String(n).padStart(2, '0'); return z(Math.floor(s / 3600) % 24) + ':' + z(Math.floor(s / 60) % 60); };
  Fmt.irs = ir => ir <= 0 ? '' : Fmt.ir === 1 ? String(ir) : Fmt.ir === 2 ? Math.floor(ir / 1000) + 'k' : (ir / 1000).toFixed(1) + 'k';
  Fmt.irW = () => Fmt.ir === 2 ? 2.1 : 2.9;
  Fmt.licW = () => Fmt.lic === 1 ? 1.8 : Fmt.lic === 2 ? 2.6 : 3.4;
  Fmt.f1 = v => v.toFixed(1);
  Fmt.license = lic => {
    if (!lic) return '';
    const p = lic.split(' ');
    if (p.length === 2 && !isNaN(parseFloat(p[1]))) { const srs = (Math.floor(parseFloat(p[1]) * 10) / 10).toFixed(1); return Fmt.lic === 1 ? p[0] : Fmt.lic === 2 ? srs : p[0] + ' ' + srs; }
    return Fmt.lic === 2 ? '' : lic;
  };
  Fmt.name = (d, f) => {
    const n = d.name || ''; if (!f) return n;
    const p = n.split(' ').filter(Boolean); if (p.length < 2) return n;
    const first = p[0]; let last = p[p.length - 1];
    if (p.length > 2 && /\d/.test(last[0])) last = p[p.length - 2];
    if (f === 1) return first[0] + '. ' + p.slice(1).join(' ');
    if (f === 2) return first + ' ' + last[0] + '.';
    if (f === 3) return p.slice(1).join(' ');
    return n;
  };

  /* ---------- Visuals ---------- */
  const ISO = {
    'Russia': 'ru', 'Germany': 'de', 'Italy': 'it', 'France': 'fr', 'Czech Republic': 'cz', 'Norway': 'no', 'Poland': 'pl', 'Brazil': 'br', 'Spain': 'es', 'United Kingdom': 'gb',
    'Denmark': 'dk', 'Japan': 'jp', 'Ukraine': 'ua', 'Sweden': 'se', 'Croatia': 'hr', 'Portugal': 'pt', 'Austria': 'at', 'Belarus': 'by', 'USA': 'us', 'Finland': 'fi',
    'Netherlands': 'nl', 'Kazakhstan': 'kz', 'Turkey': 'tr', 'Mexico': 'mx',
  };
  function flag(country, x, y, w, h) {
    if (!country) return;
    if (country === 'Neutral' && Fmt.neutral) country = Fmt.neutral === 'by' ? 'Belarus' : 'Russia';
    const iso = ISO[country], im = iso && img('assets/flags/' + iso + '.png');
    if (!im) { P.rect(css(0xFF3A3936), x, y, w, h, 1.5); return; }
    P.clip(x, y, w, h, 1.5); P.img(im, x, y, w, h); P.pop();
  }
  const BRANDS = [['porsche', 'POR', 'porsche'], ['ferrari', 'FER', 'ferrari'], ['bmw', 'BMW', 'bmw'], ['mercedesamg', 'MB', 'mercedes-benz'], ['amg', 'MB', 'mercedes-benz'],
    ['mercedes', 'MB', 'mercedes-benz'], ['audi', 'AUDI', 'audi'], ['lamborghini', 'LAM', 'lamborghini'], ['mclaren', 'McL', 'mclaren'], ['aston', 'AMR', 'aston-martin'],
    ['amvantage', 'AMR', 'aston-martin'], ['corvette', 'CHV', 'chevrolet'], ['chevrolet', 'CHV', 'chevrolet'], ['c8r', 'CHV', 'chevrolet'], ['ford', 'FORD', 'ford'], ['dallara', 'DAL', 'dallara']];
  function brandBadge(d, x, y, w, h) {
    const p = (d.path + ' ' + d.car).toLowerCase().replace(/[- ]/g, '');
    const b = BRANDS.find(b => p.includes(b[0])) || ['', d.car.slice(0, 3).toUpperCase(), ''];
    const im = b[2] && img('assets/brands/' + b[2] + '.png');
    if (im) {
      const ar = im.naturalWidth / Math.max(1, im.naturalHeight);
      let iw = w, ih = w / ar; if (ih > h) { ih = h; iw = h * ar; }
      if (onLight() && !P.dry) { P.c.save(); P.c.filter = 'invert(1)'; P.img(im, snap(x + (w - iw) / 2), snap(y + (h - ih) / 2), iw, ih); P.c.restore(); return; }
      P.img(im, snap(x + (w - iw) / 2), snap(y + (h - ih) / 2), iw, ih); return;
    }
    if (!P.dry && b[2]) return; /* logo still loading */
    P.text(b[1], x, y, w, h, h * 0.6, css(onLight() ? 0xFF2A2B2E : 0xFFE6E6E6), AC, true);
  }
  function licenseBadge(d, x, y, w, h, st, fs) {
    let c = d.licColor; const t = Fmt.license(d.lic);
    if (!t) return;
    const cls = d.lic[0];
    if (cls === 'P') c = 0xFF1B1B1B; else if (cls === 'A') c = 0xFF1957C2; else if (cls === 'B') c = 0xFF1E8A3C; else if (cls === 'R') c = 0xFFC2303A;
    if (framed(st)) {
      const pro = cls === 'P', cs = SS().Colors;
      if (st === GLASS) pill(pro ? css(cs.Text, 0.16) : css(c, 0.34), x, y + 2, w, h - 4);
      P.text(t, x, y, w, h, st === GLASS ? h * 0.5 : Math.min(h * 0.56, fs * 0.95), css(pro ? cs.DimText : soft(c)), AC, true); return;
    }
    P.rect(css(c), x, y + 2, w, h - 4, 3);
    P.text(t, x, y, w, h, h * 0.52, luma(c) > 0.6 ? css(0xFF111111) : css(WHITE), AC, true);
  }
  function tyreBadge(compound, cx, cy, size, alpha = 1) {
    const wet = compound === 1, letter = wet ? 'W' : 'D', col = wet ? 0xFF3D9BFF : 0xFFE8E8E8;
    const r = size / 2, th = Math.max(1.2, size * 0.14);
    P.ell(css(0xFF101114, 0.85 * alpha), cx, cy, r - th / 2, r - th / 2, css(col, alpha), th);
    P.glyph(letter, cx, cy, size * 0.56, css(col, alpha));
  }
  function carFlag(f, x, y, s) {
    const w = s * 1.3;
    if (f === 'black') { P.rect(css(BLACK), x, y, w, s); P.srect(css(0xFFBBBBBB), 1, x, y, w, s); }
    else if (f === 'repair') { P.rect(css(BLACK), x, y, w, s); P.srect(css(0xFFBBBBBB), 1, x, y, w, s); P.ell(css(0xFFFF8C00), x + w / 2, y + s / 2, s * 0.32, s * 0.32); }
    else if (f === 'furled') { P.rect(css(WHITE), x, y, w, s); P.srect(css(0xFFBBBBBB), 1, x, y, w, s); P.poly(css(BLACK), [x + w, y, x + w, y + s, x, y + s]); }
    else if (f === 'blue') { P.rect(css(0xFF1565C0), x, y, w, s); P.line(css(0xFFFFD600), s * 0.22, x, y + s, x + w, y); }
  }

  /* ---------- TableSkin (2.10: Classic 0, Cards 1, Broadcast 2, Big 3, Glass 5, Distance 6) ---------- */
  const CLASSIC = 0, CARDS = 1, BROADCAST = 2, BIG = 3, GLASS = 5, DISTANCE = 6, CARD_R = 6;
  const tclamp = s => [0, 1, 2, 3, 5, 6].indexOf(s | 0) < 0 ? 0 : s | 0;
  const framed = st => st === BIG || st === GLASS || st === DISTANCE;
  const rowGap = (st, fs) => st === CARDS ? Math.max(2, Math.round(fs * 0.22)) : st === BROADCAST || st === DISTANCE ? 1 : 0;
  const ownExtra = (st, fs) => st === BIG ? Math.round(fs * 0.75) : 0;
  const ownName = (st, fs) => st === BIG ? fs * 1.25 : fs;
  const on = c => luma(c) > 0.55 ? css(0xFF0B0E13) : css(WHITE);
  const readable = c => onLight() ? vivid(hex(c)) : luma(c) < 0.45 ? mix(c, WHITE, 0.45) : hex(c);
  const soft = c => onLight() ? vivid(hex(c)) : mix(c, WHITE, luma(c) < 0.45 ? 0.6 : 0.3);
  function slab(col, x, y, w, h, left, right) { P.poly(col, [x + left, y, x + w, y, x + w - right, y + h, x, y + h]); }
  function pill(col, x, y, w, h) { if (w > 0 && h > 0) P.rect(col, x, y, w, h, h / 2); }
  /* the condensed display font, centred by the height of its digits; made smaller when too wide; returns the width */
  const DISP = '"SlipStream Display","Barlow Semi Condensed","Bahnschrift",sans-serif';
  let capK = 0;
  P.disp = (s, x, y, w, h, size, col, al = AC) => {
    const f = sz => '400 ' + (Math.round(sz * 20) / 20) + 'px ' + DISP;
    mc.font = f(size); let ww = mc.measureText(s).width;
    if (ww > w && ww > 0) { size *= w / ww; mc.font = f(size); ww = mc.measureText(s).width; }
    if (P.dry) return ww;
    if (!capK) { mc.font = f(100); const m = mc.measureText('0'); capK = (m.actualBoundingBoxAscent || 70) / 100; if (!(document.fonts && document.fonts.check('10px "SlipStream Display"'))) setTimeout(() => capK = 0, 500); }
    const c = P.c; c.font = f(size); c.fillStyle = col;
    c.fillText(s, snap(al === AL ? x : al === AR ? x + w - ww : x + (w - ww) / 2), snap(y + (h + capK * size) / 2));
    return ww;
  };
  /* your own row in the Big look: the palette turned inside out, the text colour is the plate */
  const INV = new Map();
  function inverted(c) {
    const k = [c.Text, c.RowBg, c.Positive, c.Negative, c.Purple, c.PitText, c.Accent].join('|');
    let i = INV.get(k); if (i) return i;
    const t = hex(c.Text), r = hex(c.RowBg), toLight = luma(t) > 0.5;
    const deep = (s, onL) => mix(hex(s), toLight ? BLACK : WHITE, toLight ? onL : 0.45);
    i = Object.assign({}, c, { Text: r, RowBg: t, RowAltBg: t, HeaderBg: t, PlayerBg: t, DimText: mix(t, r, 0.62), Positive: deep(c.Positive, 0.42), Negative: deep(c.Negative, 0.2), Purple: deep(c.Purple, 0.3), PitText: deep(c.PitText, 0.42) });
    if (INV.size >= 8) INV.clear(); INV.set(k, i); return i;
  }
  const TS = {
    panel(st, cs, bg, y, w, h, cr) {
      if (framed(st)) return;
      if (st === CARDS) P.rect(css(cs.HeaderBg, bg), 0, y, w, h, CARD_R);
      else if (st === BROADCAST) P.rect(css(cs.HeaderBg, bg), 0, y, w, h);
      else P.rect(css(cs.HeaderBg, bg), 0, y, w, h, cr);
    },
    edge(st, cs, y, w, h) { if (st === BROADCAST) P.rect(css(cs.Accent), 0, y, w, 2); },
    label(st, color, s, x, y, w, h, size) {
      if (framed(st)) { P.text(s, x, y, w, h, size, css(readable(color)), AC, true); return; }
      if (st === BROADCAST) slab(css(color), x, y + h * 0.2, w, h * 0.64, h * 0.16, h * 0.16);
      else P.rect(css(color), x, y + h * 0.18, w, h * 0.64, 3);
      P.text(s, x, y, w, h, size, on(color), AC, true);
    },
    classHeader(st, cs, bg, color, name, y, w, h, fs) {
      let size = fs * 0.9, t = P.width(name, size, true);
      if (st === BROADCAST) {
        const sk = h * 0.3, cw = t + 16 + sk;
        P.rect(css(mix(cs.HeaderBg, color, 0.24), bg), 0, y, w, h);
        slab(css(color), 0, y, cw, h, 0, sk);
        P.text(name, 8, y, t + 2, h, size, on(color), AL, true);
        return cw + 8;
      }
      if (st === BIG) { t = P.disp(name, 8, y, w, h, fs * 1.55, css(readable(color)), AL); P.rect(css(color), 8, y + h - 2, t, 2); return 8 + t + fs; }
      if (st === DISTANCE) { t = P.disp(name, 8, y, w, h, fs * 1.4, css(readable(color)), AL); return 8 + t + fs; }
      if (st === GLASS) {
        size = fs * 0.85; t = P.width(name, size, true) + 16;
        pill(css(color, 0.28), 6, y + 3, t, h - 6);
        P.text(name, 6, y, t, h, size, css(soft(color)), AC, true);
        return 6 + t + 10;
      }
      const r = st === CARDS ? CARD_R : 3, cw = t + (st === CARDS ? 18 : 14);
      P.rect(css(cs.HeaderBg, bg), 0, y, w, h, r); P.rect(css(color), 0, y, cw, h, r);
      P.text(name, 0, y, cw, h, size, on(color), AC, true);
      return cw + 10;
    },
    row(st, cs, bg, even, y, w, h) {
      if (framed(st)) return;
      if (st === CARDS) P.rect(css(mix(cs.RowBg, cs.Text, 0.06), bg), 0, y, w, h, CARD_R);
      else if (st === BROADCAST) P.rect(css(cs.RowBg, bg), 0, y, w, h);
      else P.rect(css(even ? cs.RowBg : cs.RowAltBg, bg), 0, y, w, h);
    },
    player(st, cs, bg, y, w, h) {
      if (st === CARDS) { P.rect(css(cs.PlayerBg, bg), 0, y, w, h, CARD_R); P.srect(css(cs.Accent), 1.5, 0.75, y + 0.75, w - 1.5, h - 1.5, Math.max(0, CARD_R * P.cs - 0.75)); }
      else if (st === BROADCAST) { P.rect(css(cs.PlayerBg, bg), 0, y, w, h); P.rect(css(cs.Accent), 0, y + h - 2, w, 2); }
      else if (st === BIG) P.rect(css(cs.RowBg), 0, y + 1, w, h - 2, 5);
      else if (st === GLASS) { P.rect(css(cs.Text, 0.2), 0.5, y + 1.5, w - 1, h - 3, (h - 3) / 2); P.srect(css(cs.Text, 0.4), 1, 0.5, y + 1.5, w - 1, h - 3, (h - 3) / 2); }
      else if (st === DISTANCE) { P.rect(css(cs.PlayerBg), 0, y, w, h, 4); P.rect(css(cs.Accent), 0, y + 3, 3, h - 6, 1.5); }
      else P.rect(css(cs.PlayerBg, bg), 0, y, w, h);
    },
    /* a car you lapped (lapsMe false) or one that laps you */
    tint(st, cs, bg, lapsMe, y, w, h) {
      const color = lapsMe ? cs.LapBehindBg : cs.LapAheadBg;
      if (st === BIG) P.rect(css(lapsMe ? (cs.LapBehindText || 0xFF8FD3FF) : (cs.LapAheadText || 0xFFFF8A80)), 0, y + 4, 3, h - 8);
      else if (st === GLASS) pill(css(color, 0.75), 0, y + 1, w, h - 2);
      else if (st === DISTANCE) return;
      else TS.fill(st, css(color, bg), y, w, h);
    },
    fill(st, b, y, w, h) {
      if (st === GLASS) pill(b, 0, y + 1, w, h - 2);
      else if (st === BIG) P.rect(b, 0, y + 1, w, h - 2, 5);
      else if (st === DISTANCE) P.rect(b, 0, y, w, h, 4);
      else P.rect(b, 0, y, w, h, st === CARDS ? CARD_R : 0);
    },
    mark(st, cs, bg, color, me, y, h) {
      if (st === CARDS) P.rect(css(color), 2.5, y + Math.round(h * 0.22), 2.5, h - 2 * Math.round(h * 0.22), 1.5);
      else if (framed(st)) P.rect(css(color), 3, y + Math.round(h * 0.25), 2.5, h - 2 * Math.round(h * 0.25), 1.25);
      else { P.rect(css(color), 0, y, 4, h); if (me && st === CLASSIC) P.rect(css(cs.Accent, bg), 4, y, 2, h); }
    },
    posSlab(color, alpha, pos, x, y, w, h, size, classColor) {
      const sk = Math.round(h * 0.2), first = x <= 8.5, x0 = first ? 4 : x, x1 = x + w, xs = first && classColor ? 0 : x0;
      slab(css(color, alpha), xs, y, x1 - xs, h, first ? 0 : sk, sk);
      P.text(pos, x0, y, x1 - x0 - (first ? sk / 2 : 0), h, size, on(color), AC, true);
    },
    /* position in the looks on one panel; cls = in the class colour (Relative) */
    pos(st, cs, s, color, cls, me, alpha, x, y, w, h, fs) {
      if (st !== GLASS) { P.disp(s, x, y, w, h, fs * (st === DISTANCE ? 1.5 : me ? 2.2 : 1.6), css(cls ? readable(color) : cs.Text, alpha), AC); return; }
      const d = h - 7, pw = Math.min(w, Math.max(d, fs * 1.75));
      if (cls || me) pill(cls ? css(color, 0.92 * alpha) : css(cs.Text, alpha), x + (w - pw) / 2, y + 3.5, pw, d);
      P.text(s, x, y, w, h, fs * 0.88, cls ? on(color) : me ? css(cs.RowBg) : css(cs.Text, alpha), AC, true);
    },
    /* Distance: bar from the right edge, full at your bumper, almost nothing 15 s away; lap <0 lapped, >0 laps you */
    nearBar(cs, sec, lap, y, w, h) {
      if (isNaN(sec)) return;
      const near = Math.abs(sec), bw = Math.round(w * clamp(1 - near / 15, 0.04, 1));
      const b = lap === 0 ? css(cs.Text, near < 1.5 ? 0.2 : 0.11) : css(mix(lap < 0 ? cs.LapAheadBg : cs.LapBehindBg, cs.Text, 0.12), 0.9);
      P.rect(b, w - bw, y + 1, bw, h - 2, 4);
    },
    /* the whole table on one panel (Big, Glass, Distance); the panel goes under what the table drew */
    frame(st, cs, bg, table) {
      if (!framed(st)) return table();
      const pad = st === GLASS ? 6 : 4;
      P.push(pad, pad); const r = table(); P.pop();
      const W = r[0] + 2 * pad, H = r[1] + 2 * pad;
      if (!P.dry) {
        const c = P.c; c.save(); c.globalCompositeOperation = 'destination-over';
        if (st === GLASS) {
          const row = hex(cs.RowBg), text = hex(cs.Text);
          P.srect(css(cs.Text, 0.2), 1, 0.5, 0.5, W - 1, H - 1, 11.5);
          const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(mix(row, text, onLight() ? 0 : 0.13), bg * 0.94)); g.addColorStop(1, css(mix(row, text, 0.04), bg * 0.94));
          c.fillStyle = g; c.beginPath(); rr(c, 0, 0, W, H, 12); c.fill();
        } else P.rect(css(cs.RowBg, bg), 0, 0, W, H, 6);
        c.restore();
      }
      return [W, H, r[2]];
    },
    slabColor: (cs, me) => me ? hex(cs.Accent) : mix(cs.HeaderBg, cs.Text, 0.18),
  };

  /* ---------- animation helpers (UI/Anim.cs) ---------- */
  let NOW = 0;
  function RowAnim() {
    const m = new Map(); let pitch = -1;
    const o = { dur: 0.35, flash: true, active: false };
    const cur = s => { if (o.dur <= 0) return s.to; const k = clamp((NOW - s.t0) / o.dur, 0, 1); return s.from + (s.to - s.from) * (1 - (1 - k) ** 3); };
    o.begin = p => { if (p !== pitch) { m.clear(); pitch = p; } o.active = false; };
    o.y = (id, target, pos) => {
      let s = m.get(id);
      if (!s) { s = { from: target, to: target, t0: -9, pos, fl: -99, sign: 0 }; m.set(id, s); }
      if (s.to !== target) { s.from = cur(s); s.to = target; s.t0 = NOW; }
      if (pos && s.pos && pos !== s.pos) { s.sign = pos < s.pos ? 1 : -1; s.fl = NOW; }
      s.pos = pos;
      const v = cur(s); if (Math.abs(v - s.to) > 0.01) o.active = true; return v;
    };
    o.flashOf = id => {
      const s = m.get(id); if (!s || !o.flash) return [0, 0];
      const k = (NOW - s.fl) / Math.max(0.6, o.dur * 3);
      if (k < 0 || k >= 1) return [0, 0];
      o.active = true; return [1 - k, s.sign];
    };
    return o;
  }
  const SLOT = { accent: 'Accent', rowbg: 'RowBg', rowalt: 'RowAltBg', header: 'HeaderBg', player: 'PlayerBg', lapahead: 'LapAheadBg', lapbehind: 'LapBehindBg', lapaheadt: 'LapAheadText', lapbehindt: 'LapBehindText', pit: 'PitText', text: 'Text', dim: 'DimText', pos: 'Positive', neg: 'Negative', purple: 'Purple', warn1: 'Warn1', warn2: 'Warn2', active: 'Active', recharge: 'Recharge' };
  /* WidgetColors.Effective: the palette with this widget's own colours on top, cached per (own, palette) */
  function EF(w, c) {
    const o = w && w.Own; if (!o) return c;
    if (w._pc && w._po === o && w._pf === c) return w._pc;
    const d = Object.assign({}, c); for (const k in o) if (SLOT[k]) d[SLOT[k]] = o[k];
    Object.defineProperty(w, '_pc', { value: d, writable: true, configurable: true }); Object.defineProperty(w, '_po', { value: o, writable: true, configurable: true }); Object.defineProperty(w, '_pf', { value: c, writable: true, configurable: true });
    return d;
  }
  const onLight = () => luma(hex(SS().Colors.RowBg)) > 0.5;
  const inkC = () => onLight() ? 0xFF000000 : 0xFFFFFFFF;
  function vivid(c) {
    if (!onLight()) return c;
    const l = luma(c);
    return l > 0.38 ? mix(c, 0xFF0A0A0B, Math.min(0.72, 1 - 0.38 / l)) : c;
  }
  function Smoother() {
    const m = new Map(); const o = { tau: 0.5, hold: 0.2 };
    o.get = (id, chn, v, jump = 3) => {
      if (isNaN(v)) return v;
      const k = id * 4 + chn; let s = m.get(k);
      if (!s || Math.abs(v - s.target) > jump) { s = { shown: v, target: v, taken: NOW, last: NOW }; m.set(k, s); return v; }
      if (NOW - s.taken >= o.hold) { s.target = v; s.taken = NOW; }
      const dt = Math.max(0, NOW - s.last); s.last = NOW;
      s.shown = o.tau > 0 ? s.shown + (s.target - s.shown) * (1 - Math.exp(-dt / o.tau)) : s.target;
      return s.shown;
    };
    return o;
  }
  const order = (saved, defs) => {
    const list = [];
    (saved || '').split(',').forEach(p => { const d = defs.find(x => x.toLowerCase() === p.trim().toLowerCase()); if (d && !list.includes(d)) list.push(d); });
    defs.forEach((k, i) => {
      if (list.includes(k)) return;
      let at = 0; for (let j = i - 1; j >= 0; j--) { const idx = list.indexOf(defs[j]); if (idx >= 0) { at = idx + 1; break; } }
      list.splice(at, 0, k);
    });
    return list;
  };

  /* ---------- the demo race (Sdk/DemoSource.cs) ---------- */
  const R = (function () {
    let seed = 7;
    const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const FIRST = ['Max', 'Lewis', 'Charles', 'Lando', 'Oscar', 'George', 'Carlos', 'Fernando', 'Sergio', 'Pierre', 'Esteban', 'Yuki', 'Alex', 'Daniel', 'Kevin', 'Nico', 'Valtteri', 'Zhou', 'Logan', 'Liam', 'Ollie', 'Felipe', 'Mika', 'Kimi', 'Jenson', 'Rubens', 'Juan', 'Ayrton', 'Alain', 'Niki', 'Dmitry', 'Ivan'];
    const LAST = ['Petrov', 'Schmidt', 'Rossi', 'Dubois', 'Novak', 'Hansen', 'Kowalski', 'Silva', 'Garcia', 'Smith', 'Jensen', 'Ivanov', 'Tanaka', 'Moreau', 'Kuznetsov', 'Fischer', 'Bianchi', 'Lindqvist', 'Horvat', 'Nowak', 'Costa', 'Muller', 'Sokolov', 'Baker', 'Virtanen', 'Weber', 'Ricci', 'Meyer', 'Popov', 'Andersen', 'Kaya', 'Lopez'];
    const CTRY = ['Russia', 'Germany', 'Italy', 'France', 'Czech Republic', 'Norway', 'Poland', 'Brazil', 'Spain', 'United Kingdom', 'Denmark', 'Russia', 'Japan', 'France', 'Ukraine', 'Germany', 'Italy', 'Sweden', 'Croatia', 'Poland', 'Portugal', 'Austria', 'Belarus', 'USA', 'Finland', 'Germany', 'Italy', 'Netherlands', 'Kazakhstan', 'Denmark', 'Turkey', 'Mexico'];
    const CLS = [
      { id: 1, name: 'LMP2', color: 0xFF2F80ED, lap: 128.5, cars: ['Dallara P217'], paths: ['dallarap217'], n: 6 },
      { id: 2, name: 'GTE', color: 0xFFF2C94C, lap: 136.2, cars: ['Ferrari 488 GTE', 'Porsche 911 RSR', 'BMW M8 GTE', 'Corvette C8.R', 'Ford GT'], paths: ['ferrari488gte', 'porsche991rsr', 'bmwm8gte', 'c8rvettegte', 'fordgt2017'], n: 10 },
      { id: 3, name: 'GT3', color: 0xFFEB5757, lap: 140.8, cars: ['Mercedes AMG GT3', 'Audi R8 GT3', 'Lamborghini Huracan', 'McLaren 720S GT3', 'Aston Martin Vantage', 'Porsche 911 GT3 R'], paths: ['mercedesamgevogt3', 'audir8lmsevo2gt3', 'lamborghinievogt3', 'mclaren720sgt3', 'amvantage4gt3', 'porsche992rgt3'], n: 12 },
    ];
    const LICS = ['A 4.12', 'A 2.87', 'B 3.45', 'B 1.92', 'C 3.10', 'D 2.40', 'P 4.99', 'A 1.05', 'B 4.70', 'C 2.15'];
    const LICC = [0xFF0153DB, 0xFF0153DB, 0xFF00C702, 0xFF00C702, 0xFFFEEC04, 0xFFFC8A27, 0xFF7B1FA2, 0xFF0153DB, 0xFF00C702, 0xFFFEEC04];
    const T = { time: 540, track: 'Circuit de Spa-Francorchamps', config: 'Grand Prix Pits', len: 7004, air: 24.6, trk: 33.9, hum: 0.55, bb: 54.5, fuel: 38, cars: [] };
    const cars = T.cars;
    let idx = 0;
    CLS.forEach((cd, c) => {
      for (let k = 0; k < cd.n; k++, idx++) {
        const lic = (idx * 3) % LICS.length, car = k % cd.cars.length;
        const d = {
          name: FIRST[(idx * 7 + 3) % 32] + ' ' + LAST[(idx * 11 + 5) % 32], number: String((idx * 37 + 11) % 99 + 1), classId: cd.id, className: cd.name, classColor: cd.color, estLap: cd.lap,
          ir: 900 + Math.floor(rnd() * 5200), lic: LICS[lic], licColor: LICC[lic], car: cd.cars[car], path: cd.paths[car], country: CTRY[(idx * 5 + 1) % 32],
        };
        cars.push({ i: idx, d, pace: cd.lap * (1 + rnd() * 0.025), prog: -(idx * 0.012) - c * 0.02, nextPit: 5 + Math.floor(rnd() * 5), grid: k + 1, lapStart: 0, pitUntil: 0, last: 0, best: 0, pitEnter: -1, pitDur: 0, pitLap: -1, stint: 0, wasPit: false, flag: '', tyre: idx % 5 === 2 ? 1 : 0 });
      }
    });
    const me = cars[9];
    me.d.name = 'You Driver'; me.d.lic = 'D 1.89'; me.d.licColor = 0xFFFC8A27;
    cars.forEach(c => { c.prog += T.time / c.pace; c.lapStart = T.time - (c.prog - Math.floor(c.prog)) * c.pace; });
    cars[cars.length - 1].prog -= 1.25; cars[cars.length - 2].prog -= 1.1; cars[0].prog += 0.75;
    const burns = [2.91, 2.84, 2.88, 2.79, 2.86];
    let lastBurnStart = T.fuel, myLap = Math.floor(me.prog);
    T.player = me; T.burns = burns;
    T.step = dt => {
      dt = Math.min(0.25, Math.max(0, dt));
      T.time += dt; const time = T.time;
      for (const c of cars) {
        const inPit = time < c.pitUntil, sf = inPit ? 0.18 : 1 + Math.sin(time * 0.21 + c.i) * 0.01, before = c.prog;
        c.prog += dt / c.pace * sf;
        if (Math.floor(c.prog) > Math.floor(before) && c.prog > 0) {
          const lt = time - c.lapStart;
          if (c.lapStart > 0 && lt > 60 && before > 1) c.last = lt;
          if (c.last > 0 && (c.best <= 0 || c.last < c.best)) c.best = c.last;
          c.lapStart = time;
          const lapNow = Math.floor(c.prog);
          if (lapNow >= c.nextPit && c !== me) { c.pitUntil = time + 28 + Math.floor(rnd() * 12); c.nextPit = lapNow + 9 + Math.floor(rnd() * 4); }
        }
        const lap = Math.max(0, Math.floor(c.prog));
        c.inPit = time < c.pitUntil;
        if (c.inPit && !c.wasPit) { c.pitEnter = time; c.pitLap = lap; }
        if (!c.inPit && c.wasPit) { c.pitDur = time - c.pitEnter; c.pitEnter = -1; c.stint = lap; }
        c.wasPit = c.inPit;
        c.pitTimer = c.inPit ? time - c.pitEnter : c.pitDur;
        c.pct = c.prog >= 0 ? c.prog - Math.floor(c.prog) : 1 + (c.prog % 1);
        if (c.pct >= 1) c.pct = 0;
        c.lap = lap;
        if (c.best <= 0 && lap > 1) c.best = c.pace;
        if (c.last <= 0 && lap > 1) c.last = c.pace + 0.4;
        c.flag = '';
      }
      const ph = Math.floor(time / 20) % 4;
      if (ph === 1) cars[3].flag = 'black'; if (ph === 2) cars[14].flag = 'repair'; if (ph === 3) cars[21].flag = 'furled';
      cars[25].flag = 'blue';
      T.remain = Math.max(0, 2700 - time);
      T.tod = 14 * 3600 + 25 * 60 + time;
      /* the player's car: fuel, inputs, wind, spotter */
      const pp = me.pct;
      const burn = 2.85 + Math.sin(time * 0.05) * 0.15;
      T.fuel -= dt / me.pace * burn; if (T.fuel < 3) { T.fuel = 98; lastBurnStart = T.fuel; }
      if (Math.floor(me.prog) > myLap) { myLap = Math.floor(me.prog); const used = lastBurnStart - T.fuel; if (used > 0.5 && used < 6) { burns.push(used); if (burns.length > 20) burns.shift(); } lastBurnStart = T.fuel; }
      const a = pp * Math.PI * 22;
      /* DemoSource.DriveStep: the demo car really drives corners, so the rev bar grows, blinks, then shifts */
      for (let n = Math.max(1, Math.ceil(dt * 120 - 1e-6)), i = 0; i < n; i++) driveStep(dt / n);
      T.thr = DV.thr; T.brk = DV.brk; T.clu = 0; T.steer = DV.wheel; T.speed = DV.v; T.gear = DV.gear;
      T.rpm = Math.min(8150, 7900 * DV.v / GEAR_TOP[DV.gear]); T.grind = DV.grind > 0;
      T.abs = DV.brk > 0.9 && DV.v > 30 && Math.floor(DV.run * 5) % 3 !== 0;
      T.tc = DV.phase === 0 && DV.at < 0.9 && DV.thr > 0.5 && DV.gear <= 3 && Math.abs(DV.wheel) > 0.35;
      T.yaw = pp * Math.PI * 6 + Math.sin(pp * Math.PI * 22) * 0.35;
      T.windDir = 2.1 + Math.sin(time * 0.05) * 0.25; T.windVel = 4.2 + Math.sin(time * 0.17) * 1.1;
      let left = 0, right = 0;
      for (const c of cars) {
        if (c === me || c.inPit) continue;
        let d = c.pct - pp; if (d > 0.5) d -= 1; if (d < -0.5) d += 1;
        if (Math.abs(d * T.len) < 6) { if (c.i % 2 === 0) left++; else right++; }
      }
      const sweep = Math.sin(time * 0.6) * 9;
      if (Math.abs(sweep) < 6 && Math.floor(time / 10) % 2 === 0) right++;
      T.spotOff = sweep;
      T.lr = left > 0 && right > 0 ? 4 : left > 1 ? 5 : right > 1 ? 6 : left > 0 ? 2 : right > 0 ? 3 : 1;
      const cyc = time % 60;
      T.p2pActive = cyc < 12; T.p2pLeft = Math.max(0, 200 - Math.floor(time / 60) * 12 - Math.min(cyc, 12)) % 201; T.p2pOn = cyc; T.p2pUses = Math.floor(time / 60) + 1;
      model();
      T.tick = (T.tick || 0) + 1;
    };

    /* ---------- Core/RaceModel.cs, the parts the widgets read ---------- */
    const BR1 = 1600 / Math.LN2;
    const M = { rows: [], groups: [], rel: [], hist: new Map() };
    T.M = M;
    function gap(ahead, r, est) {
      if (!ahead || ahead === r) return [0, 0];
      const d = ahead.prog - r.prog;
      if (d >= 1) return [NaN, Math.floor(d)];
      if (d <= 0) return [0, 0];
      return [d * est, 0];
    }
    const sof = list => list.length ? Math.round(BR1 * Math.log(list.length / list.reduce((a, r) => a + Math.exp(-r.d.ir / BR1), 0))) : 0;
    function irDeltas(g) {
      const n = g.length;
      g.forEach((r, k) => {
        let exp = -0.5;
        const a = Math.exp(-r.d.ir / BR1);
        for (const o of g) { const b = Math.exp(-o.d.ir / BR1); exp += ((1 - a) * b) / ((1 - b) * a + (1 - a) * b); }
        const pos = k + 1, fudge = (n / 2 - pos) / 100;
        r.irDelta = Math.round((n - pos - exp - fudge) * 200 / n); r.hasIr = true;
      });
    }
    function model() {
      const rows = cars.slice().sort((a, b) => b.prog - a.prog);
      rows.forEach((r, k) => r.pos = k + 1);
      M.rows = rows;
      M.groups = CLS.map(cd => {
        const g = rows.filter(r => r.d.classId === cd.id);
        let fastest = 0; g.forEach(r => { if (r.best > 0 && (fastest <= 0 || r.best < fastest)) fastest = r.best; });
        g.forEach((r, k) => {
          r.classPos = k + 1; r.isLeader = k === 0; r.gained = r.grid - r.classPos;
          [r.gapSec, r.lapsDown] = k ? gap(g[0], r, cd.lap) : [0, 0];
          [r.intSec, r.intLaps] = k ? gap(g[k - 1], r, cd.lap) : [0, 0];
          r.fastest = fastest > 0 && Math.abs(r.best - fastest) < 0.0005;
          r.lastPb = r.last > 0 && r.best > 0 && Math.abs(r.last - r.best) < 0.0005;
          r.stintLaps = Math.max(0, r.lap - r.stint);
        });
        irDeltas(g);
        return { name: cd.name, color: cd.color, rows: g, sof: sof(g), onTrack: g.filter(r => !r.inPit).length, est: cd.lap, pi: g.indexOf(me) };
      });
      M.player = me; M.pg = M.groups.find(g => g.rows.includes(me));
      M.sof = sof(rows); M.drivers = rows.length; M.onTrack = rows.filter(r => !r.inPit).length;
      const lead = rows[0], rest = T.remain - (1 - lead.pct) * lead.pace;
      M.lapsLeft = 1 + (rest > 0 ? Math.ceil(rest / lead.pace) : 0);
      const lap = M.pg.est;
      const h = M.hist, tnow = Math.floor(T.time);
      for (const r of rows) {
        if (r === me) { r.toMe = 0; r.toMeLaps = 0; r.hasToMe = true; r.hasTrend = false; continue; }
        if (r.prog >= me.prog) { const [s, l] = gap(r, me, lap); r.toMe = s; r.toMeLaps = l; } else { const [s, l] = gap(me, r, lap); r.toMe = -s; r.toMeLaps = -l; }
        r.hasToMe = true; r.hasTrend = false;
        if (r.toMeLaps === 0 && !isNaN(r.toMe)) {
          let q = h.get(r.i); if (!q) h.set(r.i, q = []);
          if (!q.length || q[q.length - 1].t !== tnow) q.push({ t: tnow, g: r.toMe });
          while (q.length && q[0].t < tnow - 10) q.shift();
          if (q.length > 3) { r.trend = Math.abs(q[0].g) - Math.abs(r.toMe); r.hasTrend = true; }
        }
      }
      const rel = [];
      for (const r of rows) {
        let dp = r.pct - me.pct; if (dp > 0.5) dp -= 1; if (dp < -0.5) dp += 1;
        const o = r.relRow || (r.relRow = { car: r });
        o.dist = dp; o.delta = r === me ? 0 : dp * lap; o.lapDiff = r === me ? 0 : Math.round((r.prog - me.prog) - dp);
        rel.push(o);
      }
      rel.sort((a, b) => b.dist - a.dist);
      M.rel = rel;
    }
    model();
    return T;
  })();
  const M = R.M;

  /* ---------- widgets: the C# Draw() methods, line for line where it matters ---------- */
  let EDIT = false;
  const W = {};
  const colsOf = s => s.Colors;

  function MyIrLine(y, width, fs, bg, st, track) {
    const cs = colsOf(SS()), me = M.player, h = Math.round(fs * 1.7);
    TS.panel(st, cs, bg, y, width, h, 3);
    let x = 8;
    const lbl = 'iRating ', lw = P.width(lbl, fs * 0.85);
    P.text(lbl, x, y, lw + 2, h, fs * 0.85, css(cs.DimText), AL); x += lw;
    const ir = String(me.d.ir), iw = P.width(ir, fs, true);
    P.text(ir, x, y, iw + 2, h, fs, css(cs.Text), AL, true); x += iw + fs * 0.4;
    const d = me.irDelta, ds = '(' + (d > 0 ? '+' : d < 0 ? '-' : '±') + Math.abs(d) + ')';
    const b = d > 0 ? css(cs.Positive) : d < 0 ? css(cs.Negative) : css(cs.Text), dw = P.width(ds, fs, true);
    P.text(ds, x, y, dw + 2, h, fs, b, AL, true); x += dw + fs * 0.5;
    const tag = L('ir.proj'), tw_ = P.width(tag, fs * 0.68) + fs * 0.9, th = Math.round(fs * 1.15), tx = Math.max(x, width - 6 - tw_);
    if (track) {
      const tn = R.track + ', ' + R.config, room = tx - x - fs * 0.6;
      if (room > fs * 3) { const nw = Math.min(room, P.width(tn, fs * 0.85) + 2), nx = x + (room - nw) / 2 + fs * 0.3; P.text(tn, nx, y, nw, h, fs * 0.85, css(cs.DimText), AL, false, true); }
    }
    if (tx + tw_ <= width - 2) {
      P.rect(css(mix(cs.HeaderBg, cs.DimText, 0.22)), tx, y + (h - th) / 2, tw_, th, th / 2);
      P.text(tag, tx, y + (h - th) / 2, tw_, th, fs * 0.68, css(cs.DimText), AC);
    }
    return h;
  }

  /* "Incidents 5x   to DT 12   to DQ 20" (UI/IncidentLine.cs, Core/IncidentRules.cs); the demo race: DT at 17x, then every 8x, DQ at 25x */
  function IncidentLine(y, width, fs, bg, st) {
    const cs = colsOf(SS()), h = Math.round(fs * 1.7), inc = [0, 0, 2, 2, 4, 4, 5, 9, 9, 11, 13, 13][Math.floor(R.time / 25) % 12];
    TS.panel(st, cs, bg, y, width, h, 3);
    const first = 17, every = 8, lim = 25;
    const next = inc < first ? first : first + (Math.floor((inc - first) / every) + 1) * every;
    const toDt = next < lim ? next - inc : -1, toDq = Math.max(0, lim - inc);
    const parts = (f, name) => {
      const l = [], r = [];
      if (name) l.push([L('inc.label'), f * 0.85, cs.DimText, false, f * 0.4]);
      l.push([inc + 'x', f, cs.Text, true, 0]);
      if (toDt >= 0) { r.push([L('inc.todt'), f * 0.85, cs.DimText, false, f * 0.4]); r.push([String(toDt), f, toDt <= 4 ? cs.Negative : cs.Text, true, f * 0.9]); }
      r.push([L('inc.todq'), f * 0.85, cs.DimText, false, f * 0.4]); r.push([String(toDq), f, toDq <= 4 ? cs.Negative : cs.Text, true, 0]);
      return [l, r];
    };
    const wOf = a => a.reduce((n, [t, sz, , b, g]) => n + P.width(t, sz, b) + g, 0);
    const inner = width - 16; let name = true, [l, r] = parts(fs, true);
    if (wOf(l) + wOf(r) + fs > inner) { name = false; [l, r] = parts(fs, false); }
    const need = wOf(l) + wOf(r) + fs, k = need > inner ? inner / need : 1;
    [l, r] = parts(fs * k, name);
    const put = (a, x) => a.forEach(([t, sz, col, b, g]) => { const w = P.width(t, sz, b); P.text(t, x, y, w + 2, h, sz, css(col), AL, b); x += w + g; });
    put(l, 8); put(r, width - 8 - wOf(r));
    return h;
  }
  const paceDiff = r => { const s = SS().pace, me = M.player; if (!r || r === me) return NaN; if (s.SameClass && r.d.classId !== me.d.classId) return NaN; return r.pace - me.pace + Math.sin(R.time * 0.03 + r.i) * 0.08; };
  function paceCell(diff, dec, cs, alpha = 1) {
    if (isNaN(diff)) return ['N/A', css(cs.DimText, alpha * 0.8)];
    const unit = 10 ** -dec;
    if (Math.abs(diff) < unit / 2) return [(0).toFixed(dec), css(cs.Text, alpha)];
    return [(diff > 0 ? '+' : '-') + Math.abs(diff).toFixed(dec), css(diff > 0 ? cs.Positive : cs.Negative, alpha)];
  }
  const bbText = () => 'BB ' + R.bb.toFixed(1) + '%';
  const rubberText = () => L('hdr.rubber') + ' 43-57%';

  W.standings = function () {
    const COLS = ['Pos', 'Gained', 'Number', 'Country', 'Name', 'Brand', 'License', 'IRating', 'IrDelta', 'Gap', 'Interval', 'Pace', 'ToMe', 'Best', 'Last', 'Laps', 'Stint', 'Pit', 'Tyre', 'Flags'];
    const HDRS = ['Session', 'Time', 'LapsLeft', 'TimeOfDay', 'Temp', 'Humidity', 'BrakeBias', 'Sof', 'Drivers', 'Rubber', 'Track'];
    const anim = RowAnim(), sm = Smoother();
    let hdrRight = 1e9;
    function item(x, y, h, s, b, size, bold, maxW = 0) {
      if (!s) return x;
      let w = P.width(s, size, bold);
      if (maxW > 10 && w > maxW) w = maxW;
      if (maxW <= 10 && maxW !== 0) return x;
      if (x + w > hdrRight) return x;
      P.text(s, x, y, w + 2, h, size, b, AL, bold, maxW > 10);
      return x + w + size * 1.1;
    }
    function draw() { const all = SS(), s = all.standings, cs = EF(s, all.Colors); return TS.frame(tclamp(s.Style), cs, clamp(s.BgOpacity, 0, 1), () => table(all, s, cs)); }
    function table(all, s, cs) {
      Fmt.use(s.IrFormat, s.LicFormat, s.NeutralFlag);
      const fs = clamp(s.FontSize, 8, 32), bg = clamp(s.BgOpacity, 0, 1);
      const rowH = Math.round(fs * (s.Condensed ? 1.55 : 1.9)), gp = Math.max(2, Math.round(fs * 0.3)), st = tclamp(s.Style), rg = rowGap(st, fs), ex = ownExtra(st, fs);
      const fit = (w, sample) => Math.max(w, Math.ceil(P.width(sample, fs)) + 4 + fs * 0.4);
      const cols = [];
      for (const c of order(s.ColOrder, COLS)) {
        const w = {
          Pos: s.ColPos && fs * 2.0, Gained: s.ColGained && fs * 2.5, Number: s.ColNumber && fs * 2.5, Country: s.ColCountry && fs * 1.9, Name: s.ColName && Math.max(40, s.NameWidth) * fs / 13,
          Brand: s.ColBrand && fs * 3.0, License: s.ColLicense && fs * Fmt.licW(), IRating: s.ColIRating && fs * Fmt.irW(), IrDelta: s.ColIrDelta && fs * 3.0,
          Gap: s.ColGap && fit(fs * 3.9, '0:00.0'), Interval: s.ColInterval && fit(fs * 3.6, '0:00.0'), Pace: s.ColPace && fs * 3.9, ToMe: s.ColToMe && (s.ColToMeTrend ? fs * 7.2 : fs * 4.0),
          Best: s.ColBest && fit(fs * 4.6, '0:00.000'), Last: s.ColLast && fit(fs * 4.6, '0:00.000'), Laps: s.ColLaps && fs * 2.4, Stint: s.ColStint && fs * 2.3, Pit: s.ColPit && fs * 4.3,
          Tyre: s.ColTyre && fs * 1.8, Flags: s.ColFlags && fs * 2.0,
        }[c];
        if (w) cols.push([c, w]);
      }
      anim.dur = clamp(s.AnimDuration, 0, 3); anim.flash = s.PosFlash; anim.begin(rowH + rg + ex);
      sm.tau = s.SmoothTimes ? 0.5 : 0; sm.hold = clamp(s.TimeRefresh, 0, 2);
      let width = 8; cols.forEach(c => width += c[1]); width += 6;
      let y = 0;
      if (s.ShowHeader) {
        const hh = Math.round(rowH * 1.1), hs = fs * 0.95, txt = css(cs.Text), dim = css(cs.DimText);
        TS.panel(st, cs, bg, y, width, hh, 4); TS.edge(st, cs, y, width, hh);
        let x = 8; hdrRight = width - 28;
        for (const it of order(s.HdrOrder, HDRS)) {
          if (it === 'Session' && s.HdrSession) {
            const sl = L('hdr.race'), w = P.width(sl, hs * 0.85, true) + 12;
            if (x + w > hdrRight) continue;
            TS.label(st, hex(cs.Accent), sl, x, y, w, hh, hs * 0.85); x += w + 10;
            const dm = L('demo'), dw = P.width(dm, hs * 0.75, true) + 10;
            P.rect(css(0xFF3A3936), x, y + hh * 0.22, dw, hh * 0.56, 3); P.text(dm, x, y, dw, hh, hs * 0.75, css(WHITE), AC, true); x += dw + 10;
          }
          else if (it === 'Time' && s.HdrTime) x = item(x, y, hh, Fmt.clock(R.remain), txt, hs, true);
          else if (it === 'LapsLeft' && s.HdrLapsLeft) x = item(x, y, hh, fmt(L('hdr.lapsleft'), '≈' + M.lapsLeft), txt, hs, true);
          else if (it === 'TimeOfDay' && s.HdrTimeOfDay) x = item(x, y, hh, Fmt.tod(R.tod), dim, hs, false);
          else if (it === 'Temp' && s.HdrTemp) x = item(x, y, hh, `${Fmt.f1(R.air)}° / ${Fmt.f1(R.trk)}°`, txt, hs, false);
          else if (it === 'Humidity' && s.HdrHumidity) x = item(x, y, hh, `${L('hdr.hum')} ${Math.round(R.hum * 100)}%`, txt, hs, false);
          else if (it === 'BrakeBias' && s.HdrBrakeBias) x = item(x, y, hh, bbText(), txt, hs, false);
          else if (it === 'Sof' && s.HdrSof) x = item(x, y, hh, 'SOF ' + Fmt.irs(M.sof), txt, hs, true);
          else if (it === 'Drivers' && s.HdrDrivers) x = item(x, y, hh, `${M.onTrack}/${M.drivers} ${L('hdr.drivers')}`, dim, hs, false);
          else if (it === 'Rubber' && s.HdrRubber) x = item(x, y, hh, rubberText(), txt, hs, false);
          else if (it === 'Track' && s.HdrTrack && !(s.IrTrack && s.MyIr > 0)) x = item(x, y, hh, R.track, dim, hs, false, width - x - 30);
        }
        y += hh + gp;
      }
      if (s.MyIr === 1) y += MyIrLine(y, width, fs, bg, st, s.IrTrack) + gp;
      const mine = M.pg;
      for (const g of M.groups) {
        const isMine = g === mine;
        if (!isMine && (!s.ShowOtherClasses || s.OtherClassRows <= 0)) continue;
        const n = g.rows.length, sel = [];
        if (!isMine) for (let i = 0; i < Math.min(n, s.OtherClassRows); i++) sel.push(i);
        else {
          const lead = Math.max(0, s.Leaders), around = Math.max(0, s.AroundMe), want = lead + around * 2 + 1;
          if (n <= want) for (let i = 0; i < n; i++) sel.push(i);
          else {
            const win = around * 2 + 1, start = clamp(g.pi - around, lead, n - win);
            for (let i = 0; i < lead; i++) sel.push(i);
            for (let i = start; i < start + win; i++) sel.push(i);
          }
        }
        if (!sel.length) continue;
        if (s.ShowClassHeaders) {
          const chh = Math.round(rowH * 0.95);
          let x = TS.classHeader(st, cs, bg, g.color, g.name, y, width, chh, fs);
          hdrRight = width - 6;
          if (g.sof > 0) x = item(x, y, chh, 'SOF ' + Fmt.irs(g.sof), css(cs.Text), fs * 0.88, true);
          x = item(x, y, chh, `${g.onTrack}/${g.rows.length}`, css(cs.DimText), fs * 0.88, false);
          const f = g.rows.find(r => r.fastest);
          if (f) item(x, y, chh, Fmt.lap(f.best), css(cs.Purple), fs * 0.88, false);
          y += chh + rg;
        }
        let prev = -1; const top = y, list = [];
        for (const i of sel) { if (prev >= 0 && i !== prev + 1) y += gp; list.push([g.rows[i], i, y]); y += rowH + rg + (g.rows[i] === M.player ? ex : 0); prev = i; }
        y -= rg;
        const bottom = y;
        for (const [r, i, ry] of list) if (r !== M.player) TS.row(st, cs, bg, i % 2 === 0, ry, width, rowH);
        P.clip(0, top, width, bottom - top);
        for (let pass = 0; pass < 2; pass++)
          for (const [r, i, ry] of list) {
            if ((pass === 1) !== (r === M.player)) continue;
            const me = r === M.player, inv = me && st === BIG;
            row(g, r, Math.round(top + anim.y(r.i, ry - top, r.classPos)), rowH + (me ? ex : 0), width, fs, s, inv ? inverted(cs) : cs, st, cols, bg);
          }
        P.pop();
        y += gp * 2;
      }
      if (s.MyIr === 2) y += MyIrLine(y, width, fs, bg, st, s.IrTrack) + gp;
      return [Math.ceil(width), Math.ceil(Math.max(y - gp, 20)), anim.active];
    }
    function row(g, r, y, h, width, fs, s, cs, st, cols, bg) {
      const me = r === M.player;
      if (me) TS.player(st, cs, bg, y, width, h);
      else if (st === DISTANCE && r.hasToMe && g.rows.indexOf(M.player) >= 0) TS.nearBar(cs, r.toMeLaps ? Infinity : sm.get(r.i, 2, r.toMe), 0, y, width, h);
      const [fl, sign] = anim.flashOf(r.i);
      if (fl > 0.01 && sign) TS.fill(st, css(sign > 0 ? cs.Positive : cs.Negative, 0.32 * fl), y, width, h);
      const dec = clamp(s.Decimals, 1, 3);
      if (!framed(st) || !s.ShowClassHeaders) TS.mark(st, cs, bg, g.color, me, y, h);
      const txt = css(cs.Text), dim = css(cs.DimText), ts = fs, pos = css(cs.Positive), neg = css(cs.Negative);
      let x = 8;
      for (const [c, w] of cols) {
        switch (c) {
          case 'Pos':
            if (st === BROADCAST) TS.posSlab(TS.slabColor(cs, me), 1, String(r.classPos), x, y, w, h, ts);
            else if (framed(st)) TS.pos(st, cs, String(r.classPos), g.color, false, me, 1, x, y, w, h, ts);
            else P.text(String(r.classPos), x, y, w - 4, h, ts, txt, AR, true);
            break;
          case 'Gained': if (r.gained) P.text((r.gained > 0 ? '▲' : '▼') + Math.abs(r.gained), x + 2, y, w - 2, h, ts * 0.85, r.gained > 0 ? pos : neg, AL, true); break;
          case 'Number': P.text(r.d.number, x, y, w - 4, h, ts, txt, AR); break;
          case 'Country': flag(r.d.country, x + 2, y + (h - fs * 0.95) / 2, fs * 1.42, fs * 0.95); break;
          case 'Name': P.text(Fmt.name(r.d, s.NameFormat), x + 4, y, w - 8, h, me ? ownName(st, ts) : ts, txt, AL, me, true); break;
          case 'Brand': brandBadge(r.d, x + 2, y + h * 0.08, w - 6, h * 0.84); break;
          case 'License': licenseBadge(r.d, x + 2, y + h * 0.08, w - 6, h * 0.84, st, fs); break;
          case 'IRating': P.text(Fmt.irs(r.d.ir), x, y, w - 4, h, ts * 0.92, txt, AR); break;
          case 'IrDelta': if (r.hasIr && (!s.IrDeltaOnlyMe || me)) P.text((r.irDelta >= 0 ? '▲' : '▼') + Math.abs(r.irDelta), x + 4, y, w - 6, h, ts * 0.85, r.irDelta >= 0 ? pos : neg, AL, true); break;
          case 'Gap':
            if (r.isLeader) P.text(L('gap'), x, y, w - 4, h, ts * 0.8, dim, AR, true);
            else P.text(Fmt.gap(sm.get(r.i, 0, r.gapSec), r.lapsDown, dec), x, y, w - 4, h, ts, txt, AR);
            break;
          case 'Interval':
            if (r.isLeader) P.text(L('int'), x, y, w - 4, h, ts * 0.8, dim, AR, true);
            else P.text(Fmt.gap(sm.get(r.i, 1, r.intSec), r.intLaps, dec), x, y, w - 4, h, ts, txt, AR);
            break;
          case 'ToMe':
            if (me) P.text(L('tome.me'), x, y, w - 4, h, ts * 0.75, dim, AC, true);
            else if (r.hasToMe) {
              const vw = s.ColToMeTrend ? w * 0.52 : w - 4;
              const v = r.toMeLaps ? (r.toMeLaps > 0 ? '+' : '') + r.toMeLaps + 'L' : Fmt.delta(sm.get(r.i, 2, r.toMe), dec);
              P.text(v, x, y, vw, h, ts, r.toMe >= 0 || r.toMeLaps > 0 ? txt : dim, AR);
              if (s.ColToMeTrend && r.hasTrend && Math.abs(r.trend) >= 0.05) { const gain = r.trend > 0; P.text((gain ? '▲' : '▼') + Fmt.f1(Math.abs(r.trend)), x + vw + 4, y, w - vw - 6, h, ts * 0.8, gain ? pos : neg, AL, true); }
            }
            break;
          case 'Best':
            if (r.best > 0) { P.text(Fmt.lap(r.best), x, y, w - 4, h, ts, r.fastest ? css(cs.Purple) : txt, AR); if (r.fastest) P.rect(css(cs.Purple), x + 6, y + h - 2.5, w - 10, 2); }
            break;
          case 'Last': if (r.last > 0) P.text(Fmt.lap(r.last), x, y, w - 4, h, ts, r.lastPb ? (r.fastest ? css(cs.Purple) : pos) : txt, AR); break;
          case 'Laps': P.text(String(r.lap), x, y, w - 4, h, ts, dim, AR); break;
          case 'Stint': P.text(String(r.stintLaps), x, y, w - 4, h, ts, txt, AR); break;
          case 'Pit':
            if (r.inPit) { P.rect(css(cs.PitText, 0.25), x + 4, y + 2, w - 6, h - 4, 3); P.text(L('pit') + ' ' + Fmt.clock(r.pitTimer, false), x + 4, y, w - 6, h, ts * 0.85, css(cs.PitText), AC, true); }
            else if (r.pitLap >= 0) { P.text(L('pit'), x + 6, y, w, h, ts * 0.72, dim, AL, true); P.text('L' + r.pitLap, x, y, w - 4, h, ts * 0.85, txt, AR); }
            break;
          case 'Tyre': tyreBadge(r.tyre, x + w / 2, y + h / 2, Math.min(h * 0.78, fs * 1.35)); break;
          case 'Pace':
            if (!me) { const pd = paceDiff(r); let [pt, pb] = paceCell(pd, 3, cs); if (isNaN(pd)) pt = ''; P.text(pt, x, y, w - 4, h, ts * 0.8, pb, AR, !isNaN(pd)); }
            break;
          case 'Flags': carFlag(r.flag, x + (w - fs * 1.3) / 2, y + (h - fs) / 2, fs); break;
        }
        x += w;
      }
    }
    return { draw };
  };

  W.relative = function () {
    const COLS = ['Pos', 'Number', 'Country', 'Name', 'Brand', 'License', 'IRating', 'IrDelta', 'Stint', 'Tyre', 'Flags', 'Pace', 'Delta'];
    const HDRS = ['Time', 'LapsLeft', 'TimeOfDay', 'Laps', 'AirTemp', 'TrackTemp', 'Humidity', 'BrakeBias', 'Rubber'];
    const anim = RowAnim(), sm = Smoother(); anim.flash = false;
    let hdrRight = 1e9;
    function item(x, h, s, b, size, bold) {
      const w = P.width(s, size, bold);
      if (x + w > hdrRight) return x;
      P.text(s, x, 0, w + 2, h, size, b, AL, bold);
      return x + w + size;
    }
    function draw() { const all = SS(), s = all.relative, cs = EF(s, all.Colors); return TS.frame(tclamp(s.Style), cs, clamp(s.BgOpacity, 0, 1), () => table(all, s, cs)); }
    function table(all, s, cs) {
      Fmt.use(s.IrFormat, s.LicFormat, s.NeutralFlag);
      const fs = clamp(s.FontSize, 8, 32), bg = clamp(s.BgOpacity, 0, 1), rowH = Math.round(fs * 1.9), st = tclamp(s.Style), rg = rowGap(st, fs), pitch = rowH + rg, ex = ownExtra(st, fs), slot = i => i * pitch + (i > s.Ahead ? ex : 0);
      const dec = clamp(s.Decimals, 1, 3), cols = [];
      for (const c of order(s.ColOrder, COLS)) {
        const w = {
          Pos: s.ColPos && fs * 2.4, Number: s.ColNumber && fs * 2.6, Country: s.ColCountry && fs * 1.9, Name: Math.max(40, s.NameWidth) * fs / 13, Brand: s.ColBrand && fs * 3.0,
          License: s.ColLicense && fs * Fmt.licW(), IRating: s.ColIRating && fs * Fmt.irW(), IrDelta: s.ColIrDelta && fs * 3.0, Stint: s.ColStint && fs * 2.3, Tyre: s.ColTyre && fs * 1.8,
          Flags: s.ColFlags && fs * 2.0, Pace: s.ColPace && fs * 3.9, Delta: fs * (3.0 + 0.6 * dec),
        }[c];
        if (w) cols.push([c, w]);
      }
      let width = 14; cols.forEach(c => width += c[1]);
      anim.dur = clamp(s.AnimDuration, 0, 3); anim.begin(pitch + ex);
      sm.tau = s.SmoothTimes ? 0.4 : 0; sm.hold = clamp(s.TimeRefresh, 0, 2);
      let y = 0;
      if (s.ShowHeader) {
        const hh = Math.round(rowH * 1.05), trackRow = s.HdrTrack && !(s.IrTrack && s.MyIr > 0), th = trackRow ? Math.round(rowH * 0.85) : 0;
        TS.panel(st, cs, bg, 0, width, hh + th, 4); TS.edge(st, cs, 0, width, hh + th);
        let x = 8; const hs = fs * 0.9, txt = css(cs.Text), dim = css(cs.DimText);
        hdrRight = width - 6;
        for (const it of order(s.HdrOrder, HDRS)) {
          if (it === 'Time' && s.HdrTimeRemain) x = item(x, hh, Fmt.clock(R.remain), txt, hs, true);
          else if (it === 'LapsLeft' && s.HdrLapsLeft) x = item(x, hh, fmt(L('hdr.lapsleft'), '≈' + M.lapsLeft), txt, hs, true);
          else if (it === 'TimeOfDay' && s.HdrTimeOfDay) x = item(x, hh, Fmt.tod(R.tod), dim, hs, false);
          else if (it === 'Laps' && s.HdrLaps) x = item(x, hh, `${L('hdr.lap')} ${M.player.lap + 1}`, txt, hs, false);
          else if (it === 'AirTemp' && s.HdrAirTemp) x = item(x, hh, `${L('hdr.air')} ${Fmt.f1(R.air)}°`, txt, hs, false);
          else if (it === 'TrackTemp' && s.HdrTrackTemp) x = item(x, hh, `${L('hdr.trk')} ${Fmt.f1(R.trk)}°`, txt, hs, false);
          else if (it === 'Humidity' && s.HdrHumidity) x = item(x, hh, `${L('hdr.hum')} ${Math.round(R.hum * 100)}%`, txt, hs, false);
          else if (it === 'BrakeBias' && s.HdrBrakeBias) x = item(x, hh, bbText(), txt, hs, false);
          else if (it === 'Rubber' && s.HdrRubber) x = item(x, hh, rubberText(), txt, hs, false);
        }
        y = hh;
        if (trackRow) { P.text(R.track + ', ' + R.config, 8, y - 3, width - 16, th, hs * 0.9, dim, AL, false, true); y += th; }
        y += rg;
      }
      if (s.Incidents === 1) y += IncidentLine(y, width, fs, bg, st) + rg;
      if (s.MyIr === 1) y += MyIrLine(y, width, fs, bg, st, s.IrTrack) + rg;
      const rel = M.rel, n = rel.length, pi = rel.findIndex(r => r.car === M.player), ahead = [], behind = [], view = [];
      for (let k = 1; k < n && ahead.length < s.Ahead; k++) { const r = rel[(pi - k + n) % n]; if (r.dist < 0) break; if (!s.ShowPitCars && r.car.inPit) continue; ahead.push(r); }
      for (let k = 1; k < n && behind.length < s.Behind; k++) { const r = rel[(pi + k) % n]; if (r.dist > 0) break; if (!s.ShowPitCars && r.car.inPit) continue; behind.push(r); }
      for (let k = s.Ahead - 1; k >= 0; k--) view.push(ahead[k] || null);
      view.push(rel[pi]);
      for (let k = 0; k < s.Behind; k++) view.push(behind[k] || null);
      view.forEach((r, i) => { if (r && (r.car === M.player || r.lapDiff)) return; TS.row(st, cs, bg, i % 2 === 0, y + slot(i), width, rowH); });
      P.clip(0, y, width, view.length * pitch + ex);
      for (let pass = 0; pass < 2; pass++)
        view.forEach((r, i) => { if (!r || (pass === 1) !== (r.car === M.player)) return; const me = r.car === M.player; row(r, y + Math.round(anim.y(r.car.i, slot(i), 0)), rowH + (me ? ex : 0), width, fs, dec, s, me && st === BIG ? inverted(cs) : cs, st, cols, bg); });
      P.pop();
      y += view.length * pitch + ex;
      if (s.Incidents === 2) y += IncidentLine(y, width, fs, bg, st) + rg;
      if (s.MyIr === 2) y += MyIrLine(y, width, fs, bg, st, s.IrTrack); else y -= rg;
      return [Math.ceil(width), Math.ceil(y), anim.active];
    }
    function row(rr, ry, rowH, width, fs, dec, s, cs, st, cols, bg) {
      const r = rr.car, me = r === M.player;
      if (me) TS.player(st, cs, bg, ry, width, rowH);
      else if (st === DISTANCE) TS.nearBar(cs, sm.get(r.i, 0, rr.delta, 3), rr.lapDiff, ry, width, rowH);
      else if (rr.lapDiff) TS.tint(st, cs, bg, rr.lapDiff > 0, ry, width, rowH);
      if (!framed(st) || !s.ColPos) TS.mark(st, cs, bg, r.d.classColor, me, ry, rowH);
      const alpha = r.inPit ? 0.55 : 1, txt = css(cs.Text, alpha);
      let x = 8;
      for (const [c, w] of cols) {
        switch (c) {
          case 'Pos': {
            if (st === BROADCAST) { TS.posSlab(r.d.classColor, alpha, String(r.classPos), x, ry, w - 4, rowH, fs * 0.92, true); break; }
            const pw = w - 6;
            if (framed(st)) { TS.pos(st, cs, String(r.classPos), r.d.classColor, true, me, alpha, x, ry, pw, rowH, fs); break; }
            P.rect(css(r.d.classColor, 0.9 * alpha), x, ry + rowH * 0.16, pw, rowH * 0.68, 3);
            P.text(String(r.classPos), x, ry, pw, rowH, fs * 0.85, luma(r.d.classColor) > 0.55 ? css(0xFF0B0E13) : css(WHITE), AC, true);
            break;
          }
          case 'Number': P.text('#' + r.d.number, x, ry, w - 4, rowH, fs * 0.9, css(cs.DimText, alpha), AL); break;
          case 'Country': flag(r.d.country, x, ry + (rowH - fs * 0.95) / 2, fs * 1.42, fs * 0.95); break;
          case 'Name': {
            const nb = me || !rr.lapDiff ? txt : css(vivid(rr.lapDiff < 0 ? 0xFFFF8A80 : 0xFF8FD3FF), alpha);
            P.text(Fmt.name(r.d, s.NameFormat), x + 2, ry, w - 6, rowH, me ? ownName(st, fs) : fs, nb, AL, me, true);
            if (r.inPit) P.text(L('pit'), x, ry, w - 4, rowH, fs * 0.75, css(cs.PitText), AR, true);
            break;
          }
          case 'Brand': brandBadge(r.d, x + 2, ry + rowH * 0.08, w - 6, rowH * 0.84); break;
          case 'License': licenseBadge(r.d, x + 2, ry + rowH * 0.08, w - 6, rowH * 0.84, st, fs); break;
          case 'IRating': P.text(Fmt.irs(r.d.ir), x, ry, w - 4, rowH, fs * 0.92, txt, AR); break;
          case 'IrDelta': if (r.hasIr && (!s.IrDeltaOnlyMe || me)) P.text((r.irDelta >= 0 ? '▲' : '▼') + Math.abs(r.irDelta), x + 4, ry, w - 6, rowH, fs * 0.85, css(r.irDelta >= 0 ? cs.Positive : cs.Negative), AL, true); break;
          case 'Stint': P.text(String(r.stintLaps), x, ry, w - 4, rowH, fs * 0.9, txt, AR); break;
          case 'Tyre': tyreBadge(r.tyre, x + w / 2, ry + rowH / 2, Math.min(rowH * 0.78, fs * 1.35), alpha); break;
          case 'Flags': carFlag(r.flag, x + (w - fs * 1.3) / 2, ry + (rowH - fs) / 2, fs); break;
          case 'Pace': if (!me) { const pd = paceDiff(r); let [pt, pb] = paceCell(pd, 3, cs, alpha); if (isNaN(pd)) pt = ''; P.text(pt, x, ry, w - 4, rowH, fs * 0.8, pb, AR, !isNaN(pd)); } break;
          case 'Delta':
            if (!me) {
              const d = sm.get(r.i, 0, rr.delta, 3), db = rr.lapDiff < 0 ? css(vivid(0xFFFF8A80)) : rr.lapDiff > 0 ? css(vivid(0xFF8FD3FF)) : css(cs.Text);
              P.text(Fmt.delta(d, dec), x, ry, w - 2, rowH, fs, db, AR, true);
            }
            break;
        }
        x += w;
      }
    }
    return { draw };
  };

  /* fuel (UI/FuelWidget.cs + the numbers of Core/FuelModel.cs) */
  W.fuel = function () {
    function cell(x, y, w, h, label, value, vb, fs, cs) {
      const lh = h * 0.38;
      P.text(label, x, y + h * 0.04, w - 6, lh, fs * 0.72, css(cs.DimText), AL, false, true);
      P.text(value, x, y + lh, w - 6, h - lh, fs * 1.15, vb, AL, true, true);
    }
    function draw() {
      const all = SS(), s = all.fuel, cs = EF(s, all.Colors), fs = clamp(s.FontSize, 8, 32), bg = clamp(s.BgOpacity, 0, 1);
      const g = s.Gallons, V = l => (g ? l * 0.264172 : l).toFixed(1), V2 = l => (g ? l * 0.264172 : l).toFixed(2), unit = L(g ? 'f.u.gal' : 'f.u.l');
      const n = clamp(s.AvgLaps | 0, 1, 20), b = R.burns.slice(-n), avg = b.reduce((a, v) => a + v, 0) / b.length, last = R.burns[R.burns.length - 1];
      const me = M.player, fuel = R.fuel, tank = 100;
      const toGo = Math.ceil(R.remain / me.pace) + 1 - me.pct, toFinish = toGo * avg, delta = fuel - toFinish, inTank = fuel / avg;
      const toAdd = delta >= 0 ? 0 : Math.min(tank, toFinish + clamp(s.MarginLaps, 0, 5) * avg - fuel), stops = delta >= 0 ? 0 : Math.ceil((toFinish + s.MarginLaps * avg - fuel) / tank);
      const save = delta < 0 && fuel / toGo > avg * 0.88 ? fuel / toGo : 0;
      const pad = Math.round(fs * 0.8), colW = Math.round(fs * 9.6), width = pad * 2 + colW * 2, cellH = Math.round(fs * 2.55);
      const txt = css(cs.Text), dim = css(cs.DimText), pos = css(cs.Positive), neg = css(cs.Negative), acc = css(cs.Accent);
      const rows = 4 + (s.ShowSaveTarget ? 1 : 0), headH = Math.round(fs * 2.5), barH = Math.max(4, Math.round(fs * 0.4));
      const height = headH + pad * 0.6 + barH + pad * 0.6 + rows * cellH + pad * 0.5;
      P.part(css(cs.HeaderBg, bg), 0, 0, width, headH, 6, true);
      P.part(css(cs.RowBg, bg), 0, headH, width, height - headH, 6, false);
      P.rect(acc, 0, headH - 2, width, 2);
      P.text(L('f.title'), pad, 0, colW, headH, fs * 0.85, txt, AL, true);
      P.text(V(fuel) + ' ' + unit, width - pad - colW, 0, colW, headH, fs * 1.4, txt, AR, true);
      const by = headH + pad * 0.6, bx = pad, bw = width - pad * 2;
      P.rect(css(mix(cs.RowAltBg, inkC(), 0.08)), bx, by, bw, barH, barH / 2);
      P.rect(delta >= 0 ? pos : inTank < 2 ? neg : acc, bx, by, bw * clamp(fuel / tank, 0, 1), barH, barH / 2);
      if (toFinish > 0 && toFinish < tank) P.rect(css(inkC()), bx + bw * (toFinish / tank) - 1, by - 2, 2, barH + 4);
      let y = by + barH + pad * 0.6; const xl = pad, xr = pad + colW;
      cell(xl, y, colW, cellH, L('f.avg'), V2(avg), txt, fs, cs);
      if (s.ShowLastLap) cell(xr, y, colW, cellH, L('f.last'), V2(last), txt, fs, cs);
      y += cellH;
      cell(xl, y, colW, cellH, L('f.laps'), Fmt.f1(inTank), inTank < 2 ? neg : txt, fs, cs);
      cell(xr, y, colW, cellH, L('f.togo'), Fmt.f1(toGo), txt, fs, cs);
      y += cellH;
      cell(xl, y, colW, cellH, L('f.finish'), V(toFinish), txt, fs, cs);
      cell(xr, y, colW, cellH, L(delta >= 0 ? 'f.spare' : 'f.short'), V(Math.abs(delta)) + ' ' + unit, delta >= 0 ? pos : neg, fs, cs);
      y += cellH;
      cell(xl, y, colW, cellH, L('f.add'), V(toAdd), toAdd > 0 ? acc : txt, fs, cs);
      cell(xr, y, colW, cellH, L('f.stops'), String(stops), txt, fs, cs);
      y += cellH;
      if (s.ShowSaveTarget) cell(xl, y, colW * 2, cellH, L('f.save'), save > 0 ? V2(save) + ' ' + unit + L('f.perlap') : '—', save > 0 ? acc : dim, fs, cs);
      return [Math.ceil(width), Math.ceil(height)];
    }
    return { draw };
  };

  /* spotter (UI/SpotterWidget.cs: capsule and radar) */
  W.spotter = function () {
    const shown = [NaN, NaN, NaN, NaN, NaN, NaN], smooth = {}, seen = {};
    let last = 0;
    function near(carLen) {
      const me = M.player, out = [];
      for (const r of M.rows) {
        if (r === me || r.inPit) continue;
        let d = r.pct - me.pct; if (d > 0.5) d -= 1; if (d < -0.5) d += 1;
        let m = d * R.len;
        if (NOW - (seen[r.i] || -9) > 0.5 || Math.abs(m - smooth[r.i]) > carLen * 2) smooth[r.i] = m; else smooth[r.i] += (m - smooth[r.i]) * 0.35;
        seen[r.i] = NOW; m = smooth[r.i];
        if (Math.abs(m) < carLen * 2) out.push(m);
      }
      return out.sort((a, b) => Math.abs(a) - Math.abs(b));
    }
    function far(range) {
      const me = M.player, out = [];
      for (const r of M.rows) { if (r === me || r.inPit) continue; let d = r.pct - me.pct; if (d > 0.5) d -= 1; if (d < -0.5) d += 1; const m = isFinite(smooth[r.i]) && Math.abs(d * R.len) < carLen0 * 2 ? smooth[r.i] : d * R.len; if (Math.abs(m) <= range) out.push(m); }
      return out;
    }
    let carLen0 = 4.6;
    function draw() {
      const all = SS(), sp = all.spotter, cs = EF(sp, all.Colors), H = Math.max(40, sp.BarHeight), bw = Math.max(3, sp.BarWidth);
      const carLen = clamp(sp.CarLengthM, 2, 10), lr = R.lr; carLen0 = carLen;
      const dt = last > 0 ? clamp(NOW - last, 0, 0.1) : 0; last = NOW;
      const ease = (si, target) => { if (isNaN(shown[si])) shown[si] = target; else shown[si] += (target - shown[si]) * (1 - Math.exp(-dt / 0.05)); return shown[si]; };
      const nr = near(carLen);
      /* 2.7.3 radar (DrawRadar): no background, bars for the nearest car ahead and behind, the side turns red where the cars overlap */
      const radar = RH => {
        const Wd = Math.round(RH * 0.9), range = clamp(sp.RangeM || 20, 5, 60);
        let ahead = Infinity, behind = Infinity, sideGap = NaN;
        const left = lr === 2 || lr === 4 || lr === 5, right = lr === 3 || lr === 4 || lr === 6;
        const gaps = all_.slice(); if (right) gaps.push(R.spotOff);
        for (const g of gaps) {
          if ((left || right) && Math.abs(g) <= carLen * 1.3) { if (isNaN(sideGap) || Math.abs(g) < Math.abs(sideGap)) sideGap = g; }
          else if (Math.abs(g) <= range) { if (g >= 0) ahead = Math.min(ahead, g); else behind = Math.min(behind, -g); }
        }
        if (!left && !right && ahead > range && behind > range && !sp.ShowGuides && !EDIT) return [Wd, RH];
        const cx = Wd / 2, cy = RH / 2, hw = Math.min(Wd / 2, RH * 160 / 480), hc = RH * 23 / 480, hl = RH * 55 / 480, tr = RH * 152 / 480;
        const hair = 1 / Math.max(1, P.px), line = Math.max(hair, RH * 3 / 480), text = hex(cs.Text);
        const gap = (d, dir) => {
          if (d > range) return;
          const touch = Math.min(carLen, range * 0.9), at = hl + (tr - hl) * clamp((d - touch) / (range - touch), 0, 1), y = cy + dir * at;
          P.rect(css(sp.CarColor, 0.24), cx - hw, dir < 0 ? cy - tr : y, 2 * hw, tr - at);
          P.rect(css(sp.CarColor), cx - hw, y - line / 2, 2 * hw, line);
        };
        gap(ahead, -1); gap(behind, 1);
        for (let i = -2; i <= 2; i++) {
          const half = i === 0 ? hw : Math.abs(i) === 1 ? hw / 2 : hc, y = cy + Math.sign(i) * (Math.abs(i) === 1 ? hl : tr);
          P.rect(css(text, i === 0 ? 0.9 : 0.4), cx - half, y - hair / 2, 2 * half, hair);
        }
        const side = x => {
          const w = hw - hc, full = 2 * hl;
          if (!isFinite(sideGap) || (left && right) || lr >= 5) { P.rect(css(sp.DangerColor, 0.48), x, cy - hl, w, full); return; }
          const sh = ease(left ? 4 : 5, clamp(sideGap / carLen, -1, 1)) * (full - line);
          const top = cy - hl - Math.min(0, sh), bottom = cy + hl - Math.max(0, sh), k = clamp(0.5 - sh / (4 * line), 0, 1);
          P.rect(css(sp.DangerColor, 0.46), x, top, w, bottom - top);
          P.rect(css(sp.DangerColor, k), x, top, w, line); P.rect(css(sp.DangerColor, 1 - k), x, bottom - line, w, line);
        };
        if (left) side(cx - hw); if (right) side(cx + hc);
        if (!left && !right) shown[4] = shown[5] = NaN;
        P.rect(css(text), cx - hc, cy - hl, 2 * hc, 2 * hl);
        return [Wd, RH];
      };
      const all_ = far(clamp(sp.RangeM || 20, 5, 60) + 5);
      if (sp.Style === 4) return radar(H);
      if (sp.Style === 5) {
        /* "Both" in a preview: capsules and the radar in one picture (SpotterWidget View.Preview); on the desktop each has its own place */
        const RH = clamp(sp.RadarHeight || 170, 60, 800), RW = Math.round(RH * 0.9), cw = Math.max(bw * 2 + 10, sp.Spacing + bw * 2);
        const h = Math.max(H, RH), w = Math.max(cw, RW + bw * 2 + 8);
        P.push(0, (h - H) / 2); capsule(w); P.pop();
        P.push((w - RW) / 2, (h - RH) / 2); radar(RH); P.pop();
        return [w, h];
      }
      return capsule(Math.max(bw * 2 + 10, sp.Spacing + bw * 2));
      function capsule(width) {
      const lb = lr === 2 || lr === 4 || lr === 5, rb = lr === 3 || lr === 4 || lr === 6, guides = sp.ShowGuides || EDIT;
      if (!lb && !rb && !guides) { shown.fill(NaN); return [width, H]; }
      const n0 = nr.length ? nr[0] : 0, n1 = nr.length > 1 ? nr[1] : n0, r = Math.min(bw / 2, 6 * Math.max(0.4, P.cs) + bw * 0.2), share = clamp(sp.CarShare, 0.2, 0.65);
      const bg = clamp(sp.BgOpacity, 0, 1);
      for (let side = 0; side < 2; side++) {
        const busy = side === 0 ? lb : rb;
        if (!busy && !guides) { shown[side * 2] = shown[side * 2 + 1] = NaN; continue; }
        const x = side === 0 ? 0 : width - bw;
        P.rect(css(cs.RowAltBg, Math.max(0.6, bg)), x, 0, bw, H, r / P.cs);
        if (!busy) { shown[side * 2] = shown[side * 2 + 1] = NaN; continue; }
        const cars = (side === 0 && lr === 5) || (side === 1 && lr === 6) ? 2 : 1;
        for (let k = 0; k < cars; k++) {
          const target = side === 1 ? R.spotOff : lr === 4 ? (side === 0 ? n0 : n1) : k === 0 ? n0 : n1;
          const off = ease(side * 2 + k, clamp(target, -carLen, carLen)), blockH = H * share;
          const top = snap((H - blockH) / 2 - off / carLen * blockH), ov = 1 - Math.abs(off) / carLen;
          P.clip(x, 0, bw, H, r); P.rect(css(sp.DangerColor), x, top, bw, snap(blockH), r / P.cs); P.pop();
        }
      }
      for (let side = 0; side < 2; side++) {
        if (!(side === 0 ? lb : rb) && !guides) continue;
        const x = side === 0 ? 0 : width - bw, th = Math.max(2, Math.round(2 * P.px)) / P.px, sh = 1 / P.px;
        for (const f of [(1 - share) / 2, (1 + share) / 2]) { const ly = snap(H * f) - th / 2; P.rect(css(0x99000000), x, ly - sh, bw, th + sh * 2); P.rect(css(cs.Text), x, ly, bw, th); }
      }
      return [width, H];
      }
    }
    return { draw };
  };

  const GEAR_TOP = [0, 17, 26, 36, 47, 58, 70], CORNERS = [[57, 23, 2.3, 1.3], [43, 32, -1.05, 0.9], [37, 34, 0.8, 0.7], [62, 27, -1.6, 1.2]];
  const DV = { v: 24, wheel: 0, thr: 0, brk: 0, at: 0, blink: 0, since: 1, cut: 0, grind: 0, run: 0, gear: 2, corner: 0, phase: 0, shifts: 0 };
  function driveStep(dt) {
    const d = DV, c = CORNERS[d.corner];
    d.run += dt; d.at += dt; d.since += dt; d.cut = Math.max(0, d.cut - dt); d.grind = Math.max(0, d.grind - dt);
    let wheel = 0.03 * Math.sin(d.run * 2.1) + 0.02 * Math.sin(d.run * 5.3), turn = 5, thr, brk = 0;
    if (d.phase === 0) { thr = Math.min(1, 0.35 + d.at * 1.1); turn = 2.6; if (d.v >= c[0]) { d.phase = 1; d.at = 0; } }
    else if (d.phase === 1) {
      thr = 0; const left = (d.v - c[1]) / Math.max(1, c[0] - c[1]);
      brk = clamp(left * 3.2, 0.1, c[0] - c[1] > 8 ? 0.97 : 0.35);
      if (left < 0.3) { wheel = c[2] * (1 - left * 2); turn = 4.5; }
      if (d.v <= c[1]) { d.phase = 2; d.at = 0; }
    } else {
      thr = clamp((d.at - 0.25) * 0.5, 0, 0.3); wheel = c[2] + 0.05 * Math.sin(d.run * 7);
      if (d.at >= c[3]) { d.phase = 0; d.at = 0; d.corner = (d.corner + 1) % CORNERS.length; }
    }
    if (d.cut > 0) thr = Math.min(thr, 0.3);
    d.thr += clamp(thr - d.thr, -14 * dt, 7 * dt); d.brk += clamp(brk - d.brk, -6 * dt, 9 * dt);
    d.wheel += (wheel - d.wheel) * Math.min(1, turn * dt);
    d.v = clamp(d.v + (d.thr * 10.5 * (1 - d.v / 86) - d.brk * 18 - 0.6 * Math.abs(d.wheel) - 0.25) * dt, 14, 68);
    const rpm = 7900 * d.v / GEAR_TOP[d.gear];
    d.blink = rpm >= 7800 ? d.blink + dt : 0;
    if (d.blink > 0.38 && d.gear < 6 && d.phase !== 1) {
      if (++d.shifts % 9 === 0) { d.grind = 0.22; d.blink = 0.1; return; }
      d.gear++; d.since = 0; d.cut = 0.09; d.blink = 0;
    } else if (d.phase !== 0 && d.gear > 2 && d.since > 0.24 && 7900 * d.v / GEAR_TOP[d.gear - 1] < 7000) { d.gear--; d.since = 0; }
  }
  /* inputs (UI/InputsWidget.cs): trace, bars, wheel, brake bias, gear + speed, rev bar */
  // InputsWidget.TachHeight / TachMotion / DrawTach (1.5.7): 12 lamps in the middle, or a solid bar as wide as them
  const TL = 12;
  const tachHeight = fs => Math.round(Math.max(4, Math.max(7, fs * 0.9) * clamp(SS().inputs.TachSize == null ? 1 : SS().inputs.TachSize, 0.4, 2.5)));
  const tachMotion = () => ({ rpm: 0, at: -1 });
  function tachStep(m, rpm) {
    const dt = NOW - m.at; m.at = NOW;
    if (dt <= 0 || dt > 0.3) m.rpm = rpm; else m.rpm += (rpm - m.rpm) * (1 - Math.exp(-dt / 0.045));
    return m.rpm;
  }
  function tachWidth(h, w) {
    let lamp = Math.min(h, w / (TL + (TL - 1) * 0.5)); const gap = Math.max(1, Math.round(lamp * 0.5));
    lamp = Math.min(lamp, (w - gap * (TL - 1)) / TL); return lamp * TL + gap * (TL - 1);
  }
  function drawTach(t, x, y, w, h, mo) {
    if (w < 24 || h < 1) return;
    const all = SS(), s = all.inputs, cs = EF(s, all.Colors);
    const red = t.red, shift = t.shift > 0 ? t.shift : red > 0 ? red * 0.93 : 7000;
    const first = t.first > 0 && t.first < shift ? t.first : shift * 0.82, blink = t.blink > 0 ? t.blink : 0;
    let hi = blink > shift ? blink : shift + Math.max(100, (shift - first) * 0.25);
    if (blink <= 0 && red > shift) hi = Math.min(hi, red);
    const lo = Math.min(first - (shift - first) * 0.5, hi * 0.75), mid = (first + shift) / 2;
    const blinkAll = blink > 0 && t.rpm >= blink, off = blinkAll && (Math.floor(NOW * 8) & 1) === 1, own = s.TachCustom;
    const dark = own ? css(s.TachOffColor) : css(onLight() ? 0x26000000 : 0x33FFFFFF), green = own ? css(s.TachGreenColor) : css(cs.Positive), low = own ? css(s.TachLowColor) : green;
    const amber = own ? css(s.TachAmberColor) : css(cs.PitText), rd = own ? css(s.TachRedColor) : css(cs.Negative), bl = own ? css(s.TachBlinkColor) : rd;
    const rpm = P.dry ? t.rpm : tachStep(mo, t.rpm);
    const fill = off || t.rpm <= 1 ? 0 : blinkAll ? 1 : clamp((rpm - lo) / (hi - lo), 0, 1), style = s.TachStyle == null ? 1 : s.TachStyle | 0;
    const gs = 0.5;
    let lamp = Math.min(h, w / (TL + (TL - 1) * gs));
    const gap = Math.max(1, Math.round(lamp * gs));
    lamp = Math.min(lamp, (w - gap * (TL - 1)) / TL);
    const bw = lamp * TL + gap * (TL - 1);
    x = Math.round(x + (w - bw) / 2);
    if (style === 1) {
      const r = Math.min(4, h / 2);
      P.rect(dark, x, y, bw, h, r);
      if (fill <= 0) return;
      if (blinkAll) { P.rect(bl, x, y, bw, h, r); return; }
      const end = bw * fill, At = v => Math.round(bw * clamp((v - lo) / (hi - lo), 0, 1));
      P.clip(x, y, bw, h, r * P.cs);
      const zone = (b, a0, z) => { z = Math.min(z, end); if (z > a0) P.rect(b, x + a0, y, z - a0, h); };
      const x1 = At(first), x2 = At(mid), x3 = At(shift);
      if (low === green) zone(green, 0, x2); else { zone(low, 0, x1); zone(green, x1, x2); }
      zone(amber, x2, x3); zone(rd, x3, bw);
      P.pop(); return;
    }
    const lampAt = (b, lx) => style === 2 ? P.ell(b, lx + lamp / 2, y + h / 2, lamp / 2, lamp / 2) : P.rect(b, lx, y + (h - lamp) / 2, lamp, lamp, Math.min(3, lamp / 4));
    for (let i = 0; i < TL; i++) {
      const lx = x + i * (lamp + gap), on = clamp(fill * TL - i, 0, 1);
      if (on < 1) lampAt(dark, lx);
      if (on <= 0) continue;
      const v = lo + (hi - lo) * (i + 0.5) / TL;
      const b = blinkAll ? bl : v >= shift || i === TL - 1 ? rd : v >= mid ? amber : v >= first ? green : low;
      if (on < 1 && !P.dry) { P.c.save(); P.c.globalAlpha *= on; lampAt(b, lx); P.c.restore(); } else lampAt(b, lx);
    }
  }
  const CAR_TACH = () => ({ rpm: R.rpm, first: 6400, shift: 7500, blink: 7800, red: 8200 });
  W.inputs = function () {
    const N = 2400, ts = new Float64Array(N), thr = new Float32Array(N), brk = new Float32Array(N), clu = new Float32Array(N), str = new Float32Array(N), abs = new Uint8Array(N), tc = new Uint8Array(N);
    const tachMo = tachMotion(); let head = 0, count = 0, tick = -1, lastGear = null, glowStart = -10, glowColor = null;
    const idx = back => (head - 1 - back + N * 2) % N;
    function sample() {
      if (R.tick === tick) return; tick = R.tick;
      ts[head] = NOW; thr[head] = R.thr; brk[head] = R.brk; clu[head] = R.clu; str[head] = R.steer || 0; abs[head] = R.abs ? 1 : 0; tc[head] = R.tc ? 1 : 0;
      head = (head + 1) % N; if (count < N) count++;
    }
    function line(buf, now, win, x, y, w, h, col, lw) {
      if (P.dry) return;
      const c = P.c; c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath();
      c.moveTo(x + w, y + h - 1 - buf[idx(0)] * (h - 2));
      for (let k = 0; k < count; k++) { const i = idx(k), px = x + w - (now - ts[i]) / win * w; c.lineTo(px, y + h - 1 - buf[i] * (h - 2)); if (px < x) break; }
      c.stroke();
    }
    /* SteerLine: the wheel over time, middle = straight, up = left; the scale stretches for hairpins */
    let steerRange = Math.PI;
    function steerLine(now, win, x, y, w, h, col) {
      if (P.dry) return;
      let peak = 0; for (let k = 0; k < count; k++) { const i = idx(k); if (now - ts[i] > win) break; peak = Math.max(peak, Math.abs(str[i])); }
      steerRange += (Math.max(Math.PI, peak * 1.08) - steerRange) * 0.12; steerRange = Math.max(steerRange, peak);
      const c = P.c, k0 = (h / 2 - 2) / steerRange; c.strokeStyle = col; c.lineWidth = 1.5; c.lineJoin = 'round'; c.beginPath();
      c.moveTo(x + w, y + h / 2 - str[idx(0)] * k0);
      for (let k = 0; k < count; k++) { const i = idx(k), px = x + w - (now - ts[i]) / win * w; c.lineTo(px, y + h / 2 - str[i] * k0); if (px < x) break; }
      c.stroke();
    }
    function steerDegrees(x, y, w, h, fs, col) {
      const a = count ? str[idx(0)] : 0, f = Math.max(8, fs * 0.8), th = f * 1.3, tw = f * 2.6;
      if (h < th * 2 || w < tw * 2) return;
      const ly = y + h / 2 - a / steerRange * (h / 2 - 2); let ty = a >= 0 ? ly + 2 : ly - 2 - th; ty = clamp(ty, y, y + h - th);
      const deg = Math.round(Math.abs(a) * 180 / Math.PI) + '°', dw = f * 0.6 * deg.length + 6;
      P.rect(css(onLight() ? 0xB0FFFFFF : 0xB0000000), x + w - dw, ty, dw, th, 2);
      P.text(deg, x + w - tw - 3, ty, tw, th, f, col, AR, true);
    }
    function highlight(buf, flag, now, win, x, y, w, h, col) {
      if (P.dry) return;
      const c = P.c; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); let open = false;
      for (let k = 0; k < count - 1; k++) {
        const i = idx(k), j = idx(k + 1), px = x + w - (now - ts[i]) / win * w;
        if (px < x) break;
        if (flag[i]) { if (!open) { c.moveTo(px, y + h - 1 - buf[i] * (h - 2)); open = true; } c.lineTo(x + w - (now - ts[j]) / win * w, y + h - 1 - buf[j] * (h - 2)); }
        else open = false;
      }
      c.stroke();
    }
    function marks(flag, now, win, x, y, w, h, col) {
      for (let k = 0; k < count; k++) { const i = idx(k), px = x + w - (now - ts[i]) / win * w; if (px < x) break; if (flag[i]) P.rect(col, px - 0.75, y, 1.5, h); }
    }
    function bar(x, y, w, h, v, b, fs, s, cs) {
      v = clamp(v, 0, 1);
      P.rect(css(onLight() ? 0x1C000000 : 0x55000000), x, y, w, h, 2);
      P.rect(b, x, y + h - h * v, w, h * v, 2);
      P.text(String(Math.round(v * 100)), x - 6, s.BarLabelsTop ? y - fs * 1.1 : y + h, w + 12, fs * 1.1, fs * 0.7, css(cs.DimText), AC);
    }
    function wheel(cx, cy, r, ang, style) {
      P.push(0, 0, ang, cx, cy);
      const im = style >= 1 && img('assets/brands/wheel-gtneo.png');
      if (im) { const w = r * 1.8, h = w / (im.naturalWidth / im.naturalHeight); if (onLight() && !P.dry) P.c.filter = 'invert(1) brightness(0.35)'; P.img(im, cx - w / 2, cy - h / 2, w, h); if (!P.dry) P.c.filter = 'none'; P.pop(); return; }
      const ink = css(onLight() ? 0xFF2A2B2E : 0xFFE6E9EF);
      P.ell(null, cx, cy, r * 0.85, r * 0.85, ink, Math.max(2, r * 0.15));
      P.line(ink, Math.max(2, r * 0.14), cx - r * 0.8, cy, cx + r * 0.8, cy); P.line(ink, Math.max(2, r * 0.14), cx, cy, cx, cy + r * 0.8);
      P.rect(css(0xFFE5484D), cx - r * 0.07, cy - r * 0.95, r * 0.14, r * 0.28, 1);
      P.pop();
    }
    function glow(s, x, y, w, h) {
      if (R.grind) { glowColor = s.ShiftFailColor; glowStart = NOW; }
      else if (lastGear !== null && R.gear !== lastGear) { glowColor = R.gear > lastGear ? s.ShiftUpColor : s.ShiftDownColor; glowStart = NOW; }
      lastGear = R.gear;
      if (!s.ShiftGlow) return;
      const k = (NOW - glowStart) / 0.45;
      if (k < 0 || k >= 1 || !glowColor) return;
      const a = Math.round((1 - k * k) * 20) / 20, rx = Math.round(x) + 1, ry = Math.round(y) + 1, rw = Math.round(w) - 2, rh = Math.round(h) - 2;
      P.rect(css(glowColor, 0.3 * a), rx, ry, rw, rh, 6);
      P.srect(css(glowColor, 0.35 * a), 5, rx + 2.5, ry + 2.5, rw - 5, rh - 5, 5);
      P.srect(css(glowColor, 0.95 * a), 2, rx + 1, ry + 1, rw - 2, rh - 2, 6);
    }
    const gapsSm = Smoother(); gapsSm.tau = 0.4; gapsSm.hold = 0.2;
    const WET = ['', 'i.w1', 'i.w2', 'i.w3', 'i.w4', 'i.w5', 'i.w6', 'i.w7'];
    let left = [], right = [];
    function cells(s, cs, fs) {
      left = []; right = [];
      const txt = css(cs.Text);
      const add = (to, label, value, widest, b) => to.push({ label, value, b: value === '-' ? css(cs.DimText) : b, w: Math.ceil(Math.max(P.width(label, fs * 0.68), P.width(widest, fs, true))) + 2 });
      if (s.ShowBrakeBias) add(left, 'BB', R.bb.toFixed(1), '88.8', txt);
      if (s.ShowWater) add(left, L('i.c.water'), Math.round(91 + Math.sin(R.time * 0.05) * 3) + '°', '188°', txt);
      if (s.ShowOil) add(left, L('i.c.oil'), Math.round(104 + Math.sin(R.time * 0.04) * 4) + '°', '188°', txt);
      if (s.ShowWetness) add(left, L('i.c.track'), L(WET[1]), L(SS().Language === 'en' ? 'i.w7' : 'i.w2'), txt);
      if (!s.ShowGaps) return;
      let ah = null, be = null;
      for (const rr of M.rel) {
        if (rr.car === M.player || rr.car.inPit) continue;
        if (rr.dist > 0) { if (!ah || rr.dist < ah.dist) ah = rr; } else if (!be || rr.dist > be.dist) be = rr;
      }
      const m = s.GapUnit === 1;
      [[ 'i.c.ahead', ah, 0 ], [ 'i.c.behind', be, 1 ]].forEach(([key, rr, f]) => {
        let v = '-', b = txt;
        if (rr) {
          let d = m ? Math.abs(rr.dist) * R.len : Math.abs(rr.delta);
          d = gapsSm.get(rr.car.i, f + (m ? 2 : 0), d, m ? 150 : 3);
          v = m ? Math.round(d) + ' ' + L('i.c.m') : d.toFixed(d >= 100 ? 1 : 2);
          b = rr.lapDiff < 0 ? css(vivid(0xFFFF8A80)) : rr.lapDiff > 0 ? css(vivid(0xFF8FD3FF)) : txt;
        }
        add(right, L(key), v, m ? '8888 ' + L('i.c.m') : '188.88', b);
      });
    }
    const cellsW = (c, gap) => c.length ? c.reduce((a, x) => a + x.w, 0) + gap * (c.length - 1) : 0;
    function drawCells(c, x, room, y, h, fs, gap, k, cs) {
      if (!c.length) return;
      const dim = css(cs.DimText); let cx = x + (room - cellsW(c, gap) * k) / 2;
      const f = Math.floor(fs * k * 4) / 4, lh = f * 0.75; y = Math.round(y + (h - lh - f) / 2);
      for (const e of c) { const w = e.w * k; P.text(e.label, cx, y, w, lh, f * 0.68, dim, AC); P.text(e.value, cx, y + lh, w, f, f, e.b, AC, true); cx += w + gap * k; }
    }
    function draw() {
      sample();
      const all = SS(), s = all.inputs, cs = EF(s, all.Colors), fs = clamp(s.FontSize, 8, 32), bg = clamp(s.BgOpacity, 0, 1);
      const h = Math.max(40, s.Height), pad = 6, traceW = s.ShowTrace ? Math.max(60, s.TraceWidth) : 0, barW = Math.max(8, fs * 0.95);
      const nBars = s.ShowBars ? (s.ShowClutch ? 3 : 2) : 0, barsW = nBars ? nBars * (barW + 5) + 4 : 0, wheelD = s.ShowSteering ? h - pad * 2 : 0;
      const gearW = s.ShowGearSpeed ? fs * 4.2 : 0, bbW = 0;
      let totalW = pad + (traceW ? traceW + pad : 0) + (barsW ? barsW + pad : 0) + (wheelD ? wheelD + pad : 0) + (gearW ? gearW + pad : 0), shiftX = 0;
      if (totalW < 40) totalW = 40;
      cells(s, cs, fs);
      let barH = s.ShowTach ? tachHeight(fs) : 0;
      const barLen = s.ShowTach ? tachWidth(barH, 1e9) : 0, cellGap = fs * 0.9;
      const leftW = cellsW(left, cellGap), rightW = cellsW(right, cellGap), side = Math.max(leftW, rightW), hasCells = side > 0;
      let two = false, k = 1;
      if (hasCells) {
        k = (totalW - pad * 2) / (barLen + 2 * (side + cellGap));
        two = barLen > 0 && k < 0.75;
        if (two || barLen <= 0) k = (totalW - pad * 2) / (leftW + rightW + (leftW > 0 && rightW > 0 ? cellGap : 0));
        if (k < 0.6) { const wide = Math.ceil((totalW - pad * 2) * 0.6 / k) + pad * 2; shiftX = Math.round((wide - totalW) / 2); totalW = wide; k = 0.6; }
        k = Math.min(1, k);
      }
      if (!two) barH = Math.round(barH * k);
      const cellH = hasCells ? Math.round(fs * k * 1.75) : 0, lineH = two ? barH + 4 + cellH : Math.max(barH, cellH), tachH = lineH > 0 ? lineH + pad : 0;
      P.rect(css(cs.RowBg, bg), 0, 0, totalW, h + tachH, 6);
      if (tachH) {
        const inner = totalW - pad * 2;
        if (barH > 0) drawTach(CAR_TACH(), pad, two ? pad : pad + Math.round((lineH - barH) / 2), inner, barH, tachMo);
        const cy = two ? pad + barH + 4 : pad, ch = two ? cellH : lineH;
        if (two || barLen <= 0) { drawCells(left, pad, leftW * k, cy, ch, fs, cellGap, k, cs); drawCells(right, totalW - pad - rightW * k, rightW * k, cy, ch, fs, cellGap, k, cs); }
        else { const room = (inner - barLen * k) / 2; drawCells(left, pad, room, cy, ch, fs, cellGap, k, cs); drawCells(right, totalW - pad - room, room, cy, ch, fs, cellGap, k, cs); }
        P.push(0, tachH);
      }
      let x = pad + shiftX;
      if (traceW) {
        const ty = pad, th = h - pad * 2, now = NOW, win = clamp(s.TraceSeconds, 1, 30);
        P.rect(css(onLight() ? 0x12000000 : 0x40000000), x, ty, traceW, th, 3);
        for (let i = 1; i < 4; i++) P.rect(css(onLight() ? 0x1A000000 : 0x22FFFFFF), x, ty + th * i / 4 - 0.5, traceW, 1);
        if (count > 1) {
          P.clip(x, ty, traceW, th);
          if (s.ShowSteerLine !== false) steerLine(now, win, x, ty, traceW, th, css(cs.Accent));
          if (s.ShowClutch) line(clu, now, win, x, ty, traceW, th, css(s.ClutchColor), 1.5);
          line(thr, now, win, x, ty, traceW, th, css(s.ThrottleColor), 2);
          if (s.ShowTc && s.TcStyle !== 1) highlight(thr, tc, now, win, x, ty, traceW, th, css(s.TcColor));
          line(brk, now, win, x, ty, traceW, th, css(s.BrakeColor), 2);
          if (s.AbsStyle !== 1) highlight(brk, abs, now, win, x, ty, traceW, th, css(s.AbsColor));
          if (s.AbsStyle !== 0) marks(abs, now, win, x, ty + th - 4, traceW, 4, css(s.AbsColor));
          if (s.ShowTc && s.TcStyle !== 0) marks(tc, now, win, x, ty, traceW, 4, css(s.TcColor));
          if (s.ShowSteerLine !== false) steerDegrees(x, ty, traceW, th, fs, css(cs.Accent));
          P.pop();
        }
        if (s.ShowFps || EDIT) P.text('60 fps', x + 4, ty + 2, traceW - 8, fs, fs * 0.7, css(inkC(), 0.66), AR);
        x += traceW + pad;
      }
      if (nBars) {
        const lh = fs * 1.1, by = s.BarLabelsTop ? pad + lh : pad, bh = h - pad * 2 - lh;
        if (s.ShowClutch) { bar(x, by, barW, bh, R.clu, css(s.ClutchColor), fs, s, cs); x += barW + 5; }
        bar(x, by, barW, bh, R.brk, css(R.abs ? s.AbsColor : s.BrakeColor), fs, s, cs); x += barW + 5;
        bar(x, by, barW, bh, R.thr, css(s.ShowTc && R.tc ? s.TcColor : s.ThrottleColor), fs, s, cs); x += barW + 5;
        x += 4 + pad;
      }
      if (wheelD) { wheel(x + wheelD / 2, h / 2, wheelD / 2, -R.steer, s.WheelStyle); x += wheelD + pad; }
      if (bbW) {
        const lh = fs, vh = fs * 1.5, top = (h - lh - vh) / 2;
        P.text('BB', x, top, bbW, lh, fs * 0.75, css(cs.DimText), AC, true);
        P.text(R.bb.toFixed(1), x, top + lh, bbW, vh, fs * 1.25, css(cs.Text), AC, true);
        x += bbW + pad;
      }
      if (gearW) {
        glow(s, x, 2, gearW, h - 4);
        const t = CAR_TACH(), shiftNow = s.ShowTach && R.gear > 0 && R.rpm >= t.shift, blinkOff = shiftNow && R.rpm >= t.blink && (Math.floor(NOW * 8) & 1) === 1;
        const gc = shiftNow && !blinkOff ? (s.TachCustom ? css(R.rpm >= t.blink ? s.TachBlinkColor : s.TachRedColor) : css(cs.Negative)) : css(cs.Text);
        P.text(String(R.gear), x, pad, gearW, h * 0.6, h * 0.48, gc, AC, true);
        P.text(String(Math.round(s.Kmh ? R.speed * 3.6 : R.speed * 2.23694)), x, h * 0.55, gearW, h * 0.25, fs * 1.1, css(cs.Text), AC, true);
        P.text(s.Kmh ? 'km/h' : 'mph', x, h * 0.75, gearW, h * 0.2, fs * 0.7, css(cs.DimText), AC);
        x += gearW + pad;
      }
      if (tachH) P.pop();
      return [Math.ceil(totalW), Math.ceil(h + tachH), true];
    }
    return { draw };
  };

  /* pit limiter (UI/PitWidget.cs), shown with its sample values like the app does while you set it up */
  W.pit = function () {
    return {
      draw() {
        const all = SS(), ps = all.pit, cs = EF(ps, all.Colors), fs = clamp(ps.FontSize, 8, 32), bg = clamp(ps.BgOpacity, 0, 1);
        const speed = 78, limit = 80, dist = 120, width = Math.round(fs * 15), pad = Math.round(fs * 0.7), bannerH = Math.round(fs * 2.6);
        const okC = hex(cs.Positive), badC = hex(cs.Negative), accC = hex(cs.Accent), bodyH = Math.round(fs * 3.0) + Math.round(fs * 2.4);
        P.part(css(cs.RowBg, bg), 0, bannerH, width, bodyH, 6, false);
        P.part(css(accC), 0, 0, width, bannerH, 6, true);
        P.text(L('p.on'), 0, 0, width, bannerH, fs * 1.15, luma(accC) > 0.55 ? css(0xFF121211) : css(WHITE), AC, true);
        let y = bannerH; const rowH = Math.round(fs * 3.0), k = ps.Kmh ? 1 : 0.621371, unit = ps.Kmh ? 'km/h' : 'mph';
        P.text(String(Math.round(speed * k)), pad, y, width * 0.5, rowH, fs * 2.0, css(okC), AL, true);
        P.text(`${L('p.limit')} ${Math.round(limit * k)} ${unit}`, width * 0.4, y, width * 0.6 - pad, rowH, fs * 0.9, css(cs.DimText), AR);
        y += rowH;
        const dh = Math.round(fs * 2.4), bw = width - pad * 2, bh = Math.max(4, Math.round(fs * 0.35)), by = y + dh * 0.6;
        P.text(`${L('p.line')}: ${dist} m`, pad, y, width - pad * 2, dh * 0.55, fs * 0.85, css(cs.Text), AL, true);
        P.rect(css(mix(cs.RowAltBg, inkC(), 0.08)), pad, by, bw, bh, bh / 2);
        P.rect(css(accC), pad, by, Math.round(bw * clamp(dist / 300, 0, 1)), bh, bh / 2);
        y += dh;
        return [width, Math.ceil(y)];
      }
    };
  };


  /* radio (UI/RadioWidget.cs): the site has no sound, so it plays made-up stations; the buttons and the knob work with the mouse */
  const RADIO = { on: true, idx: 0, vol: 0.6, volAt: -9, hover: -1, held: -1,
    st: [['Slipstream FM', 'Night Stint - Slipstream Sound'], ['Pit Lane Radio', 'Green Flag - The Apexes'], ['Le Mans Night', 'Hunaudières - Midnight Drive'],
      ['Eau Rouge FM', 'Raidillon - Belgian Waffle Club'], ['Lo-Fi Garage', 'Cold Tyres - Out Lap'], ['Classic Rock 24/7', 'Long Stint - The Pit Crew']] };
  W.radio = function () {
    const band = new Array(11).fill(0), bar = new Array(11).fill(0);
    let last = 0, runFrom = 0, runText = '';
    const Dir = v => { const a = (135 + 270 * v) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
    function arc(cx, cy, r, from, to, col, t) {
      if (P.dry) return; const c = P.c; c.strokeStyle = col; c.lineWidth = t; c.lineCap = 'round'; c.beginPath();
      c.arc(cx, cy, r, (135 + 270 * from) * Math.PI / 180, (135 + 270 * to) * Math.PI / 180); c.stroke();
    }
    function draw() {
      const all = SS(), rs = all.radio, cs = EF(rs, all.Colors), fs = clamp(rs.FontSize, 8, 32), now = NOW;
      const dt = last > 0 ? clamp(now - last, 0, 0.2) : 0; last = now;
      const on = RADIO.on, st = RADIO.st[RADIO.idx];
      const pad = Math.round(fs * 0.7), knob = Math.round(fs * 6.1), dispW = Math.round(fs * 19.5);
      const dispH = Math.round(fs * 4.1), keyH = Math.round(fs * 1.75), gap = Math.round(fs * 0.45);
      const Wd = pad * 3 + knob + dispW, H = pad * 2 + dispH + gap + keyH, dx = pad * 2 + knob, dy = pad;
      const body = hex(cs.HeaderBg), text = hex(cs.Text), dim = hex(cs.DimText), acc = hex(cs.Accent);
      const key = mix(body, inkC(), 0.10), keyHot = mix(body, inkC(), 0.20);
      const R_ = this._r = { W: Wd, H, keys: [], prev: null, next: null, knob: null };
      P.rect(css(cs.HeaderBg, clamp(rs.BgOpacity, 0, 1)), 0, 0, Wd, H, 7);
      /* knob: middle = on / off, the ring = volume */
      const cx = pad + knob / 2, cy = H / 2, r = knob / 2, t = Math.max(3, r * 0.10), rr = r - t / 2, vol = RADIO.vol;
      R_.knob = [cx, cy, r];
      arc(cx, cy, rr, 0, 1, css(key), t);
      if (vol > 0.004) arc(cx, cy, rr, 0, vol, css(on ? acc : dim), t);
      const inner = r - t * 2.1;
      P.ell(css(RADIO.hover === 100 || RADIO.hover === 101 ? keyHot : key), cx, cy, inner, inner);
      if (!P.dry) {
        const c = P.c, a = Dir(vol); c.lineCap = 'round';
        c.strokeStyle = css(text); c.lineWidth = Math.max(2, t * 0.7); c.beginPath();
        c.moveTo(cx + a[0] * inner * 0.72, cy + a[1] * inner * 0.72); c.lineTo(cx + a[0] * inner * 0.9, cy + a[1] * inner * 0.9); c.stroke();
        const q = r * 0.24; c.strokeStyle = css(on ? acc : RADIO.hover === 100 ? text : dim); c.lineWidth = Math.max(1.6, r * 0.07);
        c.beginPath(); c.arc(cx, cy, q, -Math.PI / 2 + 0.88, -Math.PI / 2 - 0.88 + Math.PI * 2); c.stroke();
        c.beginPath(); c.moveTo(cx, cy - q * 1.25); c.lineTo(cx, cy - q * 0.2); c.stroke();
      }
      /* display */
      P.rect(css(cs.RowBg), dx, dy, dispW, dispH, 4);
      const ip = Math.round(fs * 0.65), barsW = rs.Bars ? Math.round(fs * 4.4) : 0, tw_ = dispW - ip * 2 - (barsW > 0 ? barsW + ip : 0);
      const l1 = Math.round(dispH * 0.52), l2 = dispH - l1, showVol = now - RADIO.volAt < 1.5 && now >= RADIO.volAt;
      const name = showVol ? L('rd.volume') + '  ' + Math.round(vol * 100) + '%' : st[0];
      P.text(name, dx + ip, dy + fs * 0.15, tw_, l1, fs * 1.18, css(on || showVol ? text : dim), AL, true, true);
      const low = on ? st[1] : L('rd.off'), size = fs * 0.92, ly = dy + l1 - fs * 0.15;
      if (low !== runText) { runText = low; runFrom = now; }
      const w0 = P.width(low, size);
      if (w0 <= tw_ || P.dry) P.text(low, dx + ip, ly, tw_, l2, size, css(on ? acc : dim), AL, false, true);
      else {
        const lap = w0 + size * 3; let off = Math.max(0, (now - runFrom) - 2) * size * 2.6; if (off >= lap) { runFrom = now; off = 0; }
        const c = P.c; c.save(); c.beginPath(); c.rect(dx + ip, ly, tw_, l2); c.clip();
        P.text(low, dx + ip - off, ly, w0 + 4, l2, size, css(acc), AL); P.text(low, dx + ip - off + lap, ly, w0 + 4, l2, size, css(acc), AL);
        c.restore();
      }
      if (barsW > 0) {
        const bx = dx + dispW - ip - barsW, by = dy + ip, bh = dispH - ip * 2, n = bar.length, step = barsW / n, bw = Math.max(1.5, step * 0.62);
        for (let i = 0; i < n; i++) {
          band[i] = on ? 0.35 + 0.3 * Math.sin(now * 5 + i * 1.3) + 0.25 * Math.sin(now * 3.1 + i * 2.7) : 0;
          const v = clamp(band[i], 0, 1);
          bar[i] = v > bar[i] ? bar[i] + (v - bar[i]) * Math.min(1, dt * 22) : Math.max(v, bar[i] - dt * 1.7);
          const h = Math.max(2, bh * bar[i]);
          P.rect(css(on ? acc : mix(hex(cs.RowBg), dim, 0.5)), bx + i * step, by + bh - h, bw, h);
        }
      }
      /* buttons: previous, stations 1 to 6, next */
      const ky = dy + dispH + gap, cellW = (dispW - gap * 7) / 8;
      for (let i = 0; i < 8; i++) {
        const x = Math.round(dx + i * (cellW + gap)), w = Math.round(cellW), id = i === 0 ? 102 : i === 7 ? 103 : i - 1;
        const cur = id < 6 && id === RADIO.idx, hot = RADIO.hover === id;
        const back = cur ? (on ? acc : mix(body, acc, 0.45)) : hot ? keyHot : key;
        P.rect(css(back), x, ky, w, keyH, 4);
        const ink = cur ? (luma(back) > 0.5 ? 0xFF0B0E13 : 0xFFFFFFFF) : text;
        if (id >= 102) {
          const d = id === 102 ? -1 : 1; (id === 102 ? (R_.prev = [x, ky, w, keyH]) : (R_.next = [x, ky, w, keyH]));
          if (!P.dry) {
            const c = P.c, h = fs * 0.72, ww = h * 0.72, mx = x + w / 2, my = ky + keyH / 2; c.fillStyle = css(ink);
            c.beginPath(); c.moveTo(mx - d * ww * 0.65, my - h / 2); c.lineTo(mx + d * ww * 0.45, my); c.lineTo(mx - d * ww * 0.65, my + h / 2); c.closePath(); c.fill();
            const b = Math.max(2, fs * 0.14); c.fillRect(mx + d * ww * 0.62 - b / 2, my - h / 2, b, h);
          }
        } else { R_.keys[id] = [x, ky, w, keyH]; P.text(String(id + 1), x, ky, w, keyH, fs * 0.95, css(ink), AC, true); }
      }
      return [Wd, H];
    }
    return { draw };
  };
  /* the mouse on the radio: x, y in the widget's own units */
  function radioAt(r, x, y) {
    if (!r) return -1;
    const inR = b => b && x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3];
    for (let i = 0; i < 6; i++) if (inR(r.keys[i])) return i;
    if (inR(r.prev)) return 102; if (inR(r.next)) return 103;
    const [cx, cy, rad] = r.knob, d = Math.hypot(x - cx, y - cy);
    return d < rad * 0.5 ? 100 : d < rad * 1.1 ? 101 : -1;
  }
  function radioTurn(r, x, y) {
    let a = Math.atan2(y - r.knob[1], x - r.knob[0]) * 180 / Math.PI - 135; if (a < 0) a += 360;
    const v = a <= 270 ? a / 270 : a < 315 ? 1 : 0;
    if (RADIO.held === 101 && Math.abs(v - RADIO.vol) > 0.6) return;
    RADIO.vol = v; RADIO.volAt = NOW;
  }
  /* safety rating estimate (UI/SafetyWidget.cs) */
  W.safety = function () {
    const Sr = v => v.toFixed(2), Signed = v => (v >= 0.005 ? '+' : v <= -0.005 ? '-' : '') + Math.abs(v).toFixed(2);
    function cell(x, y, w, h, label, value, vb, fs, cs) {
      const lh = h * 0.38;
      P.text(label, x, y + h * 0.04, w - 6, lh, fs * 0.72, css(cs.DimText), AL, false, true);
      P.text(value, x, y + lh, w - 6, h - lh, fs * 1.15, vb, AL, true, true);
    }
    return {
      draw() {
        const all = SS(), ss = all.safety, cs = EF(ss, all.Colors), fs = clamp(ss.FontSize, 8, 32), bg = clamp(ss.BgOpacity, 0, 1);
        const me = M.player, turns = 19, corners = Math.max(0, me.prog) * turns, inc = 2, atEnd = (Math.max(0, me.prog) + Math.ceil(R.remain / me.pace) + 1 - me.pct) * turns;
        const start = 1.89, delta = corners * 0.00125 - inc * 0.04, proj = start + delta, clean = start + atEnd * 0.00125 - inc * 0.04;
        const safeLeft = Math.max(0, Math.floor(corners * 0.00125 / 0.04) - inc);
        const pad = Math.round(fs * 0.8), width = Math.round(fs * 18), headH = Math.round(fs * 2.3);
        const txt = css(cs.Text), dim = css(cs.DimText), pos = css(cs.Positive), neg = css(cs.Negative), acc = css(cs.Accent);
        const finish = ss.ShowFinish && atEnd > corners + 0.5, jump = Math.floor(proj + 1e-9) !== Math.floor(start + 1e-9);
        const mainH = Math.round(fs * 3.4), capH = Math.round(fs * 1.15), jumpH = jump ? Math.round(fs * 1.4) : 0, barH = Math.max(4, Math.round(fs * 0.35)), cellH = Math.round(fs * 2.55), colW = (width - pad * 2) / 2;
        let height = headH + mainH + capH + jumpH;
        if (ss.ShowDetails) height += pad * 0.4 + barH + pad * 0.5 + cellH * 2 + (finish ? cellH : 0) + cellH;
        height += pad * 0.5;
        P.part(css(cs.HeaderBg, bg), 0, 0, width, headH, 6, true);
        P.part(css(cs.RowBg, bg), 0, headH, width, height - headH, 6, false);
        P.rect(acc, 0, headH - 2, width, 2);
        P.text(L('sr.title'), pad, 0, width * 0.6, headH, fs * 0.85, txt, AL, true);
        const est = L('sr.est'), ew = P.width(est, fs * 0.68) + fs * 0.9, eh = Math.round(fs * 1.25), ex = width - pad - ew, ey = Math.round((headH - eh) / 2);
        P.rect(css(mix(cs.HeaderBg, cs.DimText, 0.22)), ex, ey, ew, eh, eh / 2); P.text(est, ex, ey, ew, eh, fs * 0.68, dim, AC);
        let y = headH;
        const bs = Math.round(fs * 2.1), by = y + Math.round((mainH - bs) / 2), cc = 0xFFE0781F;
        P.rect(css(cc), pad, by, bs, bs, 4); P.text('D', pad, by, bs, bs, fs * 1.15, luma(cc) > 0.6 ? css(0xFF111111) : css(WHITE), AC, true);
        let x = pad + bs + Math.round(fs * 0.6);
        const a = Sr(start), aw = P.width(a, fs * 1.25, true);
        P.text(a, x, y, aw + 2, mainH, fs * 1.25, dim, AL, true); x += aw + Math.round(fs * 0.5);
        const ay = y + mainH / 2, al = Math.round(fs * 1.1), ah = Math.round(fs * 0.38), lw = Math.max(1.5, fs * 0.12);
        P.line(dim, lw, x, ay, x + al, ay); P.line(dim, lw, x + al - ah, ay - ah, x + al, ay); P.line(dim, lw, x + al - ah, ay + ah, x + al, ay);
        x += al + Math.round(fs * 0.5);
        const pb = Math.abs(delta) < 0.005 ? txt : delta > 0 ? pos : neg, b = Sr(proj), bw = P.width(b, fs * 2.0, true);
        P.text(b, x, y, bw + 4, mainH, fs * 2.0, pb, AL, true);
        const rx = x + bw + Math.round(fs * 0.5); P.text(Signed(delta), rx, y, width - pad - rx, mainH, fs * 1.1, pb, AR, true, true);
        y += mainH;
        P.text(L('sr.now'), pad, y - Math.round(fs * 0.5), width - pad * 2, capH, fs * 0.72, dim, AL, false, true); y += capH;
        if (jump) { const edge = proj > start ? Math.floor(proj) : Math.floor(start); P.text(fmt(L('sr.jump'), proj > start ? '+0.40' : '-0.40', Sr(edge)), pad, y - Math.round(fs * 0.35), width - pad * 2, jumpH, fs * 0.78, proj > start ? pos : neg, AL, true, true); y += jumpH; }
        if (ss.ShowDetails) {
          y += pad * 0.4;
          const bw2 = width - pad * 2;
          P.rect(css(mix(cs.RowAltBg, inkC(), 0.08)), pad, y, bw2, barH, barH / 2);
          const frac = clamp(corners / atEnd, 0, 1); if (frac > 0) P.rect(acc, pad, y, Math.max(barH, Math.round(bw2 * frac)), barH, barH / 2);
          y += barH + pad * 0.5;
          cell(pad, y, colW, cellH, L('sr.corners'), String(Math.floor(corners)), txt, fs, cs);
          cell(pad + colW, y, colW, cellH, L('sr.inc'), inc + 'x', txt, fs, cs); y += cellH;
          cell(pad, y, colW, cellH, L('sr.cpi'), (corners / inc).toFixed(0), txt, fs, cs);
          cell(pad + colW, y, colW, cellH, L('sr.spare'), safeLeft + 'x', safeLeft > 0 ? pos : neg, fs, cs); y += cellH;
          cell(pad, y, colW, cellH, L('sr.topen'), '15x', txt, fs, cs); cell(pad + colW, y, colW, cellH, L('sr.todq'), '23x', txt, fs, cs); y += cellH;
          if (finish) {
            const fd = clean - start, fb = fd >= 0.005 ? pos : fd <= -0.005 ? neg : txt, lh = cellH * 0.38;
            P.text(L('sr.finish'), pad, y + cellH * 0.04, colW * 2 - 6, lh, fs * 0.72, dim, AL, false, true);
            const fv = Sr(clean), fw = P.width(fv, fs * 1.15, true);
            P.text(fv, pad, y + lh, fw + 4, cellH - lh, fs * 1.15, fb, AL, true);
            P.text(fmt(L('sr.fromstart'), Signed(fd), Sr(start)), pad + fw + Math.round(fs * 0.5), y + lh, colW * 2 - fw - Math.round(fs * 0.5) - 6, cellH - lh, fs * 0.85, fb, AL, true, true);
            y += cellH;
          }
        }
        return [Math.ceil(width), Math.ceil(height)];
      }
    };
  };

  /* wind (UI/WindWidget.cs) */
  W.wind = function () {
    let ang = NaN, vel = 0, flow = 0, last = 0;
    const wrap = a => { a %= Math.PI * 2; if (a > Math.PI) a -= Math.PI * 2; if (a <= -Math.PI) a += Math.PI * 2; return a; };
    return {
      draw() {
        const all = SS(), ws = all.wind, cs = EF(ws, all.Colors), fs = clamp(ws.FontSize, 8, 32), bg = clamp(ws.BgOpacity, 0, 1);
        const pad = Math.round(fs * 0.8), width = Math.round(fs * 12), headH = Math.round(fs * 2.3), dial = width - pad * 2, labelH = ws.ShowLabel ? Math.round(fs * 2.0) : 0;
        const height = headH + pad * 0.7 + dial + (labelH > 0 ? labelH : pad * 0.7), txt = css(cs.Text);
        const target = wrap(R.windDir - R.yaw), v = Math.max(0, R.windVel), dt = last > 0 ? clamp(NOW - last, 0, 0.2) : 0; last = NOW;
        if (isNaN(ang)) { ang = target; vel = v; }
        ang = wrap(ang + wrap(target - ang) * (1 - Math.exp(-dt / 0.18))); vel += (v - vel) * (1 - Math.exp(-dt / 0.5));
        const calm = vel < 0.5;
        const sp = ws.Unit === 1 ? vel.toFixed(1) + ' ' + L('wd.ms') : ws.Unit === 2 ? Math.round(vel * 2.23694) + ' mph' : Math.round(vel * 3.6) + ' ' + L('wd.kmh');
        P.part(css(cs.HeaderBg, bg), 0, 0, width, headH, 6, true);
        P.part(css(cs.RowBg, bg), 0, headH, width, height - headH, 6, false);
        P.rect(css(cs.Accent), 0, headH - 2, width, 2);
        P.text(L('wd.title'), pad, 0, width * 0.45, headH, fs * 0.85, txt, AL, true);
        P.text(sp, width * 0.4, 0, width * 0.6 - pad, headH, fs * 1.15, txt, AR, true, true);
        const Rr = dial / 2, cx = pad + Rr, cy = headH + pad * 0.7 + Rr;
        P.ell(css(mix(cs.RowAltBg, BLACK, 0.15), bg), cx, cy, Rr - 1, Rr - 1, css(cs.DimText, 0.35), Math.max(1, fs * 0.08));
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, s = Math.sin(a), co = -Math.cos(a), r0 = Rr * (i % 3 === 0 ? 0.84 : 0.89); P.line(css(cs.DimText, 0.55), Math.max(1, fs * 0.08), cx + s * r0, cy + co * r0, cx + s * Rr * 0.95, cy + co * Rr * 0.95); }
        const sa = Math.sin(ang), ca = Math.cos(ang), fx = -sa, fy = ca, nx = ca, ny = sa;
        if (ws.Flow && !calm) {
          const speedPx = Rr * Math.min(2.5, 0.25 + vel * 0.14); flow = (flow + dt * speedPx) % (Rr * 24);
          const Lh = Rr * 0.28, span = Rr * 2.6;
          for (let i = 0; i < 9; i++) {
            const vv = (i / 8 * 2 - 1) * Rr * 0.78, phase = (i * 0.618 % 1) * span, u = (flow + phase) % span - span / 2 + Lh / 2, mid = u - Lh / 2;
            let fade = clamp((Rr * 0.9 - Math.hypot(mid, vv)) / (Rr * 0.3), 0, 1); if (fade <= 0.02) continue;
            fade = Math.round(fade * 10) / 10;
            P.line(css(cs.Text, 0.32 * fade), Math.max(1, fs * 0.1), cx + fx * (u - Lh) + nx * vv, cy + fy * (u - Lh) + ny * vv, cx + fx * u + nx * vv, cy + fy * u + ny * vv);
          }
        }
        const cw = Math.round(Rr * 0.30), chh = Math.round(Rr * 0.62);
        P.rect(css(mix(cs.Text, cs.RowBg, 0.25)), cx - cw / 2, cy - chh / 2, cw, chh, cw * 0.38 / Math.max(0.01, P.cs));
        P.rect(css(cs.HeaderBg), cx - cw * 0.36, cy - chh * 0.22, cw * 0.72, chh * 0.2, cw * 0.12);
        P.rect(css(cs.HeaderBg), cx - cw * 0.32, cy + chh * 0.22, cw * 0.64, chh * 0.12, cw * 0.1);
        const sx = sa, sy = -ca, ab = css(calm ? cs.DimText : cs.Accent), rTip = Rr * 0.5, rBase = Rr * 0.8, hd = Rr * 0.17;
        const tx = cx + sx * rTip, ty = cy + sy * rTip, hx = cx + sx * (rTip + hd), hy = cy + sy * (rTip + hd);
        P.line(ab, Math.max(2, fs * 0.22), cx + sx * rBase, cy + sy * rBase, hx, hy);
        P.poly(ab, [tx, ty, hx + nx * hd * 0.62, hy + ny * hd * 0.62, hx - nx * hd * 0.62, hy - ny * hd * 0.62]);
        P.ell(ab, cx + sx * Rr * 0.9, cy + sy * Rr * 0.9, Math.max(2, fs * 0.25), Math.max(2, fs * 0.25));
        if (labelH) { const deg = ((wrap(ang) * 180 / Math.PI) + 360) % 360, sec = Math.floor((deg + 22.5) / 45) % 8; P.text(calm ? L('wd.calm') : L('wd.s' + sec), pad, headH + pad * 0.7 + dial, width - pad * 2, labelH, fs * 0.85, txt, AC, true, true); }
        return [Math.ceil(width), Math.ceil(height), true];
      }
    };
  };

  /* push to pass (UI/P2PWidget.cs) */
  W.p2p = function () {
    const Sec = s => s < 0 ? '—' : s >= 100 ? Math.round(s) + 's' : s.toFixed(1) + 's';
    return {
      draw() {
        const all = SS(), ps = all.p2p, cs = EF(ps, all.Colors), fs = clamp(ps.FontSize, 8, 32), bg = clamp(ps.BgOpacity, 0, 1);
        const pad = Math.round(fs * 0.75), width = Math.round(fs * 17), headH = Math.round(fs * 2.2), txt = css(cs.Text), dim = css(cs.DimText);
        const active = R.p2pActive, sc = active ? 0xFF3D8BF2 : hex(cs.Positive), left = R.p2pLeft;
        const rows = [];
        if (ps.ShowOthers) {
          const rel = M.rel, n = rel.length, pi = rel.findIndex(r => r.car === M.player), up = [];
          for (let k = 1; k < n && up.length < clamp(ps.OthersAhead, 0, 6); k++) { const r = rel[(pi - k + n) % n]; if (r.dist < 0) break; up.push([r, true]); }
          for (let k = up.length - 1; k >= 0; k--) rows.push(up[k]);
          for (let k = 1, b = 0; k < n && b < clamp(ps.OthersBehind, 0, 6); k++) { const r = rel[(pi + k) % n]; if (r.dist > 0) break; rows.push([r, false]); b++; }
        }
        const mainH = Math.round(fs * 3.0), barH = Math.max(4, Math.round(fs * 0.4)), infoH = Math.round(fs * 1.5), rowH = Math.round(fs * 1.65);
        let height = headH + mainH + barH + pad * 0.6 + infoH + pad * 0.6;
        if (rows.length) height += pad * 0.3 + rows.length * rowH;
        P.part(css(cs.HeaderBg, bg), 0, 0, width, headH, 6, true);
        P.part(css(cs.RowBg, bg), 0, headH, width, height - headH, 6, false);
        P.rect(css(sc), 0, headH - 2, width, 2);
        P.text(L('p2p.title'), pad, 0, width * 0.62, headH, fs * 0.85, txt, AL, true, true);
        P.text('IR18', width * 0.5, 0, width * 0.5 - pad, headH, fs * 0.68, dim, AR, false, true);
        let y = headH;
        const st = L(active ? 'p2p.active' : 'p2p.avail'), chipH = Math.round(fs * 1.5), chipW = P.width(st, fs * 0.8, true) + fs * 1.2, cy = y + (mainH - chipH) / 2;
        P.rect(css(sc), pad, cy, chipW, chipH, chipH / 2); P.text(st, pad, cy, chipW, chipH, fs * 0.8, luma(sc) > 0.55 ? css(0xFF0B0E13) : css(WHITE), AC, true);
        P.text(Sec(left), pad + chipW + fs * 0.5, y, width - pad * 2 - chipW - fs * 0.5, mainH, fs * 1.9, css(sc), AR, true);
        y += mainH;
        const bw = width - pad * 2;
        P.rect(css(mix(cs.RowAltBg, inkC(), 0.08)), pad, y, bw, barH, barH / 2);
        const frac = clamp(left / 200, 0, 1); if (frac > 0) P.rect(css(sc), pad, y, Math.max(barH, Math.round(bw * frac)), barH, barH / 2);
        y += barH + pad * 0.6;
        P.text(fmt(L('p2p.of'), Sec(200)), pad, y, bw / 2, infoH, fs * 0.75, dim, AL, false, true);
        P.text(active ? fmt(L('p2p.on'), Sec(R.p2pOn)) : fmt(L('p2p.uses'), R.p2pUses), pad + bw / 2, y, bw / 2, infoH, fs * 0.75, dim, AR, false, true);
        y += infoH;
        if (rows.length) {
          y += pad * 0.3;
          for (const [rr, up] of rows) {
            const r = rr.car, cyc = (R.time + r.i * 13) % 60, act = cyc < 12, c = act ? 0xFF3D8BF2 : hex(cs.Positive), v = Math.max(0, 200 - r.i * 9 - Math.min(cyc, 12));
            P.rect(css(r.d.classColor), 0, y + 2, 3, rowH - 4);
            P.text((up ? '▲ ' : '▼ ') + '#' + r.d.number, pad, y, fs * 3.6, rowH, fs * 0.78, dim, AL, false, true);
            P.text(Fmt.name(r.d, 3), pad + fs * 3.6, y, width * 0.42, rowH, fs * 0.85, txt, AL, false, true);
            const dot = fs * 0.55; P.rect(css(c), width - pad - fs * 3.6 - dot - 4, y + (rowH - dot) / 2, dot, dot, dot / 2);
            P.text(Sec(v), width - pad - fs * 3.6, y, fs * 3.6, rowH, fs * 0.85, css(c), AR, true);
            y += rowH;
          }
        }
        y += pad * 0.6;
        return [Math.ceil(width), Math.ceil(Math.max(y, height))];
      }
    };
  };

  /* stopped car ahead (UI/StoppedCarWidget.cs, its demo loop) */
  W.stopped = function () {
    return {
      draw() {
        const all = SS(), ss = all.stopped, cs = EF(ss, all.Colors), fs = clamp(ss.FontSize, 8, 32), bg = clamp(ss.BgOpacity, 0, 1);
        const pad = Math.round(fs * 0.7), width = Math.round(fs * 15), headH = Math.round(fs * 1.7), mainH = Math.round(fs * 2.4), subH = ss.ShowName ? Math.round(fs * 1.25) : 0, noteH = Math.round(fs * 1.0);
        const height = headH + mainH + subH + noteH + pad * 0.4, ph = (NOW % 7.5) / 7.5, sec = 11 - ph * 10.5, dist = sec * 40;
        const band = sec > 10 ? 0 : sec > 5 ? 1 : sec > 2 ? 2 : 3, col = [hex(cs.Text), vivid(0xFFFFD23F), vivid(0xFF8A3D | 0xFF000000), hex(cs.Negative)][band];
        P.part(css(cs.HeaderBg, bg), 0, 0, width, headH, 6, true);
        P.part(css(cs.RowBg, bg), 0, headH, width, height - headH, 6, false);
        P.rect(css(col), 0, headH - 2, width, 2);
        if (band >= 2) P.rect(css(col, band === 3 ? 0.9 : 0.6), 0, headH, 4, height - headH);
        P.text(L('sc.title'), pad, 0, width - pad * 2, headH, fs * 0.78, css(cs.Text), AL, true, true);
        let y = headH;
        const ts = sec.toFixed(sec < 10 ? 1 : 0) + 's', ds = Math.round(dist) + 'm', t = P.width(ts, fs * 1.75, true);
        P.text(ts, pad, y, t + 4, mainH, fs * 1.75, css(col), AL, true);
        const sx = pad + t + fs * 0.45;
        P.rect(css(cs.DimText), sx, y + mainH * 0.28, Math.max(1, fs * 0.08), mainH * 0.44);
        P.text(ds, sx + fs * 0.45, y, width - pad - sx - fs * 0.45, mainH, fs * 1.3, css(cs.Text), AL, true);
        y += mainH;
        if (subH) { P.text('#17 ' + L('demo'), pad, y - fs * 0.25, width - pad * 2, subH, fs * 0.75, css(cs.DimText), AL, false, true); y += subH; }
        P.text(L('sc.approx'), pad, y - fs * 0.2, width - pad * 2, noteH, fs * 0.62, css(cs.DimText), AL, false, true);
        return [Math.ceil(width), Math.ceil(height), true];
      }
    };
  };

  /* pace over the last laps (UI/PaceWidget.cs) */
  W.pace = function () {
    return {
      draw() {
        const all = SS(), ps = all.pace, cs = EF(ps, all.Colors), fs = clamp(ps.FontSize, 8, 32), bg = clamp(ps.BgOpacity, 0, 1);
        const pad = Math.round(fs * 0.7), rowH = Math.round(fs * 1.75), headH = Math.round(fs * 2.0), dec = clamp(ps.Decimals, 1, 3);
        const wNum = fs * 2.8, wVal = fs * (3.4 + 0.5 * dec), wName = fs * 8.5, width = Math.round(pad + wNum + wName + wVal + pad), n = [5, 10].includes(ps.Laps) ? ps.Laps : 3;
        const me = M.player, src = ps.SameClass ? M.pg.rows : M.rows, pi = src.indexOf(me), want = clamp(ps.Rows, 2, 12), list = [];
        const start = clamp(pi - Math.floor(want / 2), 0, Math.max(0, src.length - want - 1));
        for (let i = start; i < src.length && list.length < want + 1; i++) list.push(src[i]);
        const height = headH + rowH * 1.1 + Math.max(1, list.length) * rowH + pad * 0.5;
        P.part(css(cs.HeaderBg, bg), 0, 0, width, headH, 6, true);
        P.part(css(cs.RowBg, bg), 0, headH, width, height - headH, 6, false);
        P.rect(css(cs.Accent), 0, headH - 2, width, 2);
        P.text(fmt(L('pc.title'), n), pad, 0, width - pad * 2, headH, fs * 0.82, css(cs.Text), AL, true, true);
        P.text(L(ps.SameClass ? 'pc.class' : 'pc.all'), pad, 0, width - pad * 2, headH, fs * 0.66, css(cs.DimText), AR, false, true);
        let y = headH;
        P.text(L('pc.mine'), pad, y, wNum + wName, rowH * 1.1, fs * 0.8, css(cs.DimText), AL, false, true);
        P.text(Fmt.lap(me.pace + 0.21), pad + wNum + wName * 0.3, y, wName * 0.7 + wVal, rowH * 1.1, fs * 0.9, css(cs.Text), AR, true, true);
        y += rowH * 1.1;
        list.forEach((r, i) => {
          const mine = r === me;
          if (mine) { P.rect(css(cs.PlayerBg, bg), 0, y, width, rowH); P.rect(css(cs.Accent, bg), 0, y, 2, rowH); }
          else if (i % 2 === 1) P.rect(css(cs.RowAltBg, bg), 0, y, width, rowH);
          P.rect(css(r.d.classColor), 2, y + 3, 2, rowH - 6);
          P.text('P' + (ps.SameClass ? r.classPos : r.pos), pad, y, wNum, rowH, fs * 0.8, css(cs.DimText), AL, true);
          P.text(Fmt.name(r.d, 3), pad + wNum, y, wName - 4, rowH, fs * 0.9, css(cs.Text), AL, mine, true);
          if (!mine) { const [t, b] = paceCell(paceDiff(r), dec, cs); P.text(t, pad + wNum + wName, y, wVal, rowH, fs * 0.9, b, AR, true); }
          y += rowH;
        });
        return [Math.ceil(width), Math.ceil(height)];
      }
    };
  };

  /* stream chat with the app's sample messages (UI/ChatWidget.cs) */
  W.chat = function () {
    const PC = [0xFF9146FF, 0xFFFF0033, 0xFF0077FF], NP = [0xFFFF7F50, 0xFF5FB3F9, 0xFF7BD88F, 0xFFF5C451, 0xFFC792EA, 0xFFFF6B9A, 0xFF4FD1C5, 0xFFF29E4C, 0xFF9AA8FF, 0xFFB5E06B];
    const msgs = ru => [
      [0, 'apex_hunter', 0xFF1E90FF, ru ? 'какой темп в третьем секторе 🔥' : 'what a pace in sector three 🔥'],
      [1, 'Mila K', 0, ru ? 'привет из Казани! удачи в гонке' : 'hi from Lisbon! good luck in the race'],
      [2, 'drift_king', 0xFFE68A46, ru ? 'держи внутреннюю в первом повороте' : 'keep the inside into turn one', null, true],
      [0, 'pitwall_pete', 0xFF9ACD32, ru ? 'топлива хватит до финиша?' : 'enough fuel to the finish?'],
      [1, 'Racing Fan', 0, ru ? 'на кофе для пит-стопа' : 'coffee for the pit stop', '$5.00'],
      [2, 'Sergey', 0xFF46A8E6, ru ? 'обгон был чистый 👏' : 'that pass was clean 👏'],
    ];
    function nick(m, s, cs) {
      if (s.NickColors === 1) return hex(cs.Accent); if (s.NickColors === 2) return hex(cs.Text);
      let c = m[2];
      if (!c) { let h = 0; for (const x of m[1]) h = (h * 31 + x.charCodeAt(0)) | 0; c = NP[(h & 0x7FFFFFFF) % NP.length]; }
      if (onLight()) return vivid(c);
      const l = luma(c); if (l < 0.5) c = mix(c, WHITE, Math.min(0.6, (0.5 - l) * 1.6 + 0.15));
      return c;
    }
    function icon(p, x, y, sz) {
      P.rect(css(PC[p]), x, y, sz, sz, sz * 0.22);
      const w = css(WHITE), c = x + sz / 2, m = y + sz / 2;
      if (p === 0) { P.rect(w, x + sz * 0.3, y + sz * 0.28, sz * 0.12, sz * 0.3); P.rect(w, x + sz * 0.56, y + sz * 0.28, sz * 0.12, sz * 0.3); }
      else if (p === 1) P.poly(w, [c - sz * 0.16, m - sz * 0.22, c + sz * 0.24, m, c - sz * 0.16, m + sz * 0.22]);
      else P.text('vk', x, y, sz, sz, sz * 0.62, w, AC, true);
    }
    /* lays out one message: returns height, draws when y is given */
    function lay(m, s, cs, fs, width, y0) {
      const lineH = Math.max(Math.round(fs * 1.45), Math.round(fs * 1.6));
      let x = 0, y = 0;
      const nl = () => { x = 0; y += lineH; };
      const out = y0 !== undefined;
      if (s.Icons === 0) { const sz = Math.round(fs * 1.15); if (out) icon(m[0], x, y0 + y + (lineH - sz) / 2, sz); x += sz + Math.round(fs * 0.4); }
      if (m[5]) { const mk = '⚑', mw = P.width(mk, fs * 0.85, true); if (out) P.text(mk, x, y0 + y, mw + 2, lineH, fs * 0.85, css(cs.Accent), AL, true); x += mw + Math.round(fs * 0.25); }
      const nk = m[1] + ':', nw = Math.min(P.width(nk, fs, true), width - x);
      if (out) P.text(nk, x, y0 + y, nw + 1, lineH, fs, css(nick(m, s, cs)), AL, true, true);
      x += nw + Math.round(fs * 0.35);
      if (m[4]) {
        const pw = P.width(m[4], fs * 0.85, true), cw = pw + fs * 0.8, ph = fs * 1.2;
        if (x + cw > width && x > 0) nl();
        if (out) { P.rect(css(cs.Accent), x, y0 + y + (lineH - ph) / 2, cw, ph, 3); P.text(m[4], x, y0 + y, cw, lineH, fs * 0.85, luma(cs.Accent) > 0.55 ? css(0xFF121212) : css(WHITE), AC, true); }
        x += cw + Math.round(fs * 0.35);
      }
      const sp = P.width(' ', fs);
      for (const word of m[3].split(' ')) {
        const ww = P.width(word, fs);
        if (x + ww > width && x > 0) nl();
        if (out) P.text(word, x, y0 + y, ww + 2, lineH, fs, css(cs.Text), AL);
        x += ww + sp;
      }
      return y + lineH;
    }
    return {
      draw() {
        const all = SS(), s = all.chat, cs = EF(s, all.Colors), fs = clamp(s.FontSize, 8, 32), bg = clamp(s.BgOpacity, 0, 1);
        const Wd = Math.round(clamp(s.Width, 160, 1600)), H = Math.round(clamp(s.Height, 80, 1600)), bub = s.Style === 1, pad = Math.round(fs * 0.7), headH = s.ShowHeader ? Math.round(fs * 2.2) : 0;
        if (!bub) {
          if (headH) { P.part(css(cs.HeaderBg, bg), 0, 0, Wd, headH, 6, true); P.part(css(cs.RowBg, bg), 0, headH, Wd, H - headH, 6, false); P.rect(css(cs.Accent), 0, headH - 2, Wd, 2); }
          else P.rect(css(cs.RowBg, bg), 0, 0, Wd, H, 6);
        }
        if (headH) {
          const items = [[0, 'Twitch', s.Twitch], [1, 'YouTube', s.YouTube], [2, 'VK', s.Vk]].filter(i => (i[2] || '').trim());
          const title = P.width(L('chat.title'), fs * 0.85, true), small = fs * 0.72, dot = Math.round(fs * 0.5);
          let total = title; items.forEach(i => total += pad + dot + 4 + P.width(i[1], small));
          if (bub) P.rect(css(cs.HeaderBg, bg), 0, 0, Math.min(Wd, total + pad * 2), headH, 6);
          P.text(L('chat.title'), pad, 0, title + 2, headH, fs * 0.85, css(cs.Text), AL, true);
          let x = pad + title + pad;
          if (!items.length && !bub) P.text(L('chat.nochannels'), x, 0, Wd - x - pad, headH, small, css(cs.DimText), AL, false, true);
          for (const it of items) {
            const lw = P.width(it[1], small); if (x + dot + 4 + lw > Wd - pad) break;
            P.rect(css(mix(cs.DimText, cs.RowBg, 0.35)), x, Math.round((headH - dot) / 2), dot, dot, dot / 2);
            P.text(it[1], x + dot + 4, 0, lw + 2, headH, small, css(cs.DimText)); x += dot + 4 + lw + pad;
          }
        }
        const top = headH + (bub ? pad * 0.5 : pad * 0.6), bottom = H - (bub ? 0 : pad * 0.6), gap = bub ? Math.round(fs * 0.35) : Math.round(fs * 0.25);
        const bx = bub ? Math.round(fs * 0.65) : 0, byp = bub ? Math.round(fs * 0.3) : 0, edge = s.Icons === 1 ? Math.max(3, Math.round(fs * 0.22)) + Math.round(fs * 0.45) : 0;
        const left = bub ? 0 : pad, innerW = Wd - left * 2 - bx * 2 - edge, list = msgs(SS().Language === 'ru');
        P.clip(0, top, Wd, Math.max(0, bottom - top));
        let y = bottom;
        for (let i = list.length - 1; i >= 0 && y > top; i--) {
          const m = list[i], h = lay(m, s, cs, fs, innerW) + byp * 2;
          y -= h;
          if (bub) P.rect(m[4] ? css(mix(cs.RowBg, cs.Accent, 0.35), bg) : css(cs.RowBg, bg), 0, y, Wd, h, 6);
          else if (m[4]) P.rect(css(cs.Accent, 0.18), left - pad * 0.4, y - gap * 0.4, innerW + edge + pad * 0.8, h + gap * 0.8, 4);
          if (edge) P.rect(css(PC[m[0]]), left + bx, y + byp + 1, Math.max(3, Math.round(fs * 0.22)), h - byp * 2 - 2, 1.5);
          P.push(left + bx + edge, 0); lay(m, s, cs, fs, innerW, y + byp); P.pop();
          y -= gap;
        }
        P.pop();
        return [Wd, H];
      }
    };
  };

  /* ---------- hosting: overlays on the demo screen, previews in the settings window ---------- */
  const live = [];
  let last = 0, raf = 0;
  /* the demo desktop stands for a 1920 px wide screen, same as the Profiles screen, so sizes match there */
  const fitK = () => { const d = document.getElementById('dScreen'); return Math.min(1, ((d && d.offsetWidth) || innerWidth) / 1920); };
  function setup(s) { P.fam = FAM[s.Font] || FAM.Bahnschrift; P.cs = clamp(s.Colors.Corners == null ? 1 : s.Colors.Corners, 0, 1.5); EDIT = !s.Locked; }
  function paint(o, sz, k, visH) {
    const cv = o.cv, dpr = Math.min(3, window.devicePixelRatio || 1), cw = Math.max(1, Math.ceil(sz[0] * k)), chh = Math.max(1, Math.ceil(visH));
    const bw = Math.round(cw * dpr), bh = Math.round(chh * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    if (o.cw !== cw || o.ch !== chh) { cv.style.width = cw + 'px'; cv.style.height = chh + 'px'; o.cw = cw; o.ch = chh; }
    const c = o.ctx || (o.ctx = cv.getContext('2d'));
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, bw, bh);
    c.setTransform(k * dpr, 0, 0, k * dpr, 0, 0); c.textBaseline = 'alphabetic'; c.globalAlpha = 1;
    P.c = c; P.px = k * dpr; P.dry = false;
    const r = o.w.draw(); o.act = !!(r && r[2]);
    P.dry = true;
  }
  /* a card can show another look of a widget (the spotter's radar) without touching the settings */
  function render(o) {
    if (!o.over) return render0(o);
    const ws = SS()[o.key], sv = {};
    for (const k in o.over) { sv[k] = ws[k]; ws[k] = o.over[k]; }
    try { render0(o); } finally { Object.assign(ws, sv); }
  }
  function render0(o) {
    const s = SS(); setup(s);
    if (o.mode === 'tach') {
      const W_ = o.cv.parentNode.clientWidth, dpr = Math.min(3, window.devicePixelRatio || 1), H = 56;
      const bw = Math.round(W_ * dpr), bh = Math.round(H * dpr), cv = o.cv;
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; cv.style.width = W_ + 'px'; cv.style.height = H + 'px'; }
      const c = o.ctx || (o.ctx = cv.getContext('2d'));
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, bw, bh); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      P.c = c; P.px = dpr; P.dry = false;
      const ph = NOW % 4, rpm = ph < 2.6 ? 3500 + 4400 * (ph / 2.6) : ph < 3.4 ? 7900 : 3500, w = Math.min(W_ - 24, 520);
      const th = Math.min(H - 8, tachHeight(clamp(s.inputs.FontSize, 8, 32)));
      drawTach({ rpm, first: 5900, shift: 7300, blink: 7650, red: 8000 }, Math.round((W_ - w) / 2), Math.round((H - th) / 2), w, th, o.mo || (o.mo = tachMotion()));
      P.dry = true; return;
    }
    const ws = s[o.key];
    P.dry = true; P.px = 1;
    if (o.mode === 'ov') {
      const k = clamp(ws.Scale, 0.4, 3) * fitK(); P.px = k * Math.min(3, window.devicePixelRatio || 1);
      const sz = o.w.draw(); o.k = k; paint(o, sz, k, sz[1] * k);
    } else {
      const sz = o.w.draw(), par = o.cv.parentNode;
      if (o.kf) { const k = o.kf(); paint(o, sz, k, sz[1] * k); return; }
      if (o.fit) {
        /* site cards: the whole widget, as big as the card allows (up to fit x), never cropped */
        const st = getComputedStyle(par), Wc = par.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
        const Hc = o.maxH || 1e9, k = Math.max(0.1, Math.min(o.fit, Wc / Math.max(1, sz[0]), Hc / Math.max(1, sz[1])));
        o.k = k; paint(o, sz, k, sz[1] * k); return;
      }
      const W_ = par.clientWidth - 20;
      const k = Math.min(1, W_ / Math.max(1, sz[0])), vis = Math.min(sz[1] * k, o.maxH);
      o.cv.parentNode.classList.toggle('cut', sz[1] * k > o.maxH + 0.5);
      paint(o, sz, k, vis);
    }
  }
  const FULL = document.documentElement.classList;
  function visible(o) {
    const cv = o.cv;
    if (FULL.contains('demo-full') && !cv.closest('#demo')) return false;
    if (!cv.offsetParent && o.mode !== 'ov') return false;
    if (o.mode === 'ov') return !cv.classList.contains('off') && !!cv.offsetParent;
    const r = cv.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight;
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    for (let i = live.length - 1; i >= 0; i--) if (!live[i].cv.isConnected) live.splice(i, 1);
    if (!live.length || !SS()) { cancelAnimationFrame(raf); raf = 0; last = 0; return; }
    const vis = live.filter(visible);
    if (!vis.length) { last = 0; return; }
    const now = t / 1000, dt = last ? now - last : 0; last = now; NOW = now;
    R.step(dt);
    /* tables change a few times a second: drawn at 20 pictures a second; moving things (inputs, spotter, wind, radio) every frame.
       While the window animates, what is already on the screen waits, so the motion gets the whole frame. */
    const held = t < holdTill;
    for (const o of vis) {
      if (o.painted && (held || (SLOW[o.key] && !o.act && t < (o.next || 0)))) continue;
      o.next = t + 190; o.painted = true; // the numbers of a table change every 0.2 s (TimeRefresh)
      try { render(o); } catch (e) { P.dry = true; console.error(e); }
    }
  }
  const SLOW = { standings: 1, relative: 1, fuel: 1, pace: 1, p2p: 1, stopped: 1, chat: 1, pit: 1 };
  let holdTill = 0;
  function add(o) { o.w = o.key ? W[o.key]() : null; if (o.w && o.w.draw) o.w.draw = o.w.draw.bind(o.w); live.push(o); if (!raf) raf = requestAnimationFrame(frame); return o; }
  window.SSW = {
    has: k => !!W[k],
    hold: ms => { holdTill = performance.now() + ms; },
    overlay: (cv, key) => add({ cv, key, mode: 'ov' }),
    preview: (cv, key, maxH) => add({ cv, key, mode: 'prev', maxH: maxH || 230 }),
    tach: cv => add({ cv, mode: 'tach' }),
    scaled: (cv, key, kf) => add({ cv, key, mode: 'prev', kf }),
    card: (cv, key, maxH, fit, over) => add({ cv, key, mode: 'prev', maxH, fit: fit || 1.6, over }),
    race: R,
    /* mouse on a radio canvas: down, move, up, wheel, as in RadioWidget.MouseDownAt and friends */
    radio(cv) {
      const o = live.find(x => x.cv === cv); if (!o) return;
      const at = e => { const b = cv.getBoundingClientRect(), k = o.k || 1; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };
      const ok = () => cv.dataset.w !== 'radio' || !cv.closest('#demo') || SS().radio.Mouse || !SS().Locked;
      cv.addEventListener('pointerdown', e => {
        if (!ok() || (cv.closest('#demo.move'))) return;
        const [x, y] = at(e), id = radioAt(o.w._r, x, y); RADIO.held = id; if (id < 0) return;
        e.preventDefault(); e.stopPropagation();
        if (id === 100) RADIO.on = !RADIO.on;
        else if (id === 102) { RADIO.idx = (RADIO.idx + 5) % 6; RADIO.on = true; }
        else if (id === 103) { RADIO.idx = (RADIO.idx + 1) % 6; RADIO.on = true; }
        else if (id === 101) { RADIO.held = -1; radioTurn(o.w._r, x, y); RADIO.held = 101; cv.setPointerCapture(e.pointerId); }
        else { RADIO.idx = id; RADIO.on = true; }
      });
      cv.addEventListener('pointermove', e => {
        const [x, y] = at(e);
        if (RADIO.held === 101) { radioTurn(o.w._r, x, y); return; }
        RADIO.hover = ok() ? radioAt(o.w._r, x, y) : -1; cv.style.cursor = RADIO.hover >= 0 ? 'pointer' : '';
      });
      cv.addEventListener('pointerup', () => { RADIO.held = -1; });
      cv.addEventListener('pointerleave', () => { if (RADIO.held !== 101) RADIO.hover = -1; });
      cv.addEventListener('wheel', e => { if (!ok()) return; e.preventDefault(); RADIO.vol = clamp(RADIO.vol - Math.sign(e.deltaY) * 0.04, 0, 1); RADIO.volAt = NOW; }, { passive: false });
    },
    radioState: RADIO,
  };
})();
