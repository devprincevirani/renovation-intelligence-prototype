/* What the photo reading found in each room (client, Nov 30, 2026).
   The reading finds the work in a room by Sam's components, the items in each one, how many or how much it could
   see, and how each item looks. How it looks is kept for the presentation and never shown at intake (user, Nov 30).
   The homeowner checks each room on "Check what we found" (intake.js); those answers (h.check) go into the price
   here, in apply(). A number they change is priced as theirs; "Not sure" and an unanswered question stay
   unverified, never $0.
   Prototype: the reading is pretend, like fakeai.js, and repeatable. The room templates (what a type of room usually
   has) are sample data for Sam to confirm. Item ids link to the estimate lines in RI.SAMPLE (data.js). */
(function(){
  var RI = window.RI, A = RI.App;
  function svg(p){ return '<svg class="i i-sm" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }
  /* Sam's fixed list of components (the type of work), in his order */
  var COMP = [
    {k:'kitchen', t:'Kitchen', sub:'cabinets, counter and sink', ic:'<path d="M4 4h16v16H4zM4 10h16M12 10v10M9 14h1M14 14h1M8 7h2"/>'},
    {k:'bath', t:'Bath', sub:'tub, vanity and toilet', ic:'<path d="M4 12h16v3a4 4 0 01-4 4H8a4 4 0 01-4-4zM6 12V6a2 2 0 014 0"/>'},
    {k:'floor', t:'Flooring', sub:'', ic:'<path d="M3 17l9-5 9 5-9 5zM3 12l9-5 9 5"/>'},
    {k:'paint', t:'Painting', sub:'', ic:'<path d="M5 4h12v5H5zM17 6.5h2V12h-7v3M11 15h2v6h-2z"/>'},
    {k:'doors', t:'Doors', sub:'', ic:'<path d="M6 3h12v18H6zM14.5 12h.5M3 21h18"/>'},
    {k:'trim', t:'Trim', sub:'', ic:'<path d="M3 18h18M3 14h18M5 14c0-3 2-4 4-4h6c2 0 4 1 4 4"/>'},
    {k:'elec', t:'Electrical', sub:'', ic:'<path d="M13 3L6 13h5l-1 8 7-10h-5z"/>'}
  ];
  var COMPK = {}; COMP.forEach(function(c){ COMPK[c.k] = c; });
  /* Room templates (sample, for Sam): what each type of room usually has. A row: estimate line, component, name,
     a short line, how it usually looks (kept, not shown), and whether to ask when no photo shows it. A 7th value is an
     allowance (Sam, Dec 1; doc section 5): a set number per room, never asked and never looked for in the photos.
     Outlets, 4 per room, in every inside room. Which other assemblies get one is for Sam to decide. */
  var TPL = {
    kitchen:[['k1','kitchen','Base and wall cabinets','Painted wood','worn',0], ['k2','kitchen','Countertop','Plastic laminate','worn',0], ['k3','kitchen','Sink and faucet','Double sink','worn',0],
      ['k4','kitchen','Backsplash','Tile','good',1], ['k5','floor','Floor','Vinyl tile','worn',0], ['w1-kitchen','paint','Walls and ceiling','Painted plaster','good',0], ['k6','elec','Ceiling light','Flush fixture','worn',1], ['k-out','elec','Outlets','Standard outlets','good',0,4]],
    hallway:[['hw1','floor','Floor','Carpet','worn',0], ['hw2','trim','Baseboard','Painted wood','worn',0], ['w1-hallway','paint','Walls and ceiling','Painted plaster','worn',0],
      ['w2-hallway','doors','Interior doors','Hollow-core slab','good',0], ['w3-hallway','elec','Light fixtures','Ceiling','worn',0], ['hw-out','elec','Outlets','Standard outlets','good',0,4]],
    living:[['l1','floor','Floor','Carpet','worn',0], ['l2','trim','Baseboard','Painted wood','worn',0], ['w1-living','paint','Walls and ceiling','Painted plaster','worn',0],
      ['w2-living','doors','Interior doors','Hollow-core slab','good',0], ['w3-living','elec','Light fixtures','Ceiling and wall','worn',0], ['l-out','elec','Outlets','Standard outlets','good',0,4]],
    bedrooms:[['b1','floor','Floor','Carpet','worn',0], ['b2','doors','Closet doors','Bifold','worn',1], ['w2-bedrooms','doors','Door','Hollow-core slab','good',0],
      ['w1-bedrooms','paint','Walls and ceiling','Painted plaster','worn',0], ['w3-bedrooms','elec','Light fixture','Ceiling','worn',0], ['b-out','elec','Outlets','Standard outlets','good',0,4]],
    hallbath:[['h1','bath','Tub and surround','Tub with tile walls','worn',0], ['h2','bath','Vanity and top','Vanity with a top','worn',0], ['h3','bath','Toilet','Floor mounted','worn',1],
      ['w1-hallbath','paint','Walls and ceiling','Painted plaster','worn',0], ['w2-hallbath','doors','Door','Slab','good',0], ['w3-hallbath','elec','Light fixtures','Vanity and ceiling','worn',0], ['h-out','elec','Outlets','Standard outlets','good',0,4]],
    halfbath:[['f1','bath','Vanity and faucet','Small vanity','worn',0], ['w1-halfbath','paint','Walls and ceiling','Painted plaster','worn',0], ['w2-halfbath','doors','Door','Slab','good',0], ['w3-halfbath','elec','Light fixture','Vanity light','worn',0], ['f-out','elec','Outlets','Standard outlets','good',0,4]],
    basement:[['s1','floor','Floor','Carpet','worn',0], ['s2','paint','Wall paneling','Wood paneling','worn',0], ['w1-basement','paint','Walls and ceiling','Painted','worn',0],
      ['w2-basement','doors','Interior doors','Slab','good',0], ['w3-basement','elec','Light fixtures','Ceiling','worn',0], ['s-out','elec','Outlets','Standard outlets','good',0,4]],
    exterior:[['x1','doors','Front door','Wood door','worn',0], ['x2','paint','Trim paint','Painted trim','damaged',0]],
    generic:[[null,'floor','Floor','','worn',0], [null,'paint','Walls and ceiling','','worn',0], [null,'doors','Door','','good',0], [null,'elec','Light fixture','','worn',0], [null,'elec','Outlets','Standard outlets','good',0,4]]
  };
  /* The estimate room a group of intake rooms prices into */
  var GROUP_TYPE = {kitchen:'kitchen', living:'living', hallway:'hallway', bedrooms:'bedroom', hallbath:'secondary-bath', halfbath:'half-bath', basement:'basement', exterior:'ext-front', other:'other'};
  var TYPE_TPL = {kitchen:'kitchen', living:'living', hallway:'hallway', family:'living', bedroom:'bedrooms', 'primary-bath':'hallbath', 'secondary-bath':'hallbath', 'half-bath':'halfbath', basement:'basement', 'ext-front':'exterior', 'ext-rear':'exterior', 'ext-side':'exterior'};
  var ALLTYPES = function(){ return RI.ROOM_TYPES.inside.concat(RI.ROOM_TYPES.outside); };
  function typeName(t){ var x = ALLTYPES().filter(function(a){ return a[0] === t; })[0]; return x ? x[1] : t; }
  function roomOf(h, key){ return A.roomsFor(h).filter(function(r){ return r[0] === key; })[0]; }
  /* The room's type as step 1 or Add a room set it, then the type the homeowner picked on Check */
  function baseType(h, r){ if(r[3]){ var x = (h.extraRooms || []).filter(function(e){ return e.key === r[0]; })[0]; return x ? x.type : 'other'; } return GROUP_TYPE[r[2] || r[0]] || 'other'; }
  function typeOf(h, r){ var c = h.check && h.check[r[0]]; return c && c.type ? c.type : baseType(h, r); }
  /* "22 linear ft" -> {q:22, u:'ft'}; "About 412 sq ft, room template" -> {q:412, u:'sq ft'}; "1 each" -> {q:1, u:''} */
  function parseQty(t){
    var m = String(t || '').replace(/^About /i, '').match(/^([\d,.]+)\s*(.*)$/); if(!m) return null;
    var q = parseFloat(m[1].replace(/,/g, '')), rest = m[2].toLowerCase(), u = '';
    if(/^sq ft/.test(rest)) u = 'sq ft'; else if(/^linear ft|^ft/.test(rest)) u = 'ft'; else if(/^in\b/.test(rest)) u = 'in';
    return isNaN(q) ? null : {q:q, u:u};
  }
  function qtyText(q, u){ return q == null ? '' : (q >= 1000 ? q.toLocaleString('en-US') : q) + (u ? ' ' + u : ''); }
  var AREA = {k5:1, l1:1, hw1:1, b1:1, s1:1};
  /* Only photos that have been read: a new photo waits, not read yet, until Read new photos (intake.js) */
  function photosOf(h, key){ return (h.photos && h.photos[key] || []).filter(function(p){ return p.state === 'done' && !p.fresh; }); }

  /* ---------- What the reading found in one room ---------- */
  /* useBase: as step 1 set the room, before any retype (apply prices the lines of the room's first type); est0: the
     estimate before any checks, when the caller has it */
  function read(h, key, useBase, est0){
    var r = roomOf(h, key); if(!r) return null;
    var type = useBase ? baseType(h, r) : typeOf(h, r), changed = type !== baseType(h, r);
    var grp = changed ? (TYPE_TPL[type] || 'generic') : (r[3] ? (TYPE_TPL[type] || 'generic') : (r[2] || r[0]));
    var tpl = TPL[grp] || TPL.generic, priced = !changed && !r[3] && !!TPL[r[2] || r[0]];
    var est = est0 || (A.estimate0 ? A.estimate0(h) : null), line = {};
    if(est && priced) est.rooms.forEach(function(er){ er.items.forEach(function(it){ line[it.id] = it; }); });
    /* A group of rooms (three bedrooms) shares its estimate lines; each room shows its share */
    var mates = A.roomsFor(h).filter(function(x){ return !x[3] && (x[2] || x[0]) === (r[2] || r[0]); }).length || 1;
    var ps = photosOf(h, key), sample = ps.some(function(p){ return p.demoFinds; }), size = (h.sizes || {})[key];
    var items = tpl.map(function(t, i){
      var it = {id:t[0] || ('g' + i), est:priced ? t[0] : null, comp:t[1], n:t[2], d:t[3], look:t[4], ask:!!t[5], q:null, u:'', src:'seen', ph:0, box:null, status:'seen'};
      var L = it.est && line[it.est], pq = L ? parseQty(L.qty) : null;
      if(L && RI.ITEM_FROM && RI.ITEM_FROM[it.est]) it.d = RI.ITEM_FROM[it.est];
      if(pq){ it.q = mates > 1 ? Math.max(1, Math.round(pq.q / mates)) : pq.q; it.u = pq.u; }
      if(AREA[it.est] || it.comp === 'paint' || it.comp === 'trim'){ it.src = 'room'; if(!it.u && it.comp !== 'trim') it.u = 'sq ft'; }
      if(AREA[it.est] && size && +size.l && +size.w){ it.q = Math.round(size.l * size.w); it.u = 'sq ft'; }
      /* No estimate line for it (a room we do not price, or one the estimate leaves out): an amount from the room's size,
         or one door or light */
      if(it.q == null && size && +size.l && +size.w){ var l = +size.l, w = +size.w;
        if(it.comp === 'floor'){ it.q = Math.round(l * w); it.u = 'sq ft'; it.src = 'room'; }
        else if(it.comp === 'paint'){ it.q = Math.round(2 * (l + w) * 8 + l * w); it.u = 'sq ft'; it.src = 'room'; }
        else if(it.comp === 'trim'){ it.q = Math.round(2 * (l + w)); it.u = 'ft'; it.src = 'room'; } }
      if(it.q == null && (it.comp === 'doors' || it.comp === 'elec')) it.q = 1;
      /* Where it was seen: the team sample photos say exactly; any other photo, in turn */
      /* A room read again as another type, or one added here, has no sample tags: what it usually has is what we found */
      if(sample && priced){
        var hit = -1, box = null; ps.forEach(function(p, pi){ (p.demoFinds || []).forEach(function(f){ if(f[0] === it.id && hit < 0){ hit = pi; box = f[1] || null; } }); });
        if(hit > -1){ it.ph = hit; it.box = box; } else it.status = it.id === 's2' ? 'unsure' : 'usual';
        if(it.id === 's2' && hit > -1) it.status = 'unsure';
      } else {
        it.ph = ps.length ? i % ps.length : 0;
        if(it.ask && ps.length < 2) it.status = 'usual';
        if((it.id === 'h1' || it.id === 's2') && ps.length < 2) it.status = 'unsure';
      }
      /* An allowance: its number per room, never asked, not from the photos */
      if(t[6] && grp !== 'exterior'){ it.q = t[6]; it.u = ''; it.src = 'allow'; it.allow = true; it.status = 'seen'; it.ph = -1; it.box = null; }
      return it;
    });
    return {key:key, room:r, name:changed ? typeName(type) : r[1], type:type, baseType:baseType(h, r), changed:changed, priced:priced, photos:ps, items:items};
  }
  /* The answers the homeowner gave in this room, over what was found */
  function view(h, key){
    var f = read(h, key); if(!f) return null;
    var c = (h.check || {})[key] || {}, ans = c.items || {};
    f.items.forEach(function(it){ var a = ans[it.id] || {}; it.a = a; if(a.q != null){ it.q0 = it.q; it.q = a.q; it.src = 'you'; } });
    /* Added by the homeowner: picked from our list with a photo (lib), or named by them */
    (c.added || []).forEach(function(x){ f.items.push({id:x.id, est:null, comp:x.comp, n:x.n, d:'', q:1, u:'', src:x.lib ? 'lib' : 'you', status:'seen', named:true, lib:!!x.lib, fp:x.fp || null, ph:-1, a:{}}); });
    f.check = c;
    f.open = f.items.filter(function(it){ return it.status !== 'seen' && !it.a.ans; }).length;
    f.found = f.items.filter(function(it){ return (it.status === 'seen' || it.a.ans === 'yes' || it.a.ans === 'photo') && it.a.ans !== 'no'; }).length;
    return f;
  }
  /* For the reading board: what one photo showed, one item at a time ("Countertop, 24 sq ft") */
  function forPhoto(h, key, p){
    var f = read(h, key); if(!f) return [];
    var i = f.photos.indexOf(p); if(i < 0) f.photos.forEach(function(x, j){ if(x.id === p.id) i = j; });
    return f.items.filter(function(it){ return it.status !== 'usual' && it.ph === i; }).map(function(it){
      return {c:COMPK[it.comp].t, t:it.n + (it.status === 'unsure' ? ', not sure' : it.q != null ? ', ' + qtyText(it.q, it.u) : '')};
    });
  }

  /* ---------- The homeowner's checks, into the price ---------- */
  function apply(h, est){
    if(!h.check || h.exact) return est;
    var lines = {}, byId = {};
    est.rooms.forEach(function(er){ er.items.forEach(function(it){ byId[it.id] = {it:it, room:er}; }); });
    var est0 = A.estimate0(h);
    A.roomsFor(h).forEach(function(r){
      var key = r[0], c = h.check[key] || {};
      /* The lines are the room's first type; a room retyped takes its share of them out */
      var gone = !!(c.type && c.type !== baseType(h, r)), orig = read(h, key, true, est0); if(!orig) return;
      if(!A.photoCount(h, key)) return;                  /* no photos: the estimate already holds this room as unverified */
      orig.items.forEach(function(it){
        if(!it.est || !byId[it.est]) return;
        var a = (c.items || {})[it.id] || {}, L = lines[it.est] = lines[it.est] || {q0:0, q1:0, n:0, out:0, unsure:false, sure:false, mine:false, u:it.u, name:it.n};
        L.n++; L.q0 += it.q || 0;
        var out = gone || a.ans === 'no';
        if(out){ L.out++; return; }
        L.q1 += a.q != null ? a.q : (it.q || 0);
        if(a.q != null) L.mine = true;
        if(a.ans === 'unsure' || (it.status !== 'seen' && !a.ans)) L.unsure = true;
        if(a.ans === 'yes' || a.ans === 'photo') L.sure = true;
      });
      /* Named by the homeowner: held for a contractor's look, never priced from a guess. Picked from our list with a
         photo (lib, doc 4.7 proposed): in the product it is priced from that photo like any assembly; the prototype has no
         price lines for library assemblies, so it is held the same way, and says so */
      (c.added || []).forEach(function(x){
        var er = est.rooms.filter(function(e){ return e.key === (r[2] || r[0]); })[0]; if(!er) return;
        var why = x.lib ? 'Priced from its photo' : 'A contractor prices it', pk = {E:[why, null, null], S:[why, null, null], P:[why, null, null]};
        er.items.push({id:'u-' + x.id, name:x.n, qty:x.lib ? 'From our list, with your photo' : 'Named by you', trade:COMPK[x.comp] ? COMPK[x.comp].t : 'Other', ev:'reported', state:'unverified', fix:x.lib ? 'The reading of your photo of the ' + x.n.toLowerCase() : 'A contractor\'s look at the ' + x.n.toLowerCase(), pk:pk});
      });
    });
    Object.keys(lines).forEach(function(id){
      var L = lines[id], b = byId[id], it = b.it;
      if(L.out >= L.n){ b.room.items = b.room.items.filter(function(x){ return x !== it; }); return; }
      if(L.q0 > 0 && Math.abs(L.q1 - L.q0) > 0.001){
        var k = L.q1 / L.q0;
        ['E','S','P'].forEach(function(p){ var a = it.pk[p]; if(a && a[1] != null){ a[1] = Math.round(a[1] * k / 10) * 10; a[2] = Math.round(a[2] * k / 10) * 10; } });
        it.qty = qtyText(Math.round(L.q1), L.u || 'each') + (L.mine ? ', your number' : '');
      }
      if(L.unsure){ it.state = 'unverified'; it.ev = 'unknown'; it.fix = 'A photo of the ' + L.name.toLowerCase(); }
      else if(L.sure && it.state === 'unverified'){ it.state = null; it.ev = 'reported'; }
    });
    return est;
  }

  /* ---------- ?v=3 (user, Dec 11; option A of mockups/review-assemblies): Check what we found shows Sam's components
     and, inside each, the assemblies. The row is the assembly ("Sheet vinyl floor"), the small line the item ("Floor").
     Names from Sam's assembly list (mockups/assembly-list-for-sam). Two rows split, as in his list: walls and ceiling,
     sink and faucet. Both halves keep the one estimate line, so apply() prices them together as before. The kind of
     work the amounts come from stays in it.k. Main is unchanged. ---------- */
  var V3 = !!RI.v3;
  var G3 = [{k:'KI', t:'Kitchen', ic:COMPK.kitchen.ic}, {k:'BA', t:'Bathroom', ic:COMPK.bath.ic}, {k:'FL', t:'Flooring', ic:COMPK.floor.ic},
    {k:'PT', t:'Painting', ic:COMPK.paint.ic}, {k:'TR', t:'Doors and trim', ic:COMPK.doors.ic}, {k:'EL', t:'Lighting and electrical', ic:COMPK.elec.ic},
    {k:'BS', t:'Basement', ic:'<path d="M3 10l9-6 9 6v10H3zM3 14h18M8 20v-3h8v3"/>'}, {k:'EX', t:'Exterior', ic:'<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-5h4v5"/>'},
    {k:'SY', t:'Mechanicals', ic:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'}];
  var G_OF = {kitchen:'KI', bath:'BA', floor:'FL', paint:'PT', doors:'TR', trim:'TR', elec:'EL'};
  var BATHS = {hallbath:1, halfbath:1};
  /* A floor's assembly follows what it is made of */
  function floorAsm(d){ d = String(d || '').toLowerCase();
    return /carpet/.test(d) ? 'Carpet' : /lvp|plank/.test(d) ? 'LVP floor' : /vinyl|linoleum/.test(d) ? 'Sheet vinyl floor' : /tile/.test(d) ? 'Tile floor'
      : /engineered/.test(d) ? 'Engineered hardwood floor' : /hardwood|wood/.test(d) ? 'Solid hardwood floor' : /laminate/.test(d) ? 'Laminate floor' : 'Floor'; }
  /* [assembly, item, component] for a template row, by its name and the room's template; a second set splits the row */
  function asm3(n, d, grp){
    var bath = !!BATHS[grp];
    switch(n){
      case 'Base and wall cabinets': return [['Kitchen cabinets', 'Cabinets']];
      case 'Countertop': return [['Laminate countertop', 'Countertops']];
      case 'Sink and faucet': return [['Kitchen sink', 'Sink'], ['Kitchen faucet', 'Faucet']];
      case 'Backsplash': return [['Tile backsplash', 'Backsplash']];
      case 'Floor': return [[floorAsm(d), 'Floor']];
      case 'Walls and ceiling': return [[bath ? 'Bathroom walls, painted' : 'Painted interior walls', bath ? 'Wall finishes' : 'Interior walls', bath ? 'BA' : 'PT'], ['Painted ceilings', 'Ceilings', 'PT']];
      case 'Wall paneling': return [['Wall paneling', 'Interior walls']];
      case 'Ceiling light': return [['Kitchen light fixtures', 'Kitchen lighting']];
      case 'Light fixtures': case 'Light fixture': return bath ? [['Vanity lighting', 'Vanity lighting', 'BA']] : [['Light fixtures', 'Light fixtures']];
      case 'Outlets': return [['Switches and receptacles', 'Switches and receptacles']];
      case 'Interior doors': case 'Door': return [['Interior passage doors', 'Interior passage doors']];
      case 'Closet doors': return [['Closet doors', 'Closet doors']];
      case 'Baseboard': return [['Baseboards', 'Baseboards']];
      case 'Tub and surround': return [['Tile tub or shower surround', 'Tub or shower surround']];
      case 'Vanity and top': case 'Vanity and faucet': return [['Vanity cabinet', 'Vanity cabinetry']];
      case 'Toilet': return [['Toilet', 'Toilet']];
      case 'Front door': return [['Front entry door', 'Front entry door', 'EX']];
      case 'Trim paint': return [['Exterior trim, fascia and soffit', 'Trim, fascia, soffit', 'EX']];
    }
    return [[n, d || '']];
  }
  /* The read items, renamed and split for v3. A split row shares the amount: walls and ceiling by the room's size (or
     three quarters walls), sink and faucet one each */
  function to3(h, key, f, grp){
    var size = (h.sizes || {})[key], out = [];
    f.items.forEach(function(it){
      var parts = asm3(it.n, it.d, grp), outside = grp === 'exterior', kind = it.comp, q0 = it.q, base = JSON.stringify(it);
      parts.forEach(function(p, i){
        var x = i ? JSON.parse(base) : it;
        if(i) x.id = it.id + '-' + (i + 1);
        x.k = kind; x.comp = outside ? 'EX' : p[2] || G_OF[kind] || 'PT'; x.n = p[0]; x.d = p[1];
        if(parts.length > 1 && q0 != null && kind === 'paint'){
          var l = size && +size.l, w = size && +size.w, wall = l && w ? 2 * (l + w) * 8 : 3, ceil = l && w ? l * w : 1;
          var wq = Math.round(q0 * wall / (wall + ceil)); x.q = i ? q0 - wq : wq;
        }
        out.push(x);
      });
    });
    f.items = out; return f;
  }
  /* ---------- ?v=3: the room types Sam makes in the console (user, Dec 11) ----------
     A room template Sam makes in Rulebook > Room templates and publishes is offered in Add a room and as a room type.
     A room of that type lists the template's items, grouped by component, with the template's usual count (or an amount
     from the room size). They are not priced yet: there are no estimate lines for them, as for any room added here.
     The console keeps a short copy of its item list for this (con.rtcat, reasoning.js); guidance-only items are left out */
  function customTpl(type){ if(!V3 || !/^x-/.test(type || '')) return null; var t = (RI.store.get('con.rtpl', {}) || {})[type]; return t && !t.isNew ? t : null; }
  if(V3){ var tpls = RI.store.get('con.rtpl', {}) || {};
    Object.keys(tpls).forEach(function(k){ var t = tpls[k]; if(!/^x-/.test(k) || t.isNew) return;
      var to = t.level === 'exterior' ? RI.ROOM_TYPES.outside : RI.ROOM_TYPES.inside;
      if(to.some(function(x){ return x[0] === k; })) return;
      var oi = to.map(function(x){ return x[0]; }).indexOf('other'); if(oi > -1) to.splice(oi, 0, [k, t.name]); else to.push([k, t.name]); }); }   /* before "Other" */
  function fromTpl(h, key, f, t){
    var cat = RI.store.get('con.rtcat', {}) || {}, size = (h.sizes || {})[key], l = size && +size.l, w = size && +size.w, ps = f.photos;
    f.items = t.items.filter(function(x){ var c = cat[x.k]; return c && !c[4]; }).map(function(x, i){
      var c = cat[x.k], u = c[2] === 'SF' ? 'sq ft' : c[2] === 'LF' ? 'ft' : '';
      var it = {id:'t-' + x.k, est:null, comp:COMPK[c[1]] ? c[1] : 'PT', k:'tpl', n:c[0], d:'', look:'', ask:false, q:x.lo, u:u, src:'seen', ph:ps.length ? i % ps.length : 0, box:null, status:'seen'};
      /* Amounts: the template's usual count; else, from the room size, only what the size really gives (floor and
         ceiling, walls, baseboards); a count left open is 1; switches and receptacles are the allowance, 4 a room (Sam) */
      if(/switch|receptacle/i.test(c[0])){ it.q = 4; it.u = ''; it.src = 'allow'; it.allow = true; it.ph = -1; }
      else if(it.q == null && l && w && /^floor|ceiling/i.test(c[0])){ it.q = Math.round(l * w); it.src = 'room'; }
      else if(it.q == null && l && w && /wall/i.test(c[0]) && u === 'sq ft'){ it.q = Math.round(2 * (l + w) * 8); it.src = 'room'; }
      else if(it.q == null && l && w && /baseboard/i.test(c[0])){ it.q = Math.round(2 * (l + w)); it.src = 'room'; }
      else if(it.q == null && !u) it.q = 1;
      return it; });
    return f;
  }
  var read0 = read;
  if(V3){
    read = function(h, key, useBase, est0){
      var f = read0(h, key, useBase, est0); if(!f) return f;
      var ct = customTpl(f.type); if(ct) return fromTpl(h, key, f, ct);
      var r = f.room, grp = f.changed ? (TYPE_TPL[f.type] || 'generic') : (r[3] ? (TYPE_TPL[f.type] || 'generic') : (r[2] || r[0]));
      return to3(h, key, f, grp);
    };
    G3.forEach(function(c){ COMPK[c.k] = c; });
  }
  /* The names to offer in Something else we missed, for one component: v3 gives the assemblies */
  function libNames(c){
    var names = [];
    Object.keys(TPL).forEach(function(t){ TPL[t].forEach(function(row){
      if(V3){ asm3(row[2], row[3], t).forEach(function(p){ if((t === 'exterior' ? 'EX' : p[2] || G_OF[row[1]]) === c && names.indexOf(p[0]) < 0 && p[0] !== 'Floor') names.push(p[0]); }); }
      else if(row[1] === c && names.indexOf(row[2]) < 0) names.push(row[2]); }); });
    return names;
  }

  A.Find = {TPL:TPL, COMP:V3 ? G3 : COMP, comp:function(k){ return COMPK[k]; }, icon:function(k){ return svg((COMPK[k] || COMP[0]).ic); },
    group:function(k){ return V3 ? G_OF[k] || k : k; }, libNames:libNames,
    read:function(){ return read.apply(null, arguments); }, view:view, forPhoto:forPhoto, apply:apply, qtyText:qtyText, typeName:typeName, baseType:baseType, typeOf:typeOf};
})();
