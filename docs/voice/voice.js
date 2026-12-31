/* Voice booth: shows a phrase, records it, cuts and levels the take, saves the pack as a zip.
   Pack: <name>/pack.json + <id>.wav, <id>_2.wav ... (mono, 16 bit, 48 kHz, no radio effect).
   pack.json: phrases {id: [files]}, texts {id: [what was read, one per file]}. The app picks any file of an id.
   Voice changes from the equaliser (fx.js) are baked into the wav files; pack.json fx only notes the settings.
   The person's own phrases are saved as more files of the moment (id) they were tied to.
   phrases.json is the one list of ids shared with the app. */
{
const $ = i => document.getElementById(i);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const SR = 48000, OUT = 24000;       // recorded at 48 kHz; the pack is 24 kHz, the rate the app plays at
/* Google ads: fill in after AdSense approves the site. */
const ADS = { client: 'ca-pub-3998487507822384', left: '', right: '', middle: '', bottom: '' };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ssv-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ssv-' + k, JSON.stringify(v)); } catch (e) {} } };

let every = [], groups = [], all = [], answers = [], role = 'spotter', caps = [], cur = 0, own = store.get('own', {});
let takes = {};            // key -> [{pcm:Int16Array, note}]
const key = p => lang === 'ru' ? p.id : lang + ':' + p.id;    // every language keeps its own recordings
const text = p => own[key(p)] || p.text;
const span = t => [t.a || 0, t.b || t.pcm.length];   // the person can cut the edges, the recording stays whole
const secs = t => T('{0} с', dec(((span(t)[1] - span(t)[0]) / SR).toFixed(1)));
const has = p => (takes[key(p)] || []).length > 0;

/* ---------- languages: Russian is written in the page itself, the rest is lang/<code>.json {ui, groups, phrases, when, ask} ---------- */
const LANGS = [['ru', 'Русский'], ['en', 'English'], ['de', 'Deutsch'], ['es', 'Español'], ['fr', 'Français'], ['it', 'Italiano'], ['pt', 'Português'], ['nl', 'Nederlands'], ['zh', '简体中文'], ['tw', '繁體中文'], ['ja', '日本語'], ['ko', '한국어']];
const TAGS = { zh: 'zh-Hans', tw: 'zh-Hant' };
const lang = (() => {
  const ok = c => LANGS.some(l => l[0] === c) && c, q = new URLSearchParams(location.search).get('lang'), nav = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
  if (ok(q)) { store.set('lang', q); return q; }
  if (ok(store.get('lang', ''))) return store.get('lang');
  for (const n of nav) { const l = n.toLowerCase(), c = /^zh-(tw|hk|mo|hant)/.test(l) ? 'tw' : l.slice(0, 2); if (ok(c)) return c; if (/^(uk|be|kk)$/.test(c)) return 'ru'; }
  return 'en';
})();
const VER = (/\?v=\d+/.exec(document.currentScript && document.currentScript.src || '') || [''])[0];
let L = null, UI = {};
const T = (s, ...a) => { const t = UI[s] || s; if (L && !UI[s]) (window.missing = window.missing || new Set()).add(s); return t.replace(/\{(\d)\}/g, (_, i) => a[i]); };
const dec = s => lang === 'en' || lang === 'zh' || lang === 'tw' || lang === 'ja' || lang === 'ko' ? String(s) : String(s).replace('.', ',');
/* what is said when a number is joined: other languages need fewer forms than Russian, the spare ids point at the same file in the pack */
const SAME = { laps_1: 'laps_5', liters_1: 'liters_5', minutes_1: 'minutes_5', seconds_1: 'seconds_5', tenth_1: 'tenth_5', thou_1: 'thou_5', laps_2: 'laps_5', liters_2: 'liters_5', minutes_2: 'minutes_5', seconds_2: 'seconds_5', thou_2: 'thou_5', num_1f: 'num_1', num_2f: 'num_2' };
async function words(j) {
  document.documentElement.lang = TAGS[lang] || lang; $('lang').replaceChildren(...LANGS.map(([c, n]) => new Option(n, c, false, c === lang)));
  $('lang').onchange = () => { stopRec(); store.set('lang', $('lang').value); const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.replace(u.href); };
  const show = () => document.documentElement.classList.remove('wait');
  if (lang === 'ru') { show(); return j; }
  L = await (await fetch('lang/' + lang + '.json' + VER)).json(); UI = L.ui;
  document.title = T(document.title.trim()); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; n = w.nextNode();) if (/[А-Яа-яЁё]/.test(n.data) && !n.parentElement.closest('script, #lang')) n.data = n.data.replace(/\S[^]*\S|\S/, s => T(s));
  document.querySelectorAll('[aria-label], [placeholder]').forEach(e => { for (const a of ['aria-label', 'placeholder']) if (/[А-Яа-яЁё]/.test(e.getAttribute(a) || '')) e.setAttribute(a, T(e.getAttribute(a))); });
  dots.forEach((o, i) => o.setAttribute('aria-label', T(VoiceFX.BANDS[i][1]) + ', ' + T('{0} Гц', VoiceFX.BANDS[i][0])));
  document.querySelectorAll('a[href$="/ru/"]').forEach(e => e.href = e.getAttribute('href').replace('/ru/', '/en/')); show();
  const all = {};
  for (const g of j.groups) {
    [g.name, g.tone] = L.groups[g.id]; g.phrases = g.phrases.filter(p => L.phrases[p.id]);
    for (const p of g.phrases) { if (lang === 'en') delete p.en; p.text = L.phrases[p.id]; p.when = L.when[p.when] || T(p.when); if (p.ask) p.ask = L.ask[p.ask]; delete p.alts; delete p.full; all[p.id] = p.text; }
  }
  const glue = /^(zh|tw|ja)$/.test(lang) ? '' : ' ';
  for (const a of j.answers) { a.ask = a.ask.map(q => L.ask[q]); a.say = a.say.map(i => all[i] ? i : SAME[i]); a.text = numbers(a.say).map(i => /^num/.test(i) ? all[i].toLowerCase() : all[i]).join(glue); a.say = numbers(a.say); }
  return j;
}
/* the order of tens and ones in a joined number; the app does the same (VoiceWords.Int) */
function numbers(ids) {
  const o = [];
  for (let i = 0; i < ids.length; i++) {
    const t = /^num_([2-9])0$/.exec(ids[i]), u = /^num_([1-9])f?$/.exec(ids[i + 1] || '');
    if (t && u && (lang === 'de' || lang === 'nl')) { o.push(ids[++i], 'and', ids[i - 1]); }
    else if (t && u && (lang === 'pt' || lang === 'es' || lang === 'fr' && u[1] === '1' && +t[1] < 7)) { o.push(ids[i], 'and', ids[++i]); }
    else if (t && u && lang === 'fr' && (t[1] === '7' || t[1] === '9')) { o.push('num_' + (t[1] - 1) + '0', 'num_1' + u[1]); i++; }
    else o.push(ids[i]);
  }
  return o;
}

/* ---------- recordings stay in this browser (IndexedDB) ---------- */
let db = null;
const openDb = () => new Promise(r => { try { const q = indexedDB.open('ss-voice', 1); q.onupgradeneeded = () => q.result.createObjectStore('takes'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch (e) { r(null); } });
/* Kept without loss in about half the space: the second difference of the samples is small, its high and low bytes go apart, then deflate. */
const through = async (u, S, kind) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new S(kind))).arrayBuffer());
async function squash(pcm) {
  const n = pcm.length, u = new Uint8Array(n * 2); let a = 0, b = 0;
  for (let i = 0; i < n; i++) { const v = pcm[i], e = (v - 2 * a + b) << 16 >> 16, z = (e << 1 ^ e >> 15) & 65535; u[i] = z >> 8; u[n + i] = z; b = a; a = v; }
  return through(u, CompressionStream, 'deflate-raw');
}
async function unsquash(z) {
  const u = await through(z, DecompressionStream, 'deflate-raw'), n = u.length / 2, pcm = new Int16Array(n); let a = 0, b = 0;
  for (let i = 0; i < n; i++) { const x = u[i] << 8 | u[n + i], v = ((x >> 1 ^ -(x & 1)) + 2 * a - b) << 16 >> 16; pcm[i] = v; b = a; a = v; }
  return pcm;
}
const packed = new WeakMap(), canSquash = typeof CompressionStream !== 'undefined' && (() => { try { new CompressionStream('deflate-raw'); return true; } catch (e) { return false; } })();
async function shelf(t) {            // what goes to the browser's database; older visits left the samples as they are
  if (!canSquash) return t; let z = packed.get(t.pcm); if (!z) packed.set(t.pcm, z = await squash(t.pcm));
  const { pcm, ...rest } = t; return { ...rest, z };
}
const loadDb = async () => {
  if (!db) return; const l = [];
  await new Promise(r => { const q = db.transaction('takes').objectStore('takes').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return r(); l.push([c.key, c.value]); c.continue(); }; q.onerror = () => r(); });
  const old = []; let i = 0;
  const work = async () => { while (i < l.length) { const [k, v] = l[i++], o = []; for (const t of v) { if (t.pcm) { o.push(t); old.push(k); continue; } try { const { z, ...rest } = t, pcm = await unsquash(z); packed.set(pcm, z); o.push({ pcm, ...rest }); } catch (e) {} } takes[k] = o; } };
  await Promise.all([work(), work(), work(), work()]);
  if (canSquash) new Set(old).forEach(keep);
};
/* one write at a time, and always what the phrase holds by then */
const queue = new Set(); let writing = false;
async function keep(k) {
  if (!db) return; queue.add(k); if (writing) return; writing = true;
  try {
    for (const q of queue) {
      queue.delete(q); const l = await Promise.all((takes[q] || []).map(shelf));
      await new Promise(done => {
        const t = db.transaction('takes', 'readwrite'), s = t.objectStore('takes'); l.length ? s.put(l, q) : s.delete(q); t.oncomplete = done;
        t.onabort = () => { full(0); done(); };
      });
    }
  } catch (e) { full(0); } finally { writing = false; }
  if (queue.size) return keep([...queue][0]); room();
}
/* nothing old is ever thrown away: when the browser runs out of room, the person is told */
function full(mb) { $('room').hidden = false; $('room').textContent = mb ? T('В браузере осталось мало места: {0} МБ. Скачай пак, чтобы ничего не потерять.', mb) : T('В браузере кончилось место: эта запись пропадёт, если закрыть страницу. Скачай пак.'); }
async function room() { try { const e = await navigator.storage.estimate(), left = Math.floor((e.quota - e.usage) / 1048576); if (left < 60) full(Math.max(1, left)); else $('room').hidden = true; } catch (e) {} }

/* ---------- screen ---------- */
const lamps = Array.from({ length: 12 }, () => $('lamps').appendChild(el('i')));
const level = v => { const n = v <= 0 ? 0 : Math.round(Math.max(0, Math.min(1, (20 * Math.log10(v) + 48) / 46)) * 12); lamps.forEach((l, i) => l.classList.toggle('on', i < n)); };
const say = (t, bad) => { $('status').textContent = t; $('status').classList.toggle('bad', !!bad); };

