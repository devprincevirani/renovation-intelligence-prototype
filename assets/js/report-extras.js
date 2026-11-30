/* Two parts of the $50 report (business model v1.0, section 2A), shared by the app's presentation and the public
   sample report:
   - RI.Report.where(est, pk): "Where to start", line 42 "renovation priorities and improvement recommendations".
     Three steps (fix first, most for the money, can wait) as picture cards with a short reason, priced at the goal
     pk the viewer picked, from RI.PRIORITIES (data.js). Lines this house does not have, or that are not priced yet,
     are skipped; a part the goal keeps as it is shows "Keep, no cost" and adds nothing.
   - RI.Report.ba(roomKey): a before and after pair under a room, line 44 "where supported". Only rooms with a pair
     in RI.BEFORE_AFTER get one; every other room shows nothing extra. Labeled as a similar room, never this house. */
(function(){
  var RI = window.RI;
  function find(est, id){
    var hit = null;
    est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(it.id === id && !hit) hit = {room:r, it:it}; }); });
    return hit;
  }
  /* Where to start, read in three seconds and without scrolling (user, Nov 30): one panel, three steps side by
     side (Now, Next, Later), each with its total as a Low and a High; each item one short row (photo, name,
     condition, range). Pointing at a row (or focusing or tapping it) opens a floating box with the work and why.
     Everything follows the goal pk (user, Nov 30): the work, the product photo, each range and the step totals. */
  function where(est, pk){
    pk = pk || 'S';
    var steps = RI.PRIORITIES.map(function(g){
      var rows = g.rows.map(function(r){ var f = find(est, r.id); if(!f || RI.isHeld(f.it)) return null; var a = f.it.pk[pk]; if(!a) return null; return {r:r, room:f.room, it:f.it, a:a, keep:a[1] == null}; }).filter(Boolean);
      return {g:g, rows:rows, lo:rows.reduce(function(s, x){ return s + (x.keep ? 0 : x.a[1]); }, 0), hi:rows.reduce(function(s, x){ return s + (x.keep ? 0 : x.a[2]); }, 0)};
    }).filter(function(s){ return s.rows.length; });
    if(!steps.length) return '<p class="muted">Nothing to order yet. Add the missing photos and sizes first.</p>';
    /* the panel shows a few jobs, not the house (user, Nov 30, option 2): one line under it says how many of the
       house's priced jobs it shows at this goal and opens all of them room by room, so the step totals are never
       read as the whole price. No line when the panel already shows every job. */
    var all = 0; est.rooms.forEach(function(r){ r.items.forEach(function(it){ var a = it.pk[pk]; if(!RI.isHeld(it) && a && a[1] != null) all++; }); });
    var shown = steps.reduce(function(s, x){ return s + x.rows.filter(function(y){ return !y.keep; }).length; }, 0);
    var foot = all > shown ? '<p class="wh-foot">' + (shown === 1 ? 'This is the 1 job' : 'These are the ' + shown + ' jobs') + ' to start with.' +
      '<button type="button" class="linkbtn wh-all" data-wh-rooms>See all ' + all + ' jobs, room by room' + RI.icon('arrow', 'i-sm') + '</button></p>' : '';
    return '<div class="wh-box"><p class="wh-hint">' + RI.icon('info', 'i-sm') + 'Point at a row, or tap it, to see the work and why.</p><div class="wh">' + steps.map(function(s, i){
      var n = s.rows.length;
      /* the header (user, Nov 30: "fix this header"): number, title and count on one line, the total under them;
         the same two lines in every step, so the items start level across the three columns */
      return '<section class="wh-col wh-' + s.g.k + '" aria-label="Step ' + (i + 1) + ', ' + RI.esc(s.g.t) + '"><header class="wh-h"><span class="wh-n" aria-hidden="true">' + (i + 1) + '</span>' +
          '<h3>' + RI.esc(s.g.t) + '</h3><span class="wh-cnt">' + n + ' ' + s.g.unit[n === 1 ? 0 : 1] + '</span>' +
          '<p class="wh-sum range-txt">' + RI.range(s.lo, s.hi) + '</p></header>' +
        '<ul class="wh-list">' + s.rows.map(function(x){
          var m = RI.PRODUCT_IMG && RI.PRODUCT_IMG[x.it.id], img = m && m[pk] ? m[pk] : x.r.img;
          return '<li class="wh-row' + (x.keep ? ' wh-keep' : '') + '" tabindex="0"><img src="' + RI.img(img) + '" alt="" loading="lazy">' +
            '<span class="wh-nm"><b>' + RI.esc(x.r.name) + '</b><span class="wh-sub"><span class="wh-tag">' + RI.esc(x.r.tag) + '</span><span class="range-txt">' + (x.keep ? 'Keep, no cost' : RI.range(x.a[1], x.a[2])) + '</span></span></span>' +
            '<span class="wh-pop" role="tooltip"><small>' + RI.esc(x.room.name) + ' · ' + RI.esc(x.a[0]) + '</small><span>' + RI.esc(x.r.why) + '</span></span></li>';
        }).join('') + '</ul></section>';
    }).join('') + '</div>' + foot + '</div>';
  }
  /* Scroll el to the top of the screen, below the bars that stay there (the header and a sticky goal bar), each
     measured as it is when stuck; a bar beside el (the report's side card on a laptop) does not count */
  function goTo(el, bars){
    if(!el) return;
    var er = el.getBoundingClientRect(), top = 0;
    (bars || []).forEach(function(b){
      if(!b) return; var cs = getComputedStyle(b), r = b.getBoundingClientRect();
      if((cs.position !== 'sticky' && cs.position !== 'fixed') || r.right <= er.left || r.left >= er.right) return;
      top = Math.max(top, (parseFloat(cs.top) || 0) + b.offsetHeight);
    });
    window.scrollTo({top:er.top + window.scrollY - top - 12, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  function ba(key){
    var p = RI.BEFORE_AFTER && RI.BEFORE_AFTER[key]; if(!p) return '';
    return '<section class="ba-strip" aria-label="Before and after, a similar ' + p.what + '"><header><b>Before and after: a ' + p.what + ' like this one</b><span class="state state-sample">Sample photos</span></header>' +
      '<div class="ba-two"><figure><img src="' + RI.img(p.b) + '" alt="A similar ' + p.what + ' before renovation" loading="lazy"><span>Before</span></figure>' +
      '<figure><img src="' + RI.img(p.a) + '" alt="The same ' + p.what + ' after renovation" loading="lazy"><span>After</span></figure></div>' +
      '<p>A similar ' + p.what + ', not your house. Shown for rooms where we have a matching job.</p></section>';
  }
  RI.Report = {where:where, ba:ba, goTo:goTo};
})();
