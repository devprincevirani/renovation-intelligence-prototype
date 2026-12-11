/* Console: the product library (APP_FLOW 7, BACKLOG M3-10, M3-22, M4-24, SCHEMA products and product_versions).
   One product per item per package (PDF, product decisions): the screen is built around items, each with three
   slots, Essential, Standard and Premium. A filled slot is a product tile (DESIGN: square photo, name and tier) with
   its price, version and state; an empty one says how that line is priced or offers Add product.
   A product has one price with its unit (SCHEMA products: "price"; PDF: "name, photo, link, price, source"). The Low and
   High belongs to rates and to the estimate line, where product and rates combine (SCHEMA 7, the pricing spec, open).
   A product opens in a side panel: photo, price, source and link, how many priced houses it prices, its
   version history, any draft waiting, and Edit as draft. Add product uses the same form and only offers empty slots.
   Edits and new products are drafts; only Sam publishes (SECURITY 3.2). Registered first, so it replaces the older
   products table in pricing.js.
   ?v=3 (Dec 10, 2026, user approved): a package can hold several products. By item shows one summary per package
   (thumbnails, count, price span); a click opens the item in a side panel with every product per package and Add to.
   The form offers every item and package and says how many products each already holds; the product panel lists the
   others in its package. The library has no default: each assembly picks its default and swaps. Products marked v3
   (the sample extras, and new ones added to a package that already had one) stay out of main. */