function drawStage() {
  const p = all[cur]; if (!p) return;
  $('say').textContent = text(p); $('say').classList.remove('ok');
  $('en').textContent = p.en || ''; $('soon').hidden = !p.soon; $('when').textContent = p.ask && role === 'engineer' ? T('Пилот: «{0}»', p.ask) : p.when; $('full').textContent = p.full ? T('Вместе с числом: «{0}»', p.full) : p.ask && role === 'engineer' ? p.when : /^(num|thou|and|sharp|tenth|laps|liters|minutes|seconds)(_\d+f?)?$/.test(p.id) ? '' : T('Можно сказать своими словами: запишется то, что произнесёшь.');
drawDubs(p); $('count').textContent = T('{0} из {1}', cur + 1, all.length);
  $('play').disabled = !has(p); $('edit').hidden = true; drawCut();
  $('list').querySelectorAll('.row').forEach(r => r.classList.toggle('cur', r.dataset.id === p.id));
}
/* one take: listen and delete */
function takeFor(p, t, i, number) {
  const w = el('div', null, 'take'), pl = el('button', (number ? i + 1 + '. ' : '') + secs(t) + (t.note ? ' !' : '')), x = el('button');
  pl.insertAdjacentHTML('afterbegin', '<svg class="pl" viewBox="0 0 12 12" aria-hidden="true"><path d="M2,0 L12,6 L2,12 Z"/></svg>'); pl.title = t.note || T('Прослушать'); pl.setAttribute('aria-label', T('Прослушать дубль {0}', i + 1)); pl.onclick = () => { stopRec(); playSeq([t]); };
  x.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1,1 L11,11 M11,1 L1,11"/></svg>'; x.setAttribute('aria-label', T('Удалить дубль {0}', i + 1));
  x.onclick = () => { stopRec(); const k = key(p), old = takes[k].slice(); takes[k].splice(takes[k].indexOf(t), 1); keep(k); refresh(p); say(T('Дубль удалён.') + ' '); const u = el('button', T('Вернуть')); u.onclick = () => { takes[k] = old; keep(k); refresh(p); say(T('Дубль вернулся.')); }; $('status').append(u); };
  w.append(pl, x); return w;
}
function drawDubs(p) {
  const l = takes[key(p)] || []; $('dubs').hidden = !l.length; $('dubN').textContent = T('Записано дублей: {0}', l.length);
  $('dubL').replaceChildren(...l.map((t, i) => takeFor(p, t, i, true))); $('dubL').scrollTop = 1e6;
}
const FEW = 3;                       // more takes than this fold into one button
function rowFor(p) {
  const r = el('div', null, 'row'); r.dataset.id = p.id;
  const b = el('button', text(p)); if (p.en) { const e = el('small', p.en); e.lang = 'en'; b.append(e); } if (p.soon) b.append(el('small', T('Пока не звучит'), 'soon')); b.onclick = () => { stopRec(); go(all.indexOf(p)); $('stage').scrollIntoView({ block: 'start' }); }; r.append(b);
  const l = takes[key(p)] || [];
  if (l.length <= FEW) l.forEach((t, i) => r.append(takeFor(p, t, i)));
  else { const m = el('button', T('Дублей: {0}', l.length), 'many'); m.onclick = () => { stopRec(); go(all.indexOf(p)); $('stage').scrollIntoView({ block: 'start' }); }; r.append(m); }
  if (p.as) { const d = el('button', T('Убрать фразу'), 'rm'); d.onclick = () => { stopRec(); delete takes[key(p)]; keep(key(p)); mine = mine.filter(m => m.id !== p.id); store.set('mine', mine); build(); }; r.append(d); }
  return r;
}
function totals() {
  const n = all.filter(has).length, any = every.some(g => g.phrases.some(has));
  $('done').textContent = n; $('total').textContent = T('из {0} фраз', all.length);
  $('save').disabled = !any; $('demo').disabled = !n;
  for (const g of groups) $('g-' + g.id).textContent = T('{0} из {1}', g.phrases.filter(has).length, g.phrases.length);
  sift();
}
function drawList() {
  $('park').append($('ownForm'));
  const open = new Set([...$('list').querySelectorAll('details[open]')].map(d => d.dataset.g)); if (!open.size) open.add(groups[0].id);
  $('list').replaceChildren(...groups.map(g => {
    const d = el('details'), s = el('summary'), c = el('span'), rows = el('div', null, 'rows'); d.dataset.g = g.id; d.open = open.has(g.id); c.id = 'g-' + g.id;
    s.append(el('b', g.name), el('span', (g.en ? g.en + '. ' : '') + g.tone), c); rows.append(...g.phrases.map(rowFor)); d.append(s); if (g.id === 'own') d.append($('ownForm')); d.append(rows); return d;
  }));
  totals(); drawStage();
}
function refresh(p) { const o = $('list').querySelector('[data-id="' + p.id + '"]'); if (o) o.replaceWith(rowFor(p)); totals(); drawStage(); }
function go(i) { cur = (i + all.length) % all.length; store.set('cur-' + role, all[cur].id); drawStage(); }

/* ---------- microphone ---------- */
let lastId = null, ctx = null, micCtx = null, stream = null, st = null, noise = .003, nextT = 0;
async function mic() {
  if (stream && stream.active) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { name: 'NoMic' };
  const open = id => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, autoGainControl: false, noiseSuppression: $('denoise').checked, channelCount: 1, ...(id ? { deviceId: { exact: id } } : {}) } });
  const want = store.get('mic', '');
  try { stream = await open(want); } catch (e) { if (!want || e.name === 'NotAllowedError') throw e; stream = await open(''); }   // the chosen one is unplugged
  micCtx = micCtx || new AudioContext(); await micCtx.resume(); micList();
  const src = micCtx.createMediaStreamSource(stream), mute = micCtx.createGain(); mute.gain.value = 0; mute.connect(micCtx.destination);
  let tap;
  try { await micCtx.audioWorklet.addModule('worklet.js'); tap = new AudioWorkletNode(micCtx, 'tap'); tap.port.onmessage = e => block(e.data); }
  catch (e) { tap = micCtx.createScriptProcessor(1024, 1, 1); tap.onaudioprocess = e => block(e.inputBuffer.getChannelData(0).slice()); }
  src.connect(tap); tap.connect(mute);
  let awake = null; try { awake = await navigator.wakeLock.request('screen'); } catch (e) {}
  const s = stream; s.stop = () => { if (awake) awake.release().catch(() => {}); src.disconnect(); tap.disconnect(); micCtx.suspend(); s.getTracks().forEach(t => t.stop()); };
  s.getTracks()[0].onended = () => { if (st) { stopRec(); say(T('Микрофон отключился. Проверь его и нажми «Записать».'), true); } };
}
/* microphone and speaker: names are known only after the person has allowed the microphone once */
let sink = store.get('sink', '');
async function micList() {
  let l = []; try { l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.label && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications'); } catch (e) {}
  const fill = (id, box, kind, first, key) => { const d = l.filter(x => x.kind === kind), name = store.get(key + 'Name', ''), saved = store.get(key, '');   // ids can change between visits, names do not
    const same = d.find(x => x.deviceId === saved) || saved && d.find(x => x.label === name), want = same ? same.deviceId : ''; if (same) store.set(key, want);
    $(id).replaceChildren(new Option(first, ''), ...d.map(x => new Option(x.label, x.deviceId))); $(id).value = want; $(box).hidden = !d.length; };
  fill('micSel', 'micBox', 'audioinput', T('Как в системе'), 'mic'); fill('outSel', 'outBox', 'audiooutput', T('Как в системе'), 'sink'); sink = store.get('sink', '');
  if (!('setSinkId' in AudioContext.prototype)) $('outBox').hidden = true;
  $('devBtn').hidden = l.some(d => d.kind === 'audioinput');
}
async function setSink(id) { if (ctx && 'setSinkId' in ctx && (ctx.sinkId || '') !== id) await ctx.setSinkId(id); }
const micErr = e => ({ NotAllowedError: T('Нет доступа к микрофону. Разреши его для этой страницы в браузере. В мобильном приложении запись не работает: открой страницу в браузере.'), NotFoundError: T('Микрофон не найден. Подключи его и нажми «Записать» ещё раз.'), NotReadableError: T('Микрофон занят другой программой.'), OverconstrainedError: T('Выбранный микрофон отключён. Выбери другой.') }[e && e.name] || T('Микрофон здесь недоступен. Открой страницу в Chrome, Edge или Firefox на компьютере.'));

function arm(first) { st = { buf: [], pre: [], on: false, loud: 0, quiet: 0, len: 0, skip: first ? 14 : 0, peak: 0, wait: 0 }; $('stage').classList.add('live'); $('rec').textContent = T('Остановить'); say(T('Говори')); }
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
    else if (++st.wait === 330) say(T('Тебя не слышно. Говори громче или проверь, тот ли микрофон выбран в браузере.'), true);
    return;
  }
  st.buf.push(b); st.peak = Math.max(st.peak, pk); st.quiet = rms < thr * .7 ? st.quiet + 1 : 0;
  if (st.quiet > 32 || st.buf.length > 560) finish();            // 0.7 s of silence, or 12 s in all
}
function finish() {
  const s = st; if (!s) return; const p = all[cur], pcm = s.on ? clean(VoiceFX.resample(join(s.buf), micCtx.sampleRate / SR)) : null;
  if (!pcm) { stopRec(); say(T('Ничего не записалось. Попробуй ещё раз.'), true); return; }
  const clip = s.peak > .985, again = has(p); addTake(p, pcm, clip);
  const cont = $('auto').checked && !clip && !again, left = all.findIndex((q, i) => i > cur && !has(q));
  refresh(p); $('say').classList.add('ok');
  if (cont && left >= 0) { s.hold = true; level(0); say(T('Записано. Не понравилось? Нажми «Переписать». Нужна другая интонация? «Ещё дубль».')); nextT = setTimeout(() => { go(left); arm(false); }, 450); return; }
  stopRec(); $('say').classList.add('ok');
  say(clip ? T('Слишком громко, голос хрипит. Отодвинься от микрофона и запиши ещё раз, а этот дубль удали в списке.') : $('auto').checked && !again ? T('Записано. Дальше незаписанных фраз нет.') : T('Записано. Запиши ещё дубль, и программа будет чередовать их.'), clip);
}
function stopRec() { clearTimeout(nextT); clearTimeout(loopT); st = null; level(0); $('stage').classList.remove('live'); $('rec').textContent = T('Записать'); if (stream) { stream.stop(); stream = null; } }
let busy = false;
async function toggle() {
  if (busy) return;
  if (st) { if (st.on && !st.hold) { $('auto').checked ? finishOnce() : finish(); } else { stopRec(); say(T('Остановлено.')); } return; }
  stopPlay(); busy = true; say(T('Включаю микрофон'));
  try { await mic(); arm(true); } catch (e) { stopRec(); say(micErr(e), true); } busy = false;
}
function addTake(p, pcm, clip) {
  const k = key(p), list = takes[k] = takes[k] || []; 
  list.push({ pcm, text: text(p), note: clip ? T('Слишком громко, есть хрип') : '' }); keep(k); lastId = p.id; $('redo').disabled = $('more').disabled = false;
}
/* throw away the take just made and record that phrase again */
function redo() {
  const i = all.findIndex(p => p.id === lastId); if (i < 0) return; stopRec();
  const k = key(all[i]); if (takes[k]) { takes[k].pop(); keep(k); } lastId = null; $('redo').disabled = $('more').disabled = true; const p = all[i]; go(i); refresh(p); toggle();
}
/* one more take of the phrase just recorded, the first one stays */
function more() { const i = all.findIndex(p => p.id === lastId); if (i < 0) return; stopRec(); go(i); toggle(); }
function finishOnce() { $('auto').checked = false; finish(); $('auto').checked = true; say(T('Записано. Нажми «Записать», чтобы продолжить.')); }

