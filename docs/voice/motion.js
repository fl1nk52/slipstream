/* Smooth changes on the voice page. Nothing here does any work of its own: it only watches what voice.js has changed
   and moves it softly (opacity and transform, so the recording is not disturbed). Off with prefers-reduced-motion. */
{
const $ = id => document.getElementById(id), EASE = 'cubic-bezier(.2,.8,.2,1)';
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && Element.prototype.animate) {
  document.documentElement.classList.add('motion');
  const rise = (e, y = 14, ms = 320, delay = 0) => e.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, delay, easing: EASE, fill: 'backwards' });
  const watch = (e, f) => { let was = e.textContent; new MutationObserver(() => { const now = e.textContent; if (now !== was) { f(was, now); was = now; } }).observe(e, { childList: true, characterData: true, subtree: true }); };

  /* the phrase: comes from the side it was taken from */
  let at = 0;
  watch($('say'), () => {
    const n = parseInt($('count').textContent, 10) || 0, d = n < at ? -1 : 1; at = n;
    $('say').animate([{ opacity: 0, transform: `translateX(${36 * d}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE });
    for (const e of [$('when'), $('en'), $('full'), $('alts')]) rise(e, 6, 260, 40);
  });
  watch($('done'), () => $('done').animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 420, easing: EASE }));
  watch($('fxMsg'), () => rise($('fxMsg'), 6, 240));
  watch($('status'), () => rise($('status'), 6, 240));
  /* spotter or engineer: the page below changes as a whole */
  watch($('about'), was => { if (was) for (const e of [$('about'), $('stage'), $('list')]) rise(e, 18, 380); });

  /* lists open and close by height */
  document.addEventListener('click', e => {
    const s = e.target.closest && e.target.closest('summary'), d = s && s.parentElement; if (!d || e.defaultPrevented) return;
    e.preventDefault(); const from = d.offsetHeight, shut = d.open && !d.closing;
    if (d.run) d.run.cancel(); d.closing = shut; if (!shut) d.open = true;
    const edge = d.offsetHeight - d.clientHeight, to = shut ? s.offsetHeight + edge : d.offsetHeight;
    d.style.overflow = 'clip'; const ms = Math.min(480, 220 + Math.abs(to - from) / 6);
    const run = d.run = d.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: ms, easing: EASE });
    run.onfinish = () => { if (shut) d.open = false; d.closing = false; d.run = null; d.style.overflow = ''; };
    run.oncancel = () => { d.style.overflow = ''; };
  });

  /* the parts of the page rise as they are reached, once */
  const io = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); x.target.classList.remove('later'); rise(x.target, 28, 600); } }), { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.fx, .out, .how, .find, .list, .faq').forEach(e => { if (e.getBoundingClientRect().top > innerHeight) e.classList.add('later'); io.observe(e); });
}
}
