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
    price:{label:'Detailed report', fmt:function(n){ return '$' + n + ' per house'; }, min:1, max:500, money:true},
    proPrice:{label:'Pro plan, monthly price', fmt:function(n){ return '$' + n + ' a month'; }, min:1, max:1000, money:true},
    credits:{label:'Pro plan, houses a month', fmt:function(n){ return n + ' houses'; }, min:1, max:100},
    extra:{label:'Pro plan, extra house', fmt:function(n){ return '$' + n + ' each'; }, min:1, max:500, money:true}
  };

  C.route('/plans', function(view){
    var O = RI.OFFERS || {}, D = RI.OFFERS_DEFAULT || {price:50, corrections:1, pro:{price:99, credits:10, extra:10}};
    /* What is saved now (RI.OFFERS already holds Sam's values, site.js) */
    function saved(){ var P = O.pro || {}; return {room:C.get('freeRoom', 'kitchen') || 'kitchen', corr:RI.freeCorrections(), price:O.price, proPrice:P.price, credits:P.credits, extra:P.extra}; }
    var sv = saved();
    /* What a setting means: an "i" beside its name with the text in a tooltip (user, Dec 9: help text on an info icon;
       the console's [data-hint] tooltip, people.js, as on Rates). A tap or Tab shows it too */
    function info(title, text){ return '<span class="rl-cus po-i" tabindex="0" role="img" data-hint-title="' + esc(title) + '" data-hint="' + esc(text) + '" aria-label="' + esc(title + ': ' + text.replace(/\n/g, ' ')) + '">' + RI.icon('info', 'i-sm') + '</span>'; }
    /* One card per plan (third /make-ui pass, Dec 9): its name, "i" and last change, then its fields in a grid that has the
       same columns in every card (CSS), each field's name above its control */
    function field(label, help, control, id){
      return '<div class="po-f"><span class="po-lt"><label for="' + id + '">' + label + '</label>' + (help ? info(label, help) : '') + '</span>' + control + '</div>';
    }
    function card(cls, hid, title, help, sub, lastHtml, fields){
      return '<section class="c-card po-card ' + cls + '" aria-labelledby="' + hid + '"><header class="po-h"><span class="po-ht"><h2 id="' + hid + '">' + title + '</h2>' + (help ? info(title, help) : '') +
        (sub ? '<span class="po-sub">' + sub + '</span>' : '') + '</span>' + (lastHtml || '') + '</header><div class="po-fields">' + fields + '</div></section>';
    }
    /* A number: the stepper of Referrals > Program settings holding only the value ($ for money), then its unit.
       Every row labels its input with <label for>; aria names the minus and plus */
    function step(key, id, aria, pre, unit){
      var m = META[key], v = sv[key];
      return '<div class="field po-fld"><div class="po-num"><div class="refc-stp"><button type="button" class="refc-sb" data-step="-1" data-for="' + id + '" aria-label="Lower: ' + aria + '">' + RI.icon('minus', 'i-sm') + '</button>' +
        '<span class="refc-sv">' + (pre ? '<span class="refc-u" aria-hidden="true">' + pre + '</span>' : '') + '<input id="' + id + '" data-k="' + key + '" type="number" inputmode="numeric" min="' + m.min + '" max="' + m.max + '" step="1" value="' + v + '">' + '</span>' +
        '<button type="button" class="refc-sb" data-step="1" data-for="' + id + '" aria-label="Raise: ' + aria + '">' + RI.icon('plus', 'i-sm') + '</button></div><span class="po-unit">' + unit + '</span></div><span class="err"></span></div>';
    }
    /* The last change of a row, from the audit log */
    function last(test){
      var a = (C.get('audit', []) || []).filter(test)[0];
      return a ? '<small class="po-last">Changed ' + C.ago(a.at) + ' by ' + esc(a.by) + '</small>' : '';
    }
    var byLabel = function(labels){ return function(x){ return x.action === 'Plan value changed' && labels.some(function(l){ return x.what.indexOf(l + ':') === 0; }); }; };

    function draw(){
      sv = saved();
      var opts = roomGroups().map(function(g){ return '<optgroup label="' + g[0] + '">' + g[1].map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === sv.room ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</optgroup>'; }).join('');
      view.innerHTML = C.page({kicker:'Admin', title:'Plans and offers',
        sub:'What a homeowner gets free and what they pay for. Only Sam changes these, and every change goes in the audit log.',
        body:'<form class="po-body" id="po-form" novalidate>' +
          C.note('Saved changes apply at once to the website and the app.', 'info') +
          '<div class="po-grid">' +
          card('po-free', 'po-free-h', 'Free estimate', '', 'Before any payment', last(function(x){ return x.action === 'Free room changed' || byLabel([META.corr.label])(x); }),
            field('Free room', 'The one room a homeowner sees in full before buying the report. If the house has no such room, the room with the highest price opens.',
              '<span class="c-select po-sel"><select id="po-room">' + opts + '</select></span>', 'po-room') +
            field('Free corrections', 'Times a homeowner can correct their answers (add photos, fix a size) and get the house priced again for free.',
              step('corr', 'po-corr', 'Free corrections', '', 'per house'), 'po-corr')) +
          card('po-report', 'po-report-h', 'Detailed report', 'One payment per house. Opens every room, the products and the task lists.', '', last(byLabel([META.price.label])),
            field('Price', '', step('price', 'po-price', 'Detailed report price', '$', 'per house'), 'po-price')) +
          /* The Pro plan: its three numbers side by side (user, Dec 9: its labels floated apart from the plan) */
          card('po-pro', 'po-pro-h', 'Pro plan', 'For agents, builders and investors. Houses reset each month; an extra house is bought only when they ask.', '', last(byLabel([META.proPrice.label, META.credits.label, META.extra.label])),
            field('Price', '', step('proPrice', 'po-pp', 'Pro price', '$', 'a month'), 'po-pp') +
            field('Houses included', '', step('credits', 'po-pc', 'Pro houses included', '', 'a month'), 'po-pc') +
            field('Extra house', '', step('extra', 'po-px', 'Pro extra house price', '$', 'each'), 'po-px')) +
          '</div><div id="po-bar"></div></form>'});
      RI.fillIcons(view);
      bind();
    }

    function bind(){
      var form = doc.getElementById('po-form'), $ = function(id){ return doc.getElementById(id); };
      var num = function(id){ var el = $(id); return el.value === '' ? NaN : Number(el.value); };
      function now(){ return {room:$('po-room').value, corr:num('po-corr'), price:num('po-price'), proPrice:num('po-pp'), credits:num('po-pc'), extra:num('po-px')}; }
      function changed(){ var c = now(); return Object.keys(sv).filter(function(k){ return c[k] !== sv[k]; }); }
      /* The bar under the cards: quiet when all is saved; the save bar (leave warning) once something changes */
      function sync(){
        form.querySelectorAll('input[data-k]').forEach(function(i){ i.style.width = (Math.max(1, String(i.value).length) + 0.4) + 'ch'; });
        form.querySelectorAll('[data-step]').forEach(function(b){ var i = $(b.getAttribute('data-for')), v = Number(i.value); b.disabled = Number(b.getAttribute('data-step')) < 0 ? v <= Number(i.min) : v >= Number(i.max); });
        var n = changed().length, el = $('po-bar');
        /* Redraw only when the bar says something new: a value's change event fires as Save is pressed, and a redraw
           there would swap the button under the mouse and lose the click */
        if(el.getAttribute('data-n') === String(n)) return;
        el.setAttribute('data-n', n);
        el.innerHTML = n ? '<div class="c-savebar" role="region" aria-label="Unsaved changes"><span>' + RI.icon('info', 'i-sm') + '<span><b>' + (n === 1 ? '1 unsaved change.' : n + ' unsaved changes.') + '</b> The website and the app keep the saved values until you save.</span></span>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="po-undo">Undo</button><button type="submit" class="btn btn-primary btn-sm" id="po-save">Save changes</button></div>'
          : '<p class="po-saved">' + RI.icon('check', 'i-sm') + 'All changes saved.</p>';
        RI.fillIcons(el);
      }
      form.addEventListener('input', function(e){ if(e.target.getAttribute('aria-invalid') === 'true') RI.form.setInvalid(e.target, null); sync(); });
      form.addEventListener('change', sync);
      form.addEventListener('click', function(e){
        if(e.target.closest('#po-undo')){ draw(); return; }
        var b = e.target.closest('[data-step]'); if(!b || b.disabled) return;
        var i = $(b.getAttribute('data-for'));
        i.value = Math.max(Number(i.min), Math.min(Number(i.max), (Number(i.value) || 0) + Number(b.getAttribute('data-step'))));
        RI.form.setInvalid(i, null); sync();
      });
      form.addEventListener('submit', function(e){
        e.preventDefault();
        var ok = true, c = now();
        form.querySelectorAll('input[data-k]').forEach(function(el){
          var m = META[el.getAttribute('data-k')], v = Number(el.value), bad = el.value === '' || v % 1 !== 0 || v < m.min || v > m.max;
          RI.form.setInvalid(el, bad ? 'Use a whole number from ' + m.min + ' to ' + m.max + '.' : null); if(bad) ok = false;
        });
        if(!ok){ form.querySelector('[aria-invalid="true"]').focus(); return; }
        var keys = changed(); if(!keys.length) return;
        var prices = keys.filter(function(k){ return META[k] && META[k].money; });
        if(!prices.length){ apply(c, keys); return; }
        /* Prices ask first: what changes, and what it means for customers */
        var d = C.dialog('Change the prices?', '<ul class="po-chg">' + prices.map(function(k){ return '<li><b>' + META[k].label + '</b><span>' + META[k].fmt(sv[k]) + ' &rarr; ' + META[k].fmt(c[k]) + '</span></li>'; }).join('') + '</ul>' +
          '<p>New purchases use the new prices. Reports and plans already bought keep what was paid.</p>' +
          '<p class="small muted">The search descriptions of Home, Pricing and For professionals mention prices. Update them in <a href="#/pages">Website &rsaquo; SEO</a>.</p>' +
          '<div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" data-yes>Save prices</button></div>');
        d.querySelector('[data-yes]').addEventListener('click', function(){ d.close(); apply(c, keys); });
      });
      sync();
    }

    /* Save: the plan values as the difference from data.js (con.offers), RI.OFFERS at once, then one audit entry each */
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
      RI.toast((keys.length === 1 ? 'Saved.' : 'Saved ' + keys.length + ' changes.') + ' The website and the app show them now.', 'check');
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