/* cut the silence, bring the voice to one loudness, soften the edges */
const join = bufs => { const w = new Float32Array(bufs.length * 1024); bufs.forEach((b, i) => w.set(b, i * 1024)); return w; };
function clean(w, floor = noise) {
  const n = w.length;
  let dc = 0; for (const x of w) dc += x; dc /= n; for (let i = 0; i < n; i++) w[i] -= dc;
  const h = 480, e = []; for (let i = 0; i + h <= n; i += h) { let s = 0; for (let j = i; j < i + h; j++) s += w[j] * w[j]; e.push(Math.sqrt(s / h)); }
  const m = Math.max(...e), t = Math.max(m * .04, floor * 1.8); let a = e.findIndex(x => x > t), z = e.length - 1; if (a < 0) return null; while (z > a && e[z] <= t) z--;
  const o = w.slice(Math.max(0, a - 4) * h, Math.min(e.length, z + 9) * h); if (o.length < SR * .06) return null;
  let s = 0, c = 0, pk = 0; for (const x of o) { const v = Math.abs(x); if (v > m * .1) { s += x * x; c++; } if (v > pk) pk = v; }
  const g = Math.min(.12 / Math.sqrt(s / c), .92 / pk), f = SR / 100, r = new Int16Array(o.length);
  for (let i = 0; i < o.length; i++) r[i] = o[i] * g * Math.min(1, i / f, (o.length - 1 - i) / f) * 32767;
  return r;
}

/* ---------- playback, clean or through the radio ---------- */
let playing = [];
let playTok = 0;
function stopPlay() { playTok++; loopStop(); playing.forEach(s => { try { s.stop(); } catch (e) {} }); playing = []; $('demo').textContent = role === 'spotter' ? T('Послушать как в гонке') : T('Послушать разговор'); if (caps.length) { caps.forEach(clearTimeout); caps = []; drawStage(); } }
const audio = () => { ctx = ctx || new AudioContext({ sampleRate: SR }); ctx.resume(); if (sink) setSink(sink).catch(() => {}); return ctx; };
/* the radio the app will add in the race: here only for listening */
function radioIn(out) {
  const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), sh = ctx.createWaveShaper(); hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 3000;
  sh.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 5) * .55); hp.connect(lp); lp.connect(sh); sh.connect(out); return hp;
}
async function playSeq(list, done) {
  stopPlay(); audio(); const tok = playTok, snd = []; for (const x of list) snd.push(x.pcm ? { snd: await ready(x) } : x); if (tok !== playTok) return;
  let at = ctx.currentTime + .08; const out = ctx.createGain(), radio = $('radio').checked; out.connect(ctx.destination); const inp = radio ? radioIn(out) : out;
  const hiss = (t, d, v) => { const b = ctx.createBuffer(1, SR * d, SR), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * v; const s = ctx.createBufferSource(); s.buffer = b; s.connect(inp); s.start(t); playing.push(s); return s; };
  let last = null, open = false;
  const close = () => { if (radio && open) { hiss(at, .07, .09); at += .09; } open = false; };
  for (const x of snd) {
    if (typeof x === 'number') { close(); at += x; continue; }
    if (x.ask) { close(); caps.push(setTimeout(() => { $('when').textContent = T('Пилот спрашивает'); $('say').textContent = x.ask; $('full').textContent = ''; }, (at - ctx.currentTime) * 1000)); at += 2; caps.push(setTimeout(() => { $('when').textContent = T('Инженер отвечает'); $('say').textContent = x.text; }, (at - ctx.currentTime) * 1000)); continue; }
    if (radio && !open) { hiss(at, .06, .07); at += .08; } open = true;
    const b = ctx.createBuffer(1, x.snd.length, SR); b.getChannelData(0).set(x.snd);
    if (radio) hiss(at, b.duration, .006);
    last = ctx.createBufferSource(); last.buffer = b; last.connect(inp); last.start(at); playing.push(last); at += Math.max(.05, b.duration - .06);
  }
  close(); if (last) last.onended = () => { if (playing.includes(last)) { playing = []; done && done(); } };
}

/* ---------- equaliser: the settings are for the whole pack, the recordings stay as they were ---------- */
const was = store.get('fx', {}); if (was.throat === undefined) was.throat = was.pitch || 0;   // settings saved before the throat had its own knob
if (was.pro && was.pro.bands && was.pro.bands[0] && was.pro.bands[0].t === 'cut' && !was.pro.bands[0].on) was.pro.bands.shift();   // the first version put a switched off cut there, it looked like a stuck point
let fx = VoiceFX.safe(was), bypass = false, solo = false, sel = 0; const cache = new WeakMap();
const NONE = VoiceFX.flat(), isPro = () => !!(fx.pro && fx.pro.on), clone = v => JSON.parse(JSON.stringify(v));
/* steps back and forward: a whole drag is one step */
const past = [], ahead = []; let changed = 0;
function remember() { const now = Date.now(), j = JSON.stringify(fx); if (now - changed > 500 && past.at(-1) !== j) { past.push(j); if (past.length > 80) past.shift(); } changed = now; ahead.length = 0; }
function step(from, to) { if (!from.length) return; to.push(JSON.stringify(fx)); const old = view; fx = JSON.parse(from.pop()); changed = 0; store.set('fx', fx); drawFx(old); reloop(); }
function raw(t) { const [a, b] = span(t), n = b - a, f = 240, y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = t.pcm[a + i] / 32768 * Math.min(1, i / f, (n - 1 - i) / f); return y; }
async function ready(t, all = false) {
  const b = isPro() && fx.pro.bands[sel], use = t.baked || bypass && !all ? NONE : solo && b && !all ? { ...fx, solo: { f: b.f, q: Math.max(.5, b.q) } } : fx, k = JSON.stringify(use) + span(t), c = cache.get(t); if (c && c.k === k) return c.v;
  const v = await VoiceFX.render(raw(t), use); cache.set(t, { k, v }); return v;
}
let loop = null, loopT = null, loopN = 0;
const sample = () => { const p = all[cur]; if (p && has(p)) return takes[key(p)].at(-1); const q = every.flatMap(g => g.phrases).find(has); return q && takes[key(q)].at(-1); };
function loopStop() { loopN++; clearTimeout(loopT); if (loop) { try { loop.src.stop(); if (loop.src0) loop.src0.stop(); } catch (e) {} loop.out.disconnect(); loop = null; } $('fxPlay').textContent = T('Слушать'); }
/* repeats the phrase; every change swaps the sound in place, so what is heard is what goes into the pack */
async function loopPlay() {
  const t = sample(); if (!t) return; const n = ++loopN; audio(); const t1 = ranAt = performance.now(), v = await ready(t); cost = performance.now() - t1; if (n !== loopN) return;
  const gap = SR * .45 | 0, b = ctx.createBuffer(1, v.length + gap, SR); b.getChannelData(0).set(v);
  const out = ctx.createGain(), src = ctx.createBufferSource(), an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .75; src.buffer = b; src.loop = true; out.connect(ctx.destination);
  const fade = ctx.createGain(); src.connect(fade); fade.connect(an); fade.connect($('radio2').checked ? radioIn(out) : out);
  const now = ctx.currentTime + .005, old = loop, pos = old ? (now - old.t0) % old.len / old.len * b.duration : 0;
  fade.gain.setValueAtTime(0, now); fade.gain.linearRampToValueAtTime(1, now + .02);
  if (old) { old.fade.gain.cancelScheduledValues(now); old.fade.gain.setValueAtTime(1, now); old.fade.gain.linearRampToValueAtTime(0, now + .02); try { old.src.stop(now + .03); } catch (e) {} setTimeout(() => old.out.disconnect(), 120); }
  let dry = null, src0 = null;
  if (isPro()) { const x = raw(t), b0 = ctx.createBuffer(1, x.length + gap, SR); b0.getChannelData(0).set(x); src0 = ctx.createBufferSource(); src0.buffer = b0; src0.loop = true; dry = ctx.createAnalyser(); dry.fftSize = an.fftSize = 4096; dry.smoothingTimeConstant = .8; src0.connect(dry); src0.start(now, pos % b0.duration); }
  if (old && old.src0) try { old.src0.stop(); } catch (e) {}
  took = v.info || {}; drawTook();
  src.start(now, pos); loop = { src, src0, dry, out, an, fade, t0: now - pos, len: b.duration }; $('fxPlay').textContent = T('Остановить'); if (!old) meter();
}
/* heard while the hand still moves, as often as this computer keeps up with */
let ranAt = 0, cost = 0;
const reloop = () => { if (!loop) return; clearTimeout(loopT); loopT = setTimeout(loopPlay, performance.now() - ranAt > Math.max(150, cost * 4) ? 0 : 60); };
function fxSet(part, soft, quiet) { remember(); const old = view; Object.assign(fx, part); store.set('fx', fx); bypass = false; drawFx(soft && old); if (quiet) return reloop(); if (loop) reloop(); else if (!st && sample()) { clearTimeout(loopT); loopT = setTimeout(() => { stopPlay(); loopPlay(); }, 60); } }   // a touched setting is heard at once

