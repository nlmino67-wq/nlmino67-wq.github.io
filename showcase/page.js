(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const FILMS = JSON.parse($('#films').textContent), STILLS = '/media-win/f/';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, saver = !!(navigator.connection && navigator.connection.saveData);
  const autoplay = !calm && !saver, clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const icon = $('#icons').content;
  const pieces = !!document.createElement('video').canPlayType('application/vnd.apple.mpegurl'), fileOf = i => pieces && FILMS[i].cut || FILMS[i].full;
  const source = v => pieces && !('GestureEvent' in window) && v.dataset.cut || v.dataset.src;
  const vids = $$('video[data-src]');
  const signs = on => document.documentElement.classList.toggle('still', on); signs(!autoplay);
  const play = v => { const p = v.play(); if (p) p.then(() => signs(!autoplay), e => { if (e.name === 'NotAllowedError') signs(true); }); };
  let held = false;
  const sync = v => { if (!v.src) return; (v.seen && !document.hidden && !box.open && !held) ? v.paused && play(v) : v.pause(); };
  const load = v => { if (v.src || !autoplay || !v.near || box.open) return; v.src = source(v); v.preload = 'auto'; if (v.at) v.currentTime = v.at; sync(v); };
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
  const order = [...new Set($$('.film[data-id]:not(.tile)').map(a => a.dataset.id))], still = i => FILMS[i].p ? '/p/' + i + '.jpg' : STILLS + i + '.jpg', side = $('.box-side'), next = $('.box-next');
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
    wire(); light();
  }
  const room = $('.room'), rc = room.getContext('2d'); room.width = 18; room.height = 32;
  function light() { room.style.setProperty('--r', FILMS[id].r || '9/16'); }
  if (autoplay) setInterval(() => { if (box.open && v && v.readyState > 1 && !box.matches('.one')) { rc.globalAlpha = .3; rc.drawImage(v, 0, 0, 18, 32); } }, 120);
  const AT = { church: {
      en: [0, 10, 35, 60, 85, 110, 135, 160, 185, 210, 235, 260, 285, 310, 335, 360, 385, 410],
      de: [0, 12, 36, 62, 86, 114, 142, 168, 192, 218, 244, 270, 295, 320, 346, 377, 402, 428],
      fr: [0, 10, 35, 60, 85, 113, 141, 166, 192, 216, 242, 268, 293, 318, 346, 372, 398, 423],
      it: [0, 10, 35, 60, 85, 114, 142, 167, 192, 218, 246, 272, 297, 322, 348, 374, 400, 424],
      es: [0, 10, 35, 60, 85, 112, 140, 165, 190, 216, 242, 268, 293, 318, 345, 371, 396, 422],
      nl: [0, 10, 35, 60, 85, 114, 142, 167, 192, 217, 242, 269, 294, 319, 346, 370, 396, 420],
      pl: [0, 10, 35, 60, 85, 114, 142, 166, 192, 218, 244, 269, 294, 319, 346, 372, 398, 423],
      da: [0, 10, 35, 60, 85, 114, 142, 167, 192, 217, 242, 270, 296, 320, 346, 372, 397, 422],
      gr: [0, 10, 35, 60, 85, 113, 140, 166, 191, 216, 244, 270, 295, 320, 346, 371, 396, 421]
    }, chat: {
      en: [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340],
      de: [0, 18, 34, 53, 67, 87, 107, 122, 138, 155, 175, 193, 210, 228, 242, 262, 283, 300],
      fr: [0, 19, 36, 53, 70, 88, 112, 129, 146, 161, 180, 197, 214, 232, 249, 264, 286, 300],
      it: [0, 16, 36, 53, 73, 94, 118, 135, 154, 170, 189, 208, 226, 246, 264, 279, 296, 309],
      es: [0, 18, 41, 60, 79, 101, 121, 140, 159, 176, 196, 216, 233, 250, 268, 284, 300, 314],
      nl: [0, 18, 36, 53, 70, 90, 114, 130, 146, 162, 181, 198, 212, 228, 244, 261, 278, 295],
      pl: [0, 16, 34, 54, 73, 96, 119, 136, 152, 166, 186, 202, 221, 238, 254, 270, 285, 300],
      da: [0, 19, 37, 54, 72, 93, 114, 132, 149, 167, 189, 207, 225, 242, 259, 273, 289, 307],
      gr: [0, 21, 38, 57, 77, 98, 118, 132, 150, 169, 190, 213, 251, 269, 288, 306, 323, 338]
    } };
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
  const pauseAll = on => { held = on; document.documentElement.classList.toggle('held', on); vids.forEach(sync); };
  window.PAGE = { vids, box, calm, autoplay, open, pause: pauseAll };
})();
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { calm, autoplay, box, pause } = window.PAGE;
  const wall = $('.wall'), halt = $('.halt'), school = $('.school'), ROOM = 90;
  $$('.set[aria-hidden] a').forEach(a => { a.tabIndex = -1; });
  $$('.col', wall).forEach(col => {
    const drift = col.getAnimations()[0]; if (!drift) return;
    const { duration: loop, direction } = drift.effect.getTiming();
    col.addEventListener('focusin', e => {
      if (!e.target.matches(':focus-visible:not(.quietly)')) return;
      const up = Math.max(0, e.target.offsetTop - ROOM) / (col.offsetHeight / 2);
      drift.currentTime = Math.min(loop - 1, (direction === 'reverse' ? 1 - up : up) * loop);
      wall.scrollTop = 0; requestAnimationFrame(() => { wall.scrollTop = 0; });
    });
  });
  const cols = $$('.col', wall), fit = () => cols.forEach(c => { c.inert = c.offsetTop > cols[0].offsetTop; });
  fit(); addEventListener('resize', fit);
  if (!calm) halt.hidden = false;
  halt.addEventListener('click', () => {
    const stop = !document.documentElement.classList.contains('held');
    pause(stop); $('span', halt).textContent = stop ? 'Play the videos' : 'Pause the videos';
    if (school) { school.classList.toggle('live', !stop); school.classList.remove('run4'); }
  });
  const READING_LINE = .45, links = $$('.list a'), spots = links.map(a => $(a.hash)), mark = $('.mark'), now = $('.now');
  let here = -1, due = 0;
  const point = () => { mark.style.transform = `translateY(${links[here].getBoundingClientRect().top - mark.parentNode.getBoundingClientRect().top}px)`; };
  function where() {
    const line = innerHeight * READING_LINE, end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const k = end ? spots.length - 1 : Math.max(0, spots.findLastIndex(s => s.getBoundingClientRect().top <= line));
    if (k === here) return;
    here = k; now.textContent = links[k].textContent;
    links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    document.documentElement.classList.toggle('first', k === 0);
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
  if (!calm) {
    const once = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { once.unobserve(e.target); e.target.classList.remove('wait'); } }), { rootMargin: '0px 0px -28% 0px' });
    $$('[data-in]').forEach(x => { x.classList.add('wait'); once.observe(x); });
  }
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
  if (autoplay) setInterval(() => { if (document.hidden || box.open) return; beat++; lamps.forEach(l => { if (!l.film.seen || l.film.readyState < 2) return; shine(l, l.film, MIX); if (beat % MEASURE === 0) dim(l); }); }, EVERY);
  const EACH = 4, film = $('.nine video'), whole = $('.nine .film'), names = $$('.tongue'), word = $('.word'); let lit = -1;
  const light = k => { if (k === lit) return; names.forEach((a, i) => { a.classList.toggle('lit', i === k); a.style.setProperty('--k', 0); }); word.textContent = names[k].textContent; word.lang = names[k].lang; whole.dataset.lang = names[k].dataset.lang; lit = k; };
  let turn = 0;
  function speak() {
    turn = film.paused ? 0 : requestAnimationFrame(speak); if (!film.duration) return;
    const t = film.currentTime, k = Math.min(names.length - 1, Math.floor(t / EACH));
    light(k); names[k].style.setProperty('--k', ((t - k * EACH) / EACH).toFixed(3));
  }
  light(1); film.addEventListener('playing', () => { turn ||= requestAnimationFrame(speak); });
  const road = $('.road');
  road.classList.add('away');
  new IntersectionObserver(([e]) => road.classList.toggle('away', !e.isIntersecting), { rootMargin: '-12% 0px' }).observe(road);
  if (school && !calm) {
    school.classList.add('live');
    const pictures = $$('.stage img', school);
    const ready = i => i.decode().catch(() => i.complete || new Promise(done => { i.onload = i.onerror = done; }));
    new IntersectionObserver(es => es.forEach(async e => {
      school.classList.toggle('away', !e.isIntersecting); if (!e.isIntersecting || !school.matches('.live:not(.run4)')) return;
      pictures.forEach(i => { i.loading = 'eager'; }); await Promise.all(pictures.map(ready)); if (school.matches('.live')) school.classList.add('run4');
    }), { threshold: .4 }).observe($('.stage', school));
  }
  $$('.strip').forEach(s => {
    new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); $$('img', s).forEach(i => { i.loading = 'eager'; }); } }, { rootMargin: '220% 0px' }).observe(s);
    const run = s.firstElementChild, move = run.getAnimations()[0]; if (!move) return;
    const LINE = 16, way = run.matches('.back') ? 1 : -1; let loop, x = null, far = 0;
    const fill = () => {
      if (!run.matches('.twice') && run.scrollWidth / 2 < s.clientWidth) { [...run.children].forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.firstElementChild.tabIndex = -1; run.append(c); }); run.classList.add('twice'); }
      loop = parseFloat(getComputedStyle(run).animationDuration) * 1000;
    };
    fill(); addEventListener('resize', fill);
    const shift = d => { move.currentTime = ((move.currentTime + way * d / (run.scrollWidth / 2) * loop) % loop + loop) % loop; };
    s.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); shift(-e.deltaX * (e.deltaMode ? LINE : 1)); }, { passive: false });
    s.addEventListener('pointerdown', e => { if (e.button === 0) { x = e.clientX; far = 0; } });
    addEventListener('pointermove', e => { if (x === null) return; const d = e.clientX - x; x = e.clientX; far += Math.abs(d); if (far < 6) return; s.classList.add('held'); shift(d); });
    s.addEventListener('focusin', e => { const a = e.target, r = a.getBoundingClientRect(), b = s.getBoundingClientRect(); if (!a.matches(':focus-visible:not(.quietly)') || (r.left >= b.left && r.right <= b.right)) return; const p = Math.max(0, a.parentNode.offsetLeft - 24) / (run.scrollWidth / 2); move.currentTime = Math.min(loop - 1, (way < 0 ? p : 1 - p) * loop); });
    const drop = () => { x = null; s.classList.remove('held'); setTimeout(() => { far = 0; }); };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    s.addEventListener('click', e => { if (far > 8) { e.preventDefault(); e.stopPropagation(); } far = 0; }, true);
  });
  if (matchMedia('(pointer:coarse)').matches) {
    const TOP = 40, REST = 160, SETTLE = 400, root = document.documentElement; let middle = null, part = 0, wide = root.clientWidth, timer = 0, last = 0, turned = -SETTLE;
    const keep = () => {
      last = performance.now(); if (box.open) return; const y = innerHeight / 2; middle = scrollY < TOP ? null : document.elementsFromPoint(root.clientWidth / 2, y).find(e => e.closest('main')) || null;
      if (middle) { const r = middle.getBoundingClientRect(); part = (y - r.top) / r.height; }
    };
    addEventListener('scroll', () => { if (performance.now() - turned < SETTLE) return; clearTimeout(timer); timer = setTimeout(keep, REST); if (performance.now() - last > REST) keep(); }, { passive: true });
    addEventListener('resize', () => {
      if (root.clientWidth === wide) return; wide = root.clientWidth; turned = performance.now(); clearTimeout(timer); const r = middle && middle.getBoundingClientRect();
      if (r && r.height) scrollBy({ top: r.top + part * r.height - innerHeight / 2, behavior: 'instant' });
    });
  }
  let left = null;
  const placeOf = a => { const r = a.getBoundingClientRect(); return (r.top + r.height / 2) / innerHeight; };
  document.addEventListener('click', e => { const a = e.target.closest('[data-watch]'); if (a && box.open) left = { a, was: placeOf(a) }; });
  box.addEventListener('close', () => { if (!left) return; const { a, was } = left; left = null; scrollBy({ top: (placeOf(a) - was) * innerHeight, behavior: 'instant' }); a.focus({ preventScroll: true }); });
})();
