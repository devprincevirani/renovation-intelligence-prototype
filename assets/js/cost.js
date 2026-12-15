/* Renovation cost: hub, area pages and house type pages from one template.
   Uses the shared components in costkit.js (drawings, map, rate explorer, typical vs your house).
   Prototype note: in the real build these pages are rendered on the server (docs/SEO_CONVERSION.md section 3). */
(function(){
  var RI = window.RI, doc = document, main = doc.getElementById('main');
  var type = main.getAttribute('data-type');
  var R = RI.url(''), P = RI.form.params();
  /* A town: its own folder areas/<town>/ (data-area), or areas/ with ?a=key for one added in the console (data-area-page) */
  var area = main.getAttribute('data-area') || (main.hasAttribute('data-area-page') ? (P.a || '') : null);
  var src = function(v){ return /^data:/.test(v || '') ? v : RI.img(v); };

  function faq(title, list){
    return '<div class="stack" style="gap:8px"><h2 style="margin-bottom:10px">' + title + '</h2><div class="faq">' + list.map(function(q){ return '<details><summary>' + q[0] + '</summary><div class="a"><p>' + q[1] + '</p></div></details>'; }).join('') + '</div></div>';
  }
  function side(where){
    return '<aside class="side-card" aria-label="Get an estimate for your house"><h3>' + (where ? 'Start with your own home' : 'Your house, not an average') + '</h3><p class="small muted">' + (where ? 'An estimate for one specific home in ' + where : 'A range for one specific house') + ', from its photos and listing facts.</p>' +
      '<dl><dt>Price by package</dt><dd>Free</dd><dt>Time to enter</dt><dd>A few minutes</dd><dt>Ready in</dt><dd>A few minutes</dd></dl>' +
      '<a class="btn btn-primary btn-block" data-cta href="' + R + 'waitlist/">Join the waitlist</a><p class="small muted">An estimate for planning, not a contractor\'s bid.</p></aside>';
  }
  function crumbs(items){ return '<nav class="crumbs" aria-label="Breadcrumb"><a href="' + R + '">Home</a>' + items.map(function(c){ return '<span aria-hidden="true">/</span>' + (c[1] ? '<a href="' + R + c[1] + '">' + c[0] + '</a>' : '<span>' + c[0] + '</span>'); }).join('') + '</nav>'; }
  /* What a house type usually gets: product photo tiles; a tile opens a popup (what it is, which goals include it) */
  function getsHtml(k, big){
    var t = RI.TYPES[k], list = (RI.TYPE_PRODUCTS[k] || []);
    return '<div class="tg' + (big ? ' tg-big' : '') + '">' + (big ? '' : '<p class="tg-h">What it usually gets</p>') +
      '<ul class="tg-grid">' + list.map(function(id){ var p = RI.PRODUCTS[id];
        return '<li><button type="button" class="tg-tile" data-prod="' + id + '" data-type="' + k + '" aria-haspopup="dialog"><span class="tg-ph"><img src="' + RI.img(p.img) + '" alt="" loading="lazy"></span><span class="tg-n">' + p.name + '</span></button></li>';
      }).join('') + '</ul></div>';
  }
  function prodDialog(id, k){
    var p = RI.PRODUCTS[id], t = RI.TYPES[k], d = doc.getElementById('tg-dlg');
    if(!d){ d = doc.createElement('dialog'); d.id = 'tg-dlg'; d.className = 'dlg tg-dlg'; d.setAttribute('aria-labelledby', 'tg-dlg-t'); doc.body.appendChild(d);
      d.addEventListener('click', function(e){ if(e.target === d || e.target.closest('[data-close]')) d.close(); }); }
    d.innerHTML = '<div class="dlg-head"><div><p class="label">' + t.name + ' · usually gets</p><h2 id="tg-dlg-t">' + p.name + '</h2></div><button class="icon-btn" type="button" data-close aria-label="Close">' + RI.icon('x') + '</button></div>' +
      '<div class="tg-dlg-b"><img class="tg-dlg-img" src="' + RI.img(p.img) + '" alt="' + RI.esc(p.name) + '">' +
        '<div class="tg-dlg-t"><p>' + p.what + '</p><p class="tg-in">Included in</p><ul class="tg-goals">' + RI.PACKAGES.map(function(g){ var on = p.goals.indexOf(g.key) > -1;
          return '<li class="' + (on ? 'on' : 'off') + '">' + (on ? RI.icon('check','i-sm') : RI.icon('x','i-sm')) + '<b>' + g.name + '</b><span>' + g.goal + '</span></li>'; }).join('') + '</ul>' +
          '<div class="tg-dlg-cta"><a class="btn btn-primary" data-cta data-arrow href="' + R + 'waitlist/">Join the waitlist</a><span class="small muted">The price for your house is free, from your photos.</span></div></div></div>' +
      '<p class="xsmall muted tg-dlg-note">Sample product. In the product, each one comes from the product library.</p>';
    RI.applyCtas(); if(d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  doc.addEventListener('click', function(e){ var b = e.target.closest('.tg-tile'); if(b) prodDialog(b.getAttribute('data-prod'), b.getAttribute('data-type')); });

  function typeCard(k, small){
    var t = RI.TYPES[k];
    return '<article class="type-card' + (small ? ' sm' : '') + '" data-type="' + k + '">' + RI.Drawing.figure(k) +
      '<div class="type-body"><h3><a href="' + R + 'renovation-cost/house-types/' + k + '/">' + t.name + '</a></h3><p>' + t.short + '</p>' +
      (small ? '' : '<dl class="type-facts"><div><dt>Built</dt><dd>' + t.era + '</dd></div><div><dt>Stories</dt><dd>' + t.stories + '</dd></div><div><dt>Typical size</dt><dd>' + t.size + '</dd></div></dl>') +
      getsHtml(k) + '<a class="textlink" href="' + R + 'renovation-cost/house-types/' + k + '/">See everything a ' + t.name.toLowerCase() + ' <span class="nw">gets' + RI.icon('arrow','i-sm') + '</span></a></div></article>';
  }
  function block(title, sub, id){ return '<div class="stack" style="gap:18px;min-width:0"><div class="stack" style="gap:6px"><h2>' + title + '</h2>' + (sub ? '<p class="muted small">' + sub + '</p>' : '') + '</div><div id="' + id + '"></div></div>'; }
  function closing(t, sub){ return '<section style="padding-top:0"><div class="wrap"><hr class="rule" style="margin-bottom:clamp(40px,5vw,64px)"><div class="closing"><div class="stack" style="gap:12px"><h2>' + t + '</h2><p class="lede">' + (sub || 'The price by package is free.') + '</p></div><div class="cta-row"><a class="btn btn-secondary" href="' + R + 'sample/">' + RI.icon('file') + 'See the sample first</a><a class="btn btn-primary" data-cta data-arrow href="' + R + 'waitlist/">Join the waitlist</a></div></div></div></section>'; }

  /* Town pages: coverage first (user, Dec 15: option 3 of mockups/town-pages). No prices (Sam, Dec 14: "our expertise or our coverage") */
  /* What we look at, as numbered spots on the cut-open house: the user's AI-made picture (Dec 15; mockups/town-pages/ai-home), so it says
     Illustration. It has numbers printed in it: ours sit exactly on top, so the order must stay. [name, x, y in percent, 1 = guidance only, what we look at] */
  var SPOTS = [['Kitchen',80.35,46.5,0,'Cabinets, counters, sink, floor and lights.'],['Bathroom',35.5,48.55,0,'Shower or tub, sink, toilet, tile and floor.'],['Living room',57.2,48.25,0,'Walls, floor, trim, doors and lights.'],
    ['Basement',50.65,85.85,0,'Walls, floor and ceiling, if it is finished.'],['Roof',38.5,19.05,1,'Missing shingles, and stains on the ceiling below.'],['Heating and cooling',75.05,77.35,1,'Its age, and when it was last serviced.'],
    ['Water heater',62.7,84,1,'The year on its label, and any rust.'],['Electrical panel',41.55,71,1,'An electrician should check this one.']];
  function townHouse(){
    var list = function(guide){ return '<ul>' + SPOTS.map(function(d, i){ return !!d[3] === guide ? '<li><i class="' + (guide ? 'q' : '') + '" aria-hidden="true">' + (i + 1) + '</i><span><b>' + d[0] + '</b>' + d[4] + '</span></li>' : ''; }).join('') + '</ul>'; };
    return '<div class="tw-house"><div class="tw-draw"><img src="' + RI.img('house/town-home.webp') + '" width="1536" height="1024" alt="A house cut open, showing a bathroom, a living room and a kitchen, the attic above, and a basement with an electrical panel, a water heater and a furnace" loading="lazy">' +
        SPOTS.map(function(d, i){ return '<span class="tw-spot' + (d[3] ? ' q' : '') + '" aria-hidden="true" style="left:' + d[1] + '%;top:' + d[2] + '%">' + (i + 1) + '</span>'; }).join('') + '<span class="tw-tag">Illustration</span></div>' +
      '<div class="tw-list"><div><h3>We plan these</h3><p>We list the work each room needs. We plan bedrooms and hallways too.</p>' + list(false) + '</div><div><h3>We tell you what to check</h3><p>We do not plan work on these. We tell you what to look for, and when to call an expert.</p>' + list(true) + '</div></div></div>';
  }
  function townWho(a, photo){
    var card = function(im, h, p, t, u){ return '<li><img src="' + src(im) + '" alt="" loading="lazy"><div><h3>' + h + '</h3><p>' + p + '</p><a class="textlink" href="' + RI.url(u) + '">' + t + RI.icon('arrow', 'i-sm') + '</a></div></li>'; };
    return '<ul class="tw-who">' + card(photo, 'You are buying a home', 'See what the home needs before you make an offer, so there are fewer surprises after you move in.', 'How it works', 'how-it-works/') +
      card('ba/demo/kitchen-before.jpg', 'You live here', 'Plan one room or the whole home. Start with what matters most, and leave the rest for later.', 'See a sample report', 'sample/') +
      card('questions-painter.jpg', 'You work on homes', 'For builders and agents. Make a clear report for each home, and share it with your client.', 'For professionals', 'professionals/') + '</ul><p class="small muted tw-ill">Illustration. These pictures are examples.</p>';
  }
  function townCards(keys){
    return '<ul class="tw-towns">' + keys.map(function(k){ var o = RI.AREAS[k], sd = (RI.AREAS_SEED || {})[k] || {};
      return '<li><a href="' + RI.areaUrl(k) + '"><span class="tw-ph"><img src="' + src(o.img) + '" alt="" loading="lazy">' + (sd.illus && o.img === sd.img ? '<span class="tw-tag">Illustration</span>' : '') + '</span><b>' + RI.esc(o.name) + '</b></a></li>'; }).join('') + '</ul>';
  }
  var TOWN_STEPS = [['camera', 'You take photos', 'Take one or more photos of each room. Your phone is fine. Then add a few facts, such as the year your home was built.'],
    ['search', 'We look at each room', 'We list what is fine and what needs work. If a photo does not show enough, we tell you what to add.'],
    ['file', 'You get a plan', 'It shows the work in each room of your home, not an average one. A contractor still needs to see your home before the work starts.']];

  /* ---------- Hub ---------- */
  if(main.hasAttribute('data-hub')){
    /* Finder */
    var fType = doc.getElementById('f-type'), fArea = doc.getElementById('f-area'), hint = doc.getElementById('finder-hint');
    Object.keys(RI.TYPES).forEach(function(k){ fType.insertAdjacentHTML('beforeend', '<option value="' + k + '">' + RI.TYPES[k].name.toLowerCase() + '</option>'); });
    Object.keys(RI.AREAS).forEach(function(k){ fArea.insertAdjacentHTML('beforeend', '<option value="' + k + '">' + RI.AREAS[k].name + '</option>'); });
    function hintText(){
      var t = fType.value, a = fArea.value;
      if(t && a) hint.textContent = RI.AREAS[a].types.indexOf(t) > -1 ? RI.TYPES[t].name + 's are common in ' + RI.AREAS[a].name + '.' : RI.TYPES[t].name + 's are less common in ' + RI.AREAS[a].name + ', but the costs still apply.';
      else if(a) hint.textContent = 'Opens the ' + RI.AREAS[a].name + ' page.';
      else if(t) hint.textContent = 'Opens the ' + RI.TYPES[t].name.toLowerCase() + ' page.';
      else hint.textContent = 'Pick one or both.';
      if(a){ RI.CostMap.mark(doc.getElementById('map'), a); info(a); }
    }
    fType.addEventListener('change', hintText); fArea.addEventListener('change', hintText);
    doc.getElementById('finder').addEventListener('submit', function(e){
      e.preventDefault();
      var t = fType.value, a = fArea.value;
      if(!t && !a){ hint.textContent = 'Choose a house type, an area, or both.'; fType.focus(); return; }
      location.href = a ? RI.areaUrl(a, t ? 'type=' + t : '') : RI.keepV(R + 'renovation-cost/house-types/' + t + '/');
    });
    /* Map with an info panel */
    var mapHost = doc.getElementById('map'), infoEl = doc.getElementById('map-info');
    function info(k){
      var a = RI.AREAS[k];
      infoEl.innerHTML = '<div class="mi-h"><b>' + a.name + '</b><span>' + a.county + '</span></div><p>' + a.blurb + '</p><p class="mi-types">' + a.types.map(function(t){ return '<span>' + RI.TYPES[t].name + '</span>'; }).join('') + '</p><a class="textlink" href="' + RI.areaUrl(k) + '">See costs in ' + a.name + ' ' + RI.icon('arrow','i-sm') + '</a>';
      RI.CostMap.mark(mapHost, k);
    }
    RI.CostMap.render(mapHost, info);
    var first = RI.AREAS.livonia ? 'livonia' : Object.keys(RI.AREAS)[0]; if(first) info(first);

    doc.getElementById('hub-areas').innerHTML = Object.keys(RI.AREAS).map(function(k){
      var a = RI.AREAS[k];
      return '<a class="area-row" href="' + RI.areaUrl(k) + '"><img src="' + src(a.img) + '" alt="" loading="lazy" width="96" height="72"><div><h3>' + a.name + '</h3><span class="county">' + a.county + '</span></div><p>' + a.blurb + '</p><span class="go">See costs' + RI.icon('arrow','i-sm') + '</span></a>';
    }).join('');
    doc.getElementById('hub-types').innerHTML = Object.keys(RI.TYPES).map(function(k){ return typeCard(k); }).join('');
    RI.Drawing.bind(doc.getElementById('hub-types'));
    RI.RateExplorer.render(doc.getElementById('hub-rates'), {id:'hub'});
    RI.TypicalVsYours.render(doc.getElementById('hub-tvy'));
  }

  /* ---------- Area page ----------
     Built from the area's data: data.js for the five first areas, with what staff change in Website > Area pages on top
     (site.js, RI.AREAS_ALL): name, region line, photo, opening, house types, questions and search values */
  if(area !== null){
    var a = (RI.AREAS_ALL || RI.AREAS)[area];
    if(!a){
main.classList.add('tw-page');   /* areas/ itself lists every town; a wrong ?a= says so above the same list */
      main.innerHTML = '<div class="page-head"><div class="wrap">' + crumbs([['Towns we cover']]) + '<h1>' + (area ? 'We could not find this town' : 'Towns we cover') + '</h1><p class="lede">' + (area ? 'It may have a new address. These are the towns we cover.' : 'Pick your town to see what we look at in homes there.') + '</p></div></div><section><div class="wrap">' + townCards(Object.keys(RI.AREAS)) + '</div></section>';
    } else {
    var want = P.type && RI.TYPES[P.type] ? P.type : null, where = a.name + (a.st ? ', ' + a.st : '');
    var typesShown = want && a.types.indexOf(want) < 0 ? [want].concat(a.types.slice(0, 2)) : a.types;
    /* The town photo is the one set in the console. Livonia's own second photo opens its page until staff choose another */
    var seed = (RI.AREAS_SEED || {})[area] || {}, own = a.img === seed.img, top = own && seed.hero ? {img:seed.hero[0], alt:seed.hero[1]} : a, illus = own && seed.illus;
    var others = Object.keys(RI.AREAS).filter(function(k){ return k !== area; }).slice(0, 8);
    /* What search and a shared link show: written in the console, else the automatic title and description */
    (function(){
      var auto = RI.areaSeoAuto(a), sv = a.seo || {}, t = sv.title || auto.title, d = sv.desc || auto.desc, im = sv.img || (/^data:/.test(a.img || '') ? '' : a.img);
      var meta = function(attr, name, val){ var m = doc.head.querySelector('meta[' + attr + '="' + name + '"]'); if(!m){ m = doc.createElement('meta'); m.setAttribute(attr, name); doc.head.appendChild(m); } m.setAttribute('content', val); };
      doc.title = t; meta('name', 'description', d); meta('property', 'og:title', t); meta('property', 'og:description', d);
      if(im){ meta('property', 'og:image', new URL(RI.img(im), location.href).href); meta('name', 'twitter:card', 'summary_large_image'); }
    })();
    main.classList.add('tw-page');
    main.innerHTML =
      '<div class="tw-hero"><div class="tw-top">' + crumbs([['Towns we cover','areas/'],[RI.esc(where)]]) + '<div class="stack" style="gap:8px"><h1>Yes, we cover ' + RI.esc(a.name) + '</h1>' + (a.region ? '<p class="small muted">' + RI.esc(a.region) + '</p>' : '') + '</div>' +
        '<p class="lede">Send photos of your home. We tell you what each room needs, so you know what to expect before you buy or start any work.</p>' +
        (a.live === false ? '<p class="notice notice-info">' + RI.icon('info') + '<span><b>Not on the website yet.</b> Only people with this address can see this page.</span></p>' : '') +
        '<a class="btn btn-primary" data-cta data-arrow href="' + R + 'waitlist/">Join the waitlist</a>' +
        '<form class="tw-zip" id="tw-zip" novalidate><label for="tw-zip-in">Not in ' + RI.esc(a.name) + '? Check your ZIP code</label><div><input class="input" id="tw-zip-in" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="ZIP code"><button class="btn btn-secondary">Check</button></div><p id="tw-zip-msg" role="status"></p></form></div>' +
        '<div class="tw-photo"><img src="' + src(top.img) + '" alt="' + RI.esc(top.alt || '') + '" fetchpriority="high">' + (illus ? '<span class="tw-tag">Illustration</span>' : '') + '</div></div>' +
      '<section><div class="wrap"><div class="tw-hd"><h2>What we look at in your home</h2><p class="lede">We go through your home room by room, using your photos. You see what is fine, what needs work, and what we could not tell from a photo.</p></div>' + townHouse() + '</div></section>' +
      '<section class="tw-alt"><div class="wrap"><div class="tw-hd"><h2>Who we help in ' + RI.esc(a.name) + '</h2><p class="lede">The first step is the same for everyone: send us photos of the home.</p></div>' + townWho(a, top !== a ? a.img : 'colonial-brick.jpg') + '</div></section>' +
      '<section class="band"><div class="wrap"><div class="tw-hd"><h2>How it works</h2><p class="lede">You do not need to know anything about building.</p></div><ol class="tw-how">' + TOWN_STEPS.map(function(x){ return '<li>' + RI.icon(x[0]) + '<h3>' + x[1] + '</h3><p>' + x[2] + '</p></li>'; }).join('') + '</ol></div></section>' +
      '<section><div class="wrap tw-two"><div><h2>Homes here</h2>' + (a.intro || []).map(function(p){ return '<p class="tw-in">' + RI.esc(p) + '</p>'; }).join('') +
        ((typesShown || []).length ? '<ul class="tw-kinds">' + typesShown.map(function(k){ return '<li' + (k === want ? ' class="picked"' : '') + '>' + RI.Drawing.svg(k) + '<span>' + RI.TYPES[k].plain + '<small>' + RI.TYPES[k].plainShort + '</small>' + (k === want ? '<small class="on">The one you picked</small>' : '') + '</span></li>'; }).join('') + '</ul>' : '') + '</div>' +
        '<div class="tw-tips"><h2>Good to check</h2><p class="tw-in">Three things to look at first in homes like these. You can do it yourself, without any tools.</p><ul>' + (a.tips || ['cabinets', 'floors', 'basement']).map(function(k){ var t = RI.TOWN_TIPS[k]; return '<li>' + RI.icon('check') + '<span><b>' + t[0] + '</b>' + t[1] + '</span></li>'; }).join('') + '</ul></div></div></section>' +
      '<section class="tw-alt"><div class="wrap tw-two"><div class="tw-hd"><h2>Questions</h2><p class="lede">Short answers before you start.</p></div><div><div class="faq">' + (a.faq && a.faq.length ? a.faq : RI.areaFaqDefault(a.name)).map(function(q){ return '<details><summary>' + RI.esc(q[0]) + '</summary><div class="a"><p>' + RI.esc(q[1]) + '</p></div></details>'; }).join('') + '</div></div></div></section>' +
      (others.length ? '<section><div class="wrap"><div class="tw-hd"><h2>Other towns we cover</h2><p class="lede">Is your home in a different town? Pick it here.</p></div>' + townCards(others) + '</div></section>' : '') +
      '<section class="tw-alt"><div class="wrap"><div class="closing"><div class="stack" style="gap:12px"><h2>Have a home in ' + RI.esc(a.name) + '?</h2><p class="lede">See what it needs, room by room. It is free to start.</p></div><div class="cta-row"><a class="btn btn-primary" data-cta data-arrow href="' + R + 'waitlist/">Join the waitlist</a></div></div></div></section>';
    /* The same ZIP check as the home page (home.js): 480 to 483 are the sample's covered codes */
    doc.getElementById('tw-zip').addEventListener('submit', function(e){
      e.preventDefault();
      var v = doc.getElementById('tw-zip-in').value.trim(), m = doc.getElementById('tw-zip-msg'), ok = /^48[0-3]\d\d$/.test(v);
      m.classList.toggle('ok', ok);
      if(!/^\d{5}$/.test(v)){ m.textContent = 'Enter a five-digit ZIP code.'; return; }
      RI.store.set('zip', v);
      m.innerHTML = ok ? 'Yes, we cover ' + v + '.' : 'Not in ' + v + ' yet. <a href="' + RI.url('waitlist/?zip=' + v) + '">Join the waitlist</a> and we\'ll tell you when we open there.';
    });
    }
  }

  /* ---------- House type page ---------- */
  if(type){
    var t = RI.TYPES[type];
    var others = Object.keys(RI.TYPES).filter(function(k){ return k !== type; }).map(function(k){ return '<a href="' + R + 'renovation-cost/house-types/' + k + '/">' + RI.TYPES[k].name + '</a>'; }).join('');
    var areas = Object.keys(RI.AREAS).filter(function(k){ return RI.AREAS[k].types.indexOf(type) > -1; }).map(function(k){ return '<a href="' + RI.areaUrl(k, 'type=' + type) + '">' + RI.AREAS[k].name + '</a>'; }).join('');
    main.innerHTML =
      '<div class="page-head" style="border-bottom:0;padding-bottom:24px"><div class="wrap">' + crumbs([['Renovation cost','renovation-cost/'],['House types','renovation-cost/'],[t.name]]) +
      '<h1>Cost to renovate a ' + t.name.toLowerCase() + '</h1><p class="lede">' + t.short + ' What these houses usually need, and the products they usually get.</p><p><span class="state state-sample">Sample page content</span></p></div></div>' +
      '<div class="wrap"><div class="type-hero">' + RI.Drawing.figure(type, {big:true}) +
        '<dl class="ht-facts"><div><dt>Built</dt><dd>' + t.era + '</dd></div><div><dt>Stories</dt><dd>' + t.stories + '</dd></div><div><dt>Basement</dt><dd>' + t.basement + '</dd></div><div><dt>Typical size</dt><dd>' + t.size + '</dd></div></dl></div></div>' +
      '<section style="padding-top:clamp(40px,5vw,64px)"><div class="wrap area-grid"><div class="stack" style="gap:56px;min-width:0">' +
        '<div class="prose"><h2>About the ' + t.name.toLowerCase() + '</h2>' + t.intro.map(function(p){ return '<p>' + p + '</p>'; }).join('') +
        '<figure class="type-photo"><img src="' + RI.img(t.img) + '" alt="' + t.alt + '" loading="lazy"><figcaption class="credit">A ' + t.name.toLowerCase() + '.</figcaption></figure></div>' +
        '<div class="stack" style="gap:18px;min-width:0"><div class="stack" style="gap:6px"><h2>What a ' + t.name.toLowerCase() + ' usually gets</h2><p class="muted small">Real products for the work these houses most often need. Tap one to see which goals include it.</p></div>' + getsHtml(type, true) + '</div>' +
        block('What your estimate prices', 'The work a ' + t.name.toLowerCase() + ' most often needs. Each job is priced for your house, from your photos.', 'ty-rates') +
        block('A typical range is wide. Yours is not.', '', 'ty-tvy') +
        faq('Questions about the ' + t.name.toLowerCase(), t.faq) +
        '<div class="stack" style="gap:12px"><h2 style="font-size:1.3rem">Where these houses are common</h2><nav class="chips" aria-label="Areas">' + areas + '</nav></div>' +
        '<div class="stack" style="gap:12px"><h2 style="font-size:1.3rem">Other house types</h2><nav class="chips" aria-label="Other house types">' + others + '</nav></div>' +
      '</div>' + side('') + '</div></section>' + closing('Get a range for your ' + t.name.toLowerCase() + '.');
    RI.Drawing.bind(main);
    RI.RateExplorer.render(doc.getElementById('ty-rates'), {id:'type', only:t.work});
    RI.TypicalVsYours.render(doc.getElementById('ty-tvy'), {type:type});
  }

  RI.fillIcons(main); RI.applyCtas(); RI.initRanges(main); RI.initFaq(main);
})();
