(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const FILMS = JSON.parse($('#films').textContent);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, saver = !!(navigator.connection && navigator.connection.saveData);
  const autoplay = !calm && !saver, clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const icon = $('#icons').content;
  const pieces = !!document.createElement('video').canPlayType('application/vnd.apple.mpegurl'), fileOf = i => pieces && FILMS[i].cut || FILMS[i].full;
  const source = v => pieces && !('GestureEvent' in window) && v.dataset.cut || v.dataset.src;
  const vids = $$('video[data-src]');
  const signs = on => document.documentElement.classList.toggle('still', on); signs(!autoplay);
  const play = v => { const p = v.play(); if (p) p.then(() => signs(!autoplay), e => { if (e.name === 'NotAllowedError') signs(true); }); };
  let held = false;
  const sync = v => { if (!v.src) return; (v.seen && !document.hidden && !$('dialog[open]') && !held) ? v.paused && play(v) : v.pause(); };
  const load = v => { if (v.src || !autoplay || held || !v.near || $('dialog[open]')) return; v.src = source(v); v.preload = 'auto'; if (v.at) v.currentTime = v.at; sync(v); };
  const shot = document.createElement('canvas'), hold = (v, to = v) => {
    if (v.readyState < 2 || !v.videoWidth) return; shot.width = v.videoWidth; shot.height = v.videoHeight; try { const p = shot.getContext('2d'); p.drawImage(v, 0, 0); if (p.getImageData(v.videoWidth >> 1, v.videoHeight >> 1, 1, 1).data[3]) to.poster = shot.toDataURL('image/jpeg', .82); } catch (e) { /* the first still stays */ }
  };
  const drop = v => { if (!v.src) return; v.at = v.currentTime; v.pause(); hold(v); v.removeAttribute('src'); v.load(); };
  const box = $('#box');
  const near = new IntersectionObserver(es => es.forEach(e => { e.target.near = e.isIntersecting; e.isIntersecting ? load(e.target) : drop(e.target); }), { rootMargin: '90% 0px' });
  const seen = new IntersectionObserver(es => es.forEach(e => { e.target.seen = e.isIntersecting; sync(e.target); }), { threshold: .2 });
  const firstPicture = v => { if (!v.poster && v.dataset.poster) v.poster = v.dataset.poster; };
  const soon = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { soon.unobserve(e.target); firstPicture(e.target); } }), { rootMargin: '220% 0px' });
  vids.forEach(v => { v.muted = true; v.addEventListener('error', () => { if (v.getAttribute('src')?.endsWith('m3u8')) { v.at = v.currentTime || v.at; delete v.dataset.cut; v.removeAttribute('src'); load(v); } });
    if (v.dataset.at) v.at = +v.dataset.at; if (v.dataset.poster) soon.observe(v); near.observe(v); seen.observe(v); });
  const WAKE = 3, sent = new Set(); let line = [], busy = 0;
  const wake = () => { while (busy < WAKE && line.length) { const u = line.shift(); sent.add(u); busy++; fetch(u, { headers: { Range: 'bytes=0-1' }, cache: 'no-store', priority: 'low' }).then(r => r.status === 206 ? r.arrayBuffer() : r.body.cancel()).catch(() => {}).finally(() => { busy--; wake(); }); } };
  const ask = us => { line = [...new Set([...us, ...line])].filter(u => u && !sent.has(u)); wake(); };
  const head = (f, at) => f.endsWith('m3u8') ? [f, ...['start', '000', ...(at ? ['001', at] : [])].map(n => f.replace(/[^/]+$/, n + '.mp4'))] : [f], first = i => head(fileOf(i)), begin = v => v.src ? [] : head(source(v), v.dataset.from);
  const files = a => { if (a.matches('video')) return begin(a); const own = !a.matches('.tile') && $('video', a), { id, watch, lang } = a.dataset; return [...(own ? begin(own) : []), ...(id ? first(id) : lang === 'en' ? first(watch) : [a.getAttribute('href')])]; };
  const coming = new IntersectionObserver(es => {
    const come = es.filter(e => e.isIntersecting).map(e => e.target), tiles = come.filter(a => a.matches('.tile')), rest = come.filter(a => !a.matches('.tile'));
    come.forEach(a => { coming.unobserve(a); const row = a.closest('.strip'); if (row) $$('img', row).forEach(i => { i.loading = 'eager'; }); });
    line.push(...tiles.flatMap(files)); ask(rest.flatMap(files));
  }, { rootMargin: '220% 0px' });
  $$('.film,.tongue,.watch[data-lang],video.loop').forEach(a => coming.observe(a));
  if (history.state?.film) history.replaceState(null, '');
  document.addEventListener('visibilitychange', () => vids.forEach(sync));
  setInterval(() => { for (const v of vids) if (v.seen && v.duration) v.parentNode.style.setProperty('--p', (v.currentTime / v.duration).toFixed(4)); }, 250);
  const order = [...new Set($$('.film[data-id]:not(.tile),[data-watch]').map(a => a.dataset.id || a.dataset.watch))], still = i => FILMS[i].pic, side = $('.box-side'), next = $('.box-next');
  let pl, v, from, byKey = false, onFilm = false, leaving = 0, id, lang = 'en', keep = false, born = 0, hush = false, width = 0;
  const early = () => performance.now() - born < 500;
  const SPOKEN = JSON.parse($('#langs').textContent), tongues = i => SPOKEN[i] || [];
  const slim = matchMedia('(max-width:899px),(max-height:500px)');
  function shape() { const wide = pl.style.getPropertyValue('--rn') > 1; box.classList.toggle('wide', wide); box.classList.toggle('one', wide || slim.matches); }
  slim.addEventListener('change', () => { if (box.open) shape(); });
  function build(i, first = 'en') {
    const f = FILMS[i]; id = i; keep = false; if (pl?.isConnected) free(); pl?.remove(); lang = first;
    pl = document.importNode($('#pl').content, true).firstElementChild; v = $('video', pl);
    if (f.r) { const [a, b] = f.r.split('/').map(Number); pl.style.setProperty('--r', f.r); pl.style.setProperty('--rn', a / b); } shape();
    v.poster = still(i); v.src = first === 'en' ? fileOf(i) : tongues(i).find(l => l[0] === first)[2]; pl.classList.toggle('quiet', !!f.quiet); v.setAttribute('aria-label', f.t); $('.len', pl).textContent = f.len; $('.box-film').append(pl);
    $('.bt', side).textContent = f.t; $('.bs', side).textContent = f.s;
    const K = $('.bk', side); K.replaceChildren(); if (f.keep) [['strong', f.keep], ['span', f.what], ...f.more.map(x => ['span', x])].forEach(([n, x]) => { const e = document.createElement(n); e.textContent = x; K.append(e, ' '); });
    const L = $('.langs', side); L.replaceChildren(); L.hidden = !tongues(i).length;
    tongues(i).forEach(([c, n, u, tag]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'lang'; b.textContent = n; b.lang = tag; b.setAttribute('aria-pressed', c === first); b.onclick = () => speak(b, c, u); L.append(b); });
    const n = order[(order.indexOf(i) + 1) % order.length]; next.dataset.id = n; $('img', next).src = still(n); $('img', next).style.aspectRatio = FILMS[n].r || '9/16'; $('span', next).textContent = `Next: ${FILMS[n].t}`;
    wire(); light(); document.dispatchEvent(new CustomEvent('film', { detail: { pl, vtt: f.vtt } }));
  }
  const room = $('.room'), rc = room.getContext('2d'); room.width = 18; room.height = 32;
  function light() { room.style.setProperty('--r', FILMS[id].r || '9/16'); }
  if (autoplay) setInterval(() => { if (box.open && v && v.readyState > 1 && !box.matches('.one')) { rc.globalAlpha = .3; rc.drawImage(v, 0, 0, 18, 32); } }, 120);
  const AT = {};
  function same(x, one, other) { if (one === other) return x; const A = AT[id][one], B = AT[id][other]; let i = A.findIndex(a => a > x); if (i < 1) i = A.length - 1; return B[i - 1] + (x - A[i - 1]) / (A[i] - A[i - 1]) * (B[i] - B[i - 1]); }
  function speak(b, c, u) {
    if (c === lang) return; const my = v, on = !my.paused || !!my.error; my.want = same(my.want ?? my.currentTime, lang, c); lang = c; hold(my); if (c === 'en') u = fileOf(id);
    $$('.lang', side).forEach(x => x.setAttribute('aria-pressed', x === b)); my.src = u; if (on) play(my);
  }
  function wire() {
    const seek = $('.seek', pl), bp = $('.b-play', pl), bs = $('.b-snd', pl), hit = $('.hit', pl), my = v, me = pl;
    const show = () => { const on = !my.paused; me.classList.toggle('on', on); [bp, hit].forEach(x => x.setAttribute('aria-label', on ? 'Pause' : 'Play')); const s = !my.muted && my.volume > 0; me.classList.toggle('snd', s); bs.setAttribute('aria-label', s ? 'Turn sound off' : 'Turn sound on'); };
    const tick = () => { if (!my.duration) return; if (!keep) seek.value = my.currentTime / my.duration * 1000; const t = keep ? seek.value / 1000 * my.duration : my.currentTime; seek.style.setProperty('--v', t / my.duration * 100 + '%'); seek.setAttribute('aria-valuetext', `${clock(t)} of ${clock(my.duration)}`); $('.now', me).textContent = clock(t); };
    const wait = on => () => me.classList.toggle('wait', on);
    ['waiting', 'loadstart'].forEach(e => my.addEventListener(e, wait(true))); ['playing', 'canplay', 'error', 'emptied'].forEach(e => my.addEventListener(e, wait(false)));
    my.addEventListener('loadedmetadata', () => { $('.oops', me).textContent = ''; if (my.jumpTo != null) { my.want = my.jumpTo * my.duration; my.jumpTo = null; } if (my.want != null) { my.currentTime = Math.min(my.want, my.duration - 1); my.want = null; } $('.len', me).textContent = lang === 'en' ? FILMS[id].len : clock(my.duration); });
    my.addEventListener('error', () => { if (my.getAttribute('src')?.endsWith('m3u8')) { my.want ??= my.currentTime; my.src = FILMS[id].full; if (!my.rest) play(my); return; }
      if (my.getAttribute('src')) { my.want ??= my.currentTime; my.pause(); $('.oops', me).textContent = "This video didn't load. Press play to try again."; } });
    ['play', 'pause', 'volumechange'].forEach(e => my.addEventListener(e, show)); my.addEventListener('pause', () => { my.rest = true; }); my.addEventListener('play', () => { my.rest = false; }); my.addEventListener('timeupdate', tick); my.addEventListener('ended', show);
    bp.onclick = () => { if (my.error) my.load(); my.paused ? play(my) : my.pause(); }; hit.onclick = () => { if (!early()) bp.click(); }; bs.onclick = () => { hush = my.muted = !my.muted; };
    let finger = false;
    const go = () => { if (my.duration) { my.currentTime = seek.value / 1000 * my.duration; tick(); } else { my.jumpTo = seek.value / 1000; seek.style.setProperty('--v', seek.value / 10 + '%'); } };
    seek.oninput = () => { keep = true; finger ? tick() : go(); }; seek.onchange = seek.onkeyup = seek.onblur = () => { keep = false; };
    seek.onpointerdown = e => { finger = e.pointerType === 'touch'; }; seek.onpointercancel = () => { finger = keep = false; tick(); };
    seek.onpointerup = e => { if (finger) { const r = seek.getBoundingClientRect(); seek.value = Math.max(0, Math.min(1, (e.clientX - r.left - 7) / (r.width - 14))) * 1000; go(); } finger = keep = false; };
    $('.b-full', pl).onclick = () => { bp.focus({ preventScroll: true }); (document.fullscreenElement ? document.exitFullscreen() : my.requestFullscreen ? my.requestFullscreen() : Promise.resolve(my.webkitEnterFullscreen?.())).catch(() => {}); };
    show();
  }
  const free = () => { v.pause(); v.removeAttribute('src'); v.load(); };
  function start() { const my = v; my.muted = hush; const p = my.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError' && my === v) { my.muted = true; play(my); } }); }
  function fly(el, a, back) {
    if (calm || !a) return Promise.resolve(); const b = el.getBoundingClientRect(); if (!b.width || !a.width) return Promise.resolve();
    const small = { transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` }, big = { transform: 'none' };
    el.style.transformOrigin = '0 0'; return el.animate(back ? [big, small] : [small, big], { duration: back ? 260 : 440, easing: 'cubic-bezier(.2,.75,.2,1)' }).finished.catch(() => {});
  }
  const step = () => { history.scrollRestoration = 'manual'; history.pushState({ film: id }, ''); history.scrollRestoration = 'auto'; };
  const shows = r => r && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const mostly = r => (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height > .6;
  function open(i, tile, tongue) {
    width = innerWidth; onFilm = !!tile; from = tile || $(`.film[data-id="${i}"]:not(.tile)`); document.documentElement.style.overflow = 'hidden'; const own = from && $('video', from); if (own) { own.pause(); hold(own); } build(i, tongue); if (own && own.poster) v.poster = own.poster;
    born = performance.now(); if (!box.open) { box.showModal(); if (!history.state?.film) step(); }
    if (tongues(i).length) setTimeout(() => ask(tongues(i).slice(1).map(l => l[2])), 1500);
    start(); fly($('.scr', pl), from && from.getBoundingClientRect()); $('.b-play', pl).focus({ preventScroll: true });
    requestAnimationFrame(() => setTimeout(letGo));
  }
  function letGo() { const x = box.open && vids.find(x => x.src); if (x) { drop(x); setTimeout(letGo, 16); } }
  async function shut() {
    if (!box.open || box.classList.contains('off')) return; v.pause(); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    const home = from && from.dataset.id === id ? from : $(`.film[data-id="${id}"]:not(.tile)`), back = home && $('video', home); let r = home && home.getBoundingClientRect();
    if (onFilm && home && (!shows(r) || (home !== from || width !== innerWidth) && !mostly(r))) { (home.closest('.wall,.strip') || home).scrollIntoView({ block: 'center', behavior: 'instant' }); r = home.getBoundingClientRect(); }
    const inView = shows(r); box.classList.add('off');
    if (back) { back.at = same(v.want ?? v.currentTime, lang, 'en'); hold(v, back); }
    await (inView ? fly($('.scr', pl), r, true) : calm ? 0 : pl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.catch(() => {}));
    const spot = home && home.closest('[aria-hidden=true]') ? $(`.film[data-id="${id}"]`) : home, backTo = [spot, from].filter(Boolean);
    if (!byKey) backTo.forEach(e => e.classList.add('quietly'));
    box.close(); box.classList.remove('off'); pl.remove(); free(); document.documentElement.style.overflow = ''; vids.forEach(x => { load(x); sync(x); });
    if (spot) spot.focus({ preventScroll: inView || spot !== home });
    backTo.forEach(e => { if (e === document.activeElement) e.addEventListener('blur', () => e.classList.remove('quietly'), { once: true }); else e.classList.remove('quietly'); }); if (history.state?.film) { leaving = performance.now(); history.back(); }
  }
  document.addEventListener('click', e => { const a = e.target.closest('.film[data-id]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); byKey = e.detail === 0; open(a.dataset.id, a); });
  document.addEventListener('click', e => { const a = e.target.closest('[data-watch]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); byKey = e.detail === 0; open(a.dataset.watch, null, a.dataset.lang); });
  let gone;
  const leave = e => { if (e.detail) gone = { x: e.clientX, y: e.clientY, t: performance.now() }; shut(); };
  document.addEventListener('click', e => { if (gone && e.detail && performance.now() - gone.t < 600 && Math.hypot(e.clientX - gone.x, e.clientY - gone.y) < 12) { e.preventDefault(); e.stopPropagation(); } }, true);
  $('.x', box).onclick = leave; box.addEventListener('cancel', e => { e.preventDefault(); shut(); }); next.onclick = () => { if (early()) return; build(next.dataset.id); born = performance.now(); start(); $('.b-play', pl).focus({ preventScroll: true }); $('.box-in').scrollTop = 0; };
  box.addEventListener('click', e => { if (e.target.matches('.box-in,.box-film') && !early()) leave(e); });
  addEventListener('popstate', e => {
    const own = leaving && performance.now() - leaving < 2000, i = e.state?.film; leaving = 0; setTimeout(() => { history.scrollRestoration = 'auto'; }, 120);
    if (own) { if (box.open) step(); return; }
    if (FILMS[i] && !box.open) { byKey = false; open(i); } else shut();
  });
  box.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
    if (k === ' ' && !e.target.matches('button') || k === 'k') { e.preventDefault(); $('.b-play', pl).click(); } else if (k === 'm') $('.b-snd', pl).click(); else if (k === 'f') $('.b-full', pl).click(); else if (k === 'n') next.click();
    else if (k === 'arrowright' || k === 'arrowleft') { e.preventDefault(); if (v.duration) v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + (k === 'arrowright' ? 5 : -5))); }
  });
  $$('.film[data-id],.film[data-watch]').forEach(a => { const g = document.createElement('span'); g.className = 'go'; g.setAttribute('aria-hidden', 'true'); g.append(document.importNode($('.i-play', icon), true)); const m = document.createElement('span'); m.className = 'mute'; m.setAttribute('aria-hidden', 'true'); m.append(document.importNode($('.i-off', icon), true)); a.append(...(a.matches('.m,.tile') || FILMS[a.dataset.id || a.dataset.watch].quiet ? [g] : [m, g])); });
  const pauseAll = on => { held = on; document.documentElement.classList.toggle('held', on); vids.forEach(v => { load(v); sync(v); }); };
  window.PAGE = { vids, box, calm, autoplay, open, pause: pauseAll, closed: e => { if (e.detail) gone = { x: e.clientX, y: e.clientY, t: performance.now() }; } };
})();
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { vids, calm, autoplay, box, pause, closed } = window.PAGE, root = document.documentElement, look = $('#look');
  const held = () => root.classList.contains('held');
  let asked = false;
  const halt = $('.halt');
  const quiet = () => held() || root.classList.contains('still');
  if (autoplay) halt.hidden = false; else root.classList.add('held');
  new MutationObserver(() => { $('span', halt).textContent = quiet() ? 'Play the videos' : 'Pause the videos'; }).observe(root, { attributes: true, attributeFilter: ['class'] });
  halt.addEventListener('click', () => { asked = false; pause(!quiet()); });
  const READING_LINE = .45, links = $$('.list a'), spots = links.map(a => $(a.hash)), mark = $('.mark'), now = $('.now');
  let here = -1, due = 0;
  const point = () => { mark.style.transform = `translateY(${links[here].getBoundingClientRect().top - mark.parentNode.getBoundingClientRect().top}px)`; };
  function where() {
    const line = innerHeight * READING_LINE, end = scrollY + innerHeight >= root.scrollHeight - 4;
    const k = end ? spots.length - 1 : Math.max(0, spots.findLastIndex(s => s.getBoundingClientRect().top <= line));
    if (k === here) return;
    here = k; now.textContent = links[k].textContent;
    links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    root.classList.toggle('first', k === 0);
    point();
  }
  addEventListener('scroll', () => { due ||= requestAnimationFrame(() => { due = 0; where(); }); }, { passive: true });
  addEventListener('resize', () => { here = -1; where(); });
  where();
  if (document.fonts) document.fonts.ready.then(point);
  const list = $('#chapters'), body = $('main');
  if ('popover' in list) {
    const close = () => { body.inert = false; if (list.matches(':popover-open')) list.hidePopover(); };
    list.addEventListener('toggle', e => { body.inert = e.newState === 'open'; });
    list.addEventListener('click', e => { if (e.target.closest('a')) close(); });
    matchMedia('(max-width:1099px)').addEventListener('change', close);
    const LIFTED = 350;
    document.addEventListener('pointerup', e => { if (list.matches(':popover-open') && !e.target.closest('#chapters,.bar')) setTimeout(close, LIFTED); });
  } else $('.bar .me').addEventListener('click', () => { location.hash = '#top'; });
  const SMALL = [8, 14], SMOOTH = [64, 112], MIX = .16, EVERY = 110, LIGHT = .6, LIMIT = .27, MEASURE = 5;
  const canvas = ([w, h]) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const lamps = $$('.lamp').map(out => { [out.width, out.height] = SMOOTH; const mix = canvas(SMALL), o = out.getContext('2d'); o.imageSmoothingQuality = 'high'; return { out, film: $('video', out.parentNode), mix, m: mix.getContext('2d'), o }; });
  const meter = canvas(SMALL).getContext('2d', { willReadFrequently: true });
  function dim(l) {
    meter.drawImage(l.mix, 0, 0);
    const px = meter.getImageData(0, 0, ...SMALL).data, tones = Array.from({ length: px.length / 4 }, (_, i) => (.299 * px[4 * i] + .587 * px[4 * i + 1] + .114 * px[4 * i + 2]) / 255).sort((a, b) => a - b);
    l.out.style.opacity = Math.min(LIGHT, LIMIT / Math.max(.01, tones[Math.floor(tones.length * .85)])).toFixed(3);
  }
  const shine = (l, picture, share) => { l.m.globalAlpha = share; l.m.drawImage(picture, 0, 0, ...SMALL); l.o.clearRect(0, 0, ...SMOOTH); l.o.drawImage(l.mix, 0, 0, ...SMOOTH); };
  lamps.forEach(l => { const first = new Image(); first.onload = () => { shine(l, first, 1); dim(l); }; first.src = l.film.poster || l.film.dataset.poster; });
  let beat = 0;
  if (autoplay) setInterval(() => { if (document.hidden || box.open || look.open) return; beat++; lamps.forEach(l => { if (!l.film.seen || l.film.readyState < 2) return; shine(l, l.film, MIX); if (beat % MEASURE === 0) dim(l); }); }, EVERY);
  const early = (part, then = () => {}) => new IntersectionObserver((es, o) => { if (!es.some(e => e.isIntersecting)) return; o.disconnect(); $$('img', part).forEach(i => { i.loading = 'eager'; }); then(); }, { rootMargin: '220% 0px' }).observe(part);
  const stage = $('.stage'), steps = $$('.steps li'), walk = $('[data-walk]'), LAST = steps.length, BACK = LAST + 1;
  const STAY = [0, 2900, 3300, 3300, 3300], WIPED = 1000, FADE = 260, PATIENCE = 8000, ENOUGH = .45;
  let step = 0, spent = 0, last = 0, seen = false, running = false, stays = false, ready = false, waited = 0, refused = false;
  const show = (n, cut) => {
    stage.classList.toggle('cut', cut); stage.dataset.step = n; if (cut) { stage.getBoundingClientRect(); requestAnimationFrame(() => stage.classList.remove('cut')); }
    step = n; spent = waited = 0; const k = n === BACK ? LAST : n;
    steps.forEach((li, i) => { li.classList.toggle('past', i + 1 < k); li.classList.toggle('on', i + 1 === k); li.style.setProperty('--k', 0); i + 1 === k ? li.firstElementChild.setAttribute('aria-current', 'step') : li.firstElementChild.removeAttribute('aria-current'); });
    if (n < LAST && walk.src) { walk.pause(); if (walk.currentTime) walk.currentTime = 0; }
  };
  const moves = () => seen && !document.hidden && !box.open && !look.open && (asked || !held());
  const film = () => { if (moves() && step === LAST && walk.paused && !walk.ended && !refused) walk.play().catch(e => { refused = e.name === 'NotAllowedError'; }); else if (!moves() && !walk.paused) walk.pause(); };
  const fetchWalk = () => { if (!walk.src) { walk.src = walk.dataset.walk; walk.preload = 'auto'; } };
  const run = () => { if (running) return; running = true; last = performance.now(); requestAnimationFrame(tick); };
  function tick(t) {
    const past = Math.min(100, Math.max(0, t - last)); last = t; film();
    if (!seen) { running = false; return; }
    requestAnimationFrame(tick); if (!moves()) return;
    if (step === BACK) { spent += past; if (spent > WIPED) show(1, true); }
    else if (step === LAST) {
      steps[LAST - 1].style.setProperty('--k', walk.duration ? Math.min(1, walk.currentTime / walk.duration) : 0);
      if (walk.readyState < 2 || refused) waited += past;
      if (stays) { if (walk.ended) walk.currentTime = 0; } else if (walk.ended || waited > PATIENCE) show(BACK, false);
    } else if (stays) steps[step - 1].style.setProperty('--k', 1);
    else { spent += past; steps[step - 1].style.setProperty('--k', Math.min(1, spent / STAY[step])); if (spent >= STAY[step]) show(step + 1, false); }
  }
  steps.forEach((li, i) => li.firstElementChild.addEventListener('click', () => {
    const n = i + 1, next = n === step + 1; fetchWalk(); stays = true; asked = held(); refused = false; show(n, !next || calm);
    if (!next && !calm) stage.animate([{ opacity: .25 }, { opacity: 1 }], { duration: FADE });
    if (!autoplay) li.style.setProperty('--k', 1);
    if (n === LAST && (seen || !autoplay)) walk.play().catch(() => {});
  }));
  if (autoplay) {
    const pictures = $$('img', stage), there = i => i.decode().catch(() => i.complete || new Promise(done => { i.onload = i.onerror = done; }));
    early(stage, fetchWalk); show(1, true);
    new IntersectionObserver(async es => {
      seen = es.at(-1).intersectionRatio >= ENOUGH; if (!seen) { stays = asked = refused = false; film(); return; }
      if (!ready) { await Promise.all(pictures.map(there)); ready = true; }
      if (seen) run();
    }, { threshold: ENOUGH }).observe(stage);
  } else show(LAST, true);
  const graph = $$('.graph li');
  if (!calm) {
    const TAKES = matchMedia('(max-width:699px)').matches ? [250, 250, 250, 250, 0] : [300, 600, 700, 500, 0]; let next = 0, far = -1, busy = false;
    const tell = k => graph[k].classList.remove('wait');
    const go = () => { if (busy || next > far) return; const k = next++; tell(k); busy = true; setTimeout(() => { busy = false; go(); }, TAKES[k]); };
    const eye = new IntersectionObserver(es => {
      const come = es.filter(e => e.isIntersecting).map(e => graph.indexOf(e.target)); if (!come.length) return;
      come.forEach(k => eye.unobserve(graph[k]));
      if (Math.min(...come) > far + 1) { next = graph.length; graph.forEach((_, k) => tell(k)); return; }
      far = Math.max(far, ...come); go();
    }, { rootMargin: '0px 0px -6% 0px' });
    early($('.graph')); graph.forEach(li => { li.classList.add('wait'); eye.observe(li); });
  }
  $$('.strip').forEach(s => {
    early(s);
    const run = s.firstElementChild, move = run.getAnimations()[0]; if (!move) return;
    const LINE = 16; let loop, x = null, far = 0;
    const fill = () => {
      if (!run.matches('.twice') && run.scrollWidth / 2 < s.clientWidth) { [...run.children].forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.firstElementChild.tabIndex = -1; run.append(c); }); run.classList.add('twice'); }
      loop = parseFloat(getComputedStyle(run).animationDuration) * 1000;
    };
    fill(); addEventListener('resize', fill);
    const shift = d => { move.currentTime = ((move.currentTime - d / (run.scrollWidth / 2) * loop) % loop + loop) % loop; };
    s.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); shift(-e.deltaX * (e.deltaMode ? LINE : 1)); }, { passive: false });
    s.addEventListener('pointerdown', e => { if (e.button === 0) { x = e.clientX; far = 0; } });
    addEventListener('pointermove', e => { if (x === null) return; const d = e.clientX - x; x = e.clientX; far += Math.abs(d); if (far < 6) return; s.classList.add('held'); shift(d); });
    s.addEventListener('focusin', e => { const a = e.target, r = a.getBoundingClientRect(), b = s.getBoundingClientRect(); if (!a.matches(':focus-visible:not(.quietly)') || (r.left >= b.left && r.right <= b.right)) return; move.currentTime = Math.min(loop - 1, Math.max(0, a.parentNode.offsetLeft - 24) / (run.scrollWidth / 2) * loop); });
    const drop = () => { x = null; s.classList.remove('held'); setTimeout(() => { far = 0; }); };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    s.addEventListener('click', e => { if (far > 8) { e.preventDefault(); e.stopPropagation(); } far = 0; }, true);
  });
  if (matchMedia('(pointer:coarse)').matches) {
    const TOP = 40, REST = 160, SETTLE = 400; let middle = null, part = 0, wide = root.clientWidth, timer = 0, lastKept = 0, turned = -SETTLE;
    const keep = () => {
      lastKept = performance.now(); if (box.open) return; const y = innerHeight / 2; middle = scrollY < TOP ? null : document.elementsFromPoint(root.clientWidth / 2, y).find(e => e.closest('main')) || null;
      if (middle) { const r = middle.getBoundingClientRect(); part = (y - r.top) / r.height; }
    };
    addEventListener('scroll', () => { if (performance.now() - turned < SETTLE) return; clearTimeout(timer); timer = setTimeout(keep, REST); if (performance.now() - lastKept > REST) keep(); }, { passive: true });
    addEventListener('resize', () => {
      if (root.clientWidth === wide) return; wide = root.clientWidth; turned = performance.now(); clearTimeout(timer); const r = middle && middle.getBoundingClientRect();
      if (r && r.height) scrollBy({ top: r.top + part * r.height - innerHeight / 2, behavior: 'instant' });
    });
  }
  const looks = $('.looks', look), [which, what] = $('.count', look).children, prev = $('.prev', look), next = $('.next', look);
  const GROW = 340, GO = 160, DOUBLE = 500, SETTLED = 140;
  let group = [], opened = null, across = 0, goal = 0, told = -1, born = 0, going = false, settle = 0;
  const count = () => {
    const n = Math.round(looks.scrollLeft / looks.clientWidth); if (n === told) return n;
    told = n; which.textContent = `${n + 1} of ${group.length}`; what.textContent = $('img', group[n]).alt; prev.setAttribute('aria-disabled', n === 0); next.setAttribute('aria-disabled', n === group.length - 1); return n;
  };
  const turn = (n, behavior = calm ? 'instant' : 'smooth') => { goal = Math.max(0, Math.min(group.length - 1, n)); looks.scrollTo({ left: goal * looks.clientWidth, behavior }); };
  const large = a => {
    const small = $('img', a), li = document.createElement('li'), img = document.createElement('img'); Object.assign(img, { src: a.href, alt: small.alt });
    img.style.cssText = `--w:${a.dataset.w};--h:${a.dataset.h};background-image:url("${small.currentSrc || small.src}")`; img.onerror = () => { img.onerror = null; img.src = small.currentSrc || small.src; }; li.append(img); return li;
  };
  function enlarge(a) {
    const was = a.getBoundingClientRect(); opened = a; across = innerWidth; told = -1; group = $$('.pic', a.parentNode); looks.replaceChildren(...group.map(large));
    vids.forEach(v => v.pause()); root.style.overflow = 'hidden'; look.showModal(); born = performance.now(); turn(group.indexOf(a), 'instant'); count();
    const img = $$('img', looks)[goal], r = img.getBoundingClientRect(); if (calm || !r.width) return;
    img.animate([{ transform: `translate(${was.left - r.left}px,${was.top - r.top}px) scale(${was.width / r.width},${was.height / r.height})` }, { transform: 'none' }], { duration: GROW, easing: 'cubic-bezier(.2,.75,.2,1)' });
  }
  async function putBack(e) {
    if (going) return; going = true; if (e) closed(e);
    if (!calm) await look.animate([{ opacity: 1 }, { opacity: 0 }], { duration: GO }).finished.catch(() => {});
    look.close(); going = false;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('.pic'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); enlarge(a);
    history.scrollRestoration = 'manual'; history.pushState({ look: true }, ''); history.scrollRestoration = 'auto';
  });
  if (history.state?.look) history.replaceState(null, '');
  addEventListener('popstate', e => { const wants = !!e.state?.look; if (look.open && !wants) look.close(); else if (!look.open && wants) { if (group[goal]) enlarge(group[goal]); else history.replaceState(null, ''); } });
  look.addEventListener('close', () => {
    root.style.overflow = ''; pause(held()); if (history.state?.look) history.back();
    const a = group[goal], other = innerWidth !== across; if (a !== opened || other) a.scrollIntoView({ block: other ? 'center' : 'nearest', inline: 'nearest', behavior: 'instant' }); a.focus({ preventScroll: true });
  });
  look.addEventListener('cancel', e => { e.preventDefault(); putBack(); });
  $('.x', look).addEventListener('click', putBack);
  looks.addEventListener('click', e => { if (!e.target.matches('img') && performance.now() - born > DOUBLE) putBack(e); });
  looks.addEventListener('scroll', () => { if (!look.open) return; const n = count(); clearTimeout(settle); settle = setTimeout(() => { goal = n; }, SETTLED); }, { passive: true });
  addEventListener('resize', () => { if (look.open) turn(goal, 'instant'); });
  const go = by => e => { if (!e.detail || performance.now() - born > DOUBLE) turn(goal + by); };
  prev.addEventListener('click', go(-1)); next.addEventListener('click', go(1));
  look.addEventListener('keydown', e => { const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!way || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); turn(goal + way); });
  let reads = false;
  document.addEventListener('film', ({ detail: { pl, vtt } }) => {
    if (!vtt) return;
    const film = $('video', pl), words = document.createElement('track'), key = document.createElement('button');
    Object.assign(words, { kind: 'captions', srclang: 'en', label: 'English', src: vtt });
    Object.assign(key, { type: 'button', className: 'cc', textContent: 'Captions' });
    const tell = () => { reads = words.track.mode === 'showing'; key.setAttribute('aria-pressed', reads); };
    film.append(words); words.track.mode = reads ? 'showing' : 'hidden'; tell();
    key.onclick = () => { words.track.mode = reads ? 'hidden' : 'showing'; tell(); };
    film.textTracks.addEventListener('change', tell);
    $('.b-snd', pl).before(key); pl.classList.add('spoken');
  });
  box.addEventListener('keydown', e => { if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey && !e.altKey) $('.cc', box)?.click(); });
  let left = null;
  const placeOf = a => { const r = a.getBoundingClientRect(); return (r.top + r.height / 2) / innerHeight; };
  document.addEventListener('click', e => { const a = e.target.closest('[data-watch]'); if (a && box.open) left = { a, was: placeOf(a) }; });
  box.addEventListener('close', () => { if (!left) return; const { a, was } = left; left = null; scrollBy({ top: (placeOf(a) - was) * innerHeight, behavior: 'instant' }); a.focus({ preventScroll: true }); });
})();