const NS = 'http://www.w3.org/2000/svg'; let F0 = 55, F1 = 14000, DB = 18, GH = 240;
const svg = (t, a, to) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); to && to.append(e); return e; };
let gw = 0; const gx = f => 14 + Math.log(f / F0) / Math.log(F1 / F0) * (gw - 28), gy = d => GH / 2 - d / DB * (GH / 2 - 14); let freqs = [];
function scale() { const p = isPro(), n = p ? 260 : 90; [F0, F1, DB, GH] = p ? [20, 20000, 21, 340] : [55, 14000, 18, 240]; freqs = Array.from({ length: n }, (_, i) => F0 * (F1 / F0) ** (i / (n - 1))); }
const g = $('eq'), gSpec = svg('path', { class: 'spec' }, g), gDry = svg('path', { class: 'dry' }, g), gGrid = svg('g', { class: 'grid' }, g), gZero = svg('path', { class: 'zero' }, g), gFill = svg('path', { class: 'fill' }, g), gOne = svg('path', { class: 'one' }, g), gLine = svg('path', { class: 'line' }, g);
/* a handle shows which way it goes: up and down, to the sides, or both */
const arrows = (o, r) => { const a = r + 7, b = r + 12; svg('path', { class: 'ud', d: `M-5,${-a}L0,${-b}L5,${-a}M-5,${a}L0,${b}L5,${a}` }, o); svg('path', { class: 'lr', d: `M${-a},-5L${-b},0L${-a},5M${a},-5L${b},0L${a},5` }, o); };
/* what the handle being dragged is set to, beside it */
let tipT = 0;
function tip(t, x, y) { clearTimeout(tipT); gTip.textContent = t; gTip.classList.add('on'); const w = gTip.getBBox().width / 2 + 8; gTip.setAttribute('x', Math.max(w, Math.min(gw - w, x))); gTip.setAttribute('y', y < 56 ? y + 46 : y - 32); tipT = setTimeout(() => gTip.classList.remove('on'), 1100); }
const dots = VoiceFX.BANDS.map(([f, name], i) => {
  const o = svg('g', { class: 'dot', tabindex: 0, role: 'slider', 'aria-label': T(name) + ', ' + T('{0} Гц', f), 'aria-valuemin': -15, 'aria-valuemax': 15 }, g); svg('circle', { r: 26, class: 'hit' }, o); arrows(o, 10); svg('circle', { r: 10 }, o);
  const put = v => { const eq = fx.eq.slice(), n = Math.max(-15, Math.min(15, Math.round(v * 2) / 2)); tip(T('{0} дБ', sign(n)), gx(f), gy(n)); if (n === eq[i]) return; eq[i] = n; fxSet({ eq }); };
  let drag = null;
  o.onpointerdown = o.grab = e => { if (e.button) return; e.preventDefault(); o.focus({ preventScroll: true }); drag = e.clientY - gy(fx.eq[i]) * g.getBoundingClientRect().height / GH; o.setPointerCapture(e.pointerId); o.classList.add('held'); };
  o.onpointermove = e => { if (drag !== null) { const k = g.getBoundingClientRect().height / GH; put((GH / 2 - (e.clientY - drag) / k) / (GH / 2 - 14) * DB); } };
  o.onpointerup = o.onpointercancel = () => { drag = null; o.classList.remove('held'); }; o.ondblclick = () => put(0);
  o.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // the page must not scroll under the finger
  o.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); put(fx.eq[i] + d); } else if (e.key === '0' || e.key === 'Home') { e.preventDefault(); put(0); } };
  return o;
});
const semi = v => v ? (v > 0 ? '+' : '−') + dec(Math.abs(v)) : '0', pc = v => Math.round(v * 100) + '%';
const KN = [['pitch', 'Высота', -12, 12, .5, semi], ['throat', 'Тембр', -8, 8, .5, semi], ['speed', 'Скорость', .7, 1.5, .02, v => Math.round(v * 100) + '%'], ['tone', 'Интонация', 0, 2, .05, pc], ['shake', 'Дрожь', 0, 1, .05, pc], ['rasp', 'Хрип', 0, 1, .05, pc], ['dense', 'Плотность', 0, 1, .05, v => Math.round(v * 100) + '%'], ['robot', 'Робот', 0, 1, .05, v => Math.round(v * 100) + '%']];
const knobs = KN.map(([k, name, a, b, step, show]) => {
  const l = el('label', T(name) + ' '), v = el('output'), i = el('input'); i.type = 'range'; i.id = 'fx-' + k; i.min = a; i.max = b; i.step = step; i.oninput = () => fxSet({ [k]: +i.value }); l.append(v, i); $('knobs').append(l);
  return () => { i.value = fx[k]; v.textContent = show(fx[k]); };
});
/* ---------- the studio mode ---------- */
const gains = b => b.t === 'low' || b.t === 'bell' || b.t === 'high', cuts = b => b.t === 'cut' || b.t === 'top';
const hz = f => T('{0} Гц', dec(f)), sign = v => (v > 0 ? '+' : v < 0 ? '−' : '') + dec(Math.abs(Math.round(v * 10) / 10));
const proSet = (f, soft) => { const pro = clone(fx.pro); f(pro); fxSet({ pro }, soft); };
const bandSet = o => proSet(p => Object.assign(p.bands[sel], o));
const pickBand = i => { sel = i; drawPro(); if (solo) reloop(); };
const addBand = (f, g) => { if (fx.pro.bands.length >= VoiceFX.MAXBANDS) return; solo = false; sel = fx.pro.bands.length; proSet(p => p.bands.push({ t: 'bell', f: Math.round(f), g: Math.round(g * 2) / 2, q: 1.4, s: 12, on: true })); };
const dropBand = () => { if (!fx.pro.bands.length) return; const i = sel; solo = false; sel = Math.max(0, i - 1); proSet(p => p.bands.splice(i, 1)); };
/* one setting: a slider and a box for the exact number. log: the slider moves evenly by ear */
function setting(box, name, unit, [a, b], stepBy, get, set, log) {
  const l = el('div', null, 'set'), t = el('label', name), n = el('input'), u = el('span', unit), s = el('input'); n.type = 'number'; n.min = a; n.max = b; n.step = stepBy; n.setAttribute('aria-label', name + (unit ? ', ' + unit : ''));
  s.type = 'range'; s.min = log ? 0 : a; s.max = log ? 1000 : b; s.step = log ? 1 : stepBy; s.setAttribute('aria-label', name); const near = v => +(Math.round(v / stepBy) * stepBy).toFixed(3), clamp = v => Math.max(a, Math.min(b, v));
  s.oninput = () => set(near(log ? a * (b / a) ** (s.value / 1000) : +s.value)); n.onchange = () => { const v = parseFloat(n.value); if (Number.isFinite(v)) set(clamp(v)); draw(); }; n.onkeydown = e => { if (e.key === 'Enter') n.onchange(); };
  t.append(n, u); l.append(t, s); box.append(l); const draw = () => { const v = get(); if (v === undefined) return; if (document.activeElement !== n || +n.value !== v) n.value = near(v); s.value = log ? 1000 * Math.log(v / a) / Math.log(b / a) : v; }; return { l, draw };
}
const bandBox = $('bandBox'), one = () => isPro() && fx.pro.bands[sel] || undefined;
$('undo').onclick = () => step(past, ahead); $('redoFx').onclick = () => step(ahead, past);
let TYPE = null, typeSel, slope, onBtn, soloBtn, setF, setG, setQ, parts = [], took = {};
/* made once the words of the language are known */
function studio() {
  TYPE = { cut: T('Срез низа'), low: T('Полка низа'), bell: T('Колокол'), notch: T('Вырез'), high: T('Полка верха'), top: T('Срез верха') };
  typeSel = el('select'); typeSel.setAttribute('aria-label', T('Тип полосы')); typeSel.append(...Object.entries(TYPE).map(([k, n]) => new Option(n, k))); typeSel.onchange = () => bandSet({ t: typeSel.value });
  slope = el('select'); slope.setAttribute('aria-label', T('Крутизна среза')); slope.append(...[12, 24, 48].map(n => new Option(T('{0} дБ на октаву', n), n))); slope.onchange = () => bandSet({ s: +slope.value });
  const rmBtn = el('button', T('Удалить полосу')); onBtn = el('button', T('Включена')); soloBtn = el('button', T('Слушать только её'));
  onBtn.onclick = () => bandSet({ on: !one().on }); rmBtn.onclick = dropBand;
  soloBtn.onclick = () => { solo = !solo; bypass = false; drawFx(); if (loop) reloop(); else if (sample()) { stopRec(); stopPlay(); loopPlay(); } };
  { const row = el('div', null, 'ctl'); row.append(typeSel, slope, onBtn, soloBtn, rmBtn); bandBox.append(row); }
  const bandSets = el('div', null, 'sets'); bandBox.append(bandSets);
  setF = setting(bandSets, T('Частота'), T('{0} Гц', '').trim(), [20, 20000], 1, () => one() && one().f, f => bandSet({ f }), true); setG = setting(bandSets, T('Усиление'), T('{0} дБ', '').trim(), [-18, 18], .1, () => one() && one().g, g => bandSet({ g })); setQ = setting(bandSets, T('Узость (Q)'), '', [.1, 18], .1, () => one() && one().q, q => bandSet({ q }), true);
  /* gate, de-esser, compressor, saturation */
  const DB_ = T('{0} дБ', '').trim(), MS = T('{0} мс', '').trim();
  const PARTS = [
    ['gate', T('Гейт'), T('Глушит шум и вдохи между словами'), [['thr', T('Порог'), DB_, 1], ['cut', T('Глубина'), DB_, 1], ['att', T('Атака'), MS, .5, true], ['rel', T('Спад'), MS, 5, true]]],
    ['ess', T('Деэссер'), T('Смягчает резкие «с», «ш», «щ»'), [['f', T('Частота'), T('{0} Гц', '').trim(), 50, true], ['thr', T('Порог'), DB_, 1], ['cut', T('Глубина'), DB_, 1]]],
    ['comp', T('Компрессор'), T('Выравнивает тихие и громкие слова'), [['thr', T('Порог'), DB_, 1], ['ratio', T('Степень'), ': 1', .1, true], ['att', T('Атака'), MS, .1, true], ['rel', T('Спад'), MS, 5, true], ['knee', T('Мягкость'), DB_, 1]]],
    ['sat', T('Сатурация'), T('Добавляет тёплый ламповый призвук'), [['amt', T('Сила'), '%', 1]]],
  ];
  parts = PARTS.map(([k, name, about, list]) => {
    const box = el('section', null, 'part'), top = el('label', null, 'ck'), c = el('input'), more = el('div', null, 'sets'), msg = el('p', null, 'took'); c.type = 'checkbox'; c.onchange = () => proSet(p => { p[k].on = c.checked; });
    top.append(c, el('b', name)); box.append(top, el('p', about), more); if (k !== 'sat') box.append(msg); $('parts').append(box); const m = k === 'sat' ? 100 : 1;
    const l = list.map(([n, title, unit, by, log]) => setting(more, title, unit, VoiceFX.LIMITS[k][n].slice(0, 2).map(v => v * m), by, () => isPro() ? fx.pro[k][n] * m : undefined, v => proSet(p => { p[k][n] = v / m; p[k].on = true; }), log));
    return { draw() { const on = fx.pro[k].on; c.checked = on; box.classList.toggle('on', on); l.forEach(x => x.draw()); }, tell() { msg.textContent = fx.pro && fx.pro[k].on && took[k] !== undefined && loop ? T('Сейчас убирает до {0} дБ', dec(took[k].toFixed(1))) : ''; } };
  });
}
function drawTook() { if (isPro()) parts.forEach(p => p.tell()); }
/* points of the bands: across is the frequency, up is the gain, the wheel or two fingers of a touchpad change the width */
const gPts = svg('g', {}, g); let pts = [], drag = null;
const gTip = svg('text', { class: 'tip', 'text-anchor': 'middle' }, g);
const told = (i, more) => { const v = fx.pro.bands[i]; tip([gains(v) ? T('{0} дБ', sign(v.g)) : '', hz(Math.round(v.f)), more].filter(Boolean).join(', '), gx(v.f), gy(gains(v) ? v.g : 0)); };
/* the mouse need not hit the handle: the nearest one is taken, in the simple mode the whole column belongs to its band */
const near = e => { const b = g.getBoundingClientRect(), x = e.clientX - b.left, y = (e.clientY - b.top) * GH / b.height; let best = null, d = 1e9;
  if (isPro()) pts.forEach((o, i) => { const v = fx.pro.bands[i], k = Math.hypot(gx(v.f) - x, gy(gains(v) ? v.g : 0) - y); if (k < d) { d = k; best = o; } }); else dots.forEach((o, i) => { const k = Math.abs(gx(VoiceFX.BANDS[i][0]) - x); if (k < d) { d = k; best = o; } });
  return isPro() && d > 36 ? null : best; };
