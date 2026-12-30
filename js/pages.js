/* 9NERS shared page behaviour: the marquees, the photo that follows the cursor on a list,
   the before/after handle and the closing tagline. All of it is optional per page: each
   piece looks for its own markup and stops if the page does not use it. */
(function(){
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* marquees: every [data-mq] set carries its speed in px/s, so rows of different
     widths drift at the same pace and stay in step when the window is resized */
  function sizeMarquees(){
    var sets = document.querySelectorAll('[data-mq]');
    for (var i = 0; i < sets.length; i++){
      var s = sets[i], sp = parseFloat(s.getAttribute('data-mq')) || 60;
      if (s.scrollWidth > 0) s.style.animationDuration = (s.scrollWidth / sp) + 's';
    }
  }

  /* a list where the photo of the hovered row follows the pointer */
  function initFloat(){
    var fl = document.querySelector('.svc-float');
    if (!fl || !matchMedia('(hover:hover) and (pointer:fine)').matches || reduced) return;
    var scope = fl.closest('section') || document.body;
    var imgs = fl.querySelectorAll('img'), tx = 0, ty = 0, cx = 0, cy = 0, raf = null, on = false;
    function tick(){
      cx += (tx - cx) * .16; cy += (ty - cy) * .16;
      fl.style.left = cx + 'px'; fl.style.top = cy + 'px';
      if (on || Math.abs(tx - cx) > .5 || Math.abs(ty - cy) > .5) raf = requestAnimationFrame(tick); else raf = null;
    }
    scope.addEventListener('mousemove', function(e){
      tx = e.clientX + 60; ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    var rows = scope.querySelectorAll('.svc-row');
    for (var i = 0; i < rows.length; i++){
      (function(row){
        row.addEventListener('mouseenter', function(e){
          var n = +row.getAttribute('data-img');
          for (var k = 0; k < imgs.length; k++) imgs[k].classList.toggle('on', k === n);
          if (!on){ cx = e.clientX + 60; cy = e.clientY; }
          on = true; fl.classList.add('on');
        });
        row.addEventListener('mouseleave', function(){ on = false; fl.classList.remove('on'); });
      })(rows[i]);
    }
  }

  /* before / after: the range input is invisible and covers the frame */
  function initBA(){
    var frame = document.getElementById('baFrame'); if (!frame) return;
    var range = frame.querySelector('.ba-range'); if (!range) return;
    range.addEventListener('input', function(){ frame.style.setProperty('--p', this.value + '%'); });
    if (reduced || !('IntersectionObserver' in window)) return;
    var wiggled = false;
    new IntersectionObserver(function(entries, obs){
      if (!entries[0].isIntersecting || wiggled) return;
      wiggled = true; obs.disconnect();
      var t0 = null;
      function step(ts){
        if (!t0) t0 = ts;
        var t = Math.min(1, (ts - t0) / 1400);
        var p = 50 + Math.sin(t * Math.PI * 2) * 6 * (1 - t);
        frame.style.setProperty('--p', p + '%'); range.value = p;
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }, {threshold: .5}).observe(frame);
  }

  /* the closing tagline fills the column: one line on a desktop, two stacked on a phone.
     Measured with a Range so the width is the real text, and against the wrap's CONTENT
     width, otherwise the 24px side padding counts as usable space and the last word clips. */
  function initTagline(){
    var band = document.querySelector('.tag-band'); if (!band) return;
    var wrap = band.querySelector('.wrap'), inner = band.querySelector('.tb-in'),
        lines = band.querySelectorAll('.tb-line'), rng = document.createRange();
    if (!wrap || !inner || !lines.length) return;
    function textWidth(el){ rng.selectNodeContents(el); return rng.getBoundingClientRect().width; }
    return function fit(){
      var cs = getComputedStyle(wrap);
      var w = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (!(w > 0)) return;
      inner.style.fontSize = '';
      for (var i = 0; i < lines.length; i++) lines[i].style.fontSize = '';
      if (getComputedStyle(lines[0]).display === 'block'){
        for (var j = 0; j < lines.length; j++){
          var el = lines[j], fs = parseFloat(getComputedStyle(el).fontSize), tw = textWidth(el);
          if (tw > 0) el.style.fontSize = (fs * w / tw * .97) + 'px';
        }
      } else {
        var f0 = parseFloat(getComputedStyle(inner).fontSize), iw = textWidth(inner);
        if (iw > 0) inner.style.fontSize = (f0 * w / iw * .98) + 'px';
      }
    };
  }

  /* stage photos: the section holds while the page scroll pulls each photo across the last one.
     A leaning pane slides in from the right and its photo is counter-moved, so the photo itself
     stands still and only the edge travels. Transforms only, nothing repaints. */
  function initStage(){
    var box = document.querySelector('.gm'); if (!box) return;
    var stage = box.querySelector('.gm-stage'), frame = box.querySelector('.gm-frame'), blade = box.querySelector('.gm-blade');
    var panes = [].slice.call(box.querySelectorAll('.gm-pane')), n = panes.length;
    if (!stage || !frame || !blade || n < 2) return;
    /* reduced motion keeps the plain layout: both photos side by side */
    if (reduced || !('IntersectionObserver' in window)) return;
    box.classList.add('gm-on');

    var LEAN = 12, TAN = Math.tan(LEAN * Math.PI / 180), HOLD = .65, PULL = 1;
    var total = HOLD * n + PULL * (n - 1);                      /* hold, pull, hold, pull, hold */
    function pullStart(i){ return i * HOLD + (i - 1) * PULL; }  /* photo i starts to cross */
    function clamp(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }
    function ease(v){ return .5 - Math.cos(Math.PI * v) / 2; }

    var W = 0, H = 0, top = 68, vh = 0, frameY = 0, len = 1, raf = null, near = false, last = [];
    /* small screens: the longer text reads below the photos instead of crowding the stage */
    var more = box.querySelector('.gm-more'), head = box.querySelector('.gm-head'), small = matchMedia('(max-width:900px),(max-height:760px)');
    function place(){
      if (!more || !head) return;
      if (small.matches){ if (more.parentNode === head) box.parentNode.insertBefore(more, box.nextSibling); }
      else if (more.parentNode !== head) head.appendChild(more);
    }
    function measure(){
      place();
      box.style.setProperty('--gh', stage.offsetHeight + 'px');
      W = frame.clientWidth; H = frame.clientHeight; vh = innerHeight;
      top = parseFloat(getComputedStyle(stage).top) || 0;
      frameY = frame.getBoundingClientRect().top - stage.getBoundingClientRect().top;
      len = Math.max(1, box.offsetHeight - stage.offsetHeight);
      last = [];
    }
    function put(i, e, away){
      var key = e.toFixed(4) + '|' + away.toFixed(4);
      if (last[i] === key) return; last[i] = key;
      var p = panes[i], inn = p.firstElementChild, shift = -away * W * .1;
      p.style.visibility = e > 0 ? 'visible' : 'hidden';
      if (e >= 1){ p.style.transform = 'none'; inn.style.transform = shift ? 'translate3d(' + shift + 'px,0,0)' : 'none'; return; }
      var x = W * .2 + (1 - e) * (W + H * TAN);
      p.style.transform = 'translate3d(' + x + 'px,0,0) skewX(-' + LEAN + 'deg)';
      inn.style.transform = 'skewX(' + LEAN + 'deg) translate3d(' + -x + 'px,0,0)';
    }
    function draw(){
      var y = box.getBoundingClientRect().top, u = clamp((top - y) / len) * total, from = vh * .88, to = top + frameY + vh * .04;
      var e = [], i, moving = -1;
      e[0] = y <= top ? 1 : ease(clamp((from - (y + frameY)) / Math.max(1, from - to)));
      for (i = 1; i < n; i++) e[i] = ease(clamp((u - pullStart(i)) / PULL));
      for (i = 0; i < n; i++){
        put(i, e[i], i < n - 1 ? Math.max(0, e[i + 1] - .2) / .8 : 0);
        if (e[i] > 0 && e[i] < 1) moving = i;
      }
      blade.style.visibility = moving < 0 ? 'hidden' : 'visible';
      if (moving >= 0) blade.style.transform = 'translate3d(' + (W * .2 + (1 - e[moving]) * (W + H * TAN)) + 'px,0,0) skewX(-' + LEAN + 'deg)';
    }
    function loop(){ draw(); raf = near ? requestAnimationFrame(loop) : null; }

    new IntersectionObserver(function(es){
      near = es[es.length - 1].isIntersecting;
      if (near && !raf){ measure(); raf = requestAnimationFrame(loop); }
    }, {rootMargin: '10% 0px'}).observe(box);
    /* the waiting photos are clipped, so the browser would only fetch them mid-pull */
    var pre = new IntersectionObserver(function(es){
      if (!es.some(function(x){ return x.isIntersecting; })) return;
      pre.disconnect();
      panes.forEach(function(p){ var m = p.querySelector('img'); m.loading = 'eager'; if (m.decode) m.decode().catch(function(){}); });
    }, {rootMargin: '1400px 0px'});
    pre.observe(box);

    addEventListener('resize', function(){ measure(); draw(); });
    measure(); draw();
  }

  function start(){
    var fitTagline = initTagline();
    function relayout(){ sizeMarquees(); if (fitTagline) fitTagline(); }
    relayout(); initFloat(); initBA(); initStage();
    addEventListener('resize', relayout);
    addEventListener('load', relayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
