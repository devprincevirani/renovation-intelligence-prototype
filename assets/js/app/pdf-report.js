/* The PDF report (Sam, Dec 14 video: "more like an Excel sheet… make this much more interesting"; user, Dec 15): a
   cover with the house, one page that compares the three packages, one page per room with its before and after, each
   job in plain words with its product, and a last page of what is open. Same numbers as the screen; one installed price
   per job, never labor apart (Sam); never a price source or a price date. Printed by the browser (presentation.js).
   o: {h, est, photos(roomKey), after(src), photo(name, it, img)} */
(function(){
  var RI = window.RI, A = RI.App;
  /* What each job means, in one or two plain sentences. Sample text for Sam to confirm. The first rule that fits the part
     and the kind of work wins; with none, the action itself is shown */
  var SAY = [
    [/^cabinets/i, /Refinish/, 'Your cabinets stay. The doors and boxes are cleaned, sanded and refinished, then get new pulls.'],
    [/^cabinets/i, /New/, 'The old cabinets come out. New ones go in, leveled and fixed to the wall.'],
    [/^countertop/i, /New/, 'The old top comes off. A new one is cut to fit around your sink.'],
    [/^sink/i, /New/, 'The old sink and faucet come out. New ones go in and are connected.'],
    [/^backsplash/i, /New/, 'The old wall tile comes off. New tile goes up between the counter and the cabinets.'],
    [/^floor/i, /New/, 'The old floor comes up, the surface underneath is made ready, and the new floor goes down.'],
    [/^(ceiling light|light)/i, /New/, 'The old lights come down and new ones go up.'],
    [/^wall paint/i, /Paint/, 'Marks and small holes are filled, then the walls are painted.'],
    [/^baseboard/i, /New/, 'The old trim along the floor comes off. New trim goes on and is painted.'],
    [/^(interior|closet) doors/i, /New/, 'The old doors come off. New ones are hung, with new hardware.'],
    [/^vanity/i, /New/, 'The old vanity comes out. A new one goes in, with its top and faucet.'],
    [/^toilet/i, /New/, 'The old toilet comes out. A new one is set, sealed and tested.'],
    [/^tub/i, /New/, 'The old tub and wall tile come out. New ones go in, sealed at every edge.'],
    [/^walls/i, /New/, 'The old wall panels come off. New drywall goes up and is painted.'],
    [/^front door/i, /New/, 'The old door comes out. The new one is fitted and sealed against drafts.'],
    [/^trim paint/i, /Paint/, 'Loose paint is scraped off, then the outside trim is painted.']];
  var ROLLER = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h12v5H5zM17 6.5h2V12h-7v3M11 15h2v6h-2z"/></svg>';
  var DESC = {E:'Repairs and the work the house needs, with few cosmetic changes.', S:'A fresher, more comfortable home that keeps what is still good.', P:'Better materials, and more of the house replaced.'};
  function say(part, act){
    /* work smaller or larger than the usual job says exactly what it is */
    if(/faucet/i.test(act) && !/sink|vanity/i.test(act)) return 'The old faucet comes out and a new one goes in.';
    if(/^paint walls and ceiling/i.test(act)) return 'Marks and small holes are filled, then the walls and the ceiling are painted.';
    if(/garage door/i.test(act)) return 'Loose paint is scraped off, then the trim, garage door and shutters are painted.';
    var k = RI.RoomCard.kind(act), r = SAY.filter(function(x){ return x[0].test(part) && x[1].test(k); })[0]; return r ? r[2] : act + '.';
  }
  /* Line icons for the last page, drawn on the same 24 grid as the site's */
  var ART = {
    floor:'M3 7h18M3 12h18M3 17h18M9 7v5M15 12v5M7 17v3M17 4v3', tile:'M4 4h16v16H4zM4 12h16M12 4v8M8 12v8M16 12v8', tub:'M3 12h18v2a5 5 0 01-5 5H8a5 5 0 01-5-5zM6 12V6a2.2 2.2 0 014.4 0M7 19v2M17 19v2',
    bolt:'M13 3L5.5 13.5H11L10 21l8-10.5h-5.5z', eye:'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM4 4l16 16', roof:'M3 12l9-7.5L21 12M6 10v9.5h12V10M10 19.5V14h4v5.5',
    flame:'M12 3c.5 3.5 5.5 5.500 5.5 10.500a5.500 5.500 0 01-11 0C6.500 11 8 9.500 8.500 8c1.500 1 2 2 2 3.500C12 9.500 12.500 6 12 3z', tank:'M7 5.500C7 4 9 3 12 3s5 1 5 2.500V18c0 1.500-2 2.500-5 2.500S7 19.500 7 18zM12 9c1.300 1.700 2 2.700 2 3.700a2 2 0 01-4 0c0-1 .7-2 2-3.700z',
    panel:'M6 3h12v18H6zM9.500 7h5M9.500 10.500h5M9.500 14h5M9.500 17.500h5M12 7v10.500', fridge:'M7 3h10v18H7zM7 10h10M9.500 6v1.800M9.500 12.500v3', paper:'M6.500 3h7.500L18 7v14H6.500zM14 3v4h4M9.500 12h5.500M9.500 15.500h5.500', found:'M4 20h16M5 20v-5h14v5M8 15V9h8v6M3 9h18L12 3.500z',
    hazard:'M12 4l9 16H3zM12 10v4.500M12 17v.3', tree:'M12 21v-7M12 14a5 5 0 01-3.500-8.500 3.600 3.600 0 017 0A5 5 0 0112 14zM5 21h14'};
  function svg(k){ return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ART[k] + '"/></svg>'; }
  /* Short names for the sample lists in data.js */
  var SHORT = [[/^subfloor/i, 'floor', 'Soft floor underneath'], [/backsplash/i, 'tile', 'Damage behind tile'], [/tub/i, 'tub', 'Water behind the tub'], [/circuit/i, 'bolt', 'Wiring for new lights'], [/hidden/i, 'eye', 'Anything behind walls']];
  var OUT = [[/^appliances/i, 'fridge', 'Appliances and furniture'], [/^permits/i, 'paper', 'Permits and fees'], [/^structural/i, 'found', 'Foundation and drainage'], [/hazard/i, 'hazard', 'Hazardous materials'], [/^landscap/i, 'tree', 'Garden and driveway']];
  function list(a){ return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function low(s){ return s.charAt(0).toLowerCase() + s.slice(1); }

  function html(o){
    var h = o.h, est = o.est, esc = RI.esc, part = RI.RoomCard.partName, pk = h.pk, pkd = RI.PACKAGES.filter(function(p){ return p.key === pk; })[0];
    var rg = function(a, b){ return RI.money(a) + ' <i>to</i> ' + RI.money(b); }, t = RI.totals(pk, h.off), held = A.heldCount(est), nh = held.u + held.m;
    var f = {}; (est.facts || []).forEach(function(x){ f[x[0]] = x[1]; });
    var facts = [f['Year built'] || (h.facts || {}).year ? 'Built ' + (f['Year built'] || h.facts.year) : '', f['Above grade'] || ((h.facts || {}).sqft ? (+h.facts.sqft).toLocaleString('en-US') + ' sq ft' : ''), f.Bedrooms || (h.facts || {}).beds ? (f.Bedrooms || h.facts.beds) + ' bedrooms' : '', f.Baths ? f.Baths.replace(/(\d) full, (\d) half/, '$1 full and $2 half bath') : ''].filter(Boolean);
    var priced = function(it){ var a = it.pk[pk]; return !RI.isHeld(it) && a && a[1] != null && !h.off[it.id]; };
    /* where the money goes: by kind of work and by room */
    var by = {}; est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(!priced(it)) return; var g = RI.tradeOf(it), v = RI.lineVals(it, pk); by[g] = by[g] || [0, 0]; by[g][0] += v[0]; by[g][1] += v[1]; }); });
    var tr = Object.keys(by).map(function(k){ return [k, by[k][0], by[k][1]]; }).sort(function(a, b){ return b[2] - a[2]; });
    var rooms = est.rooms.map(function(r){ var x = RI.totals(pk, h.off, r.key); return [r.name, x.low, x.high]; }).filter(function(x){ return x[2]; }).sort(function(a, b){ return b[2] - a[2]; });
    var bars = function(title, rows){ var mx = rows.length ? rows[0][2] : 1; return '<section class="rp-bars"><h3>' + title + '</h3>' + rows.map(function(x){ return '<div class="rp-bar"><span>' + esc(x[0]) + '</span><b>' + rg(x[1], x[2]) + '</b><u><s style="width:' + (x[2] / mx * 100).toFixed(1) + '%"></s></u></div>'; }).join('') + '</section>'; };

    var cov = A.cover(h), day = new Date().toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'});
    var cover = '<section class="rp-cover">' + (cov ? '<div class="rp-ph"><img src="' + cov + '" alt=""></div>' : '') +
      '<div class="rp-cb"><p class="rp-brand">' + esc(RI.logoName()) + '</p><h1>' + esc(A.addr(h)) + '</h1><p class="rp-pl">' + esc(A.place(h)) + (facts.length ? '<br>' + esc(facts.join(', ')) : '') + '</p>' +
        '<div class="rp-ct"><div><small>' + pkd.name + ' renovation</small><strong>' + rg(t.low, t.high) + '</strong><span>' + esc(pkd.goal) + (nh ? '. ' + nh + ' part' + (nh === 1 ? ' is' : 's are') + ' not confirmed yet' : '') + '.</span></div><p>' + (h.client && h.client !== 'Sample house' ? 'Prepared for ' + esc(h.client) + '<br>' : '') + day + '</p></div></div></section>';

    var sum = '<section class="rp-page"><header class="rp-h"><h2>Three ways to renovate this house</h2><p>Each package sets a different goal for the same house. This report shows ' + pkd.name + ' room by room.</p></header>' +
      '<div class="rp-pks">' + RI.PACKAGES.map(function(p){ var x = RI.totals(p.key, h.off); return '<div class="rp-pk' + (p.key === pk ? ' on' : '') + '"><h3>' + p.name + '</h3><p class="rp-g">' + esc(p.goal) + '</p><p>' + DESC[p.key] + '</p><b>' + rg(x.low, x.high) + '</b></div>'; }).join('') + '</div>' +
      '<h2 class="rp-h2">Where the ' + pkd.name + ' budget goes</h2><div class="rp-two">' + bars('By room', rooms) + bars('By kind of work', tr) + '</div>' +
      '<div class="rp-notes"><p><b>Every price is installed.</b> It holds the product and the labor together.</p><p><b>Low and high use the same products.</b> The range covers what the work can cost.</p><p><b>Keep some money aside.</b> Surprises found once work starts are not in these prices.</p></div></section>';

    var pages = est.rooms.map(function(r){
      var its = r.items.filter(priced), hold = r.items.filter(RI.isHeld), off = r.items.filter(function(it){ return h.off[it.id]; }); if(!its.length) return '';
      var x = RI.totals(pk, h.off, r.key), ph = o.photos(r.key)[0], src = ph && ph.src, af = src && o.after(src), pic = af && af[pk] ? RI.img(af[pk]) : null;
      var fig = src ? '<div class="rp-ba' + (!pic ? ' one' : its.length + hold.length < 4 ? ' stack' : '') + '"><figure><img src="' + src + '" alt=""><figcaption>Your photo</figcaption></figure>' + (pic ? '<figure><img src="' + pic + '" alt=""><figcaption>After, ' + pkd.name + (RI.illusNotes ? '<em>Illustration. The finished room will differ.</em>' : '') + '</figcaption></figure>' : '') + '</div>' : '';
      return '<section class="rp-page rp-room"><header class="rp-rh"><div><h2>' + esc(r.name) + '</h2><p>What changes: ' + esc(list(its.map(function(it){ return low(part(it)); }))) + '.</p></div><b>' + rg(x.low, x.high) + '</b></header>' + fig +
        '<div class="rp-jobs">' + its.map(function(it){
          var a = it.pk[pk], s = RI.RoomCard.line(it, pk, 'lo'), v = RI.lineVals(it, pk), im = o.photo(s.product, it);
          return '<article class="rp-job">' + (im && s.product ? '<img src="' + im + '" alt="">' : '<span class="rp-no">' + (RI.RoomCard.kind(a[0]) === 'Paint' ? ROLLER : RI.icon('hammer')) + '</span>') + '<div><h3>' + esc(part(it)) + '</h3><p>' + esc(say(part(it), a[0])) + '</p>' + (s.product ? '<small>' + esc(s.product) + (s.qty ? ', ' + s.qty : '') + '</small>' : '') + '</div><b>' + rg(v[0], v[1]) + '</b></article>'; }).join('') +
          hold.map(function(it){ return '<p class="rp-hold"><b>' + esc(part(it)) + ': not confirmed yet.</b> ' + esc(String(it.fix || '').replace(/, in feet$/, '')) + ' would settle it.</p>'; }).join('') +
          (off.length ? '<p class="rp-hold"><b>Turned off by you:</b> ' + esc(list(off.map(function(it){ return low(part(it)); }))) + '.</p>' : '') + '</div></section>'; }).join('');

    /* The last page in pictures, not lists (user, Dec 15): what finishes the price, what can come up, how old the house
       systems are, what is not in the price. Short labels only */
    var tile = function(ic, t){ return '<li>' + svg(ic) + '<b>' + esc(t) + '</b></li>'; };
    var unk = []; est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(!RI.isHeld(it)) return; var ph = o.photos(r.key)[0];
      unk.push('<li>' + (ph ? '<img src="' + ph.src + '" alt="">' : '<span class="rp-np">' + RI.icon(it.state === 'measure' ? 'ruler' : 'camera') + '</span>') + '<div><b>' + esc(r.name + ' ' + low(part(it))) + '</b><span>' + RI.icon(it.state === 'measure' ? 'ruler' : 'camera') + (it.state === 'measure' ? 'Add the room size' : /brighter/i.test(it.fix || '') ? 'Add a brighter photo' : 'Add a photo') + '</span></div></li>'); }); });
    var now = new Date().getFullYear(), MAX = 30;
    var sys = est.mechanicals.map(function(m){
      var y = /(19|20)\d\d/.exec(m.src || ''), age = y ? now - +y[0] : null, l = /(\d+) to (\d+) years/.exec(m.life || ''), pc = function(n){ return Math.min(100, n / MAX * 100).toFixed(1) + '%'; };
      return '<li>' + svg(/roof/i.test(m.name) ? 'roof' : /heat.*cool|furnace/i.test(m.name) ? 'flame' : /water/i.test(m.name) ? 'tank' : 'panel') + '<b>' + esc(m.name) + '</b><strong>' + (age != null ? age + ' years old' : l ? 'Age not known' : 'Ask an electrician') + '</strong>' +
        (l ? '<u><s style="left:' + pc(+l[1]) + ';width:' + ((l[2] - l[1]) / MAX * 100).toFixed(1) + '%"></s>' + (age != null ? '<em style="left:' + pc(age) + '"></em>' : '') + '</u><span>Usually lasts ' + l[1] + ' to ' + l[2] + '</span>' : '') + '</li>'; });
    var last = '<section class="rp-page rp-last"><header class="rp-h"><h2>Before you start</h2></header>' +
      (unk.length ? '<h3>' + (unk.length === 1 ? 'One thing' : ['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][unk.length] ? ['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][unk.length] + ' things' : unk.length + ' things') + ' to finish your price</h3><ul class="rp-todo">' + unk.join('') + '</ul>' : '') +
      '<h3>Surprises that can add cost</h3><ul class="rp-tiles">' + RI.EXTRAS.map(function(e){ var x = SHORT.filter(function(z){ return z[0].test(e.t); })[0]; return tile(x ? x[1] : 'eye', x ? x[2] : e.t); }).join('') + '</ul>' +
      '<h3>Have these inspected <small>Not in this price</small><span class="rp-key"><em></em>This house<s></s>Usual life</span></h3><ul class="rp-sys">' + sys.join('') + '</ul>' +
      '<h3>Also not in this price</h3><ul class="rp-tiles out">' + RI.NOT_INCLUDED.map(function(e){ var x = OUT.filter(function(z){ return z[0].test(e); })[0]; return x ? tile(x[1], x[2]) : ''; }).join('') + '</ul>' +
      '<p class="rp-foot">An estimate for planning, not a contractor\'s bid.' + (RI.illusNotes ? ' After pictures are illustrations.' : '') + ' Sample products and prices until Sam\'s product list arrives.</p></section>';
    return cover + sum + pages + last;
  }
  RI.PdfReport = {html:html};
})();