(function(){
  var RI = window.RI, A = RI.App, C = RI.Con, doc = document, DAY = 86400000;
  var TIERS = [['E', 'Essential'], ['S', 'Standard'], ['P', 'Premium']], TN = {E:'Essential', S:'Standard', P:'Premium'};
  /* Two icons this screen needs that the shared set lacks, drawn in the same line style */
  var OWN = {grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>', plus:'<path d="M12 5v14M5 12h14"/>', pencil:'<path d="M4 20l1-4.5L15.5 5 19 8.5 8.5 19z"/><path d="M13.5 7l3.5 3.5"/>'};
  var esc = RI.esc, money = RI.money, I = function(n, c){ c = c || 'i-sm'; return OWN[n] ? '<svg class="i ' + c + '" viewBox="0 0 24 24" aria-hidden="true">' + OWN[n] + '</svg>' : RI.icon(n === 'image' ? 'camera' : n, c); };
  var PEOPLE = ['Sam', 'Sam', 'Marcus Hill', 'Sam', 'Dana Reyes'];
  /* Several products per package, with every sample product, in main too (user, Dec 11: "product has to main not in
     version"). Was !!RI.v3: main showed one product per package. Rates stay in ?v=3 */
  var V3 = true;
  /* v3 sample: more than one product in some packages, so the summaries and the item panel have something to show */
  var EXTRA = [
    ['p1139', 'Sink and faucet', 'PL', 'S', 'Stainless sink, single-handle faucet', 360, 'each', 'finishes/fx-single.jpg'],
    ['p1140', 'Sink and faucet', 'PL', 'S', 'Stainless sink, touchless faucet', 520, 'each', 'finishes/fx-touchless.jpg'],
    ['p1141', 'Countertop, plastic laminate', 'CT', 'P', 'Butcher block, oiled', 54, 'sq ft', 'finishes/ct-butcher.jpg'],
    ['p1142', 'Countertop, plastic laminate', 'CT', 'S', 'Granite-look laminate, bevel edge', 32, 'sq ft', 'finishes/ct-granite.jpg'],
    ['p1143', 'Backsplash', 'TL', 'P', 'Glass subway tile', 18, 'sq ft', 'finishes/bs-glass.jpg'],
    ['p1144', 'Ceiling light', 'LT', 'S', 'Single pendant, matte black', 85, 'each', 'finishes/lt-pendant.jpg'],
    ['p1145', 'Base and wall cabinets', 'CB', 'P', 'Slab door, soft close', 330, 'linear ft', 'finishes/cab-slab.jpg'],
    ['p1146', 'Base and wall cabinets', 'CB', 'P', 'Stained oak shaker', 360, 'linear ft', 'finishes/cab-stained.jpg']];
  function seedExtra(list){
    if(C.get('products.multi')) return list;
    var fam = {}; list.forEach(function(p){ fam[p.item] = p.fam; });
    EXTRA.forEach(function(e, i){ if(!fam[e[1]] || list.some(function(p){ return p.id === e[0]; })) return;
      var at = Date.now() - (i + 1) * DAY;
      list.push({id:e[0], item:e[1], fam:fam[e[1]], tier:e[3], name:e[4], price:e[5], per:e[6], img:e[7], src:'Sam\'s price book', link:'https://supplier.example/products/' + e[0], maker:'', sku:'', pdate:'2026-11-20', v:1, at:at, v3:1,
        hist:[{v:1, at:at, by:'Sam', price:e[5], change:'Added to the library', note:''}]}); });
    C.set('products', list); C.set('products.multi', 1); return list; }

  /* ---------- Data: one product per item and tier, a supplier link and a version history for each ---------- */
  function upgrade(list){
    if(C.get('products.v') >= 2) return list;
    var now = Date.now();
    /* The second Premium "Carpet" was the basement's waterproof floor: give that pair its own item */
    list.forEach(function(p){ if(p.id === 'p1127' || p.id === 'p1128'){ p.item = 'Basement floor'; p.fam = 'FL'; } });
    list.forEach(function(p, i){
      p.link = p.link || 'https://supplier.example/products/' + p.id;
      if(p.hist) return;
      var v = p.v || 1, h = [], at = p.at || now - (i % 9 + 2) * DAY;
      for(var k = v; k >= 1; k--){
        var when = at - (v - k) * (9 + i % 5) * DAY, by = PEOPLE[(i + k) % PEOPLE.length], f = 1 - (v - k) * .06;
        h.push({v:k, at:when, by:by, lo:Math.round(p.lo * f / 10) * 10, hi:Math.round(p.hi * f / 10) * 10,
          change:k === 1 ? 'Added to the library' : (k + i) % 3 ? 'New supplier prices' : 'Source updated to ' + p.src, note:k === 1 ? '' : (k + i) % 2 ? 'Back-test clean' : ''});
      }
      p.hist = h;
    });
    C.set('products', list); C.set('products.v', 2);
    return list;
  }
  /* Sample prices per unit until Sam's product list arrives (STATUS: due 4 Jan 2027). Matched by product name */
  var PRICES = [[/brass pull/i, 9, 'each'], [/^painted shaker, soft close$/i, 310, 'linear ft'], [/stone-look laminate/i, 28, 'sq ft'], [/quartz, eased/i, 68, 'sq ft'],
    [/single-handle faucet/i, 145, 'each'], [/stainless sink/i, 420, 'each'], [/undermount sink/i, 780, 'each'], [/3 by 6 in ceramic/i, 4.5, 'sq ft'], [/handmade-look/i, 14, 'sq ft'],
    [/sheet vinyl/i, 2.2, 'sq ft'], [/oak-look lvp/i, 3.8, 'sq ft'], [/porcelain/i, 6.5, 'sq ft'], [/pendants/i, 140, 'each'], [/^led flush mount$/i, 65, 'each'], [/recessed/i, 48, 'each'],
    [/white oak engineered/i, 7.8, 'sq ft'], [/3\.25 in/i, 1.4, 'linear ft'], [/5\.25 in/i, 2.6, 'linear ft'], [/shaker bifold/i, 160, 'each'], [/^solid-core shaker$/i, 290, 'each'],
    [/steel tub/i, 480, 'each'], [/soaking tub/i, 1450, 'each'], [/30 in furniture/i, 1150, 'each'], [/30 in vanity/i, 520, 'each'], [/1\.28 gpf/i, 260, 'each'], [/comfort height/i, 380, 'each'],
    [/wall-hung/i, 760, 'each'], [/24 in vanity/i, 380, 'each'], [/acoustic underlay/i, 4.6, 'sq ft'], [/waterproof lvp/i, 3.2, 'sq ft'], [/insulated drywall/i, 24, 'sheet'], [/drywall/i, 16, 'sheet'],
    [/flat ceilings/i, 52, 'gallon'], [/low-voc/i, 48, 'gallon'], [/hollow-core/i, 95, 'each'], [/solid-core shaker slab/i, 210, 'each'], [/designer led/i, 260, 'each'], [/six-panel/i, 420, 'each'], [/fiberglass/i, 1280, 'each']];
  var PER = ['each', 'sq ft', 'linear ft', 'sheet', 'gallon', 'set'];
  function samplePrice(p){
    for(var i = 0; i < PRICES.length; i++) if(PRICES[i][0].test(p.name)) return [PRICES[i][1], PRICES[i][2]];
    var q = parseFloat(p.unit) || 1, per = /sq ft/.test(p.unit) ? 'sq ft' : /linear ft/.test(p.unit) ? 'linear ft' : 'each';
    return [Math.max(1, Math.round((p.lo || 100) / q * .45)), per];
  }
  /* Version 3 of the data: one price per product. The old Low and High was the sample house's whole line, so it is
     kept apart as that line (line, qty), never as the product's price */
  function onePrice(list){
    if(C.get('products.v') >= 3) return list;
    list.forEach(function(p){
      if(p.price == null){
        var sp = samplePrice(p); p.price = sp[0]; p.per = sp[1];
        if(p.lo != null) p.line = [p.lo, p.hi];
        if(p.unit) p.qty = p.unit;
        (p.hist || []).forEach(function(h){ var f = p.lo && h.lo ? h.lo / p.lo : 1; h.price = Math.round(p.price * f * 100) / 100; delete h.lo; delete h.hi; });
      }
      delete p.lo; delete p.hi; delete p.unit;
    });
    C.set('products', list); C.set('products.v', 3);
    return list;
  }
  /* Version 4 of the data: a sample photo for every product that had none. Openly licensed stand-ins, credited in
     CREDITS.md; they show the kind of product, and Sam swaps in the real one with Edit */
  var PHOTOS = {'Kitchen floor|E':'p1109', 'Kitchen floor|P':'p1111', 'Baseboard|S':'p1115', 'Baseboard|P':'p1116', 'Closet doors|S':'p1117', 'Closet doors|P':'p1118',
    'Tub and surround|S':'p1119', 'Tub and surround|P':'p1120', 'Toilet|S':'p1123', 'Toilet|P':'p1124', 'Wall paneling|S':'p1129', 'Wall paneling|P':'p1130',
    'Interior paint, walls|S':'p1131', 'Interior paint, walls|P':'p1132', 'Interior doors|S':'p1133', 'Interior doors|P':'p1134', 'Front door|S':'p1137', 'Front door|P':'p1138'};
  function photos(list){
    if(C.get('products.v') >= 4) return list;
    list.forEach(function(p){ var f = PHOTOS[p.item + '|' + p.tier]; if(!p.img && f) p.img = 'products/' + f + '.jpg'; });
    C.set('products', list); C.set('products.v', 4);
    return list;
  }
  function stored(){ return photos(onePrice(upgrade(C.get('products', []) || []))); }
  /* v3 sample (user, Dec 11: "add it into the prototype"): three products in every plan of every item, cheapest to dearest,
     so each plan has real choices. [id, item, plan, name, price, per, photo]. Seeded once into the stored library, beside
     EXTRA, and marked v3, so main never shows them. Built by mockups/seed-data/build-seed.py */
  var MORE = [
    ['p1300', 'Base and wall cabinets', 'E', 'Stock laminate cabinets, white', 95, 'linear ft', 'products/p1300.jpg'],
    ['p1301', 'Base and wall cabinets', 'E', 'Stock oak-look cabinets', 110, 'linear ft', 'products/p1301.jpg'],
    ['p1302', 'Base and wall cabinets', 'E', 'Flat-pack painted shaker', 140, 'linear ft', 'products/p1302.jpg'],
    ['p1303', 'Base and wall cabinets', 'S', 'Semi-custom painted shaker', 220, 'linear ft', 'products/p1303.jpg'],
    ['p1304', 'Base and wall cabinets', 'S', 'Semi-custom maple, stained', 245, 'linear ft', 'products/p1304.jpg'],
    ['p1305', 'Countertop, plastic laminate', 'E', 'Solid-colour laminate, square edge', 18, 'sq ft', 'products/p1305.jpg'],
    ['p1306', 'Countertop, plastic laminate', 'E', 'Wood-look laminate, square edge', 21, 'sq ft', 'products/p1306.jpg'],
    ['p1307', 'Countertop, plastic laminate', 'E', 'Marble-look laminate, post-formed', 24, 'sq ft', 'products/p1307.jpg'],
    ['p1308', 'Countertop, plastic laminate', 'S', 'Solid surface, eased edge', 42, 'sq ft', 'products/p1308.jpg'],
    ['p1309', 'Countertop, plastic laminate', 'P', 'Granite, level 2, eased edge', 75, 'sq ft', 'products/p1309.jpg'],
    ['p1310', 'Sink and faucet', 'E', 'Drop-in stainless sink, two-handle faucet', 190, 'each', 'products/p1310.jpg'],
    ['p1311', 'Sink and faucet', 'E', 'Drop-in stainless sink, single-handle faucet', 235, 'each', 'products/p1311.jpg'],
    ['p1312', 'Sink and faucet', 'P', 'Fireclay farmhouse sink, bridge faucet', 1150, 'each', 'products/p1312.jpg'],
    ['p1313', 'Sink and faucet', 'P', 'Workstation sink, touchless faucet', 940, 'each', 'products/p1313.jpg'],
    ['p1314', 'Backsplash', 'E', '4 by 4 in white ceramic', 2.8, 'sq ft', 'products/p1314.jpg'],
    ['p1315', 'Backsplash', 'E', 'Peel-and-stick subway tile', 3.4, 'sq ft', 'products/p1315.jpg'],
    ['p1316', 'Backsplash', 'E', '3 by 6 in ceramic, almond', 3.9, 'sq ft', 'products/p1316.jpg'],
    ['p1317', 'Backsplash', 'S', '2 by 8 in glossy ceramic', 6.5, 'sq ft', 'products/p1317.jpg'],
    ['p1318', 'Backsplash', 'S', 'Porcelain hex mosaic', 8.5, 'sq ft', 'products/p1318.jpg'],
    ['p1319', 'Backsplash', 'P', 'Marble herringbone mosaic', 24, 'sq ft', 'products/p1319.jpg'],
    ['p1320', 'Kitchen floor', 'E', 'Vinyl tile, peel and stick', 1.6, 'sq ft', 'products/p1320.jpg'],
    ['p1321', 'Kitchen floor', 'E', 'Laminate plank, 8 mm', 2.6, 'sq ft', 'products/p1321.jpg'],
    ['p1322', 'Kitchen floor', 'S', 'Waterproof LVP, 6 in plank', 3.4, 'sq ft', 'products/p1322.jpg'],
    ['p1323', 'Kitchen floor', 'S', '12 by 12 in ceramic tile', 3.1, 'sq ft', 'products/p1323.jpg'],
    ['p1324', 'Kitchen floor', 'P', 'White oak engineered, 7 in', 7.8, 'sq ft', 'products/p1324.jpg'],
    ['p1325', 'Kitchen floor', 'P', 'Rigid-core LVP, 9 in plank', 5.4, 'sq ft', 'products/p1325.jpg'],
    ['p1326', 'Ceiling light', 'E', 'Basic LED dome light', 28, 'each', 'products/p1326.jpg'],
    ['p1327', 'Ceiling light', 'E', 'LED flush mount, 11 in', 38, 'each', 'products/p1327.jpg'],
    ['p1328', 'Ceiling light', 'E', 'Bare-bulb porcelain fixture', 18, 'each', 'products/p1328.jpg'],
    ['p1329', 'Ceiling light', 'S', 'Semi-flush drum light', 95, 'each', 'products/p1329.jpg'],
    ['p1330', 'Ceiling light', 'P', 'Linear LED pendant, dimmable', 240, 'each', 'products/p1330.jpg'],
    ['p1331', 'Ceiling light', 'P', 'Globe pendant, brass', 195, 'each', 'products/p1331.jpg'],
    ['p1332', 'Wall paint', 'E', 'Contractor flat, white', 24, 'gallon', 'products/p1332.jpg'],
    ['p1333', 'Wall paint', 'E', 'Contractor eggshell', 29, 'gallon', 'products/p1333.jpg'],
    ['p1334', 'Wall paint', 'E', 'Paint and primer, flat', 34, 'gallon', 'products/p1334.jpg'],
    ['p1335', 'Wall paint', 'S', 'Paint and primer, eggshell', 42, 'gallon', 'products/p1335.jpg'],
    ['p1336', 'Wall paint', 'S', 'Scrubbable matte', 45, 'gallon', 'products/p1336.jpg'],
    ['p1337', 'Wall paint', 'P', 'Zero-VOC designer matte', 72, 'gallon', 'products/p1337.jpg'],
    ['p1338', 'Wall paint', 'P', 'Ceramic-bead scrubbable eggshell', 66, 'gallon', 'products/p1338.jpg'],
    ['p1339', 'Carpet', 'E', 'Builder-grade cut pile, 1/2 in pad', 1.9, 'sq ft', 'products/p1339.jpg'],
    ['p1340', 'Carpet', 'E', 'Berber loop, 3/8 in pad', 2.2, 'sq ft', 'products/p1340.jpg'],
    ['p1341', 'Carpet', 'E', 'Polyester frieze, basic pad', 2.4, 'sq ft', 'products/p1341.jpg'],
    ['p1342', 'Carpet', 'S', 'Nylon textured, 7/16 in pad', 3.6, 'sq ft', 'products/p1342.jpg'],
    ['p1343', 'Carpet', 'S', 'Stain-resistant plush, 1/2 in pad', 4.1, 'sq ft', 'products/p1343.jpg'],
    ['p1344', 'Carpet', 'P', 'Wool-blend, memory foam pad', 8.2, 'sq ft', 'products/p1344.jpg'],
    ['p1345', 'Baseboard', 'E', 'MDF colonial, 2.25 in', 0.8, 'linear ft', 'products/p1345.jpg'],
    ['p1346', 'Baseboard', 'E', 'Finger-joint pine, 2.5 in', 1.0, 'linear ft', 'products/p1346.jpg'],
    ['p1347', 'Baseboard', 'E', 'Primed MDF ranch, 3 in', 1.1, 'linear ft', 'products/p1347.jpg'],
    ['p1348', 'Baseboard', 'S', 'Primed MDF craftsman, 4.25 in', 1.7, 'linear ft', 'products/p1348.jpg'],
    ['p1349', 'Baseboard', 'S', 'Poplar, 3.5 in', 2.1, 'linear ft', 'products/p1349.jpg'],
    ['p1350', 'Baseboard', 'P', 'Solid oak, 5.25 in', 4.8, 'linear ft', 'products/p1350.jpg'],
    ['p1351', 'Baseboard', 'P', 'Primed poplar, 7.25 in', 3.9, 'linear ft', 'products/p1351.jpg'],
    ['p1352', 'Interior doors', 'E', 'Hollow-core flush slab', 55, 'each', 'products/p1352.jpg'],
    ['p1353', 'Interior doors', 'E', 'Hollow-core six-panel slab', 70, 'each', 'products/p1353.jpg'],
    ['p1354', 'Interior doors', 'E', 'Hollow-core two-panel slab', 78, 'each', 'products/p1354.jpg'],
    ['p1355', 'Interior doors', 'S', 'Hollow-core shaker, prehung', 165, 'each', 'products/p1355.jpg'],
    ['p1356', 'Interior doors', 'S', 'Solid-core flush slab', 140, 'each', 'products/p1356.jpg'],
    ['p1357', 'Interior doors', 'P', 'Solid pine shaker, prehung', 360, 'each', 'products/p1357.jpg'],
    ['p1358', 'Interior doors', 'P', 'Solid-core glass-lite door', 420, 'each', 'products/p1358.jpg'],
    ['p1359', 'Light fixtures', 'E', 'Basic LED flush mount', 45, 'each', 'products/p1359.jpg'],
    ['p1360', 'Light fixtures', 'E', 'LED dome, frosted', 55, 'each', 'products/p1360.jpg'],
    ['p1361', 'Light fixtures', 'E', 'Two-light ceiling fixture', 65, 'each', 'products/p1361.jpg'],
    ['p1362', 'Light fixtures', 'S', 'Semi-flush fixture, brushed nickel', 120, 'each', 'products/p1362.jpg'],
    ['p1363', 'Light fixtures', 'S', 'Pendant set of two', 160, 'each', 'products/p1363.jpg'],
    ['p1364', 'Light fixtures', 'P', 'Smart LED fixtures, app dimming', 310, 'each', 'products/p1364.jpg'],
    ['p1365', 'Light fixtures', 'P', 'Brass pendants, glass shades', 290, 'each', 'products/p1365.jpg'],
    ['p1366', 'Closet doors', 'E', 'Flush bifold, primed', 75, 'each', 'products/p1366.jpg'],
    ['p1367', 'Closet doors', 'E', 'Louvered bifold', 95, 'each', 'products/p1367.jpg'],
    ['p1368', 'Closet doors', 'E', 'Mirror sliding door', 120, 'each', 'products/p1368.jpg'],
    ['p1369', 'Closet doors', 'S', 'Six-panel bifold', 150, 'each', 'products/p1369.jpg'],
    ['p1370', 'Closet doors', 'S', 'Shaker sliding doors, pair', 210, 'each', 'products/p1370.jpg'],
    ['p1371', 'Closet doors', 'P', 'Barn door, solid wood', 420, 'each', 'products/p1371.jpg'],
    ['p1372', 'Closet doors', 'P', 'Glass-panel bifold', 360, 'each', 'products/p1372.jpg'],
    ['p1373', 'Tub and surround', 'E', 'Acrylic tub, one-piece surround', 340, 'each', 'products/p1373.jpg'],
    ['p1374', 'Tub and surround', 'E', 'Fiberglass tub-shower unit', 290, 'each', 'products/p1374.jpg'],
    ['p1375', 'Tub and surround', 'E', 'Steel tub, three-panel surround', 380, 'each', 'products/p1375.jpg'],
    ['p1376', 'Tub and surround', 'S', 'Acrylic tub, subway tile surround', 560, 'each', 'products/p1376.jpg'],
    ['p1377', 'Tub and surround', 'S', 'Cast-iron tub, 3 by 6 in tile', 820, 'each', 'products/p1377.jpg'],
    ['p1378', 'Tub and surround', 'P', 'Freestanding tub, porcelain slab walls', 2100, 'each', 'products/p1378.jpg'],
    ['p1379', 'Tub and surround', 'P', 'Cast-iron tub, marble-look tile', 1650, 'each', 'products/p1379.jpg'],
    ['p1380', 'Toilet', 'E', 'Round-front, 1.6 gpf', 140, 'each', 'products/p1380.jpg'],
    ['p1381', 'Toilet', 'E', 'Elongated, 1.6 gpf', 165, 'each', 'products/p1381.jpg'],
    ['p1382', 'Toilet', 'E', 'Round-front, 1.28 gpf', 180, 'each', 'products/p1382.jpg'],
    ['p1383', 'Toilet', 'S', 'Comfort height elongated, 1.28 gpf', 290, 'each', 'products/p1383.jpg'],
    ['p1384', 'Toilet', 'S', 'Dual flush, elongated', 320, 'each', 'products/p1384.jpg'],
    ['p1385', 'Toilet', 'P', 'One-piece skirted, soft close', 560, 'each', 'products/p1385.jpg'],
    ['p1386', 'Toilet', 'P', 'Wall-hung toilet with carrier', 980, 'each', 'products/p1386.jpg'],
    ['p1387', 'Vanity and faucet', 'E', '18 in vanity with top', 210, 'each', 'products/p1387.jpg'],
    ['p1388', 'Vanity and faucet', 'E', '24 in vanity, chrome faucet', 285, 'each', 'products/p1388.jpg'],
    ['p1389', 'Vanity and faucet', 'E', '24 in vanity, two-handle faucet', 260, 'each', 'products/p1389.jpg'],
    ['p1390', 'Vanity and faucet', 'S', '24 in shaker vanity, single-handle faucet', 430, 'each', 'products/p1390.jpg'],
    ['p1391', 'Vanity and faucet', 'S', '30 in vanity, widespread faucet', 510, 'each', 'products/p1391.jpg'],
    ['p1392', 'Vanity and faucet', 'P', '30 in floating vanity, matte faucet', 890, 'each', 'products/p1392.jpg'],
    ['p1393', 'Vanity and faucet', 'P', '24 in walnut vanity, brass faucet', 980, 'each', 'products/p1393.jpg'],
    ['p1394', 'Wall paneling', 'E', '1/2 in drywall, flat paint', 12, 'sheet', 'products/p1394.jpg'],
    ['p1395', 'Wall paneling', 'E', '1/2 in drywall, primed only', 10, 'sheet', 'products/p1395.jpg'],
    ['p1396', 'Wall paneling', 'E', 'Hardboard panel, white', 14, 'sheet', 'products/p1396.jpg'],
    ['p1397', 'Wall paneling', 'S', 'Moisture-resistant drywall, eggshell', 19, 'sheet', 'products/p1397.jpg'],
    ['p1398', 'Wall paneling', 'S', 'Mold-resistant drywall, eggshell', 21, 'sheet', 'products/p1398.jpg'],
    ['p1399', 'Wall paneling', 'P', 'Soundproof drywall, eggshell', 48, 'sheet', 'products/p1399.jpg'],
    ['p1400', 'Wall paneling', 'P', 'Beadboard panel, painted', 36, 'sheet', 'products/p1400.jpg'],
    ['p1401', 'Front door', 'E', 'Steel flush door, prehung', 260, 'each', 'products/p1401.jpg'],
    ['p1402', 'Front door', 'E', 'Steel two-panel, prehung', 300, 'each', 'products/p1402.jpg'],
    ['p1403', 'Front door', 'E', 'Steel six-panel, slab only', 240, 'each', 'products/p1403.jpg'],
    ['p1404', 'Front door', 'S', 'Fiberglass six-panel, prehung', 640, 'each', 'products/p1404.jpg'],
    ['p1405', 'Front door', 'S', 'Steel half-lite, prehung', 520, 'each', 'products/p1405.jpg'],
    ['p1406', 'Front door', 'P', 'Fiberglass, two sidelights', 1850, 'each', 'products/p1406.jpg'],
    ['p1407', 'Front door', 'P', 'Mahogany, full-lite', 2400, 'each', 'products/p1407.jpg']];
  function seedMore(list){
    /* 2 (Dec 11): each product has its own photo (mockups/product-photos/apply.py). A browser seeded with the stand-ins
       takes the new photo for every product still at version 1, so an edited photo is never overwritten */
    var st = C.get('products.more') || 0; if(st >= 2) return list;
    if(st){ MORE.forEach(function(e){ list.forEach(function(p){ if(p.id === e[0] && p.v === 1 && p.img !== e[6]) p.img = e[6]; }); }); C.set('products', list); C.set('products.more', 2); return list; }
    var fam = {}; list.forEach(function(p){ fam[p.item] = p.fam; });
    MORE.forEach(function(e, i){ if(!fam[e[1]] || list.some(function(p){ return p.id === e[0] || (p.item === e[1] && p.tier === e[2] && p.name === e[3]); })) return;
      var at = Date.now() - (i % 20 + 1) * DAY;
      list.push({id:e[0], item:e[1], fam:fam[e[1]], tier:e[2], name:e[3], price:e[4], per:e[5], img:e[6], src:'Supplier list, Dec 2026', link:'https://supplier.example/products/' + e[0], maker:'', sku:'', pdate:'2026-12-11', v:1, at:at, v3:1,
        hist:[{v:1, at:at, by:'Sam', price:e[4], change:'Added to the library', note:''}]}); });
    C.set('products', list); C.set('products.more', 2); return list; }
  function all(){ var l = stored(); return V3 ? seedMore(seedExtra(l)) : l.filter(function(p){ return !p.v3; }); }
  C.productsAll = all;   /* Assemblies picks products from this list (assemblies.js) */
  function priceOf(x){ var n = +x.price, per = x.per || 'each'; return '$' + (n < 100 && n % 1 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US')) + ' ' + (per === 'each' ? 'each' : 'per ' + per); }
  /* Items: every item that has a product, with its three slots */
  function items(list){
    var by = {};
    if(V3){
      list.forEach(function(p){ var k = p.item, it = (by[k] = by[k] || {item:p.item, fam:p.fam, slots:{}}); (it.slots[p.tier] = it.slots[p.tier] || []).push(p); });
      Object.keys(by).forEach(function(k){ Object.keys(by[k].slots).forEach(function(t){ by[k].slots[t].sort(function(a, b){ return a.price - b.price; }); }); });
    } else list.forEach(function(p){ var k = p.item; (by[k] = by[k] || {item:p.item, fam:p.fam, slots:{}}).slots[p.tier] = p; });
    return Object.keys(by).map(function(k){ return by[k]; }).sort(function(a, b){ return (C.FAMILY[a.fam] || a.fam).localeCompare(C.FAMILY[b.fam] || b.fam) || a.item.localeCompare(b.item); });
  }
  /* How many priced houses this product prices (BACKLOG M3-10: products feed the price) */
  function usedBy(p){
    return A.all().filter(function(h){ if(A.status(h) === 'draft') return false; var hit = false; A.estimate(h).rooms.forEach(function(r){ r.items.forEach(function(it){ var a = it.pk && it.pk[p.tier]; if(a && a[3] === p.name) hit = true; }); }); return hit; }).length;
  }

  /* Publishing a new product adds it to the library; publishing an edit adds a version to its history */
  var applyEdit = C.APPLY.products;
  C.APPLY.products = function(d){
    var list = stored(), m = C.me() || {};
    if(d.after && d.after._new){
      var n = list.reduce(function(x, p){ return Math.max(x, +String(p.id).slice(1) || 0); }, 1099) + 1, a = d.after;
      list.push({id:'p' + n, item:a.item, fam:a.fam, tier:a.tier, name:a.name, maker:a.maker || '', sku:a.sku || '', pdate:a.pdate || '', price:a.price, per:a.per, src:a.src, link:a.link, img:a.img || '', v:1, at:Date.now(), v3:a.v3 ? 1 : undefined,
        hist:[{v:1, at:Date.now(), by:m.name || 'Sam', price:a.price, change:'Added to the library', note:''}]});
      C.set('products', list); return;
    }
    if(applyEdit) applyEdit(d);
    var l2 = C.get('products', []); l2.forEach(function(p){ if(p.id === d.ref){ (p.hist = p.hist || []).unshift({v:p.v, at:Date.now(), by:m.name || 'Sam', price:p.price, change:d.summary || 'Edited', note:''}); } }); C.set('products', l2);
  };

  /* ---------- Pieces ---------- */
  function pdate(v){ var t = new Date(v + 'T00:00:00'); return isNaN(t) ? esc(v) : t.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}); }
  function photo(p, size){ return p && p.img ? '<img src="' + (p.img.indexOf('data:') === 0 ? p.img : RI.img(p.img)) + '" alt="" loading="lazy">' : '<span class="pl-nophoto">' + I('image') + (size === 'big' ? '<b>Photo needed</b>' : '') + '</span>'; }
  function stateOf(p){ var d = C.draftFor('products', p.id); return d ? '<span class="lb lb-draft">Draft waiting</span>' : '<span class="pl-v">v' + (p.v || 1) + '</span>'; }
  function tile(p, t, canEdit){
    if(!p) return '<div class="pl-slot pl-none" data-tier="' + t + '"><span class="pl-tier">' + TN[t] + '</span>' +
      (t === 'E' ? '<p class="pl-emp">Priced from a rate</p>' : canEdit ? '<button type="button" class="pl-add" data-add="' + t + '">' + I('plus') + 'Add product</button>' : '<p class="pl-emp">No product yet</p>') + '</div>';
    var dr = C.draftFor('products', p.id);
    return '<button type="button" class="pl-slot' + (dr ? ' drafted' : '') + (p.img ? '' : ' nophoto') + '" data-prod="' + p.id + '" aria-label="' + esc(p.name) + ', ' + TN[t] + ', ' + priceOf(p) + '">' +
      '<span class="pl-ph">' + photo(p) + '</span><span class="pl-tx"><span class="pl-tier">' + TN[t] + '</span><b class="pl-name">' + esc(p.name) + '</b>' +
      '<span class="pl-price">' + priceOf(p) + '</span><span class="pl-meta">' + (p.img ? '' : '<span class="pl-flag">Photo needed</span>') + stateOf(p) + '</span></span></button>';
  }

  C.route('/products', function(view){
    var list = all(), canEdit = C.can('pricing.edit'), q = C.query();
    var st = {q:'', fam:'all', show:'all', tier:'all', view:C.get('pl.view', 'cards')};
    var fams = list.map(function(p){ return p.fam; }).filter(function(v, i, a){ return a.indexOf(v) === i; }).sort(function(a, b){ return (C.FAMILY[a] || a).localeCompare(C.FAMILY[b] || b); });
    view.innerHTML = C.page({kicker:'Pricing', title:'Products', sub:'Sam\'s product library: ' + (V3 ? 'real products for each item and package' : 'one real product per item and package') + ', with its price, source and photo. The Low and High of a line comes from the product and the rates together. Lines without a product are priced from a rate.',
      actions:'<button type="button" class="btn btn-secondary" id="pl-exp">' + I('download') + 'Export CSV</button>' + (canEdit ? '<button type="button" class="btn btn-secondary" id="pl-imp">' + I('upload') + 'Import CSV</button><button type="button" class="btn btn-primary" id="pl-new">' + I('plus') + 'Add product</button>' : ''),
      body:'<div id="pl-stats"></div><div class="pl-bar"><div class="pl-chips" id="pl-t" role="radiogroup" aria-label="Package"></div><div class="pl-right">' + C.search('pl-q', 'Search products', '') +
        '<label class="c-select"><span class="sr">Family</span><select id="pl-f"><option value="all">All families</option>' + fams.map(function(f){ return '<option value="' + f + '">' + (C.FAMILY[f] || f) + '</option>'; }).join('') + '</select></label>' +
        '<div class="pl-vt" id="pl-view" role="radiogroup" aria-label="View">' + [['cards', 'Cards', 'grid'], ['items', 'By item', 'list']].map(function(o){ return '<button type="button" role="radio" data-view="' + o[0] + '" aria-label="' + o[1] + '" title="' + o[1] + '" aria-checked="' + (st.view === o[0]) + '" tabindex="' + (st.view === o[0] ? 0 : -1) + '">' + I(o[2]) + '</button>'; }).join('') + '</div></div></div>' +
        '<div id="pl-list"></div>' + (canEdit ? '' : '<div class="c-mt">' + C.note('You can read the library. Editing needs the "Edit drafts of products and rates" permission.', 'lock') + '</div>')});

    /* Library health: what needs attention. Photos as a ring with Show them; package coverage per package as three bars;
       drafts waiting with their names and the way to the publish queue */
    function ring(pct){ var r = 26, c = 2 * Math.PI * r; return '<svg class="lh-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="' + r + '" class="tr"/><circle cx="32" cy="32" r="' + r + '" class="vl" stroke-dasharray="' + (c * pct / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 32 32)"/><text x="32" y="36.5" text-anchor="middle">' + pct + '%</text></svg>'; }
    function stats(){
      var its = items(list), withPh = list.filter(function(p){ return p.img; }).length, need = list.length - withPh, pct = list.length ? Math.round(withPh / list.length * 100) : 0;
      var drafts = C.queued().filter(function(d){ return d.area === 'products'; });
      var cov = TIERS.map(function(t){ var n = its.filter(function(it){ return it.slots[t[0]]; }).length; return [t, n]; });
      var gaps = its.reduce(function(n, it){ return n + ['S', 'P'].filter(function(t){ return !it.slots[t]; }).length; }, 0);
      doc.getElementById('pl-stats').innerHTML = '<section class="lh" aria-label="Library health"><header class="lh-h"><b>Library health</b><span>' + list.length + ' products · ' + its.length + ' items · ' + fams.length + ' families</span></header><div class="lh-cols">' +
        '<div class="lh-c"><p class="lh-k">Photos</p><div class="lh-ph">' + ring(pct) + '<div><p class="lh-big"><b>' + withPh + '</b> of ' + list.length + ' have a photo</p><p class="lh-sub' + (need ? ' warn' : '') + '">' + (need ? need + ' still need a real photo' : 'Every product has a photo') + '</p>' +
          (need ? '<button type="button" class="lh-go" data-show="photo" aria-pressed="' + (st.show === 'photo') + '">' + (st.show === 'photo' ? 'Show everything' : 'Show them') + ' ' + I('arrow') + '</button>' : '') + '</div></div></div>' +
        '<div class="lh-c"><p class="lh-k">Package coverage</p><ul class="lh-tiers">' + cov.map(function(x){ var t = x[0], n = x[1], w = its.length ? Math.round(n / its.length * 100) : 0;
          return '<li class="t-' + t[0] + '"><span class="lh-tn"><i aria-hidden="true"></i>' + t[1] + '</span><span class="lh-tb"><i style="width:' + w + '%"></i></span><span class="lh-tc"><b>' + n + '</b>/' + its.length + '</span></li>'; }).join('') + '</ul>' +
          '<p class="lh-sub">' + (gaps ? '<button type="button" class="lh-go" data-show="gap" aria-pressed="' + (st.show === 'gap') + '">' + gaps + ' Standard or Premium ' + (gaps === 1 ? 'slot' : 'slots') + ' empty ' + I('arrow') + '</button>' : 'Standard and Premium are covered') + '<span class="lh-note">Essential lines without a product are priced from a rate.</span></p></div>' +
        '<div class="lh-c"><p class="lh-k">Drafts waiting</p><p class="lh-big' + (drafts.length ? ' warn' : '') + '"><b>' + drafts.length + '</b> ' + (drafts.length === 1 ? 'edit waits' : 'edits wait') + ' for Sam</p>' +
          (drafts.length ? '<ul class="lh-dr">' + drafts.slice(0, 2).map(function(dd){ return '<li>' + esc(dd.title.replace(/^(New product|Product): /, '')) + '<small>' + esc(dd.by) + ', ' + C.ago(dd.at) + '</small></li>'; }).join('') + (drafts.length > 2 ? '<li class="more">and ' + (drafts.length - 2) + ' more</li>' : '') + '</ul><a class="lh-go" href="#/publish">Open the publish queue ' + I('arrow') + '</a>' : '<p class="lh-sub">Nothing waiting.</p>') + '</div>' +
        '</div></section>';
      var tc = function(t){ return t === 'all' ? list.length : list.filter(function(p){ return p.tier === t; }).length; };
      doc.getElementById('pl-t').innerHTML = [['all', 'All tiers']].concat(TIERS).map(function(t){ return '<button type="button" role="radio" data-tier="' + t[0] + '" aria-checked="' + (st.tier === t[0]) + '" tabindex="' + (st.tier === t[0] ? 0 : -1) + '">' + t[1] + ' <span class="pl-tn">' + tc(t[0]) + '</span></button>'; }).join('');
    }
    /* How many priced houses each product prices, counted once per draw */
    var USE = {};
    function countUse(){
      USE = {};
      A.all().forEach(function(h){ if(A.status(h) === 'draft') return; var seen = {}; A.estimate(h).rooms.forEach(function(r){ r.items.forEach(function(it){ ['E', 'S', 'P'].forEach(function(t){ var a = it.pk && it.pk[t]; if(a && a[3]){ var k = t + '|' + a[3]; if(!seen[k]){ seen[k] = 1; USE[k] = (USE[k] || 0) + 1; } } }); }); }); });
    }
    function card(p){
      var dr = C.draftFor('products', p.id), used = USE[p.tier + '|' + p.name] || 0;
      var nd = dr && dr.after && dr.after.price != null && (dr.after.price !== p.price || (dr.after.per || p.per) !== p.per) ? dr.after : null, shown = nd ? {price:nd.price, per:nd.per || p.per} : p;
      var n = +shown.price, num = '$' + (n < 100 && n % 1 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US')), per = (shown.per || 'each') === 'each' ? 'each' : 'per ' + shown.per;
      return '<article class="pc' + (dr ? ' drafted' : '') + '">' +
        '<div class="pc-ph">' + (p.img ? photo(p) : '<span class="pc-noph">' + I('image') + '<b>No photo yet</b></span>') + '<span class="pc-tier t-' + p.tier + '"><i aria-hidden="true"></i>' + TN[p.tier] + '</span>' + (dr ? '<span class="pc-drb">Draft</span>' : '') + '<span class="pc-ver" title="Version ' + (p.v || 1) + ' is live">v' + (p.v || 1) + '</span></div>' +
        '<div class="pc-b"><p class="pc-fam">' + esc(p.item) + '</p><h3 class="pc-name"><button type="button" class="pc-open" data-prod="' + p.id + '"><span class="pc-nm">' + esc(p.name) + '</span></button></h3>' +
          '<p class="pc-price"><b>' + num + '</b><span>' + per + '</span></p>' + (nd ? '<p class="pc-was">Published: ' + priceOf(p) + '</p>' : '') +
          '<div class="pc-f"><div class="pc-s">' + (dr ? '<span class="pc-st dr"><i aria-hidden="true"></i>Draft waiting</span><small class="pc-note">Not live until Sam publishes</small>'
            : '<small class="pc-note">' + (used ? 'Prices ' + used + (used === 1 ? ' house' : ' houses') : 'Not used yet') + '</small>') + '</div>' +   /* the version sits on the photo (user, Dec 11): a shorter card */
          (canEdit ? '<button type="button" class="pc-edit" data-edit="' + p.id + '" aria-label="Edit ' + esc(p.name) + '" title="Edit">' + I('pencil') + '</button>' : '') + '</div></div></article>';
    }
    /* Names stay on one line (user, Dec 11); a name cut short shows in full in a tooltip when pointed at */
    function nameHints(root){ (root || doc).querySelectorAll('.pc-nm').forEach(function(n){ if(n.scrollWidth > n.clientWidth + 1) n.setAttribute('data-hint', n.textContent); else n.removeAttribute('data-hint'); }); }
    var hintT; addEventListener('resize', function(){ clearTimeout(hintT); hintT = setTimeout(function(){ var l = doc.getElementById('pl-list'); if(l) nameHints(l); }, 150); });
    function draw(){
      list = all(); stats(); countUse();
      var v = st.q.toLowerCase().trim(), match = function(p){ return p.name.toLowerCase().indexOf(v) > -1 || p.item.toLowerCase().indexOf(v) > -1 || p.id.indexOf(v) > -1; };
      var el = doc.getElementById('pl-list'), filtered = st.show !== 'all' || st.fam !== 'all' || st.tier !== 'all' || v;
      if(st.view === 'cards'){
        var ps = list.filter(function(p){
          if(st.fam !== 'all' && p.fam !== st.fam) return false;
          if(st.tier !== 'all' && p.tier !== st.tier) return false;
          if(v && !match(p)) return false;
          if(st.show === 'photo') return !p.img;
          if(st.show === 'draft') return !!C.draftFor('products', p.id);
          if(st.show === 'gap') return false;
          return true;
        }).sort(function(a, b){ return (C.FAMILY[a.fam] || a.fam).localeCompare(C.FAMILY[b.fam] || b.fam) || a.item.localeCompare(b.item) || 'ESP'.indexOf(a.tier) - 'ESP'.indexOf(b.tier); });
        if(st.show === 'gap'){ st.view = 'items'; return draw(); }
        el.innerHTML = ps.length ? '<p class="pl-count" aria-live="polite"><b>' + ps.length + '</b> ' + (ps.length === 1 ? 'product' : 'products') + (filtered ? ' match' : '') + '</p><div class="pc-grid">' + ps.map(card).join('') + '</div>'
          : '<div class="c-empty">' + I('info') + '<p>' + (v ? 'No product or item matches “' + esc(st.q) + '”.' : 'No product matches these filters.') + '</p></div>';
        nameHints(el);
      } else {
        var rows = items(list).filter(function(it){
          if(st.fam !== 'all' && it.fam !== st.fam) return false;
          var pr = [].concat.apply([], TIERS.map(function(t){ return it.slots[t[0]] || []; }));
          if(st.tier !== 'all' && !it.slots[st.tier]) return false;
          if(v && !(it.item.toLowerCase().indexOf(v) > -1 || pr.some(match))) return false;
          if(st.show === 'photo') return pr.some(function(p){ return !p.img; });
          if(st.show === 'gap') return !it.slots.S || !it.slots.P;
          if(st.show === 'draft') return pr.some(function(p){ return C.draftFor('products', p.id); });
          return true;
        });
        var range = function(ps){ var lo = ps[0], hi = ps[ps.length - 1]; return ps.length === 1 || lo.price === hi.price ? priceOf(lo) : priceOf(lo).replace(/ (each|per .*)$/, '') + ' to ' + priceOf(hi); };
        var sum = function(it, t){ var ps = it.slots[t];
          if(!ps) return '<div class="bim-c bim-none t-' + t + '"><span class="bim-tl">' + TN[t] + '</span>' + (t === 'E' ? '<span class="bim-rate">Priced from a rate</span>' : canEdit ? '<button type="button" class="bim-add" data-add="' + t + '">' + I('plus') + 'Add product</button>' : '<span class="bim-rate">No product yet</span>') + '</div>';
          var drs = ps.filter(function(p){ return C.draftFor('products', p.id); }).length, nop = ps.filter(function(p){ return !p.img; }).length;
          return '<button type="button" class="mp-c t-' + t + (drs ? ' drafted' : '') + '" data-itemp="' + esc(it.item) + '" data-t="' + t + '" aria-label="' + esc(it.item) + ', ' + TN[t] + ': ' + (ps.length === 1 ? esc(ps[0].name) : ps.length + ' products') + ', ' + range(ps) + '"><span class="bim-tl">' + TN[t] + '</span>' +
            '<span class="mp-ths">' + ps.slice(0, 3).map(function(p){ return '<span class="mp-th">' + (p.img ? photo(p) : '<span class="pl-nophoto">' + I('image') + '</span>') + '</span>'; }).join('') + (ps.length > 3 ? '<span class="mp-th mp-plus">+' + (ps.length - 3) + '</span>' : '') + '</span>' +
            '<span class="mp-tx"><b>' + (ps.length === 1 ? esc(ps[0].name) : ps.length + ' products') + '</b><span>' + range(ps) +
            (drs ? '<span class="bim-flag dr">Draft</span>' : nop ? '<span class="bim-flag">Photo needed</span>' : '') + '</span></span></button>'; };
        var cell = function(it, t){
          if(V3) return sum(it, t);
          var p = it.slots[t];
          if(!p) return '<div class="bim-c bim-none t-' + t + '"><span class="bim-tl">' + TN[t] + '</span>' + (t === 'E' ? '<span class="bim-rate">Priced from a rate</span>' : canEdit ? '<button type="button" class="bim-add" data-add="' + t + '">' + I('plus') + 'Add product</button>' : '<span class="bim-rate">No product yet</span>') + '</div>';
          var dr = C.draftFor('products', p.id);
          return '<button type="button" class="bim-c t-' + t + (dr ? ' drafted' : '') + '" data-prod="' + p.id + '" aria-label="' + esc(p.name) + ', ' + TN[t] + ', ' + priceOf(p) + '"><span class="bim-tl">' + TN[t] + '</span>' +
            '<span class="bim-th">' + (p.img ? photo(p) : '<span class="pl-nophoto">' + I('image') + '</span>') + '</span><span class="bim-tx"><b>' + esc(p.name) + '</b><span class="bim-ln">' + priceOf(p) +
            (dr ? '<span class="bim-flag dr">Draft</span>' : !p.img ? '<span class="bim-flag">Photo needed</span>' : '<span class="bim-v">v' + (p.v || 1) + '</span>') + '</span></span></button>';
        };
        var fgroups = []; rows.forEach(function(it){ var g = fgroups[fgroups.length - 1]; if(!g || g.fam !== it.fam) fgroups.push(g = {fam:it.fam, its:[]}); g.its.push(it); });
        el.innerHTML = rows.length ? '<p class="pl-count" aria-live="polite"><b>' + rows.length + '</b> ' + (rows.length === 1 ? 'item' : 'items') + (filtered ? ' match' : '') + '</p>' +
          '<div class="bim" role="table" aria-label="Products by item and package"><div class="bim-hd" role="row"><span role="columnheader">Item</span>' + TIERS.map(function(t){ return '<span role="columnheader" class="t-' + t[0] + '"><i aria-hidden="true"></i>' + t[1] + '</span>'; }).join('') + '</div>' +
          fgroups.map(function(g){
            return '<div class="bim-fam" role="row"><span role="rowheader">' + (C.FAMILY[g.fam] || g.fam) + '<small>' + g.its.length + (g.its.length === 1 ? ' item' : ' items') + '</small></span></div>' + g.its.map(function(it){
              var n = TIERS.filter(function(t){ return it.slots[t[0]]; }).length;
              return '<div class="bim-row" role="row" data-item="' + esc(it.item) + '"><div class="bim-it" role="rowheader"><b>' + esc(it.item) + '</b><span class="bim-dots" aria-label="' + n + ' of 3 packages have a product">' + TIERS.map(function(t){ return '<i class="t-' + t[0] + (it.slots[t[0]] ? ' on' : '') + '"></i>'; }).join('') + '<small>' + n + ' of 3</small></span>' + (V3 ? '<span class="mp-n">' + TIERS.reduce(function(x, t){ return x + (it.slots[t[0]] || []).length; }, 0) + ' products</span>' : '') + '</div>' +
                TIERS.map(function(t){ return '<div role="cell">' + cell(it, t[0]) + '</div>'; }).join('') + '</div>';
            }).join('');
          }).join('') + '</div>'
          : '<div class="c-empty">' + I('info') + '<p>' + (v ? 'No product or item matches “' + esc(st.q) + '”.' : 'Nothing here. Try everything.') + '</p></div>';
      }
      view.querySelectorAll('#pl-view [data-view]').forEach(function(x){ var on = x.getAttribute('data-view') === st.view; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; });
      RI.fillIcons(view);
    }

    /* v3: one item in the side panel, every product in each package, and Add to a package */
    function itemPanel(name, t0){
      var it = items(list).filter(function(x){ return x.item === name; })[0]; if(!it) return;
      var total = TIERS.reduce(function(x, t){ return x + (it.slots[t[0]] || []).length; }, 0);
      var d = C.dialog(esc(name), '<div class="ax-scroll pl-pan mp-ip"><p class="mp-ip-k">' + esc(C.FAMILY[it.fam] || it.fam) + ' · ' + total + (total === 1 ? ' product' : ' products') + '</p>' +
        TIERS.map(function(t){ var ps = it.slots[t[0]] || [];
          return '<section class="mp-ips' + (t[0] === t0 ? ' on' : '') + '"><h3 class="pl-h3"><span class="pf-tier t-' + t[0] + '"><i></i>' + t[1] + '</span> <span class="bt-cnt">' + ps.length + '</span></h3>' +
            (ps.length ? ps.map(function(p){ var dr = C.draftFor('products', p.id);
              return '<button type="button" class="mp-r' + (dr ? ' drafted' : '') + '" data-pp="' + p.id + '"><span class="mp-th">' + (p.img ? photo(p) : '<span class="pl-nophoto">' + I('image') + '</span>') + '</span><span class="mp-tx"><b>' + esc(p.name) + '</b><span>' + priceOf(p) +
                (dr ? '<span class="bim-flag dr">Draft</span>' : !p.img ? '<span class="bim-flag">Photo needed</span>' : '<span class="bim-v">v' + (p.v || 1) + '</span>') + '</span></span></button>'; }).join('') : '<p class="mp-emp">' + (t[0] === 'E' ? 'Priced from a rate' : 'No product yet') + '</p>') +
            (canEdit ? '<button type="button" class="mp-add" data-padd="' + t[0] + '">' + I('plus') + 'Add to ' + t[1] + '</button>' : '') + '</section>'; }).join('') +
        '</div><div class="ax-foot"><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Close</button></div></div>');
      d.classList.add('dlg-drawer'); RI.fillIcons(d);
      var on = d.querySelector('.mp-ips.on'); if(on) setTimeout(function(){ on.scrollIntoView({block:'start'}); }, 30);
      d.addEventListener('click', function(e){ var a = e.target.closest('[data-pp]'); if(a){ d.close(); panel(a.getAttribute('data-pp')); return; }
        var b = e.target.closest('[data-padd]'); if(b){ d.close(); form(null, {item:name, tier:b.getAttribute('data-padd')}); } });
    }

    /* ---------- The side panel: a product, its history, and the edit form ---------- */
    function panel(id){
      var p = list.filter(function(x){ return x.id === id; })[0]; if(!p) return;
      var dr = C.draftFor('products', p.id), n = usedBy(p);
      var d = C.dialog(esc(p.name),
        '<div class="ax-scroll pl-pan">' +
          '<div class="pl-hero"><span class="pl-big">' + photo(p, 'big') + '</span><div class="pl-hero-t"><p class="pl-chips"><span class="pl-chip t">' + TN[p.tier] + '</span><span class="pl-chip">' + (C.FAMILY[p.fam] || p.fam) + '</span><span class="pl-chip code">' + p.id + '</span></p>' +
            '<p class="pl-for">For <b>' + esc(p.item) + '</b></p>' + stateOf(p) + '</div></div>' +
          '<section class="pl-box"><p class="pl-k">Price</p><p class="pl-bigp">' + priceOf(p) + '</p><p class="pl-smp">Sample price until Sam\'s product list arrives.</p>' +
            '<dl class="pl-dl"><div><dt>Maker</dt><dd>' + (p.maker ? esc(p.maker) : '<span class="muted">Not added yet</span>') + '</dd></div>' +
            '<div><dt>SKU or catalog number</dt><dd>' + (p.sku ? '<code>' + esc(p.sku) + '</code>' : '<span class="muted">Not added yet</span>') + '</dd></div>' +
            '<div><dt>Price date</dt><dd>' + (p.pdate ? pdate(p.pdate) : '<span class="muted">Not added yet</span>') + '</dd></div>' +
            '<div><dt>Source</dt><dd>' + esc(p.src || '') + '</dd></div>' +
            '<div><dt>Supplier page</dt><dd>' + (p.link ? '<a href="' + esc(p.link) + '" target="_blank" rel="noopener">' + esc(p.link.replace(/^https?:\/\//, '')) + ' ' + I('arrow') + '</a>' : '<span class="muted">No link</span>') + '</dd></div>' +
            '<div><dt>Prices</dt><dd>' + (n ? n + ' priced ' + (n === 1 ? 'house' : 'houses') + ' use it under ' + TN[p.tier] : '<span class="muted">No priced house uses it yet</span>') + '</dd></div>' +
            (p.line ? '<div><dt>Line in the sample house</dt><dd><b>' + money(p.line[0]) + ' to ' + money(p.line[1]) + '</b>' + (p.qty ? ' for ' + esc(p.qty) : '') + '<br><span class="muted">This product plus the work, from the rates</span></dd></div>' : '') + '</dl></section>' +
          (dr ? '<section class="pl-dr">' + I('clock') + '<div><b>A draft is waiting</b><span>' + esc(dr.summary || '') + ' · ' + esc(dr.by) + ', ' + C.ago(dr.at) + '</span></div><a href="#/publish">Publish queue</a></section>' : '') +
          (p.maker && p.sku && p.pdate ? '' : '<section class="pl-dr warn">' + I('info') + '<div><b>Maker, SKU or price date missing</b><span>Every price comes from a product anyone can look up, with the date its price was checked (INT70-A01). Add them with Edit.</span></div></section>') +
          (p.img ? '' : '<section class="pl-dr warn">' + I('image') + '<div><b>This product has no photo</b><span>Every product shows a real photo (BACKLOG M3-10). Add one with Edit.</span></div></section>') +
          (function(){ if(!V3) return ''; var sib = list.filter(function(x){ return x.item === p.item && x.tier === p.tier && x.id !== p.id; }).sort(function(a, b){ return a.price - b.price; });
            return sib.length ? '<section><h3 class="pl-h3">Also in ' + TN[p.tier] + ' for ' + esc(p.item) + ' <span class="bt-cnt">' + sib.length + '</span></h3><div class="mp-sib">' + sib.map(function(x){ return '<button type="button" class="mp-r" data-sib="' + x.id + '"><span class="mp-th">' + photo(x) + '</span><span class="mp-tx"><b>' + esc(x.name) + '</b><span>' + priceOf(x) + '</span></span></button>'; }).join('') + '</div></section>' : ''; })() +
          '<section><h3 class="pl-h3">Versions <span class="bt-cnt">' + (p.hist || []).length + '</span></h3><ol class="pl-hist">' + (p.hist || []).map(function(h, i){
            return '<li' + (i ? '' : ' class="cur"') + '><span class="pl-hv">v' + h.v + '</span><div><b>' + esc(h.change) + '</b><span>' + (h.price != null ? priceOf({price:h.price, per:p.per}) + ' · ' : '') + esc(h.by) + ', ' + C.date(h.at) + (h.note ? ' · ' + esc(h.note) : '') + '</span></div>' + (i ? '' : '<span class="pl-live">Live</span>') + '</li>';
          }).join('') + '</ol><p class="pl-note">Old runs keep the version they were priced with. Nothing is overwritten.</p></section>' +
        '</div>' +
        '<div class="ax-foot"><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Close</button>' + (canEdit ? '<button type="button" class="btn btn-primary" id="pl-edit">' + I('pencil') + 'Edit as draft</button>' : '') + '</div></div>');
      d.classList.add('dlg-drawer'); RI.fillIcons(d);
      var e = d.querySelector('#pl-edit'); if(e) e.addEventListener('click', function(){ d.close(); form(p); });
      d.addEventListener('click', function(ev){ var sb = ev.target.closest('[data-sib]'); if(sb){ d.close(); panel(sb.getAttribute('data-sib')); } });
    }

    /* The form for a new product or an edit (Dec 10, 2026: compact, one screen on a computer).
       Three short sections: where it goes (item, and the package as one joined control; in main a package that has a
       product shows Taken and cannot be picked, in ?v=3 each package shows how many products it has), the product (a
       square photo tile beside the name, maker and SKU) and the price (price, unit and price date on one row; source and
       supplier page on one row). Help sits in "i" tooltips. Editing shows item, package and code on one line. */
    var SOURCES = ['Sam\'s price book', 'Supplier list, Nov 2026', 'Supplier quote'];
    function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function form(p, preset){
      var isNew = !p, its = items(list), a = p || {name:'', maker:'', sku:'', pdate:today(), price:'', per:'each', src:'Sam\'s price book', link:'', img:''};
      var img = a.img || '';
      var open = function(it){ return TIERS.filter(function(t){ return !it.slots[t[0]]; }); };
      var withGap = V3 ? its : its.filter(function(it){ return open(it).length; });
      var pickItem = preset ? preset.item : (withGap[0] || {}).item;
      var itemOf = function(name){ return its.filter(function(x){ return x.item === name; })[0]; };
      /* The three packages for an item: an open one is a choice, a taken one names its product */
      var tierCards = function(name){
        var it = itemOf(name), o = it ? open(it) : [], only = o.length === 1;
        /* Picked at the start: the package asked for, else Standard (when it is open), else the one open package */
        var sOpen = V3 || !(it && it.slots.S), def = preset && preset.tier ? preset.tier : sOpen ? 'S' : only ? o[0][0] : '';
        return TIERS.map(function(t){
          var has = V3 ? ((it && it.slots[t[0]]) || []) : [], taken = !V3 && it && it.slots[t[0]];
          var on = !taken && def === t[0];
          var tip = V3 ? (has.length ? has.length + (has.length === 1 ? ' product' : ' products') + ' now' : 'No product yet') : taken ? 'Has a product: ' + taken.name : 'Open';
          return '<label class="fo-sg t-' + t[0] + (taken ? ' taken' : '') + '" title="' + esc(tip) + '"><input type="radio" name="pl-tier" value="' + t[0] + '"' + (taken ? ' disabled' : '') + (on ? ' checked' : '') + '>' +
            '<span class="fo-sg-n"><i aria-hidden="true"></i>' + t[1] + '</span><span class="sr">, ' + esc(tip) + '</span>' + (V3 ? '<small aria-hidden="true">' + (has.length || 'None') + '</small>' : taken ? '<small aria-hidden="true">Taken</small>' : '') + '</label>';
        }).join('');
      };
      var hint = function(title, t){ return '<span class="rl-cus fo-i" tabindex="0" role="img" data-hint-title="' + esc(title) + '" data-hint="' + esc(t) + '" aria-label="' + esc(title + ': ' + t) + '">' + I('info') + '</span>'; };
      var lb = function(id, text, h){ return '<span class="fo-lb"><label for="' + id + '">' + text + '</label>' + (h || '') + '</span>'; };
      var head = function(t, h){ return '<h3 class="fo-h">' + t + (h || '') + '</h3>'; };
      var H_ITEM = 'Only items with a package still open are listed: one product per item per package.';
      var H_PKG = V3 ? 'A package can hold several products. Each assembly picks its default; the others are swaps. The number is how many products the package has now.' : 'One product per item per package. A package that already has a product shows Taken.';
      var H_PROD = 'So anyone can look up the exact product: the maker and the SKU or catalog number. The photo is a square photo of the real product, as the presentation shows it, up to 1.5 MB.';
      var where = isNew ?
        '<div class="field">' + lb('pl-item', 'Item', V3 ? '' : hint('Item', H_ITEM)) + '<span class="c-select pf-wide"><select id="pl-item">' + withGap.map(function(it){ return '<option' + (it.item === pickItem ? ' selected' : '') + '>' + esc(it.item) + '</option>'; }).join('') + '</select></span></div>' +
        '<div class="field" id="pl-tf"><span class="fo-lb"><span class="flabel" id="fo-pk">Package</span>' + hint('Package', H_PKG) + '</span><div class="fo-seg" id="pl-trs" role="radiogroup" aria-labelledby="fo-pk">' + tierCards(pickItem) + '</div><span class="err" id="pl-terr"></span></div>'
        : '<p class="fo-facts"><b>' + esc(a.item) + '</b><span class="pf-tier t-' + a.tier + '"><i></i>' + TN[a.tier] + '</span><span><code>' + a.id + '</code> · v' + (a.v || 1) + '</span></p>';
      var d = C.dialog(isNew ? 'Add a product' : 'Edit product',
        '<form class="ax-scroll pl-form fo" id="pl-form" novalidate>' +
          '<section class="fo-sec">' + head('Where it goes') + where + '</section>' +
          '<section class="fo-sec">' + head('The product', hint('The product', H_PROD)) +
            '<div class="fo-prod"><div class="fo-phw"><label class="fo-ph' + (img ? ' has' : '') + '" id="pf-drop" for="pl-file"><span class="fo-phv" id="pl-upv">' + photo({img:img}) + '</span><b id="pf-dtt">' + (img ? 'Replace the photo' : 'Add photo') + '</b></label><input type="file" id="pl-file" accept="image/*" class="sr">' +
              '<button type="button" class="fo-rm" id="pf-rm" aria-label="Remove the photo" title="Remove the photo"' + (img ? '' : ' hidden') + '>' + I('trash') + '</button></div>' +
            '<div class="fo-pf"><div class="field">' + lb('pl-n', 'Product name') + '<input class="input" id="pl-n" value="' + esc(a.name) + '" placeholder="For example: Painted shaker, soft close" autocomplete="off"><span class="err"></span></div>' +
              '<div class="pl-2"><div class="field">' + lb('pl-mk', 'Maker') + '<input class="input" id="pl-mk" value="' + esc(a.maker || '') + '" placeholder="The brand on the box" autocomplete="off"></div>' +
              '<div class="field">' + lb('pl-sku', 'SKU or catalog no.') + '<input class="input" id="pl-sku" value="' + esc(a.sku || '') + '" placeholder="From the box" autocomplete="off"></div></div></div></div></section>' +
          '<section class="fo-sec">' + head('Price and source') + '<div class="fo-3">' +
            '<div class="field">' + lb('pl-pr', 'Price', hint('Price', 'One price for the product. A line\'s Low and High comes from this price and the rates together.')) + '<div class="pf-money"><span aria-hidden="true">$</span><input class="input" id="pl-pr" inputmode="decimal" value="' + (a.price === '' ? '' : a.price) + '" placeholder="0.00" autocomplete="off"></div><span class="err"></span></div>' +
            '<div class="field">' + lb('pl-per', 'Per') + '<span class="c-select"><select id="pl-per">' + PER.map(function(u){ return '<option value="' + u + '"' + (u === (a.per || 'each') ? ' selected' : '') + '>' + (u === 'each' ? 'Each' : u) + '</option>'; }).join('') + '</select></span></div>' +
            '<div class="field">' + lb('pl-pd', 'Price date', hint('Price date', 'The day this price was checked. Staff only; homeowners never see it.')) + '<input class="input" id="pl-pd" type="date" value="' + esc(a.pdate || '') + '"><span class="err"></span></div></div>' +
            '<div class="pl-2 fo-2"><div class="field">' + lb('pl-src', 'Source') + '<input class="input" id="pl-src" list="pf-srcs" value="' + esc(a.src || '') + '" autocomplete="off"><datalist id="pf-srcs">' + SOURCES.map(function(x){ return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>' +
            '<div class="field">' + lb('pl-ln', 'Supplier page <span class="opt">(optional)</span>') + '<input class="input" id="pl-ln" type="url" value="' + esc(a.link || '') + '" placeholder="https://" autocomplete="off"></div></div></section>' +
        '</form><div class="ax-foot pf-foot"><p class="pf-fn">' + I('info') + '<span>Saves a draft. Only Sam publishes.</span></p><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" form="pl-form" class="btn btn-primary">' + (isNew ? 'Save the draft' : 'Save changes as draft') + '</button></div></div>');
      d.classList.add('dlg-drawer', 'fo-dlg'); RI.fillIcons(d);
      var sel = d.querySelector('#pl-item');
      function preview(){}
      /* An error clears as soon as its field is changed */
      d.addEventListener('input', function(e){ if(e.target.closest('.field.invalid') && e.target.id) RI.form.setInvalid(e.target, null); });
      d.addEventListener('change', function(e){ if(e.target.name === 'pl-tier'){ var tf = d.querySelector('#pl-tf'); if(tf) tf.classList.remove('invalid'); } preview(); });
      if(sel) sel.addEventListener('change', function(){ d.querySelector('#pl-trs').innerHTML = tierCards(this.value); d.querySelector('#pl-tf').classList.remove('invalid'); preview(); });
      /* Photo: choose or drop a file; replace or remove */
      function setImg(v){ img = v; d.querySelector('#pl-upv').innerHTML = photo({img:img}); d.querySelector('#pf-drop').classList.toggle('has', !!img); d.querySelector('#pf-dtt').textContent = img ? 'Replace the photo' : 'Add photo'; d.querySelector('#pf-rm').hidden = !img; preview(); }
      function readFile(f){
        if(!f) return; if(!/^image\//.test(f.type)){ RI.toast('Choose an image file, such as a JPG or PNG.', 'warn'); return; }
        if(f.size > 1.5 * 1024 * 1024){ RI.toast('That photo is over 1.5 MB. Choose a smaller one.', 'warn'); return; }
        var rd = new FileReader(); rd.onload = function(){ setImg(rd.result); }; rd.readAsDataURL(f);
      }
      d.querySelector('#pl-file').addEventListener('change', function(){ readFile(this.files && this.files[0]); });
      var drop = d.querySelector('#pf-drop');
      ['dragenter', 'dragover'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); if(ev === 'drop') readFile(e.dataTransfer.files && e.dataTransfer.files[0]); }); });
      d.querySelector('#pf-rm').addEventListener('click', function(){ setImg(''); });
      preview();
      d.querySelector('#pl-form').addEventListener('submit', function(ev){
        ev.preventDefault();
        var name = d.querySelector('#pl-n'), prEl = d.querySelector('#pl-pr'), price = Math.round(+prEl.value * 100) / 100, per = d.querySelector('#pl-per').value;
        if(isNew){ var tier0 = (d.querySelector('input[name="pl-tier"]:checked') || {}).value; if(!tier0){ var tf0 = d.querySelector('#pl-tf'); tf0.classList.add('invalid'); d.querySelector('#pl-terr').textContent = 'Choose a package.'; tf0.scrollIntoView({block:'center'}); return; } }
        if(!name.value.trim()){ RI.form.setInvalid(name, 'Give the product a name.'); name.focus(); return; }
        if(!(price > 0)){ RI.form.setInvalid(prEl, 'Enter the product\'s price, for example 9 or 68.50.'); prEl.focus(); return; }
        var pdEl = d.querySelector('#pl-pd'); if(!pdEl.value){ RI.form.setInvalid(pdEl, 'Add the day this price was checked.'); pdEl.focus(); return; }
        var after = {name:name.value.trim(), maker:d.querySelector('#pl-mk').value.trim(), sku:d.querySelector('#pl-sku').value.trim(), pdate:pdEl.value, price:price, per:per, src:d.querySelector('#pl-src').value.trim(), link:d.querySelector('#pl-ln').value.trim(), img:img};
        if(isNew){
          var tier = d.querySelector('input[name="pl-tier"]:checked').value, item = sel.value, it = itemOf(item);
          after._new = true; after.item = item; after.tier = tier; after.fam = it.fam;
          if(V3 && it.slots[tier]) after.v3 = 1;   /* a second product in a package stays out of main */
          d.close();
          C.askWhy('New product: ' + after.name, item + ' · ' + TN[tier] + ' · ' + priceOf(after), function(why){ C.addDraft({area:'products', ref:'new-' + item + '-' + tier + (V3 ? '-' + Date.now() : ''), title:'New product: ' + after.name, summary:item + ', ' + TN[tier] + ': ' + priceOf(after), after:after, why:why}); RI.toast('Saved as a draft. It waits in the publish queue.', 'check'); draw(); });
          return;
        }
        var ch = []; if(after.name !== a.name) ch.push('name'); if(price !== a.price || per !== a.per) ch.push('price ' + priceOf(a) + ' becomes ' + priceOf(after)); if(after.maker !== (a.maker || '')) ch.push('maker'); if(after.sku !== (a.sku || '')) ch.push('SKU'); if(after.pdate !== (a.pdate || '')) ch.push('price date'); if(after.src !== (a.src || '')) ch.push('source'); if(after.link !== (a.link || '')) ch.push('supplier page'); if(after.img !== (a.img || '')) ch.push('photo');
        if(!ch.length){ d.close(); return; }
        d.close();
        C.askWhy('Product: ' + a.name, ch.join('; '), function(why){ C.addDraft({area:'products', ref:a.id, title:'Product: ' + a.name, summary:ch.join('; '), after:after, why:why}); RI.toast('Saved as a draft. It waits in the publish queue.', 'check'); draw(); });
      });
    }

    /* ---------- Import and export (user, Dec 11; every version) ----------
       Export: every product as a CSV file, with its ID. Import: a file like it. A row with an ID changes that product; a row
       without one adds a product to an item already in the library. An empty cell keeps what is there now. The drawer first
       shows what would change (changes, new, unchanged, problems with their row), then each change becomes a draft in the
       publish queue, as from the form: Sam publishes. Photos are not in the file; a new product is added without one. */
    var IO_COLS = ['ID', 'Item', 'Package', 'Name', 'Maker', 'SKU', 'Price', 'Per', 'Price date', 'Source', 'Supplier page', 'Photo URL', 'Version', 'Status'];
    /* Photo URL (user's tech lead, Dec 11): a direct link to a picture. On save the server downloads it and keeps its own
       copy (S3); the prototype has no server, so it keeps the link. The export writes each photo as a full link */
    var PIC = /^https?:\/\/\S+\.(jpe?g|png|webp|gif)(\?\S*)?$/i;
    function photoUrl(p){ var v = p && p.img || ''; if(!v || /^data:/.test(v)) return ''; try { return new URL(RI.img(v), location.href).href; } catch(e){ return ''; } }
    function csvCell(v){ v = v == null ? '' : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    function parseCsv(text){
      var rows = [], row = [], cell = '', q = false, i, c;
      text = String(text).replace(/^﻿/, '');
      for(i = 0; i < text.length; i++){
        c = text[i];
        if(q){ if(c === '"'){ if(text[i + 1] === '"'){ cell += '"'; i++; } else q = false; } else cell += c; }
        else if(c === '"') q = true;
        else if(c === ','){ row.push(cell); cell = ''; }
        else if(c === '\n' || c === '\r'){ if(c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
        else cell += c;
      }
      if(cell !== '' || row.length){ row.push(cell); rows.push(row); }
      return rows.filter(function(r){ return r.some(function(x){ return String(x).trim() !== ''; }); });
    }
    function sorted(ps){ return ps.slice().sort(function(a, b){ return (C.FAMILY[a.fam] || a.fam).localeCompare(C.FAMILY[b.fam] || b.fam) || a.item.localeCompare(b.item) || 'ESP'.indexOf(a.tier) - 'ESP'.indexOf(b.tier); }); }
    function exportCsv(){
      var ps = sorted(all());
      var rows = [IO_COLS].concat(ps.map(function(p){ return [p.id, p.item, TN[p.tier], p.name, p.maker || '', p.sku || '', p.price, p.per || 'each', p.pdate || '', p.src || '', p.link || '', photoUrl(p), 'v' + (p.v || 1), C.draftFor('products', p.id) ? 'Draft waiting' : 'Live']; }));
      var a = doc.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(function(r){ return r.map(csvCell).join(','); }).join('\r\n')], {type:'text/csv'}));
      a.download = 'products-' + today() + '.csv'; doc.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
      RI.toast('Downloaded ' + ps.length + ' products as a CSV.', 'check');
    }
    function normDate(v){
      var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v) || null, y, mo, d;
      if(m){ y = +m[1]; mo = +m[2]; d = +m[3]; }
      else if((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v))){ y = +m[3]; mo = +m[1]; d = +m[2]; }
      else return '';
      var t = new Date(y, mo - 1, d); if(t.getMonth() !== mo - 1 || t.getDate() !== d) return '';
      return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
    }
    function tierOf(v){ v = String(v || '').trim().toLowerCase(); return {e:'E', essential:'E', s:'S', standard:'S', p:'P', premium:'P'}[v] || ''; }
    function diffOf(p, a){
      var df = [], f = function(label, x, y){ if((x || '') !== (y || '')) df.push([label, x || '', y || '']); };
      f('Name', p.name, a.name);
      if(a.price !== p.price || a.per !== (p.per || 'each')) df.push(['Price', priceOf(p), priceOf(a)]);
      f('Maker', p.maker, a.maker); f('SKU', p.sku, a.sku); f('Price date', p.pdate, a.pdate); f('Source', p.src, a.src); f('Supplier page', p.link, a.link);
      if((a.img || '') !== (p.img || '')) df.push(['Photo', p.img ? 'the current photo' : '', 'the photo from the link']);
      return df;
    }
    function changesOf(p, a){ return diffOf(p, a).map(function(x){ return x[0] + ': ' + (x[1] || 'empty') + ' → ' + (x[2] || 'empty'); }); }
    function readImport(text){
      var rows = parseCsv(text), rowLabel = '', out = {changes:[], added:[], same:0, sameList:[], bad:[], total:Math.max(0, rows.length - 1)}, bad = function(n, why){ out.bad.push([n, why, rowLabel]); };
      if(!rows.length){ bad(1, 'The file is empty.'); return out; }
      var head = rows[0].map(function(h){ return String(h).trim().toLowerCase(); }), col = function(name){ return head.indexOf(name.toLowerCase()); };
      if(col('Name') < 0 || col('Price') < 0){ bad(1, 'The first row must name the columns, as in the export: ID, Item, Package, Name, Price and the rest.'); return out; }
      var ps = all(), byId = {}, bySku = {}, its = items(ps), itemBy = {}, seen = {}, taken = {};
      ps.forEach(function(p){ byId[String(p.id).toLowerCase()] = p; if(p.sku) bySku[String(p.sku).toLowerCase()] = p; });
      its.forEach(function(it){ itemBy[it.item.toLowerCase()] = it; });
      rows.slice(1).forEach(function(r, i){
        var n = i + 2, get = function(name){ var k = col(name); return k < 0 ? '' : String(r[k] == null ? '' : r[k]).trim(); };
        rowLabel = [get('Name'), get('Item')].filter(Boolean).join(' · ');
        var pic = {url:get('Photo URL'), ok:false, bad:''}; if(pic.url){ pic.ok = PIC.test(pic.url); if(!pic.ok) pic.bad = 'The photo link is not a picture (.jpg, .png or .webp), so the product comes in without it.'; }
        var id = get('ID'), price = get('Price'), per = get('Per').toLowerCase(), pd = get('Price date');
        var pr = price === '' ? null : +price.replace(/[$,\s]/g, '');
        if(price !== '' && !(pr > 0)){ bad(n, 'Price "' + price + '" is not a number above 0.'); return; }
        if(per && PER.indexOf(per) < 0){ bad(n, 'Per "' + get('Per') + '" is not one of: ' + PER.join(', ') + '.'); return; }
        var date = pd ? normDate(pd) : ''; if(pd && !date){ bad(n, 'Price date "' + pd + '" is not a date. Write it like 2026-12-11.'); return; }
        if(pr != null) pr = Math.round(pr * 100) / 100;
        /* Which product a row is (user, Dec 11: "add it if it is not there, merge it if a value changed"): its ID, else its
           SKU, else its item and package (in the proposal version, where a package can hold several, also its name).
           A matched product takes only the values that differ; a row that matches no product is added */
        var p = null, how = '', sku = get('SKU'), it = itemBy[get('Item').toLowerCase()] || null, t = tierOf(get('Package'));
        if(id){ p = byId[id.toLowerCase()] || null; if(!p){ bad(n, 'No product has the ID ' + id + '. Leave the ID empty to match by SKU or by item and package.'); return; } how = 'ID'; }
        if(!p && sku){ p = bySku[sku.toLowerCase()] || null; if(p) how = 'SKU'; }
        if(!p && it && t){
          var sl = it.slots[t];
          if(V3){ p = (sl || []).filter(function(x){ return x.name.toLowerCase() === get('Name').toLowerCase(); })[0] || null; if(p) how = 'item, package and name'; }
          else if(sl){ p = sl; how = 'item and package'; }
        }
        if(p){
          if(seen[p.id]){ bad(n, 'This row is ' + p.name + ' again, as on row ' + seen[p.id] + '; only that row is used.'); return; }
          if((how === 'ID' || how === 'SKU') && ((get('Item') && get('Item').toLowerCase() !== p.item.toLowerCase()) || (get('Package') && t !== p.tier))){ bad(n, (how === 'ID' ? p.id : 'SKU ' + sku) + ' is ' + p.name + ' in ' + p.item + ', ' + TN[p.tier] + '. A product cannot move to another item or package.'); return; }
          seen[p.id] = n;
          var after = {name:get('Name') || p.name, maker:get('Maker') || p.maker || '', sku:sku || p.sku || '', pdate:date || p.pdate || '', price:pr == null ? p.price : pr, per:per || p.per || 'each', src:get('Source') || p.src || '', link:get('Supplier page') || p.link || '', img:p.img || ''};
          if(pic.ok && pic.url !== photoUrl(p)) after.img = pic.url;
          var ch = changesOf(p, after);
          if(!ch.length){ out.same++; out.sameList.push({n:n, p:p, picBad:pic.bad}); return; }
          out.changes.push({n:n, p:p, after:after, ch:ch, how:how, diff:diffOf(p, after), picBad:pic.bad});
          return;
        }
        var nm = get('Name'); if(!nm){ bad(n, 'A new product needs a name.'); return; }
        if(!it){ bad(n, get('Item') ? 'Item "' + get('Item') + '" is not in the library. Use an item name from the export.' : 'A new product needs its item, as in the export.'); return; }
        if(!t){ bad(n, 'Package must be Essential, Standard or Premium.'); return; }
        if(pr == null){ bad(n, 'A new product needs a price.'); return; }
        var key = it.item + '|' + t;
        if(!V3 && taken[key]){ bad(n, 'Row ' + taken[key] + ' already adds ' + (t === 'E' ? 'an ' : 'a ') + TN[t] + ' product to ' + it.item + '; only that row is used.'); return; }
        taken[key] = taken[key] || n;
        out.added.push({n:n, picBad:pic.bad, after:{_new:true, item:it.item, fam:it.fam, tier:t, name:nm, maker:get('Maker'), sku:sku, pdate:date || today(), price:pr, per:per || 'each', src:get('Source') || 'Sam\'s price book', link:get('Supplier page'), img:pic.ok ? pic.url : '', v3:V3 && it.slots[t] && it.slots[t].length ? 1 : undefined}});
      });
      return out;
    }
    function importDialog(){
      var res = null, fname = '';
      var d = C.dialog('Import products', '<form class="ax-scroll pf pio" id="pio-f" novalidate>' +
        '<section class="pf-sec"><h3 class="pf-h"><span>1</span>Choose a file</h3>' +
          '<p class="pio-help">Any CSV with the columns Item, Package, Name and Price works; <button type="button" class="linkbtn" id="pio-exp">the export</button> has them all. Each row is matched to a product by its ID, else its SKU, else its item and package. A match takes only what changed; a row that matches nothing is added. An empty cell keeps what is there now. A Photo URL column with a link to a picture (.jpg, .png or .webp) adds or replaces the photo; we keep our own copy.</p>' +
          '<label class="pio-drop" id="pio-drop"><input type="file" accept=".csv,text/csv" id="pio-file" class="sr"><span class="pio-ic">' + I('upload') + '</span><span class="pio-dt"><b id="pio-fn">Choose a CSV file</b><small id="pio-fs">or drop it here</small></span></label></section>' +
        '<section class="pf-sec" id="pio-res" hidden aria-live="polite"></section>' +
        '</form><div class="ax-foot pf-foot"><p class="pf-fn">' + I('info', 'i-sm') + '<span>Saves drafts. Only Sam publishes them.</span></p><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" form="pio-f" class="btn btn-primary" id="pio-go" disabled>Save drafts</button></div></div>');
      d.classList.add('dlg-drawer'); RI.fillIcons(d);
      var drop = d.querySelector('#pio-drop'), go = d.querySelector('#pio-go');
      /* Step 2 (user, Dec 11): the counts are tabs, and a tab shows only its rows. A file with rows left out says so right
         under the tabs. Changes are one line per field, was in grey and now in bold */
      var tab = '';
      function rowTag(n){ return '<span class="pio-row">Row ' + n + '</span>'; }
      function thumb(src){ return src ? '<span class="pio-ph"><img src="' + esc(RI.img(src)) + '" alt="" loading="lazy" onerror="this.parentNode.classList.add(\'fail\')"><em>Can\'t load this picture</em></span>' : '<span class="pio-ph none">No photo</span>'; }
      function picNote(b){ return b ? '<p class="pio-pbad">' + I('warn') + '<span>' + esc(b) + '</span></p>' : ''; }
      function panel(t){
        if(t === 'ch') return '<ul class="pio-cards">' + res.changes.map(function(c){
          return '<li class="pio-card"><div class="pio-ch"><span class="pio-nm"><b>' + esc(c.p.name) + '</b><small>' + esc(c.p.item) + ' · ' + TN[c.p.tier] + '</small></span>' + rowTag(c.n) + '</div>' +
            '<dl class="pio-diff">' + c.diff.map(function(x){
              if(x[0] === 'Photo') return '<div><dt>Photo</dt><dd class="pio-pics">' + thumb(c.p.img) + '<span class="arw" aria-label="becomes">→</span>' + thumb(c.after.img) + '<small class="pio-pnote">Copied to our storage when saved</small><small class="pio-pfail">This link did not open a picture. Check it in the file.</small></dd></div>';
              return '<div><dt>' + x[0] + '</dt><dd><span class="was">' + (x[1] ? esc(x[1]) : '<i>empty</i>') + '</span><span class="arw" aria-label="becomes">→</span><span class="now">' + (x[2] ? esc(x[2]) : '<i>empty</i>') + '</span></dd></div>'; }).join('') + '</dl>' + picNote(c.picBad) +
            '<p class="pio-how">Matched by ' + c.how + (C.draftFor('products', c.p.id) ? ' · <b>replaces the draft waiting</b>' : '') + '</p></li>'; }).join('') + '</ul>';
        if(t === 'new') return '<ul class="pio-cards">' + res.added.map(function(a){ var x = a.after;
          return '<li class="pio-card"><div class="pio-ch"><span class="pio-nm"><b>' + esc(x.name) + '</b><small>' + esc(x.item) + ' · ' + TN[x.tier] + '</small></span>' + rowTag(a.n) + '</div>' +
            '<div class="pio-new">' + (x.img ? thumb(x.img) : '') + '<span class="now">' + priceOf(x) + '</span>' + (x.img ? '<small class="pio-pnote">Photo copied to our storage when saved</small><small class="pio-pfail">This link did not open a picture. Check it in the file.</small>' : '<span class="pio-chip">No photo yet</span>') + '</div>' + picNote(a.picBad) + '</li>'; }).join('') + '</ul>';
        if(t === 'same') return '<ul class="pio-rows">' + res.sameList.map(function(s){ return '<li><span class="pio-nm"><b>' + esc(s.p.name) + '</b><small>' + esc(s.p.item) + ' · ' + TN[s.p.tier] + (s.picBad ? ' · <span class="pio-warnt">photo link not used</span>' : '') + '</small></span>' + rowTag(s.n) + '</li>'; }).join('') + '</ul>';
        return '<ul class="pio-cards bad">' + res.bad.map(function(b){ return '<li class="pio-card"><div class="pio-ch"><span class="pio-nm"><b>' + (b[2] ? esc(b[2]) : 'Row ' + b[0]) + '</b></span>' + rowTag(b[0]) + '</div><p class="pio-why">' + esc(b[1]) + '</p></li>'; }).join('') + '</ul>';
      }
      function show(){
        var el = d.querySelector('#pio-res'), n = res.changes.length + res.added.length;
        var T = [['ch', 'Changes', res.changes.length], ['new', 'New', res.added.length], ['same', 'Unchanged', res.sameList.length], ['bad', 'Skipped', res.bad.length]];
        if(!tab || !T.filter(function(x){ return x[0] === tab && x[2]; }).length) tab = (T.filter(function(x){ return x[0] !== 'same' && x[2]; })[0] || T.filter(function(x){ return x[2]; })[0] || ['ch'])[0];
        el.hidden = false;
        el.innerHTML = '<h3 class="pf-h"><span>2</span>Check what changes</h3>' +
          (res.total ? '<div class="pio-tabs" role="tablist" aria-label="Rows in the file">' + T.map(function(x){ return '<button type="button" role="tab" id="pio-t-' + x[0] + '" class="pio-tab' + (x[0] === 'bad' ? ' warn' : '') + '" data-tab="' + x[0] + '" aria-selected="' + (tab === x[0]) + '" aria-controls="pio-panel" tabindex="' + (tab === x[0] ? 0 : -1) + '"' + (x[2] ? '' : ' disabled') + '><span>' + x[1] + '</span><b>' + x[2] + '</b></button>'; }).join('') + '</div>' : '') +
          (res.bad.length && tab !== 'bad' ? '<p class="pio-warn">' + I('warn') + '<span><b>' + res.bad.length + (res.bad.length === 1 ? ' row' : ' rows') + '</b> in the file ' + (res.bad.length === 1 ? 'was' : 'were') + ' skipped. Your products are not changed.</span><button type="button" class="linkbtn" data-tab="bad">See why</button></p>' : '') +
          (res.total ? '<div class="pio-panel" id="pio-panel" role="tabpanel" aria-labelledby="pio-t-' + tab + '">' + panel(tab) + '</div>' : '<p class="pio-help">' + esc((res.bad[0] || [])[1] || 'The file has no rows.') + '</p>') +
          (res.total && !n && !res.bad.length ? '<p class="pio-help">Nothing in this file differs from the library.</p>' : '');
        RI.fillIcons(el);
        go.disabled = !n; go.textContent = n ? 'Save ' + n + (n === 1 ? ' draft' : ' drafts') : 'Save drafts';
      }
      d.addEventListener('click', function(e){ var b = e.target.closest('[data-tab]'); if(!b || !res) return; tab = b.getAttribute('data-tab'); show(); var t = d.querySelector('#pio-t-' + tab); if(t) t.focus(); });
      d.addEventListener('keydown', function(e){
        var t = e.target.closest && e.target.closest('.pio-tab'); if(!t || ['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) < 0) return;
        var all = Array.prototype.filter.call(d.querySelectorAll('.pio-tab'), function(b){ return !b.disabled; }), i = all.indexOf(t);
        var j = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length;
        e.preventDefault(); all[j].click();
      });
      function read(file){
        if(!file) return;
        if(!/\.csv$/i.test(file.name)){ d.querySelector('#pio-fn').textContent = 'Choose a .csv file'; d.querySelector('#pio-fs').textContent = file.name + ' is not a CSV file'; drop.classList.add('bad'); return; }
        drop.classList.remove('bad'); fname = file.name;
        d.querySelector('#pio-fn').textContent = file.name; d.querySelector('#pio-fs').textContent = 'Choose another file';
        var fr = new FileReader(); fr.onload = function(){ res = readImport(fr.result); tab = ''; d.querySelector('.pio').classList.add('pio-loaded'); d.querySelector('#pio-fs').textContent = res.total + (res.total === 1 ? ' row' : ' rows') + ' · choose another file'; show(); }; fr.readAsText(file);
      }
      d.querySelector('#pio-file').addEventListener('change', function(){ read(this.files && this.files[0]); this.value = ''; });
      ['dragenter', 'dragover'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); if(ev === 'drop') read(e.dataTransfer.files && e.dataTransfer.files[0]); }); });
      d.querySelector('#pio-exp').addEventListener('click', exportCsv);
      d.querySelector('#pio-f').addEventListener('submit', function(e){
        e.preventDefault(); if(!res) return;
        var why = 'Imported from ' + fname, n = 0;
        res.changes.forEach(function(c){ C.addDraft({area:'products', ref:c.p.id, title:'Product: ' + c.p.name, summary:c.ch.join('; '), after:c.after, why:why}); n++; });
        res.added.forEach(function(a, i){ var x = a.after; C.addDraft({area:'products', ref:'new-' + x.item + '-' + x.tier + (V3 ? '-' + Date.now() + '-' + i : ''), title:'New product: ' + x.name, summary:x.item + ', ' + TN[x.tier] + ': ' + priceOf(x), after:x, why:why}); n++; });
        d.close(); RI.toast('Saved ' + n + (n === 1 ? ' draft' : ' drafts') + '. They wait in the publish queue.', 'check'); draw();
      });
    }

    view.querySelector('#pl-q').addEventListener('input', function(){ st.q = this.value; draw(); });
    view.querySelector('#pl-f').addEventListener('change', function(){ st.fam = this.value; draw(); });
    var tg = view.querySelector('#pl-t');
    tg.addEventListener('click', function(e){ var b = e.target.closest('[data-tier]'); if(b){ st.tier = b.getAttribute('data-tier'); draw(); } });
    tg.addEventListener('keydown', function(e){ var bs = [].slice.call(tg.querySelectorAll('[data-tier]')), i = bs.indexOf(e.target), k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if(i < 0 || !k) return; e.preventDefault(); st.tier = bs[(i + k + bs.length) % bs.length].getAttribute('data-tier'); draw(); var on = tg.querySelector('[aria-checked="true"]'); if(on) on.focus(); });
    var vg = view.querySelector('#pl-view');
    function setView(v){ st.view = v; C.set('pl.view', v); draw(); }
    vg.addEventListener('click', function(e){ var b = e.target.closest('[data-view]'); if(b) setView(b.getAttribute('data-view')); });
    vg.addEventListener('keydown', function(e){ if(e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); setView(st.view === 'cards' ? 'items' : 'cards'); var on = vg.querySelector('[aria-checked="true"]'); if(on) on.focus(); });
    view.addEventListener('click', function(e){
      var s = e.target.closest('[data-show]'); if(s){ st.show = st.show === s.getAttribute('data-show') ? 'all' : s.getAttribute('data-show'); draw(); return; }
      var ed = e.target.closest('[data-edit]'); if(ed){ form(list.filter(function(x){ return x.id === ed.getAttribute('data-edit'); })[0]); return; }
      var ph = e.target.closest('[data-photo]'); if(ph){ form(list.filter(function(x){ return x.id === ph.getAttribute('data-photo'); })[0]); return; }
      var ip = e.target.closest('[data-itemp]'); if(ip){ itemPanel(ip.getAttribute('data-itemp'), ip.getAttribute('data-t')); return; }
      var p = e.target.closest('[data-prod]'); if(p){ panel(p.getAttribute('data-prod')); return; }
      var ad = e.target.closest('[data-add]'); if(ad){ form(null, {item:ad.closest('[data-item]').getAttribute('data-item'), tier:ad.getAttribute('data-add')}); return; }
      if(e.target.closest('#pl-exp')){ exportCsv(); return; }
      if(e.target.closest('#pl-imp')){ importDialog(); return; }
      if(e.target.closest('#pl-new')) form(null);
    });
    draw();
    if(q.p) panel(q.p);
  }, {nav:'products', perm:'rulebook.view'});
  /* This screen replaces the older products table: its route goes first */
  C.routes.unshift(C.routes.pop());
})();
