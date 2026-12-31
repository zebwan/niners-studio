/* 9NERS v3: scrolling, menu, colour floods, reveals, pinned sections. Drops live in drops.js */
(function(){
  'use strict';
  var w = window, d = document, root = d.documentElement, body = d.body, G = w.gsap, ST = w.ScrollTrigger, N = w.NINE = w.NINE || {};
  var $ = function(s, e){ return (e || d).querySelector(s); }, $$ = function(s, e){ return [].slice.call((e || d).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, motion = !calm && !!G && !!ST, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var clamp = function(a, b, v){ return v < a ? a : v > b ? b : v; }, prog = function(v, a, b){ return clamp(0, 1, (v - a) / (b - a)); }, soft = function(t){ return t * t * (3 - 2 * t); }, small = function(){ return w.innerWidth <= 900; };
  root.classList.add('live'); if (!motion) root.classList.add('calm');

  /* ---- smooth scrolling ---- */
  var L = null;
  if (motion){
    G.registerPlugin(ST); ST.config({ ignoreMobileResize: true });
    if (w.Lenis && fine){ L = new w.Lenis({ lerp: .1, wheelMultiplier: .9 }); L.on('scroll', ST.update); G.ticker.add(function(t){ L.raf(t * 1000); }); G.ticker.lagSmoothing(0); }
  }
  N.go = function(y){ y = Math.max(0, y); L ? L.scrollTo(y, { duration: 1.6, easing: function(t){ return 1 - Math.pow(1 - t, 4); } }) : w.scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }); };
  var held = 0;
  N.lock = function(){ if (!held++){ L && L.stop(); root.style.overflow = 'hidden'; } };
  N.unlock = function(){ if (held && !--held){ L && L.start(); root.style.overflow = ''; } };
  function jump(id){ var e = d.getElementById(id); if (!e) return false; N.go(e.getBoundingClientRect().top + w.scrollY - (e.classList.contains('pl') ? (small() ? 300 : 100) : e.classList.contains('sec') ? 0 : 90)); return true; }
  d.addEventListener('click', function(e){ var a = e.target.closest('a[href*="#"]'); if (!a || a.pathname !== location.pathname || !a.hash) return; if (jump(decodeURIComponent(a.hash.slice(1)))){ e.preventDefault(); history.replaceState(null, '', a.hash); } });

  /* ---- colour floods: a dark section arrives as a drop that spreads across the screen ---- */
  var pc = $('#paint'), px = pc && pc.getContext('2d', { alpha: false }), COL = { light: '#ffffff', dark: '#111014', plum: '#2b0d1f' }, secs = [], PW, PH, key = null;
  var themes = $$('[data-theme]').filter(function(e){ return e !== body && e.closest('main,.foot'); });
  themes.forEach(function(e, i){ if (e.dataset.theme !== 'light') secs.push({ e: e, c: COL[e.dataset.theme], s: i * 2.39 + 1, wet: null, thru: motion && e.classList.contains('foot') && !!$('.wheel') }); });
  function noise(f){ var e = Math.sin(f * 127.1) * 43758.5453; return e - Math.floor(e); }
  function paintSize(){ if (!pc) return; PW = pc.clientWidth; PH = pc.clientHeight; pc.width = PW; pc.height = PH; key = null; }
  function blot(x, y, R, p, s){
    var r = R * Math.pow(p, 1.6), a = .16 * Math.pow(1 - p, 1.3), i, n = 80; if (r < .5) return; var o = noise(s) * 6.3, q = noise(s + 1) * 6.3;
    px.beginPath(); for (i = 0; i <= n; i++){ var t = i / n * 6.28318, k = r * (1 + a * (.55 * Math.sin(3 * t + o + 2.4 * p) + .3 * Math.sin(5 * t + q - 1.7 * p) + .15 * Math.sin(8 * t + o * 2 + 3 * p))); px[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * k, y + Math.sin(t) * k); } px.fill();
    for (i = 0; i < 7; i++){ var u = o + i * .898 + noise(s + 10 + i) * .6, m = R * (.14 + .5 * noise(s + 20 + i)), z = (5 + 15 * noise(s + 30 + i)) * soft(prog(r, m * .45, m * .8)); if (r < m && z > .5){ px.beginPath(); px.arc(x + Math.cos(u) * m, y + Math.sin(u) * m, z, 0, 7); px.fill(); } }
  }
  function paint(){
    var on = [], k = '';
    secs.forEach(function(s){ var b = s.e.getBoundingClientRect(), p = motion ? prog(b.top, PH * .95, PH * .5) : (b.top < PH ? 1 : 0), wet = p >= .72; if (wet !== s.wet){ s.wet = wet; s.e.classList.toggle('wet', wet); } if (p >= 1 !== s.full){ s.full = p >= 1; s.e.classList.toggle('full', s.full); } if (p > 0 && b.top < PH && b.bottom > 0){ on.push([s, b, p]); k += s.s + ',' + Math.round(b.top) + ',' + p.toFixed(3) + ',' + Math.round(b.bottom) + '|'; } });
    if (k === key || !px) return; key = k; px.fillStyle = COL.light; px.fillRect(0, 0, PW, PH);
    on.forEach(function(o){ if (o[0].thru){ px.fillStyle = o[0].c; if (o[2] >= 1) px.fillRect(0, 0, PW, PH); else blot(PW / 2, PH * .52, Math.hypot(PW / 2, PH * .52) * 1.12, o[2], o[0].s); return; } var t = Math.max(0, o[1].top), h = Math.min(PH, o[1].bottom) - t; px.fillStyle = o[0].c; if (o[2] >= 1){ px.fillRect(0, t, PW, h); return; } px.save(); px.beginPath(); px.rect(0, t, PW, h); px.clip(); blot(PW / 2, o[1].top + Math.min(PH * .3, o[1].height / 2), Math.hypot(PW / 2, PH) * 1.04, o[2], o[0].s); px.restore(); });
  }

  /* ---- menu bar follows the colour behind it ---- */
  var nav = $('.nav'), bar = $('.nav-prog b'), tone = '';
  function navTone(){
    var y = 34, t = 'light'; for (var i = 0; i < themes.length; i++){ var b = themes[i].getBoundingClientRect(); if (b.top <= y && b.bottom > y){ t = themes[i].dataset.theme; if (themes[i].classList.contains('hero') && t === 'dark') t = 'photo'; } }
    secs.forEach(function(s){ if (s.thru && s.wet) t = s.e.dataset.theme; }); if (t !== tone){ tone = t; nav.dataset.tone = t; }
    nav.classList.toggle('attop', w.scrollY < 40); if (bar) bar.style.transform = 'scaleX(' + (w.scrollY / Math.max(1, root.scrollHeight - w.innerHeight)).toFixed(4) + ')';
  }
  var menu = $('#menu'), burger = $('.burger');
  if (menu && burger){
    var setMenu = function(o){ if (menu.classList.contains('on') === o) return; menu.classList.toggle('on', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Close the menu' : 'Open the menu'); root.classList.toggle('menu-on', o); if (o){ menu.removeAttribute('inert'); N.lock(); } else { menu.setAttribute('inert', ''); N.unlock(); } };
    burger.addEventListener('click', function(){ setMenu(!menu.classList.contains('on')); }); menu.addEventListener('click', function(e){ if (e.target.closest('a')) setMenu(false); });
    d.addEventListener('keydown', function(e){ if (e.key === 'Escape' && menu.classList.contains('on')){ setMenu(false); burger.focus(); } }); w.addEventListener('resize', function(){ if (w.innerWidth > 1100) setMenu(false); });
  }

  /* ---- things that appear as they come into view ---- */
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting || e.boundingClientRect.top < 0){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -10% 0px' });
  $$('[data-rise],[data-split],[data-open]').forEach(function(e){ io.observe(e); });
  var vio = new IntersectionObserver(function(es){ es.forEach(function(e){ var v = e.target; if (e.isIntersecting && !calm){ var p = v.play(); p && p.catch(function(){}); } else v.pause(); }); }, { rootMargin: '120px' });
  $$('video[data-auto]').forEach(function(v){ vio.observe(v); });

  /* sentence that fills in word by word */
  $$('[data-fill]').forEach(function(h){
    (function split(n){ [].slice.call(n.childNodes).forEach(function(c){ if (c.nodeType === 3){ var f = d.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(function(t){ if (!t) return; if (/^\s+$/.test(t)) f.append(' '); else { var s = d.createElement('span'); s.className = 'wd'; s.textContent = t; f.append(s); } }); n.replaceChild(f, c); } else split(c); }); })(h);
    var W = $$('.wd', h); if (!motion) return; function set(p){ W.forEach(function(s, i){ s.style.opacity = .16 + .84 * prog(p * (W.length + 3), i, i + 3); }); } set(0);
    ST.create({ trigger: h, start: 'top 82%', end: 'bottom 45%', onUpdate: function(t){ set(t.progress); }, onRefresh: function(t){ set(t.progress); } });
  });

  /* strip of facts: speed and direction follow the scroll */
  var strips = $$('.marquee').map(function(m){ var t = $('.mq', m), set = t.firstElementChild; for (var i = 0; i < 3; i++){ var c = set.cloneNode(true); c.setAttribute('aria-hidden', 'true'); t.appendChild(c); } return { m: m, t: t, s: set, x: 0, dir: -1, v: true }; });
  strips.forEach(function(s){ new IntersectionObserver(function(e){ s.v = e[0].isIntersecting; }).observe(s.m); });
  var lastY = w.scrollY;

  /* lines that light up one at a time */
  var lit = $$('.lines').map(function(o){ return $$('li', o); });
  function lightLines(){ var y = w.innerHeight * .56; lit.forEach(function(li){ var k = -1; li.forEach(function(e, i){ if (e.getBoundingClientRect().top < y) k = i; }); if (li.at === k) return; li.at = k; li.forEach(function(e, i){ e.classList.toggle('cur', motion ? i === k : true); }); }); }

  /* services: card on the left stays, text on the right moves */
  var pil = $('.pillars'), pls = pil ? $$('.pl', pil) : [], pAt = -1, stick = pil && $('.pl-stick', pil), plist = pil && $('.pl-list', pil);
  function pillars(){
    if (!pls.length) return; var y = w.innerHeight * (small() ? .6 : .5), k = 0; pls.forEach(function(e, i){ if (e.getBoundingClientRect().top <= y) k = i; });
    if (k !== pAt){ pAt = k; var a = pls[k], nm = $('.pn', pil), pr = $('.pp', pil); [[nm, a.dataset.name], [pr, a.dataset.price]].forEach(function(q){ if (!q[0]) return; q[0].textContent = q[1]; q[0].classList.remove('flip'); void q[0].offsetWidth; q[0].classList.add('flip'); }); $$('.psteps li', pil).forEach(function(e, i){ e.classList.toggle('cur', i === k); }); $$('.pnav a').forEach(function(e, i){ e.classList.toggle('cur', i === k); }); }
    if (small()){ var cut = Math.max(0, stick.getBoundingClientRect().bottom + 6 - plist.getBoundingClientRect().top), c = cut ? 'inset(' + Math.round(cut) + 'px -20px 0 -20px)' : ''; if (plist.__c !== c){ plist.__c = c; plist.style.clipPath = c; } } else if (plist.__c){ plist.__c = ''; plist.style.clipPath = ''; }
  }

  /* pinned run: steps on the left, photo wall on the right */
  $$('.run').forEach(function(r){
    var st = $$('.beats li', r), n = st.length, story = $('.col.mid', r), til = $$('.tile', story), sides = $$('.col.side', r), no = $('.no b', r), nm = $('.nm b', r), line = $('.draw path.on', r), dot = $$('.draw circle', r), k = -1, wall = $('.wall', r), len = line ? line.getTotalLength() : 0;
    if (line){ line.style.strokeDasharray = len; line.style.strokeDashoffset = motion ? len : 0; }
    function mark(i){ if (i === k) return; k = i; st.forEach(function(e, j){ e.classList.toggle('cur', j === i); }); til.forEach(function(e, j){ e.classList.toggle('cur', j === i); }); dot.forEach(function(e, j){ e.classList.toggle('on', j <= i); }); no.textContent = i + 1; nm.textContent = st[i].dataset.name; [no, nm].forEach(function(e){ e.classList.remove('flip'); void e.offsetWidth; e.classList.add('flip'); }); }
    function put(p){
      var f = clamp(0, n - 1, p * n - .5), i = Math.floor(f), u = i + soft(prog(f - i, .25, .75)); mark(Math.round(u));
      var h = wall.clientHeight, a = til[Math.floor(u)], b = til[Math.min(n - 1, Math.floor(u) + 1)], ya = a.offsetTop + a.offsetHeight / 2, yb = b.offsetTop + b.offsetHeight / 2; story.style.transform = 'translate3d(0,' + (h / 2 - (ya + (yb - ya) * (u - Math.floor(u)))).toFixed(1) + 'px,0)';
      sides.forEach(function(s, j){ var extra = Math.max(0, s.scrollHeight - h), q = j % 2 ? 1 - p : p; s.style.transform = 'translate3d(0,' + (-extra * q).toFixed(1) + 'px,0)'; });
      if (line) line.style.strokeDashoffset = len * (1 - u / (n - 1));
    }
    put(0); if (!motion) return; ST.create({ trigger: r, start: 'top top', end: 'bottom bottom', onUpdate: function(t){ put(t.progress); }, onRefresh: function(t){ put(t.progress); } });
    st.forEach(function(e, i){ e.addEventListener('click', function(){ var b = r.getBoundingClientRect(); N.go(b.top + w.scrollY + (b.height - w.innerHeight) * (i + .5) / n); }); });
  });

  /* numbers that count up */
  var cio = new IntersectionObserver(function(es){ es.forEach(function(e){ if (!e.isIntersecting) return; cio.unobserve(e.target); count(e.target); }); }, { threshold: .4 });
  function count(el){ var t = el.dataset.t || el.textContent, m = t.match(/^([^\d]*)([\d,.]+)(.*)$/); if (!m || !motion) return; var end = parseFloat(m[2].replace(/,/g, '')), dp = (m[2].split('.')[1] || '').length, cm = /,/.test(m[2]), o = { v: 0 }, keep = el.innerHTML; G.to(o, { v: end, duration: 1.5, ease: 'power3.out', onUpdate: function(){ var s = o.v.toFixed(dp); if (cm) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); el.textContent = m[1] + s + m[3]; }, onComplete: function(){ el.innerHTML = keep; } }); }
  $$('[data-count]').forEach(function(e){ cio.observe(e); });

  /* people list with one big picture */
  $$('.people').forEach(function(s){
    var row = $$('.prow', s), im = $$('.pstage figure', s), at = -1, t, vis = false, own = false;
    function go(i){ at = i; row.forEach(function(e, k){ e.classList.toggle('cur', k === i); e.setAttribute('aria-pressed', k === i); }); im.forEach(function(e, k){ e.classList.toggle('cur', k === i); }); s.classList.remove('play'); void s.offsetWidth; clearTimeout(t); if (vis && motion && !own){ s.classList.add('play'); t = setTimeout(function(){ go((at + 1) % row.length); }, 5000); } }
    row.forEach(function(e, i){ e.addEventListener('click', function(){ own = true; go(i); }); if (fine) e.addEventListener('mouseenter', function(){ if (at !== i){ own = true; go(i); } }); });
    new IntersectionObserver(function(e){ vis = e[0].isIntersecting; go(Math.max(0, at)); }, { threshold: .3 }).observe(s); go(0);
  });

  /* big ring: captions change in the middle, then we go through it */
  $$('.wheel').forEach(function(s){
    var li = $$('.wcap li', s), slot = $('.slot', s), n = li.length, at = -1, box = $('.wcap', s);
    function go(i){ if (i === at) return; if (at > -1) N.waveAt = performance.now(); at = i; li.forEach(function(e, k){ e.classList.toggle('cur', k === i); e.classList.toggle('was', k < i); }); }
    go(0); if (!motion) return;
    ST.create({ trigger: $('.wpin', s), start: 'top top', end: 'bottom bottom', onUpdate: put, onRefresh: put });
    function put(t){ var p = t.progress; go(Math.min(n - 1, Math.floor(prog(p, 0, .8) * n * .999))); var dv = soft(prog(p, .82, 1)); slot.dataset.dive = dv.toFixed(4); box.style.opacity = 1 - prog(p, .82, .88); }
  });
  $$('.endring').forEach(function(e){ if (!motion) return; ST.create({ trigger: e.closest('.end'), start: 'top bottom', end: 'bottom top', onUpdate: function(t){ var p = t.progress; e.style.setProperty('--rot', (-30 + p * 150).toFixed(1) + 'deg'); e.style.setProperty('--rs', (1 + 1.6 * Math.pow(1 - prog(p, 0, .42), 3)).toFixed(3)); } }); });
  if (fine && motion) $$('.round-cta').forEach(function(b){ b.addEventListener('pointermove', function(e){ var r = b.getBoundingClientRect(); G.to(b, { x: (e.clientX - r.left - r.width / 2) * .35, y: (e.clientY - r.top - r.height / 2) * .35, duration: .6, ease: 'power3.out', overwrite: true }); }); b.addEventListener('pointerleave', function(){ G.to(b, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1,.4)', overwrite: true }); }); });
  function word(){ $$('.bigword').forEach(function(e){ var s = e.firstElementChild; s.style.fontSize = '100px'; var k = s.getBoundingClientRect().width; if (k) s.style.fontSize = (100 * e.clientWidth / k * .985).toFixed(1) + 'px'; }); }

  /* rows you drag sideways */
  $$('.reel').forEach(function(r){
    var t = $('.track', r), b = $('.rbar i', r), down = false, x0, s0, moved = 0, v = 0, lx;
    function upd(){ var m = t.scrollWidth - t.clientWidth; r.classList.toggle('fits', m < 8); if (b){ var k = t.clientWidth / t.scrollWidth; b.style.width = k * 100 + '%'; b.style.left = (m > 0 ? t.scrollLeft / m : 0) * (1 - k) * 100 + '%'; } }
    t.addEventListener('scroll', upd, { passive: true }); w.addEventListener('resize', upd); upd(); setTimeout(upd, 800);
    $$('[data-by]', r).forEach(function(q){ q.addEventListener('click', function(){ var c = t.firstElementChild.getBoundingClientRect().width; t.scrollBy({ left: +q.dataset.by * c * 1.05, behavior: calm ? 'auto' : 'smooth' }); }); });
    if (!fine) return;
    t.addEventListener('pointerdown', function(e){ if (e.button) return; down = true; x0 = lx = e.clientX; s0 = t.scrollLeft; moved = 0; v = 0; }); w.addEventListener('pointermove', function(e){ if (!down) return; moved = Math.max(moved, Math.abs(e.clientX - x0)); if (moved > 5) t.classList.add('drag'); v = e.clientX - lx; lx = e.clientX; t.scrollLeft = s0 - (e.clientX - x0); });
    w.addEventListener('pointerup', function(){ if (!down) return; down = false; setTimeout(function(){ t.classList.remove('drag'); }, 30); if (motion && Math.abs(v) > 2){ var o = { v: v * 1.6 }; G.to(o, { v: 0, duration: .9, ease: 'power2.out', onUpdate: function(){ if (!down) t.scrollLeft -= o.v; } }); } });
    t.addEventListener('click', function(e){ if (moved > 5){ e.preventDefault(); e.stopPropagation(); } }, true); t.addEventListener('dragstart', function(e){ e.preventDefault(); });
  });

  /* before and after */
  $$('.ba').forEach(function(b){
    var i = $('input', b), f = $('.frame', b), used = false; function set(v){ f.style.setProperty('--x', v + '%'); } i.addEventListener('input', function(){ used = true; set(i.value); }); set(50);
    if (motion) ST.create({ trigger: f, start: 'top 70%', once: true, onEnter: function(){ var o = { v: 50 }; G.timeline({ onUpdate: function(){ if (!used){ i.value = o.v; set(o.v); } } }).to(o, { v: 78, duration: .9, ease: 'power2.inOut' }).to(o, { v: 26, duration: 1.2, ease: 'power2.inOut' }).to(o, { v: 50, duration: .9, ease: 'power2.inOut' }); } });
  });

  /* pictures and films open large */
  var pop, from;
  function shut(){ if (!pop || !pop.classList.contains('on')) return; pop.classList.remove('on'); var v = $('video', pop); v && v.pause(); N.unlock(); from && from.focus({ preventScroll: true }); setTimeout(function(){ if (!pop.classList.contains('on')) $('.pop-in', pop).innerHTML = ''; }, 450); }
  d.addEventListener('click', function(e){
    var b = e.target.closest('[data-zoom],[data-play]'); if (!b) return; var src = b.dataset.play || b.dataset.zoom; if (!src) return; from = b;
    if (!pop){ pop = d.createElement('div'); pop.className = 'pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.innerHTML = '<button type="button" class="px" aria-label="Close"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 2l14 14M16 2 2 16"/></svg></button><div class="pop-in"></div>'; body.appendChild(pop); pop.addEventListener('click', function(q){ if (!q.target.closest('video')) shut(); }); d.addEventListener('keydown', function(q){ if (q.key === 'Escape') shut(); }); }
    var box = $('.pop-in', pop), say = b.dataset.say || '', m; pop.setAttribute('aria-label', say || 'Picture'); box.innerHTML = '';
    if (b.dataset.play){ m = d.createElement('video'); m.src = src; m.controls = true; m.playsInline = true; m.autoplay = true; m.loop = true; } else { m = new Image(); m.src = src; m.alt = say; }
    box.appendChild(m); if (say){ var c = d.createElement('p'); c.textContent = say; box.appendChild(c); } void pop.offsetWidth; pop.classList.add('on'); N.lock(); $('.px', pop).focus({ preventScroll: true }); if (b.dataset.play){ var p = m.play(); p && p.catch(function(){}); }
  });

  /* product pictures */
  $$('.shots').forEach(function(o){ var im = $$('.shot-main img', o), th = $$('.thumbs button', o), box = $('.shot-main', o), at = 0; function go(i){ at = (i + im.length) % im.length; im.forEach(function(e, k){ e.classList.toggle('cur', k === at); }); th.forEach(function(e, k){ e.classList.toggle('cur', k === at); e.setAttribute('aria-pressed', k === at); }); box.dataset.zoom = im[at].src; box.dataset.say = im[at].alt; } th.forEach(function(e, i){ e.addEventListener('click', function(){ go(i); }); }); $$('[data-go]', d).forEach(function(e){ e.addEventListener('click', function(){ go(+e.dataset.go); o.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }); }); var tx = 0; box.addEventListener('touchstart', function(e){ tx = e.touches[0].clientX; }, { passive: true }); box.addEventListener('touchend', function(e){ var k = e.changedTouches[0].clientX - tx; if (Math.abs(k) > 40){ e.preventDefault(); go(at + (k < 0 ? 1 : -1)); } }); go(0); });

  /* message form: opens WhatsApp with everything filled in */
  $$('.ask form').forEach(function(f){
    function bad(i){ var k = i.required && !i.value.trim() || (i.type === 'tel' && i.value.trim() && i.value.replace(/\D/g, '').length < 9); i.closest('label').classList.toggle('bad', !!k); i.setAttribute('aria-invalid', !!k); return k; }
    $$('input', f).forEach(function(i){ i.addEventListener('input', function(){ if (i.closest('label').classList.contains('bad')) bad(i); }); });
    f.addEventListener('submit', function(e){ e.preventDefault(); var wrong = $$('input', f).filter(bad); if (wrong.length){ wrong[0].focus(); return; } var T = ['Hi 9NERS!']; $$('input,select,textarea', f).forEach(function(i){ if (i.value.trim()) T.push(i.closest('label').querySelector('span').textContent.replace('*', '').trim().replace(/\?$/, '') + ': ' + i.value.trim()); }); w.open('https://wa.me/60167565222?text=' + encodeURIComponent(T.join('\n')), '_blank', 'noopener'); });
  });

  /* ---- opening ---- */
  var ld = $('.loader'), hero = $('.hero');
  function ready(){ body.classList.add('ready'); if (hero){ setTimeout(function(){ hero.classList.add('in'); $$('.stats dd', hero).forEach(count); }, 60); } L && L.start(); if (location.hash) setTimeout(function(){ jump(decodeURIComponent(location.hash.slice(1))); }, 350); }
  function opening(){
    var pics = $$('.lcard', ld), num = $('.lnum', ld), bar2 = $('.lbar b', ld), face = $('.hero-media', d), last = pics[pics.length - 1], tl, dead = false;
    try { sessionStorage.setItem('nine3', '1'); } catch (e) {}
    L && L.stop(); ld.classList.add('on');
    function done(){ if (dead) return; dead = true; ld.remove(); root.classList.remove('loading'); }
    var W = w.innerWidth, H = w.innerHeight, ch = small() ? Math.min(W * .74, H * .44) : Math.min(H * .54, 540), cw = ch * .8;
    pics.forEach(function(p){ G.set(p, { width: cw, height: ch, xPercent: -50, yPercent: -50, left: '50%', top: '50%', y: H * .5 + ch, rotation: (Math.random() - .5) * 46, scale: 1.2, borderRadius: 14 }); });
    var o = { v: 0 }, n = pics.length, step = .23; tl = G.timeline(); tl.to(o, { v: 100, duration: .3 + n * step + .35, ease: 'power1.inOut', onUpdate: function(){ num.textContent = Math.round(o.v); bar2.style.transform = 'scaleX(' + o.v / 100 + ')'; } }, .15);
    pics.forEach(function(p, i){ var z = p === last; tl.to(p, { y: z ? 0 : (Math.random() - .5) * 26, x: z ? 0 : (Math.random() - .5) * 46, rotation: z ? -2 : (Math.random() - .5) * 13, scale: 1, duration: 1.05, ease: 'expo.out' }, .3 + i * step); });
    var at = .3 + n * step + .75; tl.add(function(){ ld.classList.add('off'); }, at);
    pics.slice(0, -1).forEach(function(p, i){ tl.to(p, { y: H * .5 + ch * 1.2, rotation: (Math.random() - .5) * 60, duration: .8, ease: 'power3.in' }, at + i * .03); });
    tl.to(last, { width: W, height: H, rotation: 0, borderRadius: 0, duration: 1.15, ease: 'expo.inOut' }, at); tl.add(ready, at + .55); tl.add(done, at + 1.2);
    setTimeout(function(){ if (!dead){ tl.kill(); ready(); done(); } }, 7000);
  }
  if (ld && motion && root.classList.contains('loading')){ var hi = $('.lcard:last-child img', ld); Promise.race([hi && hi.decode ? hi.decode().catch(function(){}) : Promise.resolve(), new Promise(function(r){ setTimeout(r, 2500); })]).then(opening); }
  else { root.classList.remove('loading'); ld && ld.remove(); ready(); }

  /* ---- one loop for everything ---- */
  var prev = performance.now();
  function tick(){
    var now = performance.now(), dt = Math.min(.05, (now - prev) / 1000), y = w.scrollY, v = y - lastY; prev = now; lastY = y;
    paint(); navTone(); lightLines(); pillars();
    strips.forEach(function(s){ if (!s.v || calm) return; if (Math.abs(v) > 1) s.dir = v > 0 ? -1 : 1; s.x += (s.dir * 46 + -v * 5) * dt; var k = s.s.offsetWidth; if (k){ if (s.x < -k) s.x += k; if (s.x > 0) s.x -= k; } s.t.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,0,0)'; });
    N.drops && N.drops(now);
  }
  paintSize(); word(); w.addEventListener('resize', function(){ paintSize(); word(); }); d.fonts && d.fonts.ready.then(function(){ word(); ST && ST.refresh(); });
  if (G) G.ticker.add(tick); else (function f(){ tick(); requestAnimationFrame(f); })();
  if (ST){ var hh = body.scrollHeight, tm; new ResizeObserver(function(){ if (Math.abs(body.scrollHeight - hh) < 3) return; hh = body.scrollHeight; clearTimeout(tm); tm = setTimeout(function(){ ST.refresh(); }, 250); }).observe(body); }
})();
