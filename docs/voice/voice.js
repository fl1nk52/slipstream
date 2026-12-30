/* Voice booth: shows a phrase, records it, cuts and levels the take, saves the pack as a zip.
   Pack: <name>/pack.json + <id>.wav, <id>_2.wav ... (mono, 16 bit, 48 kHz, no radio effect).
   phrases.json is the one list of ids shared with the app. */
{
const $ = i => document.getElementById(i);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const SR = 48000, MAXTAKES = 5;
/* Google ads: fill in after AdSense approves the site. */
const ADS = { client: '', left: '', right: '' };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ssv-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ssv-' + k, JSON.stringify(v)); } catch (e) {} } };

let every = [], groups = [], all = [], answers = [], role = 'spotter', caps = [], cur = 0, own = store.get('own', {});
let takes = {};            // key -> [{pcm:Int16Array, note}]
const key = p => p.id;
const text = p => own[p.id] || p.text;
const has = p => (takes[key(p)] || []).length > 0;
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c;

/* ---------- recordings stay in this browser (IndexedDB) ---------- */
let db = null;
const openDb = () => new Promise(r => { try { const q = indexedDB.open('ss-voice', 1); q.onupgradeneeded = () => q.result.createObjectStore('takes'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch (e) { r(null); } });
const loadDb = () => new Promise(r => { if (!db) return r(); const q = db.transaction('takes').objectStore('takes').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return r(); takes[c.key] = c.value; c.continue(); }; q.onerror = () => r(); });
function keep(k) {
  if (!db) return;
  const t = db.transaction('takes', 'readwrite'), s = t.objectStore('takes');
  takes[k] && takes[k].length ? s.put(takes[k], k) : s.delete(k);
  t.onabort = () => say('В браузере кончилось место: эта запись пропадёт, если закрыть страницу. Скачай пак.', true);
}

/* ---------- screen ---------- */
const lamps = Array.from({ length: 12 }, () => $('lamps').appendChild(el('i')));
const level = v => { const n = v <= 0 ? 0 : Math.round(Math.max(0, Math.min(1, (20 * Math.log10(v) + 48) / 46)) * 12); lamps.forEach((l, i) => l.classList.toggle('on', i < n)); };
const say = (t, bad) => { $('status').textContent = t; $('status').classList.toggle('bad', !!bad); };

function drawStage() {
  const p = all[cur]; if (!p) return;
  $('say').textContent = text(p); $('say').classList.remove('ok');
  $('when').textContent = p.ask ? 'Пилот: «' + p.ask + '»' : p.when; $('full').textContent = p.full ? 'Ответ целиком: «' + p.full + '»' : p.ask ? p.when : ''; $('count').textContent = (cur + 1) + ' из ' + all.length;
  $('play').disabled = !has(p); $('edit').hidden = true;
  $('list').querySelectorAll('.row').forEach(r => r.classList.toggle('cur', r.dataset.id === p.id));
}
function rowFor(p) {
  const r = el('div', null, 'row'); r.dataset.id = p.id;
  const b = el('button', text(p)); b.onclick = () => { stopRec(); go(all.indexOf(p)); $('stage').scrollIntoView({ block: 'start' }); }; r.append(b);
  (takes[key(p)] || []).forEach((t, i) => {
    const w = el('div', null, 'take'), pl = el('button', (i + 1) + (t.note ? ' !' : '')), x = el('button');
    pl.insertAdjacentHTML('afterbegin', '<svg class="pl" viewBox="0 0 12 12" aria-hidden="true"><path d="M2,0 L12,6 L2,12 Z"/></svg>'); pl.title = t.note || 'Прослушать'; pl.setAttribute('aria-label', 'Прослушать дубль ' + (i + 1)); pl.onclick = () => { stopRec(); playSeq([t]); };
    x.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1,1 L11,11 M11,1 L1,11"/></svg>'; x.setAttribute('aria-label', 'Удалить дубль ' + (i + 1));
    x.onclick = () => { const k = key(p), old = takes[k].slice(); takes[k].splice(i, 1); keep(k); refresh(p); say('Дубль удалён. '); const u = el('button', 'Вернуть'); u.onclick = () => { takes[k] = old; keep(k); refresh(p); say('Дубль вернулся.'); }; $('status').append(u); };
    w.append(pl, x); r.append(w);
  });
  return r;
}
function totals() {
  const n = all.filter(has).length, any = every.some(g => g.phrases.some(has));
  $('done').textContent = n; $('total').textContent = plural(n, 'фраза', 'фразы', 'фраз') + ' из ' + all.length;
  $('save').disabled = !any; $('demo').disabled = !n;
  for (const g of groups) $('g-' + g.id).textContent = g.phrases.filter(has).length + ' из ' + g.phrases.length;
}
function drawList() {
  const open = new Set([...$('list').querySelectorAll('details[open]')].map(d => d.dataset.g)); if (!open.size) open.add(groups[0].id);
  $('list').replaceChildren(...groups.map(g => {
    const d = el('details'), s = el('summary'), c = el('span'), rows = el('div', null, 'rows'); d.dataset.g = g.id; d.open = open.has(g.id); c.id = 'g-' + g.id;
    s.append(el('b', g.name), el('span', g.tone), c); rows.append(...g.phrases.map(rowFor)); d.append(s, rows); return d;
  }));
  totals(); drawStage();
}
function refresh(p) { const o = $('list').querySelector('[data-id="' + p.id + '"]'); if (o) o.replaceWith(rowFor(p)); totals(); drawStage(); }
function go(i) { cur = (i + all.length) % all.length; store.set('cur-' + role, all[cur].id); drawStage(); }

/* ---------- microphone ---------- */
let ctx = null, stream = null, st = null, noise = .003, nextT = 0;
async function mic() {
  if (stream && stream.active) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { name: 'NoMic' };
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, autoGainControl: false, noiseSuppression: $('denoise').checked, channelCount: 1 } });
  ctx = ctx || new AudioContext({ sampleRate: SR }); await ctx.resume();
  const src = ctx.createMediaStreamSource(stream), mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination);
  let tap;
  try { await ctx.audioWorklet.addModule('worklet.js'); tap = new AudioWorkletNode(ctx, 'tap'); tap.port.onmessage = e => block(e.data); }
  catch (e) { tap = ctx.createScriptProcessor(1024, 1, 1); tap.onaudioprocess = e => block(e.inputBuffer.getChannelData(0).slice()); }
  src.connect(tap); tap.connect(mute);
  const s = stream; s.stop = () => { src.disconnect(); tap.disconnect(); s.getTracks().forEach(t => t.stop()); };
  s.getTracks()[0].onended = () => { if (st) { stopRec(); say('Микрофон отключился. Проверь его и нажми «Записать».', true); } };
}
const micErr = e => ({ NotAllowedError: 'Нет доступа к микрофону. Разреши его для этой страницы в браузере. В мобильном приложении запись не работает: открой страницу в браузере.', NotFoundError: 'Микрофон не найден. Подключи его и нажми «Записать» ещё раз.', NotReadableError: 'Микрофон занят другой программой.' }[e && e.name] || 'Микрофон здесь недоступен. Открой страницу в Chrome, Edge или Firefox на компьютере.');