g.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.target.closest('.dot')) return; const o = near(e); if (o) o.grab(e); });
g.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; const o = near(e); for (const x of [...dots, ...pts]) x.classList.toggle('near', x === o); g.classList.toggle('can', !!o); });
g.addEventListener('pointerleave', () => { g.classList.remove('can'); for (const x of [...dots, ...pts]) x.classList.remove('near'); });
function points() {
  const n = isPro() ? fx.pro.bands.length : 0; if (pts.length === n) return;
  pts = Array.from({ length: n }, (_, i) => {
    const o = svg('g', { class: 'dot pt', tabindex: 0, role: 'button' }); svg('circle', { r: 26, class: 'hit' }, o); arrows(o, 12); svg('circle', { r: 12 }, o); svg('text', { y: 5, 'text-anchor': 'middle' }, o).textContent = i + 1;
    o.onpointerdown = o.grab = e => { if (e.button) return; e.preventDefault(); o.classList.add('held'); o.focus({ preventScroll: true }); const b = g.getBoundingClientRect(), v = fx.pro.bands[i]; drag = { x: e.clientX - b.left - gx(v.f), y: e.clientY - b.top - (gains(v) ? gy(v.g) : gy(0)) }; if (sel !== i) pickBand(i); o.setPointerCapture(e.pointerId); };
    o.onpointermove = e => { if (!drag) return; const b = g.getBoundingClientRect(), v = fx.pro.bands[i], x = e.clientX - b.left - drag.x, y = e.clientY - b.top - drag.y, f = Math.round(Math.max(20, Math.min(20000, F0 * (F1 / F0) ** ((x - 14) / (gw - 28))))); const d = Math.max(-18, Math.min(18, Math.round((GH / 2 - y) / (GH / 2 - 14) * DB * 10) / 10)); if (f !== v.f || gains(v) && d !== v.g || !v.on) bandSet(gains(v) ? { f, g: e.shiftKey ? v.g : d, on: true } : { f, on: true }); told(i); };
    o.onpointerup = o.onpointercancel = () => { drag = null; o.classList.remove('held'); }; o.ondblclick = e => { e.stopPropagation(); if (gains(fx.pro.bands[i])) bandSet({ g: 0 }); };
    o.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    o.addEventListener('wheel', e => { e.preventDefault(); if (sel !== i) pickBand(i); const v = fx.pro.bands[i]; if (!cuts(v) && v.t !== 'low' && v.t !== 'high') bandSet({ q: +Math.max(.1, Math.min(18, v.q * (e.deltaY < 0 ? 1.1 : 1 / 1.1))).toFixed(2) }); told(i, 'Q ' + dec(fx.pro.bands[i].q)); }, { passive: false });
    o.onfocus = () => { if (sel !== i) pickBand(i); };
    o.onkeydown = e => { const v = fx.pro.bands[i], k = e.key, up = k === 'ArrowUp' ? .5 : k === 'ArrowDown' ? -.5 : 0, side = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0; if (!up && !side && k !== 'Delete') return; e.preventDefault(); e.stopPropagation(); if (k === 'Delete') return dropBand(); bandSet(side ? { f: Math.round(Math.max(20, Math.min(20000, v.f * 2 ** (side / 12)))) } : gains(v) ? { g: Math.max(-18, Math.min(18, v.g + up)) } : {}); };
    return o;
  }); gPts.replaceChildren(...pts);
}
g.ondblclick = e => { if (!isPro() || e.target.closest('.pt')) return; const b = g.getBoundingClientRect(); addBand(Math.max(20, Math.min(20000, F0 * (F1 / F0) ** ((e.clientX - b.left - 14) / (gw - 28)))), Math.max(-18, Math.min(18, (GH / 2 - (e.clientY - b.top)) / (GH / 2 - 14) * DB))); };
function grid() {
  gGrid.replaceChildren(); if (!isPro()) { svg('text', { x: 12, y: 24, class: 'word' }, gGrid).textContent = T('громче'); svg('text', { x: 12, y: GH - 12, class: 'word' }, gGrid).textContent = T('тише'); return; } const small = gw < 560;
  for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { svg('path', { d: 'M' + gx(f) + ',0V' + GH }, gGrid); if (!small || [50, 200, 1000, 5000].includes(f)) svg('text', { x: gx(f) + 4, y: GH - 6 }, gGrid).textContent = f < 1000 ? f : f / 1000 + 'k'; }
  for (const d of [-18, -12, -6, 6, 12, 18]) { svg('path', { d: 'M0,' + gy(d) + 'H' + gw }, gGrid); svg('text', { x: 4, y: gy(d) - 4 }, gGrid).textContent = sign(d); }
}
function drawPro() {
  if (!TYPE) return;
  points(); const p = fx.pro; sel = Math.max(0, Math.min(p.bands.length - 1, sel)); const b = one();
  pts.forEach((o, i) => { const v = p.bands[i]; o.classList.toggle('sel', i === sel); o.classList.toggle('no', !v.on); o.classList.toggle('side', !gains(v)); o.setAttribute('aria-label', T('Полоса {0}', i + 1) + ': ' + TYPE[v.t] + ', ' + hz(v.f) + (gains(v) ? ', ' + T('{0} дБ', sign(v.g)) : '')); });
  const add = el('button', T('Добавить полосу'), 'add'); add.disabled = p.bands.length >= VoiceFX.MAXBANDS; add.onclick = () => addBand(1000, 0);
  const names = p.bands.map((v, i) => { const x = el('button', i + 1 + '. ' + (v.f < 1000 ? hz(v.f) : dec(+(v.f / 1000).toFixed(1)) + 'k')); x.setAttribute('aria-pressed', i === sel); x.classList.toggle('no', !v.on); x.onclick = () => pickBand(i); return x; });
  const at = document.activeElement && document.activeElement.parentElement === $('bandList') ? [...$('bandList').children].indexOf(document.activeElement) : -1; $('bandList').replaceChildren(...names, add); if (at >= 0 && $('bandList').children[at]) $('bandList').children[at].focus({ preventScroll: true });
  bandBox.hidden = !b;
  if (b) { typeSel.value = b.t; slope.value = b.s; slope.hidden = !cuts(b); setG.l.hidden = !gains(b); setQ.l.hidden = cuts(b) || b.t === 'low' || b.t === 'high'; onBtn.setAttribute('aria-pressed', b.on); soloBtn.setAttribute('aria-pressed', solo); [setF, setG, setQ].forEach(x => x.draw()); }
  parts.forEach(x => { x.draw(); x.tell(); }); $('undo').disabled = !past.length; $('redoFx').disabled = !ahead.length;
}
function setMode(on) {
  if (on === isPro()) return; solo = false; sel = 0;
  fxSet({ pro: on ? fx.pro && fx.pro.from === VoiceFX.mark(fx) ? { ...fx.pro, on: true } : VoiceFX.toPro(fx) : { ...fx.pro, on: false } }, false, true);
}
$('mSimple').onclick = () => setMode(false); $('mPro').onclick = () => setMode(true);
document.querySelector('.fx').addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || e.target.type === 'number') return; const k = e.code; if (k === 'KeyZ' && !e.shiftKey) { e.preventDefault(); step(past, ahead); } else if (k === 'KeyY' || k === 'KeyZ') { e.preventDefault(); step(ahead, past); } });

