/* 9NERS v4: foam hero, menu, booking card, scroll reel, lists */
(function(){
  'use strict';
  var w = window, d = document, root = d.documentElement, body = d.body, N = w.NINE = w.NINE || {};
  var $ = function(s, e){ return (e || d).querySelector(s); }, $$ = function(s, e){ return [].slice.call((e || d).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, motion = !calm, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var clamp = function(a, b, v){ return v < a ? a : v > b ? b : v; }, prog = function(v, a, b){ return clamp(0, 1, (v - a) / (b - a)); }, soft = function(t){ return t * t * (3 - 2 * t); }, small = function(){ return w.innerWidth <= 900; };
  root.classList.add('live'); if (calm) root.classList.add('calm');

  /* smooth scrolling */
  var L = null; if (motion && w.Lenis && fine) L = new w.Lenis({ lerp: .1, wheelMultiplier: .9 });
  N.go = function(y){ y = Math.max(0, y); L ? L.scrollTo(y, { duration: 1.5, easing: function(t){ return 1 - Math.pow(1 - t, 4); } }) : w.scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }); };
  var held = 0; N.lock = function(){ if (!held++){ L && L.stop(); root.style.overflow = 'hidden'; } }; N.unlock = function(){ if (held && !--held){ L && L.start(); root.style.overflow = ''; } };
  function jump(id){ var e = d.getElementById(id); if (!e) return false; N.go(e.getBoundingClientRect().top + w.scrollY - (e.classList.contains('sec') || e.classList.contains('split') ? 0 : 76)); return true; }
  d.addEventListener('click', function(e){ var a = e.target.closest('a[href*="#"]'); if (!a || a.pathname !== location.pathname || !a.hash) return; if (jump(decodeURIComponent(a.hash.slice(1)))){ e.preventDefault(); setMenu(false); history.replaceState(null, '', a.hash); } });

  /* menu that drops out of the bar */
  var nav = $('.nav'), mb = $('.menu-b'), drop = $('.nav-drop');
  function setMenu(o){ if (!nav || nav.classList.contains('open') === o) return; nav.classList.toggle('open', o); root.classList.toggle('menu-on', o); mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? 'Close the menu' : 'Open the menu'); o ? drop.removeAttribute('inert') : drop.setAttribute('inert', ''); o ? N.lock() : N.unlock(); }
  mb.addEventListener('click', function(){ setMenu(!nav.classList.contains('open')); }); $('.dim').addEventListener('click', function(){ setMenu(false); });
  d.addEventListener('keydown', function(e){ if (e.key === 'Escape' && nav.classList.contains('open')){ setMenu(false); mb.focus(); } }); drop.addEventListener('click', function(e){ if (e.target.closest('a')) setMenu(false); }); $('.bag').addEventListener('click', function(){ setMenu(false); });

  /* Johor Bahru time, and whether the studio is open right now */
  var ck = $$('[data-clock]'), wk = $('.dock .wk'), said = '';
  function clock(){
    var t = new Date(Date.now() + 288e5), h = t.getUTCHours(), m = t.getUTCMinutes(), z = function(n){ return (n < 10 ? '0' : '') + n; }, day = t.getUTCDay(), hm = h + m / 60; ck.forEach(function(e){ e.textContent = z(h) + ':' + z(m) + ':' + z(t.getUTCSeconds()); });
    var s = day === 1 ? 'Closed on Monday' : hm < 10 ? 'Opens today, 10 am' : hm < 19 ? 'Open now until 7 pm' : day === 0 ? 'Opens Tuesday, 10 am' : 'Opens 10 am tomorrow'; if (s === said || !wk) return; said = s; $('span', wk).textContent = s; $$('i', wk).forEach(function(e, i){ var k = (i + 1) % 7; e.className = k === day ? 'now' : k === 1 ? '' : 'on'; });
  }
  clock(); setInterval(clock, 1000);

  /* giant names: as wide as the screen */
  var words = $$('.word'); function edges(){ $$('.g').forEach(function(g){ [].forEach.call(g.children, function(c){ c.classList.toggle('fl', c.offsetLeft - g.offsetLeft < 4); }); }); }
  function fit(){ edges(); words.forEach(function(e){ var s = e.firstElementChild; e.style.fontSize = '100px'; var k = s.getBoundingClientRect().width, W = e.clientWidth; if (k) e.style.fontSize = Math.min(100 * W / k, w.innerWidth * (small() ? .34 : .3), w.innerHeight * .5).toFixed(2) + 'px'; }); }
  fit(); d.fonts && d.fonts.ready.then(fit);

  /* turning 9 on the booking card */
  var dock = $('.dock'), slot = $('.slot'), cv = dock && $('canvas', dock), cx = cv && cv.getContext('2d'), nine = new Image(), dr = Math.min(2, w.devicePixelRatio || 1), turn = 0, mini = false;
  if (cv){ cv.width = 60 * dr; cv.height = 62 * dr; nine.onload = function(){ drawNine(.5); }; nine.src = cv.dataset.src; }
  var dk; function shadeOf(){ if (dk) return dk; dk = d.createElement('canvas'); dk.width = nine.width; dk.height = nine.height; var c = dk.getContext('2d'); c.drawImage(nine, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#8f1550'; c.fillRect(0, 0, dk.width, dk.height); return dk; }
  function drawNine(a){ if (!nine.width) return; var c = Math.cos(a), s = Math.sin(a), H = 29, W = H * nine.width / nine.height, n = 9, dp = 7, i; cx.setTransform(dr, 0, 0, dr, 0, 0); cx.clearRect(0, 0, 60, 62); var back = shadeOf(), sg = c >= 0 ? 1 : -1; for (i = 0; i <= n; i++){ var z = (i / n - .5) * dp * sg, im = i === n ? nine : back; cx.setTransform(dr * (Math.abs(c) < .04 ? .04 * sg : c), 0, 0, dr, (30 + z * s) * dr, 31 * dr); cx.drawImage(im, -W / 2, -H / 2, W, H); } }
  function dockAt(){ if (!dock) return; var min = small() ? 68 : 12, y = slot ? slot.getBoundingClientRect().top : min, t = Math.max(min, y); if (dock.__y !== t){ dock.__y = t; dock.style.transform = 'translate3d(0,' + t.toFixed(1) + 'px,0)'; } var m = y < min - 20; if (m !== mini){ mini = m; dock.classList.toggle('mini', m); } }

  /* the car: covered in foam, washed clean, and foamed again wherever you point */
  var hv = $('.hv'), fc = hv && $('canvas', hv), fx = fc && fc.getContext('2d'), foam, FW, FH, fit0, pts = [], wipe = motion ? 0 : 1, wipeAt = 0, seen = true, dirty = true;
  function rnd(i){ var e = Math.sin(i * 127.1) * 43758.5453; return e - Math.floor(e); }
  function foamSize(){ if (!fc) return; FW = fc.clientWidth; FH = fc.clientHeight; var k = Math.min(1.25, w.devicePixelRatio || 1); fc.width = FW * k; fc.height = FH * k; fx.setTransform(k, 0, 0, k, 0, 0); if (foam && foam.naturalWidth){ var s = Math.max(FW / foam.naturalWidth, FH / foam.naturalHeight), a = foam.naturalWidth * s, b = foam.naturalHeight * s; fit0 = [(FW - a) / 2, (FH - b) / 2, a, b]; } dirty = true; }
  if (fc){ foam = new Image(); foam.onload = foamSize; foam.src = small() ? fc.dataset.tall : w.innerWidth > 1500 ? fc.dataset.big : fc.dataset.mid; new IntersectionObserver(function(e){ seen = e[0].isIntersecting; }).observe(hv); }
  function addPt(x, y, k){ var l = pts[pts.length - 1]; if (l && Math.hypot(l.x - x, l.y - y) < 12 && !k) return; pts.push({ x: x, y: y, t: performance.now(), s: Math.random() * 99, cut: l && performance.now() - l.t > 260, r: k || 1 }); if (pts.length > 90) pts.shift(); dirty = true; }
  function lump(x, y, r, s){ var n = 12, P = [], i, a, q; for (i = 0; i < n; i++){ a = i / n * 6.28318; q = r * (.86 + .26 * rnd(s + i)); P.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } for (i = 0; i <= n; i++){ a = P[i % n]; q = P[(i + 1) % n]; fx[i ? 'quadraticCurveTo' : 'moveTo'].apply(fx, i ? [a[0], a[1], (a[0] + q[0]) / 2, (a[1] + q[1]) / 2] : [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2]); } fx.closePath(); }
  function foamDraw(now){
    if (!fc || !seen || !fit0) return; if (wipe < 1 && wipeAt){ wipe = Math.min(1, (now - wipeAt) / 2100); dirty = true; } var LIFE = 1700; while (pts.length && now - pts[0].t > LIFE) { pts.shift(); dirty = true; } if (!dirty && !pts.length) return; dirty = false;
    fx.clearRect(0, 0, FW, FH); var R = small() ? 46 : Math.min(92, FW * .06), i, p, q;
    fx.save(); fx.beginPath();
    if (wipe < 1){ var e = 1 - Math.pow(1 - wipe, 2), base = FH * (-.06 + e * 1.2), st = FW / 11, k; fx.rect(-20, base + st * .25, FW + 40, FH * 2); for (i = -1; i < 24; i++){ k = rnd(i * 3.7 + 2); lump(i * st * .5, base + st * (.12 + .5 * k) + Math.sin(i * .9 + wipe * 5) * st * .28, st * (.42 + .42 * rnd(i * 1.9)), i * 7); if (k > .6) lump(i * st * .5, base - st * (.5 + k * wipe), st * .17 * k, i * 5); } }
    for (i = 0; i < pts.length; i++){ p = pts[i]; var age = (now - p.t) / LIFE, r = R * p.r * (age < .12 ? .4 + age * 5 : 1 - soft((age - .12) / .88)); if (r < 1) continue; lump(p.x, p.y + age * 16, r, p.s); q = pts[i - 1]; if (q && !p.cut){ var ag2 = (now - q.t) / LIFE, r2 = R * q.r * (ag2 < .12 ? .4 + ag2 * 5 : 1 - soft((ag2 - .12) / .88)); var dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l; r *= .86; r2 *= .86; if (r2 > 1){ fx.moveTo(q.x + nx * r2, q.y + 16 * ag2 + ny * r2); fx.lineTo(p.x + nx * r, p.y + 16 * age + ny * r); fx.lineTo(p.x - nx * r, p.y + 16 * age - ny * r); fx.lineTo(q.x - nx * r2, q.y + 16 * ag2 - ny * r2); fx.closePath(); } } }
    fx.clip(); fx.drawImage(foam, fit0[0], fit0[1], fit0[2], fit0[3]); fx.fillStyle = 'rgba(255,255,255,.07)'; fx.fillRect(0, 0, FW, FH); fx.restore();
  }
  var topS = $('.top.home'), lastPt = 0;
  if (topS && motion){
    topS.addEventListener('pointermove', function(e){ var b = topS.getBoundingClientRect(); lastPt = performance.now(); addPt(e.clientX - b.left, e.clientY - b.top); });
    topS.addEventListener('touchmove', function(e){ var b = topS.getBoundingClientRect(), t = e.touches[0]; lastPt = performance.now(); addPt(t.clientX - b.left, t.clientY - b.top); }, { passive: true });
  }
  function wander(now){ if (fine || !topS || !motion || !seen || wipe < 1 || now - lastPt < 1500) return; var t = now / 1000, ph = t % 6.4; if (ph > 2.5) return; var u = ph / 2.5, flip = Math.floor(t / 6.4) % 2; if (flip) u = 1 - u; addPt(FW * (.06 + .88 * u), FH * ((small() ? .67 : .5) + .07 * Math.sin(u * 7 + flip * 2)), 1); }

  /* things that arrive as they come into view */
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting || e.boundingClientRect.top < 0){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
  $$('[data-rise]').forEach(function(e){ io.observe(e); });
  var pio = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting || e.boundingClientRect.top < 0){ e.target.classList.add('in'); pio.unobserve(e.target); } }); }, { rootMargin: '0px 0px 10% 0px' }); $$('[data-open]').forEach(function(e){ pio.observe(e); });
  var gio = new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('rest', !e.isIntersecting); }); }); $$('.glow').forEach(function(e){ gio.observe(e); });
  var vio = new IntersectionObserver(function(es){ es.forEach(function(e){ var v = e.target; if (e.isIntersecting && !calm){ var p = v.play(); p && p.catch(function(){}); } else v.pause(); }); }, { rootMargin: '120px' }); $$('video[data-auto]').forEach(function(v){ vio.observe(v); });

  /* sentences that fill in word by word */
  var fills = $$('[data-fill]').map(function(h){ var W = []; (function split(n){ [].slice.call(n.childNodes).forEach(function(c){ if (c.nodeType === 3){ var f = d.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(function(t){ if (!t) return; if (/^\s+$/.test(t)) f.append(' '); else { var s = d.createElement('span'); s.className = 'wd'; s.textContent = t; f.append(s); W.push(s); } }); n.replaceChild(f, c); } else split(c); }); })(h); return { h: h, W: W, p: -1 }; });
  function fillAll(H){ if (!motion) return; fills.forEach(function(f){ var b = f.h.getBoundingClientRect(); if (b.top > H * 1.2 && f.p === 0) return; var p = prog(b.top, H * .86, H * .4 - b.height * .45); if (Math.abs(p - f.p) < .002) return; f.p = p; f.W.forEach(function(s, i){ s.style.opacity = (.16 + .84 * prog(p * (f.W.length + 3), i, i + 3)).toFixed(3); }); }); }

  /* numbers count up */
  function count(el){ var t = el.textContent, m = t.match(/^([^\d]*)([\d,.]+)(.*)$/); if (!m || !motion) return; var end = parseFloat(m[2].replace(/,/g, '')), dp = (m[2].split('.')[1] || '').length, cm = /,/.test(m[2]), t0 = performance.now(); (function f(n){ var k = clamp(0, 1, (n - t0) / 1500), v = end * (1 - Math.pow(1 - k, 4)), s = v.toFixed(dp); if (cm) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); el.textContent = k < 1 ? m[1] + s + m[3] : t; if (k < 1) requestAnimationFrame(f); })(t0); }
  var cio = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting){ cio.unobserve(e.target); count(e.target); } }); }, { threshold: .4 }); $$('[data-count]').forEach(function(e){ cio.observe(e); });

  /* pinned reel: a small picture grows to fill the screen while pictures change */
  var reels = $$('.show').map(function(s){ return { s: s, f: $('.fr', s), im: $$('.fr .fill', s), a: $('h2 .a', s), b: $('h2 .b', s), at: -1, k: -1 }; });
  function reelAll(H){ reels.forEach(function(r){
    var b = r.s.getBoundingClientRect(); if (b.top > H * 1.1 || b.bottom < -H * .1) return; var tall = b.height - H, y = clamp(-H, tall, -b.top), p = motion ? prog(y, -H * .15, tall * .9) : 1, e = soft(p), n = r.im.length, i = p >= .97 ? n - 1 : Math.abs(Math.floor((y + H) / 165)) % (n - 1); if (!motion) i = n - 1;
    if (i !== r.at){ r.im.forEach(function(m, k){ m.classList.toggle('on', k === i); }); r.at = i; } if (Math.abs(e - r.k) < .0005) return; r.k = e; var W = w.innerWidth, k0 = small() ? .56 : .3; r.f.style.setProperty('--k', (k0 + (1 - k0) * e).toFixed(4));
    var wa = r.a.offsetWidth, wb = r.b.offsetWidth, gap = W * .014, all = wa + wb + gap;
    if (small()){ var hh = r.a.offsetHeight, o = (1 - e) * H * .2; r.a.style.transform = 'translate3d(' + (-wa / 2) + 'px,' + (-hh * .52 - o) + 'px,0)'; r.b.style.transform = 'translate3d(' + (-wb / 2) + 'px,' + (hh * .52 + o) + 'px,0)'; }
    else { var far = W / 2 - 110; r.a.style.transform = 'translate3d(' + (-far + (far - all / 2) * e).toFixed(1) + 'px,0,0)'; r.b.style.transform = 'translate3d(' + ((far - wb) * (1 - e) + (-all / 2 + wa + gap) * e).toFixed(1) + 'px,0,0)'; }
  }); }

  /* big list: point at a row (or scroll to it on a phone) */
  var lists = $$('.rows').map(function(o){ return { o: o, r: $$('.row', o), at: -1 }; });
  function pick(l, i){ if (l.at === i) return; l.at = i; l.o.classList.toggle('pick', i > -1); l.r.forEach(function(e, k){ e.classList.toggle('cur', k === i); }); }
  lists.forEach(function(l){ l.r.forEach(function(e, i){ if (fine) e.addEventListener('mouseenter', function(){ pick(l, i); }); e.addEventListener('focus', function(){ pick(l, i); }); }); if (fine) l.o.addEventListener('mouseleave', function(){ pick(l, -1); }); });
  function listAll(H){ if (fine) return; lists.forEach(function(l){ var b = l.o.getBoundingClientRect(), y = H * .52, k = -1; if (b.top < y && b.bottom > y) l.r.forEach(function(e, i){ if (e.getBoundingClientRect().top <= y) k = i; }); pick(l, k); }); }

  /* logos change places */
  $$('.logos').forEach(function(g){ var c = $$('.lgw', g).slice(0, 4), on = false, k = 0; if (!motion || c.length < 3) return; new IntersectionObserver(function(e){ on = e[0].isIntersecting; }).observe(g); setInterval(function(){ if (!on || d.hidden) return; var a = c[k % c.length], b = c[(k + 2) % c.length], x = a.firstElementChild, y = b.firstElementChild; k++; a.appendChild(y); b.appendChild(x); [a, b].forEach(function(e){ e.classList.remove('cut'); void e.offsetWidth; e.classList.add('cut'); }); }, 2600); });

  /* price menus */
  $$('.acc').forEach(function(a){ var it = $$('.ac', a); it.forEach(function(e){ $('button', e).addEventListener('click', function(){ var o = !e.classList.contains('on'); it.forEach(function(x){ var y = x === e && o; x.classList.toggle('on', y); $('button', x).setAttribute('aria-expanded', y); }); }); }); });

  /* photos beside dark panels drift a little */
  var drift = motion ? $$('.split .pic') : []; function driftAll(H){ drift.forEach(function(e){ var b = e.getBoundingClientRect(); if (b.top > H || b.bottom < 0) return; e.style.setProperty('--py', ((b.top + b.height / 2 - H / 2) / H * -5).toFixed(2) + '%'); }); }

  /* rows you drag sideways */
  $$('.slide,.quotes').forEach(function(t){ var bar = t.nextElementSibling && $('i', t.nextElementSibling), down = false, x0, s0, mv = 0, v = 0, lx; function upd(){ if (bar){ var k = t.clientWidth / t.scrollWidth, m = t.scrollWidth - t.clientWidth; bar.style.width = k * 100 + '%'; bar.style.left = (m > 0 ? t.scrollLeft / m : 0) * (1 - k) * 100 + '%'; } } t.addEventListener('scroll', upd, { passive: true }); w.addEventListener('resize', upd); upd(); setTimeout(upd, 900); if (!fine || t.classList.contains('quotes')) return;
    t.addEventListener('pointerdown', function(e){ if (e.button) return; down = true; x0 = lx = e.clientX; s0 = t.scrollLeft; mv = v = 0; }); w.addEventListener('pointermove', function(e){ if (!down) return; mv = Math.max(mv, Math.abs(e.clientX - x0)); if (mv > 5) t.classList.add('drag'); v = e.clientX - lx; lx = e.clientX; t.scrollLeft = s0 - (e.clientX - x0); }); w.addEventListener('pointerup', function(){ if (!down) return; down = false; var k = v * 1.6; (function g(){ if (down || Math.abs(k) < .4){ t.classList.remove('drag'); return; } t.scrollLeft -= k; k *= .93; requestAnimationFrame(g); })(); }); t.addEventListener('click', function(e){ if (mv > 5){ e.preventDefault(); e.stopPropagation(); } }, true); t.addEventListener('dragstart', function(e){ e.preventDefault(); }); });

  /* before and after */
  $$('.ba').forEach(function(b){ var i = $('input', b), f = $('.frame', b), used = false; function set(v){ f.style.setProperty('--x', v + '%'); } i.addEventListener('input', function(){ used = true; set(i.value); }); set(50); if (!motion) return; var o = new IntersectionObserver(function(e){ if (!e[0].isIntersecting) return; o.disconnect(); var t0 = performance.now(), K = [[0, 50], [900, 78], [2100, 24], [3000, 50]]; (function g(n){ if (used) return; var t = n - t0, k = 1; while (k < K.length - 1 && t > K[k][0]) k++; var p = soft(prog(t, K[k - 1][0], K[k][0])), v = K[k - 1][1] + (K[k][1] - K[k - 1][1]) * p; i.value = v; set(v); if (t < 3000) requestAnimationFrame(g); })(t0); }, { threshold: .4 }); o.observe(f); });

  /* pictures and films open large */
  var pop, from; function shut(){ if (!pop || !pop.classList.contains('on')) return; pop.classList.remove('on'); var v = $('video', pop); v && v.pause(); N.unlock(); from && from.focus({ preventScroll: true }); setTimeout(function(){ if (!pop.classList.contains('on')) $('.pop-in', pop).innerHTML = ''; }, 450); }
  d.addEventListener('click', function(e){
    var b = e.target.closest('[data-zoom],[data-play]'); if (!b) return; var src = b.dataset.play || b.dataset.zoom; if (!src) return; from = b;
    if (!pop){ pop = d.createElement('div'); pop.className = 'pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.innerHTML = '<button type="button" class="px" aria-label="Close"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 2l14 14M16 2 2 16"/></svg></button><div class="pop-in"></div>'; body.appendChild(pop); pop.addEventListener('click', function(q){ if (!q.target.closest('video')) shut(); }); d.addEventListener('keydown', function(q){ if (q.key === 'Escape') shut(); }); }
    var box = $('.pop-in', pop), say = b.dataset.say || '', m; pop.setAttribute('aria-label', say || 'Picture'); box.innerHTML = ''; if (b.dataset.play){ m = d.createElement('video'); m.src = src; m.controls = m.playsInline = m.autoplay = m.loop = true; } else { m = new Image(); m.src = src; m.alt = say; } box.appendChild(m); if (say){ var c = d.createElement('p'); c.textContent = say; box.appendChild(c); } void pop.offsetWidth; pop.classList.add('on'); N.lock(); $('.px', pop).focus({ preventScroll: true }); if (b.dataset.play){ var p = m.play(); p && p.catch(function(){}); }
  });

  /* product pictures */
  $$('.shots').forEach(function(o){ var im = $$('.shot-main img', o), th = $$('.thumbs button', o), box = $('.shot-main', o), at = 0, tx = 0; function go(i){ at = (i + im.length) % im.length; im.forEach(function(e, k){ e.classList.toggle('cur', k === at); }); th.forEach(function(e, k){ e.classList.toggle('cur', k === at); e.setAttribute('aria-pressed', k === at); }); box.dataset.zoom = im[at].src; box.dataset.say = im[at].alt; } th.forEach(function(e, i){ e.addEventListener('click', function(){ go(i); }); }); $$('[data-go]').forEach(function(e){ e.addEventListener('click', function(){ go(+e.dataset.go); N.go(o.getBoundingClientRect().top + w.scrollY - 76); }); }); box.addEventListener('touchstart', function(e){ tx = e.touches[0].clientX; }, { passive: true }); box.addEventListener('touchend', function(e){ var k = e.changedTouches[0].clientX - tx; if (Math.abs(k) > 40){ e.preventDefault(); go(at + (k < 0 ? 1 : -1)); } }); go(0); });

  /* message form: opens WhatsApp with everything filled in */
  $$('.ask form').forEach(function(f){ function bad(i){ var k = i.required && !i.value.trim() || (i.type === 'tel' && i.value.trim() && i.value.replace(/\D/g, '').length < 9); i.closest('label').classList.toggle('bad', !!k); i.setAttribute('aria-invalid', !!k); return k; } $$('input', f).forEach(function(i){ i.addEventListener('input', function(){ if (i.closest('label').classList.contains('bad')) bad(i); }); });
    f.addEventListener('submit', function(e){ e.preventDefault(); var wrong = $$('input', f).filter(bad); if (wrong.length){ wrong[0].focus(); return; } var T = ['Hi 9NERS!']; $$('input,select,textarea', f).forEach(function(i){ if (i.value.trim()) T.push(i.closest('label').querySelector('span').textContent.replace('*', '').trim().replace(/\?$/, '') + ': ' + i.value.trim()); }); w.open('https://wa.me/60167565222?text=' + encodeURIComponent(T.join('\n')), '_blank', 'noopener'); }); });

  /* one loop for everything */
  var shade = $('.shade'), prev = performance.now(), sh = -1;
  function tick(now){
    requestAnimationFrame(tick); L && L.raf(now); var dt = Math.min(.05, (now - prev) / 1000), H = w.innerHeight; prev = now; if (d.hidden) return;
    dockAt(); if (motion && cx){ turn += dt * 1.15; drawNine(turn); } wander(now); foamDraw(now); fillAll(H); reelAll(H); listAll(H); driftAll(H);
    if (shade && motion){ var p = prog(w.scrollY, 0, H * .95) * .7; if (Math.abs(p - sh) > .004){ sh = p; shade.style.opacity = p.toFixed(3); hv && hv.firstElementChild && (hv.style.transform = 'translate3d(0,' + (w.scrollY * .22).toFixed(1) + 'px,0)'); } }
  }
  var rw = w.innerWidth; w.addEventListener('resize', function(){ fit(); if (fc && (w.innerWidth !== rw || fine)){ rw = w.innerWidth; foamSize(); } reels.forEach(function(r){ r.k = -1; }); });
  body.classList.add('ready'); setTimeout(function(){ wipeAt = performance.now(); }, 950); requestAnimationFrame(tick); if (!motion) setTimeout(function(){ wipe = 1; reelAll(w.innerHeight); dockAt(); }, 50);
  if (location.hash) setTimeout(function(){ jump(decodeURIComponent(location.hash.slice(1))); }, 500);
})();