function arm(first) { st = { buf: [], pre: [], on: false, loud: 0, quiet: 0, len: 0, skip: first ? 14 : 0, peak: 0, wait: 0 }; $('stage').classList.add('live'); $('rec').textContent = 'Остановить'; say('Говори'); }
function block(b) {
  if (!st || st.hold) return;
  let e = 0, pk = 0; for (const x of b) { e += x * x; const a = Math.abs(x); if (a > pk) pk = a; } const rms = Math.sqrt(e / b.length); level(pk);
  if (st.skip > 0) { st.skip--; return; }                       // the click of the key or the mouse
  const thr = Math.max(.008, Math.min(.05, noise * 3.5));
  if (!st.on) {
    noise = rms < noise ? noise * .8 + rms * .2 : Math.min(noise * 1.01, .02);
    st.pre.push(b); if (st.pre.length > 12) st.pre.shift();
    st.loud = rms > thr ? st.loud + 1 : 0;
    if (st.loud >= 3) { st.on = true; st.buf = st.pre.slice(); st.peak = pk; st.quiet = 0; }
    else if (++st.wait === 330) say('Тебя не слышно. Говори громче или проверь, тот ли микрофон выбран в браузере.', true);
    return;
  }
  st.buf.push(b); st.peak = Math.max(st.peak, pk); st.quiet = rms < thr * .7 ? st.quiet + 1 : 0;
  if (st.quiet > 32 || st.buf.length > 560) finish();            // 0.7 s of silence, or 12 s in all
}
function finish() {
  const s = st; if (!s) return; const p = all[cur], pcm = s.on ? clean(s.buf) : null;
  if (!pcm) { stopRec(); say('Ничего не записалось. Попробуй ещё раз.', true); return; }
  const k = key(p), clip = s.peak > .985, list = takes[k] = takes[k] || [];
  if (list.length >= MAXTAKES) list.shift();
  list.push({ pcm, note: clip ? 'Слишком громко, есть хрип' : '' }); keep(k);
  const cont = $('auto').checked && !clip, left = all.findIndex((q, i) => i > cur && !has(q));
  refresh(p); $('say').classList.add('ok');
  if (cont && left >= 0) { s.hold = true; level(0); say('Записано'); nextT = setTimeout(() => { go(left); arm(false); }, 450); return; }
  stopRec(); $('say').classList.add('ok');
  say(clip ? 'Слишком громко, голос хрипит. Отодвинься от микрофона и запиши ещё раз, а этот дубль удали в списке.' : $('auto').checked ? 'Записано. Дальше незаписанных фраз нет.' : 'Записано. Запиши ещё дубль, и программа будет чередовать их.', clip);
}
function stopRec() { clearTimeout(nextT); st = null; level(0); $('stage').classList.remove('live'); $('rec').textContent = 'Записать'; if (stream) { stream.stop(); stream = null; } }
let busy = false;
async function toggle() {
  if (busy) return;
  if (st) { if (st.on && !st.hold) { $('auto').checked ? finishOnce() : finish(); } else { stopRec(); say('Остановлено.'); } return; }
  stopPlay(); busy = true; say('Включаю микрофон');
  try { await mic(); arm(true); } catch (e) { stopRec(); say(micErr(e), true); } busy = false;
}
function finishOnce() { $('auto').checked = false; finish(); $('auto').checked = true; say('Записано. Нажми «Записать», чтобы продолжить.'); }

