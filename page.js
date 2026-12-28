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
  const SMALL_SCREEN = '(max-width:699px),(max-height:499px)';
  const SMALL_BELOW = 12, ORDER_BELOW = 20;
  const STOCK = 6.5, PATIENCE = 6000, LATE = 2500, BLINK = 100, LOOK = 150, CHECK = 300;
  const lighter = ({ dataset: d }) => {
    if (!d.small) return;
    d.src = d.small;
    if (d.smallCut) d.cut = d.smallCut; else delete d.cut;
    if (d.smallFrom) d.from = d.smallFrom;
    delete d.small;
  };
  if (matchMedia(SMALL_SCREEN).matches) vids.forEach(lighter);
  let speed = Infinity;
  const slow = () => speed < SMALL_BELOW, narrow = () => speed < ORDER_BELOW;
  const whole = v => v.buffered.length > 0 && v.buffered.end(v.buffered.length - 1) > v.duration - 1;
  const waits = v => !v.seen && (v.met || vids.some(x => x !== v && x.src && x.readyState < 4));
  const turn = v => {
    if (narrow() && v.seen) load(v);
    if (narrow() && !v.seen && !whole(v)) drop(v);
    if (v.seen) v.met = true;
  };
  setInterval(() => { if (narrow()) vids.forEach(load); }, CHECK);
  const ready = v => {
    if (slow() && v !== LEAD) { if (!v.begun) v.at = 0; lighter(v); }
    v.begun = true;
  };
  const LEAD = $('[data-raw] video');
  let alone = autoplay && !!LEAD;
  if (alone) {
    const bytes = LEAD.closest('[data-raw]').dataset.bytes.split(' ')[LEAD.dataset.small ? 0 : 1];
    let asked = 0, begin = 0, away = false;
    LEAD.addEventListener('loadstart', () => { asked = performance.now(); }, { once: true });
    LEAD.addEventListener('loadedmetadata', () => { begin = performance.now(); }, { once: true });
    document.addEventListener('visibilitychange', () => { away = asked > 0; });
    const look = setInterval(() => {
      const got = LEAD.buffered.length ? LEAD.buffered.end(0) : 0, now = performance.now();
      if (scrollY < innerHeight / 2 && (!asked || (got < STOCK && now - asked < PATIENCE))) return;
      clearInterval(look);
      alone = false;
      if (begin && now - begin > BLINK && !away) speed = got / LEAD.duration * bytes * 8 / 1000 / (now - begin);
      if (asked && !begin && now - asked > LATE && !away) speed = 0;
      vids.forEach(load);
    }, LOOK);
  }
  const signs = on => document.documentElement.classList.toggle('still', on); signs(!autoplay);
  const play = v => { const p = v.play(); if (p) p.then(() => signs(!autoplay), e => { if (e.name === 'NotAllowedError') signs(true); }); };
  let held = false;
  const sync = v => { if (!v.src) return; (v.seen && !document.hidden && !box.open && !held) ? v.paused && play(v) : v.pause(); };
  const load = v => { if (v.src || !autoplay || held || !v.near || box.open || (alone && v !== LEAD) || (narrow() && waits(v))) return; ready(v); v.src = source(v); v.preload = 'auto'; if (v.at) v.currentTime = v.at; sync(v); };
  const shot = document.createElement('canvas'), hold = (v, to = v) => {
    if (v.readyState < 2 || !v.videoWidth) return; shot.width = v.videoWidth; shot.height = v.videoHeight; try { const p = shot.getContext('2d'); p.drawImage(v, 0, 0); if (p.getImageData(v.videoWidth >> 1, v.videoHeight >> 1, 1, 1).data[3]) to.poster = shot.toDataURL('image/jpeg', .82); } catch (e) { /* the first still stays */ }
  };
  const drop = v => { if (!v.src) return; v.at = v.currentTime; v.pause(); hold(v); v.removeAttribute('src'); v.load(); };
  const box = $('#box');
  const near = new IntersectionObserver(es => es.forEach(e => { e.target.near = e.isIntersecting; e.isIntersecting ? load(e.target) : drop(e.target); }), { rootMargin: '90% 0px' });
  const seen = new IntersectionObserver(es => es.forEach(e => { e.target.seen = e.isIntersecting; turn(e.target); sync(e.target); }), { threshold: .2 });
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
  const order = [...new Set($$('.film[data-id]:not(.tile)').map(a => a.dataset.id))], still = i => FILMS[i].pic, side = $('.box-side'), next = $('.box-next');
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
  window.PAGE = { speed: () => speed, vids, box, calm, autoplay, open, pause: pauseAll };
})();
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { calm, autoplay, box, pause } = window.PAGE, root = document.documentElement;
  const halt = $('.halt');
  const quiet = () => root.matches('.held,.still');
  if (autoplay) halt.hidden = false; else root.classList.add('held');
  new MutationObserver(() => { $('span', halt).textContent = quiet() ? 'Play the videos' : 'Pause the videos'; }).observe(root, { attributes: true, attributeFilter: ['class'] });
  halt.addEventListener('click', () => pause(!quiet()));
  const both = $('[data-raw]'), [from, to] = both.dataset.raw.split(' ').map(Number), scene = $('video', both), OFTEN = 60;
  if (autoplay) setInterval(() => { if (!scene.paused) both.classList.toggle('is-raw', scene.currentTime >= from && scene.currentTime < to); }, OFTEN);
  const READING_LINE = .3, links = $$('.list a'), spots = links.map(a => $(a.hash)), mark = $('.mark'), now = $('.now');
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
  if (autoplay) setInterval(() => { if (document.hidden || box.open) return; beat++; lamps.forEach(l => { if (!l.film.seen || l.film.readyState < 2) return; shine(l, l.film, MIX); if (beat % MEASURE === 0) dim(l); }); }, EVERY);
  const early = part => new IntersectionObserver((es, o) => { if (!es.some(e => e.isIntersecting)) return; o.disconnect(); $$('img', part).forEach(i => { i.loading = 'eager'; }); }, { rootMargin: '220% 0px' }).observe(part);
  const graph = $$('.graph li');
  if (!calm) {
    const TAKES = [250, 250, 250, 250, 300, 0]; let next = 0, far = -1, busy = false;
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
  const year = $('.growth');
  if (!calm) { year.classList.add('wait'); new IntersectionObserver((es, o) => { if (!es.some(e => e.isIntersecting)) return; o.disconnect(); year.classList.remove('wait'); }, { threshold: .6 }).observe(year); }
  $$('.strip').forEach(s => {
    early(s);
    const run = s.firstElementChild, move = run.getAnimations()[0]; if (!move) return;
    const LINE = 16; let loop, x = null, far = 0;
    const fill = () => {
      if (!run.matches('.twice') && run.scrollWidth / 2 < s.clientWidth) { [...run.children].forEach(li => { const c = li.cloneNode(true); $$('video', c).forEach(v => { v.poster = v.dataset.poster; }); c.setAttribute('aria-hidden', 'true'); c.firstElementChild.tabIndex = -1; run.append(c); }); run.classList.add('twice'); }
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
  let reads = false;
  document.addEventListener('film', ({ detail: { pl, vtt } }) => {
    box.setAttribute('aria-label', `Video player: ${$('.bt', box).textContent}`);
    $('.hit', pl).setAttribute('aria-hidden', 'true');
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
