/* Console: Admin > Plans and offers (user, Dec 9; Sam's meeting Dec 8, C3).
   What a homeowner gets free and what they pay for, in one place, owned by Sam. Business rules live here, not in the
   Rulebook pages. Step 1: the free room can be changed; the other values show what is set today (RI.OFFERS in data.js,
   the site state) and are read-only until Sam wants to change them here. Every change goes in the audit log. */
(function(){
  var RI = window.RI, C = RI.Con, doc = document;
  if(!C) return;
  var esc = RI.esc;

  /* The room types a homeowner can have (RI.ROOM_TYPES, data.js); "Other" cannot be the free room */
  function roomGroups(){ var T = RI.ROOM_TYPES || {inside:[], outside:[]}; return [['Inside', T.inside.filter(function(x){ return x[0] !== 'other'; })], ['Outside', T.outside]]; }

  C.route('/plans', function(view){
    var O = RI.OFFERS || {}, pro = O.pro || {}, rem = O.reminderEmail || {};
    var money = function(n){ return '$' + n; };
    /* One row: what it is and what it means on the left, the value or the control on the right */
    function row(label, help, value, id){
      return '<div class="po-row"><div class="po-l">' + (id ? '<label for="' + id + '">' + label + '</label>' : '<span class="po-lb">' + label + '</span>') + '<small>' + help + '</small></div><div class="po-v">' + value + '</div></div>';
    }
    function fixed(text){ return '<span class="po-fix">' + text + '</span>'; }
    function lastChange(){
      var a = (C.get('audit', []) || []).filter(function(x){ return x.action === 'Free room changed'; })[0];
      return a ? '<small class="po-last">Changed ' + C.ago(a.at) + ' by ' + esc(a.by) + '</small>' : '<small class="po-last">The default. Sam has not picked another yet</small>';
    }
    function draw(){
      var cur = C.get('freeRoom', 'kitchen') || 'kitchen';
      var opts = roomGroups().map(function(g){ return '<optgroup label="' + g[0] + '">' + g[1].map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</optgroup>'; }).join('');
      var corr = O.corrections || 1;
      view.innerHTML = C.page({kicker:'Admin', title:'Plans and offers',
        sub:'What a homeowner gets free and what they pay for. Only Sam changes these, and every change goes in the audit log.',
        body:'<div class="po-body">' +
          C.note('For now only the free room can be changed here. The prices, sign-up and emails show what is set today.', 'info') +
          '<section class="c-card po-card" aria-labelledby="po-free-h"><header><h2 id="po-free-h">Free estimate</h2><span class="small muted">Before any payment</span></header>' +
            row('Free room', 'The one room a homeowner sees in full before buying the report. If the house has no such room, the room with the highest price opens.',
              '<span class="c-select po-sel"><select id="po-room">' + opts + '</select></span>' + lastChange(), 'po-room') +
            row('Free corrections', 'Times a homeowner can correct their answers and get the house priced again for free.', fixed(corr + ' per house')) +
          '</section>' +
          '<section class="c-card po-card" aria-labelledby="po-paid-h"><header><h2 id="po-paid-h">Paid</h2></header>' +
            row('Detailed report', 'One payment per house. Opens every room, the products and the task lists.', fixed(money(O.price || 50) + ' per house')) +
            row('Pro plan', 'For agents, builders and investors. Houses reset each month.', fixed(money(pro.price || 99) + ' a month &middot; ' + (pro.credits || 10) + ' houses &middot; ' + money(pro.extra || 10) + ' per extra house')) +
          '</section>' +
          '<section class="c-card po-card" aria-labelledby="po-acc-h"><header><h2 id="po-acc-h">Sign-up and emails</h2></header>' +
            row('Sign-up', 'Before launch only the contacts Sam invites can sign up; everyone else joins the waitlist.', fixed(RI.mode && RI.mode() === 'prelaunch' ? 'Waitlist only, before launch' : 'Open to everyone')) +
            row('Price ready email', 'Sent when a house has its Low and High.', fixed(O.priceReadyEmail ? 'On' : 'Off')) +
            row('Reminder email', 'One reminder while the report is still locked, then nothing more.', fixed(rem.on ? 'On, after ' + (rem.days || 3) + ' days' : 'Off')) +
          '</section></div>'});
      RI.fillIcons(view);
      doc.getElementById('po-room').addEventListener('change', function(){
        var s = this, lab = s.options[s.selectedIndex].textContent;
        C.set('freeRoom', s.value);
        C.log('Free room changed', 'Free room in the estimate: ' + lab, '', 'plans');
        RI.toast(lab + ' is now the free room. Estimates open it.', 'check');
        draw(); doc.getElementById('po-room').focus();
      });
    }
    draw();
  }, {nav:'plans', perm:'publish'});

  /* ---------- Admin > Emails (user, Dec 9): the page only, for now. It will hold the automatic emails a homeowner gets,
     each with on or off and when it goes out ---------- */
  C.route('/emails', function(view){
    view.innerHTML = C.page({kicker:'Admin', title:'Emails',
      sub:'The automatic emails a homeowner gets, such as Price ready and the reminder: turn each on or off and set when it goes out.',
      body:'<div class="wp-soon"><span class="wp-soon-ic" aria-hidden="true">' + RI.icon('mail') + '</span><div><b>These settings come next.</b><p>Only Sam will change them. Every change will go in the audit log.</p></div></div>'});
    RI.fillIcons(view);
  }, {nav:'emails', perm:'publish'});

})();
