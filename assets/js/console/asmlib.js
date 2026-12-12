/* Console: Rulebook > Assemblies, v3 only (?v=3; Dec 9, 2026). The assembly library on one page with tabs.
   Sam, 8 Dec call: the assembly is the thing ("tile floor would be the assembly") and its actions are "two different
   variables", crossed together with his actions list. So: Assemblies (the things) · Actions (the 8 standard actions,
   written once) · Assemblies × actions (one rate for each pair) · Plans by condition (the action each plan takes, by the
   item's condition; client flooring library section 3, rule PKG-001-F). Clicking an assembly opens its page.
   Components, units and rooms come from Room templates; rates from Rates (Midwest, with v3's "what the price covers");
   products from Products. Saving: a set-up assembly saves at once; a live one goes to the publish queue as one draft
   (area "asmlib") and Sam publishes it. assemblies.js keeps v2 and shares its lists through C.asmShared. Sample data.
   Preview: mockups/assembly-library/one-page.html. */
(function(){
  var RI = window.RI, C = RI.Con, doc = document, DAY = 86400000, now = Date.now(), esc = RI.esc;
  if(!RI.v3 || !C.asmShared) return;
  var S = C.asmShared, UNIT = S.UNIT, TN = {E:'Essential', S:'Standard', P:'Premium'}, PL = ['E', 'S', 'P'];
  var SHORT = {'sq ft':'SF', 'linear ft':'LF', each:'EA', set:'Sets'};   /* set: door hardware (Dec 12) */
  var WT = {}; Object.keys(C.WORK || {}).forEach(function(k){ if(k !== 'SY') WT[k] = C.WORK[k]; });
  var cat = function(k){ return (C.CATALOG || {})[k] || ['', k || '', '', 'EA']; };
  var compName = function(k){ return cat(k)[1]; };
  var compShort = function(k){ return compName(k).split(',')[0]; };
  var cs = function(k){ return compShort(k).toLowerCase(); };
  var compLabel = function(k){ var x = cat(k); return (x[0] && x[0].indexOf(' ') < 0 ? x[0] + ' ' : '') + x[1]; };
  var compWT = function(k){ return cat(k)[2]; };
  var compUnit = function(k){ return cat(k)[3] || 'EA'; };
  var unitWord = function(k){ return UNIT[compUnit(k)] || 'each'; };
  var tpl = function(){ return C.get('rtpl', {}) || {}; };
  var compRooms = function(k){ var t = tpl(); return Object.keys(t).filter(function(r){ return (t[r].items || []).some(function(x){ return x.k === k; }); }).map(function(r){ return t[r].name; }); };
  var inTemplates = function(k){ var t = tpl(); return Object.keys(t).some(function(r){ return (t[r].items || []).some(function(x){ return x.k === k; }); }); };
  var compsOf = function(wt){ return Object.keys(C.CATALOG || {}).filter(function(k){ return C.CATALOG[k][2] === wt && C.CATALOG[k][3] && inTemplates(k); }); };
  var tradeOf = function(t){ return S.TRADE_OF[compWT(t.comp)] || 'Other'; };
  var money = function(n){ return n == null ? '' : '$' + (n < 100 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US')); };
  var short$ = function(n){ return '$' + (n >= 100 || n === Math.round(n) ? Math.round(n).toLocaleString('en-US') : n.toFixed(2)); };
  var per = function(u){ return u === 'each' ? 'each' : 'per ' + u; };
  var can = function(){ return C.can('rulebook.edit'); };

  /* ---------- The actions: the 8 standard actions [S12], written once (fixed for now) ---------- */
  var ACTS = [
    {k:'retain', n:'Retain', means:'Keep it as it is.', prod:'No', price:'No price', inc:'-'},
    {k:'clean', n:'Clean / service', s:'Clean', means:'Clean or service what is there.', prod:'No', price:'Per sq ft or each', inc:'Protect the area, clean up after'},
    {k:'refinish', n:'Refinish', means:'A new finish on what is there: paint, stain, sand and seal.', prod:'Sometimes: the paint for each plan, unless the rate includes it', price:'Per sq ft, linear ft or front', inc:'Prep and finish coats'},
    {k:'repair', n:'Repair', means:'Fix the damaged part only.', prod:'No', price:'Labor hours or each', inc:'Fix the damaged area and match it in'},
    {k:'resurface', n:'Resurface / reglaze', s:'Resurface', means:'A new coating on the surface, like a tub reglaze.', prod:'No, the coating is in the rate', price:'Each or per sq ft', inc:'Clean, etch and coat'},
    {k:'replace', n:'Replace', means:'Take the old one out and put a new one in.', prod:'Yes: the product for each plan', price:'Per sq ft, linear ft or each', inc:'Remove and dispose of the old one, install the new one'},
    {k:'add', n:'Add / upgrade', s:'Add', means:'Put in something new where there was none, or a better one.', prod:'Yes: the product for each plan', price:'Each or per unit', inc:'Install and connect'},
    {k:'inspect', n:'Inspect / verify', s:'Inspect', means:'A pro checks it before the work is priced.', prod:'No', price:'Per visit', inc:'One visit and a short note'}
  ];
  var AK = {}; ACTS.forEach(function(a){ AK[a.k] = a; });
  var PRICED = ['clean', 'refinish', 'repair', 'resurface', 'replace', 'add', 'inspect'];
  var an = function(k){ return (AK[k] || {}).n || k; }, ash = function(k){ var a = AK[k] || {}; return a.s || a.n || k; };
  /* The client's master component matrix [S06], its words put on the 8 (paint = refinish, patch = repair, recoat, reglaze
     and coat = resurface). Used for a new assembly; a sample assembly keeps its own list, by its material */
  var ALLOWED = {floor:['clean', 'refinish', 'repair', 'replace'], walls:['repair', 'refinish'], ceil:['repair', 'refinish'], tr04:['repair', 'refinish', 'replace'], tr03:['repair', 'refinish', 'replace'],
    tr01:['refinish', 'replace'], tr02:['repair', 'replace'], cab:['refinish', 'replace'], ctop:['repair', 'replace'], bspl:['clean', 'resurface', 'replace'], fauc:['repair', 'replace'], sink:['repair', 'replace'],
    ba05:['repair', 'replace'], ba06:['resurface', 'replace'], ba08:['clean', 'resurface', 'replace'], ba01:['refinish', 'replace'], recess:['replace', 'add'], deco:['replace'], light:['replace'], dev:['repair', 'replace'],
    appl:['repair', 'replace', 'add'], brick:['clean', 'repair', 'resurface'], entry:['refinish', 'repair', 'replace'], gdoor:['repair', 'refinish', 'replace'], fence:['repair', 'replace'], drive:['repair', 'replace'], land:['clean', 'replace']};
  /* Each rate says its own component and action (Rates, v3, user Dec 9: "can you add that"). The material a rate is for
     (tile, LVP...) is still read from the demo rates' C.rateMeta and v2's RK */
  var meta = function(c){ return (C.rateMeta || {})[c] || null; };
  /* Shared with Rates (pricing.js), so Add a rate offers the same actions and components: never a second copy */
  C.ACTIONS = ACTS;
  C.compOptions = function(sel){ return Object.keys(WT).filter(function(w){ return compsOf(w).length; }).map(function(w){ return '<optgroup label="' + esc(WT[w]) + '">' + compsOf(w).map(function(c){ return '<option value="' + c + '"' + (c === sel ? ' selected' : '') + '>' + esc(compLabel(c)) + ' (' + compUnit(c) + ')</option>'; }).join('') + '</optgroup>'; }).join(''); };
  /* Components (user, Dec 10): Sam's nine work types, the same as Room templates (reasoning.js C.COMPONENTS, C.compOf).
     Mechanicals are never priced, so they are left out here. itemsOf: a component's items that Room templates use */
  var COMPS = function(){ return (C.COMPONENTS || []).filter(function(c){ return c[0] !== 'SY'; }); };
  var comp9 = function(k){ return C.compOf ? C.compOf(k) : compWT(k); };
  var comp9Name = function(k){ var id = comp9(k), c = (C.COMPONENTS || []).filter(function(x){ return x[0] === id; })[0]; return c ? c[1] : (WT[compWT(k)] || ''); };
  var itemsOf = function(cid){ return Object.keys(C.CATALOG || {}).filter(function(k){ return C.CATALOG[k][2] !== 'SY' && C.CATALOG[k][3] && inTemplates(k) && comp9(k) === cid; }); };
  /* Inspect is priced per visit: an each-rate fits any component */
  var unitOk = function(r, t, k){ return SHORT[r.unit] === compUnit(t.comp) || (k === 'inspect' && r.unit === 'each'); };

  /* ---------- Sample library: the 15 v2 assemblies as 14 things (the two cabinet ones become Kitchen cabinets) ---------- */
  var P = function(name, price, unit){ return {name:name, price:price, per:unit}; };
  var X = function(n, d, tag){ return [n, d, tag]; };
  var R = function(c, hot, e, s, p){ var o = {c:c, hot:!!hot}; [['E', e], ['S', s], ['P', p]].forEach(function(x){ o[x[0]] = {a:x[1][0], t:x[1][1]}; }); return o; };
  var FLOOR_SRC = 'Client flooring library, section 3';
  var SEED = [
    {code:'A-FL-TILE-SF', name:'Tile floor', comp:'floor', kind:'tile', qty:'1.0 × floor area', waste:10, owner:'Flooring', v:3, ago:6, rooms:['Kitchen', 'Laundry', 'Mudroom'],
      desc:'Ceramic or porcelain tile on the floor, set in thinset and grouted.', prods:{S:P('12 by 12 in ceramic, matte', 2.4, 'sq ft'), P:P('12 by 24 in porcelain', 6.5, 'sq ft')}, allowed:['clean', 'repair', 'replace'],
      cells:{replace:{rate:'R-FL-TILE-SF', prod:true, extras:[X('Thinset mortar', '0.08 bag per sq ft', 'in'), X('Sanded grout', '0.15 lb per sq ft', 'in'), X('Cement backer board', '1.0 × sq ft, only over a wood subfloor', 'cond'), X('Removing the old floor', 'Owned by Floor demolition', 'out')],
        inc:['Prep and level the subfloor', 'Thinset, tile and grout', 'Transitions at the doorways', 'Clean-up'], exc:['Moving appliances', 'Subfloor rot found when opened', 'Baseboards (Doors and trim)']}},
      src:FLOOR_SRC, plans:[R('Good tile', 0, ['retain', 'Keep'], ['retain', 'Keep if it matches'], ['retain', 'Keep, or upgrade selectively']), R('Cracked or loose tile', 1, ['repair', 'Check, then repair'], ['repair', 'Check, then repair or replace'], ['replace', 'Check, then replace'])]},
    {code:'A-FL-LVP-SF', name:'LVP floor', comp:'floor', kind:'lvp', qty:'1.0 × floor area', waste:8, owner:'Flooring', v:2, ago:12, rooms:['Kitchen', 'Living room', 'Family room', 'Dining room', 'Bedroom', 'Office', 'Hallway', 'Basement'],
      desc:'Luxury vinyl plank, laid over underlayment.', prods:{E:P('Oak-look LVP, 6 in plank', 2.6, 'sq ft'), S:P('Oak-look LVP, 7 in plank', 3.8, 'sq ft')}, allowed:['repair', 'replace'],
      cells:{replace:{rate:'R-FL-LVP-SF', prod:true, extras:[X('Underlayment', '1.0 × sq ft', 'in'), X('Transition strips', 'One per doorway', 'in')], inc:['Remove carpet or vinyl', 'Underlayment and plank', 'Transitions'], exc:['Stairs', 'Baseboards (Doors and trim)']}},
      src:FLOOR_SRC, plans:[R('Good LVP', 0, ['retain', 'Keep'], ['retain', 'Keep if it matches'], ['retain', 'Keep or upgrade']), R('Damaged LVP', 1, ['repair', 'Repair or replace'], ['repair', 'Repair or replace'], ['replace', 'Replace if justified'])]},
    {code:'A-FL-VNL-SF', name:'Sheet vinyl floor', comp:'floor', kind:'vinyl', qty:'1.0 × floor area', waste:10, owner:'Flooring', draft:true, ago:3, rooms:['Kitchen', 'Laundry'],
      desc:'Sheet vinyl, glued down.', prods:{E:P('Sheet vinyl, basic', 2.2, 'sq ft')}, allowed:['replace'],
      cells:{replace:{rate:'', prod:true, extras:[], inc:['Remove old sheet vinyl', 'New sheet vinyl, glued'], exc:['Subfloor repair']}},
      src:FLOOR_SRC, plans:[R('Dated sheet flooring', 0, ['retain', 'Keep if serviceable'], ['replace', 'Consider LVP replacement'], ['replace', 'Upgrade as appropriate'])]},
    {code:'A-FL-CPT-SF', name:'Carpet', comp:'floor', kind:'carpet', qty:'1.0 × floor area', waste:12, owner:'Flooring', v:1, ago:20, rooms:['Bedroom', 'Family room', 'Basement'],
      desc:'Pad and carpet, stretched in.', prods:{E:P('Polyester carpet, 30 oz', 1.9, 'sq ft'), S:P('Nylon carpet, 40 oz', 3.1, 'sq ft'), P:P('Wool-blend carpet', 6.2, 'sq ft')}, allowed:['clean', 'replace'],
      cells:{replace:{rate:'R-FL-CPT-SF', prod:true, extras:[X('Pad', '1.0 × sq ft', 'in'), X('Tack strip', 'Edges of the room', 'in')], inc:['Remove old carpet and pad', 'New pad and carpet'], exc:['Furniture moving']}},
      src:FLOOR_SRC, plans:[R('Good carpet', 0, ['clean', 'Clean or keep'], ['retain', 'Keep, or replace to match connected rooms'], ['replace', 'Consider an upgrade']), R('Stained or damaged carpet', 1, ['replace', 'Replace'], ['replace', 'Replace'], ['replace', 'Replace'])]},
    {code:'A-FL-HWR-SF', name:'Hardwood floor', comp:'floor', kind:'wood', qty:'1.0 × floor area', waste:0, owner:'Flooring', v:4, ago:9, rooms:['Living room', 'Dining room', 'Bedroom', 'Hallway'],
      desc:'Solid or engineered hardwood.', prods:{}, allowed:['refinish', 'repair', 'replace'],
      cells:{refinish:{rate:'R-FL-HWR-SF', prod:false, extras:[], inc:['Sand, stain if chosen, two coats'], exc:['Board replacement']}},
      src:FLOOR_SRC, plans:[R('Good hardwood', 0, ['retain', 'Keep'], ['refinish', 'Keep or refinish'], ['refinish', 'Refinish, or upgrade selectively']), R('Worn hardwood', 0, ['repair', 'Repair or refinish'], ['refinish', 'Refinish'], ['refinish', 'Refinish, or replace if justified'])]},
    {code:'A-PT-WALL-SF', name:'Interior walls', comp:'walls', kind:'paint', qty:'1.0 × wall area', waste:5, owner:'Painting', v:4, ago:8, rooms:['Kitchen', 'Living room', 'Family room', 'Dining room', 'Bedroom', 'Office', 'Hallway', 'Laundry', 'Mudroom', 'Basement', 'Entry'],
      desc:'Painted drywall walls.', prods:{E:P('Contractor flat, white', 28, 'gallon'), S:P('Low-VOC eggshell', 48, 'gallon'), P:P('Premium scrubbable matte', 72, 'gallon')}, allowed:['repair', 'refinish'],
      cells:{refinish:{rate:'R-PT-WALL-SF', prod:true, extras:[X('Primer on patches', 'Spot prime only', 'in'), X('Drywall repair', 'Owned by Drywall repair', 'out')], inc:['Patch nail holes', 'Two coats'], exc:['Drywall repair', 'Trim and doors (own job)']}}, plans:[]},
    {code:'A-PT-CEIL-SF', name:'Ceilings', comp:'ceil', kind:'paint', qty:'1.0 × ceiling area', waste:5, owner:'Painting', v:2, ago:14, rooms:['Kitchen', 'Living room', 'Family room', 'Dining room', 'Bedroom', 'Office', 'Hallway', 'Laundry', 'Basement', 'Entry'],
      desc:'Painted ceilings.', prods:{E:P('Ceiling flat, white', 32, 'gallon'), S:P('Ceiling flat, white', 32, 'gallon'), P:P('Stain-blocking ceiling flat', 52, 'gallon')}, allowed:['repair', 'refinish'],
      cells:{refinish:{rate:'R-PT-CEIL-SF', prod:true, extras:[], inc:['Primer where stained', 'One finish coat'], exc:['Popcorn removal']}}, plans:[]},
    {code:'A-CB-CAB-LF', name:'Kitchen cabinets', comp:'cab', kind:'cabinets', qty:'1.0 × cabinet run', waste:0, owner:'Cabinets', v:2, ago:11, rooms:['Kitchen'],
      desc:'Base and wall cabinets.', prods:{P:P('Painted shaker, soft close', 310, 'linear ft')}, allowed:['refinish', 'replace'],
      cells:{refinish:{rate:'R-CB-REF-LF', prod:false, extras:[X('Bonding primer', '', 'in'), X('New pulls', 'Satin brass pull, 5 in, $9.00 each', 'cond')], inc:['Protect, degrease, sand, prime', 'Two finish coats', 'New pulls'], exc:['Hidden damage', 'Countertops (own job)']},
        replace:{rate:'R-CB-INST-LF', prod:true, extras:[], inc:['Remove old cabinets', 'Set, level and fix', 'Hardware'], exc:['Countertops (own job)', 'Plumbing disconnects (one plumbing job)']}},
      src:'Standard from the client\'s cabinet rules; Essential and Premium proposed, to confirm',
      plans:[R('Good, modern', 0, ['retain', 'Keep'], ['retain', 'Keep'], ['replace', 'Replace only if the design calls for it']), R('Dated but sound', 0, ['retain', 'Keep, minor repairs only'], ['refinish', 'Refinish (paint), new pulls'], ['refinish', 'Refinish or replace, by design choice']),
        R('Water damage or failing boxes', 1, ['replace', 'Check, then replace'], ['replace', 'Check, then replace'], ['replace', 'Check, then replace'])]},
    {code:'A-CT-LAM-SF', name:'Laminate countertop', comp:'ctop', kind:'countertop', qty:'1.0 × counter area', waste:0, owner:'Cabinets', draft:true, ago:4, rooms:['Kitchen'],
      desc:'Post-formed laminate countertop.', prods:{}, allowed:['repair', 'replace'],
      cells:{replace:{rate:'R-CB-CTL-LF', prod:false, extras:[], inc:['Remove old top', 'New top, installed'], exc:['Sink disconnect (one plumbing job)']}}, plans:[]},
    {code:'A-TR-BASE-LF', name:'Baseboards', comp:'tr04', kind:'baseboard', qty:'1.0 × room perimeter', waste:10, owner:'Doors and trim', v:3, ago:10, rooms:['Kitchen', 'Living room', 'Family room', 'Dining room', 'Bedroom', 'Office', 'Hallway', 'Laundry', 'Mudroom', 'Basement', 'Entry'],
      desc:'Primed pine baseboard.', prods:{}, allowed:['repair', 'refinish', 'replace'],
      cells:{replace:{rate:'R-CP-BASE-LF', prod:false, extras:[X('Caulk and paint', '', 'in')], inc:['Remove old, fit new, caulk, paint'], exc:[]}}, plans:[]},
    {code:'A-DR-INT-EA', name:'Interior doors', comp:'tr01', kind:'door', qty:'1 per door', waste:0, owner:'Doors and trim', v:2, ago:15, rooms:['Bedroom', 'Office', 'Basement'],
      desc:'Interior passage door slabs.', prods:{E:P('Hollow-core flush slab', 95, 'each'), S:P('Solid-core shaker slab', 210, 'each'), P:P('Solid-core shaker, 2 panel', 290, 'each')}, allowed:['refinish', 'replace'],
      cells:{replace:{rate:'R-CP-DOOR-EA', prod:true, extras:[X('Hinges and latch', '', 'in')], inc:['Remove old slab', 'Hang, fit, hardware'], exc:['Frame repair', 'Painting the door (Painting owns it)']}}, plans:[]},
    {code:'A-PL-FAU-EA', name:'Faucet', comp:'fauc', kind:'faucet', qty:'1 per faucet', waste:0, owner:'Plumbing', v:2, ago:16, rooms:['Kitchen'],
      desc:'Kitchen faucet.', prods:{E:P('Single-handle faucet', 145, 'each'), S:P('Pull-down faucet, stainless', 220, 'each'), P:P('Pull-down faucet, brushed brass', 390, 'each')}, allowed:['repair', 'replace'],
      cells:{replace:{rate:'R-PL-FAU-EA', prod:true, extras:[X('Supply lines', '', 'in')], inc:['Shut off, remove, fit, test'], exc:['Valve replacement']}}, plans:[]},
    {code:'A-PL-SHV-EA', name:'Shower valve', comp:'ba09', kind:'valve', qty:'1 per shower', waste:0, owner:'Plumbing', draft:true, ago:2, rooms:['Primary bathroom', 'Secondary bathroom'],
      desc:'Shower valve, trim, head and spout.', prods:{S:P('Pressure-balanced valve and trim', 210, 'each')}, allowed:['replace'],
      cells:{replace:{rate:'R-PL-SHV-EA', prod:true, extras:[], inc:['Open wall, swap valve, close'], exc:['Tile repair (Bathroom owns it)']}}, plans:[]},
    {code:'A-EL-DEV-EA', name:'Outlets and switches', comp:'dev', kind:'device', qty:'1 per device', waste:0, owner:'Electrical', v:2, ago:18, rooms:['Kitchen', 'Living room', 'Family room', 'Dining room', 'Bedroom', 'Office', 'Hallway'],
      desc:'Switches, outlets and cover plates.', prods:{E:P('Standard device and plate', 6, 'each'), S:P('Decora device and plate', 9, 'each'), P:P('Screwless plate, USB outlet', 28, 'each')}, allowed:['repair', 'replace'],
      cells:{replace:{rate:'R-EL-DEV-EA', prod:true, extras:[], inc:['Swap device and plate'], exc:['New circuits']}}, plans:[]}
  ];
  /* Eight more (user, Dec 12: "can you add a few assemblies yourself"): items that now have a rate for every action and
     products in each plan. Published, each action linked to its Midwest rate; added once to a saved library (fix.more8) */
  var MORE8 = [
    {code:'A-BA-TOI-EA', name:'Toilet', comp:'ba05', kind:'toilet', qty:'1 per toilet', waste:0, owner:'Plumbing', v:1, ago:1, rooms:['Primary bathroom', 'Secondary bathroom', 'Half bathroom'],
      desc:'Floor-mounted toilet, bowl and tank.', prods:{E:P('Round-front, 1.6 gpf', 140, 'each'), S:P('Comfort height elongated, 1.28 gpf', 290, 'each'), P:P('One-piece skirted, soft close', 560, 'each')}, allowed:['clean', 'repair', 'replace', 'inspect'],
      cells:{clean:{rate:'R-TOI-CLN-EA', prod:false, extras:[], inc:['Descale bowl and tank', 'New seat bolts'], exc:['Replacing parts']},
        repair:{rate:'R-TOI-RPR-EA', prod:false, extras:[X('Fill valve and flapper', '', 'in')], inc:['Fix the running or leaking part', 'Test for leaks'], exc:['Cracked bowl or tank (replace)']},
        replace:{rate:'R-TOI-RPL-EA', prod:true, extras:[X('Wax ring and bolts', '', 'in'), X('Supply line', '', 'in'), X('New flange', 'Only if the old one is broken', 'cond')], inc:['Remove and dispose of the old toilet', 'Set, seal and test the new one'], exc:['Floor repair under the toilet']},
        inspect:{rate:'R-TOI-INS-EA', prod:false, extras:[], inc:['One visit and a short note'], exc:[]}},
      src:'Proposed from the bathroom rates, to confirm',
      plans:[R('Works, looks fine', 0, ['retain', 'Keep'], ['retain', 'Keep'], ['replace', 'Replace to match the new bath']), R('Running or leaking', 1, ['repair', 'Repair'], ['repair', 'Repair, or replace if old'], ['replace', 'Replace']),
        R('Cracked', 1, ['replace', 'Replace'], ['replace', 'Replace'], ['replace', 'Replace'])]},
    {code:'A-BA-VAN-EA', name:'Bathroom vanity', comp:'ba01', kind:'vanity', qty:'1 per vanity', waste:0, owner:'Bathroom', v:1, ago:1, rooms:['Primary bathroom', 'Secondary bathroom', 'Half bathroom'],
      desc:'Vanity cabinet with its top, sink and faucet.', prods:{E:P('24 in vanity, chrome faucet', 285, 'each'), S:P('24 in shaker vanity, single-handle faucet', 430, 'each'), P:P('30 in floating vanity, matte faucet', 890, 'each')}, allowed:['refinish', 'repair', 'replace'],
      cells:{refinish:{rate:'R-VAN-RFN-EA', prod:false, extras:[X('New pulls', '', 'cond')], inc:['Sand, prime and paint the cabinet'], exc:['The top and sink']},
        repair:{rate:'R-VAN-RPR-EA', prod:false, extras:[], inc:['Fix doors, drawers and hinges'], exc:['Water-damaged boxes (replace)']},
        replace:{rate:'R-PL-VAN-EA', prod:true, extras:[X('Drain and supply lines', '', 'in')], inc:['Remove the old vanity', 'Set, level and connect the new one'], exc:['Wall repair behind the vanity', 'The mirror']}},
      src:'Proposed from the bathroom rates, to confirm',
      plans:[R('Sound, dated', 0, ['retain', 'Keep'], ['refinish', 'Refinish, new pulls'], ['replace', 'Replace']), R('Water damage', 1, ['replace', 'Replace'], ['replace', 'Replace'], ['replace', 'Replace'])]},
    {code:'A-BA-TUB-EA', name:'Bathtub', comp:'ba06', kind:'tub', qty:'1 per tub', waste:0, owner:'Bathroom', v:1, ago:1, rooms:['Primary bathroom', 'Secondary bathroom'],
      desc:'Bathtub, with its surround when replaced.', prods:{E:P('Acrylic tub, one-piece surround', 340, 'each'), S:P('Acrylic tub, subway tile surround', 560, 'each'), P:P('Freestanding tub, porcelain slab walls', 2100, 'each')}, allowed:['resurface', 'repair', 'replace'],
      cells:{resurface:{rate:'R-TB-RSF-EA', prod:false, extras:[], inc:['Clean, etch and reglaze the tub'], exc:['Chips deeper than the glaze']},
        repair:{rate:'R-TB-RPR-EA', prod:false, extras:[], inc:['Fix chips and the drain'], exc:['Cracks through the tub']},
        replace:{rate:'R-TB-RPL-EA', prod:true, extras:[X('Drain and overflow', '', 'in'), X('Cement board', 'For a tiled surround', 'cond')], inc:['Remove the old tub', 'Set, level and connect the new one'], exc:['Plumbing moves', 'Floor repair']}},
      src:'Proposed from the bathroom rates, to confirm',
      plans:[R('Worn finish', 0, ['retain', 'Keep'], ['resurface', 'Reglaze'], ['replace', 'Replace']), R('Cracked or leaking', 1, ['replace', 'Replace'], ['replace', 'Replace'], ['replace', 'Replace'])]},
    {code:'A-EX-ENT-EA', name:'Front entry door', comp:'entry', kind:'door', qty:'1 per door', waste:0, owner:'Exterior', v:1, ago:1, rooms:['Front exterior'],
      desc:'The front door, prehung in its frame.', prods:{E:P('Steel flush door, prehung', 260, 'each'), S:P('Fiberglass six-panel, prehung', 640, 'each'), P:P('Fiberglass, two sidelights', 1850, 'each')}, allowed:['refinish', 'repair', 'replace'],
      cells:{refinish:{rate:'R-ENT-RFN-EA', prod:false, extras:[], inc:['Sand, prime and paint both sides'], exc:['New hardware']},
        repair:{rate:'R-ENT-RPR-EA', prod:false, extras:[X('Weatherstripping', '', 'in')], inc:['Fix the latch, hinges and seal'], exc:['Rotten frame (replace)']},
        replace:{rate:'R-CP-EXD-EA', prod:true, extras:[X('Lockset', 'Kept if it works', 'cond')], inc:['Remove the old door and frame', 'Set, shim, seal and trim the new one'], exc:['Painting (Painting owns it)', 'Masonry around the frame']}},
      src:'Proposed from the exterior rates, to confirm',
      plans:[R('Sound, faded', 0, ['retain', 'Keep'], ['refinish', 'Refinish'], ['replace', 'Replace']), R('Drafty or sticking', 1, ['repair', 'Repair'], ['repair', 'Repair'], ['replace', 'Replace'])]},
    {code:'A-EX-WIN-EA', name:'Windows', comp:'win', kind:'window', qty:'1 per window', waste:0, owner:'Exterior', v:1, ago:1, rooms:['Front exterior', 'Rear exterior', 'Side exterior'],
      desc:'Window units, sash and frame.', prods:{E:P('Vinyl double-hung, builder grade', 280, 'each'), S:P('Vinyl double-hung, low-E', 420, 'each'), P:P('Fiberglass double-hung, low-E', 780, 'each')}, allowed:['clean', 'repair', 'replace'],
      cells:{clean:{rate:'R-WIN-CLN-EA', prod:false, extras:[], inc:['Clean glass, tracks and screens'], exc:[]},
        repair:{rate:'R-WIN-RPR-EA', prod:false, extras:[X('Glazing and caulk', '', 'in')], inc:['Free the sash, fix the lock, reseal'], exc:['Fogged glass (replace the unit)']},
        replace:{rate:'R-WIN-RPL-EA', prod:true, extras:[X('Flashing tape', '', 'in')], inc:['Remove the old unit', 'Fit, insulate and seal the new one'], exc:['Interior trim (Doors and trim)', 'Rotten framing']}},
      src:'Proposed from the exterior rates, to confirm',
      plans:[R('Sound', 0, ['retain', 'Keep'], ['retain', 'Keep'], ['replace', 'Replace for efficiency']), R('Fogged or failing', 1, ['repair', 'Repair'], ['replace', 'Replace'], ['replace', 'Replace'])]},
    {code:'A-EL-FAN-EA', name:'Ceiling fan', comp:'cfan', kind:'fan', qty:'1 per fan', waste:0, owner:'Electrical', v:1, ago:1, rooms:['Living room', 'Family room', 'Bedroom'],
      desc:'Ceiling fan with or without a light.', prods:{E:P('42 in ceiling fan, white', 90, 'each'), S:P('52 in ceiling fan with LED light', 180, 'each'), P:P('52 in smart ceiling fan, remote', 340, 'each')}, allowed:['clean', 'repair', 'replace', 'add'],
      cells:{clean:{rate:'R-FAN-CLN-EA', prod:false, extras:[], inc:['Clean blades and housing'], exc:[]},
        repair:{rate:'R-FAN-RPR-EA', prod:false, extras:[], inc:['Balance, fix the switch or capacitor'], exc:['A burnt motor (replace)']},
        replace:{rate:'R-FAN-RPL-EA', prod:true, extras:[], inc:['Take down the old fan', 'Hang, wire and balance the new one'], exc:['A new ceiling box']},
        add:{rate:'R-FAN-ADD-EA', prod:true, extras:[X('Fan-rated ceiling box', '', 'in'), X('New circuit', 'Only if there is no light there', 'cond')], inc:['Install where there was none'], exc:['Ceiling patch and paint']}},
      src:'Proposed from the electrical rates, to confirm', plans:[]},
    {code:'A-EL-REC-EA', name:'Recessed lights', comp:'recess', kind:'recessed', qty:'1 per light', waste:0, owner:'Electrical', v:1, ago:1, rooms:['Kitchen', 'Living room', 'Family room', 'Hallway'],
      desc:'Recessed LED ceiling lights.', prods:{E:P('4 in LED recessed', 32, 'each'), S:P('6 in LED recessed, color select', 45, 'each'), P:P('4 in LED recessed, dimmer', 48, 'each')}, allowed:['replace', 'add'],
      cells:{replace:{rate:'R-REC-RPL-EA', prod:true, extras:[], inc:['Swap the old can for an LED one'], exc:['Dimmer switch']},
        add:{rate:'R-REC-ADD-EA', prod:true, extras:[X('Wire and connectors', '', 'in')], inc:['Cut in, wire and fit a new light'], exc:['Ceiling patch and paint', 'New circuit']}},
      src:'Proposed from the electrical rates, to confirm', plans:[]},
    {code:'A-TR-CRN-LF', name:'Crown moulding', comp:'tr08', kind:'crown', qty:'1.0 × room perimeter', waste:10, owner:'Doors and trim', v:1, ago:1, rooms:['Living room', 'Dining room', 'Family room'],
      desc:'Crown moulding where the wall meets the ceiling.', prods:{E:P('Primed MDF crown, 3.5 in', 1.8, 'linear ft'), S:P('Primed pine crown, 4.5 in', 3.2, 'linear ft'), P:P('Poplar crown, 5.25 in', 5.4, 'linear ft')}, allowed:['refinish', 'repair', 'replace', 'add'],
      cells:{refinish:{rate:'R-CRN-RFN-LF', prod:false, extras:[], inc:['Fill, caulk and paint'], exc:[]},
        repair:{rate:'R-CRN-RPR-LF', prod:false, extras:[], inc:['Fix loose or cracked runs'], exc:[]},
        replace:{rate:'R-CRN-RPL-LF', prod:true, extras:[X('Nails and caulk', '', 'in')], inc:['Remove, cut, fit and caulk'], exc:['Painting (Painting owns it)']},
        add:{rate:'R-CRN-ADD-LF', prod:true, extras:[X('Nails and caulk', '', 'in')], inc:['Cut, fit and caulk where there was none'], exc:['Painting (Painting owns it)']}},
      src:'Proposed from the trim rates, to confirm', plans:[]}
  ];
  var seedThing = function(s){ var t = C.copy(s); t.draft = !!s.draft; t.v = s.draft ? 0 : s.v; t.at = now - s.ago * DAY; t.by = 'Sam'; delete t.ago; return t; };
  function store(){
    var st = C.get('asmlib', null);
    if(!st || !st.things){ st = {things:SEED.map(function(s){ var t = C.copy(s); t.draft = !!s.draft; t.v = s.draft ? 0 : s.v; t.at = now - s.ago * DAY; t.by = 'Sam'; delete t.ago; return t; }), fix:{cabRate:1}}; C.set('asmlib', st); }
    /* One-time fix (user, Dec 9: "why do I not have a cabinet rate"): Kitchen cabinets × Replace was left empty in the first
       sample. Link the cabinet installation rate from Rates, only where the cell is still empty, so no choice is overwritten */
    st.fix = st.fix || {};
    if(!st.fix.cabRate){ var kc = st.things.filter(function(t){ return t.code === 'A-CB-CAB-LF'; })[0]; if(kc && kc.cells && kc.cells.replace && !kc.cells.replace.rate) kc.cells.replace.rate = 'R-CB-INST-LF'; st.fix.cabRate = 1; C.set('asmlib', st); }
    if(!st.fix.more8){ MORE8.forEach(function(s){ if(!byCode(st, s.code)) st.things.push(seedThing(s)); }); st.fix.more8 = 1; C.set('asmlib', st); }
    return st;
  }
  var save = function(st){ C.set('asmlib', st); };
  var byCode = function(st, c){ return st.things.filter(function(t){ return t.code === c; })[0] || null; };

  /* ---------- Rates, products ---------- */
  /* Rates by region (user, Dec 9: one assembly, one link per action; the house's region picks the price). An action links a
     rate code, the activity: its name, unit, component and action come from the code's Midwest line (or any real region's
     line when the Midwest has none). Low and High come from the line in the region asked for, only when it is checked.
     line = the region has a line for the code; unchk = copied there and not checked yet. Linking always uses the Midwest */
  var HOME = 'Midwest', REG = HOME;
  var regionOK = function(n){ return RI.regions().some(function(g){ return g.name === n; }) ? n : HOME; };
  var regQ = function(sep){ return REG === HOME ? '' : sep + 'region=' + encodeURIComponent(REG); };
  var inReg = function(){ return REG === HOME ? 'here' : 'in the ' + esc(REG); };
  function RT(reg){ reg = reg || HOME; var all = (C.ratesAll ? C.ratesAll() : C.get('rates', [])) || [], names = {}, A = {}, P = {}, o = {};
    RI.regions().forEach(function(g){ names[g.name] = 1; });
    all.forEach(function(r){ if(!r.code || !names[r.region]) return; if(!A[r.code] || (r.region === HOME && A[r.code].region !== HOME)) A[r.code] = r; if(r.region === reg) P[r.code] = r; });
    Object.keys(A).forEach(function(code){ var a = A[code], p = P[code] || null, ok = !!p && p.chk !== false, b = C.rateBasis ? C.rateBasis(p || a) : {basis:'labour', allow:null};
      o[code] = {code:code, name:a.name, desc:a.desc || '', unit:a.unit, comp:a.comp || '', act:a.act || '', region:reg, line:!!p, unchk:!!p && p.chk === false, lo:ok ? p.lo : null, hi:ok ? p.hi : null, v:p ? p.v || 0 : 0, basis:b.basis, allow:b.allow}; });
    return o; }
  /* The codes live assemblies link, for the coverage on Regions (pricing.js) */
  C.asmLinkedCodes = function(){ var o = {}; store().things.forEach(function(t){ if(t.draft) return; t.allowed.forEach(function(k){ var c = t.cells[k]; if(c && c.rate) (o[c.rate] = o[c.rate] || []).push(t.name + ' × ' + an(k)); }); }); return o; };
  function regPick(id){ return '<label class="al-reg"><span>Prices for</span><span class="c-select"><select id="' + id + '">' + RI.regions().map(function(g){ return '<option value="' + esc(g.name) + '"' + (g.name === REG ? ' selected' : '') + '>' + esc(g.name) + (g.live ? '' : ', not live') + '</option>'; }).join('') + '</select></span></label>'; }
  var rateKind = function(c){ var m = meta(c); return m ? m.kind : S.RK[c] ? S.RK[c][1] : ''; };
  /* A rate fits a pair when it is for the thing's component, unit and action; for actions that install something, also its kind */
  function fits(t, act, c, R0){ var r = (R0 || RT())[c]; if(!r) return false;
    if(!unitOk(r, t, act) || r.comp !== t.comp || r.act !== act) return false;
    return !(act === 'replace' || act === 'add') || !rateKind(c) || !t.kind || rateKind(c) === t.kind; }
  function library(){ return (C.productsAll ? C.productsAll() : C.get('products', [])) || []; }
  var libByName = function(n){ return library().filter(function(p){ return p.name === n; })[0] || null; };
  function imgOf(p){ var src = (p && p.img) || ((p && libByName(p.name)) || {}).img || ''; return src ? (src.indexOf('data:') === 0 ? src : RI.img(src)) : ''; }
  function catFor(t){ return library().filter(function(p){ return (S.ITEM_COMP[p.item] || []).indexOf(t.comp) > -1 && p.price != null; })
    .map(function(p){ return {tier:p.tier, name:p.name, price:p.price, per:p.per || 'each', img:p.img || '', kind:S.prodKind({name:p.name, comp:t.comp})}; }); }

  /* ---------- Filled in for the admin (user, Dec 9: fewer steps and inputs): the rate that fits, the library's pick for
     each plan, default plans by condition. The admin only checks and changes what is wrong ---------- */
  function autoRate(t, k, R0){ var R = R0 || RT(), f = Object.keys(R).filter(function(c){ return fits(t, k, c, R); }), priced = f.filter(function(c){ return R[c].lo != null; });
    return {code:priced[0] || f[0] || '', n:f.length, np:priced.length}; }
  function autoProds(t){ var all = catFor(t), o = {};
    PL.forEach(function(k){ var p = all.filter(function(x){ return x.tier === k && (!t.kind || !x.kind || x.kind === t.kind); })[0]; if(p) o[k] = {name:p.name, price:p.price, per:p.per, img:p.img}; }); return o; }
  var has = function(t, k){ return t.allowed.indexOf(k) > -1; };
  /* Good: keep, Premium may upgrade. Worn or dated: clean or refinish. Damaged: fixed in every plan, Essential too (PKG-001-F) */
  function autoPlans(t){
    var up = has(t, 'replace') ? ['replace', 'Replace if the design calls for it'] : has(t, 'refinish') ? ['refinish', 'Refinish'] : ['retain', 'Keep'];
    var fix = has(t, 'repair') ? ['repair', 'Repair'] : has(t, 'resurface') ? ['resurface', 'Resurface'] : has(t, 'replace') ? ['replace', 'Replace'] : ['retain', 'Keep'];
    var rows = [R('Good', 0, ['retain', 'Keep'], ['retain', 'Keep'], up)];
    if(has(t, 'refinish') || has(t, 'clean')) rows.push(R('Worn or dated', 0, has(t, 'clean') ? ['clean', 'Clean'] : ['retain', 'Keep'], has(t, 'refinish') ? ['refinish', 'Refinish'] : ['clean', 'Clean'], up));
    rows.push(R('Damaged', 1, fix, has(t, 'replace') ? ['replace', 'Replace'] : fix, has(t, 'replace') ? ['replace', 'Replace'] : fix));
    return rows; }
  var HOT = /damag|crack|loose|stain|water|fail|broken|rot/i;

  /* ---------- State of a thing ---------- */
  var queued = function(t){ return C.draftFor('asmlib', t.code); };
  /* A live thing's unsaved changes collect here, then go to the publish queue together with one reason (user, Dec 9:
     fewer steps): {w: the working copy, what: one line for each change}. Kept while the console is open */
  var PEND = {};
  /* What the page shows: unsaved changes first, else a change waiting in the queue, else the live thing */
  var working = function(t){ if(PEND[t.code]) return PEND[t.code].w; var d = queued(t); return !t.draft && d && d.after ? d.after : t; };
  var stOf = function(t){ return t.draft ? (queued(t) ? 'sam' : 'setup') : 'live'; };
  function cellState(t, k, R0){
    var c = t.cells[k], R = R0 || RT();
    if(!c) return t.allowed.indexOf(k) > -1 ? 'open' : 'off';
    var r = c.rate ? R[c.rate] : null;
    if(!r) return 'norate'; if(!unitOk(r, t, k)) return 'unit'; if(r.lo == null) return !r.line ? 'noline' : r.unchk ? 'unchk' : 'noprice'; return 'priced';
  }
  function need(t){
    var R = RT(), states = t.allowed.map(function(k){ return cellState(t, k, R); }), priced = states.filter(function(s){ return s === 'priced'; }).length;
    if(stOf(t) === 'live'){ if(PEND[t.code]) return 'Unsaved changes'; var d = queued(t); return d ? 'v' + ((t.v || 0) + 1) + ' in the queue' : ''; }
    if(stOf(t) === 'sam') return 'Sent ' + C.ago(queued(t).at);
    if(states.indexOf('unit') > -1) return 'Units do not match';
    if(!priced) return states.indexOf('noprice') > -1 ? 'Its rate has no price yet' : 'Needs a rate';
    return 'Ready for the publish queue';
  }
  function status(t){ var g = stOf(t); return g === 'setup' ? '<span class="lb lb-draft">Set up</span>' : g === 'sam' ? '<span class="lb lb-queued">In the queue</span>' : '<span class="lb lb-pub">Live <span class="lb-v">v' + t.v + '</span></span>'; }
  /* Whether a pair uses the product of each plan, worked out, never a switch (user, Dec 9: fewer inputs). Replace and Add do,
     unless their rate includes the product and has no product cost; Refinish only for paint bought on its own */
  function usesProduct(t, k, R0){ var c = t.cells[k], r = c && c.rate ? (R0 || RT())[c.rate] : null;
    if(k === 'replace' || k === 'add') return !(r && r.basis === 'installed' && r.allow == null);
    if(k === 'refinish') return t.kind === 'paint' && !(r && r.basis === 'installed');
    return false; }
  var usesProd = function(t){ var R = RT(); return t.allowed.some(function(k){ return t.cells[k] && usesProduct(t, k, R); }); };
  function sumOf(t){ var R = RT();
    return compShort(t.comp) + ', ' + unitWord(t.comp) + '. ' + t.allowed.map(function(k){ var c = t.cells[k], r = c && c.rate ? R[c.rate] : null; return an(k) + ': ' + (r && r.lo != null ? c.rate + ' (' + money(r.lo) + ' to ' + money(r.hi) + ' ' + per(r.unit) + ')' : 'no rate'); }).join('; ') +
      '. Products: ' + PL.map(function(k){ var p = t.prods[k]; return TN[k] + ' ' + (!p ? 'none' : p.keep ? 'keep as is' : p.name); }).join(', ') + '.'; }

  /* ---------- Saving: set up saves at once; live goes to the publish queue (one draft holds the whole thing) ---------- */
  if(C.AREA) C.AREA.asmlib = ['Assembly', 'hammer'];
  C.APPLY.asmlib = function(d){ var st = store(), t = byCode(st, d.ref); if(!t) return; var v = t.v || 0, src = d.after || t;
    Object.keys(t).forEach(function(k){ delete t[k]; }); Object.assign(t, C.copy(src), {draft:false, v:v + 1, at:Date.now(), by:(C.me() || {}).name || 'Sam'}); save(st); };
  C.BEFORE.asmlib = function(d){ var t = byCode(store(), d.ref); return t ? {v:t.v || 0, before:C.copy(t)} : null; };
  function edit(code, what, fn){
    var st = store(), t = byCode(st, code); if(!t) return;
    if(t.draft){ fn(t); t.at = Date.now(); save(st); var qd = queued(t);
      if(qd){ C.addDraft({area:'asmlib', ref:code, isNew:true, title:'New assembly ' + t.name, summary:sumOf(t), after:C.copy(t), why:qd.why}); C.toast('Saved. The draft in the publish queue is updated.'); } else C.toast('Saved.');
      C.render(); return; }
    toPend(t, what, fn); C.render();
  }
  function toPend(t, what, fn){ if(!PEND[t.code]){ var qd = queued(t); PEND[t.code] = {w:C.copy(qd && qd.after ? qd.after : t), what:[]}; } fn(PEND[t.code].w); PEND[t.code].what.push(what); }
  /* The bar for unsaved changes on live assemblies: Undo, or one reason for all of them */
  function pendBar(only){
    var st = store(), codes = Object.keys(PEND).filter(function(c){ return !only || c === only; }); if(!codes.length) return '';
    var names = codes.map(function(c){ var t = byCode(st, c); return t ? t.name : c; });
    return '<div class="al-savebar" role="region" aria-label="Unsaved changes"><span>' + RI.icon('info', 'i-sm') + '<span><b>Unsaved changes on ' + esc(names.join(', ')) + ':</b> ' + esc(codes.map(function(c){ return PEND[c].what.join(' '); }).join(' ')) +
      ' Saving makes ' + (codes.length === 1 ? 'a draft' : codes.length + ' drafts') + ' for Sam; the live ' + (codes.length === 1 ? 'version keeps' : 'versions keep') + ' pricing until he publishes.</span></span>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-pend="undo" data-codes="' + codes.join(',') + '">Undo</button><button type="button" class="btn btn-primary btn-sm" data-pend="save" data-codes="' + codes.join(',') + '">Save as ' + (codes.length === 1 ? 'a draft' : 'drafts') + '</button></div>';
  }
  doc.addEventListener('click', function(e){ var b = e.target.closest('[data-pend]'); if(!b) return; var codes = b.getAttribute('data-codes').split(',').filter(function(c){ return PEND[c]; }); if(!codes.length) return;
    if(b.getAttribute('data-pend') === 'undo'){ codes.forEach(function(c){ delete PEND[c]; }); C.toast('Changes undone.'); C.render(); return; }
    var st = store(), names = codes.map(function(c){ return byCode(st, c).name; });
    C.askWhy(names.length === 1 ? 'Assembly ' + names[0] : names.length + ' assemblies: ' + names.join(', '), codes.map(function(c){ return PEND[c].what.join(' '); }).join(' '), function(why){
      codes.forEach(function(c){ var t = byCode(st, c), qd = queued(t), sum = PEND[c].what.join(' ');
        C.addDraft({area:'asmlib', ref:c, title:'Change ' + t.name + ', v' + (t.v + 1), summary:(qd ? qd.summary + ' ' : '') + sum, after:PEND[c].w, why:why}); delete PEND[c]; });
      C.toast(codes.length === 1 ? 'In the publish queue. The live version keeps pricing until Sam publishes.' : codes.length + ' drafts are in the publish queue.'); C.render(); });
  });

  /* ---------- Small parts ---------- */
  function tags(t, R){ return '<span class="al-tags">' + PRICED.filter(function(k){ return t.allowed.indexOf(k) > -1; }).map(function(k){ var s = cellState(t, k, R);
    return '<span class="al-tag' + (s === 'priced' ? '' : ' off') + '" title="' + an(k) + ': ' + esc(AK[k].means) + ' ' + (s === 'priced' ? 'It has a rate.' : s === 'noline' || s === 'unchk' ? 'No checked price ' + inReg() + ' yet.' : 'No rate yet.') + '">' + ash(k) + '</span>'; }).join('') + '</span>'; }
  function prodSquares(t){ if(!usesProd(t)) return '<span class="asm-allin-t">Included in the rate</span>';
    return '<span class="asm-goals">' + PL.map(function(k){ var p = t.prods[k]; return '<span class="asm-g ' + (!p ? 'none' : p.keep ? 'other' : 'has') + '" title="' + TN[k] + ': ' + esc(!p ? 'no product yet' : p.keep ? 'keeps it as is' : p.name) + '">' + k + '</span>'; }).join('') + '</span>'; }
  /* An action row on the assembly page (user, Dec 9: "fix this UI"): the price on the first line, then one quiet line
     with the code, what the price covers and whether the product is added */
  function rateText(t, k, R){ var c = t.cells[k], r = c && c.rate ? R[c.rate] : null, prod = c ? (usesProduct(t, k, R) ? 'Uses the product' : 'No product') : 'Not set up yet';
    if(!r) return '<span class="al-ar1 muted">No rate yet</span><span class="al-ar2">' + prod + '</span>';
    return '<span class="al-ar1">' + (r.lo == null ? '<span class="asm-miss">' + RI.icon('warn', 'i-sm') + (!r.line ? 'No price ' + inReg() + ' yet' : r.unchk ? 'Not checked ' + inReg() + ' yet' : 'No price yet') + '</span>' : money(r.lo) + ' to ' + money(r.hi) + ' <small>' + per(r.unit) + '</small>') +
      (!unitOk(r, t, k) ? ' <span class="asm-miss">' + RI.icon('warn', 'i-sm') + 'Unit does not match: ' + unitWord(t.comp) + '</span>' : '') + '</span>' +
      '<span class="al-ar2"><code>' + r.code + '</code> &middot; ' + (r.basis === 'installed' ? 'Includes the product' + (r.allow != null ? ' (' + money(r.allow) + ')' : '') : 'Labour only') + ' &middot; ' + prod + '</span>'; }
  /* The Actions tab was removed (user, Dec 9): the 8 actions are fixed, so a read-only tab only added a step. Each action's
     meaning is an "i" tip wherever the action shows (actTip). [key, name, short name on a phone] */
  var TABS = [['things', 'Assemblies', 'Assemblies'], ['grid', 'Assemblies × actions', 'Grid'], ['plans', 'Plans by condition', 'Plans']];
  function actTip(k){ var a = AK[k]; if(!a) return ''; var t = a.means + '\nAlways includes: ' + a.inc.toLowerCase() + '.\nUses a product: ' + a.prod.replace(/^(\w+): /, '$1, ').charAt(0).toLowerCase() + a.prod.replace(/^(\w+): /, '$1, ').slice(1) + '.\nUsual pricing: ' + a.price.toLowerCase() + '.';
    return '<span class="rl-cus al-i" tabindex="0" role="img" data-hint-title="' + esc(a.n) + '" data-hint="' + esc(t) + '" aria-label="' + esc(a.n + ': ' + t.replace(/\n/g, ' ')) + '">' + RI.icon('info', 'i-sm') + '</span>'; }

  /* ---------- The page with tabs ---------- */
  C.route('/assemblies', function(view){
    var st = store(), q = C.query(), tab = TABS.some(function(t){ return t[0] === q.tab; }) ? q.tab : 'things'; REG = regionOK(q.region); var R = RT(REG);
    var bar = '<div class="us-top al-top"><div class="us-tabs" role="tablist" aria-label="Assemblies">' + TABS.map(function(t){ var n = t[0] === 'things' ? st.things.length : null;
      return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '"><span class="al-long">' + t[1] + '</span><span class="al-short">' + t[2] + '</span>' + (n != null ? '<span class="ut-n">' + n + '</span>' : '') + '</button>'; }).join('') + '</div>' + (tab !== 'plans' ? regPick('al-region') : '') + '</div>';
    view.innerHTML = C.page({kicker:'Rulebook', title:'Assemblies',
      sub:'Everything about assemblies in one place: the assemblies, the actions, the rates where they meet, and which action each plan takes. It reads Room templates, Rates and Products, so nothing is typed twice.',
      actions:tab === 'things' ? (C.can('assemblies.export') ? '<button type="button" class="btn btn-secondary" id="al-csv">' + RI.icon('download', 'i-sm') + 'Export CSV</button>' : '') + (C.can('assemblies.import') && C.csv ? '<button type="button" class="btn btn-secondary" id="al-imp">' + RI.icon('upload', 'i-sm') + 'Import CSV</button>' : '') + (can() ? '<button type="button" class="btn btn-primary" id="al-add">' + RI.icon('plus', 'i-sm') + 'Add an assembly</button>' : '') : '',
      body:bar + '<div id="al-body"></div>' + pendBar() + '<div class="c-mt">' + C.note('Sample assemblies. Sam\'s cost assembly registry replaces them.') + '</div>'});
    view.querySelector('.us-tabs').addEventListener('click', function(e){ var b = e.target.closest('[data-tab]'); if(b && b.getAttribute('aria-selected') !== 'true') location.hash = '#/assemblies?tab=' + b.getAttribute('data-tab') + regQ('&'); });
    var rp = view.querySelector('#al-region'); if(rp) rp.addEventListener('change', function(){ REG = regionOK(this.value); location.hash = '#/assemblies?tab=' + tab + regQ('&'); });
    var body = view.querySelector('#al-body');
    ({things:tabThings, grid:tabGrid, plans:tabPlans})[tab](body, st, R, view);
    RI.fillIcons(view);
  }, {nav:'assemblies', perm:'rulebook.view'});

  /* Tab 1: the things */
  function tabThings(body, st, R, view){
    var f = {q:'', trade:'all', s:'all'}, trades = S.TRADES.filter(function(tr){ return st.things.some(function(t){ return tradeOf(t) === tr; }); });
    body.innerHTML = '<div class="asm-tools">' + C.search('al-q', 'Search by assembly, item or action', '') +
      '<label class="c-select asm-sel"><span class="sr">Trade</span><select id="al-trade"><option value="all">All trades</option>' + trades.map(function(tr){ return '<option>' + tr + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="rlb-status" id="al-s" role="radiogroup" aria-label="Readiness"></div><div id="al-list"></div>';
    function draw(){
      var q = f.q.toLowerCase(), rows = st.things.filter(function(t){ return (f.trade === 'all' || tradeOf(t) === f.trade) && (f.s === 'all' || stOf(t) === f.s) &&
        (!q || (t.name + ' ' + t.code + ' ' + compName(t.comp) + ' ' + t.allowed.map(an).join(' ')).toLowerCase().indexOf(q) > -1); });
      var n = function(s){ return st.things.filter(function(t){ return s === 'all' || stOf(t) === s; }).length; };
      body.querySelector('#al-s').innerHTML = [['all', 'All'], ['live', 'Live'], ['sam', 'In the queue'], ['setup', 'Being set up']].map(function(o){
        return '<button type="button" role="radio" data-s="' + o[0] + '" aria-checked="' + (f.s === o[0]) + '">' + o[1] + '<span class="n">' + n(o[0]) + '</span></button>'; }).join('');
      var box = body.querySelector('#al-list');
      if(!rows.length){ box.innerHTML = '<div class="c-empty">' + RI.icon('search') + '<p>No assembly matches. Try another word, or show all trades.</p></div>'; RI.fillIcons(box); return; }
      var html = '<ul class="asm-list al-list" role="list"><li class="asm-head" aria-hidden="true"><span>Assembly</span><span>Actions it can take</span><span>Products by plan</span><span>Status</span><span></span></li>';
      S.TRADES.forEach(function(tr){ var g = rows.filter(function(t){ return tradeOf(t) === tr; }); if(!g.length) return;
        html += '<li class="rlb-grp"><span>' + tr + '</span><small>' + g.length + (g.length === 1 ? ' assembly' : ' assemblies') + '</small></li>';
        g.forEach(function(t0){ var t = working(t0), nd = need(t0);
          html += '<li class="asm-row' + (t0.draft ? ' is-draft' : '') + '"><a class="asm-hit" href="#/assemblies/' + t0.code + regQ('?') + '"><span class="asm-name"><b>' + esc(t.name) + '</b><small><code>' + t0.code + '</code> &middot; ' + esc(compShort(t.comp)) + ' &middot; ' + unitWord(t.comp) + '</small></span>' +
            tags(t, R) + '<span class="asm-pr">' + prodSquares(t) + '</span><span class="asm-st">' + status(t0) + (nd ? '<small>' + nd + '</small>' : '') + '</span><span class="rlb-go">' + RI.icon('chev', 'i-sm') + '</span></a></li>'; }); });
      box.innerHTML = html + '</ul><p class="asm-key"><span class="al-tag">Replace</span> has a rate <span class="al-tag off">Repair</span> allowed, no rate yet &middot; <span class="asm-g has">E</span> the plan has a product <span class="asm-g other">E</span> keeps it as is <span class="asm-g none">E</span> no product yet</p>';
      RI.fillIcons(box);
    }
    draw();
    body.querySelector('#al-q').addEventListener('input', function(e){ f.q = e.target.value; draw(); });
    body.querySelector('#al-trade').addEventListener('change', function(e){ f.trade = e.target.value; draw(); });
    body.querySelector('#al-s').addEventListener('click', function(e){ var b = e.target.closest('[data-s]'); if(b){ f.s = b.getAttribute('data-s'); draw(); } });
    var add = view.querySelector('#al-add'); if(add) add.addEventListener('click', addDialog);
    var alCsv = view.querySelector('#al-csv'); if(alCsv) alCsv.addEventListener('click', function(){ csv(st); });   /* needs assemblies.export */
    var alImp = view.querySelector('#al-imp'); if(alImp) alImp.addEventListener('click', function(){   /* needs assemblies.import */
      if(Object.keys(PEND).length){ C.toast('Send or undo the unsaved changes first.'); return; }
      C.csv.importDialog({title:'Import assemblies', read:asmRead, save:asmSave, count:asmCount, exportCsv:function(){ csv(store()); }, done:function(){ C.render(); },
        help:'One row is one action of one assembly, as in the export. A row with a Code that is here can change the assembly\'s name, add an action it does not have yet, or link a rate (it must fit the item, unit and action). A row with no Code makes a new assembly in Set up: it needs an Assembly name and an Item. Trade, Unit, Low, High, Uses a product, the three plans and Status are not read: they come from the rates or are set on the assembly. Live assemblies get one draft each for Sam; assemblies in Set up are saved at once. <button type="button" class="linkbtn" data-cio-export>Export the assemblies</button> to start from the right columns.'});
    });
  }
  /* ---------- Import CSV (v3, user Dec 12): the export's columns back in. Code finds the assembly; an empty Code makes a
     new one in Set up (Assembly + Item). Per row: the name, an action to add, a rate to link. Nothing is taken away by a
     file. Live assemblies: one draft each in the publish queue; Set up ones are saved at once (csvio.js draws the check) ---------- */
  var actOf = function(v){ v = String(v || '').trim().toLowerCase(); return PRICED.filter(function(k){ var a = AK[k]; return k === v || a.n.toLowerCase() === v || (a.s || '').toLowerCase() === v || a.n.split(' / ')[0].toLowerCase() === v; })[0] || ''; };
  function itemOf(v){ v = String(v || '').trim().toLowerCase(); if(!v) return {why:'No item. A new assembly needs one, as in Rulebook > Room templates.'};
    var keys = Object.keys(C.CATALOG || {}).filter(function(k){ return C.CATALOG[k][2] !== 'SY' && C.CATALOG[k][3]; });
    var hit = keys.filter(function(k){ return compName(k).toLowerCase() === v || compLabel(k).toLowerCase() === v || compShort(k).toLowerCase() === v || k === v; });
    return hit.length === 1 ? {k:hit[0]} : hit.length ? {why:'Two items match ' + v + '. Write the full name, as in the export: ' + hit.map(compName).join(' or ') + '.'} : {why:v + ' is not an item. Items come from the catalog.'}; }
  function asmRead(text){
    var t = C.csv.table(text), st = store(), R = RT(), res = {total:t.total, changes:[], added:[], same:[], bad:[]};
    if(t.total && (!t.has('Code') || !t.has('Action'))){ res.total = 0; res.bad.push([1, 'The file needs a Code and an Action column. Export the assemblies and change that file.', '']); return res; }
    var named = {}, acts = {}, fresh = {};
    t.rows.forEach(function(row, j){
      var g = t.getter(row), n = j + 2, code = g('Code'), nm = g('Assembly'), av = g('Action'), rv = g('Rate'), label = (nm || code || 'Row ' + n) + (av ? ' × ' + av : ''), bad = function(why){ res.bad.push([n, why, label]); };
      var k = actOf(av); if(!av) return bad('No action. Every row needs one, like Replace or Repair.'); if(!k) return bad(av + ' is not one of the actions: ' + PRICED.map(an).join(', ') + '.');
      var t0 = code ? byCode(st, code) : null;
      if(code && !t0) return bad(code + ' is not an assembly code here. Leave Code empty to make a new assembly.');
      if(!t0){
        /* A new assembly: rows with the same name belong to it */
        if(!nm) return bad('No Code and no Assembly name. A new assembly needs a name.');
        var key = nm.toLowerCase();
        if(st.things.some(function(x){ return x.name.toLowerCase() === key; })) return bad('There is already an assembly called ' + nm + '. Write its Code to change it.');
        var fz = fresh[key];
        if(!fz){ var it = itemOf(g('Item')); if(!it.k) return bad(it.why); fz = fresh[key] = {name:nm, comp:it.k, acts:{}, first:n}; }
        if(fz.acts[k]) return bad('Row ' + fz.acts[k].n + ' has the same assembly and action. Only that row is used.');
        var probe = {comp:fz.comp, kind:''};
        if(rv && !R[rv]) return bad(rv + ' is not a rate code. Leave Rate empty to link one that fits, or copy a code from Rates.');
        if(rv && !fits(probe, k, rv, R)) return bad('The rate ' + rv + ' does not fit ' + compShort(fz.comp).toLowerCase() + ' × ' + an(k) + ' (its item, unit or action differ).');
        fz.acts[k] = {n:n, rate:rv};
        res.added.push({n:n, name:nm, meta:'New assembly · ' + compLabel(fz.comp), line:an(k) + (rv ? ', rate ' + rv : ', a fitting rate is linked if there is one'), _new:key, _k:k, _comp:fz.comp, _rate:rv});
        return;
      }
      var w = working(t0), meta = esc(t0.code) + ' · ' + compLabel(t0.comp), diff = [], ops = {};
      var dr = queued(t0), note = dr && !t0.draft ? 'Replaces the draft already in the queue for ' + RI.esc(t0.name) + '.' : '';
      if(acts[t0.code + '|' + k]) return bad('Row ' + acts[t0.code + '|' + k] + ' has the same assembly and action. Only that row is used.'); acts[t0.code + '|' + k] = n;
      if(nm && !named[t0.code]){ named[t0.code] = n; if(nm !== w.name){ diff.push(['Name', esc(w.name), esc(nm)]); ops.name = nm; } }
      var hasA = w.allowed.indexOf(k) > -1, cur = (w.cells[k] || {}).rate || '';
      if(rv && !R[rv]) return bad(rv + ' is not a rate code. Copy a code from Rates, or leave Rate empty.');
      if(rv && rv !== cur && !fits(w, k, rv, R)) return bad('The rate ' + rv + ' does not fit ' + esc(w.name) + ' × ' + an(k) + ' (its item, unit or action differ).');
      if(!hasA){ res.added.push({n:n, name:w.name, meta:meta, line:'Adds the action ' + an(k) + (rv ? ', with the rate ' + rv : ''), note:note, _code:t0.code, _ops:Object.assign(ops, {act:k, rate:rv})}); return; }
      if(rv && rv !== cur){ diff.push(['Rate for ' + an(k), cur || 'none', rv]); ops.act = k; ops.rate = rv; }
      if(!diff.length){ res.same.push({n:n, name:w.name, meta:meta}); return; }
      res.changes.push({n:n, name:w.name, meta:meta, diff:diff, note:note, _code:t0.code, _ops:ops});
    });
    return res;
  }
  var asmCodes = function(res){ var o = {}; res.changes.concat(res.added).forEach(function(x){ o[x._code || ('new:' + x._new)] = 1; }); return Object.keys(o); };
  function asmCount(res){ return asmCodes(res).length; }
  function asmSave(res, file){
    var st = store(), R = RT(), why = 'Imported from ' + (file || 'a CSV file'), n = 0, by = (C.me() || {}).name || 'Sam';
    var apply = function(w, ops, said){
      if(ops.name){ w.name = ops.name; said.push('Name: ' + ops.name); }
      if(ops.act && w.allowed.indexOf(ops.act) < 0){ w.allowed = PRICED.filter(function(k){ return k === ops.act || w.allowed.indexOf(k) > -1; }); said.push('Adds ' + an(ops.act)); }
      if(ops.act){ var a = ops.rate ? {code:ops.rate} : (w.cells[ops.act] && w.cells[ops.act].rate ? null : autoRate(w, ops.act, R));
        if(a && a.code){ w.cells[ops.act] = Object.assign({extras:[], inc:[], exc:[]}, w.cells[ops.act] || {}, {rate:a.code}); said.push(an(ops.act) + ' rate ' + a.code); } }
    };
    /* Changes to assemblies that are here, one draft (or one save) for each */
    var by_ = {}; res.changes.concat(res.added).forEach(function(x){ if(x._code) (by_[x._code] = by_[x._code] || []).push(x._ops); });
    Object.keys(by_).forEach(function(code){
      var t0 = byCode(st, code); if(!t0) return; var said = [];
      if(t0.draft){ by_[code].forEach(function(o){ apply(t0, o, said); }); t0.at = Date.now(); save(st);
        var qd = queued(t0); if(qd) C.addDraft({area:'asmlib', ref:code, isNew:true, title:'New assembly ' + t0.name, summary:sumOf(t0), after:C.copy(t0), why:qd.why}); n++; return; }
      var qd2 = queued(t0), w = C.copy(qd2 && qd2.after ? qd2.after : t0); by_[code].forEach(function(o){ apply(w, o, said); });
      C.addDraft({area:'asmlib', ref:code, title:'Change ' + w.name + ', v' + (t0.v + 1), summary:said.join('. ') + '.', after:w, why:why}); n++;
    });
    /* New assemblies, in Set up as Add an assembly makes them */
    var fresh = {}; res.added.forEach(function(x){ if(x._new){ var f0 = fresh[x._new] = fresh[x._new] || {name:x.name, comp:x._comp, acts:[], rate:{}}; f0.acts.push(x._k); if(x._rate) f0.rate[x._k] = x._rate; } });
    Object.keys(fresh).forEach(function(key){
      var f = fresh[key], c = f.comp; if(!c) return;
      var base = 'A-' + compWT(c) + '-' + f.name.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() + '-' + compUnit(c), code = base, i = 2; while(byCode(st, code)) code = base + '-' + i++;
      var t = {comp:c, kind:'', allowed:PRICED.filter(function(k){ return f.acts.indexOf(k) > -1; }), cells:{}, prods:{}}, cells = {};
      t.allowed.forEach(function(k){ var rr = f.rate[k], a = rr ? {code:rr} : autoRate(t, k, R); if(a.code) cells[k] = {rate:a.code, extras:[], inc:[], exc:[]}; });
      st.things.push({code:code, name:f.name, comp:c, kind:'', qty:compUnit(c) === 'EA' ? '1 per ' + cs(c) : '1.0 × ' + cs(c) + ' ' + (compUnit(c) === 'LF' ? 'length' : 'area'), waste:0, owner:WT[compWT(c)] || 'Other',
        draft:true, v:0, at:Date.now(), by:by, rooms:compRooms(c), desc:'', prods:autoProds(t), allowed:t.allowed, cells:cells, plans:autoPlans(t), src:why});
      C.log('Assembly made', f.name + ' (' + code + ')', why, 'asmlib'); n++;
    });
    save(st); return n;
  }
  function csv(st){
    var R = RT(), q = function(v){ v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [['Assembly', 'Code', 'Trade', 'Item', 'Unit', 'Action', 'Rate', 'Low', 'High', 'Uses a product', 'Essential', 'Standard', 'Premium', 'Status']];
    st.things.forEach(function(t){ t.allowed.forEach(function(k){ var c = t.cells[k] || {}, r = c.rate ? R[c.rate] : null;
      rows.push([t.name, t.code, tradeOf(t), compName(t.comp), unitWord(t.comp), an(k), c.rate || '', r ? r.lo : '', r ? r.hi : '', t.cells[k] && usesProduct(t, k, R) ? 'yes' : 'no'].concat(PL.map(function(p){ var x = t.prods[p]; return !x ? '' : x.keep ? 'keep as is' : x.name; })).concat([['Set up', 'In the queue', 'Live v' + t.v][['setup', 'sam', 'live'].indexOf(stOf(t))]])); }); });
    var url = URL.createObjectURL(new Blob([rows.map(function(r){ return r.map(q).join(','); }).join('\n')], {type:'text/csv'})), l = doc.createElement('a');
    l.href = url; l.download = 'assemblies.csv'; doc.body.appendChild(l); l.click(); l.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    C.toast('Downloaded ' + st.things.length + ' assemblies as a CSV, one row for each action.');
  }

  /* Tab 2: the grid, where they meet */
  function tabGrid(body, st, R){
    var f = {trade:'all', gaps:false}, trades = S.TRADES.filter(function(tr){ return st.things.some(function(t){ return tradeOf(t) === tr; }); });
    body.innerHTML = '<div class="al-tools"><label class="c-select asm-sel"><span class="sr">Trade</span><select id="al-gt"><option value="all">All trades</option>' + trades.map(function(tr){ return '<option>' + tr + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" class="btn btn-secondary" id="al-gaps" aria-pressed="false">Show only gaps</button>' + (can() ? '<button type="button" class="btn btn-primary" id="al-fill">' + RI.icon('check', 'i-sm') + 'Fill the gaps</button>' : '') + '</div>' + (REG === HOME ? '' : '<p class="al-regnote">' + RI.icon('pin', 'i-sm') + '<span>Prices for the <b>' + esc(REG) + '</b>. The links are the same in every region; a missing price is added in <a href="#/rates?region=' + encodeURIComponent(REG) + '">its rates</a>.</span></p>') + '<div id="al-grid"></div>';
    function draw(){
      var html = '<div class="al-scroll"><table class="al-grid"><thead><tr><th scope="col">Assembly</th>' + PRICED.map(function(k){ return '<th scope="col">' + ash(k) + actTip(k) + '</th>'; }).join('') + '</tr></thead><tbody>', shown = 0;
      S.TRADES.forEach(function(tr){ var g = st.things.filter(function(t){ return tradeOf(t) === tr && (f.trade === 'all' || f.trade === tr); }).map(working)
          .filter(function(t){ return !f.gaps || t.allowed.some(function(k){ return cellState(t, k, R) !== 'priced'; }); }); if(!g.length) return;
        html += '<tr class="al-grp"><td colspan="' + (PRICED.length + 1) + '">' + tr + '</td></tr>';
        g.forEach(function(t){ shown++;
          html += '<tr><th scope="row"><a href="#/assemblies/' + t.code + regQ('?') + '"><b>' + esc(t.name) + '</b></a><small>per ' + (compUnit(t.comp) === 'EA' ? 'item' : unitWord(t.comp)) + '</small></th>' + PRICED.map(function(k){ var s = cellState(t, k, R), c = t.cells[k], r = c && c.rate ? R[c.rate] : null, lbl = esc(t.name) + ', ' + an(k);
            if(s === 'off') return '<td><span class="al-cell al-off" aria-label="' + lbl + ': does not apply">—</span></td>';
            if(s === 'priced') return '<td><button type="button" class="al-cell al-rate" data-cell="' + t.code + '|' + k + '" aria-label="' + lbl + ': ' + money(r.lo) + ' to ' + money(r.hi) + '">' + short$(r.lo) + '–' + short$(r.hi) + '<small>' + per(r.unit) + '</small></button></td>';
            return '<td><button type="button" class="al-cell al-gap" data-cell="' + t.code + '|' + k + '" aria-label="' + lbl + ': ' + (s === 'unit' ? 'unit does not match' : s === 'noprice' ? 'its rate has no price yet' : s === 'unchk' ? 'copied ' + inReg() + ', not checked yet' : s === 'noline' ? 'no price ' + inReg() + ' yet' : 'no rate yet') + '">' + (s === 'unit' ? RI.icon('warn', 'i-sm') + 'Unit' : s === 'noprice' ? 'No price' : s === 'unchk' ? 'To check' : s === 'noline' ? 'No price here' : '+ Rate') + '</button></td>'; }).join('') + '</tr>'; }); });
      html += '</tbody></table></div><p class="asm-key"><span class="al-cell al-rate al-k">$11–$18</span> the rate for this action on this assembly <span class="al-cell al-gap al-k">+ Rate</span> applies, no rate yet <span class="al-cell al-off al-k">—</span> does not apply' + (REG === HOME ? '' : ' <span class="al-cell al-gap al-k">To check</span> copied to the ' + esc(REG) + ', not checked <span class="al-cell al-gap al-k">No price here</span> no line in the ' + esc(REG) + ' yet') + '</p>';
      var box = body.querySelector('#al-grid'); box.innerHTML = shown ? html : '<div class="c-empty">' + RI.icon('check') + '<p>No gaps here: every action that applies has a rate.</p></div>'; RI.fillIcons(box);
    }
    draw();
    body.querySelector('#al-gt').addEventListener('change', function(e){ f.trade = e.target.value; draw(); });
    var fb = body.querySelector('#al-fill'); if(fb) fb.addEventListener('click', fillGaps);
    body.querySelector('#al-gaps').addEventListener('click', function(){ f.gaps = !f.gaps; this.setAttribute('aria-pressed', String(f.gaps)); this.textContent = f.gaps ? 'Show all' : 'Show only gaps'; draw(); });
    body.addEventListener('click', function(e){ var b = e.target.closest('[data-cell]'); if(!b) return; if(!can()){ C.toast('Read only. Changing assemblies needs the rulebook.edit permission.'); return; } var x = b.getAttribute('data-cell').split('|'); cellDialog(x[0], x[1]); });
  }

  /* "Fill the gaps": every empty cell where exactly one priced rate fits gets it. Set up saves at once; live goes to the
     save bar, so one reason covers all of them */
  function fillGaps(){
    var st = store(), R = RT(), done = [];
    st.things.forEach(function(t0){
      /* a gap: empty, no rate, a rate with no price yet, or a rate in the wrong unit; filled when exactly one priced rate fits */
      var t = working(t0), ks = t.allowed.filter(function(k){ var s = cellState(t, k, R), a = autoRate(t, k, R); return s !== 'priced' && s !== 'off' && a.np === 1; });
      if(!ks.length) return;
      var apply = function(w){ ks.forEach(function(k){ w.cells[k] = Object.assign(w.cells[k] || {extras:[], inc:[], exc:[]}, {rate:autoRate(w, k, R).code}); }); };
      if(t0.draft){ apply(t0); t0.at = Date.now(); var qd = queued(t0); if(qd) C.addDraft({area:'asmlib', ref:t0.code, isNew:true, title:'New assembly ' + t0.name, summary:sumOf(t0), after:C.copy(t0), why:qd.why}); }
      else toPend(t0, 'Linked ' + ks.map(function(k){ return an(k) + ' to ' + autoRate(t, k, R).code; }).join(', ') + '.', apply);
      done.push(t.name + ' × ' + ks.map(ash).join(', ')); });
    save(st);
    C.toast(done.length ? 'Linked ' + done.length + (done.length === 1 ? ' gap: ' : ' gaps: ') + done.join('; ') + '.' : 'No gap has exactly one rate that fits. Add the missing rates in Rates first.');
    C.render();
  }

  /* Tab 3: plans by condition, all in one place */
  function plansTable(t){
    return '<table class="al-tbl al-plans"><thead><tr><th style="width:26%">Condition</th>' + PL.map(function(k){ return '<th>' + TN[k] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      t.plans.map(function(r){ return '<tr' + (r.hot ? ' class="al-hot"' : '') + '><td><b>' + esc(r.c) + '</b>' + (r.hot ? '<small>Damage</small>' : '') + '</td>' + PL.map(function(k){ var x = r[k] || {}; return '<td><b>' + esc(x.t || an(x.a)) + '</b><small title="' + esc((AK[x.a] || {}).means || '') + '">' + an(x.a) + '</small></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  function tabPlans(body, st){
    var withP = st.things.map(working).filter(function(t){ return t.plans && t.plans.length; }), without = st.things.map(working).filter(function(t){ return !t.plans || !t.plans.length; });
    body.innerHTML = withP.map(function(t){ return '<section class="c-card asm-card al-pcard"><header><h2><a href="#/assemblies/' + t.code + '">' + esc(t.name) + '</a></h2><span class="asm-acts"><span class="small muted">' + esc(t.src || 'Set by the team') + '</span>' +
        (can() ? '<button type="button" class="al-ibtn" data-plans="' + t.code + '" data-hint="Edit" aria-label="Edit the plans for ' + esc(t.name) + '">' + RI.icon('pencil', 'i-sm') + '</button>' : '') + '</span></header><div class="al-scroll al-flat">' + plansTable(t) + '</div></section>'; }).join('') +
      '<p class="asm-key">Shaded rows are damage. It is fixed in every plan, Essential too; the plan only sets how good the result is (rule PKG-001-F).</p>' +
      (without.length ? '<div class="al-none"><p><b>' + without.length + (without.length === 1 ? ' assembly has' : ' assemblies have') + ' no plans by condition yet.</b> Until ' + (without.length === 1 ? 'it has' : 'they have') + ' them, each plan uses the action its rate is for.</p><div class="al-none-l">' +
        without.map(function(t){ return can() ? '<button type="button" class="al-chip" data-plans="' + t.code + '">' + RI.icon('plus', 'i-sm') + esc(t.name) + '</button>' : '<span class="al-chip">' + esc(t.name) + '</span>'; }).join('') + '</div></div>' : '');
    body.addEventListener('click', function(e){ var b = e.target.closest('[data-plans]'); if(b) plansDialog(b.getAttribute('data-plans')); });
  }

  /* ---------- The assembly page: the thing only ---------- */
  C.route('/assemblies/:code', function(view, p){
    var st = store(), t0 = byCode(st, p.code);
    if(!t0){ view.innerHTML = C.page({back:['#/assemblies', 'Assemblies'], title:'No assembly with that code', body:'<div class="c-empty">' + RI.icon('search') + '<p>It may still be a draft in another browser.</p></div>'}); RI.fillIcons(view); return; }
    REG = regionOK(C.query().region); var t = working(t0), qd = queued(t0), R = RT(REG), g = stOf(t0), ed = can();
    var pend = !t0.draft && qd ? '<div class="asm-pend">' + RI.icon('clock', 'i-sm') + '<span><b>v' + (t0.v + 1) + ' is in the publish queue, and this page shows it.</b> ' + esc(qd.summary || '') + ' Homeowners see v' + t0.v + ' until Sam publishes it.</span><a class="btn btn-secondary btn-sm" href="#/publish">Open the publish queue</a></div>' : '';
    /* Change and add on this page are icon buttons; the word is in the tooltip (user, Dec 11) */
    var ib = function(act, k, icon, tip, label, size){ return '<button type="button" class="al-ibtn' + (size ? ' ' + size : '') + '" data-act="' + act + '"' + (k ? ' data-k="' + k + '"' : '') + ' data-hint="' + esc(tip) + '" aria-label="' + esc(label) + '">' + RI.icon(icon, 'i-sm') + '</button>'; };
    var thing = '<section class="c-card asm-card"><header><h2>Assembly</h2>' + (ed ? ib('details', '', 'pencil', 'Edit details', 'Edit the details of ' + t.name) : '') + '</header><dl class="asm-dl">' +
      '<div><dt>Item</dt><dd>' + esc(compLabel(t.comp)) + '</dd></div><div><dt>Component</dt><dd>' + esc(comp9Name(t.comp)) + '</dd></div><div><dt>Measured in</dt><dd>' + unitWord(t.comp) + ', ' + esc(t.qty) + '</dd></div>' +
      '<div><dt>Cost owner</dt><dd>' + esc(t.owner) + ' <small class="muted">One owner, so nothing is charged twice</small></dd></div></dl></section>';
    var slot = function(k){ var pr = t.prods[k];
      if(!pr) return '<div class="asm-slot is-empty"><p class="asm-tier">' + TN[k] + '</p><p class="muted small">No product yet.</p>' + (ed ? '<button type="button" class="btn btn-secondary btn-sm" data-act="prod" data-k="' + k + '">' + RI.icon('plus', 'i-sm') + 'Pick a product</button>' : '') + '</div>';
      if(pr.keep) return '<div class="asm-slot other"><div class="al-slot-h"><p class="asm-tier">' + TN[k] + '</p>' + (ed ? ib('prod', k, 'swap', 'Change the product', 'Change the ' + TN[k] + ' product', 'sm') : '') + '</div><p class="asm-oth">This plan keeps it as is: no product.</p></div>';
      return '<div class="asm-slot' + (k === 'S' ? ' std' : '') + '"><div class="al-slot-h"><p class="asm-tier">' + TN[k] + '</p>' + (ed ? ib('prod', k, 'swap', 'Change the product', 'Change the ' + TN[k] + ' product', 'sm') : '') + '</div><div class="asm-prod">' + (imgOf(pr) ? '<img src="' + imgOf(pr) + '" alt="">' : '<span class="asm-noimg">' + RI.icon('image') + '</span>') +
        '<div><b>' + esc(pr.name) + '</b><span>' + money(pr.price) + ' <small>' + per(pr.per) + '</small></span></div></div></div>'; };
    var gapsP = PL.filter(function(k){ return !t.prods[k] && autoProds(t)[k]; });
    var prods = '<section class="c-card asm-card"><header><h2>Products for each plan</h2>' + (ed && gapsP.length ? '<button type="button" class="btn btn-secondary btn-sm" data-act="autoprod">' + RI.icon('check', 'i-sm') + 'Fill from the Product library</button>' : '<span class="small muted">From Products</span>') + '</header><div class="asm-slots">' + PL.map(slot).join('') + '</div>' +
      /* Waste (user, Dec 9: "where is the wastage setting"): shown and changed here, where it applies, on the product only */
      '<p class="al-waste">' + RI.icon('ruler', 'i-sm') + '<span><b>Waste: ' + (t.waste || 0) + '%</b> added to the product when it is bought, never to the labour.</span>' + (ed ? ib('waste', '', 'pencil', 'Change the waste', 'Change the waste', 'sm') : '') + '</p>' +
      '<p class="small muted al-note">Used only by the actions marked "uses the product" below: Replace and Add, and Refinish when the paint is bought on its own.</p></section>';
    var acts = '<section class="c-card asm-card"><header><h2>Actions it can take</h2><span class="asm-acts"><a class="asm-link" href="#/assemblies?tab=grid">Open in Assemblies × actions</a>' + (ed ? ib('addact', '', 'plus', 'Add an action', 'Add an action to ' + t.name) : '') + '</span></header>' + regPick('al-region-p') + '<ul class="al-acts">' +
      PRICED.filter(function(k){ return t.allowed.indexOf(k) > -1; }).map(function(k){ var s = cellState(t, k, R), c = t.cells[k];
        return '<li' + (s === 'priced' ? '' : ' class="al-dash"') + '><span class="al-an"><b>' + an(k) + '</b>' + actTip(k) + '</span><span class="al-ar">' + rateText(t, k, R) + '</span>' +
          (ed ? (c ? '<button type="button" class="btn btn-secondary btn-sm" data-act="cell" data-k="' + k + '" aria-label="Edit the ' + esc(an(k)) + ' rate">' + RI.icon('pencil', 'i-sm') + 'Edit rate</button>'
            : '<button type="button" class="btn btn-primary btn-sm" data-act="cell" data-k="' + k + '" aria-label="Set up the ' + esc(an(k)) + ' rate">' + RI.icon('plus', 'i-sm') + 'Set up</button>') : '') + '</li>'; }).join('') + '</ul>' +
      '<p class="small muted al-note">Each action\'s rate, extra items and what it includes are set here or in Assemblies × actions; both show the same.</p></section>';
    /* Extra materials and links (user, Dec 9: "we do not show extra material"): as on v2's page, grouped by the action they
       belong to (thinset is for Replace, not for Clean). Edit opens that action with its extra items open */
    var EXT = {in:['In the rate', 'lb-pub'], cond:['Only when needed', 'lb-queued'], out:['Another job', 'lb-off']};
    var exActs = PRICED.filter(function(k){ return t.allowed.indexOf(k) > -1 && t.cells[k] && (t.cells[k].extras || []).length; });
    var extras = '<section class="c-card asm-card"><header><h2>Extra materials and links</h2><span class="small muted">For each action</span></header>' +
      (exActs.length ? exActs.map(function(k){ return '<div class="al-exg"><div class="al-exg-h"><h3>For ' + esc(an(k)) + '</h3>' + (ed ? ib('extras', k, 'pencil', 'Edit the extra items', 'Edit the extra items for ' + an(k), 'sm') : '') + '</div><ul class="asm-extras">' +
        t.cells[k].extras.map(function(x){ var g = EXT[x[2]] || EXT.in; return '<li><span><b>' + esc(x[0]) + '</b>' + (x[1] ? '<small>' + esc(x[1]) + '</small>' : '') + '</span><span class="lb ' + g[1] + '">' + g[0] + '</span></li>'; }).join('') + '</ul></div>'; }).join('')
        : '<p class="muted small al-exnone">No extra materials yet. To add one, open an action above and use More details.</p>') + '</section>';
    var plans = '<section class="c-card asm-card"><header><h2>Plans by condition</h2>' + (ed ? ib('plans', '', 'pencil', 'Edit the plans', 'Edit the plans by condition') : '') + '</header>' +
      (t.plans && t.plans.length ? '<div class="al-scroll al-flat">' + plansTable(t) + '</div><p class="small muted al-note">' + esc(t.src || 'Set by the team') + '. The condition decides the action; the plan decides how good the result is.</p>'
        : '<div class="al-none-s al-fillrow"><span>No plans by condition yet. The defaults come from its actions: good is kept, damage is fixed in every plan.</span>' + (ed ? '<button type="button" class="btn btn-primary btn-sm" data-act="autoplans">' + RI.icon('check', 'i-sm') + 'Use the default plans</button>' : '') + '</div>') + '</section>';
    var side = '<aside class="asm-side"><section class="c-card asm-card"><header><h2>Rooms it can go in</h2><span class="small muted">' + t.rooms.length + '</span></header><div class="asm-rooms">' + t.rooms.map(function(x){ return '<span class="c-chip">' + esc(x) + '</span>'; }).join('') + '</div></section>' +
      '<section class="c-card asm-card"><header><h2>What the homeowner reads</h2></header><div class="asm-hv"><b>' + esc(t.name) + '</b><p>' + esc(t.desc || 'No description yet.') + '</p></div></section>' +
      '<section class="c-card asm-card"><header><h2>Versions</h2></header><ol class="asm-vers">' +
        (t0.draft ? '<li><span class="lb ' + (qd ? 'lb-queued' : 'lb-draft') + '">' + (qd ? 'Queued' : 'Draft') + '</span><span>' + (qd ? 'In the publish queue since ' + C.ago(qd.at) + '. Not published yet.' : 'Saved by ' + esc(t0.by) + ', ' + C.ago(t0.at) + '. Not published yet.') + '</span></li>'
          : (qd ? '<li><span class="lb lb-queued">v' + (t0.v + 1) + '</span><span>In the publish queue since ' + C.ago(qd.at) + '</span></li>' : '') + '<li><span class="lb lb-pub">v' + t0.v + '</span><span>Live &middot; ' + C.date(t0.at) + '</span></li>') + '</ol></section></aside>';
    view.innerHTML = C.page({back:['#/assemblies' + regQ('?'), 'Assemblies'], kicker:'<code>' + t0.code + '</code> &middot; ' + tradeOf(t), title:esc(t.name),
      sub:status(t0) + ' <span class="small muted">' + esc(compShort(t.comp)) + ' &middot; measured in ' + unitWord(t.comp) + '</span>',
      actions:ed ? (g === 'setup' ? '<button type="button" class="btn btn-primary" data-act="send">Send to the publish queue' + RI.icon('arrow', 'i-sm') + '</button>' : g === 'sam' ? '<a class="btn btn-primary" href="#/publish">Open the publish queue' + RI.icon('arrow', 'i-sm') + '</a>' : '') : '',
      body:pend + '<div class="asm-grid al-pg"><div class="asm-main">' + thing + prods + acts + extras + plans + '</div>' + side + '</div>' + pendBar(t0.code) + '<div class="c-mt">' + C.note('Sample data. Sam\'s cost assembly registry replaces it.') + '</div>'});
    RI.fillIcons(view); C.crumb(t.name);
    view.querySelector('#al-region-p').addEventListener('change', function(){ REG = regionOK(this.value); location.hash = '#/assemblies/' + t0.code + regQ('?'); });
    view.addEventListener('click', function(e){ var b = e.target.closest('[data-act]'); if(!b) return; var a = b.getAttribute('data-act');
      if(a === 'details') detailsDialog(t0.code); else if(a === 'prod') prodDialog(t0.code, b.getAttribute('data-k')); else if(a === 'cell') cellDialog(t0.code, b.getAttribute('data-k')); else if(a === 'extras') cellDialog(t0.code, b.getAttribute('data-k'), true); else if(a === 'waste') wasteDialog(t0.code);
      else if(a === 'addact') addActionDialog(t0.code); else if(a === 'plans') plansDialog(t0.code);
      else if(a === 'autoprod'){ var ap = autoProds(t), ks = PL.filter(function(k){ return !t.prods[k] && ap[k]; }); edit(t0.code, 'Products from the Product library: ' + ks.map(function(k){ return TN[k] + ' ' + ap[k].name; }).join(', ') + '.', function(w){ ks.forEach(function(k){ w.prods[k] = ap[k]; }); }); }
      else if(a === 'autoplans') edit(t0.code, 'Default plans by condition.', function(w){ w.plans = autoPlans(w); w.src = 'Defaults from its actions, to confirm'; });
      else if(a === 'send'){ var R2 = RT(); if(!t0.allowed.some(function(k){ return cellState(t0, k, R2) === 'priced'; })){ C.toast('Link a rate with a price to at least one action first.'); return; }
        C.askWhy('New assembly ' + t0.name, sumOf(t0), function(why){ C.addDraft({area:'asmlib', ref:t0.code, isNew:true, title:'New assembly ' + t0.name, summary:sumOf(t0), after:C.copy(t0), why:why}); C.toast('In the publish queue. Sam publishes it there.'); C.render(); }); }
    });
  }, {nav:'assemblies', perm:'rulebook.view'});

  /* ---------- Dialogs ---------- */
  var errOn = function(el, msg){ var f = el.closest('.field'); f.classList.add('invalid'); var e = f.querySelector('.err'); e.innerHTML = RI.icon('warn', 'i-sm') + '<span>' + esc(msg) + '</span>'; RI.fillIcons(e); };
  var foot = function(label){ return '<div class="ax-foot pf-foot"><p class="pf-fn">' + RI.icon('info', 'i-sm') + '<span>Set up: saves at once. Live: waits in the save bar until you save it as a draft for Sam.</span></p><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" form="al-f" class="btn btn-primary">' + label + '</button></div></div>'; };

  /* A pair of a thing and an action. The rate is filled in (the one that fits); whether it uses the product is worked out;
     the example shows each plan. Extra items and what it includes wait under More details (user, Dec 9: fewer inputs) */
  function cellDialog(code, k, more){
    var st = store(), t0 = byCode(st, code); if(!t0) return; var t = working(t0), R = RT(REG), had = !!(t.cells[k] && t.cells[k].rate);
    var c = C.copy(t.cells[k] || {rate:'', extras:[], inc:[], exc:[]}), u = compUnit(t.comp), fit = Object.keys(R).filter(function(x){ return fits(t, k, x, R); }), auto = autoRate(t, k, REG === HOME ? R : RT());
    if(!c.rate && auto.code) c.rate = auto.code;
    var cur = c.rate && fit.indexOf(c.rate) < 0 && R[c.rate] ? [c.rate] : [];
    var opt = function(x){ var r = R[x]; return '<option value="' + x + '"' + (x === c.rate ? ' selected' : '') + '>' + x + ' · ' + esc(r.name) + ' · ' + (r.lo == null ? (r.unchk ? 'not checked here' : !r.line ? 'no price here' : 'no price yet') : money(r.lo) + ' to ' + money(r.hi) + ' ' + per(r.unit)) + ' · ' + (r.basis === 'installed' ? 'Includes the product' : 'Labour only') + (fit.indexOf(x) < 0 ? ' (does not fit)' : '') + '</option>'; };
    var help = !fit.length ? 'No rate fits yet. Add it in <a href="#/rates">Rates</a> first, where Sam publishes it.' : had ? (fit.length === 1 ? 'The only rate that fits.' : fit.length + ' rates fit this item, action and unit.') : (auto.n === 1 ? '<b>Filled in:</b> the only rate that fits.' : '<b>Filled in:</b> ' + auto.n + ' rates fit, so check this one.');
    var d = C.dialog(esc(t.name) + ' × ' + an(k), '<form class="ax-scroll pf" id="al-f" novalidate>' +
      '<p class="al-use al-mean">' + RI.icon('info', 'i-sm') + '<span><b>' + an(k) + ':</b> ' + esc(AK[k].means) + ' Always includes: ' + esc(AK[k].inc.toLowerCase()) + '.</span></p>' +
      '<section class="pf-sec"><h3 class="pf-h"><span>1</span>Rate</h3><div class="field"><label for="al-rate">Rate <span class="opt">(from Rates, Midwest: ' + cs(t.comp) + ', ' + an(k).toLowerCase() + ', ' + UNIT[u] + ')</span></label>' +
        '<span class="c-select pf-wide"><select id="al-rate"><option value="">No rate yet</option>' + cur.concat(fit).map(opt).join('') + '</select></span><span class="help">' + help + '</span></div><p class="al-use" id="al-use"></p><div id="al-regs"></div></section>' +
      '<section class="pf-sec"><h3 class="pf-h"><span>2</span>Example for each plan <small class="al-exin">in the ' + esc(REG) + '</small></h3><div id="al-exm"></div></section>' +
      '<details class="al-more"' + (more ? ' open' : '') + '><summary><span><b>More details, optional:</b> extra items, included, not included</span>' + RI.icon('chev', 'i-sm') + '</summary><div class="al-moreb">' +
        (c.rate && R[c.rate] && R[c.rate].desc ? '<p class="small muted">The rate covers: ' + esc(R[c.rate].desc) + '.</p>' : '') +
        '<ul class="asm-extras al-exl" id="al-ex"></ul>' +
        '<div class="al-exadd"><input class="input" id="al-exn" placeholder="Item, for example Thinset mortar" aria-label="Item"><input class="input" id="al-exd" placeholder="Amount, for example 0.08 bag per sq ft" aria-label="Amount">' +
        '<span class="c-select"><select id="al-ext" aria-label="How it is charged"><option value="in">In the rate</option><option value="cond">Only when needed</option><option value="out">Another job</option></select></span><button type="button" class="btn btn-secondary btn-sm" id="al-exa">' + RI.icon('plus', 'i-sm') + 'Add</button></div>' +
        '<div class="asm-2"><div class="field"><label for="al-inc">Included <span class="opt">(one a line)</span></label><textarea class="input" id="al-inc" rows="3">' + esc((c.inc || []).join('\n')) + '</textarea></div>' +
        '<div class="field"><label for="al-exc">Not included <span class="opt">(one a line)</span></label><textarea class="input" id="al-exc" rows="3">' + esc((c.exc || []).join('\n')) + '</textarea></div></div></div></details>' +
      '</form>' + foot(t0.draft ? 'Save' : 'Save'));
    d.classList.add('dlg-drawer'); RI.fillIcons(d);
    var q = function(id){ return d.querySelector('#' + id); };
    var TAG = {in:['In the rate', 'lb-pub'], cond:['Only when needed', 'lb-queued'], out:['Another job', 'lb-off']};
    var tmp = function(){ var x = C.copy(t); x.cells[k] = c; return x; };
    function drawEx(){ q('al-ex').innerHTML = (c.extras || []).length ? c.extras.map(function(x, i){ return '<li><span><b>' + esc(x[0]) + '</b><small>' + esc(x[1] || '') + '</small></span><span class="lb ' + TAG[x[2]][1] + '">' + TAG[x[2]][0] + '</span><button type="button" class="icon-btn" data-rm="' + i + '" aria-label="Remove ' + esc(x[0]) + '">' + RI.icon('x', 'i-sm') + '</button></li>'; }).join('') : '<li class="muted small">No extra items.</li>'; RI.fillIcons(q('al-ex')); }
    function drawUse(){ var use = usesProduct(tmp(), k, R), r = c.rate ? R[c.rate] : null;
      q('al-use').innerHTML = RI.icon('info', 'i-sm') + '<span>' + (use ? '<b>Uses the product of each plan,</b> picked on the assembly page.' : '<b>No product:</b> ' + ((k === 'replace' || k === 'add') && r ? 'the rate includes it.' : 'this action installs nothing new.')) + ' Worked out from the action and the rate.</span>'; RI.fillIcons(q('al-use')); }
    function drawExample(){
      var r = c.rate ? R[c.rate] : null, visit = k === 'inspect', n = u === 'EA' || visit ? 1 : 100, box = q('al-exm');
      if(!r || r.lo == null){ box.innerHTML = '<p class="small muted">' + (r && !r.line ? 'This rate has no price in the ' + esc(REG) + ' yet: add it in Rates.' : r && r.unchk ? 'This rate is copied to the ' + esc(REG) + ' and not checked yet.' : 'Link a rate with a price to see an example.') + '</p>'; return; }
      if(!unitOk(r, t, k)){ box.innerHTML = '<p class="asm-clash">' + RI.icon('warn', 'i-sm') + '<span><b>The units do not match.</b> This rate is ' + per(r.unit) + '; the ' + esc(cs(t.comp)) + ' is measured in ' + UNIT[u] + '.</span></p>'; RI.fillIcons(box); return; }
      var use = usesProduct(tmp(), k, R), allow = r.basis === 'installed' && r.allow != null ? r.allow : 0, lo = n * (r.lo - allow), hi = n * (r.hi - allow), qty = n * (1 + (t.waste || 0) / 100);
      box.innerHTML = '<div class="al-scroll al-flat"><table class="al-tbl al-ex"><thead><tr><th>Plan</th><th>' + (visit ? 'Product' : 'Product, ' + (u === 'EA' ? '1' : Math.round(qty * 10) / 10 + ' ' + UNIT[u] + ' with ' + (t.waste || 0) + '% waste')) + '</th><th>' + (visit ? 'One visit' : 'Labour, ' + n + ' ' + (u === 'EA' ? 'each' : UNIT[u])) + '</th><th>The line</th></tr></thead><tbody>' +
        PL.map(function(k2){ var p = t.prods[k2], ok = use && p && !p.keep && SHORT[p.per] === u, pc = ok ? qty * p.price : 0;
          var what = !use ? 'No product' : !p ? 'No product picked' : p.keep ? 'Keeps it as is' : !ok ? esc(p.name) + '<small>Bought ' + per(p.per) + ': needs coverage to price</small>' : esc(p.name) + '<small>' + money(p.price) + ' ' + per(p.per) + ' = ' + money(pc) + '</small>';
          return '<tr><td><b>' + TN[k2] + '</b></td><td>' + what + '</td><td class="num">' + money(lo) + ' to ' + money(hi) + (allow ? '<small>Rate less the ' + money(allow) + ' product in it</small>' : '') + '</td><td class="num"><b>' + money(lo + pc) + ' to ' + money(hi + pc) + '</b></td></tr>'; }).join('') +
        '</tbody></table></div><p class="small muted al-note">Waste is added to the product only, never to the labour (client rule PRC-003-H). The homeowner sees labour as one number, after paying.</p>';
    }
    drawEx(); drawUse(); drawExample(); drawRegs();
    /* The linked code's line in every region (user, Dec 9): what each region charges, or what is missing there */
    function drawRegs(){ var box = q('al-regs'), code = c.rate; if(!code){ box.innerHTML = ''; return; } var all = C.ratesAll ? C.ratesAll() : [];
      box.innerHTML = '<h4 class="al-rh">Price in each region</h4><div class="al-scroll al-flat"><table class="al-tbl al-regs"><tbody>' + RI.regions().map(function(g){
        var p = all.filter(function(r){ return r.code === code && r.region === g.name; })[0], ok = !!p && p.chk !== false && p.lo != null;
        var s = !p ? 'No line yet' : p.lo == null ? 'No Low and High' : p.chk === false ? 'Copied, not checked' : money(p.lo) + ' to ' + money(p.hi) + ' ' + per(p.unit) + (p.v ? ', v' + p.v : ', checked');
        return '<tr' + (g.name === REG ? ' class="on"' : '') + '><th scope="row">' + esc(g.name) + '<small>' + (g.live ? 'Live' : 'Not live') + '</small></th><td' + (ok ? '' : ' class="muted"') + '>' + s + '</td><td>' + (ok ? '' : '<a href="#/rates?region=' + encodeURIComponent(g.name) + '&code=' + encodeURIComponent(code) + '">' + (p ? 'Open in Rates' : 'Add in Rates') + '</a>') + '</td></tr>'; }).join('') + '</tbody></table></div>'; }
    q('al-regs').addEventListener('click', function(e){ if(e.target.closest('a')) d.close(); });
    q('al-rate').addEventListener('change', function(){ c.rate = this.value; drawUse(); drawExample(); drawRegs(); });
    q('al-ex').addEventListener('click', function(e){ var b = e.target.closest('[data-rm]'); if(!b) return; c.extras.splice(+b.getAttribute('data-rm'), 1); drawEx(); });
    q('al-exa').addEventListener('click', function(){ var n = q('al-exn').value.trim(); if(!n){ q('al-exn').focus(); return; } c.extras = c.extras || []; c.extras.push([n, q('al-exd').value.trim(), q('al-ext').value]); q('al-exn').value = ''; q('al-exd').value = ''; drawEx(); });
    q('al-f').addEventListener('submit', function(e){ e.preventDefault();
      c.inc = q('al-inc').value.split('\n').map(function(x){ return x.trim(); }).filter(Boolean); c.exc = q('al-exc').value.split('\n').map(function(x){ return x.trim(); }).filter(Boolean); delete c.prod;
      d.close(); edit(code, an(k) + ': ' + (c.rate ? 'rate ' + c.rate : 'no rate') + '.', function(w){ w.cells[k] = c; if(w.allowed.indexOf(k) < 0) w.allowed.push(k); }); });
  }

  /* The product a plan uses for this thing: from the Product library, only its own kind */
  function prodDialog(code, k){
    var t0 = byCode(store(), code); if(!t0) return; var t = working(t0), all = catFor(t), cur = t.prods[k];
    var ok = all.filter(function(p){ return !t.kind || !p.kind || p.kind === t.kind; }), rest = all.filter(function(p){ return ok.indexOf(p) < 0; });
    ok.sort(function(x, y){ return (x.tier === k ? 0 : 1) - (y.tier === k ? 0 : 1); });
    var row = function(p, on){ var i = all.indexOf(p); return '<label class="asm-opt' + (on ? '' : ' off') + '"><input type="radio" name="al-p" value="p' + i + '"' + (on && cur && cur.name === p.name ? ' checked' : '') + (on ? '' : ' disabled') + '>' + (imgOf(p) ? '<img src="' + imgOf(p) + '" alt="">' : '<span class="asm-noimg sm">' + RI.icon('image') + '</span>') +
      '<span class="asm-opt-b"><b>' + esc(p.name) + '</b><small>' + (on ? 'Listed for ' + TN[p.tier] : 'Another kind of ' + esc(cs(t.comp))) + '</small></span><span class="asm-opt-v">' + money(p.price) + '<small>' + per(p.per) + '</small></span></label>'; };
    var d = C.dialog('Product for ' + TN[k] + ': ' + esc(t.name), '<form id="al-pf" class="asm-pick"><p class="small muted">From Products: only ' + esc(t.name.toLowerCase()) + ' products fit.</p><div class="asm-opts">' +
      (ok.length ? ok.map(function(p){ return row(p, true); }).join('') : '<p class="asm-none">No products of this kind yet. Add one in Products first.</p>') +
      (rest.length ? '<details class="asm-more"><summary>Show the other ' + rest.length + ' products for the ' + esc(cs(t.comp)) + '</summary>' + rest.map(function(p){ return row(p, false); }).join('') + '</details>' : '') +
      '<p class="asm-opt-g">Or</p><label class="asm-opt"><input type="radio" name="al-p" value="keep"' + (cur && cur.keep ? ' checked' : '') + '><span class="asm-opt-b"><b>Keep it as is</b><small>This plan installs nothing new on the ' + esc(cs(t.comp)) + '</small></span></label>' +
      '<label class="asm-opt"><input type="radio" name="al-p" value="none"' + (!cur ? ' checked' : '') + '><span class="asm-opt-b"><b>No product yet</b><small>Pick one later</small></span></label></div>' +
      '<div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" class="btn btn-primary">Use it for ' + TN[k] + '</button></div></form>');
    d.classList.add('asm-pdlg'); RI.fillIcons(d);
    d.querySelector('#al-pf').addEventListener('submit', function(e){ e.preventDefault(); var v = (d.querySelector('input[name=al-p]:checked') || {}).value; if(!v){ C.toast('Pick one first.'); return; }
      var np = v === 'keep' ? {keep:true} : v === 'none' ? null : (function(p){ return {name:p.name, price:p.price, per:p.per, img:p.img}; })(all[+v.slice(1)]);
      d.close(); edit(code, TN[k] + ': ' + (!np ? 'no product' : np.keep ? 'keep as is' : np.name) + '.', function(w){ if(np) w.prods[k] = np; else delete w.prods[k]; }); });
  }

  /* Plans by condition for one thing: pick, never type (user, Dec 9). Start from its own, the defaults, or a copy of
     another assembly; each row is a condition from a short list and an action for each plan. Damage is worked out */
  var CONDS = ['Good', 'Worn or dated', 'Damaged'];
  function plansDialog(code){
    var st = store(), t0 = byCode(st, code); if(!t0) return; var t = working(t0), mine = t.plans && t.plans.length;
    var rows = C.copy(mine ? t.plans : autoPlans(t)), acts = ['retain'].concat(PRICED.filter(function(k){ return has(t, k); })), src = mine ? t.src : 'Defaults from its actions, to confirm';
    var others = st.things.map(working).filter(function(x){ return x.code !== t.code && x.plans && x.plans.length; });
    var same = others.filter(function(x){ return x.comp === t.comp; }), rest = others.filter(function(x){ return x.comp !== t.comp; });
    var o = function(x){ return '<option value="' + x.code + '">' + esc(x.name) + '</option>'; };
    var d = C.dialog('Plans by condition: ' + esc(t.name), '<form class="ax-scroll pf" id="al-f" novalidate>' +
      '<div class="field"><label for="al-copy">Start from</label><span class="c-select pf-wide"><select id="al-copy"><option value="">' + (mine ? 'Its own plans, as now' : 'The defaults, from its actions') + '</option>' + (mine ? '<option value="__auto">The defaults, from its actions</option>' : '') +
        (same.length ? '<optgroup label="Same item">' + same.map(o).join('') + '</optgroup>' : '') + (rest.length ? '<optgroup label="Other assemblies">' + rest.map(o).join('') + '</optgroup>' : '') + '</select></span>' +
        '<span class="help">A copy keeps only the actions this assembly has; any other becomes Keep. Damage is fixed in every plan, Essential too.</span></div>' +
      '<div class="al-prow al-prow-h" aria-hidden="true"><span>Condition</span><span>Essential</span><span>Standard</span><span>Premium</span><span></span></div><div id="al-rows"></div>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="al-addr">' + RI.icon('plus', 'i-sm') + 'Add a condition</button></form>' + foot('Save'));
    d.classList.add('dlg-drawer'); RI.fillIcons(d);
    var box = d.querySelector('#al-rows');
    function draw(){ box.innerHTML = rows.map(function(r, i){ var cs0 = CONDS.indexOf(r.c) < 0 ? [r.c].concat(CONDS) : CONDS;
      return '<div class="al-prow' + (HOT.test(r.c) ? ' al-hotrow' : '') + '"><span class="c-select"><select data-i="' + i + '" data-f="c" aria-label="Condition">' + cs0.map(function(x){ return '<option' + (x === r.c ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></span>' +
        PL.map(function(k){ var x = r[k] || {a:'retain'}; return '<span class="c-select"><select data-i="' + i + '" data-f="' + k + '" aria-label="' + TN[k] + ', ' + esc(r.c) + '">' + acts.map(function(a){ return '<option value="' + a + '"' + (a === x.a ? ' selected' : '') + '>' + ash(a) + '</option>'; }).join('') + '</select></span>'; }).join('') +
        '<button type="button" class="icon-btn" data-rmr="' + i + '" aria-label="Remove ' + esc(r.c) + '">' + RI.icon('x', 'i-sm') + '</button></div>'; }).join(''); RI.fillIcons(box); }
    draw();
    box.addEventListener('change', function(e){ var el = e.target, i = el.getAttribute('data-i'), f = el.getAttribute('data-f'); if(i == null) return; var r = rows[+i];
      if(f === 'c'){ r.c = el.value; r.hot = HOT.test(r.c); draw(); } else { r[f] = {a:el.value, t:''}; } });
    box.addEventListener('click', function(e){ var b = e.target.closest('[data-rmr]'); if(!b) return; rows.splice(+b.getAttribute('data-rmr'), 1); draw(); });
    d.querySelector('#al-copy').addEventListener('change', function(){ var v = this.value;
      if(v === '__auto' || (!v && !mine)){ rows = autoPlans(t); src = 'Defaults from its actions, to confirm'; }
      else if(!v){ rows = C.copy(t.plans); src = t.src; }
      else { var from = others.filter(function(x){ return x.code === v; })[0]; rows = C.copy(from.plans).map(function(r){ PL.forEach(function(k){ if(acts.indexOf((r[k] || {}).a) < 0) r[k] = {a:'retain', t:''}; }); return r; }); src = 'Copied from ' + from.name + ', to confirm'; }
      draw(); });
    d.querySelector('#al-addr').addEventListener('click', function(){ var free = CONDS.filter(function(x){ return !rows.some(function(r){ return r.c === x; }); }); var c = free[0] || 'Damaged';
      var auto = autoPlans(t).filter(function(r){ return r.c === c; })[0] || R(c, HOT.test(c), ['retain', ''], ['retain', ''], ['retain', '']); rows.push(C.copy(auto)); draw(); });
    d.querySelector('#al-f').addEventListener('submit', function(e){ e.preventDefault();
      if(!rows.length){ C.toast('Add at least one condition.'); return; }
      rows.forEach(function(r){ r.hot = HOT.test(r.c); PL.forEach(function(k){ r[k] = r[k] || {a:'retain'}; if(!r[k].t) r[k].t = an(r[k].a); }); });
      d.close(); edit(code, 'Plans by condition: ' + rows.map(function(r){ return r.c; }).join(', ') + '.', function(w){ w.plans = rows; w.src = src || 'Set by the team'; }); });
  }

  /* Another action for this thing; then its rate */
  function addActionDialog(code){
    var t0 = byCode(store(), code); if(!t0) return; var t = working(t0), left = PRICED.filter(function(k){ return t.allowed.indexOf(k) < 0; }), m = ALLOWED[t.comp] || PRICED;
    if(!left.length){ C.toast('Every action already applies.'); return; }
    var d = C.dialog('Add an action: ' + esc(t.name), '<form id="al-af" class="asm-pick"><div class="asm-opts">' + left.map(function(k){ return '<label class="asm-opt"><input type="radio" name="al-a" value="' + k + '"><span class="asm-opt-b"><b>' + an(k) + '</b><small>' + AK[k].means + (m.indexOf(k) < 0 ? ' Not in the client\'s matrix for the ' + esc(cs(t.comp)) + '.' : '') + '</small></span></label>'; }).join('') + '</div>' +
      '<div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" class="btn btn-primary">Add, then set its rate</button></div></form>');
    d.classList.add('asm-pdlg'); RI.fillIcons(d);
    d.querySelector('#al-af').addEventListener('submit', function(e){ e.preventDefault(); var k = (d.querySelector('input[name=al-a]:checked') || {}).value; if(!k){ C.toast('Pick an action first.'); return; } d.close(); cellDialog(code, k); });
  }

  /* Name, homeowner text, waste and rooms */
  function detailsDialog(code){
    var t0 = byCode(store(), code); if(!t0) return; var t = working(t0), rooms = compRooms(t.comp);
    var d = C.dialog('Edit details', '<form class="ax-scroll pf" id="al-f" novalidate>' +
      '<div class="asm-locked">' + RI.icon('lock', 'i-sm') + '<div><b>' + esc(compLabel(t.comp)) + '</b> &middot; measured in ' + unitWord(t.comp) + ' &middot; <code>' + t0.code + '</code><small>Fixed once the assembly exists. A different item needs a new assembly.</small></div></div>' +
      '<div class="field"><label for="al-n">Name of the assembly</label><input class="input" id="al-n" value="' + esc(t.name) + '"><span class="err"></span><span class="help">What it is, without the action: "Tile floor", not "Tile floor installation".</span></div>' +
      '<div class="field"><label for="al-d">What the homeowner reads</label><textarea class="input" id="al-d" rows="2">' + esc(t.desc || '') + '</textarea></div>' +
      '<div class="field"><span class="flabel">Rooms it can go in</span><div class="asm-chips">' + rooms.map(function(r){ return '<label class="asm-chip"><input type="checkbox" value="' + esc(r) + '"' + (t.rooms.indexOf(r) > -1 ? ' checked' : '') + '><span>' + RI.icon('check', 'i-sm') + esc(r) + '</span></label>'; }).join('') + '</div><span class="err"></span></div>' +
      '</form>' + foot(t0.draft ? 'Save' : 'Save as a draft for Sam'));
    d.classList.add('dlg-drawer'); RI.fillIcons(d);
    d.querySelector('#al-f').addEventListener('submit', function(e){ e.preventDefault(); var n = d.querySelector('#al-n').value.trim(), rs = Array.prototype.map.call(d.querySelectorAll('.asm-chip input:checked'), function(i){ return i.value; });
      if(!n){ errOn(d.querySelector('#al-n'), 'Give the assembly a name.'); return; } if(!rs.length){ errOn(d.querySelector('.asm-chips'), 'Tick at least one room.'); return; }
      d.close(); edit(code, 'Details: ' + n + '.', function(w){ w.name = n; w.desc = d.querySelector('#al-d').value.trim(); w.rooms = rs; }); });
  }
  /* Waste on the product, from the Products card: a percent of the product bought, never added to the labour (PRC-003-H) */
  function wasteDialog(code){
    var t0 = byCode(store(), code); if(!t0) return; var t = working(t0), u = compUnit(t.comp);
    var d = C.dialog('Waste: ' + esc(t.name), '<form class="pf" id="al-f" novalidate><div class="field"><label for="al-w">Waste on the product</label><span class="asm-pct"><input class="input" id="al-w" type="number" inputmode="numeric" min="0" max="40" step="1" value="' + (t.waste || 0) + '"><i>%</i></span><span class="err"></span>' +
      '<span class="help" id="al-wh"></span></div></form>' + foot('Save'));
    RI.fillIcons(d); var inp = d.querySelector('#al-w');
    var hint = function(){ var v = +inp.value || 0, n = u === 'EA' ? 10 : 100; d.querySelector('#al-wh').textContent = 'Off-cuts and spare. For ' + n + ' ' + (UNIT[u] || 'each') + ', the product is bought for ' + Math.round(n * (1 + v / 100) * 10) / 10 + '. The labour stays at ' + n + '.'; };
    inp.addEventListener('input', function(){ var f = inp.closest('.field'); f.classList.remove('invalid'); f.querySelector('.err').innerHTML = ''; hint(); }); hint(); setTimeout(function(){ inp.focus(); inp.select(); }, 30);
    d.querySelector('#al-f').addEventListener('submit', function(e){ e.preventDefault(); var v = inp.value === '' ? NaN : +inp.value;
      if(!(v >= 0 && v <= 40)){ errOn(inp, 'Enter 0 to 40.'); return; } v = Math.round(v * 10) / 10;
      d.close(); if(v === (t.waste || 0)) return; edit(code, 'Waste: ' + (t.waste || 0) + '% becomes ' + v + '%.', function(w){ w.waste = v; }); });
  }

  /* A new thing: pick the component, and everything else is filled in for a check (user, Dec 9: fewer steps):
     the name, the actions (client's matrix), a rate for each action that has one, the library's product for each plan,
     and default plans by condition. One review, one Save */
  function addDialog(){
    var st = store();
    /* Step 1 (user, Dec 10): the component first, then one of its items; the item list shows only that component's items */
    var comps = COMPS().filter(function(c){ return itemsOf(c[0]).length; });
    var itemOpts = function(cid){ return itemsOf(cid).map(function(k){ return '<option value="' + k + '">' + esc(compLabel(k)) + ' (' + compUnit(k) + ')</option>'; }).join(''); };
    var pick = comps.length ? '<div class="al-pick"><div class="field"><label for="al-cm">Component</label><span class="c-select pf-wide"><select id="al-cm">' + comps.map(function(c){ return '<option value="' + c[0] + '">' + esc(c[1]) + '</option>'; }).join('') + '</select></span></div>' +
        '<div class="field"><label for="al-cp">Item</label><span class="c-select pf-wide"><select id="al-cp">' + itemOpts(comps[0][0]) + '</select></span></div></div>'
      : '<div class="field"><label for="al-cp">Item <span class="opt">(from Room templates)</span></label><span class="c-select pf-wide"><select id="al-cp">' + C.compOptions('') + '</select></span></div>';
    var d = C.dialog('Add an assembly', '<form class="ax-scroll pf" id="al-f" novalidate>' +
      '<section class="pf-sec"><h3 class="pf-h"><span>1</span>' + (comps.length ? 'Component and item <small>(from Room templates)</small>' : 'Item') + '</h3>' + pick + '<p class="asm-unit" id="al-u"></p></section>' +
      '<section class="pf-sec"><h3 class="pf-h"><span>2</span>Filled in for you</h3><p class="small muted">Check it; change anything later on its page.</p>' +
        '<div class="field"><label for="al-n">Name of the assembly</label><input class="input" id="al-n"><span class="err"></span></div>' +
        '<div class="field"><span class="flabel">Actions that apply</span><div class="asm-chips" id="al-as"></div><span class="err"></span><span class="help" id="al-ah"></span></div>' +
        '<ul class="al-rv" id="al-rv"></ul></section>' +
      '</form><div class="ax-foot pf-foot"><p class="pf-fn">' + RI.icon('info', 'i-sm') + '<span>Saves a draft. Only Sam publishes it.</span></p><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" form="al-f" class="btn btn-primary">Save the assembly</button></div></div>');
    d.classList.add('dlg-drawer'); RI.fillIcons(d);
    var q = function(id){ return d.querySelector('#' + id); }, named = false;
    var draft = function(){ var c = q('al-cp').value, as = Array.prototype.map.call(d.querySelectorAll('#al-as input:checked'), function(i){ return i.value; });
      return {comp:c, kind:'', allowed:PRICED.filter(function(k){ return as.indexOf(k) > -1; }), cells:{}, prods:{}}; };
    function review(){ var t = draft(), R = RT(), ap = autoProds(t), pl = autoPlans(t);
      var rateLines = t.allowed.map(function(k){ var a = autoRate(t, k, R), r = a.code ? R[a.code] : null;
        return '<li><b>' + an(k) + '</b><span>' + (r ? '<code>' + a.code + '</code> ' + (r.lo == null ? 'no price yet' : money(r.lo) + ' to ' + money(r.hi) + ' ' + per(r.unit)) + (a.n > 1 ? ' <small>' + a.n + ' fit: check it</small>' : '') : '<span class="muted">No rate fits yet: it shows as a gap</span>') + '</span></li>'; }).join('');
      q('al-rv').innerHTML = (rateLines || '<li class="muted">Tick at least one action.</li>') +
        '<li><b>Products</b><span>' + PL.map(function(k){ return TN[k] + ': ' + (ap[k] ? esc(ap[k].name) : '<span class="muted">none in the library</span>'); }).join(' &middot; ') + '</span></li>' +
        '<li><b>Plans</b><span>' + pl.map(function(r){ return esc(r.c); }).join(', ') + ' <small>Damage is fixed in every plan</small></span></li>';
    }
    function fill(){ var c = q('al-cp').value, m = ALLOWED[c];
      q('al-u').innerHTML = RI.icon('lock', 'i-sm') + '<span>Measured in <b>' + unitWord(c) + '</b>, from the ' + esc(compShort(c)) + ' item in Room templates.</span>';
      if(!named) q('al-n').value = compShort(c);
      q('al-as').innerHTML = PRICED.map(function(k){ return '<label class="asm-chip" title="' + esc(AK[k].means) + '"><input type="checkbox" value="' + k + '"' + ((m || []).indexOf(k) > -1 ? ' checked' : '') + '><span>' + RI.icon('check', 'i-sm') + an(k) + '</span></label>'; }).join('');
      q('al-ah').textContent = m ? 'Ticked: the actions the client\'s matrix allows for the ' + cs(c) + '.' : 'The client\'s matrix does not list the ' + cs(c) + '. Tick the actions that apply.';
      RI.fillIcons(d); review(); }
    if(q('al-cm')) q('al-cm').addEventListener('change', function(){ q('al-cp').innerHTML = itemOpts(this.value); fill(); });
    q('al-cp').addEventListener('change', fill); q('al-n').addEventListener('input', function(){ named = true; }); q('al-as').addEventListener('change', review); fill();
    q('al-f').addEventListener('submit', function(e){ e.preventDefault(); d.querySelectorAll('.field.invalid').forEach(function(f){ f.classList.remove('invalid'); });
      var t = draft(), n = q('al-n').value.trim(), R = RT();
      if(!n){ errOn(q('al-n'), 'Name the assembly, for example Bathtub.'); q('al-n').focus(); return; }
      if(!t.allowed.length){ errOn(q('al-as'), 'Tick at least one action.'); return; }
      var c = t.comp, base = 'A-' + compWT(c) + '-' + n.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() + '-' + compUnit(c), code = base, i = 2; while(byCode(st, code)) code = base + '-' + i++;
      var cells = {}; t.allowed.forEach(function(k){ var a = autoRate(t, k, R); if(a.code) cells[k] = {rate:a.code, extras:[], inc:[], exc:[]}; });
      st.things.push({code:code, name:n, comp:c, kind:'', qty:compUnit(c) === 'EA' ? '1 per ' + cs(c) : '1.0 × ' + cs(c) + ' ' + (compUnit(c) === 'LF' ? 'length' : 'area'), waste:0, owner:WT[compWT(c)] || 'Other',
        draft:true, v:0, at:Date.now(), by:(C.me() || {}).name || 'Sam', rooms:compRooms(c), desc:'', prods:autoProds(t), allowed:t.allowed, cells:cells, plans:autoPlans(t), src:'Defaults from its actions, to confirm'});
      save(st); d.close(); C.toast('Saved as a draft, with everything filled in. Check it, then send it to the publish queue.'); location.hash = '#/assemblies/' + code; });
    setTimeout(function(){ (q('al-cm') || q('al-cp')).focus({preventScroll:true}); }, 40);
  }
})();
