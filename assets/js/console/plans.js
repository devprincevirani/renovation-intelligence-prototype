/* Console: Admin > Plans and offers (user, Dec 9; Sam's meeting Dec 8, C3).
   What a homeowner gets free and what they pay for, in one place, owned by Sam. Business rules live here, not in the
   Rulebook pages. The free room, free corrections and the report and Pro prices can be changed (user, Dec 9, in main);
   one Save for the page, prices ask first. Plan values are kept as con.offers (only what differs from data.js) and
   site.js puts them in RI.OFFERS on every page. Every change goes in the audit log. Sign-up (waitlist only or open)
   lives in Users and staff > Waitlist, and the emails in Admin > Emails (user, Dec 9: "why are they here?"). */
(function(){
  var RI = window.RI, C = RI.Con, doc = document;
  if(!C) return;
  var esc = RI.esc;

  /* The room types a homeowner can have (RI.ROOM_TYPES, data.js); "Other" cannot be the free room */
  function roomGroups(){ var T = RI.ROOM_TYPES || {inside:[], outside:[]}; return [['Inside', T.inside.filter(function(x){ return x[0] !== 'other'; })], ['Outside', T.outside]]; }
  function roomName(key){ var n = ''; roomGroups().forEach(function(g){ g[1].forEach(function(x){ if(x[0] === key) n = x[1]; }); }); return n || key; }

  /* The values Sam can change (Dec 9: plan values and free corrections editable, in main). The label is what the audit
     log and the price confirm say; money values ask before they are saved */
  var META = {
    corr:{label:'Free corrections', fmt:function(n){ return n + ' per house'; }, min:1, max:5},
    /* Money limits wide enough for any real price (user, Dec 12: + stopped at $500); a price still asks before it is saved */
    price:{label:'Detailed report', fmt:function(n){ return '$' + n + ' per house'; }, min:1, max:10000, money:true},
    proPrice:{label:'Pro plan, monthly price', fmt:function(n){ return '$' + n + ' a month'; }, min:1, max:10000, money:true},
    credits:{label:'Pro plan, houses a month', fmt:function(n){ return n + ' houses'; }, min:1, max:100},
    extra:{label:'Pro plan, extra house', fmt:function(n){ return '$' + n + ' each'; }, min:1, max:10000, money:true}
  };

  C.route('/plans', function(view){
    var O = RI.OFFERS || {}, D = RI.OFFERS_DEFAULT || {price:50, corrections:1, pro:{price:99, credits:10, extra:10}};
    /* Plans as tabs (user, Dec 12; mockups/pricing-cards-editor, "D with tabs on top"): Free, Detailed report and Pro.
       A tab holds the plan's price and limits, its pricing page text (who it is for, its name, what is included, Pro's
       extra line) and the website card, live as Sam types. All three tabs stay in the page (hidden ones too), so one Save
       saves every plan; a dot marks a tab with an unsaved change */
    var PLANS = [['free', 'Free'], ['report', 'Detailed report'], ['pro', 'Pro']];
    var tab = 'free', MAXL = 12;
    var TXT = {who:'Who it is for', name:'Plan name', items:'What is included', extra:'Extra line'};
    /* What is saved now (RI.OFFERS already holds Sam's values, site.js; the card text is RI.planText) */
    function saved(){ var P = O.pro || {}; return {room:C.get('freeRoom', 'kitchen') || 'kitchen', corr:RI.freeCorrections(), price:O.price, proPrice:P.price, credits:P.credits, extra:P.extra, t:RI.planText()}; }
    var sv = saved();
    function info(title, text){ return '<span class="rl-cus po-i" tabindex="0" role="img" data-hint-title="' + esc(title) + '" data-hint="' + esc(text) + '" aria-label="' + esc(title + ': ' + text.replace(/\n/g, ' ')) + '">' + RI.icon('info', 'i-sm') + '</span>'; }
    function field(label, help, control, id){
      return '<div class="po-f"><span class="po-lt"><label for="' + id + '">' + label + '</label>' + (help ? info(label, help) : '') + '</span>' + control + '</div>';
    }
    /* A number: the stepper of Referrals > Program settings holding only the value ($ for money), then its unit */
    function step(key, id, aria, pre, unit){
      var m = META[key], v = sv[key];
      return '<div class="field po-fld"><div class="po-num"><div class="refc-stp"><button type="button" class="refc-sb" data-step="-1" data-for="' + id + '" aria-label="Lower: ' + aria + '">' + RI.icon('minus', 'i-sm') + '</button>' +
        '<span class="refc-sv">' + (pre ? '<span class="refc-u" aria-hidden="true">' + pre + '</span>' : '') + '<input id="' + id + '" data-k="' + key + '" type="number" inputmode="numeric" min="' + m.min + '" max="' + m.max + '" step="1" value="' + v + '">' + '</span>' +
        '<button type="button" class="refc-sb" data-step="1" data-for="' + id + '" aria-label="Raise: ' + aria + '">' + RI.icon('plus', 'i-sm') + '</button></div><span class="po-unit">' + unit + '</span></div><span class="err"></span></div>';
    }
    function last(test){ var a = (C.get('audit', []) || []).filter(test)[0]; return a ? '<small class="po-last">Changed ' + C.ago(a.at) + ' by ' + esc(a.by) + '</small>' : ''; }
    var byLabel = function(labels){ return function(x){ return x.action === 'Plan value changed' && labels.some(function(l){ return x.what.indexOf(l + ':') === 0; }); }; };
    /* One line of What is included: drag handle, the words, remove */
    function line(k, v){ return '<li class="po-ln field"><span class="po-drag" data-drag title="Drag to change the order" aria-hidden="true">' + RI.icon('menu', 'i-sm') + '</span>' +
      '<input class="input po-li" data-line="' + k + '" value="' + esc(v) + '" maxlength="90" aria-label="A line on the ' + k + ' card. Alt and the arrow keys move it"><button type="button" class="po-bin" data-rmline aria-label="Remove this line" data-hint="Remove">' + RI.icon('trash', 'i-sm') + '</button><span class="err"></span></li>'; }
    function textPart(k){
      var t = sv.t[k];
      return '<div class="po-sec"><h3 class="po-sh">On the pricing page</h3><div class="po-two">' +
          field(TXT.who, 'The small line above the plan name.', '<div class="field po-tf"><input class="input" id="po-' + k + '-who" data-t="who" data-p="' + k + '" value="' + esc(t.who) + '" maxlength="80"><span class="err"></span></div>', 'po-' + k + '-who') +
          field(TXT.name, '', '<div class="field po-tf"><input class="input" id="po-' + k + '-name" data-t="name" data-p="' + k + '" value="' + esc(t.name) + '" maxlength="40"><span class="err"></span></div>', 'po-' + k + '-name') + '</div>' +
        /* The + at the end of the heading row adds a line (user, Dec 12) */
        '<div class="po-f"><div class="po-ih"><div><span class="po-lbl" id="po-' + k + '-il">' + TXT.items + '</span><small class="po-hlp">One line each. Drag a line, or press Alt and an arrow key, to change the order.</small></div>' +
          '<button type="button" class="al-ibtn" data-addline="' + k + '" data-hint="Add a line" aria-label="Add a line to the ' + k + ' card">' + RI.icon('plus', 'i-sm') + '</button></div>' +
          '<ul class="po-lines" data-lines="' + k + '" aria-labelledby="po-' + k + '-il">' + (k === 'pro' ? '<li class="po-ln po-lock"><span class="po-drag" aria-hidden="true">' + RI.icon('lock', 'i-sm') + '</span><span class="po-lk"><b><span data-credits>' + sv.credits + '</span> property analyses a month</b><small>Follows Houses included</small></span></li>' : '') +
          t.items.map(function(v){ return line(k, v); }).join('') + '</ul></div>' +
        (k === 'pro' ? field(TXT.extra, 'The words before the extra house price. The price follows Extra house.', '<div class="field po-tf"><input class="input" id="po-pro-extra-t" data-t="extra" data-p="pro" value="' + esc(t.extra || '') + '" maxlength="40" aria-describedby="po-xt-h"><span class="err"></span><small class="po-hlp" id="po-xt-h"></small></div>', 'po-pro-extra-t') : '') + '</div>';
    }
    function panel(k){
      var limits = k === 'free' ?
        '<div class="po-sec po-first"><h3 class="po-sh">Free estimate</h3><div class="po-fields">' +
          field('Free room', 'The one room a homeowner sees in full before buying the report. If the house has no such room, the room with the highest price opens.', '<span class="c-select po-sel"><select id="po-room">' + roomGroups().map(function(g){ return '<optgroup label="' + g[0] + '">' + g[1].map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === sv.room ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></span>', 'po-room') +
          field('Free corrections', 'Times a homeowner can correct their answers (add photos, fix a size) and get the house priced again for free.', step('corr', 'po-corr', 'Free corrections', '', 'per house'), 'po-corr') + '</div>' + last(function(x){ return x.action === 'Free room changed' || byLabel([META.corr.label])(x); }) + '</div>'
        : k === 'report' ?
        '<div class="po-sec po-first"><h3 class="po-sh">Price</h3><div class="po-fields">' + field('Price', 'One payment per house. Opens every room, the products and the task lists.', step('price', 'po-price', 'Detailed report price', '$', 'per house'), 'po-price') + '</div>' + last(byLabel([META.price.label])) + '</div>'
        : '<div class="po-sec po-first"><h3 class="po-sh">Price and limits</h3><div class="po-fields po-f3">' +
          field('Price', '', step('proPrice', 'po-pp', 'Pro price', '$', 'a month'), 'po-pp') +
          field('Houses included', 'Houses reset each month.', step('credits', 'po-pc', 'Pro houses included', '', 'a month'), 'po-pc') +
          field('Extra house', 'Bought only when they ask.', step('extra', 'po-px', 'Pro extra house price', '$', 'each'), 'po-px') + '</div>' + last(byLabel([META.proPrice.label, META.credits.label, META.extra.label])) + '</div>';
      return '<div class="po-panel" role="tabpanel" id="po-tp-' + k + '" aria-labelledby="po-tab-' + k + '"' + (k === tab ? '' : ' hidden') + '><section class="c-card po-ed">' + limits + textPart(k) + '</section>' +
        '<aside class="po-prev" aria-label="The ' + k + ' card on the pricing page"><p class="po-pl">' + RI.icon('eye', 'i-sm') + 'On the pricing page</p><div class="po-pc" data-prev="' + k + '"></div></aside></div>';
    }

    function draw(){
      sv = saved();
      view.innerHTML = C.page({kicker:'Admin', title:'Plans and offers',
        sub:'What a homeowner gets free, what they pay for, and the words on the pricing page. Only Sam changes these, and every change goes in the audit log.',
        body:'<form class="po-body" id="po-form" novalidate>' +
          /* Plans as small plan cards (name, price, lines on the card); on a phone one dropdown instead (user, Dec 12) */
          '<label class="c-select po-tsel"><span class="sr">Plan</span><select id="po-tsel">' + PLANS.map(function(p){ return '<option value="' + p[0] + '"' + (p[0] === tab ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></label>' +
          '<div class="po-tabs" role="tablist" aria-label="Plans">' + PLANS.map(function(p){ return '<button type="button" role="tab" class="po-tab" id="po-tab-' + p[0] + '" data-tab="' + p[0] + '" aria-controls="po-tp-' + p[0] + '" aria-selected="' + (p[0] === tab) + '" tabindex="' + (p[0] === tab ? 0 : -1) + '"><b>' + p[1] + '<i class="po-dot" hidden title="Unsaved change"></i></b><span data-tsum="' + p[0] + '"></span><small class="po-tn" data-tcount="' + p[0] + '"></small></button>'; }).join('') + '</div>' +
          PLANS.map(function(p){ return panel(p[0]); }).join('') +
          '<div id="po-bar"></div></form>'});
      RI.fillIcons(view);
      bind();
    }

    function bind(){
      var form = doc.getElementById('po-form'), $ = function(id){ return doc.getElementById(id); };
      var num = function(id){ var el = $(id); return el.value === '' ? NaN : Number(el.value); };
      function texts(){ var t = {};
        PLANS.forEach(function(p){ var k = p[0], q = function(f){ var el = form.querySelector('[data-t="' + f + '"][data-p="' + k + '"]'); return el ? el.value.trim() : undefined; };
          t[k] = {who:q('who'), name:q('name'), items:Array.prototype.map.call(form.querySelectorAll('[data-line="' + k + '"]'), function(i){ return i.value.trim(); })};
          if(k === 'pro') t[k].extra = q('extra'); });
        return t; }
      function now(){ return {room:$('po-room').value, corr:num('po-corr'), price:num('po-price'), proPrice:num('po-pp'), credits:num('po-pc'), extra:num('po-px'), t:texts()}; }
      var OWN = {free:['room', 'corr'], report:['price'], pro:['proPrice', 'credits', 'extra']};
      function changed(){ var c = now(), out = Object.keys(sv).filter(function(k){ return k !== 't' && c[k] !== sv[k]; });
        PLANS.forEach(function(p){ if(JSON.stringify(c.t[p[0]]) !== JSON.stringify(sv.t[p[0]])) out.push('t:' + p[0]); }); return out; }
      var planOf = function(key){ if(key.indexOf('t:') === 0) return key.slice(2); var o = ''; Object.keys(OWN).forEach(function(k){ if(OWN[k].indexOf(key) > -1) o = k; }); return o; };
      var money = function(n){ return isNaN(n) ? '$…' : '$' + n; };
      /* The website card, as the pricing page draws it, from what is typed now */
      function preview(k, c){
        var t = c.t[k], P = {free:['$0', ''], report:[money(c.price), 'per property'], pro:[money(c.proPrice), 'per month']}[k], ok = RI.icon('check', 'i-sm');
        var el = form.querySelector('[data-prev="' + k + '"]'); if(!el) return;
        el.className = 'po-pc' + (k === 'report' ? ' main' : '');
        el.innerHTML = '<div class="po-pc-top"><p class="po-pc-who">' + esc(t.who || '') + '</p><h4>' + esc(t.name || '') + '</h4></div><p class="po-pc-price"><b>' + P[0] + '</b>' + (P[1] ? '<span>' + P[1] + '</span>' : '') + '</p>' +
          '<ul class="po-pc-list">' + (k === 'pro' ? '<li>' + ok + '<b>' + (isNaN(c.credits) ? '…' : c.credits) + ' property analyses a month</b></li>' : '') + t.items.filter(function(s){ return s; }).map(function(s){ return '<li>' + ok + esc(s) + '</li>'; }).join('') + '</ul>' +
          (k === 'pro' ? '<p class="po-pc-x">' + RI.icon('plus', 'i-sm') + esc(t.extra || '') + ' <b>' + money(c.extra) + '</b> each</p>' : '');
      }
      function sync(){
        var c = now();
        form.querySelectorAll('input[data-k]').forEach(function(i){ i.style.width = (Math.max(1, String(i.value).length) + 0.4) + 'ch'; });
        form.querySelectorAll('[data-step]').forEach(function(b){ var i = $(b.getAttribute('data-for')), v = Number(i.value); b.disabled = Number(b.getAttribute('data-step')) < 0 ? v <= Number(i.min) : v >= Number(i.max); });
        PLANS.forEach(function(p){ preview(p[0], c); });
        form.querySelectorAll('[data-credits]').forEach(function(s){ s.textContent = isNaN(c.credits) ? '…' : c.credits; });
        var xh = $('po-xt-h'); if(xh) xh.textContent = 'Shown as "' + (c.t.pro.extra || '') + ' ' + money(c.extra) + ' each".';
        form.querySelectorAll('[data-addline]').forEach(function(b){ b.disabled = form.querySelectorAll('[data-line="' + b.getAttribute('data-addline') + '"]').length >= MAXL; });
        $('po-tab-free').querySelector('[data-tsum]').textContent = '$0';
        $('po-tab-report').querySelector('[data-tsum]').textContent = money(c.price) + ' per property';
        $('po-tab-pro').querySelector('[data-tsum]').textContent = money(c.proPrice) + ' a month';
        var sums = {free:'$0', report:money(c.price) + ' per property', pro:money(c.proPrice) + ' a month'}, tsel = $('po-tsel');
        PLANS.forEach(function(p){ var n = c.t[p[0]].items.length + (p[0] === 'pro' ? 1 : 0); $('po-tab-' + p[0]).querySelector('[data-tcount]').textContent = n + (n === 1 ? ' line' : ' lines') + ' on the card';
          var op = tsel.querySelector('option[value="' + p[0] + '"]'); if(op) op.textContent = p[1] + ', ' + sums[p[0]]; });
        var keys = changed(), plans = PLANS.filter(function(p){ return keys.some(function(k){ return planOf(k) === p[0]; }); });
        PLANS.forEach(function(p){ var dirty = plans.some(function(x){ return x[0] === p[0]; }); $('po-tab-' + p[0]).querySelector('.po-dot').hidden = !dirty;
          var op = tsel.querySelector('option[value="' + p[0] + '"]'); if(op && dirty) op.textContent += ' (not saved)'; });
        var n = keys.length, el = $('po-bar'), sig = n + '|' + plans.map(function(p){ return p[0]; }).join();
        /* Redraw only when the bar says something new: a redraw while Save is pressed would lose the click */
        if(el.getAttribute('data-n') === sig) return;
        el.setAttribute('data-n', sig);
        el.innerHTML = n ? '<div class="c-savebar" role="region" aria-label="Unsaved changes"><span>' + RI.icon('info', 'i-sm') + '<span><b>' + (n === 1 ? '1 unsaved change' : n + ' unsaved changes') + ', on ' + plans.map(function(p){ return p[1]; }).join(' and ') + '.</b> The website and the app keep the saved values until you save.</span></span>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="po-undo">Undo</button><button type="submit" class="btn btn-primary btn-sm" id="po-save">Save changes</button></div>'
          : '<p class="po-saved">' + RI.icon('check', 'i-sm') + 'All changes saved.</p>';
        RI.fillIcons(el);
      }
      /* Tabs: click, or the arrow keys, Home and End */
      function show(k, focus){ tab = k; $('po-tsel').value = k; PLANS.forEach(function(p){ var on = p[0] === k, b = $('po-tab-' + p[0]); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $('po-tp-' + p[0]).hidden = !on; }); if(focus) $('po-tab-' + k).focus(); }
      form.querySelector('.po-tabs').addEventListener('keydown', function(e){
        var i = PLANS.map(function(p){ return p[0]; }).indexOf(tab), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? PLANS.length - 1 : null;
        if(j == null) return; e.preventDefault(); show(PLANS[(j + PLANS.length) % PLANS.length][0], true); });
      /* Lines: drag by the handle, or Alt and an arrow key in the line */
      /* Lines: drag by the handle, or Alt and an arrow key in the line. The line moves only within its own list
         (user, Dec 12): no floating copy; it takes the place the pointer points at, and above the first line or below
         the last it stays first or last. Pointer events, so touch works the same */
      /* Smooth (user, Dec 12: "it just blinks"): the held line follows the pointer, kept inside the list; the other lines
         slide out of its way (each measured before and after the move, then eased into place); on release it slides
         into its slot. Positions come from offsetTop, which ignores the slides in progress, so nothing jitters */
      var dr = null, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, CURVE = '160ms cubic-bezier(.2,.7,.2,1)', EASE = 'transform ' + CURVE;
      var movable = function(ul, but){ return Array.prototype.filter.call(ul.children, function(x){ return x !== but && !x.classList.contains('po-lock') && !x.classList.contains('po-slot'); }); };
      /* The held line lifts out as a small card, and a dashed landing spot shows in the list where it will go when
         let go (user chose option B, Dec 12; mockups/plans-tabs-lines/held-row) */
      var spot = function(){ var s = dr.slot, li = dr.li; s.style.top = li.offsetTop + 'px'; s.style.height = li.offsetHeight + 'px'; };
      form.addEventListener('pointerdown', function(e){
        var h = e.target.closest('[data-drag]'); if(!h || e.button > 0) return;
        var li = h.closest('.po-ln'); if(!li || li.classList.contains('po-lock')) return;
        e.preventDefault();
        dr = {li:li, ul:li.parentNode, h:h, id:e.pointerId, grab:e.clientY - li.getBoundingClientRect().top};
        dr.slot = document.createElement('div'); dr.slot.className = 'po-slot'; dr.slot.setAttribute('aria-hidden', 'true');
        dr.ul.appendChild(dr.slot); spot(); dr.ul.classList.add('dragging');
        li.style.transition = calm ? 'none' : 'scale ' + CURVE + ', box-shadow ' + CURVE; li.classList.add('drag');
        /* While a line is held, the page hears the move and the release, even outside the form (the line moved in
           the list loses the pointer capture, and a release below the list would be missed) */
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
      });
      var move = function(e){
        if(!dr || e.pointerId !== dr.id) return; e.preventDefault();
        var li = dr.li, ul = dr.ul, ur = ul.getBoundingClientRect(), lock = ul.querySelector('.po-lock');
        var minTop = lock ? lock.offsetTop + lock.offsetHeight : 0, maxTop = ul.clientHeight - li.offsetHeight;
        var top = Math.max(minTop, Math.min(maxTop, e.clientY - ur.top - ul.clientTop - dr.grab)), mid = top + li.offsetHeight / 2;
        /* Where it goes: before the first other line whose middle is below the held line's middle */
        var rest = movable(ul, li), before = top <= minTop ? rest[0] || null : top >= maxTop ? null : rest.filter(function(x){ return mid < x.offsetTop + x.offsetHeight / 2; })[0] || null;   /* held at either end of the list: it goes first or last */
        var last = rest[rest.length - 1], moved = before ? li.nextElementSibling !== before : !!last && !!(li.compareDocumentPosition(last) & 4);
        if(moved){
          var was = rest.map(function(x){ return x.offsetTop; });
          ul.insertBefore(li, before || last.nextSibling); spot();
          rest.forEach(function(x, i){ var d = was[i] - x.offsetTop; if(!d || calm) return;
            x.style.transition = 'none'; x.style.transform = 'translateY(' + d + 'px)'; x.getBoundingClientRect();
            x.style.transition = EASE; x.style.transform = ''; });
        }
        li.style.transform = 'translateY(' + (top - li.offsetTop) + 'px)';
      };
      var drop = function(){
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', drop); window.removeEventListener('pointercancel', drop);
        if(!dr) return; var li = dr.li, ul = dr.ul, slot = dr.slot;
        dr = null;
        var done = function(){ li.classList.remove('drag'); ul.classList.remove('dragging'); slot.remove(); li.style.transition = ''; li.style.transform = ''; li.style.scale = ''; };
        if(calm){ done(); } else { li.style.transition = EASE + ', scale ' + CURVE + ', box-shadow ' + CURVE; li.style.transform = ''; li.style.scale = '1'; setTimeout(done, 180); }
        sync();
      };

      form.addEventListener('keydown', function(e){
        if(!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || !e.target.matches('[data-line]')) return;
        var li = e.target.closest('li'), to = e.key === 'ArrowUp' ? li.previousElementSibling : li.nextElementSibling; if(!to || to.classList.contains('po-lock')) return;
        e.preventDefault(); li.parentNode.insertBefore(li, e.key === 'ArrowUp' ? to : to.nextSibling); e.target.focus(); sync(); });
      form.addEventListener('input', function(e){ if(e.target.getAttribute('aria-invalid') === 'true') RI.form.setInvalid(e.target, null); sync(); });
      form.addEventListener('change', function(e){ if(e.target.id === 'po-tsel'){ show(e.target.value); return; } sync(); });
      form.addEventListener('click', function(e){
        var tb = e.target.closest('[data-tab]'); if(tb){ show(tb.getAttribute('data-tab')); return; }
        if(e.target.closest('#po-undo')){ draw(); return; }
        var al = e.target.closest('[data-addline]'); if(al){ var k = al.getAttribute('data-addline'), ul = form.querySelector('[data-lines="' + k + '"]'); var lk = ul.querySelector('.po-lock'); /* a new line goes on top, under Pro's locked first line (user, Dec 12) */
          if(lk) lk.insertAdjacentHTML('afterend', line(k, '')); else ul.insertAdjacentHTML('afterbegin', line(k, '')); RI.fillIcons(ul);
          var nl = lk ? lk.nextElementSibling : ul.firstElementChild; nl.querySelector('input').focus(); sync(); return; }
        var rm = e.target.closest('[data-rmline]'); if(rm){ var li = rm.closest('li'), nx = li.nextElementSibling || li.previousElementSibling; li.remove(); var f = nx && nx.querySelector('input'); (f || form.querySelector('[data-addline]')).focus(); sync(); return; }
        var b = e.target.closest('[data-step]'); if(!b || b.disabled) return;
        var i = $(b.getAttribute('data-for'));
        i.value = Math.max(Number(i.min), Math.min(Number(i.max), (Number(i.value) || 0) + Number(b.getAttribute('data-step'))));
        RI.form.setInvalid(i, null); sync();
      });
      form.addEventListener('submit', function(e){
        e.preventDefault();
        var bad = null, c = now(), flag = function(el, msg){ RI.form.setInvalid(el, msg); if(msg && !bad) bad = el; };
        form.querySelectorAll('input[data-k]').forEach(function(el){
          var m = META[el.getAttribute('data-k')], v = Number(el.value), no = el.value === '' || v % 1 !== 0 || v < m.min || v > m.max;
          flag(el, no ? 'Use a whole number from ' + m.min + ' to ' + m.max + '.' : null); });
        form.querySelectorAll('[data-t]').forEach(function(el){ flag(el, el.value.trim() ? null : el.getAttribute('data-t') === 'name' ? 'Give the plan a name.' : el.getAttribute('data-t') === 'who' ? 'Say who it is for.' : 'Write the words before the price.'); });
        form.querySelectorAll('[data-line]').forEach(function(el){ flag(el, el.value.trim() ? null : 'Write the line, or remove it.'); });
        PLANS.forEach(function(p){ if(!form.querySelectorAll('[data-line="' + p[0] + '"]').length && p[0] !== 'pro'){ var ab = form.querySelector('[data-addline="' + p[0] + '"]'); if(!bad){ bad = ab; RI.toast('The ' + p[1] + ' card needs at least one line.', 'warn'); } } });
        if(bad){ var pk = (bad.closest('.po-panel') || {}).id; if(pk) show(pk.replace('po-tp-', '')); bad.focus(); return; }
        var keys = changed(); if(!keys.length) return;
        var prices = keys.filter(function(k){ return META[k] && META[k].money; });
        if(!prices.length){ apply(c, keys); return; }
        /* Prices ask first: what changes, and what it means for customers */
        var d = C.dialog('Change the prices?', '<ul class="po-chg">' + prices.map(function(k){ return '<li><b>' + META[k].label + '</b><span>' + META[k].fmt(sv[k]) + ' &rarr; ' + META[k].fmt(c[k]) + '</span></li>'; }).join('') + '</ul>' +
          '<p>New purchases use the new prices. Reports and plans already bought keep what was paid.</p>' +
          /* No link here: leaving would lose what is not saved yet. A warning to notice instead, and the reminder again after Save (user, Dec 12) */
          '<div class="po-warn" role="note">' + RI.icon('warn', 'i-sm') + '<span><b>After you save, update Website &rsaquo; SEO.</b> The search descriptions of Home, Pricing and For professionals still show the old prices until you change them there.</span></div>' +
          '<div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" data-yes>Save prices</button></div>');
        d.querySelector('[data-yes]').addEventListener('click', function(){ d.close(); apply(c, keys); });
      });
      sync();
    }

    /* Save: the plan values as the difference from data.js (con.offers), the card text (con.plantext, only plans that
       differ from the defaults), RI.OFFERS at once, then one audit entry for each change */
    function apply(c, keys){
      var st = {}, pro = {};
      if(c.price !== D.price) st.price = c.price;
      if(c.corr !== D.corrections) st.corrections = c.corr;
      if(c.proPrice !== D.pro.price) pro.price = c.proPrice;
      if(c.credits !== D.pro.credits) pro.credits = c.credits;
      if(c.extra !== D.pro.extra) pro.extra = c.extra;
      if(Object.keys(pro).length) st.pro = pro;
      if(Object.keys(st).length) C.set('offers', st); else RI.store.del('con.offers');
      O.price = c.price; O.corrections = c.corr; if(O.pro){ O.pro.price = c.proPrice; O.pro.credits = c.credits; O.pro.extra = c.extra; }
      keys.forEach(function(k){
        if(META[k]) C.log('Plan value changed', META[k].label + ': ' + META[k].fmt(sv[k]) + ' → ' + META[k].fmt(c[k]), '', 'plans');
      });
      if(keys.indexOf('room') > -1){ C.set('freeRoom', c.room); C.log('Free room changed', 'Free room in the estimate: ' + roomName(c.room), '', 'plans'); }
      var tk = keys.filter(function(k){ return k.indexOf('t:') === 0; });
      if(tk.length){
        var DT = RI.PLAN_TEXT_DEFAULT, keep = {};
        PLANS.forEach(function(p){ if(JSON.stringify(c.t[p[0]]) !== JSON.stringify(DT[p[0]])) keep[p[0]] = c.t[p[0]]; });
        if(Object.keys(keep).length) C.set('plantext', keep); else RI.store.del('con.plantext');
        tk.forEach(function(k){ var p = k.slice(2), a = sv.t[p], b = c.t[p], what = [];
          ['who', 'name', 'extra'].forEach(function(f){ if(a[f] !== b[f]) what.push(TXT[f] + ': ' + b[f]); });
          if(JSON.stringify(a.items) !== JSON.stringify(b.items)) what.push(TXT.items + ': ' + b.items.length + (b.items.length === 1 ? ' line' : ' lines'));
          C.log('Pricing page text changed', PLANS.filter(function(x){ return x[0] === p; })[0][1] + ' card. ' + what.join('; '), '', 'plans'); });
      }
      var pr = keys.some(function(k){ return META[k] && META[k].money; });
      RI.toast((keys.length === 1 ? 'Saved.' : 'Saved ' + keys.length + ' changes.') + ' The website and the app show them now.' + (pr ? ' Now update the prices in Website › SEO.' : ''), 'check');
      draw();
    }
    draw();
  }, {nav:'plans', perm:'publish'});

  /* ---------- Admin > Emails (user, Dec 9; built with /make-ui). The automatic emails a homeowner gets: Price ready and
     the reminder can be turned on or off, and the reminder's day set (con.emails, merged into RI.OFFERS by site.js, so the
     app follows: with Price ready off it no longer promises an email). Each card shows the email as it arrives: a link
     and no house details (SECURITY, TESTING). The emails that keep accounts working are listed, always on (APP_FLOW 10).
     One Save for the page; every change goes in the audit log ---------- */
  C.route('/emails', function(view){
    var O = RI.OFFERS || {}, D = RI.EMAILS_DEFAULT || {priceReady:true, reminder:{on:true, days:3}};
    var ALWAYS = [['Verify your email', 'Right after sign-up'], ['Reset your password', 'When someone asks for a new password'], ['Staff invite', 'When Sam invites a member of staff'],
      ['You are on the waitlist', 'Right after joining the waitlist'], ['Trial invite', 'When Sam invites a contact to the trial']];
    var sv;
    function saved(){ var r = O.reminderEmail || {}; return {priceReady:O.priceReadyEmail !== false, remOn:r.on !== false, days:r.days || 3}; }
    function info(title, text){ return '<span class="rl-cus po-i" tabindex="0" role="img" data-hint-title="' + esc(title) + '" data-hint="' + esc(text) + '" aria-label="' + esc(title + ': ' + text) + '">' + RI.icon('info', 'i-sm') + '</span>'; }
    function last(what){
      var a = (C.get('audit', []) || []).filter(function(x){ return x.action === 'Email changed' && x.what.indexOf(what + ':') === 0; })[0];
      return a ? '<small class="po-last">Changed ' + C.ago(a.at) + ' by ' + esc(a.by) + '</small>' : '';
    }
    function sw(id, on, name){ return '<label class="switch em-sw"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><span class="track"></span><span class="em-swt" aria-hidden="true">' + (on ? 'On' : 'Off') + '</span><span class="sr">' + name + ' email</span></label>'; }
    /* The email as it arrives: its subject, one line and a button to the house page. Nothing about the house itself */
    function mail(subject, line, button){
      return '<div class="mail-sim em-mail" aria-label="Email preview"><div class="mh">' + RI.icon('mail', 'i-sm') + '<span><b>' + esc(subject) + '</b></span></div>' +
        '<div class="mb"><p>' + line + '</p><span class="btn btn-primary btn-sm em-btn" aria-hidden="true">' + button + '</span><p class="xsmall muted">Renovation Intelligence</p></div></div>';
    }
    function card(key, title, help, on, body){
      return '<section class="c-card em-card' + (on ? '' : ' em-off') + '" id="em-' + key + '" aria-labelledby="em-' + key + '-h"><header class="em-h"><span class="em-ht"><h2 id="em-' + key + '-h">' + title + '</h2>' + info(title, help) + '</span>' + last(title) +
        sw('em-' + key + '-on', on, title) + '</header><div class="em-main">' + body + '</div></section>';
    }
    function remLine(n){ return 'Sent ' + n + ' day' + (n === 1 ? '' : 's') + ' after the price is ready, if the full presentation is still locked. Then nothing more.'; }
    function draw(){
      sv = saved();
      view.innerHTML = C.page({kicker:'Admin', title:'Emails',
        sub:'The automatic emails a homeowner gets. Only Sam changes these, and every change goes in the audit log.',
        body:'<form class="em-body" id="em-form" novalidate>' +
          card('ready', 'Price ready', 'Sent when a house has its Low and High. It holds a link to the house page and no house details.', sv.priceReady,
            '<div class="em-when"><span class="em-wl">When it goes out</span><p>As soon as the price is ready.</p><p class="em-offnote" id="em-ready-off"' + (sv.priceReady ? ' hidden' : '') + '>Off: no email. The app tells people their price will be waiting in their houses.</p></div>' +
            mail('Your price is ready', 'Your price by package is ready. Open your house to see it.', 'See your price')) +
          card('rem', 'Reminder', 'One reminder while the full presentation is still locked, then nothing more. It holds a link and no house details.', sv.remOn,
            '<div class="em-when"><label class="em-wl" for="em-days">Send after</label>' +
              '<div class="field po-fld"><div class="po-num"><div class="refc-stp"><button type="button" class="refc-sb" data-step="-1" aria-label="Fewer days">' + RI.icon('minus', 'i-sm') + '</button>' +
                '<span class="refc-sv"><input id="em-days" type="number" inputmode="numeric" min="1" max="14" step="1" value="' + sv.days + '"></span>' +
                '<button type="button" class="refc-sb" data-step="1" aria-label="More days">' + RI.icon('plus', 'i-sm') + '</button></div><span class="po-unit" id="em-du">' + (sv.days === 1 ? 'day' : 'days') + '</span></div><span class="err"></span></div>' +
              '<p id="em-rem-line">' + remLine(sv.days) + '</p></div>' +
            mail('Your price is still here', 'Your house is saved, with its price by package. Open it when you are ready to see every room.', 'Open your house')) +
          '<section class="c-card em-card em-always" aria-labelledby="em-al-h"><header class="em-h"><span class="em-ht"><h2 id="em-al-h">Always sent</h2>' +
            info('Always sent', 'These keep accounts safe and working, so they cannot be turned off.') + '</span></header>' +
            '<ul class="em-list" role="list">' + ALWAYS.map(function(x){ return '<li><span><b>' + x[0] + '</b><small>' + x[1] + '</small></span><span class="em-on">' + RI.icon('check', 'i-sm') + 'Always on</span></li>'; }).join('') + '</ul></section>' +
          '<div id="em-bar"></div></form>'});
      RI.fillIcons(view);
      bind();
    }
    function bind(){
      var form = doc.getElementById('em-form'), $ = function(id){ return doc.getElementById(id); };
      function now(){ var d = $('em-days'); return {priceReady:$('em-ready-on').checked, remOn:$('em-rem-on').checked, days:d.value === '' ? NaN : Number(d.value)}; }
      function changed(){ var c = now(); return Object.keys(sv).filter(function(k){ return c[k] !== sv[k]; }); }
      function sync(){
        var c = now();
        [['ready', c.priceReady], ['rem', c.remOn]].forEach(function(x){ var el = $('em-' + x[0]); el.classList.toggle('em-off', !x[1]); el.querySelector('.em-swt').textContent = x[1] ? 'On' : 'Off'; });
        $('em-ready-off').hidden = c.priceReady;
        var okDays = c.days >= 1 && c.days <= 14 && c.days % 1 === 0;
        if(okDays){ $('em-rem-line').textContent = remLine(c.days); $('em-du').textContent = c.days === 1 ? 'day' : 'days'; }
        form.querySelectorAll('[data-step]').forEach(function(b){ var v = Number($('em-days').value); b.disabled = !c.remOn || (Number(b.getAttribute('data-step')) < 0 ? v <= 1 : v >= 14); });
        $('em-days').disabled = !c.remOn;
        var n = changed().length, el = $('em-bar');
        if(el.getAttribute('data-n') === String(n)) return;   /* redraw only when it says something new (keeps the Save click) */
        el.setAttribute('data-n', n);
        el.innerHTML = n ? '<div class="c-savebar" role="region" aria-label="Unsaved changes"><span>' + RI.icon('info', 'i-sm') + '<span><b>' + (n === 1 ? '1 unsaved change.' : n + ' unsaved changes.') + '</b> Emails keep the saved settings until you save.</span></span>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="em-undo">Undo</button><button type="submit" class="btn btn-primary btn-sm">Save changes</button></div>'
          : '<p class="po-saved">' + RI.icon('check', 'i-sm') + 'All changes saved.</p>';
        RI.fillIcons(el);
      }
      form.addEventListener('input', function(e){ if(e.target.getAttribute('aria-invalid') === 'true') RI.form.setInvalid(e.target, null); sync(); });
      form.addEventListener('change', sync);
      form.addEventListener('click', function(e){
        if(e.target.closest('#em-undo')){ draw(); return; }
        var b = e.target.closest('[data-step]'); if(!b || b.disabled) return;
        var i = $('em-days'); i.value = Math.max(1, Math.min(14, (Number(i.value) || 0) + Number(b.getAttribute('data-step')))); RI.form.setInvalid(i, null); sync();
      });
      form.addEventListener('submit', function(e){
        e.preventDefault();
        var c = now(), keys = changed(); if(!keys.length) return;
        if(c.remOn && !(c.days >= 1 && c.days <= 14 && c.days % 1 === 0)){ RI.form.setInvalid($('em-days'), 'Use a whole number of days from 1 to 14.'); $('em-days').focus(); return; }
        if(!c.remOn) c.days = sv.days;   /* a reminder that is off keeps its day for next time */
        /* Stored as the difference from data.js (con.emails); RI.OFFERS at once */
        var st = {};
        if(c.priceReady !== D.priceReady) st.priceReady = c.priceReady;
        if(c.remOn !== D.reminder.on || c.days !== D.reminder.days) st.reminder = {on:c.remOn, days:c.days};
        if(Object.keys(st).length) C.set('emails', st); else RI.store.del('con.emails');
        O.priceReadyEmail = c.priceReady; O.reminderEmail = O.reminderEmail || {}; O.reminderEmail.on = c.remOn; O.reminderEmail.days = c.days;
        if(keys.indexOf('priceReady') > -1) C.log('Email changed', 'Price ready: ' + (c.priceReady ? 'On' : 'Off'), '', 'emails');
        if(keys.indexOf('remOn') > -1 || keys.indexOf('days') > -1) C.log('Email changed', 'Reminder: ' + (c.remOn ? 'On, after ' + c.days + ' day' + (c.days === 1 ? '' : 's') : 'Off'), '', 'emails');
        RI.toast('Saved. Emails follow the new settings.', 'check');
        draw();
      });
      sync();
    }
    draw();
  }, {nav:'emails', perm:'publish'});

})();
