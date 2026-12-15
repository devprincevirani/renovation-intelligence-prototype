/* App, milestone 4: checkout (simulated), payment received, the presentation, share, PDF, feedback,
   builder task lists. The presentation is the paid screen (docs/APP_FLOW.md 6.6). */
(function(){
  var RI = window.RI, A = RI.App, doc = document;
  A.hasCheckout = true;
  /* The price comes from RI.OFFERS through A.priceFor, the same value as on the price page */

  /* ---------- Checkout (simulated Stripe Checkout) ---------- */
  A.route('/houses/:id/checkout', function(view, p){
    var h = A.get(p.id); if(!h){ view.innerHTML = A.notFound(); return; }
    var runPay = /[?&]run=1/.test(location.hash);  /* paying at the free-report limit runs the house (guide p58) */
    if(A.status(h) === 'open'){ A.go('#/houses/' + h.id + '/presentation'); return; }
    if(A.status(h) !== 'ready' && !(runPay && A.status(h) === 'draft')){ A.go('#/houses/' + h.id); return; }
    var s = A.me(), cov = A.cover(h), PRICE = A.priceFor(h).amount; RI.track('checkout_started', {house:h.id});
    /* Referral credit (business model 3): offered here, on by default, never more than the price */
    var CREDIT = RI.Ref ? Math.min(RI.Ref.balance(s.email), PRICE) : 0, useCredit = CREDIT > 0;
    var total = function(){ return PRICE - (useCredit ? CREDIT : 0); };
    var exit = doc.getElementById('focus-exit'); if(exit) exit.innerHTML = '<a class="exit-btn" href="#/houses/' + h.id + '" aria-label="Cancel and go back to the house"><span class="eb-l">Cancel</span>' + RI.icon('x','i-sm') + '</a>';
    view.innerHTML = '<div class="app-wrap co-wrap"><div class="co-demo">' + RI.icon('info','i-sm') + '<span><b>Demo checkout.</b> In the product this is Stripe\'s own secure page. No real payment is taken here.</span></div>' +
      '<div class="co">' +
      '<section class="co-sum"><p class="label">Your order</p><div class="co-house">' + (cov ? '<img src="' + cov + '" alt="">' : '') + '<div><b>' + RI.esc(A.addr(h)) + '</b><span class="small muted">' + RI.esc(A.place(h)) + '</span></div></div>' +
        '<h1>The full presentation</h1><ul class="ticks"><li>' + RI.icon('check') + '<span>Every room and trade, with products</span></li><li>' + RI.icon('check') + '<span>Switch goals, turn items on or off</span></li><li>' + RI.icon('check') + '<span>House systems guidance</span></li><li>' + RI.icon('check') + '<span>PDF and a private share link</span></li></ul>' +
        '<dl class="co-tot"><div><dt>One payment for this house</dt><dd>$' + PRICE + '.00</dd></div>' +
          (CREDIT ? '<div class="co-credit"><dt><label class="check"><input type="checkbox" id="c-credit" checked><span>Use my referral credit</span></label></dt><dd id="c-credit-v">−$' + CREDIT + '.00</dd></div>' : '') +
          '<div class="tot"><dt>Total today</dt><dd id="c-total">$' + total() + '.00</dd></div></dl><p class="xsmall muted">Sample price. The presentation stays available after you pay. This is an estimate for planning, not a contractor\'s bid.</p></section>' +
      '<section class="co-pay" id="co-pay"><h2>Pay with card</h2><form class="form-grid" id="card" novalidate>' +
        '<div class="field"><label for="c-em">Email</label><input class="input" id="c-em" type="email" value="' + RI.esc(s.email) + '" autocomplete="email"></div>' +
        '<div class="field"><label for="c-no">Card number</label><div class="card-in"><input class="input" id="c-no" inputmode="numeric" autocomplete="cc-number" value="4242 4242 4242 4242"><span class="brands"><i>VISA</i><i>MC</i></span></div><span class="help">Demo card. Use any card number; nothing is charged.</span><span class="err"></span></div>' +
        '<div class="grid-3"><div class="field"><label for="c-ex">Expiry</label><input class="input" id="c-ex" inputmode="numeric" autocomplete="cc-exp" value="12 / 30"></div><div class="field"><label for="c-cv">CVC</label><input class="input" id="c-cv" inputmode="numeric" autocomplete="cc-csc" value="123"></div><div class="field"><label for="c-zip">ZIP</label><input class="input" id="c-zip" inputmode="numeric" value="' + RI.esc((h.addr || {}).zip || '') + '"></div></div>' +
        '<div class="notice notice-bad" id="c-err" hidden role="alert"></div>' +
        '<button type="submit" class="btn btn-primary btn-block" id="c-pay">' + RI.icon('lock','i-sm') + 'Pay $' + total() + '.00</button>' +
        '<p class="co-secure">' + RI.icon('shield','i-sm') + 'Payments are handled by Stripe. Card details never reach our servers.</p>' +
        '<div class="cta-row" style="justify-content:space-between"><a href="#/houses/' + h.id + '" class="textlink">Cancel and go back</a><button type="button" class="linkbtn small" id="decline">Demo: try a declined card</button></div>' +
      '</form></section></div></div>';
    var declined = false;
    view.querySelector('#decline').addEventListener('click', function(){ declined = true; RI.toast('The next payment will be declined, to show that state.', 'info'); });
    var cc = view.querySelector('#c-credit');
    if(cc) cc.addEventListener('change', function(){
      useCredit = cc.checked;
      view.querySelector('#c-credit-v').classList.toggle('off', !useCredit);
      view.querySelector('#c-total').textContent = '$' + total() + '.00';
      view.querySelector('#c-pay').innerHTML = RI.icon('lock','i-sm') + 'Pay $' + total() + '.00';
    });
    view.querySelector('#card').addEventListener('submit', function(e){
      e.preventDefault(); var btn = view.querySelector('#c-pay'), err = view.querySelector('#c-err'); err.hidden = true;
      var no = view.querySelector('#c-no'); if(no.value.replace(/\D/g, '').length < 12){ RI.form.setInvalid(no, 'Check the card number.'); return; } RI.form.setInvalid(no, null);
      RI.form.busy(btn, true, 'Processing');
      A.later(function(){
        if(declined){ declined = false; RI.form.busy(btn, false); err.innerHTML = RI.icon('warn') + '<span><b>Your card was declined.</b> Nothing was charged. Try another card.</span>'; err.hidden = false; return; }
        var box = view.querySelector('#co-pay');
        box.innerHTML = '<div class="paid-ok"><div class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path class="draw-check" d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2>Payment received</h2><p class="muted">' + (runPay ? 'Sending your house to be read…' : 'Opening your presentation…') + '</p><span class="bar"><i id="open-bar" style="width:0"></i></span><p class="xsmall muted">If this takes a moment, the page opens by itself.</p></div>';
        requestAnimationFrame(function(){ var b = view.querySelector('#open-bar'); if(b){ b.style.transition = 'width 1.6s cubic-bezier(.2,.7,.2,1)'; b.style.width = '100%'; } });
        h.paid = true; h.paidAt = Date.now();
        if(runPay){ var again = !!h.run; if(again && A.keepVersion) A.keepVersion(h); h.status = 'submitted'; h.step = 'review'; h.run = {start:Date.now()}; h.submittedAt = Date.now(); h.version = (h.version || 1) + (again ? 1 : 0); RI.track('intake_submitted', {paid:true}); }
        A.put(h); RI.track('payment_completed', {house:h.id});
        if(RI.Ref){
          if(useCredit && CREDIT) RI.Ref.spend(s.email, CREDIT, 'Report: ' + A.addr(h));
          RI.Ref.purchase(s.email, 'report'); /* if a referral brought this person here, its hold for refunds starts now */
        }
        A.later(function(){ RI.toast(runPay ? 'Paid. Your house is in line, and the presentation opens when it is ready.' : 'Your presentation is open. In the product we would email you a receipt.', 'mail'); A.go('#/houses/' + h.id + (runPay ? '' : '/presentation')); }, 1800);
      }, 1400);
    });
  }, {focus:true});

  /* ---------- Task lists for builders ---------- */
  function tasksFor(it, act){
    var a = act.toLowerCase(), q = it.qty;
    var steps = /refinish/.test(a) ? ['Clean and degrease','Scuff sand and prime','Two finish coats'] :
      /paint/.test(a) ? ['Protect, patch and sand','Prime where needed','Two finish coats'] :
      /remove|replace|install|new /.test(a) ? ['Remove and haul away','Prepare the surface','Install','Clean up and inspect'] :
      /reglaze/.test(a) ? ['Clean and etch','Mask and spray','Cure 24 hours'] : [act];
    return steps.map(function(s){ return [it.trade, s, q]; });
  }

  /* ---------- The presentation ---------- */
  A.route('/houses/:id/presentation', function(view, p){
    var h = A.get(p.id); if(!h){ view.innerHTML = A.notFound(); return; }
    if(A.status(h) !== 'open'){ RI.toast('Open the presentation from the price page first.', 'lock'); A.go('#/houses/' + h.id); return; }
    var est = A.estimate(h); RI.CURRENT = est; RI.track('presentation_opened', {house:h.id});
    h.picks = h.picks || {}; est.picks = h.picks;   /* the homeowner's product picks, per package */
    var PN = {E:'Essential', S:'Standard', P:'Premium'};
    h.pk = h.pk || 'S'; h.off = h.off || {};
    /* Task lists come with Pro (Sam, Nov 27): Pro = everything in the $50 report + task lists */
    var pro = A.proOn(), open = {}, held = A.heldCount(est), tab = 'where';
    open[est.rooms[0].key] = true;
    view.innerHTML = '<div class="app-wrap pres">' +
      '<a class="back" href="#/houses/' + h.id + '">' + RI.icon('arrow','i-sm flip') + 'Price by package</a>' +
      '<header class="pr-head">' + (A.cover(h) ? '<img class="pr-photo" src="' + A.cover(h) + '" alt="' + RI.esc(A.addr(h)) + '">' : '') + '<div class="pr-ht"><p class="label">Presentation' + (h.version > 1 ? ' · version ' + h.version : '') + '</p><h1>' + RI.esc(A.addr(h)) + '</h1><p class="muted small">' + RI.esc(A.place(h)) + ' · ' + RI.esc(h.title || '') + '</p><p class="xsmall muted">Based on: ' + A.photoCount(h) + ' photos' + (Object.keys(h.sizes || {}).length ? ' and your room sizes' : '') + ', as of ' + A.date(h.run.start) + '. Prepared for ' + RI.esc(h.client || A.me().name) + '.</p></div>' +
        '<div class="pr-actions"><button type="button" class="btn btn-secondary btn-sm" id="share">' + RI.icon('share','i-sm') + 'Share</button><button type="button" class="btn btn-secondary btn-sm" id="pdf">' + RI.icon('file','i-sm') + 'PDF</button><button type="button" class="btn btn-secondary btn-sm" id="fb">Feedback</button></div>' + (A.proOn() ? '<p class="pro-free">' + RI.icon('check','i-sm') + 'Downloads and shares use no credit. One correction to this house is free.</p>' : '') + '</header>' +
      '<div class="pr-layout"><aside class="pr-side" id="pr-bar" aria-label="Package and total"><div class="pr-side-in"><div class="seg" role="tablist" aria-label="Package" id="pk"><span class="seg-thumb"></span>' + RI.PACKAGES.map(function(x){ return '<button type="button" role="tab" data-pk="' + x.key + '" aria-selected="' + (x.key === h.pk) + '">' + x.name + '</button>'; }).join('') + '</div>' +
        '<span class="small muted pr-goal" id="pr-goal"></span><div class="pr-total" aria-live="polite"><span class="lbl"><span id="pr-off"></span>' + (held.u + held.m ? '<span class="state state-partial">Partial</span>' : '') + '</span><span class="range-txt" id="pr-tot"></span><div data-scale="0,1"><div class="rl' + (held.u + held.m ? ' partial' : '') + '" id="pr-rl" data-low="0" data-high="0"></div></div></div><p class="pr-picks" id="pr-picks" hidden></p><button type="button" class="linkbtn small pr-reset" id="pr-reset">Turn all items on</button></div></aside><div class="pr-main">' +
      '<div class="tabs-s" role="tablist" aria-label="Views" id="views">' + [['where','Where to start'],['rooms','Rooms'],['trades','Trades'],['products','Products'],['unk','Not confirmed <span class="n' + (held.u + held.m ? ' n-warn n-pulse' : '') + '">' + (held.u + held.m) + '</span>'],['extras','Potential extra costs'],['notinc','Not included'],['sys','House systems']].concat(pro ? [['tasks','Task lists']] : []).map(function(t, i){ return '<button role="tab" data-v="' + t[0] + '" aria-selected="' + (i === 0) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div id="pv"></div>' +
      '<section class="fb-inline" id="fb-inline"></section></div></div>' +
      '<p class="disc-line">' + RI.icon('info','i-sm') + 'This is an estimate for planning, never a contractor\'s bid. Quantities shown are net. Lines we could not confirm are left out of every total. Anything hidden in walls, floors or systems stays unknown until someone opens them.</p></div>';
    var pv = view.querySelector('#pv'), seg = view.querySelector('#pk'), max = Math.ceil(RI.totals('P', {}).high / 25000) * 25000;
    view.querySelector('#pr-rl').parentNode.setAttribute('data-scale', '0,' + max);
    function save(){ A.put(h); }
    function totals(bump){
      var t = RI.totals(h.pk, h.off), pkd = RI.PACKAGES.filter(function(x){ return x.key === h.pk; })[0];
      var el = view.querySelector('#pr-tot'); el.innerHTML = RI.range(t.low, t.high);
      if(bump){ el.classList.remove('bump-l'); void el.offsetWidth; el.classList.add('bump-l'); }
      view.querySelector('#pr-goal').textContent = pkd.goal;
      var n = Object.keys(h.off).length; view.querySelector('#pr-off').textContent = n ? n + ' item' + (n > 1 ? 's' : '') + ' off' : 'All items';
      var np = Object.keys(h.picks[h.pk] || {}).length, pe = view.querySelector('#pr-picks');
      if(pe){ pe.hidden = !np; pe.innerHTML = np ? '<span>' + np + (np === 1 ? ' product' : ' products') + ' changed by you</span><button type="button" class="linkbtn small" data-unpick-all>Undo all</button>' : ''; }
      var rl = view.querySelector('#pr-rl'); rl.setAttribute('data-low', t.low); rl.setAttribute('data-high', t.high); RI.drawRange(rl); rl.classList.add('drawn');
    }
    function heldTag(it){ return '<span class="state ' + (it.state === 'measure' ? 'state-measure' : 'state-unverified') + '">' + (it.state === 'measure' ? 'Needs measurement' : 'Unverified') + '</span>'; }
    function item(it){
      if(RI.isHeld(it)) return '<div class="item hold"><div><span class="nm">' + RI.esc(it.name) + '</span><div class="fix">' + RI.icon('info','i-sm') + ' ' + RI.esc(it.fix) + ' would settle it.</div></div>' + heldTag(it) + '<span class="amt muted small">Not in the total</span></div>';
      var a = it.pk[h.pk], keep = a[1] == null, off = !!h.off[it.id];
      return '<div class="item' + (off ? ' off' : '') + '" data-item="' + it.id + '"><div><span class="nm">' + RI.esc(it.name) + '</span><div class="act">' + RI.esc(a[0]) + '</div><details class="rc-det"><summary>Details</summary><span>' + RI.esc(it.qty) + ' · ' + RI.esc(it.trade) + '</span></details><div class="meta">' + (a[3] ? '<span class="prod">' + (productImg(it) ? '<img class="prod-th" src="' + productImg(it) + '" alt="">' : RI.icon('dot','i-sm')) + RI.esc(a[3]) + '</span>' : '') + '</div></div>' +
        (keep ? '<span></span><span class="amt muted small">Keep, no cost</span>' : '<label class="switch sw"><input type="checkbox" data-id="' + it.id + '"' + (off ? '' : ' checked') + '><span class="track"></span><span class="sr">Include ' + RI.esc(it.name) + '</span></label><span class="amt range-txt">' + RI.range(a[1], a[2]) + '</span>') + '</div>';
    }
    /* What this buys (Sam, meeting of Nov 2026): the room's range broken into the things it pays for, each with
       its product, the kind of work and its own range, biggest first. Kept parts fold away; held lines stay out of the sum. */
    var end = h.end === 'hi' ? 'hi' : 'lo'; /* Low or High: which price of each line is shown; the product is the same at both ends (Sam, Dec 14) */
    /* ---------- Store links (?v=3, affiliate commerce brief, Dec 12): where to buy the product a line already has.
       Only where a product is chosen; a store price is for the product alone and never changes the estimate ---------- */
    var SL = !!(RI.v3 && RI.storeOffers);
    var EXT = '<svg class="i i-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4.5h5.5V10M19.5 4.5L11 13"/><path d="M17 14v4.5a1 1 0 01-1 1H5.5a1 1 0 01-1-1V8a1 1 0 011-1H10"/></svg>';
    var BAG = '<svg class="i i-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7.5h14l-1.2 11a1.5 1.5 0 01-1.5 1.3H7.7a1.5 1.5 0 01-1.5-1.3z"/><path d="M9 7.5V6a3 3 0 016 0v1.5"/></svg>';
    var STO = '<svg class="i i-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5L5.5 4.5h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 005.3 0 2.7 2.7 0 005.4 0 2.7 2.7 0 005.3 0"/><path d="M5.5 11.5v8h13v-8"/></svg>';
    function slMark(st, sm){ return RI.storeMark(st, sm); }
    function slOffers(name, it){ return SL && name ? RI.storeOffers(name, RI.ITEM_LIBRARY[it.id]) : {offers:[]}; }
    function slA(o, camp, inner, cls){ return '<a class="' + cls + '" href="' + RI.esc(RI.storeUrl(o.link, o.store, camp)) + '" target="_blank" rel="noopener sponsored" data-sl="' + o.link.id + '" data-camp="' + camp + '" data-store="' + RI.esc(o.store.name) + '">' + inner + '</a>'; }
    function slDisc(so){ return RI.esc(so.disc.text) + (so.words.length ? ' ' + so.words.map(RI.esc).join(' ') : ''); }
    function buyBlock(name, it, camp){ camp = camp || 'ri-pres-change';
      var so = slOffers(name, it); if(!so.offers.length) return '';
      var sp = so.specs || {}, nd = so.need, fit = nd ? nd.list.map(function(n){ return sp[n[0]]; }).filter(Boolean).join(', ') : '';
      return '<div class="sw-buy" aria-label="Where to buy this product"><p class="sw-buy-h"><b>Where to buy this product</b>' + (nd ? '<span class="sl-fit">' + RI.icon('check', 'i-sm') + 'Fits this job' + (fit ? ': ' + RI.esc(fit) : '') + '</span>' : '') + '</p>' +
        (so.specs ? '<p class="sw-specs">' + Object.keys(sp).filter(function(k){ return k !== 'model'; }).map(function(k){ return '<span>' + RI.esc(sp[k]) + '</span>'; }).join('') + '</p>' : '') +
        '<div class="sw-buy-r">' + so.offers.slice().sort(function(a, b){ return (a.out ? 2e9 : a.price == null ? 1e9 : a.price) - (b.out ? 2e9 : b.price == null ? 1e9 : b.price); }).map(function(o){
          if(o.out) return '<span class="sw-store out">' + slMark(o.store) + '<span><b>' + RI.esc(o.store.name) + '</b><small>Out of stock</small></span></span>';
          return slA(o, camp, slMark(o.store) + '<span><b>Buy at ' + RI.esc(o.store.name) + '</b><small>' + (o.price != null ? RI.unitPrice(o.price) + ' · ' + o.ageText + ' · In stock' : RI.storeApiOnly(o.store) ? 'See the price on ' + RI.esc(o.store.name) : 'Price not shown: ' + o.ageText) + '</small></span>' + EXT, 'sw-store'); }).join('') + '</div>' +
        '<p class="sw-note">The store price is for the product alone. Your estimate above includes the work.</p>' +
        '<p class="sw-note">' + STO + 'You buy from the store. Checkout, shipping, returns and warranty are with the store, not RI.</p>' +
        '<p class="sw-disc">' + RI.icon('info', 'i-sm') + '<span>' + slDisc(so) + '</span></p></div>';
    }
    /* a store link opens in a new tab; the click records the product, the store, the place and the time (never the person
       or the house). The first time, a short note says the homeowner is leaving RI (Disclosure setting) */
    function slClick(e){
      var a = e.target.closest('a[data-sl]'); if(!a) return;
      var d = RI.storeData(), l = d.links.filter(function(x){ return x.id === a.getAttribute('data-sl'); })[0]; if(!l) return;
      RI.storeClick(l, a.getAttribute('data-camp'));
      var seen = false; try { seen = sessionStorage.getItem('ri.store.leave') === '1'; } catch(err){}
      if(!d.disc.leave || seen) return;
      e.preventDefault(); var url = a.href, nm = a.getAttribute('data-store');
      var dl = A.dialog('You are going to ' + RI.esc(nm), '<p>' + RI.esc(nm) + ' may use cookies to record that you came from RI. RI does not share your name, email or address.</p>' +
        '<div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" data-dlg-close>Stay here</button><a class="btn btn-primary" href="' + RI.esc(url) + '" target="_blank" rel="noopener sponsored" id="sl-go">Continue to ' + RI.esc(nm) + '</a></div>');
      dl.querySelector('#sl-go').addEventListener('click', function(){ try { sessionStorage.setItem('ri.store.leave', '1'); } catch(err){} dl.close(); });
    }
    if(SL) view.addEventListener('click', slClick);
    function buyLine(it){
      var so = RI.swapOptions(it, h.pk);
      var pe = SL ? RI.productEnd(it, h.pk, end) : null, bo = pe ? slOffers(pe.name, it).offers.filter(function(o){ return !o.out; }) : [];
      /* Rooms (user, Dec 14: option C as a panel): "Where to buy · N stores" beside "N more"; it opens the Where to buy panel, clicks count as the Rooms campaign */
      /* "Buy" and the store logos (user, Dec 14), so it is easy to notice; it opens the Where to buy panel */
      var buy = bo.length ? '<button type="button" class="wb-buy" data-wtb="' + it.id + '" aria-label="Buy ' + RI.esc(pe.name) + ' at ' + bo.map(function(o){ return RI.esc(o.store.name); }).join(' or ') + '">' + BAG + '<span>Buy</span><span class="wb-logos" aria-hidden="true">' + bo.map(function(o){ return slMark(o.store, 1); }).join('') + '</span></button>' : '';
      return RI.RoomCard.buyRow(it, h.pk, end, {sw:true, off:!!h.off[it.id], img:RI.RoomCard.endImg(it, h.pk, end) || productImg(it), swap:so.same.length + so.other.length > 1, swapN:so.same.length + so.other.length - 1, buy:buy});
    }
    /* ---------- Change product (Dec 10, 2026; user: option A) ----------
       A side panel (a sheet from the bottom on a phone): this package's products first, then the other packages' ones
       of the same kind, each with this room's installed price at the end on show and the difference from now. Nothing
       changes until Use this product. The line keeps its work; only the product's cost changes */
    function itemById(id){ var f = null; est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(it.id === id) f = it; }); }); return f; }
    function curKey(it){ var k = RI.pickOf(it, h.pk); return k ? k.pk + '|' + k.end : h.pk + '|lo'; }
    function priceWith(it, p){ var a = it.pk[h.pk], base = end === 'hi' ? a[2] : a[1], own = RI.productEndRaw(it, h.pk, 'lo'), v = Math.round(base - (own ? Math.min(own.total, base) : 0) + p.total); return {v:v, d:v - RI.lineVals(it, h.pk)[end === 'hi' ? 1 : 0]}; }
    function swapPanel(it){
      var so = RI.swapOptions(it, h.pk), cur = curKey(it), room = est.rooms.filter(function(r){ return r.items.indexOf(it) > -1; })[0];
      var per = function(p){ return '$' + (p.price % 1 ? p.price.toFixed(2) : p.price.toLocaleString('en-US')) + ' ' + (p.per === 'each' ? 'each' : 'per ' + p.per) + (p.qty > 1 ? (p.per === 'each' ? ' × ' + p.qty : ' · ' + p.qty.toLocaleString('en-US') + ' ' + p.per) : ''); };
      var diff = function(d){ return d === 0 ? '<span class="sw-d same">Same price</span>' : '<span class="sw-d ' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '+' : '−') + RI.money(Math.abs(d)) + '</span>'; };
      var tag = function(p){ return p.pk !== h.pk ? '<span class="sw-tag other">From ' + PN[p.pk] + '</span>' : p.key === h.pk + '|lo' ? '<span class="sw-tag def">In your plan</span>' : '<span class="sw-tag">' + PN[p.pk] + '</span>'; };
      var opt = function(p){ var w = priceWith(it, p), on = p.key === cur;
        return '<label class="sw-o"><input type="radio" name="sw-p" value="' + p.key + '"' + (on ? ' checked' : '') + '><span class="sw-th">' + (p.img ? '<img src="' + p.img + '" alt="" decoding="async">' : RI.icon('camera', 'i-lg')) + '</span>' +
          '<span class="sw-tx"><b>' + RI.esc(p.name) + '</b><span>' + per(p) + '</span>' + tag(p) + (SL && !on && slOffers(p.name, it).offers.length ? '<span class="sw-sold">' + BAG + 'Sold at ' + slOffers(p.name, it).offers.length + (slOffers(p.name, it).offers.length === 1 ? ' store' : ' stores') + '</span>' : '') + '</span><span class="sw-pr"><b>' + RI.money(w.v) + '</b>' + (on ? '<span class="sw-d now">Now</span>' : diff(w.d)) + '</span></label>' + (on ? buyBlock(p.name, it) : ''); };
      var blocked = so.blocked.length ? '<p class="sw-block">' + RI.icon('info', 'i-sm') + '<span>' + so.blocked.map(function(k){ return PN[k]; }).join(' and ') + ' ' + (so.blocked.length > 1 ? 'do' : 'does') + ' a different job here (' + RI.esc(String((it.pk[so.blocked[0]] || [])[0] || '').toLowerCase()) + '), not just another product. Switch the package to see it.</span></p>' : '';
      var d = A.dialog('Change ' + RI.esc(RI.RoomCard.partName(it).toLowerCase()),
        '<div class="sw-pan"><p class="sw-lead">Prices are for this ' + RI.esc((room ? room.name : 'room').toLowerCase()) + ', installed, at the ' + (end === 'hi' ? 'high' : 'low') + ' end. The work stays the same; only the product changes.</p>' +
          (SL ? (function(){ var all = so.same.concat(so.other), c0 = all.filter(function(p){ return p.key === cur; })[0], ex = all.filter(function(p){ return p.key !== cur && p.price > (c0 ? c0.price : 0); })[0];
            return c0 ? '<p class="sw-math">' + RI.icon('info', 'i-sm') + '<span><b>Counted once.</b> Your plan already counts its product (' + RI.money(c0.total) + '). Another product replaces it, so only the difference is added' + (ex ? ': ' + RI.esc(ex.name) + ' is ' + RI.money(ex.total) + ' instead of ' + RI.money(c0.total) + ', so <b>+' + RI.money(ex.total - c0.total) + '</b>' : '') + '.</span></p>' : ''; })() : '') +
          '<h3 class="sw-h">In your ' + PN[h.pk] + ' plan</h3><div class="sw-list">' + so.same.map(opt).join('') + '</div>' +
          (so.other.length ? '<h3 class="sw-h">From the other plans</h3><div class="sw-list">' + so.other.map(opt).join('') + '</div>' : '') + blocked + '</div>' +
          '<div class="sw-foot"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" id="sw-use">Use this product</button></div>');
      d.classList.add('sw-dlg'); if(SL) d.addEventListener('click', slClick);
      d.querySelector('#sw-use').addEventListener('click', function(){ var v = (d.querySelector('input[name="sw-p"]:checked') || {}).value; d.close(); if(v && v !== cur) applyPick(it.id, v); });
    }
    /* Where to buy (Rooms): the stores for this line's product, in a panel like Change product. Product only; the estimate keeps the work */
    function wtbPanel(it){
      var pe = RI.productEnd(it, h.pk, end); if(!pe) return; var so = RI.swapOptions(it, h.pk), more = so.same.length + so.other.length - 1;
      var d = A.dialog('Where to buy', '<div class="sw-pan"><div class="wtb-prod"><span class="sw-th">' + (RI.RoomCard.endImg(it, h.pk, end) || productImg(it) ? '<img src="' + (RI.RoomCard.endImg(it, h.pk, end) || productImg(it)) + '" alt="" decoding="async">' : RI.icon('camera', 'i-lg')) + '</span><span><b>' + RI.esc(pe.name) + '</b><small>' + RI.esc(RI.RoomCard.partName(it)) + ' · product only, without the work</small></span></div>' +
        buyBlock(pe.name, it, 'ri-pres-rooms') + '</div>' +
        '<div class="sw-foot">' + (more > 0 ? '<button type="button" class="btn btn-secondary" id="wtb-more">' + RI.icon('refresh', 'i-sm') + 'See ' + more + ' other ' + (more === 1 ? 'product' : 'products') + '</button>' : '') + '<button type="button" class="btn btn-primary" data-dlg-close>Done</button></div>');
      d.classList.add('sw-dlg', 'wtb-dlg'); if(SL) d.addEventListener('click', slClick);
      var mb = d.querySelector('#wtb-more'); if(mb) mb.addEventListener('click', function(){ d.close(); swapPanel(it); });
    }
    /* key 'pk|end', or null for the plan's own product */
    function applyPick(id, key){
      var it = itemById(id); if(!it) return; var mp = h.picks[h.pk] = h.picks[h.pk] || {}, ix = end === 'hi' ? 1 : 0, before = RI.lineVals(it, h.pk)[ix];
      if(!key || key === h.pk + '|lo') delete mp[id]; else { var kk = key.split('|'); mp[id] = {pk:kk[0], end:kk[1]}; }
      if(!Object.keys(mp).length) delete h.picks[h.pk];
      save(); totals(true); drawCard('fade'); refreshRooms();
      var p = RI.productEnd(it, h.pk, end), dd = RI.lineVals(it, h.pk)[ix] - before;
      RI.toast(RI.RoomCard.partName(it) + ': ' + (p ? p.name : '') + (dd ? '. ' + (dd > 0 ? '+' : '−') + RI.money(Math.abs(dd)) : '. Same price') + '.', 'check');
    }
    function heldLine(it){
      return RI.RoomCard.heldRow(it, '#/houses/' + h.id + '/intake/rooms');
    }
    function buysSum(r){
      var on = 0, offN = 0, held = 0;
      r.items.forEach(function(it){ if(RI.isHeld(it)){ held++; return; } var a = it.pk[h.pk]; if(!a || a[1] == null) return; if(h.off[it.id]) offN++; else on++; });
      var t = RI.totals(h.pk, h.off, r.key), v = RI.money(end === 'hi' ? t.high : t.low), w = end === 'hi' ? 'high' : 'low';
      var s = on === 0 ? 'Nothing is priced in this room right now.' : on === 1 ? 'At the ' + w + ' end, this one item comes to ' + v + '.' : 'At the ' + w + ' end, these ' + on + ' items come to ' + v + '.';
      return s + (offN ? ' ' + offN + ' turned off.' : '') + (held ? ' ' + held + ' not priced yet, left out.' : '');
    }
    /* The room's two ends as the switch at the top of the card (only when something in it is priced) */
    function endsFor(r){
      if(!r.items.some(function(it){ return !RI.isHeld(it) && it.pk[h.pk] && it.pk[h.pk][1] != null; })) return '';
      var t = RI.totals(h.pk, h.off, r.key); return RI.RoomCard.endsSwitch(end, t.low, t.high);
    }
    function buysHtml(r){
      var priced = [], kept = [], held = [];
      r.items.forEach(function(it){ if(RI.isHeld(it)) held.push(it); else if(!it.pk[h.pk] || it.pk[h.pk][1] == null) kept.push(it); else priced.push(it); });
      priced.sort(function(a, b){ return b.pk[h.pk][2] - a.pk[h.pk][2]; });
      return '<section class="wb" aria-label="What this buys">' + RI.RoomCard.buysHead(end, priced.length > 0, held.length) +
        (priced.length ? '<ul class="wb-list">' + priced.map(buyLine).join('') + '</ul>' : '<p class="small muted">Nothing to buy here under this goal.</p>') +
        '<p class="wb-sum">' + buysSum(r) + '</p>' +
        (held.length ? '<ul class="wb-list wb-held">' + held.map(heldLine).join('') + '</ul>' : '') +
        (kept.length ? '<details class="wb-kept"><summary>Kept as is, no cost · ' + kept.length + ' item' + (kept.length === 1 ? '' : 's') + '</summary><ul>' + kept.map(function(it){ var a = it.pk[h.pk]; return '<li><b>' + RI.esc(it.name) + '</b>' + (a && a[0] ? '<span class="xsmall muted">' + RI.esc(a[0]) + '</span>' : '') + '</li>'; }).join('') + '</ul></details>' : '') +
        RI.RoomCard.sampleNote() +
        '</section>';
    }
    function roomHead(r){
      var t = RI.totals(h.pk, h.off, r.key), hasHeld = r.items.some(RI.isHeld);
      return '<button type="button" class="room-head" aria-expanded="' + !!open[r.key] + '"><span><span class="rh-title">' + r.name + '</span><span class="sub">' + r.sub + (hasHeld ? ' · partial' : '') + '</span></span><span data-scale="0,' + Math.max(10000, Math.ceil(RI.totals('P', {}, r.key).high / 5000) * 5000) + '"><span class="rl' + (hasHeld ? ' partial' : '') + '" data-low="' + t.low + '" data-high="' + t.high + '"></span></span><span class="range-txt">' + (t.high ? RI.range(t.low, t.high) : '<span class="muted">' + (hasHeld ? 'Not priced yet' : 'No cost') + '</span>') + '</span><span class="chev" aria-hidden="true"></span></button>';
    }
    var plan;
    var selRoom = est.rooms[0].key;
    function roomRange(r){ var t = RI.totals(h.pk, h.off, r.key), hh = r.items.some(RI.isHeld); return (t.high ? RI.range(t.low, t.high) : '<span class="muted">No cost</span>') + (hh ? ' <span class="state state-partial">Partial</span>' : ''); }
    /* Every photo the homeowner added to the room, in order (user, Dec 3): the bedrooms room has every bedroom's photos
       (bedrooms, bedrooms-2, ...). ph is 'key|index', for the full size dialog ([data-ph]) */
    function roomPhotos(key){
      var ps = []; Object.keys(h.photos || {}).forEach(function(k){ if(k !== key && k.indexOf(key + '-') !== 0) return; h.photos[k].filter(function(p){ return p.state === 'done'; }).forEach(function(p, i){ ps.push({src:p.src, ph:k + '|' + i}); }); });
      return ps;
    }
    /* The photo on show in each room, kept while they switch room, package or end */
    var shot = {};
    /* Before and after on the room's own photo (user, Dec 2): the left of the slider is the room's cover photo, the
       right the same room after the work in the chosen package, with that package's products. In the product an image
       AI draws the after picture from the homeowner's photo; here RI.AFTER_PHOTOS (data.js) holds one per package for
       the demo photos. A photo or package without one shows the photo as it is. */
    function afterFor(src){
      var m = RI.AFTER_PHOTOS || {}, k = src && Object.keys(m).filter(function(x){ return src === RI.img(x); })[0];
      return k ? m[k] : null;
    }
    function cardOpts(r){
      var ps = roomPhotos(r.key), i = Math.max(0, Math.min(shot[r.key] || 0, ps.length - 1));
      var o = {photos:ps, shot:i, photo:ps[i] ? ps[i].src : null, range:roomRange(r), buysHtml:buysHtml(r), ends:endsFor(r)}, p = afterFor(o.photo), a = p && p[h.pk];
      if(a){ var pk = RI.PACKAGES.filter(function(x){ return x.key === h.pk; })[0]; o.after = RI.img(a); o.afterLabel = 'After, ' + (pk ? pk.name : 'your package'); o.afterAlt = 'The same ' + p.what + ' after the ' + (pk ? pk.name : '') + ' work, an illustration'; }
      return o;
    }
    function viewRooms(){
      var r = est.rooms.filter(function(x){ return x.key === selRoom; })[0] || est.rooms[0];
      pv.innerHTML = '<div class="rc-picker" role="group" aria-label="Rooms">' + est.rooms.map(function(x){ return '<button type="button" class="rc-chip" data-pick="' + x.key + '" aria-pressed="' + (x.key === r.key) + '">' + x.name + '</button>'; }).join('') + '</div>' +
        '<div id="pv-card">' + RI.RoomCard.html(r, h.pk, cardOpts(r)) + '</div>';
      /* no drawn floor plan (Sam, Dec 14 video): photos from different parts of the house cannot draw a true plan;
         the room chips above pick the room */
      RI.RoomCard.wire(pv);
      RI.initRanges(pv); pv.querySelectorAll('.rl').forEach(function(x){ x.classList.add('drawn'); }); RI.RoomCard.settle(pv);
    }
    /* Another room, or new numbers for this one, without a blink (user, Nov 2026): only the room card changes, a
       skeleton holds its place when the room changes, and the photo stays when it is the same picture */
    function drawCard(how){
      var r = est.rooms.filter(function(x){ return x.key === selRoom; })[0] || est.rooms[0], box = pv.querySelector('#pv-card');
      if(!box){ viewRooms(); return; }
      pv.querySelectorAll('.rc-picker [data-pick]').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-pick') === r.key); });
      if(plan) plan.update(h.pk, h.off, r.key);
      /* before and after follows the room: a pair only for rooms that have one */
      RI.RoomCard.swap(box, function(){ var o = box.querySelector('.wb'), y = o && how !== 'room' ? o.scrollTop : 0; box.innerHTML = RI.RoomCard.html(r, h.pk, cardOpts(r)); RI.fillIcons(box); var n = box.querySelector('.wb'); if(n && y) n.scrollTop = y; }, {sk:how === 'room' ? 'room' : null, keep:'.rc-photo img'});
    }
    /* Another photo of the room (user, Dec 3): only the big photo and the strip change; the list and its scroll stay */
    function showShot(i, focusIt, keepSel){
      var r = est.rooms.filter(function(x){ return x.key === selRoom; })[0] || est.rooms[0], box = pv.querySelector('#pv-card'), ps = roomPhotos(r.key), n = ps.length;
      if(!box || n < 2) return;
      i = (i + n) % n; shot[r.key] = i;
      var old = box.querySelector('.rc-photo'), strip = box.querySelector('.rc-shots');
      if(!old || !strip){ drawCard('shot'); return; }
      var tmp = document.createElement('div'); tmp.innerHTML = RI.RoomCard.photo(r, cardOpts(r)); var nu = tmp.firstElementChild;
      old.replaceWith(nu); RI.fillIcons(nu);
      /* previous or next was pressed: the focus stays on it on the new photo */
      if(keepSel){ var kb = nu.querySelector(keepSel); if(kb) kb.focus({preventScroll:true}); }
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches) nu.querySelectorAll('img').forEach(function(img){ img.animate([{opacity:0}, {opacity:1}], {duration:220, easing:'ease-out'}); });
      strip.querySelectorAll('[data-shot]').forEach(function(b){ b.setAttribute('aria-pressed', +b.getAttribute('data-shot') === i); });
      strip.querySelector('.rc-shots-l span').textContent = '· ' + (i + 1) + ' of ' + n;
      var on = strip.querySelector('[data-shot="' + i + '"]'), row = strip.querySelector('.rc-shots-row');
      if(on && row){ var l = on.offsetLeft - row.offsetLeft; if(l < row.scrollLeft || l + on.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = l - (row.clientWidth - on.offsetWidth) / 2; }
      if(focusIt && on) on.focus({preventScroll:true});
    }
    /* Low end or High end: the two buttons switch at once, the list under them fades in with that end's products */
    function drawEnd(){
      var r = est.rooms.filter(function(x){ return x.key === selRoom; })[0] || est.rooms[0], wb = pv.querySelector('#pv-card .wb');
      pv.querySelectorAll('.rc-ends [data-end]').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-end') === end); });
      if(wb) RI.RoomCard.swapEl(wb, buysHtml(r));
    }
    function refreshRooms(){
      if(tab !== 'rooms') return;
      var r = est.rooms.filter(function(x){ return x.key === selRoom; })[0], el = pv.querySelector('.rc-range'); if(el && r) el.innerHTML = roomRange(r);
      var sm = pv.querySelector('.wb-sum'); if(sm && r) sm.textContent = buysSum(r);
      var eb = pv.querySelectorAll('.rc-ends [data-end] b'); if(eb.length === 2 && r){ var tt = RI.totals(h.pk, h.off, r.key); eb[0].textContent = RI.money(tt.low); eb[1].textContent = RI.money(tt.high); }
      if(plan) plan.update(h.pk, h.off, selRoom);
    }
    /* The trade view (user, Nov 2026; APP_FLOW 6.6 "trade view with items on and off"): grouped by trade (painting, flooring, plumbing…; GLOSSARY), never by place; each line
       is a room with its part, net quantity and action, its Low to High and an on/off switch. A line turned off stays,
       muted; lines not priced yet come last with what would settle them. The trades add up to the rooms' total. */
    function viewTrades(keep){
      var openG = keep ? [].slice.call(pv.querySelectorAll('.tv-g[open]')).map(function(d){ return d.getAttribute('data-g'); }) : [];
      var by = {}, order = RI.TRADES.map(function(g){ return g[0]; });
      est.rooms.forEach(function(r){ r.items.forEach(function(it){
        var a = it.pk[h.pk], held = RI.isHeld(it); if(!held && (!a || a[1] == null)) return;
        var g = RI.tradeOf(it), t = by[g] = by[g] || {lo:0, hi:0, lines:[], held:0, rooms:{}};
        t.rooms[r.key] = 1; t.lines.push([r, it]); if(held){ t.held++; return; } if(!h.off[it.id]){ var lv = RI.lineVals(it, h.pk); t.lo += lv[0]; t.hi += lv[1]; }
      }); });
      var keys = Object.keys(by).sort(function(a, b){ return by[b].hi - by[a].hi || order.indexOf(a) - order.indexOf(b); }), mx = Math.max.apply(null, keys.map(function(k){ return by[k].hi; })) || 1;
      var part = function(it){ return RI.esc((RI.ITEM_PART && RI.ITEM_PART[it.id]) || it.name); };
      /* one: the trade covers a single room, so the part is the title and the room moves under it */
      function line(r, it, one){
        var a = it.pk[h.pk], off = !!h.off[it.id];
        if(RI.isHeld(it)){
          var why = it.fix ? RI.esc(it.fix) + ' would settle it' : '';
          return '<li class="tv-r held"><span><b>' + (one ? RI.esc(it.name) : RI.esc(r.name)) + '</b><small>' + (one ? RI.esc(r.name) : RI.esc(it.name)) + (why ? ' · ' + why : '') + '</small></span><span class="p">' + heldTag(it) + '<span class="offt">Not in the total</span></span></li>';
        }
        var title = one ? part(it) : RI.esc(r.name), sub = (one ? RI.esc(r.name) : part(it)) + ' · ' + RI.esc(it.qty) + ' · ' + RI.esc(a[0]);
        return '<li class="tv-r' + (off ? ' off' : '') + '" data-item="' + it.id + '"><span><b>' + title + '</b><small>' + sub + '</small></span>' +
          '<span class="p"><span class="v range-txt">' + RI.range(RI.lineVals(it, h.pk)[0], RI.lineVals(it, h.pk)[1]) + '</span>' + (off ? '<span class="offt">Turned off</span>' : '') + '</span>' +
          '<label class="switch sw"><input type="checkbox" data-id="' + it.id + '"' + (off ? '' : ' checked') + '><span class="track"></span><span class="sr">Include ' + RI.esc(r.name) + ', ' + part(it).toLowerCase() + '</span></label></li>';
      }
      var t = RI.totals(h.pk, h.off), n = keys.length;
      pv.innerHTML = '<p class="small muted tab-intro">The same work, grouped by trade. Turn any item on or off here or in Rooms.</p><div class="tv" data-scale="0,' + mx + '">' + keys.map(function(k){
        var g = by[k], nr = Object.keys(g.rooms).length;
        g.lines.sort(function(x, y){ var hx = RI.isHeld(x[1]) ? 1 : 0, hy = RI.isHeld(y[1]) ? 1 : 0; return hx - hy || ((y[1].pk[h.pk] || [])[2] || 0) - ((x[1].pk[h.pk] || [])[2] || 0); });
        return '<details class="tv-g" data-g="' + RI.esc(k) + '"' + (openG.indexOf(k) >= 0 ? ' open' : '') + '><summary><span class="tv-n"><b>' + RI.esc(k) + '</b><small>' + nr + ' room' + (nr === 1 ? '' : 's') + (g.held ? ' · ' + g.held + ' not priced yet' : '') + '</small></span>' +
          '<span class="rl" data-low="' + g.lo + '" data-high="' + g.hi + '"></span><span class="tv-amt range-txt">' + (g.hi ? RI.range(g.lo, g.hi) : 'Not priced yet') + '</span><span class="tv-chev" aria-hidden="true"></span></summary>' +
          /* option F (user, Nov 2026): column names, the lines, then a total line that ends the trade, like a bill */
          '<div class="tv-body"><div class="tv-cols" aria-hidden="true"><span>' + (nr === 1 ? 'Work' : 'Room and work') + '</span><span>Low to High</span><span>Include</span></div>' +
          '<ul class="tv-l">' + g.lines.map(function(l){ return line(l[0], l[1], nr === 1); }).join('') + '</ul>' +
          '<div class="tv-tot"><span>Total ' + RI.esc(k.charAt(0).toLowerCase() + k.slice(1)) + (g.held ? '<small>' + g.held + ' line' + (g.held === 1 ? '' : 's') + ' not priced yet, left out</small>' : '') + '</span><span class="range-txt">' + (g.hi ? RI.range(g.lo, g.hi) : 'Not priced yet') + '</span></div>' +
          '<button type="button" class="tv-close" data-tv-close>Close ' + RI.esc(k.charAt(0).toLowerCase() + k.slice(1)) + '<span class="tv-chev up" aria-hidden="true"></span></button></div></details>';
      }).join('') + '</div><p class="tv-sum">These ' + n + ' trade' + (n === 1 ? '' : 's') + ' add up to <b class="range-txt">' + RI.range(t.low, t.high) + '</b>, the same as your rooms. Each part is counted once.</p>';
      RI.initRanges(pv); pv.querySelectorAll('.rl').forEach(function(x){ x.classList.add('drawn'); });
    }
    /* Where to start (business model 2A, line 42): the work in the order we suggest, from RI.Report (report-extras.js) */
    function viewWhere(){
      pv.innerHTML = '<p class="small muted tab-intro">The order we suggest. Fix what is failing first, then the changes that do the most for the money, then what can wait. Prices follow the goal you pick. <span class="state state-sample">Sample order</span></p>' + RI.Report.where(est, h.pk);
    }
    function viewUnk(){
      var list = []; est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(RI.isHeld(it)) list.push([r, it]); }); });
      pv.innerHTML = list.length ? '<p class="small muted tab-intro">Left out of every total, never shown as zero. Add what is missing and the house runs again as a new version.' + (A.proOn() ? ' No credit used.' : '') + '</p><ul class="unk">' + list.map(function(x){ var ph = x[1].state === 'unverified'; return '<li>' + heldTag(x[1]) + '<span><b>' + x[0].name + ', ' + x[1].name.toLowerCase() + '</b><span class="small muted">' + RI.esc(x[1].fix) + ' would settle it.</span></span><a class="btn btn-secondary btn-sm" href="#/houses/' + h.id + '/intake/' + (ph ? 'photos' : 'measurements') + '">' + (ph ? 'Add the photo' : 'Add the size') + '</a></li>'; }).join('') + '</ul>' : '<div class="empty-s">' + RI.icon('check') + '<p>Every line in this house is priced.</p></div>';
    }
    function viewSys(){
      pv.innerHTML = '<p class="small muted tab-intro">The roof, heating and cooling, water heater and electrical panel are never scored and never part of a package total. Education only; have each one inspected. <span class="state state-sample">Sample guidance</span></p><div class="mech">' + est.mechanicals.map(RI.mechCard).join('') + '</div>';
    }
    function productImg(it){ var m = RI.PRODUCT_IMG[it.id]; return m && m[h.pk] ? RI.img(m[h.pk]) : null; }
    /* Products (Sam, Dec 14 video: link to the actual products): one card per product, not per room. The card shows the
       product's own price, how much the house needs and where it goes, then one button to the store with the lowest
       price. No installed price here: that is on Rooms. Uses the same product as Rooms (RI.productEnd). */
    var prodRoom = 'all';
    function prodList(){
      var by = {}, out = [];
      est.rooms.forEach(function(r){ r.items.forEach(function(it){
        if(RI.isHeld(it) || h.off[it.id]) return; var a = it.pk[h.pk], p = a && a[1] != null ? RI.productEnd(it, h.pk, 'lo') : null; if(!p) return;
        var k = p.name + '|' + p.per, g = by[k];
        if(!g){ g = by[k] = {p:p, it:it, qty:0, rooms:[], at:{}, pick:false, img:p.img || null}; out.push(g); }
        g.qty += p.qty; g.at[r.key] = (g.at[r.key] || 0) + p.qty; if(g.rooms.indexOf(r) < 0) g.rooms.push(r); if(RI.pickOf(it, h.pk)) g.pick = true;
      }); });
      /* the photo: the product's own, else the closest one in the library for the same item (most words in common, then the
         same package), else the sample photo of the line */
      var words = function(n){ return n.toLowerCase().split(/[^a-z0-9]+/).filter(function(w){ return w.length > 2; }); }, libs = RI.libraryProducts().filter(function(x){ return x.img; });
      out.forEach(function(g){
        var w = words(g.p.name), best = null, top = 0;
        libs.forEach(function(x){ if(x.item !== (RI.ITEM_LIBRARY[g.it.id] || RI.ITEM_LIBRARY[g.it.id.split('-')[0]])) return; var n = words(x.name).filter(function(y){ return w.indexOf(y) > -1; }).length, v = x.name === g.p.name ? 99 : n ? n + (x.tier === h.pk ? .5 : 0) : g.img || productImg(g.it) ? 0 : x.tier === h.pk ? .2 : .1; if(v > top){ top = v; best = x; } });
        if(best && /oak/i.test(g.p.name) && !/oak/i.test(best.name)) best = null;   /* never another wood's colour */
        g.img = best ? RI.img(best.img) : g.img || productImg(g.it);
      });
      return out;
    }
    /* The card reads at a glance (user, Dec 15): the plain name of the part, the product, how much you need, then the
       stores. The price sits on the store's own button (user, Dec 15): one store, one button with its logo and price, no
       name (the logo says it; screen readers still hear it); more stores, one button each, one below the other, cheapest first. Every photo and every card has the
       same height, and every button the same size (user, Dec 15); a card with one store keeps its button at the bottom. Rooms are in the buttons above. */
    function plainName(g){ return g.it.id === 'k1' && /\b(pull|knob)\b/i.test(g.p.name) ? 'Cabinet pulls' : RI.RoomCard.partName(g.it); }
    function prodCard(g){
      var so = slOffers(g.p.name, g.it), one = {}, live = so.offers.filter(function(o){ return !o.out; }).sort(function(a, b){ return (a.price == null ? 1e9 : a.price) - (b.price == null ? 1e9 : b.price); })
        .filter(function(o){ if(one[o.store.id]) return false; return one[o.store.id] = true; });   /* each store once, at its lowest price */
      var q = prodRoom === 'all' ? g.qty : g.at[prodRoom], each = g.p.per === 'each', unit = each ? '' : ' <small>/ ' + g.p.per + '</small>';
      var need = q.toLocaleString('en-US') + (each ? '' : ' ' + g.p.per + (g.p.per === 'gallon' && q !== 1 ? 's' : ''));
      var btn = function(o){ return slA(o, 'ri-pres-products', slMark(o.store, 1) + '<span class="pd-pr"><span class="sr">Buy ' + RI.esc(g.p.name) + ' at ' + RI.esc(o.store.name) + ', </span><b>' + (o.price != null ? RI.unitPrice(o.price) + unit : 'See price') + '</b></span>' + EXT + '<span class="sr">, opens in a new tab</span>', 'pd-buy'); };
      return '<article class="pd"><div class="pd-img">' + (g.img ? '<img src="' + g.img + '" alt="" loading="lazy">' : RI.icon('camera', 'i-lg')) + (g.pick ? '<span class="pd-pick">Your pick</span>' : '') + '</div>' +
        '<div class="pd-b"><h3>' + RI.esc(plainName(g)) + '</h3><p class="pd-k" title="' + RI.esc(g.p.name) + '">' + RI.esc(g.p.name).replace(/(\w)-(\w)/g, '$1‑$2') + '</p>' +
          '<p class="pd-n">You need <b>' + need + '</b></p>' + (live.length ? '' : '<p class="pd-n"><b>' + RI.unitPrice(g.p.price) + '</b> ' + (each ? 'each' : 'per ' + g.p.per) + '</p>') + '</div>' +
        (live.length ? '<div class="pd-f">' + live.map(btn).join('') + '</div>' : SL && so.offers.length ? '<div class="pd-f"><span class="pd-buy out">Out of stock</span></div>' : '') + '</article>';
    }
    function viewProducts(){
      var all = prodList(), sd = SL ? RI.storeData() : null, rooms = est.rooms.filter(function(r){ return all.some(function(g){ return g.at[r.key]; }); });
      if(prodRoom !== 'all' && !rooms.some(function(r){ return r.key === prodRoom; })) prodRoom = 'all';
      var list = prodRoom === 'all' ? all : all.filter(function(g){ return g.at[prodRoom]; }), age = -1;
      if(SL) all.forEach(function(g){ slOffers(g.p.name, g.it).offers.forEach(function(o){ if(o.price != null) age = Math.max(age, o.age); }); });
      var words = sd ? sd.stores.filter(function(x){ return x.on && x.words; }).map(function(x){ return RI.esc(x.words); }).join(' ') : '';
      pv.innerHTML = '<p class="small muted tab-intro">Product prices only, without labor. <span class="state state-sample">Representative photos</span></p>' +
        '<div class="rc-picker pd-rooms" role="group" aria-label="Show products for">' + [{key:'all', name:'All rooms'}].concat(rooms).map(function(r){ return '<button type="button" class="rc-chip" data-pd-room="' + r.key + '" aria-pressed="' + (r.key === prodRoom) + '">' + RI.esc(r.name) + '</button>'; }).join('') + '</div>' +
        (age >= 0 ? '<details class="pd-disc"><summary><span>We may earn a commission if you buy.' + (words ? ' ' + words : '') + '</span> <u>About store links</u></summary><p>' + RI.esc(sd.disc.text) + ' You buy from the store, so checkout, shipping, returns and warranty are with them. Store prices were checked ' + (age <= 0 ? 'today' : age === 1 ? 'since yesterday' : 'in the last ' + age + ' days') + '.</p></details>' : '') +
        (list.length ? '<div class="pds">' + list.map(prodCard).join('') + '</div>' : '<p class="muted">No products to show. Items you turned off are left out.</p>');
    }
    /* Potential extra costs: conditional work and hidden-condition risks, apart from the base total */
    function viewExtras(){
      pv.innerHTML = '<p class="small muted tab-intro">Work that may be needed if something is found once the job starts. None of it is in any total, and none of it is assumed. A contractor confirms it on site. <span class="state state-sample">Sample list</span></p><ul class="extras">' + RI.EXTRAS.map(function(x){ return '<li><span class="ex-ic">' + RI.icon('warn','i-sm') + '</span><span><b>' + x.t + '</b><span class="small muted">' + x.when + '.</span></span><span class="xsmall muted">' + x.room + '</span></li>'; }).join('') + '</ul>';
    }
    /* Not included: excluded work, stated plainly */
    function viewNotInc(){
      var offs = []; est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(h.off[it.id]) offs.push(r.name + ', ' + it.name.toLowerCase()); }); });
      pv.innerHTML = '<p class="small muted tab-intro">What this estimate does not cover.</p><ul class="notinc">' + RI.NOT_INCLUDED.filter(function(x){ return x !== 'Items you turned off'; }).map(function(x){ return '<li>' + RI.icon('x','i-sm') + '<span>' + x + '</span></li>'; }).join('') +
        '<li>' + RI.icon('x','i-sm') + '<span>Items you turned off' + (offs.length ? ': ' + offs.join('; ') : ' (none right now)') + '</span></li></ul>';
    }
    /* Task lists (user, Nov 27 2026: "too much scrolling"): the Trades tab's open-and-close trade groups; each piece of
       work is one row (room and net quantity beside it) with its tasks as a numbered line, not one table row per task.
       Trades stay open across a package switch. The CSV keeps one row per task. */
    function viewTasks(){
      var openG = [].slice.call(pv.querySelectorAll('.tk .tv-g[open]')).map(function(d){ return d.getAttribute('data-g'); });
      var work = []; est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(RI.isHeld(it) || h.off[it.id]) return; var a = it.pk[h.pk]; if(a[1] == null) return; work.push({trade:it.trade, room:r.name, act:a[0], qty:it.qty, steps:tasksFor(it, a[0]).map(function(t){ return t[1]; })}); }); });
      work.sort(function(a, b){ return a.trade.localeCompare(b.trade); });
      var rows = [], groups = [];
      work.forEach(function(w){
        w.steps.forEach(function(s){ rows.push([w.trade, s, w.room, w.qty, w.act]); });
        var g = groups[groups.length - 1]; if(!g || g.trade !== w.trade){ g = {trade:w.trade, work:[], rooms:{}, n:0}; groups.push(g); }
        g.work.push(w); g.rooms[w.room] = 1; g.n += w.steps.length;
      });
      var pkName = RI.PACKAGES.filter(function(x){ return x.key === h.pk; })[0].name, plural = function(n, w){ return n + ' ' + w + (n === 1 ? '' : 's'); };
      var lower = function(s){ return s.charAt(0).toLowerCase() + s.slice(1); };
      function row(w){
        var steps = w.steps.length === 1 && w.steps[0] === w.act ? '' : '<ol class="tk-steps">' + w.steps.map(function(s){ return '<li>' + RI.esc(s) + '</li>'; }).join('') + '</ol>';
        return '<li class="tk-i"><div class="tk-top"><b>' + RI.esc(w.act) + '</b><span class="tk-where">' + RI.esc(w.room) + ' · ' + RI.esc(w.qty) + '</span></div>' + steps + '</li>';
      }
      pv.innerHTML = '<div class="tasks-head"><p class="small muted">Tasks for the ' + pkName + ' goal, by trade, with net quantities. Turned-off items are left out.</p>' +
        (groups.length ? '<div class="tasks-act"><button type="button" class="linkbtn small" id="tk-all" aria-controls="tk-list">Open all</button><button type="button" class="btn btn-secondary btn-sm" id="csv">' + RI.icon('file','i-sm') + 'Download CSV</button></div>' : '') + '</div>' +
        (groups.length ? '<div class="tv tk" id="tk-list">' + groups.map(function(g){
          var rk = Object.keys(g.rooms);
          return '<details class="tv-g" data-g="' + RI.esc(g.trade) + '"' + (openG.indexOf(g.trade) >= 0 ? ' open' : '') + '><summary><span class="tv-n"><b>' + RI.esc(g.trade) + '</b><small>' + plural(g.work.length, 'item') + ' · ' + plural(g.n, 'task') + ' · ' + (rk.length === 1 ? RI.esc(rk[0]) : rk.length + ' rooms') + '</small></span><span class="tv-chev" aria-hidden="true"></span></summary>' +
            '<div class="tv-body"><ul class="tk-l">' + g.work.map(row).join('') + '</ul>' +
            '<button type="button" class="tv-close" data-tv-close>Close ' + RI.esc(lower(g.trade)) + '<span class="tv-chev up" aria-hidden="true"></span></button></div></details>';
        }).join('') + '</div>' : '<p class="tk-empty small">Nothing to list for the ' + pkName + ' goal. Every item is turned off or not priced yet.</p>');
      if(!groups.length) return;
      var list = pv.querySelector('#tk-list'), all = pv.querySelector('#tk-all'), ds = list.querySelectorAll('.tv-g');
      function sync(){ var shut = [].some.call(ds, function(d){ return !d.open; }); all.textContent = shut ? 'Open all' : 'Close all'; all.setAttribute('aria-expanded', !shut); }
      list.addEventListener('toggle', sync, true); sync();
      all.addEventListener('click', function(){ var shut = [].some.call(ds, function(d){ return !d.open; }); [].forEach.call(ds, function(d){ d.open = shut; }); });
      pv.querySelector('#csv').addEventListener('click', function(){
        var csv = 'Trade,Task,Room,Net quantity,Action\n' + rows.map(function(r){ return r.map(function(c){ return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
        var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'})); a.download = A.addr(h).replace(/\W+/g, '-').toLowerCase() + '-tasks.csv'; doc.body.appendChild(a); a.click(); a.remove();
        RI.toast('Task list downloaded.', 'file');
      });
    }
    /* how: 'sk' another tab (a skeleton for a beat, then the view fades in), 'fade' new numbers on the same view,
       nothing for the first draw */
    function show(v, how){
      tab = v; view.querySelectorAll('#views [data-v]').forEach(function(b){ b.setAttribute('aria-selected', b.getAttribute('data-v') === v); });
      /* opening Not confirmed stops the badge's pulse early */
      if(v === 'unk'){ var nb = view.querySelector('#views .n-pulse'); if(nb) nb.classList.remove('n-pulse'); }
      var fill = function(){ ({where:viewWhere, rooms:viewRooms, trades:viewTrades, products:viewProducts, unk:viewUnk, extras:viewExtras, notinc:viewNotInc, sys:viewSys, tasks:viewTasks})[v](); RI.fillIcons(pv); };
      if(!how) return fill();
      if(how === 'fade' && v === 'rooms' && pv.querySelector('#pv-card')) return drawCard();
      RI.RoomCard.swap(pv, fill, {sk:how === 'sk' ? (v === 'rooms' ? 'rooms' : 'list') : null, side:v === 'rooms'});
    }
    view.querySelector('#views').addEventListener('click', function(e){ var b = e.target.closest('[data-v]'); if(b && b.getAttribute('data-v') !== tab) show(b.getAttribute('data-v'), 'sk'); });
    A.fitTabs(view.querySelector('#views'));

    function setPk(k){ h.pk = k; save(); seg.querySelectorAll('[data-pk]').forEach(function(b){ b.setAttribute('aria-selected', b.getAttribute('data-pk') === k); }); RI.syncSeg(seg); totals(true); show(tab, 'fade'); }
    seg.addEventListener('click', function(e){ var b = e.target.closest('[data-pk]'); if(b) setPk(b.getAttribute('data-pk')); });
    view.addEventListener('click', function(e){ if(!e.target.closest('[data-unpick-all]')) return; delete h.picks[h.pk]; save(); totals(true); if(tab === 'rooms') drawCard('fade'); else show(tab, 'fade'); refreshRooms(); RI.toast('Back to the ' + PN[h.pk] + ' products.', 'check'); });
    seg.addEventListener('keydown', function(e){ if(e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; var ks = ['E','S','P'], n = ks[(ks.indexOf(h.pk) + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; setPk(n); seg.querySelector('[data-pk="' + n + '"]').focus(); });

    pv.addEventListener('click', function(e){
      /* Where to start: "See all N jobs, room by room" opens the Rooms tab and brings the tab row to the top */
      var wa = e.target.closest('[data-wh-rooms]'); if(wa){ var rt = view.querySelector('#views [data-v="rooms"]'); rt.click(); RI.Report.goTo(view.querySelector('#views'), [doc.querySelector('.app-top'), view.querySelector('#pr-bar')]); rt.focus({preventScroll:true}); return; }
      /* the close row at the end of an open trade: closes it, keeps its header in view and the focus on it */
      var tc = e.target.closest('[data-tv-close]'); if(tc){ var dg = tc.closest('details'), sm = dg.querySelector('summary'); dg.open = false; if(sm.getBoundingClientRect().top < 80) sm.scrollIntoView({block:'center', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); sm.focus({preventScroll:true}); return; }
      var sh = e.target.closest('[data-shot],[data-shot-step]'); if(sh){ showShot(sh.hasAttribute('data-shot') ? +sh.getAttribute('data-shot') : (shot[selRoom] || 0) + +sh.getAttribute('data-shot-step'), false, sh.classList.contains('rc-next') ? '.rc-next' : sh.classList.contains('rc-prev') ? '.rc-prev' : null); return; }
      var ph = e.target.closest('[data-ph]'); if(ph){ var kk = ph.getAttribute('data-ph').split('|'), pp = (h.photos[kk[0]] || []).filter(function(x){ return x.state === 'done'; })[+kk[1]]; if(pp) A.dialog(RI.esc(est.rooms.filter(function(r){ return r.key === kk[0]; })[0].name), '<img class="plan-view" src="' + pp.src + '" alt="' + RI.esc(pp.name) + '">', {wide:true}); return; }
      var wt = e.target.closest('[data-wtb]'); if(wt){ var wit = itemById(wt.getAttribute('data-wtb')); if(wit) wtbPanel(wit); return; }
      var sw = e.target.closest('[data-swap]'); if(sw){ var sit = itemById(sw.getAttribute('data-swap')); if(sit) swapPanel(sit); return; }
      var up = e.target.closest('[data-unpick]'); if(up){ applyPick(up.getAttribute('data-unpick'), null); return; }
      var pick = e.target.closest('[data-pick]'); if(pick){ if(pick.getAttribute('data-pick') !== selRoom){ selRoom = pick.getAttribute('data-pick'); drawCard('room'); } return; }
      var pr = e.target.closest('[data-pd-room]'); if(pr){ prodRoom = pr.getAttribute('data-pd-room'); viewProducts(); RI.fillIcons(pv); var nb = pv.querySelector('[data-pd-room="' + prodRoom + '"]'); if(nb){ nb.focus({preventScroll:true}); nb.scrollIntoView({block:'nearest', inline:'nearest'}); } return; }
      var en = e.target.closest('[data-end]'); if(en){ if(en.getAttribute('data-end') !== end){ end = en.getAttribute('data-end'); h.end = end; save(); drawEnd(); } }
    });
    /* The strip of a room's photos: the arrow keys move along it and show the photo */
    pv.addEventListener('keydown', function(e){
      var b = e.target.closest && e.target.closest('.rc-shot'); if(!b || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault(); showShot(+b.getAttribute('data-shot') + (e.key === 'ArrowRight' ? 1 : -1), true);
    });
    pv.addEventListener('change', function(e){
      var id = e.target.getAttribute('data-id'); if(!id) return;
      var on = e.target.checked, note = [];
      if(!on){ h.off[id] = true; (RI.DEPS[id] || []).forEach(function(d){ if(!h.off[d[0]]){ h.off[d[0]] = true; note.push(d[1]); } }); }
      else { delete h.off[id]; Object.keys(RI.DEPS).forEach(function(parent){ RI.DEPS[parent].forEach(function(d){ if(d[0] === id && h.off[parent]){ delete h.off[parent]; note.push('Turned back on with it: ' + d[1].toLowerCase()); } }); }); }
      save();
      pv.querySelectorAll('[data-item]').forEach(function(row){ var iid = row.getAttribute('data-item'), cb = row.querySelector('input[data-id]'); row.classList.toggle('off', !!h.off[iid]); if(cb) cb.checked = !h.off[iid]; });
      if(note.length) RI.toast((on ? '' : 'Also turned off. ') + note.join(' '), 'info');
      totals(true); refreshRooms();
      if(tab === 'trades'){ viewTrades(true); var f = pv.querySelector('input[data-id="' + id + '"]'); if(f) f.focus(); }
    });

    /* Share */
    view.querySelector('#share').addEventListener('click', function(){
      function link(sh){ return location.origin + location.pathname.replace(/app\/.*$/, '') + 's/?t=' + sh.token; }
      function body(){
        var sh = (h.shares || []).filter(function(x){ return x.active; })[0];
        return sh ? '<p>Anyone with this link can see the presentation, read-only. It is not shown in search engines.</p><div class="share-row"><input class="input" id="sh-url" readonly value="' + link(sh) + '"><button type="button" class="btn btn-primary" id="sh-copy">Copy</button></div>' +
          '<div class="cta-row" style="justify-content:space-between"><a class="textlink" href="' + link(sh) + '" target="_blank" rel="noopener">Open the share view</a><button type="button" class="linkbtn" id="sh-off">Turn off this link</button></div><p class="xsmall muted">Created ' + A.date(sh.created) + '. Shows the ' + RI.PACKAGES.filter(function(x){ return x.key === h.pk; })[0].name + ' goal and every item you have on.</p>'
          : '<p>Create a private, read-only link for a partner, an agent or a lender. You can turn it off at any time.</p><button type="button" class="btn btn-primary" id="sh-make">' + RI.icon('share','i-sm') + 'Create a share link</button>' + ((h.shares || []).length ? '<p class="xsmall muted">' + h.shares.length + ' earlier link' + (h.shares.length > 1 ? 's are' : ' is') + ' turned off.</p>' : '');
      }
      var d = A.dialog('Share this presentation', '<div id="sh-b">' + body() + '</div>' + (A.proOn() ? '<p class="xsmall muted pro-share">Sharing never uses a credit.</p>' : ''));
      d.addEventListener('click', function(e){
        if(e.target.closest('#sh-make')){ h.shares = h.shares || []; h.shares.push({token:A.uid('s') + A.uid(''), created:Date.now(), active:true, forName:h.client || A.me().name}); save(); RI.track('share_created', {house:h.id}); d.querySelector('#sh-b').innerHTML = body(); RI.fillIcons(d); RI.toast('Share link created.', 'share'); }
        if(e.target.closest('#sh-copy')){ var u = d.querySelector('#sh-url'); u.select(); (navigator.clipboard ? navigator.clipboard.writeText(u.value) : Promise.reject()).then(function(){ RI.toast('Link copied.', 'share'); }, function(){ doc.execCommand && doc.execCommand('copy'); RI.toast('Link copied.', 'share'); }); }
        if(e.target.closest('#sh-off')){ h.shares.forEach(function(x){ x.active = false; }); save(); d.querySelector('#sh-b').innerHTML = body(); RI.fillIcons(d); RI.toast('The link is turned off. Anyone who opens it sees that it has expired.'); }
      });
    });
    /* PDF through the browser's print dialog: every room, one after another, with what each one buys.
       The screen goes back to the one-room view once the dialog closes. */
    /* The PDF report (user, Nov 2026; INT70-A01): the house, the three package budgets, the chosen package by trade,
       every room's products with one installed price each (product and labor together), what is not confirmed, what is not included and the house
       systems as advice. Same numbers as the screen; never a price source or a price date. */
    function reportHtml(){
      var R = RI.RoomCard, E = end, pkd = RI.PACKAGES.filter(function(p){ return p.key === h.pk; })[0], held = A.heldCount(est), nh = held.u + held.m;
      var rg = function(lo, hi){ return RI.money(lo) + ' to ' + RI.money(hi); }, esc = RI.esc;
      var facts = (est.facts && est.facts.length ? est.facts.filter(function(f){ return f[0] !== 'Photos'; }).map(function(f){ return f[0] + ' ' + f[1]; }) : [h.facts && h.facts.year ? 'Built ' + h.facts.year : '', h.facts && h.facts.sqft ? (+h.facts.sqft).toLocaleString('en-US') + ' sq ft' : '', h.facts && h.facts.beds ? h.facts.beds + ' bed' : '', h.facts && h.facts.baths ? h.facts.baths + (h.facts.halfBaths ? '.5' : '') + ' bath' : '']).filter(Boolean).join(' · ');
      var by = {}; est.rooms.forEach(function(r){ r.items.forEach(function(it){ var a = it.pk[h.pk]; if(RI.isHeld(it) || !a || a[1] == null || h.off[it.id]) return; var g = RI.tradeOf(it), lv = RI.lineVals(it, h.pk); by[g] = by[g] || [0, 0]; by[g][0] += lv[0]; by[g][1] += lv[1]; }); });
      var tr = Object.keys(by).sort(function(x, y){ return by[y][1] - by[x][1]; }), t = RI.totals(h.pk, h.off);
      var offs = [], unk = [];
      est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(h.off[it.id]) offs.push(r.name + ', ' + ((RI.ITEM_PART && RI.ITEM_PART[it.id]) || it.name).toLowerCase()); if(RI.isHeld(it)) unk.push('<li><b>' + esc(r.name) + ', ' + esc(it.name.toLowerCase()) + '.</b> ' + (it.fix ? esc(it.fix) + ' would settle it.' : '') + '</li>'); }); });
      var rooms = est.rooms.map(function(r){
        var lines = r.items.filter(function(it){ return RI.isHeld(it) || (it.pk[h.pk] && it.pk[h.pk][1] != null); }); if(!lines.length) return '';
        var rt = RI.totals(h.pk, h.off, r.key);
        return '<section class="rpt-room"><h3><span>' + esc(r.name) + '</span><span>' + (rt.high ? rg(rt.low, rt.high) : 'Not priced yet') + '</span></h3><table><thead><tr><th>Part</th><th>Product</th><th>Quantity</th><th class="n">Installed</th></tr></thead><tbody>' +
          lines.map(function(it){
            var part = esc((RI.ITEM_PART && RI.ITEM_PART[it.id]) || it.name);
            if(RI.isHeld(it)) return '<tr class="held"><td>' + part + '</td><td colspan="3">Not priced yet' + (it.fix ? ': ' + esc(it.fix).toLowerCase() + ' would settle it' : '') + '</td></tr>';
            var s = R.line(it, h.pk, E), off = !!h.off[it.id];
            return '<tr' + (off ? ' class="off"' : '') + '><td>' + part + (off ? '<small>Turned off</small>' : '') + '</td><td>' + (s.product ? esc(s.product) + (s.work ? '<small>' + esc(s.work) + '</small>' : '') : '<span class="rpt-ns">No product chosen yet</span><small>' + esc(it.pk[h.pk][0]) + '</small>') + '</td><td>' + s.qty + '</td><td class="n">' + RI.money(s.val) + '</td></tr>';
          }).join('') + '</tbody></table></section>';
      }).join('');
      return '<div class="rpt-head"><div><p class="rpt-k">Renovation estimate</p><h1>' + esc(A.addr(h)) + '</h1><p>' + esc(A.place(h)) + (facts ? ' · ' + esc(facts) : '') + '</p></div>' +
          '<div class="rpt-meta"><p>Prepared ' + new Date().toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'}) + '</p><p>Package shown: <b>' + pkd.name + '</b></p>' + (nh ? '<p><span class="rpt-tag">Partial: ' + nh + ' line' + (nh === 1 ? '' : 's') + ' not priced yet</span></p>' : '') + '</div></div>' +
        '<h2>Planning budget by package</h2><table><thead><tr><th>Package</th><th>What it does</th><th class="n">Low to High</th></tr></thead><tbody>' +
          RI.PACKAGES.map(function(p){ var x = RI.totals(p.key, h.off); return '<tr' + (p.key === h.pk ? ' class="cur"' : '') + '><td>' + p.name + (p.key === h.pk ? ' (shown below)' : '') + '</td><td>' + p.goal + '</td><td class="n">' + rg(x.low, x.high) + '</td></tr>'; }).join('') +
          '</tbody></table><p class="rpt-note">Contingency is not included. Keep some money aside for what is found once work starts. Items you turned off are left out of every budget.</p>' +
        '<h2>' + pkd.name + ', by trade</h2><table><thead><tr><th>Trade</th><th class="n">Low to High</th></tr></thead><tbody>' + tr.map(function(k){ return '<tr><td>' + esc(k) + '</td><td class="n">' + rg(by[k][0], by[k][1]) + '</td></tr>'; }).join('') +
          '<tr class="tot"><td>Total, ' + pkd.name + '</td><td class="n">' + rg(t.low, t.high) + '</td></tr></tbody></table>' +
        '<h2>' + pkd.name + ', room by room</h2><p class="rpt-note">Installed prices at the ' + (E === 'hi' ? 'high' : 'low') + ' end of each range, product and labor together. The products are the same at both ends.</p>' + rooms +
        (unk.length ? '<h2>Not confirmed, left out of the budget</h2><ul>' + unk.join('') + '</ul>' : '') +
        '<h2>Not included</h2><ul>' + RI.NOT_INCLUDED.filter(function(x){ return x !== 'Items you turned off'; }).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '<li>Items you turned off' + (offs.length ? ': ' + esc(offs.join('; ')) : ' (none)') + '</li></ul>' +
        '<h2>House systems, advice only</h2><ul>' + est.mechanicals.map(function(m){ return '<li><b>' + esc(m.name) + '.</b> ' + esc(m.life || '') + '. Have it inspected.</li>'; }).join('') + '</ul>' +
        '<p class="rpt-foot">An estimate for planning, not a contractor\'s bid. Sample products and prices until Sam\'s product list arrives.</p>';
    }
    view.querySelector('#pdf').addEventListener('click', function(){
      var rp = document.getElementById('rpt'); if(!rp){ rp = document.createElement('div'); rp.id = 'rpt'; rp.className = 'rpt'; document.body.appendChild(rp); }
      rp.innerHTML = reportHtml(); document.documentElement.classList.add('rpt-on');
      window.addEventListener('afterprint', function(){ document.documentElement.classList.remove('rpt-on'); rp.innerHTML = ''; }, {once:true});
      RI.toast('Choose "Save as PDF" in the print dialog.', 'file');
      RI.track('pdf_downloaded', {house:h.id}); setTimeout(function(){ window.print(); }, 400);
    });
    /* Feedback */
    function fbInline(){
      var fb = h.feedback;
      view.querySelector('#fb-inline').innerHTML = fb ? '<div class="fb-done">' + RI.icon('check') + '<span><b>Thank you for your feedback.</b> You said: ' + RI.esc(fb.v) + (fb.note ? '. "' + RI.esc(fb.note) + '"' : '.') + '</span><button type="button" class="linkbtn" id="fb-edit">Change</button></div>'
        : '<div class="fb-ask"><b>Was this estimate useful?</b><div class="fb-opts">' + ['Yes','Somewhat','No'].map(function(v){ return '<button type="button" class="btn btn-secondary btn-sm" data-fbv="' + v + '">' + v + '</button>'; }).join('') + '</div></div>';
      RI.fillIcons(view.querySelector('#fb-inline'));
    }
    function fbDialog(v){
      var d = A.dialog('Your feedback', '<div class="seg-pick" id="fbv">' + ['Yes','Somewhat','No'].map(function(x){ return '<label><input type="radio" name="fbv" value="' + x + '"' + ((v || (h.feedback || {}).v) === x ? ' checked' : '') + '><span>' + (x === 'Yes' ? 'Useful' : x === 'No' ? 'Not useful' : 'Somewhat useful') + '</span></label>'; }).join('') + '</div><div class="field"><label for="fb-note">What would make it better? <span class="opt">(optional)</span></label><textarea class="input" id="fb-note" rows="4">' + RI.esc((h.feedback || {}).note || '') + '</textarea></div><div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-primary" id="fb-send">Send feedback</button></div>');
      d.querySelector('#fb-send').addEventListener('click', function(){ var c = d.querySelector('input[name=fbv]:checked'); if(!c){ RI.toast('Choose one of the three answers.', 'warn'); return; } h.feedback = {v:c.value, note:d.querySelector('#fb-note').value.trim(), at:Date.now()}; save(); RI.track('feedback_sent', {v:c.value}); d.close(); fbInline(); RI.toast('Thank you. Your feedback goes to Sam\'s team.'); });
    }
    view.querySelector('#fb').addEventListener('click', function(){ fbDialog(); });
    view.querySelector('#fb-inline').addEventListener('click', function(e){ var b = e.target.closest('[data-fbv]'); if(b) fbDialog(b.getAttribute('data-fbv')); if(e.target.closest('#fb-edit')) fbDialog(); });

    view.querySelector('#pr-reset').addEventListener('click', function(){ h.off = {}; save(); totals(true); show(tab, 'fade'); RI.toast('All items are back on.'); });
    totals(false); show('where'); fbInline();
    requestAnimationFrame(function(){ RI.syncSeg(seg); });
  }, {nav:'houses'});
})();
