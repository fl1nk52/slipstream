/* Stream chat + streak demos (new in 1.2). Animate only while on screen. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const root = document.documentElement;
  const lang = () => root.lang === 'en' ? 'en' : 'ru';
  const chat = $('#chatDemo'), streak = $('#streakDemo');
  if (!chat || !streak) return;

  const ICON = {
    tw: '<svg viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="#9146FF"/><path d="M4.2 3.5h8v5l-2.4 2.3H8L6.6 12.2V10.8H4.2Z" fill="#fff"/><rect x="7" y="5.4" width="1.1" height="2.6" fill="#9146FF"/><rect x="9.4" y="5.4" width="1.1" height="2.6" fill="#9146FF"/></svg>',
    yt: '<svg viewBox="0 0 16 16"><rect y="2.5" width="16" height="11" rx="3" fill="#FF0033"/><path d="M6.5 5.6v4.8L10.6 8Z" fill="#fff"/></svg>',
    vk: '<svg viewBox="0 0 16 16"><rect width="16" height="16" rx="4" fill="#0077FF"/><text x="8" y="11" text-anchor="middle" font-size="7.4" font-weight="800" font-family="Arial,sans-serif" fill="#fff">vk</text></svg>',
  };
  const MSG = {
    ru: [
      ['tw', 'apex_hunter', '#4DA3FF', 'какой темп в третьем секторе 🔥'],
      ['yt', 'Mila K', '#7BE07B', 'привет из Казани! удачи в гонке'],
      ['vk', 'drift_king', '#FF9A3D', 'держи внутреннюю в первом повороте'],
      ['tw', 'pitwall_pete', '#C6E34B', 'топлива хватит до финиша?'],
      ['yt', 'Racing Fan', '#FFC24D', 'на кофе для пит-стопа', '$5.00'],
      ['vk', 'Sergey', '#5CC8FF', 'обгон был чистый 👏'],
      ['tw', 'box_box', '#FF6B9A', 'когда в боксы?'],
      ['yt', 'Anna', '#B68CFF', 'какой у тебя руль?'],
      ['vk', 'lapper', '#4DE0C0', '+1 к iRating 😎'],
      ['tw', 'turbo_t', '#FFD84D', 'Eau Rouge в пол!'],
    ],
    en: [
      ['tw', 'apex_hunter', '#4DA3FF', 'what a pace in sector 3 🔥'],
      ['yt', 'Mila K', '#7BE07B', 'hi from Austin! good luck'],
      ['vk', 'drift_king', '#FF9A3D', 'hold the inside into turn 1'],
      ['tw', 'pitwall_pete', '#C6E34B', 'enough fuel to the finish?'],
      ['yt', 'Racing Fan', '#FFC24D', 'coffee for the pit stop', '$5.00'],
      ['vk', 'Sergey', '#5CC8FF', 'clean pass 👏'],
      ['tw', 'box_box', '#FF6B9A', 'when are you boxing?'],
      ['yt', 'Anna', '#B68CFF', 'what wheel do you use?'],
      ['vk', 'lapper', '#4DE0C0', '+1 iRating 😎'],
      ['tw', 'turbo_t', '#FFD84D', 'Eau Rouge flat out!'],
    ],
  };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const msgHtml = m => `<div class="cmsg${m[4] ? ' don' : ''}"><i>${ICON[m[0]]}</i><b style="color:${m[2]}">${esc(m[1])}:</b>${m[4] ? `<em>${m[4]}</em>` : ''}<span>${esc(m[3])}</span></div>`;

  let next = 0;
  function buildChat() {
    const L = MSG[lang()];
    chat.innerHTML = `<div class="panel chat"><div class="hdr chat-h"><b>${lang() === 'ru' ? 'ЧАТ' : 'CHAT'}</b><span><i style="background:#9146FF"></i>Twitch</span><span><i style="background:#FF0033"></i>YouTube</span><span><i style="background:#0077FF"></i>VK</span></div><div class="chat-list">${L.slice(0, 6).map(msgHtml).join('')}</div></div>`;
    next = 6;
  }
  function pushMsg() {
    const list = chat.querySelector('.chat-list'), L = MSG[lang()];
    list.insertAdjacentHTML('beforeend', msgHtml(L[next % L.length])); next++;
    const n = list.lastElementChild; n.classList.add('enter');
    requestAnimationFrame(() => requestAnimationFrame(() => n.classList.remove('enter')));
    while (list.children.length > 7) list.firstElementChild.remove();
  }

  /* streak: deterministic "season" of 17 weeks, ending today with a 17-day run */
  const WEEKS = 17, DAYS = 7, STREAK = 17;
  const cells = [];
  (function season() {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const total = WEEKS * DAYS, today = total - 3;
    for (let i = 0; i < total; i++) {
      let v = rnd() < 0.62 ? 1 + Math.floor(rnd() * 3) : 0;
      if (i > today) v = -1;                              /* future days */
      else if (i > today - STREAK) v = Math.max(v, 1);    /* current run */
      if (i === today - STREAK) v = 0;
      cells.push({ v, today: i === today });
    }
  })();
  const FLAME = '<svg viewBox="0 0 40 52"><defs><radialGradient id="fg" cx="50%" cy="72%" r="65%"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="var(--fl2)"/><stop offset="1" stop-color="var(--fl1)"/></radialGradient></defs><path d="M20 2C22 12 34 17 34 32a14 14 0 0 1-28 0c0-7 4-11 7-14 0 5 2 8 4 8-2-8 1-17 3-24Z" fill="url(#fg)"/><path d="M20 26c1 5 6 7 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3-1-3 0-7 1-9Z" fill="#fff" opacity=".85"/></svg>';
  function buildStreak() {
    const ru = lang() === 'ru';
    const months = ru ? ['авг', 'сент', 'окт', 'нояб'] : ['Aug', 'Sep', 'Oct', 'Nov'];
    const wd = ru ? ['Пн', '', 'Ср', '', 'Пт', '', ''] : ['Mon', '', 'Wed', '', 'Fri', '', ''];
    let grid = '';
    for (let d = 0; d < DAYS; d++) for (let w = 0; w < WEEKS; w++) {
      const c = cells[w * DAYS + d];
      grid += `<i class="l${c.v < 0 ? 'x' : c.v}${c.today ? ' td' : ''}" style="--d:${w * 18 + d * 6}ms"></i>`;
    }
    const levels = [0.45, 0.6, 0.72, 0.84, 0.95, 1.1].map((s, i) => `<span class="lv${i === 5 ? ' now' : ''}" style="--s:${s}">${FLAME}</span>`).join('');
    streak.innerHTML = `<div class="panel streak"><div class="st-top">
      <div class="st-flame">${FLAME}</div>
      <div class="st-txt"><div><b class="st-n">0</b> ${ru ? 'дней подряд' : 'days in a row'}</div><div class="st-lv">${ru ? 'Пожар' : 'Wildfire'}</div><div class="st-sub">${ru ? 'Лучший стрик: 21 · в этом месяце: 8 дн.' : 'Best streak: 21 · this month: 8 days'}</div></div>
      <div class="st-cal"><div class="st-m">${months.map(m => `<span>${m}</span>`).join('')}</div><div class="st-wrap"><div class="st-wd">${wd.map(x => `<span>${x}</span>`).join('')}</div><div class="st-grid">${grid}</div></div></div>
    </div><div class="st-levels">${levels}</div></div>`;
    played = false;
    if (onScreen.streak) playStreak();
  }
  let played = false;
  function playStreak() {
    if (played) return; played = true;
    const box = streak.querySelector('.streak'), n = streak.querySelector('.st-n');
    box.classList.add('go');
    const t0 = performance.now();
    const f = now => { const k = Math.min(1, (now - t0) / 1600); n.textContent = Math.round(STREAK * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  /* palette dots recolour both demos */
  function setPal(p) {
    const acc = SSW.setPalette(chat, p, null, 0, 0.94); SSW.setPalette(streak, p, null, 0, 1);
    for (const el of [chat, streak]) { el.style.setProperty('--fl1', acc); el.style.setProperty('--fl2', SSW.mix(acc, '#ffffff', 0.45)); }
    document.querySelectorAll('#palDots button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
  }
  document.querySelectorAll('#palDots button').forEach(b => b.addEventListener('click', () => setPal(b.dataset.p)));

  /* fit fixed-size demos into their column */
  function fit() {
    document.querySelectorAll('.demo-fit').forEach(w => {
      const el = w.firstElementChild, base = el === chat ? 400 : 640;
      const s = Math.min(1.15, w.clientWidth / base);
      el.style.transform = `scale(${s})`; w.style.height = (el.offsetHeight * s) + 'px';
    });
  }
  addEventListener('resize', fit);

  const onScreen = { chat: false, streak: false };
  let timer = null;
  new IntersectionObserver(es => es.forEach(e => {
    if (e.target === chat) {
      onScreen.chat = e.isIntersecting;
      clearInterval(timer); timer = null;
      if (e.isIntersecting) timer = setInterval(pushMsg, 2200);
    } else {
      onScreen.streak = e.isIntersecting;
      if (e.isIntersecting) playStreak();
    }
  }), { threshold: 0.25 }).observe(chat);
  new IntersectionObserver(es => es.forEach(e => { onScreen.streak = e.isIntersecting; if (e.isIntersecting) playStreak(); }), { threshold: 0.3 }).observe(streak);

  function build() { buildChat(); buildStreak(); fit(); }
  $('#lang').addEventListener('click', () => setTimeout(build, 0));
  build(); setPal('iracing');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