/* cut the silence, bring the voice to one loudness, soften the edges */
function clean(bufs) {
  const n = bufs.length * 1024, w = new Float32Array(n); bufs.forEach((b, i) => w.set(b, i * 1024));
  let dc = 0; for (const x of w) dc += x; dc /= n; for (let i = 0; i < n; i++) w[i] -= dc;
  const h = 480, e = []; for (let i = 0; i + h <= n; i += h) { let s = 0; for (let j = i; j < i + h; j++) s += w[j] * w[j]; e.push(Math.sqrt(s / h)); }
  const m = Math.max(...e), t = Math.max(m * .04, noise * 1.8); let a = e.findIndex(x => x > t), z = e.length - 1; if (a < 0) return null; while (z > a && e[z] <= t) z--;
  const o = w.slice(Math.max(0, a - 4) * h, Math.min(e.length, z + 9) * h); if (o.length < SR * .06) return null;
  let s = 0, c = 0, pk = 0; for (const x of o) { const v = Math.abs(x); if (v > m * .1) { s += x * x; c++; } if (v > pk) pk = v; }
  const g = Math.min(.12 / Math.sqrt(s / c), .92 / pk), f = SR / 100, r = new Int16Array(o.length);
  for (let i = 0; i < o.length; i++) r[i] = o[i] * g * Math.min(1, i / f, (o.length - 1 - i) / f) * 32767;
  return r;
}

