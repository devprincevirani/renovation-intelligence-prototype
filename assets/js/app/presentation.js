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
    /* ---------- Trades: Sam's 7 items for every kind of work (Dec13designoverview.docx; INT67-D04; user, Dec 16) ----------
       Painting is one job for the whole house: its price is set in data.js (RI.PAINT_JOB, Sam's PNT-001 rate on the floor
       above ground plus the finished basement). Each room keeps its share as a line, but the screens show the job once.
       Every other trade shows one block per kind of work, made from the same lines as Rooms, so nothing is counted twice */
    var HP = 'w1-house', PJ = RI.PAINT_JOB || {rate:[4, 6], above:1686, basement:0}, HP_RATE = PJ.rate, HP_ABOVE = PJ.above, HP_BSMT = PJ.basement, HP_FLOOR = HP_ABOVE + HP_BSMT;
    function isHP(it){ return /^w1-/.test(it.id); }
    var hpAll = []; est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(isHP(it)) hpAll.push({r:r, it:it}); }); });
    RI.ITEM_PART[HP] = 'Whole-house painting'; RI.ITEM_LIBRARY[HP] = 'Wall paint'; RI.PRODUCT_IMG[HP] = RI.PRODUCT_IMG.w1;
    function hpOn(){ return hpAll.filter(function(x){ return !RI.isHeld(x.it) && !h.off[x.it.id]; }); }
    function hpVals(){ return hpOn().reduce(function(s, x){ var v = RI.lineVals(x.it, h.pk); return [s[0] + (v[0] || 0), s[1] + (v[1] || 0)]; }, [0, 0]); }
    /* The whole painting job as one line, from the rooms that are on (from every room when all are off, so it can still be read) */
    function hpItem(){
      var l = hpOn(), off = !l.length; if(off) l = hpAll.filter(function(x){ return !RI.isHeld(x.it); }); if(!l.length) return null;
      var it = {id:HP, name:'Whole-house painting', qty:HP_FLOOR.toLocaleString('en-US') + ' sq ft of floor', ev:'inferred', trade:'Painting', pk:{}}, pe = {};
      ['E', 'S', 'P'].forEach(function(k){ var a = l[0].it.pk[k], e; if(!a) return; a = it.pk[k] = a.slice(); if(a[1] != null){ a[1] = a[2] = 0; l.forEach(function(x){ a[1] += x.it.pk[k][1]; a[2] += x.it.pk[k][2]; }); }
        l.forEach(function(x){ var y = (RI.PRODUCT_ENDS[x.it.id] || {})[k]; if(!y) return; if(!e) e = y.slice(0, 5).concat(0); e[5] += y[5]; }); if(e) pe[k] = e; });
      RI.PRODUCT_ENDS[HP] = pe; it.off = off; return it;
    }
    /* What is in the painting price, per package. Standard is Sam's list */
    var HP_JOB = {
      E:{do:['Cover the floor and furniture', 'Fill small marks', 'Paint the walls that need it'], inc:['Walls that need it', 'Paint and supplies', 'Small repairs'], out:['Ceilings, trim and doors', 'Inside the closets', 'Large wall repairs']},
      S:{do:['Cover the floor and furniture', 'Fill small marks and prime where needed', 'Paint two coats'], inc:['Walls and ceilings, two coats', 'Normal preparation and small repairs', 'Paint and labor'], out:['Large wall repairs', 'Inside the closets', 'Outside trim, priced on its own']},
      P:{do:['Cover the floor and furniture', 'Fill small marks and prime where needed', 'Paint two coats'], inc:['Walls and ceilings, two coats', 'Better, low-smell paint', 'Supplies and small repairs'], out:['Trim and doors', 'Inside the closets', 'Large wall repairs']} };
    /* A room's own total, without the painting: that is counted once, for the house */
    function roomT(key){
      var t = RI.totals(h.pk, h.off, key), o = {low:t.low, high:t.high, held:t.held};
      hpOn().forEach(function(x){ if(x.r.key !== key) return; var v = RI.lineVals(x.it, h.pk); o.low -= v[0] || 0; o.high -= v[1] || 0; }); return o;
    }
    function hpRange(){ var v = hpVals(); return v[1] ? RI.range(v[0], v[1]) : 'Turned off'; }
    /* Rooms tab: the room's painting row points to the one job */
    function hpRow(it){
      var off = !!h.off[it.id], im = rowImg(it);
      return '<li class="wb-line wb-c wr wr-hp' + (off ? ' off' : '') + '" data-item="' + it.id + '"><span class="wb-th">' + (im ? '<img src="' + im + '" alt="" decoding="async">' : RI.icon('dot', 'i-lg')) + '</span>' +
        '<div class="wr-tx"><b>Painting</b><span class="wr-p">' + (off ? 'This room is left out' : 'Whole-house painting') + '</span>' +
          '<button type="button" class="wr-go" data-win="' + HP + '">' + RI.icon('refresh', 'i-sm') + 'View or change<span class="sr"> whole-house painting</span></button></div>' +
        '<div class="wr-r"><span class="hp-in">' + (off ? 'Left out' : 'Priced below') + '</span><label class="switch sw wb-inc"><input type="checkbox" data-id="' + it.id + '"' + (off ? '' : ' checked') + '><span class="track"></span><span class="sr">Include painting in this room</span></label></div></li>';
    }
    /* Rooms tab, under the room (and under the phone's room list): the one price, so the rooms and the painting add up to the plan */
    function hpBar(){
      if(!hpAll.some(function(x){ return !RI.isHeld(x.it); })) return '';
      var n = hpOn().length, it = hpItem(), im = rowImg(it);
      return '<section class="hp-bar" aria-label="Whole-house painting"><span class="wb-th">' + (im ? '<img src="' + im + '" alt="">' : '') + '</span><div><h3>Whole-house painting</h3><p>' + (n ? 'One price for ' + n + ' room' + (n === 1 ? '' : 's') + '. It is added once to your plan, not to each room.' : 'Every room is left out. Turn painting on in a room to add it back.') + '</p></div>' +
        '<b class="range-txt">' + hpRange() + '</b><button type="button" class="wr-go" data-win="' + HP + '">' + RI.icon('refresh', 'i-sm') + 'View or change</button></section>';
    }
    /* ---- One block per kind of work in a trade ---- */
    var KIND = {paint:'Whole-house painting', floor:'New floors', carpet:'Carpet cleaning', door:'Doors', doorfix:'Door repairs', base:'Baseboard', front:'Front door', frontfix:'Front door refresh',
      light:'Light fixtures', canlight:'Recessed lights', trim:'Outside trim painting', panel:'Basement walls', panpaint:'Paneling paint', cabE:'Cabinet repairs', cabS:'Cabinet refinishing', cabP:'New cabinets',
      counter:'Countertop', sink:'Sink and faucet', faucet:'Faucet', splash:'Backsplash', glaze:'Tub refinishing', tub:'Tub and surround', vanity:'Vanities', vanfix:'Vanity repairs', toilet:'Toilet', toiletfix:'Toilet repairs'};
    var COUNT = {door:['door', 'doors'], doorfix:['door', 'doors'], front:['door', 'doors'], frontfix:['door', 'doors'], light:['light fixture', 'light fixtures'], canlight:['light', 'lights']};
    var winKin = null;   /* the lines a product change from a Trades block applies to: every room of that kind with that product */
    function kindKey(it){ if(isHP(it)) return 'paint'; var j = jobOf(it), k; for(k in JOB) if(JOB[k] === j) return k; return it.id.split('-')[0]; }
    function kindsOf(g){
      var ks = [], at = {};
      g.lines.forEach(function(l){ var it = l[1], a = it.pk[h.pk]; if(RI.isHeld(it) || !a || a[1] == null) return; var k = kindKey(it), x = at[k]; if(!x){ x = at[k] = {key:k, lines:[]}; ks.push(x); } x.lines.push(l); });
      return ks;
    }
    function kindBlock(x){
      var hp = x.key === 'paint', L = x.lines, n = L.length, it0 = L[0][1], r0 = L[0][0], j = (hp ? HP_JOB[h.pk] : JOB[x.key]) || {inc:[], out:[]};
      var on = L.filter(function(l){ return !h.off[l[1].id]; }), v = on.reduce(function(s, l){ var w = RI.lineVals(l[1], h.pk); return [s[0] + (w[0] || 0), s[1] + (w[1] || 0)]; }, [0, 0]);
      var per = {}; L.forEach(function(l){ per[l[0].key] = (per[l[0].key] || 0) + 1; }); var nr = Object.keys(per).length, onR = {}; on.forEach(function(l){ onR[l[0].key] = 1; }); var nOn = Object.keys(onR).length;
      var uniq = function(a){ return a.filter(function(y, i){ return a.indexOf(y) === i; }); }, nm = function(l){ return RI.esc(l[0].name) + (per[l[0].key] > 1 ? ' · ' + RI.esc(String(l[1].name).toLowerCase()) : ''); };
      var inl = function(l, ic){ return '<ul class="kb-l">' + l.map(function(y){ return '<li>' + RI.icon(ic, 'i-sm') + RI.esc(y) + '</li>'; }).join('') + '</ul>'; };
      var fact = function(t, y){ return '<div><dt>' + t + '</dt><dd>' + y + '</dd></div>'; };
      /* 1. the product, one row per product (the basement floor can differ from the rest) */
      var prods = [], pa = {}; L.forEach(function(l){ var p = RI.productEnd(l[1], h.pk, end); if(!p) return; var gp = pa[p.name]; if(!gp){ gp = pa[p.name] = {p:p, lines:[]}; prods.push(gp); } gp.lines.push(l); });
      var prodRow = function(gp){ var it = gp.lines[0][1], im = rowImg(hp ? (hpItem() || it) : it), where = prods.length > 1 ? '<small>' + uniq(gp.lines.map(function(l){ return RI.esc(l[0].name); })).join(', ') + '</small>' : '';
        return '<div class="kb-pr">' + (im ? '<img src="' + im + '" alt="">' : '<span class="kb-noimg" aria-hidden="true"></span>') + '<span><span class="kb-k">Selected product</span><b>' + RI.esc(gp.p.name) + '</b>' + where + '</span>' +
          '<button type="button" class="wr-go" data-win="' + (hp ? HP : it.id) + '"' + (hp ? '' : ' data-kin="' + gp.lines.map(function(l){ return l[1].id; }).join(',') + '"') + '>' + RI.icon('refresh', 'i-sm') + 'View or change<span class="sr"> ' + RI.esc(gp.p.name) + '</span></button></div>'; };
      /* 2. scope, quantity and pricing basis */
      var sc = uniq(L.map(function(l){ return l[1].pk[h.pk][0]; })), rooms = nOn || nr;
      var scope = sc.length === 1 ? RI.esc(sc[0]) + (nr > 1 ? ' in ' + rooms + ' rooms' : '') : sc.map(RI.esc).join('. ');
      var qty = (function(){
        if(hp) return '<b>' + HP_FLOOR.toLocaleString('en-US') + ' sq ft of floor</b><small>' + HP_ABOVE.toLocaleString('en-US') + ' above ground' + (HP_BSMT ? ' and ' + HP_BSMT.toLocaleString('en-US') + ' in the finished basement' : '') + '</small>';
        if(n === 1){ var m1 = String(it0.qty).match(/^(\d+)\s*(each|fixtures?|doors?)$/i), c1 = m1 && COUNT[x.key]; return '<b>' + (c1 ? m1[1] + ' ' + c1[+m1[1] === 1 ? 0 : 1] : RI.esc(it0.qty)) + '</b><small>' + RI.esc(r0.name) + '</small>'; }
        var u = null, sum = 0, ok = true;
        L.forEach(function(l){ var m = String(l[1].qty).replace(/,/g, '').match(/^([\d.]+)\s*(sq ft|linear ft|each|fixtures?|doors?)/i); if(!m){ ok = false; return; } var uu = /sq ft/i.test(m[2]) ? 'sq ft' : /linear/i.test(m[2]) ? 'linear ft' : 'count'; if(u && u !== uu) ok = false; u = uu; sum += +m[1]; });
        if(ok) return '<b>' + sum.toLocaleString('en-US') + ' ' + (u === 'count' ? (COUNT[x.key] || ['item', 'items'])[sum === 1 ? 0 : 1] : u) + '</b><small>Added up over ' + nr + ' rooms</small>';
        return '<b>' + L.map(function(l){ return RI.esc(l[1].qty); }).join(' and ') + '</b><small>' + uniq(L.map(function(l){ return RI.esc(l[0].name); })).join(', ') + '</small>';
      })();
      var rg = RI.regionOf && RI.stateOfHouse ? RI.regionOf(RI.stateOfHouse(h)) : null;   /* the region's name, never the rate (user, Dec 16); painting shows Sam's rate */
      var basis = hp && h.pk === 'S' ? '<b>$' + HP_RATE[0] + ' to $' + HP_RATE[1] + ' per sq ft of floor</b><small>Michigan rate, not confirmed yet</small>'
        : '<b>' + (rg ? RI.esc(rg.name) + ' prices' : 'Prices in your area') + '</b><small>Installed prices for this work, sample, not confirmed yet</small>';
      /* 4. the kind's name, price and switch; 5. its rooms */
      var sw = hp ? 'data-id="' + HP + '"' : n === 1 ? 'data-id="' + it0.id + '"' : 'data-ids="' + L.map(function(l){ return l[1].id; }).join(',') + '"', name = hp ? KIND.paint : KIND[x.key] || RI.esc((RI.ITEM_PART && RI.ITEM_PART[it0.id]) || it0.name);
      var sub = n === 1 ? RI.esc(r0.name) : !on.length ? 'Every room is left out' : hp ? 'One job, one price for ' + (nOn < nr ? nOn + ' of ' + nr : nr) + ' rooms' : (nOn < nr ? nOn + ' of ' + nr : nr) + ' rooms, each priced on its own';
      var heldP = hp ? hpAll.filter(function(y){ return RI.isHeld(y.it); }) : [];
      return '<section class="kb' + (on.length ? '' : ' off') + '" data-kind="' + x.key + '">' + prods.map(prodRow).join('') +
        '<dl class="kb-f">' + fact('Scope of work', '<b>' + scope + '</b>') + fact('Quantity basis', qty) + fact('Pricing basis', basis) + '</dl>' +
        '<div class="kb-io"><div class="kb-in"><h5 class="kb-k">What\'s included</h5>' + inl(j.inc || [], 'check') + '</div><div class="kb-out"><h5 class="kb-k">Not included</h5>' + inl(j.out || [], 'x') + '</div></div>' +
        '<div class="kb-h"><div><h4>' + name + '</h4><p>' + sub + '</p></div><div class="kb-c"><span class="range-txt">' + (v[1] ? RI.range(v[0], v[1]) : 'Turned off') + '</span><small>Installed cost · labor, ' + (hp ? 'paint' : 'materials') + ' and contractor</small></div>' +
          '<label class="switch sw"><input type="checkbox" ' + sw + (on.length ? ' checked' : '') + '><span class="track"></span><span class="sr">Include ' + name.toLowerCase() + '</span></label></div>' +
        (n > 1 ? '<fieldset class="kb-r"><legend>Rooms in this price</legend><div>' + L.map(function(l){ return '<label><input type="checkbox" data-id="' + l[1].id + '"' + (h.off[l[1].id] ? '' : ' checked') + '><span>' + nm(l) + '</span></label>'; }).join('') + '</div>' +
          '<p>Untick a room to leave it out. The price goes down by that room\'s ' + (hp ? 'share' : 'part') + '.' + (heldP.length ? ' Not confirmed yet: ' + heldP.map(function(y){ return RI.esc(y.r.name.toLowerCase()); }).join(', ') + '.' : '') + '</p></fieldset>' : '') +
      '</section>';
    }
    /* Status of each trade (Sam, INT67-D03/D04: complete, qualified partial, preliminary reference, unavailable), in plain words.
       None on painting: its pricing basis already says the rate is not confirmed (user, Dec 16) */
    function tvStatus(g){
      if(g.lines.some(function(l){ return isHP(l[1]); })) return '';
      var s = !g.hi ? ['notpriced', 'No price yet', 'Nothing in this trade can be priced until we know more.']
        : g.held ? ['sample', 'Some parts not confirmed yet', 'Some parts need a photo or a size first. They are left out of this price.']
        : ['priced', 'Fully priced', 'Every part of this trade has a price. Other trades may still have open parts.'];
      return '<span class="state state-' + s[0] + ' tv-st" title="' + s[2] + '">' + s[1] + '</span>';
    }
    /* Task lists come with Pro (Sam, Nov 27): Pro = everything in the $50 report + task lists */
    var pro = A.proOn(), open = {}, held = A.heldCount(est), tab = 'where';
    open[est.rooms[0].key] = true;
    view.innerHTML = '<div class="app-wrap pres">' +
      '<a class="back" href="#/houses/' + h.id + '">' + RI.icon('arrow','i-sm flip') + 'Price by package</a>' +
      '<header class="pr-head">' + (A.cover(h) ? '<img class="pr-photo" src="' + A.cover(h) + '" alt="' + RI.esc(A.addr(h)) + '">' : '') + '<div class="pr-ht"><p class="label">Presentation' + (h.version > 1 ? ' · version ' + h.version : '') + '</p><h1>' + RI.esc(A.addr(h)) + '</h1><p class="muted small">' + RI.esc(A.place(h)) + ' · ' + RI.esc(h.title || '') + '</p><p class="xsmall muted">Based on: ' + A.photoCount(h) + ' photos' + (Object.keys(h.sizes || {}).length ? ' and your room sizes' : '') + ', as of ' + A.date(h.run.start) + '. Prepared for ' + RI.esc(h.client || A.me().name) + '.</p></div>' +
        '<div class="pr-actions"><button type="button" class="btn btn-secondary btn-sm" id="share">' + RI.icon('share','i-sm') + 'Share</button><button type="button" class="btn btn-secondary btn-sm" id="pdf">' + RI.icon('file','i-sm') + 'PDF</button><button type="button" class="btn btn-secondary btn-sm" id="fb">Feedback</button></div>' + (A.proOn() ? '<p class="pro-free">' + RI.icon('check','i-sm') + 'Downloads and shares use no credit. One correction to this house is free.</p>' : '') + '</header>' +
      '<div class="pr-layout"><aside class="pr-side" id="pr-bar" aria-label="Package and total"><div class="pr-side-in"><div class="seg" role="tablist" aria-label="Package" id="pk"><span class="seg-thumb"></span>' + RI.PACKAGES.map(function(x){ return '<button type="button" role="tab" data-pk="' + x.key + '" aria-selected="' + (x.key === h.pk) + '">' + x.name + '</button>'; }).join('') + '</div>' +
        '<span class="small muted pr-goal" id="pr-goal"></span><div class="pr-total" aria-live="polite"><span class="lbl">Installed cost</span><span class="range-txt" id="pr-tot"></span><div data-scale="0,1"><div class="rl' + (held.u + held.m ? ' partial' : '') + '" id="pr-rl" data-low="0" data-high="0"></div></div>' +
          '<ul class="pr-says"><li class="ps-in">' + RI.icon('check', 'i-sm') + '<span><b id="pr-inc"></b>Products and labor included.</span></li>' +
          (held.u + held.m ? '<li class="ps-un">' + RI.icon('info', 'i-sm') + '<span><button type="button" class="linkbtn" id="pr-unk">' + (held.u + held.m) + ' item' + (held.u + held.m === 1 ? '' : 's') + ' not confirmed yet</button><small>Not in this price. Add a photo or a size to include ' + (held.u + held.m === 1 ? 'it' : 'them') + '.</small></span></li>' +
            /* on a computer the same message is an amber card with a button, so people notice it (Dec 16, option A) */
            '<li class="ps-card"><p class="ps-ct">' + RI.icon('warn', 'i-sm') + '<span>' + (held.u + held.m) + ' item' + (held.u + held.m === 1 ? ' is' : 's are') + ' not in this price</span></p><p class="ps-cx">We could not price ' + (held.u + held.m === 1 ? 'it' : 'them') + ' from your photos. Add a photo or a size to include ' + (held.u + held.m === 1 ? 'it' : 'them') + '.</p><button type="button" class="btn btn-secondary btn-sm" id="pr-unk2">' + RI.icon('camera', 'i-sm') + 'Add photos or sizes</button></li>' : '') +
          '<li class="ps-off" id="pr-offl" hidden>' + RI.icon('minus', 'i-sm') + '<span><span id="pr-off"></span> <button type="button" class="linkbtn pr-reset" id="pr-reset">Turn all on</button></span></li></ul></div><p class="pr-picks" id="pr-picks" hidden></p></div></aside><div class="pr-main">' +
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
      var n = Object.keys(h.off).filter(function(k){ return !isHP({id:k}); }).length + (hpAll.length && !hpOn().length ? 1 : 0); view.querySelector('#pr-off').textContent = n + ' item' + (n > 1 ? 's' : '') + ' turned off.'; view.querySelector('#pr-offl').hidden = !n;
      var jn = 0, jr = 0; est.rooms.forEach(function(r){ var c = r.items.filter(function(it){ return !isHP(it) && !RI.isHeld(it) && !h.off[it.id] && it.pk[h.pk] && it.pk[h.pk][1] != null; }).length; jn += c; if(c) jr++; }); if(hpOn().length) jn++;
      view.querySelector('#pr-inc').textContent = jn + ' job' + (jn === 1 ? '' : 's') + ' in ' + jr + ' room' + (jr === 1 ? '' : 's') + '. ';
      var np = Object.keys(h.picks[h.pk] || {}).filter(function(k){ return k === HP || !isHP({id:k}); }).length, pe = view.querySelector('#pr-picks');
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
    function slMark(st, sm){ return RI.storeMark(st, sm); }
    function slOffers(name, it){ return SL && name ? RI.storeOffers(name, RI.ITEM_LIBRARY[it.id]) : {offers:[]}; }
    function slA(o, camp, inner, cls){ return '<a class="' + cls + '" href="' + RI.esc(RI.storeUrl(o.link, o.store, camp)) + '" target="_blank" rel="noopener sponsored" data-sl="' + o.link.id + '" data-camp="' + camp + '" data-store="' + RI.esc(o.store.name) + '">' + inner + '</a>'; }
    function slDisc(so){ return RI.esc(so.disc.text) + (so.words.length ? ' ' + so.words.map(RI.esc).join(' ') : ''); }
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
    /* ---------- The products of a line, and the price with each (Dec 10, 2026): the line keeps its work, only the product's cost changes ---------- */
    function itemById(id){ if(id === HP) return hpItem(); var f = null; est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(it.id === id) f = it; }); }); return f; }
    function curKey(it){ var k = RI.pickOf(it, h.pk); return k ? k.pk + '|' + k.end : h.pk + '|lo'; }
    function priceWith(it, p){ var a = it.pk[h.pk], base = end === 'hi' ? a[2] : a[1], own = RI.productEndRaw(it, h.pk, 'lo'), v = Math.round(base - (own ? Math.min(own.total, base) : 0) + p.total); return {v:v, d:v - RI.lineVals(it, h.pk)[end === 'hi' ? 1 : 0]}; }
    /* ---------- One window per item (Sam, Dec 14: "a lot of scrolling and a lot of action buttons", "a bigger popup, with a short brief and
       the products"; user, Dec 15). The row keeps one link and the switch. The window holds the work in short steps, the installed
       price, where to buy, this plan's products and a few recommended from the other plans. Picking one shows it before it is used */
    /* What each kind of work is (Sam, Dec 13 design doc: the short brief and "How this price is made"). Included and not included follow
       Sam's price documents (KIT-E05, KIT-E07, LGT-E05, DRT-E07, PNT-E05, BTH-E03, Plumbing assemblies); floors, paneling, the front door and
       the outside trim have no list there yet. saw = what we saw, why = why this work, ask = what a photo cannot show. Sample wording for Sam */
    var JOB = {
      cabE:{do:['Clean the cabinets', 'Adjust the doors so they close', 'Replace two broken hinges'], inc:['Cleaning', 'Door adjustments', 'Two new hinges'], out:['New doors or cabinets'], why:'The boxes are strong, so small repairs are enough.', ask:'Damage behind the cabinets.'},
      cabS:{do:['Clean and prepare the surfaces', 'Put on a strong new finish', 'Fit 18 new handles'], inc:['Cleaning and preparation', 'Primer and finish', 'New handles', 'Adjusting and cleanup'], out:['Repairs to broken boxes', 'A new kitchen layout', 'A new countertop'], why:'The boxes are strong, so a new finish costs less than new cabinets.', ask:'Damage behind the cabinets.'},
      cabP:{do:['Put in the new wall and floor cabinets', 'Fit the doors and handles', 'Adjust and clean up'], inc:['New wall and floor cabinets', 'Normal filler pieces', 'Installation'], out:['Taking out the old cabinets', 'Moving pipes or wires', 'Wall and floor repairs'], why:'Premium changes the look and adds better storage.', ask:'The wall and floor behind the old cabinets.'},
      counter:{do:['Measure your kitchen', 'Cut the new countertop', 'Fit it in place'], inc:['The countertop', 'Cutting it to size', 'Installation'], out:['Taking out the old countertop', 'Special edges or extra cutouts', 'Repairs'], why:'It is the surface you see and use most in the kitchen.', ask:'The cabinets under the old countertop.'},
      sink:{do:['Take out the old sink and faucet', 'Connect the new ones', 'Test for leaks'], inc:['The sink and faucet', 'Connecting to your pipes', 'Leak test and cleanup'], out:['A new hole in the countertop', 'Moving the drain', 'Repairs to old pipes'], why:'It is older. A new one works better.', ask:'The pipes inside the cabinet and wall.'},
      faucet:{do:['Take out the old faucet', 'Connect the new one', 'Test for leaks'], inc:['The faucet', 'Connecting to your pipes', 'Leak test and cleanup'], out:['A new sink', 'Repairs to old pipes'], why:'It is older. A new one works better.', ask:'The pipes inside the cabinet and wall.'},
      splash:{do:['Set the new tile', 'Fill the lines between the tiles', 'Clean up'], inc:['The tile', 'Installation'], out:['Taking off the old tile', 'Wall repairs', 'Moving outlets'], why:'It protects the wall and goes with the new countertop.', ask:'The wall behind the old tile.'},
      floor:{do:['Take up the old floor', 'Get the base ready', 'Put down the new floor'], inc:['The new floor', 'Taking up the old one', 'Installation'], out:['Repairs under the floor', 'Moving heavy furniture'], why:'The old floor is worn, and you see it every day.', ask:'The base under the old floor.'},
      carpet:{do:['Deep clean the carpet', 'Stretch it tight at the doorway'], inc:['Deep cleaning', 'Stretching'], out:['New carpet or flooring'], why:'Cleaning costs much less than a new floor.', ask:'Stains that do not come out.'},
      light:{do:['Take down the old light', 'Connect the new one in the same place', 'Test the switch'], inc:['The new light', 'Taking down the old one', 'Installation'], out:['A new light position', 'New wires or switches', 'Ceiling repairs'], why:'New lights are a small job that makes a room brighter.', ask:'The wires above the ceiling.'},
      canlight:{do:['Cut the openings in the ceiling', 'Put in the lights and a dimmer', 'Test every switch'], inc:['The new lights', 'Cutting the openings', 'Normal wiring'], out:['New circuits', 'Large ceiling repairs', 'Permits'], why:'Lights set into the ceiling give even light across the room.', ask:'What is above the ceiling.'},
      paint:{do:['Cover the floor and furniture', 'Fill small marks and prime where needed', 'Paint two coats'], inc:['Paint and supplies', 'Small repairs', 'Two coats'], out:['Large wall repairs', 'Inside the closets', 'Special coatings'], why:'Fresh paint changes a room for little money.', ask:'How deep the cracks go.'},
      base:{do:['Take off the old baseboard', 'Fit the new one', 'Paint it'], inc:['The new baseboard', 'Taking off the old one', 'Installation and paint'], out:['An extra strip at the floor', 'Wall repairs'], why:'It finishes the edge of the new floor.', ask:'The wall behind the old baseboard.'},
      door:{do:['Take off the old door', 'Fit the new one in the same frame', 'Put on the handle'], inc:['The new door', 'Installation', 'A basic handle'], out:['A new door frame', 'Painting, when it is in the paint price'], why:'The old doors are light and worn.', ask:'If each frame is straight.'},
      doorfix:{do:['Adjust the doors so they close', 'Change the parts that do not work'], inc:['Adjusting', 'Small new parts'], out:['New doors'], why:'The doors are sound and only need small repairs.', ask:'If each frame is straight.'},
      glaze:{do:['Clean and prepare the tub and walls', 'Put on a new smooth finish'], inc:['Preparation', 'The new finish'], out:['A new tub or tile', 'Hidden water damage'], why:'The tub still works, so a new finish costs less than a new tub.', ask:'Water damage behind the tile.'},
      tub:{do:['Take out the old tub and tile', 'Put in the new ones', 'Seal the edges'], inc:['The tub and wall finish', 'Installation', 'Sealing'], out:['Hidden water damage', 'Moving the drain', 'Repairs to the structure'], why:'It is used every day and shows the most wear.', ask:'Water damage behind the tile.'},
      vanity:{do:['Take out the old vanity', 'Put in the new one', 'Connect the faucet and test it'], inc:['The vanity and top', 'Connecting to your pipes', 'Installation'], out:['Moving pipes', 'Wall repairs'], why:'The old one is worn, and it is the first thing you see in the room.', ask:'The pipes in the wall.'},
      vanfix:{do:['Tighten the vanity', 'Seal the top again'], inc:['Tightening', 'New seal'], out:['A new vanity'], why:'It is sound and only needs small repairs.', ask:'The pipes in the wall.'},
      toilet:{do:['Take out the old toilet', 'Set the new one with a new seal', 'Test for leaks'], inc:['The toilet', 'Installation', 'Leak test'], out:['Moving the drain', 'Floor repairs'], why:'A new one uses less water.', ask:'The floor under the toilet.'},
      toiletfix:{do:['Replace the parts in the tank', 'Put in a new seal', 'Test for leaks'], inc:['New parts', 'New seal', 'Leak test'], out:['A new toilet', 'Floor repairs'], why:'New parts keep an older toilet working, so a new one is not needed.', ask:'The floor under the toilet.'},
      panel:{do:['Take down the old paneling', 'Put up smooth new walls', 'Paint them'], inc:['New wall boards', 'Finishing and paint'], out:['Fixing leaks or damp', 'Moving wires'], why:'It makes a dark basement brighter.', ask:'Damp behind the paneling.'},
      panpaint:{do:['Clean the paneling', 'Paint it'], inc:['Cleaning', 'Paint'], out:['New walls', 'Fixing leaks or damp'], why:'Paint makes the room brighter and keeps the walls.', ask:'Damp behind the paneling.'},
      front:{do:['Take out the old door', 'Fit the new one', 'Check that it closes and seals'], inc:['The new door', 'Installation'], out:['Wall repairs around the door', 'A new step or porch'], why:'It keeps out drafts and is the first thing people see.', ask:'The frame around the old door.'},
      frontfix:{do:['Repaint the door', 'Fit new strips to keep out drafts'], inc:['Paint', 'New strips'], out:['A new door'], why:'The door is sound and only needs a refresh.', ask:'The frame around the door.'},
      trim:{do:['Scrape off loose paint', 'Fill and sand the trim', 'Paint it'], inc:['Preparation', 'Paint'], out:['Replacing rotten wood'], why:'Paint protects the wood from rain.', ask:'Rot under the old paint.'} };
    function jobOf(it){ var id = it.id.split('-')[0], k = h.pk, E = k === 'E';
      if(it.id === HP) return Object.assign({}, JOB.paint, {why:'Fresh paint changes every room, and one crew does it in one go.'}, HP_JOB[k]); return JOB[{k1:'cab' + k, k2:'counter', k3:E ? 'faucet' : 'sink', k4:'splash', k5:'floor', k6:k === 'P' ? 'canlight' : 'light', l1:E ? 'carpet' : 'floor', hw1:E ? 'carpet' : 'floor', b1:'floor', s1:'floor', w1:'paint', w3:'light', l2:'base', hw2:'base', w2:E ? 'doorfix' : 'door', b2:E ? 'doorfix' : 'door',
        h1:E ? 'glaze' : 'tub', h2:E ? 'vanfix' : 'vanity', h3:E ? 'toiletfix' : 'toilet', f1:E ? 'faucet' : 'vanity', s2:E ? 'panpaint' : 'panel', x1:E ? 'frontfix' : 'front', x2:'trim'}[id]]; }
    /* Only what a photo shows (Sam, Dec 14: a photo cannot show a leak; user, Dec 16) */
    var SAW = {k1:'Wood cabinets with strong boxes and two broken hinges.', k2:'An older plastic laminate countertop.', k3:'An older sink and faucet.', k4:'An older tile backsplash.', k5:'A worn vinyl floor.', k6:'One older ceiling light.', l1:'Worn carpet.', hw1:'Worn carpet.', b1:'Carpet.', s1:'Carpet.', w1:'Marks and wear on the walls.', w2:'Light inside doors.', w3:'Older lights.', l2:'Older painted baseboard.', hw2:'Older painted baseboard.', b2:'Closet doors that stick.',
      h1:'An older tub with tile walls.', h2:'A worn vanity and top.', h3:'An older toilet.', f1:'A small, worn vanity.', s2:'Dark wood paneling.', x1:'An older front door.', x2:'Paint peeling in spots.'};
    /* The same photo of a product as on the Products tab, so one product never has two pictures */
    function picOf(p, it){ return prodPhoto(p.name, it, p.img); }
    function rowImg(it){ var p = RI.productEnd(it, h.pk, end); return p ? picOf(p, it) : RI.RoomCard.endImg(it, h.pk, end) || productImg(it); }
    function othersOf(it){ var so = RI.swapOptions(it, h.pk); return Math.max(0, so.same.length + so.other.length - 1); }
    function simpleRow(it){
      if(isHP(it)) return hpRow(it);
      var a = it.pk[h.pk], p = RI.productEnd(it, h.pk, end), v = RI.lineVals(it, h.pk)[end === 'hi' ? 1 : 0], n = othersOf(it), im = rowImg(it), nm = RI.RoomCard.partName(it), off = !!h.off[it.id], isNew = p && /^(replace|new|install|add|remove)/i.test(a[0]);
      return '<li class="wb-line wb-c wr' + (off ? ' off' : '') + '" data-item="' + it.id + '"><span class="wb-th">' + (im ? '<img src="' + im + '" alt="" decoding="async">' : RI.icon('dot', 'i-lg')) + '</span>' +
        '<div class="wr-tx"><b>' + RI.esc(nm) + '</b><span class="wr-p">' + RI.esc(isNew ? p.name : a[0].split(',')[0]) + '</span>' +
          '<button type="button" class="wr-go" data-win="' + it.id + '">' + (n ? RI.icon('refresh', 'i-sm') + 'View or change' : 'View details') + '<span class="sr"> ' + RI.esc(nm) + '</span></button></div>' +
        '<div class="wr-r"><span class="wb-endv">' + RI.money(v) + '</span><span class="wr-rg">' + RI.range(RI.lineVals(it, h.pk)[0], RI.lineVals(it, h.pk)[1]) + '</span>' + (RI.pickOf(it, h.pk) ? '<span class="wb-mine">Your pick</span>' : '') +
          '<label class="switch sw wb-inc"><input type="checkbox" data-id="' + it.id + '"' + (off ? '' : ' checked') + '><span class="track"></span><span class="sr">Include ' + RI.esc(nm) + '</span></label></div></li>';
    }
    function itemWindow(it){
      var so = RI.swapOptions(it, h.pk), cur = curKey(it), all = so.same.concat(so.other), sel = cur, room = est.rooms.filter(function(r){ return r.items.indexOf(it) > -1; })[0], nm = RI.RoomCard.partName(it), a = it.pk[h.pk], from = RI.ITEM_FROM && RI.ITEM_FROM[it.id];
      var get = function(k){ return all.filter(function(p){ return p.key === k; })[0]; }, c0 = get(cur) || all[0] || RI.productEnd(it, h.pk, end), rank = {E:0, S:1, P:2}, more = false;
      /* Recommended, up to three: the nearest step up from a higher plan, the nearest product that really costs less, then
         the next nearest ones. The rest wait behind "Show more" */
      var now = c0 ? c0.price : 0, near = so.other.slice().sort(function(a, b){ return Math.abs(a.price - now) - Math.abs(b.price - now); });
      var pickUp = near.filter(function(p){ return rank[p.pk] > rank[h.pk] && p.price > now; })[0], pickLess = near.filter(function(p){ return p.price < now; })[0];
      var rec = [pickUp, pickLess].concat(near).filter(function(p, i, l){ return p && l.indexOf(p) === i; }).slice(0, 3), rest = so.other.filter(function(p){ return rec.indexOf(p) < 0; });
      var cost = function(p){ return priceWith(it, p); }, dif = function(d){ return d === 0 ? 'Same price' : (d > 0 ? '+' : '−') + RI.money(Math.abs(d)); };
      var per = function(p){ return p.per === 'each' ? (p.qty === 1 ? '1 piece' : p.qty + ' pieces') : p.qty.toLocaleString('en-US') + ' ' + p.per + (p.per === 'gallon' && p.qty !== 1 ? 's' : ''); };
      var card = function(p){ var w = cost(p), on = p.key === sel, im = picOf(p, it);
        return '<label class="iw-o"><input type="radio" name="iw-p" value="' + RI.esc(p.key) + '"' + (on ? ' checked' : '') + '><span class="iw-ph">' + (im ? '<img src="' + im + '" alt="" loading="lazy" decoding="async">' : RI.icon('camera', 'i-lg')) + (p.key === cur ? '<span class="iw-now">In your plan now</span>' : '') + '</span>' +
          '<span class="iw-n">' + RI.esc(p.name) + '</span><span class="iw-d' + (w.d < 0 ? ' less' : '') + '">' + (p.key === cur ? RI.money(w.v) : dif(w.d)) + '</span>' +
          (p.pk !== h.pk ? '<span class="iw-t">From the ' + PN[p.pk] + ' plan</span>' : '') + '</label>'; };
      var stores = function(p){ var s = slOffers(p.name, it); if(!s.offers.length) return SL ? '<p class="iw-no">We do not have a store link for this product yet.</p>' : '';
        return '<div class="iw-st">' + s.offers.map(function(o){ if(o.out) return '<span class="iw-s out">' + slMark(o.store) + '<span><b>' + RI.esc(o.store.name) + '</b><small>Out of stock</small></span></span>';
          return slA(o, 'ri-pres-rooms', slMark(o.store) + '<span><b>' + RI.esc(o.store.name) + '</b><small>' + (o.price != null ? RI.unitPrice(o.price) + ' ' + (p.per === 'each' ? 'each' : 'per ' + p.per) : 'See the price there') + '</small></span>' + EXT, 'iw-s'); }).join('') + '</div><p class="iw-fine">' + slDisc(s) + ' You buy from the store, not from us.</p>'; };
      var ends = function(p){ var v = RI.lineVals(it, h.pk), cw = RI.lineVals(it, h.pk)[end === 'hi' ? 1 : 0], d = p && p.key ? cost(p).v - cw : 0; return [v[0] + d, v[1] + d]; };
      var side = function(){ var p = get(sel) || c0, im = p && picOf(p, it), e = ends(p);
        return '<div class="iw-big">' + (im ? '<img src="' + im + '" alt="">' : RI.icon('camera', 'i-lg')) + '</div>' +
          '<div class="iw-info"><h3>' + RI.esc(p ? p.name : a[0]) + '</h3><p class="iw-q">' + (p ? per(p) : RI.esc(it.qty || '')) + (from ? ' · Replaces your ' + RI.esc(from.toLowerCase()) : '') + '</p>' +
          '<p class="iw-pr"><b>' + RI.range(e[0], e[1]) + '</b><span>Installed cost, low to high. Product and labor together.</span></p>' +
          (othersOf(it) ? '<button type="button" class="linkbtn iw-jump">See ' + othersOf(it) + ' other choice' + (othersOf(it) === 1 ? '' : 's') + '</button>' : '') +
          (p && SL && !phone() ? '<h4>Where to buy it</h4>' + stores(p) : '') + '</div>' + (phone() ? '<label class="iw-inc"><span>In my plan</span><span class="switch"><input type="checkbox" id="iw-inc"' + (h.off[it.id] ? '' : ' checked') + '><span class="track"></span></span></label>' : ''); };
      /* The short brief, then how the price is made (Sam, Dec 13 design doc) */
      var about = function(){ var p = get(sel) || c0, j = jobOf(it) || {do:[], inc:[], out:[], why:'', ask:''}, e = ends(p), T = RI.totals(h.pk, h.off), off = it.id === HP ? !!it.off : !!h.off[it.id], v = RI.lineVals(it, h.pk), id = it.id.split('-')[0], ev = it.ev || 'observed';
        var rg = RI.regionOf(RI.stateOfHouse(h));   /* the customer's region (Sam, Dec 13: pricing basis = regional installed rate); its name, never the rate */
        var d0 = e[0] - v[0], d1 = e[1] - v[1], q = function(t, x){ return '<div><dt>' + t + '</dt><dd>' + x + '</dd></div>'; }, li = function(l, ic){ return '<ul class="iw-' + ic + '">' + l.map(function(x){ return '<li>' + RI.icon(ic, 'i-sm') + x + '</li>'; }).join('') + '</ul>'; };
        return '<dl class="iw-b">' + q('What we saw', SAW[id] || 'Seen in your photos.') + q('What we suggest', RI.esc(a[0]) + '.' + (sel !== cur || RI.pickOf(it, h.pk) ? ' You are looking at ' + RI.esc(p.name) + ' instead.' : '')) + q('Why', j.why) + q('Not sure yet', (ev === 'inferred' ? 'The size is our estimate, not measured. ' : '') + j.ask) +
            q('Effect on your price', off ? 'It is turned off, so it adds nothing to your plan now.' : 'Your plan is ' + RI.range(T.low + d0, T.high + d1) + ' with it, and ' + RI.range(T.low - v[0], T.high - v[1]) + ' without it.') + '</dl>' +
          (phone() ? '<details class="iw-how"><summary><h3>How this price is made</h3></summary>' : '<section><h3>How this price is made</h3>') + '<ol class="iw-steps">' + j.do.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ol>' +
            '<div class="iw-two"><div><h4>Included</h4>' + li(j.inc, 'check') + '</div><div><h4>Not included</h4>' + li(j.out, 'x') + '</div></div>' +
            '<dl class="iw-m">' + (p && p.total ? q('Materials', RI.money(p.total) + '<small>A set amount for the product, already inside the installed cost.</small>') : '') + (it.id === HP ? q('Size', it.qty + '<small>Every room, with the finished basement.</small>') + q('Price based on', h.pk === 'S' ? '$' + HP_RATE[0] + ' to $' + HP_RATE[1] + ' for each sq ft of floor<small>An early rate for Michigan, not confirmed yet.</small>' : (rg ? RI.esc(rg.name) + ' prices' : 'Prices in your area') + '<small>Sample prices, not confirmed yet.</small>') + q('Rooms', '<ul class="iw-rooms">' + (it.off ? hpAll : hpOn()).map(function(x){ return '<li>' + RI.esc(x.r.name) + '</li>'; }).join('') + '</ul>') : q('Size', (p ? per(p) : RI.esc(it.qty || '')) + '<small>' + (ev === 'inferred' ? 'Estimated from a typical room.' : 'From your photos and answers.') + '</small>') + q('Price based on', (rg ? RI.esc(rg.name) + ' prices' : 'Prices in your area') + '<small>What this work usually costs in your region.</small>')) + '</dl>' +
            '<p class="iw-fine">Sample wording and prices, until Sam confirms them.</p>' + (phone() ? '</details>' : '</section>'); };
      var foot = function(){ var p = get(sel), same = sel === cur || !p, w = !same && cost(p);
        return '<span class="iw-sum" aria-live="polite">' + (same ? 'This is in your plan now.' : w.d ? '<b>' + RI.money(Math.abs(w.d)) + (w.d > 0 ? ' more' : ' less') + '</b> than your plan now' : '<b>Same price</b> as your plan now') + '</span>' +
          (same ? '<button type="button" class="btn btn-primary" data-dlg-close>Done</button>' : '<button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" id="iw-use">Use this product</button>'); };
      var lists = function(){ var bl = so.blocked.filter(function(k){ return it.pk[k] && it.pk[k][1] != null; });
        return (so.same.length ? '<section><h3>In your ' + PN[h.pk] + ' plan</h3><div class="iw-g">' + so.same.map(card).join('') + '</div></section>' : '') +
          (rec.length ? '<section><h3>We also recommend</h3><p>From the other plans. Each price shows the difference from your plan now.</p><div class="iw-g">' + rec.concat(more ? rest : []).map(card).join('') + '</div>' + (rest.length && !more ? '<button type="button" class="linkbtn iw-more" id="iw-more">Show ' + rest.length + ' more</button>' : '') + '</section>' : '') +
          (bl.length ? '<section><h3>Want to do more or less?</h3>' + bl.map(function(k){ return '<p class="iw-alt"><span><b>' + PN[k] + '</b>' + RI.esc(it.pk[k][0]) + '</span><span>' + RI.range(it.pk[k][1], it.pk[k][2]) + '</span></p>'; }).join('') + '<p>This is different work. Switch the whole plan to see it.</p></section>' : ''); };
      var tab = 'about', n = othersOf(it), many = all.length > 1 || so.blocked.length, shop = phone() && SL && !!c0;
      var d = A.dialog('<small class="iw-room">' + RI.esc(room ? room.name : it.id === HP ? 'One job for the house' : '') + '</small>' + RI.esc(nm), '<div class="iw"><div class="iw-side"></div><div class="iw-main">' + (many || shop ? '<div class="iw-tabs" role="tablist"><button type="button" role="tab" data-iw="about">' + (phone() ? 'The work' : 'About this work') + '</button>' + (many ? '<button type="button" role="tab" data-iw="pick">' + (phone() ? 'Choices' : 'Other choices') + (n ? ' <span>' + n + '</span>' : '') + '</button>' : '') + (shop ? '<button type="button" role="tab" data-iw="buy">Buy</button>' : '') + '</div>' : '') + '<div class="iw-pane" role="tabpanel"></div></div></div><div class="iw-foot"></div>');
      d.classList.add('iw-dlg'); d.addEventListener('click', slClick);
      var S = d.querySelector('.iw-side'), W = d.querySelector('.iw'), M = d.querySelector('.iw-pane'), F = d.querySelector('.iw-foot'), draw = function(l){ S.innerHTML = side(); F.innerHTML = foot(); if(l || tab !== 'pick') M.innerHTML = tab === 'about' ? about() : tab === 'buy' ? stores(get(sel) || c0) : lists();
        d.querySelectorAll('[data-iw]').forEach(function(t){ var on = t.getAttribute('data-iw') === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; }); }; draw(true);
      var go = function(t){ tab = t; draw(true); d.querySelector('.iw-main').scrollTop = 0; };
      d.addEventListener('change', function(e){ if(e.target.id === 'iw-inc'){ var rc = pv.querySelector('.wr input[data-id="' + it.id + '"]'); if(rc && rc.checked !== e.target.checked) rc.click(); draw(true); d.querySelector('#iw-inc').focus(); return; } if(e.target.name !== 'iw-p') return; sel = e.target.value; draw(); });
      d.addEventListener('keydown', function(e){ if(!e.target.matches('[data-iw]') || !/^Arrow(Left|Right)$/.test(e.key)) return; var ts = [].map.call(d.querySelectorAll('[data-iw]'), function(x){ return x.getAttribute('data-iw'); }); go(ts[(ts.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : ts.length - 1)) % ts.length]); d.querySelector('[data-iw="' + tab + '"]').focus(); });
      d.addEventListener('click', function(e){ var tb = e.target.closest('[data-iw]'); if(tb) go(tb.getAttribute('data-iw'));
        if(e.target.closest('.iw-jump')){ go('pick'); W.scrollTop = d.querySelector('.iw-main').offsetTop - W.offsetTop; }
        if(e.target.closest('#iw-more')){ more = true; draw(true); var r = M.querySelectorAll('.iw-o input'); if(r[so.same.length + 3]) r[so.same.length + 3].focus(); }
        if(e.target.closest('#iw-use')){ var v = sel; d.close(); applyPick(it.id, v); } });
    }
    /* key 'pk|end', or null for the plan's own product */
    function applyPick(id, key){
      var it = itemById(id); if(!it) return; var mp = h.picks[h.pk] = h.picks[h.pk] || {}, ix = end === 'hi' ? 1 : 0, before = RI.lineVals(it, h.pk)[ix];
      (id === HP ? [HP].concat(hpAll.map(function(x){ return x.it.id; })) : winKin && winKin.indexOf(id) >= 0 ? winKin : [id]).forEach(function(i){ if(!key || key === h.pk + '|lo') delete mp[i]; else { var kk = key.split('|'); mp[i] = {pk:kk[0], end:kk[1]}; } });
      if(!Object.keys(mp).length) delete h.picks[h.pk];
      save(); totals(true); if(tab === 'trades'){ viewTrades(true); RI.fillIcons(pv); } else drawCard('fade'); refreshRooms();
      var p = RI.productEnd(it, h.pk, end), dd = RI.lineVals(it, h.pk)[ix] - before;
      RI.toast(RI.RoomCard.partName(it) + ': ' + (p ? p.name : '') + (dd ? '. ' + (dd > 0 ? '+' : '−') + RI.money(Math.abs(dd)) : '. Same price') + '.', 'check');
    }
    function heldLine(it){
      return RI.RoomCard.heldRow(it, '#/houses/' + h.id + '/intake/rooms');
    }
    function buysSum(r){
      var on = 0, offN = 0, held = 0;
      r.items.forEach(function(it){ if(RI.isHeld(it)){ held++; return; } var a = it.pk[h.pk]; if(!a || a[1] == null || isHP(it)) return; if(h.off[it.id]) offN++; else on++; });
      var t = roomT(r.key), v = RI.money(end === 'hi' ? t.high : t.low), w = end === 'hi' ? 'high' : 'low';
      var s = on === 0 ? 'Nothing is priced in this room right now.' : on === 1 ? 'At the ' + w + ' end, this one item comes to ' + v + '.' : 'At the ' + w + ' end, these ' + on + ' items come to ' + v + '.';
      return s + (offN ? ' ' + offN + ' turned off.' : '') + (held ? ' ' + held + ' not confirmed yet, left out.' : '');
    }
    /* The room's two ends as the switch at the top of the card (only when something in it is priced) */
    function endsFor(r){
      if(!r.items.some(function(it){ return !RI.isHeld(it) && it.pk[h.pk] && it.pk[h.pk][1] != null; })) return '';
      var t = roomT(r.key); return RI.RoomCard.endsSwitch(end, t.low, t.high);
    }
    function buysHtml(r){
      var priced = [], kept = [], held = [];
      r.items.forEach(function(it){ if(RI.isHeld(it)) held.push(it); else if(!it.pk[h.pk] || it.pk[h.pk][1] == null) kept.push(it); else priced.push(it); });
      priced.sort(function(a, b){ return isHP(a) - isHP(b) || b.pk[h.pk][2] - a.pk[h.pk][2]; });
      return '<section class="wb" aria-label="What this buys">' + RI.RoomCard.buysHead(end, priced.length > 0, held.length) +
        (priced.length ? '<ul class="wb-list">' + priced.map(simpleRow).join('') + '</ul>' : '<p class="small muted">Nothing to buy here under this goal.</p>') +
        (priced.length ? '' : '<p class="wb-sum">' + buysSum(r) + '</p>') +
        (held.length ? '<ul class="wb-list wb-held">' + held.map(heldLine).join('') + '</ul>' : '') +
        (kept.length ? '<details class="wb-kept"><summary>Kept as is, no cost · ' + kept.length + ' item' + (kept.length === 1 ? '' : 's') + '</summary><ul>' + kept.map(function(it){ var a = it.pk[h.pk]; return '<li><b>' + RI.esc(it.name) + '</b>' + (a && a[0] ? '<span class="xsmall muted">' + RI.esc(a[0]) + '</span>' : '') + '</li>'; }).join('') + '</ul></details>' : '') +
        RI.RoomCard.sampleNote() +
        '</section>';
    }
    function roomHead(r){
      var t = roomT(r.key), hasHeld = r.items.some(RI.isHeld);
      return '<button type="button" class="room-head" aria-expanded="' + !!open[r.key] + '"><span><span class="rh-title">' + r.name + '</span><span class="sub">' + r.sub + (hasHeld ? ' · ' + r.items.filter(RI.isHeld).length + ' not confirmed yet' : '') + '</span></span><span data-scale="0,' + Math.max(10000, Math.ceil(RI.totals('P', {}, r.key).high / 5000) * 5000) + '"><span class="rl' + (hasHeld ? ' partial' : '') + '" data-low="' + t.low + '" data-high="' + t.high + '"></span></span><span class="range-txt">' + (t.high ? RI.range(t.low, t.high) : '<span class="muted">' + (hasHeld ? 'Not confirmed yet' : 'No cost') + '</span>') + '</span><span class="chev" aria-hidden="true"></span></button>';
    }
    var plan;
    var selRoom = est.rooms[0].key;
    function roomRange(r){ var t = roomT(r.key), hh = r.items.some(RI.isHeld); return (t.high ? RI.range(t.low, t.high) : '<span class="muted">No cost</span>') + (hh ? ' <span class="state state-partial">' + r.items.filter(RI.isHeld).length + ' not confirmed yet</span>' : ''); }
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
        '<div id="pv-card">' + RI.RoomCard.html(r, h.pk, cardOpts(r)) + '</div><div id="hp-bar">' + hpBar() + '</div>';
      /* no drawn floor plan (Sam, Dec 14 video): photos from different parts of the house cannot draw a true plan;
         the room chips above pick the room */
      RI.RoomCard.wire(pv);
      RI.initRanges(pv); pv.querySelectorAll('.rl').forEach(function(x){ x.classList.add('drawn'); }); RI.RoomCard.settle(pv);
    }
    /* Another room, or new numbers for this one, without a blink (user, Nov 2026): only the room card changes, a
       skeleton holds its place when the room changes, and the photo stays when it is the same picture */
    function drawCard(how){
      var r = est.rooms.filter(function(x){ return x.key === selRoom; })[0] || est.rooms[0], box = pv.querySelector('#pv-card');
      if(!box){ viewRoomsAny(); return; }
      var hb = pv.querySelector('#hp-bar'); if(hb){ hb.innerHTML = hpBar(); RI.fillIcons(hb); }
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
      var hb = pv.querySelector('#hp-bar'); if(hb){ hb.innerHTML = hpBar(); RI.fillIcons(hb); }
      pv.querySelectorAll('.wr-hp').forEach(function(x){ var i = x.getAttribute('data-item'), o = !!h.off[i]; x.querySelector('.wr-p').textContent = o ? 'This room is left out' : 'Whole-house painting'; x.querySelector('.hp-in').textContent = o ? 'Left out' : 'Priced below'; });
      var r = est.rooms.filter(function(x){ return x.key === selRoom; })[0], el = pv.querySelector('.rc-range'); if(el && r) el.innerHTML = roomRange(r);
      var sm = pv.querySelector('.wb-sum'); if(sm && r) sm.textContent = buysSum(r);
      var eb = pv.querySelectorAll('.rc-ends [data-end] b'); if(eb.length === 2 && r){ var tt = roomT(r.key); eb[0].textContent = RI.money(tt.low); eb[1].textContent = RI.money(tt.high); }
      if(plan) plan.update(h.pk, h.off, selRoom);
    }
    /* The trade view (user, Nov 2026; APP_FLOW 6.6 "trade view with items on and off"): grouped by trade (painting, flooring, plumbing…; GLOSSARY), never by place; each line
       is a room with its part, net quantity and action, its Low to High and an on/off switch. A line turned off stays,
       muted; lines not confirmed yet come last with what would settle them. The trades add up to the rooms' total. */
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
      pv.innerHTML = '<div class="tab-lead tv-lead"><h3>See your renovation costs by type of work.</h3><p class="small muted">The same work as in Rooms. Turn any item on or off here or there.</p></div><div class="tv" data-scale="0,' + mx + '">' + keys.map(function(k){
        var g = by[k], nr = Object.keys(g.rooms).length;
        g.lines.sort(function(x, y){ var hx = RI.isHeld(x[1]) ? 1 : 0, hy = RI.isHeld(y[1]) ? 1 : 0; return hx - hy || ((y[1].pk[h.pk] || [])[2] || 0) - ((x[1].pk[h.pk] || [])[2] || 0); });
        return '<details class="tv-g" data-g="' + RI.esc(k) + '"' + (openG.indexOf(k) >= 0 ? ' open' : '') + '><summary><span class="tv-n"><b>' + RI.esc(k) + '</b><small>' + nr + ' room' + (nr === 1 ? '' : 's') + (g.held ? ' · ' + g.held + ' not confirmed yet' : '') + '</small>' + tvStatus(g) + '</span>' +
          '<span class="rl" data-low="' + g.lo + '" data-high="' + g.hi + '"></span><span class="tv-amt range-txt">' + (g.hi ? RI.range(g.lo, g.hi) : 'Not confirmed yet') + '</span><span class="tv-chev" aria-hidden="true"></span></summary>' +
          /* option F (user, Nov 2026): column names, the lines, then a total line that ends the trade, like a bill */
          '<div class="tv-body">' + kindsOf(g).map(kindBlock).join('') +
          (g.held ? '<ul class="tv-l kb-held">' + g.lines.filter(function(l){ return RI.isHeld(l[1]); }).map(function(l){ return line(l[0], l[1], nr === 1); }).join('') + '</ul>' : '') +
          '<div class="tv-tot"><span>Total ' + RI.esc(k.charAt(0).toLowerCase() + k.slice(1)) + (g.held ? '<small>' + g.held + ' line' + (g.held === 1 ? '' : 's') + ' not confirmed yet, left out</small>' : '') + '</span><span class="range-txt">' + (g.hi ? RI.range(g.lo, g.hi) : 'Not confirmed yet') + '</span></div>' +
          '<button type="button" class="tv-close" data-tv-close>Close ' + RI.esc(k.charAt(0).toLowerCase() + k.slice(1)) + '<span class="tv-chev up" aria-hidden="true"></span></button></div></details>';
      }).join('') + '</div><p class="tv-sum">These ' + n + ' trade' + (n === 1 ? '' : 's') + ' add up to <b class="range-txt">' + RI.range(t.low, t.high) + '</b>, the same as your rooms and the whole-house painting together. Each job is counted once.</p>';
      RI.initRanges(pv); pv.querySelectorAll('.rl').forEach(function(x){ x.classList.add('drawn'); });
    }
    /* Where to start (business model 2A, line 42): the work in the order we suggest, from RI.Report (report-extras.js) */
    function hpWhere(){
      var it = hpItem(), row = null; RI.PRIORITIES.forEach(function(g){ g.rows.forEach(function(r){ if(r.id === 'w1-living') row = r; }); }); if(!it || !row) return RI.Report.where(est, h.pk);
      var keep = Object.assign({}, row), e2 = {rooms:est.rooms.map(function(r){ return Object.assign({}, r, {items:r.items.filter(function(x){ return !isHP(x); })}); }).concat([{key:'house', name:'Whole house', items:[it]}])};
      Object.assign(row, {id:HP, name:'Whole-house painting', why:'Fresh paint changes every room, and one crew does it in one go.'}); var out = RI.Report.where(e2, h.pk); Object.assign(row, keep); return out;
    }
    function viewWhere(){
      pv.innerHTML = '<p class="small muted tab-intro">What to do first, and why. Everything here comes from your photos. Prices follow the goal you pick. <span class="state state-sample">Sample order</span></p>' + hpWhere();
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
    /* The photo of a product: its own, else the closest one in the library for the same item (most words in common, then
       the same package), else the sample photo of the line. Used by the Products tab and the PDF */
    function prodPhoto(name, it, img){
      var words = function(n){ return String(n || '').toLowerCase().split(/[^a-z0-9]+/).filter(function(w){ return w.length > 2; }); }, w = words(name), best = null, top = 0, item = RI.ITEM_LIBRARY[it.id] || RI.ITEM_LIBRARY[it.id.split('-')[0]];
      RI.libraryProducts().forEach(function(x){ if(!x.img || x.item !== item) return; var n = words(x.name).filter(function(y){ return w.indexOf(y) > -1; }).length, v = x.name === name ? 99 : n ? n + (x.tier === h.pk ? .5 : 0) : img || productImg(it) ? 0 : x.tier === h.pk ? .2 : .1; if(v > top){ top = v; best = x; } });
      if(best && /oak/i.test(name) && !/oak/i.test(best.name)) best = null;   /* never another wood's colour */
      return best ? RI.img(best.img) : img || productImg(it);
    }
    function prodList(){
      var by = {}, out = [];
      est.rooms.forEach(function(r){ r.items.forEach(function(it){
        if(RI.isHeld(it) || h.off[it.id]) return; var a = it.pk[h.pk], p = a && a[1] != null ? RI.productEnd(it, h.pk, 'lo') : null; if(!p) return;
        var k = p.name + '|' + p.per, g = by[k];
        if(!g){ g = by[k] = {p:p, it:it, qty:0, rooms:[], at:{}, pick:false, img:p.img || null}; out.push(g); }
        g.qty += p.qty; g.at[r.key] = (g.at[r.key] || 0) + p.qty; if(g.rooms.indexOf(r) < 0) g.rooms.push(r); if(RI.pickOf(it, h.pk)) g.pick = true;
      }); });
      out.forEach(function(g){ g.img = prodPhoto(g.p.name, g.it, g.img); });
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
      pv.innerHTML = '<div class="tab-lead"><h3>Explore the materials and fixtures selected for your renovation.</h3><p class="small muted">Compare specifications, prices, and available retailers. These are product prices only, without labor.' + (RI.illusNotes ? ' <span class="state state-sample">Representative photos</span>' : '') + '</p></div>' +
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
        }).join('') + '</div>' : '<p class="tk-empty small">Nothing to list for the ' + pkName + ' goal. Every item is turned off or not confirmed yet.</p>');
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
      var fill = function(){ ({where:viewWhere, rooms:viewRoomsAny, trades:viewTrades, products:viewProducts, unk:viewUnk, extras:viewExtras, notinc:viewNotInc, sys:viewSys, tasks:viewTasks})[v](); RI.fillIcons(pv); };
      phoneFrame();
      if(!how) return fill();
      if(how === 'fade' && v === 'rooms' && pv.querySelector('#pv-card')) return drawCard();
      RI.RoomCard.swap(pv, fill, {sk:how === 'sk' ? (v === 'rooms' ? 'rooms' : 'list') : null, side:v === 'rooms'});
    }
    /* ---------- The report on a phone (Sam, Dec 14: "a lot of scrolling and a lot of action buttons... on mobile"; user, Dec 16) ----------
       The overview: the house, the price, then every tab of the computer version in one row that stays at the top while scrolling (same names,
       same order). A tab changes the part under the row in place. Rooms lists the rooms; a room opens its own short screen with Back and the
       previous and next room at the bottom. The photo strip, the Low and High switch and the row switches step aside: an item's window holds
       them. Desktop is unchanged */
    var mq = matchMedia('(max-width:767px)'), wrap = view.querySelector('.pres'), bar = doc.createElement('div'), foot = doc.createElement('nav'), ptabs = doc.createElement('div'), roomOpen = false, listY = 0, listIn = 0;
    function phone(){ return mq.matches; }
    bar.className = 'mp-bar'; foot.className = 'mp-foot'; foot.setAttribute('aria-label', 'Other rooms');
    ptabs.className = 'mp-tabs';
    pv.before(ptabs); pv.before(bar); pv.after(foot);
    function roomIx(){ for(var i = 0; i < est.rooms.length; i++) if(est.rooms[i].key === selRoom) return i; return 0; }
    /* The parts of the report on a phone (user, Dec 16): one bar that stays at the top and shows the part on screen; a tap opens a sheet
       from the bottom with every tab of the computer version, in its order and with its name (never renamed), each with one plain line.
       Built only from the theme's colours and fonts, so it follows Brand and theme, Night included */
    function parts(){
      var nh = held.u + held.m;
      return [['where', 'list', 'Where to start', 'What to fix first, and what can wait'], ['rooms', 'house', 'Rooms', 'Each room, its work and its price'], ['trades', 'hammer', 'Trades', 'The same work, by type of work'],
        ['products', 'tag', 'Products', 'The products in your plan, with store prices'], ['unk', 'info', 'Not confirmed', 'Items that need a photo or a size', nh], ['extras', 'warn', 'Potential extra costs', 'Work that may come up once the job starts'],
        ['notinc', 'x', 'Not included', 'What this estimate does not cover'], ['sys', 'tool', 'House systems', 'Roof, heating, water heater and panel']].concat(pro ? [['tasks', 'check', 'Task lists', 'Lists for your contractor']] : []);
    }
    function tabsHtml(){
      var P = parts(), i = 0; P.forEach(function(x, k){ if(x[0] === tab) i = k; }); var x = P[i];
      return '<button type="button" class="mp-pick" aria-haspopup="dialog" aria-label="Part of this report: ' + x[2] + '. Change">' +
        '<span class="mp-pk-ic">' + RI.icon(x[1]) + '</span><span class="mp-pk-t"><small>' + (i + 1) + ' of ' + P.length + '</small><b>' + x[2] + '</b></span>' +
        (x[4] ? '<span class="mp-n">' + x[4] + '</span>' : '') + '<span class="mp-pk-c" aria-hidden="true"></span></button>';
    }
    function partsSheet(){
      var d = A.dialog('Parts of this report', '<ul class="mp-sh">' + parts().map(function(x){ var on = x[0] === tab;
        return '<li><button type="button" data-mp-part="' + x[0] + '"' + (on ? ' aria-current="true"' : '') + '><span class="mp-pk-ic">' + RI.icon(x[1]) + '</span><span class="mp-sh-t"><b>' + x[2] + '</b><small>' + x[3] + '</small></span>' +
          (x[4] ? '<span class="mp-n">' + x[4] + '</span>' : '') + (on ? '<span class="mp-sh-on">' + RI.icon('check') + '<span class="sr">Showing now</span></span>' : '') + '</button></li>'; }).join('') + '</ul>');
      d.classList.add('mp-sheet'); var cur = d.querySelector('[aria-current]'); if(cur) cur.focus();
      d.addEventListener('click', function(e){ var b = e.target.closest('[data-mp-part]'); if(!b) return; var v = b.getAttribute('data-mp-part'); d.close(); if(v !== tab) phoneTab(v); var t = ptabs.querySelector('.mp-pick'); if(t) t.focus({preventScroll:true}); });
      d.addEventListener('close', function(){ var t = ptabs.querySelector('.mp-pick'); if(t && !doc.activeElement.closest('#pv')) t.focus({preventScroll:true}); });
    }
    function phoneFrame(){
      var inRoom = phone() && roomOpen && tab === 'rooms';
      wrap.setAttribute('data-mp', phone() ? (inRoom ? 'rooms' : 'home') : ''); wrap.setAttribute('data-tab', tab); if(!phone()) return;
      var tb = doc.querySelector('.app-tabs'); wrap.style.setProperty('--mpb', (tb && getComputedStyle(tb).display !== 'none' ? tb.getBoundingClientRect().height : 0) + 'px');   /* the room buttons sit just above the app's bottom bar */
      ptabs.innerHTML = tabsHtml(); RI.fillIcons(ptabs); wrap.style.setProperty('--mpt', ptabs.offsetHeight + 'px');
      var R = est.rooms, r = R[roomIx()], t = roomT(r.key);
      bar.innerHTML = inRoom ? '<button type="button" class="mp-back" data-mp-home>' + RI.icon('arrow', 'flip') + '<span class="sr">Back to all rooms</span></button><div><h2 tabindex="-1">' + RI.esc(r.name) + '</h2><p>' + (t.high ? RI.range(t.low, t.high) : 'No cost in this plan') + '</p></div>' : '';
      var p = R[(roomIx() + R.length - 1) % R.length], n = R[(roomIx() + 1) % R.length];
      foot.innerHTML = inRoom && R.length > 1 ? '<button type="button" data-mp-room="' + p.key + '" aria-label="Previous room: ' + RI.esc(p.name) + '">' + RI.icon('arrow', 'i-sm flip') + '<span>' + RI.esc(p.name) + '</span></button><button type="button" data-mp-room="' + n.key + '" aria-label="Next room: ' + RI.esc(n.name) + '"><span>' + RI.esc(n.name) + '</span>' + RI.icon('arrow', 'i-sm') + '</button>' : '';
    }
    /* Rooms on a phone: the list of rooms, or one room's screen */
    function roomList(){
      pv.innerHTML = '<ul class="mp-l">' + est.rooms.map(function(r){
        var t = roomT(r.key), ph = roomPhotos(r.key)[0], on = 0, hd = 0; r.items.forEach(function(it){ if(RI.isHeld(it)) hd++; else if(!h.off[it.id] && it.pk[h.pk] && it.pk[h.pk][1] != null) on++; });
        return '<li><button type="button" data-mp-room="' + r.key + '"><span class="mp-th">' + (ph ? '<img src="' + ph.src + '" alt="" decoding="async">' : RI.icon('house')) + '</span><span><b>' + RI.esc(r.name) + '</b><small>' + on + ' item' + (on === 1 ? '' : 's') + (hd ? ' · <em>' + hd + ' to confirm</em>' : '') + '</small></span><span class="mp-p">' + (t.high ? RI.range(t.low, t.high) : 'No cost') + '</span></button></li>'; }).join('') + '</ul>' + (hpAll.length ? '<div id="hp-bar">' + hpBar() + '</div>' : '');
    }
    function viewRoomsAny(){ if(phone() && !roomOpen) roomList(); else viewRooms(); }
    /* A tab: the part under the row changes in place; when the row is stuck at the top, the new part starts right under it */
    function phoneTab(v){
      roomOpen = false; show(v); pv.scrollTop = 0;
      var top = pv.getBoundingClientRect().top + scrollY - (doc.querySelector('.app-top') || {offsetHeight:0}).offsetHeight - ptabs.offsetHeight - 12;   /* the row is stuck: measure from the part itself */
      if(scrollY > top) window.scrollTo(0, top);
    }
    /* A room has its own screen; the phone's own Back button closes it */
    function openRoom(key, back){
      if(!roomOpen){ listY = scrollY; listIn = pv.scrollTop; } pv.scrollTop = 0; selRoom = key; roomOpen = true;
      if(!back) history.pushState({mpRoom:key}, '');
      show('rooms'); window.scrollTo(0, 0); var f = bar.querySelector('h2'); if(f) f.focus({preventScroll:true});
    }
    function closeRoom(){
      roomOpen = false; show('rooms'); window.scrollTo(0, listY); pv.scrollTop = listIn;
      var f = pv.querySelector('[data-mp-room="' + selRoom + '"]'); if(f) f.focus({preventScroll:true});
    }
    window.addEventListener('popstate', function pop(e){ if(!doc.contains(pv)){ window.removeEventListener('popstate', pop); return; } if(!phone() || doc.querySelector('dialog[open]')) return; var s = e.state || {}; if(s.mpRoom) openRoom(s.mpRoom, true); else if(roomOpen) closeRoom(); });
    wrap.addEventListener('click', function(e){
      if(!phone()) return; var b;
      if(e.target.closest('[data-mp-home]')){ if(history.state && history.state.mpRoom) history.back(); else closeRoom(); return; }
      if((b = e.target.closest('[data-mp-room]'))){ if(roomOpen) history.replaceState({mpRoom:b.getAttribute('data-mp-room')}, ''); openRoom(b.getAttribute('data-mp-room'), roomOpen); return; }
    });
    ptabs.addEventListener('click', function(e){ if(e.target.closest('.mp-pick')) partsSheet(); });
    mq.addEventListener('change', function(){ if(doc.contains(pv)){ roomOpen = false; show(phone() ? 'rooms' : tab); } });   /* the phone starts on Rooms, as when it opens on a phone */
    view.querySelector('#views').addEventListener('click', function(e){ var b = e.target.closest('[data-v]'); if(b && b.getAttribute('data-v') !== tab){ if(phone()) phoneTab(b.getAttribute('data-v')); else show(b.getAttribute('data-v'), 'sk'); } });
    A.fitTabs(view.querySelector('#views'));

    function setPk(k){ h.pk = k; save(); seg.querySelectorAll('[data-pk]').forEach(function(b){ b.setAttribute('aria-selected', b.getAttribute('data-pk') === k); }); RI.syncSeg(seg); totals(true); show(tab, 'fade'); }
    seg.addEventListener('click', function(e){ var b = e.target.closest('[data-pk]'); if(b) setPk(b.getAttribute('data-pk')); });
    view.addEventListener('click', function(e){ if(!e.target.closest('[data-unpick-all]')) return; delete h.picks[h.pk]; save(); totals(true); if(tab === 'rooms') drawCard('fade'); else show(tab, 'fade'); refreshRooms(); RI.toast('Back to the ' + PN[h.pk] + ' products.', 'check'); });
    seg.addEventListener('keydown', function(e){ if(e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; var ks = ['E','S','P'], n = ks[(ks.indexOf(h.pk) + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; setPk(n); seg.querySelector('[data-pk="' + n + '"]').focus(); });

    pv.addEventListener('click', function(e){
      /* Where to start: "See all N jobs, room by room" opens the Rooms tab and brings the tab row to the top */
      var wa = e.target.closest('[data-wh-rooms]'); if(wa){ if(phone()){ phoneTab('rooms'); return; } var rt = view.querySelector('#views [data-v="rooms"]'); rt.click(); RI.Report.goTo(view.querySelector('#views'), [doc.querySelector('.app-top'), view.querySelector('#pr-bar')]); rt.focus({preventScroll:true}); return; }
      /* the close row at the end of an open trade: closes it, keeps its header in view and the focus on it */
      var tc = e.target.closest('[data-tv-close]'); if(tc){ var dg = tc.closest('details'), sm = dg.querySelector('summary'); dg.open = false; if(sm.getBoundingClientRect().top < 80) sm.scrollIntoView({block:'center', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); sm.focus({preventScroll:true}); return; }
      var sh = e.target.closest('[data-shot],[data-shot-step]'); if(sh){ showShot(sh.hasAttribute('data-shot') ? +sh.getAttribute('data-shot') : (shot[selRoom] || 0) + +sh.getAttribute('data-shot-step'), false, sh.classList.contains('rc-next') ? '.rc-next' : sh.classList.contains('rc-prev') ? '.rc-prev' : null); return; }
      var ph = e.target.closest('[data-ph]'); if(ph){ var kk = ph.getAttribute('data-ph').split('|'), pp = (h.photos[kk[0]] || []).filter(function(x){ return x.state === 'done'; })[+kk[1]]; if(pp) A.dialog(RI.esc(est.rooms.filter(function(r){ return r.key === kk[0]; })[0].name), '<img class="plan-view" src="' + pp.src + '" alt="' + RI.esc(pp.name) + '">', {wide:true}); return; }
      var wn = e.target.closest('[data-win]') || (e.target.closest('.wr') && !e.target.closest('label,a,input') ? e.target.closest('.wr').querySelector('[data-win]') : null); if(wn){ winKin = wn.getAttribute('data-kin') ? wn.getAttribute('data-kin').split(',') : null; var nit = itemById(wn.getAttribute('data-win')); if(nit) itemWindow(nit); return; }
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
      var ids = e.target.getAttribute('data-ids');
      if(ids){ ids.split(',').forEach(function(i){ if(e.target.checked) delete h.off[i]; else h.off[i] = true; }); save(); totals(true); refreshRooms(); if(phone()) phoneFrame(); if(tab === 'trades'){ viewTrades(true); RI.fillIcons(pv); var fi = pv.querySelector('input[data-ids="' + ids + '"]'); if(fi) fi.focus(); } return; }
      var id = e.target.getAttribute('data-id'); if(!id) return;
      var on = e.target.checked, note = [];
      if(id === HP) hpAll.forEach(function(x){ if(on) delete h.off[x.it.id]; else h.off[x.it.id] = true; });
      else if(!on){ h.off[id] = true; (RI.DEPS[id] || []).forEach(function(d){ if(!h.off[d[0]]){ h.off[d[0]] = true; note.push(d[1]); } }); }
      else { delete h.off[id]; Object.keys(RI.DEPS).forEach(function(parent){ RI.DEPS[parent].forEach(function(d){ if(d[0] === id && h.off[parent]){ delete h.off[parent]; note.push('Turned back on with it: ' + d[1].toLowerCase()); } }); }); }
      save();
      pv.querySelectorAll('[data-item]').forEach(function(row){ var iid = row.getAttribute('data-item'), cb = row.querySelector('input[data-id]'); row.classList.toggle('off', !!h.off[iid]); if(cb) cb.checked = !h.off[iid]; });
      if(note.length) RI.toast((on ? '' : 'Also turned off. ') + note.join(' '), 'info');
      totals(true); refreshRooms(); if(phone()) phoneFrame();
      if(tab === 'trades'){ viewTrades(true); RI.fillIcons(pv); var f = pv.querySelector('input[data-id="' + id + '"]'); if(f) f.focus(); }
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
    /* The PDF report (pdf-report.js), through the browser's print dialog. The page title is the file's name while it prints */
    view.querySelector('#pdf').addEventListener('click', function(){
      var rp = document.getElementById('rpt'); if(!rp){ rp = document.createElement('div'); rp.id = 'rpt'; rp.className = 'rpt'; document.body.appendChild(rp); }
      rp.innerHTML = RI.PdfReport.html({h:h, est:est, photos:roomPhotos, after:afterFor, photo:prodPhoto});
      var ttl = document.title; document.title = 'Renovation estimate, ' + A.addr(h); document.documentElement.classList.add('rpt-on');
      window.addEventListener('afterprint', function(){ document.documentElement.classList.remove('rpt-on'); rp.innerHTML = ''; document.title = ttl; }, {once:true});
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

    view.querySelectorAll('#pr-unk, #pr-unk2').forEach(function(ub){ ub.addEventListener('click', function(){ var b = view.querySelector('#views [data-v="unk"]'); if(b){ b.click(); view.querySelector('#views').scrollIntoView({block:'nearest'}); } }); });
    view.querySelector('#pr-reset').addEventListener('click', function(){ h.off = {}; save(); totals(true); show(tab, 'fade'); RI.toast('All items are back on.'); });
    totals(false); show(phone() ? 'rooms' : 'where'); fbInline();
    requestAnimationFrame(function(){ RI.syncSeg(seg); });
  }, {nav:'houses'});
})();
