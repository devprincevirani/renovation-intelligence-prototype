/* Console: Rulebook > Assemblies (Dec 7, 2026; from the "System Architecture & End-to-End UI Flow" PDF, fitted to the docs).
   One assembly = one installed job: the work from a scope preset, one labour rate, and the product each goal uses. It links
   what Room templates, Rates and Products already hold, so nothing is typed twice.
   Kept from the docs: Low and High only; one cost owner; a goal can pick a different job (PROJECT.md CORE-06); a rate is
   either labour (a product is added) or all-in (nothing added), never both. A rate fits only its own component and unit,
   and the rate decides which products fit.
   States: Set up (never published) > In the publish queue (area "assemblies", Sam back-tests and publishes) > Live. Editing a
   live one keeps a working copy with a save bar; Save as draft puts the next version in the queue. Sample data. */
(function(){
  var RI = window.RI, C = RI.Con, doc = document, DAY = 86400000, now = Date.now(), esc = RI.esc;
  if(!RI.v2) return;   /* v2 only (?v2=1): without it the console has no Assemblies */
  var TN = {E:'Essential', S:'Standard', P:'Premium'};
  var STAGES = [['Set up', 'The job, its rate and a product for each goal'], ['In the publish queue', 'Sam back-tests it and checks local costs, then publishes'], ['Live', 'Prices homeowners\' houses']];
  var UNIT = {SF:'sq ft', LF:'linear ft', EA:'each', Sets:'sets'};
  /* Work types and components come from Room templates (reasoning.js: C.WORK, C.CATALOG, and the templates in "rtpl").
     An assembly keeps the component's catalog key; its name, work type, unit and rooms are read from there each time.
     Mechanicals (SY) are guidance only, never priced, so they are left out. */
  var WT = {}; Object.keys(C.WORK || {}).forEach(function(k){ if(k !== 'SY') WT[k] = C.WORK[k]; });
  var cat = function(k){ return (C.CATALOG || {})[k] || ['', k || '', '', 'EA']; };
  var compName = function(k){ return cat(k)[1]; };
  var compShort = function(k){ return compName(k).split(',')[0]; };
  var cs = function(k){ return compShort(k).toLowerCase(); };
  var compLabel = function(k){ var x = cat(k); return (x[0] && x[0].indexOf(' ') < 0 ? x[0] + ' ' : '') + x[1]; };
  var compWT = function(k){ return cat(k)[2]; };
  var compUnit = function(k){ return cat(k)[3] || 'EA'; };
  var compRooms = function(k){ var t = C.get('rtpl', {}) || {}; return Object.keys(t).filter(function(r){ return (t[r].items || []).some(function(x){ return x.k === k; }); }).map(function(r){ return t[r].name; }); };
  /* The components an assembly can be for: only those in at least one room template (user, Dec 9), so no assembly is
     made for a part no room has. Adding a component to a room template in Room templates makes it show here */
  var inTemplates = function(){ var t = C.get('rtpl', {}) || {}, s = {}; Object.keys(t).forEach(function(r){ (t[r].items || []).forEach(function(x){ s[x.k] = 1; }); }); return s; };
  var compsOf = function(wt){ var used = inTemplates(); return Object.keys(C.CATALOG || {}).filter(function(k){ return C.CATALOG[k][2] === wt && C.CATALOG[k][3] && used[k]; }); };
  var TRADE_OF = {FL:'Flooring', PT:'Painting', CB:'Cabinets and counters', CT:'Cabinets and counters', TR:'Doors and trim', PL:'Plumbing', BA:'Bathroom', EL:'Electrical', AP:'Appliances', EX:'Exterior', BS:'Basement'};
  var tradeOf = function(a){ return TRADE_OF[compWT(a.comp)] || 'Other'; };
  var qtyFor = function(k){ var u = compUnit(k); return u === 'SF' ? '1.0 × ' + cs(k) + ' area' : u === 'LF' ? '1.0 × ' + cs(k) + ' length' : '1 per ' + cs(k); };
  /* Older saved assemblies named the component; map those names to the catalog keys */
  var NAME2KEY = {'Floor':'floor', 'Interior walls':'walls', 'Ceilings':'ceil', 'Cabinets':'cab', 'Countertops':'ctop', 'Backsplash':'bspl', 'Baseboards':'tr04', 'Interior doors':'tr01', 'Faucet':'fauc', 'Toilet':'ba05', 'Tub and surround':'ba09', 'Switches and receptacles':'dev'};
  var keyOf = function(c){ return (C.CATALOG || {})[c] ? c : NAME2KEY[c] || c; };
  /* Rates come from the Rates screen (Pricing > Rates, pricing.js), Midwest, so a published change shows here at once
     (user, Dec 8). Assemblies keeps only what the Rates screen does not hold: the component a rate is for (RC), the kind
     of product it takes (RK), and whether it is all-in: materials included, so no product is added (ALLIN).
     v3 (?v=3, user Dec 8): the rate itself says what its price covers (C.rateBasis, pricing.js), so ALLIN is not read.
     The kind is 'labour' (the product is added), 'allin' (includes the product, its cost not known: no product) or
     'allow' (includes a product whose cost is known: each goal's product replaces it, labour is the rate minus it). */
  var ALLIN = {'R-FL-HWR-SF':1, 'R-CB-CTL-LF':1, 'R-CP-BASE-LF':1, 'R-PL-VAN-EA':1, 'R-CP-EXD-EA':1, 'R-DW-PATCH-EA':1};
  function RT(){
    var o = {}; ((C.ratesAll ? C.ratesAll() : C.get('rates', [])) || []).forEach(function(r){
      if(!r.code || r.region !== 'Midwest') return;
      var b = RI.v3 && C.rateBasis ? C.rateBasis(r) : null;
      o[r.code] = [r.name, r.desc || '', r.lo, r.hi, r.unit, r.v || 0, b ? (b.basis === 'labour' ? 'labour' : b.allow == null ? 'allin' : 'allow') : ALLIN[r.code] ? 'allin' : 'labour', b ? b.allow : null]; });
    return o;
  }
  /* The "i" with its explanation in a tooltip ([data-hint], people.js) */
  function hint(title, text){ return '<span class="rl-cus asm-i" tabindex="0" role="img" data-hint-title="' + esc(title) + '" data-hint="' + esc(text) + '" aria-label="' + esc(title + ': ' + text) + '">' + RI.icon('info', 'i-sm') + '</span>'; }
  /* Priced by a rate that holds the product and no product cost: it takes no product */
  function isAllin(a){ var r = rateOf(a); return r ? r.basis === 'allin' : !!a.allin; }
  var GOAL_HINT = 'A goal can change the work, not only the product: where a goal picks another job, that job\'s page holds its product.';
  var PROD = function(name, price, per, img){ return {name:name, price:price, per:per, img:img || ''}; };
  /* The sample library. prods: one product per goal, or {use:'A-..'} when that goal picks another job */
  var ASM = [
    {code:'A-FL-TILE-SF', name:'Tile floor installation', trade:'Flooring', comp:'floor', preset:'SW-TL-001', rate:'R-FL-TILE-SF', qty:'1.0 × floor area', waste:10, swap:true, step:5, v:3, at:now - 6 * DAY, by:'Sam',
      rooms:['Kitchen', 'Primary bathroom', 'Secondary bathroom', 'Half bathroom', 'Laundry', 'Mudroom'], desc:'New ceramic or porcelain tile on the floor, set in thinset and grouted.',
      prods:{E:{use:'A-FL-VNL-SF'}, S:PROD('12 by 12 in ceramic, matte', 2.4, 'sq ft'), P:PROD('12 by 24 in porcelain', 6.5, 'sq ft', 'products/p1111.jpg')},
      extras:[['Thinset mortar', '0.08 bag per sq ft', 'in'], ['Sanded grout', '0.15 lb per sq ft', 'in'], ['Cement backer board', '1.0 × sq ft, only over a wood subfloor', 'cond'], ['Removing the old floor', 'Owned by Floor demolition', 'out']],
      owner:'Flooring', inc:['Prep and level the subfloor', 'Thinset, tile and grout', 'Transitions at the doorways', 'Clean-up'], exc:['Moving appliances', 'Subfloor rot found when opened', 'Baseboards (Doors and trim)']},
    {code:'A-FL-LVP-SF', name:'LVP floor installation', trade:'Flooring', comp:'floor', preset:'SW-FL-001', rate:'R-FL-LVP-SF', qty:'1.0 × floor area', waste:8, swap:true, step:4, v:2, at:now - 12 * DAY, by:'Sam',
      rooms:['Kitchen', 'Living room', 'Family room', 'Dining room', 'Bedroom', 'Office', 'Hallway', 'Basement'], desc:'Remove the old floor covering and lay new luxury vinyl plank.',
      prods:{E:PROD('Oak-look LVP, 6 in plank', 2.6, 'sq ft'), S:PROD('Oak-look LVP, 7 in plank', 3.8, 'sq ft'), P:{use:'A-FL-TILE-SF'}},
      extras:[['Underlayment', '1.0 × sq ft', 'in'], ['Transition strips', 'One per doorway', 'in']], owner:'Flooring', inc:['Remove carpet or vinyl', 'Underlayment and plank', 'Transitions'], exc:['Stairs', 'Baseboards (Doors and trim)']},
    {code:'A-FL-VNL-SF', name:'Sheet vinyl replacement', trade:'Flooring', comp:'floor', preset:'SW-FL-001', rate:'', qty:'1.0 × floor area', waste:10, swap:false, step:1, v:0, draft:true, at:now - 2 * DAY, by:'Dana Reyes',
      rooms:['Kitchen', 'Laundry', 'Half bathroom'], desc:'Take up the old sheet vinyl and put down new.', prods:{E:PROD('Sheet vinyl, basic', 2.2, 'sq ft', 'products/p1109.jpg'), S:{use:'A-FL-LVP-SF'}, P:{use:'A-FL-TILE-SF'}},
      extras:[], owner:'Flooring', inc:['Remove old sheet vinyl', 'New sheet vinyl, glued'], exc:['Subfloor repair']},
    {code:'A-FL-CPT-SF', name:'Carpet installation', trade:'Flooring', comp:'floor', preset:'SW-FL-001', rate:'R-FL-CPT-SF', qty:'1.0 × floor area', waste:12, swap:true, step:3, v:1, at:now - 20 * DAY, by:'Sam',
      rooms:['Bedroom', 'Family room', 'Basement'], desc:'New pad and carpet, stretched in.', prods:{E:PROD('Polyester carpet, 30 oz', 1.9, 'sq ft'), S:PROD('Nylon carpet, 40 oz', 3.1, 'sq ft'), P:PROD('Wool-blend carpet', 6.2, 'sq ft')},
      extras:[['Pad', '1.0 × sq ft', 'in'], ['Tack strip', 'Edges of the room', 'in']], owner:'Flooring', inc:['Remove old carpet and pad', 'New pad and carpet'], exc:['Furniture moving']},
    {code:'A-FL-HWR-SF', name:'Hardwood refinishing', trade:'Flooring', comp:'floor', preset:'SW-FL-001', rate:'R-FL-HWR-SF', qty:'1.0 × floor area', waste:0, swap:false, step:4, v:4, at:now - 9 * DAY, by:'Sam',
      rooms:['Living room', 'Dining room', 'Bedroom', 'Hallway'], desc:'Sand the wood floor back and apply a new finish.', prods:{}, allin:true,
      extras:[], owner:'Flooring', inc:['Sand, stain if chosen, two coats'], exc:['Board replacement']},
    {code:'A-PT-WALL-SF', name:'Interior wall painting', trade:'Painting', comp:'walls', preset:'SW-PT-001', rate:'R-PT-WALL-SF', qty:'1.0 × wall area', waste:5, swap:true, step:5, v:4, at:now - 4 * DAY, by:'Sam',
      rooms:null, desc:'Two coats on the walls, normal prep.', prods:{E:PROD('Contractor flat, white', 28, 'gallon'), S:PROD('Low-VOC eggshell', 48, 'gallon', 'products/p1131.jpg'), P:PROD('Premium scrubbable matte', 72, 'gallon', 'products/p1132.jpg')},
      extras:[['Primer on patches', 'Spot prime only', 'in'], ['Drywall repair', 'Owned by Drywall repair', 'out']], owner:'Painting', inc:['Patch nail holes', 'Two coats'], exc:['Drywall repair', 'Trim and doors (own job)']},
    {code:'A-PT-CEIL-SF', name:'Ceiling painting', trade:'Painting', comp:'ceil', preset:'SW-PT-001', rate:'R-PT-CEIL-SF', qty:'1.0 × ceiling area', waste:5, swap:false, step:3, v:2, at:now - 15 * DAY, by:'Marcus Hill',
      rooms:null, desc:'Flat white on the ceiling over primer.', prods:{E:PROD('Ceiling flat, white', 32, 'gallon'), S:PROD('Ceiling flat, white', 32, 'gallon'), P:PROD('Stain-blocking ceiling flat', 52, 'gallon')},
      extras:[], owner:'Painting', inc:['Primer where stained', 'One finish coat'], exc:['Popcorn removal']},
    {code:'A-CB-REF-LF', name:'Cabinet refinishing', trade:'Cabinets and counters', comp:'cab', preset:'SW-CB-002', rate:'R-CB-REF-LF', qty:'1.0 × cabinet run', waste:0, swap:true, step:4, v:2, at:now - 8 * DAY, by:'Sam',
      rooms:['Kitchen', 'Laundry'], desc:'Refinish the fronts and boxes and fit new pulls.', prods:{E:{use:''}, S:PROD('Satin brass pull, 5 in', 9, 'each'), P:{use:'A-CB-INST-LF'}},
      extras:[['Bonding primer', 'In the rate', 'in']], owner:'Cabinets', inc:['Protect, degrease, sand, prime', 'Two finish coats', 'New pulls'], exc:['Hidden damage', 'Countertops (own job)']},
    {code:'A-CB-INST-LF', name:'Cabinet installation and hardware', trade:'Cabinets and counters', comp:'cab', preset:'SW-CB-001', rate:'', qty:'1.0 × cabinet run', waste:0, swap:true, step:2, v:0, draft:true, at:now - 1 * DAY, by:'Dana Reyes',
      rooms:['Kitchen', 'Laundry'], desc:'New base and wall cabinets, set level, with hardware.', prods:{E:{use:'A-CB-REF-LF'}, S:{use:'A-CB-REF-LF'}, P:PROD('Painted shaker, soft close', 310, 'linear ft')},
      extras:[], owner:'Cabinets', inc:['Remove old cabinets', 'Set, level and fix', 'Hardware'], exc:['ctop', 'Plumbing disconnects (one plumbing job)']},
    {code:'A-CT-LAM-LF', name:'Laminate countertop', trade:'Cabinets and counters', comp:'ctop', preset:'SW-CT-001', rate:'R-CB-CTL-LF', qty:'1.0 × counter area', waste:0, swap:false, step:2, v:0, draft:true, at:now - 18 * DAY, by:'Sam',
      rooms:['Kitchen'], desc:'A new post-formed laminate top, installed.', prods:{}, allin:true, extras:[], owner:'Cabinets', inc:['Remove old top', 'New top, installed'], exc:['Sink disconnect (one plumbing job)']},
    {code:'A-TR-BASE-LF', name:'Baseboard replacement', trade:'Doors and trim', comp:'tr04', preset:'SW-TR-001', rate:'R-CP-BASE-LF', qty:'1.0 × room perimeter', waste:10, swap:false, step:4, v:3, at:now - 10 * DAY, by:'Sam',
      rooms:null, desc:'New primed pine baseboard, installed and painted.', prods:{}, allin:true, extras:[['Caulk and paint', 'In the rate', 'in']], owner:'Doors and trim', inc:['Remove old, fit new, caulk, paint'], exc:[]},
    {code:'A-DR-INT-EA', name:'Interior door replacement', trade:'Doors and trim', comp:'tr01', preset:'SW-DR-001', rate:'R-CP-DOOR-EA', qty:'1 per door', waste:0, swap:true, step:3, v:2, at:now - 14 * DAY, by:'Marcus Hill',
      rooms:null, desc:'A new door slab, hung, with hardware.', prods:{E:PROD('Hollow-core flush slab', 95, 'each'), S:PROD('Solid-core shaker slab', 210, 'each', 'products/p1133.jpg'), P:PROD('Solid-core shaker, 2 panel', 290, 'each', 'products/p1134.jpg')},
      extras:[['Hinges and latch', 'In the rate', 'in']], owner:'Doors and trim', inc:['Remove old slab', 'Hang, fit, hardware'], exc:['Frame repair', 'Painting the door (Painting owns it)']},
    {code:'A-PL-FAU-EA', name:'Faucet replacement', trade:'Plumbing', comp:'fauc', preset:'SW-PL-002', rate:'R-PL-FAU-EA', qty:'1 per faucet', waste:0, swap:true, step:5, v:2, at:now - 5 * DAY, by:'Sam',
      rooms:null, desc:'Take out the old faucet and fit a new one.', prods:{E:PROD('Single-handle faucet', 145, 'each'), S:PROD('Pull-down faucet, stainless', 220, 'each'), P:PROD('Pull-down faucet, brushed brass', 390, 'each')},
      extras:[['Supply lines', 'In the rate', 'in']], owner:'Plumbing', inc:['Shut off, remove, fit, test'], exc:['Valve replacement']},
    {code:'A-PL-SHV-EA', name:'Shower valve replacement', trade:'Plumbing', comp:'ba09', preset:'SW-PL-001', rate:'R-PL-SHV-EA', qty:'1 per shower', waste:0, swap:false, step:2, v:0, draft:true, at:now - 3 * DAY, by:'Marcus Hill',
      rooms:['Primary bathroom', 'Secondary bathroom'], desc:'A new pressure-balanced valve and trim.', prods:{S:PROD('Pressure-balanced valve and trim', 210, 'each')}, extras:[], owner:'Plumbing', inc:['Open wall, swap valve, close'], exc:['Tile repair (Bathroom owns it)']},
    {code:'A-EL-DEV-EA', name:'Outlets and switches', trade:'Electrical', comp:'dev', preset:'SW-EL-002', rate:'R-EL-DEV-EA', qty:'1 per device', waste:0, swap:false, step:4, v:2, at:now - 11 * DAY, by:'Sam',
      rooms:null, desc:'New devices and cover plates, like for like.', prods:{E:PROD('Standard device and plate', 6, 'each'), S:PROD('Decora device and plate', 9, 'each'), P:PROD('Screwless plate, USB outlet', 28, 'each')},
      extras:[], owner:'Electrical', inc:['Swap device and plate'], exc:['New circuits']}
  ];
  var SAVED = C.get('assemblies', null); if(SAVED && SAVED.length) ASM = SAVED;
  function save(){ C.set('assemblies', ASM); }
  var prepped = false;
  function prep(){
    if(prepped || !C.get('rtpl', null)) return; prepped = true;
    ASM.forEach(function(a){ a.comp = keyOf(a.comp); var all = compRooms(a.comp);
      a.rooms = a.rooms ? a.rooms.filter(function(r){ return all.indexOf(r) > -1; }) : all.slice(); if(!a.rooms.length) a.rooms = all.slice();
      a.trade = tradeOf(a); if(!a.qty || /^1(\.0)? (×|per) /.test(a.qty) === false) a.qty = qtyFor(a.comp); });
  }
  /* A new assembly or a change is a draft in the publish queue (area "assemblies"); Sam publishes it there */
  if(C.AREA) C.AREA.assemblies = ['Assembly', 'hammer'];
  var inQ = function(a){ return !!C.draftFor('assemblies', a.code); };
  C.APPLY.assemblies = function(d){ prep(); var a = ASM.filter(function(x){ return x.code === d.ref; })[0]; if(!a) return; var v = a.v || 0;
    if(d.after) Object.keys(d.after).forEach(function(k){ if(k !== 'code') a[k] = d.after[k]; });
    a.draft = false; a.v = v + 1; a.at = Date.now(); save(); };
  var TRADES = ['Flooring', 'Painting', 'Cabinets and counters', 'Doors and trim', 'Plumbing', 'Bathroom', 'Electrical', 'Appliances', 'Exterior', 'Basement', 'Other'];
  /* Products come from the Product library (Pricing > Products, products.js), with their photos, prices and units, so a
     product added or changed there shows here at once (user, Dec 8). A library item belongs to these components.
     Left out until the library's sample data is corrected: "Basement floor" (it holds two vanities) and "Carpet" (it
     holds white oak and waterproof LVP), so a vanity never shows for a floor job. */
  var ITEM_COMP = {'Base and wall cabinets':['cab'], 'Countertop, plastic laminate':['ctop'], 'Sink and faucet':['fauc', 'sink'], 'Backsplash':['bspl'],
    'Kitchen floor':['floor'], 'Ceiling light':['klight', 'light'], 'Light fixtures':['light', 'klight'], 'Wall paint':['walls', 'ceil'], 'Wall paneling':['walls'],
    'Baseboard':['tr04'], 'Interior doors':['tr01'], 'Closet doors':['tr02'], 'Front door':['entry'], 'Tub and surround':['ba06', 'ba08'], 'Toilet':['ba05'], 'Vanity and faucet':['ba01', 'ba04']};
  function library(){ return (C.productsAll ? C.productsAll() : C.get('products', [])) || []; }
  function catFor(comp){
    return library().filter(function(p){ return (ITEM_COMP[p.item] || []).indexOf(comp) > -1 && p.price != null; })
      .map(function(p){ return {comp:comp, tier:p.tier, name:p.name, price:p.price, per:p.per || 'each', img:p.img || ''}; });
  }
  function libByName(n){ return library().filter(function(p){ return p.name === n; })[0] || null; }
  /* A product's photo: its own, else the library's photo of the product with that name */
  function asmImg(p){ var src = (p && p.img) || ((p && libByName(p.name)) || {}).img || ''; return src ? (src.indexOf('data:') === 0 ? src : RI.img(src)) : ''; }
  var byCode = function(c){ return ASM.filter(function(a){ return a.code === c; })[0] || null; };
  var money = function(n){ return n == null ? '' : '$' + (n < 100 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US')); };
  var rateOf = function(a){ var r = RT()[a.rate]; return r ? {code:a.rate, name:r[0], desc:r[1], lo:r[2], hi:r[3], unit:r[4], v:r[5], basis:r[6], allow:r[7]} : null; };
  var unitOf = function(a){ return compUnit(a.comp); };
  var SHORT = {'sq ft':'SF', 'linear ft':'LF', each:'EA'};
  var clash = function(a){ var r = rateOf(a); return r && SHORT[r.unit] !== unitOf(a) ? r.unit : ''; };
  var stage = function(a){ return a.draft ? (inQ(a) ? 1 : 0) : 2; };
  function status(a){ var g = stage(a); return g === 0 ? '<span class="lb lb-draft">Set up</span>' : g === 1 ? '<span class="lb lb-queued">In the queue</span>' : '<span class="lb lb-pub">Live <span class="lb-v">v' + a.v + '</span></span>'; }
  function sumOf(a){ var r = rateOf(a);
    return a.comp + ', ' + UNIT[unitOf(a)] + '. Rate ' + a.rate + (r && r.lo != null ? ' (' + money(r.lo) + ' to ' + money(r.hi) + ' per ' + r.unit + ')' : '') + '. ' +
      (isAllin(a) ? 'All-in, no products.' : ['E', 'S', 'P'].map(function(k){ var p = a.prods[k]; return TN[k] + ': ' + (!p ? 'none' : p.use != null ? (p.use ? 'uses ' + p.use : 'keeps it as is') : p.name); }).join('; ') + '.'); }
  function shortNeed(a){ var r = rateOf(a), m = missing(a);
    if(stage(a) === 2) return inQ(a) ? 'v' + (a.v + 1) + ' in the queue' : '';
    if(stage(a) === 1) return 'Sent ' + C.ago(a.at);
    return !r ? 'Needs a rate' : wrongPart(a) ? 'Rate is for another part' : clash(a) ? 'Units do not match' : r.lo == null ? 'Its rate has no price yet' : m.length ? 'Needs ' + (m.length === 1 ? 'a product for ' + m[0] : 'products for ' + m.length + ' goals') : 'Ready for the publish queue'; }
  function needs(a){
    var r = rateOf(a);
    if(!a.rate) return 'Needs a labour rate';
    if(clash(a)) return 'Its rate is priced per ' + clash(a) + ', but the ' + a.comp + ' component is measured in ' + UNIT[unitOf(a)] + '. Link a rate in ' + UNIT[unitOf(a)] + ', or change the component in Room templates'.replace(/\.$/, '');
    if(r && r.lo == null) return 'Its rate has no Low and High yet';
    var miss = missing(a);
    if(miss.length) return 'Pick a product, or another job, for ' + (miss.length > 1 ? miss.slice(0, -1).join(', ') + ' and ' + miss[miss.length - 1] : miss[0]);
    return '';
  }

  function missing(a){ return isAllin(a) ? [] : ['E', 'S', 'P'].filter(function(k){ return !a.prods[k] || badProd(a, k); }).map(function(k){ return TN[k]; }); }
  function populated(a){ var r = rateOf(a); return !!(r && r.lo != null && !clash(a) && !missing(a).length); }

  /* ---------- Pick a rate, pick a product ----------
     A rate fits when it is the component's trade and unit. The linked rate then decides which products fit: a tile rate
     takes tile products. A goal that wants a different kind of work picks another job instead. */
  var RK = {'R-FL-TILE-SF':['FL', 'tile'], 'R-FL-LVP-SF':['FL', 'lvp'], 'R-FL-CPT-SF':['FL', 'carpet'], 'R-FL-HWR-SF':['FL', ''], 'R-FL-VNL-SF':['FL', 'vinyl'],
    'R-PT-WALL-SF':['PT', 'paint'], 'R-PT-CEIL-SF':['PT', 'paint'], 'R-CB-REF-LF':['CB', 'hardware'], 'R-CB-INST-LF':['CB', 'cabinets'], 'R-CB-CTL-LF':['CT', ''],
    'R-CT-BACK-SF':['CT', 'backsplash'], 'R-CT-TOP-SF':['CT', 'countertop'], 'R-CP-BASE-LF':['TR', ''], 'R-CP-DOOR-EA':['TR', 'door'],
    'R-PL-FAU-EA':['PL', 'faucet'], 'R-PL-SHV-EA':['PL', 'valve'], 'R-EL-DEV-EA':['EL', 'device'],
    'R-PL-VAN-EA':['BA', ''], 'R-EL-FIX-EA':['EL', 'light'], 'R-CP-EXD-EA':['EX', ''], 'R-DW-PATCH-EA':['PT', '']};
  var KN = {tile:'tile', lvp:'LVP', carpet:'carpet', vinyl:'sheet vinyl', paint:'paint', hardware:'cabinet hardware', cabinets:'cabinet', door:'door', faucet:'faucet', valve:'shower valve', device:'outlet and switch', light:'light fixture', backsplash:'backsplash tile', countertop:'countertop', toilet:'toilet', baseboard:'baseboard'};
  var KIND_OF = {'12 by 12 in ceramic, matte':'tile', '12 by 24 in porcelain':'tile', 'Ceramic 12 by 12 in, glossy':'tile', 'Porcelain wood-look plank':'tile', 'Oak-look LVP, 6 in plank':'lvp', 'Oak-look LVP, 7 in plank':'lvp', 'Sheet vinyl, basic':'vinyl',
    'Polyester carpet, 30 oz':'carpet', 'Nylon carpet, 40 oz':'carpet', 'Wool-blend carpet':'carpet', 'Contractor flat, white':'paint', 'Low-VOC eggshell':'paint', 'Premium scrubbable matte':'paint', 'Ceiling flat, white':'paint', 'Stain-blocking ceiling flat':'paint',
    'Satin brass pull, 5 in':'hardware', 'Matte black pull, 5 in':'hardware', 'Painted shaker, soft close':'cabinets', 'Stock flat-panel cabinets':'cabinets', 'Semi-custom shaker':'cabinets',
    'Hollow-core flush slab':'door', 'Solid-core shaker slab':'door', 'Solid-core shaker, 2 panel':'door', 'Single-handle faucet':'faucet', 'Pull-down faucet, stainless':'faucet', 'Pull-down faucet, brushed brass':'faucet',
    'Pressure-balanced valve and trim':'valve', 'Standard device and plate':'device', 'Decora device and plate':'device', 'Screwless plate, USB outlet':'device',
    'Peel-and-stick tile':'backsplash', '3 by 6 in ceramic, white':'backsplash', 'Handmade-look tile':'backsplash', 'Laminate, square edge':'countertop', 'Stone-look laminate':'countertop', 'Quartz, eased edge':'countertop',
    'Toilet, 1.28 gpf':'toilet', 'Comfort height toilet':'toilet', 'Primed pine, 3.25 in':'baseboard', 'Primed pine, 5.25 in':'baseboard'};
  var RC = {'R-PT-WALL-SF':'walls', 'R-PT-CEIL-SF':'ceil', 'R-CB-REF-LF':'cab', 'R-CB-INST-LF':'cab', 'R-CB-CTL-LF':'ctop', 'R-CT-BACK-SF':'bspl', 'R-CT-TOP-SF':'ctop',
    'R-CP-BASE-LF':'tr04', 'R-CP-DOOR-EA':'tr01', 'R-PL-FAU-EA':'fauc', 'R-PL-SHV-EA':'ba09', 'R-EL-DEV-EA':'dev',
    'R-PL-VAN-EA':'ba01', 'R-EL-FIX-EA':'light', 'R-CP-EXD-EA':'entry', 'R-DW-PATCH-EA':'walls'};
  var rateComp = function(c){ return RC[c] || (c.indexOf('R-FL-') === 0 ? 'floor' : ''); };
  var art = function(k){ var n = KN[k] || ''; return (/^[aeiou]/i.test(n) || k === 'lvp' ? 'an ' : 'a ') + n; };
  function wrongPart(a){ var c = a.rate ? rateComp(a.rate) : ''; return !!(c && c !== a.comp); }
  var rateKind = function(a){ return RK[a.rate] ? RK[a.rate][1] : ''; };
  var prodKind = function(p){
    if(p.kind) return p.kind; if(KIND_OF[p.name]) return KIND_OF[p.name];
    var n = String(p.name || '').toLowerCase(), c = p.comp;
    if(c === 'bspl') return 'backsplash'; if(c === 'ctop') return 'countertop';
    if(/lvp/.test(n)) return 'lvp'; if(/sheet vinyl/.test(n)) return 'vinyl'; if(/porcelain|ceramic|tile/.test(n)) return 'tile'; if(/carpet/.test(n)) return 'carpet';
    if(/oak engineered|hardwood/.test(n)) return 'wood'; if(/faucet|sink/.test(n)) return 'faucet';   /* before "pull": a pull-down faucet is not hardware */
    if(/\bpulls?\b(?!-)|knob|hinge/.test(n)) return 'hardware'; if(c === 'cab') return 'cabinets';
    if(/paint|drywall/.test(n)) return 'paint'; if(/gpf|toilet|comfort height/.test(n)) return 'toilet';
    if(/door|slab|bifold|six-panel|sidelight/.test(n)) return 'door'; if(/led|light|fixture|pendant|recessed/.test(n)) return 'light';
    return '';
  };
  function badProd(a, k){ var p = a.prods[k], rk = rateKind(a), pk; if(!p || p.use != null || !rk) return false; pk = prodKind(p); return !!(pk && pk !== rk); }

  function ratePick(a, done){
    var u = unitOf(a), wt = compWT(a.comp), codes = Object.keys(RT()), cur = a.rate, oldKind = rateKind(a);
    var fits = function(c){ return SHORT[RT()[c][4]] === u && rateComp(c) === a.comp; };
    var why = function(c){ return rateComp(c) !== a.comp ? 'For ' + (rateComp(c) ? 'the ' + cs(rateComp(c)) : 'another part') + ', not the ' + cs(a.comp) : 'Priced ' + (RT()[c][4] === 'each' ? 'each' : 'per ' + RT()[c][4]) + ', not in ' + UNIT[u]; };
    var row = function(c){ var r = RT()[c], ok = fits(c);
      return '<label class="asm-opt' + (ok ? '' : ' off') + '"><input type="radio" name="asm-r" value="' + c + '"' + (c === cur && ok ? ' checked' : '') + (ok ? '' : ' disabled') + '><span class="asm-opt-b"><b><code>' + c + '</code> ' + esc(r[0]) + (r[6] === 'allin' ? ' <span class="asm-allin">' + (RI.v3 ? 'Includes product' : 'All-in') + '</span>' : r[6] === 'allow' ? ' <span class="asm-allin">Includes product &middot; ' + money(r[7]) + '</span>' : '') + '</b><small>' + (ok ? esc(r[1]) : why(c)) + '</small></span>' +
        '<span class="asm-opt-v">' + (r[2] == null ? '<span class="asm-miss">No rate yet</span>' : money(r[2]) + ' to ' + money(r[3])) + '<small>' + (r[4] === 'each' ? 'each' : 'per ' + r[4]) + '</small></span></label>'; };
    var fit = codes.filter(fits), rest = codes.filter(function(c){ return !fits(c); });
    var d = C.dialog(RI.v3 ? 'Link a rate' : 'Link a labour rate', '<form id="asm-rf" class="asm-pick"><p class="small muted">From Rates, Midwest. Only rates for the <b>' + esc(cs(a.comp)) + '</b>, in <b>' + UNIT[u] + '</b>, fit this job.</p>' +
      '<div class="asm-opts">' + (fit.length ? fit.map(row).join('') : '<p class="asm-none">No rate for the ' + esc(cs(a.comp)) + ' in ' + UNIT[u] + ' yet. Add one in Rates first; Sam publishes it there.</p>') +
      '<details class="asm-more"><summary>Show the other ' + rest.length + ' rates, which cannot be linked</summary>' + rest.map(row).join('') + '</details></div>' +
      '<div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" class="btn btn-primary"' + (fit.length ? '' : ' disabled') + '>Link this rate</button></div></form>');
    d.classList.add('asm-pdlg'); RI.fillIcons(d);
    d.querySelector('#asm-rf').addEventListener('submit', function(e){ e.preventDefault(); var c = (d.querySelector('input[name=asm-r]:checked') || {}).value; if(!c){ C.toast('Pick a rate first.'); return; }
      a.rate = c; a.allin = RT()[c][6] === 'allin'; if(a.allin) a.prods = {};
      var bad = ['E', 'S', 'P'].filter(function(k){ return badProd(a, k); }).map(function(k){ return TN[k]; });
      d.close(); C.toast('Linked ' + c + '.' + (bad.length ? ' ' + bad.join(', ') + (bad.length === 1 ? ' no longer fits' : ' no longer fit') + ': pick again.' : '')); done(); });
  }
  function prodPick(a, k, done){
    var rk = rateKind(a);
    if(!a.rate){ C.toast('Link the labour rate first. It decides which products fit.'); var e0 = document.querySelector('.asm-empty, .asm-rate-row'); if(e0){ e0.scrollIntoView({behavior:'smooth', block:'center'}); e0.classList.add('asm-flash'); setTimeout(function(){ e0.classList.remove('asm-flash'); }, 1600); } return; }
    var all = catFor(a.comp), others = ASM.filter(function(o){ return o.comp === a.comp && o.code !== a.code; }), cur = a.prods[k];
    var fit = all.filter(function(p){ return !rk || prodKind(p) === rk; }), rest = all.filter(function(p){ return rk && prodKind(p) !== rk; });
    fit.sort(function(x, y){ return (x.tier === k ? 0 : 1) - (y.tier === k ? 0 : 1); });
    var row = function(p, i, ok){ return '<label class="asm-opt' + (ok ? '' : ' off') + '"><input type="radio" name="asm-p" value="p' + i + '"' + (ok && cur && cur.name === p.name ? ' checked' : '') + (ok ? '' : ' disabled') + '>' + (asmImg(p) ? '<img src="' + asmImg(p) + '" alt="">' : '<span class="asm-noimg sm">' + RI.icon('image') + '</span>') +
        '<span class="asm-opt-b"><b>' + esc(p.name) + '</b><small>' + (ok ? 'Listed for ' + TN[p.tier] : 'A different job: ' + (KN[prodKind(p)] || 'another kind')) + '</small></span><span class="asm-opt-v">' + money(p.price) + '<small>' + (p.per === 'each' ? 'each' : 'per ' + p.per) + '</small></span></label>'; };
    var d = C.dialog('Product for ' + TN[k], '<form id="asm-pf" class="asm-pick"><p class="small muted">From Products. Only <b>' + (KN[rk] || 'matching') + '</b> products, because the labour rate is <code>' + a.rate + '</code> ' + esc(RT()[a.rate][0]) + '. For a different kind of ' + esc(cs(a.comp)) + ', pick another job below.</p>' +
      '<div class="asm-opts">' + (fit.length ? fit.map(function(p){ return row(p, all.indexOf(p), true); }).join('') : '<p class="asm-none">No ' + (KN[rk] || '') + ' products yet. Add one in Products first.</p>') +
      (rest.length ? '<details class="asm-more"><summary>Show the other ' + rest.length + ' products for the ' + esc(cs(a.comp)) + '</summary>' + rest.map(function(p){ return row(p, all.indexOf(p), false); }).join('') + '</details>' : '') +
      '<p class="asm-opt-g">Or, for ' + TN[k] + '</p>' +
      others.map(function(o){ return '<label class="asm-opt"><input type="radio" name="asm-p" value="a:' + o.code + '"' + (cur && cur.use === o.code ? ' checked' : '') + '><span class="asm-opt-b"><b>Do another job: ' + esc(o.name) + '</b><small><code>' + o.code + '</code></small></span></label>'; }).join('') +
      '<label class="asm-opt"><input type="radio" name="asm-p" value="keep"' + (cur && cur.use === '' ? ' checked' : '') + '><span class="asm-opt-b"><b>Keep it as is</b><small>No work on the ' + esc(cs(a.comp)) + ' for this goal</small></span></label></div>' +
      '<div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" class="btn btn-primary">Use it for ' + TN[k] + '</button></div></form>');
    d.classList.add('asm-pdlg'); RI.fillIcons(d);
    d.querySelector('#asm-pf').addEventListener('submit', function(e){ e.preventDefault(); var v = (d.querySelector('input[name=asm-p]:checked') || {}).value; if(!v){ C.toast('Pick one first.'); return; }
      if(v === 'keep') a.prods[k] = {use:''}; else if(v.indexOf('a:') === 0) a.prods[k] = {use:v.slice(2)}; else { var p = all[+v.slice(1)]; a.prods[k] = {name:p.name, price:p.price, per:p.per, img:p.img, kind:prodKind(p)}; }
      d.close(); C.toast(TN[k] + ' set.'); done(); });
  }

  /* ---------- The list ---------- */
  C.route('/assemblies', function(view){
    prep();
    var st = {q:'', trade:'all', s:'all'};
    var counts = STAGES.map(function(s, i){ return ASM.filter(function(a){ return stage(a) === i; }).length; });
    view.innerHTML = C.page({kicker:'Rulebook', title:'Assemblies',
      sub:'One assembly is one installed job: the work from a scope preset, one labour rate, and the product each goal uses. It links what Room templates, Rates and Products already hold, so nothing is typed twice.',
      actions:'<button type="button" class="btn btn-secondary" id="asm-csv">' + RI.icon('download', 'i-sm') + 'Export CSV</button>' + (C.can('rulebook.edit') ? '<button type="button" class="btn btn-primary" id="asm-add">' + RI.icon('plus', 'i-sm') + 'Add an assembly</button>' : ''),
      body:'<div class="asm-tools">' + C.search('asm-q', 'Search by job, code or component', '') +
        '<label class="c-select asm-sel"><span class="sr">Trade</span><select id="asm-trade"><option value="all">All trades</option>' + TRADES.filter(function(t){ return ASM.some(function(a){ return tradeOf(a) === t; }); }).map(function(t){ return '<option>' + t + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="rlb-status" id="asm-s" role="radiogroup" aria-label="Readiness"></div><div id="asm-body"></div>' +
        '<div class="c-mt">' + C.note('Sample assemblies. Sam\'s cost assembly registry replaces them.') + '</div>'});
    function stOf(a){ return ['setup', 'sam', 'live'][stage(a)]; }
    function draw(){
      var q = st.q.toLowerCase(), rows = ASM.filter(function(a){ return (st.trade === 'all' || tradeOf(a) === st.trade) && (st.s === 'all' || stOf(a) === st.s) && (!q || (a.name + ' ' + a.code + ' ' + compName(a.comp)).toLowerCase().indexOf(q) > -1); });
      var n = function(s){ return ASM.filter(function(a){ return s === 'all' || stOf(a) === s; }).length; };
      doc.getElementById('asm-s').innerHTML = [['all', 'All'], ['live', 'Live'], ['sam', 'In the queue'], ['setup', 'Being set up']].map(function(o){
        return '<button type="button" role="radio" data-s="' + o[0] + '" aria-checked="' + (st.s === o[0]) + '">' + o[1] + '<span class="n">' + n(o[0]) + '</span></button>'; }).join('');
      if(!rows.length){ doc.getElementById('asm-body').innerHTML = '<div class="c-empty">' + RI.icon('search') + '<p>No assembly matches. Try another word, or show all trades.</p></div>'; RI.fillIcons(doc.getElementById('asm-body')); return; }
      var html = '<ul class="asm-list" role="list"><li class="asm-head" aria-hidden="true"><span>Job</span><span>Labour rate</span><span>Products by goal</span><span>Status</span><span></span></li>';
      TRADES.forEach(function(t){
        var g = rows.filter(function(a){ return tradeOf(a) === t; }); if(!g.length) return;
        html += '<li class="rlb-grp"><span>' + t + '</span><small>' + g.length + (g.length === 1 ? ' assembly' : ' assemblies') + '</small></li>';
        g.forEach(function(a){
          var r = rateOf(a), u = unitOf(a);
          var rate = !r ? '<span class="asm-miss">' + RI.icon('warn', 'i-sm') + 'No rate linked</span>' : r.lo == null ? '<span class="asm-rc"><code>' + r.code + '</code></span><span class="asm-miss">' + RI.icon('warn', 'i-sm') + 'No rate yet</span>' :
            '<span class="asm-rc"><code>' + r.code + '</code>' + (r.basis === 'allin' ? ' <span class="asm-allin">' + (RI.v3 ? 'Includes product' : 'All-in') + '</span>' : r.basis === 'allow' ? ' <span class="asm-allin">Includes product &middot; ' + money(r.allow) + '</span>' : '') + '</span><span class="asm-rr">' + money(r.lo) + ' to ' + money(r.hi) + ' <small>' + (r.unit === 'each' ? 'each' : 'per ' + r.unit) + '</small></span>' + (clash(a) ? '<span class="asm-miss">' + RI.icon('warn', 'i-sm') + 'Unit does not match: ' + UNIT[u] + '</span>' : '');
          var goals = isAllin(a) ? '<span class="asm-allin-t">' + (RI.v3 ? 'Includes the product' : 'All-in, no product') + '</span>' : '<span class="asm-goals">' + ['E', 'S', 'P'].map(function(k){ var p = a.prods[k];
            return '<span class="asm-g ' + (!p || badProd(a, k) ? 'none' : p.use != null ? 'other' : 'has') + '" title="' + TN[k] + ': ' + esc(!p ? 'no product yet' : badProd(a, k) ? p.name + ' does not fit the rate' : p.use != null ? (p.use ? 'uses ' + byCode(p.use).name : 'keeps it as is') : p.name) + '">' + k + '</span>'; }).join('') + '</span>';
          html += '<li class="asm-row' + (stage(a) === 0 ? ' is-draft' : '') + '"><a class="asm-hit" href="#/assemblies/' + a.code + '">' +
            '<span class="asm-name"><b>' + esc(a.name) + '</b><small><code>' + a.code + '</code> &middot; ' + esc(compShort(a.comp)) + ' &middot; ' + UNIT[u] + '</small></span>' +
            '<span class="asm-rate">' + rate + '</span><span class="asm-pr">' + goals + '</span>' +
            '<span class="asm-st">' + status(a) + (shortNeed(a) ? '<small>' + shortNeed(a) + '</small>' : '') + '</span><span class="rlb-go">' + RI.icon('chev', 'i-sm') + '</span></a></li>';
        });
      });
      doc.getElementById('asm-body').innerHTML = html + '</ul><p class="asm-key"><span class="asm-g has">E</span> has a product <span class="asm-g other">S</span> this goal uses another job <span class="asm-g none">P</span> no product yet</p>';
      RI.fillIcons(doc.getElementById('asm-body'));
    }
    draw(); RI.fillIcons(view);
    doc.getElementById('asm-q').addEventListener('input', function(e){ st.q = e.target.value; draw(); });
    doc.getElementById('asm-trade').addEventListener('change', function(e){ st.trade = e.target.value; draw(); });
    doc.getElementById('asm-s').addEventListener('click', function(e){ var b = e.target.closest('[data-s]'); if(b){ st.s = b.getAttribute('data-s'); draw(); } });
    var addB = doc.getElementById('asm-add'); if(addB) addB.addEventListener('click', function(){ addForm(null, null); });
    doc.getElementById('asm-csv').addEventListener('click', function(){
      var q = function(v){ v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var rows = [['Code', 'Name', 'Trade', 'Component', 'Unit', 'Scope preset', 'Rate', 'Low', 'High', 'Essential', 'Standard', 'Premium', 'Waste %', 'Swap', 'Status']].concat(ASM.map(function(a){ var r = rateOf(a);
        return [a.code, a.name, tradeOf(a), compName(a.comp), UNIT[unitOf(a)], a.preset, a.rate, r ? r.lo : '', r ? r.hi : '', pn(a.prods.E), pn(a.prods.S), pn(a.prods.P), a.waste, a.swap ? 'yes' : 'no', ['Set up', 'In the queue', 'Live v' + a.v][stage(a)]]; }));
      var url = URL.createObjectURL(new Blob([rows.map(function(r){ return r.map(q).join(','); }).join('\n')], {type:'text/csv'})), l = doc.createElement('a');
      l.href = url; l.download = 'assemblies.csv'; doc.body.appendChild(l); l.click(); l.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
      C.toast('Downloaded ' + ASM.length + ' assemblies as a CSV.'); });
  }, {nav:'assemblies', perm:'rulebook.view'});

  /* ---------- Add an assembly, or edit its details (the same drawer) ---------- */
  function presetsFor(wt){
    var pre = {FL:['SW-FL', 'SW-TL'], PT:['SW-PT-001'], CB:['SW-CB'], CT:['SW-CT'], TR:['SW-TR', 'SW-DR'], PL:['SW-PL-002'], BA:['SW-PL-001', 'SW-BT'], EL:['SW-EL'], AP:['SW-AP'], EX:['SW-EX', 'SW-PT-002', 'SW-RF-002'], BS:[]}[wt] || [];
    return C.PRESETS.filter(function(p){ return pre.some(function(x){ return p[0].indexOf(x) === 0; }); });
  }
  function addForm(a0, done){
    var edit = !!a0, live = edit && !a0.draft;
    var sec = function(n, title, body){ return '<section class="pf-sec"><h3 class="pf-h"><span>' + n + '</span>' + title + '</h3>' + body + '</section>'; };
    var wts = Object.keys(WT).filter(function(w){ return compsOf(w).length; }), wt0 = edit ? compWT(a0.comp) : wts.indexOf('CT') > -1 ? 'CT' : wts[0];
    var chips = function(c, on){ var rs = compRooms(c); return !rs.length ? '<p class="asm-none">No room template has this component yet. Add it to a room type in Room templates first.</p>' : rs.map(function(r){ return '<label class="asm-chip"><input type="checkbox" value="' + esc(r) + '"' + (!on || on.indexOf(r) > -1 ? ' checked' : '') + '><span>' + RI.icon('check', 'i-sm') + esc(r) + '</span></label>'; }).join(''); };
    var presetOpts = function(wt, cur){ var l = presetsFor(wt); return l.length ? l.map(function(p){ return '<option value="' + p[0] + '"' + (p[0] === cur ? ' selected' : '') + '>' + p[0] + ' &middot; ' + esc(p[1]) + '</option>'; }).join('') : '<option value="">No preset for this work type yet</option>'; };
    var where = edit ?
        '<div class="asm-locked">' + RI.icon('lock', 'i-sm') + '<div><b>' + esc(compLabel(a0.comp)) + '</b> &middot; ' + WT[wt0] + ' &middot; measured in ' + UNIT[unitOf(a0)] + ' &middot; <code>' + a0.code + '</code><small>Fixed once the assembly exists: its code and how it is measured depend on them. A different component needs a new assembly.</small></div></div>' +
        '<div class="field"><span class="flabel">Rooms it can go in</span><div class="asm-chips" id="af-rooms">' + chips(a0.comp, a0.rooms) + '</div><span class="err"></span></div>'
      : '<div class="asm-2"><div class="field"><label for="af-wt">Work type <span class="opt">(from Room templates)</span></label><span class="c-select pf-wide"><select id="af-wt">' + wts.map(function(k){ return '<option value="' + k + '"' + (k === wt0 ? ' selected' : '') + '>' + k + ' &middot; ' + WT[k] + '</option>'; }).join('') + '</select></span></div>' +
        '<div class="field"><label for="af-comp">Component</label><span class="c-select pf-wide"><select id="af-comp"></select></span></div></div>' +
        '<p class="asm-unit" id="af-unit"></p>' +
        '<div class="field"><span class="flabel">Rooms it can go in</span><div class="asm-chips" id="af-rooms"></div><span class="err"></span><span class="help">Ticked from the room templates that have this component. Untick a room where this job never applies.</span></div>';
    var d = C.dialog(edit ? 'Edit details' : 'Add an assembly',
      '<form class="ax-scroll pf" id="asm-form" novalidate>' +
        (live ? '<p class="asm-livenote">' + RI.icon('info', 'i-sm') + '<span>This assembly is live. Your changes wait on its page until you save them as a draft; homeowners keep v' + a0.v + ' until Sam publishes the new version.</span></p>' : '') +
        sec(1, 'Where it fits', where) +
        sec(2, 'The job',
          '<div class="field"><label for="af-name">Name</label><input class="input" id="af-name" value="' + (edit ? esc(a0.name) : '') + '" placeholder="For example: Backsplash tile installation" autocomplete="off"><span class="err"></span></div>' +
          '<div class="asm-2">' + (edit ? '' : '<div class="field"><label for="af-code">Code</label><input class="input rn-mono" id="af-code" autocomplete="off"><span class="err"></span><span class="help">Suggested from the work type and unit. It must be new.</span></div>') +
          '<div class="field"><label for="af-preset">Scope preset</label><span class="c-select pf-wide"><select id="af-preset">' + (edit ? presetOpts(wt0, a0.preset) : '') + '</select></span><span class="help">Its tasks, Included and Not included come with it.</span></div></div>' +
          '<div class="field"><label for="af-desc">What the homeowner reads</label><textarea class="input" id="af-desc" rows="2" placeholder="For example: Ceramic or stone tile on the wall behind the counter, set and grouted.">' + (edit ? esc(a0.desc || '') : '') + '</textarea></div>') +
        sec(3, 'Defaults',
          '<div class="asm-2"><div class="field"><label for="af-waste">Waste allowance</label><span class="asm-pct"><input class="input" id="af-waste" type="number" min="0" max="40" value="' + (edit ? a0.waste : 0) + '"><i>%</i></span><span class="help">Added to the measured amount before pricing.</span></div>' +
          '<div class="field"><span class="flabel">Product swap</span><label class="switch asm-swl"><input type="checkbox" role="switch" id="af-swap"' + (!edit || a0.swap ? ' checked' : '') + '><span class="track" aria-hidden="true"></span><span>Homeowners may swap the product for another one of the same goal</span></label></div></div>') +
        (edit ? '' : C.note('Next, on its page: link the labour rate and a product for each goal, then send it to the publish queue.')) +
      '</form><div class="ax-foot pf-foot"><p class="pf-fn">' + RI.icon('info', 'i-sm') + '<span>' + (live ? 'Nothing changes for homeowners until Sam publishes.' : 'Saves a draft. Only Sam publishes it.') + '</span></p><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" form="asm-form" class="btn btn-primary">' +
        (edit ? (live ? 'Apply to the draft' : 'Save changes') : 'Save and add the rate and products' + RI.icon('arrow', 'i-sm')) + '</button></div></div>');
    d.classList.add('dlg-drawer'); RI.fillIcons(d);
    var q = function(id){ return d.querySelector('#' + id); };
    function fillComp(){
      var wt = q('af-wt').value, comps = compsOf(wt);
      q('af-comp').innerHTML = comps.map(function(c){ return '<option value="' + c + '"' + (c === 'bspl' ? ' selected' : '') + '>' + esc(compLabel(c)) + ' (' + compUnit(c) + ')</option>'; }).join('');
      q('af-preset').innerHTML = presetOpts(wt, '');
      fillUnit();
    }
    function fillUnit(){
      var c = q('af-comp').value, u = compUnit(c);
      q('af-unit').innerHTML = RI.icon('lock', 'i-sm') + '<span>Measured in <b>' + UNIT[u] + '</b>, from the ' + esc(compShort(c)) + ' component in Room templates. Change it there.</span>';
      q('af-rooms').innerHTML = chips(c, null);
      /* A suggested code is always free: A-CB-CABI-LF, then A-CB-CABI-LF-2 and so on */
      var base = 'A-' + q('af-wt').value + '-' + compShort(c).replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() + '-' + u, cd0 = base, nn = 2;
      while(byCode(cd0)) cd0 = base + '-' + nn++;
      q('af-code').value = cd0;
      RI.fillIcons(q('af-unit')); RI.fillIcons(q('af-rooms'));
    }
    if(!edit){ q('af-wt').addEventListener('change', fillComp); q('af-comp').addEventListener('change', fillUnit); fillComp(); }
    /* "invalid" is the class that shows a field's error line (styles.css .field.invalid .err); the message also goes to screen readers */
    var err = function(id, msg){ var el = q(id), f = el.closest('.field'), e = f.querySelector('.err'); f.classList.add('invalid'); e.innerHTML = RI.icon('warn', 'i-sm') + '<span>' + esc(msg) + '</span>'; e.id = id + '-err';
      if(el.matches('input, select, textarea')){ el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', e.id); } };
    d.querySelector('#asm-form').addEventListener('input', function(e){ var f = e.target.closest('.field.invalid'); if(!f) return; f.classList.remove('invalid'); f.querySelector('.err').textContent = ''; e.target.removeAttribute('aria-invalid'); e.target.removeAttribute('aria-describedby'); });
    d.querySelector('#asm-form').addEventListener('submit', function(e){
      e.preventDefault();
      d.querySelectorAll('.field.invalid').forEach(function(f){ f.classList.remove('invalid'); f.querySelector('.err').textContent = ''; var el = f.querySelector('[aria-invalid]'); if(el){ el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); } });
      var nm = q('af-name').value.trim(), rooms = Array.prototype.map.call(d.querySelectorAll('#af-rooms input:checked'), function(i){ return i.value; }), bad = false;
      if(!nm){ err('af-name', 'Give the job a name.'); bad = true; }
      if(!rooms.length){ err('af-rooms', d.querySelector('#af-rooms .asm-chip') ? 'Tick at least one room.' : 'Add this component to a room type in Room templates first.'); bad = true; }
      if(!edit){ var cd = q('af-code').value.trim().toUpperCase(); if(!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(cd)){ err('af-code', 'Letters, numbers and dashes only.'); bad = true; } else if(byCode(cd)){ err('af-code', 'An assembly already has this code.'); bad = true; } }
      if(bad){ var f1 = d.querySelector('.field.invalid input, .field.invalid select, .field.invalid textarea') || d.querySelector('.field.invalid'); if(f1){ f1.scrollIntoView({block:'center'}); if(f1.focus) f1.focus({preventScroll:true}); } return; }
      var fields = {name:nm, preset:q('af-preset').value, desc:q('af-desc').value.trim(), rooms:rooms, waste:+q('af-waste').value || 0, swap:q('af-swap').checked};
      if(edit){ Object.keys(fields).forEach(function(k){ a0[k] = fields[k]; }); d.close(); done(); return; }
      var c = q('af-comp').value, wt = q('af-wt').value, a = Object.assign({code:cd, trade:TRADE_OF[wt] || 'Other', comp:c, rate:'', qty:qtyFor(c),
        step:2, v:0, draft:true, at:Date.now(), by:'Sam', prods:{}, extras:[], owner:WT[wt], inc:[], exc:[]}, fields);
      ASM.push(a); save(); d.close(); C.toast('Draft saved. Now link its labour rate and products.'); location.hash = '#/assemblies/' + a.code;
    });
    setTimeout(function(){ q('af-name').focus({preventScroll:true}); }, 40);
  }

  /* ---------- One assembly ----------
     Set up (never published): edits save at once. In the queue: edits update the waiting draft (its back-test starts again).
     Live: edits go to a working copy on this page with a save bar; Save as draft puts the next version in the publish
     queue and the live version keeps pricing until Sam publishes. */
  var PEND = {};
  var pn = function(p){ return !p ? 'none' : p.use != null ? (p.use ? 'another job, ' + p.use : 'keep as is') : p.name; };
  function diffOf(o, n){
    var out = [], add = n.rooms.filter(function(r){ return o.rooms.indexOf(r) < 0; }), rem = o.rooms.filter(function(r){ return n.rooms.indexOf(r) < 0; });
    if(o.name !== n.name) out.push('Name: ' + n.name);
    if(o.preset !== n.preset) out.push('Scope preset: ' + o.preset + ' to ' + n.preset);
    if((o.desc || '') !== (n.desc || '')) out.push('What the homeowner reads');
    if(add.length) out.push('Rooms added: ' + add.join(', '));
    if(rem.length) out.push('Rooms removed: ' + rem.join(', '));
    if(o.waste !== n.waste) out.push('Waste: ' + o.waste + '% to ' + n.waste + '%');
    if(!!o.swap !== !!n.swap) out.push('Product swap: ' + (n.swap ? 'on' : 'off'));
    if(o.rate !== n.rate) out.push('Rate: ' + (o.rate || 'none') + ' to ' + (n.rate || 'none'));
    ['E', 'S', 'P'].forEach(function(k){ var x = pn(o.prods[k]), y = pn(n.prods[k]); if(x !== y) out.push(TN[k] + ': ' + x + ' to ' + y); });
    return out;
  }
  C.route('/assemblies/:code', function(view, p){
    prep();
    var a0 = byCode(p.code);
    if(!a0){ view.innerHTML = C.page({back:['#/assemblies', 'Assemblies'], title:'No assembly with that code', body:'<div class="c-empty">' + RI.icon('search') + '<p>It may still be a draft in another browser.</p></div>'}); RI.fillIcons(view); return; }
    var live = !a0.draft, qd = C.draftFor('assemblies', a0.code);
    if(live && PEND[a0.code] && !diffOf(a0, PEND[a0.code]).length) delete PEND[a0.code];
    var a = live && PEND[a0.code] ? PEND[a0.code] : a0, ch = a === a0 ? [] : diffOf(a0, a);
    function target(){ if(!live) return a0; if(!PEND[a0.code]) PEND[a0.code] = qd && qd.after ? C.copy(qd.after) : C.copy(a0); return PEND[a0.code]; }
    function changed(){
      if(!live){ save(); var w = C.draftFor('assemblies', a0.code); if(w){ C.addDraft({area:'assemblies', ref:a0.code, isNew:true, title:'New assembly ' + a0.code + ': ' + a0.name, summary:sumOf(a0), why:w.why}); C.toast('The draft in the publish queue is updated. Its back-test runs again.'); } }
      C.render();
    }
    var r = rateOf(a), u = unitOf(a), un = UNIT[u], g = stage(a0);
    var preset = C.PRESETS.filter(function(x){ return x[0] === a.preset; })[0];
    var todo = [
      ['rate', !!(r && r.lo != null && !clash(a) && !wrongPart(a))],
      ['prod', !missing(a).length]
    ], done = todo.every(function(t){ return t[1]; });
    /* The work */
    var work = '<section class="c-card asm-card"><header><h2>The work</h2><a class="asm-link" href="#/packages?tab=presets&p=' + a.preset + '">Open the scope preset</a></header>' +
      '<dl class="asm-dl"><div><dt>Scope preset</dt><dd><code>' + a.preset + '</code> ' + esc(preset ? preset[1] : '') + '</dd></div><div><dt>Component</dt><dd>' + esc(compLabel(a.comp)) + ' &middot; ' + WT[compWT(a.comp)] + '</dd></div><div><dt>Measured in</dt><dd>' + un + ', ' + esc(a.qty) + ', plus ' + a.waste + '% waste</dd></div><div><dt>Cost owner</dt><dd>' + esc(a.owner) + ' <small class="muted">One owner, so nothing is charged twice</small></dd></div></dl>' +
      '<div class="asm-ie"><div><h3>Included</h3><ul>' + (a.inc.length ? a.inc.map(function(x){ return '<li>' + RI.icon('check', 'i-sm') + esc(x) + '</li>'; }).join('') : '<li class="muted">From the scope preset</li>') + '</ul></div>' +
      '<div><h3>Not included</h3><ul>' + (a.exc.length ? a.exc.map(function(x){ return '<li>' + RI.icon('x', 'i-sm') + esc(x) + '</li>'; }).join('') : '<li class="muted">Nothing listed</li>') + '</ul></div></div></section>';
    /* Labour */
    var labour = '<section class="c-card asm-card"><header><h2>' + (r && RI.v3 && r.basis === 'allin' ? 'Rate, includes the product' + hint('Includes the product, no product cost', 'Rates has no product cost for this rate, so no product is added below. Using a product too would charge twice.') : r && RI.v3 && r.basis === 'allow' ? 'Rate, includes the product' : r && r.basis === 'allin' ? 'Rate, all-in' : 'Labour rate') + '</h2>' + (r ? '<span class="asm-acts"><a class="asm-link" href="#/rates">Open in Rates</a><button type="button" class="btn btn-secondary btn-sm" data-act="rate">Change</button></span>' : '') + '</header>' +
      (r ? '<div class="asm-rate-row"><div><p class="asm-rn"><code>' + r.code + '</code> ' + esc(r.name) + '</p><p class="small muted">' + esc(r.desc) + ' &middot; Midwest &middot; v' + r.v + '</p></div>' +
          '<div class="asm-rq"><small>Amount</small><b>' + esc(a.qty) + '</b></div><div class="asm-rq"><small>Low to High</small><b>' + (r.lo == null ? '<span class="asm-miss">' + RI.icon('warn', 'i-sm') + 'No rate yet</span>' : money(r.lo) + ' to ' + money(r.hi)) + '</b><small>' + (r.lo == null ? 'Sam adds it in Rates' : 'per ' + r.unit) + '</small></div></div>' +
          (wrongPart(a) ? '<p class="asm-clash">' + RI.icon('warn', 'i-sm') + '<span><b>This rate is for the ' + esc(cs(rateComp(a.rate))) + ', not the ' + esc(cs(a.comp)) + '.</b> Change it to a rate for the ' + esc(cs(a.comp)) + '.</span></p>' : '') +
          (clash(a) ? '<p class="asm-clash">' + RI.icon('warn', 'i-sm') + '<span><b>The units do not match.</b> This rate is per ' + clash(a) + '; the ' + esc(compShort(a.comp)) + ' component is measured in ' + un + '. The engine holds the line (unit mismatch) until they match.</span></p>' : '') +
          (RI.v3 && r.basis === 'allin' ? '' : RI.v3 && r.basis === 'allow' ? '<p class="asm-basis">' + hint('Includes the product', 'The rate holds a standard product worth ' + money(r.allow) + ' ' + (r.unit === 'each' ? 'each' : 'per ' + r.unit) + ' (set in Rates). The product picked for each goal replaces it: the line adds or takes off the difference.') + '<span><b>Includes the product.</b></span></p>' :
          '<p class="asm-basis">' + (r.basis === 'allin' ? RI.icon('info', 'i-sm') + '<span><b>All-in rate.</b> It already holds the materials, so no product is added below. Using a product too would charge twice.</span>' : RI.icon('info', 'i-sm') + '<span><b>Labour rate.</b> The product for each goal is added below.</span>') + '</p>')
        : '<div class="asm-empty">' + RI.icon('file') + '<div><b>' + (RI.v3 ? 'No rate linked yet.' : 'No labour rate linked yet.') + '</b><p>Pick one from Rates. If the rate is missing, add it in Rates first; Sam publishes it there.</p><button type="button" class="btn btn-primary btn-sm" data-act="rate">' + RI.icon('plus', 'i-sm') + 'Link a rate</button></div></div>') + '</section>';
    /* Products by goal */
    var slot = function(k){
      var pr = a.prods[k];
      if(!pr) return '<div class="asm-slot is-empty"><p class="asm-tier">' + TN[k] + '</p><p class="muted small">No product yet.</p><button type="button" class="btn btn-secondary btn-sm" data-act="prod" data-k="' + k + '">' + RI.icon('plus', 'i-sm') + 'Pick a product</button></div>';
      if(pr.use != null){ var o = byCode(pr.use);
        return '<div class="asm-slot other"><p class="asm-tier">' + TN[k] + '</p><p class="asm-oth">' + (o ? 'This goal picks another job here:' : 'This goal keeps it as is.') + '</p>' + (o ? '<a class="asm-olink" href="#/assemblies/' + o.code + '">' + esc(o.name) + RI.icon('arrow', 'i-sm') + '</a>' : '') + '<button type="button" class="asm-chg" data-act="prod" data-k="' + k + '">Change</button></div>'; }
      var bad = badProd(a, k);
      return '<div class="asm-slot' + (k === 'S' ? ' std' : '') + (bad ? ' bad' : '') + '"><p class="asm-tier">' + TN[k] + (a.swap ? ' <span class="asm-swap">Swap allowed</span>' : '') + '</p>' +
        '<div class="asm-prod">' + (asmImg(pr) ? '<img src="' + asmImg(pr) + '" alt="">' : '<span class="asm-noimg">' + RI.icon('image') + '</span>') + '<div><b>' + esc(pr.name) + '</b><span>' + money(pr.price) + ' <small>' + (pr.per === 'each' ? 'each' : 'per ' + pr.per) + '</small></span></div></div>' +
        (bad ? '<p class="asm-badp">' + RI.icon('warn', 'i-sm') + 'Not ' + art(rateKind(a)) + ' product. Pick again.</p>' : '') +
        '<button type="button" class="asm-chg" data-act="prod" data-k="' + k + '">' + (bad ? 'Pick again' : 'Change') + '</button></div>';
    };
    var prods = '<section class="c-card asm-card"><header><h2>Product for each goal' + (RI.v3 ? hint('Product for each goal', GOAL_HINT) : '') + '</h2><span class="small muted">' + (r && r.basis === 'allow' ? 'Replaces the ' + money(r.allow) + ' product in the rate.' : 'From Products. One per goal.') + '</span></header>' +
      (isAllin(a) ? '<p class="asm-allin-note">' + RI.icon('info', 'i-sm') + '<span>' + (RI.v3 ? 'The rate includes the product and has no product cost in Rates, so it takes no product. To let each goal pick a product, add the product cost to the rate in Rates.' : 'Priced by an all-in rate, so it has no products. If you want homeowners to pick a product, link a labour rate instead.') + '</span></p>' :
        '<div class="asm-slots">' + ['E', 'S', 'P'].map(slot).join('') + '</div>' +
        (RI.v3 ? '' : '<p class="asm-why">' + RI.icon('info', 'i-sm') + '<span>' + GOAL_HINT + '</span></p>')) +
      (a.extras.length ? '<h3 class="asm-h3">Extra materials and links</h3><ul class="asm-extras">' + a.extras.map(function(x){ var t = {in:['In the rate', 'lb-pub'], cond:['Only when needed', 'lb-queued'], out:['Another job', 'lb-off']}[x[2]];
        return '<li><span><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></span><span class="lb ' + t[1] + '">' + t[0] + '</span></li>'; }).join('') + '</ul>' : '') + '</section>';
    /* The maths, for one example room, in Low and High */
    var ex = '';
    if(r && r.lo != null && !clash(a)){
      var area = u === 'SF' ? 120 : u === 'LF' ? 22 : 1, qn = Math.round(area * (1 + a.waste / 100) * 10) / 10, ok = function(k){ var x = a.prods[k]; return x && x.price != null && x.per === r.unit && !badProd(a, k); }, gk = isAllin(a) ? '' : ok('P') ? 'P' : ok('S') ? 'S' : ok('E') ? 'E' : '', pp = gk ? a.prods[gk].price : 0;
      var goalN = gk ? TN[gk] : '';
      /* v3: a rate that holds a product of known cost; labour is the rate minus that cost */
      var lab = r.basis === 'allow' && r.allow != null ? r.allow : 0, llo = r.lo - lab, lhi = r.hi - lab;
      if(isAllin(a) || gk) ex = '<section class="c-card asm-card"><header><h2>How a line is priced</h2><span class="small muted">Example: ' + (u === 'EA' ? 'one ' + cs(a.comp) : area + ' ' + un + ' measured') + (goalN ? ', ' + goalN : '') + '</span></header>' +
        '<div class="asm-math"><div><small>Amount</small><b>' + area + (a.waste ? ' + ' + a.waste + '% waste = ' + qn : '') + ' ' + un + '</b></div>' +
        (pp ? '<div><small>Product</small><b>' + money(pp) + '</b></div>' : '') +
        '<div><small>' + (lab ? 'Labour (rate &minus; ' + money(lab) + ')' : RI.v3 && isAllin(a) ? 'Rate, Low to High' : 'Labour, Low to High') + '</small><b>' + money(llo) + ' to ' + money(lhi) + '</b></div>' +
        '<div class="asm-res"><small>The line</small><b>' + money(qn * (pp + llo)) + ' to ' + money(qn * (pp + lhi)) + '</b></div></div>' +
        '<p class="small muted">' + (lab ? 'Amount &times; (product + labour), where labour is the rate minus the product it includes.' : RI.v3 && isAllin(a) ? 'Amount &times; rate. The rate includes the product.' : 'Amount &times; (product + labour).') + ' Always a Low and a High, never one number.</p></section>';
    }
    /* Side: rooms, what the homeowner reads, versions */
    var side = '<aside class="asm-side"><section class="c-card asm-card"><header><h2>Rooms it can go in</h2><span class="small muted">' + a.rooms.length + '</span></header><div class="asm-rooms">' + a.rooms.filter(function(x){ return compRooms(a.comp).indexOf(x) > -1; }).map(function(x){ return '<span class="c-chip">' + esc(x) + '</span>'; }).join('') + '</div></section>' +
      '<section class="c-card asm-card"><header><h2>What the homeowner reads</h2></header><div class="asm-hv"><b>' + esc(a.name) + '</b><p>' + esc(a.desc || 'No description yet.') + '</p>' + (a.swap ? '<span class="asm-swap">Swap allowed</span>' : '') + '</div></section>' +
      '<section class="c-card asm-card"><header><h2>Versions</h2></header><ol class="asm-vers">' +
        (a0.draft ? '<li><span class="lb ' + (qd ? 'lb-queued' : 'lb-draft') + '">' + (qd ? 'Queued' : 'Draft') + '</span><span>' + (qd ? 'In the publish queue since ' + C.ago(qd.at) + '. Not published yet.' : 'Saved by ' + esc(a0.by) + ', ' + C.ago(a0.at) + '. Not published yet.') + '</span></li>' :
          (qd ? '<li><span class="lb lb-queued">v' + (a0.v + 1) + '</span><span>In the publish queue since ' + C.ago(qd.at) + '</span></li>' : '') +
          Array.apply(null, {length:Math.min(a0.v, 3)}).map(function(x, i){ var v = a0.v - i; return '<li><span class="lb ' + (i ? 'lb-off' : 'lb-pub') + '">v' + v + '</span><span>' + (i ? 'Replaced' : 'Live') + ' &middot; ' + C.date(a0.at - i * 21 * DAY) + ' &middot; ' + (v === 1 ? 'First published' : i ? 'New supplier prices' : 'Linked the new rate version') + '</span></li>'; }).join('')) + '</ol></section></aside>';
    /* A live assembly: the waiting version, and the bar for unsaved changes */
    var waiting = live && qd && !ch.length ? '<div class="asm-pend">' + RI.icon('clock', 'i-sm') + '<span><b>v' + (a0.v + 1) + ' is in the publish queue.</b> ' + esc(qd.summary || '') + ' Homeowners see v' + a0.v + ' until Sam publishes it.</span><a class="btn btn-secondary btn-sm" href="#/publish">Open the publish queue</a></div>' : '';
    var bar = ch.length ? '<div class="c-savebar asm-bar" role="region" aria-label="Unsaved changes"><span>' + RI.icon('info', 'i-sm') + '<span><b>Unsaved changes:</b> ' + esc(ch.join('; ')) + '. Saving makes v' + (a0.v + 1) + ' a draft' + (qd ? ' and replaces the one in the queue' : '') + '; v' + a0.v + ' stays live until Sam publishes it.</span></span>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-act="undo">Undo</button><button type="button" class="btn btn-primary btn-sm" data-act="savedraft">Save as draft</button></div>' : '';
    view.innerHTML = C.page({back:['#/assemblies', 'Assemblies'], kicker:'<code>' + a0.code + '</code> &middot; ' + tradeOf(a0), title:esc(a.name),
      sub:status(a0) + (live && qd ? ' <span class="asm-subq">v' + (a0.v + 1) + ' is in the publish queue</span>' : '') + (ch.length ? ' <span class="lb lb-draft">Unsaved changes</span>' : ''),
      actions:'<button type="button" class="btn btn-secondary" data-act="edit">' + RI.icon('pencil', 'i-sm') + 'Edit details</button>' +
        (g === 0 ? '<button type="button" class="btn btn-primary" data-act="send">Send to the publish queue' + RI.icon('arrow', 'i-sm') + '</button>' : g === 1 ? '<a class="btn btn-primary" href="#/publish">Open the publish queue' + RI.icon('arrow', 'i-sm') + '</a>' : ''),
      body:waiting + '<div class="asm-grid"><div class="asm-main">' + labour + prods + ex + work + '</div>' + side + '</div>' + bar +
        '<div class="c-mt">' + C.note('Sample data. Sam\'s cost assembly registry replaces it.') + '</div>'});
    if(!C.can('rulebook.edit')){ view.querySelectorAll('[data-act]').forEach(function(b){ b.remove(); }); var bb = view.querySelector('.asm-bar'); if(bb) bb.remove();
      var hd = view.querySelector('.c-head-t'); if(hd) hd.insertAdjacentHTML('beforeend', C.note('Read only. Changing assemblies needs the rulebook.edit permission.')); }
    RI.fillIcons(view);
    C.crumb(a.name);
    view.addEventListener('click', function(e){
      var t = e.target.closest('[data-act]'); if(!t) return;
      var act = t.getAttribute('data-act');
      if(act === 'rate') ratePick(target(), changed);
      else if(act === 'prod') prodPick(target(), t.getAttribute('data-k'), changed);
      else if(act === 'edit') addForm(target(), changed);
      else if(act === 'undo'){ delete PEND[a0.code]; C.toast('Changes undone.'); C.render(); }
      else if(act === 'savedraft' && !done){ C.toast(todo[0][1] ? 'Pick a product that fits, or another job, for ' + missing(a).join(', ') + ' first.' : 'Link a labour rate in ' + un + ' first.');
        var c2 = view.querySelector(todo[0][1] ? '.asm-slots' : '.asm-rate-row, .asm-empty'); if(c2){ c2.scrollIntoView({behavior:'smooth', block:'center'}); c2.classList.add('asm-flash'); setTimeout(function(){ c2.classList.remove('asm-flash'); }, 1600); } }
      else if(act === 'savedraft'){
        C.askWhy('Assembly ' + a0.code + ', v' + (a0.v + 1), ch.join('. ') + '.', function(why){
          C.addDraft({area:'assemblies', ref:a0.code, title:'Change ' + a0.code + ': ' + a0.name + ', v' + (a0.v + 1), summary:ch.join('. ') + '.', after:C.copy(a), why:why});
          delete PEND[a0.code]; C.toast('v' + (a0.v + 1) + ' is in the publish queue. v' + a0.v + ' stays live until Sam publishes it.'); C.render(); });
      }
      else if(act === 'send' && !done){ var miss = todo.filter(function(x){ return !x[1]; })[0][0];
        C.toast(miss === 'rate' ? (wrongPart(a) ? 'Change the rate to one for the ' + cs(a.comp) + ' first.' : 'Link a labour rate in ' + un + ' first.') : 'Pick a product, or another job, for ' + missing(a).join(', ') + ' first.');
        var card = view.querySelector(miss === 'rate' ? '.asm-rate-row, .asm-empty' : '.asm-slots'); if(card){ card.scrollIntoView({behavior:'smooth', block:'center'}); card.classList.add('asm-flash'); setTimeout(function(){ card.classList.remove('asm-flash'); }, 1600); } }
      else if(act === 'send'){ var sum = sumOf(a0);
        C.askWhy('New assembly ' + a0.code + ': ' + a0.name, sum, function(why){ C.addDraft({area:'assemblies', ref:a0.code, isNew:true, title:'New assembly ' + a0.code + ': ' + a0.name, summary:sum, why:why}); save(); C.toast('In the publish queue. Sam publishes it there.'); C.render(); }); }
    });
  }, {nav:'assemblies', perm:'rulebook.view'});
})();
