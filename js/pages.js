/* parts used on the inner pages; site.js runs these once it is ready */
(function(){
  'use strict';
  window.NINE = window.NINE || {}; window.NINE.queue = window.NINE.queue || [];
  window.NINE.queue.push(function(c){
    var $ = c.$, $$ = c.$$, G = c.G, ST = c.ST, w = window, d = document, clamp = c.clamp, motion = c.motion;

    /* opening picture shrinks to a card */
    $$('.open').forEach(function(o){
      if (!motion) return;
      G.matchMedia().add('(min-width:992px)', function(){
        var m = $('.media', o), slot = $('.slot', o), pin = $('.pin', o);
        function r(){ var a = slot.getBoundingClientRect(), b = pin.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, W: b.width, H: b.height }; }
        ST.create({ trigger: o, start: 'top top', end: 'bottom bottom', scrub: .7, onRefresh: go, onUpdate: go });
        var cur = { p: 0 };
        function draw(){ var q = r(), p = cur.p; G.set(m, { x: q.x * p, y: q.y * p, width: q.W + (q.w - q.W) * p, height: q.H + (q.h - q.H) * p, borderRadius: 8 * p }); m.style.setProperty('--sh', 1 - p); m.classList.toggle('small', p > .7); }
        function go(s){ G.to(cur, { p: s.progress, duration: .7, ease: 'power3.out', overwrite: true, onUpdate: draw }); }
        return function(){ G.set(m, { clearProps: 'all' }); };
      });
    });

    /* picture seen through giant words */
    $$('.peek').forEach(function(s){
      var cv = $('canvas', s); if (!cv) return;
      var x = cv.getContext('2d'), word = cv.dataset.word, bg = cv.dataset.bg, pic = $('.layer .fill', s), txt = $('.txt', s), W, H, fs, r, fx = 0, fy = 0, cur = 0;
      function font(k){ return '600 ' + k + 'px "Instrument Sans",Arial,sans-serif'; }
      function size(){
        r = Math.min(w.devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W) return; cv.width = W * r; cv.height = H * r;
        x.font = font(100); try { x.letterSpacing = '-4px'; } catch (e) {} fs = Math.min(W * .86 / x.measureText(word).width * 100, H * .9);
        /* find the thickest bit of a letter near the middle, so the zoom ends fully inside it */
        var o = d.createElement('canvas'), k = 400 / W; o.width = 400; o.height = Math.ceil(H * k); var q = o.getContext('2d', { willReadFrequently: true });
        q.font = font(fs * k); try { q.letterSpacing = -.04 * fs * k + 'px'; } catch (e) {} q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(word, 200, o.height / 2);
        var a = q.getImageData(0, 0, 400, o.height).data, best = -1e9; function on(i, j){ return i >= 0 && j >= 0 && i < 400 && j < o.height && a[(j * 400 + i) * 4 + 3] > 200; }
        for (var j = 0; j < o.height; j += 1) for (var i = 60; i < 340; i += 1){ if (!on(i, j)) continue; var t = 0; while (t < 24 && on(i - t, j) && on(i + t, j) && on(i, j - t) && on(i, j + t) && on(i - t, j - t) && on(i + t, j + t) && on(i - t, j + t) && on(i + t, j - t)) t++; var v = t * 12 - Math.abs(i - 200) * .35 - Math.abs(j - o.height / 2) * .2; if (v > best){ best = v; fx = i / k - W / 2; fy = j / k - H / 2; } }
      }
      function draw(z, shift){
        if (!W) return; x.setTransform(r, 0, 0, r, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); if (z > 190) return;
        x.fillStyle = bg; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out';
        var px = W / 2 + fx * (1 - shift), py = H / 2 + fy * (1 - shift); x.translate(px, py); x.scale(z, z); x.translate(-fx, -fy);
        x.font = font(fs); try { x.letterSpacing = -.04 * fs + 'px'; } catch (e) {} x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, 0, 0);
      }
      function put(p){
        cur = p; if (!motion || !c.big()){ draw(1, 0); return; }
        var q = clamp(0, 1, p / .58), z = 1 + 199 * Math.pow(q, 2.35); draw(z, Math.min(1, q * 1.4));
        G.set(pic, { scale: 1.08 - .08 * p });
        var a = clamp(0, 1, (p - .5) / .16), y = p < .66 ? 32 * (1 - a) : -18 * (p - .66) / .34; G.set(txt, { autoAlpha: a, y: y + 'vh' }); $('.shade', s).style.background = p > .5 ? '#000a' : '#0000';
      }
      function again(){ G && G.set([pic, txt], { clearProps: 'all' }); size(); put(cur); }
      (d.fonts && d.fonts.load ? d.fonts.load('600 100px "Instrument Sans"') : Promise.resolve()).then(again); again(); w.addEventListener('resize', again);
      if (motion) ST.create({ trigger: s, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: function(t){ put(t.progress); }, onRefresh: function(t){ put(t.progress); } });
    });

    /* founders: the first photo drifts down while the rest passes */
    if (motion) G.matchMedia().add('(min-width:992px)', function(){ $$('.duo').forEach(function(k){ var a = $('.left', k); G.to(a, { y: function(){ return Math.max(0, k.offsetHeight - a.offsetHeight) * .72; }, ease: 'none', scrollTrigger: { trigger: k, start: 'top bottom', end: 'bottom top', scrub: 1.6, invalidateOnRefresh: true } }); }); });

    /* steps that play one after another */
    $$('.steps').forEach(function(s){
      var li = $$('li', s), v = $$('.views>*', s), at = -1, run = null, seen = false, picked = false;
      function go(i, user){
        if (i === at && !user) return; at = i; run && run.kill();
        li.forEach(function(e, k){ e.classList.toggle('on', k === i); $('button', e).setAttribute('aria-expanded', k === i); G && G.set($('.bar1 i', e), { scaleX: k === i && (picked || !motion) ? 1 : 0 }); });
        v.forEach(function(e, k){ e.classList.toggle('on', k === i % v.length); });
        if (motion && !picked) run = G.fromTo($('.bar1 i', li[i]), { scaleX: 0 }, { scaleX: 1, duration: 5, ease: 'none', paused: !seen, onComplete: function(){ go((at + 1) % li.length); } });
      }
      li.forEach(function(e, i){ $('button', e).addEventListener('click', function(){ picked = true; go(i, true); }); });
      go(0); if (motion) ST.create({ trigger: s, start: 'top 75%', end: 'bottom 25%', onToggle: function(t){ seen = t.isActive; run && run.paused(!seen); } });
    });

    /* dial: ticks draw in, then light up one by one */
    $$('.dial svg').forEach(function(v){
      var n = 31, NS = 'http://www.w3.org/2000/svg', on = [], i = 0, go = false, t;
      for (var k = 0; k < n; k++){ var a = Math.PI - (k + .5) * Math.PI / n, C = Math.cos(a), S = Math.sin(a); ['#dedbe0', '#ff6faf'].forEach(function(col, j){ var l = d.createElementNS(NS, 'line'); l.setAttribute('x1', 460 + C * 380); l.setAttribute('y1', 10 + S * 380); l.setAttribute('x2', 460 + C * (j ? 442 : 430)); l.setAttribute('y2', 10 + S * (j ? 442 : 430)); l.setAttribute('stroke', col); l.setAttribute('stroke-width', 6); var len = j ? 62 : 50; l.style.strokeDasharray = len; l.style.strokeDashoffset = motion ? len : 0; if (j){ l.style.strokeDashoffset = motion ? len : (k < 16 ? 0 : len); on.push(l); } else l.classList.add('base'); v.appendChild(l); }); }
      if (!motion) return;
      ST.create({ trigger: v, start: 'top 80%', once: true, onEnter: function(){ G.to($$('.base', v), { strokeDashoffset: 0, duration: .28, stagger: 1.1 / n, ease: 'power2.out' }); } });
      function tick(){ if (!go) return; if (i < n){ G.to(on[i++], { strokeDashoffset: 0, duration: .4, ease: 'none' }); t = setTimeout(tick, 420); } else { i = 0; G.to(on.slice().reverse(), { strokeDashoffset: 62, duration: .22, stagger: .025, onComplete: function(){ t = setTimeout(tick, 500); } }); } }
      ST.create({ trigger: v, start: 'top 80%', end: 'bottom top', onToggle: function(s){ go = s.isActive; clearTimeout(t); if (go) t = setTimeout(tick, 600); } });
    });

    /* pills that open into cards */
    $$('.pills').forEach(function(s){
      var li = $$('li', s), v = $$('.views>*', s), at = 0;
      function fit(now){ li.forEach(function(e, i){ var b = $('button', e), k = $('.bd', e), open = i === at; if (now) e.style.transition = 'none'; e.classList.toggle('on', open); b.setAttribute('aria-expanded', open); e.style.width = (open ? Math.max(b.offsetWidth, k.offsetWidth) : b.offsetWidth) + 'px'; e.style.height = (open ? b.offsetHeight + k.offsetHeight : b.offsetHeight) + 'px'; if (now){ void e.offsetWidth; e.style.transition = ''; } }); v.forEach(function(e, i){ e.classList.toggle('on', i === at); }); }
      li.forEach(function(e, i){ $('button', e).addEventListener('click', function(){ at = i; fit(); }); }); fit(true); w.addEventListener('resize', function(){ fit(true); }); d.fonts && d.fonts.ready.then(function(){ fit(true); });
    });

    /* can that turns with the scroll, and its points */
    $$('.spots').forEach(function(s){
      var hot = $$('.hot', s), sheet = $('.sheet'), at = 0, from;
      if (motion && c.big()){
        var seq = c.sequence($('canvas', s)), bar = $('.prog i', s);
        ST.create({ trigger: s, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: function(t){ var p = t.progress; seq.set(p); bar.style.width = p * 100 + '%'; var g = p > .62 ? 2 : p > .16 ? 1 : 0; hot.forEach(function(h){ h.classList.toggle('on', +h.dataset.g === g); }); } });
      } else { hot.forEach(function(h){ h.classList.add('on'); }); if (c.big()) c.sequence($('canvas', s)); }
      if (!sheet) return;
      var im = $$('.md img', sheet), tx = $('.tx p', sheet), dots = $('.dots', sheet); hot.forEach(function(){ dots.appendChild(d.createElement('i')); });
      function show(i){ at = (i + hot.length) % hot.length; im.forEach(function(e, k){ e.classList.toggle('on', k === at % im.length); }); $$('i', dots).forEach(function(e, k){ e.classList.toggle('on', k === at); }); if (G && motion) G.fromTo(tx, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .5 }); tx.textContent = hot[at].dataset.say; }
      function shut(){ if (!sheet.classList.contains('on')) return; sheet.classList.remove('on'); sheet.setAttribute('inert', ''); w.NINE.unlock(); from && from.focus({ preventScroll: true }); }
      hot.forEach(function(h, i){ h.addEventListener('click', function(){ from = h; show(i); sheet.removeAttribute('inert'); sheet.classList.add('on'); w.NINE.lock(); $('.x', sheet).focus({ preventScroll: true }); }); });
      $('.x', sheet).addEventListener('click', shut); $('.bk', sheet).addEventListener('click', shut); $('[data-b]', sheet).addEventListener('click', function(){ show(at - 1); }); $('[data-n]', sheet).addEventListener('click', function(){ show(at + 1); });
      d.addEventListener('keydown', function(e){ if (e.key === 'Escape') shut(); });
    });

    /* can on the product page turns by itself and with a drag */
    $$('.prod canvas').forEach(function(cv){
      if (!c.big()) return; var seq = c.sequence(cv), p = 0, held = false, live = true; cv.style.cursor = 'grab';
      c.drag(cv, function(dx, st){ held = true; p = st + dx / 520; seq.set(((p % 1) + 1) % 1); }, function(){ return p; }, function(){ held = false; });
      new IntersectionObserver(function(e){ live = e[0].isIntersecting; }).observe(cv);
      if (motion) G.ticker.add(function(t, dt){ if (held || !live) return; p += Math.min(dt, 50) / 9000; seq.set(p % 1); });
    });

    /* list with a side menu and live search */
    $$('.specs-in').forEach(function(s){
      var sec = $$('.spec', s), a = $$('.side li a', s), inp = $('.side input', s), none = $('.side .none', s), hold = 0;
      function mark(){ if (Date.now() < hold) return; var y = w.innerHeight * .35, best = null; sec.forEach(function(e){ if (e.hidden) return; if (e.getBoundingClientRect().top <= y) best = e; }); set((best || sec[0]).id); }
      function set(id){ a.forEach(function(e){ var on = e.hash === '#' + id; if (on && !e.classList.contains('on') && !c.big()){ var u = e.closest('ul'); u.scrollTo({ left: e.parentNode.offsetLeft - 24, behavior: 'smooth' }); } e.classList.toggle('on', on); }); }
      if (a.length && sec.length && a[0].hash){ w.addEventListener('scroll', mark, { passive: true }); mark(); a.forEach(function(e){ e.addEventListener('click', function(){ hold = Date.now() + 1200; set(e.hash.slice(1)); }); }); }
      if (!inp) return;
      var rows = []; $$('[data-find]', s).forEach(function(e){ rows.push({ e: e, t: e.textContent, h: e.innerHTML }); });
      inp.addEventListener('input', function(){
        var q = inp.value.trim().toLowerCase(), hit = 0;
        rows.forEach(function(r){ var i = q ? r.t.toLowerCase().indexOf(q) : -1; r.e.innerHTML = r.h; if (i > -1 && !r.e.children.length){ r.e.textContent = ''; r.e.append(r.t.slice(0, i)); var m = d.createElement('mark'); m.textContent = r.t.slice(i, i + q.length); r.e.append(m, r.t.slice(i + q.length)); } r.on = !q || i > -1; });
        sec.forEach(function(e){ var ok = rows.some(function(r){ return r.on && e.contains(r.e); }); if (ok) hit++; if (e.hidden !== !ok){ e.hidden = !ok; if (ok && motion) G.fromTo(e, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .4 }); } });
        if (none) none.hidden = hit > 0; ST && ST.refresh();
      });
    });

    /* order page pictures */
    $$('.order').forEach(function(o){
      var im = $$('.slides img', o), num = $('.num b', o), opt = $$('.opt', o), at = 0, box = $('.slides', o);
      function go(i){ at = (i + im.length) % im.length; im.forEach(function(e, k){ e.classList.toggle('on', k === at); }); num.textContent = at + 1; opt.forEach(function(e){ var on = +e.dataset.go === at; e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); }); box.dataset.zoom = im[at].src; box.dataset.say = im[at].alt; }
      $('[data-prev]', o).addEventListener('click', function(e){ e.stopPropagation(); go(at - 1); }); $('[data-next]', o).addEventListener('click', function(e){ e.stopPropagation(); go(at + 1); });
      opt.forEach(function(e){ e.addEventListener('click', function(){ go(+e.dataset.go); if (!c.big()) c.goTo(0); }); });
      c.drag(box, function(){}, function(){ return 0; }, function(v){ if (Math.abs(v) > .05) go(at + (v < 0 ? 1 : -1)); });
      var tx = 0; box.addEventListener('touchstart', function(e){ tx = e.touches[0].clientX; }, { passive: true }); box.addEventListener('touchend', function(e){ var k = e.changedTouches[0].clientX - tx; if (Math.abs(k) > 40) go(at + (k < 0 ? 1 : -1)); }); go(0);
    });

    /* message form: opens WhatsApp with everything filled in */
    $$('.ask form').forEach(function(f){
      function bad(i){ var k = i.required && !i.value.trim() || (i.type === 'tel' && i.value.trim() && i.value.replace(/\D/g, '').length < 9); i.closest('label').classList.toggle('bad', !!k); i.setAttribute('aria-invalid', !!k); return k; }
      $$('input', f).forEach(function(i){ i.addEventListener('input', function(){ if (i.closest('label').classList.contains('bad')) bad(i); }); });
      f.addEventListener('submit', function(e){
        e.preventDefault(); var wrong = $$('input', f).filter(bad); if (wrong.length){ wrong[0].focus(); return; }
        var L = ['Hi 9NERS!']; $$('input,select,textarea', f).forEach(function(i){ if (i.value.trim()) L.push(i.closest('label').querySelector('span').textContent.replace('*', '').trim().replace(/\?$/, '') + ': ' + i.value.trim()); });
        w.open('https://wa.me/60167565222?text=' + encodeURIComponent(L.join('\n')), '_blank', 'noopener');
      });
    });
  });
})();
