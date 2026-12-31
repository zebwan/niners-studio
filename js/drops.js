/* Water drops that fly together into shapes as the page scrolls.
   Every element with class "slot" is a place the drops gather: data-shape says what they make there.
   3D (WebGL) when the browser has it, a lighter flat drawing when it does not. The page never waits for either. */
(function(){
  'use strict';
  var w = window, d = document, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = d.getElementById('drops'), slots = [].slice.call(d.querySelectorAll('.slot'));
  if (!cv || !slots.length) return;
  function clamp(a, b, v){ return v < a ? a : v > b ? b : v; }
  function prog(v, a, b){ return clamp(0, 1, (v - a) / (b - a)); }
  function soft(t){ return t * t * (3 - 2 * t); }
  function inout(t){ return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function mix(a, b, t){ return a + (b - a) * t; }
  var R = Math.random, small = function(){ return w.innerWidth <= 900; };

  /* ---- drawing surface ---- */
  var gl = null;
  if (!/[?&]flat\b/.test(location.search)) try { gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch (e) {}
  var cores = navigator.hardwareConcurrency || 8, N = gl ? (small() ? 7000 : cores <= 4 ? 9000 : 14000) : (small() ? 1100 : 2000);
  var ctx = gl ? null : cv.getContext('2d');
  d.documentElement.dataset.drops = gl ? '3d' : 'flat';
  var SZ = gl ? 1 : Math.sqrt(14000 / N) * .62;

  /* ---- colours ---- */
  function hex(h){ return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }
  var C = { pink: hex('#ff6faf'), deep: hex('#e0327f'), pale: hex('#ffc4dd'), clear: hex('#c3d6e2'), sky: hex('#93b0c2'), ink: hex('#1d1b22'), plum: hex('#6b1f49') };
  function pick(list){ var r = R(), s = 0; for (var i = 0; i < list.length; i += 2){ s += list[i + 1]; if (r <= s) return C[list[i]]; } return C[list[0]]; }
  var WATER = ['pink', .3, 'pale', .2, 'clear', .26, 'sky', .1, 'deep', .11, 'ink', .03];

  var rnd = new Float32Array(N * 4); for (var i = 0; i < N * 4; i++) rnd[i] = R();
  function blank(){ return { p: new Float32Array(N * 3), c: new Float32Array(N * 3), s: new Float32Array(N), g: new Float32Array(N), box: [4, 4], rx: 0, ry: 0, sway: 0, spin: 0 }; }
  function put(o, k, x, y, z, c, s, g){ o.p[k * 3] = x; o.p[k * 3 + 1] = y; o.p[k * 3 + 2] = z; o.c[k * 3] = c[0]; o.c[k * 3 + 1] = c[1]; o.c[k * 3 + 2] = c[2]; o.s[k] = s; o.g[k] = g || 0; }
  function onBall(k, n){ var y = 1 - (k + .5) / n * 2, r = Math.sqrt(1 - y * y), t = 2.39996 * k; return [Math.cos(t) * r, y, Math.sin(t) * r]; }

  /* ---- shapes ---- */
  function ball(){
    var o = blank(), out = Math.round(N * .62);
    for (var k = 0; k < N; k++){
      if (k < out){ var v = onBall(k, out), r = 1.8 + (R() < .12 ? .12 * R() : 0); put(o, k, v[0] * r, v[1] * r, v[2] * r, pick(WATER), .8 + R() * .5); }
      else { var u = onBall(Math.floor(R() * 900), 900), q = Math.cbrt(R()) * 1.35; put(o, k, u[0] * q, u[1] * q, u[2] * q, pick(['deep', .5, 'pink', .5]), 1 + R() * .5); }
    }
    o.box = [4, 4]; o.rx = -.25; o.sway = 1; o.spin = .25; return o;
  }
  function far(){ var o = blank(), b = ball(); for (var k = 0; k < N; k++){ var v = onBall(Math.floor(R() * 3000), 3000), q = 4.5 + R() * 6; put(o, k, v[0] * q * 1.5, v[1] * q, v[2] * q * .15, [b.c[k * 3], b.c[k * 3 + 1], b.c[k * 3 + 2]], b.s[k]); } o.rx = -.25; o.sway = 1; o.spin = .25; return o; }
  function dots(draw, W, H){
    var c = d.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d', { willReadFrequently: true }); draw(x, W, H);
    var a = x.getImageData(0, 0, W, H).data, L = []; for (var j = 0; j < H; j++) for (var i = 0; i < W; i++){ var q = (j * W + i) * 4; if (a[q + 3] > 140) L.push(i, j, a[q], a[q + 1], a[q + 2]); }
    return L;
  }
  function picture(img, tall){
    var H = 200, W = Math.round(H * img.naturalWidth / img.naturalHeight), L = dots(function(x){ x.drawImage(img, 0, 0, W, H); }, W, H), n = L.length / 5;
    var x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (var i = 0; i < n; i++){ var a = L[i * 5], b = L[i * 5 + 1]; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; }
    var o = blank(), h = 3.6, u = h / H, bw = (x1 - x0) * u;
    for (var k = 0; k < N; k++){
      var m = Math.floor(R() * n) * 5, px = L[m] + R(), py = L[m + 1] + R(), t = prog(px, x0, x1);
      put(o, k, (px - W / 2) * u, (H / 2 - py) * u, (R() < .5 ? 1 : -1) * Math.sqrt(Math.max(0, 1 - Math.pow(t * 2 - 1, 2))) * bw * .3 * (.7 + R() * .3), [Math.max(.1, L[m + 2] / 255), Math.max(.09, L[m + 3] / 255), Math.max(.12, L[m + 4] / 255)], .75 + R() * .35);
    }
    o.box = [h * W / H, h]; o.flat = 1; return o;
  }
  function font(px){ return '600 ' + px + 'px "Inter Tight","Helvetica Neue",Arial,sans-serif'; }
  function word(t){
    var H = 200, m = d.createElement('canvas').getContext('2d'); m.font = font(200); var tw = m.measureText(t).width * .97, W = Math.ceil(tw + 24);
    var L = dots(function(x){ x.font = font(200); try { x.letterSpacing = '-6px'; } catch (e) {} x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H / 2 + 10); }, W, H), n = L.length / 5, o = blank(), wide = 4.4, u = Math.min(wide / W, 2.5 / H);
    for (var k = 0; k < N; k++){ var q = Math.floor(R() * n) * 5; put(o, k, (L[q] + R() - W / 2) * u, (H / 2 - L[q + 1] - R()) * u, (R() - .5) * .3, pick(['pink', .4, 'deep', .26, 'pale', .1, 'clear', .1, 'sky', .06, 'ink', .08]), (.62 + R() * .5) * clamp(.55, 1.1, u * 90)); }
    o.box = [W * u, H * u * .8]; o.flat = 1; return o;
  }
  function wheel(){
    var o = blank();
    for (var k = 0; k < N; k++){ var a = R() * 6.2832, b = R() * 6.2832, q = .56 * Math.sqrt(R() < .55 ? .75 + R() * .25 : R()), big = R() < .04; if (big) q = .6 + R() * .1; var r = 2.1 + Math.cos(b) * q; put(o, k, Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * q, big ? pick(['clear', .6, 'pale', .4]) : pick(WATER), big ? 1.7 + R() : .8 + R() * .5); }
    o.box = [5.5, 5.5]; o.sway = .35; o.turn = .22; return o;
  }
  /* six or eight round drops with a sign inside each, joined to the 9 in the middle */
  var ICON = {
    wash: 'M12 3c3.500 4.600 6 7.800 6 11a6 6 0 0 1-12 0c0-3.200 2.500-6.400 6-11z',
    polish: 'M4 15.500h16v3.500H4zM6 11.500h12v3H6zM10 4h4v6.500h-4zM14 5h6.500v3H14z',
    coat: 'M12 2.500l1.900 7.600 7.600 1.900-7.600 1.900L12 21.500l-1.900-7.600L2.500 12l7.600-1.900z',
    film: 'M12 2.500l8 3v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6z',
    seat: 'M7 3h6l1.500 10H18a2 2 0 0 1 2 2v2.500H8zM8 19h11v2.500H8z',
    bike: 'M6 12a4.500 4.500 0 1 0 .01 0zM18 12a4.500 4.500 0 1 0 .01 0zM8 8h6l1.500-3H19v2h-2l-1 2 2 3-2 1-2-2.500H10L8 13 6 12z',
    baby: 'M12 2.500a4 4 0 1 1-.01 0zM6 21c0-7 1.500-10.500 6-10.500s6 3.500 6 10.500z',
    glass: 'M7 6h13l1.500 11H2.500zM11.300 17h1.400v3h-1.400z'
  };
  function ring(keys){
    var n = keys.length, o = blank(), line = small(), rad = n > 6 ? .62 : .74, big = 2.35, per = Math.floor(N * .84 / n), k = 0, at = [];
    for (var g = 0; g < n; g++){
      var a = g / n * 6.2832 + 1.5708, cx = line ? (g - (n - 1) / 2) * (n > 6 ? 1.35 : 1.6) : Math.cos(a) * big, cy = line ? 0 : Math.sin(a) * big; at.push([cx, cy]);
      var L = dots(function(x){ x.scale(120 / 24, 120 / 24); x.fill(new Path2D(ICON[keys[g]])); }, 120, 120), m = L.length / 5;
      for (var i = 0; i < per; i++, k++){
        if (i < per * .52){ var v = onBall(i, Math.floor(per * .52)); put(o, k, cx + v[0] * rad, cy + v[1] * rad, v[2] * rad, pick(['clear', .4, 'sky', .2, 'pale', .3, 'pink', .1]), .42 + R() * .2, g); }
        else { var q = Math.floor(R() * m) * 5, s = rad * 1.08 / 120; put(o, k, cx + (L[q] + R() - 60) * s, cy - (L[q + 1] + R() - 60) * s, .1 + (R() - .5) * .16, pick(['deep', .62, 'pink', .38]), .5 + R() * .2, g); }
      }
    }
    var left = N - k, F = line ? null : dots(function(x){ x.font = 'italic 800 70px "Inter Tight",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('9NERS', 120, 42); }, 240, 80), fm = F && F.length / 5;
    for (var j = 0; k < N; j++, k++){
      if (!line && j < left * .62){ var q2 = Math.floor(R() * fm) * 5; put(o, k, (F[q2] + R() - 120) * .0066, -(F[q2 + 1] + R() - 40) * .0066, 0, pick(['ink', .7, 'plum', .3]), .4, 98); }
      else if (!line){ var h = j % n, e = h / n * 6.2832 + 1.5708, t = mix(.95, big - rad - .1, R()); put(o, k, Math.cos(e) * t + (R() - .5) * .05, Math.sin(e) * t + (R() - .5) * .05, 0, C.sky, .34, 99); }
      else { var t2 = (R() - .5) * (n - 1) * 1.6; put(o, k, t2, (R() - .5) * .04, -.4, C.sky, .3, 99); }
    }
    o.box = line ? [(n - 1) * (n > 6 ? 1.35 : 1.6) + rad * 2.3, rad * 2.5] : [big * 2 + rad * 2.2, big * 2 + rad * 2.2]; o.at = at; o.line = line; o.ring = n; o.flat = 1; return o;
  }

  /* ---- 3D drawing ---- */
  var VS = 'attribute vec3 a0,a1,c0,c1;attribute float s0,s1,g0,g1;attribute vec4 r;uniform float n0,n1,mixv,time,scale,size,shrink,vis,swirl,burst,hi,hiAmt,splash,rot0,rot1,wave,waveOn;uniform vec2 res,pos,mouse;uniform float mr;uniform mat3 turn;varying vec3 col;varying float al;' +
    'vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}' +
    'vec3 place(vec3 p,float g,float n,float a){if(n>0.&&g<50.){float t=g/n*6.283185+1.570796;vec2 c=2.35*vec2(cos(t),sin(t));return vec3(p.xy-c+rz(vec3(c,0.),a).xy,p.z);}if(g>97.5&&g<98.5)return p;return rz(p,a);}' +
    'void main(){float m=clamp((mixv-r.x*.32)/.68,0.,1.);m=m*m*(3.-2.*m);vec3 p=mix(place(a0,g0,n0,rot0),place(a1,g1,n1,rot1),m);float g=mixv<.5?g0:g1;float tr=sin(m*3.14159);' +
    'vec3 wob=vec3(sin(r.w*6.28+time*.6),cos(r.w*4.1+time*.5),sin(r.w*3.4-time*.55));p+=wob*(.018+tr*swirl*(.5+r.y));' +
    'p+=normalize(p+wob*.3+.0001)*burst*(.35+r.y*1.3);' +
    'float on=step(abs(g-hi),.5)*hiAmt;if(splash>0.&&on>.0){float e=clamp((splash-r.x*.35)/.65,0.,1.);p+=wob*sin(3.14159*e)*(1.-e*.5)*(.05+r.y*.16);}' +
    'if(wave>0.&&waveOn>0.){float an=atan(p.y,p.x);float b=pow(.5+.5*cos(an-1.57-wave*6.283),6.);p+=normalize(p)*b*sin(3.14159*wave)*(.05+r.y*.2)*waveOn;}' +
    'vec2 dm=p.xy-mouse;float dd=length(dm);float push=smoothstep(mr,0.,dd)*(1.-tr);p.xy+=dm/(dd+.0001)*push*mr*.5;p.z+=push*mr*.3;' +
    'p=turn*p;float k=20./(20.-p.z);float dim=hiAmt*(1.-step(abs(g-hi),.5))*step(g,50.);col=mix(mix(c0,c1,m),vec3(.90,.90,.93),dim*.55);al=1.;' +
    'vec2 px=pos+vec2(p.x,-p.y)*scale*k;float ps=size*mix(s0,s1,m)*(.6+r.y*.8)*(1.+on*.45)*(1.-dim*.15)*(1.-shrink)*vis*scale*k;gl_PointSize=clamp(ps,0.,140.);gl_Position=vec4(px/res*2.-1.,-p.z/24.,1.);gl_Position.y*=-1.;if(ps<.6)gl_Position=vec4(2.,2.,2.,1.);}';
  var FS = 'precision mediump float;varying vec3 col;varying float al;void main(){vec2 q=gl_PointCoord*2.-1.;float r2=dot(q,q);if(r2>1.)discard;vec3 n=vec3(q.x,-q.y,sqrt(1.-r2));vec3 L=normalize(vec3(-.4,.62,.68));float dif=max(dot(n,L),0.);' +
    'float sp=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),30.);float glow=pow(max(dot(n,normalize(vec3(.45,-.65,.35))),0.),2.);float rim=pow(1.-n.z,2.4);vec3 c=col*(.66+.36*dif)+col*glow*.3+vec3(1.)*glow*.12+sp*.75-rim*col*.16;float a=smoothstep(1.,.78,r2);gl_FragColor=vec4(c*a,a);}';
  var P, U = {}, BUF = {}, rb;
  function build3d(){
    function sh(t, s){ var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    'n0 n1 mixv time scale size shrink vis swirl burst hi hiAmt splash rot0 rot1 wave waveOn res pos mouse mr turn'.split(' ').forEach(function(u){ U[u] = gl.getUniformLocation(P, u); });
    rb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, rnd, gl.STATIC_DRAW); attr('r', rb, 4);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  }
  function attr(n, b, k){ var l = gl.getAttribLocation(P, n); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 0, 0); }
  function load(o){ if (o.b) return o.b; o.b = {}; ['p', 'c', 's', 'g'].forEach(function(k){ o.b[k] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o.b[k]); gl.bufferData(gl.ARRAY_BUFFER, o[k], gl.STATIC_DRAW); }); return o.b; }
  var bound = [null, null];
  function bind(a, b){ [a, b].forEach(function(o, i){ if (bound[i] === o) return; bound[i] = o; var q = load(o); attr('a' + i, q.p, 3); attr('c' + i, q.c, 3); attr('s' + i, q.s, 1); attr('g' + i, q.g, 1); }); }

  /* ---- flat drawing: ready-made drop pictures in a few colours ---- */
  var ink = {};
  function stamp(r, g, b){
    var key = (r * 7 | 0) + '.' + (g * 7 | 0) + '.' + (b * 7 | 0); if (ink[key]) return ink[key];
    var c = d.createElement('canvas'); c.width = c.height = 32; var x = c.getContext('2d'), f = function(m, a){ return 'rgba(' + [r, g, b].map(function(v){ return Math.min(255, Math.round((v * m + (a || 0)) * 255)); }).join(',') + ',1)'; };
    var q = x.createRadialGradient(20, 21, 2, 16, 16, 15); q.addColorStop(0, f(1.08, .1)); q.addColorStop(.6, f(.95)); q.addColorStop(1, f(.72)); x.fillStyle = q; x.beginPath(); x.arc(16, 16, 15, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(11, 10, 3.600, 2.400, -.7, 0, 7); x.fill(); return ink[key] = c;
  }

  /* ---- scene list ---- */
  var SHAPE = {}, LIST = [], ready = false;
  function wait(img){ return new Promise(function(ok){ if (img.complete && img.naturalWidth) return ok(img); img.onload = function(){ ok(img); }; img.onerror = function(){ ok(null); }; }); }
  function make(key){
    if (SHAPE[key]) return Promise.resolve(SHAPE[key]);
    var k = key.split(':'), v = k.slice(1).join(':');
    if (k[0] === 'word') return Promise.resolve(SHAPE[key] = word(v));
    if (k[0] === 'ring') return Promise.resolve(SHAPE[key] = ring(v.split(',')));
    if (k[0] === 'wheel') return Promise.resolve(SHAPE[key] = wheel());
    if (k[0] === 'img'){ var im = new Image(); im.src = v; return wait(im).then(function(i){ return SHAPE[key] = i ? picture(i) : ball(); }); }
    return Promise.resolve(SHAPE[key] = ball());
  }
  function list(){
    LIST = [];
    slots.forEach(function(el){
      if (!el.offsetWidth) return; var many = el.dataset.each ? [].slice.call(d.querySelectorAll(el.dataset.each)) : null, own = el.dataset.range ? d.querySelector(el.dataset.range) : null;
      if (many) many.forEach(function(m, i){ LIST.push({ t: el, m: m, k: m.dataset.shape || el.dataset.shape, hi: i }); });
      else LIST.push({ t: el, m: own, k: el.dataset.shape, hi: -1 });
    });
  }
  var W, H, dpr;
  function size(){ var r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(w.devicePixelRatio || 1, gl ? 1.75 : 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (gl) gl.viewport(0, 0, cv.width, cv.height); }
  function seen(r){ return clamp(0, 1, (Math.min(H, r.bottom) - Math.max(0, r.top)) / Math.max(1, Math.min(H, r.height) * .55)); }
  function fit(r, b){ return Math.min(r.width / b[0], r.height / b[1]); }

  var mouse = { x: -9999, y: -9999, on: false }, fine = matchMedia('(hover:hover) and (pointer:fine)').matches, mr = 0, burst = 0, tapEnd = 0, born = 0, t0 = performance.now(), last = t0, rot = 0, hiWas = -1, splashAt = -9999, spin = 0, turnZ = 0, clean = false, hits = [];
  w.addEventListener('pointermove', function(e){ mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = e.pointerType === 'mouse'; }, { passive: true });
  d.addEventListener('pointerleave', function(){ mouse.on = false; });

  function frame(now){
    if (!ready || d.hidden) return; var dt = Math.min(.05, (now - last) / 1000), time = calm ? 3 : (now - t0) / 1000; last = now;
    var mid = H * .5, n = LIST.length, rc = [], span = [], y = 0, i;
    for (i = 0; i < n; i++){ var e = LIST[i], r = e.t.getBoundingClientRect(), m = e.m ? e.m.getBoundingClientRect() : r, ins = e.m ? 0 : .28 * m.height, a = m.top + ins; rc.push(r); span.push([a, Math.max(a, m.bottom - (e.hi > -1 ? .3 : e.m ? 0 : .28) * m.height)]); if (a <= mid) y = i; }
    var q = 0; if (span[y][0] <= mid && mid > span[y][1] && y < n - 1) q = clamp(0, 1, (mid - span[y][1]) / Math.max(1, span[y + 1][0] - span[y][1]));
    var z = Math.min(n - 1, y + 1), A = LIST[y], B = LIST[z], SA = SHAPE[A.k], SB = SHAPE[B.k], same = A.k === B.k;
    if (calm) q = q < .5 ? 0 : 1;
    var g = inout(q), m1 = same ? 0 : soft(prog(q, .06, .94));
    var near = A.t !== B.t || same ? Math.max(seen(rc[y]) * (1 - g * .999), seen(rc[z]) * g) : seen(rc[y]);
    /* drops fly in once, from far away, at the first gathering place */
    var F0 = SA, F1 = SB, mv = m1, enter = 1;
    if (!calm){ if (!born && seen(rc[0]) > .2 && d.body.classList.contains('ready')) born = now; enter = born ? clamp(0, 1, (now - born) / 2000) : 0; if (y > 0) enter = 1; if (enter < 1){ F0 = SHAPE.far; F1 = SHAPE[LIST[0].k]; mv = inout(enter); if (!born) near = 0; } }
    var ax = rc[y].left + rc[y].width / 2, ay = rc[y].top + rc[y].height / 2, bx = rc[z].left + rc[z].width / 2, by = rc[z].top + rc[z].height / 2;
    var X = mix(ax, bx, g), Y = mix(ay, by, g), S = mix(fit(rc[y], SA.box), fit(rc[z], SB.box), g);
    var dive = +(A.t.dataset.dive || 0) * (1 - g) + +(B.t.dataset.dive || 0) * g; S *= 1 + Math.pow(dive, 1.6) * 4.2;
    var vis = soft(prog(near, 0, .45)) * (same ? 1 : 1 - .45 * Math.sin(Math.PI * q)) * (1 - soft(prog(dive, .86, 1)));

    /* a real photo or film takes over once the drops have settled into it */
    var realA = A.t.querySelector('.real'), realB = B.t.querySelector('.real'), sh = 0;
    if (enter === 1){ if (realA) sh = Math.max(sh, soft(prog(1 - q, .8, 1))); if (realB && A.t !== B.t) sh = Math.max(sh, soft(prog(q, .8, 1))); }
    var hot = realA && q < .2 ? A.t : realB && q > .8 ? B.t : null, over = false;
    if (hot && sh > .9){ var hr = hot.getBoundingClientRect(); over = fine && mouse.on && mouse.x > hr.left + hr.width * .25 && mouse.x < hr.right - hr.width * .25 && mouse.y > hr.top && mouse.y < hr.bottom || now < tapEnd; }
    burst += ((over && !calm ? 1 : 0) - burst) * (1 - Math.pow(.94, dt * 60)); if (burst < .002) burst = 0;
    var open = soft(prog(burst, 0, .35)), shrink = sh * (1 - open);
    slots.forEach(function(s){ var re = s.querySelector('.real'); if (!re) return; var v = s === hot ? sh * (1 - open) : 0; if (re.__v !== v){ re.__v = v; re.style.opacity = v; } });

    /* ring of services: the current one lights up and turns to the side the text is on */
    var hiA = SA.ring && enter === 1 ? 1 - m1 : 0, hiB = SB.ring && !same ? m1 : 0, amt = Math.max(hiA, hiB), now9 = SA.ring ? (same && q >= .5 ? B.hi : A.hi) : SB.ring ? B.hi : -1;
    if (now9 !== hiWas){ hiWas = now9; if (now9 > -1) splashAt = now; }
    var RS = SA.ring ? SA : SB.ring ? SB : null;
    if (RS && now9 > -1 && !RS.line){ var goal = -(now9 / RS.ring * 6.2832 + 1.5708) - rot; goal = Math.atan2(Math.sin(goal), Math.cos(goal)); rot += calm ? goal : goal * (1 - Math.pow(.93, dt * 60)); }
    var splash = (now - splashAt) / 1000; if (splash > 1 || calm) splash = 0;
    var wv = (now - (w.NINE.waveAt || -9999)) / 1300; if (wv > 1 || calm) wv = 0;

    var sway = mix(SA.sway || 0, SB.sway || 0, m1), sp = mix(SA.spin || 0, SB.spin || 0, m1), tz = mix(SA.turn || 0, SB.turn || 0, m1);
    if (!calm){ spin += dt * sp; turnZ += dt * tz * (1 + dive * 3); }
    var mx = mouse.on ? mouse.x / W * 2 - 1 : 0, my = mouse.on ? mouse.y / H * 2 - 1 : 0, still = 1 - amt;
    var rx = mix(SA.rx, SB.rx, m1) + (my * .12 + sway * Math.sin(time * .3) * .08) * still * (1 - dive), ry = spin * prog(sp, 0, .25) + (mx * .22 + (1 - sway) * Math.sin(time * .35) * .07) * still * (1 - dive);
    if (!isFinite(ry)) ry = 0; if (SB.flat && m1 > 0) ry *= 1 - m1; if (SA.flat && !SB.flat) ry *= m1;
    if (vis < .004 || shrink > .996){ if (!clean){ clean = true; gl ? gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT) : ctx.clearRect(0, 0, cv.width, cv.height); } hits = []; return; }
    clean = false;
    if (RS && amt > .5){ var ca = RS.line ? 1 : Math.cos(rot), sa = RS.line ? 0 : Math.sin(rot); hits = RS.at.map(function(p){ return [X + (p[0] * ca - p[1] * sa) * S, Y - (p[0] * sa + p[1] * ca) * S, S * .8]; }); } else hits = [];
    mr += ((mouse.on && fine && !over && !calm ? .7 : 0) - mr) * (1 - Math.pow(.9, dt * 60));
    var cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), M = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
    var ra = SA.ring && !SA.line ? rot : SA.turn ? turnZ : 0, rbb = SB.ring && !SB.line ? rot : SB.turn ? turnZ : 0; if (enter < 1){ ra = 0; rbb = 0; }
    var bsize = .052 * (dive > 0 ? 1 - dive * .35 : 1), sw = enter < 1 ? .4 : .5;
    if (gl){
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); bind(F0, F1);
      var f = function(k, v){ gl.uniform1f(U[k], v); };
      f('n0', F0.ring && !F0.line ? F0.ring : 0); f('n1', F1.ring && !F1.line ? F1.ring : 0); f('mixv', mv); f('time', time); f('scale', S * dpr); f('size', bsize); f('shrink', shrink); f('vis', vis); f('swirl', sw); f('burst', burst * .55); f('hi', now9); f('hiAmt', amt); f('splash', splash); f('rot0', ra); f('rot1', rbb); f('wave', wv > 0 ? wv : 0); f('waveOn', Math.max(SA.turn ? 1 - m1 : 0, SB.turn ? m1 : 0)); f('mr', mr);
      gl.uniform2f(U.res, W * dpr, H * dpr); gl.uniform2f(U.pos, X * dpr, Y * dpr); gl.uniform2f(U.mouse, (mouse.x - X) / S, -(mouse.y - Y) / S); gl.uniformMatrix3fv(U.turn, false, M);
      gl.drawArrays(gl.POINTS, 0, N);
    } else flat(F0, F1, mv, time, S, X, Y, bsize * SZ, vis * (1 - shrink), sw, now9, amt, ra, rbb, M);
  }
  function flat(a, b, mv, time, S, X, Y, bs, vis, sw, hi, amt, ra, rbb, M){
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    var c0 = Math.cos(ra), s0 = Math.sin(ra), c1 = Math.cos(rbb), s1 = Math.sin(rbb), side, k;
    for (side = 0; side < 2; side++) for (k = 0; k < N; k++){
      var r = k * 4, j = k * 3, m = clamp(0, 1, (mv - rnd[r] * .32) / .68); m = m * m * (3 - 2 * m);
      var g = mv < .5 ? a.g[k] : b.g[k], x0 = a.p[j], y0 = a.p[j + 1], x1 = b.p[j], y1 = b.p[j + 1];
      var ga = a.g[k], gb = b.g[k], ca, ux, uy, vx, vy;
      if (a.at && !a.line && ga < 50){ ca = a.at[ga]; ux = x0 - ca[0] + ca[0] * c0 - ca[1] * s0; uy = y0 - ca[1] + ca[0] * s0 + ca[1] * c0; } else if (ga === 98){ ux = x0; uy = y0; } else { ux = x0 * c0 - y0 * s0; uy = x0 * s0 + y0 * c0; }
      if (b.at && !b.line && gb < 50){ ca = b.at[gb]; vx = x1 - ca[0] + ca[0] * c1 - ca[1] * s1; vy = y1 - ca[1] + ca[0] * s1 + ca[1] * c1; } else if (gb === 98){ vx = x1; vy = y1; } else { vx = x1 * c1 - y1 * s1; vy = x1 * s1 + y1 * c1; }
      var tr = Math.sin(m * 3.14159) * sw * (.5 + rnd[r + 1]) + .018, x = ux + (vx - ux) * m + Math.sin(rnd[r + 3] * 6.28 + time * .6) * tr, y = uy + (vy - uy) * m + Math.cos(rnd[r + 3] * 4.1 + time * .5) * tr, z = a.p[j + 2] + (b.p[j + 2] - a.p[j + 2]) * m;
      if (burst){ var l = Math.sqrt(x * x + y * y) + .001, u = burst * .55 * (.35 + rnd[r + 1] * 1.3); x += x / l * u; y += y / l * u; }
      var qz = M[2] * x + M[5] * y + M[8] * z; if ((qz >= 0) !== !!side) continue;
      var qx = M[0] * x + M[3] * y + M[6] * z, qy = M[1] * x + M[4] * y + M[7] * z, p = 20 / (20 - qz), on = amt && Math.abs(g - hi) < .5, dim = amt && !on && g < 50;
      var ps = bs * mix(a.s[k], b.s[k], m) * (.6 + rnd[r + 1] * .8) * (on ? 1.3 : 1) * vis * S * p; if (ps < .7) continue;
      var px = X + qx * S * p, py = Y - qy * S * p; if (px < -60 || py < -60 || px > W + 60 || py > H + 60) continue;
      var c = m < .5 ? a.c : b.c; ctx.globalAlpha = dim ? 1 - .55 * amt : 1; ctx.drawImage(stamp(c[j], c[j + 1], c[j + 2]), px - ps / 2, py - ps / 2, ps, ps);
    }
    ctx.globalAlpha = 1;
  }

  /* tap the can: it bursts into drops, then gathers again. Tap a service drop: go to that service */
  d.addEventListener('click', function(e){
    if (e.target.closest('a,button,input,select,textarea')) return;
    var s = e.target.closest('.slot'); if (s && s.querySelector('.real')) tapEnd = performance.now() + 1500;
    for (var i = 0; i < hits.length; i++) if (Math.hypot(e.clientX - hits[i][0], e.clientY - hits[i][1]) < hits[i][2]){ var a = d.querySelectorAll('.pl')[i]; if (a) w.NINE.go(a.getBoundingClientRect().top + w.scrollY - (small() ? 300 : H * .3)); return; }
  });
  w.NINE = w.NINE || {}; w.NINE.drops = frame;
  w.addEventListener('resize', function(){ if (!ready) return; var was = SHAPE; size(); list(); ready = false; Promise.all(LIST.map(function(e){ return make(e.k); })).then(function(){ ready = LIST.length > 0; }); Object.keys(was).forEach(function(k){ if (k.indexOf('ring:') === 0 && was[k].line !== small()){ bound = [null, null]; was[k] = ring(k.slice(5).split(',')); } }); });
  (d.fonts && d.fonts.load ? Promise.race([Promise.all([d.fonts.load(font(100)), d.fonts.load('italic 800 70px "Inter Tight"')]), new Promise(function(r){ setTimeout(r, 2500); })]) : Promise.resolve()).catch(function(){}).then(function(){
    size(); list(); if (gl) try { build3d(); } catch (e) { d.documentElement.dataset.drops = 'none'; return; }
    SHAPE.far = far(); return Promise.all(LIST.map(function(e){ return make(e.k); })).then(function(){ ready = LIST.length > 0; });
  });
})();
