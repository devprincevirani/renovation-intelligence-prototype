/* Renovation Intelligence prototype: sample content.
   Everything here is SAMPLE data for the design review. Real rules, rates, products and
   area text come from Sam (docs/SCOPE.md section 2). Low and High only: no middle values. */
(function(){
  var RI = window.RI = window.RI || {};

  /* Offers and limits (19 Nov brief, change 4 section 11, and change 8): every one is a setting, in this one place.
     Sam decides the numbers and the dates. Nothing goes live as an offer until he says so. No countdowns, ever. */
  /* Only the business model v1.0 prices (Nov 2026). No founding price, second-house price, invite credits or
     free-estimate limit: the doc has none of them (user, Nov 27). */
  RI.OFFERS = {
    price:50, priceIsSample:false,                        /* the detailed report, one payment per property (business model v1.0, Nov 2026) */
    pro:{price:99, credits:10, extra:10},                 /* Pro: $99 a month, 10 properties a month, extra properties $10 each */
    priceReadyEmail:true,
    reminderEmail:{on:true, days:3},                      /* one reminder if the presentation is still locked, then silence */
    sample:true                                           /* the public sample presentation */
  };

  /* The short titles are Sam's, from INT67 decision D02 (Sam, Dec 14 video: "use the names that we provided in the documents") */
  RI.PACKAGES = [
    {key:'E', name:'Essential', goal:'Make it functional'},
    {key:'S', name:'Standard',  goal:'Modernize affordably'},
    {key:'P', name:'Premium',   goal:'Upgrade extensively'}
  ];

  RI.EVIDENCE = {
    recorded:{label:'Recorded', fill:4, meaning:'From a public record, such as year built'},
    observed:{label:'Observed', fill:3, meaning:'Seen in one of your photos'},
    reported:{label:'Reported', fill:2, meaning:'Typed in by you'},
    inferred:{label:'Inferred', fill:1, meaning:'Worked out from a pattern or a typical size'},
    unknown: {label:'Unknown',  fill:0, meaning:'Not seen and not stated. Never zero'}
  };

  /* The sample house. Each item: per package [action, low, high, product]. low === null means keep, no cost. */
  RI.SAMPLE = {
    id:'lab-001', title:'One-story house, built 1986', street:'18450 Maple Ridge Dr', area:'Clinton Township, MI',   /* named by its address: the intake never asks a house style (Sam, Dec 14 video) */
    img:'brick-ranch.jpg', imgAlt:'Single-story brick ranch house with an attached garage and a lawn in front',
    facts:[['Year built','1986'],['Above grade','1,686 sq ft'],['Finished basement','about 300 sq ft'],['Bedrooms','3'],['Baths','1 full, 1 half'],['Photos','40, in 9 rooms']],
    rooms:[
      {key:'kitchen', name:'Kitchen', sub:'11 photos', items:[
        {id:'k1', name:'Base and wall cabinets', qty:'22 linear ft', ev:'observed', trade:'Cabinets', pk:{
          E:['Clean, adjust doors, replace two failed hinges',420,780],
          S:['Refinish fronts and boxes, new pulls at 18 positions',3900,6200,'Satin brass pull, 5 in'],
          P:['Replace with shaker cabinets',14800,24500,'Painted shaker, soft close']}},
        {id:'k2', name:'Countertop, plastic laminate', qty:'38 sq ft', ev:'observed', trade:'Countertops', pk:{
          E:['Keep, it is sound',null,null],
          S:['Replace with a stone-look laminate',1300,2100,'Stone-look laminate, square edge'],
          P:['Replace with quartz',3600,5800,'Quartz, eased edge']}},
        {id:'k3', name:'Sink and faucet', qty:'1 each', ev:'observed', trade:'Plumbing', pk:{
          E:['Replace the old faucet',280,460,'Single-handle faucet'],
          S:['New sink and pull-down faucet',650,1100,'Stainless sink, pull-down faucet'],
          P:['New undermount sink and faucet',1100,1800,'Undermount sink, matte faucet']}},
        {id:'k4', name:'Backsplash', qty:'30 sq ft', ev:'observed', trade:'Tile', pk:{
          E:['Keep',null,null],
          S:['New ceramic tile backsplash',900,1500,'3 by 6 in ceramic'],
          P:['New glazed tile backsplash',1400,2300,'Handmade-look glazed tile']}},
        {id:'k5', name:'Kitchen floor', qty:'Size not known', ev:'unknown', trade:'Flooring', state:'measure',
          fix:'The kitchen length and width, in feet', pk:{E:['Replace the sheet vinyl',1100,1800,'Sheet vinyl'],S:['Install LVP',1300,2100,'Oak-look LVP, 7 in plank'],P:['Install porcelain tile',2400,3900,'12 by 24 in porcelain']}},
        {id:'k6', name:'Ceiling light', qty:'1 fixture', ev:'observed', trade:'Electrical', pk:{
          E:['Keep',null,null],
          S:['Replace with two flush-mount fixtures',520,900,'LED flush mount'],
          P:['Add six recessed lights on a dimmer',1500,2600,'4 in LED recessed, dimmer']}}
      ]},
      {key:'living', name:'Living room', sub:'5 photos', items:[
        {id:'l1', name:'Carpet', qty:'440 sq ft', ev:'observed', trade:'Flooring', pk:{
          E:['Deep clean the floor',240,410],
          S:['Remove carpet, install LVP',2890,4610,'Oak-look LVP, 7 in plank'],
          P:['Remove carpet, install engineered hardwood',5090,7700,'White oak engineered, 7 in']}},
        {id:'l2', name:'Baseboard', qty:'190 linear ft', ev:'inferred', trade:'Carpentry', pk:{
          E:['Keep',null,null],
          S:['Replace and paint',950,1620,'Primed pine, 3.25 in'],
          P:['Replace with taller profile and paint',1230,2060,'Primed pine, 5.25 in']}}
      ]},
      /* The hallway is its own room (Sam, Dec 2026: rooms are kitchen, bathroom, bedroom, dining, hallway...).
         Split from the old "Living room and halls" by area, so the house total is the same */
      {key:'hallway', name:'Hallway', sub:'2 photos', items:[
        {id:'hw1', name:'Carpet', qty:'200 sq ft', ev:'observed', trade:'Flooring', pk:{
          E:['Deep clean the floor',110,190],
          S:['Remove carpet, install LVP',1310,2090,'Oak-look LVP, 7 in plank'],
          P:['Remove carpet, install engineered hardwood',2310,3500,'White oak engineered, 7 in']}},
        {id:'hw2', name:'Baseboard', qty:'120 linear ft', ev:'inferred', trade:'Carpentry', pk:{
          E:['Keep',null,null],
          S:['Replace and paint',600,1030,'Primed pine, 3.25 in'],
          P:['Replace with taller profile and paint',770,1290,'Primed pine, 5.25 in']}}
      ]},
      {key:'bedrooms', name:'Bedrooms', sub:'3 rooms, 9 photos', items:[
        {id:'b1', name:'Carpet', qty:'412 sq ft from your sizes', ev:'reported', trade:'Flooring', pk:{
          E:['Keep, it is sound',null,null],
          S:['Remove carpet, install LVP',3100,4600,'Oak-look LVP, 7 in plank'],
          P:['Remove carpet, install engineered hardwood',4800,7200,'White oak engineered, 7 in']}},
        {id:'b2', name:'Closet doors', qty:'3 each', ev:'observed', trade:'Doors', pk:{
          E:['Adjust track, replace one guide',90,180],
          S:['Replace with new bifold doors',780,1350,'Shaker bifold'],
          P:['Replace with solid-core doors',1350,2250,'Solid-core shaker']}}
      ]},
      {key:'hallbath', name:'Hall bath', sub:'5 photos', items:[
        {id:'h1', name:'Tub and surround', qty:'1 each', ev:'unknown', trade:'Bath', state:'unverified',
          fix:'A photo of the tub and its walls', pk:{E:['Reglaze the tub and surround',900,1600],S:['Replace tub and tile surround',5200,8400,'Steel tub, 3 by 6 in tile'],P:['Soaking tub and full-height tile',6800,9000,'Soaking tub, large-format tile']}},
        {id:'h2', name:'Vanity and top', qty:'30 in', ev:'observed', trade:'Bath', pk:{
          E:['Tighten, reseal the top',150,300],
          S:['Replace vanity, top and faucet',1100,1900,'30 in vanity with top'],
          P:['Replace with a furniture-style vanity',2200,3600,'30 in furniture vanity, quartz top']}},
        {id:'h3', name:'Toilet', qty:'1 each', ev:'observed', trade:'Plumbing', pk:{
          E:['Replace the flapper and wax ring',120,220],
          S:['Replace with a water-saving toilet',450,750,'1.28 gpf elongated'],
          P:['Replace with a comfort-height toilet',650,1000,'Comfort height, soft close']}}
      ]},
      {key:'halfbath', name:'Half bath', sub:'2 photos', items:[
        {id:'f1', name:'Vanity and faucet', qty:'24 in', ev:'observed', trade:'Bath', pk:{
          E:['Replace the faucet',180,320,'Single-handle faucet'],
          S:['Replace vanity and faucet',900,1500,'24 in vanity with top'],
          P:['Replace with a wall-hung vanity',1700,2800,'24 in wall-hung vanity']}}
      ]},
      {key:'basement', name:'Basement', sub:'about 300 sq ft finished, 4 photos', items:[
        {id:'s1', name:'Carpet', qty:'300 sq ft', ev:'observed', trade:'Flooring', pk:{
          E:['Keep',null,null],
          S:['Remove carpet, install LVP',1950,3150,'Waterproof LVP'],
          P:['Remove carpet, install LVP with underlay',2700,4200,'Waterproof LVP, acoustic underlay']}},
        {id:'s2', name:'Wall paneling', qty:'1 room', ev:'unknown', trade:'Drywall', state:'unverified',
          fix:'A brighter photo of the basement walls', pk:{E:['Paint the paneling',600,1000],S:['Replace with painted drywall',2400,3900,'1/2 in drywall, eggshell paint'],P:['Drywall with insulation, painted',3300,5200,'Insulated drywall, eggshell paint']}}
      ]},
      {key:'whole', name:'Whole house', sub:'Paint, doors and lighting', items:[
        {id:'w1', name:'Interior paint, walls', qty:'4,900 sq ft wall area', ev:'inferred', trade:'Painting', pk:{
          E:['Paint the rooms that need it',1800,3000],
          S:['Paint all walls, two coats',10300,19100,'Low-VOC eggshell'],
          P:['Paint all walls and ceilings',13500,24000,'Low-VOC eggshell, flat ceilings']}},
        {id:'w2', name:'Interior doors', qty:'11 each', ev:'observed', trade:'Doors', pk:{
          E:['Adjust, new hardware where it fails',350,650],
          S:['Replace slabs with hardware',3400,6200,'Hollow-core shaker slab'],
          P:['Replace with solid-core doors',5500,9000,'Solid-core shaker slab']}},
        {id:'w3', name:'Light fixtures', qty:'14 each', ev:'observed', trade:'Electrical', pk:{
          E:['Replace two broken fixtures',180,340],
          S:['Replace dated fixtures',2100,3800,'LED flush mount and pendants'],
          P:['Replace all fixtures, add dimmers',4200,7000,'Designer LED fixtures, dimmers']}}
      ]},
      {key:'exterior', name:'Exterior', sub:'8 photos', items:[
        {id:'x1', name:'Front door', qty:'1 each', ev:'observed', trade:'Doors', pk:{
          E:['Repaint and new weatherstrip',250,450],
          S:['Replace with an insulated steel door',1600,2800,'Steel six-panel, prehung'],
          P:['Replace with a fiberglass door and sidelight',3000,4800,'Fiberglass, one sidelight']}},
        {id:'x2', name:'Trim paint', qty:'180 linear ft', ev:'observed', trade:'Painting', pk:{
          E:['Scrape and paint where peeling',600,1100],
          S:['Paint all exterior trim',1400,2400],
          P:['Paint trim, garage door and shutters',2000,3400]}}
      ]}
    ],
    mechanicals:[
      {name:'Roof', src:'You told us: replaced 2009', ev:'reported', life:'20 to 25 years for asphalt shingles', range:[9000,16000], text:'Look for curled or missing shingles and stains on the ceiling below. Asphalt roofs in Michigan often last 20 to 25 years. Have a roofer look before you buy.'},
      {name:'Heating and cooling', src:'You told us: furnace 2004', ev:'reported', life:'15 to 20 years for a gas furnace', range:[4500,9500], text:'A furnace of this age is worth a service visit. Ask for the last service record and look at the filter and the flue.'},
      {name:'Water heater', src:'Not in your photos or your answers', ev:'unknown', life:'8 to 12 years for a tank', range:[1300,2800], text:'Read the label on the tank for the year. Look for rust at the base and around the fittings.'},
      {name:'Electrical panel', src:'Seen in one photo', ev:'observed', life:'Varies; only an electrician can judge it', range:[1800,4200], text:'We do not judge panels. An electrician can confirm its capacity and condition, especially before adding lighting or appliances.'}
    ]
  };


  /* Potential extra costs: conditional work and hidden-condition risks, kept apart from the total.
     Never assumed and never charged (guide p31, p59). Sample text; Sam supplies the real list. */
  RI.EXTRAS = [
    {t:'Subfloor repair', when:'If soft or damaged boards are found when the old floor comes up', room:'Living room'},
    {t:'Wall repair behind the backsplash', when:'If the wall is damaged when the old tile is removed', room:'Kitchen'},
    {t:'Damage behind the tub surround', when:'If the wall behind the tub is wet or rotted once it is opened', room:'Hall bath'},
    {t:'Circuit work for new lighting', when:'If an electrician finds the existing boxes or wiring cannot take the new fixtures', room:'Whole house'},
    {t:'Hidden condition in walls, floors and ceilings', when:'Anything that cannot be seen in a photo stays unknown until someone opens it', room:'Whole house'}
  ];
  /* Work this estimate does not include, stated plainly */
  RI.NOT_INCLUDED = ['Replacing the roof, furnace, air conditioning, water heater or electrical panel (guidance only)','Appliances, furniture and window coverings','Permits, inspections and city fees','Structural, foundation and drainage work','Testing or removal of hazardous materials','Landscaping, driveways and outdoor structures','Items you turned off'];
  /* What every estimate assumes (business model v1.0, line 30: the free tier explains "major assumptions, exclusions,
     and areas requiring verification"). Shown free on the house page. Sample text; Sam supplies the real list. */
  RI.ASSUMPTIONS = ['Prices for your area, from your ZIP code','Sizes from your photos and the room sizes you entered','Work by a licensed contractor, with materials at the grade each goal names','What the photos cannot show is in sound condition'];
  /* Free corrections (business model v1.0, line 77, "subject to published usage limits"): the limit Sam set, Nov 30.
     One correction per property: add photos or fix a size and the house runs again at no charge */
  RI.OFFERS.corrections = 1;
  /* Where to start (business model v1.0, line 42: "renovation priorities and improvement recommendations").
     Visual since Nov 30 (user: "too much text"): three steps (Now, Next, Later) of picture cards. Each item sits in
     one step; its work, price and product photo follow the goal the viewer picks (user, Nov 30: "1", the cards change
     with Essential, Standard and Premium). A row: the item, a short name, a two-word condition, a fallback photo
     (the goal's product photo wins when there is one) and the reason the card opens to. Sample order and reasons for
     Sam to confirm; in the product the rules set them (what is failing first, then value for the money). */
  RI.PRIORITIES = [   /* Only what the photos show (user, Dec 16: show only what the AI can give; Sam, Dec 14: a photo cannot show a leak or a worn
                        seal). rule = why a job is in the step; tag = what was seen. Sample order and wording for Sam to confirm */
    {k:'fix', when:'Now', t:'Fix first', icon:'warn', unit:['repair', 'repairs'], rule:'These are broken. Fix them before they get worse.', rows:[
      {id:'x2', ic:'trim', name:'Outside trim', tag:'Paint is coming off', img:'brick-ranch.jpg', why:'Rain can get into the wood. Paint it soon.'},
      {id:'w3-living', ic:'light', name:'Living room lights', tag:'A light cover is broken', img:'finishes/lt-flush.jpg', why:'Broken glass can fall. Change it soon.'}]},
    {k:'value', when:'Next', t:'High-impact improvements', icon:'trend', unit:['improvement', 'improvements'], rule:'These make your home look much better.', rows:[
      {id:'k1', ic:'cabinet', name:'Kitchen cabinets', tag:'Strong, but the doors look old', img:'cabinet-run.jpg', why:'This makes the kitchen look much better.'},
      {id:'l1', ic:'floor', name:'Living room floor', tag:'The carpet is worn', img:'finishes/pr-carpet.jpg', why:'You use this room every day.'},
      {id:'w1-living', ic:'paint', name:'Living room paint', tag:'The walls have marks', img:'finishes/pr-paint.jpg', why:'New paint makes a big room look fresh.'}]},
    {k:'wait', when:'Later', t:'Can wait', icon:'clock', unit:['item', 'items'], rule:'These still work. You can do them later.', rows:[
      {id:'h3', ic:'toilet', name:'Toilet', tag:'Older, but not damaged', img:'products/p1123.jpg', why:'It still works. You can change it later, with the rest of the bathroom.'},
      {id:'k3', ic:'faucet', name:'Kitchen faucet', tag:'Older, but not damaged', img:'finishes/fx-single-new.jpg', why:'It still works. You can change it later, with the new counter.'}]}
  ];
  /* Before and after (business model v1.0, line 44: "where supported"): a pair for the rooms we have one for.
     Prototype: the site's licensed before and after photos (see CREDITS.md). In the product these are Sam's own
     jobs (DESIGN.md 12), never generated pictures */
  RI.BEFORE_AFTER = {kitchen:{b:'ba/kitchen-before.jpg', a:'ba/kitchen-after.jpg', what:'kitchen'}, hallbath:{b:'ba/bath-before.jpg', a:'ba/bath-after.jpg', what:'bathroom'}};
  /* The after pictures for a room's cover photo, one per package, for the before and after slider in the presentation
     (presentation.js afterFor). The prototype's stand-in for the picture an image AI draws from the homeowner's photo
     with that package's products (made by the team from the before photo, Dec 2, 2026). A package with no picture
     shows the photo as it is. */
  RI.AFTER_PHOTOS = {
    'ba/demo/kitchen-before.jpg':{what:'kitchen', E:'ba/demo/kitchen-essential.jpg', S:'ba/demo/kitchen-standard.jpg', P:'ba/demo/kitchen-premium.jpg'},
    'ba/demo/living-before.jpg':{what:'living room', E:'ba/demo/living-essential.jpg', S:'ba/demo/living-standard.jpg', P:'ba/demo/living-premium.jpg'},
    'ba/demo/hallway-before.jpg':{what:'hallway', E:'ba/demo/hallway-essential.jpg', S:'ba/demo/hallway-standard.jpg', P:'ba/demo/hallway-premium.jpg'},
    'ba/demo/bedrooms-before.jpg':{what:'bedroom', E:'ba/demo/bedrooms-essential.jpg', S:'ba/demo/bedrooms-standard.jpg', P:'ba/demo/bedrooms-premium.jpg'},
    'ba/demo/hallbath-before.jpg':{what:'bathroom', E:'ba/demo/hallbath-essential.jpg', S:'ba/demo/hallbath-standard.jpg', P:'ba/demo/hallbath-premium.jpg'},
    'ba/demo/halfbath-before.jpg':{what:'bathroom', E:'ba/demo/halfbath-essential.jpg', S:'ba/demo/halfbath-standard.jpg', P:'ba/demo/halfbath-premium.jpg'},
    'ba/demo/basement-before.jpg':{what:'basement', E:'ba/demo/basement-premium.jpg', S:'ba/demo/basement-premium.jpg', P:'ba/demo/basement-premium.jpg'}   /* one picture for all three (user, Dec 2) */,
    'ba/demo/exterior-before.jpg':{what:'house', E:'ba/demo/exterior-essential.jpg', S:'ba/demo/exterior-standard.jpg', P:'ba/demo/exterior-premium.jpg'}
  };
  /* Photos for product cards, by sample item and package (finish photos from Wikimedia, see credits) */
  RI.PRODUCT_IMG = {
    k1:{S:'finishes/cab-painted.jpg', P:'finishes/cab-shaker.jpg'},
    k2:{S:'finishes/ct-stonelook.jpg', P:'finishes/ct-quartz.jpg'},
    k3:{E:'finishes/fx-single-new.jpg', S:'finishes/fx-pulldown.jpg', P:'finishes/fx-black.jpg'},
    k4:{S:'finishes/bs-white.jpg', P:'finishes/bs-glazed.jpg'},
    k5:{S:'finishes/pr-lvp.jpg', P:'finishes/pr-porcelain.jpg'},
    k6:{S:'finishes/lt-flush.jpg', P:'finishes/lt-recessed.jpg'},
    l1:{S:'finishes/pr-lvp.jpg', P:'wood-floor.jpg'},
    l2:{S:'finishes/pr-base-std.jpg', P:'finishes/pr-base-tall.jpg'},
    hw1:{S:'finishes/pr-lvp.jpg', P:'wood-floor.jpg'},
    hw2:{S:'finishes/pr-base-std.jpg', P:'finishes/pr-base-tall.jpg'},
    b1:{S:'finishes/pr-lvp.jpg', P:'wood-floor.jpg'},
    h2:{S:'finishes/pr-vanity.jpg', P:'finishes/pr-vanity-double.jpg'},
    f1:{E:'finishes/fx-single-new.jpg', S:'finishes/pr-vanity.jpg', P:'finishes/fx-black.jpg'},
    s1:{S:'finishes/pr-lvp-2.jpg', P:'finishes/pr-lvp.jpg'},
    w3:{S:'finishes/lt-flush.jpg', P:'finishes/lt-recessed.jpg'},
    x1:{S:'finishes/pr-door-steel.jpg', P:'finishes/pr-door-glass.jpg'}
  };

  /* ---------- The product at each end of a line's range (user, Nov 2026) ----------
     A line's Low and High come from the kind of product as much as from the work. Low shows the lower-priced product,
     High the higher-priced one, each at one exact price per unit from the product library, times its quantity.
     [low name, low price, high name, high price, per, quantity when the line's own quantity is in another unit].
     Sample products and prices until Sam's product list arrives. */
  RI.PRODUCT_ENDS = {
    k1:{S:['Satin nickel pull, 4 in', 4.5, 'Satin brass pull, 5 in', 9, 'each', 18], P:['Painted shaker, stock', 240, 'Painted shaker, soft close', 310, 'linear ft']},
    k2:{S:['Laminate, standard edge', 18, 'Stone-look laminate, square edge', 28, 'sq ft'], P:['Quartz, builder grade', 52, 'Quartz, eased edge', 68, 'sq ft']},
    k3:{E:['Single-handle faucet, basic', 95, 'Single-handle faucet', 145, 'each', 1], S:['Stainless sink, drop-in, pull-down faucet', 310, 'Stainless sink, pull-down faucet', 420, 'each', 1], P:['Undermount sink, chrome faucet', 560, 'Undermount sink, matte faucet', 780, 'each', 1]},
    k4:{S:['3 by 6 in ceramic, white', 2.8, '3 by 6 in ceramic', 4.5, 'sq ft'], P:['Glazed tile, machine-made', 9, 'Handmade-look glazed tile', 14, 'sq ft']},
    k5:{E:['Sheet vinyl, basic', 1.4, 'Sheet vinyl', 2.2, 'sq ft', 150], S:['Oak-look LVP, 6 in plank', 2.6, 'Oak-look LVP, 7 in plank', 3.8, 'sq ft', 150], P:['12 by 24 in porcelain, matte', 4.8, '12 by 24 in porcelain', 6.5, 'sq ft', 150]},
    k6:{S:['LED flush mount, basic', 38, 'LED flush mount', 65, 'each', 2], P:['4 in LED recessed', 32, '4 in LED recessed, dimmer', 48, 'each', 6]},
    l1:{S:['Oak-look LVP, 6 in plank', 2.6, 'Oak-look LVP, 7 in plank', 3.8, 'sq ft'], P:['Engineered oak, 5 in', 5.4, 'White oak engineered, 7 in', 7.8, 'sq ft']},
    hw1:{S:['Oak-look LVP, 6 in plank', 2.6, 'Oak-look LVP, 7 in plank', 3.8, 'sq ft'], P:['Engineered oak, 5 in', 5.4, 'White oak engineered, 7 in', 7.8, 'sq ft']},
    l2:{S:['Primed MDF, 3.25 in', 0.9, 'Primed pine, 3.25 in', 1.4, 'linear ft'], P:['Primed MDF, 5.25 in', 1.7, 'Primed pine, 5.25 in', 2.6, 'linear ft']},
    hw2:{S:['Primed MDF, 3.25 in', 0.9, 'Primed pine, 3.25 in', 1.4, 'linear ft'], P:['Primed MDF, 5.25 in', 1.7, 'Primed pine, 5.25 in', 2.6, 'linear ft']},
    b1:{S:['Oak-look LVP, 6 in plank', 2.6, 'Oak-look LVP, 7 in plank', 3.8, 'sq ft', 412], P:['Engineered oak, 5 in', 5.4, 'White oak engineered, 7 in', 7.8, 'sq ft', 412]},
    b2:{S:['Hollow bifold, flat panel', 95, 'Shaker bifold', 160, 'each'], P:['Solid-core flat panel', 210, 'Solid-core shaker', 290, 'each']},
    h1:{S:['Steel tub, 4 by 12 in tile', 360, 'Steel tub, 3 by 6 in tile', 480, 'each'], P:['Soaking tub, ceramic tile', 1100, 'Soaking tub, large-format tile', 1450, 'each']},
    h2:{S:['30 in vanity, cultured marble top', 390, '30 in vanity with top', 520, 'each', 1], P:['30 in furniture vanity, laminate top', 820, '30 in furniture vanity, quartz top', 1150, 'each', 1]},
    h3:{S:['1.28 gpf round', 190, '1.28 gpf elongated', 260, 'each'], P:['Comfort height', 300, 'Comfort height, soft close', 380, 'each']},
    f1:{E:['Single-handle faucet, basic', 95, 'Single-handle faucet', 145, 'each', 1], S:['24 in vanity, cultured marble top', 290, '24 in vanity with top', 380, 'each', 1], P:['24 in wall-hung vanity, laminate', 560, '24 in wall-hung vanity', 760, 'each', 1]},
    s1:{S:['Waterproof LVP, 6 in', 2.4, 'Waterproof LVP', 3.2, 'sq ft'], P:['Waterproof LVP, foam underlay', 3.6, 'Waterproof LVP, acoustic underlay', 4.6, 'sq ft']},
    s2:{S:['1/2 in drywall, flat paint', 13, '1/2 in drywall, eggshell paint', 16, 'sheet', 24], P:['Insulated drywall, flat paint', 20, 'Insulated drywall, eggshell paint', 24, 'sheet', 24]},
    w1:{S:['Eggshell paint, contractor grade', 32, 'Low-VOC eggshell', 48, 'gallon', 28], P:['Low-VOC eggshell, standard ceilings', 40, 'Low-VOC eggshell, flat ceilings', 52, 'gallon', 40]},
    w2:{S:['Hollow-core flat slab', 70, 'Hollow-core shaker slab', 95, 'each'], P:['Solid-core flat slab', 170, 'Solid-core shaker slab', 210, 'each']},
    w3:{S:['LED flush mount, basic', 38, 'LED flush mount and pendants', 140, 'each'], P:['LED fixtures, standard', 160, 'Designer LED fixtures, dimmers', 260, 'each']},
    x1:{S:['Steel six-panel, slab', 300, 'Steel six-panel, prehung', 420, 'each'], P:['Fiberglass, no sidelight', 900, 'Fiberglass, one sidelight', 1280, 'each']}
  };
  /* The product at one end ('lo' or 'hi') of a line under a package: name, photo, unit price, quantity and their total.
     The low end shows the next tier down's photo when there is one, so Low and High look different. */
  RI.productEnd = function(it, pk, end){
    var e = RI.PRODUCT_ENDS[it.id] && RI.PRODUCT_ENDS[it.id][pk]; if(!e) return null;
    var lo = end !== 'hi', per = e[4], qty = e[5] || 1, m = /([\d,]+(?:\.\d+)?)\s*(sq ft|linear ft|each)/.exec(it.qty || '');
    if(m && m[2] === per) qty = +m[1].replace(/,/g, '');
    var imgs = RI.PRODUCT_IMG[it.id] || {}, down = {P:'S', S:'E'}[pk];
    var img = lo && down && imgs[down] ? imgs[down] : imgs[pk];
    return {name:lo ? e[0] : e[2], price:lo ? e[1] : e[3], per:per, qty:qty, total:Math.round((lo ? e[1] : e[3]) * qty), img:img ? RI.img(img) : null};
  };
  /* The homeowner's own product picks (Dec 10, 2026): kept on the house per package and carried by its estimate
     (est.picks[pk][item] = {pk, end}: which package's product, its low or high end one). A pick keeps the line's labor
     and swaps the product's cost (the board: "swapping a product subtracts the default's cost") */
  RI.PRODUCT_MORE = [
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
  /* The Product library (Pricing > Products) for each sample line (user, Dec 12): its item there, the stored library
     when the console has one, else its sample list. A library product's end is 'lib:<id>' */
  RI.ITEM_LIBRARY = {k1:'Base and wall cabinets', k2:'Countertop, plastic laminate', k3:'Sink and faucet', k4:'Backsplash', k5:'Kitchen floor', k6:'Ceiling light',
    l1:'Kitchen floor', hw1:'Kitchen floor', b1:'Kitchen floor', s1:'Kitchen floor', l2:'Baseboard', hw2:'Baseboard', b2:'Closet doors', h1:'Tub and surround', h2:'Vanity and faucet',
    h3:'Toilet', f1:'Vanity and faucet', s2:'Wall paneling', w1:'Wall paint', w2:'Interior doors', w3:'Light fixtures', x1:'Front door'};
  RI.libraryProducts = function(){
    var l = RI.store && RI.store.get('con.products', null);
    if(l && l.length) return l.filter(function(p){ return p.price != null; });
    return RI.PRODUCT_MORE.map(function(e){ return {id:e[0], item:e[1], tier:e[2], name:e[3], price:e[4], per:e[5], img:e[6]}; });
  };
  function libEnd(it, id){
    var p = RI.libraryProducts().filter(function(x){ return x.id === id; })[0]; if(!p) return null;
    var e = RI.PRODUCT_ENDS[it.id] || {}, any = e.S || e.P || e.E, qty = (any && any[5]) || 1, m = /([\d,]+(?:\.\d+)?)\s*(sq ft|linear ft|each)/.exec(it.qty || '');
    if(m && m[2] === p.per) qty = +m[1].replace(/,/g, '');
    return {name:p.name, price:+p.price, per:p.per, qty:qty, total:Math.round(p.price * qty), img:p.img ? RI.img(p.img) : null, lib:true};
  }
  var baseProductEnd = RI.productEnd;
  RI.productEnd = function(it, pk, end){ return String(end || '').indexOf('lib:') === 0 ? libEnd(it, String(end).slice(4)) : baseProductEnd(it, pk, end); };
  var productEndRaw = RI.productEnd; RI.productEndRaw = productEndRaw;
  RI.pickOf = function(it, pk){ var src = RI.src(), m = src && src.picks && src.picks[pk]; return (m && m[it.id]) || null; };
  RI.productEnd = function(it, pk, end){ var k = RI.pickOf(it, pk); return k ? productEndRaw(it, k.pk, k.end) : productEndRaw(it, pk, 'lo'); };   /* the same product at both ends (Sam, Dec 14) */
  /* The line's Low and High with the pick, if any */
  RI.lineVals = function(it, pk){
    var a = it.pk[pk]; if(!a) return [null, null]; var k = RI.pickOf(it, pk); if(!k || a[1] == null) return [a[1], a[2]];
    var np = productEndRaw(it, k.pk, k.end), f = function(v){ var p = productEndRaw(it, pk, 'lo'); return Math.round(v - (p ? Math.min(p.total, v) : 0) + (np ? np.total : 0)); };
    return [f(a[1]), f(a[2])];
  };
  /* Every product the line could use under package pk: this package's two (low and high end), then the other packages'
     ones sold the same way (each, per sq ft…). A package whose product is sold another way does a different job here
     (Standard refinishes the cabinets, Premium replaces them), so it is named apart (blocked), never offered */
  RI.swapOptions = function(it, pk){
    var ends = RI.PRODUCT_ENDS[it.id] || {}, mine = ends[pk], out = {same:[], other:[], blocked:[]}, seen = {};
    if(!mine) return out;
    ['E', 'S', 'P'].forEach(function(k){ var e = ends[k]; if(!e) return;
      if(e[4] !== mine[4]){ out.blocked.push(k); return; }
      ['lo', 'hi'].forEach(function(en){ var p = productEndRaw(it, k, en); if(!p || seen[p.name]) return; seen[p.name] = 1;
        p.pk = k; p.end = en; p.key = k + '|' + en; (k === pk ? out.same : out.other).push(p); }); });
    /* then the Product library's products for this line, sold the same way, each package's cheapest first; a package
       that does a different job here stays out (blocked) */
    var lib = RI.ITEM_LIBRARY[it.id];
    if(lib) RI.libraryProducts().filter(function(x){ return x.item === lib && x.per === mine[4] && out.blocked.indexOf(x.tier) < 0; }).sort(function(a, b){ return a.price - b.price; })
      .forEach(function(x){ if(seen[x.name]) return; var p = libEnd(it, x.id); if(!p) return; seen[x.name] = 1;
        p.pk = x.tier; p.end = 'lib:' + x.id; p.key = x.tier + '|lib:' + x.id; (x.tier === pk ? out.same : out.other).push(p); });
    /* a sample product with no photo of its own takes the library's photo of the same product */
    if(lib){ var pics = {}; RI.libraryProducts().forEach(function(x){ if(x.item === lib && x.img) pics[x.name] = x.img; });
      out.same.concat(out.other).forEach(function(p){ if(!p.img && pics[p.name]) p.img = RI.img(pics[p.name]); }); }
    out.other.sort(function(a, b){ return a.price - b.price; });
    return out;
  };

  /* What this buys names the part a line is about, and shows what is there today when a new product replaces it */
  RI.ITEM_PART = {k1:'Cabinets', k2:'Countertop', k3:'Sink and faucet', k4:'Backsplash', k5:'Floor', k6:'Ceiling light', l1:'Floor', l2:'Baseboard', hw1:'Floor', hw2:'Baseboard',
    b1:'Floor', b2:'Closet doors', h1:'Tub and surround', h2:'Vanity', h3:'Toilet', f1:'Vanity and faucet', s1:'Floor', s2:'Walls',
    w1:'Wall paint', w2:'Interior doors', w3:'Light fixtures', x1:'Front door', x2:'Trim paint'};
  RI.ITEM_FROM = {k2:'Plastic laminate', k5:'Sheet vinyl', l1:'Carpet', hw1:'Carpet', b1:'Carpet', s1:'Carpet', s2:'Wood paneling'};
  /* ---------- Every room priced complete (user, Nov 2026) ----------
     Wall paint, interior doors and light fixtures were three whole-house lines in a "Whole house" room, so no room
     showed its full price. Each is now split into the rooms it belongs to: the room's own wall area, doors and fixtures,
     with a matching share of the price. The shares add up exactly to the house line (the last room takes the rounding),
     so the house total does not change. Sample shares, inferred like the 4,900 sq ft; the engine works them out per room
     from photos and sizes. The kitchen keeps its own ceiling light (k6) and has no interior door. */
  (function(){
    var S = RI.SAMPLE, whole = S.rooms.filter(function(r){ return r.key === 'whole'; })[0]; if(!whole) return;
    var SHARE = {
      w1:{unit:'sq ft wall area', of:4900, rooms:[['kitchen',420], ['living',1050], ['hallway',450], ['bedrooms',1850], ['hallbath',330], ['halfbath',160], ['basement',640]],
          act:{E:'Paint the walls that need it', S:'Paint the walls, two coats', P:'Paint walls and ceiling'}},
      w2:{unit:'each', of:11, rooms:[['living',1], ['hallway',2], ['bedrooms',3], ['hallbath',1], ['halfbath',1], ['basement',3]]},
      w3:{unit:'each', of:14, rooms:[['living',3], ['hallway',2], ['bedrooms',3], ['hallbath',2], ['halfbath',1], ['basement',3]]}
    };
    RI.PRODUCT_IMG.w1 = {E:'finishes/pr-paint.jpg', S:'finishes/pr-paint.jpg', P:'finishes/pr-paint.jpg'};
    whole.items.forEach(function(it){
      var sh = SHARE[it.id], sum = {};
      sh.rooms.forEach(function(x, i){
        var room = S.rooms.filter(function(r){ return r.key === x[0]; })[0], f = x[1] / sh.of, last = i === sh.rooms.length - 1; if(!room) return;
        var c = JSON.parse(JSON.stringify(it)); c.id = it.id + '-' + x[0]; c.name = RI.ITEM_PART[it.id]; c.qty = x[1].toLocaleString('en-US') + ' ' + sh.unit;
        ['E','S','P'].forEach(function(p){
          var a = c.pk[p], o = it.pk[p]; if(!a || o[1] == null) return; sum[p] = sum[p] || [0, 0];
          a[1] = last ? o[1] - sum[p][0] : Math.round(o[1] * f / 10) * 10; a[2] = last ? o[2] - sum[p][1] : Math.round(o[2] * f / 10) * 10;
          sum[p][0] += a[1]; sum[p][1] += a[2]; if(sh.act && sh.act[p]) a[0] = sh.act[p];
        });
        room.items.push(c);
        RI.ITEM_PART[c.id] = RI.ITEM_PART[it.id];
        if(RI.PRODUCT_IMG[it.id]) RI.PRODUCT_IMG[c.id] = RI.PRODUCT_IMG[it.id];
        if(RI.PRODUCT_ENDS[it.id]){ var pe = JSON.parse(JSON.stringify(RI.PRODUCT_ENDS[it.id])); Object.keys(pe).forEach(function(p){ if(pe[p][5]) pe[p][5] = Math.max(1, Math.round(pe[p][5] * f)); }); RI.PRODUCT_ENDS[c.id] = pe; }
      });
    });
    S.rooms = S.rooms.filter(function(r){ return r !== whole; });
  })();
  /* ---------- Painting is one job for the whole house (Sam's INT60, record PNT-001; RI-VAL-001-PNT-E05; user, Dec 16) ----------
     One price from the floor: the house above ground plus the finished basement, at Sam's Michigan rate of $4 to $6 per sq ft
     of floor (preliminary, Standard only; Essential and Premium keep the sample amounts). The room lines stay, as shares of
     that one price: the basement by its own floor, the other rooms by wall area, so every page adds up the same */
  (function(){
    var S = RI.SAMPLE, fact = function(re){ var f = (S.facts || []).filter(function(x){ return re.test(x[0]); })[0]; return f ? +String(f[1]).replace(/[^\d]/g, '') || 0 : 0; };
    var J = RI.PAINT_JOB = {rate:[4, 6], above:fact(/above grade/i) || 1686, basement:fact(/finished basement/i)};
    var all = []; S.rooms.forEach(function(r){ r.items.forEach(function(it){ if(/^w1-/.test(it.id)) all.push({r:r, it:it}); }); });
    var bs = function(x){ return x.r.key === 'basement'; }, wall = function(x){ return parseFloat(String(x.it.qty).replace(/,/g, '')) || 0; };
    var up = all.filter(function(x){ return !bs(x); }).reduce(function(n, x){ return n + wall(x); }, 0), run = 0, was = [0, 0];
    all.forEach(function(x){ var a = x.it.pk.S; if(!a || a[1] == null) return; run += bs(x) ? J.basement : J.above * wall(x) / up;
      var to = J.rate.map(function(m){ return Math.round(m * run); }); a[0] = 'Paint the walls and ceilings'; a[1] = to[0] - was[0]; a[2] = to[1] - was[1]; was = to; });
  })();
  /* ---------- The trades in the trade view (user, Nov 2026) ----------
     APP_FLOW 6.6 "the same work grouped by trade"; GLOSSARY: a trade is one kind of work (painting, flooring, plumbing,
     electrical…), never a place. Places are the rooms (the room view), so Kitchen, Basement and Exterior are not trades.
     Each item has one trade, so the trades add up to the same total as the rooms (PROJECT 3b: one cost owner). Plain
     words for homeowners: vanities sit with cabinets, the tub with its surround under plumbing. An exact id wins over a
     prefix; a prefix covers the room shares (w1 covers w1-kitchen, w1-basement…). The contractor trade on each item
     (it.trade) stays for the builder task lists. */
  RI.TRADES = [
    ['Painting and drywall', ['w1','x2','s2']],
    ['Flooring', ['k5','l1','hw1','b1','s1']],
    ['Cabinets and countertops', ['k1','k2','h2','f1']],
    ['Doors and trim', ['w2','b2','l2','hw2','x1']],
    ['Plumbing', ['k3','h3','h1']],
    ['Tile', ['k4']],
    ['Lighting and electrical', ['k6','w3']]
  ];
  RI.tradeOf = function(it){
    var T = RI.TRADES, i;
    for(i = 0; i < T.length; i++) if(T[i][1].indexOf(it.id) >= 0) return T[i][0];
    for(i = 0; i < T.length; i++) if(T[i][1].some(function(x){ return it.id.indexOf(x + '-') === 0; })) return T[i][0];
    return it.trade || 'Other';
  };
  RI.unitPrice = function(n){ return '$' + (n < 100 && n % 1 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US')); };
  /* Room types to offer at intake (Sam's Volume 2, guide p24) */
  RI.ROOM_TYPES = {
    inside:[['kitchen','Kitchen'],['primary-bath','Primary bathroom'],['secondary-bath','Secondary bathroom'],['half-bath','Half bathroom'],['living','Living room'],['family','Family room'],['dining','Dining room'],['bedroom','Bedroom'],['office','Office'],['hallway','Hallway'],['laundry','Laundry'],['mudroom','Mudroom'],['basement','Basement'],['attic','Attic'],['mechanical','Mechanical room'],['entry','Entry'],['sunroom','Sunroom or bonus room'],['other','Other']],
    outside:[['ext-front','Front exterior'],['ext-rear','Rear exterior'],['ext-side','Side exterior'],['roof','Roof'],['garage','Garage'],['driveway','Driveway'],['deck','Deck'],['patio','Patio'],['porch','Porch'],['yard','Yard'],['pool','Pool'],['accessory','Accessory structure']]
  };

  /* ---------- Regions (Sam's meeting, Nov 2026) ----------
     The US in seven big regions, each a set of states. A house is priced with the rates of the region its state is in.
     Only a live region prices houses; the others wait until their rates are checked and Sam turns them on.
     The Midwest matches the map Sam shared (the 12 Midwestern states) and is live: his own rates are its rates.
     The console keeps the working copy (regions added, states moved, regions turned on) under con.regions. */
  RI.STATES = {AL:'Alabama', AK:'Alaska', AZ:'Arizona', AR:'Arkansas', CA:'California', CO:'Colorado', CT:'Connecticut', DE:'Delaware', DC:'District of Columbia',
    FL:'Florida', GA:'Georgia', HI:'Hawaii', ID:'Idaho', IL:'Illinois', IN:'Indiana', IA:'Iowa', KS:'Kansas', KY:'Kentucky', LA:'Louisiana', ME:'Maine',
    MD:'Maryland', MA:'Massachusetts', MI:'Michigan', MN:'Minnesota', MS:'Mississippi', MO:'Missouri', MT:'Montana', NE:'Nebraska', NV:'Nevada',
    NH:'New Hampshire', NJ:'New Jersey', NM:'New Mexico', NY:'New York', NC:'North Carolina', ND:'North Dakota', OH:'Ohio', OK:'Oklahoma', OR:'Oregon',
    PA:'Pennsylvania', RI:'Rhode Island', SC:'South Carolina', SD:'South Dakota', TN:'Tennessee', TX:'Texas', UT:'Utah', VT:'Vermont', VA:'Virginia',
    WA:'Washington', WV:'West Virginia', WI:'Wisconsin', WY:'Wyoming'};
  RI.REGIONS_BASE = [
    {key:'northeast', name:'Northeast', states:['ME','NH','VT','MA','RI','CT','NY','NJ','PA','DE','MD','DC']},
    {key:'southeast', name:'Southeast', states:['WV','VA','KY','TN','NC','SC','GA','FL','AL','MS']},
    {key:'midwest', name:'Midwest', states:['OH','IN','MI','IL','WI','MN','IA','MO','ND','SD','NE','KS'], live:true},
    {key:'southcentral', name:'South Central', states:['TX','OK','AR','LA']},
    {key:'southwest', name:'Southwest', states:['AZ','NM']},
    {key:'mountainwest', name:'Mountain West', states:['CO','UT','ID','MT','WY','NV']},
    {key:'pacific', name:'Pacific', states:['CA','OR','WA','AK','HI']}
  ];
  /* Nov 30 (user): South Central, Mountain West and Pacific added. Their states came out of the Southwest, the West
     (now empty, so gone) and the Southeast (Arkansas, Louisiana). A copy saved in the console before this gets them
     through a one-time repair (console/pricing.js); a state in a live region is never moved by it. */
  RI.REGIONS_ADDED = ['southcentral', 'mountainwest', 'pacific'];
  RI.regions = function(){ var r = RI.store && RI.store.get('con.regions', null); return r && r.length ? r : JSON.parse(JSON.stringify(RI.REGIONS_BASE)); };
  RI.stateOfHouse = function(h){ var a = (h && h.addr) || {}, z = a.zip || ((h && h.facts) || {}).zip || ''; return (a.state || '').toUpperCase() || (/^4[89]\d{3}$/.test(z) ? 'MI' : ''); };
  RI.regionOf = function(st){ st = String(st || '').toUpperCase(); return RI.regions().filter(function(g){ return g.states.indexOf(st) > -1; })[0] || null; };

  /* Lines that cannot be priced: shown apart, never as zero */
  RI.isHeld = function(it){ return it.state === 'unverified' || it.state === 'measure'; };
  /* Home page (client, Dec 14): the sample house shows fully priced, no Partial and nothing left out of the total.
     Every item is priced from its own Low and High. The sample presentation and the app keep the unpriced items. */
  if(document.documentElement.getAttribute('data-page') === 'home') RI.SAMPLE.rooms.forEach(function(r){
    r.items.forEach(function(it){ if(RI.isHeld(it)){ delete it.state; delete it.fix; it.ev = 'observed'; } });
  });
  /* The estimate being shown: the sample house, unless the app sets RI.CURRENT to a user's house */
  RI.src = function(){ return RI.CURRENT || RI.SAMPLE; };
  /* Turning off an item also turns off the items that depend on it */
  RI.DEPS = {k2:[['k4','The backsplash is set with the new countertop.']], l1:[['l2','New baseboard goes in with the new floor.']], hw1:[['hw2','New baseboard goes in with the new floor.']]};

  /* Totals for one package, honoring switched-off items. Returns {low, high, partial, held} */
  RI.totals = function(pkg, off, roomKey){
    var low = 0, high = 0, held = 0;
    RI.src().rooms.forEach(function(r){
      if(roomKey && r.key !== roomKey) return;
      r.items.forEach(function(it){
        if(RI.isHeld(it)){ held++; return; }
        if(off && off[it.id]) return;
        var p = it.pk[pkg]; if(!p || p[1] == null) return;
        var lv = RI.lineVals(it, pkg); low += lv[0]; high += lv[1];
      });
    });
    return {low:low, high:high, partial:held > 0, held:held};
  };

  /* [work, detail, unit, Low per unit, High per unit, default size, min, max, step] */
  RI.SCOPE_DOCS = [
    {k:'kitchen', t:'Kitchen scope of work', trade:'Cabinets, countertops, plumbing', pages:6, d:'Cabinet refinish and replacement, countertop removal and install, sink and faucet reconnection, backsplash, protection and cleanup.',
     sec:[['Protect and prepare','Cover floors and adjacent rooms. Shut off water at the sink. Remove doors, drawers and hardware, labeled by position.'],['Cabinets','Refinish: clean, degrease, scuff sand, prime with a bonding primer, two finish coats. Replace: remove the run, check the wall for level, install base then wall cabinets.'],['Countertop and backsplash','Template after cabinets are set. Install the top, then the sink and faucet. Tile the backsplash after the top is sealed.'],['Close out','Reinstall hardware, adjust doors, test the plumbing for leaks, clean every surface.']]},
    {k:'bath', t:'Bathroom scope of work', trade:'Bath, plumbing, tile', pages:5, d:'Vanity and toilet replacement, tub reglaze or replacement, tile surround, ventilation check.',
     sec:[['Protect and prepare','Shut off water. Protect the hallway floor. Remove fixtures in order: toilet, vanity, accessories.'],['Tub and surround','Reglaze: clean, etch, mask, spray, cure 24 hours. Replace: remove the surround to the studs, set the tub level, install backer board, tile.'],['Fixtures','Set the vanity and top, connect supply lines, set the toilet on a new wax ring, test for leaks.'],['Close out','Caulk, seal grout, clean, check the fan runs.']]},
    {k:'floor', t:'Flooring scope of work', trade:'Flooring', pages:4, d:'Carpet removal, subfloor prep, LVP and engineered hardwood install, transitions and baseboard.',
     sec:[['Remove','Remove carpet, pad and tack strip. Pull staples. Haul away.'],['Prepare','Check the subfloor for flat within 3/16 in over 10 ft. Fill or grind as needed.'],['Install','Acclimate the plank 48 hours. Leave the expansion gap. Stagger end joints.'],['Close out','Install transitions, then baseboard or shoe molding. Vacuum and wipe.']]},
    {k:'paint', t:'Painting scope of work', trade:'Painting', pages:3, d:'Interior walls and ceilings, trim and doors, exterior trim. Prep, prime and two coats.',
     sec:[['Prepare','Move furniture to the middle and cover. Patch holes, sand, caulk trim gaps.'],['Prime','Spot prime patches and stains. Full prime on color changes from dark to light.'],['Paint','Two coats on walls. Ceilings flat white. Trim and doors semi-gloss.'],['Close out','Touch up, remove tape, return furniture, clean.']]},
    {k:'doors', t:'Doors and trim scope of work', trade:'Doors, carpentry', pages:3, d:'Interior door slab replacement, hardware, baseboard and casing.',
     sec:[['Doors','Measure each opening. Hang new slabs on existing jambs where sound. Mortise hinges, drill for hardware.'],['Trim','Remove old baseboard carefully. Cope inside corners. Nail to studs, fill and caulk.'],['Close out','Adjust each door to swing and latch. Paint or touch up.']]},
    {k:'elec', t:'Lighting scope of work', trade:'Electrical', pages:3, d:'Fixture replacement, recessed lights on a dimmer. Mechanicals and the panel are excluded.',
     sec:[['Before work','Confirm the circuit and box rating. The panel is out of scope: refer any concern to a licensed electrician.'],['Fixtures','Replace fixtures on existing boxes. Add recessed lights with IC-rated housings where the plan calls for them.'],['Close out','Test every switch and dimmer. Patch and paint around new openings.']]}
  ];

  RI.RATES = [
    ['LVP flooring','Remove carpet, install plank','sq ft',6.5,10.5,600,100,2000,10],
    ['Interior painting','Walls, two coats, normal prep','sq ft',2.1,3.9,3000,200,6000,50],
    ['Hardwood refinish','Sand and finish','sq ft',4.5,7.0,500,100,2000,10],
    ['Baseboard','Primed pine, installed and painted','linear ft',5.0,8.5,300,20,800,10],
    ['Cabinet refinish','Fronts and boxes','linear ft',160,290,22,6,50,1],
    ['Interior door','Slab replaced, hardware included','each',310,560,8,1,20,1],
    ['Bath vanity','30 in, with top and faucet','each',1100,1900,1,1,4,1],
    ['Light fixture','Replace, standard height','each',150,270,10,1,30,1]
  ];

  /* Town pages (Sam, Dec 14: no prices there, "talk about our expertise or our coverage"; user, Dec 15: plain words that
     anyone can follow). intro = what homes here are like; hero = the photo that opens the town's page, when it is not the
     card photo; illus = the photo is not from the town, so it says Illustration. The layout is in cost.js */
  RI.TOWN_TIPS = {   /* Good to check in homes like these: a town's tips name three of them; a town added in the console gets the general three */
    cabinets:['Kitchen cabinets','If they are solid and dry inside, painting them may be enough. You may not need new ones.'],
    floors:['Floors','Look under the carpet. There may be real wood that can be sanded and kept.'],
    doors:['Inside doors','Knock on one. If it sounds empty, it is hollow, and many owners change those for solid ones.'],
    basement:['Basement','Look for stains or a damp smell. Fix any water problem before you finish the room.'],
    walls:['Walls','Small cracks are common in older homes, and can usually be repaired before painting.'],
    onebath:['Bathroom','Many of these homes have only one full bathroom, so plan the work around using it.'],
    baths:['Bathrooms','You do not have to do them all at once. Start with the one you use most.'],
    carpet:['Worn carpet','Many owners change it for a floor that looks like wood and is easier to clean.'],
    lights:['Lights and faucets','Changing old ones is a small job that makes a room look newer.']
  };
  RI.AREAS = {
    'clinton-township': {name:'Clinton Township', county:'Macomb County', img:'split-level.jpg', w:1280, h:960,
      alt:'A split-level house with brick on the lower level and a two-car garage', cap:'Illustration. A home like many in Clinton Township, not one from the town.', illus:true,
      blurb:'Split-levels, ranches and colonials from the 1970s on.',
      intro:['Most homes here were built from the 1970s on. You will mostly see one-story brick homes and two-story homes on quiet, curving streets. The older homes are near the Clinton River and Mount Clemens.'],
      tips:['cabinets','carpet','baths'],
      types:['brick-ranch','colonial','tri-level']},
    'dearborn': {name:'Dearborn', county:'Wayne County', img:'dearborn-house.jpg', w:1280, h:853,
      alt:'Two-story brick house with a wide front porch on a tree-lined street in Dearborn', cap:'A brick home with a front porch in Dearborn.',
      blurb:'Brick bungalows and colonials from the 1920s to the 1950s.',
      intro:['Many homes here were built between the 1920s and the 1950s. Most are brick, on narrow lots, and often have a front porch and a separate garage.'],
      tips:['walls','floors','onebath'],
      types:['bungalow','colonial','brick-ranch']},
    'livonia': {name:'Livonia', county:'Wayne County', img:'livonia-corner.jpg', w:1280, h:606,
      alt:'Two-story brick house with dormers on a corner lot in the Rosedale Gardens neighborhood of Livonia', cap:'Rosedale Gardens, an older neighborhood in Livonia.', hero:['livonia-pines.jpg','A brick house behind tall pine trees in the Rosedale Gardens neighborhood of Livonia'],
      blurb:'Postwar ranches, and 1920s brick houses in Rosedale Gardens.',
      intro:['Most homes here were built in the 1950s and 1960s. Many are one-story homes on quiet streets, and there are two-story homes too. One older neighborhood, Rosedale Gardens, has brick homes from the 1920s to the 1940s.'],
      tips:['cabinets','floors','doors'],
      types:['brick-ranch','colonial','tri-level']},
    'sterling-heights': {name:'Sterling Heights', county:'Macomb County', img:'colonial.jpg', w:1280, h:853,
      alt:'Two-story colonial house with wood siding, a green front door and a driveway', cap:'Illustration. A home like many in Sterling Heights, not one from the town.', illus:true,
      blurb:'Ranches, colonials and tri-levels from the 1960s to the 1990s.',
      intro:['Most homes here were built from the 1960s to the 1990s. You will see one-story brick homes, two-story homes, and homes on three short levels, on streets with big trees.'],
      tips:['cabinets','carpet','basement'],
      types:['brick-ranch','colonial','tri-level']},
    'warren': {name:'Warren', county:'Macomb County', img:'brick-ranch.jpg', w:1280, h:851,
      alt:'Single-story brick ranch house with an attached garage and a lawn in front', cap:'Illustration. A home like many in Warren, not one from the town.', illus:true,
      blurb:'Postwar brick ranches and bungalows on modest lots.',
      intro:['Most homes here were built from the late 1940s to the 1960s. Many are one-story brick homes on smaller lots. You will find newer homes and two-story homes further north.'],
      tips:['floors','walls','basement'],
      types:['brick-ranch','bungalow','colonial']}
  };

  /* What each house type usually gets: real product photos, what each one is, and which goals include it.
     Sample products; in the product they come from the product library. No prices: those are for one house. */
  RI.PRODUCTS = {
    'cab-painted':{name:'Cabinets refinished', img:'finishes/cab-painted.jpg', what:'The same cabinet boxes, sanded and painted, with new pulls.', goals:['S']},
    'cab-shaker':{name:'White shaker cabinets', img:'finishes/cab-shaker.jpg', what:'New cabinet boxes and shaker doors in place of the old oak.', goals:['P']},
    'quartz':{name:'Quartz countertop', img:'finishes/ct-quartz.jpg', what:'A stone-look top that does not stain or need sealing.', goals:['P']},
    'pulldown':{name:'Pull-down faucet', img:'finishes/fx-pulldown.jpg', what:'A stainless faucet with a spray head that pulls down.', goals:['S','P']},
    'lvp':{name:'Oak-look LVP flooring', img:'finishes/pr-lvp.jpg', what:'Waterproof vinyl plank in place of worn carpet.', goals:['S','P']},
    'carpet':{name:'New carpet', img:'finishes/pr-carpet.jpg', what:'Fresh carpet on the stairs and in the bedrooms.', goals:['E','S']},
    'hardwood':{name:'Hardwood refinished', img:'wood-floor.jpg', what:'The original boards sanded and sealed, not replaced.', goals:['S','P']},
    'paint':{name:'Walls repaired and painted', img:'finishes/pr-paint.jpg', what:'Cracks and old finishes repaired, then two coats of paint.', goals:['E','S','P']},
    'vanity':{name:'New bathroom vanity', img:'finishes/pr-vanity.jpg', what:'A vanity cabinet with a stone top and a new faucet.', goals:['S','P']},
    'vanity2':{name:'Bathrooms refreshed', img:'finishes/pr-vanity-double.jpg', what:'New vanities, mirrors and lights in each bathroom.', goals:['S','P']},
    'stairs':{name:'New stair treads', img:'finishes/pr-stairs.jpg', what:'Oak treads with painted risers on each short stair run.', goals:['S','P']},
    'flush':{name:'LED ceiling lights', img:'finishes/lt-flush.jpg', what:'Slim LED fixtures in place of dated ones.', goals:['S','P']},
    'recessed':{name:'Recessed lights', img:'finishes/lt-recessed.jpg', what:'Flush LED downlights on a dimmer.', goals:['P']}
  };
  RI.TYPE_PRODUCTS = {
    'brick-ranch':['cab-painted','lvp','quartz','pulldown'],
    'bungalow':['hardwood','paint','vanity','flush'],
    'colonial':['carpet','cab-shaker','vanity2','recessed'],
    'tri-level':['stairs','paint','lvp','flush']
  };

  RI.TYPES = {
    'brick-ranch': {name:'Brick ranch', plain:'One-story home', plainShort:'Everything is on one floor, usually with a basement below.', zones:[['Kitchen cabinets','list',120,92,40,16],['Carpet to LVP','sliders',22,112,150,8],['Doors and trim','house',96,96,12,24],['Old basement finish','ruler',22,120,150,14]], img:'brick-ranch.jpg', alt:'Single-story brick ranch house with an attached garage',
      short:'One story, usually on a full basement. Built from the 1950s to the 1990s.',
      needs:'Kitchen cabinets refinished or replaced, carpet to LVP, interior doors and trim, a basement finished long ago.',
      era:'1950s to 1990s', stories:'One', basement:'Usually full', size:'1,000 to 1,800 sq ft',
      intro:['The brick ranch is one of the most common houses in older suburbs. Everything is on one floor, usually over a full basement, with an attached or detached garage.',
             'Because the shell is brick, the work is almost always inside: kitchens and baths that are sound but dated, carpet over hardwood or slab, hollow-core doors, and a basement finished decades ago.'],
      work:[0,1,4,5,3,6],
      faq:[['What does a Standard update usually include in a ranch?','Most often: cabinets refinished, a new countertop, carpet replaced with LVP on the main floor, all walls painted and dated light fixtures replaced. Your own estimate lists each line for your house.'],
           ['Is there hardwood under the carpet?','Often, in ranches from the 1950s and 1960s. We only count it if a photo shows it, for example at a floor vent or a closet edge. Otherwise the flooring line is based on what we can see.'],
           ['Do you price the basement?','Yes, if it is finished and photographed. Above-grade and basement areas are always kept apart.']]},
    'bungalow': {name:'Bungalow', plain:'Small home with rooms under the roof', plainShort:'The main rooms are downstairs. The upstairs rooms are smaller, with sloped ceilings.', zones:[['Hardwood refinished','sliders',50,112,140,8],['Plaster repair, then paint','tool',56,92,128,18],['Upstairs bath','dot',98,52,44,18]], img:'livonia-street.jpg', alt:'Brick houses with steep roofs and front porches on a tree-lined street',
      short:'One and a half stories, with smaller upstairs rooms under a sloped roof. Mostly 1920s to 1950s.',
      needs:'Hardwood refinished, plaster walls repaired before paint, an older bathroom updated.',
      era:'1920s to 1950s', stories:'One and a half', basement:'Usually full, unfinished', size:'900 to 1,500 sq ft',
      intro:['Bungalows fill the older neighborhoods of many cities. The main floor holds the living rooms and often one bedroom; the upstairs rooms sit under the slope of the roof.',
             'They often have original hardwood, plaster walls and trim worth keeping. The work tends to be refinishing and repair rather than replacing, which suits the Essential and Standard goals.'],
      work:[2,1,3,5,6,7],
      faq:[['Can plaster walls just be painted?','Usually after repair. Cracks and loose areas are patched first. When a photo shows damage we cannot size, the line shows unverified instead of guessing.'],
           ['How are sloped upstairs ceilings counted?','Wall and ceiling areas come from your sizes when you give them, then from room patterns. A typical size is never shown as a measurement, and it widens the range.'],
           ['Is a bungalow more expensive to update?','Not always. Refinishing hardwood and keeping good trim often costs less than replacing. Your estimate shows each choice under each goal.']]},
    'colonial': {name:'Colonial', plain:'Two-story home', plainShort:'The kitchen and living room are downstairs, and the bedrooms are upstairs.', zones:[['Stair and bedroom carpet','sliders',56,48,128,30],['Oak kitchen','list',140,82,44,38],['Two or more baths','dot',104,56,32,22]], img:'colonial.jpg', alt:'Two-story colonial house with wood siding and a green front door',
      short:'Two stories, bedrooms upstairs, often a family room off the kitchen.',
      needs:'Carpet on stairs and bedrooms replaced, oak kitchen updated, two or more baths refreshed.',
      era:'1940s to 2000s', stories:'Two', basement:'Usually full', size:'1,600 to 2,800 sq ft',
      intro:['The colonial puts the living spaces downstairs and three or four bedrooms upstairs, usually with two or more bathrooms. Many in the suburbs date from the 1970s to the 1990s.',
             'Typical work is the carpet on the stairs and in the bedrooms, an oak kitchen that is sound but dated, and two or three bathrooms with original vanities and fixtures.'],
      work:[0,1,4,6,5,7],
      faq:[['Are stairs counted with the flooring?','Stairs and landings are counted apart, per tread, because the work is different from a flat floor.'],
           ['Will all bathrooms be priced?','Every bathroom with a photo is priced. A bathroom without photos is listed as unverified and left out of the total, and the total says how many items are not confirmed yet.'],
           ['Can I see just the kitchen?','In the full presentation you can turn items on and off, and the totals update at once.']]},
    'tri-level': {name:'Tri-level', plain:'Home on three short levels', plainShort:'A few steps lead from one level to the next.', zones:[['Stairs and landings','ruler',106,58,18,62],['Lower-level paneling','tool',20,88,88,32],['Dated lighting','dot',124,76,96,44]], img:'split-level.jpg', alt:'A split-level house with a brick lower level and a garage under the main floor',
      short:'Three short levels joined by half flights of stairs. Mostly 1960s and 1970s.',
      needs:'Stairs and landings reworked with the flooring, dated lower-level paneling removed, lighting updated.',
      era:'1960s and 1970s', stories:'Three short levels', basement:'Partial, often a lower family room', size:'1,300 to 2,200 sq ft',
      intro:['Tri-levels and split-levels were built in large numbers across Livonia, Sterling Heights and Clinton Township in the 1960s and 1970s. The living room and kitchen sit on one level, bedrooms half a flight up, and a family room half a flight down.',
             'The lower level often still has wood paneling and older carpet. Short stair runs between levels are counted apart from the floors, and lighting is often the cheapest big change.'],
      work:[0,1,3,7,5,6],
      faq:[['How is paneling handled?','If a photo shows paneling, the Standard goal usually replaces it with painted drywall. If the photo is too dark to judge, the line shows unverified.'],
           ['Are the short stair runs priced?','Yes. Each run is counted per tread and priced with the flooring choice for that goal.'],
           ['Is the lower level counted as basement?','Only the part below grade. Above-grade and below-grade areas are always kept apart.']]}
  };
  /* ---------- Store links (affiliate commerce brief v1.0, Dec 12, 2026; ?v=3 only, the signed SOW defers it: DEF-07) ----------
     Where homeowners can buy a product of their estimate. RI picks the product; a store link only says where to buy it,
     and never changes a price, a package, the scope or a published estimate. A link points at a library product (pid) or,
     for a sample-house product that is not in the library, at its name (pname). Sample data: store IDs say EXAMPLE.
     The console keeps its copy in con.storelinks (storelinks.js); the app reads it through RI.storeData(). */
  RI.STORE_SEED = function(){
    var day = 864e5, ago = function(n){ return new Date(Date.now() - n * day).toISOString().slice(0, 10); };
    return {v:1,
      stores:[
        {id:'amz', name:'Amazon', mark:'a', logo:'assets/img/stores/amazon.png', priceFrom:'api', api:{on:true, name:'Amazon Creators API', synced:new Date(Date.now() - 12 * 6e4).toISOString()}, network:'Amazon Associates', track:'ri-20', idLabel:'ASIN', priceDays:1, check:'Every day', count:true, oos:'show', orders:'totals',
         rate:'Up to 4% on home improvement (the program\'s fee table)', words:'As an Amazon Associate, RI earns from qualifying purchases.', approved:ago(22), on:true,
         note:'Prices, photos and product text follow the Associates rules. RI keeps only the link, the ASIN and the price and stock from the API.',
         hist:[[ago(3), 'Price time set to 1 day', 'Sam'], [ago(22), 'Store added, program approved', 'Sam']]},
        {id:'hd', name:'The Home Depot', mark:'HD', logo:'assets/img/stores/home-depot.png', network:'impact.com', track:'IR-EXAMPLE-1234', idLabel:'Store SKU', priceDays:7, check:'Every day', count:true, oos:'hide', orders:'each',
         rate:'Set in the impact.com contract', words:'', approved:ago(20), on:true,
         note:'Turning a store off hides all its links at once. Nothing is deleted.',
         hist:[[ago(2), 'Partner ID added', 'Sam'], [ago(20), 'Store added through impact.com', 'Sam']]}],
      links:[
        {id:'L1', pid:'p1390', store:'amz', sid:'B0EXAMPLE1', model:'SC-2410', price:449, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{mount:'Single-hole', conn:'3/8 in compression'}, shown:612, clicks:38},
        {id:'L2', pid:'p1390', store:'hd', sid:'1002-EXAMPLE', model:'SC-2418', price:429, checked:ago(0), stock:'in', elig:'yes', on:false, fit:{mount:'3-hole, 8 in widespread', conn:'3/8 in compression'}, shown:0, clicks:0},
        {id:'L3', pname:'Undermount sink, chrome faucet', item:'Sink and faucet', store:'amz', sid:'B0EXAMPLE2', model:'SC-3010', price:529, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{base:'30 in sink base', conn:'3/8 in compression'}, shown:701, clicks:44},
        {id:'L4', pname:'Undermount sink, chrome faucet', item:'Sink and faucet', store:'hd', sid:'1004-EXAMPLE', model:'SC-3010', price:549, checked:ago(9), stock:'in', elig:'yes', on:true, fit:{base:'30 in sink base', conn:'3/8 in compression'}, shown:488, clicks:21},
        {id:'L5', pid:'p1106', store:'amz', sid:'B0EXAMPLE3', model:'SC-3020', price:779, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{base:'30 in sink base', conn:'3/8 in compression'}, shown:402, clicks:19},
        {id:'L6', pname:'4 in LED recessed', item:'Ceiling light', store:'hd', sid:'1011-EXAMPLE', model:'SC-0400', price:29, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{mount:'Recessed can, 4 in'}, shown:310, clicks:12},
        {id:'L7', pname:'4 in LED recessed', item:'Ceiling light', store:'amz', sid:'B0EXAMPLE4', model:'SC-0400', price:27, checked:ago(0), stock:'out', elig:'yes', on:true, fit:{mount:'Recessed can, 4 in'}, shown:280, clicks:4},
        {id:'L8', pid:'p1311', store:'amz', sid:'B0EXAMPLE5', model:'SC-3302', price:229, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{base:'33 in sink base', conn:'3/8 in compression'}, shown:240, clicks:9},
        {id:'L9', pid:'p1311', store:'hd', sid:'1005-EXAMPLE', model:'SC-3302', price:null, checked:ago(8), stock:'unknown', elig:'yes', on:true, broken:ago(1), fit:{base:'33 in sink base', conn:'3/8 in compression'}, shown:120, clicks:6},
        {id:'L10', pid:'p1383', store:'amz', sid:'B0EXAMPLE6', model:'SC-1280-R', price:309, checked:ago(0), stock:'in', elig:'yes', on:false, fit:{rough:'12 in', bowl:'Elongated', flush:'1.28 gpf'}, shown:0, clicks:0},
        {id:'L11', pid:'p1329', store:'hd', sid:'1012-EXAMPLE', model:'SC-0950', price:89, checked:ago(2), stock:'in', elig:'yes', on:false, offBy:'Sam', fit:{mount:'Standard ceiling box'}, shown:310, clicks:12},
        {id:'L12', pid:'p1329', store:'amz', sid:'B0EXAMPLE8', model:'SC-0950', price:92, checked:ago(0), stock:'in', elig:'no', on:false, fit:{mount:'Standard ceiling box'}, shown:0, clicks:0},
        {id:'L13', pid:'p1113', store:'hd', sid:'1013-EXAMPLE', model:'SC-0410', price:46, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{mount:'Recessed can, 4 in'}, shown:260, clicks:8},
        {id:'L14', pid:'p1113', store:'amz', sid:'B0EXAMPLE11', model:'SC-0410', price:44, checked:ago(0), stock:'out', elig:'yes', on:true, fit:{mount:'Recessed can, 4 in'}, shown:190, clicks:3},
        /* More sample links (user, Dec 14), so most job lines in Rooms show Where to buy. New: no clicks yet */
        {id:'L15', pname:'Painted shaker, stock', item:'Cabinets', store:'hd', sid:'1020-EXAMPLE', price:189, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L16', pname:'Painted shaker, soft close', item:'Cabinets', store:'hd', sid:'1021-EXAMPLE', price:249, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L17', pname:'Satin nickel pull, 4 in', item:'Cabinets', store:'amz', sid:'B0EXAMPLE20', price:3.49, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L18', pname:'Satin nickel pull, 4 in', item:'Cabinets', store:'hd', sid:'1022-EXAMPLE', price:3.98, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L19', pname:'Satin brass pull, 5 in', item:'Cabinets', store:'amz', sid:'B0EXAMPLE21', price:4.99, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L20', pname:'Glazed tile, machine-made', item:'Backsplash', store:'hd', sid:'1023-EXAMPLE', price:4.98, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L21', pname:'Handmade-look glazed tile', item:'Backsplash', store:'hd', sid:'1024-EXAMPLE', price:9.98, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L22', pname:'3 by 6 in ceramic, white', item:'Backsplash', store:'hd', sid:'1025-EXAMPLE', price:2.48, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L23', pname:'3 by 6 in ceramic, white', item:'Backsplash', store:'amz', sid:'B0EXAMPLE22', price:3.19, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L24', pname:'3 by 6 in ceramic', item:'Backsplash', store:'hd', sid:'1026-EXAMPLE', price:2.98, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L25', pname:'12 by 24 in porcelain, matte', item:'Floor', store:'hd', sid:'1027-EXAMPLE', price:3.29, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L26', pname:'12 by 24 in porcelain', item:'Floor', store:'hd', sid:'1028-EXAMPLE', price:3.79, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L27', pname:'Oak-look LVP, 6 in plank', item:'Floor', store:'hd', sid:'1029-EXAMPLE', price:2.79, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L28', pname:'Oak-look LVP, 7 in plank', item:'Floor', store:'hd', sid:'1030-EXAMPLE', price:3.49, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L29', pname:'Engineered oak, 5 in', item:'Floor', store:'hd', sid:'1031-EXAMPLE', price:5.49, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L30', pname:'Waterproof LVP, foam underlay', item:'Floor', store:'hd', sid:'1032-EXAMPLE', price:3.19, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L31', pname:'Undermount sink, matte faucet', item:'Sink and faucet', store:'amz', sid:'B0EXAMPLE23', price:589, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L32', pname:'Undermount sink, matte faucet', item:'Sink and faucet', store:'hd', sid:'1033-EXAMPLE', price:569, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L33', pname:'Stainless sink, drop-in, pull-down faucet', item:'Sink and faucet', store:'hd', sid:'1034-EXAMPLE', price:239, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L34', pname:'Stainless sink, pull-down faucet', item:'Sink and faucet', store:'hd', sid:'1035-EXAMPLE', price:279, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L35', pname:'Stainless sink, pull-down faucet', item:'Sink and faucet', store:'amz', sid:'B0EXAMPLE24', price:299, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L36', pname:'4 in LED recessed, dimmer', item:'Ceiling light', store:'hd', sid:'1036-EXAMPLE', price:32, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L37', pname:'LED flush mount', item:'Ceiling light', store:'amz', sid:'B0EXAMPLE25', price:39, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L38', pname:'LED flush mount', item:'Ceiling light', store:'hd', sid:'1037-EXAMPLE', price:36, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L39', pname:'LED flush mount, basic', item:'Ceiling light', store:'hd', sid:'1038-EXAMPLE', price:19.97, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L40', pname:'Eggshell paint, contractor grade', item:'Wall paint', store:'hd', sid:'1039-EXAMPLE', price:28.98, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L41', pname:'Low-VOC eggshell', item:'Wall paint', store:'hd', sid:'1040-EXAMPLE', price:42.98, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L42', pname:'Low-VOC eggshell, standard ceilings', item:'Wall paint', store:'hd', sid:'1041-EXAMPLE', price:46.98, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L43', pname:'Low-VOC eggshell, flat ceilings', item:'Wall paint', store:'hd', sid:'1042-EXAMPLE', price:48.98, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L44', pname:'Hollow-core shaker slab', item:'Interior doors', store:'hd', sid:'1043-EXAMPLE', price:79, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L45', pname:'Solid-core flat slab', item:'Interior doors', store:'hd', sid:'1044-EXAMPLE', price:159, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L46', pname:'Solid-core shaker slab', item:'Interior doors', store:'hd', sid:'1045-EXAMPLE', price:189, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L47', pname:'LED fixtures, standard', item:'Light fixtures', store:'amz', sid:'B0EXAMPLE26', price:59, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L48', pname:'LED fixtures, standard', item:'Light fixtures', store:'hd', sid:'1046-EXAMPLE', price:54, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L49', pname:'Designer LED fixtures, dimmers', item:'Light fixtures', store:'amz', sid:'B0EXAMPLE27', price:129, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L50', pname:'1.28 gpf elongated', item:'Toilet', store:'hd', sid:'1047-EXAMPLE', price:199, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L51', pname:'Comfort height', item:'Toilet', store:'amz', sid:'B0EXAMPLE28', price:289, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L52', pname:'Comfort height', item:'Toilet', store:'hd', sid:'1048-EXAMPLE', price:279, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L53', pname:'Comfort height, soft close', item:'Toilet', store:'hd', sid:'1049-EXAMPLE', price:329, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L54', pname:'30 in vanity with top', item:'Vanity', store:'hd', sid:'1050-EXAMPLE', price:449, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L55', pname:'30 in furniture vanity, laminate top', item:'Vanity', store:'amz', sid:'B0EXAMPLE29', price:549, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L56', pname:'30 in furniture vanity, quartz top', item:'Vanity', store:'amz', sid:'B0EXAMPLE30', price:799, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L57', pname:'30 in furniture vanity, quartz top', item:'Vanity', store:'hd', sid:'1051-EXAMPLE', price:769, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L58', pname:'24 in vanity with top', item:'Vanity and faucet', store:'hd', sid:'1052-EXAMPLE', price:329, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L59', pname:'Primed MDF, 3.25 in', item:'Baseboard', store:'hd', sid:'1053-EXAMPLE', price:1.12, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L60', pname:'Primed MDF, 5.25 in', item:'Baseboard', store:'hd', sid:'1054-EXAMPLE', price:1.78, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L61', pname:'Primed pine, 5.25 in', item:'Baseboard', store:'hd', sid:'1055-EXAMPLE', price:2.48, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L62', pname:'Steel six-panel, prehung', item:'Front door', store:'hd', sid:'1056-EXAMPLE', price:289, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L63', pname:'Fiberglass, no sidelight', item:'Front door', store:'hd', sid:'1057-EXAMPLE', price:499, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L64', pname:'Fiberglass, one sidelight', item:'Front door', store:'hd', sid:'1058-EXAMPLE', price:899, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L65', pname:'Single-handle faucet, basic', item:'Sink and faucet', store:'hd', sid:'1070-EXAMPLE', price:59, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L66', pname:'Single-handle faucet, basic', item:'Sink and faucet', store:'amz', sid:'B0EXAMPLE70', price:64, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L67', pname:'Single-handle faucet', item:'Sink and faucet', store:'hd', sid:'1071-EXAMPLE', price:89, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L68', pname:'Sheet vinyl, basic', item:'Floor', store:'hd', sid:'1072-EXAMPLE', price:0.89, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L69', pname:'Sheet vinyl', item:'Floor', store:'hd', sid:'1073-EXAMPLE', price:1.29, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        /* Every product the presentation shows gets at least one link (user, Dec 14) */
        {id:'L70', pname:'Laminate, standard edge', item:'Countertop', store:'hd', sid:'1080-EXAMPLE', price:18, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L71', pname:'Stone-look laminate, square edge', item:'Countertop', store:'hd', sid:'1081-EXAMPLE', price:28, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L72', pname:'Quartz, builder grade', item:'Countertop', store:'hd', sid:'1082-EXAMPLE', price:52, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L73', pname:'Quartz, eased edge', item:'Countertop', store:'hd', sid:'1083-EXAMPLE', price:68, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L74', pid:'p1324', item:'Floor', store:'hd', sid:'1084-EXAMPLE', price:7.8, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L75', pid:'p1324', item:'Floor', store:'amz', sid:'B0EXAMPLE80', price:8.27, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L76', pname:'Primed pine, 3.25 in', item:'Baseboard', store:'hd', sid:'1085-EXAMPLE', price:1.4, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L77', pname:'Hollow-core flat slab', item:'Interior doors', store:'hd', sid:'1086-EXAMPLE', price:70, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L78', pname:'LED flush mount and pendants', item:'Light fixtures', store:'hd', sid:'1087-EXAMPLE', price:140, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L79', pname:'LED flush mount and pendants', item:'Light fixtures', store:'amz', sid:'B0EXAMPLE81', price:148.4, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L80', pname:'Hollow bifold, flat panel', item:'Closet doors', store:'hd', sid:'1088-EXAMPLE', price:95, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L81', pname:'Shaker bifold', item:'Closet doors', store:'hd', sid:'1089-EXAMPLE', price:160, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L82', pname:'Solid-core flat panel', item:'Closet doors', store:'hd', sid:'1090-EXAMPLE', price:210, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L83', pname:'Solid-core shaker', item:'Closet doors', store:'hd', sid:'1091-EXAMPLE', price:290, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L84', pname:'Steel tub, 4 by 12 in tile', item:'Tub and surround', store:'hd', sid:'1092-EXAMPLE', price:360, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L85', pname:'Steel tub, 3 by 6 in tile', item:'Tub and surround', store:'hd', sid:'1093-EXAMPLE', price:480, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L86', pname:'Soaking tub, ceramic tile', item:'Tub and surround', store:'hd', sid:'1094-EXAMPLE', price:1100, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L87', pname:'Soaking tub, large-format tile', item:'Tub and surround', store:'hd', sid:'1095-EXAMPLE', price:1450, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L88', pname:'30 in vanity, cultured marble top', item:'Vanity', store:'hd', sid:'1096-EXAMPLE', price:390, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L89', pname:'30 in vanity, cultured marble top', item:'Vanity', store:'amz', sid:'B0EXAMPLE82', price:413.4, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L90', pname:'1.28 gpf round', item:'Toilet', store:'hd', sid:'1097-EXAMPLE', price:190, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L91', pname:'1.28 gpf round', item:'Toilet', store:'amz', sid:'B0EXAMPLE83', price:201.4, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L92', pname:'24 in vanity, cultured marble top', item:'Vanity and faucet', store:'hd', sid:'1098-EXAMPLE', price:290, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L93', pname:'24 in vanity, cultured marble top', item:'Vanity and faucet', store:'amz', sid:'B0EXAMPLE84', price:307.4, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L94', pname:'24 in wall-hung vanity, laminate', item:'Vanity and faucet', store:'hd', sid:'1099-EXAMPLE', price:560, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L95', pname:'24 in wall-hung vanity, laminate', item:'Vanity and faucet', store:'amz', sid:'B0EXAMPLE85', price:593.6, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L96', pname:'24 in wall-hung vanity', item:'Vanity and faucet', store:'hd', sid:'10100-EXAMPLE', price:760, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L97', pname:'24 in wall-hung vanity', item:'Vanity and faucet', store:'amz', sid:'B0EXAMPLE86', price:805.6, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L98', pname:'Waterproof LVP, 6 in', item:'Floor', store:'hd', sid:'10101-EXAMPLE', price:2.4, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L99', pname:'Waterproof LVP, 6 in', item:'Floor', store:'amz', sid:'B0EXAMPLE87', price:2.54, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L100', pname:'Waterproof LVP', item:'Floor', store:'hd', sid:'10102-EXAMPLE', price:3.2, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L101', pname:'Waterproof LVP', item:'Floor', store:'amz', sid:'B0EXAMPLE88', price:3.39, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L102', pname:'Waterproof LVP, acoustic underlay', item:'Floor', store:'hd', sid:'10103-EXAMPLE', price:4.6, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L103', pname:'Waterproof LVP, acoustic underlay', item:'Floor', store:'amz', sid:'B0EXAMPLE89', price:4.88, checked:ago(0), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L104', pid:'p1394', item:'Walls', store:'hd', sid:'10104-EXAMPLE', price:13, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L105', pname:'1/2 in drywall, eggshell paint', item:'Walls', store:'hd', sid:'10105-EXAMPLE', price:16, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L106', pname:'Insulated drywall, flat paint', item:'Walls', store:'hd', sid:'10106-EXAMPLE', price:20, checked:ago(2), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L107', pname:'Insulated drywall, eggshell paint', item:'Walls', store:'hd', sid:'10107-EXAMPLE', price:24, checked:ago(3), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1},
        {id:'L108', pname:'Steel six-panel, slab', item:'Front door', store:'hd', sid:'10108-EXAMPLE', price:300, checked:ago(1), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0, more:1}],
      match:[
        {id:'M1', store:'hd', title:'Single-handle pull-down kitchen faucet with drop-in stainless sink', sid:'1006-EXAMPLE', model:'SC-3302', price:239, from:'store-links-dec.csv'},
        {id:'M2', store:'amz', title:'Elongated comfort-height toilet, 1.28 gpf, right-hand lever', sid:'B0EXAMPLE9', model:'SC-1281', price:315, from:'store-links-dec.csv'},
        {id:'M3', store:'amz', title:'Matte black wall-mount pot filler faucet', sid:'B0EXAMPLE10', model:'SC-7710', price:189, from:'store-links-dec.csv'}],
      /* Product specs (proposed library fields: needs Sam) and what each job needs, for the fit check */
      specs:{
        p1390:{model:'SC-2410', mount:'Single-hole', conn:'3/8 in compression', width:'24 in', finish:'Chrome'},
        'Undermount sink, chrome faucet':{model:'SC-3010', base:'30 in sink base', conn:'3/8 in compression', faucet:'Pull-down', finish:'Chrome'},
        p1106:{model:'SC-3020', base:'30 in sink base', conn:'3/8 in compression', faucet:'Pull-down', finish:'Matte black'},
        '4 in LED recessed':{model:'SC-0400', mount:'Recessed can, 4 in', dim:'Not dimmable', rating:'IC rated'},
        p1113:{model:'SC-0410', mount:'Recessed can, 4 in', dim:'Dimmable', rating:'IC rated'},
        p1311:{model:'SC-3302', base:'33 in sink base', conn:'3/8 in compression', size:'33 x 22 in'},
        p1383:{model:'SC-1280', rough:'12 in', bowl:'Elongated', flush:'1.28 gpf', height:'17 in'},
        p1329:{model:'SC-0950', mount:'Standard ceiling box', size:'13 in round', volt:'120 V'}},
      needs:{
        'Vanity and faucet':{job:'Replace vanity and faucet', code:'A-BA-VAN-EA', list:[['mount', 'Faucet mounting', ['Single-hole', '4 in centerset']], ['conn', 'Water connection', ['3/8 in compression']]]},
        'Sink and faucet':{job:'Replace kitchen sink and faucet', code:'A-KI-SNK-EA', list:[['base', 'Sink base', ['30 in sink base', '33 in sink base', '36 in sink base']], ['conn', 'Water connection', ['3/8 in compression']]]},
        'Toilet':{job:'Replace toilet', code:'A-BA-TOI-EA', list:[['rough', 'Rough-in', ['12 in']], ['bowl', 'Bowl', ['Elongated', 'Round']], ['flush', 'Flush', ['1.28 gpf', '1.1 gpf', '1.0 gpf']]]},
        'Ceiling light':{job:'Replace ceiling light', code:'A-EL-LIT-EA', list:[['mount', 'Mounting', ['Standard ceiling box', 'Recessed can, 4 in']]]}},
      disc:{text:'We may earn a commission when you buy through these links. It never changes your estimate, and you never have to buy through them.', atEnd:true, leave:true, cookie:true,
        hist:[[ago(1), 'Wording changed: added "you never have to buy through them"', 'Sam'], [ago(4), 'Disclosure first saved', 'Sam']]},
      report:{last:{amz:ago(1), hd:ago(2)}, comm:{amz:{orders:27, pending:142.3, approved:388.1, rejected:12.4, paid:296}, hd:{orders:9, pending:44, approved:96.5, rejected:0, paid:120}},
        payouts:[{date:ago(12), store:'amz', got:296, due:296}, {date:ago(14), store:'hd', got:107.6, due:120}]},
      campaigns:[['ri-pres-change', 'Change product panel'], ['ri-pres-products', 'Products tab'], ['ri-pres-rooms', 'Job line in Rooms']]};
  };
  RI.storeData = function(){ var d = RI.store && RI.store.get('con.storelinks', null); if(!(d && d.v)) return RI.STORE_SEED();
    /* sample links added Dec 14 (more:1): add the ones this browser does not have yet, once */
    if(d.more1214 !== 3){ var have = {}; d.links.forEach(function(l){ have[l.id] = 1; }); RI.STORE_SEED().links.forEach(function(l){ if(l.more && !have[l.id]) d.links.push(l); }); d.more1214 = 3; RI.store.set('con.storelinks', d); }
    /* dummy API (prototype only): a connected store's prices refresh once an hour, as a real sync would */
    var ch = false; d.stores.forEach(function(st){ if(RI.storeApiSync(d, st, false)) ch = true;
      if(RI.storeApiOnly(st) && st.note && st.note.indexOf('the price you enter') > -1){ st.note = st.note.replace('the price you enter', 'the price and stock from the API'); ch = true; } }); if(ch) RI.store.set('con.storelinks', d); return d; };
  /* Store logo (Dec 14): a file path from the site root, or an uploaded picture (data URL). A store saved before logos
     existed takes the sample logo for its ID; logo '' means removed, so the letters show */
  RI.storeLogo = function(st){ if(!st) return ''; var l = st.logo;
    if(l === undefined){ var sd = RI.STORE_SEED().stores.filter(function(x){ return x.id === st.id; })[0]; l = sd ? sd.logo : ''; }
    if(!l) return ''; return /^(data:|https?:|\/)/.test(l) ? l : (document.documentElement.getAttribute('data-root') || '') + l; };
  RI.storeMark = function(st, sm){ var src = RI.storeLogo(st);
    return '<span class="sl-mark' + (sm ? ' sm' : '') + (src ? ' has-logo' : '') + '" aria-hidden="true">' + (src ? '<img src="' + RI.esc(src) + '" alt="">' : RI.esc(st ? st.mark : '?')) + '</span>'; };
  RI.storeById = function(d, id){ return d.stores.filter(function(s){ return s.id === id; })[0] || null; };
  /* The product a link (or a line's product) stands for: library product by id, or a sample-house product by name */
  RI.storeKey = function(l){ return l.pid || l.pname; };
  RI.storeProduct = function(key){
    var lib = RI.libraryProducts(), p = lib.filter(function(x){ return x.id === key; })[0];
    return p ? {key:p.id, id:p.id, name:p.name, item:p.item, tier:p.tier, price:p.price, per:p.per, img:p.img, lib:true} : null;
  };
  RI.storeKeyForName = function(name){
    var lib = RI.libraryProducts().filter(function(x){ return x.name === name; })[0];
    return lib ? lib.id : name;
  };
  /* Fit check: every need of the job against the store page; then the model against the product */
  RI.storeFit = function(d, l, item){
    var sp = d.specs[RI.storeKey(l)] || {}, nd = d.needs[item] || null, fails = [], rows = [];
    if(nd) nd.list.forEach(function(n){ var v = (l.fit || {})[n[0]] || '', ok = !v || n[2].some(function(a){ return a.toLowerCase() === v.toLowerCase(); });
      rows.push({key:n[0], label:n[1], need:n[2].join(' or '), product:sp[n[0]] || '', store:v, ok:ok, empty:!v}); if(!ok) fails.push(n[1]); });
    var modelOk = !l.model || !sp.model || String(l.model).toUpperCase() === String(sp.model).toUpperCase();
    return {rows:rows, fails:fails, modelOk:modelOk, productModel:sp.model || '', job:nd ? nd.job : '', code:nd ? nd.code : ''};
  };
  /* A link's state, in the order a problem wins: store off, does not fit, not eligible, link broken, model to check, off,
     then live (an old price only hides the price) */
  /* Price and stock from the store's API only (Dec 14, brief §3 and §9): Amazon allows only prices and stock that come
     from its own API. It is not connected yet, so nothing is typed, no price shows and stock is not known. A store saved
     before this existed counts as API-only when it is Amazon */
  RI.storeApiOnly = function(st){ return !!st && (st.priceFrom ? st.priceFrom === 'api' : st.id === 'amz'); };
  /* DUMMY API CONNECTION (Dec 14, prototype only, so the demo can show prices that come from Amazon's API). No real call
     is made: a sync stamps the time on the store's links and gives a new link a made-up price from its ASIN */
  RI.storeApi = function(st){ if(!RI.storeApiOnly(st)) return null; if(st.api !== undefined) return st.api;
    var sd = RI.STORE_SEED().stores.filter(function(x){ return x.id === st.id; })[0]; return sd && sd.api ? sd.api : null; };
  RI.storeApiLive = function(st){ var a = RI.storeApi(st); return !!(a && a.on); };
  RI.storeApiPrice = function(sid){ var h = 0; String(sid || '').split('').forEach(function(c){ h = (h * 31 + c.charCodeAt(0)) % 100000; }); return 39 + (h % 460); };
  RI.storeApiSync = function(d, st, force){
    if(!RI.storeApiLive(st)) return 0; var api = st.api = st.api || JSON.parse(JSON.stringify(RI.storeApi(st)));
    if(!force && api.synced && Date.now() - Date.parse(api.synced) < 36e5) return 0;
    var now = new Date().toISOString(), n = 0;
    d.links.forEach(function(l){ if(l.store !== st.id || !l.sid) return; if(l.price == null) l.price = RI.storeApiPrice(l.sid); if(!l.stock || l.stock === 'unknown') l.stock = 'in'; l.checked = now; n++; });
    api.synced = now; api.count = n; return n || 1; };
  /* The approved affiliate link staff paste (brief §3, §10): it must carry the store's tracking ID and open the same product */
  RI.storeAffCheck = function(link, st, sid){
    link = String(link || '').trim(); if(!link) return {ok:false, empty:true, msg:'Paste the approved link from ' + (st ? st.network : 'the network') + '.'};
    if(!/^https?:\/\/[^\s]+$/i.test(link)) return {ok:false, msg:'Paste the whole link. It starts with https://'};
    var dec = link; try { dec = decodeURIComponent(link); } catch(e){}
    var low = dec.toLowerCase(), tr = String(st && st.track || '').toLowerCase(), word = st && st.id === 'amz' ? 'tag' : 'partner ID';
    if(st && st.id === 'amz' && !/amazon\.|amzn\.to/i.test(dec)) return {ok:false, msg:'This is not an Amazon link.'};
    if(st && st.id === 'hd' && !/homedepot\.|\.sjv\.io/i.test(dec)) return {ok:false, msg:'This is not a Home Depot or impact.com link.'};
    if(tr && (st.id === 'amz' ? low.indexOf('tag=' + tr) < 0 : low.indexOf(tr) < 0)) return {ok:false, msg:'This link does not carry RI\'s ' + word + ' ' + st.track + '. A sale through it would not count for RI. Copy the link again while signed in to RI\'s account.'};
    if(sid && !/amzn\.to/i.test(dec) && low.indexOf(String(sid).toLowerCase()) < 0) return {ok:false, msg:'This link opens a different product: it does not have ' + (st ? st.idLabel : 'the store ID') + ' ' + sid + '.'};
    return {ok:true, msg:'Carries RI\'s ' + word + ' ' + (st ? st.track : '') + (sid ? ' and opens ' + (st ? st.idLabel : 'store ID') + ' ' + sid + ', the same product as above.' : '.')};
  };
  RI.storeState = function(d, l, item){
    var st = RI.storeById(d, l.store), f = RI.storeFit(d, l, item), age = l.checked ? Math.floor((Date.now() - Date.parse(l.checked)) / 864e5) : 99;
    var api = RI.storeApiOnly(st) && !RI.storeApiLive(st), stale = st && !api && l.price != null && age >= st.priceDays;
    var s = !st || !st.on ? 'storeoff' : f.fails.length ? 'nofit' : l.elig === 'no' ? 'inelig' : l.broken ? 'broken' : (!f.modelOk && !l.confirmed) ? 'match' : !l.on ? 'off' : stale ? 'stale' : 'live';
    return {s:s, age:age, stale:!!stale, fit:f, store:st, out:!api && l.stock === 'out', api:api};
  };
  RI.storeAgeText = function(age){ return age <= 0 ? 'checked today' : age === 1 ? 'checked yesterday' : 'checked ' + age + ' days ago'; };
  /* What a homeowner may see for a product: live links of stores that are on; out of stock follows the store's rule;
     a price older than the store's limit is not shown */
  RI.storeOffers = function(name, item){
    var d = RI.storeData(), key = RI.storeKeyForName(name), out = [];
    d.links.forEach(function(l){ if(RI.storeKey(l) !== key && l.pname !== name) return; var x = RI.storeState(d, l, item || l.item || (RI.storeProduct(key) || {}).item);
      if(x.s !== 'live' && x.s !== 'stale') return;
      if(x.out && x.store.oos === 'hide') return;
      out.push({link:l, store:x.store, price:x.api || x.stale || l.price == null ? null : l.price, age:x.age, ageText:RI.storeAgeText(x.age), out:x.out, fit:x.fit}); });
    return {offers:out, key:key, specs:d.specs[key] || null, need:d.needs[item] || null, disc:d.disc, words:d.stores.filter(function(s){ return s.on && s.words && out.some(function(o){ return o.store.id === s.id; }); }).map(function(s){ return s.words; })};
  };
  /* The link a homeowner opens: the product page with the store's tracking ID and the campaign (place) it was clicked */
  RI.storeUrl = function(l, st, camp){
    /* the pasted approved link, plus the place it was clicked (Amazon ascsubtag, impact.com subId1). Never who clicked */
    if(l.aff){ var k = st.id === 'amz' ? 'ascsubtag' : st.id === 'hd' ? 'subId1' : '';
      return k && camp && l.aff.indexOf(k + '=') < 0 ? l.aff + (l.aff.indexOf('?') < 0 ? '?' : '&') + k + '=' + encodeURIComponent(camp) : l.aff; }
    if(st.id === 'amz') return 'https://www.amazon.com/dp/' + l.sid + '?tag=' + encodeURIComponent(st.track) + (camp ? '&ascsubtag=' + camp : '');
    if(st.id === 'hd') return 'https://homedepot.sjv.io/c/' + encodeURIComponent(st.track) + '?u=' + encodeURIComponent('https://www.homedepot.com/p/' + l.sid) + (camp ? '&subId1=' + camp : '');
    return l.url || '#';
  };
  /* A click records the product, the store, its ID, the place and the time. Never a name, an email, an address or the house */
  RI.storeClick = function(l, camp){
    if(!RI.store) return; var c = RI.store.get('con.storeclicks', []) || [];
    c.push({link:l.id, key:RI.storeKey(l), store:l.store, sid:l.sid, camp:camp || '', at:Date.now()}); RI.store.set('con.storeclicks', c.slice(-500));
  };

})();
