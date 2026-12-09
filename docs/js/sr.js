/* Safety Rating calculator demo (new in 1.2). A scripted race that loops while on screen:
   corners tick up, a few incidents land, and the projection crosses 2.00 (the whole-number jump). */
(function () {
  const el = document.getElementById('srDemo');
  if (!el || !window.SSW) return;
  const root = document.documentElement;
  const ru = () => root.lang !== 'en';

  const START = 1.89, TOTAL = 228, CAP = 120, TARGET = 25, K = 0.0016, JUMP = 0.40;
  const INC = [[58, 1], [128, 2]];                       /* [corner, incidents] */
  const RACE_MS = 15000, HOLD_MS = 3200;

  /* demo model only: rate grows with corners per incident, 0 at TARGET */
  const raw = (c, inc) => {
    if (c <= 0) return 0;
    const cpi = inc ? Math.min(CAP, c / inc) : CAP;
    const rate = Math.max(-1.5, Math.min(1, Math.log(cpi / TARGET) / Math.log(CAP / TARGET)));
    return c * rate * K;
  };
  const withJump = r => {
    let v = START + r, j = 0;
    if (Math.floor(v) > Math.floor(START)) j = JUMP; else if (Math.floor(v) < Math.floor(START)) j = -JUMP;
    return { v: v + j, j, line: Math.floor(Math.max(v, START)) };
  };
  const f2 = x => x.toFixed(2);
  const sg = x => (x > 0.004 ? '+' : x < -0.004 ? '-' : '') + Math.abs(x).toFixed(2);
  const col = x => x > 0.004 ? 'var(--pos)' : x < -0.004 ? 'var(--neg)' : 'var(--text)';

  function build() {
    const r = ru();
    el.innerHTML = `<div class="panel sr">
      <div class="hdr sr-h"><b>SAFETY RATING</b><span class="sr-est">${r ? 'оценка' : 'estimate'}</span></div>
      <div class="sr-b">
        <div class="sr-top"><span class="sr-lic">D</span><span class="sr-from">${f2(START)}</span><span class="sr-arr">→</span><b class="sr-to">${f2(START)}</b><span class="sr-d">0.00</span></div>
        <div class="sr-cross"></div>
        <div class="sr-bar"><i></i></div>
        <div class="sr-grid">
          <div><span>${r ? 'Поворотов пройдено' : 'Corners done'}</span><b class="sr-c">0 / ${TOTAL}</b></div>
          <div class="sr-incw"><span>${r ? 'Инциденты' : 'Incidents'}</span><b class="sr-i">0x</b><em class="sr-pop"></em></div>
          <div><span>${r ? 'Поворотов на инц.' : 'Corners per inc.'}</span><b class="sr-cpi">0</b></div>
          <div><span>${r ? 'Запас инцидентов' : 'Incidents to spare'}</span><b class="sr-sp">0x</b></div>
        </div>
        <div class="sr-fin"><span>${r ? 'К финишу без новых инцидентов' : 'At the finish with no more incidents'}</span><div><b class="sr-fv"></b><b class="sr-fd"></b></div></div>
      </div></div>`;
    q = sel => el.querySelector(sel);
    last = {};
    render(curC, true);
  }
  let q, last = {}, curC = 0;
  const set = (k, node, txt, color) => {
    if (last[k] === txt + color) return; last[k] = txt + color;
    node.textContent = txt; if (color) node.style.color = color;
  };

  function render(c, force) {
    c = Math.max(0, Math.min(TOTAL, c));
    const ci = Math.floor(c);
    let inc = 0; for (const [at, n] of INC) if (ci >= at) inc += n;
    const now = withJump(raw(c, inc)), d = now.v - START;
    const fin = withJump(raw(TOTAL, inc)), fd = fin.v - START;
    const r = ru();
    set('to', q('.sr-to'), f2(now.v), col(d));
    set('d', q('.sr-d'), sg(d), col(d));
    set('cr', q('.sr-cross'), now.j ? `${sg(now.j)} ${r ? 'за переход через' : 'for crossing'} ${f2(now.line)}` : '', '');
    q('.sr-bar i').style.width = (c / TOTAL * 100).toFixed(2) + '%';
    set('c', q('.sr-c'), `${ci} / ${TOTAL}`, '');
    set('i', q('.sr-i'), inc + 'x', '');
    set('cpi', q('.sr-cpi'), inc ? String(Math.round(ci / inc)) : String(ci), '');
    const spare = Math.max(0, Math.floor(TOTAL / TARGET) - inc);
    set('sp', q('.sr-sp'), spare + 'x', spare ? 'var(--pos)' : 'var(--neg)');
    set('fv', q('.sr-fv'), f2(fin.v), col(fd));
    set('fd', q('.sr-fd'), sg(fd), col(fd));
    if (!force && inc > (last.inc || 0)) pop(inc - (last.inc || 0));
    last.inc = inc;
  }
  function pop(n) {
    const p = q('.sr-pop'); p.textContent = '+' + n + 'x';
    p.classList.remove('go'); void p.offsetWidth; p.classList.add('go');
  }

  /* palette follows the streamer section dots */
  function pal(p) { SSW.setPalette(el, p, null, 0, 0.96); }
  pal('black');
  document.querySelectorAll('#palDots button').forEach(b => b.addEventListener('click', () => pal(b.dataset.p)));

  function fit() {
    const w = el.parentElement, base = 460;
    const s = Math.min(1.25, w.clientWidth / base);
    el.style.transform = `scale(${s})`; w.style.height = (el.offsetHeight * s) + 'px';
  }
  addEventListener('resize', fit);

  let on = false, t0 = 0, raf = 0;
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  function tick(now) {
    if (!on) return;
    const t = (now - t0) % (RACE_MS + HOLD_MS);
    curC = t < RACE_MS ? TOTAL * (0.15 * (t / RACE_MS) + 0.85 * ease(t / RACE_MS)) : TOTAL;
    if (t < 40) last.inc = 0;
    render(curC);
    raf = requestAnimationFrame(tick);
  }
  new IntersectionObserver(es => es.forEach(e => {
    on = e.isIntersecting; cancelAnimationFrame(raf);
    if (on) { t0 = performance.now() - (curC >= TOTAL ? 0 : RACE_MS * curC / TOTAL); raf = requestAnimationFrame(tick); }
  }), { threshold: 0.2 }).observe(el);

  document.getElementById('lang').addEventListener('click', () => setTimeout(() => { build(); fit(); }, 0));
  build(); fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