/* ---------- playback, clean or through the radio ---------- */
let playing = [];
function stopPlay() { playing.forEach(s => { try { s.stop(); } catch (e) {} }); playing = []; $('demo').textContent = role === 'spotter' ? 'Послушать как в гонке' : 'Послушать разговор'; if (caps.length) { caps.forEach(clearTimeout); caps = []; drawStage(); } }
function playSeq(list, done) {
  stopPlay(); ctx = ctx || new AudioContext({ sampleRate: SR }); ctx.resume();
  let at = ctx.currentTime + .08; const out = ctx.createGain(), radio = $('radio').checked; out.connect(ctx.destination); let inp = out;
  if (radio) {
    const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), sh = ctx.createWaveShaper(); hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 3000;
    sh.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 5) * .55); hp.connect(lp); lp.connect(sh); sh.connect(out); inp = hp;
  }
  const hiss = (t, d, v) => { const b = ctx.createBuffer(1, SR * d, SR), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * v; const s = ctx.createBufferSource(); s.buffer = b; s.connect(inp); s.start(t); playing.push(s); return s; };
  let last = null, open = false;
  const close = () => { if (radio && open) { hiss(at, .07, .09); at += .09; } open = false; };
  for (const x of list) {
    if (typeof x === 'number') { close(); at += x; continue; }
    if (x.ask) { close(); caps.push(setTimeout(() => { $('when').textContent = 'Пилот спрашивает'; $('say').textContent = x.ask; $('full').textContent = ''; }, (at - ctx.currentTime) * 1000)); at += 2; caps.push(setTimeout(() => { $('when').textContent = 'Инженер отвечает'; $('say').textContent = x.text; }, (at - ctx.currentTime) * 1000)); continue; }
    if (radio && !open) { hiss(at, .06, .07); at += .08; } open = true;
    const b = ctx.createBuffer(1, x.pcm.length, SR), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = x.pcm[i] / 32768;
    if (radio) hiss(at, b.duration, .006);
    last = ctx.createBufferSource(); last.buffer = b; last.connect(inp); last.start(at); playing.push(last); at += Math.max(.05, b.duration - .06);
  }
  close(); if (last) last.onended = () => { if (playing.includes(last)) { playing = []; done && done(); } };
}
/* a made-up race from what is recorded; joined phrases play only when every part exists */
const RACE = ['radio_check', 'start_ready', 'flag_green', 'spot_left', 'spot_both', 'spot_clear', 'pos_gain', 'warn_stopped', 'fuel_left num_4 laps_2', 'gap_ahead num_2f and num_3 tenth_5', 'off_track', 'talk_3', 'pit_now', 'pit_limiter', 'fuel_add num_20 num_5 liters_5', 'lap_best', 'gap_chased', 'flag_white', 'flag_finish'];
const pick = p => { const l = takes[key(p)]; return l[Math.random() * l.length | 0]; };
function demo() {
  if ($('demo').textContent === 'Остановить') return stopPlay();
  stopRec(); const by = Object.fromEntries(every.flatMap(g => g.phrases).map(p => [p.id, p])), l = [];
  if (role === 'engineer') for (const a of answers) { const ps = a.say.map(i => by[i]); if (ps.every(p => p && has(p))) l.push({ ask: a.ask[0], text: a.text }, ...ps.map(pick), .9); }
  else for (const line of RACE) { const ps = line.split(' ').map(i => by[i]); if (ps.every(p => p && has(p))) l.push(...ps.map(pick), .7); }
  if (!l.length) all.filter(has).slice(0, 12).forEach(p => l.push(pick(p), .7));
  playSeq(l, stopPlay); $('demo').textContent = 'Остановить';
}

