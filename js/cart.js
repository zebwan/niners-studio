/* 9NERS cart. Runs on every page: puts a cart button in the header, keeps the cart in localStorage,
   and draws the slide-in drawer. Checkout hands the lines to the niners-buy relay, which creates the
   HitPay cart and lands the customer on HitPay's checkout. Buttons keep a real href as a no-JS fallback. */
(function(){
  var ROOT = (document.currentScript && document.currentScript.src || '/js/cart.js').replace(/js\/cart\.js.*$/, '');
  var RELAY = 'https://niners-buy.zebwan00.workers.dev';
  var KEY = 'niners_cart';
  var MAX = 10;
  var CATALOG = {
    'rain-off': { name: 'Rain Off', cat: 'Hydrophobic glass coating spray · 100g', price: 38, img: ROOT + 'images/rainoff-front-cut.webp', url: ROOT + 'shop/rain-off/' },
    'spray-bottle': { name: 'Spray Bottle', cat: '300ml · With 9NERS logo', price: 10, img: ROOT + 'images/bottle-front-cut.webp', url: ROOT + 'shop/spray-bottle/' }
  };
  var BAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
  var X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function T(t){ return '<span class="t"><span>' + t + '</span></span>'; }

  var state = load();
  var drawer, last, body, sub, checkout, countEl;

  function load(){
    try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.items) { for (var k in d.items) if (!CATALOG[k]) delete d.items[k]; return d; } } catch (e) {}
    return { v: 1, items: {} };
  }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function count(){ var n = 0; for (var k in state.items) n += state.items[k]; return n; }
  function rm(n){ return 'RM ' + n; }
  function clamp(q){ q = parseInt(q, 10); if (isNaN(q)) q = 1; return Math.max(0, Math.min(MAX, q)); }

  function setQty(slug, q){
    if (!CATALOG[slug]) return;
    q = clamp(q);
    if (q === 0) delete state.items[slug]; else state.items[slug] = q;
    save(); render();
  }
  function add(slug, q){ if (!CATALOG[slug]) return; setQty(slug, (state.items[slug] || 0) + clamp(q || 1)); }

  function checkoutUrl(){
    var slugs = Object.keys(state.items);
    if (!slugs.length) return RELAY;
    if (slugs.length === 1) return RELAY + '/' + slugs[0] + '?qty=' + state.items[slugs[0]];
    return RELAY + '/checkout?items=' + encodeURIComponent(slugs.map(function(s){ return s + ':' + state.items[s]; }).join(','));
  }

  /* header button lives in the page's menu bar */
  function mountHeader(){
    var btn = document.querySelector('[data-cart-open]'); if (!btn) return;
    btn.addEventListener('click', open);
    countEl = btn.querySelector('i');
  }

  function mountDrawer(){
    drawer = document.createElement('div');
    drawer.className = 'cart-drawer'; drawer.id = 'cartDrawer'; drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML =
      '<div class="cd-backdrop"></div>' +
      '<aside class="cd-panel light" role="dialog" aria-modal="true" aria-label="Your cart" data-lenis-prevent>' +
        '<div class="cd-head"><h2 class="cd-title">Your cart</h2><button type="button" class="cd-close" aria-label="Close">' + X + '</button></div>' +
        '<div class="cd-body"></div>' +
        '<div class="cd-foot">' +
          '<div class="cd-row"><span>Subtotal</span><b class="cd-sub"></b></div>' +
          '<a class="btn pink cd-checkout" href="' + RELAY + '">' + T('Checkout') + '</a>' +
          '<button type="button" class="btn line cd-continue">' + T('Continue shopping') + '</button>' +
        '</div>' +
      '</aside>';
    document.body.appendChild(drawer);
    body = drawer.querySelector('.cd-body');
    sub = drawer.querySelector('.cd-sub');
    checkout = drawer.querySelector('.cd-checkout');
    drawer.querySelector('.cd-backdrop').addEventListener('click', close);
    drawer.querySelector('.cd-close').addEventListener('click', close);
    drawer.querySelector('.cd-continue').addEventListener('click', close);
    body.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      var line = b.closest('.cd-line'); if (!line) return;
      var slug = line.getAttribute('data-slug'), q = state.items[slug] || 0;
      if (b.classList.contains('cd-remove')) setQty(slug, 0);
      else if (b.getAttribute('data-step') === '+') setQty(slug, q + 1);
      else if (b.getAttribute('data-step') === '-') setQty(slug, q - 1);
    });
  }

  function render(){
    var slugs = Object.keys(state.items), n = count(), total = 0;
    if (countEl){ countEl.textContent = n; countEl.classList.toggle('on', n > 0); }
    if (!drawer) return;
    if (!slugs.length){
      drawer.setAttribute('data-empty', '1');
      body.innerHTML = '<div class="cd-empty"><h3 class="s">Your cart is empty</h3><a class="btn black" href="' + ROOT + 'shop/">' + T('Browse car care') + '</a></div>';
      return;
    }
    drawer.removeAttribute('data-empty');
    body.innerHTML = slugs.map(function(s){
      var p = CATALOG[s], q = state.items[s]; total += p.price * q;
      return '<div class="cd-line" data-slug="' + s + '">' +
        '<img class="cd-thumb" src="' + p.img + '" alt="" width="76" height="76" loading="lazy" decoding="async">' +
        '<div class="cd-info"><b>' + p.name + '</b><span>' + p.cat + '</span>' +
          '<div class="qty" aria-label="Quantity"><button type="button" data-step="-" aria-label="Fewer">−</button><span class="qty-n">' + q + '</span><button type="button" data-step="+" aria-label="More">+</button></div>' +
        '</div>' +
        '<div class="cd-price"><b>' + rm(p.price * q) + '</b><button type="button" class="cd-remove">Remove</button></div>' +
      '</div>';
    }).join('');
    sub.textContent = rm(total);
    checkout.href = checkoutUrl();
  }

  function open(){
    if (!drawer || drawer.classList.contains('shown')) return;
    render(); last = document.activeElement;
    drawer.classList.add('shown'); drawer.setAttribute('aria-hidden', 'false');
    window.NINE && window.NINE.lock();
    var c = drawer.querySelector('.cd-close'); if (c) c.focus({ preventScroll: true });
  }
  function close(){
    if (!drawer || !drawer.classList.contains('shown')) return;
    drawer.classList.remove('shown'); drawer.setAttribute('aria-hidden', 'true');
    window.NINE && window.NINE.unlock(); if (last && last.focus) last.focus({ preventScroll: true });
  }

  /* a buy box with a quantity stepper shows the total for that quantity;
     the unit line next to it ("per 100g can") is left alone */
  function syncPrice(el){
    var scope = el.closest('.buy-box') || el.closest('section');
    if (!scope) return;
    var out = scope.querySelector('[data-price]'), addBtn = scope.querySelector('[data-add]');
    if (!out || !addBtn) return;
    var item = CATALOG[addBtn.getAttribute('data-add')]; if (!item) return;
    var input = scope.querySelector('[data-qty] input');
    out.textContent = rm(item.price * (input ? (clamp(input.value) || 1) : 1));
  }

  /* add-to-cart links and quantity steppers anywhere on the page */
  document.addEventListener('click', function(e){
    var addBtn = e.target.closest('[data-add]');
    if (addBtn){
      e.preventDefault();
      var q = 1, box = addBtn.closest('.buy-box') || addBtn.parentElement;
      var inp = box && box.querySelector('[data-qty] input');
      if (inp) q = clamp(inp.value) || 1;
      add(addBtn.getAttribute('data-add'), q);
      if (inp){ inp.value = 1; syncPrice(inp); }
      open();
      return;
    }
    var step = e.target.closest('[data-qty] button');
    if (step){
      var input = step.parentElement.querySelector('input'); if (!input) return;
      var v = clamp(input.value) || 1;
      v = step.textContent.trim() === '+' ? v + 1 : v - 1;
      input.value = Math.max(1, Math.min(MAX, v));
      syncPrice(input);
    }
  });
  document.addEventListener('input', function(e){
    var typed = e.target.closest('[data-qty] input'); if (typed) syncPrice(typed);
  });
  document.addEventListener('change', function(e){
    var input = e.target.closest('[data-qty] input'); if (!input) return;
    input.value = Math.max(1, clamp(input.value) || 1);
    syncPrice(input);
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') close(); });
  window.addEventListener('storage', function(e){ if (e.key === KEY){ state = load(); render(); } });

  function init(){ mountHeader(); mountDrawer(); render(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
