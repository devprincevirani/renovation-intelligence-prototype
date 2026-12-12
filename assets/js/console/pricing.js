/* Console: pricing. Products (APP_FLOW 7, M4-24), rates (M4-25) and check results (M3-19, PDF section 57).
   Staff with the permission edit products and rates as drafts; only Sam publishes. */
(function(){
  var RI = window.RI, A = RI.App, C = RI.Con, doc = document;
  var DAY = 86400000, now = Date.now();
  var TIER = {E:'Essential', S:'Standard', P:'Premium'};

  C.SEEDS.push(function(){
    var list = [];
    RI.SAMPLE.rooms.forEach(function(r){ r.items.forEach(function(it){ ['E','S','P'].forEach(function(k){ var a = it.pk[k]; if(!a || !a[3]) return;
      if(list.some(function(p){ return p.name === a[3] && p.tier === k; })) return;
      list.push({id:'p' + (1100 + list.length), item:it.name, fam:C.famOf(it.name), tier:k, name:a[3], lo:a[1], hi:a[2], unit:it.qty || '', src:list.length % 3 ? 'Supplier list, Nov 2026' : 'Sam\'s price book', img:(RI.PRODUCT_IMG[it.id] || {})[k] || '', v:1 + list.length % 3, at:now - (3 + list.length % 11) * DAY}); }); }); });
    C.set('products', list);
    C.set('rates', RI.RATES.map(function(r, i){ return {name:r[0], desc:r[1], unit:r[2], lo:r[3], hi:r[4], region:'Sample region', src:i % 2 ? 'Sam\'s price book' : 'Supplier list, Nov 2026', v:i === 0 ? 7 : 2 + i % 4, at:now - (4 + i * 2) * DAY}; }));
  });
  C.APPLY.products = function(d){ var l = C.get('products', []); l.forEach(function(p){ if(p.id === d.ref){ Object.assign(p, d.after); p.v++; p.at = Date.now(); } }); C.set('products', l); };
  C.APPLY.rates = function(d){ var l = C.get('rates', []), r = l[+d.ref]; if(r){ r.lo = d.after.lo; r.hi = d.after.hi; if(d.after.src) r.src = d.after.src; if(d.after.basis){ r.basis = d.after.basis; r.allow = d.after.allow == null ? null : d.after.allow; } if(d.after.comp || d.after.act) l.forEach(function(x){ if(x.code !== r.code) return; if(d.after.comp) x.comp = d.after.comp; if(d.after.act) x.act = d.after.act; }); r.v = (r.v || 0) + 1; r.at = d.after.eff || Date.now(); r.added = false; C.set('rates', l); } };
  C.BEFORE.products = function(d){ var p = C.get('products', []).filter(function(x){ return x.id === d.ref; })[0]; if(!p) return null; var b = {}; Object.keys(d.after || {}).forEach(function(k){ b[k] = C.copy(p[k]); }); return {v:p.v, before:b}; };
  C.BEFORE.rates = function(d){ var r = C.get('rates', [])[+d.ref]; if(!r) return null; var b = {lo:r.lo, hi:r.hi}; if(d.after && 'src' in d.after) b.src = r.src || ''; if(d.after && 'eff' in d.after) b.eff = r.at;   /* so the queue compares like with like */
    if(d.after && d.after.basis){ var k = C.rateBasis(r); b.basis = k.basis; b.allow = k.allow; }
    if(d.after && d.after.comp){ b.comp = r.comp || ''; b.act = r.act || ''; } return {v:r.v, before:b}; };

  /* A small range line: the bar from Low to High on a shared scale, as on the user's screens */
  function rline(lo, hi, max){ return '<span class="pr-rl" aria-hidden="true"><i style="left:' + (lo / max * 100).toFixed(1) + '%;width:' + Math.max(1.5, (hi - lo) / max * 100).toFixed(1) + '%"></i></span>'; }
  function money2(n){ return '$' + (n < 100 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US')); }

  /* ---------- Products ---------- */
  C.route('/products', function(view){
    var list = C.get('products', []), st = {tier:'all', fam:'all', q:''}, canEdit = C.can('pricing.edit');
    var fams = list.map(function(p){ return p.fam; }).filter(function(v, i, a){ return a.indexOf(v) === i; });
    view.innerHTML = C.page({kicker:'Pricing', title:'Products', sub:'The product library: what goes in under each goal, with its Low and High, unit and source. A line can be priced from a rate or from a library product.',
      body:'<div class="c-toolbar">' + C.seg('pr-t', [['all','All tiers',list.length],['E','Essential'],['S','Standard'],['P','Premium']], 'all') +
        '<div class="c-tools">' + C.search('pr-q', 'Product or item', '') + '<label class="c-select"><span class="sr">Family</span><select id="pr-f"><option value="all">All families</option>' + fams.map(function(f){ return '<option value="' + f + '">' + (C.FAMILY[f] || f) + '</option>'; }).join('') + '</select></label></div></div><div id="pr-list"></div>'});
    function draw(){
      var v = st.q.toLowerCase(), rows = list.filter(function(p){ return (st.tier === 'all' || p.tier === st.tier) && (st.fam === 'all' || p.fam === st.fam) && (!v || (p.name + ' ' + p.item).toLowerCase().indexOf(v) > -1); });
      var max = Math.max.apply(null, list.map(function(p){ return p.hi || 0; })) * 1.05;
      doc.getElementById('pr-list').innerHTML = C.table({cls:'pr', empty:'No product matches.', cols:[{label:'Product'},{label:'For'},{label:'Tier'},{label:'Low and High', num:true},{label:''},{label:'Source'},{label:'State'}],
        rows:rows.map(function(p){ var dr = C.draftFor('products', p.id); return {attr:canEdit ? 'data-edit="' + p.id + '" tabindex="0" role="button"' : '', cells:['<span class="pr-p">' + (p.img ? '<img src="' + RI.img(p.img) + '" alt="" loading="lazy">' : '<span class="pr-noimg">' + RI.icon('tag','i-sm') + '</span>') + '<span><b>' + RI.esc(p.name) + '</b><small>' + p.id + '</small></span></span>', RI.esc(p.item) + '<small class="muted"> · ' + (C.FAMILY[p.fam] || p.fam) + '</small>', '<span class="tier tier-' + p.tier + '">' + TIER[p.tier] + '</span>', p.lo != null ? C.range(p.lo, p.hi) : '<span class="muted">Keep</span>', p.lo != null ? rline(p.lo, p.hi, max) : '', RI.esc(p.src) + '<small class="muted"> · ' + C.date(p.at) + '</small>', dr ? C.lbl('queued') : C.lbl('published', 'v' + p.v)]}; })}) +
        C.note('Sample products and prices, drawn from the sample house. Sam\'s product library replaces them.');
      RI.fillIcons(doc.getElementById('pr-list'));
    }
    view.querySelector('#pr-t').addEventListener('click', function(e){ var b = e.target.closest('[data-v]'); if(!b) return; st.tier = b.getAttribute('data-v'); view.querySelectorAll('#pr-t [data-v]').forEach(function(x){ x.setAttribute('aria-selected', x === b); }); draw(); });
    view.querySelector('#pr-q').addEventListener('input', function(){ st.q = this.value; draw(); });
    view.querySelector('#pr-f').addEventListener('change', function(){ st.fam = this.value; draw(); });
    view.addEventListener('click', function(e){ var r = e.target.closest('[data-edit]'); if(r) edit(r.getAttribute('data-edit')); });
    view.addEventListener('keydown', function(e){ var r = e.target.closest('[data-edit]'); if(r && e.key === 'Enter') edit(r.getAttribute('data-edit')); });
    function edit(id){
      var p = list.filter(function(x){ return x.id === id; })[0];
      var d = C.dialog('Edit product', '<div class="pe-top">' + (p.img ? '<img src="' + RI.img(p.img) + '" alt="">' : '') + '<div><p class="c-kicker">' + p.id + ' · ' + TIER[p.tier] + '</p><p><b>' + RI.esc(p.item) + '</b></p></div></div>' +
        '<form class="form-grid" id="pe-f" novalidate><div class="field"><label for="pe-n">Product</label><input class="input" id="pe-n" value="' + RI.esc(p.name) + '"></div>' +
        (p.lo != null ? '<div class="pe-2"><div class="field"><label for="pe-lo">Low</label><div class="in-suf"><input class="input" id="pe-lo" inputmode="numeric" value="' + p.lo + '"><span>$</span></div></div><div class="field"><label for="pe-hi">High</label><div class="in-suf"><input class="input" id="pe-hi" inputmode="numeric" value="' + p.hi + '"><span>$</span></div><span class="err"></span></div></div>' : '') +
        '<div class="field"><label for="pe-s">Source</label><input class="input" id="pe-s" value="' + RI.esc(p.src) + '"></div>' +
        C.note('Saving makes a draft. Old runs keep the product version they were made with.') +
        '<div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" class="btn btn-primary">Save as draft</button></div></form>');
      RI.fillIcons(d);
      d.querySelector('#pe-f').addEventListener('submit', function(e){
        e.preventDefault(); var after = {name:d.querySelector('#pe-n').value.trim(), src:d.querySelector('#pe-s').value.trim()};
        if(p.lo != null){ after.lo = +d.querySelector('#pe-lo').value; after.hi = +d.querySelector('#pe-hi').value; if(!(after.lo > 0 && after.hi >= after.lo)){ RI.form.setInvalid(d.querySelector('#pe-hi'), 'High must be at least Low.'); return; } }
        var ch = []; if(after.name !== p.name) ch.push('name'); if(after.src !== p.src) ch.push('source'); if(p.lo != null && (after.lo !== p.lo || after.hi !== p.hi)) ch.push(RI.money(p.lo) + ' to ' + RI.money(p.hi) + ' becomes ' + RI.money(after.lo) + ' to ' + RI.money(after.hi));
        if(!ch.length){ d.close(); return; }
        d.close(); C.askWhy('Product: ' + p.name, ch.join('; '), function(why){ C.addDraft({area:'products', ref:p.id, title:'Product: ' + p.name, summary:ch.join('; '), after:after, why:why}); RI.toast('Saved as a draft. It waits in the publish queue.', 'check'); C.render(); });
      });
    }
    draw();
  }, {nav:'products', perm:'rulebook.view'});

  /* ---------- Rates (APP_FLOW 7, BACKLOG M3-09, M3-22, M4-25, SCHEMA rates and rate_versions, PDF 59) ----------
     The rate library: a Low and a High installed rate per activity and unit, with region, effective date, source,
     status and versions. Never one number. Staff with pricing.edit save a draft; only Sam publishes. Nothing is
     overwritten: every version stays visible, and an older one can be restored as a new draft (SECURITY 18).
     Mobile first: one list that is a stack of cards on a phone and a compact table on a computer; a rate opens in
     a sheet (full screen on a phone, a side panel on a computer). */
  var RT_TRADES = ['Flooring', 'Painting', 'Carpentry', 'Cabinets', 'Plumbing', 'Electrical', 'Drywall'];
  var RT_META = {
    'LVP flooring':['R-FL-LVP-SF', 'Flooring'], 'Interior painting':['R-PT-WALL-SF', 'Painting'], 'Hardwood refinish':['R-FL-HWR-SF', 'Flooring'],
    'Baseboard':['R-CP-BASE-LF', 'Carpentry'], 'Cabinet refinish':['R-CB-REF-LF', 'Cabinets'], 'Interior door':['R-CP-DOOR-EA', 'Carpentry'],
    'Bath vanity':['R-PL-VAN-EA', 'Plumbing'], 'Light fixture':['R-EL-FIX-EA', 'Electrical']
  };
  /* More sample lines so the library reads at a real size. One has no rate yet: SCHEMA lets Low and High both be empty */
  var RT_EXTRA = [
    ['Carpet', 'Pad and carpet, stretched in', 'sq ft', 3.2, 5.6, 'R-FL-CPT-SF', 'Flooring'],
    ['Tile floor', 'Ceramic, thinset and grout', 'sq ft', 11, 18, 'R-FL-TILE-SF', 'Flooring'],
    ['Ceiling painting', 'Flat white over primer', 'sq ft', 1.4, 2.6, 'R-PT-CEIL-SF', 'Painting'],
    ['Exterior door', 'Pre-hung steel, installed', 'each', 1400, 2500, 'R-CP-EXD-EA', 'Carpentry'],
    ['Laminate countertop', 'Post-formed, installed', 'linear ft', 38, 64, 'R-CB-CTL-LF', 'Cabinets'],
    ['Kitchen faucet', 'Pull-down, installed', 'each', 380, 690, 'R-PL-FAU-EA', 'Plumbing'],
    ['Shower valve', 'Pressure balanced, trim included', 'each', null, null, 'R-PL-SHV-EA', 'Plumbing'],
    ['Outlets and switches', 'Device and plate, standard', 'each', 45, 85, 'R-EL-DEV-EA', 'Electrical'],
    ['Drywall patch', 'Patch, tape, finish and prime', 'each', 180, 340, 'R-DW-PATCH-EA', 'Drywall']
  ].concat(RI.v2 ? [   /* v2 (?v2=1): rates the sample assemblies use (assemblies.js) */
    ['Backsplash tile', 'Set and grout on the wall', 'sq ft', 14, 24, 'R-CT-BACK-SF', 'Cabinets'],
    ['Countertop install', 'Template, set and seal', 'sq ft', 18, 32, 'R-CT-TOP-SF', 'Cabinets'],
    ['Cabinet installation', 'Set, level and fix, with hardware', 'linear ft', 95, 160, 'R-CB-INST-LF', 'Cabinets'],
    ['Sheet vinyl', 'Take up and glue down new', 'sq ft', 3.4, 5.8, 'R-FL-VNL-SF', 'Flooring']
  ] : []).concat(RI.v3 ? demoRates() : []);
  /* v3 demo rates (user, Dec 9: "I want all rates so I can show the demo"): one rate for each action on each sample
     component that has none, so every cell of Assemblies × actions (asmlib.js) can be priced. SAMPLE numbers, labelled
     "Sample for the demo"; where the client's Michigan calibration has a figure it is used (cabinet refacing $250 to $450
     per LF, tub reglazing $400 to $750). Inspect is priced per visit. C.rateMeta says which component and action each is
     for, because Rates holds neither yet. Rows: [name, what it covers, low, high]; the unit is the component's */
  function demoRates(){
    var U = {SF:'sq ft', LF:'linear ft', EA:'each'}, AC = {clean:'CLN', refinish:'RFN', repair:'RPR', resurface:'RSF', replace:'RPL', add:'ADD', inspect:'INS'};
    var D = [
      ['floor', 'FL', 'SF', 'Flooring', {replace:['Hardwood floor installation', 'Nail down solid or engineered hardwood', 8, 15, 'wood'], clean:['Floor cleaning', 'Clean, scrub and polish', 0.35, 0.75], repair:['Floor repair', 'Patch and blend the damaged area', 6, 14], resurface:['Floor recoat or seal', 'Screen and recoat, or seal', 1.5, 3], add:['New floor', 'A new floor where there was none', 5, 12], inspect:['Floor check', 'One visit and a short note', 125, 250]}],
      ['walls', 'WL', 'SF', 'Painting', {clean:['Wall washing', 'Wash and degrease the walls', 0.3, 0.6], repair:['Wall patching', 'Patch, tape and sand damaged drywall', 1.5, 3.5], resurface:['Wall skim coat', 'Skim coat and sand smooth', 2, 4], replace:['Drywall replacement', 'Remove and hang new drywall, taped and finished', 3.5, 6.5], add:['New wall', 'Frame and drywall a new wall', 4, 7.5], inspect:['Wall check', 'One visit and a short note', 125, 250]}],
      ['ceil', 'CL', 'SF', 'Painting', {clean:['Ceiling cleaning', 'Wash the ceiling', 0.35, 0.7], repair:['Ceiling patching', 'Patch cracks and stains', 2, 4.5], resurface:['Ceiling skim or texture', 'Skim or retexture the ceiling', 2.5, 4.5], replace:['Ceiling drywall replacement', 'Remove and hang new ceiling drywall', 4, 7], add:['New ceiling', 'Frame and drywall a new ceiling', 4.5, 8], inspect:['Ceiling check', 'One visit and a short note', 125, 250]}],
      ['cab', 'CB', 'LF', 'Cabinets', {clean:['Cabinet cleaning', 'Degrease and clean fronts and boxes', 12, 25], repair:['Cabinet repair', 'Fix hinges, drawers and damaged panels', 35, 80], resurface:['Cabinet refacing', 'New doors, drawer fronts and veneer (client calibration)', 250, 450], add:['New cabinet run', 'Install a new run of cabinets', 180, 320], inspect:['Cabinet check', 'One visit and a short note', 125, 250]}],
      ['ctop', 'CT', 'SF', 'Cabinets', {clean:['Countertop cleaning', 'Deep clean and reseal', 2, 4], refinish:['Countertop refinishing', 'Sand and refinish the surface', 20, 35], repair:['Countertop repair', 'Fill chips, burns and cracks', 12, 30], resurface:['Countertop resurfacing', 'A new coating over the old top', 18, 30], add:['New countertop', 'A countertop where there was none', 45, 85], inspect:['Countertop check', 'One visit and a short note', 125, 250]}],
      ['bspl', 'BS', 'SF', 'Cabinets', {clean:['Backsplash cleaning', 'Clean and touch up the grout', 1.5, 3], refinish:['Backsplash painting', 'Paint or recoat the backsplash', 6, 12], repair:['Backsplash repair', 'Replace cracked tiles and regrout', 10, 22], resurface:['Backsplash recoat', 'Recoat the tile surface', 8, 15], add:['New backsplash', 'Tile where there was none', 16, 28], inspect:['Backsplash check', 'One visit and a short note', 125, 250]}],
      ['tr04', 'BB', 'LF', 'Carpentry', {clean:['Baseboard cleaning', 'Wipe down and touch up', 0.5, 1], refinish:['Baseboard painting', 'Caulk and repaint', 1.5, 3], repair:['Baseboard repair', 'Fix or replace short damaged pieces', 4, 8], resurface:['Baseboard refinishing', 'Strip and refinish', 2, 3.5], add:['New baseboard', 'Baseboard where there was none', 5, 8.5], inspect:['Baseboard check', 'One visit and a short note', 125, 250]}],
      ['tr01', 'DR', 'EA', 'Carpentry', {clean:['Door cleaning', 'Clean the door and hardware', 25, 45], refinish:['Door painting', 'Paint both sides and the edges', 120, 220], repair:['Door repair', 'Rehang, plane and fix the latch', 85, 180], resurface:['Door refinishing', 'Strip and refinish', 140, 240], add:['New door opening', 'Frame and hang a new door', 450, 850], inspect:['Door check', 'One visit and a short note', 125, 250]}],
      ['fauc', 'FC', 'EA', 'Plumbing', {clean:['Faucet cleaning', 'Descale and clean the aerator', 40, 75], refinish:['Faucet refinishing', 'Refinish the faucet body', 90, 160], repair:['Faucet repair', 'Cartridge, seals and leaks', 120, 240], resurface:['Faucet recoat', 'Recoat the finish', 90, 160], add:['New faucet location', 'Supply lines and a new faucet', 400, 750], inspect:['Faucet check', 'One visit and a short note', 125, 250]}],
      ['ba09', 'SV', 'EA', 'Plumbing', {replace:['Shower valve replacement', 'Open the wall, swap the valve and trim, close', 350, 650, 'valve'], clean:['Shower valve cleaning', 'Descale the head and trim', 40, 80], refinish:['Shower trim refinishing', 'Refinish the trim', 120, 220], repair:['Shower valve repair', 'Cartridge and seals', 150, 320], resurface:['Shower trim recoat', 'Recoat the trim finish', 120, 220], add:['New shower valve', 'Open the wall, new valve and trim', 900, 1600], inspect:['Shower valve check', 'One visit and a short note', 125, 250]}],
      ['dev', 'EL', 'EA', 'Electrical', {clean:['Outlet and switch cleaning', 'Clean devices and plates', 5, 10], refinish:['Cover plate refinishing', 'Paint or refinish the plates', 8, 15], repair:['Outlet or switch repair', 'Tighten, rewire and test', 40, 80], resurface:['Cover plate recoat', 'Recoat the plates', 8, 15], add:['New outlet or switch', 'New box, wire and device', 180, 320], inspect:['Electrical check', 'One visit by an electrician', 95, 180]}],
      ['ba06', 'TB', 'EA', 'Plumbing', {clean:['Bathtub cleaning', 'Deep clean and recaulk', 75, 150], refinish:['Bathtub refinishing', 'Reglaze the tub (client calibration)', 400, 750], repair:['Bathtub repair', 'Chip and crack repair', 200, 450], resurface:['Bathtub reglazing', 'Reglaze the tub (client calibration)', 400, 750], replace:['Bathtub replacement', 'Remove the old tub and set the new one; the tub is the product', 900, 1600], add:['New bathtub', 'A tub where there was none', 1800, 3200], inspect:['Bathtub check', 'One visit and a short note', 125, 250]}]
    ];
    var out = []; C.rateMeta = C.rateMeta || {};
    D.forEach(function(c){ Object.keys(c[4]).forEach(function(k){ var x = c[4][k], u = k === 'inspect' ? 'EA' : c[2], code = 'R-' + c[1] + '-' + AC[k] + '-' + u;
      C.rateMeta[code] = {comp:c[0], act:k, kind:x[4] || ''}; out.push([x[0], x[1], U[u], x[2], x[3], code, c[3], 'Sample for the demo']); }); });
    return out;
  }
  /* v3 (?v=3, user Dec 8; DEC-03): what a rate's price covers. 'labour': the work only; the product comes from Products
     and is added to the line. 'installed': the work and a standard product together; allow is that product's cost per
     unit inside the rate, or null when it is not known (then the product cannot change the price). Sample defaults are
     read, not stored: the rates Assemblies treated as all-in are installed with no product cost, Carpet holds a $2.00
     product (a sample number, not Sam's), every other rate is labour only. A rate saved with basis and allow keeps them */
  var RT_INST = {'R-FL-HWR-SF':null, 'R-CB-CTL-LF':null, 'R-CP-BASE-LF':null, 'R-PL-VAN-EA':null, 'R-CP-EXD-EA':null, 'R-DW-PATCH-EA':null, 'R-FL-CPT-SF':2};
  C.rateBasis = function(r){
    var has = Object.prototype.hasOwnProperty, inst = has.call(RT_INST, r.code), basis = r.basis || (inst ? 'installed' : 'labour');
    var allow = basis !== 'installed' ? null : has.call(r, 'allow') ? r.allow : inst ? RT_INST[r.code] : null;
    return {basis:basis, allow:allow == null || allow === '' ? null : +allow};
  };
  var RT_COV = {labour:'Labour only', installed:'Includes the product'};
  /* v3 (user, Dec 9: "can you add that"): each rate says what it is for, a component from Room templates and one of the
     actions that have a price, so Assemblies × actions (asmlib.js) reads them from the rate. Rates saved before hold
     neither: they are filled in once with what the library assumed until then (C.rateMeta for the demo rates, RT_ACT
     for the action, v2's rate-to-component map), and can be changed in the rate's edit. The lists come from asmlib.js */
  var RT_ACT = {'R-FL-HWR-SF':'refinish', 'R-PT-WALL-SF':'refinish', 'R-PT-CEIL-SF':'refinish', 'R-CB-REF-LF':'refinish', 'R-DW-PATCH-EA':'repair'};
  var RT_WT_TRADE = {FL:'Flooring', PT:'Painting', CB:'Cabinets', CT:'Cabinets', TR:'Carpentry', PL:'Plumbing', BA:'Plumbing', EL:'Electrical'};
  var RT_CU = {SF:'sq ft', LF:'linear ft', EA:'each', Sets:'set'};
  var rtActs = function(){ return (C.ACTIONS || []).filter(function(a){ return a.k !== 'retain'; }); };
  var rtAct = function(k){ return (C.ACTIONS || []).filter(function(a){ return a.k === k; })[0] || null; };
  var rtActName = function(k, sh){ var a = rtAct(k); return a ? (sh && a.s) || a.n : ''; };
  var rtComp = function(k){ return k && C.CATALOG && C.CATALOG[k] ? C.CATALOG[k] : null; };
  var rtCompName = function(k){ var c = rtComp(k); return c ? c[1].split(',')[0] : ''; };
  var rtForText = function(c, a){ return (rtCompName(c) || 'no item').toLowerCase() + ', ' + (rtActName(a, true) || 'no action').toLowerCase(); };
  function rtFor(r){ return '<span class="rlb-for">' + (rtCompName(r.comp) ? RI.esc(rtCompName(r.comp)) : 'No item') + ' &middot; ' + (rtActName(r.act, true) ? RI.esc(rtActName(r.act, true)) : 'No action') + '</span>'; }
  /* The component options (asmlib.js), with the rate's own component kept when Room templates no longer list it */
  function rtCompOpts(cur){ var h = C.compOptions ? C.compOptions(cur) : ''; if(cur && h.indexOf('value="' + cur + '"') < 0) h = '<option value="' + RI.esc(cur) + '" selected>' + RI.esc(rtCompName(cur) || cur) + '</option>' + h; return (cur ? '' : '<option value="" selected>Choose the item</option>') + h; }
  function rtActOpts(cur){ return (cur ? '' : '<option value="" selected>Choose the action</option>') + rtActs().map(function(a){ return '<option value="' + a.k + '"' + (a.k === cur ? ' selected' : '') + '>' + RI.esc(a.n) + '</option>'; }).join(''); }
  /* The rate list marks only the rates that include the product (user picked option B, Dec 8): most rates are labour
     only and stay clean; the filter and the rate's details say "Labour only" in words */
  function rtInc(r){ var b = C.rateBasis(r); return b.basis === 'labour' ? '' : '<span class="rlb-inc">' + RI.icon('tag', 'i-sm') + 'Includes the product' + (b.allow != null ? ' &middot; ' + rtMoney(b.allow) : '') + '</span>'; }
  /* The "i" beside What the price covers, in Add a rate: both meanings in one tooltip, so the choices stay one line each */
  function rtKindInfo(){
    var t = 'Labour only: the work. The product comes from the Product library and is added to the line.\nIncludes the product: an installed price, the work and a standard product together.';
    return '<span class="rl-cus rlb-i" tabindex="0" role="img" data-hint-title="What the price covers" data-hint="' + RI.esc(t) + '" aria-label="' + RI.esc(t.replace(/\n/g, ' ')) + '">' + RI.icon('info', 'i-sm') + '</span>';
  }
  /* The "i" next to Product in the rate: the long explanation sits in its tooltip ([data-hint], people.js) */
  function rtAllowInfo(unit){
    var t = (unit ? (unit === 'each' ? 'For each one. ' : 'Per ' + unit + '. ') : 'Per unit. ') + 'The cost of the standard product inside this rate. With it, the product picked for each goal adds or takes off the difference. Without it, the product cannot change the price.';
    return '<span class="rl-cus rlb-i" tabindex="0" role="img" data-hint-title="Product in the rate" data-hint="' + RI.esc(t) + '" aria-label="' + RI.esc('Product in the rate: ' + t) + '">' + RI.icon('info', 'i-sm') + '</span>';
  }
  var RT_NOTE = ['Back-test clean on 12 houses', 'Checked against two supplier quotes', 'Back-test clean; no double charges', 'Matches the lab house invoices', 'Back-test clean on the lab houses'];
  var RT_WHY = ['Supplier list for the quarter', 'Two installers raised their prices', 'The lab house back-test showed High too low', 'Matched to Sam\'s price book', 'Measured jobs ran larger than the guide'];
  /* Rates seeded before this screen lacked a code and a trade; add them, and the extra lines, once */
  /* Regions (Sam's meeting, Nov 2026): a rate belongs to one of a few big US regions (RI.regions, data.js), never a city.
     The four local areas used before all sat inside the Midwest: Southeast Michigan's lines become the Midwest's, and the
     other three scaled copies are set aside (kept, so drafts that point at a rate by its position stay right, shown nowhere). */
  var RT_HOME = 'Midwest';
  var RT_OLD = {'Sample region':RT_HOME, 'Southeast Michigan':RT_HOME, 'West Michigan':'', 'Northern Ohio':'', 'Greater Chicago':''};
  var rtRegionNames = function(){ return RI.regions().map(function(g){ return g.name; }); };
  var rtRegion = function(name){ return RI.regions().filter(function(g){ return g.name === name; })[0] || null; };
  var rtRound = function(v){ return v == null ? null : v >= 100 ? Math.round(v / 5) * 5 : Math.round(v * 20) / 20; };
  var rtISO = function(t){ var d = new Date(t); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  var rtParse = function(v){ return v ? new Date(v + 'T00:00:00').getTime() : null; };
  /* v3 sample (user, Dec 11: "add it into the prototype"): a Midwest rate for every item and action Assemblies can use,
     labour only (the product comes from the library). [code, name, description, unit, Low, High, trade, item, action].
     Added in ?v=3 only and marked v3: main never lists them (rtVis). Built by mockups/seed-data/build-seed.py */
  var RT_MORE = [
    ['R-KSK-CLN-EA', 'Kitchen sink cleaning', 'Clean and service what is there', 'each', 45, 85, 'Plumbing', 'sink', 'clean'],
    ['R-KSK-RPR-EA', 'Kitchen sink repair', 'Fix the damaged part and match it in', 'each', 75, 135, 'Plumbing', 'sink', 'repair'],
    ['R-KSK-RPL-EA', 'Kitchen sink replacement', 'Remove the old one, install the new', 'each', 250, 450, 'Plumbing', 'sink', 'replace'],
    ['R-KSK-ADD-EA', 'New kitchen sink', 'Install a new one where there was none', 'each', 310, 560, 'Plumbing', 'sink', 'add'],
    ['R-KSK-INS-EA', 'Kitchen sink check', 'One visit and a short note', 'each', 95, 175, 'Plumbing', 'sink', 'inspect'],
    ['R-APL-CLN-EA', 'Appliances cleaning', 'Clean and service what is there', 'each', 45, 85, 'Electrical', 'appl', 'clean'],
    ['R-APL-RPR-EA', 'Appliances repair', 'Fix the damaged part and match it in', 'each', 45, 105, 'Electrical', 'appl', 'repair'],
    ['R-APL-RPL-EA', 'Appliances replacement', 'Remove the old one, install the new', 'each', 150, 350, 'Electrical', 'appl', 'replace'],
    ['R-APL-ADD-EA', 'New appliances', 'Install a new one where there was none', 'each', 190, 440, 'Electrical', 'appl', 'add'],
    ['R-APL-INS-EA', 'Appliances check', 'One visit and a short note', 'each', 95, 175, 'Electrical', 'appl', 'inspect'],
    ['R-KLT-CLN-EA', 'Kitchen lighting cleaning', 'Clean and service what is there', 'each', 45, 85, 'Electrical', 'klight', 'clean'],
    ['R-KLT-RPR-EA', 'Kitchen lighting repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Electrical', 'klight', 'repair'],
    ['R-KLT-RPL-EA', 'Kitchen lighting replacement', 'Remove the old one, install the new', 'each', 120, 220, 'Electrical', 'klight', 'replace'],
    ['R-KLT-ADD-EA', 'New kitchen lighting', 'Install a new one where there was none', 'each', 150, 275, 'Electrical', 'klight', 'add'],
    ['R-KLT-INS-EA', 'Kitchen lighting check', 'One visit and a short note', 'each', 95, 175, 'Electrical', 'klight', 'inspect'],
    ['R-VAN-CLN-EA', 'Vanity cabinetry cleaning', 'Clean and service what is there', 'each', 45, 85, 'Plumbing', 'ba01', 'clean'],
    ['R-VAN-RFN-EA', 'Vanity cabinetry refinishing', 'A new finish on what is there', 'each', 160, 290, 'Plumbing', 'ba01', 'refinish'],
    ['R-VAN-RPR-EA', 'Vanity cabinetry repair', 'Fix the damaged part and match it in', 'each', 105, 195, 'Plumbing', 'ba01', 'repair'],
    ['R-VAN-ADD-EA', 'New vanity cabinetry', 'Install a new one where there was none', 'each', 440, 810, 'Plumbing', 'ba01', 'add'],
    ['R-VAN-INS-EA', 'Vanity cabinetry check', 'One visit and a short note', 'each', 95, 175, 'Plumbing', 'ba01', 'inspect'],
    ['R-VCT-CLN-EA', 'Vanity countertop cleaning', 'Clean and service what is there', 'each', 45, 85, 'Plumbing', 'ba02', 'clean'],
    ['R-VCT-RPR-EA', 'Vanity countertop repair', 'Fix the damaged part and match it in', 'each', 75, 135, 'Plumbing', 'ba02', 'repair'],
    ['R-VCT-RSF-EA', 'Vanity countertop resurfacing', 'A new coating on the surface', 'each', 150, 270, 'Plumbing', 'ba02', 'resurface'],
    ['R-VCT-RPL-EA', 'Vanity countertop replacement', 'Remove the old one, install the new', 'each', 250, 450, 'Plumbing', 'ba02', 'replace'],
    ['R-VCT-INS-EA', 'Vanity countertop check', 'One visit and a short note', 'each', 95, 175, 'Plumbing', 'ba02', 'inspect'],
    ['R-BSK-CLN-EA', 'Bath sink cleaning', 'Clean and service what is there', 'each', 45, 85, 'Plumbing', 'ba03', 'clean'],
    ['R-BSK-RPR-EA', 'Bath sink repair', 'Fix the damaged part and match it in', 'each', 60, 115, 'Plumbing', 'ba03', 'repair'],
    ['R-BSK-RSF-EA', 'Bath sink resurfacing', 'A new coating on the surface', 'each', 120, 230, 'Plumbing', 'ba03', 'resurface'],
    ['R-BSK-RPL-EA', 'Bath sink replacement', 'Remove the old one, install the new', 'each', 200, 380, 'Plumbing', 'ba03', 'replace'],
    ['R-BSK-INS-EA', 'Bath sink check', 'One visit and a short note', 'each', 95, 175, 'Plumbing', 'ba03', 'inspect'],
    ['R-BFC-CLN-EA', 'Bath faucet cleaning', 'Clean and service what is there', 'each', 45, 85, 'Plumbing', 'ba04', 'clean'],
    ['R-BFC-RPR-EA', 'Bath faucet repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Plumbing', 'ba04', 'repair'],
    ['R-BFC-RPL-EA', 'Bath faucet replacement', 'Remove the old one, install the new', 'each', 150, 280, 'Plumbing', 'ba04', 'replace'],
    ['R-BFC-INS-EA', 'Bath faucet check', 'One visit and a short note', 'each', 95, 175, 'Plumbing', 'ba04', 'inspect'],
    ['R-TOI-CLN-EA', 'Toilet cleaning', 'Clean and service what is there', 'each', 45, 85, 'Plumbing', 'ba05', 'clean'],
    ['R-TOI-RPR-EA', 'Toilet repair', 'Fix the damaged part and match it in', 'each', 75, 125, 'Plumbing', 'ba05', 'repair'],
    ['R-TOI-RPL-EA', 'Toilet replacement', 'Remove the old one, install the new', 'each', 250, 420, 'Plumbing', 'ba05', 'replace'],
    ['R-TOI-ADD-EA', 'New toilet', 'Install a new one where there was none', 'each', 310, 525, 'Plumbing', 'ba05', 'add'],
    ['R-TOI-INS-EA', 'Toilet check', 'One visit and a short note', 'each', 95, 175, 'Plumbing', 'ba05', 'inspect'],
    ['R-SHB-CLN-EA', 'Shower base cleaning', 'Clean and service what is there', 'each', 72, 130, 'Plumbing', 'ba07', 'clean'],
    ['R-SHB-RPR-EA', 'Shower base repair', 'Fix the damaged part and match it in', 'each', 180, 330, 'Plumbing', 'ba07', 'repair'],
    ['R-SHB-RSF-EA', 'Shower base resurfacing', 'A new coating on the surface', 'each', 360, 660, 'Plumbing', 'ba07', 'resurface'],
    ['R-SHB-RPL-EA', 'Shower base replacement', 'Remove the old one, install the new', 'each', 600, 1100, 'Plumbing', 'ba07', 'replace'],
    ['R-SHB-INS-EA', 'Shower base check', 'One visit and a short note', 'each', 95, 175, 'Plumbing', 'ba07', 'inspect'],
    ['R-SUR-CLN-SF', 'Tub or shower surround cleaning', 'Clean and service what is there', 'sq ft', 2.15, 3.85, 'Plumbing', 'ba08', 'clean'],
    ['R-SUR-RPR-SF', 'Tub or shower surround repair', 'Fix the damaged part and match it in', 'sq ft', 5.4, 9.6, 'Plumbing', 'ba08', 'repair'],
    ['R-SUR-RSF-SF', 'Tub or shower surround resurfacing', 'A new coating on the surface', 'sq ft', 11, 19, 'Plumbing', 'ba08', 'resurface'],
    ['R-SUR-RPL-SF', 'Tub or shower surround replacement', 'Remove the old one, install the new', 'sq ft', 18, 32, 'Plumbing', 'ba08', 'replace'],
    ['R-SUR-INS-EA', 'Tub or shower surround check', 'One visit and a short note', 'each', 95, 175, 'Plumbing', 'ba08', 'inspect'],
    ['R-SHE-CLN-EA', 'Shower enclosure cleaning', 'Clean and service what is there', 'each', 54, 110, 'Plumbing', 'ba10', 'clean'],
    ['R-SHE-RPR-EA', 'Shower enclosure repair', 'Fix the damaged part and match it in', 'each', 135, 270, 'Plumbing', 'ba10', 'repair'],
    ['R-SHE-RPL-EA', 'Shower enclosure replacement', 'Remove the old one, install the new', 'each', 450, 900, 'Plumbing', 'ba10', 'replace'],
    ['R-SHE-ADD-EA', 'New shower enclosure', 'Install a new one where there was none', 'each', 560, 1125, 'Plumbing', 'ba10', 'add'],
    ['R-SHE-INS-EA', 'Shower enclosure check', 'One visit and a short note', 'each', 95, 175, 'Plumbing', 'ba10', 'inspect'],
    ['R-BFL-CLN-SF', 'Bathroom floor cleaning', 'Clean and service what is there', 'sq ft', 0.95, 1.7, 'Flooring', 'ba11', 'clean'],
    ['R-BFL-RPR-SF', 'Bathroom floor repair', 'Fix the damaged part and match it in', 'sq ft', 2.4, 4.2, 'Flooring', 'ba11', 'repair'],
    ['R-BFL-RPL-SF', 'Bathroom floor replacement', 'Remove the old one, install the new', 'sq ft', 8.0, 14, 'Flooring', 'ba11', 'replace'],
    ['R-BFL-INS-EA', 'Bathroom floor check', 'One visit and a short note', 'each', 95, 175, 'Flooring', 'ba11', 'inspect'],
    ['R-MIR-CLN-EA', 'Mirror cleaning', 'Clean and service what is there', 'each', 45, 85, 'Carpentry', 'ba12', 'clean'],
    ['R-MIR-RPL-EA', 'Mirror replacement', 'Remove the old one, install the new', 'each', 80, 160, 'Carpentry', 'ba12', 'replace'],
    ['R-MIR-ADD-EA', 'New mirror', 'Install a new one where there was none', 'each', 100, 200, 'Carpentry', 'ba12', 'add'],
    ['R-MED-RFN-EA', 'Medicine cabinet refinishing', 'A new finish on what is there', 'each', 54, 110, 'Carpentry', 'ba13', 'refinish'],
    ['R-MED-RPR-EA', 'Medicine cabinet repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Carpentry', 'ba13', 'repair'],
    ['R-MED-RPL-EA', 'Medicine cabinet replacement', 'Remove the old one, install the new', 'each', 120, 250, 'Carpentry', 'ba13', 'replace'],
    ['R-MED-ADD-EA', 'New medicine cabinet', 'Install a new one where there was none', 'each', 150, 310, 'Carpentry', 'ba13', 'add'],
    ['R-ACC-RPL-EA', 'Accessories replacement', 'Remove the old one, install the new', 'each', 40, 90, 'Carpentry', 'ba14', 'replace'],
    ['R-ACC-ADD-EA', 'New accessories', 'Install a new one where there was none', 'each', 50, 110, 'Carpentry', 'ba14', 'add'],
    ['R-BFN-CLN-EA', 'Exhaust fan cleaning', 'Clean and service what is there', 'each', 45, 85, 'Electrical', 'ba15', 'clean'],
    ['R-BFN-RPR-EA', 'Exhaust fan repair', 'Fix the damaged part and match it in', 'each', 60, 115, 'Electrical', 'ba15', 'repair'],
    ['R-BFN-RPL-EA', 'Exhaust fan replacement', 'Remove the old one, install the new', 'each', 200, 380, 'Electrical', 'ba15', 'replace'],
    ['R-BFN-ADD-EA', 'New exhaust fan', 'Install a new one where there was none', 'each', 250, 475, 'Electrical', 'ba15', 'add'],
    ['R-BFN-INS-EA', 'Exhaust fan check', 'One visit and a short note', 'each', 95, 175, 'Electrical', 'ba15', 'inspect'],
    ['R-VLT-RPR-EA', 'Vanity lighting repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Electrical', 'ba16', 'repair'],
    ['R-VLT-RPL-EA', 'Vanity lighting replacement', 'Remove the old one, install the new', 'each', 120, 240, 'Electrical', 'ba16', 'replace'],
    ['R-VLT-ADD-EA', 'New vanity lighting', 'Install a new one where there was none', 'each', 150, 300, 'Electrical', 'ba16', 'add'],
    ['R-BWF-CLN-SF', 'Wall finishes cleaning', 'Clean and service what is there', 'sq ft', 0.7, 1.45, 'Painting', 'ba17', 'clean'],
    ['R-BWF-RPR-SF', 'Wall finishes repair', 'Fix the damaged part and match it in', 'sq ft', 1.8, 3.6, 'Painting', 'ba17', 'repair'],
    ['R-BWF-RFN-SF', 'Wall finishes refinishing', 'A new finish on what is there', 'sq ft', 2.7, 5.4, 'Painting', 'ba17', 'refinish'],
    ['R-BWF-RPL-SF', 'Wall finishes replacement', 'Remove the old one, install the new', 'sq ft', 6.0, 12, 'Painting', 'ba17', 'replace'],
    ['R-TRN-RPR-EA', 'Transitions repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Flooring', 'fl11', 'repair'],
    ['R-TRN-RPL-EA', 'Transitions replacement', 'Remove the old one, install the new', 'each', 45, 85, 'Flooring', 'fl11', 'replace'],
    ['R-TRN-ADD-EA', 'New transitions', 'Install a new one where there was none', 'each', 45, 88, 'Flooring', 'fl11', 'add'],
    ['R-STR-CLN-EA', 'Stairs cleaning', 'Clean and service what is there', 'each', 45, 85, 'Flooring', 'fl12', 'clean'],
    ['R-STR-RFN-EA', 'Stairs refinishing', 'A new finish on what is there', 'each', 45, 85, 'Flooring', 'fl12', 'refinish'],
    ['R-STR-RPR-EA', 'Stairs repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Flooring', 'fl12', 'repair'],
    ['R-STR-RPL-EA', 'Stairs replacement', 'Remove the old one, install the new', 'each', 60, 120, 'Flooring', 'fl12', 'replace'],
    ['R-CLO-CLN-SF', 'Closets cleaning', 'Clean and service what is there', 'sq ft', 0.35, 0.7, 'Painting', 'closet', 'clean'],
    ['R-CLO-RFN-SF', 'Closets refinishing', 'A new finish on what is there', 'sq ft', 1.35, 2.7, 'Painting', 'closet', 'refinish'],
    ['R-CLO-RPR-SF', 'Closets repair', 'Fix the damaged part and match it in', 'sq ft', 0.9, 1.8, 'Painting', 'closet', 'repair'],
    ['R-CLD-RFN-EA', 'Closet doors refinishing', 'A new finish on what is there', 'each', 63, 115, 'Carpentry', 'tr02', 'refinish'],
    ['R-CLD-RPR-EA', 'Closet doors repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Carpentry', 'tr02', 'repair'],
    ['R-CLD-RPL-EA', 'Closet doors replacement', 'Remove the old one, install the new', 'each', 140, 260, 'Carpentry', 'tr02', 'replace'],
    ['R-CLD-ADD-EA', 'New closet doors', 'Install a new one where there was none', 'each', 175, 325, 'Carpentry', 'tr02', 'add'],
    ['R-DCS-RFN-LF', 'Door casing refinishing', 'A new finish on what is there', 'linear ft', 1.35, 2.5, 'Carpentry', 'tr03', 'refinish'],
    ['R-DCS-RPR-LF', 'Door casing repair', 'Fix the damaged part and match it in', 'linear ft', 0.9, 1.65, 'Carpentry', 'tr03', 'repair'],
    ['R-DCS-RPL-LF', 'Door casing replacement', 'Remove the old one, install the new', 'linear ft', 3.0, 5.5, 'Carpentry', 'tr03', 'replace'],
    ['R-DCS-ADD-LF', 'New door casing', 'Install a new one where there was none', 'linear ft', 3.75, 6.9, 'Carpentry', 'tr03', 'add'],
    ['R-JMB-RFN-EA', 'Door jambs refinishing', 'A new finish on what is there', 'each', 45, 85, 'Carpentry', 'tr06', 'refinish'],
    ['R-JMB-RPR-EA', 'Door jambs repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Carpentry', 'tr06', 'repair'],
    ['R-JMB-RPL-EA', 'Door jambs replacement', 'Remove the old one, install the new', 'each', 90, 180, 'Carpentry', 'tr06', 'replace'],
    ['R-WCS-RFN-LF', 'Window casing refinishing', 'A new finish on what is there', 'linear ft', 1.6, 2.7, 'Carpentry', 'tr07', 'refinish'],
    ['R-WCS-RPR-LF', 'Window casing repair', 'Fix the damaged part and match it in', 'linear ft', 1.05, 1.8, 'Carpentry', 'tr07', 'repair'],
    ['R-WCS-RPL-LF', 'Window casing replacement', 'Remove the old one, install the new', 'linear ft', 3.5, 6.0, 'Carpentry', 'tr07', 'replace'],
    ['R-CRN-RFN-LF', 'Crown moulding refinishing', 'A new finish on what is there', 'linear ft', 2.95, 4.95, 'Carpentry', 'tr08', 'refinish'],
    ['R-CRN-RPR-LF', 'Crown moulding repair', 'Fix the damaged part and match it in', 'linear ft', 1.95, 3.3, 'Carpentry', 'tr08', 'repair'],
    ['R-CRN-RPL-LF', 'Crown moulding replacement', 'Remove the old one, install the new', 'linear ft', 6.5, 11, 'Carpentry', 'tr08', 'replace'],
    ['R-CRN-ADD-LF', 'New crown moulding', 'Install a new one where there was none', 'linear ft', 8.1, 14, 'Carpentry', 'tr08', 'add'],
    ['R-SHO-RFN-LF', 'Shoe moulding refinishing', 'A new finish on what is there', 'linear ft', 0.8, 1.45, 'Carpentry', 'tr09', 'refinish'],
    ['R-SHO-RPL-LF', 'Shoe moulding replacement', 'Remove the old one, install the new', 'linear ft', 1.8, 3.2, 'Carpentry', 'tr09', 'replace'],
    ['R-SHO-ADD-LF', 'New shoe moulding', 'Install a new one where there was none', 'linear ft', 2.25, 4.0, 'Carpentry', 'tr09', 'add'],
    ['R-DTR-RFN-LF', 'Other decorative trim refinishing', 'A new finish on what is there', 'linear ft', 1.8, 3.6, 'Carpentry', 'tr10', 'refinish'],
    ['R-DTR-RPR-LF', 'Other decorative trim repair', 'Fix the damaged part and match it in', 'linear ft', 1.2, 2.4, 'Carpentry', 'tr10', 'repair'],
    ['R-DTR-RPL-LF', 'Other decorative trim replacement', 'Remove the old one, install the new', 'linear ft', 4.0, 8.0, 'Carpentry', 'tr10', 'replace'],
    ['R-LFX-CLN-EA', 'Light fixtures cleaning', 'Clean and service what is there', 'each', 45, 85, 'Electrical', 'light', 'clean'],
    ['R-LFX-RPR-EA', 'Light fixtures repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Electrical', 'light', 'repair'],
    ['R-LFX-ADD-EA', 'New light fixtures', 'Install a new one where there was none', 'each', 150, 275, 'Electrical', 'light', 'add'],
    ['R-LFX-INS-EA', 'Light fixtures check', 'One visit and a short note', 'each', 95, 175, 'Electrical', 'light', 'inspect'],
    ['R-DEC-CLN-EA', 'Decorative fixture cleaning', 'Clean and service what is there', 'each', 45, 85, 'Electrical', 'deco', 'clean'],
    ['R-DEC-RPR-EA', 'Decorative fixture repair', 'Fix the damaged part and match it in', 'each', 45, 90, 'Electrical', 'deco', 'repair'],
    ['R-DEC-RPL-EA', 'Decorative fixture replacement', 'Remove the old one, install the new', 'each', 150, 300, 'Electrical', 'deco', 'replace'],
    ['R-DEC-ADD-EA', 'New decorative fixture', 'Install a new one where there was none', 'each', 190, 375, 'Electrical', 'deco', 'add'],
    ['R-REC-RPR-EA', 'Recessed lights repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Electrical', 'recess', 'repair'],
    ['R-REC-RPL-EA', 'Recessed lights replacement', 'Remove the old one, install the new', 'each', 150, 275, 'Electrical', 'recess', 'replace'],
    ['R-REC-ADD-EA', 'New recessed lights', 'Install a new one where there was none', 'each', 190, 345, 'Electrical', 'recess', 'add'],
    ['R-REC-INS-EA', 'Recessed lights check', 'One visit and a short note', 'each', 95, 175, 'Electrical', 'recess', 'inspect'],
    ['R-FAN-CLN-EA', 'Ceiling fans cleaning', 'Clean and service what is there', 'each', 45, 85, 'Electrical', 'cfan', 'clean'],
    ['R-FAN-RPR-EA', 'Ceiling fans repair', 'Fix the damaged part and match it in', 'each', 54, 96, 'Electrical', 'cfan', 'repair'],
    ['R-FAN-RPL-EA', 'Ceiling fans replacement', 'Remove the old one, install the new', 'each', 180, 320, 'Electrical', 'cfan', 'replace'],
    ['R-FAN-ADD-EA', 'New ceiling fans', 'Install a new one where there was none', 'each', 225, 400, 'Electrical', 'cfan', 'add'],
    ['R-PLT-CLN-EA', 'Cover plates cleaning', 'Clean and service what is there', 'each', 0.95, 1.8, 'Electrical', 'plates', 'clean'],
    ['R-PLT-RPL-EA', 'Cover plates replacement', 'Remove the old one, install the new', 'each', 8.0, 15, 'Electrical', 'plates', 'replace'],
    ['R-PLT-ADD-EA', 'New cover plates', 'Install a new one where there was none', 'each', 10, 19, 'Electrical', 'plates', 'add'],
    ['R-UTL-CLN-EA', 'Utility area cleaning', 'Clean and service what is there', 'each', 150, 300, 'Carpentry', 'util', 'clean'],
    ['R-SID-CLN-SF', 'Siding cleaning', 'Clean and service what is there', 'sq ft', 0.7, 1.3, 'Carpentry', 'siding', 'clean'],
    ['R-SID-RFN-SF', 'Siding refinishing', 'A new finish on what is there', 'sq ft', 2.7, 4.95, 'Carpentry', 'siding', 'refinish'],
    ['R-SID-RPR-SF', 'Siding repair', 'Fix the damaged part and match it in', 'sq ft', 1.8, 3.3, 'Carpentry', 'siding', 'repair'],
    ['R-SID-RPL-SF', 'Siding replacement', 'Remove the old one, install the new', 'sq ft', 6.0, 11, 'Carpentry', 'siding', 'replace'],
    ['R-SID-INS-EA', 'Siding check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'siding', 'inspect'],
    ['R-BRK-CLN-SF', 'Brick cleaning', 'Clean and service what is there', 'sq ft', 2.15, 3.85, 'Carpentry', 'brick', 'clean'],
    ['R-BRK-RPR-SF', 'Brick repair', 'Fix the damaged part and match it in', 'sq ft', 5.4, 9.6, 'Carpentry', 'brick', 'repair'],
    ['R-BRK-RSF-SF', 'Brick resurfacing', 'A new coating on the surface', 'sq ft', 11, 19, 'Carpentry', 'brick', 'resurface'],
    ['R-BRK-INS-EA', 'Brick check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'brick', 'inspect'],
    ['R-XTR-RFN-LF', 'Trim refinishing', 'A new finish on what is there', 'linear ft', 3.15, 5.85, 'Carpentry', 'xtrim', 'refinish'],
    ['R-XTR-RPR-LF', 'Trim repair', 'Fix the damaged part and match it in', 'linear ft', 2.1, 3.9, 'Carpentry', 'xtrim', 'repair'],
    ['R-XTR-RPL-LF', 'Trim replacement', 'Remove the old one, install the new', 'linear ft', 7.0, 13, 'Carpentry', 'xtrim', 'replace'],
    ['R-WIN-CLN-EA', 'Windows cleaning', 'Clean and service what is there', 'each', 45, 85, 'Carpentry', 'win', 'clean'],
    ['R-WIN-RFN-EA', 'Windows refinishing', 'A new finish on what is there', 'each', 160, 290, 'Carpentry', 'win', 'refinish'],
    ['R-WIN-RPR-EA', 'Windows repair', 'Fix the damaged part and match it in', 'each', 105, 195, 'Carpentry', 'win', 'repair'],
    ['R-WIN-RPL-EA', 'Windows replacement', 'Remove the old one, install the new', 'each', 350, 650, 'Carpentry', 'win', 'replace'],
    ['R-WIN-INS-EA', 'Windows check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'win', 'inspect'],
    ['R-GUT-CLN-LF', 'Gutters cleaning', 'Clean and service what is there', 'linear ft', 0.85, 1.45, 'Carpentry', 'gut', 'clean'],
    ['R-GUT-RPR-LF', 'Gutters repair', 'Fix the damaged part and match it in', 'linear ft', 2.1, 3.6, 'Carpentry', 'gut', 'repair'],
    ['R-GUT-RPL-LF', 'Gutters replacement', 'Remove the old one, install the new', 'linear ft', 7.0, 12, 'Carpentry', 'gut', 'replace'],
    ['R-ENT-RFN-EA', 'Front entry door refinishing', 'A new finish on what is there', 'each', 200, 380, 'Carpentry', 'entry', 'refinish'],
    ['R-ENT-RPR-EA', 'Front entry door repair', 'Fix the damaged part and match it in', 'each', 135, 255, 'Carpentry', 'entry', 'repair'],
    ['R-ENT-INS-EA', 'Front entry door check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'entry', 'inspect'],
    ['R-GDR-RFN-EA', 'Garage door refinishing', 'A new finish on what is there', 'each', 405, 720, 'Carpentry', 'gdoor', 'refinish'],
    ['R-GDR-RPR-EA', 'Garage door repair', 'Fix the damaged part and match it in', 'each', 270, 480, 'Carpentry', 'gdoor', 'repair'],
    ['R-GDR-RPL-EA', 'Garage door replacement', 'Remove the old one, install the new', 'each', 900, 1600, 'Carpentry', 'gdoor', 'replace'],
    ['R-GDR-INS-EA', 'Garage door check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'gdoor', 'inspect'],
    ['R-DRV-CLN-SF', 'Driveway cleaning', 'Clean and service what is there', 'sq ft', 0.95, 1.7, 'Carpentry', 'drive', 'clean'],
    ['R-DRV-RPR-SF', 'Driveway repair', 'Fix the damaged part and match it in', 'sq ft', 2.4, 4.2, 'Carpentry', 'drive', 'repair'],
    ['R-DRV-RSF-SF', 'Driveway resurfacing', 'A new coating on the surface', 'sq ft', 4.8, 8.4, 'Carpentry', 'drive', 'resurface'],
    ['R-DRV-RPL-SF', 'Driveway replacement', 'Remove the old one, install the new', 'sq ft', 8.0, 14, 'Carpentry', 'drive', 'replace'],
    ['R-PRC-CLN-SF', 'Porch cleaning', 'Clean and service what is there', 'sq ft', 2.4, 4.55, 'Carpentry', 'porch', 'clean'],
    ['R-PRC-RFN-SF', 'Porch refinishing', 'A new finish on what is there', 'sq ft', 9.0, 17, 'Carpentry', 'porch', 'refinish'],
    ['R-PRC-RPR-SF', 'Porch repair', 'Fix the damaged part and match it in', 'sq ft', 6.0, 11, 'Carpentry', 'porch', 'repair'],
    ['R-PRC-RPL-SF', 'Porch replacement', 'Remove the old one, install the new', 'sq ft', 20, 38, 'Carpentry', 'porch', 'replace'],
    ['R-PRC-INS-EA', 'Porch check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'porch', 'inspect'],
    ['R-FEN-RFN-LF', 'Fence refinishing', 'A new finish on what is there', 'linear ft', 11, 20, 'Carpentry', 'fence', 'refinish'],
    ['R-FEN-RPR-LF', 'Fence repair', 'Fix the damaged part and match it in', 'linear ft', 7.5, 14, 'Carpentry', 'fence', 'repair'],
    ['R-FEN-RPL-LF', 'Fence replacement', 'Remove the old one, install the new', 'linear ft', 25, 45, 'Carpentry', 'fence', 'replace'],
    ['R-LND-CLN-SF', 'Landscaping cleaning', 'Clean and service what is there', 'sq ft', 0.5, 1.1, 'Carpentry', 'land', 'clean'],
    ['R-LND-RPL-SF', 'Landscaping replacement', 'Remove the old one, install the new', 'sq ft', 4.0, 9.0, 'Carpentry', 'land', 'replace'],
    /* Every other item x action (Dec 12, mockups/seed-data/build-every-rate.py) */
    ['R-KSK-RFN-EA', 'Kitchen sink refinishing', 'A new finish on what is there', 'each', 110, 200, 'Plumbing', 'sink', 'refinish'],
    ['R-KSK-RSF-EA', 'Kitchen sink resurfacing', 'A new coating on the surface', 'each', 150, 270, 'Plumbing', 'sink', 'resurface'],
    ['R-APL-RFN-EA', 'Appliances refinishing', 'A new finish on what is there', 'each', 68, 160, 'Electrical', 'appl', 'refinish'],
    ['R-APL-RSF-EA', 'Appliances resurfacing', 'A new coating on the surface', 'each', 90, 210, 'Electrical', 'appl', 'resurface'],
    ['R-KLT-RFN-EA', 'Kitchen lighting refinishing', 'A new finish on what is there', 'each', 54, 99, 'Electrical', 'klight', 'refinish'],
    ['R-KLT-RSF-EA', 'Kitchen lighting resurfacing', 'A new coating on the surface', 'each', 72, 130, 'Electrical', 'klight', 'resurface'],
    ['R-VAN-RSF-EA', 'Vanity cabinetry resurfacing', 'A new coating on the surface', 'each', 210, 390, 'Plumbing', 'ba01', 'resurface'],
    ['R-VCT-RFN-EA', 'Vanity countertop refinishing', 'A new finish on what is there', 'each', 110, 200, 'Plumbing', 'ba02', 'refinish'],
    ['R-VCT-ADD-EA', 'New vanity countertop', 'Install a new one where there was none', 'each', 310, 560, 'Plumbing', 'ba02', 'add'],
    ['R-BSK-RFN-EA', 'Bath sink refinishing', 'A new finish on what is there', 'each', 90, 170, 'Plumbing', 'ba03', 'refinish'],
    ['R-BSK-ADD-EA', 'New bath sink', 'Install a new one where there was none', 'each', 250, 475, 'Plumbing', 'ba03', 'add'],
    ['R-BFC-RFN-EA', 'Bath faucet refinishing', 'A new finish on what is there', 'each', 68, 125, 'Plumbing', 'ba04', 'refinish'],
    ['R-BFC-RSF-EA', 'Bath faucet resurfacing', 'A new coating on the surface', 'each', 90, 170, 'Plumbing', 'ba04', 'resurface'],
    ['R-BFC-ADD-EA', 'New bath faucet', 'Install a new one where there was none', 'each', 190, 350, 'Plumbing', 'ba04', 'add'],
    ['R-TOI-RFN-EA', 'Toilet refinishing', 'A new finish on what is there', 'each', 110, 190, 'Plumbing', 'ba05', 'refinish'],
    ['R-TOI-RSF-EA', 'Toilet resurfacing', 'A new coating on the surface', 'each', 150, 250, 'Plumbing', 'ba05', 'resurface'],
    ['R-SHB-RFN-EA', 'Shower base refinishing', 'A new finish on what is there', 'each', 270, 495, 'Plumbing', 'ba07', 'refinish'],
    ['R-SHB-ADD-EA', 'New shower base', 'Install a new one where there was none', 'each', 750, 1375, 'Plumbing', 'ba07', 'add'],
    ['R-SUR-RFN-SF', 'Tub or shower surround refinishing', 'A new finish on what is there', 'sq ft', 8.1, 14, 'Plumbing', 'ba08', 'refinish'],
    ['R-SUR-ADD-SF', 'New tub or shower surround', 'Install a new one where there was none', 'sq ft', 22, 40, 'Plumbing', 'ba08', 'add'],
    ['R-SHE-RFN-EA', 'Shower enclosure refinishing', 'A new finish on what is there', 'each', 200, 405, 'Plumbing', 'ba10', 'refinish'],
    ['R-SHE-RSF-EA', 'Shower enclosure resurfacing', 'A new coating on the surface', 'each', 270, 540, 'Plumbing', 'ba10', 'resurface'],
    ['R-BFL-RFN-SF', 'Bathroom floor refinishing', 'A new finish on what is there', 'sq ft', 3.6, 6.3, 'Flooring', 'ba11', 'refinish'],
    ['R-BFL-RSF-SF', 'Bathroom floor resurfacing', 'A new coating on the surface', 'sq ft', 4.8, 8.4, 'Flooring', 'ba11', 'resurface'],
    ['R-BFL-ADD-SF', 'New bathroom floor', 'Install a new one where there was none', 'sq ft', 10, 18, 'Flooring', 'ba11', 'add'],
    ['R-MIR-RFN-EA', 'Mirror refinishing', 'A new finish on what is there', 'each', 45, 85, 'Carpentry', 'ba12', 'refinish'],
    ['R-MIR-RPR-EA', 'Mirror repair', 'Fix the damaged part and match it in', 'each', 45, 85, 'Carpentry', 'ba12', 'repair'],
    ['R-MIR-RSF-EA', 'Mirror resurfacing', 'A new coating on the surface', 'each', 48, 96, 'Carpentry', 'ba12', 'resurface'],
    ['R-MIR-INS-EA', 'Mirror check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'ba12', 'inspect'],
    ['R-MED-CLN-EA', 'Medicine cabinet cleaning', 'Clean and service what is there', 'each', 45, 85, 'Carpentry', 'ba13', 'clean'],
    ['R-MED-RSF-EA', 'Medicine cabinet resurfacing', 'A new coating on the surface', 'each', 72, 150, 'Carpentry', 'ba13', 'resurface'],
    ['R-MED-INS-EA', 'Medicine cabinet check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'ba13', 'inspect'],
    ['R-ACC-CLN-EA', 'Accessories cleaning', 'Clean and service what is there', 'each', 4.8, 11, 'Carpentry', 'ba14', 'clean'],
    ['R-ACC-RFN-EA', 'Accessories refinishing', 'A new finish on what is there', 'each', 18, 40, 'Carpentry', 'ba14', 'refinish'],
    ['R-ACC-RPR-EA', 'Accessories repair', 'Fix the damaged part and match it in', 'each', 12, 27, 'Carpentry', 'ba14', 'repair'],
    ['R-ACC-RSF-EA', 'Accessories resurfacing', 'A new coating on the surface', 'each', 24, 54, 'Carpentry', 'ba14', 'resurface'],
    ['R-ACC-INS-EA', 'Accessories check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'ba14', 'inspect'],
    ['R-BFN-RFN-EA', 'Exhaust fan refinishing', 'A new finish on what is there', 'each', 90, 170, 'Electrical', 'ba15', 'refinish'],
    ['R-BFN-RSF-EA', 'Exhaust fan resurfacing', 'A new coating on the surface', 'each', 120, 230, 'Electrical', 'ba15', 'resurface'],
    ['R-VLT-CLN-EA', 'Vanity lighting cleaning', 'Clean and service what is there', 'each', 45, 85, 'Electrical', 'ba16', 'clean'],
    ['R-VLT-RFN-EA', 'Vanity lighting refinishing', 'A new finish on what is there', 'each', 54, 110, 'Electrical', 'ba16', 'refinish'],
    ['R-VLT-RSF-EA', 'Vanity lighting resurfacing', 'A new coating on the surface', 'each', 72, 145, 'Electrical', 'ba16', 'resurface'],
    ['R-VLT-INS-EA', 'Vanity lighting check', 'One visit and a short note', 'each', 95, 175, 'Electrical', 'ba16', 'inspect'],
    ['R-BWF-RSF-SF', 'Wall finishes resurfacing', 'A new coating on the surface', 'sq ft', 3.6, 7.2, 'Painting', 'ba17', 'resurface'],
    ['R-BWF-ADD-SF', 'New wall finishes', 'Install a new one where there was none', 'sq ft', 7.5, 15, 'Painting', 'ba17', 'add'],
    ['R-BWF-INS-EA', 'Wall finishes check', 'One visit and a short note', 'each', 95, 175, 'Painting', 'ba17', 'inspect'],
    ['R-TRN-CLN-EA', 'Transitions cleaning', 'Clean and service what is there', 'each', 45, 85, 'Flooring', 'fl11', 'clean'],
    ['R-TRN-RFN-EA', 'Transitions refinishing', 'A new finish on what is there', 'each', 45, 85, 'Flooring', 'fl11', 'refinish'],
    ['R-TRN-RSF-EA', 'Transitions resurfacing', 'A new coating on the surface', 'each', 45, 85, 'Flooring', 'fl11', 'resurface'],
    ['R-TRN-INS-EA', 'Transitions check', 'One visit and a short note', 'each', 95, 175, 'Flooring', 'fl11', 'inspect'],
    ['R-STR-RSF-EA', 'Stairs resurfacing', 'A new coating on the surface', 'each', 45, 85, 'Flooring', 'fl12', 'resurface'],
    ['R-STR-ADD-EA', 'New stairs', 'Install a new one where there was none', 'each', 75, 150, 'Flooring', 'fl12', 'add'],
    ['R-STR-INS-EA', 'Stairs check', 'One visit and a short note', 'each', 95, 175, 'Flooring', 'fl12', 'inspect'],
    ['R-CLO-RSF-SF', 'Closets resurfacing', 'A new coating on the surface', 'sq ft', 1.8, 3.6, 'Painting', 'closet', 'resurface'],
    ['R-CLO-RPL-SF', 'Closets replacement', 'Remove the old one, install the new', 'sq ft', 3.0, 6.0, 'Painting', 'closet', 'replace'],
    ['R-CLO-ADD-SF', 'New closets', 'Install a new one where there was none', 'sq ft', 3.75, 7.5, 'Painting', 'closet', 'add'],
    ['R-CLO-INS-EA', 'Closets check', 'One visit and a short note', 'each', 95, 175, 'Painting', 'closet', 'inspect'],
    ['R-CLD-CLN-EA', 'Closet doors cleaning', 'Clean and service what is there', 'each', 45, 85, 'Carpentry', 'tr02', 'clean'],
    ['R-CLD-RSF-EA', 'Closet doors resurfacing', 'A new coating on the surface', 'each', 84, 155, 'Carpentry', 'tr02', 'resurface'],
    ['R-CLD-INS-EA', 'Closet doors check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'tr02', 'inspect'],
    ['R-DCS-CLN-LF', 'Door casing cleaning', 'Clean and service what is there', 'linear ft', 0.35, 0.65, 'Carpentry', 'tr03', 'clean'],
    ['R-DCS-RSF-LF', 'Door casing resurfacing', 'A new coating on the surface', 'linear ft', 1.8, 3.3, 'Carpentry', 'tr03', 'resurface'],
    ['R-DCS-INS-EA', 'Door casing check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'tr03', 'inspect'],
    ['R-HDW-CLN-SET', 'Door hardware cleaning', 'Clean and service what is there', 'set', 4.2, 9.0, 'Carpentry', 'tr05', 'clean'],
    ['R-HDW-RFN-SET', 'Door hardware refinishing', 'A new finish on what is there', 'set', 16, 34, 'Carpentry', 'tr05', 'refinish'],
    ['R-HDW-RPR-SET', 'Door hardware repair', 'Fix the damaged part and match it in', 'set', 10, 22, 'Carpentry', 'tr05', 'repair'],
    ['R-HDW-RSF-SET', 'Door hardware resurfacing', 'A new coating on the surface', 'set', 21, 45, 'Carpentry', 'tr05', 'resurface'],
    ['R-HDW-RPL-SET', 'Door hardware replacement', 'Remove the old one, install the new', 'set', 35, 75, 'Carpentry', 'tr05', 'replace'],
    ['R-HDW-ADD-SET', 'New door hardware', 'Install a new one where there was none', 'set', 44, 94, 'Carpentry', 'tr05', 'add'],
    ['R-HDW-INS-EA', 'Door hardware check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'tr05', 'inspect'],
    ['R-JMB-CLN-EA', 'Door jambs cleaning', 'Clean and service what is there', 'each', 45, 85, 'Carpentry', 'tr06', 'clean'],
    ['R-JMB-RSF-EA', 'Door jambs resurfacing', 'A new coating on the surface', 'each', 54, 110, 'Carpentry', 'tr06', 'resurface'],
    ['R-JMB-ADD-EA', 'New door jambs', 'Install a new one where there was none', 'each', 110, 225, 'Carpentry', 'tr06', 'add'],
    ['R-JMB-INS-EA', 'Door jambs check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'tr06', 'inspect'],
    ['R-WCS-CLN-LF', 'Window casing cleaning', 'Clean and service what is there', 'linear ft', 0.4, 0.7, 'Carpentry', 'tr07', 'clean'],
    ['R-WCS-RSF-LF', 'Window casing resurfacing', 'A new coating on the surface', 'linear ft', 2.1, 3.6, 'Carpentry', 'tr07', 'resurface'],
    ['R-WCS-ADD-LF', 'New window casing', 'Install a new one where there was none', 'linear ft', 4.4, 7.5, 'Carpentry', 'tr07', 'add'],
    ['R-WCS-INS-EA', 'Window casing check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'tr07', 'inspect'],
    ['R-CRN-CLN-LF', 'Crown moulding cleaning', 'Clean and service what is there', 'linear ft', 0.8, 1.3, 'Carpentry', 'tr08', 'clean'],
    ['R-CRN-RSF-LF', 'Crown moulding resurfacing', 'A new coating on the surface', 'linear ft', 3.9, 6.6, 'Carpentry', 'tr08', 'resurface'],
    ['R-CRN-INS-EA', 'Crown moulding check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'tr08', 'inspect'],
    ['R-SHO-CLN-LF', 'Shoe moulding cleaning', 'Clean and service what is there', 'linear ft', 0.2, 0.4, 'Carpentry', 'tr09', 'clean'],
    ['R-SHO-RPR-LF', 'Shoe moulding repair', 'Fix the damaged part and match it in', 'linear ft', 0.55, 0.95, 'Carpentry', 'tr09', 'repair'],
    ['R-SHO-RSF-LF', 'Shoe moulding resurfacing', 'A new coating on the surface', 'linear ft', 1.1, 1.9, 'Carpentry', 'tr09', 'resurface'],
    ['R-SHO-INS-EA', 'Shoe moulding check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'tr09', 'inspect'],
    ['R-DTR-CLN-LF', 'Other decorative trim cleaning', 'Clean and service what is there', 'linear ft', 0.5, 0.95, 'Carpentry', 'tr10', 'clean'],
    ['R-DTR-RSF-LF', 'Other decorative trim resurfacing', 'A new coating on the surface', 'linear ft', 2.4, 4.8, 'Carpentry', 'tr10', 'resurface'],
    ['R-DTR-ADD-LF', 'New other decorative trim', 'Install a new one where there was none', 'linear ft', 5.0, 10, 'Carpentry', 'tr10', 'add'],
    ['R-DTR-INS-EA', 'Other decorative trim check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'tr10', 'inspect'],
    ['R-LFX-RFN-EA', 'Light fixtures refinishing', 'A new finish on what is there', 'each', 54, 99, 'Electrical', 'light', 'refinish'],
    ['R-LFX-RSF-EA', 'Light fixtures resurfacing', 'A new coating on the surface', 'each', 72, 130, 'Electrical', 'light', 'resurface'],
    ['R-DEC-RFN-EA', 'Decorative fixture refinishing', 'A new finish on what is there', 'each', 68, 135, 'Electrical', 'deco', 'refinish'],
    ['R-DEC-RSF-EA', 'Decorative fixture resurfacing', 'A new coating on the surface', 'each', 90, 180, 'Electrical', 'deco', 'resurface'],
    ['R-DEC-INS-EA', 'Decorative fixture check', 'One visit and a short note', 'each', 95, 175, 'Electrical', 'deco', 'inspect'],
    ['R-REC-CLN-EA', 'Recessed lights cleaning', 'Clean and service what is there', 'each', 45, 85, 'Electrical', 'recess', 'clean'],
    ['R-REC-RFN-EA', 'Recessed lights refinishing', 'A new finish on what is there', 'each', 68, 125, 'Electrical', 'recess', 'refinish'],
    ['R-REC-RSF-EA', 'Recessed lights resurfacing', 'A new coating on the surface', 'each', 90, 165, 'Electrical', 'recess', 'resurface'],
    ['R-FAN-RFN-EA', 'Ceiling fans refinishing', 'A new finish on what is there', 'each', 81, 145, 'Electrical', 'cfan', 'refinish'],
    ['R-FAN-RSF-EA', 'Ceiling fans resurfacing', 'A new coating on the surface', 'each', 110, 190, 'Electrical', 'cfan', 'resurface'],
    ['R-FAN-INS-EA', 'Ceiling fans check', 'One visit and a short note', 'each', 95, 175, 'Electrical', 'cfan', 'inspect'],
    ['R-PLT-RFN-EA', 'Cover plates refinishing', 'A new finish on what is there', 'each', 3.6, 6.75, 'Electrical', 'plates', 'refinish'],
    ['R-PLT-RPR-EA', 'Cover plates repair', 'Fix the damaged part and match it in', 'each', 2.4, 4.5, 'Electrical', 'plates', 'repair'],
    ['R-PLT-RSF-EA', 'Cover plates resurfacing', 'A new coating on the surface', 'each', 4.8, 9.0, 'Electrical', 'plates', 'resurface'],
    ['R-PLT-INS-EA', 'Cover plates check', 'One visit and a short note', 'each', 95, 175, 'Electrical', 'plates', 'inspect'],
    ['R-UTL-RFN-EA', 'Utility area cleaning refinishing', 'A new finish on what is there', 'each', 68, 135, 'Carpentry', 'util', 'refinish'],
    ['R-UTL-RPR-EA', 'Utility area cleaning repair', 'Fix the damaged part and match it in', 'each', 45, 90, 'Carpentry', 'util', 'repair'],
    ['R-UTL-RSF-EA', 'Utility area cleaning resurfacing', 'A new coating on the surface', 'each', 90, 180, 'Carpentry', 'util', 'resurface'],
    ['R-UTL-RPL-EA', 'Utility area cleaning replacement', 'Remove the old one, install the new', 'each', 150, 300, 'Carpentry', 'util', 'replace'],
    ['R-UTL-ADD-EA', 'New utility area cleaning', 'Install a new one where there was none', 'each', 190, 375, 'Carpentry', 'util', 'add'],
    ['R-UTL-INS-EA', 'Utility area cleaning check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'util', 'inspect'],
    ['R-SID-RSF-SF', 'Siding resurfacing', 'A new coating on the surface', 'sq ft', 3.6, 6.6, 'Carpentry', 'siding', 'resurface'],
    ['R-SID-ADD-SF', 'New siding', 'Install a new one where there was none', 'sq ft', 7.5, 14, 'Carpentry', 'siding', 'add'],
    ['R-BRK-RFN-SF', 'Brick refinishing', 'A new finish on what is there', 'sq ft', 8.1, 14, 'Carpentry', 'brick', 'refinish'],
    ['R-BRK-RPL-SF', 'Brick replacement', 'Remove the old one, install the new', 'sq ft', 18, 32, 'Carpentry', 'brick', 'replace'],
    ['R-BRK-ADD-SF', 'New brick', 'Install a new one where there was none', 'sq ft', 22, 40, 'Carpentry', 'brick', 'add'],
    ['R-XTR-CLN-LF', 'Trim cleaning', 'Clean and service what is there', 'linear ft', 0.85, 1.55, 'Carpentry', 'xtrim', 'clean'],
    ['R-XTR-RSF-LF', 'Trim resurfacing', 'A new coating on the surface', 'linear ft', 4.2, 7.8, 'Carpentry', 'xtrim', 'resurface'],
    ['R-XTR-ADD-LF', 'New trim', 'Install a new one where there was none', 'linear ft', 8.75, 16, 'Carpentry', 'xtrim', 'add'],
    ['R-XTR-INS-EA', 'Trim check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'xtrim', 'inspect'],
    ['R-WIN-RSF-EA', 'Windows resurfacing', 'A new coating on the surface', 'each', 210, 390, 'Carpentry', 'win', 'resurface'],
    ['R-WIN-ADD-EA', 'New windows', 'Install a new one where there was none', 'each', 440, 810, 'Carpentry', 'win', 'add'],
    ['R-GUT-RFN-LF', 'Gutters refinishing', 'A new finish on what is there', 'linear ft', 3.15, 5.4, 'Carpentry', 'gut', 'refinish'],
    ['R-GUT-RSF-LF', 'Gutters resurfacing', 'A new coating on the surface', 'linear ft', 4.2, 7.2, 'Carpentry', 'gut', 'resurface'],
    ['R-GUT-ADD-LF', 'New gutters', 'Install a new one where there was none', 'linear ft', 8.75, 15, 'Carpentry', 'gut', 'add'],
    ['R-GUT-INS-EA', 'Gutters check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'gut', 'inspect'],
    ['R-ENT-CLN-EA', 'Front entry door cleaning', 'Clean and service what is there', 'each', 54, 100, 'Carpentry', 'entry', 'clean'],
    ['R-ENT-RSF-EA', 'Front entry door resurfacing', 'A new coating on the surface', 'each', 270, 510, 'Carpentry', 'entry', 'resurface'],
    ['R-ENT-ADD-EA', 'New front entry door', 'Install a new one where there was none', 'each', 560, 1060, 'Carpentry', 'entry', 'add'],
    ['R-GDR-CLN-EA', 'Garage door cleaning', 'Clean and service what is there', 'each', 110, 190, 'Carpentry', 'gdoor', 'clean'],
    ['R-GDR-RSF-EA', 'Garage door resurfacing', 'A new coating on the surface', 'each', 540, 960, 'Carpentry', 'gdoor', 'resurface'],
    ['R-GDR-ADD-EA', 'New garage door', 'Install a new one where there was none', 'each', 1125, 2000, 'Carpentry', 'gdoor', 'add'],
    ['R-DRV-RFN-SF', 'Driveway refinishing', 'A new finish on what is there', 'sq ft', 3.6, 6.3, 'Carpentry', 'drive', 'refinish'],
    ['R-DRV-ADD-SF', 'New driveway', 'Install a new one where there was none', 'sq ft', 10, 18, 'Carpentry', 'drive', 'add'],
    ['R-DRV-INS-EA', 'Driveway check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'drive', 'inspect'],
    ['R-PRC-RSF-SF', 'Porch resurfacing', 'A new coating on the surface', 'sq ft', 12, 23, 'Carpentry', 'porch', 'resurface'],
    ['R-PRC-ADD-SF', 'New porch', 'Install a new one where there was none', 'sq ft', 25, 48, 'Carpentry', 'porch', 'add'],
    ['R-FEN-CLN-LF', 'Fence cleaning', 'Clean and service what is there', 'linear ft', 3.0, 5.4, 'Carpentry', 'fence', 'clean'],
    ['R-FEN-RSF-LF', 'Fence resurfacing', 'A new coating on the surface', 'linear ft', 15, 27, 'Carpentry', 'fence', 'resurface'],
    ['R-FEN-ADD-LF', 'New fence', 'Install a new one where there was none', 'linear ft', 31, 56, 'Carpentry', 'fence', 'add'],
    ['R-FEN-INS-EA', 'Fence check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'fence', 'inspect'],
    ['R-LND-RFN-SF', 'Landscaping refinishing', 'A new finish on what is there', 'sq ft', 1.8, 4.05, 'Carpentry', 'land', 'refinish'],
    ['R-LND-RPR-SF', 'Landscaping repair', 'Fix the damaged part and match it in', 'sq ft', 1.2, 2.7, 'Carpentry', 'land', 'repair'],
    ['R-LND-RSF-SF', 'Landscaping resurfacing', 'A new coating on the surface', 'sq ft', 2.4, 5.4, 'Carpentry', 'land', 'resurface'],
    ['R-LND-ADD-SF', 'New landscaping', 'Install a new one where there was none', 'sq ft', 5.0, 11, 'Carpentry', 'land', 'add'],
    ['R-LND-INS-EA', 'Landscaping check', 'One visit and a short note', 'each', 95, 175, 'Carpentry', 'land', 'inspect']];
  /* v3 rates hide in main; a main line that v3 replaces with its own (v3hide: an empty Southeast line) hides in v3 */
  var rtVis = function(r){ return !r.seMoved && (RI.v3 ? !r.v3hide : !r.v3); };   /* seMoved: a line whose price moved to v3 (Dec 12) */
  C.ratesAll = function(){ return rtList().filter(rtVis); };   /* Assemblies reads the rates from here (assemblies.js) */
  function rtList(){
    var list = C.get('rates', []), changed = false;
    list.forEach(function(r){ if(Object.prototype.hasOwnProperty.call(RT_OLD, r.region)){ r.region = RT_OLD[r.region] || 'Set aside: ' + r.region; changed = true; } });
    list.forEach(function(r){ if(!r.code){ var m = RT_META[r.name] || ['R-' + r.name.slice(0, 3).toUpperCase(), 'Carpentry']; r.code = m[0]; r.trade = m[1]; changed = true; } });
    RT_EXTRA.forEach(function(x, i){ if(list.some(function(r){ return r.code === x[5]; })) return;
      list.push({name:x[0], desc:x[1], unit:x[2], lo:x[3], hi:x[4], code:x[5], trade:x[6], region:RT_HOME, src:x[3] == null ? '' : x[7] || (i % 2 ? 'Sam\'s price book' : 'Supplier list, Nov 2026'), v:x[3] == null ? 0 : 1 + (i * 3) % 5, at:now - (3 + i * 3) * DAY}); changed = true; });
    if(RI.v3) RT_MORE.forEach(function(x, i){ if(list.some(function(r){ return r.code === x[0]; })) return;
      list.push({name:x[1], desc:x[2], unit:x[3], lo:x[4], hi:x[5], code:x[0], trade:x[6], comp:x[7], act:x[8], basis:'labour', allow:null, region:RT_HOME, src:'Sam\'s price book, Dec 2026', v:1, at:now - (2 + i % 9) * DAY, v3:1}); changed = true; });
    if(RI.v3 && C.asmShared) list.forEach(function(r){ if(r.act || !r.code) return; var m = (C.rateMeta || {})[r.code];
      r.act = m ? m.act : RT_ACT[r.code] || 'replace'; if(!r.comp) r.comp = m ? m.comp : C.asmShared.rateComp(r.code) || ''; changed = true; });
    /* v3 (user, Dec 9): the component and the action belong to the code, the same in every region. Where lines of one
       code disagree, the Midwest line's win */
    if(RI.v3){ var home = {}; list.forEach(function(r){ if(r.region === RT_HOME && r.code && r.act) home[r.code] = r; });
      list.forEach(function(r){ var h = home[r.code]; if(h && h !== r && (r.comp !== h.comp || r.act !== h.act)){ r.comp = h.comp; r.act = h.act; changed = true; } }); }
    /* The Southeast (user, Dec 12: "create for Southeast, every price different from the Midwest"): a copy of every
       priced Midwest rate, checked, at Southeast prices. Labour there costs less than in the Midwest, by trade, and each
       rate moves a little on its own (from its code), so no price matches the Midwest one. Once in main (rates.se), once
       more in v3 (rates.se3) for the v3 rates; the copies keep the v3 mark. A Southeast line already there but empty
       (the region started empty on Regions: "To fill in") takes the price too; a line with a price is left alone.
       v3 only (user, Dec 12: "following has to be on v=3"): every copy is a v3 rate, so main's Southeast stays as it was;
       an empty main line the v3 copy replaces is hidden in v3 (v3hide) */
    var SE = 'Southeast', SE_SRC = 'Southeast price survey, Dec 2026';
    /* Browsers that ran the first version (Dec 12) wrote Southeast prices into main lines: move each to its own v3 copy
       and hide the old line everywhere (seMoved), so main's Southeast has no prices again. Lines keep their place, so drafts
       still point right */
    if(!C.get('rates.se.v3only')){
      list.slice().forEach(function(r){ if(r.region !== SE || r.v3 || r.src !== SE_SRC) return;
        var cp = C.copy(r); cp.v3 = 1; list.push(cp);
        r.lo = null; r.hi = null; r.src = ''; r.v = 0; r.chk = false; r.seMoved = 1; delete r.basis; delete r.allow; });
      C.set('rates.se.v3only', 1); changed = true;
    }
    if(RI.v3 && !C.get('rates.se3.3')){
      var seHas = {}, seF = {Plumbing:0.9, Electrical:0.88, Flooring:0.92, Painting:0.86, Carpentry:0.9, Cabinets:0.94, Drywall:0.87};
      var seJit = function(c){ var n = 0; for(var k = 0; k < c.length; k++) n = (n * 31 + c.charCodeAt(k)) % 997; return (n % 9 - 4) / 100; };
      var sePrice = function(v, f, up){ if(v == null) return null; var x = rtRound(v * f); if(x === v) x = v < 100 ? Math.round((v - 0.05) * 100) / 100 : v - 5; return up && x <= up ? rtRound(up * 1.25) : x; };
      list.forEach(function(r){ if(r.region === SE && !r.v3hide && !r.seMoved) seHas[r.code + '|' + r.unit] = r; });
      list.filter(function(r){ return r.region === RT_HOME && r.code && r.lo != null && r.chk !== false && !(seHas[r.code + '|' + r.unit] && seHas[r.code + '|' + r.unit].lo != null); }).forEach(function(r, i){
        var f = (seF[r.trade] || 0.9) + seJit(r.code), lo = sePrice(r.lo, f), hi = sePrice(r.hi, f, lo), b = C.rateBasis(r), old = seHas[r.code + '|' + r.unit];
        if(old && !old.v3) old.v3hide = 1;   /* an empty main line: main keeps it, v3 shows the priced copy */
        var cp = old && old.v3 ? old : {name:r.name, desc:r.desc, unit:r.unit, code:r.code, trade:r.trade, region:SE};
        Object.assign(cp, {lo:lo, hi:hi, src:SE_SRC, v:1, at:now - (1 + i % 7) * DAY, v3:1}); delete cp.chk; delete cp.from;
        if(r.comp) cp.comp = r.comp; if(r.act) cp.act = r.act;
        if(b.basis !== 'labour'){ cp.basis = b.basis; cp.allow = b.allow == null ? null : Math.min(sePrice(b.allow, f), lo - (lo < 100 ? 0.05 : 5)); }
        if(cp !== old) list.push(cp); });
      C.set('rates.se3.3', 1); changed = true;
    }
    if(changed) C.set('rates', list);
    return list;
  }
  var rtPer = function(u){ return u === 'each' ? 'each' : 'per ' + u; };
  var rtMoney = function(n){ return n == null ? '' : '$' + (n < 100 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US')); };
  var rtRange = function(lo, hi, unit){ return lo == null ? '<span class="rlb-none">No rate yet</span>' : '<span class="rlb-r"><b>' + rtMoney(lo) + '</b><em>to</em><b>' + rtMoney(hi) + '</b></span>' + (unit ? '<small>' + RI.esc(rtPer(unit)) + '</small>' : ''); };
  var rtShort = function(t){ return new Date(t).toLocaleDateString('en-US', {month:'short', day:'numeric'}); };
  /* Versions: the ones published in this browser come from the publish queue (with their before values);
     older ones are sample history so the timeline shows its shape */
  function rtHistory(r, i){
    if(r.lo == null || r.chk === false) return [];
    var pubs = C.drafts().filter(function(d){ return d.area === 'rates' && d.ref === String(i) && d.status === 'published'; }).sort(function(a, b){ return b.doneAt - a.doneAt; });
    var top = pubs[0] && pubs[0].toV === r.v ? pubs[0] : null;
    var out = [{v:r.v, lo:r.lo, hi:r.hi, src:r.src, at:r.at, by:top ? top.by : (r.v % 2 ? 'Marcus Hill' : 'Dana Reyes'), pub:top ? top.doneBy : 'Sam', why:top ? top.why : RT_WHY[r.v % RT_WHY.length], note:top ? top.note : RT_NOTE[r.v % RT_NOTE.length], cur:true}];
    var prev = top && top.before ? top.before : null;
    for(var k = r.v - 1, n = 1; k >= 1 && n <= 5; k--, n++){
      var f = 1 - 0.035 * n, lo = prev && n === 1 ? prev.lo : Math.round(r.lo * f * 20) / 20, hi = prev && n === 1 ? prev.hi : Math.round(r.hi * f * 20) / 20;
      if(r.lo >= 100){ lo = Math.round(lo); hi = Math.round(hi); }
      out.push({v:k, lo:lo, hi:hi, src:k % 2 ? 'Sam\'s price book' : 'Supplier list, ' + new Date(r.at - n * 28 * DAY).toLocaleDateString('en-US', {month:'short', year:'numeric'}), at:r.at - n * 28 * DAY, by:k % 2 ? 'Marcus Hill' : 'Dana Reyes', pub:'Sam', why:k === 1 ? 'First published rate' : RT_WHY[k % RT_WHY.length], note:k === 1 ? 'Seeded from Sam\'s pricing guidance' : RT_NOTE[k % RT_NOTE.length]});
    }
    return out;
  }

  /* Start a region from another region's rate list (from = its name), or empty (from = ''): the same activities and units,
     every line marked not checked. Each copy remembers its source, so the screens can say where it came from. */
  function rtStart(name, from){
    var all = rtList(), n = 0, tpl = from || RT_HOME;
    if(!all.some(function(r){ return r.region === tpl; })) tpl = RT_HOME;
    all.filter(function(r){ return r.region === tpl && rtVis(r); }).forEach(function(r){
      if(all.some(function(x){ return x.region === name && x.code === r.code && x.unit === r.unit && rtVis(x); })) return;
      var lo = from ? r.lo : null, hi = from ? r.hi : null;
      var cp = {name:r.name, desc:r.desc, unit:r.unit, code:r.code, trade:r.trade, region:name, lo:lo, hi:hi, src:lo == null ? '' : 'Copied from the ' + from + ', not checked', from:from || '', v:0, at:Date.now(), chk:false};
      if(RI.v3 && r.act){ cp.comp = r.comp; cp.act = r.act; } if(r.v3) cp.v3 = 1; all.push(cp); n++;
    });
    C.set('rates', all); C.log('Region started', name + ': ' + n + (from ? ' rates copied from the ' + from + ' to check' : ' activities, empty, to fill in'), '', 'rates');
    return n;
  }
  /* Which region to start from: every region that has rates, with where it stands; or an empty list */
  function rtStartDialog(name, done){
    var all = rtList(), src = RI.regions().filter(function(g){ return g.name !== name && all.some(function(r){ return r.region === g.name; }); });
    var pick = (src.filter(function(g){ return g.live && g.name === RT_HOME; })[0] || src.filter(function(g){ return g.live; })[0] || src[0] || {}).name || '';
    var opt = function(g){
      var rows = all.filter(function(r){ return r.region === g.name && rtVis(r); }), unchk = rows.filter(function(r){ return r.chk === false; }).length, priced = rows.filter(function(r){ return r.lo != null; }).length;
      var st = g.live ? '<span class="lb lb-pub">Live</span>' : unchk ? '<span class="lb lb-draft">Checking rates</span>' : '<span class="lb rgn-lb-ready">Ready to go live</span>';
      return '<label class="rgn-src"><input type="radio" name="rgn-src" value="' + RI.esc(g.name) + '"' + (g.name === pick ? ' checked' : '') + '><span class="rgn-src-t"><b>' + RI.esc(g.name) + '</b><small>' + priced + ' of ' + rows.length + ' rates with a Low and High' + (unchk ? ', ' + unchk + ' not checked yet' : '') + '</small></span>' + st + '</label>';
    };
    var d = C.dialog('Start the rates for the ' + name,
      '<p class="rgn-src-intro">Pick a rate list to start from. Every line comes over marked not checked, for you to check against ' + RI.esc(name) + ' prices one by one.</p>' +
      '<div class="rgn-srcs" role="radiogroup" aria-label="Start from">' + src.map(opt).join('') +
        '<label class="rgn-src"><input type="radio" name="rgn-src" value=""' + (pick ? '' : ' checked') + '><span class="rgn-src-t"><b>Start empty</b><small>The same activities and units with no Low or High. You fill in every rate.</small></span></label></div>' +
      '<div class="cta-row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" id="rgn-go">' + RI.icon('check', 'i-sm') + '<span id="rgn-go-t"></span></button></div>', {wide:true});
    function label(){ var v = (d.querySelector('input[name=rgn-src]:checked') || {}).value; d.querySelector('#rgn-go-t').textContent = v ? 'Copy the ' + v + ' rates' : 'Start empty'; }
    d.addEventListener('change', label); label(); RI.fillIcons(d);
    d.querySelector('#rgn-go').addEventListener('click', function(){
      var v = (d.querySelector('input[name=rgn-src]:checked') || {}).value || '', n = rtStart(name, v); d.close();
      RI.toast(v ? n + ' rates copied from the ' + v + ' to the ' + name + '. Check each one.' : n + ' activities added to the ' + name + '. Fill in each Low and High.', 'check');
      if(done) done();
    });
  }
  function rtChecked(name){
    var all = rtList(), n = 0; all.forEach(function(r){ if(r.region === name && r.chk === false){ r.chk = true; if(r.lo != null) r.src = 'Checked against the ' + (r.from || RT_HOME) + ' copy'; n++; } });
    C.set('rates', all); if(n) C.log('Rates checked', name + ': ' + n + ' copied rates marked checked', '', 'rates');
    return n;
  }

  /* ---------- Rates as a CSV file (user, Dec 11; ?v=3) ----------
     Export: every rate in a region, by region, trade and code. Import: Code + Region find the rate. Version and Status
     are only for reading. Name, Description and Trade of a rate here are changed in the rate, not by a file */
  var RT_IO = ['Code', 'Name', 'Description', 'Trade', 'Item', 'Action', 'Unit', 'Region', 'Low', 'High', 'Price covers', 'Product cost', 'Effective date', 'Source', 'Version', 'Status'];
  function rtStatusText(r, i){ if(C.draftFor('rates', String(i))) return 'Draft in the queue'; if(r.chk === false) return r.lo == null ? 'To fill in' : 'Copied, not checked'; if(r.lo == null) return 'No rate yet'; return r.v ? 'Published' : 'Checked'; }
  function rtExport(){
    var regs = rtRegionNames(), all = rtList();
    var rows = all.map(function(r, i){ return {r:r, i:i}; }).filter(function(x){ return regs.indexOf(x.r.region) > -1; }).sort(function(a, b){
      return regs.indexOf(a.r.region) - regs.indexOf(b.r.region) || RT_TRADES.indexOf(a.r.trade) - RT_TRADES.indexOf(b.r.trade) || String(a.r.code).localeCompare(String(b.r.code)); });
    C.csv.download('rates-' + rtISO(Date.now()) + '.csv', [RT_IO].concat(rows.map(function(x){ var r = x.r, b = C.rateBasis(r);
      return [r.code, r.name, r.desc || '', r.trade || '', rtItemLabel(r.comp), rtActName(r.act), r.unit, r.region, r.lo == null ? '' : r.lo, r.hi == null ? '' : r.hi,
        RT_COV[b.basis], b.allow == null ? '' : b.allow, r.at ? rtISO(r.at) : '', r.src || '', r.v ? 'v' + r.v : '', rtStatusText(r, x.i)]; })));
    RI.toast(rows.length + ' rates exported.', 'check');
  }
  var rtNum = function(v){ v = String(v || '').replace(/[$,\s]/g, ''); return v === '' ? undefined : /^\d+(\.\d+)?$/.test(v) ? +v : NaN; };
  var rtNaN = function(x){ return typeof x === 'number' && x !== x; };
  var rtUnitOf = function(v){ v = String(v || '').toLowerCase().replace(/^per\s+/, '').replace(/\.$/, '').trim();
    return {sf:'sq ft', sqft:'sq ft', 'sq. ft':'sq ft', 'square feet':'sq ft', 'square foot':'sq ft', lf:'linear ft', 'linear feet':'linear ft', 'linear foot':'linear ft', ea:'each'}[v] || v; };
  var rtCovOf = function(v){ v = String(v || '').toLowerCase().trim(); return /^labou?r( only)?$/.test(v) ? 'labour' : /^(includes? (the )?product|installed)$/.test(v) ? 'installed' : null; };
  var rtActOf = function(v){ var l = String(v || '').toLowerCase().trim(); return (rtActs().filter(function(a){ return [a.k, a.n, a.s].some(function(x){ return x && x.toLowerCase() === l; }); })[0] || {}).k || null; };
  /* The item in the file: its name, with its code when two items share the name (Sink, Faucet: kitchen and bathroom).
     Read back by that label, the key, or a name only one item has */
  function rtItemLabel(k){ var c = rtComp(k), n = rtCompName(k), cat = C.CATALOG || {}; if(!c) return '';
    return Object.keys(cat).some(function(x){ return x !== k && rtCompName(x) === n; }) ? n + ' (' + (c[0] || k.toUpperCase()) + ')' : n; }
  function rtItemOf(v){ var l = String(v || '').toLowerCase().trim(), keys = Object.keys(C.CATALOG || {}), hit;
    hit = keys.filter(function(k){ return rtItemLabel(k).toLowerCase() === l; }); if(hit.length) return hit[0];
    var named = keys.filter(function(k){ return rtCompName(k).toLowerCase() === l; }); if(named.length > 1) return null;
    hit = keys.filter(function(k){ return k.toLowerCase() === l; }); return hit[0] || named[0] || null; }
  function rtRead(text){
    var t = C.csv.table(text), all = rtList(), regs = rtRegionNames(), res = {total:t.total, changes:[], added:[], same:[], bad:[]};
    if(t.total && (!t.has('Code') || !t.has('Region'))){ res.total = 0; res.bad.push([1, 'The file needs a Code and a Region column. Export the rates and change that file.', '']); return res; }
    var seen = {}, tags = {}, today = rtISO(Date.now());
    var units = ['sq ft', 'linear ft', 'each'].concat(all.map(function(r){ return r.unit; })).filter(function(u, k, a){ return u && a.indexOf(u) === k; });
    var money = function(v){ return v == null ? '' : rtMoney(v); }, pair = function(a, b){ return a == null ? '' : rtMoney(a) + ' to ' + rtMoney(b); };
    t.rows.forEach(function(row, k){
      var g = t.getter(row), n = k + 2, code = g('Code').toUpperCase(), rg = g('Region'), name = g('Name');
      var label = (name || code || 'Row ' + n) + (rg ? ', ' + rg : ''), bad = function(why){ res.bad.push([n, why, label]); };
      if(!code) return bad('No code. Every row needs the rate\'s code.');
      var reg = regs.filter(function(x){ return x.toLowerCase() === rg.toLowerCase(); })[0];
      if(!reg) return bad(rg ? rg + ' is not one of the regions. Use a region name from Pricing, Regions.' : 'No region. Every row needs one.');
      var key = code + '|' + reg; if(seen[key]) return bad('Row ' + seen[key] + ' has the same code and region. Only that row is used.'); seen[key] = n;
      var lo = rtNum(g('Low')), hi = rtNum(g('High')), al = rtNum(g('Product cost'));
      if(rtNaN(lo) || rtNaN(hi) || rtNaN(al)) return bad('Low, High and Product cost take a number, like 4.50.');
      if((lo === undefined) !== (hi === undefined)) return bad('Give both a Low and a High, or leave both empty.');
      if(lo !== undefined && !(lo > 0)) return bad('Low must be more than zero.');
      if(lo !== undefined && hi < lo) return bad('High (' + rtMoney(hi) + ') is less than Low (' + rtMoney(lo) + ').');
      var dv = g('Effective date'), eff = dv ? C.csv.date(dv) : '';
      if(dv && !eff) return bad(dv + ' is not a date. Write the effective date as YYYY-MM-DD, like ' + today + '.');
      var cv = g('Price covers'), cov = cv ? rtCovOf(cv) : '';
      if(cv && !cov) return bad('Price covers is Labour only or Includes the product, not ' + cv + '.');
      var iv = g('Item'), comp = iv ? rtItemOf(iv) : '';
      if(iv && !comp){ var two = Object.keys(C.CATALOG || {}).filter(function(x){ return rtCompName(x).toLowerCase() === iv.toLowerCase(); });
        return bad(two.length > 1 ? 'Two items are called ' + iv + '. Write which one, as the export does: ' + two.map(rtItemLabel).join(' or ') + '.' : iv + ' is not an item in Room templates.'); }
      var av = g('Action'), act = av ? rtActOf(av) : '';
      if(av && !act) return bad(av + ' is not one of the actions.');
      var uv = g('Unit'), unit = uv ? rtUnitOf(uv) : '', i = -1;
      all.forEach(function(r, j){ if(i < 0 && r.code === code && r.region === reg) i = j; });
      var s = g('Source'), diff = [], note = [], warn = '';
      if(i > -1){
        var r = all[i], b = C.rateBasis(r), after;
        if(unit && unit !== r.unit) return bad('The unit is ' + r.unit + ' and stays. A rate in another unit is its own rate, with its own code.');
        var nlo = lo === undefined ? r.lo : lo, nhi = lo === undefined ? r.hi : hi;
        if(nlo !== r.lo || nhi !== r.hi) diff.push(['Low and High', pair(r.lo, r.hi), pair(nlo, nhi)]);
        var nb = cov || b.basis, na = nb === 'labour' ? null : t.has('Product cost') ? (al === undefined ? null : al) : b.allow;
        if(nb === 'labour' && al !== undefined) return bad('Product cost is only for a price that includes the product. Leave it empty for Labour only.');
        if(na != null && !(na > 0 && (nlo == null || na < nlo))) return bad('Product cost must be more than zero and less than the Low.');
        if(nb !== b.basis) diff.push(['Price covers', RT_COV[b.basis], RT_COV[nb]]);
        if(na !== b.allow) diff.push(['Product cost', money(b.allow), money(na)]);
        var nc = comp || r.comp || '', nk = act || r.act || '';
        if(nc !== (r.comp || '') || nk !== (r.act || '')){
          if(tags[code] && tags[code] !== nc + '|' + nk) return bad('Another row gives ' + code + ' a different item or action. One code has one item and action in every region.');
          tags[code] = nc + '|' + nk;
          if(nc !== (r.comp || '')) diff.push(['Item', rtCompName(r.comp), rtCompName(nc)]);
          if(nk !== (r.act || '')) diff.push(['Action', rtActName(r.act), rtActName(nk)]);
          note.push('The item and action change in every region of ' + code + '.');
        }
        if(s && s !== (r.src || '')) diff.push(['Source', r.src || '', s]);
        var ign = [['Name', name, r.name], ['Description', g('Description'), r.desc || ''], ['Trade', g('Trade'), r.trade || '']].filter(function(x){ return x[1] && x[1] !== x[2]; }).map(function(x){ return x[0].toLowerCase(); });
        var ignT = ign.join(' and ').replace(/ and (?=.* and )/, ', ');
        if(!diff.length && !(eff && eff !== rtISO(r.at))){
          if(ign.length) return bad('Only the price, effective date, source, what the price covers, item and action change from a file. Change the ' + ignT + ' in the rate itself.');
          res.same.push({n:n, name:r.name, meta:code + ' · ' + reg}); return;
        }
        if(nlo == null) return bad('This rate has no Low and High yet. Give both to change it.');
        var neff = eff && eff !== rtISO(r.at) ? eff : today;
        if(neff !== rtISO(r.at)) diff.push(['Effective date', C.date(r.at), C.date(rtParse(neff))]);
        if(!eff || eff === rtISO(r.at)) note.push('The file keeps the old effective date, so this change applies from today.');
        if(ign.length) warn = 'The ' + ignT + ' in the file ' + (ign.length > 1 ? 'are' : 'is') + ' not used. Change ' + (ign.length > 1 ? 'them' : 'it') + ' in the rate itself.';
        if(C.draftFor('rates', String(i))) note.push('Replaces the draft already in the queue for this rate.');
        if(r.chk === false) note.push('This copied rate is marked checked.');
        after = {lo:nlo, hi:nhi, src:s || r.src || '', eff:rtParse(neff)};
        if(nb !== b.basis || na !== b.allow){ after.basis = nb; after.allow = na; }
        if(nc !== (r.comp || '') || nk !== (r.act || '')){ after.comp = nc; after.act = nk; }
        res.changes.push({n:n, name:r.name, meta:code + ' · ' + reg + ' · ' + rtPer(r.unit), diff:diff, note:note.map(RI.esc).join(' '), warn:warn, _i:i, _after:after,
          _sum:diff.map(function(x){ return x[0] + ': ' + (x[1] || 'empty') + ' becomes ' + (x[2] || 'empty'); }).join('; ')});
        return;
      }
      /* A new rate. A code another region has is the same activity: its item, action and unit are used */
      var kn = all.filter(function(r){ return r.code === code && r.act; }).sort(function(a, b){ return (b.region === RT_HOME) - (a.region === RT_HOME); })[0] || null;
      if(!name) return bad('A new rate needs a Name.');
      if(lo === undefined) return bad('A new rate needs a Low and a High.');
      var nu = unit || (kn ? kn.unit : '');
      if(!nu) return bad('A new rate needs a Unit: sq ft, linear ft or each.');
      if(units.indexOf(nu) < 0) return bad(uv + ' is not a unit. Use sq ft, linear ft or each.');
      if(kn && nu !== kn.unit) return bad(code + ' is measured ' + rtPer(kn.unit) + ' in the ' + kn.region + '. A rate in another unit needs its own code.');
      var c2 = kn ? kn.comp : comp, a2 = kn ? kn.act : act;
      if(!c2) return bad('A new rate needs an Item from Room templates.');
      if(!a2) return bad('A new rate needs an Action.');
      if(tags[code] && tags[code] !== c2 + '|' + a2) return bad('Another row gives ' + code + ' a different item or action. One code has one item and action in every region.');
      tags[code] = c2 + '|' + a2;
      if(!cov) return bad('Say what the price covers: Labour only or Includes the product.');
      if(cov === 'labour' && al !== undefined) return bad('Product cost is only for a price that includes the product. Leave it empty for Labour only.');
      if(al !== undefined && !(al > 0 && al < lo)) return bad('Product cost must be more than zero and less than the Low.');
      if(all.some(function(r){ return r.region === reg && r.name.toLowerCase() === name.toLowerCase() && r.unit === nu; })) return bad('The ' + reg + ' already has a rate called ' + name + ' ' + rtPer(nu) + ', with another code.');
      if(kn && ((comp && comp !== kn.comp) || (act && act !== kn.act))) warn = code + ' is ' + rtCompName(kn.comp).toLowerCase() + ', ' + rtActName(kn.act, true).toLowerCase() + ' in the ' + kn.region + '. That is used, not the item and action in the file.';
      else if(kn) note.push('The item, action and unit of ' + code + ' come from the ' + kn.region + '.');
      var c3 = rtComp(c2), tr = RT_TRADES.filter(function(x){ return x.toLowerCase() === g('Trade').toLowerCase(); })[0] || (kn && kn.trade) || (c3 && RT_WT_TRADE[c3[2]]) || 'Carpentry';
      var e = rtParse(eff || today), nr = {name:name, desc:g('Description') || 'New activity', unit:nu, code:code, trade:tr, region:reg, lo:null, hi:null, src:'', v:0, at:Date.now(), added:true, comp:c2, act:a2, basis:cov, allow:cov === 'installed' && al !== undefined ? al : null};
      if(!eff) note.push('No effective date in the file, so it is today.');
      var covT = cov === 'labour' ? 'labour only' : 'the product' + (nr.allow != null ? ', ' + rtMoney(nr.allow) + ' ' + rtPer(nu) + ' in it' : ', its cost not known');
      res.added.push({n:n, name:name, meta:code + ' · ' + reg + ' · ' + rtCompName(c2) + ', ' + rtActName(a2, true).toLowerCase(),
        line:rtMoney(lo) + ' to ' + rtMoney(hi) + ' ' + rtPer(nu) + ' · ' + RT_COV[cov] + (nr.allow != null ? ', ' + rtMoney(nr.allow) + ' product' : '') + ' · from ' + C.date(e),
        note:note.map(RI.esc).join(' '), warn:warn, _r:nr, _after:{lo:lo, hi:hi, src:s || 'Not given', eff:e},
        _sum:'New rate ' + rtPer(nu) + ' in ' + reg + ': ' + rtMoney(lo) + ' to ' + rtMoney(hi) + ', effective ' + C.date(e) + '; for: ' + rtForText(c2, a2) + '; price covers: ' + covT});
    });
    return res;
  }
  function rtSave(res, file){
    var all = C.get('rates', []), why = 'Imported from ' + (file || 'a CSV file'), n = 0;
    var refs = res.added.map(function(a){ all.push(a._r); return all.length - 1; });
    res.changes.forEach(function(c){ if(all[c._i] && all[c._i].chk === false) all[c._i].chk = true; });
    C.set('rates', all);
    res.changes.forEach(function(c){ var r = all[c._i]; if(!r) return; C.addDraft({area:'rates', ref:String(c._i), title:'Rate: ' + r.name + ', ' + r.region, summary:c._sum, after:c._after, why:why}); n++; });
    res.added.forEach(function(a, k){ C.addDraft({area:'rates', ref:String(refs[k]), title:'New rate: ' + a._r.name + ', ' + a._r.region, summary:a._sum, after:a._after, why:why}); n++; });
    return n;
  }

  C.route('/rates', function(view){
    var list = rtList(), canEdit = C.can('pricing.edit'), st = {q:'', trade:'all', s:'all', page:0, per:10, region:rtRegion(C.query().region) ? C.query().region : RT_HOME, unit:'all', cov:'all', act:'all'}, open = null;
    var units = list.map(function(r){ return r.unit; }).filter(function(u, k, a){ return a.indexOf(u) === k; });
    var inView = function(r){ return rtVis(r) && r.region === st.region && (st.unit === 'all' || r.unit === st.unit); };
    var stateOf = function(r, i){ return C.draftFor('rates', String(i)) ? 'queued' : r.lo == null ? 'none' : 'pub'; };
    var count = function(s){ return list.filter(function(r, i){ return inView(r) && (s === 'all' || stateOf(r, i) === s); }).length; };
    view.innerHTML = C.page({kicker:'Pricing', title:'Rates', sub:RI.v3 ? 'The rate library: a Low and a High per activity and unit, with the region, effective date and source. Each rate says whether its price includes the product. Check 4 prices a line only from a published rate.' : 'The rate library: a Low and a High installed rate per activity and unit, with the region, effective date and source. Check 4 prices a line only from a published rate.',
      /* v3: export and import each need their own permission (core.js) */
      actions:(RI.v3 && C.csv ? (C.can('rates.export') ? '<button type="button" class="btn btn-secondary" id="rlb-exp">' + RI.icon('download', 'i-sm') + 'Export CSV</button>' : '') + (C.can('rates.import') ? '<button type="button" class="btn btn-secondary" id="rlb-imp">' + RI.icon('upload', 'i-sm') + 'Import CSV</button>' : '') : '') +
        (canEdit ? '<button type="button" class="btn btn-primary" id="rlb-add">' + RI.icon('plus', 'i-sm') + 'Add a rate</button>' : ''),
      body:'<div class="rlb-tools">' + C.search('rlb-q', 'Search by activity or code', '') +
        '<label class="c-select rlb-sel"><span class="sr">Trade</span><select id="rlb-trade"><option value="all">All trades</option>' + RT_TRADES.map(function(t){ return '<option>' + t + '</option>'; }).join('') + '</select></label>' +
        (RI.v3 ? '<label class="c-select rlb-sel"><span class="sr">Action</span><select id="rlb-act"><option value="all">All actions</option>' + rtActs().map(function(a){ return '<option value="' + a.k + '">' + RI.esc(a.n) + '</option>'; }).join('') + '</select></label>' : '') +
        '<label class="c-select rlb-sel"><span class="sr">Unit</span><select id="rlb-unit"><option value="all">All units</option>' + units.map(function(u){ return '<option value="' + RI.esc(u) + '">' + RI.esc(u === 'each' ? 'Each' : 'Per ' + u) + '</option>'; }).join('') + '</select></label>' +
        (RI.v3 ? '<label class="c-select rlb-sel"><span class="sr">What the price covers</span><select id="rlb-cov"><option value="all">Any price basis</option><option value="labour">Labour only</option><option value="installed">Includes the product</option></select></label>' : '') +
        '<label class="rlb-regsel">' + RI.icon('pin', 'i-sm') + '<span class="sr">Region</span><span class="c-select"><select id="rlb-region">' + RI.regions().map(function(g){ return '<option value="' + RI.esc(g.name) + '"' + (g.name === st.region ? ' selected' : '') + '>' + RI.esc(g.name) + (g.live ? '' : ', not live') + '</option>'; }).join('') + '</select></span></label></div>' +
        '<div class="rlb-status" id="rlb-s" role="radiogroup" aria-label="Status"></div><p class="rlb-reg-n" id="rlb-reg-n"></p><div id="rlb-body"></div>' +
        '<div class="c-mt">' + C.note('Sample rates. Low and High only, never one number. Sam\'s rate library replaces them.') + '</div>'});

    function statusLbl(r, i){
      if(r.chk === false) return r.lo == null ? '<span class="lb lb-off">To fill in</span>' : '<span class="lb lb-draft">Copied, not checked</span>';
      if(r.lo != null && !r.v) return '<span class="lb lb-queued">Checked</span>';
      if(r.lo == null) return '<span class="lb lb-off">No rate yet</span>';
      return '<span class="lb lb-pub">Published <span class="lb-v">v' + r.v + '</span></span>';
    }
    function queueLine(r, i){
      return C.draftFor('rates', String(i)) ? '<span class="rlb-qline">' + RI.icon('clock', 'i-sm') + 'v' + ((r.v || 0) + 1) + ' in the queue</span>' : '';
    }
    function draw(){
      var q = st.q, rows = list.map(function(r, i){ return {r:r, i:i}; }).filter(function(x){ var r = x.r;
        return inView(r) && (st.trade === 'all' || r.trade === st.trade) && (st.s === 'all' || stateOf(r, x.i) === st.s) && (st.cov === 'all' || C.rateBasis(r).basis === st.cov) && (st.act === 'all' || r.act === st.act) && (!q || (r.name + ' ' + r.code + ' ' + r.desc + (RI.v3 ? ' ' + rtCompName(r.comp) + ' ' + rtActName(r.act) : '')).toLowerCase().indexOf(q) > -1); });
      doc.getElementById('rlb-s').innerHTML = [['all', 'All'], ['pub', 'Published'], ['queued', 'In the queue'], ['none', 'No rate yet']].map(function(o){
        return '<button type="button" role="radio" data-s="' + o[0] + '" aria-checked="' + (st.s === o[0]) + '">' + o[1] + '<span class="n">' + count(o[0]) + '</span></button>'; }).join('');
      var none = count('none');
      var inReg = list.filter(function(r){ return r.region === st.region && rtVis(r); }), unchk = inReg.filter(function(r){ return r.chk === false; }).length, g = rtRegion(st.region);
      doc.getElementById('rlb-reg-n').innerHTML = inReg.length + ' rates in the ' + RI.esc(st.region) + (g ? ' &middot; ' + (g.live ? '<span class="lb lb-pub">Live</span>' : '<span class="lb lb-off">Not live</span>') + ' &middot; <a href="#/regions?r=' + encodeURIComponent(g.key) + '">' + g.states.length + ' states</a>' : '');
      if(!inReg.length){
        doc.getElementById('rlb-body').innerHTML = '<div class="rgn-empty">' + RI.icon('pin') + '<div><b>No rates in the ' + RI.esc(st.region) + ' yet.</b><p>Start it from another region\'s rate list, or empty: every line comes over marked not checked, for you to check one by one. The region goes live when Sam turns it on.</p>' +
          (canEdit ? '<button type="button" class="btn btn-primary btn-sm" id="rgn-start">' + RI.icon('plus', 'i-sm') + 'Start the rates</button>' : '<p class="small muted">Starting a region needs the pricing.edit permission.</p>') + '</div></div>';
        RI.fillIcons(doc.getElementById('rlb-body')); return;
      }
      var html = (unchk ? '<div class="rgn-unchk">' + RI.icon('info', 'i-sm') + '<span><b>' + unchk + ' rate' + (unchk === 1 ? ' is' : 's are') + ' ' + (function(){ var fs = inReg.filter(function(r){ return r.chk === false; }).map(function(r){ return r.from; }).filter(function(f, k, a){ return a.indexOf(f) === k; }); return fs.length === 1 && !fs[0] ? 'empty, to fill in' : 'copied from the ' + fs.map(function(f){ return f || 'empty list'; }).join(' and ') + ' and not checked'; })() + '.</b> Open each one to check or change it, or mark them all checked once you have.</span>' + (canEdit ? '<button type="button" class="btn btn-secondary btn-sm" id="rgn-chkall">' + RI.icon('check', 'i-sm') + 'Mark all checked</button>' : '') + '</div>' : '') + (none && st.s !== 'none' ? '<button type="button" class="rlb-alert" data-s="none">' + RI.icon('warn', 'i-sm') + '<span><b>' + none + (none === 1 ? ' activity has' : ' activities have') + ' no rate yet.</b> Lines that use ' + (none === 1 ? 'it' : 'them') + ' show &ldquo;Not priced yet&rdquo; until Sam publishes a Low and a High.</span>' + RI.icon('arrow', 'i-sm') + '</button>' : '');
      /* Pages follow the trade order, so the groups stay together */
      rows.sort(function(a, b){ return RT_TRADES.indexOf(a.r.trade) - RT_TRADES.indexOf(b.r.trade); });
      var total = rows.length, pages = Math.max(1, Math.ceil(total / st.per)); if(st.page >= pages) st.page = pages - 1;
      rows = rows.slice(st.page * st.per, st.page * st.per + st.per);
      if(!rows.length){ doc.getElementById('rlb-body').innerHTML = html + '<div class="c-empty">' + RI.icon('search') + '<p>No rate matches. Try another word, or show all trades.</p></div>'; RI.fillIcons(doc.getElementById('rlb-body')); return; }
      html += '<ul class="rlb-list" role="list"><li class="rlb-head" aria-hidden="true"><span>Activity</span><span>Unit</span><span class="num">Low</span><span class="num">High</span><span>Effective</span><span>Source</span><span>Status</span><span></span></li>';
      RT_TRADES.forEach(function(t){
        var g = rows.filter(function(x){ return x.r.trade === t; }); if(!g.length) return;
        html += '<li class="rlb-grp"><span>' + t + '</span><small>' + g.length + (g.length === 1 ? ' rate' : ' rates') + '</small></li>';
        g.forEach(function(x){ var r = x.r, i = x.i, d = C.draftFor('rates', String(i));
          html += '<li class="rlb-row' + (r.lo == null ? ' is-none' : '') + (open === i ? ' is-open' : '') + '"><button type="button" class="rlb-hit" data-i="' + i + '" aria-label="Open ' + RI.esc(r.name) + '">' +
            '<span class="rlb-name"><b>' + RI.esc(r.name) + (r.added ? ' <span class="lb lb-sample">New</span>' : '') + '</b><small><code>' + r.code + '</code> &middot; ' + RI.esc(r.desc) + '</small>' + (RI.v3 ? rtFor(r) + rtInc(r) : '') + '</span>' +
            '<span class="rlb-unit">' + RI.esc(r.unit) + '</span>' +
            '<span class="rlb-lo num">' + (r.lo == null ? (d ? '<span class="rlb-dv">' + rtMoney(d.after.lo) + '</span>' : '<span class="muted">&ndash;</span>') : rtMoney(r.lo)) + '</span><span class="rlb-hi num">' + (r.hi == null ? (d ? '<span class="rlb-dv">' + rtMoney(d.after.hi) + '</span>' : '<span class="muted">&ndash;</span>') : rtMoney(r.hi)) + '</span>' +
            '<span class="rlb-val">' + rtRange(r.lo, r.hi, r.unit) + '</span>' +
            '<span class="rlb-eff">' + (r.lo == null ? (d && d.after.eff ? '<span class="rlb-dv">' + C.date(d.after.eff) + '<small>Draft</small></span>' : '<span class="muted">&ndash;</span>') : C.date(r.at)) + '</span><span class="rlb-src">' + (r.src ? RI.esc(r.src) : '<span class="muted">&ndash;</span>') + '</span>' +
            '<span class="rlb-meta">' + (r.lo == null ? 'Waiting for Sam\'s Low and High' : 'Effective ' + rtShort(r.at) + ' &middot; ' + RI.esc(r.src)) + (d ? ' &middot; <b class="rlb-q">Draft: ' + rtMoney(d.after.lo) + ' to ' + rtMoney(d.after.hi) + '</b>' : '') + '</span>' +
            '<span class="rlb-st">' + statusLbl(r, i) + queueLine(r, i) + '</span><span class="rlb-go">' + RI.icon('chev', 'i-sm') + '</span></button></li>';
        });
      });
      doc.getElementById('rlb-body').innerHTML = html + '</ul>' + C.pager({page:st.page, per:st.per, total:total, noun:'rates', perOpts:[10, 25, 50]});
      RI.fillIcons(doc.getElementById('rlb-body')); RI.fillIcons(doc.getElementById('rlb-s'));
    }

    /* ---------- One rate: current values, the edit, the queue, every version ---------- */
    var sheet = doc.createElement('dialog'); sheet.className = 'rlb-sheet'; sheet.setAttribute('aria-labelledby', 'rlb-h'); view.appendChild(sheet);
    sheet.addEventListener('close', function(){ open = null; draw(); });
    sheet.addEventListener('click', function(e){ if(e.target === sheet) sheet.close(); });
    function bars(r, nlo, nhi){
      var hasNew = nlo != null && nhi != null && (nlo !== r.lo || nhi !== r.hi), max = Math.max(r.hi || 0, hasNew ? nhi : 0) * 1.25 || 1;
      var bar = function(lo, hi, cls, label){ return '<div class="rlb-bar ' + cls + '"><span>' + label + '</span><span class="rlb-track"><i style="left:' + (lo / max * 100).toFixed(1) + '%;width:' + Math.max(1.5, (hi - lo) / max * 100).toFixed(1) + '%"></i></span><b>' + rtMoney(lo) + ' to ' + rtMoney(hi) + '</b></div>'; };
      return '<div class="rlb-bars">' + (r.lo != null ? bar(r.lo, r.hi, 'cur', 'Now') : '') + (hasNew ? bar(nlo, nhi, 'new', 'Draft') : '') + '</div>';
    }
    function pctTxt(a, b){ if(a == null || !b) return ''; var p = Math.round((b - a) / a * 100); return p === 0 ? 'no change' : (p > 0 ? '+' : '') + p + '%'; }
    function openSheet(i){
      open = i; var r = list[i], d = C.draftFor('rates', String(i)), hist = rtHistory(r, i), ed = {lo:d ? d.after.lo : r.lo, hi:d ? d.after.hi : r.hi, src:(d && d.after.src) || r.src || '', eff:rtISO((d && d.after.eff) || Date.now())};
      var cur = C.rateBasis(r); ed.basis = d && d.after.basis ? d.after.basis : cur.basis; ed.allow = d && d.after.basis ? (d.after.allow == null ? null : d.after.allow) : cur.allow;   /* v3 */
      ed.comp = d && d.after.comp ? d.after.comp : r.comp || ''; ed.act = d && d.after.act ? d.after.act : r.act || '';   /* v3: what the rate is for */
      sheet.innerHTML = '<div class="rlb-sh">' +
        '<header class="rlb-sh-h"><button type="button" class="rlb-x" data-close aria-label="Close">' + RI.icon('x') + '</button><div><p class="rlb-code"><code>' + r.code + '</code> &middot; ' + r.trade + '</p><h2 id="rlb-h">' + RI.esc(r.name) + '</h2><p class="muted">' + RI.esc(r.desc) + '</p></div><span id="rlb-stl">' + statusLbl(r, i) + queueLine(r, i) + '</span></header>' +
        '<div class="rlb-sh-b">' +
          '<section class="rlb-now"><div class="rlb-big">' + rtRange(r.lo, r.hi, r.unit) + '</div>' + (r.lo == null ? '<p class="rlb-why">Lines that use this activity show &ldquo;Not priced yet&rdquo; (check 4) until Sam publishes a Low and a High. Nothing is shown as zero.</p>' : '') +
            (r.chk === false ? '<p class="rgn-copied">' + RI.icon('info', 'i-sm') + '<span>' + (r.lo == null ? 'Added empty. Give it a Low and High for the ' + RI.esc(r.region) + '.' : 'Copied from the ' + RI.esc(r.from || RT_HOME) + '. Check it for the ' + RI.esc(r.region) + ', change it if it is off, or mark it checked.') + '</span>' + (canEdit ? '<button type="button" class="btn btn-secondary btn-sm" id="rgn-chk1">' + RI.icon('check', 'i-sm') + 'Mark checked</button>' : '') + '</p>' : '') +
            '<div id="rlb-bars">' + bars(r, ed.lo, ed.hi) + '</div>' +
            '<dl class="rlb-facts">' + (RI.v3 ? '<div><dt>Item</dt><dd>' + (rtCompName(r.comp) ? RI.esc(rtCompName(r.comp)) : 'Not set') + '</dd></div><div><dt>Action</dt><dd>' + (rtActName(r.act) ? RI.esc(rtActName(r.act)) : 'Not set') + '</dd></div><div><dt>Price covers</dt><dd>' + RT_COV[cur.basis] + '</dd></div>' + (cur.basis === 'installed' ? '<div><dt>Product in the rate</dt><dd>' + (cur.allow != null ? rtMoney(cur.allow) + ' ' + rtPer(r.unit) : 'Not known') + '</dd></div>' : '') : '') + '<div><dt>Effective</dt><dd>' + (r.lo == null ? '&ndash;' : C.date(r.at)) + '</dd></div><div><dt>Source</dt><dd>' + (r.src ? RI.esc(r.src) : '&ndash;') + '</dd></div><div><dt>Region</dt><dd class="rlb-lockd">' + RI.icon('lock', 'i-sm') + RI.esc(r.region) + '</dd></div><div><dt>Unit</dt><dd class="rlb-lockd">' + RI.icon('lock', 'i-sm') + RI.esc(r.unit === 'each' ? 'Each' : 'Per ' + r.unit) + '</dd></div><div><dt>Version</dt><dd>' + (r.v ? 'v' + r.v : 'None yet') + '</dd></div></dl></section>' +
          (d ? '<section class="rlb-queue">' + RI.icon('clock', 'i-sm') + '<div><b>In the publish queue: ' + rtMoney(d.after.lo) + ' to ' + rtMoney(d.after.hi) + '</b><span>Saved by ' + RI.esc(d.by) + ' ' + C.ago(d.at) + (d.why ? ': &ldquo;' + RI.esc(d.why) + '&rdquo;' : '') + '</span>' +
            '<span class="rlb-bt ' + (!d.bt ? 'todo' : d.bt.clean ? 'ok' : 'bad') + '">' + RI.icon(!d.bt ? 'clock' : d.bt.clean ? 'check' : 'warn', 'i-sm') + (!d.bt ? 'Not back-tested yet. Sam runs one before he publishes.' : d.bt.clean ? 'Back-test clean' : 'The back-test found problems') + '</span>' +
            '<span class="rlb-qa">' + (d.bt ? '<a href="#/backtests/' + d.bt.id + '">Read the back-test</a>' : '') + '<a href="#/publish">Open the publish queue</a></span></div></section>' : '') +
          (canEdit ? '<section class="rlb-edit"><h3>' + (r.lo == null ? 'Add a Low and a High' : d ? 'Change the draft' : 'Change this rate') + '</h3><p class="small muted">Saved as a draft. It goes live when Sam publishes it, after a back-test.</p>' + (d ? '<p class="rlb-replace">' + RI.icon('info', 'i-sm') + '<span>Saving replaces the draft ' + RI.esc(d.by) + ' saved ' + C.ago(d.at) + '.</span></p>' : '') +
            '<div class="rlb-fields">' + (RI.v3 ? '<label><span>Item</span><span class="c-select"><select id="rlb-comp">' + rtCompOpts(ed.comp) + '</select></span></label>' +
              '<label><span>Action</span><span class="c-select"><select id="rlb-act-s">' + rtActOpts(ed.act) + '</select></span></label>' +
              '<p class="rlb-wide rlb-same">' + RI.icon('pin', 'i-sm') + '<span>The same for this activity in every region' + (function(){ var n = list.filter(function(x){ return x.code === r.code; }).length; return n > 1 ? ' (' + n + ' lines)' : ''; })() + '.</span></p>' +
              '<label class="rlb-wide"><span>What the price covers</span><span class="c-select"><select id="rlb-cov-s"><option value="labour"' + (ed.basis === 'labour' ? ' selected' : '') + '>Labour only</option><option value="installed"' + (ed.basis === 'installed' ? ' selected' : '') + '>Includes the product</option></select></span></label>' +
              '<div class="rlb-wide rlb-allow" id="rlb-allow-w"' + (ed.basis === 'installed' ? '' : ' hidden') + '><span class="rlb-lt"><label for="rlb-allow">Product in the rate</label> <span class="opt">(optional)</span>' + rtAllowInfo(r.unit) + '</span><span class="rlb-in"><i>$</i><input class="input" type="number" inputmode="decimal" step="0.05" min="0" id="rlb-allow" value="' + (ed.allow == null ? '' : ed.allow) + '" placeholder="Not known"></span></div>' : '') +
            '<label><span>Low</span><span class="rlb-in"><i>$</i><input class="input" type="number" inputmode="decimal" step="0.05" min="0" id="rlb-lo" value="' + (ed.lo == null ? '' : ed.lo) + '"></span></label>' +
            '<label><span>High</span><span class="rlb-in"><i>$</i><input class="input" type="number" inputmode="decimal" step="0.05" min="0" id="rlb-hi" value="' + (ed.hi == null ? '' : ed.hi) + '"></span></label>' +
            '<label class="rlb-wide"><span>Effective date</span><input class="input" type="date" id="rlb-eff" value="' + ed.eff + '"><small class="rlb-hint">The date this Low and High applies from. Sam confirms it when he publishes.</small></label>' +
            '<label class="rlb-wide"><span>Source</span><input class="input" type="text" id="rlb-src" value="' + RI.esc(ed.src) + '" placeholder="For example: Supplier list, Dec 2026"></label></div>' +
            '<div class="rlb-fields rlb-locked"><div class="rlb-lockf"><span>Unit</span><span class="rlb-lockv" aria-readonly="true">' + RI.icon('lock', 'i-sm') + RI.esc(r.unit === 'each' ? 'Each' : 'Per ' + r.unit) + '</span></div>' +
            '<div class="rlb-lockf"><span>Region</span><span class="rlb-lockv" aria-readonly="true">' + RI.icon('lock', 'i-sm') + RI.esc(r.region) + '</span></div></div>' +
            '<p class="rlb-fixed">Unit and region are fixed for a rate. Another unit or region is its own rate line: use Add a rate.</p>' +
            '<p class="rlb-delta" id="rlb-delta" aria-live="polite"></p></section>' : '<p class="rlb-ro">' + RI.icon('lock', 'i-sm') + 'You can read rates. Changing one needs the pricing.edit permission.</p>') +
          (hist.length ? '<section class="rlb-hist"><h3>Versions</h3><ol>' + hist.map(function(h){
            return '<li' + (h.cur ? ' class="cur"' : '') + '><span class="rlb-dot" aria-hidden="true"></span><div class="rlb-hv"><div class="rlb-hv-t"><b>v' + h.v + '</b>' + (h.cur ? '<span class="lb lb-pub">Live</span>' : '<span class="lb lb-off">Retired</span>') + '<span class="rlb-hv-r">' + rtMoney(h.lo) + ' to ' + rtMoney(h.hi) + '</span></div>' +
              '<small>Effective ' + C.date(h.at) + ' &middot; ' + RI.esc(h.src) + '</small><small>Drafted by ' + RI.esc(h.by) + ', published by ' + RI.esc(h.pub) + '</small>' + (h.why ? '<p>&ldquo;' + RI.esc(h.why) + '&rdquo;</p>' : '') + (h.note ? '<p class="rlb-note">' + RI.icon('check', 'i-sm') + '<span><b>Sam\'s note:</b> ' + RI.esc(h.note) + '</span></p>' : '') +
              (!h.cur && canEdit ? '<button type="button" class="us-act rlb-restore" data-v="' + h.v + '">' + RI.icon('refresh', 'i-sm') + 'Restore v' + h.v + '</button>' : '') + '</div></li>';
          }).join('') + '</ol><p class="small muted">Nothing is overwritten. Restoring saves the older values as a new draft.</p></section>' : '') +
        '</div>' +
        (canEdit ? '<footer class="rlb-sh-f"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="button" class="btn btn-primary" id="rlb-save">' + RI.icon('check', 'i-sm') + 'Save as draft</button></footer>' : '') + '</div>';
      RI.fillIcons(sheet);
      if(!sheet.open) sheet.showModal();
      draw();
      var lo = sheet.querySelector('#rlb-lo'), hi = sheet.querySelector('#rlb-hi'), src = sheet.querySelector('#rlb-src'), eff = sheet.querySelector('#rlb-eff'), dl = sheet.querySelector('#rlb-delta');
      var cov = sheet.querySelector('#rlb-cov-s'), alw = sheet.querySelector('#rlb-allow'), cmp = sheet.querySelector('#rlb-comp'), act = sheet.querySelector('#rlb-act-s');
      /* v3: what the rate is for, as picked; a change goes into the same draft as the price */
      function tagChanged(){ return !!cmp && (cmp.value !== (r.comp || '') || act.value !== (r.act || '')); }
      /* v3: the price basis as typed; null when the screen does not show it */
      function kind(){ if(!cov) return null; var b = cov.value; return {basis:b, allow:b === 'installed' && alw.value !== '' ? +alw.value : null}; }
      function kindChanged(){ var k = kind(); return !!k && (k.basis !== cur.basis || k.allow !== cur.allow); }
      function kindText(k){ return 'price covers: ' + (k.basis === 'labour' ? 'labour only' : 'the product' + (k.allow != null ? ', ' + rtMoney(k.allow) + ' ' + rtPer(r.unit) + ' in it' : ', its cost not known')); }
      function live(){
        var a = lo.value === '' ? null : +lo.value, b = hi.value === '' ? null : +hi.value, msg = '', bad = false;
        var effChanged = eff.value !== rtISO(r.at);
        if(cmp && (!cmp.value || !act.value)) msg = !cmp.value ? 'Choose the item.' : 'Choose the action.', bad = true;
        else if(a == null || b == null) msg = 'Enter both a Low and a High.', bad = true;
        else if(!eff.value) msg = 'Choose the effective date.', bad = true;
        else if(a <= 0) msg = 'Low must be more than zero.', bad = true;
        else if(b < a) msg = 'High must be at least Low.', bad = true;
        else if(kind() && kind().allow != null && !(kind().allow > 0 && kind().allow < a)) msg = 'The product in the rate must be more than zero and less than the Low.', bad = true;
        else if(r.lo != null && a === r.lo && b === r.hi && src.value.trim() === (r.src || '') && !effChanged && !kindChanged() && !tagChanged()) msg = 'No change yet.';
        else msg = (r.lo == null ? 'New rate: ' + rtMoney(a) + ' to ' + rtMoney(b) + ' ' + rtPer(r.unit) + '.' : a === r.lo && b === r.hi ? 'Same Low and High.' : 'Low ' + pctTxt(r.lo, a) + ', High ' + pctTxt(r.hi, b) + '.') + (kindChanged() ? ' New ' + kindText(kind()) + '.' : '') + (tagChanged() ? ' Now for ' + rtForText(cmp.value, act.value) + '.' : '') + ' Effective ' + C.date(rtParse(eff.value)) + '.';
        dl.textContent = msg; dl.classList.toggle('bad', bad);
        sheet.querySelector('#rlb-bars').innerHTML = bars(r, bad ? null : a, bad ? null : b);
        var changed = !bad && msg !== 'No change yet.', typed = lo.value !== String(ed.lo == null ? '' : ed.lo) || hi.value !== String(ed.hi == null ? '' : ed.hi) || src.value.trim() !== (ed.src || '') || eff.value !== ed.eff || (!!cov && (cov.value !== ed.basis || (kind().allow == null ? null : kind().allow) !== (ed.allow == null ? null : +ed.allow))) || (!!cmp && (cmp.value !== ed.comp || act.value !== ed.act));
        sheet.querySelector('#rlb-stl').innerHTML = typed ? C.lbl('draft', 'not saved') : statusLbl(r, i) + queueLine(r, i);
        return changed;
      }
      if(cov){ cov.addEventListener('change', function(){ sheet.querySelector('#rlb-allow-w').hidden = cov.value !== 'installed'; }); [cov, alw].forEach(function(x){ x.addEventListener('input', live); x.addEventListener('change', live); }); }
      if(cmp) [cmp, act].forEach(function(x){ x.addEventListener('change', live); });
      if(lo){ [lo, hi, src, eff].forEach(function(x){ x.addEventListener('input', live); x.addEventListener('change', live); }); live(); }
      var sv = sheet.querySelector('#rlb-save'); if(sv) sv.addEventListener('click', function(){
        if(!live()){ (cmp && !cmp.value ? cmp : act && !act.value ? act : lo.value === '' ? lo : hi).focus(); return; }
        var a = +lo.value, b = +hi.value, s = src.value.trim() || r.src, e = rtParse(eff.value);
        var sum = r.lo == null ? 'New Low and High ' + rtPer(r.unit) + ': ' + rtMoney(a) + ' to ' + rtMoney(b) : 'Low and High ' + rtPer(r.unit) + ': ' + rtMoney(r.lo) + ' to ' + rtMoney(r.hi) + ' becomes ' + rtMoney(a) + ' to ' + rtMoney(b);
        sum += ', effective ' + C.date(e);
        var after = {lo:a, hi:b, src:s, eff:e}, k = kind(); if(kindChanged()){ after.basis = k.basis; after.allow = k.allow; sum += '; ' + kindText(k); }
        if(tagChanged()){ after.comp = cmp.value; after.act = act.value; sum += '; for: ' + rtForText(r.comp, r.act) + ' becomes ' + rtForText(cmp.value, act.value) + ', in every region'; }
        sheet.close();
        C.askWhy('Rate: ' + r.name, sum, function(why){ if(r.chk === false){ r.chk = true; C.set('rates', list); } C.addDraft({area:'rates', ref:String(i), title:'Rate: ' + r.name + ', ' + r.region, summary:sum, after:after, why:why}); RI.toast('Saved as a draft. It waits in the publish queue.', 'check'); C.render(); });
      });
      sheet.querySelectorAll('.rlb-restore').forEach(function(b){ b.addEventListener('click', function(){
        var h = hist.filter(function(x){ return x.v === +b.getAttribute('data-v'); })[0]; if(!h) return;
        var sum = 'Restore v' + h.v + ': ' + rtMoney(r.lo) + ' to ' + rtMoney(r.hi) + ' becomes ' + rtMoney(h.lo) + ' to ' + rtMoney(h.hi) + ' ' + rtPer(r.unit);
        sheet.close();
        C.askWhy('Rate: ' + r.name, sum, function(why){ C.addDraft({area:'rates', ref:String(i), title:'Rate: ' + r.name + ', ' + r.region + ' (restore v' + h.v + ')', summary:sum, after:{lo:h.lo, hi:h.hi, src:h.src, eff:Date.now()}, why:why}); RI.toast('Saved as a draft to restore v' + h.v + '.', 'check'); C.render(); });
      }); });
      var c1 = sheet.querySelector('#rgn-chk1'); if(c1) c1.addEventListener('click', function(){ r.chk = true; if(r.lo != null) r.src = 'Checked against the ' + (r.from || RT_HOME) + ' copy'; C.set('rates', list); C.log('Rate checked', r.name + ', ' + r.region, '', 'rates'); RI.toast(r.name + ' checked for the ' + r.region + '.', 'check'); openSheet(i); });
      sheet.querySelectorAll('[data-close]').forEach(function(b){ b.addEventListener('click', function(){ sheet.close(); }); });
    }

    view.querySelector('#rlb-q').addEventListener('input', function(){ st.q = this.value.trim().toLowerCase(); st.page = 0; draw(); });
    view.querySelector('#rlb-trade').addEventListener('change', function(){ st.trade = this.value; st.page = 0; draw(); });
    view.querySelector('#rlb-unit').addEventListener('change', function(){ st.unit = this.value; st.page = 0; draw(); });
    if(RI.v3) view.querySelector('#rlb-cov').addEventListener('change', function(){ st.cov = this.value; st.page = 0; draw(); });
    if(RI.v3) view.querySelector('#rlb-act').addEventListener('change', function(){ st.act = this.value; st.page = 0; draw(); });
    view.querySelector('#rlb-region').addEventListener('change', function(){ st.region = this.value; st.page = 0; draw(); });
    view.addEventListener('change', function(e){ var p = e.target.closest('#rlb-body [data-per]'); if(p){ st.per = +p.value; st.page = 0; draw(); } });
    /* ---------- Add a rate: a new line (activity, unit, region) with its first Low and High, saved as a draft ---------- */
    var RT_UNITS = ['sq ft', 'linear ft', 'each', 'sq yd'];
    var RT_AB = {Flooring:'FL', Painting:'PT', Carpentry:'CP', Cabinets:'CB', Plumbing:'PL', Electrical:'EL', Drywall:'DW'};
    var RT_UB = {'sq ft':'SF', 'linear ft':'LF', each:'EA', 'sq yd':'SY'};
    /* v3 Add a rate (user, Dec 8): What it is and the draft note as in main. The price card holds all the money: what
       the price covers (two one-line choices, Labour only picked to start with, their meanings in one "i"), Low, High
       and Effective in a row, and the product cost beside Source when the price includes the product. Same field ids,
       so the checks are the same. */
    var opt = function(list, cur, lab){ return list.map(function(v){ return '<option value="' + RI.esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + RI.esc(lab ? lab(v) : v) + '</option>'; }).join(''); };
    function addFormV3(){
      return '<form class="rlb-sh-b rlb-addv3" id="rlb-addf" novalidate>' +
        '<section class="rlb-edit"><h3>What it is</h3><div class="rlb-fields">' +
            /* What the rate is for comes first (user, Dec 9): picking the component fills the unit and the trade */
            '<label><span>Item</span><span class="c-select"><select id="ra-comp">' + rtCompOpts('') + '</select></span><small class="err" id="ra-comp-e"></small></label>' +
            '<label><span>Action</span><span class="c-select"><select id="ra-act">' + rtActOpts(st.act === 'all' ? '' : st.act) + '</select></span><small class="err" id="ra-act-e"></small></label>' +
            '<label class="rlb-wide"><span>Activity</span><input class="input" type="text" id="ra-name" placeholder="For example: Vinyl tile floor" autocomplete="off"><small class="err" id="ra-name-e"></small></label>' +
            '<label class="rlb-wide"><span>What it includes</span><input class="input" type="text" id="ra-desc" placeholder="For example: Glue down, with underlayment"></label>' +
            '<label><span>Trade</span><span class="c-select"><select id="ra-trade">' + opt(RT_TRADES, st.trade === 'all' ? 'Flooring' : st.trade) + '</select></span></label>' +
            '<label><span>Code</span><input class="input" type="text" id="ra-code" autocomplete="off" spellcheck="false"><small class="err" id="ra-code-e"></small></label>' +
            '<label><span>Unit</span><span class="c-select"><select id="ra-unit">' + opt(RT_UNITS, st.unit === 'all' ? 'sq ft' : st.unit, function(u){ return u === 'each' ? 'Each' : 'Per ' + u; }) + '</select></span></label>' +
            '<label><span>Region</span><span class="c-select"><select id="ra-region">' + opt(rtRegionNames(), st.region) + '</select></span></label>' +
            '<p class="rlb-wide rlb-uhint" id="ra-unit-h" aria-live="polite"></p><p class="rlb-wide rlb-same" id="ra-known" hidden></p>' +
          '</div><p class="rlb-fixed">' + RI.icon('lock', 'i-sm') + '<span>Unit and region cannot change once the rate is saved.</span></p></section>' +
        /* All the money in one card (user picked option 2, Dec 8): what the price covers, then Low, High and Product cost in
           one row, then Effective and Source. Nothing moves when the choice changes: for Labour only the product cost box is
           switched off ("Not used"). The unit shows once, by the heading */
        '<section class="rlb-edit"><h3>First Low and High <span class="rlb-hunit" id="ra-allow-u">' + rtPer(st.unit === 'all' ? 'sq ft' : st.unit) + '</span></h3>' +
          '<div class="rlb-kindf"><div class="rlb-lt"><span id="ra-kind-h">What the price covers</span>' + rtKindInfo() + '</div>' +
          '<div class="rlb-seg2" role="radiogroup" aria-labelledby="ra-kind-h"><label><input type="radio" name="ra-kind" value="labour" checked><span>Labour only</span></label><label><input type="radio" name="ra-kind" value="installed"><span>Includes the product</span></label></div>' +
          '<small class="err rlb-kerr" id="ra-kind-e"></small></div>' +
          '<div class="rlb-fields rlb-f3">' +
            '<label><span>Low</span><span class="rlb-in"><i>$</i><input class="input" type="number" inputmode="decimal" step="0.05" min="0" id="ra-lo"></span></label>' +
            '<label><span>High</span><span class="rlb-in"><i>$</i><input class="input" type="number" inputmode="decimal" step="0.05" min="0" id="ra-hi"></span></label>' +
            '<div class="rlb-pc is-off" id="ra-allow-w"><span class="rlb-lt"><label for="ra-allow">Product cost</label>' + rtAllowInfo('') + '</span><span class="rlb-in"><i>$</i><input class="input" type="number" inputmode="decimal" step="0.05" min="0" id="ra-allow" placeholder="Not used" disabled></span></div>' +
            '<label class="rlb-feff"><span>Effective</span><input class="input" type="date" id="ra-eff" value="' + rtISO(Date.now()) + '"></label>' +
            '<label class="rlb-fsrc"><span>Source</span><input class="input" type="text" id="ra-src" placeholder="For example: Supplier list, Dec 2026"></label>' +
          '</div><p class="rlb-delta" id="ra-delta" aria-live="polite"></p></section>' +
        '<p class="rlb-replace">' + RI.icon('info', 'i-sm') + '<span>The new rate is saved as a draft and waits in the publish queue. Lines can use it once Sam publishes it.</span></p>' +
      '</form>';
    }
    function addSheet(){
      open = 'add';
      sheet.innerHTML = '<div class="rlb-sh">' +
        '<header class="rlb-sh-h"><button type="button" class="rlb-x" data-close aria-label="Close">' + RI.icon('x') + '</button><div><p class="rlb-code">Rate library &middot; New line</p><h2 id="rlb-h">Add a rate</h2><p class="muted">A new activity, unit and region with its first Low and High.</p></div></header>' +
        (RI.v3 ? addFormV3() :
        '<form class="rlb-sh-b" id="rlb-addf" novalidate>' +
          '<section class="rlb-edit"><h3>What it is</h3><div class="rlb-fields">' +
            '<label class="rlb-wide"><span>Activity</span><input class="input" type="text" id="ra-name" placeholder="For example: Vinyl tile floor" autocomplete="off"><small class="err" id="ra-name-e"></small></label>' +
            '<label class="rlb-wide"><span>What it includes</span><input class="input" type="text" id="ra-desc" placeholder="For example: Glue down, with underlayment"></label>' +
            '<label><span>Trade</span><span class="c-select"><select id="ra-trade">' + opt(RT_TRADES, st.trade === 'all' ? 'Flooring' : st.trade) + '</select></span></label>' +
            '<label><span>Code</span><input class="input" type="text" id="ra-code" autocomplete="off" spellcheck="false"><small class="err" id="ra-code-e"></small></label>' +
            '<label><span>Unit</span><span class="c-select"><select id="ra-unit">' + opt(RT_UNITS, st.unit === 'all' ? 'sq ft' : st.unit, function(u){ return u === 'each' ? 'Each' : 'Per ' + u; }) + '</select></span></label>' +
            '<label><span>Region</span><span class="c-select"><select id="ra-region">' + opt(rtRegionNames(), st.region) + '</select></span></label>' +
          '</div><p class="rlb-fixed">' + RI.icon('lock', 'i-sm') + '<span>Unit and region cannot change once the rate is saved.</span></p></section>' +
          '<section class="rlb-edit"><h3>First Low and High</h3><div class="rlb-fields">' +
            '<label><span>Low</span><span class="rlb-in"><i>$</i><input class="input" type="number" inputmode="decimal" step="0.05" min="0" id="ra-lo"></span></label>' +
            '<label><span>High</span><span class="rlb-in"><i>$</i><input class="input" type="number" inputmode="decimal" step="0.05" min="0" id="ra-hi"></span></label>' +
            '<label class="rlb-wide"><span>Effective date</span><input class="input" type="date" id="ra-eff" value="' + rtISO(Date.now()) + '"></label>' +
            '<label class="rlb-wide"><span>Source</span><input class="input" type="text" id="ra-src" placeholder="For example: Supplier list, Dec 2026"></label>' +
          '</div><p class="rlb-delta" id="ra-delta" aria-live="polite"></p></section>' +
          '<p class="rlb-replace">' + RI.icon('info', 'i-sm') + '<span>The new rate is saved as a draft and waits in the publish queue. Lines can use it once Sam publishes it.</span></p>' +
        '</form>') +

        '<footer class="rlb-sh-f"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="button" class="btn btn-primary" id="ra-save">' + RI.icon('check', 'i-sm') + 'Save as draft</button></footer></div>';
      RI.fillIcons(sheet);
      if(!sheet.open) sheet.showModal();
      var $ = function(id){ return sheet.querySelector('#' + id); }, codeTouched = false;
      function suggest(){ if(codeTouched) return; var w = $('ra-name').value.trim().toUpperCase().replace(/[^A-Z0-9 ]/g, '').split(/\s+/).filter(Boolean);
        $('ra-code').value = w.length ? 'R-' + RT_AB[$('ra-trade').value] + '-' + (w.length > 1 ? w.slice(0, 2).map(function(x){ return x.slice(0, 3); }).join('') : w[0].slice(0, 5)) + '-' + RT_UB[$('ra-unit').value] : ''; }
      function dupe(){ var c = $('ra-code').value.trim().toUpperCase(), g = $('ra-region').value;
        return list.some(function(r){ return r.region === g && (r.code === c || (r.name.toLowerCase() === $('ra-name').value.trim().toLowerCase() && r.unit === $('ra-unit').value)); }); }
      /* v3: a code another region already has is the same activity: its component, action and unit are used and locked */
      function known(){ if(!RI.v3) return null; var c = $('ra-code').value.trim().toUpperCase(), g = $('ra-region').value;
        return c ? list.filter(function(r){ return r.code === c && r.region !== g && r.act; }).sort(function(a, b){ return (b.region === RT_HOME) - (a.region === RT_HOME); })[0] || null : null; }
      function lockKnown(){ if(!RI.v3) return; var k = known(), n = $('ra-known');
        ['ra-comp', 'ra-act', 'ra-unit'].forEach(function(id){ $(id).disabled = !!k; });
        if(k){ $('ra-comp').value = k.comp; $('ra-act').value = k.act; $('ra-unit').value = k.unit; if(RT_TRADES.indexOf(k.trade) > -1) $('ra-trade').value = k.trade; $('ra-allow-u').textContent = rtPer(k.unit); $('ra-comp-e').textContent = ''; $('ra-act-e').textContent = ''; }
        n.hidden = !k; n.innerHTML = k ? RI.icon('pin', 'i-sm') + '<span>This activity exists in the ' + RI.esc(k.region) + ': its item, action and unit are used.</span>' : ''; RI.fillIcons(n); }
      function check(show){
        lockKnown();
        var name = $('ra-name').value.trim(), code = $('ra-code').value.trim(), a = $('ra-lo').value === '' ? null : +$('ra-lo').value, b = $('ra-hi').value === '' ? null : +$('ra-hi').value, msg = '', bad = false;
        $('ra-name-e').textContent = show && !name ? 'Name the activity.' : '';
        $('ra-code-e').textContent = show && !code ? 'Give it a code.' : dupe() ? 'This activity and unit already have a rate in ' + $('ra-region').value + '.' : '';
        if(!name || !code || dupe()) bad = true;
        if(RI.v3){ $('ra-comp-e').textContent = show && !$('ra-comp').value ? 'Choose the item.' : ''; $('ra-act-e').textContent = show && !$('ra-act').value ? 'Choose the action.' : ''; if(!$('ra-comp').value || !$('ra-act').value) bad = true; }
        /* v3: what the price covers is required; the product cost is optional and below the Low */
        var kd = RI.v3 ? sheet.querySelector('input[name=ra-kind]:checked') : null, al = RI.v3 && $('ra-allow').value !== '' ? +$('ra-allow').value : null;
        if(RI.v3){ $('ra-kind-e').textContent = show && !kd ? 'Choose what the price covers.' : ''; if(!kd) bad = true; }
        if(a == null || b == null) msg = 'Enter both a Low and a High.', bad = true;
        else if(a <= 0) msg = 'Low must be more than zero.', bad = true;
        else if(b < a) msg = 'High must be at least Low.', bad = true;
        else if(!$('ra-eff').value) msg = 'Choose the effective date.', bad = true;
        else if(kd && kd.value === 'installed' && al != null && !(al > 0 && al < a)) msg = 'The product in the rate must be more than zero and less than the Low.', bad = true;
        else msg = 'New rate: ' + rtMoney(a) + ' to ' + rtMoney(b) + ' ' + rtPer($('ra-unit').value) + ' in ' + $('ra-region').value + ', effective ' + C.date(rtParse($('ra-eff').value)) + '.';
        $('ra-delta').textContent = msg; $('ra-delta').classList.toggle('bad', bad && a != null && b != null);
        return !bad;
      }
      $('ra-code').addEventListener('input', function(){ codeTouched = true; check(false); });
      ['ra-name', 'ra-trade', 'ra-unit'].forEach(function(id){ $(id).addEventListener('input', function(){ suggest(); check(false); }); $(id).addEventListener('change', function(){ suggest(); check(false); }); });
      ['ra-lo', 'ra-hi', 'ra-eff', 'ra-region', 'ra-src'].concat(RI.v3 ? ['ra-allow'] : []).forEach(function(id){ $(id).addEventListener('input', function(){ check(false); }); $(id).addEventListener('change', function(){ check(false); }); });
      if(RI.v3) $('ra-unit').addEventListener('change', function(){ $('ra-allow-u').textContent = rtPer(this.value); });
      /* v3: the component fills the unit (Inspect is one visit, so Each) and the trade, until they are picked by hand.
         A unit that is not the component's is allowed, with a word that Assemblies cannot use the rate */
      if(RI.v3){
        var unitTouched = false, tradeTouched = false;
        $('ra-unit').addEventListener('change', function(){ unitTouched = true; uHint(); });
        $('ra-trade').addEventListener('change', function(){ tradeTouched = true; });
        var cUnit = function(){ var c = rtComp($('ra-comp').value); return c ? RT_CU[c[3]] || '' : ''; };
        var uHint = function(){ var u = cUnit(), v = $('ra-unit').value, ok = !u || v === u || ($('ra-act').value === 'inspect' && v === 'each');
          $('ra-unit-h').textContent = ok ? '' : 'Assemblies cannot use this rate: in Room templates, ' + rtCompName($('ra-comp').value) + ' is measured ' + rtPer(u) + '.'; };
        var fill = function(){ var c = rtComp($('ra-comp').value), u = $('ra-act').value === 'inspect' ? 'each' : cUnit();
          if(c && !tradeTouched && RT_WT_TRADE[c[2]]) $('ra-trade').value = RT_WT_TRADE[c[2]];
          if(u && !unitTouched){ $('ra-unit').value = u; $('ra-allow-u').textContent = rtPer(u); }
          suggest(); uHint(); check(false); };
        $('ra-comp').addEventListener('change', function(){ $('ra-comp-e').textContent = ''; fill(); });
        $('ra-act').addEventListener('change', function(){ $('ra-act-e').textContent = ''; fill(); });
      }
      /* v3: the product cost box is always there; it is on only for a price that includes the product */
      function pcOn(on){ var w = $('ra-allow-w'), i = $('ra-allow'); w.classList.toggle('is-off', !on); i.disabled = !on; i.placeholder = on ? 'Optional' : 'Not used'; }
      if(RI.v3) sheet.querySelectorAll('input[name=ra-kind]').forEach(function(x){ x.addEventListener('change', function(){ pcOn(x.value === 'installed'); $('ra-kind-e').textContent = ''; check(false); }); });
      sheet.querySelectorAll('[data-close]').forEach(function(b){ b.addEventListener('click', function(){ sheet.close(); }); });
      setTimeout(function(){ $('ra-name').focus(); }, 30);
      $('ra-save').addEventListener('click', function(){
        if(!check(true)){ var f = sheet.querySelector('.err:not(:empty)'); if(f && f.id === 'ra-kind-e') sheet.querySelector('input[name=ra-kind]').focus(); else if(f && /^ra-(comp|act)-e$/.test(f.id)) $(f.id.slice(0, -2)).focus(); else (f ? f.previousElementSibling : $('ra-lo')).focus(); return; }
        var r = {name:$('ra-name').value.trim(), desc:$('ra-desc').value.trim() || 'New activity', unit:$('ra-unit').value, code:$('ra-code').value.trim().toUpperCase(), trade:$('ra-trade').value,
          region:$('ra-region').value, lo:null, hi:null, src:'', v:0, at:Date.now(), added:true};
        var a = +$('ra-lo').value, b = +$('ra-hi').value, e = rtParse($('ra-eff').value), s = $('ra-src').value.trim() || 'Not given';
        var sum = 'New rate ' + rtPer(r.unit) + ' in ' + r.region + ': ' + rtMoney(a) + ' to ' + rtMoney(b) + ', effective ' + C.date(e);
        if(RI.v3){ r.comp = $('ra-comp').value; r.act = $('ra-act').value; sum += '; for: ' + rtForText(r.comp, r.act); }
        if(RI.v3){ var kd = sheet.querySelector('input[name=ra-kind]:checked'); r.basis = kd.value; r.allow = kd.value === 'installed' && $('ra-allow').value !== '' ? +$('ra-allow').value : null;
          sum += '; price covers: ' + (r.basis === 'labour' ? 'labour only' : 'the product' + (r.allow != null ? ', ' + rtMoney(r.allow) + ' ' + rtPer(r.unit) + ' in it' : ', its cost not known')); }
        sheet.close();
        C.askWhy('New rate: ' + r.name, sum, function(why){
          var all = C.get('rates', []); all.push(r); C.set('rates', all); list = all;
          C.addDraft({area:'rates', ref:String(all.length - 1), title:'New rate: ' + r.name + ', ' + r.region, summary:sum, after:{lo:a, hi:b, src:s, eff:e}, why:why});
          RI.toast('New rate saved as a draft. It waits in the publish queue.', 'check'); C.render();
        });
      });
    }
    var addBtn = view.querySelector('#rlb-add'); if(addBtn) addBtn.addEventListener('click', addSheet);
    /* v3: the rates as a CSV file, and a file back in (csvio.js draws the check) */
    if(RI.v3 && C.csv){ var exB = view.querySelector('#rlb-exp'), imB = view.querySelector('#rlb-imp');
      if(exB) exB.addEventListener('click', rtExport);
      if(imB) imB.addEventListener('click', function(){ C.csv.importDialog({title:'Import rates', read:rtRead, save:rtSave, exportCsv:rtExport, done:function(){ C.render(); },
        help:'One row is one rate in one region. A row with the Code and Region of a rate here changes it; any other row adds a new rate. Rates that are not in the file stay as they are. <button type="button" class="linkbtn" data-cio-export>Export the rates</button> to start from the right columns.'}); }); }

    view.addEventListener('click', function(e){
      var s = e.target.closest('[data-s]'); if(s && view.contains(s) && !sheet.contains(s)){ st.s = s.getAttribute('data-s'); st.page = 0; draw(); return; }
      var pg = e.target.closest('#rlb-body [data-pg]'); if(pg && !pg.disabled){ st.page = +pg.getAttribute('data-pg'); draw(); doc.getElementById('rlb-s').scrollIntoView({block:'nearest'}); return; }
      var h = e.target.closest('.rlb-hit'); if(h){ openSheet(+h.getAttribute('data-i')); return; }
      if(e.target.closest('#rgn-start')){ rtStartDialog(st.region, function(){ list = rtList(); draw(); }); return; }
      if(e.target.closest('#rgn-chkall')){ var m = rtChecked(st.region); list = rtList(); RI.toast(m + ' rates marked checked in the ' + st.region + '.', 'check'); draw(); return; }
    });
    var want = C.query().code; draw();
    if(want && RI.v3){ var wr = -1, kn = null; list.forEach(function(r, i){ if(r.code !== want) return; if(r.region === st.region && wr < 0) wr = i; if(!kn || r.region === RT_HOME) kn = r; });
      if(wr > -1) openSheet(wr); else if(kn && canEdit){ addSheet(); var sh = function(id){ return sheet.querySelector('#' + id); };
        sh('ra-code').value = kn.code; sh('ra-name').value = kn.name; sh('ra-desc').value = kn.desc || ''; if(RT_TRADES.indexOf(kn.trade) > -1) sh('ra-trade').value = kn.trade; sh('ra-code').dispatchEvent(new Event('input')); }
      want = null; }
    if(want){ var wi = list.map(function(r){ return r.code; }).indexOf(want); if(wi > -1) openSheet(wi); }
  }, {nav:'rates', perm:'rulebook.view'});

  /* ---------- Regions (Sam's meeting, Nov 2026) ----------
     The US in a few big regions, each a set of states, so opening a new area is filling in its rates, not new work.
     A US tile map shows which state belongs where; each region card says whether it is live, how far its rates are,
     and what to do next: start it from the Midwest's rate list, check the copied rates, go live (Sam only).
     Add a region or Change states moves states between regions; every state is in exactly one. */
  /* A regions copy saved before Nov 30 gets South Central, Mountain West and Pacific (RI.REGIONS_ADDED): their states
     move in from wherever they are, unless that region is live; a region left with no states and not live goes. */
  C.REPAIRS.push(function(){
    var saved = C.get('regions', null); if(!saved || !saved.length || !RI.REGIONS_ADDED) return;
    var add = RI.REGIONS_BASE.filter(function(b){ return RI.REGIONS_ADDED.indexOf(b.key) > -1 && !saved.some(function(g){ return g.key === b.key || g.name === b.name; }); });
    if(!add.length) return;
    add.forEach(function(b){
      var mine = b.states.filter(function(c){ var from = saved.filter(function(g){ return g.states.indexOf(c) > -1; })[0]; return !from || !from.live; });
      saved.forEach(function(g){ if(!g.live) g.states = g.states.filter(function(c){ return mine.indexOf(c) < 0; }); });
      saved.push({key:b.key, name:b.name, states:mine});
    });
    saved = saved.filter(function(g){ return g.live || g.states.length; });
    var order = RI.REGIONS_BASE.map(function(b){ return b.key; });
    saved.sort(function(a, b){ var i = order.indexOf(a.key), j = order.indexOf(b.key); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
    C.set('regions', saved);
  });
  /* v3 (user, Dec 9): which activities the live assemblies use have a checked price in a region; the rest show "Not priced
     yet" there. Read from the assembly library (asmlib.js, C.asmLinkedCodes) */
  function rgnCover(g){ if(!RI.v3 || !C.asmLinkedCodes) return null; var used = C.asmLinkedCodes(), codes = Object.keys(used), all = rtList();
    var miss = codes.filter(function(c){ return !all.some(function(r){ return r.code === c && r.region === g.name && r.chk !== false && r.lo != null; }); });
    var nameOf = function(c){ var r = all.filter(function(x){ return x.code === c && x.region === RT_HOME; })[0] || all.filter(function(x){ return x.code === c; })[0]; return r ? r.name : c; };
    return {n:codes.length, miss:miss, names:miss.map(nameOf)}; }
  function rgnStats(g){
    var rows = rtList().filter(function(r){ return r.region === g.name && rtVis(r); });
    var unchk = rows.filter(function(r){ return r.chk === false; }).length, none = rows.filter(function(r){ return r.lo == null; }).length;
    return {n:rows.length, unchk:unchk, none:none, priced:rows.length - none, state:g.live ? 'live' : !rows.length ? 'new' : (unchk || rows.length === none) ? 'check' : 'ready'};
  }
  C.route('/regions', function(view){
    var regs = RI.regions(), isSam = C.can('publish'), canEdit = C.can('pricing.edit'), want = C.query().r;
    var sel = (regs.filter(function(g){ return g.key === want; })[0] || regs.filter(function(g){ return g.name === RT_HOME; })[0] || regs[0]).key;
    var home = rtList().filter(function(r){ return r.region === RT_HOME && rtVis(r); }).length;
    function save(){ C.set('regions', regs); }
    view.innerHTML = C.page({kicker:'Pricing', title:'Regions', sub:'The US in a few big regions. A house is priced with the rates of the region its state is in. Opening a new area means filling in its rates, then Sam turns it on.',
      actions:isSam ? '<button type="button" class="btn btn-primary" id="rgn-add">' + RI.icon('plus', 'i-sm') + 'Add a region</button>' : '',
      body:'<div class="rgn-layout"><section class="rgn-mapc" aria-label="Map of the regions"><header class="rgn-mh"><b>United States</b><span id="rgn-sum"></span></header><div class="rgn-map" id="rgn-map"></div><div class="rgn-legend" id="rgn-key"></div></section><div class="rgn-cards" id="rgn-cards"></div></div>' +
        '<div class="c-mt">' + C.note('A sample setup. Houses in a region that is not live can be saved but are not priced; the homeowner sees that we do not price their area yet. Every state belongs to exactly one region.') + '</div>'});
    function stLbl(x, g){
      return x.state === 'live' ? '<span class="lb lb-pub">Live</span>' : x.state === 'new' ? '<span class="lb lb-off">Not started</span>' : x.state === 'check' ? '<span class="lb lb-draft">Checking rates</span>' : '<span class="lb rgn-lb-ready">Ready to go live</span>';
    }
    function card(g){
      var x = rgnStats(g), on = g.key === sel, names = g.states.map(function(c){ return RI.STATES[c] || c; });
      var done = x.n - x.unchk, pct = x.n ? Math.round(done / x.n * 100) : 0;
      var next = x.state === 'live' ? '<a class="btn btn-secondary btn-sm" href="#/rates?region=' + encodeURIComponent(g.name) + '">' + RI.icon('file', 'i-sm') + 'Open its rates</a>'
        : x.state === 'new' ? (canEdit ? '<button type="button" class="btn btn-primary btn-sm" data-start="' + g.key + '">' + RI.icon('plus', 'i-sm') + 'Start this region</button>' : '')
        : '<a class="btn btn-secondary btn-sm" href="#/rates?region=' + encodeURIComponent(g.name) + '">' + RI.icon('file', 'i-sm') + (x.unchk ? 'Check its rates' : 'Open its rates') + '</a>' +
          (isSam ? '<button type="button" class="btn btn-primary btn-sm" data-live="' + g.key + '"' + (x.state === 'check' ? ' disabled' : '') + '>' + RI.icon('check', 'i-sm') + 'Go live</button>' : '');
      return '<article class="rgn-card' + (on ? ' is-on' : '') + '" data-sel="' + g.key + '">' +
        '<header><button type="button" class="rgn-pick" data-sel="' + g.key + '" aria-pressed="' + on + '"><b>' + RI.esc(g.name) + '</b><small>' + g.states.length + ' state' + (g.states.length === 1 ? '' : 's') + '</small></button>' + stLbl(x, g) + '</header>' +
        '<p class="rgn-states" title="' + RI.esc(names.join(', ')) + '">' + (names.length ? RI.esc(names.slice(0, 4).join(', ')) + (names.length > 4 ? ' and ' + (names.length - 4) + ' more' : '') : 'No states') + '</p>' +
        (x.state === 'live' ? '<p class="rgn-line">' + x.n + ' rates' + (x.none ? ', ' + x.none + ' with no rate yet (shown as not priced)' : '') + '. Houses in its states are priced.</p>'
          : x.state === 'new' ? '<p class="rgn-line">No rates yet. Houses here are saved but not priced.</p>'
          : '<div class="rgn-prog"><span class="rgn-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span><span>' + done + ' of ' + x.n + ' rates checked' + (x.unchk ? '' : x.priced ? ' &middot; Sam can turn it on' : ' &middot; no Low and High yet') + '</span></div>') +
        (function(){ var cv = rgnCover(g); if(!cv || !cv.n) return ''; return '<p class="rgn-cov' + (cv.miss.length ? ' is-miss' : '') + '">' + RI.icon(cv.miss.length ? 'warn' : 'check', 'i-sm') + '<span><b>Assemblies: ' + (cv.miss.length ? (cv.n - cv.miss.length) + ' of ' + cv.n + ' activities priced.' : 'all ' + cv.n + ' activities priced.') + '</b>' +
          (cv.miss.length ? ' No price yet: ' + RI.esc(cv.names.slice(0, 3).join(', ')) + (cv.names.length > 3 ? ' and ' + (cv.names.length - 3) + ' more' : '') + '. <a href="#/rates?region=' + encodeURIComponent(g.name) + '">Open its rates</a>' : '') + '</span></p>'; })() +
        '<footer>' + next + (isSam ? '<button type="button" class="linkbtn small" data-edit="' + g.key + '">Change states</button>' : '') + '</footer></article>';
    }
    /* The map: every state in its real shape (RI.USMAP, usmap.js). The colour says where a region stands: green live,
       sage ready to go live, bronze while its rates are checked, hatched not started. Thick white lines part the regions,
       thin ones the states. Each region carries a name tag with a status dot; the chosen region is outlined in Deep
       Forest, filled in the deep shade of its status and shows its state codes. Alaska and Hawaii sit as insets. */
    var RGN_ST = {live:'Live', ready:'Ready to go live', check:'Checking rates', 'new':'Not started'};
    function map(){
      var M = RI.USMAP, host = doc.getElementById('rgn-map'); if(!M){ host.innerHTML = ''; return; }
      var stat = {}, cnt = {live:0, ready:0, check:0, 'new':0}, chosen = null;
      regs.forEach(function(g){ var x = rgnStats(g).state; stat[g.key] = x; cnt[x]++; if(g.key === sel) chosen = g; });
      /* the chosen region last, so its outline sits on top */
      var order = regs.filter(function(g){ return g.key !== sel; }).concat(chosen ? [chosen] : []), shapes = '', pins = '';
      order.forEach(function(g){
        var cs = g.states.filter(function(c){ return M.s[c]; }), st = stat[g.key], on = g.key === sel;
        shapes += '<g class="rgn-g st-' + st + (on ? ' is-on' : '') + '" data-g="' + g.key + '">' +
          cs.map(function(c){ return '<path class="rgn-e" d="' + M.s[c].d + '"/>'; }).join('') +
          cs.map(function(c){ return '<path class="rgn-s" d="' + M.s[c].d + '" data-sel="' + g.key + '"><title>' + RI.esc((RI.STATES[c] || c) + ', ' + g.name + ': ' + RGN_ST[st].toLowerCase()) + '</title></path>'; }).join('') +
          (on ? cs.filter(function(c){ return M.s[c].a > 900; }).map(function(c){ return '<text class="rgn-code" x="' + M.s[c].c[0] + '" y="' + M.s[c].c[1] + '">' + c + '</text>'; }).join('') : '') + '</g>';
        /* the name tag sits at the middle of the region's mainland states, weighted by size */
        var pts = cs.filter(function(c){ return c !== 'AK' && c !== 'HI'; }); if(!pts.length) pts = cs; if(!pts.length) return;
        var w = 0, x = 0, y = 0; pts.forEach(function(c){ var t = M.s[c], a = Math.sqrt(t.a); w += a; x += t.c[0] * a; y += t.c[1] * a; });
        x /= w; y /= w; if(on) y = Math.max(16, Math.min.apply(null, pts.map(function(c){ return M.s[c].c[1]; })) - 34); /* above the codes */
        pins += '<button type="button" class="rgn-pin st-' + st + (on ? ' is-on' : '') + '" style="left:' + (x / M.w * 100).toFixed(2) + '%;top:' + (y / M.h * 100).toFixed(2) + '%" data-sel="' + g.key + '" aria-label="' + RI.esc(g.name + ', ' + RGN_ST[st]) + '"><span class="d" aria-hidden="true"></span>' + RI.esc(g.name) + '</button>';
      });
      host.innerHTML = '<svg viewBox="0 0 ' + M.w + ' ' + M.h + '" role="img" aria-label="Map of the US regions' + (chosen ? ', ' + RI.esc(chosen.name) + ' chosen' : '') + '">' +
        '<defs><pattern id="rgn-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#F3EEE5"/><rect width="3" height="9" fill="#DED2BF"/></pattern>' +
        '<pattern id="rgn-hatch-on" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#E6DBC9"/><rect width="3" height="9" fill="#C3AF92"/></pattern></defs>' + shapes + '</svg>' + pins;
      var regsN = regs.filter(function(g){ return g.states.length; }).length, statesN = regs.reduce(function(n, g){ return n + g.states.length; }, 0);
      doc.getElementById('rgn-sum').textContent = statesN + ' states in ' + regsN + ' regions';
      doc.getElementById('rgn-key').innerHTML = '<ul>' + ['live', 'ready', 'check', 'new'].filter(function(k){ return cnt[k] || k === 'live' || k === 'new'; }).map(function(k){
          return '<li><svg class="rgn-sw" viewBox="0 0 16 16" aria-hidden="true"><rect class="sw-' + k + '" width="16" height="16" rx="3"/></svg>' + RGN_ST[k] + '<b>' + cnt[k] + '</b></li>'; }).join('') + '</ul>' +
        '<p>' + (chosen ? '<span class="rgn-ol" aria-hidden="true"></span><b>' + RI.esc(chosen.name) + '</b> chosen &middot; ' + chosen.states.length + ' states' : '') + '<span class="rgn-tip">Tap a region on the map or a card</span></p>';
    }
    function draw(){ doc.getElementById('rgn-cards').innerHTML = regs.map(card).join(''); map(); RI.fillIcons(view); }
    /* Add a region, or change a region's states: one dialog. A state moves out of the region it was in. */
    function editRegion(key){
      var g = key ? regs.filter(function(x){ return x.key === key; })[0] : null, pick = {};
      (g ? g.states : []).forEach(function(c){ pick[c] = true; });
      var d = C.dialog(g ? 'Change the states of the ' + g.name : 'Add a region',
        '<label class="rgn-f"><span>Name</span><input class="input" id="rgn-name" value="' + RI.esc(g ? g.name : '') + '" placeholder="For example: Pacific Northwest" autocomplete="off"><small class="err" id="rgn-name-e"></small></label>' +
        '<p class="rgn-f-h">States <span class="muted" id="rgn-n"></span></p><div class="rgn-chips" id="rgn-chips">' +
          regs.map(function(r){ return '<fieldset><legend>' + RI.esc(r.name) + (r.live ? ' <span class="lb lb-pub">Live</span>' : '') + '</legend>' + r.states.slice().sort().map(function(c){ return '<label class="rgn-chip"><input type="checkbox" value="' + c + '"' + (pick[c] ? ' checked' : '') + '><span>' + c + '</span></label>'; }).join('') + '</fieldset>'; }).join('') +
        '</div><p class="rgn-warn" id="rgn-warn" aria-live="polite"></p>' +
        '<div class="cta-row" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" id="rgn-save">' + RI.icon('check', 'i-sm') + (g ? 'Save the states' : 'Add the region') + '</button></div>', {wide:true});
      function chosen(){ return [].slice.call(d.querySelectorAll('#rgn-chips input:checked')).map(function(x){ return x.value; }); }
      function warn(){
        var cs = chosen(), moved = {}, w = [];
        cs.forEach(function(c){ var o = RI.regions().filter(function(r){ return r.states.indexOf(c) > -1; })[0]; if(o && (!g || o.key !== g.key)) (moved[o.name] = moved[o.name] || {live:o.live, s:[]}).s.push(c); });
        Object.keys(moved).forEach(function(n){ var m = moved[n]; w.push(m.s.join(', ') + ' move' + (m.s.length === 1 ? 's' : '') + ' out of the ' + n + (m.live ? ', which is live. Houses there are priced with this region\'s rates once it goes live; until then they are not priced.' : '.')); });
        d.querySelector('#rgn-n').textContent = cs.length + ' chosen'; d.querySelector('#rgn-warn').textContent = w.join(' ');
      }
      d.addEventListener('change', warn); warn();
      d.querySelector('#rgn-save').addEventListener('click', function(){
        var name = d.querySelector('#rgn-name').value.trim().replace(/\s+/g, ' '), cs = chosen(), e = d.querySelector('#rgn-name-e');
        var clash = regs.some(function(r){ return r.name.toLowerCase() === name.toLowerCase() && (!g || r.key !== g.key); });
        e.textContent = !name ? 'Name the region.' : clash ? 'There is already a region with this name.' : !cs.length ? 'Choose at least one state.' : '';
        if(e.textContent){ d.querySelector('#rgn-name').focus(); return; }
        regs.forEach(function(r){ if(!g || r.key !== g.key) r.states = r.states.filter(function(c){ return cs.indexOf(c) < 0; }); });
        if(g){
          if(g.name !== name){ var all = rtList(); all.forEach(function(r){ if(r.region === g.name) r.region = name; }); C.set('rates', all); }
          C.log('Region changed', name + ': ' + cs.length + ' states' + (g.name !== name ? ' (was ' + g.name + ')' : ''), '', 'rates');
          g.name = name; g.states = cs; sel = g.key;
        } else {
          var k = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'region'; while(regs.some(function(r){ return r.key === k; })) k += '-2';
          regs.push({key:k, name:name, states:cs}); sel = k; C.log('Region added', name + ': ' + cs.length + ' states, not live', '', 'rates');
        }
        save(); d.close(); RI.toast(g ? name + ' saved.' : name + ' added. Start it with the ' + RT_HOME + ' rates.', 'check'); draw();
      });
    }
    view.addEventListener('mouseover', function(e){ var x = e.target.closest('.rgn-s'); view.querySelectorAll('.rgn-g.is-hov').forEach(function(g){ if(!x || g !== x.parentNode) g.classList.remove('is-hov'); }); if(x) x.parentNode.classList.add('is-hov'); });
    view.addEventListener('mouseleave', function(){ view.querySelectorAll('.rgn-g.is-hov').forEach(function(g){ g.classList.remove('is-hov'); }); });
    view.addEventListener('click', function(e){
      var st = e.target.closest('[data-start]'); if(st){ var g1 = regs.filter(function(x){ return x.key === st.getAttribute('data-start'); })[0]; rtStartDialog(g1.name, function(){ sel = g1.key; draw(); }); return; }
      var lv = e.target.closest('[data-live]'); if(lv && !lv.disabled){ var g2 = regs.filter(function(x){ return x.key === lv.getAttribute('data-live'); })[0];
        var cv2 = rgnCover(g2), gap = cv2 && cv2.miss.length ? ' ' + cv2.miss.length + (cv2.miss.length === 1 ? ' activity used by assemblies has' : ' activities used by assemblies have') + ' no price here: those lines show Not priced yet until they get one.' : '';
        C.confirm('Turn on the ' + g2.name + '?', 'Houses in its ' + g2.states.length + ' states are priced with its rates from now on. You can change any rate later through the publish queue.' + gap, 'Go live', function(){ g2.live = true; save(); var all = rtList(); all.forEach(function(r){ if(r.region === g2.name && r.lo != null && !r.v){ r.v = 1; r.at = Date.now(); } }); C.set('rates', all); C.log('Region live', g2.name + ': ' + g2.states.length + ' states priced from now on', '', 'rates'); RI.toast(g2.name + ' is live.', 'check'); draw(); }); return; }
      var ed = e.target.closest('[data-edit]'); if(ed){ editRegion(ed.getAttribute('data-edit')); return; }
      if(e.target.closest('#rgn-add')){ editRegion(null); return; }
      var s2 = e.target.closest('[data-sel]'); if(s2 && s2.getAttribute('data-sel')){ sel = s2.getAttribute('data-sel'); draw(); }
    });
    draw();
  }, {nav:'regions', perm:'rulebook.view'});

  /* ---------- Check results ---------- */
  C.route('/checks', function(view){
    var lines = []; A.all().forEach(function(h){ var m = C.model(h); if(m) m.lines.forEach(function(l){ if(l.pass < 7){ l.h = h; l.fail = l.checks.indexOf(false); lines.push(l); } }); });
    var total = 0; A.all().forEach(function(h){ var m = C.model(h); if(m) total += m.lines.length; });
    var qck = C.query().ck, st = {ck:qck != null && C.CHECKS[+qck] ? String(+qck) : 'all'};
    var by = C.CHECKS.map(function(c, i){ return lines.filter(function(l){ return l.fail === i; }).length; });
    view.innerHTML = C.page({kicker:'Quality', title:'Check results', sub:'No line shows a price until it passes seven checks. A failed check never becomes a number: the line shows why, and the rest of the house is still priced.',
      body:'<div class="ck-sum">' + C.CHECKS.map(function(c, i){ return '<button type="button" class="ck-s' + (by[i] ? ' has' : '') + '" data-ck="' + i + '" aria-pressed="' + (String(i) === st.ck) + '"><span class="ck-i">' + (i + 1) + '</span><b>' + c[0] + '</b><span class="ck-c">' + (by[i] ? by[i] + ' held' : 'All pass') + '</span><small>' + (i >= 4 ? 'Visible to admin only' : 'The user sees the reason') + '</small></button>'; }).join('') + '</div>' +
        '<p class="ck-tot"><span><b>' + (total - lines.length) + ' of ' + total + '</b> lines across ' + A.all().filter(function(h){ return A.status(h) !== 'draft'; }).length + ' runs passed all seven checks.</span> <button type="button" class="linkbtn small" id="ck-all"' + (st.ck === 'all' ? ' hidden' : '') + '>Show all held lines</button></p><div id="ck-list"></div>'});
    function draw(){
      var rows = lines.filter(function(l){ return st.ck === 'all' || l.fail === +st.ck; });
      doc.getElementById('ck-list').innerHTML = C.table({empty:'No held lines for this check.', cols:[{label:'Line'},{label:'House'},{label:'Failed check'},{label:'What the user sees'},{label:'What would settle it'}],
        rows:rows.map(function(l){ var adm = l.fail >= 4; return {attr:'data-go="#/houses/' + l.h.id + '/tree?line=' + encodeURIComponent(l.id) + '" tabindex="0" role="link"', cells:['<span class="c-cmp"><code>' + l.code + '</code><span><b>' + RI.esc(l.item.name) + '</b><small>' + RI.esc(l.room) + '</small></span></span>', RI.esc(A.addr(l.h)), '<span class="ck-f">' + (l.fail + 1) + '. ' + C.CHECKS[l.fail][0] + '</span>', adm ? '<span class="rel rel-part">Held</span><small class="muted"> admin only</small>' : '<span class="rel rel-part">' + C.whyHeld(l) + '</span>', RI.esc(l.fail === 1 ? (l.item.fix || 'A typed size for the room') : l.fail === 2 ? 'A photo of the ' + l.item.name.toLowerCase() : l.fail === 5 ? 'Resolve the dependency in the tree' : 'Review in the tree')]}; })});
      RI.fillIcons(doc.getElementById('ck-list'));
    }
    view.addEventListener('click', function(e){
      var b = e.target.closest('[data-ck]'); if(b){ var on = b.getAttribute('aria-pressed') === 'true'; view.querySelectorAll('[data-ck]').forEach(function(x){ x.setAttribute('aria-pressed', 'false'); }); st.ck = on ? 'all' : b.getAttribute('data-ck'); if(!on) b.setAttribute('aria-pressed', 'true'); doc.getElementById('ck-all').hidden = st.ck === 'all'; draw(); return; }
      if(e.target.closest('#ck-all')){ st.ck = 'all'; view.querySelectorAll('[data-ck]').forEach(function(x){ x.setAttribute('aria-pressed', 'false'); }); e.target.hidden = true; draw(); return; }
      var r = e.target.closest('[data-go]'); if(r) C.go(r.getAttribute('data-go'));
    });
    draw();
  }, {nav:'checks', perm:'houses.view'});
})();
