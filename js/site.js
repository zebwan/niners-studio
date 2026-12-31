/* 9NERS Detailing Studio. All page behaviour. Needs gsap, ScrollTrigger, CustomEase, SplitText, Lenis. */
(function(){
  'use strict';
  var d = document, w = window, root = d.documentElement, body = d.body;
  var $ = function(s, c){ return (c || d).querySelector(s); };
  var $$ = function(s, c){ return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var big = function(){ return w.innerWidth >= 992; };
  var clamp = function(a, b, v){ return Math.max(a, Math.min(b, v)); };
  var G = w.gsap, ST = w.ScrollTrigger;
  if (G){ G.registerPlugin(ST, w.CustomEase, w.SplitText); w.CustomEase.create('nine', '.625,.05,0,1'); G.defaults({ duration: .7, ease: 'nine' }); ST.config({ ignoreMobileResize: true }); }
  var motion = !!G && !calm;

  /* smooth scroll */
  var lenis = null;
  if (motion && w.Lenis){
    lenis = new w.Lenis({ lerp: .165, wheelMultiplier: 1.25 });
    lenis.on('scroll', ST.update);
    G.ticker.add(function(t){ lenis.raf(t * 1000); });
    G.ticker.lagSmoothing(0);
    w.__lenis = lenis;
  }
  var locks = 0;
  function lock(){ if (++locks === 1){ d.documentElement.classList.add('locked'); lenis && lenis.stop(); } }
  function unlock(){ if (locks && --locks === 0){ d.documentElement.classList.remove('locked'); lenis && lenis.start(); } }
  w.NINE = w.NINE || {}; w.NINE.lock = lock; w.NINE.unlock = unlock;

  /* page in / out */
  function enter(){ body.classList.remove('enter', 'leave'); }
  requestAnimationFrame(function(){ requestAnimationFrame(enter); }); setTimeout(enter, 400);
  w.addEventListener('pageshow', function(e){ if (e.persisted){ enter(); } });
  d.addEventListener('click', function(e){
    var a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (a.target === '_blank' || a.hasAttribute('download') || a.origin !== location.origin) return;
    var same = a.pathname === location.pathname && a.search === location.search;
    if (a.hash && same){
      var t = $(decodeURIComponent(a.hash)); if (!t) return;
      e.preventDefault(); closeMenu(); goTo(t); history.replaceState(null, '', a.hash); return;
    }
    if (same){ e.preventDefault(); closeMenu(); goTo(0); return; }
    if (calm) return;
    e.preventDefault(); body.classList.add('leave'); setTimeout(function(){ location.href = a.href; }, 380);
  });
  function goTo(t){
    if (lenis) lenis.scrollTo(t, { offset: t ? -bar.offsetHeight - 24 : 0, duration: 1.1 });
    else if (t) t.scrollIntoView(); else w.scrollTo(0, 0);
  }

  /* menu colour follows the section behind it */
  var nav = $('.nav'), bar = $('.bar');
  var themed = $$('[data-tone]');
  function tone(){
    if (!bar) return; var y = bar.offsetHeight / 2, pick = null;
    for (var i = 0; i < themed.length; i++){ var r = themed[i].getBoundingClientRect(); if (r.top <= y && r.bottom > y) pick = themed[i].getAttribute('data-tone'); }
    pick = pick || 'light';
    if (!bar.classList.contains(pick)){ bar.classList.remove('dark', 'light'); bar.classList.add(pick); }
  }
  /* the bar gets its background once the page is under way, so headings never run into the logo */
  var lead = $('.hero, .open');
  function solid(){ var on = lead ? lead.getBoundingClientRect().bottom < 90 : w.scrollY > 24; nav.classList.toggle('solid', on); }
  w.addEventListener('scroll', solid, { passive: true }); w.addEventListener('resize', solid); solid();
  w.addEventListener('scroll', tone, { passive: true }); w.addEventListener('resize', tone); tone();

  /* phone menu */
  var panel = $('.panel'), burger = $('.burger');
  function openMenu(){ if (panel.classList.contains('on')) return; panel.classList.add('on'); panel.removeAttribute('inert'); burger.setAttribute('aria-expanded', 'true'); lock(); var v = $('video', panel); v && v.play().catch(function(){}); $('.x', panel).focus({ preventScroll: true }); }
  function closeMenu(){ if (!panel || !panel.classList.contains('on')) return; panel.classList.remove('on'); panel.setAttribute('inert', ''); burger.setAttribute('aria-expanded', 'false'); unlock(); var v = $('video', panel); v && v.pause(); }
  if (panel){ burger.addEventListener('click', openMenu); $('.x', panel).addEventListener('click', closeMenu); matchMedia('(min-width:992px)').addEventListener('change', closeMenu); }

  /* videos only run while they are on screen */
  if ('IntersectionObserver' in w){
    var vio = new IntersectionObserver(function(es){ es.forEach(function(e){ var v = e.target; if (e.isIntersecting && !calm) v.play().catch(function(){}); else v.pause(); }); }, { rootMargin: '15% 0px' });
    $$('video[data-auto]').forEach(function(v){ v.muted = true; vio.observe(v); });
  }

  /* pop-up for videos and pictures */
  var box = null, boxFrom = null;
  function openBox(src, kind, alt, from){
    if (!box){
      box = d.createElement('div'); box.className = 'box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      box.innerHTML = '<div class="box-bg"></div><div class="box-in"></div><button class="x" type="button" aria-label="Close"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 2l14 14M16 2L2 16"/></svg></button>';
      body.appendChild(box);
      $('.box-bg', box).addEventListener('click', closeBox); $('.x', box).addEventListener('click', closeBox);
    }
    boxFrom = from; var n = $('.box-in', box); n.innerHTML = '';
    var m = d.createElement(kind); m.src = src;
    if (kind === 'video'){ m.controls = true; m.playsInline = true; m.autoplay = true; } else m.alt = alt || '';
    n.appendChild(m); box.setAttribute('aria-label', alt || 'Video');
    void box.offsetWidth; box.classList.add('on'); lock(); $('.x', box).focus({ preventScroll: true });
  }
  function closeBox(){ if (!box || !box.classList.contains('on')) return; box.classList.remove('on'); unlock(); setTimeout(function(){ if (!box.classList.contains('on')) $('.box-in', box).innerHTML = ''; }, 700); boxFrom && boxFrom.focus({ preventScroll: true }); }
  d.addEventListener('click', function(e){
    var b = e.target.closest('[data-play],[data-zoom]'); if (!b) return; e.preventDefault();
    if (b.hasAttribute('data-play')) openBox(b.getAttribute('data-play'), 'video', b.getAttribute('data-say'), b); else openBox(b.getAttribute('data-zoom'), 'img', b.getAttribute('data-say'), b);
  });
  d.addEventListener('keydown', function(e){ if (e.key === 'Escape'){ closeBox(); closeMenu(); } });

  /* picture sequence drawn on a canvas */
  function sequence(cv, tall){
    var n = +(tall ? cv.dataset.tallFrames : cv.dataset.frames), src = tall ? cv.dataset.tall : cv.dataset.src, fit = cv.dataset.fit || 'cover', x = cv.getContext('2d'), pics = [], now = 0, next = 0, off = false, onFirst = null, fx = !tall && cv.dataset.x ? +cv.dataset.x : .5, dead = false;
    function url(i){ return src + ('0000' + (i + 1)).slice(-5) + '.webp'; }
    function size(){ var r = Math.min(w.devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * r), H = Math.round(cv.clientHeight * r); if (W && H && (cv.width !== W || cv.height !== H)){ cv.width = W; cv.height = H; } draw(); }
    function near(i){ if (pics[i]) return pics[i]; for (var k = 1; k < n; k++){ if (pics[i - k]) return pics[i - k]; if (pics[i + k]) return pics[i + k]; } }
    function draw(){ var p = near(now); if (dead || !p || !cv.width) return; var s = (fit === 'cover' ? Math.max : Math.min)(cv.width / p.width, cv.height / p.height), W = p.width * s, H = p.height * s; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(p, (cv.width - W) * fx, (cv.height - H) / 2, W, H); }
    function load(i, cb){ if (pics[i]) return cb && cb(); var im = new Image(); im.onload = function(){ pics[i] = im; if (Math.abs(i - now) < 6) draw(); cb && cb(); }; im.onerror = function(){ cb && cb(); }; im.src = url(i); }
    function pump(){ if (off || dead || next >= n) return; load(next++, pump); }
    size(); load(0, function(){ size(); onFirst && onFirst(); load(n - 1); for (var k = 0; k < 4; k++) pump(); });
    w.addEventListener('resize', size);
    return { set: function(p){ var i = Math.round(clamp(0, 1, p) * (n - 1)); if (i !== now){ now = i; draw(); } }, first: function(f){ onFirst = f; }, size: size, kill: function(){ dead = true; w.removeEventListener('resize', size); } };
  }

  /* opening screen: the car drives out of the workshop with the scroll; on a computer it then shrinks into the first picture of the list */
  var hero = $('.hero');
  if (hero){
    var cv = $('canvas', hero), still = $('.still', hero), ins = $$('[data-in]', hero);
    var seen = false; try { seen = sessionStorage.getItem('nine_in') === '1'; sessionStorage.setItem('nine_in', '1'); } catch (e) {}
    ins.forEach(function(el, i){ el.style.setProperty('--d', (.2 + i * .08) + 's'); });
    var quick = seen || !motion || !big() || w.scrollY > 40;
    if (!quick) nav.classList.add('away');
    setTimeout(function(){ hero.classList.add('ready'); nav.classList.remove('away'); setTimeout(fadeOut, 1000); }, quick ? 60 : 900);
    var fadeOut = function(){};
    if (motion && cv){
      var film = function(tall){
        var seq = sequence(cv, tall); seq.first(function(){ still.style.visibility = 'hidden'; });
        ST.create({ trigger: hero, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: function(s){ seq.set(s.progress); } });
        fadeOut = function(){ ins.forEach(function(el){ el.style.transition = 'none'; });
          G.fromTo(ins, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: '-1.2em', ease: 'none', immediateRender: false, scrollTrigger: { trigger: hero, start: 'top top', end: tall ? '+=30%' : '+=18%', scrub: true } }); };
        if (hero.classList.contains('ready') && quick) fadeOut();
        return seq;
      };
      G.matchMedia().add({ up: '(max-width:991px) and (orientation:portrait)', side: '(max-width:991px) and (orientation:landscape)' }, function(c){
        var seq = film(c.conditions.up); return function(){ seq.kill(); still.style.visibility = ''; };
      });
      G.matchMedia().add('(min-width:992px)', function(){
        var seq = film(false);
        var pick = $('.pick'), fly = $('.fly'); if (!pick || !fly) return;
        var card = $('div', fly), slot = $('.stick', pick), ease = G.parseEase('nine');
        function put(p){
          if (p <= .001){ fly.classList.remove('on'); G.set(cv, { autoAlpha: 1 }); return; }
          if (p >= .999){ fly.classList.remove('on'); G.set(cv, { autoAlpha: 0 }); return; }
          var e = ease(p), r = slot.getBoundingClientRect(), rad = parseFloat(getComputedStyle(slot.firstElementChild).borderTopLeftRadius) || 12, mix = G.utils.interpolate;
          fly.classList.add('on');
          G.set(cv, { autoAlpha: p >= .04 ? 0 : 1 - p / .04 });
          G.set(card, { x: mix(0, r.left, e), y: mix(0, r.top, e), width: mix(w.innerWidth, r.width, e), height: mix(w.innerHeight, r.height, e), borderRadius: mix(0, rad, e), opacity: p > .88 ? 1 - (p - .88) / .12 : 1 });
        }
        var t = ST.create({ trigger: pick, start: 'top bottom', end: 'top -10%', scrub: 1, onUpdate: function(s){ put(s.progress); }, onRefresh: function(s){ put(s.progress); } });
        return function(){ seq.kill(); fly.classList.remove('on'); still.style.visibility = ''; };
      });
    }
  }

  /* treatment list: the line nearest the middle is the active one */
  $$('.pick').forEach(function(p){
    var li = $$('li', p), pics = $$('.stick>div', p), at = -1;
    function run(){
      var y = w.innerHeight * .55, best = 0, gap = 1e9;
      li.forEach(function(el, i){ var r = el.getBoundingClientRect(), g = Math.abs(r.top + r.height / 2 - y); if (g < gap){ gap = g; best = i; } });
      if (best === at) return; var was = at; at = best;
      li.forEach(function(el, i){ el.classList.toggle('on', i === best); });
      pics.forEach(function(el, i){ el.style.zIndex = i === best ? 2 : i === was ? 1 : 0; if (i === best || i === was) el.classList.add('on'); else el.classList.remove('on'); });
      if (motion && was > -1) G.fromTo(pics[best], { opacity: 0 }, { opacity: 1, duration: .5, ease: 'power2.out', overwrite: true, onComplete: function(){ pics.forEach(function(el, i){ if (i !== at) el.classList.remove('on'); }); } });
    }
    w.addEventListener('scroll', run, { passive: true }); w.addEventListener('resize', run); run();
  });

  /* phone and tablet: every treatment is its own row, the photo opens up as it comes in */
  if (motion) G.matchMedia().add('(max-width:991px)', function(){
    $$('.pick li').forEach(function(el){
      G.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', once: true } })
        .fromTo($('.im', el), { clipPath: 'inset(0% 0% 100% 0% round 8px)' }, { clipPath: 'inset(0% 0% 0% 0% round 8px)', duration: .9, ease: 'nine' })
        .fromTo($('.im img', el), { scale: 1.25 }, { scale: 1, duration: 1.1, ease: 'nine' }, 0)
        .fromTo($('.tx', el), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out' }, .1);
    });
  });

  /* gentle drift on pictures: data-drift="from,to" */
  if (motion) G.matchMedia().add({ all: '(min-width:1px)', small: '(max-width:767px)' }, function(c){
    $$('[data-drift]').forEach(function(el){
      if (c.conditions.small && el.hasAttribute('data-drift-off')) return;
      var v = el.dataset.drift.split(','), t = el.closest('[data-drift-in]') || el.parentNode;
      G.fromTo(el, { yPercent: +v[0] }, { yPercent: +v[1], ease: 'none', scrollTrigger: { trigger: t, start: el.dataset.driftStart || 'clamp(top bottom)', end: 'clamp(bottom top)', scrub: el.dataset.driftScrub ? +el.dataset.driftScrub : true } });
    });
  });

  /* card sliders */
  $$('[data-slider]').forEach(function(s){
    var t = $('.track', s), fill = $('.sl-bar i', s), pv = $('[data-prev]', s), nx = $('[data-next]', s), nv = $('.sl-nav', s);
    function step(){ var a = t.children[0], b = t.children[1]; return b ? b.offsetLeft - a.offsetLeft : t.clientWidth; }
    function sync(){ var m = t.scrollWidth - t.clientWidth; nv.style.display = m < 8 ? 'none' : ''; var p = m > 0 ? t.scrollLeft / m : 1, v = t.clientWidth / t.scrollWidth; fill.style.width = (v + (1 - v) * p) * 100 + '%'; pv.classList.toggle('is-off', t.scrollLeft < 6); nx.classList.toggle('is-off', t.scrollLeft > m - 6); }
    function slide(to){ if (!motion){ t.scrollLeft = to; return; } t.style.scrollSnapType = 'none'; G.to(t, { scrollLeft: clamp(0, t.scrollWidth - t.clientWidth, to), duration: .55, ease: 'nine', overwrite: true, onComplete: function(){ t.style.scrollSnapType = ''; } }); }
    pv.addEventListener('click', function(){ slide((Math.round(t.scrollLeft / step()) - 1) * step()); });
    nx.addEventListener('click', function(){ slide((Math.round(t.scrollLeft / step()) + 1) * step()); });
    drag(t, function(dx, st){ t.scrollLeft = st - dx; }, function(){ return t.scrollLeft; }, function(v){ slide(Math.round((t.scrollLeft - v * 160) / step()) * step()); });
    t.addEventListener('scroll', sync, { passive: true }); w.addEventListener('resize', sync); w.addEventListener('load', sync); sync();
  });
  function drag(el, move, start, end){
    var on = false, x0 = 0, s0 = 0, far = false, lx = 0, lt = 0, v = 0;
    el.addEventListener('pointerdown', function(e){ if (e.pointerType !== 'mouse' || e.button) return; on = true; far = false; x0 = lx = e.clientX; s0 = start(); lt = e.timeStamp; v = 0; });
    w.addEventListener('pointermove', function(e){ if (!on) return; var dx = e.clientX - x0; if (!far && Math.abs(dx) > 5){ far = true; el.classList.add('drag'); } if (far){ var dt = e.timeStamp - lt; if (dt > 0) v = (e.clientX - lx) / dt; lx = e.clientX; lt = e.timeStamp; move(dx, s0); } });
    w.addEventListener('pointerup', function(){ if (!on) return; on = false; if (far){ end && end(v); setTimeout(function(){ el.classList.remove('drag'); }, 30); } });
    el.addEventListener('click', function(e){ if (far){ e.preventDefault(); e.stopPropagation(); far = false; } }, true);
    el.addEventListener('dragstart', function(e){ e.preventDefault(); });
  }

  /* before / after */
  $$('.ba .frame').forEach(function(f){
    var r = $('input', f), touched = false;
    function set(v){ f.style.setProperty('--x', v + '%'); }
    r.addEventListener('input', function(){ touched = true; G && G.killTweensOf(r); set(r.value); });
    if (motion) ST.create({ trigger: f, start: 'top 65%', once: true, onEnter: function(){ if (touched) return; var o = { v: 50 }; G.timeline({ onUpdate: function(){ if (!touched){ r.value = o.v; set(o.v); } } }).to(o, { v: 78, duration: .9 }).to(o, { v: 24, duration: 1.2 }).to(o, { v: 50, duration: .9 }); } });
  });

  /* moving strips: run on their own, faster with the scroll, can be dragged */
  $$('.strip').forEach(function(s){
    var run = $('.run', s), set = $('.set', s), dir = s.dataset.dir === 'right' ? 1 : -1, sec = +s.dataset.sec || 40, x = 0, push = 0, held = false, live = false, W = 0;
    var c = set.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('a,button', c).forEach(function(a){ a.tabIndex = -1; }); run.appendChild(c);
    var c2 = c.cloneNode(true); run.appendChild(c2);
    function size(){ W = set.getBoundingClientRect().width; } size(); w.addEventListener('resize', size); w.addEventListener('load', size);
    function put(){ if (!W) return; x = ((x % W) - W) % W; run.style.transform = 'translate3d(' + x + 'px,0,0)'; }
    if (dir > 0) x = -W; put();
    if ('IntersectionObserver' in w) new IntersectionObserver(function(e){ live = e[0].isIntersecting; if (live && !W) size(); }, { rootMargin: '20%' }).observe(s); else live = true;
    drag(s, function(dx, st){ held = true; x = st + dx; put(); }, function(){ return x; }, function(v){ held = false; push = v * 16; });
    /* finger drag */
    var tx = 0, ty = 0, ts = 0, tl = 0, tt = 0, tv = 0, side = null;
    s.addEventListener('touchstart', function(e){ var t = e.touches[0]; tx = tl = t.clientX; ty = t.clientY; ts = x; tt = e.timeStamp; tv = 0; side = null; }, { passive: true });
    s.addEventListener('touchmove', function(e){ var t = e.touches[0]; if (side === null) side = Math.abs(t.clientX - tx) > Math.abs(t.clientY - ty); if (!side) return; held = true; var dt = e.timeStamp - tt; if (dt > 0) tv = (t.clientX - tl) / dt; tl = t.clientX; tt = e.timeStamp; x = ts + t.clientX - tx; put(); }, { passive: true });
    s.addEventListener('touchend', function(){ if (held){ held = false; push = tv * 16; } });
    if (motion) G.ticker.add(function(t, dt){ if (!live || held) return; var k = Math.min(dt, 50) / 1000; push *= Math.pow(.05, k); x += dir * W / sec * k + push; put(); });
  });

  /* the line that draws itself down a dark section */
  $$('.trail').forEach(function(t){
    var wrap = $('.draw', t), pts = wrap && wrap.dataset.pts; if (!pts) return;
    pts = pts.split(' ').map(function(p){ return p.split(',').map(Number); });
    var svg = $('svg.route', wrap), path = $('path', svg), pin = $('.pinhead', wrap), len = 0, a = $('[data-run]', pin), prog = 0;
    var from = a ? +a.dataset.from : 0, to = a ? +a.dataset.to : 0;
    function build(){ var W = wrap.clientWidth, H = wrap.clientHeight; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.height = H + 'px'; path.setAttribute('d', 'M' + pts.map(function(p){ return (p[0] * W).toFixed(1) + ' ' + (p[1] * H).toFixed(1); }).join('L')); len = path.getTotalLength(); path.style.strokeDasharray = len; put(motion ? prog : 1); }
    function put(p){ prog = p; path.style.strokeDashoffset = len * (1 - p); var q = path.getPointAtLength(len * p); pin.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)'; pin.classList.toggle('flip', q.x < 200); if (a){ var v = Math.round(from + (to - from) * p); a.textContent = a.dataset.plain ? v : v.toLocaleString('en-US') + (p > .995 ? a.dataset.end || '' : ''); } }
    build(); if (!motion) return;
    ST.addEventListener('refreshInit', build);
    ST.create({ trigger: t, start: 'clamp(top center)', end: 'clamp(bottom center)', scrub: true, onUpdate: function(s){ put(s.progress); }, onRefresh: function(s){ put(s.progress); } });
    G.fromTo(pin.children, { autoAlpha: 0, scale: .4 }, { autoAlpha: 1, scale: 1, duration: 3, stagger: .22, scrollTrigger: { trigger: t, start: 'top 50%', end: 'top 30%', scrub: .6 } });
  });

  /* words come into focus with the scroll */
  if (motion) $$('[data-words]').forEach(function(h){
    var sp = new w.SplitText(h, { type: 'words' });
    G.fromTo(sp.words, { autoAlpha: 0, y: '.6em', filter: 'blur(16px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', stagger: .04, ease: 'none', scrollTrigger: { trigger: h, start: 'top 88%', end: 'top 56%', scrub: true } });
  });

  /* forest finale */
  $$('.end').forEach(function(e){
    var ln = $('.ln', e);
    if (ln){ for (var i = 0; i < 50; i++) ln.appendChild(d.createElement('i')); }
    if (!motion) return;
    var tall = $('.tall', e);
    G.fromTo($$('.lay.back,.lay.left', e), { yPercent: 0 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: tall, start: 'top bottom', end: 'bottom top', scrub: true } });
    G.matchMedia().add('(min-width:992px)', function(){
      G.fromTo($('.big>*', e), { yPercent: 0 }, { yPercent: 30, ease: 'none', scrollTrigger: { trigger: tall, start: 'top bottom', end: 'bottom top', scrub: true } });
      var L = $$('i', ln); ST.create({ trigger: e, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: function(s){ var n = Math.round(s.progress * 50); L.forEach(function(x, k){ x.classList.toggle('on', k < n); }); } });
    });
  });

  /* footer slides out from under the page */
  if (motion) G.matchMedia().add('(min-width:992px)', function(){
    $$('.foot').forEach(function(f){
      G.timeline({ scrollTrigger: { trigger: f, start: 'clamp(top bottom)', end: 'clamp(top top)', scrub: true } }).from($('.in', f), { yPercent: -25, ease: 'none' }).from($('.cover', f), { opacity: 1, ease: 'none' }, '<');
    });
  });

  /* extra page parts register themselves here */
  w.NINE.ctx = { $: $, $$: $$, G: G, ST: ST, motion: motion, calm: calm, big: big, clamp: clamp, sequence: sequence, drag: drag, lenis: lenis, bar: bar, goTo: goTo };
  (w.NINE.queue || []).forEach(function(f){ f(w.NINE.ctx); });
  w.addEventListener('load', function(){ ST && ST.refresh(); tone(); });
  d.fonts && d.fonts.ready && d.fonts.ready.then(function(){ ST && ST.refresh(); });
  /* late arrivals (Instagram posts, maps) change the page length: measure again */
  if (ST && 'ResizeObserver' in w){ var H = 0, rt; new ResizeObserver(function(){ var h = $('main').offsetHeight; if (Math.abs(h - H) < 4) return; H = h; clearTimeout(rt); rt = setTimeout(function(){ ST.refresh(); tone(); }, 200); }).observe($('main')); }
})();