const wear = f => ({ ...clone(f), pro: isPro() ? VoiceFX.toPro(f) : fx.pro }), bare = f => JSON.stringify({ ...f, pro: 0 });
const worn = f => bare(fx) === bare(f) && (!isPro() || JSON.stringify(fx.pro) === JSON.stringify(VoiceFX.toPro(f)));
const looks = [[VoiceFX.CHARS, $('chars')], [VoiceFX.PRESETS, $('presets')]];
for (const [l, box] of looks) l.forEach(p => { const b = el('button', T(p.name)); if (p.about) b.append(el('span', T(p.about))); b.onclick = () => { solo = false; fxSet(wear(p.fx), true); if (!loop) { stopRec(); stopPlay(); loopPlay(); } }; box.append(b); });
let view = clone(fx), glide = 0;
const soft = !matchMedia('(prefers-reduced-motion: reduce)').matches, mix = (a, b, k) => a + (b - a) * k;
function between(a, b, k) {
  if (!isPro()) return a.eq && !(a.pro && a.pro.on) ? { ...b, eq: b.eq.map((v, i) => mix(a.eq[i], v, k)) } : b;
  const x = a.pro && a.pro.on && a.pro.bands, y = b.pro.bands; if (!x || x.length !== y.length || y.some((v, i) => v.t !== x[i].t)) return b;
  return { ...b, pro: { ...b.pro, bands: y.map((v, i) => ({ ...v, f: x[i].f * (v.f / x[i].f) ** k, g: mix(x[i].g, v.g, k), q: x[i].q * (v.q / x[i].q) ** k })) } };
}
function drawFx(old) {
  cancelAnimationFrame(glide); const pro = isPro(); $('mSimple').setAttribute('aria-pressed', !pro); $('mPro').setAttribute('aria-pressed', pro); g.classList.toggle('pro', pro); $('pro').hidden = !pro; $('bands').hidden = pro; $('fxHow').textContent = pro ? T('Тяни точки: вверх громче, вниз тише, вбок другая частота. Колесо мыши над точкой меняет ширину, двойной щелчок по пустому месту добавляет полосу. Срезы двигаются только вбок. Тонкая серая линия показывает голос до обработки.') : T('Тяни точки: вверх громче, вниз тише. Фраза играет по кругу, и разницу слышно сразу.');
  scale(); if (pro) drawPro(); else if (pts.length) points();
  if (old && soft) { const to = clone(fx), t0 = performance.now(); const f = t => { const k = Math.min(1, Math.max(0, (t - t0) / 280)); drawGraph(k < 1 ? between(old, to, 1 - (1 - k) ** 3) : to); if (k < 1) glide = requestAnimationFrame(f); }; glide = requestAnimationFrame(f); } else drawGraph(clone(fx));
  knobs.forEach(f => f()); $('fx-dense').parentElement.hidden = pro;
  for (const [l, box] of looks) [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', worn(l[i].fx)));
  $('fxCmp').setAttribute('aria-pressed', bypass); $('fxCmp').disabled = VoiceFX.plain(fx); g.classList.toggle('off', bypass); fxHint();
}
function drawGraph(v) {
  view = v; const wide = g.clientWidth || gw || 600, pro = isPro(); if (wide !== gw || g.dataset.h !== String(GH)) { gw = wide; g.dataset.h = GH; g.setAttribute('viewBox', '0 0 ' + gw + ' ' + GH); grid(); }
  const path = c => freqs.map((f, i) => (i ? 'L' : 'M') + gx(f).toFixed(1) + ',' + gy(Math.max(-DB, Math.min(DB, c[i]))).toFixed(1)).join(''), d = path(VoiceFX.curve({ ...v, solo: null }, freqs));
  gLine.setAttribute('d', d); gFill.setAttribute('d', d + 'L' + gx(F1) + ',' + gy(0) + 'L' + gx(F0) + ',' + gy(0) + 'Z'); gZero.setAttribute('d', 'M0,' + gy(0) + 'H' + gw);
  dots.forEach((o, i) => { o.style.display = pro ? 'none' : ''; o.setAttribute('transform', 'translate(' + gx(VoiceFX.BANDS[i][0]).toFixed(1) + ',' + gy(v.eq[i]).toFixed(1) + ')'); o.setAttribute('aria-valuenow', fx.eq[i]); });
  const b = pro && v.pro.bands[sel]; gOne.setAttribute('d', b && b.on ? path(VoiceFX.curve({ pro: { on: true, bands: [b] } }, freqs)) : '');
  if (pro) pts.forEach((o, i) => { const x = v.pro.bands[i]; if (x) o.setAttribute('transform', 'translate(' + gx(x.f).toFixed(1) + ',' + gy(gains(x) ? x.g : 0).toFixed(1) + ')'); });
  if (!pro) $('bands').replaceChildren(...VoiceFX.BANDS.map(([f, name], i) => { const e = el('span', T(name)); e.style.left = gx(f) / gw * 100 + '%'; e.append(el('b', fx.eq[i] ? (fx.eq[i] > 0 ? '+' : '−') + dec(Math.abs(fx.eq[i])) : '0')); return e; }));
}
function fxHint() {
  const t = sample(); $('fxPlay').disabled = !t;
  $('fxMsg').classList.toggle('bad', !t); $('toRec').hidden = !!t;
  $('fxMsg').textContent = !t ? T('Запиши хотя бы одну фразу, и здесь можно будет менять её голос.') : t.baked ? T('Эта фраза из открытого пака, голос в ней уже изменён. Эквалайзер её не трогает, запиши фразу заново.') : bypass ? T('Сейчас слышно запись без изменений. В пак пойдёт изменённый голос.') : $('radio2').checked ? T('Так это прозвучит в гонке. Баса и верхов через рацию почти не слышно.') : T('Настройка действует на весь пак, сами записи не портятся.');
}
function meter() {
  if (!loop) { gSpec.setAttribute('d', ''); gDry.setAttribute('d', ''); drawTook(); return; }
  /* the loudest of the bins between two points, so that a narrow whistle is seen at the top too */
  const line = an => { const a = new Uint8Array(an.frequencyBinCount), w = SR / an.fftSize; an.getByteFrequencyData(a); return freqs.map((f, i) => { const from = f / w, to = Math.min(a.length - 1, (freqs[i + 1] || f) / w); let v; if (to - from < 1) { const k = Math.min(a.length - 2, from | 0); v = a[k] + (a[k + 1] - a[k]) * (from - k); } else { v = 0; for (let k = from | 0; k <= to; k++) v = Math.max(v, a[k]); } return 'L' + gx(f).toFixed(1) + ',' + (GH - v / 255 * GH * .9).toFixed(1); }).join(''); };
  gSpec.setAttribute('d', 'M' + gx(F0) + ',' + GH + line(loop.an) + 'L' + gx(F1) + ',' + GH + 'Z'); gDry.setAttribute('d', loop.dry ? 'M' + line(loop.dry).slice(1) : '');
  requestAnimationFrame(meter);
}
$('fxPlay').onclick = () => { if (loop) return stopPlay(); stopRec(); stopPlay(); loopPlay(); };
$('fxCmp').onclick = () => { bypass = !bypass; solo = false; drawFx(); reloop(); };
$('fxReset').onclick = () => { const was = clone(fx), on = !!loop; solo = false; fxSet(wear(VoiceFX.flat()), true); if (!on) clearTimeout(loopT); const u = el('button', T('Вернуть')); u.onclick = () => fxSet(was, true); $('fxMsg').textContent = T('Настройки сброшены. '); $('fxMsg').append(u); };
$('toRec').onclick = () => { $('stage').scrollIntoView({ block: 'start' }); $('rec').focus({ preventScroll: true }); };
$('radio2').onchange = () => { fxHint(); reloop(); };
const fxRo = new ResizeObserver(() => { if (g.clientWidth && g.clientWidth !== gw) drawFx(); }); fxRo.observe(g);

/* ---------- cut the edges of the last take by hand ---------- */
let cutW = 0;
function drawCut() {
  const p = all[cur], t = p && has(p) && takes[key(p)].at(-1); $('cut').hidden = !t; if (loop) reloop(); fxHint(); if (!t) return;
  const s = $('wave'), n = t.pcm.length; cutW = s.clientWidth; if (!cutW) return; s.setAttribute('viewBox', '0 0 ' + cutW + ' 64'); s.replaceChildren();
  const bars = Math.floor(cutW / 5), step = n / bars, [a, b] = span(t); let d = '', off = '';
  for (let i = 0; i < bars; i++) { let m = 0; for (let k = i * step | 0; k < (i + 1) * step; k += 8) m = Math.max(m, Math.abs(t.pcm[k])); const h = Math.max(2, m / 32768 * 100), q = 'M' + (i * 5 + 2.5) + ',' + (32 - Math.min(30, h / 1.6)) + 'V' + (32 + Math.min(30, h / 1.6)); (i + .5) * step >= a && (i + .5) * step <= b ? d += q : off += q; }
  svg('path', { d: off, class: 'woff' }, s); svg('path', { d, class: 'won' }, s);
  for (const side of ['a', 'b']) {
    const h = svg('g', { class: 'grip', tabindex: 0, role: 'slider', 'aria-label': side === 'a' ? T('Начало записи') : T('Конец записи'), 'aria-valuemin': 0, 'aria-valuemax': (n / SR).toFixed(2), 'aria-valuenow': ((side === 'a' ? a : b) / SR).toFixed(2), transform: 'translate(' + (side === 'a' ? a : b) / n * cutW + ',0)' }, s);
    svg('rect', { x: -22, y: 0, width: 44, height: 64, class: 'hit' }, h); svg('rect', { x: side === 'a' ? 0 : -5, y: 0, width: 5, height: 64, rx: 2 }, h);
    const move = v => { const [x, y] = span(t), min = Math.min(n, SR * .08); if (side === 'a') t.a = Math.round(Math.max(0, Math.min(y - min, v))); else t.b = Math.round(Math.min(n, Math.max(x + min, v))); };
    const done = () => { keep(key(p)); const r = $('list').querySelector('[data-id="' + p.id + '"]'); if (r) { r.replaceWith(rowFor(p)); $('list').querySelector('[data-id="' + p.id + '"]').classList.add('cur'); } drawCut(); };
    h.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    h.onpointerdown = e => {
      e.preventDefault(); const box = s.getBoundingClientRect();
      const mv = ev => { move((ev.clientX - box.left) / box.width * n); h.setAttribute('transform', 'translate(' + (side === 'a' ? span(t)[0] : span(t)[1]) / n * cutW + ',0)'); };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); done(); playSeq([t]); };
      stopRec(); stopPlay(); addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    };
    h.onkeydown = e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); move(span(t)[side === 'a' ? 0 : 1] + k * SR * .02); done(); $('wave').querySelectorAll('.grip')[side === 'a' ? 0 : 1].focus(); };
  }
}
const cutRo = new ResizeObserver(() => { if ($('wave').clientWidth && $('wave').clientWidth !== cutW) drawCut(); }); cutRo.observe($('wave'));

/* a made-up race from what is recorded; joined phrases play only when every part exists */
const RACE = ['radio_check', 'start_ready', 'flag_green', 'spot_left', 'spot_both', 'spot_clear', 'pos_gain', 'warn_stopped', 'fuel_left num_4 laps_2', 'gap_ahead num_2f and num_3 tenth_5', 'position num_8', 'gap_behind num_5 seconds_5', 'off_track', 'pit_now', 'pit_limiter', 'fuel_add num_20 num_5 liters_5', 'lap_best', 'gap_chased', 'flag_white', 'flag_finish'];
const pick = p => { const l = takes[key(p)]; return l[Math.random() * l.length | 0]; };
function demo() {
  if ($('demo').textContent === T('Остановить')) return stopPlay();
  stopRec(); const by = Object.fromEntries(every.flatMap(g => g.phrases).map(p => [p.id, p])), l = [];
  if (role === 'engineer') for (const a of answers) { const ps = a.say.map(i => by[i]); if (ps.every(p => p && has(p))) l.push({ ask: a.ask[0], text: a.text }, ...ps.map(pick), .9); }
  else for (const line of RACE) { const ps = numbers(line.split(' ').map(i => by[i] ? i : SAME[i])).map(i => by[i]); if (ps.every(p => p && has(p))) l.push(...ps.map(pick), .7); }
  if (!l.length) all.filter(has).slice(0, 12).forEach(p => l.push(pick(p), .7));
  playSeq(l, stopPlay); $('demo').textContent = T('Остановить');
}

