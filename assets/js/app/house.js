/* App: the house page. One page that changes with the state of the house (docs/APP_FLOW.md 6.3):
   Draft, In line, Reading photos, Working out the plan, Taking longer, Price ready (6.4). */
(function(){
  var RI = window.RI, A = RI.App, doc = document;

  A.houseHead = function(h){
    var cov = A.cover(h);
    return '<a class="back" href="#/houses">' + RI.icon('arrow','i-sm flip') + (A.isPro() ? 'Client houses' : 'My houses') + '</a>' +
      '<header class="house-head"><div class="hh-media">' + (cov ? '<img src="' + cov + '" alt="">' : '<span class="hc-draw">' + A.drawing(A.illus(h)) + '</span>') + '</div>' +
      '<div class="hh-t"><span id="hh-pill">' + A.pill(h) + '</span>' + (h.client ? '<p class="hc-client">' + RI.icon('user','i-sm') + RI.esc(h.client) + '</p>' : '') + '<h1>' + RI.esc(A.addr(h)) + '</h1><p class="muted">' + RI.esc(A.place(h)) + '</p><p class="small">' + RI.esc(h.title || '') + (A.factsLine(h) ? ' · ' + A.factsLine(h).replace(/^Built \d+ · /, '') : '') + '</p></div></header>';
  };
  A.photosByRoom = function(h){
    return '<div class="pbr">' + A.roomsFor(h).filter(function(r){ return A.photoCount(h, r[0]); }).map(function(r){
      var ps = (h.photos[r[0]] || []).filter(function(p){ return p.state === 'done'; });
      return '<section><h3>' + r[1] + ' <span class="xsmall muted">' + ps.length + '</span></h3><div class="pbr-row">' + ps.slice(0, 6).map(function(p){ return '<img src="' + p.src + '" alt="' + RI.esc(r[1]) + ' photo" loading="lazy">'; }).join('') + (ps.length > 6 ? '<span class="more">+' + (ps.length - 6) + '</span>' : '') + '</div></section>';
    }).join('') + '</div>';
  };

  /* ---------- Draft ---------- */
  function draft(view, h){
    var steps = [['house','Tell us about the home',!!(h.facts && h.facts.sqft)],['rooms','Rooms and photos, then submit',false]];
    var done = steps.filter(function(s){ return s[2]; }).length;
    view.innerHTML = '<div class="app-wrap">' + A.houseHead(h) +
      '<section class="panel-s draft-p"><div class="dp-top"><div><h2>Finish entering your house</h2><p class="muted">Saved as a draft. Pick up where you left off.</p></div><div class="ring" style="--p:' + (done / steps.length) + '"><span>' + done + '<small>of ' + steps.length + '</small></span></div></div>' +
      '<ol class="todo">' + steps.map(function(t){ return '<li class="' + (t[2] ? 'ok' : '') + '">' + RI.icon(t[2] ? 'check' : 'dot','i-sm') + '<a href="#/houses/' + h.id + '/intake/' + t[0] + '">' + t[1] + '</a>' + (t[2] ? '<span class="xsmall muted">Done</span>' : '') + '</li>'; }).join('') + '</ol>' +
      '<div class="cta-row"><a class="btn btn-primary" href="' + A.next(h)[1] + '">Continue ' + RI.icon('arrow','i-sm i-arrow') + '</a><button type="button" class="linkbtn" id="del">Delete this draft</button></div></section></div>';
    view.querySelector('#del').addEventListener('click', function(){ A.confirm('Delete this draft?', 'The facts and photos you entered for this house are removed. This cannot be undone.', 'Delete draft', function(){ A.remove(h.id); RI.toast('Draft deleted.'); A.go('#/houses'); }, true); });
  }

  /* ---------- The run, live: the waiting screen after Submit ----------
     Idea 4 of mockups/waiting-ideas (the user's idea, Dec 3, 2026), built into main on Dec 8, 2026.
     Sam (Dec 1 and 3): no step list, photo counter, scores, seconds left or plan filling in. Keep the homeowner interested
     while the price is worked out, with ideas, not our library's products (client, Dec 8: generic pictures, not product photos).
     A scanner passes down their own photo of each kind of room. A few times during the pass, a thin strip of pixels peels
     off the whole width of the line and flies into the ideas list, where the pixels settle into a generic drawing of the idea.
     No frames and no pins: we know which items are in a photo, not where (user, Dec 3).
     In the product the photos need CORS headers on their storage to be read as pixels; without them the pixels start in the
     idea's own colours. The pixels fly on one canvas fixed on <body> (#view has an enter animation with a transform). */
  var WT_ICO = {
    cabinet:'M6 8h36 M8 8v32h32V8 M24 8v32 M21 21v7 M27 21v7', ctop:'M5 23l10-8h28l-10 8z M5 23v5h28v-5 M33 28l10-8v-5 M14 19l7 2 5-3 M27 17l5 2',
    faucet:'M12 41h16 M18 41V21a9 9 0 0 1 18 0v4 M33 25h6 M18 30h-7', tile:'M7 9h34v30H7z M7 19h34 M7 29h34 M17 9v10 M29 9v10 M12 19v10 M24 19v10 M36 19v10 M17 29v10 M29 29v10',
    vanity:'M7 22h34v19H7z M24 22v19 M20 29v5 M28 29v5 M11 22c1-4 5-6 13-6s12 2 13 6 M24 16v-5h5',
    planks:'M5 13h38v24H5z M5 21h38 M5 29h38 M17 13v8 M31 21v8 M12 29v8 M35 13v8 M26 29v8', roller:'M9 7h26v10H9z M35 12h5v10H24v6 M21 28h6v14h-6z',
    pendant:'M24 4v11 M11 27a13 13 0 0 1 26 0z M20 27a4 4 0 0 0 8 0', base:'M10 5v35h33 M10 30h33 M10 34h33',
    carpet:'M5 13h38v24H5z M9 20c3 2 5-2 8 0s5-2 8 0 5-2 8 0 M9 26c3 2 5-2 8 0s5-2 8 0 5-2 8 0 M9 32c3 2 5-2 8 0s5-2 8 0 5-2 8 0',
    clight:'M5 11h38 M11 11a13 10 0 0 0 26 0 M17 28l-2 5 M24 30v5 M31 28l2 5', brush:'M20 5h8v14h-8z M17 19h14l-2 7h-10z M22 26h4v17h-4z',
    door:'M14 5h20v38H14z M18 9h12v11H18z M18 24h12v13H18z M30 27v3', lantern:'M24 5v6 M17 11h14l-2 19h-10z M19 30h10 M24 30v6 M15 36h18'
  };
  /* Generic ideas for each kind of room: [name, drawing, finish colour, line colour]. No prices and no library products */
  var WT_IDEAS = {
    kitchen:[['Painted shaker cabinets','cabinet','#ECE8E0','#3E4441'], ['Quartz countertop','ctop','#E3E0DA','#3E4441'], ['Pull-down faucet','faucet','#D3D8DC','#3E4441'], ['White tile backsplash','tile','#F5F3EF','#5B605D']],
    bath:[['Matte black faucet','faucet','#2E3032','#F5F2EC'], ['New vanity','vanity','#C99A6B','#3B2A1A'], ['Glazed wall tile','tile','#CFE0D4','#2F4A40'], ['Porcelain floor tile','tile','#E2DDD5','#3E4441']],
    living:[['Pendant light','pendant','#E9D9B8','#6B5226'], ['Fresh paint','roller','#D8CEC0','#3E4441'], ['Tall baseboard','base','#EFECE6','#3E4441'], ['Oak-look plank floor','planks','#D2A877','#5E3F22']],
    bedroom:[['Flush ceiling light','clight','#E4E7EA','#3E4441'], ['Fresh paint','roller','#D8CEC0','#3E4441'], ['New baseboard','base','#EFECE6','#3E4441'], ['Soft carpet','carpet','#DDD3C6','#7E6E5A']],
    hallway:[['New interior door','door','#F1EEE8','#3E4441'], ['Fresh paint','roller','#D8CEC0','#3E4441'], ['Flush ceiling light','clight','#E4E7EA','#3E4441'], ['Oak-look plank floor','planks','#D2A877','#5E3F22']],
    basement:[['Fresh paint','roller','#E4E1DA','#3E4441'], ['Grey plank floor','planks','#BDB8B0','#3E4441'], ['Flush ceiling light','clight','#E4E7EA','#3E4441'], ['New baseboard','base','#EFECE6','#3E4441']],
    other:[['Fresh paint','roller','#D8CEC0','#3E4441'], ['New baseboard','base','#EFECE6','#3E4441'], ['Flush ceiling light','clight','#E4E7EA','#3E4441'], ['Oak-look plank floor','planks','#D2A877','#5E3F22']],
    outside:[['New entry door','door','#2F4A40','#F5F2EC'], ['New porch light','lantern','#2E3032','#F5F2EC'], ['Fresh trim paint','brush','#F1EEE8','#3E4441'], ['Fresh exterior paint','roller','#C9D3CF','#2F4A40']]
  };
  /* One stop for each kind of room with photos, in this order; all bedrooms are one stop, all baths another */
  var WT_KINDS = [['kitchen','Kitchen'], ['bath','Bathroom'], ['living','Living room'], ['bedroom','Bedroom'], ['hallway','Hallway'], ['basement','Basement'], ['other','Other rooms'], ['outside','Outside']];
  function wtKind(r){
    var t = r[2] || r[0];
    if(t === 'kitchen') return 'kitchen';
    if(/bath/.test(t)) return 'bath';
    if(/^bedrooms?$/.test(t)) return 'bedroom';
    if(/^(living|family|dining|sunroom)$/.test(t)) return 'living';
    if(/^(hallway|entry|mudroom)$/.test(t)) return 'hallway';
    if(t === 'basement') return 'basement';
    if(/^(exterior|ext-|roof|garage|driveway|deck|patio|porch|yard|pool|accessory)/.test(t)) return 'outside';
    return 'other';
  }
  /* A second set for the second, fourth... room of a kind, so Bedroom 2 does not repeat Bedroom 1 */
  var WT_ALT = {
    bedroom:[['Oak-look plank floor','planks','#D2A877','#5E3F22'], ['Soft white paint','roller','#ECE6DC','#3E4441'], ['New closet doors','door','#F1EEE8','#3E4441'], ['Pendant light','pendant','#E9D9B8','#6B5226']],
    bath:[['Brushed nickel faucet','faucet','#D3D8DC','#3E4441'], ['Small white vanity','vanity','#ECE8E0','#3E4441'], ['Fresh paint','roller','#D8CEC0','#3E4441'], ['Porcelain floor tile','tile','#E2DDD5','#3E4441']],
    living:[['Flush ceiling light','clight','#E4E7EA','#3E4441'], ['Soft white paint','roller','#ECE6DC','#3E4441'], ['New baseboard','base','#EFECE6','#3E4441'], ['Soft carpet','carpet','#DDD3C6','#7E6E5A']],
    other:[['Soft white paint','roller','#ECE6DC','#3E4441'], ['New interior door','door','#F1EEE8','#3E4441'], ['Pendant light','pendant','#E9D9B8','#6B5226'], ['Grey plank floor','planks','#BDB8B0','#3E4441']]
  };
  /* One stop for every room with photos, in the house's own order (user, Dec 8: all the rooms, not one per kind).
     core.js A.readMs counts the same rooms, so the run lasts long enough to show each one */
  function wtStops(h){
    var ph = h.photos || {}, seen = {};
    return A.roomsFor(h).map(function(r){
      var p = (ph[r[0]] || []).filter(function(x){ return x.state === 'done'; })[0]; if(!p) return null;
      var k = wtKind(r), n = seen[k] = (seen[k] || 0) + 1;
      return {name:r[1], photo:p.src, ideas:(n % 2 === 0 && WT_ALT[k]) || WT_IDEAS[k]};
    }).filter(Boolean);
  }
  /* An idea's picture: a generic line drawing on its finish colour, made in code */
  function wtPic(it){
    return '<i class="wt-gen" style="background:' + it[2] + ';color:' + it[3] + '"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="' + WT_ICO[it[1]] + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i>';
  }
  /* A room in the ideas list, before it is read: closed, waiting, its slots empty */
  function groupHtml(s, i){
    return '<div class="wt-g wait" data-r="' + i + '"><button type="button" class="wt-g-h" aria-expanded="false" disabled>' + (s.photo ? '<img class="wt-g-ph" src="' + RI.esc(s.photo) + '" alt="">' : '<span class="wt-g-ph"></span>') +
      '<span class="wt-g-n">' + s.name + '</span><span class="wt-g-c"><i class="wt-g-tk" aria-hidden="true">' + WT_TICK + '</i><span>Waiting</span></span>' + WT_CHEV + '</button>' +
      '<ul class="wt-rows">' + s.ideas.map(function(it){ return '<li class="wt-chip" aria-hidden="true"><span class="wt-slot">' + wtPic(it) + '</span><span class="wt-nm">' + it[0] + '</span><span class="wt-ok">' + WT_TICK + '</span></li>'; }).join('') + '</ul></div>';
  }
  /* The same drawing as 16 x 16 colours, for the pixels to land in: drawn at 48 x 48, then each 3 x 3 block averaged */
  var WT_PX = {};
  function wtPx(it){
    var key = it.join('|'); if(WT_PX[key]) return WT_PX[key];
    var N = 48, G = 16, f = N / G, c = doc.createElement('canvas'); c.width = c.height = N; var g = c.getContext('2d');
    g.fillStyle = it[2]; g.fillRect(0, 0, N, N);
    if(window.Path2D){ g.translate(N / 2, N / 2); g.scale(.74, .74); g.translate(-N / 2, -N / 2); g.strokeStyle = it[3]; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(WT_ICO[it[1]])); }
    var d = g.getImageData(0, 0, N, N).data, out = new Uint8ClampedArray(G * G * 4);
    for(var y = 0; y < G; y++) for(var x = 0; x < G; x++){
      var s = [0, 0, 0];
      for(var j = 0; j < f; j++) for(var i = 0; i < f; i++){ var o = ((y * f + j) * N + x * f + i) * 4; s[0] += d[o]; s[1] += d[o + 1]; s[2] += d[o + 2]; }
      var q = (y * G + x) * 4; out[q] = s[0] / (f * f); out[q + 1] = s[1] / (f * f); out[q + 2] = s[2] / (f * f); out[q + 3] = 255;
    }
    return (WT_PX[key] = out);
  }
  var WT_TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var WT_CHEV = '<svg class="wt-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var wtStop = null;   /* the waiting screen on show: its clean-up, so a new render never leaves the canvas or its timers behind */

  function working(view, h){
    if(wtStop) wtStop();
    var stops = wtStops(h), hasPhoto = stops.length > 0;
    if(!hasPhoto) stops = ['kitchen', 'bath', 'living'].map(function(k){ return {name:WT_KINDS.filter(function(x){ return x[0] === k; })[0][1], photo:null, ideas:WT_IDEAS[k]}; });
    view.innerHTML = '<div class="app-wrap">' + A.houseHead(h) +
      '<div class="wt">' +
        '<div class="wt-stage">' + (hasPhoto ? stops.map(function(s, i){ return '<img class="wt-photo" src="' + RI.esc(s.photo) + '" alt="' + s.name + ', your photo" data-r="' + i + '">'; }).join('') : '<div class="wt-draw">' + A.drawing(A.illus(h)) + '</div>') + '<span class="wt-cap" id="wt-cap"></span></div>' +
        '<div class="wt-side">' +
          '<div class="wt-status"><p class="label">Working on your house</p><h2>Your price is on its way</h2>' +
            '<div class="wt-bar"><span class="bar work"><i id="wt-pct"></i></span><span class="xsmall muted">Usually ready in a minute or two.</span></div>' +
            '<div class="notice notice-info" id="slow" role="status" hidden>' + RI.icon('clock') + '<span><b>This is taking longer than usual.</b> We are on it. You do not need to do anything.</span></div>' +
            '<p class="wt-leave">' + RI.icon(RI.OFFERS.priceReadyEmail !== false ? 'mail' : 'house','i-sm') + '<span><b>You can close this page.</b> ' + (RI.OFFERS.priceReadyEmail !== false ? 'We keep working on your house and email you when your price is ready.' : 'We keep working on your house. Your price will be waiting under your houses.') + '</span></p>' +
            '<div class="cta-row"><a class="btn btn-secondary btn-sm" href="#/houses">Back to ' + (A.isPro() ? 'client houses' : 'my houses') + '</a>' +
              (RI.devTools ? '<button type="button" class="linkbtn demo-slow" id="demo-slow">Team: show a slow run</button>' : '') + '</div></div>' +
          '<section class="wt-ideas"><div class="wt-row"><h3>Ideas for your house</h3><span class="wt-count" id="wt-count"></span></div>' +
            '<div class="wt-groups" id="wt-groups">' + stops.map(groupHtml).join('') + '</div>' +
            '<p class="wt-note">Ideas to get you thinking. Your estimate shows what your house needs.</p></section>' +
        '</div>' +
      '</div></div>';

    var root = view.querySelector('.wt'), stage = root.querySelector('.wt-stage'), box = root.querySelector('#wt-groups');
    var SCAN = 2600, FLY = 1500, GRID = 16, STRIP = 12, reduce = A.reduce || !hasPhoto;
    var timers = [], gen = 0, parts = [], raf = 0, cv = null, ctx = null, total = 0, started = false;
    function clear(){ gen++; timers.forEach(clearTimeout); timers = []; parts = []; stage.querySelectorAll('.wt-scan').forEach(function(x){ x.remove(); }); if(ctx) ctx.clearRect(0, 0, innerWidth, innerHeight); }
    function stop(){
      clear(); if(raf) cancelAnimationFrame(raf); raf = 0;
      window.removeEventListener('resize', size); window.removeEventListener('hashchange', onHash);
      if(cv){ cv.remove(); cv = null; ctx = null; }
      if(wtStop === stop) wtStop = null;
    }
    function alive(){ if(root.isConnected) return true; stop(); return false; }
    function onHash(){ setTimeout(alive, 0); }
    function later(fn, ms){ var t = setTimeout(function(){ if(alive()) fn(); }, ms); timers.push(t); return t; }
    function size(){
      if(!cv) return; var d = window.devicePixelRatio || 1;
      cv.width = innerWidth * d; cv.height = innerHeight * d; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
      ctx = cv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    wtStop = stop;
    window.addEventListener('hashchange', onHash);
    if(!reduce){ cv = doc.createElement('canvas'); cv.className = 'wt-cv'; cv.setAttribute('aria-hidden', 'true'); doc.body.appendChild(cv); size(); window.addEventListener('resize', size); }

    function count(){ root.querySelector('#wt-count').textContent = total + (total === 1 ? ' idea' : ' ideas') + ' so far'; }
    function open(g, on){ g.classList.toggle('open', on); g.querySelector('.wt-g-h').setAttribute('aria-expanded', on); }
    /* The room being read opens in place, with an empty slot for each idea, and the room before closes at the same moment.
       Every room is in the list from the first frame (groupHtml) and one room is open at a time, so the card keeps one
       height for the whole wait: no growing as rooms are added, no shrinking between rooms (user, Dec 8). */
    function group(s, i, jump){
      var g = box.querySelector('.wt-g[data-r="' + i + '"]');
      reset(g); g.classList.remove('wait'); g.classList.add('on');
      g.querySelector('.wt-g-h').disabled = false; g.querySelector('.wt-g-c span').textContent = '0 ideas';
      box.querySelectorAll('.wt-g').forEach(function(x){ if(x !== g){ x.classList.remove('on'); open(x, false); } });
      open(g, true);
      /* on a desktop the list scrolls inside the card (fixed height): bring the open room to the top of it */
      if(box.scrollHeight > box.clientHeight) box.scrollTo({top:g.offsetTop, behavior:A.reduce || jump ? 'auto' : 'smooth'});
      return g;
    }
    function reset(g){ g.classList.remove('done'); g.querySelectorAll('.wt-chip').forEach(function(c){ c.classList.remove('in'); c.setAttribute('aria-hidden', 'true'); }); }
    box.addEventListener('click', function(e){ var b = e.target.closest('.wt-g-h'); if(b && !b.disabled) open(b.parentNode, !b.parentNode.classList.contains('open')); });
    /* an idea is in: its slot shows the drawing and a tick, and it counts in its room and in the total */
    function landed(chip){
      chip.classList.add('in'); chip.removeAttribute('aria-hidden'); total++; count();
      var g = chip.closest('.wt-g'), n = g.querySelectorAll('.wt-chip.in').length;
      g.querySelector('.wt-g-c span').textContent = n + (n === 1 ? ' idea' : ' ideas');
      if(!g.querySelector('.wt-chip:not(.in)')) g.classList.add('done');
    }
    function room(i){
      clear();
      if(i >= stops.length){ idle(0); return; }
      var s = stops[i], g = gen, img = stage.querySelector('.wt-photo[data-r="' + i + '"]'), n = s.ideas.length;
      stage.querySelectorAll('.wt-photo').forEach(function(p){ p.classList.toggle('on', p === img); });
      root.querySelector('#wt-cap').textContent = img ? s.name : '';
      var chips = group(s, i).querySelectorAll('.wt-chip');
      /* where the scanner is when each strip peels off: spread evenly down the photo */
      var ys = s.ideas.map(function(x, k){ return (k + 1) / (n + 1); });
      if(reduce || !img) s.ideas.forEach(function(it, k){ later(function(){ landed(chips[k]); }, 400 + k * 500); });
      else later(function(){
        scan();
        ys.forEach(function(y, k){ later(function(){ peel(img, s.ideas[k], chips[k], y, g); }, SCAN * y); });
      }, 500);
      /* one room every A.WAIT_ROOM_MS, the pace core.js gives the run, so every room is read before the price is ready */
      later(function(){ room(i + 1); }, A.WAIT_ROOM_MS);
    }
    function scan(){
      var sc = doc.createElement('span'); sc.className = 'wt-scan'; stage.appendChild(sc);
      if(sc.animate) sc.animate([{transform:'translateY(0)', opacity:1}, {transform:'translateY(' + (stage.clientHeight - 2) + 'px)', opacity:1, offset:.96}, {transform:'translateY(' + (stage.clientHeight - 2) + 'px)', opacity:0}], {duration:SCAN, easing:'cubic-bezier(.4,0,.6,1)', fill:'forwards'});
      later(function(){ sc.remove(); }, SCAN + 50);
    }
    /* every room read and the price not ready yet (a slow run): the list stays complete, the scanner keeps passing over their photos */
    function idle(j){
      clear();
      var k = j % stops.length, img = stage.querySelector('.wt-photo[data-r="' + k + '"]');
      stage.querySelectorAll('.wt-photo').forEach(function(p){ p.classList.toggle('on', p === img); });
      root.querySelector('#wt-cap').textContent = img ? stops[k].name : '';
      if(img && !reduce) scan();
      later(function(){ idle(j + 1); }, SCAN + 1600);
    }
    /* the strip of their photo under the scanner, as it shows on the stage (object-fit: cover) */
    function strip(img, w, hh, top){
      var c = doc.createElement('canvas'); c.width = w; c.height = STRIP;
      var g = c.getContext('2d'), k = Math.max(w / img.naturalWidth, hh / img.naturalHeight), dw = img.naturalWidth * k, dh = img.naturalHeight * k;
      g.drawImage(img, (w - dw) / 2, (hh - dh) / 2 - top, dw, dh);
      return g.getImageData(0, 0, w, STRIP).data;
    }
    /* a thin strip peels off the scanner line, across the whole width; its pixels fly into the idea's slot and settle into its drawing */
    function peel(img, it, chip, y, g){
      var sw = stage.clientWidth, sh = stage.clientHeight, top = Math.max(0, Math.min(sh - STRIP, Math.round(y * sh - STRIP / 2))), src = null;
      try { if(img.complete && img.naturalWidth) src = strip(img, sw, sh, top); } catch(e){ src = null; }   /* a photo without CORS headers cannot be read */
      var dst = wtPx(it), slot = chip.querySelector('.wt-slot'), ph = chip.closest('.wt-g').querySelector('.wt-g-ph'), tr = slot.getBoundingClientRect(), br = box.getBoundingClientRect();
      /* a slot below the visible part of the list: scroll the list to it, so the pixels land where you can see them */
      if(box.scrollHeight > box.clientHeight && tr.bottom > br.bottom - 4) box.scrollTo({top:box.scrollTop + tr.bottom - br.bottom + 10, behavior:A.reduce ? 'auto' : 'smooth'});
      if(!tr.width) tr = ph.getBoundingClientRect();   /* the room's group was closed by hand */
      var sr = stage.getBoundingClientRect(), sx0 = window.scrollX, sy0 = window.scrollY;
      var item = {chip:chip, slot:slot, ph:ph, gen:g, done:false, fade:0, list:[], t0:performance.now()};
      for(var n = 0; n < GRID * GRID; n++){
        var col = n % GRID, row = Math.floor(n / GRID);
        /* the drawing's columns come from across the line, its rows from the strip's height, so the line reshapes into the idea */
        var fx = Math.min(sw - 1, Math.floor((col + Math.random()) / GRID * sw)), fy = Math.min(STRIP - 1, Math.floor((row + Math.random()) / GRID * STRIP)), o = (fy * sw + fx) * 4;
        var x0 = sr.left + fx + sx0, y0 = sr.top + top + fy + sy0, x1 = tr.left + col * (tr.width / GRID) + sx0, y1 = tr.top + row * (tr.height / GRID) + sy0;
        var c1 = [dst[n * 4], dst[n * 4 + 1], dst[n * 4 + 2]];
        item.list.push({x0:x0, y0:y0, col:col, row:row, cx:(x0 + x1) / 2 + (Math.random() - .5) * 140, cy:Math.min(y0, y1) - 30 - Math.random() * 110,
          c0:src ? [src[o], src[o + 1], src[o + 2]] : c1, c1:c1, d:col * 16 + Math.random() * 180, dur:FLY * (.8 + Math.random() * .35)});
      }
      parts.push(item); if(!raf) raf = requestAnimationFrame(draw);
    }
    function ease(t){ return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function draw(now){
      raf = 0; if(!alive() || !ctx) return;
      var sx = window.scrollX, sy = window.scrollY;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter(function(it){ return it.gen === gen && !(it.done && now - it.fade > 320); });
      parts.forEach(function(it){
        var all = true;
        ctx.globalAlpha = it.done ? Math.max(0, 1 - (now - it.fade) / 300) : 1;
        var tr = it.slot.getBoundingClientRect(); if(!tr.width) tr = it.ph.getBoundingClientRect();
        var cw = tr.width / GRID, chh = tr.height / GRID;
        it.list.forEach(function(p){
          var x1 = tr.left + p.col * cw + sx, y1 = tr.top + p.row * chh + sy;
          var t = (now - it.t0 - p.d) / p.dur, x, y, c, s;
          if(t < 0){
            /* lifted a little, still in its place on the photo */
            var l = Math.min(1, (now - it.t0) / 180); x = p.x0; y = p.y0 - 5 * l; c = p.c0; s = 2 + l; all = false;
          } else {
            t = Math.min(1, t); if(t < 1) all = false;
            var e = ease(t), u = 1 - e; x = u * u * p.x0 + 2 * u * e * p.cx + e * e * x1; y = u * u * (p.y0 - 5) + 2 * u * e * p.cy + e * e * y1;
            var k = Math.max(0, (t - .55) / .45); c = [p.c0[0] + (p.c1[0] - p.c0[0]) * k, p.c0[1] + (p.c1[1] - p.c0[1]) * k, p.c0[2] + (p.c1[2] - p.c0[2]) * k];
            s = 3 + (cw - 3) * e;
          }
          ctx.fillStyle = 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
          ctx.fillRect(x - sx, y - sy, s + .4, s + .4);
        });
        /* all landed: the drawing fades in under the pixels, and the pixels fade away */
        if(all && !it.done){ it.done = true; it.fade = now; landed(it.chip); }
      });
      ctx.globalAlpha = 1;
      if(parts.length) raf = requestAnimationFrame(draw); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    }
    /* Open at the room the run has reached (coming back to the page in the middle of a run): the rooms before it are
       already read, in step with the bar. That room is open from the first frame, so nothing changes height at the start */
    var k0 = hasPhoto && h.run ? Math.min(stops.length - 1, Math.max(0, Math.floor((Date.now() - h.run.start) / A.WAIT_ROOM_MS))) : 0;
    for(var d0 = 0; d0 < k0; d0++) group(stops[d0], d0, true).querySelectorAll('.wt-chip').forEach(landed);
    group(stops[k0], k0, true); count();
    /* start once that room's photo is in, so its pixels can be read */
    function start(){ if(started || !alive()) return; started = true; room(k0); }
    var first = stage.querySelector('.wt-photo[data-r="' + k0 + '"]');
    if(first && !first.complete){ first.addEventListener('load', start, {once:true}); first.addEventListener('error', start, {once:true}); setTimeout(start, 1500); }
    else start();

    var ds = view.querySelector('#demo-slow'); if(ds) ds.addEventListener('click', function(){ h.run.slow = true; A.put(h); this.hidden = true; RI.toast('The run will take longer, to show that state.', 'clock'); });
    function tick(){
      if(!alive()) return;
      var fresh = A.get(h.id); if(!fresh) return; h = fresh;
      var r = A.runState(h);
      if(r.status === 'ready'){ stop(); RI.toast('Your price is ready.' + (RI.OFFERS.priceReadyEmail !== false ? ' In the product we would also email you.' : ''), RI.OFFERS.priceReadyEmail !== false ? 'mail' : 'check'); A.render(); return; }
      var pct = Math.round(((r.stage || 0) + (r.stageProgress || 0)) / A.STAGES.length * 100);
      root.querySelector('#wt-pct').style.width = Math.max(3, pct) + '%';
      root.querySelector('#slow').hidden = !r.slow;
      view.querySelector('#hh-pill').innerHTML = A.pill(h);
    }
    tick(); A.every(tick, 400);
  }

  /* ---------- Price ready (free): one room open, the rest locked and counted, the promise beside the button ---------- */
  /* The price for one house: the detailed report (business model v1.0). No founding or second-house price (user, Nov 27) */
  A.PRICE = RI.OFFERS.price;
  A.priceFor = function(h){ return {amount:RI.OFFERS.price, note:''}; };
  /* ---------- Versions (business model 2B, line 66: "saved properties and analysis history") ----------
     Each run of a house is a version. The house page keeps the current version's numbers in h.shown; when the house
     is sent again (a correction), that snapshot moves to h.history before the version number goes up. Older demo
     versions may carry f instead of numbers: their ranges are the current ones scaled by f. */
  A.keepVersion = function(h){
    var v = h.version || 1, snap = h.shown && h.shown.v === v ? h.shown : {v:v, at:(h.run || {}).start || h.created};
    h.history = (h.history || []).filter(function(x){ return x.v !== v; }).concat([snap]);
  };
  /* Free corrections (business model 2, line 77; Sam, Nov 30: one per property). Each version after the first is one */
  A.correctionsUsed = function(h){ return Math.max(0, (h.version || 1) - 1); };
  function versionsHtml(h, cur){
    var all = (h.history || []).filter(function(x){ return x.v < cur.v; }).concat([cur]).sort(function(a, b){ return b.v - a.v; });
    var rg = function(x, k){ if(x[k]) return x[k]; if(x.f && cur[k]) return [Math.round(cur[k][0] * x.f / 10) * 10, Math.round(cur[k][1] * x.f / 10) * 10]; return null; };
    var plural = function(n, w){ return n + ' ' + w + (n === 1 ? '' : 's'); };
    function what(x, i){
      var prev = all[i + 1];
      if(x.note) return x.note;
      if(!prev) return 'First estimate' + (x.photos != null ? ', from ' + plural(x.photos, 'photo') : '');
      var bits = [], dp = (x.photos || 0) - (prev.photos || 0), ds = (x.sizes || 0) - (prev.sizes || 0);
      if(dp > 0) bits.push(plural(dp, 'photo'));
      if(ds > 0) bits.push(ds === 1 ? 'a room size' : ds + ' room sizes');
      return bits.length ? 'Added ' + bits.join(' and ') : 'Ran again with your changes';
    }
    var used = A.correctionsUsed(h), free = RI.freeCorrections(), left = free - used;
    return '<p class="small muted">Every run of this house is kept. Opening an older version never uses a credit.</p><ol class="ver">' + all.map(function(x, i){
      var s = rg(x, 'S'), isCur = x.v === cur.v;
      return '<li' + (isCur ? ' class="cur"' : '') + '><span class="ver-n">v' + x.v + '</span><span class="ver-t"><b>' + (isCur ? 'Current, ' : '') + A.date(x.at) + '</b><small>' + RI.esc(what(x, i)) + '</small></span>' +
        '<span class="ver-r range-txt">' + (s ? RI.range(s[0], s[1]) : '') + '<small>Standard</small></span>' +
        (isCur ? '<span class="ver-cur">Open now</span>' : '<button type="button" class="btn btn-secondary btn-sm" data-ver="' + x.v + '">Open</button>') + '</li>';
    }).join('') + '</ol>' +
      '<p class="ver-free">' + RI.icon('refresh','i-sm') + '<span>' + (left > 0 ? (left === 1 ? 'One' + (used ? ' more' : '') + ' correction to this house is' : left + (used ? ' more' : '') + ' corrections to this house are') + ' free: add photos or fix a size and it runs again.' : 'This house has used its free correction' + (free === 1 ? '' : 's') + '.') + '</span></p>';
  }

  function ready(view, h){
    var est = A.estimate(h); RI.CURRENT = est; RI.track('price_viewed', {house:h.id});
    var T = {}; ['E','S','P'].forEach(function(k){ T[k] = RI.totals(k, {}); });
    var held = A.heldCount(est), max = Math.ceil(T.P.high / 25000) * 25000, sel = 'S';
    var unk = []; est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(RI.isHeld(it)) unk.push([r, it]); }); });
    /* Pro plan (client, Nov 27): a credit opens the house; with none left the user may buy one more, never automatically */
    var paid = h.paid || h.trialOpen || h.proOpen, pro = A.proOn(), credit = !paid && pro && A.proLeft() > 0, buy = !paid && pro && !credit;
    /* The open room (Sam's meeting, Dec 8, C3): the room type Sam picks in the console (Admin > Plans and offers, "Free
       room"; con.freeRoom), the kitchen when none is picked. A house without that room opens the room with
       the largest share of the Standard total. FREE_KEY maps a room type to the estimate's room keys */
    var FREE_KEY = {bedroom:'bedrooms', 'primary-bath':'primarybath', 'secondary-bath':'hallbath', 'half-bath':'halfbath'};
    var freeType = RI.store.get('con.freeRoom', 'kitchen') || 'kitchen';
    var freeKey = FREE_KEY[freeType] || (/^(ext-|roof$|garage$|driveway$|deck$|patio$|porch$|yard$|pool$|accessory$)/.test(freeType) ? 'exterior' : freeType);
    var open = est.rooms.filter(function(r){ return r.key === freeKey; })[0] || est.rooms.slice().sort(function(a, b){ return RI.totals('S', {}, b.key).high - RI.totals('S', {}, a.key).high; })[0];
    /* the numbers of the version on screen, kept so a later correction can file them under Versions */
    var curV = {v:h.version || 1, at:(h.run || {}).start || h.created, photos:A.photoCount(h), sizes:Object.keys(h.sizes || {}).length, E:[T.E.low, T.E.high], S:[T.S.low, T.S.high], P:[T.P.low, T.P.high]};
    if(!h.shown || h.shown.v !== curV.v || h.shown.S[0] !== curV.S[0] || h.shown.S[1] !== curV.S[1] || h.shown.photos !== curV.photos){ h.shown = curV; A.put(h); }
    var photoN = A.photoCount(h), zip = (h.addr && h.addr.zip) || (h.facts && h.facts.zip) || '';
    function roomPhoto(r){ var ps = []; Object.keys(h.photos || {}).forEach(function(k){ if(k === r.key || k.indexOf(r.key + '-') === 0) h.photos[k].forEach(function(p){ if(p.state === 'done') ps.push(p.src); }); }); return ps[0] || null; }
    /* Every photo of the room, as in the presentation (user, Dec 3): a strip under the photo, previous and next, full
       size. ph is 'key|index' for the full size dialog; shot keeps the photo on show in each room */
    function roomPhotos(r){ var ps = []; Object.keys(h.photos || {}).forEach(function(k){ if(k !== r.key && k.indexOf(r.key + '-') !== 0) return; h.photos[k].filter(function(p){ return p.state === 'done'; }).forEach(function(p, i){ ps.push({src:p.src, ph:k + '|' + i}); }); }); return ps; }
    var shot = {};
    function shotOpts(r, o){ var ps = roomPhotos(r), i = Math.max(0, Math.min(shot[r.key] || 0, ps.length - 1)); o.photos = ps; o.shot = i; o.photo = ps[i] ? ps[i].src : null; return o; }
    /* ---------- What a goal does to this house, room by room (no room prices: those open with the presentation) ---------- */
    var ROOMMAX = 1; ['E','S','P'].forEach(function(k){ est.rooms.forEach(function(r){ ROOMMAX = Math.max(ROOMMAX, RI.totals(k, {}, r.key).high); }); });
    var LEVELS = ['Kept as is', 'Light refresh', 'Update', 'Major update'];
    function pkName(k){ return RI.PACKAGES.filter(function(p){ return p.key === k; })[0].name; }
    function level(r, k){
      var t = RI.totals(k, {}, r.key);
      if(r.items.every(RI.isHeld)) return {i:-1, name:'Needs a photo', cls:'held'};
      if(!t.high) return {i:0, name:LEVELS[0], cls:'l0'};
      var x = t.high / ROOMMAX, i = x < .12 ? 1 : x < .35 ? 2 : 3;
      return {i:i, name:LEVELS[i], cls:'l' + i};
    }
    function mainChange(r, k){
      var best = null; r.items.forEach(function(it){ if(RI.isHeld(it)) return; var a = it.pk[k]; if(a[1] != null && (!best || a[2] > best[2])) best = a; });
      if(best) return best[0];
      var hd = r.items.filter(RI.isHeld)[0];
      return hd ? hd.fix + ' would show what this room needs' : 'Everything here is sound and kept';
    }
    function prodImgs(r, k){
      var out = []; r.items.forEach(function(it){ if(RI.isHeld(it)) return; var a = it.pk[k], m = RI.PRODUCT_IMG[it.id]; if(a[1] != null && m && m[k] && out.length < 3) out.push([RI.img(m[k]), a[3] || it.name]); });
      return out;
    }
    /* Parts, not rooms: what changes, what is kept and what still needs a photo or a size under this goal */
    function goalSummary(k){
      var changed = 0, kept = 0, need = 0;
      est.rooms.forEach(function(r){ r.items.forEach(function(it){ if(RI.isHeld(it)) need++; else if(it.pk[k][1] != null) changed++; else kept++; }); });
      return {changed:changed, kept:kept, need:need};
    }
    function sumHtml(g){
      return '<span><b>' + g.changed + '</b> part' + (g.changed === 1 ? '' : 's') + ' changed</span><span><b>' + g.kept + '</b> kept as is</span>' + (g.need ? '<span class="need"><b>' + g.need + '</b> need' + (g.need === 1 ? 's' : '') + ' a photo or size</span>' : '');
    }
    function goalSum(k){
      var g = goalSummary(k), ph = [];
      est.rooms.forEach(function(r){ prodImgs(r, k).forEach(function(x){ if(ph.length < 4 && !ph.some(function(y){ return y[0] === x[0]; })) ph.push(x); }); });
      return '<p class="pk-sum">' + sumHtml(g) + '</p>' +
        (ph.length ? '<span class="pk-ph">' + ph.map(function(x){ return '<img src="' + x[0] + '" alt="" title="' + RI.esc(x[1]) + '" loading="lazy">'; }).join('') + '</span>' : '');
    }
    /* A locked room's teaser (Sam's meeting, Nov 2026): a few real items, never their prices, then grey lines
       for the rest with the true count. Items with a product photo first, then the biggest cost. Two at most,
       never more than half the room (one when the room has one or two). */
    function teaser(r, k){
      var list = r.items.filter(function(it){ return !RI.isHeld(it) && it.pk[k] && it.pk[k][1] != null; });
      var hasImg = function(it){ return !!(RI.PRODUCT_IMG[it.id] && RI.PRODUCT_IMG[it.id][k]); };
      list.sort(function(a, b){ return hasImg(a) === hasImg(b) ? b.pk[k][2] - a.pk[k][2] : (hasImg(b) ? 1 : -1); });
      var n = list.length ? Math.min(2, Math.max(1, Math.floor(list.length / 2))) : 0;
      return {show:list.slice(0, n), hidden:list.length - n};
    }
    function tzLine(it, k){
      var a = it.pk[k], m = RI.PRODUCT_IMG[it.id], img = m && m[k] ? RI.img(m[k]) : null;
      return '<li><span class="tz-th">' + (img ? '<img src="' + img + '" alt="" loading="lazy">' : RI.icon('dot','i-sm')) + '</span><span class="tz-t"><b>' + RI.esc(it.name) + '</b><span>' + RI.esc(a[3] || a[0]) + '</span></span></li>';
    }
    function meter(l){ return '<span class="hm-meter" aria-hidden="true">' + [1,2,3].map(function(n){ return '<i' + (l.i >= n ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; }
    function mapHtml(){
      var g = goalSummary(sel), t = RI.totals(sel, {});
      return '<header class="hm-head"><div><p class="label">Your house under each goal</p><h2>What the <span class="hm-goal">' + pkName(sel) + '</span> plan does to your house</h2></div>' +
          '<div class="seg hm-seg" role="group" aria-label="Goal"><span class="seg-thumb"></span>' + RI.PACKAGES.map(function(p){ return '<button type="button" data-goal="' + p.key + '" aria-pressed="' + (p.key === sel) + '">' + p.name + '</button>'; }).join('') + '</div></header>' +
        '<div class="hm-strip">' + sumHtml(g) + '<span class="hm-tot">Whole house <b class="range-txt">' + RI.range(t.low, t.high) + '</b></span></div>' +
        '<div class="hm-legend" aria-hidden="true">' + LEVELS.map(function(n, i){ return '<span>' + meter({i:i}) + n + '</span>'; }).join('') + '<span class="held">' + meter({i:-1}) + 'Needs a photo</span></div>' +
        '<div class="hm-grid">' + est.rooms.map(function(r){
          var l = level(r, sel), ph = roomPhoto(r), pr = prodImgs(r, sel), part = r.items.some(RI.isHeld) && l.i >= 0;
          var tz = !paid && r !== open ? teaser(r, sel) : null;
          if(tz && tz.show.length) return '<article class="hm-room tz-lock ' + l.cls + '" data-room="' + r.key + '">' +
            '<div class="hm-ph">' + (ph ? '<img src="' + ph + '" alt="' + RI.esc(r.name) + '" loading="lazy">' : '<span class="hm-noph">' + RI.icon('camera') + '</span>') + '<span class="hm-tag">' + l.name + '</span></div>' +
            '<div class="hm-b"><div class="hm-top"><b>' + RI.esc(r.name) + '</b>' + meter(l) + '</div>' +
              '<ul class="tz-list">' + tz.show.map(function(it){ return tzLine(it, sel); }).join('') + '</ul>' +
              (tz.hidden ? '<span class="tz-bars" aria-hidden="true">' + '<i></i><i></i><i></i>'.slice(0, 7 * Math.min(3, tz.hidden)) + '</span>' : '') +
              '<span class="hm-foot"><a class="tz-more" href="#/houses/' + h.id + '/checkout">' + RI.icon('lock','i-sm') + (tz.hidden ? '+' + tz.hidden + ' more item' + (tz.hidden === 1 ? '' : 's') + ' and every price' : 'Its price is in the presentation') + '</a>' + (part ? '<span class="hm-part">' + r.items.filter(RI.isHeld).length + ' not confirmed yet</span>' : '') + '</span></div></article>';
          /* Every card that can do something does it from anywhere on the card: paid opens the presentation,
             the free room scrolls to its full view below, a room with no photos goes to the photo step */
          var act = paid ? '<a class="tz-more" href="#/houses/' + h.id + '/presentation">' + RI.icon('eye','i-sm') + 'Open in the presentation</a>'
            : r === open ? '<button type="button" class="tz-more" data-goopen>' + RI.icon('eye','i-sm') + 'Open below, free</button>'
            : l.cls === 'held' ? '<a class="tz-more" href="#/houses/' + h.id + '/intake/photos">' + RI.icon('camera','i-sm') + 'Add photos of this room</a>'
            : null;
          return '<article class="hm-room ' + l.cls + (act ? ' tz-lock' : '') + '" data-room="' + r.key + '">' +
            '<div class="hm-ph">' + (ph ? '<img src="' + ph + '" alt="' + RI.esc(r.name) + '" loading="lazy">' : '<span class="hm-noph">' + RI.icon('camera') + '</span>') + '<span class="hm-tag">' + l.name + '</span></div>' +
            '<div class="hm-b"><div class="hm-top"><b>' + RI.esc(r.name) + '</b>' + meter(l) + '</div>' +
              '<p>' + RI.esc(mainChange(r, sel)) + '.</p>' +
              (pr.length ? '<span class="hm-prods">' + pr.map(function(x){ return '<img src="' + x[0] + '" alt="" title="' + RI.esc(x[1]) + '" loading="lazy">'; }).join('') + '</span>' : '') +
              '<span class="hm-foot">' + (act || RI.icon('lock','i-sm') + 'Price in the presentation') + (part ? '<span class="hm-part">' + r.items.filter(RI.isHeld).length + ' not confirmed yet</span>' : '') + '</span></div></article>';
        }).join('') + '</div>';
    }
    /* ---------- Room by room, as in the presentation (Sam's meeting, Nov 2026): the same room buttons and room card.
       The free room opens in full. A locked room shows its photo, what changes, two or three of its products
       and the rest blurred, never a price, then the button to open every room. ---------- */
    var pick = open.key;
    function pickerHtml(){
      return est.rooms.map(function(r){
        var lk = !paid && r !== open;
        return '<button type="button" class="rc-chip' + (lk ? ' px-lk' : paid ? '' : ' px-fr') + '" data-pick="' + r.key + '" aria-pressed="' + (r.key === pick) + '">' + (lk ? RI.icon('lock','i-sm') : '') + RI.esc(r.name) + (lk ? '<span class="sr">, locked</span>' : paid ? '' : '<span class="px-free">Free</span>') + '</button>';
      }).join('');
    }
    function cost(it){ return it.pk[sel][2] || 0; }
    function lockImg(it){ var m = RI.PRODUCT_IMG[it.id]; return m && m[sel] ? RI.img(m[sel]) : null; }
    /* What this buys, as in the presentation: one line per item, biggest first, with its product photo, the kind of
       work, the product and its range. No switches here: turning items on or off is part of the paid presentation.
       lock 'clear': the line shows, its price is hidden. lock 'hid': the whole line is blurred. */
    var LOCKP = '<span class="px-lockp"><span class="rc-blur" aria-hidden="true">$•,••• to $•,•••</span>' + RI.icon('lock','i-sm') + '<span class="sr">Price locked</span></span>';
    var end = 'lo'; /* Low or High (user, Nov 2026): the end of each line shown in the open room, with its own product */
    function buyLine(it, lock){
      var img = (!lock && RI.RoomCard.endImg(it, sel, end)) || lockImg(it);
      if(lock === 'hid') return '<li class="wb-line px-hidl" aria-hidden="true"><span class="wb-th">' + (img ? '<img src="' + img + '" alt="" loading="lazy">' : '') + '<span class="px-hid-lk">' + RI.icon('lock','i-sm') + '</span></span>' +
        '<span class="wb-t px-bars"><i></i><i></i><i></i></span><span class="wb-r"><span class="rc-blur">$•,••• to $•,•••</span></span></li>';
      return RI.RoomCard.buyRow(it, sel, end, {img:img, locked:lock ? LOCKP : null});
    }
    function heldLine(it){
      return RI.RoomCard.heldRow(it, '#/houses/' + h.id + '/intake/rooms');
    }
    function buysParts(r){
      var b = {priced:[], kept:[], held:[]};
      r.items.forEach(function(it){ if(RI.isHeld(it)) b.held.push(it); else if(!it.pk[sel] || it.pk[sel][1] == null) b.kept.push(it); else b.priced.push(it); });
      b.priced.sort(function(x, y){ return cost(y) - cost(x); });
      return b;
    }
    var BUYS_HD = RI.RoomCard.buysHead('lo', false, 0);
    function heldList(b){ return b.held.length ? '<ul class="wb-list wb-held">' + b.held.map(heldLine).join('') + '</ul>' : ''; }
    /* The free room: every line open, with its range */
    function freeBuys(r){
      var b = buysParts(r), on = b.priced.length;
      var t = RI.totals(sel, {}, r.key), v = RI.money(end === 'hi' ? t.high : t.low), w = end === 'hi' ? 'high' : 'low';
      return '<section class="wb" aria-label="What this buys">' + RI.RoomCard.buysHead(end, on > 0, b.held.length) +
        (on ? '<ul class="wb-list">' + b.priced.map(function(it){ return buyLine(it); }).join('') + '</ul>' : '<p class="small muted">Nothing to buy here under this goal.</p>') +
        '<p class="wb-sum">' + (on === 0 ? 'Nothing is priced in this room right now.' : on === 1 ? 'At the ' + w + ' end, this one item comes to ' + v + '.' : 'At the ' + w + ' end, these ' + on + ' items come to ' + v + '.') + (b.held.length ? ' ' + b.held.length + ' not confirmed yet, left out.' : '') + '</p>' +
        heldList(b) +
        (b.kept.length ? '<details class="wb-kept"><summary>Kept as is, no cost · ' + b.kept.length + ' item' + (b.kept.length === 1 ? '' : 's') + '</summary><ul>' + b.kept.map(function(it){ var a = it.pk[sel]; return '<li><b>' + RI.esc(it.name) + '</b>' + (a && a[0] ? '<span class="xsmall muted">' + RI.esc(a[0]) + '</span>' : '') + '</li>'; }).join('') + '</ul></details>' : '') +
        RI.RoomCard.sampleNote() +
        '</section>';
    }
    /* A locked room (Nevil, Nov 2026): two or three lines in the clear when the room has enough, one when it has one
       or two, items with a product photo first; every price hidden and every other line blurred */
    function lockedBuys(r){
      var b = buysParts(r), list = b.priced, n = list.length >= 5 ? 3 : list.length >= 3 ? 2 : list.length ? 1 : 0;
      var clear = list.filter(lockImg).concat(list.filter(function(it){ return !lockImg(it); })).slice(0, n);
      clear.sort(function(x, y){ return cost(y) - cost(x); });
      var hid = list.filter(function(it){ return clear.indexOf(it) < 0; }), rest = hid.length;
      var cta = credit ? '<button type="button" class="btn btn-primary px-cta" data-credit>Open full presentation</button>'
        : buy ? '<button type="button" class="btn btn-primary px-cta" data-probuy>' + A.proBuyLabel() + '</button>'
        : A.hasCheckout ? '<a class="btn btn-primary px-cta" href="#/houses/' + h.id + '/checkout">Open every room, ' + price + '</a>' : '';
      return '<section class="wb" aria-label="What this buys">' + BUYS_HD +
        (list.length ? '<ul class="wb-list">' + clear.map(function(it){ return buyLine(it, 'clear'); }).join('') + hid.slice(0, 5).map(function(it){ return buyLine(it, 'hid'); }).join('') + '</ul>' +
          '<p class="px-more">' + RI.icon('lock','i-sm') + '<span>' + (rest ? '+' + rest + ' more item' + (rest === 1 ? '' : 's') + ' and every price' : 'Its price is in the presentation') + '</span></p>' : '<p class="small muted">Nothing to buy here under this goal.</p>') +
        heldList(b) + (list.length ? cta : '') + '</section>';
    }
    function lockedRoom(r){
      var pkd = RI.PACKAGES.filter(function(p){ return p.key === sel; })[0], src = roomPhoto(r) || RI.RoomCard.photoFor(r.key);
      var photo = src ? '<div class="rc-photo"><img src="' + src + '" alt="' + RI.esc(r.name) + '" loading="lazy"></div>' : '<div class="rc-photo rc-nophoto" aria-hidden="true">' + RI.icon('camera', 'i-lg') + '<span>' + RI.esc(r.name) + '</span></div>';
      var head = '<header class="rc-head"><div><h3>' + RI.esc(r.name) + '</h3><p class="xsmall muted">' + RI.esc(pkd.name) + ': ' + RI.esc(pkd.goal) + '</p></div>';
      /* No photos yet: nothing to tease, only the way to add them */
      if(r.items.every(RI.isHeld)) return '<article class="rc px-lockrc" data-room="' + r.key + '">' + photo + '<div class="rc-body">' + head + '</header>' +
        '<p class="rc-change">' + RI.esc(mainChange(r, sel)) + '.</p><a class="btn btn-secondary px-cta" href="#/houses/' + h.id + '/intake/photos">' + RI.icon('camera','i-sm') + 'Add photos of this room</a></div></article>';
      var priced = r.items.some(function(it){ return !RI.isHeld(it) && it.pk[sel] && it.pk[sel][1] != null; });
      return RI.RoomCard.html(r, sel, shotOpts(r, {range:priced ? LOCKP.replace('$•,••• to $•,•••', '$••,••• to $••,•••') : '', buysHtml:lockedBuys(r)}));
    }
    function roomView(){
      var r = est.rooms.filter(function(x){ return x.key === pick; })[0] || open, t = RI.totals(sel, {}, r.key);
      if(paid || r === open) return RI.RoomCard.html(r, sel, shotOpts(r, {range:t.high ? RI.range(t.low, t.high) : '<span class="muted">No cost</span>', buysHtml:freeBuys(r), ends:t.high ? RI.RoomCard.endsSwitch(end, t.low, t.high) : ''}));
      return lockedRoom(r);
    }
    /* how: 'room' another room (a skeleton for a beat, then the card fades in); otherwise new numbers fade in and the
       photo stays (user, Nov 2026: no blink). Hotspots stay wired: RoomCard.wire(view) listens above it. */
    function drawRoom(how){
      var box = view.querySelector('#px-open');
      view.querySelectorAll('#px-pick [data-pick]').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-pick') === pick); });
      RI.RoomCard.swap(box, function(){ var o = box.querySelector('.wb'), y = o && how !== 'room' ? o.scrollTop : 0; box.innerHTML = roomView(); var n = box.querySelector('.wb'); if(n && y) n.scrollTop = y; }, {sk:how === 'room' ? 'room' : null, keep:'.rc-photo img'});
    }
    /* Another photo of the room: only the big photo and the strip change; the list and its scroll stay */
    function showShot(i, focusIt, keepSel){
      var r = est.rooms.filter(function(x){ return x.key === pick; })[0] || open, box = view.querySelector('#px-open'), ps = roomPhotos(r), n = ps.length;
      if(!box || n < 2) return;
      i = (i + n) % n; shot[r.key] = i;
      var old = box.querySelector('.rc-photo'), strip = box.querySelector('.rc-shots');
      if(!old || !strip){ drawRoom(); return; }
      var tmp = doc.createElement('div'); tmp.innerHTML = RI.RoomCard.photo(r, shotOpts(r, {})); var nu = tmp.firstElementChild;
      old.replaceWith(nu); RI.fillIcons(nu);
      if(keepSel){ var kb = nu.querySelector(keepSel); if(kb) kb.focus({preventScroll:true}); }
      if(!A.reduce) nu.querySelectorAll('img').forEach(function(img){ img.animate([{opacity:0}, {opacity:1}], {duration:220, easing:'ease-out'}); });
      strip.querySelectorAll('[data-shot]').forEach(function(b){ b.setAttribute('aria-pressed', +b.getAttribute('data-shot') === i); });
      strip.querySelector('.rc-shots-l span').textContent = '· ' + (i + 1) + ' of ' + n;
      var on = strip.querySelector('[data-shot="' + i + '"]'), row = strip.querySelector('.rc-shots-row');
      if(on && row){ var l = on.offsetLeft - row.offsetLeft; if(l < row.scrollLeft || l + on.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = l - (row.clientWidth - on.offsetWidth) / 2; }
      if(focusIt && on) on.focus({preventScroll:true});
    }
    /* Low end or High end in the free room: the buttons switch at once, the list fades in with that end's products */
    function drawEnd(){
      var box = view.querySelector('#px-open'), wb = box.querySelector('.wb'), r = est.rooms.filter(function(x){ return x.key === pick; })[0] || open;
      box.querySelectorAll('.rc-ends [data-end]').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-end') === end); });
      if(wb) RI.RoomCard.swapEl(wb, freeBuys(r));
    }
    var pf = A.priceFor(h), price = '$' + pf.amount;
    view.innerHTML = '<div class="app-wrap px-page">' + A.houseHead(h) +
      '<section class="price-s"><header class="ps-head"><div><p class="label">Your price by package' + (h.version > 1 ? ' · version ' + h.version : '') + '</p><h2>Three goals, one house</h2><p class="muted small">' + (function(){ var g = RI.regionOf(RI.stateOfHouse(h)); return g ? 'Priced with ' + RI.esc(g.name) + ' rates' + (zip ? ', ZIP ' + RI.esc(zip) : '') + '. ' : zip ? 'Priced for ZIP ' + RI.esc(zip) + '. ' : ''; })() + 'From ' + photoN + ' photos' + (Object.keys(h.sizes || {}).length ? ' and your room sizes' : '') + '.</p></div>' +
        (held.u + held.m ? '<span class="state state-partial">' + (held.u + held.m) + ' item' + (held.u + held.m > 1 ? 's' : '') + ' not confirmed yet</span>' : '<span class="state state-priced">Everything is confirmed</span>') + '</header>' +
        '<div class="seg pk-seg-m" role="group" aria-label="Goal"><span class="seg-thumb"></span>' + RI.PACKAGES.map(function(p){ return '<button type="button" data-goal="' + p.key + '" aria-pressed="' + (p.key === sel) + '">' + p.name + '</button>'; }).join('') + '</div>' +
        '<div class="pk-cards" data-scale="0,' + max + '" role="tablist" aria-label="Goal">' + RI.PACKAGES.map(function(p, i){
          return '<article class="pk-card' + (p.key === sel ? ' is-default' : '') + '" data-goal="' + p.key + '" role="tab" tabindex="0" aria-selected="' + (p.key === sel) + '" style="--i:' + i + '"><header><h3>' + p.name + (p.key === 'S' ? ' <span class="default">Default view</span>' : '') + '</h3><p>' + p.goal + '</p></header>' +
            '<p class="pk-range">' + RI.range(T[p.key].low, T[p.key].high) + '</p><div class="rl thick' + (held.u + held.m ? ' partial' : '') + '" data-low="' + T[p.key].low + '" data-high="' + T[p.key].high + '"></div>' +
            goalSum(p.key) + '</article>';
        }).join('') + '</div><div class="pk-axis" data-scale="0,' + max + '"><div class="axis" data-ticks="0,' + max / 2 + ',' + max + '"></div></div>' +
      '</section>' +
      '<div class="px-layout"><div class="px-sec">' +
        '<section class="hm" id="px-map" aria-live="polite">' + mapHtml() + '</section>' +
        '<div class="px-open-h"><p class="label">Room by room</p><h2>' + (paid ? 'Every room, in full' : 'One room in full, free') + '</h2></div>' +
        '<div class="rc-picker px-pick" id="px-pick" role="group" aria-label="Rooms">' + pickerHtml() + '</div><div id="px-open">' + roomView() + '</div></div>' +
        '<aside class="px-side px-pin" aria-label="Open the full presentation"><p class="label">The full presentation</p><h2>' + (paid ? 'Your presentation is open' : 'Open every room') + '</h2>' +
          '<ul><li>Every room with its photo and products</li><li>Switch goals, turn items on or off</li><li>Guidance on the roof, heating, water heater and panel</li><li>A PDF and a private link</li></ul>' +
          (paid ? '<a class="btn btn-primary btn-block px-btn" href="#/houses/' + h.id + '/presentation">Open presentation ' + RI.icon('arrow','i-sm i-arrow') + '</a>'
            : credit && pro ? '<button type="button" class="btn btn-primary btn-block px-btn" id="credit-open">Open full presentation</button><p class="small muted">' + A.proLeftText() + '</p>'
            : buy ? A.proOutHtml()
            : '<a class="btn btn-primary btn-block px-btn" href="#/houses/' + h.id + '/checkout" id="pay">Open the full presentation, ' + price + '</a><p class="px-promise">One payment for this house. Yours to keep. PDF and a private link included.' + (RI.OFFERS.priceIsSample ? ' <span class="state state-sample">Sample price</span>' : '') + '</p>' + (pf.note ? '<p class="small muted">' + RI.esc(pf.note) + '.</p>' : '') + (RI.devTools && RI.OFFERS.reminderEmail.on ? '<p class="xsmall muted">Team: one reminder email ' + RI.OFFERS.reminderEmail.days + ' days after the price is ready, if still locked. Then nothing more.</p>' : '')) +
          '<a class="textlink small" href="' + RI.url('sample/') + '" id="px-sample" target="_blank" rel="noopener">See a sample first ' + RI.icon('arrow','i-sm') + '</a>' +
          '<p class="xsmall muted">An estimate for planning.' + (pro ? '' : ' No subscription.') + '</p></aside></div>' +
      '<div class="tabs-s" role="tablist" aria-label="Details">' +
        '<button role="tab" aria-selected="true" data-tab="unk">What we could not confirm <span class="n">' + unk.length + '</span></button>' +
        '<button role="tab" aria-selected="false" data-tab="asm">What this estimate assumes</button>' +
        '<button role="tab" aria-selected="false" data-tab="dec">What each goal does</button>' +
        '<button role="tab" aria-selected="false" data-tab="ph">Photos <span class="n">' + photoN + '</span></button>' +
        '<button role="tab" aria-selected="false" data-tab="ver">Versions <span class="n">' + (1 + (h.history || []).filter(function(x){ return x.v < curV.v; }).length) + '</span></button></div>' +
      '<div class="tab-p" id="tab-unk">' + (unk.length ? '<p class="small muted">These lines are left out of every total and never shown as zero. Each one says what would settle it.</p><ul class="unk">' + unk.map(function(x){
          var fixPhotos = x[1].state === 'unverified', link = '#/houses/' + h.id + '/intake/' + (fixPhotos ? 'photos' : 'measurements');
          return '<li><span class="state ' + (fixPhotos ? 'state-unverified' : 'state-measure') + '">' + (fixPhotos ? 'Unverified' : 'Needs measurement') + '</span><span><b>' + x[0].name + ', ' + x[1].name.toLowerCase() + '</b><span class="small muted">' + RI.esc(x[1].fix) + ' would settle it.</span></span><a class="btn btn-secondary btn-sm" href="' + link + '" data-fix>' + (fixPhotos ? 'Add the photo' : 'Add the size') + '</a></li>';
        }).join('') + '</ul><p class="xsmall muted">Adding a photo or a size runs the house again. You get a new version; the old one is kept under Versions. ' + (RI.freeCorrections() === 1 ? 'One correction to this house is free.' : 'The first ' + RI.freeCorrections() + ' corrections to this house are free.') + '</p>' : '<p class="muted">Every line is priced. Nothing is missing.</p>') + '</div>' +
      /* What this estimate assumes (business model 2A, line 30, free: "major assumptions, exclusions, and areas
         requiring verification"). The Not included list is the paid report's own, so the two never disagree */
      '<div class="tab-p" id="tab-asm" hidden><p class="small muted">Free with every estimate. The full presentation adds the line by line detail.</p><div class="asm">' +
        '<div><h3>What we assume</h3><ul>' + RI.ASSUMPTIONS.map(function(x){ return '<li>' + RI.esc(x) + '</li>'; }).join('') + '</ul></div>' +
        '<div><h3>Not included</h3><ul>' + RI.NOT_INCLUDED.filter(function(x){ return x !== 'Items you turned off'; }).map(function(x){ return '<li>' + RI.esc(x) + '</li>'; }).join('') + '</ul></div>' +
        '<div><h3>Needs checking</h3><ul>' + (unk.length ? '<li><b>' + unk.length + ' line' + (unk.length === 1 ? '' : 's') + '</b> we could not confirm, in ' + RI.esc(unk.map(function(x){ return x[0].name; }).filter(function(n, i, a){ return a.indexOf(n) === i; }).join(', ')) + '. A photo or a size settles each one.</li>' : '<li>Every line is priced. Nothing is missing.</li>') +
          '<li>The roof, heating and cooling, water heater and electrical panel: guidance only. Have each one inspected.</li><li>Anything hidden behind walls or under floors.</li></ul></div>' +
      '</div></div>' +
      '<div class="tab-p" id="tab-ver" hidden>' + versionsHtml(h, curV) + '</div>' +
      '<div class="tab-p" id="tab-dec" hidden><p class="small muted">The same parts under three goals.</p><div class="scroll-x"><table class="dec"><thead><tr><th>Part</th>' + RI.PACKAGES.map(function(p){ return '<th>' + p.name + '</th>'; }).join('') + '</tr></thead><tbody>' +
        est.rooms.map(function(r){ return '<tr class="dec-room"><th colspan="4">' + r.name + '</th></tr>' + r.items.map(function(it){ return '<tr><td data-label="Part">' + RI.esc(it.name) + (RI.isHeld(it) ? ' <span class="state ' + (it.state === 'measure' ? 'state-measure' : 'state-unverified') + '">' + (it.state === 'measure' ? 'Needs measurement' : 'Unverified') + '</span>' : '') + '</td>' + ['E','S','P'].map(function(k){ var a = it.pk[k]; return '<td data-label="' + RI.PACKAGES.filter(function(p){ return p.key === k; })[0].name + '">' + (a ? RI.esc(a[0]) : '') + '</td>'; }).join('') + '</tr>'; }).join(''); }).join('') +
        '</tbody></table></div></div>' +
      '<div class="tab-p" id="tab-ph" hidden>' + A.photosByRoom(h) + '</div>' +
      '<p class="disc-line">' + RI.icon('info','i-sm') + 'This is an estimate for planning, never a contractor\'s bid. Lines we could not confirm are left out of the totals. A contractor still needs to see the house.</p>' +
      '</div>';
    RI.initRanges(view); RI.RoomCard.wire(view);
    view.querySelectorAll('.pk-card .rl').forEach(function(r, i){ r.classList.remove('drawn'); setTimeout(function(){ r.classList.add('drawn'); }, 250 + i * 220); });
    /* The goal switch changes the open room and the locked cards live */
    function setGoal(k){
      sel = k; view.querySelectorAll('.pk-card').forEach(function(c){ var on = c.getAttribute('data-goal') === k; c.classList.toggle('is-default', on); c.setAttribute('aria-selected', on); });
      var ms = view.querySelector('.pk-seg-m'); ms.querySelectorAll('[data-goal]').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-goal') === k); }); RI.syncSeg(ms);
      drawRoom('fade');
      var map = view.querySelector('#px-map'); map.innerHTML = mapHtml(); RI.fillIcons && RI.fillIcons(map); RI.syncSeg(map.querySelector('.hm-seg'));
      map.classList.remove('hm-flash'); void map.offsetWidth; map.classList.add('hm-flash');
    }
    view.querySelector('#px-map').addEventListener('click', function(e){
      var c = e.target.closest('.hm-seg [data-goal]'); if(c) setGoal(c.getAttribute('data-goal'));
      /* A locked room opens the same way as the main button: a credit when there is one, else checkout */
      if(e.target.closest('[data-goopen]')){
        if(pick !== open.key){ pick = open.key; drawRoom('room'); }
        var oh = view.querySelector('.px-open-h'), hh = oh.querySelector('h2');
        oh.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'});
        hh.setAttribute('tabindex', '-1'); hh.focus({preventScroll:true}); return;
      }
      var t = e.target.closest('.tz-more[href$="/checkout"]'); if(t && (credit || buy || !A.hasCheckout)){ e.preventDefault(); var b = view.querySelector('#credit-open') || view.querySelector('#pro-buy'); if(b) b.click(); }
    });
    RI.syncSeg(view.querySelector('.hm-seg'));
    /* The room buttons; a locked room's button opens with a credit when there is one, as the main button does */
    view.querySelector('#px-open').addEventListener('click', function(e){ var en = e.target.closest('[data-end]'); if(!en || en.getAttribute('data-end') === end) return; end = en.getAttribute('data-end'); drawEnd(); });
    view.querySelector('#px-pick').addEventListener('click', function(e){ var b = e.target.closest('[data-pick]'); if(b && b.getAttribute('data-pick') !== pick){ pick = b.getAttribute('data-pick'); drawRoom('room'); } });
    /* The room's photos: the strip, previous and next, the arrow keys on the strip, and full size */
    view.querySelector('#px-open').addEventListener('click', function(e){
      var sh = e.target.closest('[data-shot],[data-shot-step]'), r = est.rooms.filter(function(x){ return x.key === pick; })[0] || open;
      if(sh){ showShot(sh.hasAttribute('data-shot') ? +sh.getAttribute('data-shot') : (shot[r.key] || 0) + +sh.getAttribute('data-shot-step'), false, sh.classList.contains('rc-next') ? '.rc-next' : sh.classList.contains('rc-prev') ? '.rc-prev' : null); return; }
      var ph = e.target.closest('[data-ph]'); if(ph){ var kk = ph.getAttribute('data-ph').split('|'), pp = (h.photos[kk[0]] || []).filter(function(x){ return x.state === 'done'; })[+kk[1]]; if(pp) A.dialog(RI.esc(r.name), '<img class="plan-view" src="' + pp.src + '" alt="' + RI.esc(pp.name || r.name) + '">', {wide:true}); }
    });
    view.querySelector('#px-open').addEventListener('keydown', function(e){
      var b = e.target.closest && e.target.closest('.rc-shot'); if(!b || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault(); showShot(+b.getAttribute('data-shot') + (e.key === 'ArrowRight' ? 1 : -1), true);
    });
    view.querySelector('#px-open').addEventListener('click', function(e){ if(e.target.closest('[data-credit],[data-probuy]')){ var b = view.querySelector('#credit-open') || view.querySelector('#pro-buy'); if(b) b.click(); } });
    view.querySelector('.pk-cards').addEventListener('click', function(e){ var c = e.target.closest('[data-goal]'); if(c) setGoal(c.getAttribute('data-goal')); });
    view.querySelector('.pk-seg-m').addEventListener('click', function(e){ var c = e.target.closest('[data-goal]'); if(c) setGoal(c.getAttribute('data-goal')); });
    RI.syncSeg(view.querySelector('.pk-seg-m'));
    view.querySelector('.pk-cards').addEventListener('keydown', function(e){ if((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-goal]')){ e.preventDefault(); setGoal(e.target.closest('[data-goal]').getAttribute('data-goal')); } });
    var sm = view.querySelector('#px-sample'); if(sm) sm.addEventListener('click', function(){ RI.track('sample_opened_from_price', {house:h.id}); });
    var pay = view.querySelector('#pay');
    var tabs = view.querySelectorAll('.tabs-s [data-tab]');
    tabs.forEach(function(t){ t.addEventListener('click', function(){ tabs.forEach(function(x){ x.setAttribute('aria-selected', x === t); }); ['unk','asm','dec','ph','ver'].forEach(function(k){ view.querySelector('#tab-' + k).hidden = k !== t.getAttribute('data-tab'); }); }); });
    view.querySelector('.tabs-s').addEventListener('keydown', function(e){ if(e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; var arr = [].slice.call(tabs), i = arr.indexOf(doc.activeElement); if(i < 0) return; var n = arr[(i + (e.key === 'ArrowRight' ? 1 : arr.length - 1)) % arr.length]; n.focus(); n.click(); });
    A.fitTabs(view.querySelector('.tabs-s'));
    /* An older version: its date, what it was based on and its three goals, read only */
    view.querySelector('#tab-ver').addEventListener('click', function(e){
      var b = e.target.closest('[data-ver]'); if(!b) return;
      var v = +b.getAttribute('data-ver'), x = (h.history || []).filter(function(y){ return y.v === v; })[0]; if(!x) return;
      var rg = function(k){ if(x[k]) return x[k]; if(x.f) return [Math.round(curV[k][0] * x.f / 10) * 10, Math.round(curV[k][1] * x.f / 10) * 10]; return null; };
      A.dialog('Version ' + v + ', ' + A.date(x.at), '<p class="small muted">Read only. This is how the house was priced then' + (x.photos != null ? ', from ' + x.photos + ' photos' : '') + '.</p><dl class="ver-dl">' + RI.PACKAGES.map(function(p){ var r = rg(p.key); return '<div><dt>' + p.name + '</dt><dd class="range-txt">' + (r ? RI.range(r[0], r[1]) : 'Not kept') + '</dd></div>'; }).join('') + '</dl><div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-secondary" data-dlg-close>Close</button></div>');
    });
    var pb = view.querySelector('#pro-buy'); if(pb) pb.addEventListener('click', function(){ A.proBuy(h); });
    var to = view.querySelector('#credit-open'); if(to) to.addEventListener('click', function(){ A.proSpend(h); RI.toast('Opened. ' + A.proLeftText() + '.'); A.go('#/houses/' + h.id + '/presentation'); });
    if(!A.hasCheckout){ if(pay){ pay.removeAttribute('href'); pay.setAttribute('aria-disabled', 'true'); pay.classList.add('is-off'); pay.textContent = 'The presentation arrives in milestone 4'; } }
  }

  A.route('/houses/:id', function(view, p){
    var h = A.get(p.id); if(!h){ view.innerHTML = A.notFound(); return; }
    var s = A.status(h);
    if(s === 'draft') draft(view, h);
    else if(s === 'ready' || s === 'open') ready(view, h);
    else working(view, h);
  }, {nav:'houses'});
})();