/* ---------- the pack: wav files in a zip without compression ---------- */
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
function wav(pcm) {
  const u = new Uint8Array(44 + pcm.length * 2), d = new DataView(u.buffer), s = (o, t) => [...t].forEach((c, i) => u[o + i] = c.charCodeAt(0));
  s(0, 'RIFF'); d.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, SR, true); d.setUint32(28, SR * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) d.setInt16(44 + i * 2, pcm[i], true); return u;
}
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0, n = 0; const t = new Date(), time = t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, date = t.getFullYear() - 1980 << 9 | t.getMonth() + 1 << 5 | t.getDate();
  for (const [name, u] of files) {
    const nm = enc.encode(name), h = new DataView(new ArrayBuffer(26)), c = crc(u);
    h.setUint16(0, 20, true); h.setUint16(2, 0x800, true); h.setUint16(6, time, true); h.setUint16(8, date, true); h.setUint32(10, c, true); h.setUint32(14, u.length, true); h.setUint32(18, u.length, true); h.setUint16(22, nm.length, true);
    const o = new DataView(new ArrayBuffer(14)); o.setUint32(10, at, true);
    parts.push(new Uint8Array([80, 75, 3, 4]), h.buffer, nm, u); dir.push(new Uint8Array([80, 75, 1, 2, 20, 0]), h.buffer, o.buffer, nm); at += 30 + nm.length + u.length; n++;
  }
  const size = dir.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  return new Blob([...parts, ...dir, e.buffer], { type: 'application/zip' });
}
function pack() {
  const name = ($('name').value.trim() || 'Мой голос').replace(/[\\/:*?"<>|\x00-\x1f]/g, '').replace(/[. ]+$/, '') || 'voice', phrases = {}, texts = {}, f = [];
  for (const p of every.flatMap(g => g.phrases)) if (has(p)) { phrases[p.id] = takes[key(p)].map((t, i) => { const n = p.id + (i ? '_' + (i + 1) : '') + '.wav'; f.push([name + '/' + n, wav(t.pcm)]); return n; }); texts[p.id] = text(p); }
  f.unshift([name + '/pack.json', new TextEncoder().encode(JSON.stringify({ format: 1, name, lang: 'ru', phrases, texts }, null, 1))]);
  return { file: name + '.zip', blob: zip(f) };
}
async function save() {
  stopRec(); const { file, blob } = pack(), mb = Math.max(.1, blob.size / 1048576).toFixed(1).replace('.', ',');
  if (window.claude && claude.use) {                              // preview inside claude.ai
    const d = await claude.use('downloads'); if (!d) return void ($('outMsg').textContent = 'Здесь скачать файл нельзя. Открой страницу в браузере на компьютере.');
    try { await d.save({ filename: file, data: blob }); } catch (e) { $('outMsg').textContent = 'Файл не сохранился. Попробуй ещё раз.'; return; }
  } else { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  $('outMsg').textContent = 'Пак «' + file + '» готов, ' + mb + ' МБ. Внутри папка с аудиофайлами. Записи остались здесь: можно дописать фразы и скачать снова.';
}

/* ---------- ads ---------- */
function ads() {
  const pre = document.documentElement.dataset.preview === '1';
  for (const [id, slot] of [['adL', ADS.left], ['adR', ADS.right]]) {
    const a = $(id); a.replaceChildren(); a.hidden = true;
    if (ADS.client && slot && innerWidth > 1240) {
      const d = el('div'), i = el('ins', null, 'adsbygoogle'); i.style.cssText = 'display:block;width:160px;height:600px'; i.dataset.adClient = ADS.client; i.dataset.adSlot = slot; d.style.padding = 0; d.append(i); a.append(d); a.hidden = false;
      if (!$('adsjs')) { const s = el('script'); s.id = 'adsjs'; s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADS.client; document.head.append(s); }
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } else if (pre) { a.append(el('div', 'Место под рекламу Google')); a.hidden = false; }
  }
}

/* ---------- wiring ---------- */
function setRole(r) {
  stopRec(); stopPlay(); role = r; store.set('role', r); $('rSpot').setAttribute('aria-pressed', r === 'spotter'); $('rEng').setAttribute('aria-pressed', r === 'engineer');
  $('about').textContent = r === 'spotter' ? 'Споттер говорит сам: кто слева и справа, флаги, пит-стопы.' : 'Инженер отвечает, когда пилот нажал кнопку рации и спросил. Записывать нужно только ответы: вопросы пилот задаёт голосом в гонке.';
  groups = every.filter(g => g.role === r); all = groups.flatMap(g => g.phrases); cur = Math.max(0, all.findIndex(p => p.id === store.get('cur-' + r, '')));
  $('list').replaceChildren(); stopPlay(); drawList(); say('Нажми «Записать» и читай фразу. Когда замолчишь, запись остановится сама.');
}
$('rSpot').onclick = () => setRole('spotter'); $('rEng').onclick = () => setRole('engineer');
$('rec').onclick = toggle; $('demo').onclick = demo; $('save').onclick = save;
$('play').onclick = () => { stopRec(); const p = all[cur]; if (has(p)) playSeq([takes[key(p)].at(-1)]); };
$('prev').onclick = () => { stopRec(); go(cur - 1); }; $('next').onclick = () => { stopRec(); go(cur + 1); };
$('own').onclick = () => { stopRec(); $('edit').hidden = !$('edit').hidden; $('editText').value = text(all[cur]); if (!$('edit').hidden) { $('editText').focus(); say('Смысл оставь тот же: программа скажет это в той же ситуации.'); } };
const setOwn = v => { const p = all[cur], k = key(p); if (v && v !== p.text) own[k] = v; else delete own[k]; store.set('own', own); refresh(p); say(has(p) ? 'Текст изменён. Старая запись осталась, перепиши её.' : 'Текст изменён.'); };
$('edit').onsubmit = e => { e.preventDefault(); setOwn($('editText').value.trim()); }; $('editReset').onclick = () => setOwn('');
$('denoise').onchange = () => { store.set('denoise', $('denoise').checked); stopRec(); };
$('auto').onchange = () => store.set('auto', $('auto').checked); $('radio').onchange = () => store.set('radio', $('radio').checked); $('name').oninput = () => store.set('name', $('name').value);
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !all.length || /^(INPUT|SUMMARY)$/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  const onBtn = e.target.tagName === 'BUTTON' && e.target !== $('rec');
  if (e.code === 'Space' && !onBtn && e.target.type !== 'checkbox') { e.preventDefault(); toggle(); }
  else if (e.code === 'Enter' && e.target === document.body) $('play').click();
  else if (e.code === 'ArrowRight') $('next').click(); else if (e.code === 'ArrowLeft') $('prev').click();
});
addEventListener('keyup', e => { if (e.code === 'Space' && e.target === $('rec')) e.preventDefault(); });
addEventListener('pagehide', stopRec);

(async () => {
  $('auto').checked = store.get('auto', true); $('radio').checked = store.get('radio', true); $('denoise').checked = store.get('denoise', false); $('name').value = store.get('name', '');
  try { const j = await (await fetch('phrases.json')).json(); every = j.groups; answers = j.answers; } catch (e) { $('say').textContent = 'Фразы не загрузились'; return say('Обнови страницу.', true); }
  db = await openDb(); await loadDb(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  $('rec').disabled = false;
  ads(); setRole(store.get('role', 'spotter') === 'engineer' ? 'engineer' : 'spotter');
})();
}