/* ---------- the pack: wav files in a zip without compression ---------- */
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
function wav(pcm) {
  const u = new Uint8Array(44 + pcm.length * 2), d = new DataView(u.buffer), s = (o, t) => [...t].forEach((c, i) => u[o + i] = c.charCodeAt(0));
  s(0, 'RIFF'); d.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, OUT, true); d.setUint32(28, OUT * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) d.setInt16(44 + i * 2, pcm[i], true); return u;
}
/* 48 to 24 kHz: what is above 11 kHz is filtered out first, or it would come back as a whistle */
const HALF = (() => { const M = 31, h = []; let s = 0; for (let i = -M; i <= M; i++) { const w = .42 + .5 * Math.cos(Math.PI * i / (M + 1)) + .08 * Math.cos(2 * Math.PI * i / (M + 1)), v = (i ? Math.sin(Math.PI * i * .465) / (Math.PI * i) : .465) * w; h.push(v); s += v; } return h.map(v => v / s); })();
function half(x) {
  const M = HALF.length >> 1, y = new Float32Array(x.length >> 1);
  for (let i = 0; i < y.length; i++) { let v = 0; for (let k = Math.max(-M, -2 * i), e = Math.min(M, x.length - 1 - 2 * i); k <= e; k++) v += x[2 * i + k] * HALF[k + M]; y[i] = v; }
  return y;
}
async function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0, n = 0; const t = new Date(), time = t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, date = t.getFullYear() - 1980 << 9 | t.getMonth() + 1 << 5 | t.getDate();
  for (const [name, raw] of files) {
    const nm = enc.encode(name), h = new DataView(new ArrayBuffer(26)), c = crc(raw), small = canSquash ? await through(raw, CompressionStream, 'deflate-raw') : raw, u = small.length < raw.length ? small : raw;
    h.setUint16(0, 20, true); h.setUint16(2, 0x800, true); h.setUint16(4, u === raw ? 0 : 8, true); h.setUint16(6, time, true); h.setUint16(8, date, true); h.setUint32(10, c, true); h.setUint32(14, u.length, true); h.setUint32(18, raw.length, true); h.setUint16(22, nm.length, true);
    const o = new DataView(new ArrayBuffer(14)); o.setUint32(10, at, true);
    parts.push(new Uint8Array([80, 75, 3, 4]), h.buffer, nm, u); dir.push(new Uint8Array([80, 75, 1, 2, 20, 0]), h.buffer, o.buffer, nm); at += 30 + nm.length + u.length; n++;
  }
  const size = dir.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  return new Blob([...parts, ...dir, e.buffer], { type: 'application/zip' });
}
async function pack() {
  const name = ($('name').value.trim() || T('Мой голос')).replace(/[\\/:*?"<>|\x00-\x1f]/g, '').replace(/[. ]+$/, '') || 'voice', phrases = {}, texts = {}, f = [];
  for (const p of every.flatMap(g => g.phrases)) if (has(p)) for (const t of takes[key(p)]) {
    if (f.length % 10 === 9) { $('outMsg').textContent = T('Собираю пак: {0}', f.length); await new Promise(r => setTimeout(r)); }
    const id = p.as || p.id, l = phrases[id] = phrases[id] || [], n = id + (l.length ? '_' + (l.length + 1) : '') + '.wav';
    l.push(n); (texts[id] = texts[id] || []).push(t.text || text(p)); f.push([name + '/' + n, wav(Int16Array.from(half(await ready(t, true)), x => Math.max(-1, Math.min(1, x)) * 32767))]);
  }
  if (lang !== 'ru') for (const k in SAME) if (!phrases[k] && phrases[SAME[k]]) { phrases[k] = phrases[SAME[k]]; texts[k] = texts[SAME[k]]; }
  f.unshift([name + '/pack.json', new TextEncoder().encode(JSON.stringify({ format: 1, name, lang: lang === 'tw' ? 'zh-TW' : lang, phrases, texts, ...(VoiceFX.plain(fx) ? {} : { fx }) }, null, 1))]);
  return { file: name + '.zip', blob: await zip(f) };
}
async function save() {
  stopRec(); stopPlay(); $('save').disabled = true; let made; try { made = await pack(); } catch (e) { $('outMsg').textContent = T('Пак не собрался. Попробуй ещё раз.'); return; } finally { $('save').disabled = false; }
  const { file, blob } = made, mb = dec(Math.max(.1, blob.size / 1048576).toFixed(1));
  if (window.claude && claude.use) {                              // preview inside claude.ai
    const d = await claude.use('downloads'); if (!d) return void ($('outMsg').textContent = T('Здесь скачать файл нельзя. Открой страницу в браузере на компьютере.'));
    try { await d.save({ filename: file, data: blob }); } catch (e) { $('outMsg').textContent = T('Файл не сохранился. Попробуй ещё раз.'); return; }
  } else { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  $('outMsg').textContent = T('Пак «{0}» готов, {1} МБ. Записи остались здесь: можно дописать фразы и скачать снова.', file, mb);
}

/* ---------- sound files: one for the phrase on screen, or a whole pack to go on with ---------- */
const decode = async buf => { ctx = ctx || new AudioContext({ sampleRate: SR }); return (await ctx.decodeAudioData(buf)).getChannelData(0); };
async function loadSound(file) {
  stopRec(); const p = all[cur];
  try {
    const w = (await decode(await file.arrayBuffer())).slice(), pcm = w.length <= SR * 12 && clean(w, 0);
    if (!pcm) return say(w.length > SR * 12 ? T('Звук длиннее 12 секунд. Обрежь его и загрузи снова.') : T('В этом файле тишина.'), true);
    addTake(p, pcm, false); refresh(p); say(T('Звук добавлен к фразе «{0}».', text(p)));
  } catch (e) { say(T('Этот файл не открылся. Подойдут MP3, WAV и OGG.'), true); }
}
async function unzip(buf) {
  const d = new DataView(buf), u = new Uint8Array(buf), out = {}; let e = u.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw 0;
  for (let i = d.getUint16(e + 10, true), at = d.getUint32(e + 16, true); i > 0; i--) {
    const m = d.getUint16(at + 10, true), size = d.getUint32(at + 20, true), nl = d.getUint16(at + 28, true), lo = d.getUint32(at + 42, true), name = new TextDecoder().decode(u.subarray(at + 46, at + 46 + nl));
    const from = lo + 30 + d.getUint16(lo + 26, true) + d.getUint16(lo + 28, true), raw = u.slice(from, from + size);
    if (!name.endsWith('/')) out[name.split('/').pop()] = m ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : raw.buffer;
    at += 46 + nl + d.getUint16(at + 30, true) + d.getUint16(at + 32, true);
  }
  return out;
}
async function openPack(file) {
  stopRec(); $('outMsg').textContent = T('Открываю пак');
  try {
    const f = await unzip(await file.arrayBuffer()), j = JSON.parse(new TextDecoder().decode(f['pack.json'])); let n = 0;
    for (const p of every.flatMap(g => g.phrases)) if (!p.as && !has(p) && Array.isArray(j.phrases[p.id])) {
      const l = []; for (const [i, name] of j.phrases[p.id].entries()) if (f[name]) l.push({ pcm: Int16Array.from(await decode(f[name]), x => x * 32767), text: String(j.texts && j.texts[p.id] && j.texts[p.id][i] || p.text), note: '', baked: !!j.fx });
      if (l.length) { takes[key(p)] = l; keep(key(p)); n++; }
    }
    if (!$('name').value && j.name) { $('name').value = String(j.name).slice(0, 40); store.set('name', $('name').value); }
    if (j.fx && VoiceFX.plain(fx)) fxSet(VoiceFX.safe(j.fx), true);
    drawList(); $('outMsg').textContent = n ? T('Из пака добавлено фраз: {0}. То, что уже было записано здесь, не тронуто.', n) : T('Новых фраз в паке нет: всё это уже записано здесь.');
  } catch (e) { $('outMsg').textContent = T('Это не похоже на пак голосов. Нужен zip, скачанный с этой страницы.'); }
}

/* ---------- ads ---------- */
// Wide screens get the two side columns; phones and tablets get two slots in the text, far from the recording buttons.
// Nothing sticks to the screen: a banner over the subtitles would spoil the takes.
const wide = matchMedia('(min-width: 1241px)');
function ads() {
  const pre = document.documentElement.dataset.preview === '1';
  for (const [id, slot, side] of [['adL', ADS.left, 1], ['adR', ADS.right, 1], ['adM', ADS.middle, 0], ['adB', ADS.bottom, 0]]) {
    const a = $(id), on = !!side === wide.matches; a.hidden = !on || !(a.firstChild || pre || ADS.client && slot);
    if (a.hidden || a.firstChild) continue;          // a slot is filled once: turning the tablet must not ask for a new ad
    const d = el('div'); a.append(el('small', T('Реклама')), d);
    if (!(ADS.client && slot)) { d.textContent = T('Место под рекламу Google'); continue; }
    const i = el('ins', null, 'adsbygoogle'); i.dataset.adClient = ADS.client; i.dataset.adSlot = slot; d.append(i);
    new MutationObserver(() => { if (i.dataset.adStatus === 'unfilled') a.style.display = 'none'; }).observe(i, { attributes: true, attributeFilter: ['data-ad-status'] });
    if (!$('adsjs')) { const s = el('script'); s.id = 'adsjs'; s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADS.client; document.head.append(s); }
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }
}
wide.addEventListener('change', ads);

/* ---------- finding a phrase ---------- */
let opened = null;                      // which groups were open before the search
const norm = s => (s || '').toLowerCase().replace(/ё/g, 'е');
function sift() {
  const q = norm($('find').value.trim()), left = $('left').checked, on = q || left; let n = 0;
  const ds = [...$('list').querySelectorAll('details')];
  if (on && !opened) opened = new Set(ds.filter(d => d.open).map(d => d.dataset.g));
  groups.forEach((g, i) => {
    let m = 0; const rows = ds[i].querySelectorAll('.row');
    g.phrases.forEach((p, k) => { const ok = (!left || !has(p)) && (!q || norm(text(p) + ' ' + p.text + ' ' + (p.en || '') + ' ' + p.when + ' ' + g.name).includes(q)); rows[k].hidden = !ok; m += ok; });
    ds[i].hidden = !!on && !m; if (on) ds[i].open = !!m; else if (opened) ds[i].open = opened.has(g.id); n += m;
  });
  if (!on) opened = null;
  $('none').hidden = !on || n > 0; $('none').textContent = left && !q ? T('Всё записано.') : T('Ничего не нашлось.');
  $('toLeft').disabled = all.every(has);
}
$('find').oninput = sift; $('left').onchange = sift;
$('toLeft').onclick = () => { stopRec(); for (let k = 1; k <= all.length; k++) if (!has(all[(cur + k) % all.length])) { go(cur + k); say(T(IDLE)); return $('stage').scrollIntoView({ block: 'start' }); } };
const priv = () => { if (location.hash === '#privacy') $('privacy').open = true; }; addEventListener('hashchange', priv); priv(); $('toPriv').onclick = () => { $('privacy').open = true; };

/* ---------- wiring ---------- */
/* the short training: by itself on the first visit, later by the button */
const STEPS = [
  ['.roles', 'Выбери, что записывать', 'Споттер говорит в гонке сам. Ответы по рации звучат, когда ты спрашиваешь. Начни со споттера.'],
  ['#say', 'Читай крупный текст', 'Это фраза, которая прозвучит в гонке. Можно сказать своими словами: запишется то, что произнесёшь.'],
  ['#rec', 'Нажми и говори', 'Когда замолчишь, запись остановится сама и покажет следующую фразу. На компьютере можно нажимать пробел.'],
  ['#more', 'Одну фразу можно записать много раз', 'Скажи её спокойно, потом криком, потом другим голосом. Сохраняются все дубли, их может быть сколько угодно, и в гонке программа чередует их.'],
  ['.list details', 'Здесь все фразы и дубли', 'Видно, что уже записано. Нажми на фразу, чтобы дописать дубль, послушать или удалить его.'],
  ['.modes', 'Настрой звук', 'Эквалайзер меняет сразу все записи. Простой режим для быстрых правок, продвинутый для тех, кто разбирается в звуке.'],
  ['#save', 'Скачай пак', 'Получится один файл. Добавь его в SlipStream на вкладке «Голос», и программа заговорит твоим голосом. Записывать всё не обязательно.'],
];
let tour = null;
function guide() {
  if (tour) return; stopRec(); stopPlay(); store.set('guide', 1);
  const back = document.activeElement, box = el('div', null, 'tour'), spot = box.appendChild(el('div', null, 'spot')), card = box.appendChild(el('div', null, 'card')), h = el('b'), t = el('p'), n = el('span'), ctl = el('div', null, 'ctl'), prev = el('button', T('Назад')), next = el('button', null, 'ink'), skip = el('button', T('Пропустить'), 'skip');
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); h.id = 'tourH'; t.id = 'tourT'; card.setAttribute('aria-labelledby', 'tourH'); card.setAttribute('aria-describedby', 'tourT');
  const main = document.querySelector('main'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; ctl.append(prev, next, skip); card.append(n, h, t, ctl); main.append(box); let i = -1, run = 0;
  const place = () => {
    const e = document.querySelector(STEPS[i][0]), m = main.getBoundingClientRect(), a = e.getBoundingClientRect(), pad = 8, high = Math.min(a.height, 220), top = a.top - m.top - pad, under = top + high + pad * 2 + 14, w = card.offsetWidth;
    Object.assign(spot.style, { left: a.left - m.left - pad + 'px', top: top + 'px', width: a.width + pad * 2 + 'px', height: high + pad * 2 + 'px' });
    const above = top - 14 - card.offsetHeight, y = a.top + high + card.offsetHeight + 40 > innerHeight && above + m.top > 0 ? above : under;
    card.style.left = Math.max(0, Math.min(m.width - w, a.left - m.left - pad)) + 'px'; card.style.top = Math.max(0, Math.min(m.height - card.offsetHeight, y)) + 'px'; run = requestAnimationFrame(place);
  };
  const show = k => {
    cancelAnimationFrame(run); i = k; const [q, head, body] = STEPS[i], e = document.querySelector(q); h.textContent = T(head); t.textContent = T(body); n.textContent = T('{0} из {1}', i + 1, STEPS.length);
    prev.disabled = !i; next.textContent = i < STEPS.length - 1 ? T('Дальше') : T('Начать запись'); skip.hidden = i === STEPS.length - 1;
    const a = e.getBoundingClientRect(), mid = a.top + Math.min(a.height, 220) / 2; scrollBy({ top: mid - innerHeight * .4, behavior: calm ? 'auto' : 'smooth' }); place(); next.focus({ preventScroll: true });
    if (!calm && h.animate) for (const x of [h, t]) x.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  };
  const keys = e => {
    if (e.key === 'Escape') end(); else if (e.key === 'ArrowRight') next.click(); else if (e.key === 'ArrowLeft') prev.click();
    else if (e.key === 'Tab') { const l = [prev, next, skip].filter(b => !b.disabled && !b.hidden); e.preventDefault(); l[(l.indexOf(document.activeElement) + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus({ preventScroll: true }); }
    else if ((e.key === 'Enter' || e.key === ' ') && card.contains(document.activeElement)) { e.stopPropagation(); return; } else if (e.key.length > 1 || e.ctrlKey || e.metaKey) return; else e.preventDefault();
    e.stopPropagation();
  };
  const end = () => { if (!tour) return; tour = null; removeEventListener('keydown', keys, true); cancelAnimationFrame(run); box.classList.add('gone'); setTimeout(() => box.remove(), calm ? 0 : 260); $('stage').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); (back && back !== document.body ? back : $('rec')).focus({ preventScroll: true }); };
  tour = end; addEventListener('keydown', keys, true); prev.onclick = () => i && show(i - 1); next.onclick = () => i < STEPS.length - 1 ? show(i + 1) : end(); skip.onclick = end; show(0);
}
$('guide').onclick = guide;
let mine = store.get('mine', []);       // the person's own phrases: {id, as: the moment they belong to, text}
const IDLE = ('Нажми «Записать» и говори. Когда замолчишь, запись остановится сама.');
function setRole(r) {
  stopRec(); stopPlay(); role = r; store.set('role', r); $('rSpot').setAttribute('aria-pressed', r === 'spotter'); $('rEng').setAttribute('aria-pressed', r === 'engineer');
  $('about').textContent = r === 'spotter' ? T('Говорит в гонке сам, как споттер iRacing. Записывай сколько хочешь: чего нет в паке, то просто не прозвучит. Фразы с пометкой «пока не звучит» программа ещё не говорит.') : T('Дополнительно, можно пропустить. В гонке зажимаешь кнопку, спрашиваешь голосом, например «сколько до машины сзади?», и слышишь ответ. Здесь записываются только ответы.');
  $('park').append($('ownForm')); $('list').replaceChildren(); build(); stopPlay(); say(T(IDLE));
}
function build() {
  const core = $('core').checked, src = every.filter(g => g.id !== 'own'), by = Object.fromEntries(src.flatMap(g => g.phrases).map(p => [p.id, p]));
  every = [...src, { id: 'own', name: T('Свои фразы'), tone: T('Любые слова к любому моменту гонки'), role: 'both', phrases: mine.filter(m => by[m.as]).map(m => ({ ...m, when: T('Своя фраза. Момент: {0}', by[m.as].when) })) }];
  groups = every.filter(g => g.role === role || g.role === 'both').map(g => ({ ...g, phrases: g.phrases.filter(p => !core || p.core || p.as) })).filter(g => g.phrases.length || g.id === 'own');
  all = groups.flatMap(g => g.phrases); cur = Math.max(0, all.findIndex(p => p.id === store.get('cur-' + role, '')));
  $('ownAt').replaceChildren(...src.filter(g => !['answer', 'data', 'num', 'word'].includes(g.id)).map(g => { const o = el('optgroup'); o.label = g.name; o.append(...g.phrases.map(p => new Option(p.when, p.id))); return o; }));
  drawList();
}
$('rSpot').onclick = () => setRole('spotter'); $('rEng').onclick = () => setRole('engineer');
$('rec').onclick = toggle; $('demo').onclick = demo; $('save').onclick = save;
$('play').onclick = () => { stopRec(); const p = all[cur]; if (has(p)) playSeq([takes[key(p)].at(-1)]); };
$('prev').onclick = () => { stopRec(); go(cur - 1); }; $('next').onclick = () => { stopRec(); go(cur + 1); };
$('own').onclick = () => { stopRec(); $('edit').hidden = !$('edit').hidden; $('editText').value = text(all[cur]); if (!$('edit').hidden) { $('editText').focus(); say(T('Напиши, что скажешь. Прозвучит это в тот же момент гонки.')); } };
$('ownForm').onsubmit = e => {
  e.preventDefault(); const t = $('ownText').value.trim(); if (!t) return; stopRec();
  const m = { id: 'own_' + Date.now().toString(36), as: $('ownAt').value, text: t }; mine.push(m); store.set('mine', mine); $('ownText').value = ''; store.set('cur-' + role, m.id); build(); $('stage').scrollIntoView({ block: 'start' }); say(T(IDLE));
};
$('core').onchange = () => { stopRec(); store.set('main', $('core').checked); build(); };
$('redo').onclick = redo; $('more').onclick = more;
$('micSel').onchange = () => { store.set('mic', $('micSel').value); store.set('micName', $('micSel').selectedOptions[0].text); stopRec(); say(T(IDLE)); };
$('outSel').onchange = async () => { const id = $('outSel').value; try { await setSink(id); sink = id; store.set('sink', id); store.set('sinkName', $('outSel').selectedOptions[0].text); say(T('Звук теперь идёт сюда: {0}', $('outSel').selectedOptions[0].text)); } catch (e) { $('outSel').value = sink; say(T('Браузер не дал переключить динамик. Выбери его в настройках системы.'), true); } };
$('devBtn').onclick = async () => { stopRec(); try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); await micList(); say(T('Выбери микрофон и динамик.')); } catch (e) { say(micErr(e), true); } };
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', micList);
$('fileBtn').onclick = () => $('file').click(); $('file').onchange = () => { const f = $('file').files[0]; $('file').value = ''; if (f) loadSound(f); };
$('openBtn').onclick = () => $('packFile').click(); $('packFile').onchange = () => { const f = $('packFile').files[0]; $('packFile').value = ''; if (f) openPack(f); };
const setOwn = v => { const p = all[cur], k = key(p); if (v && v !== p.text) own[k] = v; else delete own[k]; store.set('own', own); refresh(p); say(has(p) ? T('Текст изменён. Старая запись осталась: удали её в списке, если не нужна.') : T(IDLE)); };
$('edit').onsubmit = e => { e.preventDefault(); setOwn($('editText').value.trim()); }; $('editReset').onclick = () => setOwn('');
$('denoise').onchange = () => { store.set('denoise', $('denoise').checked); stopRec(); };
$('auto').onchange = () => store.set('auto', $('auto').checked); $('radio').onchange = () => { store.set('radio', $('radio').checked); }; $('name').oninput = () => store.set('name', $('name').value);
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !all.length || /^(INPUT|SUMMARY|SELECT|g)$/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  const onBtn = e.target.tagName === 'BUTTON' && e.target !== $('rec');
  if (e.code === 'Space' && !onBtn && e.target.type !== 'checkbox') { e.preventDefault(); toggle(); }
  else if (e.code === 'Enter' && e.target === document.body) $('play').click();
  else if (e.code === 'Backspace' && !$('redo').disabled) redo();
  else if (e.code === 'ArrowRight') $('next').click(); else if (e.code === 'ArrowLeft') $('prev').click();
});
addEventListener('keyup', e => { if (e.code === 'Space' && e.target === $('rec')) e.preventDefault(); });
addEventListener('pagehide', stopRec);

(async () => {
  $('core').checked = store.get('main', false); $('auto').checked = store.get('auto', true); $('radio').checked = store.get('radio', true); micList(); $('denoise').checked = store.get('denoise', false); drawFx(); $('name').value = store.get('name', '');
  try { const j = await (await fetch('phrases.json' + VER)).json(); await words(j); studio(); drawFx(); every = j.groups; answers = j.answers; } catch (e) { $('say').textContent = T('Фразы не загрузились'); return say(T('Обнови страницу.'), true); }
  db = await openDb(); await loadDb(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  $('rec').disabled = false;
  ads(); setRole(store.get('role') === 'engineer' ? 'engineer' : 'spotter'); room();
  if (!store.get('guide', 0)) setTimeout(guide, 700);
})();
}
