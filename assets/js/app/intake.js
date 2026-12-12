/* App: the intake. Two screens (change 6, 19 Nov brief): Tell us about the home, then Rooms and photos with submit.
   Fields follow the draft field list (Developer Knowledge Guide p. 28, APP_FLOW 6.2), waiting for Sam's OK.
   Upload rules follow SECURITY 7 and the guide p. 29: types, limits, duplicates, quality flags, consent. */
(function(){
  var RI = window.RI, A = RI.App, doc = document;
  /* Two screens. Sizes and notes sit on the room card; the photo rights tick is asked once, on the first upload;
     the estimate tick is asked when you submit. The listing link and remarks are gone (Sam, video 1). */
  var STEPS = [['house','Tell us about the home'],['rooms','Rooms and photos']];
  var OLD = {remarks:'rooms', consent:'rooms', photos:'rooms', measurements:'rooms', review:'rooms'}; /* older drafts and links */
  var LAST = STEPS.length - 1;
  /* Team only: a mixed set of real room photos for the bulk upload demo, named the way a phone names them. Most come from
     one dated house (the Coolidge Street house, like the kitchen photos), so the set reads as one home; credits in CREDITS.md.
     Each carries the room it shows, so the pretend reading sorts them the same way every time ('?' = not sure on purpose). */
  /* demoFinds (Nov 30): the work and items each sample photo shows, with where in the photo (left, top, width, height
     in %) when we drew it, for the reading's Found line and Check what we found (findings.js) */
  var SAMPLE_BULK = [['kitchen-dated.jpg','kitchen',['sink','cabinets','stove'],[['k1',[8,44,70,33]],['k2',[9,39,70,9]],['k3',[25,33,22,12]],['k4',[17,24,63,17]],['k5',[0,62,70,38]]]],
    ['rooms/kitchen-fridge-wall.jpg','kitchen',['cabinets','countertop','refrigerator'],[['k1',[0,0,37,100]],['k2',[0,52,54,17]]]],
    ['kitchen-dated-wide.jpg','kitchen',['oven','cabinets','tile floor'],[['k6',[20,0,36,11]],['w1-kitchen',[36,2,38,52]]]],
    ['rooms/living-arches.jpg','living',['archway','wood floor'],[['l1'],['w1-living'],['w3-living']]],['rooms/living-stair-wall.jpg','hallway',['staircase','window','wood floor'],[['hw2'],['w2-hallway']]],
    ['rooms/bedroom-front.jpg','bedrooms',['ceiling light','window','wood floor'],[['b1'],['w1-bedrooms'],['w2-bedrooms'],['w3-bedrooms']]],['rooms/bedroom-closet.jpg','bedrooms',['closet door','window'],[['b2'],['b1'],['w1-bedrooms'],['w2-bedrooms'],['w3-bedrooms']]],['rooms/bedroom-back.jpg','bedrooms',['window','wood floor'],[['b1'],['w1-bedrooms'],['w2-bedrooms'],['w3-bedrooms']]],
    ['rooms/bath-pedestal.jpg','hallbath',['sink','bathtub'],[['h2'],['h3'],['w2-hallbath'],['w3-hallbath']]],['rooms/bath-tub.jpg','hallbath',['bathtub','sink','tile walls'],[['h1'],['w1-hallbath']]],
    ['rooms/basement-finished.jpg','basement',['fireplace','wood floor'],[['s1'],['s2'],['w1-basement'],['w3-basement']]],['rooms/basement-utility.jpg','basement',['shelving','water heater','washer and dryer'],[['w2-basement']]],
    ['rooms/exterior-front.jpg','exterior',['house','front walk','lawn'],[['x1'],['x2']]],['rooms/stairs.jpg','?',['stairs'],[]]];
  var MAX_MB = 25, MAX_PHOTOS = 150, MAX_PLAN_KEEP = 1.5;            /* SECURITY 7; plan size kept in this demo */
  var TYPES_OK = /\.(jpe?g|png|webp|heic|heif)$/i;
  var RIGHTS = {version:'Draft 1, November 2026', text:'I took these photos or have the right to use them.'};
  /* Asked at Submit with the estimate statement (Sam, Dec 2026): the photos are theirs and break no copyright.
     Wording is a draft for Sam or his lawyer to confirm */
  var OWN = {version:'Draft 1, December 2026', text:'These are my photos, or I have permission to use them. They do not break anyone\'s copyright.'};
  var DISC = {version:'Draft 1, November 2026', text:'I understand this is an estimate for planning, based on the photos and facts I gave. It is not an inspection or a contractor\'s bid.'};

  /* ---------- Reading a photo: shrink it, and measure size, sharpness and a small fingerprint ---------- */
  function gray(ctx, w, h){ var d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for(var i = 0; i < w * h; i++) g[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114; return g; }
  A.shrink = function(file){
    return new Promise(function(ok, bad){
      var r = new FileReader();
      r.onload = function(){
        var img = new Image();
        img.onload = function(){
          var m = 520, s = Math.min(1, m / Math.max(img.width, img.height)), c = doc.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          /* Difference hash on 9 by 8 gray pixels: near duplicates differ in only a few bits */
          var hc = doc.createElement('canvas'); hc.width = 90; hc.height = 80; var hx = hc.getContext('2d'); hx.imageSmoothingQuality = 'high'; hx.drawImage(img, 0, 0, 90, 80);
          var big = gray(hx, 90, 80), hg = new Float32Array(72);
          for(var by = 0; by < 8; by++) for(var bx2 = 0; bx2 < 9; bx2++){ var acc = 0; for(var yy0 = 0; yy0 < 10; yy0++) for(var xx0 = 0; xx0 < 10; xx0++) acc += big[(by * 10 + yy0) * 90 + bx2 * 10 + xx0]; hg[by * 9 + bx2] = acc / 100; }
          var hash = ''; for(var y = 0; y < 8; y++) for(var x = 0; x < 8; x++) hash += hg[y * 9 + x] > hg[y * 9 + x + 1] ? '1' : '0';
          /* Sharpness: variance of a Laplacian on a 96 px copy. Low variance means likely blurry */
          var bc = doc.createElement('canvas'), bw = 96, bh = Math.max(8, Math.round(96 * img.height / img.width)); bc.width = bw; bc.height = bh; var bx = bc.getContext('2d'); bx.drawImage(img, 0, 0, bw, bh);
          var bg = gray(bx, bw, bh), sum = 0, sq = 0, n = 0;
          for(var yy = 1; yy < bh - 1; yy++) for(var xx = 1; xx < bw - 1; xx++){ var i2 = yy * bw + xx, l = 4 * bg[i2] - bg[i2 - 1] - bg[i2 + 1] - bg[i2 - bw] - bg[i2 + bw]; sum += l; sq += l * l; n++; }
          var vari = sq / n - Math.pow(sum / n, 2);
          ok({src:c.toDataURL('image/jpeg', .72), w:img.width, h:img.height, hash:hash, sharp:Math.round(vari)});
        };
        img.onerror = bad; img.src = r.result;
      };
      r.onerror = bad; r.readAsDataURL(file);
    });
  };
  /* HEIC is accepted, but this browser cannot draw it: the product converts it on the server */
  function heicThumb(name){
    var c = doc.createElement('canvas'); c.width = 320; c.height = 240; var x = c.getContext('2d');
    x.fillStyle = '#EDE6DA'; x.fillRect(0, 0, 320, 240); x.strokeStyle = '#B9AC9A'; x.lineWidth = 2; x.strokeRect(14, 14, 292, 212);
    x.fillStyle = '#203B38'; x.font = '600 40px sans-serif'; x.textAlign = 'center'; x.fillText('HEIC', 160, 118);
    x.fillStyle = '#655F58'; x.font = '15px sans-serif'; x.fillText(name.length > 28 ? name.slice(0, 26) + '…' : name, 160, 150); x.fillText('Converted to JPG in the product', 160, 176);
    return c.toDataURL('image/jpeg', .8);
  }
  function hamming(a, b){ var d = 0; for(var i = 0; i < a.length; i++) if(a[i] !== b[i]) d++; return d; }
  var FLAG = {small:'Too small', blurry:'Blurry', near:'Similar', heic:'HEIC'};

  /* ---------- Layout, stepper, saving ---------- */
  var lastAt = null;
  /* A few words per step about where this house stands */
  var STEP_ICON = {house:'house', rooms:'camera'};
  /* While the photos are read (Nov 30): the step bar counts only what the board has shown (set by stepRooms) */
  var metaLive = null;
  function stepMeta(h, k){
    var f = h.facts || {};
    if(k === 'house') return f.sqft ? [f.year ? 'Built ' + f.year : '', (+f.sqft).toLocaleString('en-US') + ' sq ft'].filter(Boolean).join(' · ') : 'Address, size, rooms';
    if(k === 'rooms'){ var lv = metaLive && metaLive(); if(lv) return lv; var rooms = A.roomsFor(h).filter(function(r){ return r[0] !== 'other'; }), n = A.photoCount(h); return n ? n + ' photo' + (n === 1 ? '' : 's') + ' · ' + rooms.filter(function(r){ return A.photoCount(h, r[0]); }).length + ' of ' + rooms.length + ' rooms' : 'A photo of each room'; }
    return '';
  }
  function metaRefresh(h){ doc.querySelectorAll('.wz-m[data-k]').forEach(function(m){ m.textContent = stepMeta(h, m.getAttribute('data-k')); }); }
  function layout(view, h, step){
    metaLive = null;
    var at = STEPS.findIndex(function(s){ return s[0] === step; });
    var reach = Math.max(at, STEPS.findIndex(function(s){ return s[0] === (h.step || 'house'); }));
    view.innerHTML = '<div class="wiz' + (at === LAST ? ' wiz-wide' : '') + (step === 'house' ? ' wiz-house' : '') + '">' +
      /* The step bar: each step names itself and says, in a few words, where this house stands on it */
      '<div class="wiz-top"><nav class="wz" aria-label="Intake steps"><ol>' + STEPS.map(function(s, i){
        var state = i < at ? 'done' : i === at ? 'cur' : (i <= reach ? 'open' : 'todo');
        var mark = i < at ? RI.icon('check','i-sm') : i === at ? RI.icon(STEP_ICON[s[0]],'i-sm') : '<b>' + (i + 1) + '</b>';
        var inner = '<span class="wz-ic">' + mark + '</span><span class="wz-t"><small>Screen ' + (i + 1) + ' of ' + STEPS.length + '</small><b>' + s[1] + '</b><em class="wz-m" data-k="' + s[0] + '">' + stepMeta(h, s[0]) + '</em></span>';
        var label = 'Screen ' + (i + 1) + ', ' + s[1] + (state === 'done' ? ', done' : '');
        return '<li class="' + state + '">' + (state !== 'todo' && i !== at ? '<a class="wz-s" href="#/houses/' + h.id + '/intake/' + s[0] + '" aria-label="' + label + '" title="' + s[1] + '">' + inner + '</a>' : '<span class="wz-s"' + (i === at ? ' aria-current="step"' : ' aria-disabled="true"') + ' title="' + s[1] + '">' + inner + '</span>') + '</li>';
      }).join('') + '</ol>' +
        /* Phones: where you are and what is next, over a four-part bar */
        '<div class="wz-mob"><div class="wzm-row"><span class="wzm-ic">' + RI.icon(STEP_ICON[STEPS[at][0]],'i-sm') + '</span><span class="wzm-t"><small>Screen ' + (at + 1) + ' of ' + STEPS.length + '</small><b>' + STEPS[at][1] + '</b></span><span class="wzm-next">' + (at === LAST ? 'Then submit' : 'Next: ' + STEPS[at + 1][1]) + '</span></div>' +
        '<div class="wzm-bar">' + STEPS.map(function(s, i){ var st = i < at ? 'done' : i === at ? 'cur' : (i <= reach ? 'open' : 'todo'), lab = 'Step ' + (i + 1) + ', ' + s[1] + (st === 'done' ? ', done' : st === 'cur' ? ', current' : ''); return (st === 'done' || st === 'open') ? '<a class="' + st + '" href="#/houses/' + h.id + '/intake/' + s[0] + '" aria-label="' + lab + '"><i></i></a>' : '<span class="' + st + '" aria-label="' + lab + '"' + (st === 'cur' ? ' aria-current="step"' : '') + '><i></i></span>'; }).join('') + '</div></div>' +
      '</nav></div>' +
      '<div class="wiz-grid"><div class="wiz-main" id="wiz-main"></div><aside class="wiz-side" id="wiz-side" aria-label="Your house so far"></aside></div>' +
      /* The action dock: how far along, where you are, that it saves; then Back and Continue together */
      (function(){
        var C = 2 * Math.PI * 16, from = (lastAt != null ? lastAt + 1 : at + 1) / STEPS.length, to = (at + 1) / STEPS.length, nx = at === LAST ? null : STEPS[at + 1][1];
        return '<div class="wiz-bar' + (at === LAST ? ' is-last' : '') + '" role="region" aria-label="Step actions"><div class="wiz-bar-in"><div class="wb-dock">' +
          '<div class="wb-status"><span class="wb-ring" aria-hidden="true"><svg viewBox="0 0 40 40"><circle class="t" cx="20" cy="20" r="16"/><circle class="v" cx="20" cy="20" r="16" style="stroke-dasharray:' + C.toFixed(1) + ';--o0:' + (C * (1 - from)).toFixed(1) + ';--o1:' + (C * (1 - to)).toFixed(1) + '"/></svg><span><b>' + (at + 1) + '</b>/' + STEPS.length + '</span></span>' +
            '<span class="wb-txt"><span class="wb-name">' + (at === LAST ? '<span id="sub-sum" aria-live="polite"></span>' : '<span class="sr">Screen ' + (at + 1) + ' of ' + STEPS.length + ': </span>' + STEPS[at][1]) + '</span><span class="saved" id="saved" aria-live="polite">' + RI.icon('check','i-sm') + 'Saved as you go</span></span></div>' +
          '<div class="wb-acts">' +
            (at > 0 ? '<a class="wb-back" href="#/houses/' + h.id + '/intake/' + STEPS[at - 1][0] + '" aria-label="Back to ' + STEPS[at - 1][1].toLowerCase() + '">' + RI.icon('arrow','i-sm flip') + '<span>Back</span></a>' : '<a class="wb-back" href="#/houses" aria-label="Cancel and go to my houses"><span>Cancel</span>' + RI.icon('x','i-sm wb-x') + '</a>') +
            (at === LAST ? '<a class="btn btn-secondary wb-draft" href="#/houses" id="save-draft">Save draft</a>' : '') +
            '<button type="button" class="btn btn-primary wb-next" id="next">' + (at === LAST ? '<span>Submit my house</span>' + RI.icon('check','i-sm') : '<span>Continue<span class="wb-to"> to ' + nx.toLowerCase() + '</span></span>' + RI.icon('arrow','i-sm i-arrow')) + '</button>' +
          '</div></div></div></div>';
      })() + '</div>';
    lastAt = at;
    var exit = doc.getElementById('focus-exit');
    if(exit) exit.innerHTML = '<a class="exit-btn" href="#/houses" aria-label="Save and exit to my houses"><span class="eb-l">Save and exit</span><span class="eb-s" aria-hidden="true">Save &amp; exit</span>' + RI.icon('exit','i-sm') + '</a>';
    side(h);
    return view.querySelector('#wiz-main');
  }
  var savedT;
  function saved(h){
    if(!A.put(h)) return; side(h); metaRefresh(h);
    var el = doc.getElementById('saved'); if(!el) return;
    el.innerHTML = '<span class="saving"></span>Saving'; clearTimeout(savedT);
    savedT = setTimeout(function(){ el.innerHTML = RI.icon('check','i-sm') + 'Saved just now'; el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh'); }, 450);
  }
  function side(h){
    var s = doc.getElementById('wiz-side'); if(!s) return;
    var f = h.facts || {}, rooms = A.roomsFor(h);
    s.innerHTML = '<div class="side-house">' + (f.sqft ? '<div class="sh-draw">' + A.drawing(A.illus(h)) + '</div>' : '<div class="sh-draw sh-empty">' + RI.icon('house','i-lg') + '</div>') +
      '<p class="label">Your house so far</p><h2>' + RI.esc(A.addr(h)) + '</h2><p class="small muted">' + RI.esc(A.place(h)) + '</p>' +
      (A.factsLine(h) ? '<p class="small">' + A.factsLine(h) + '</p>' : '') +
      '<ul class="sh-rooms">' + sideRooms(h, rooms) + '</ul>' +
      (h.client ? '<p class="xsmall muted">Client: ' + RI.esc(h.client) + '</p>' : '') + '</div>';
    RI.fillIcons(s);
  }
  /* The side list groups bedrooms and baths: "Bedrooms, 2 of 3 with photos" */
  function sideRooms(h, rooms){
    var seen = {}, out = '';
    rooms.forEach(function(r){
      if(r[0] === 'other') return; var g = r[2] || r[0];
      var grp = rooms.filter(function(x){ return (x[2] || x[0]) === g; });
      if(grp.length > 1){ if(seen[g]) return; seen[g] = 1;
        var with_ = grp.filter(function(x){ return A.photoCount(h, x[0]); }).length, okg = with_ === grp.length;
        out += '<li class="' + (okg ? 'ok' : '') + '">' + RI.icon(okg ? 'check' : 'camera','i-sm') + '<span>' + grp[0][1].replace(/ 1$/, 's') + ' <span class="xsmall muted">' + with_ + ' of ' + grp.length + '</span></span><b>' + A.groupCount(h, g) + '</b></li>'; return; }
      var n = A.photoCount(h, r[0]); out += '<li class="' + (n ? 'ok' : '') + '">' + RI.icon(n ? 'check' : 'camera','i-sm') + '<span>' + r[1] + '</span><b>' + n + '</b></li>';
    });
    return out;
  }
  function stepper(id, label, val, min, max, help){
    return '<div class="field"><span class="flabel" id="' + id + '-l">' + label + '</span><div class="stepper-n" role="group" aria-labelledby="' + id + '-l"><button type="button" data-dec="' + id + '" aria-label="Fewer">' + RI.icon('minus','i-sm') + '</button><output id="' + id + '" data-min="' + min + '" data-max="' + max + '" aria-live="polite">' + val + '</output><button type="button" data-inc="' + id + '" aria-label="More"><span aria-hidden="true">+</span></button></div>' + (help ? '<span class="help">' + help + '</span>' : '') + '</div>';
  }
  function seg(name, opts, cur){ return '<div class="seg-pick" role="radiogroup">' + opts.map(function(o){ return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (cur === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div>'; }

  /* ---------- Step 1 pieces: section cards, counters and small drawings ---------- */
  var IC = {
    bed:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 25V8M4 20h24v5M28 20v-3.5a3.5 3.5 0 0 0-3.5-3.5H14v7"/><circle cx="9" cy="15.5" r="2.2"/></svg>',
    bath:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16h24v2.5A6.5 6.5 0 0 1 21.5 25h-11A6.5 6.5 0 0 1 4 18.5V16zM7 16V8.5a2.5 2.5 0 0 1 4.6-1.4M10 25l-1.5 2.5M22 25l1.5 2.5"/></svg>',
    half:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15h20a10 7 0 0 1-20 0zM16 15V8h5M13 27h6M16 22v5"/></svg>'
  };
  function card(key, n, title, sub, req, body){
    return '<section class="hs-card" id="sec-' + key + '" aria-labelledby="sec-' + key + '-h" style="--d:' + (n - 1) + '"><header class="hs-h"><span class="hs-n" aria-hidden="true"><b>' + n + '</b>' + RI.icon('check','i-sm') + '</span><div><h2 id="sec-' + key + '-h">' + title + '</h2><p class="small muted">' + sub + '</p></div>' + (req ? '<span class="hs-req">Required</span>' : '') + '</header><div class="hs-b">' + body + '</div></section>';
  }
  function counter(id, label, icon, val, min, max){
    return '<div class="cnt"><span class="cnt-ic" aria-hidden="true">' + icon + '</span><span class="cnt-l" id="' + id + '-l">' + label + '</span><div class="stepper-n" role="group" aria-labelledby="' + id + '-l"><button type="button" data-dec="' + id + '" aria-label="Fewer ' + label.toLowerCase() + '">' + RI.icon('minus','i-sm') + '</button><output id="' + id + '" data-min="' + min + '" data-max="' + max + '" aria-live="polite">' + val + '</output><button type="button" data-inc="' + id + '" aria-label="More ' + label.toLowerCase() + '"><span aria-hidden="true">+</span></button></div></div>';
  }
  function storyIcon(n){
    var fh = 7, base = 40, top = base - fh * n, out = '<svg viewBox="0 0 44 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">';
    out += '<path d="M8 ' + top + 'L22 ' + (top - 8) + 'L36 ' + top + '"/><rect x="11" y="' + top + '" width="22" height="' + (fh * n) + '"/>';
    for(var i = 0; i < n; i++){ var y = top + i * fh + 2.2; out += '<rect class="w" x="14.5" y="' + y + '" width="4" height="3"/><rect class="w" x="25.5" y="' + y + '" width="4" height="3"/>'; }
    return out + '<path d="M4 40h36"/></svg>';
  }
  function bsIcon(k){
    var b = '<svg viewBox="0 0 56 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M11 12L28 3l17 9"/><rect x="14" y="12" width="28" height="11"/>';
    if(k === 'none') b += '<path class="slab" d="M12 25h32"/>';
    if(k === 'unfinished') b += '<rect x="14" y="25" width="28" height="13" stroke-dasharray="2.5 2.5"/>';
    if(k === 'partly') b += '<rect class="fill" x="14" y="25" width="14" height="13" stroke="none"/><rect x="14" y="25" width="28" height="13"/>';
    if(k === 'finished') b += '<rect class="fill" x="14" y="25" width="28" height="13"/>';
    return b + '<path class="ground" d="M2 23.5h52"/></svg>';
  }

  /* ---------- Step 1: the house, in two parts (Sam, Dec 8 C5; user, Dec 12): Outside, then Inside. Each part fits one screen
     beside a drawing of the house that follows every answer; More details opens in a side panel so the page never grows ---------- */
  var housePart = 1;
  function storyMini(n){
    var fh = {1:9, 2:7, 3:5.5, 4:4.5}[n], top = 25 - n * fh, out = '<svg class="hp-sic" viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">';
    out += '<path d="M4 ' + top + 'L14 ' + (top - 6) + 'L24 ' + top + '"/><rect x="7" y="' + top + '" width="14" height="' + (n * fh) + '"/>';
    for(var i = 1; i < n; i++) out += '<path d="M7 ' + (top + i * fh) + 'h14"/>';
    return out + '<path d="M2 25h24"/></svg>';
  }
  /* Rooms per floor for the drawing (top floor first): kitchen, living and half baths downstairs; bedrooms and full baths upstairs */
  function houseFloors(f){
    var S = +f.stories || 1, g = S - 1, fl = [], i;
    for(i = 0; i < S; i++) fl.push([]);
    fl[g].push(['Kitchen','']); fl[g].push(['Living','']);
    for(i = 0; i < (+f.halfBaths || 0); i++) fl[g].push(['½ bath','half']);
    var up = []; for(i = 0; i < (+f.beds || 0); i++) up.push(['Bed','bed']); for(i = 0; i < (+f.baths || 0); i++) up.push(['Bath','bath']);
    up.forEach(function(r, k){ fl[S === 1 ? g : (k % (S - 1))].push(r); });
    return fl;
  }
  /* The drawing: a front view on Outside (windows, door, the size as a dimension line), a cut through the house on Inside (rooms) */
  function houseArt(svg, f, part, seen){
    var G = 200, S = +f.stories || 1, fh = S === 1 ? 66 : S === 2 ? 52 : S === 3 ? 40 : 32, x0 = 78, x1 = 322, w = x1 - x0, top = G - S * fh, peak = top - 34, bh = 38, bs = f.basement || 'finished', o = '', fresh = {};
    function T(x, y, t, c){ return '<text class="' + (c || 'd-txt') + '" x="' + x + '" y="' + y + '">' + t + '</text>'; }
    o += '<line class="d-ground" x1="' + (x0 - 44) + '" y1="' + G + '" x2="' + (x1 + 44) + '" y2="' + G + '"/>';
    for(var hx = x0 - 40; hx < x1 + 44; hx += 12){ if(hx > x0 - 4 && hx < x1 + 4 && bs !== 'none') continue; o += '<line class="d-hatch" x1="' + hx + '" y1="' + (G + 1) + '" x2="' + (hx - 7) + '" y2="' + (G + 8) + '"/>'; }
    if(bs !== 'none'){
      if(bs === 'finished') o += '<rect class="d-fill" x="' + x0 + '" y="' + G + '" width="' + w + '" height="' + bh + '"/>';
      if(bs === 'partly') o += '<rect class="d-fill" x="' + x0 + '" y="' + G + '" width="' + (w / 2) + '" height="' + bh + '"/>';
      o += '<rect class="' + (bs === 'unfinished' ? 'd-dash' : 'd-line') + '" x="' + x0 + '" y="' + G + '" width="' + w + '" height="' + bh + '"/>';
      if(part === 2) o += T(200, G + bh / 2 + 1, {finished:'Finished basement', partly:'Partly finished basement', unfinished:'Unfinished basement'}[bs]);
    } else { o += '<rect class="d-line" x="' + (x0 - 4) + '" y="' + G + '" width="' + (w + 8) + '" height="6"/>'; if(part === 2) o += T(200, G + 20, 'No basement, slab or crawl space', 'd-sm'); }
    o += '<rect class="d-wall" x="' + x0 + '" y="' + top + '" width="' + w + '" height="' + (S * fh) + '"/>';
    o += '<polyline class="d-line" points="' + (x0 - 16) + ',' + top + ' 200,' + peak + ' ' + (x1 + 16) + ',' + top + '"/>';
    var ry = function(x){ return (peak + ((x - 200) / (x1 + 16 - 200)) * (top - peak)).toFixed(1); };
    o += '<polyline class="d-line" points="262,' + ry(262) + ' 262,' + (peak + 4) + ' 276,' + (peak + 4) + ' 276,' + ry(276) + '"/>';
    for(var i = 1; i < S; i++) o += '<line class="d-thin" x1="' + x0 + '" y1="' + (top + i * fh) + '" x2="' + x1 + '" y2="' + (top + i * fh) + '"/>';
    if(part === 1){
      for(var fl = 0; fl < S; fl++){ var fy = top + fl * fh, wh = Math.min(22, fh - 18), wy = fy + (fh - wh) / 2 - 2, ground = fl === S - 1;
        [0.18, 0.42, 0.78].forEach(function(p, j){ var cx = x0 + w * p;
          if(ground && j === 1){ var dh = Math.min(34, fh - 8); o += '<rect class="d-wall" x="' + (cx - 9) + '" y="' + (fy + fh - dh) + '" width="18" height="' + dh + '"/>'; return; }
          o += '<rect class="d-win" x="' + (cx - 14) + '" y="' + wy + '" width="28" height="' + wh + '"/><line class="d-thin" x1="' + cx + '" y1="' + wy + '" x2="' + cx + '" y2="' + (wy + wh) + '"/>'; }); }
      var dy = bs === 'none' ? G + 24 : G + bh + 16, lab = +f.sqft ? (+f.sqft).toLocaleString('en-US') + ' sq ft' : 'Size?';
      o += '<g class="d-dim"><line x1="' + x0 + '" y1="' + dy + '" x2="' + x1 + '" y2="' + dy + '"/><line x1="' + x0 + '" y1="' + (dy - 5) + '" x2="' + x0 + '" y2="' + (dy + 5) + '"/><line x1="' + x1 + '" y1="' + (dy - 5) + '" x2="' + x1 + '" y2="' + (dy + 5) + '"/><rect x="152" y="' + (dy - 8) + '" width="96" height="16"/>' + T(200, dy + 4, lab, '') + '</g>';
      var yr = +f.year; if(yr >= 1800 && yr <= new Date().getFullYear()) o += '<g class="d-dim"><rect x="' + (x0 - 6) + '" y="' + (peak - 4) + '" width="74" height="16"/>' + T(x0 + 31, peak + 8, 'Built ' + yr, '') + '</g>';
    } else {
      houseFloors(f).forEach(function(rooms, fi){ var fy = top + fi * fh, cw = w / Math.max(rooms.length, 1);
        if(!rooms.length){ o += T(200, fy + fh / 2, 'Open space', 'd-sm'); return; }
        rooms.forEach(function(r, ri){ var cx = x0 + ri * cw, key = fi + ':' + ri + ':' + r[0], lab = r[0]; fresh[key] = 1;
          if(ri > 0) o += '<line class="d-thin" x1="' + cx + '" y1="' + fy + '" x2="' + cx + '" y2="' + (fy + fh) + '"/>';
          if(cw < 40) lab = {'Kitchen':'Kit.', 'Living':'Liv.', '½ bath':'½'}[lab] || lab; if(cw < 26) lab = lab.charAt(0);
          o += '<g' + (seen && !seen[key] ? ' class="d-new"' : '') + '><rect class="d-cell ' + r[1] + '" x="' + (cx + 2) + '" y="' + (fy + 2) + '" width="' + (cw - 4) + '" height="' + (fh - 4) + '"/>' + T(cx + cw / 2, fy + fh / 2, lab) + '</g>'; }); });
    }
    svg.innerHTML = o;
    try { var bb = svg.getBBox(); if(bb.width) svg.setAttribute('viewBox', [bb.x - 10, bb.y - 8, bb.width + 20, bb.height + 16].map(function(n){ return n.toFixed(1); }).join(' ')); } catch(e){}
    return fresh;
  }
  function stepHouse(main, h){
    var f = h.facts, a = h.addr; f.more = f.more || {}; var m = f.more;
    if(!f.propertyType) f.propertyType = 'single-family';
    if(!f.stories) f.stories = 1;
    if(f.beds == null) f.beds = 3; if(!f.baths) f.baths = 1; if(f.halfBaths == null) f.halfBaths = 0;
    var floors = ['Carpet','Hardwood','Vinyl','Tile','Laminate'];
    var bs = f.basement || 'finished'; f.basement = bs;
    function tab(n, t){ return '<button type="button" class="hp-tab" id="hp-t' + n + '" role="tab" aria-controls="hp-p' + n + '" data-part="' + n + '"><span class="hp-num" aria-hidden="true"><b>' + n + '</b>' + RI.icon('check','i-sm') + '</span><span class="hp-tt"><span class="hp-pt">Part ' + n + ' of 2</span><b>' + t + '</b><small id="hp-sum' + n + '"></small></span></button>'; }
    function row(id, label, sub, icon, val, min, max){
      return '<div class="hp-cnt"><span class="hp-ric" aria-hidden="true">' + icon + '</span><span class="hp-cl" id="' + id + '-l"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><div class="stepper-n" role="group" aria-labelledby="' + id + '-l"><button type="button" data-dec="' + id + '" aria-label="Fewer ' + label.toLowerCase() + '">' + RI.icon('minus','i-sm') + '</button><output id="' + id + '" data-min="' + min + '" data-max="' + max + '" aria-live="polite">' + val + '</output><button type="button" data-inc="' + id + '" aria-label="More ' + label.toLowerCase() + '"><span aria-hidden="true">+</span></button></div></div>';
    }
    main.innerHTML = '<header class="wiz-head"><p class="label">Screen 1 of 2</p><h1>Tell us about the home</h1><p class="muted">Two short parts. Watch the house take shape.</p></header>' +
      '<form class="hp" id="f" novalidate>' +
      '<div class="hp-tabs" role="tablist" aria-label="Parts of this screen">' + tab(1, 'Outside') + tab(2, 'Inside') + '</div>' +
      '<div class="hp-body">' +
        '<div class="hp-art" aria-hidden="true"><p class="hp-tag" id="hp-tag"></p><svg class="hp-svg" id="hp-svg" viewBox="0 0 400 290" preserveAspectRatio="xMidYMid meet"></svg><p class="hp-cap" id="hp-cap"></p></div>' +
        '<div class="hp-form">' +
        /* Part 1: Outside */
        '<div class="hp-pane" id="hp-p1" role="tabpanel" aria-labelledby="hp-t1">' +
          '<div class="hp-addr"><div class="field"><label for="street">Street address</label><div class="in-ic">' + RI.icon('pin','i-sm') + '<input class="input" id="street" aria-describedby="street-err" autocomplete="address-line1" placeholder="For example 6820 Kendal St" value="' + RI.esc(a.street || '') + '"></div><span class="err" id="street-err"></span></div>' +
            '<div class="field"><label for="unit">Unit <small>Optional</small></label><input class="input" id="unit" autocomplete="address-line2" value="' + RI.esc(a.unit || '') + '"></div></div>' +
          '<div class="hp-csz" id="hp-csz">' +
            '<div class="field"><label for="city">City</label><input class="input" id="city" aria-describedby="city-err" autocomplete="address-level2" value="' + RI.esc(a.city || '') + '"><span class="err" id="city-err"></span></div>' +
            '<div class="field"><label for="state">State</label><input class="input" id="state" aria-describedby="state-err" maxlength="2" autocomplete="address-level1" value="' + RI.esc(a.state || '') + '"><span class="err" id="state-err"></span></div>' +
            '<div class="field"><label for="zip">ZIP</label><input class="input" id="zip" aria-describedby="zip-err" inputmode="numeric" maxlength="5" autocomplete="postal-code" value="' + RI.esc(a.zip || '') + '"><span class="err" id="zip-err"></span></div>' +
          '</div><div id="dup"></div><div id="rgn-note" aria-live="polite"></div>' +
          '<div class="hs-2"><div class="field"><label for="year">Year built <small>A guess is fine</small></label><input class="input" id="year" aria-describedby="year-err" inputmode="numeric" maxlength="4" value="' + (f.year || '') + '" placeholder="1986"><span class="err" id="year-err"></span></div>' +
            '<div class="field"><label for="sqft">Finished area <small>Above ground</small></label><div class="in-suf"><input class="input" id="sqft" aria-describedby="sqft-err" inputmode="numeric" value="' + (f.sqft || '') + '" placeholder="1,686"><span>sq ft</span></div><span class="err" id="sqft-err"></span></div></div>' +
          '<div class="field"><span class="flabel" id="st-l">Stories above ground</span><div class="hp-stories" role="radiogroup" aria-labelledby="st-l">' + [1,2,3,4].map(function(n){ return '<label><input type="radio" name="stories" value="' + n + '"' + (+f.stories === n ? ' checked' : '') + ' aria-label="' + n + (n === 1 ? ' story' : ' stories') + '"><span>' + storyMini(n) + '<b>' + n + '</b></span></label>'; }).join('') + '</div></div>' +
        '</div>' +
        /* Part 2: Inside */
        '<div class="hp-pane off" id="hp-p2" role="tabpanel" aria-labelledby="hp-t2" inert>' +
          '<div class="hp-cnts">' + row('beds', 'Bedrooms', '', IC.bed, f.beds, 0, 15) + row('baths', 'Full baths', 'Tub or shower', IC.bath, f.baths, 1, 8) + row('halfBaths', 'Half baths', 'Toilet and sink', IC.half, f.halfBaths, 0, 6) + '</div>' +
          '<div class="field"><span class="flabel" id="bs-l">Basement</span><div class="hp-bs" role="radiogroup" aria-labelledby="bs-l">' + [['none','None'],['unfinished','Unfinished'],['partly','Partly finished'],['finished','Finished']].map(function(o){ return '<label><input type="radio" name="bsmt" value="' + o[0] + '"' + (bs === o[0] ? ' checked' : '') + '><span>' + bsIcon(o[0]) + '<b>' + o[1] + '</b></span></label>'; }).join('') + '</div></div>' +
          '<button type="button" class="hp-more" id="hp-more" aria-haspopup="dialog"><span><b>More details</b><small>Optional. Basement size, lot, garage, heating, updates</small></span>' + RI.icon('chev','i-sm') + '</button>' +
        '</div>' +
        '</div></div>' +
      /* More details: a side panel (a sheet on a phone). All optional */
      '<div class="hp-scrim" id="hp-scrim" hidden></div><div class="hp-drawer" id="hp-drawer" role="dialog" aria-modal="true" aria-labelledby="hp-dr-h" hidden>' +
        '<header><div><h2 id="hp-dr-h">More details</h2><p class="small muted">All optional. Skip anything you do not know.</p></div><button type="button" class="hp-x" id="hp-x" aria-label="Close">' + RI.icon('x') + '</button></header>' +
        '<div class="hp-db">' +
          '<div class="hs-2" id="bsmt-sizes"' + (bs === 'none' ? ' hidden' : '') + '>' +
            '<div class="field" id="bsqft-f"' + (bs === 'finished' || bs === 'partly' ? '' : ' hidden') + '><label for="bsqft">Finished basement</label><div class="in-suf"><input class="input" id="bsqft" inputmode="numeric" value="' + (f.basementSqft || '') + '" placeholder="300"><span>sq ft</span></div><span class="help">Only the part you use as living space</span></div>' +
            '<div class="field"><label for="btot">Total basement</label><div class="in-suf"><input class="input" id="btot" inputmode="numeric" value="' + (f.basementTotal || '') + '" placeholder="1,400"><span>sq ft</span></div><span class="help">Finished and unfinished</span></div>' +
          '</div>' +
          '<div class="grid-3"><div class="field"><label for="m-lot">Lot size</label><input class="input" id="m-lot" inputmode="decimal" value="' + RI.esc(m.lot || '') + '"></div><div class="field"><label for="m-lotu">Unit</label><select class="select" id="m-lotu">' + ['sq ft','acres'].map(function(u){ return '<option' + (m.lotUnit === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div>' + stepper('fire', 'Fireplaces', m.fireplaces || 0, 0, 6) + '</div>' +
          '<div class="field"><span class="flabel">Garage</span>' + seg('garage', [['none','None'],['attached','Attached'],['detached','Detached']], m.garage || 'none') + '</div>' +
          '<div class="field" id="gs-f"' + (!m.garage || m.garage === 'none' ? ' hidden' : '') + '>' + stepper('gspaces', 'Garage spaces', m.garageSpaces || 2, 1, 4) + '</div>' +
          '<fieldset class="field"><legend class="flabel">Flooring types</legend><div class="chk-chips">' + floors.map(function(x){ return '<label><input type="checkbox" name="floor" value="' + x + '"' + ((m.floors || []).indexOf(x) > -1 ? ' checked' : '') + '><span>' + x + '</span></label>'; }).join('') + '</div></fieldset>' +
          '<div class="hs-2"><div class="field"><label for="m-heat">Heating</label><select class="select" id="m-heat"><option value="">Not known</option>' + ['Forced air, gas','Boiler','Heat pump','Electric baseboard','Other'].map(function(x){ return '<option' + (m.heat === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
            '<div class="field"><label for="m-heaty">Heating year</label><input class="input" id="m-heaty" inputmode="numeric" maxlength="4" placeholder="A guess is fine" value="' + RI.esc(m.heatYear || '') + '"><span class="err"></span></div></div>' +
          '<div class="hs-2"><div class="field"><label for="m-cool">Cooling</label><select class="select" id="m-cool"><option value="">Not known</option>' + ['Central air','Window units','None'].map(function(x){ return '<option' + (m.cool === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
            '<div class="field"><label for="m-wh">Water heater year</label><input class="input" id="m-wh" inputmode="numeric" maxlength="4" placeholder="On the tank sticker" value="' + RI.esc(m.whYear || '') + '"><span class="err"></span></div></div>' +
          '<div class="field"><label for="m-ext">Exterior, roof, foundation</label><input class="input" id="m-ext" placeholder="Brick, asphalt shingle roof, poured basement" value="' + RI.esc(m.exterior || '') + '"></div>' +
          '<div class="field"><label for="m-upd">Known updates</label><textarea class="input" id="m-upd" rows="2" placeholder="Kitchen 2015, roof 2018">' + RI.esc(m.updates || '') + '</textarea><span class="help">With the year, if you know it.</span></div>' +
          '<p class="xsmall muted">Heating, cooling and the water heater get guidance only, never a price.</p>' +
        '</div><footer><button type="button" class="btn btn-primary" id="hp-done">Done</button></footer></div>' +
      '</form>';
    RI.fillIcons(main);
    /* The More details panel lives on the page body while this screen is open: the screen's entrance animation leaves a
       transform that would trap a fixed panel inside the page area */
    doc.querySelectorAll('body > .hp-drawer, body > .hp-scrim').forEach(function(x){ x.remove(); });
    var drawer = main.querySelector('#hp-drawer'), scrim = main.querySelector('#hp-scrim');
    doc.body.appendChild(scrim); doc.body.appendChild(drawer);
    window.addEventListener('hashchange', function gone(){ if(!doc.body.contains(main)){ drawer.remove(); scrim.remove(); window.removeEventListener('hashchange', gone); } });
    var $ = function(id){ return main.querySelector('#' + id) || drawer.querySelector('#' + id); };
    function Q(sel){ return main.querySelector(sel) || drawer.querySelector(sel); }
    function QA(sel){ return [].slice.call(main.querySelectorAll(sel)).concat([].slice.call(drawer.querySelectorAll(sel))); }
    var view = main.closest('.wiz') || doc;
    function collect(){
      a.street = $('street').value.trim(); a.unit = $('unit').value.trim(); a.city = $('city').value.trim(); a.state = $('state').value.trim().toUpperCase(); a.zip = $('zip').value.trim();
      f.propertyType = 'single-family';
      f.year = $('year').value.replace(/\D/g, ''); f.sqft = $('sqft').value.replace(/\D/g, '');
      f.stories = +(main.querySelector('input[name=stories]:checked') || {value:1}).value; f.beds = +$('beds').textContent; f.baths = +$('baths').textContent; f.halfBaths = +$('halfBaths').textContent;
      f.basement = main.querySelector('input[name=bsmt]:checked').value; f.basementSqft = $('bsqft').value.replace(/\D/g, ''); f.basementTotal = $('btot').value.replace(/\D/g, '');
      m.lot = $('m-lot').value.trim(); m.lotUnit = $('m-lotu').value; m.fireplaces = +$('fire').textContent;
      m.garage = Q('input[name=garage]:checked').value; m.garageSpaces = m.garage === 'none' ? 0 : +$('gspaces').textContent;
      m.floors = QA('input[name=floor]:checked').map(function(i){ return i.value; });
      m.heat = $('m-heat').value; m.heatYear = $('m-heaty').value.replace(/\D/g, ''); m.cool = $('m-cool').value; m.whYear = $('m-wh').value.replace(/\D/g, ''); m.exterior = $('m-ext').value.trim();
      m.updates = $('m-upd').value.trim();
      h.title = A.titleFor(h);
      saved(h); live();
    }
    /* Live feedback: the drawing, the two part summaries and the Next button */
    var seen = null;
    function live(){
      var okA = a.street && a.street.length > 3 && a.city && a.city.length > 1 && /^[A-Za-z]{2}$/.test(a.state || '') && /^\d{5}$/.test(a.zip || '');
      var yr = +f.year, okY = yr >= 1800 && yr <= new Date().getFullYear(), okS = okY && +f.sqft >= 300 && +f.sqft <= 9000;
      var st = f.stories + (+f.stories === 1 ? ' story' : ' stories');
      $('hp-sum1').textContent = (okY ? yr : 'Year?') + ' · ' + (+f.sqft ? (+f.sqft).toLocaleString('en-US') : '?') + ' sq ft · ' + st;
      $('hp-sum2').textContent = f.beds + ' bed · ' + f.baths + ' full · ' + f.halfBaths + ' half · ' + {none:'no basement', unfinished:'unfinished basement', partly:'partly finished basement', finished:'finished basement'}[f.basement];
      $('hp-t1').classList.toggle('ok', !!(okA && okS));
      $('hp-tag').innerHTML = a.street ? '<b>' + RI.esc(a.street) + '</b> ' + RI.esc(a.city ? a.city + ', ' + (a.state || '') : '') + (okY ? '<span>About ' + (new Date().getFullYear() - yr) + ' years old</span>' : '') : '<b>Your house</b>';
      seen = houseArt($('hp-svg'), f, housePart, housePart === 2 ? seen : null);
      var rooms = A.roomsFor(h).filter(function(r){ return r[0] !== 'other' && !r[3]; }), groups = [], cnt = {};
      rooms.forEach(function(r){ var g = r[2] || r[0]; if(cnt[g] == null){ cnt[g] = 0; groups.push([g, r[1].replace(/ 1$/, '')]); } cnt[g]++; });
      $('hp-cap').innerHTML = housePart === 1 ? '<span class="hp-hint">The drawing follows your answers.</span><span class="hp-type">' + RI.icon('house','i-sm') + 'Single-family detached houses for now. Condos, townhouses and multi-family come later.</span>' :
        '<b>Next, photos of ' + rooms.length + ' room' + (rooms.length === 1 ? '' : 's') + '</b>' + groups.map(function(g){ return '<span class="hp-chip">' + (cnt[g[0]] > 1 ? '<i>' + cnt[g[0]] + '</i> ' + RI.esc(g[1].replace(/([^s])$/, '$1s')) : RI.esc(g[1])) + '</span>'; }).join('');
      var nx = doc.getElementById('next'); if(nx){ var rd = !!(okA && okS); if(rd && !nx.classList.contains('ready')){ nx.classList.add('ready'); } else if(!rd) nx.classList.remove('ready'); }
    }
    /* Switch part: the tabs, the panes, and the bottom bar (Next on Outside, Continue on Inside; Back goes to Outside) */
    var nextLabel = null, backHtml = null;
    function setPart(n){
      housePart = n;
      [1, 2].forEach(function(k){ var t = $('hp-t' + k), on = k === n; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; var pn = $('hp-p' + k); pn.classList.toggle('off', !on); pn.inert = !on; if(on) pn.removeAttribute('aria-hidden'); else pn.setAttribute('aria-hidden', 'true'); });
      main.querySelector('.hp').setAttribute('data-part', n);
      var nx = doc.getElementById('next'), bk = view.querySelector('.wb-back');
      if(nx){ var sp = nx.querySelector('span'); if(nextLabel == null) nextLabel = sp.innerHTML; sp.innerHTML = n === 1 ? 'Next<span class="wb-to">: inside the house</span>' : nextLabel; }
      if(bk){ if(backHtml == null) backHtml = [bk.innerHTML, bk.getAttribute('aria-label')]; if(n === 1){ bk.innerHTML = backHtml[0]; bk.setAttribute('aria-label', backHtml[1]); } else { bk.innerHTML = RI.icon('arrow','i-sm flip') + '<span>Back</span>'; bk.setAttribute('aria-label', 'Back to outside'); } RI.fillIcons(bk); }
      live();
    }
    main.querySelector('.hp-tabs').addEventListener('click', function(e){ var t = e.target.closest('.hp-tab'); if(t) setPart(+t.getAttribute('data-part')); });
    main.querySelector('.hp-tabs').addEventListener('keydown', function(e){ if(e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ e.preventDefault(); var n = housePart === 1 ? 2 : 1; setPart(n); $('hp-t' + n).focus(); } });
    var bk = view.querySelector('.wb-back'); if(bk) bk.addEventListener('click', function(e){ if(housePart === 2){ e.preventDefault(); e.stopImmediatePropagation(); setPart(1); $('hp-t1').focus(); } }, true);
    /* More details panel */
    function openMore(){ drawer.hidden = false; scrim.hidden = false; $('hp-x').focus(); }
    function closeMore(){ drawer.hidden = true; scrim.hidden = true; $('hp-more').focus(); }
    $('hp-more').addEventListener('click', openMore); $('hp-x').addEventListener('click', closeMore); $('hp-done').addEventListener('click', closeMore); scrim.addEventListener('click', closeMore);
    drawer.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ e.preventDefault(); closeMore(); return; }
      if(e.key === 'Tab'){ var fo = [].slice.call(drawer.querySelectorAll('button,input,select,textarea')).filter(function(x){ return x.offsetParent; }), first = fo[0], last = fo[fo.length - 1];
        if(e.shiftKey && doc.activeElement === first){ e.preventDefault(); last.focus(); } else if(!e.shiftKey && doc.activeElement === last){ e.preventDefault(); first.focus(); } }
    });
    var deb; function onInput(){ clearTimeout(deb); deb = setTimeout(collect, 350); }
    function onChange(e){
      if(e.target.name === 'bsmt'){ var v = e.target.value; $('bsmt-sizes').hidden = v === 'none'; $('bsqft-f').hidden = !(v === 'finished' || v === 'partly'); }
      if(e.target.name === 'garage'){ $('gs-f').hidden = e.target.value === 'none'; }
      collect();
    }
    function onStep(e){
      var inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]'); if(!inc && !dec) return;
      var id = (inc || dec).getAttribute(inc ? 'data-inc' : 'data-dec'), o = $(id), v = +o.textContent + (inc ? 1 : -1);
      v = Math.max(+o.getAttribute('data-min'), Math.min(+o.getAttribute('data-max'), v)); o.textContent = v;
      o.classList.remove('tick'); void o.offsetWidth; o.classList.add('tick'); collect();
    }
    [main, drawer].forEach(function(el){ el.addEventListener('input', onInput); el.addEventListener('change', onChange); el.addEventListener('click', onStep); });
    /* Sample addresses for the team's Fill sample house only. No suggestion list for homeowners for now (user, Dec 12): an address service comes only if Sam asks */
    var street = $('street');
    var SAMPLES = [['18450 Maple Ridge Dr','Clinton Township','48038'],['40322 Clinton Ct','Sterling Heights','48313'],['6820 Kendal St','Dearborn','48126'],['15520 Fairfield St','Livonia','48154'],['21430 Hoover Rd','Warren','48089'],['4227 Hampton Dr','Sterling Heights','48310'],['29115 Five Mile Rd','Livonia','48154'],['7114 Steadman St','Dearborn','48126'],['38710 Cass Ave','Clinton Township','48036'],['1420 Elm Grove Ave','Warren','48091'],['25110 Lyndon St','Livonia','48152'],['12045 Martin Rd','Warren','48093']];
    street.addEventListener('blur', dupCheck);
    /* One property per address. Never merge on a similar address alone: flag it and let the person decide (guide p24, p29) */
    function norm(v){ return (v || '').toLowerCase().replace(/[.,#]/g, ' ').replace(/\b(street)\b/g, 'st').replace(/\b(avenue)\b/g, 'ave').replace(/\b(drive)\b/g, 'dr').replace(/\b(road)\b/g, 'rd').replace(/\b(court)\b/g, 'ct').replace(/\s+/g, ' ').trim(); }
    function lev(a, b){ var m2 = [], i, j; for(i = 0; i <= b.length; i++) m2[i] = [i]; for(j = 0; j <= a.length; j++) m2[0][j] = j; for(i = 1; i <= b.length; i++) for(j = 1; j <= a.length; j++) m2[i][j] = b[i - 1] === a[j - 1] ? m2[i - 1][j - 1] : Math.min(m2[i - 1][j - 1] + 1, m2[i][j - 1] + 1, m2[i - 1][j] + 1); return m2[b.length][a.length]; }
    var dupState = null;
    function dupCheck(){
      var st = norm(street.value), zip = $('zip').value.trim(), unit = norm($('unit').value), box = $('dup'); dupState = null;
      if(st.length < 4){ box.innerHTML = ''; return; }
      A.mine().forEach(function(x){
        if(x.id === h.id || !x.addr || !x.addr.street) return;
        var xs = norm(x.addr.street), same = xs === st && (!zip || !x.addr.zip || x.addr.zip === zip) && norm(x.addr.unit) === unit;
        var near = !same && xs.split(' ')[0] === st.split(' ')[0] && (!zip || x.addr.zip === zip) && lev(xs, st) <= 3;
        if(same) dupState = {kind:'same', h:x}; else if(near && !dupState) dupState = {kind:'near', h:x};
      });
      if(!dupState){ box.innerHTML = ''; return; }
      var o = dupState.h;
      box.innerHTML = dupState.kind === 'same'
        ? '<div class="notice notice-warn" role="alert">' + RI.icon('warn') + '<span><b>You already have this house.</b> ' + RI.esc(o.addr.street + ', ' + (o.addr.city || '')) + ' is in your houses. One house per address keeps one history. <a href="#/houses/' + o.id + '">Open that house</a>, or enter a unit number if this is a different unit.</span></div>'
        : '<div class="notice notice-info">' + RI.icon('info') + '<span><b>This looks close to ' + RI.esc(o.addr.street) + '.</b> Is it the same house? <a href="#/houses/' + o.id + '">Open it</a>, or carry on if it is a different house.</span></div>';
      RI.fillIcons(box);
    }
    $('unit').addEventListener('input', dupCheck); $('zip').addEventListener('blur', dupCheck);
    dupCheck();
    /* Regions (Sam's meeting, Nov 2026): a state whose region is not live yet gets a calm note. The house can be saved, not priced */
    function regionNote(){
      var el = $('rgn-note'), v = $('state').value.trim().toUpperCase(), g = RI.STATES[v] ? RI.regionOf(v) : null; if(!el) return;
      var live = RI.regions().filter(function(r){ return r.live; }).map(function(r){ return r.name; });
      el.innerHTML = g && !g.live ? '<p class="rgn-note">' + RI.icon('pin','i-sm') + '<span><b>We do not price houses in ' + RI.esc(RI.STATES[v]) + ' yet.</b> We start in the ' + RI.esc(live.join(' and ') || 'Midwest') + '. You can save this house now, and we will let you know when we price the ' + RI.esc(g.name) + '.</span></p>' : '';
      RI.fillIcons(el);
    }
    $('state').addEventListener('input', regionNote); regionNote();
    /* What is wrong: each box with a problem is outlined in red with a warning mark, and its own message shows under it
       only while you are in it. The count sits in the bottom bar, always in view, and takes you to the first box */
    var dockTxt = view.querySelector('.wb-txt'), dockErr = doc.createElement('span');
    dockErr.className = 'wb-err'; dockErr.setAttribute('role', 'status'); dockErr.setAttribute('aria-live', 'polite');
    if(dockTxt) dockTxt.appendChild(dockErr);
    function errSummary(){
      var bad = ['street','city','state','zip','year','sqft'].filter(function(id){ return $(id).getAttribute('aria-invalid') === 'true'; });
      if(dockTxt) dockTxt.classList.toggle('has-err', !!bad.length);
      dockErr.innerHTML = bad.length ? '<button type="button" data-goto="' + bad[0] + '">' + RI.icon('warn','i-sm') + '<span class="we-l">' + (bad.length === 1 ? 'Fix the box marked in red' : 'Fix ' + bad.length + ' boxes marked in red') + '</span><span class="we-s">' + (bad.length === 1 ? '1 box to fix' : bad.length + ' boxes to fix') + '</span></button>' : '';
    }
    dockErr.addEventListener('click', function(e){ var g = e.target.closest('[data-goto]'); if(!g) return; var t = $(g.getAttribute('data-goto')); if(housePart !== 1) setPart(1); t.focus(); });
    main.addEventListener('click', function(e){ var g = e.target.closest('[data-goto]'); if(!g) return; var t = $(g.getAttribute('data-goto')); if(housePart !== 1) setPart(1); t.focus(); });
    /* check() runs the rules on Next and Continue; check(id) checks one field when you leave it or fix it; check(null, 1) only Outside */
    function check(only, outsideOnly){
      var ok = true, bad1 = null, F = RI.form;
      function req(id, test, msg){ if(only && id !== only) return; var el = $(id), bad = !test(el.value.trim()); F.setInvalid(el, bad ? msg : null); if(bad && ok){ ok = false; bad1 = el; } }
      req('street', function(v){ return v.length > 3; }, 'Enter the street address.');
      req('city', function(v){ return v.length > 1; }, 'Enter the city.');
      req('state', function(v){ return !!RI.STATES[v.toUpperCase()]; }, 'Use the 2-letter state, like MI.');
      req('zip', function(v){ return /^\d{5}$/.test(v); }, 'Enter the 5-digit ZIP.');
      req('year', function(v){ return /^\d{4}$/.test(v) && +v >= 1800 && +v <= new Date().getFullYear(); }, 'Enter a year, like 1955. A guess is fine.');
      req('sqft', function(v){ v = +v.replace(/\D/g, ''); return v >= 300 && v <= 9000; }, 'Enter the size in sq ft, like 1,686.');
      if(!outsideOnly) ['m-heaty','m-wh'].forEach(function(id){ req(id, function(v){ return !v || (/^\d{4}$/.test(v) && +v >= 1900 && +v <= new Date().getFullYear()); }, 'Enter a four-digit year, or leave it empty.'); });
      if(bad1 && !only){
        if(drawer.contains(bad1)) openMore(); else if($('hp-p1').contains(bad1) && housePart !== 1) setPart(1);
        bad1.focus();
      }
      if(!only){ dupCheck(); if(dupState && dupState.kind === 'same'){ ok = false; if(housePart !== 1) setPart(1); $('dup').scrollIntoView({behavior:'smooth', block:'center'}); } }
      errSummary();
      return ok;
    }
    QA('.input').forEach(function(i){
      i.addEventListener('blur', function(){ if(i.value) check(i.id); });
      i.addEventListener('input', function(){ if(i.closest('.field.invalid')) check(i.id); });
    });
    setPart(housePart);
    /* Team only: Fill sample data in the ribbon fills this whole screen, with a new address each time (no duplicate) */
    RI.setDevFill(function(){
      function any(arr){ return arr[Math.floor(Math.random() * arr.length)]; }
      function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
      var taken = A.mine().map(function(x){ return norm((x.addr || {}).street); }), pickA, tries = 0;
      do { var sa = any(SAMPLES.slice(0, 12)); pickA = [rnd(1100, 48900) + ' ' + sa[0].replace(/^\d+\s+/, ''), sa[1], sa[2]]; } while(taken.indexOf(norm(pickA[0])) > -1 && ++tries < 20);
      $('street').value = pickA[0]; $('unit').value = ''; $('city').value = pickA[1]; $('state').value = 'MI'; $('zip').value = pickA[2];
      $('year').value = rnd(1925, 1998); $('sqft').value = Math.round(rnd(1050, 2400) / 10) * 10;
      main.querySelector('input[name=stories][value="' + any([1,1,2]) + '"]').checked = true;
      $('beds').textContent = rnd(2, 4); $('baths').textContent = rnd(1, 2); $('halfBaths').textContent = rnd(0, 1);
      var bsm = main.querySelector('input[name=bsmt][value="' + any(['finished','partly','unfinished']) + '"]'); bsm.checked = true;
      $('btot').value = Math.round(rnd(800, 1400) / 10) * 10; $('bsqft').value = bsm.value === 'unfinished' ? '' : Math.round(rnd(300, 700) / 10) * 10;
      $('m-lot').value = rnd(5200, 9800); $('fire').textContent = rnd(0, 1);
      var gar = Q('input[name=garage][value="' + any(['attached','detached']) + '"]'); gar.checked = true;
      QA('input[name=floor]').forEach(function(c){ c.checked = c.value === 'Hardwood' || c.value === 'Tile' || (c.value === 'Carpet' && Math.random() < .5); });
      $('m-heat').value = 'Forced air, gas'; $('m-heaty').value = rnd(2004, 2019); $('m-cool').value = 'Central air'; $('m-wh').value = rnd(2012, 2022);
      $('m-ext').value = any(['Brick, asphalt shingle roof, poured basement','Vinyl siding, asphalt shingle roof, block basement','Brick and siding, asphalt shingle roof']);
      $('m-upd').value = 'Roof ' + rnd(2010, 2020) + ', windows ' + rnd(2000, 2015);
      bsm.dispatchEvent(new Event('change', {bubbles:true})); gar.dispatchEvent(new Event('change', {bubbles:true}));
      QA('.field.invalid .input').forEach(function(el){ RI.form.setInvalid(el, null); });
      regionNote(); dupCheck(); collect();
      RI.toast('Sample house filled in. Change anything you like.', 'check');
    }, 'Fill sample house', main);
    /* Next on Outside checks Outside and moves to Inside; Continue on Inside checks everything and leaves the screen */
    return function(){
      collect();
      if(housePart === 1){ if(check(null, true)){ setPart(2); $('hp-t2').focus(); } return false; }
      var ok = check(); if(ok) housePart = 1; return ok;
    };
  }

  /* ---------- Screen 2: rooms and photos (change 6). One tray for every photo, room cards with photos, size and a note,
     the photo rights asked once on the first upload, and the house submitted from this screen. ---------- */
  function stepRooms(main, h, finish){
    h.photos = h.photos || {}; h.fps = h.fps || []; h.consents = h.consents || {}; h.sizes = h.sizes || {}; h.notes = h.notes || {}; h.measured = h.measured || {};
    var rooms = A.roomsFor(h);
    var ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif';
    function nameOf(k){ var r = rooms.filter(function(x){ return x[0] === k; })[0]; return r ? r[1] : k; }
    function sizeable(r){ return r[0] !== 'exterior' && r[0] !== 'other' && !/^x-(ext|deck|patio|porch|driveway|pool|accessory)/.test(r[0]); }
    var LEAD = 'Add every photo at once. We sort them into rooms and measure each room. You check.';
    /* The floor plan box, the same before and after sorting (make-ui, Nov 2026): what it is, Add a plan, then each plan
       added with a thumbnail, View and Remove. Plans are kept with the house, not read (APP_FLOW). */
    var PLANBOX = '<section class="pl-box" aria-label="Floor plan"><div class="pl-head"><span class="pl-ic" aria-hidden="true">' + RI.icon('file') + '</span>' +
      '<span class="pl-t"><b>Floor plan <span class="opt">(optional)</span></b><small class="pl-help">If you have one. We keep it with your house; rooms are still measured from your photos.</small></span>' +
      '<label class="btn btn-secondary btn-sm file-btn pl-add">' + RI.icon('plus','i-sm') + '<span class="pl-add-t">Add a plan</span><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple data-plans aria-label="Add a floor plan"></label></div>' +
      '<ul class="pl-list" aria-label="Floor plans added"></ul><p class="pl-err" role="alert"></p></section>';
    /* Phones get the short line, so the first button is on the first screen (make-ui, Nov 2026) */
    var LEADH = '<span class="ld-l">' + LEAD + '</span><span class="ld-s">Add every photo. We sort them into rooms.</span>';
    /* Photo tips as small drawings, picture-first (Sam's rule): whole room from a corner, lights on, a close-up */
    var TIPS = [
      ['Whole room, from a corner', '<path d="M4 4l26 14h36L92 4M4 60l26-18h36l26 18M30 18v24M66 18v24"/><rect x="40" y="22" width="16" height="12"/><circle class="ac" cx="9" cy="54" r="3"/>'],
      ['Lights on, blinds open', '<rect x="34" y="14" width="40" height="34"/><path d="M34 31h40M54 14v34M34 18h40M34 22h40"/><path class="ac" d="M16 8v8M8 22h6M24 18l4-4M8 12l4 4M16 26a6 6 0 1 0 0-.1"/>'],
      ['Close-up of damage', '<rect x="6" y="8" width="84" height="48"/><path d="M30 14l6 10-5 6 7 9-4 9"/><circle class="ac" cx="36" cy="30" r="12"/><path class="ac" d="M45 39l9 9"/>']
    ];
    main.innerHTML = '<header class="wiz-head rp3-head"><div><p class="label" id="rp3-k">Screen 2 of 2</p><h1 id="rp3-h">Rooms and photos</h1><p class="muted" id="rp3-sub">' + LEADH + '</p></div>' +
        '<div class="rp3-prog" id="rp3-prog" aria-live="polite"></div></header>' +
      /* Bulk upload first (user, Nov 2026, after Sam's meeting): one place for every photo; the rooms appear once the
         photos are sorted, already filled in and measured. Only the photos we could not place ask for a tap. */
      '<div class="bk" id="bk">' +
        /* Before any photo (make-ui, Nov 2026): the drop area on the left; your rooms and photo tips beside it on a
           computer, under it on a tablet or phone. The rights tick comes before the buttons and is asked only here. */
        '<div class="bk-start"><div class="bk-main">' +
        '<section class="bk-drop" id="bk-drop" aria-labelledby="bk-drop-h"><input type="file" accept="' + ACCEPT + '" multiple data-room="unsorted" tabindex="-1" aria-hidden="true" class="bk-drop-in">' +
          '<span class="bk-ic">' + RI.icon('image','i-lg') + '<span class="bk-plus">' + RI.icon('plus','i-sm') + '</span></span>' +
          '<h2 id="bk-drop-h"><span class="bk-desk">Drop all your photos here</span><span class="bk-ph">Add all your photos</span></h2>' +
          '<p>Every room, inside and out, in any order. Two or three photos a room is enough.</p>' +
          '<div class="bk-ok-w"><span class="bk-ok-h">Before you add photos</span><label class="bk-ok" id="bk-ok"><input type="checkbox" id="bk-rights" aria-describedby="bk-ok-err"' + (h.rights ? ' checked' : '') + '><span>' + RIGHTS.text + '</span></label><span class="bk-ok-err" id="bk-ok-err" role="alert"></span></div>' +
          '<div class="bk-btns bk-desk"><label class="btn btn-primary file-btn">' + RI.icon('upload') + 'Choose photos<input type="file" accept="' + ACCEPT + '" multiple data-room="unsorted"></label>' +
            '<label class="btn btn-secondary file-btn bk-cam">' + RI.icon('camera') + 'Use camera<input type="file" accept="image/*" capture="environment" data-room="unsorted"></label><span class="bk-drag">or drag them here</span></div>' +
          '<div class="bk-btns bk-ph"><label class="btn btn-primary file-btn">' + RI.icon('camera') + 'Take photos<input type="file" accept="image/*" capture="environment" data-room="unsorted"></label>' +
            '<label class="btn btn-secondary file-btn">' + RI.icon('image') + 'From my photos<input type="file" accept="' + ACCEPT + '" multiple data-room="unsorted"></label></div>' +
          '<p class="bk-fmt">JPG, PNG, WebP or HEIC · up to ' + MAX_PHOTOS + ' photos' + (RI.devTools ? ' · <button type="button" class="linkbtn small" id="sample">Team: sample photos</button>' : '') + '</p>' +
        '</section>' +
        PLANBOX +
        '</div>' +
        '<aside class="bk-aside" aria-label="Before you start">' +
          '<section class="bk-box bk-rbox" id="bk-rbox"><h2>Your <span id="bk-want-n"></span> rooms</h2><p class="bk-rsub">From your answers. Photograph each one.</p>' +
            '<p class="bk-rsum"><span id="bk-rsum"></span> <button type="button" class="linkbtn small" id="bk-rmore" aria-expanded="false" aria-controls="bk-want">Show all</button></p><ul class="bk-chips" id="bk-want"></ul></section>' +
          '<section class="bk-box bk-tbox"><div class="tv-h"><h2>Good photos</h2><button type="button" class="tv-open" id="tv-open" aria-haspopup="dialog"><span class="tv-open-ic">' + RI.icon('play','i-sm') + '</span>Watch video <span class="tv-open-l">0:30</span></button></div><ul class="bk-tips2">' + TIPS.map(function(t){ return '<li><svg viewBox="0 0 96 64" aria-hidden="true">' + t[1] + '</svg><span>' + t[0] + '</span></li>'; }).join('') + '</ul></section>' +
        '</aside></div>' +
        /* While the first photos are sorted: Spatial intelligence (user, Nov 2026). Your photos -> the orb -> Your rooms */
        '<section class="bk-stage" id="bk-stage" aria-label="Reading your photos">' +
          '<div class="bk-sh"><div><b id="bk-sh-b" aria-live="polite">Reading your photos</b><small id="bk-sh-s"></small></div><span class="bk-sh-a" id="bk-sh-a"></span></div>' +
          '<span class="bk-col bk-c1">Your photos</span><span class="bk-col bk-c2">Spatial intelligence</span><span class="bk-col bk-c3">Your rooms</span>' +
          '<div class="bk-now" id="bk-now" aria-hidden="true"><span>Next photo</span></div>' +
          '<div class="bk-pile" id="bk-pile" aria-hidden="true"></div><p class="bk-pile-l" id="bk-pile-l"></p>' +
          '<div class="bk-core" id="bk-core"></div>' +
          '<ul class="bk-tiles" id="bk-tiles" aria-label="Your rooms"></ul></section>' +
        /* Then: new photos being sorted, the ones we could not place, and every room */
        '<section class="bk-prog" id="bk-prog" aria-live="polite" hidden></section>' +
        '<div id="flags-sum"></div>' +
        '<section class="bk-need" id="unsorted" aria-live="polite" hidden></section>' +
        '<div class="rp2-rooms bk-rooms">' +
          '<div class="bk-roomsh"><h2>Your rooms</h2><p>Move a photo if we got it wrong: open the room and pick where it belongs.</p></div>' +
          '<div class="rc2-nav" aria-hidden="false"><span class="rc2-dots" id="rc2-dots"></span><button type="button" class="btn btn-secondary btn-sm" id="rc2-next">Next room ' + RI.icon('arrow','i-sm') + '</button></div>' +
          '<div class="rc2-grid" id="rc2-grid">' + rooms.map(roomCard).join('') + '</div>' +
          /* Check what we found (Nov 30): replaces the room cards once the photos are read */
          '<div class="ck" id="ck"></div>' +
          '<div class="bk-more"><span><b>Forgot a room?</b> Add more photos any time. We sort them the same way.</span><span class="bk-more-b"><label class="btn btn-secondary btn-sm file-btn">' + RI.icon('plus','i-sm') + 'Add more photos<input type="file" accept="' + ACCEPT + '" multiple data-room="unsorted"></label>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="add-room">' + RI.icon('plus','i-sm') + 'Add a room</button></span></div>' +
          '<div class="plans-f2">' + PLANBOX + '</div>' +
        '</div>' +
      '</div>';
    /* One icon per kind of room, on the card and in the edit sheet */
    function iconFor(r){
      var t = r[2] || r[0];
      if(t === 'kitchen') return 'kitchen'; if(t === 'living') return 'sofa'; if(/bed/.test(t)) return 'bed'; if(/bath/.test(t)) return 'bath';
      if(/basement|stair/.test(t)) return 'stairs'; if(t === 'other') return 'grid';
      if(t === 'exterior' || /^ext-|deck|patio|porch|driveway|pool|accessory|roof|yard|garage/.test(t)) return 'house';
      return 'door';
    }
    function roomOf(k){ return rooms.filter(function(x){ return x[0] === k; })[0]; }
    /* The cover is the photo the owner picked in the edit sheet, else the first one */
    function coverOf(k){ var list = h.photos[k] || [], id = h.covers && h.covers[k]; return list.filter(function(p){ return p.id === id; })[0] || list[0]; }
    function roomCard(r){
      var s = h.sizes[r[0]] || {}, nm = RI.esc(r[1]);
      return '<section class="rc2 rc3" data-room="' + r[0] + '" aria-labelledby="rc2-' + r[0] + '">' +
        '<div class="rc3-media"></div>' +
        '<div class="rc3-body"><span class="rc3-ic">' + RI.icon(iconFor(r)) + '</span><div class="rc3-t"><h2 id="rc2-' + r[0] + '">' + nm + '</h2><p class="rc3-hint">' + A.hintFor(r[2] || r[0]) + '</p></div>' +
          (r[3] ? '<button type="button" class="icon-btn ru-del" data-delroom="' + r[0] + '" aria-label="Remove ' + nm + '">' + RI.icon('x','i-sm') + '</button>' : '') + '</div>' +
        '<p class="bk-dup" hidden>' + RI.icon('info','i-sm') + '<span>Two photos show the same view. We count it once.</span></p>' +
        '<div class="ps" data-ps="' + r[0] + '" aria-live="polite" hidden></div>' +
        (sizeable(r) ? '<div class="sz" data-sz="' + r[0] + '" aria-live="polite" hidden></div>' : '') +
        '<p class="rc3-note" hidden></p></section>';
    }
    /* The card under the photo: a note shows as one line; size and sorting have their own strips (make-ui, Nov 2026:
       the form under each card is gone, Edit opens the room window) */
    function foot(k){
      var sec = main.querySelector('.rc2[data-room="' + k + '"]'); if(!sec) return;
      var nEl = sec.querySelector('.rc3-note'), nt = h.notes[k];
      if(nEl){ nEl.hidden = !nt; nEl.innerHTML = nt ? RI.icon('chat','i-sm') + '<span>' + RI.esc(nt) + '</span>' : ''; }
      drawSort(k); drawSize(k);
    }
    /* ---------- Suggested room size (Sam's meeting, Nov 2026): once a room has photos, a size is measured from
       them and shown as an estimate with Edit. No "Roughly right? Yes" (user, Dec 2: we trust the reading; the
       homeowner only corrects what is wrong). A size you type is never overwritten,
       and a size you clear is not suggested again. The measuring itself is pretend (fakeai.js). ---------- */
    var measuring = {};
    function drawSize(k){
      var sec = main.querySelector('.rc2[data-room="' + k + '"]'), el = sec && sec.querySelector('.sz'); if(!el) return;
      var s = h.sizes[k], nm = RI.esc(nameOf(k)), html = '', cls = 'sz';
      if(measuring[k]){ cls += ' is-wait'; html = RI.icon('ruler','i-sm') + '<span>Measuring the ' + nm.toLowerCase() + ' from your photos…</span>'; }
      else if(s && s.src === 'photo' && !s.ok){
        html = '<span class="sz-v">' + RI.icon('ruler','i-sm') + '<span><span class="sz-top"><b>About ' + s.l + ' × ' + s.w + ' ft</b><span class="state state-sample">Sample</span></span><span class="sz-from">Measured from your photos</span></span></span>' +
          '<span class="sz-ask"><button type="button" class="btn btn-secondary btn-sm" data-szedit="' + k + '" aria-label="Edit the size of ' + nm + '">' + RI.icon('pencil','i-sm') + 'Edit</button></span>';
      }
      else if(s && s.l){ cls += ' is-ok'; html = '<span class="sz-v">' + RI.icon('ruler','i-sm') + '<span><b>' + s.l + ' × ' + s.w + ' ft</b><span class="sz-from">' + (s.src === 'user' ? 'Your size' : 'Confirmed') + '</span></span></span>'; }
      else if(!s && h.measured[k] === 'none' && A.photoCount(h, k)){ cls += ' is-none'; html = RI.icon('ruler','i-sm') + '<span>We could not size this room from the photos. Add a wider photo, or <button type="button" class="linkbtn" data-szedit="' + k + '">type the size</button>.</span>'; }
      else if(!s && A.photoCount(h, k)){ cls += ' is-add'; html = RI.icon('ruler','i-sm') + '<span>No size yet. <button type="button" class="linkbtn" data-szedit="' + k + '">Add the size</button> <span class="opt">(optional)</span></span>'; }
      el.className = cls; el.innerHTML = html; el.hidden = !html;
    }
    /* The card's own length and width boxes follow the saved size, so Edit opens them filled in */
    function setInputs(k){
      var sec = main.querySelector('.rc2[data-room="' + k + '"]'), s = h.sizes[k] || {}; if(!sec) return;
      var cl = sec.querySelector('[data-l]'), cw = sec.querySelector('[data-w]'); if(cl){ cl.value = s.l || ''; cw.value = s.w || ''; }
    }
    function maybeMeasure(k){
      var r = roomOf(k);
      if(!r || !sizeable(r) || h.sizes[k] || h.measured[k] || measuring[k] || !confirmedN(k)) return;
      measuring[k] = true; drawSize(k);
      setTimeout(function(){
        delete measuring[k];
        if(!doc.body.contains(main)) return;              /* left the screen: measured next time */
        if(h.sizes[k] || !confirmedN(k)){ drawSize(k); return; }
        var ps = (h.photos[k] || []).filter(function(p){ return p.state === 'done' && !p.sug; });
        var poor = ps.every(function(p){ return (p.flags || []).some(function(f){ return f === 'small' || f === 'blurry'; }); });
        var s = poor ? null : A.AI.sizeFor(h, k, r[2] || r[0]);
        h.measured[k] = s ? 'photo' : 'none';
        if(s) h.sizes[k] = {l:s.l, w:s.w, src:'photo', ok:false};
        saved(h); setInputs(k); foot(k); totals();
      }, A.AI.MEASURE_MS);
    }
    /* ---------- Photos sort themselves (Sam's meeting, Nov 2026): every photo added to the tray is read, then moved
       into the room it shows, marked Suggested. Each room asks "Right room? Yes / Fix"; a photo we are not sure about
       stays in the tray with its three best rooms. The reading is pretend (fakeai.js). ---------- */
    var reading = {}, readQ = 0;
    function confirmedN(k){ return (h.photos[k] || []).filter(function(p){ return p.state === 'done' && !p.sug && !p.fresh; }).length; }
    function sugIn(k){ return (h.photos[k] || []).filter(function(p){ return p.state === 'done' && p.sug; }).length; }
    function read(p){
      if(reading[p.id] || p.unsure) return;
      reading[p.id] = true; readQ++; drawUnsorted(); totals();
      setTimeout(function(){
        delete reading[p.id]; readQ = Math.max(0, readQ - 1);
        if(!doc.body.contains(main)) return;              /* left the screen: read next time */
        if(!(h.photos.unsorted || []).some(function(x){ return x.id === p.id; })){ drawUnsorted(); return; }
        var res = A.AI.readPhoto(p, rooms, h); delete p.suggest;
        /* Sorted photos count as placed (the preview the user approved): the room asks about its size, not about each photo */
        if(res.sees) p.sees = res.sees;
        if(res.room){ p.auto = true; move('unsorted', p.id, res.room); }
        else { p.unsure = true; p.alts = res.alts; if(res.newType) p.newType = res.newType; saved(h); drawUnsorted(); }
      }, A.AI.readMs(p) + (readQ - 1) * 160);
    }
    function drawSort(k){
      var sec = main.querySelector('.rc2[data-room="' + k + '"]'), el = sec && sec.querySelector('.ps'); if(!el) return;
      var all = (h.photos[k] || []).filter(function(p){ return p.state === 'done'; }).length, sg = sugIn(k), nm = RI.esc(nameOf(k));
      sec.classList.toggle('is-sug', sg > 0);
      if(!sg){ el.hidden = true; el.innerHTML = ''; return; }
      el.innerHTML = '<span class="ps-t">' + RI.icon('image','i-sm') + '<span><b>' + (sg === all ? 'We put ' : 'We added ') + sg + ' photo' + (sg === 1 ? '' : 's') + ' here</b><span class="ps-from">Sorted by reading your photos</span></span></span>' +
        '<span class="ps-ask"><span class="ps-q">Right room?</span><button type="button" class="btn btn-secondary btn-sm" data-psok="' + k + '" aria-label="Yes, these photos show ' + nm + '">' + RI.icon('check','i-sm') + 'Yes</button><button type="button" class="btn btn-secondary btn-sm" data-psfix="' + k + '" aria-label="Fix the photos in ' + nm + '">' + RI.icon('pencil','i-sm') + 'Fix</button></span>';
      el.hidden = false;
    }
    /* The tray's top line: reading now, or how many photos wait for a yes, with Confirm all */
    function sortHtml(){
      var nRead = Object.keys(reading).length, sg = 0, rs = 0;
      rooms.forEach(function(r){ var n = sugIn(r[0]); if(n){ sg += n; rs++; } });
      if(nRead) return '<p class="ps-sum is-wait">' + RI.icon('image','i-sm') + '<span><b>Reading ' + nRead + ' photo' + (nRead === 1 ? '' : 's') + '…</b> Each one goes to the room it shows.</span></p>';
      if(sg) return '<div class="ps-sum"><p>' + RI.icon('check','i-sm') + '<span><b>' + sg + ' photo' + (sg === 1 ? '' : 's') + ' sorted into ' + rs + ' room' + (rs === 1 ? '' : 's') + '.</b> Check each room, or confirm them all. <span class="state state-sample">Sample</span></span></p>' +
        '<button type="button" class="btn btn-primary btn-sm btn-block" data-psall>' + RI.icon('check','i-sm') + 'Confirm all</button></div>';
      return '';
    }
    function confirmRoom(k){ (h.photos[k] || []).forEach(function(p){ delete p.sug; }); }
    /* A room that loses all its photos also loses a size that only came from them */
    function dropEstimate(k){
      var s = h.sizes[k];
      if(A.photoCount(h, k)) return;
      if(s && s.src === 'photo' && !s.ok){ delete h.sizes[k]; setInputs(k); }
      if(h.measured[k] === 'photo' || h.measured[k] === 'none') delete h.measured[k];
    }
    var pending = {}, picked = {}; /* photos ticked in the tray, to put in a room together */
    function thumb(p, room){
      var cls = p.state === 'done' ? '' : p.state === 'fail' ? ' fail' : ' up';
      var flags = (p.flags || []).map(function(k){ return '<span class="th-flag' + (k === 'heic' ? ' info' : '') + '" title="' + (k === 'small' ? 'Under 800 px on the long side.' : k === 'blurry' ? 'This photo looks out of focus.' : k === 'near' ? 'Very similar to another photo of this house.' : 'HEIC photos are converted to JPG in the product.') + '">' + FLAG[k] + '</span>'; }).join('');
      return '<figure class="th' + cls + '" data-p="' + p.id + '"' + (p.state === 'done' ? ' draggable="true" data-drag="' + room + '|' + p.id + '"' : '') + '><img src="' + p.src + '" alt="' + RI.esc(p.name) + '">' + (flags ? '<span class="th-flags">' + flags + '</span>' : '') +
        (p.state === 'up' ? '<span class="th-bar"><i style="width:' + (p.pct || 0) + '%"></i></span>' : '') +
        (p.state === 'fail' ? '<span class="th-fail">' + RI.icon('warn','i-sm') + 'Did not upload<button type="button" data-retry="' + p.id + '" data-room="' + room + '">Retry</button></span>' : '') +
        '<button type="button" class="th-x" data-del="' + p.id + '" data-room="' + room + '" aria-label="Remove photo">' + RI.icon('x','i-sm') + '</button></figure>';
    }
    /* A photo we could not place: one tap on a room. Our best guess comes first, outlined; a kind of room the house does
       not have yet is offered as a new room ("ask first"); Not a room takes it out. */
    function typeName(t){ var all = RI.ROOM_TYPES.inside.concat(RI.ROOM_TYPES.outside), x = all.filter(function(a){ return a[0] === t; })[0]; return x ? x[1] : t; }
    function pickParts(p){
      var opts = rooms.filter(function(r){ return r[0] !== 'other'; }), guess = p.newType ? null : (p.alts || []).filter(function(k){ return roomOf(k); })[0];
      var order = guess ? [roomOf(guess)].concat(opts.filter(function(r){ return r[0] !== guess; })) : opts;
      return {q:p.newType ? 'Looks like a room you did not list' : guess ? 'Our best guess is outlined' : 'Pick the room it shows',
        html:'<div class="bk-pick" role="group" aria-label="Room for this photo">' +
          (p.newType ? '<button type="button" class="bk-chip is-guess" data-newtype="' + p.newType + '" data-p="' + p.id + '">' + RI.icon('plus','i-sm') + 'New room: ' + RI.esc(typeName(p.newType)) + '<em>Best guess</em></button>' : '') +
          order.map(function(r){ var g = r[0] === guess; return '<button type="button" class="bk-chip' + (g ? ' is-guess' : '') + '" data-accept="' + p.id + '" data-to="' + r[0] + '">' + RI.icon(iconFor(r),'i-sm') + RI.esc(r[1]) + (g ? '<em>Best guess</em>' : '') + '</button>'; }).join('') +
          '<button type="button" class="bk-chip ghost" data-newroom="' + p.id + '">' + RI.icon('plus','i-sm') + 'New room</button><button type="button" class="bk-chip ghost" data-notroom="' + p.id + '">Not a room</button></div>'};
    }
    function placeItem(p){ var k = pickParts(p); return '<li class="bk-pl"><div class="bk-pl-ph">' + thumb(p, 'unsorted') + '</div><div class="bk-pl-b"><p class="bk-pl-q">' + k.q + '</p>' + k.html + '</div></li>'; }
    function drawUnsorted(){
      var un = h.photos.unsorted || [], u = main.querySelector('#unsorted');
      var place = un.filter(function(p){ return p.state === 'done' && !reading[p.id] && !p.fresh; });
      u.hidden = !place.length;
      u.innerHTML = place.length ? '<header class="bk-need-h"><h2>Which room is this? <span class="n">' + place.length + ' photo' + (place.length === 1 ? '' : 's') + '</span></h2><p>We could not tell. Tap the room it shows.</p></header><ul class="bk-pl-list">' + place.map(placeItem).join('') + '</ul>' : '';
      RI.fillIcons(u);
      drawProg(); drawPhase();
    }
    /* After the first sort: new photos uploading or being read, and any that did not upload, in one strip */
    function drawProg(){
      var el = main.querySelector('#bk-prog'), un = h.photos.unsorted || [];
      var list = (pending.unsorted || []).concat(un.filter(function(p){ return reading[p.id]; }));
      if(!list.length){ el.hidden = true; el.innerHTML = ''; return; }
      var work = list.filter(function(p){ return p.state !== 'fail'; }).length, fl = list.length - work;
      el.innerHTML = '<div class="bk-prog-t">' + (work ? '<span class="bk-sp" aria-hidden="true"></span><span><b>' + (h.sortedOnce ? 'Adding ' : 'Sorting ') + work + ' new photo' + (work === 1 ? '' : 's') + (h.sortedOnce ? '' : ' into rooms') + '</b><small>' + (h.sortedOnce ? 'We read them when you press Read new photos.' : 'They go to the room they show.') + '</small></span>' : '<span><b>' + fl + ' photo' + (fl === 1 ? '' : 's') + ' did not upload</b><small>Try again, or remove ' + (fl === 1 ? 'it' : 'them') + '.</small></span>') + '</div>' +
        '<ul class="bk-mini">' + list.map(function(p){ return '<li>' + thumb(p, 'unsorted') + '</li>'; }).join('') + '</ul>';
      el.hidden = false; RI.fillIcons(el);
    }
    /* Which view: no photos yet; the first photos being sorted; or checking the rooms. Once a house has been sorted it
       stays on the check view, and new photos sort in the strip above the rooms. */
    function working(){ return Object.keys(reading).length > 0 || Object.keys(pending).some(function(k){ return pending[k].some(function(p){ return p.state === 'up'; }); }); }
    /* While the AI uploads, reads, measures or shows photos on the board, Save draft and Review (or Submit) wait (user, Nov 27) */
    function scanning(){ return working() || Object.keys(measuring).length > 0 || !!(stg && stg.el && stg.el.isConnected && !h.sortedOnce && (stg.busy || stg.queue.length || stg.playing)); }
    function syncBusy(){
      var on = scanning(), nb = doc.getElementById('next'), sd = doc.getElementById('save-draft');
      if(nb && nb.getAttribute('aria-busy') !== 'true' && nb.disabled !== on){ nb.disabled = on; nb.title = on ? 'Wait while we read your photos' : ''; }
      if(sd && sd.classList.contains('is-off') !== on){ sd.classList.toggle('is-off', on); if(on){ sd.setAttribute('aria-disabled', 'true'); sd.setAttribute('tabindex', '-1'); } else { sd.removeAttribute('aria-disabled'); sd.removeAttribute('tabindex'); } }
    }
    function phase(){
      var any = A.photoCount(h) + (h.photos.unsorted || []).length + Object.keys(pending).reduce(function(n, k){ return n + pending[k].length; }, 0);
      if(!any && !h.sortedOnce) return 'empty';
      if(!h.sortedOnce){
        /* Opened with every photo already read and placed (an older draft): straight to the rooms */
        if(!lastPhase && !working() && !(h.photos.unsorted || []).some(function(p){ return p.state === 'done'; })){ h.sortedOnce = true; A.put(h); return 'check'; }
        /* Otherwise the AI core stays until it has shown every result and the unsure ones have a room (or "later") */
        return 'sorting';
      }
      return 'check';
    }
    var lastPhase = '';
    function drawPhase(){
      var ph = phase(), bk = main.querySelector('#bk');
      bk.className = 'bk bk-' + ph;
      var c = counts(), un = c.unsorted, inR = A.photoCount(h), all = inR + un;
      var sub = main.querySelector('#rp3-sub');
      var chk = ph === 'check' && !!A.Find, hh = main.querySelector('#rp3-h'), ht = chk ? 'Check what we found' : 'Rooms and photos';
      if(hh.textContent !== ht) hh.textContent = ht;
      if(!chk) main.querySelector('#rp3-k').textContent = 'Screen 2 of 2';
      if(ph !== 'check'){ if(sub.innerHTML !== LEADH) sub.innerHTML = LEADH; } else sub.textContent = un ? 'We sorted ' + inR + ' of ' + all + ' photos. Place the ' + (un === 1 ? 'one' : un) + ' we were not sure about, then have a look at each room.' : 'We read your ' + inR + ' photo' + (inR === 1 ? '' : 's') + ' and every room is ready as we found it. Answer what we were not sure of, change anything we got wrong, then submit.';
      if(ph === 'empty') drawWant();
      if(ph === 'sorting') drawSorting();
      /* While the sorting board is open the bottom button is Review: it does what Place them later does, so the
         rooms (and their sizes) are seen before Submit (user, Nov 27) */
      var nb = doc.getElementById('next'), rv = ph === 'sorting';
      if(nb && nb.getAttribute('data-rv') !== String(rv)){ nb.setAttribute('data-rv', String(rv)); nb.removeAttribute('data-ck'); nb.innerHTML = rv ? '<span>Review</span>' + RI.icon('arrow','i-sm i-arrow') : '<span>Submit my house</span>' + RI.icon('check','i-sm'); }
      if(chk){ main.querySelector('#rp3-prog').innerHTML = ''; drawCheck(); metaRefresh(h); }
      if(ph !== lastPhase){ if(lastPhase === 'sorting' && ph === 'check') RI.toast(againMsg || 'Your photos are sorted. Check each room.', 'check'); againMsg = ''; lastPhase = ph; }
    }
    function drawWant(){
      var rs = rooms.filter(function(r){ return r[0] !== 'other'; });
      main.querySelector('#bk-want-n').textContent = rs.length;
      main.querySelector('#bk-want').innerHTML = rs.map(function(r){ return '<li>' + RI.icon(iconFor(r),'i-sm') + RI.esc(r[1]) + '</li>'; }).join('');
      /* Phones: one line instead of every chip, "Kitchen, living room, 4 bedrooms, full bath, basement and outside" */
      var grp = [], seen = {};
      rs.forEach(function(r){
        var t = r[2] || r[0], n = rs.filter(function(x){ return (x[2] || x[0]) === t; }).length; if(seen[t]) return; seen[t] = 1;
        var w = {kitchen:'kitchen', living:'living room', bedrooms:'bedroom', hallbath:'full bath', halfbath:'half bath', basement:'basement', exterior:'outside'}[t] || r[1].toLowerCase().replace(/ \d+$/, '');
        grp.push(n > 1 ? n + ' ' + w + (/s$/.test(w) ? '' : 's') : w);
      });
      var line = grp.length > 1 ? grp.slice(0, -1).join(', ') + ' and ' + grp[grp.length - 1] : grp.join('');
      main.querySelector('#bk-rsum').textContent = line.charAt(0).toUpperCase() + line.slice(1) + '.';
    }
    /* ---------- Spatial intelligence (user, Nov 2026) ----------
       Your photos -> the orb -> Your rooms. The photo being read sits highlighted on the left; the orb
       (RI.SpatialIntelligenceCore, sicore.js) walks through the steps for it: scanning, structure, room type, size; then the
       photo moves to its room tile. What it shows comes from the reading (room, what it saw, the rooms it could be) and the
       size measured for that room, marked Estimate until the owner confirms it; nothing is made up for show. Results play
       in order, a little behind the real reading, faster when many wait. Photos it could not place collect in "Needs you"
       and come back as questions. Reduced motion: nothing moves; the steps and tiles update. */
    var stg = null, EIN = 'cubic-bezier(.45,0,.2,1)';
    function T(x, y, sc){ return 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)' + (sc != null ? ' scale(' + sc + ')' : ''); }
    function sleep(ms){ return new Promise(function(ok){ setTimeout(ok, A.reduce ? 0 : ms); }); }
    function stage(){
      var el = main.querySelector('#bk-stage');
      if(!stg || stg.el !== el){
        stg = {el:el, seen:{}, landed:{}, src:{}, queue:[], busy:false, cards:{}, first:true, finishing:false, act:'',
          core:RI.SpatialIntelligenceCore.create(el.querySelector('#bk-core'), {reduce:A.reduce})};
      }
      return stg;
    }
    function rel(el){ var s0 = stg.el.getBoundingClientRect(), r = el.getBoundingClientRect(); return {x:r.left - s0.left, y:r.top - s0.top, w:r.width, h:r.height}; }
    function place(sel, x, y, w){ var e = stg.el.querySelector(sel); e.style.left = Math.round(x) + 'px'; e.style.top = Math.round(y) + 'px'; if(w) e.style.width = Math.round(w) + 'px'; }
    /* Three columns on a computer. On a tablet or phone: your photos, then the orb, then your rooms */
    function geo(){
      var S = stg, W = S.el.clientWidth, narrow = W < 960, tab = narrow && W >= 600, g = {W:W, narrow:narrow};
      var tl = S.el.querySelector('#bk-tiles'), core = S.el.querySelector('#bk-core'), sh = S.el.querySelector('.bk-sh'), top0 = sh.offsetTop + sh.offsetHeight + 16;
      S.el.classList.toggle('is-narrow', narrow);
      if(!narrow){
        var tw = Math.min(470, Math.round(W * .38)), left = W - 20 - tw, cl = 248, cw = left - 28 - cl;
        g.now = {x:26, y:top0 + 26, w:196, h:147}; g.pw = 96; g.ph = 72; g.pile = {x:26, y:g.now.y + g.now.h + 30};
        place('.bk-c1', 16, top0, 220); place('.bk-c2', cl, top0, cw); place('.bk-c3', left, top0, tw);
        place('#bk-pile-l', g.pile.x + g.pw + 16, g.pile.y + 12, 110);
        place('#bk-core', cl, top0 + 20, cw);
        tl.style.left = left + 'px'; tl.style.top = (top0 + 26) + 'px'; tl.style.width = tw + 'px'; tl.style.gridTemplateColumns = 'repeat(' + (tw > 400 ? 3 : 2) + ',minmax(0,1fr))';
      } else {
        var nw = tab ? 168 : 124;
        g.now = {x:16, y:top0 + 22, w:nw, h:Math.round(nw * .75)}; g.pw = tab ? 80 : 60; g.ph = Math.round(g.pw * .75);
        g.pile = {x:16 + nw + 18, y:g.now.y + g.now.h - g.ph - 4};
        place('.bk-c1', 16, top0, 200); place('#bk-pile-l', g.pile.x + g.pw + 16, g.pile.y + g.ph / 2 - 14, 110);
        var ct = g.now.y + g.now.h + 22; place('#bk-core', 12, ct, W - 24);
        var tt = ct + core.offsetHeight + 40; place('.bk-c3', 12, tt - 24, W - 24);
        tl.style.left = '12px'; tl.style.top = tt + 'px'; tl.style.width = (W - 24) + 'px'; tl.style.gridTemplateColumns = 'repeat(' + (tab ? 4 : 3) + ',minmax(0,1fr))';
      }
      var nowEl = S.el.querySelector('#bk-now'); place('#bk-now', g.now.x, g.now.y, g.now.w); nowEl.style.height = g.now.h + 'px';
      var H = Math.max(core.offsetTop + core.offsetHeight + 24, tl.offsetTop + tl.offsetHeight + 20, g.pile.y + g.ph + 40);
      if(S.el.style.height !== H + 'px') S.el.style.height = H + 'px';
      S.g = g; return g;
    }
    /* Every photo of this house and what is happening to it, in the order it was added */
    function batch(){
      var out = [];
      rooms.forEach(function(r){ (h.photos[r[0]] || []).forEach(function(p){ out.push({p:p, k:r[0], s:'placed'}); }); });
      (h.photos.unsorted || []).forEach(function(p){ out.push({p:p, k:'unsorted', s:p.state !== 'done' ? p.state : p.unsure && !reading[p.id] ? 'unsure' : 'reading'}); });
      Object.keys(pending).forEach(function(k){ pending[k].forEach(function(p){ out.push({p:p, k:k, s:p.state}); }); });
      return out.sort(function(a, b){ return (a.p.n || 0) - (b.p.n || 0); });
    }
    function drawPile(list){
      var S = stg, g = S.g, wait = list.filter(function(x){ return x.p.id !== S.playing && !S.landed[x.p.id] && x.s !== 'fail' && x.s !== 'unsure' && x.s !== 'placed'; })
        .concat(S.queue.filter(function(it){ return it.id !== S.playing; }).map(function(it){ return {p:it.p}; }));
      var el = S.el.querySelector('#bk-pile');
      el.style.transform = T(g.pile.x, g.pile.y);
      el.innerHTML = wait.slice(0, 4).map(function(x, i){ return '<img src="' + x.p.src + '" alt="" style="width:' + g.pw + 'px;height:' + g.ph + 'px;transform:translate(' + (i * 2) + 'px,' + (-i * 3) + 'px) rotate(' + ([-4, 3, -2, 5][i]) + 'deg);z-index:' + (10 - i) + '">'; }).join('');
      S.el.querySelector('#bk-pile-l').innerHTML = wait.length ? '<b>' + wait.length + '</b> waiting' : (S.playing ? 'Last photo' : '');
    }
    /* A room's size for its tile: the estimate from the photos until the owner confirms it */
    function tileSize(k){ var s0 = h.sizes[k]; if(!s0 || !s0.l) return ''; var est = s0.src === 'photo' && !s0.ok; return '<em class="bk-tsz"' + (est ? ' title="Estimate from your photos"' : '') + '>' + (est ? '≈ ' : '') + s0.l + ' × ' + s0.w + ' ft' + (est ? '' : ' ✓') + '</em>'; }
    function drawTiles(fresh){
      var S = stg, by = {};
      Object.keys(S.landed).forEach(function(id){ (by[S.landed[id]] = by[S.landed[id]] || []).push(id); });
      var rs = rooms.filter(function(r){ return r[0] !== 'other' || (by.other || []).length; });
      function stack(ids){ return ids.slice(-3).map(function(id){ return '<img src="' + (S.src[id] || '') + '" alt=""' + (id === fresh ? ' class="new"' : '') + '>'; }).join(''); }
      var hl = by.help || [];
      S.el.querySelector('#bk-tiles').innerHTML = rs.map(function(r){
        var ids = by[r[0]] || [], n = ids.length;
        return '<li class="bk-tile' + (n ? ' on' : '') + '" data-k="' + r[0] + '"><span class="bk-stack">' + (n ? stack(ids) : RI.icon(iconFor(r))) + '</span><b>' + RI.esc(r[1]) + '</b><small>' + (n ? n + ' photo' + (n === 1 ? '' : 's') : 'Waiting') + '</small>' + (n ? tileSize(r[0]) : '') + '</li>';
      }).join('') + '<li class="bk-tile help' + (hl.length ? ' has' : '') + '" data-k="help"><span class="bk-stack">' + (hl.length ? stack(hl) : '<span class="q">?</span>') + '</span><b>Needs your input</b><small>' + (hl.length ? hl.length + ' to check' : 'Not sure ones') + '</small></li>';
      geo();
    }
    function hit(k){ var b = stg.el.querySelector('.bk-tile[data-k="' + k + '"]'); if(b && !A.reduce){ b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } }
    function tileAt(k){ var e = stg.el.querySelector('.bk-tile[data-k="' + k + '"] .bk-stack') || stg.el.querySelector('.bk-tile[data-k="help"] .bk-stack'), r = rel(e); return {x:r.x + r.w / 2, y:r.y + r.h / 2, r:r}; }
    function fly(el, to, ms, ease){ var from = el.style.transform; el.style.transform = to; if(A.reduce) return Promise.resolve(); return el.animate([{transform:from}, {transform:to}], {duration:ms, easing:ease || EIN, fill:'forwards'}).finished.catch(function(){}); }
    function land(it, fresh){ var S = stg; S.landed[it.id] = it.k; drawTiles(fresh ? it.id : null); hit(it.k); counters(); }
    /* ---- one photo, read: it comes up highlighted, the orb goes through the real steps for it, then it goes to its room ---- */
    async function play(it, slow, f){
      var S = stg, g = geo(), p = it.p, c = S.core, sp = function(a, b){ return (slow ? a : b) * f; }, n = Object.keys(S.landed).length + 1;
      S.playing = it.id; drawPile(batch());
      var el = doc.createElement('div'); el.className = 'bk-fl'; el.style.width = g.now.w + 'px'; el.style.height = g.now.h + 'px';
      el.innerHTML = '<img src="' + p.src + '" alt=""><span class="bk-fl-tag">Analysing</span><i class="bk-fl-scan"></i>';
      el.style.transform = T(g.pile.x, g.pile.y, (g.pw / g.now.w).toFixed(3)); S.el.appendChild(el);
      await fly(el, T(g.now.x, g.now.y, 1), sp(420, 260));
      el.classList.add('is-now');
      var sees = p.sees && p.sees.length ? p.sees.slice() : null, of = [n, S.total];
      c.set('scan', {step:0, of:of});
      await sleep(sp(700, 240));
      c.set('structure', {step:1, of:of, sees:sees});
      await sleep(sp(900, 280));
      if(it.k !== 'help'){
        var room = nameOf(it.k), r = roomOf(it.k), size = null, note = '', skip = !(r && sizeable(r));
        var mine = !!it.mine;
        if(!mine){ c.set('identify', {step:2, room:room, sees:sees}); await sleep(sp(700, 260)); }
        if(!skip){
          c.set('dims', {step:3, room:room, sees:sees, mine:mine});
          /* The size is measured for the room from its photos; wait for it briefly, show it only when it is real */
          var t0 = Date.now(); while(measuring[it.k] && Date.now() - t0 < 2200) await sleep(120);
          var s0 = h.sizes[it.k];
          if(s0 && s0.l) size = {l:s0.l, w:s0.w, verified:!(s0.src === 'photo' && !s0.ok)};
          else note = h.measured[it.k] === 'none' ? 'Could not estimate it from these photos' : 'Not estimated yet';
          c.set('dims', {step:3, room:room, sees:sees, size:size, note:note, mine:mine});
          await sleep(sp(900, 300));
        }
        /* Step 5 (Nov 30): the work and items this photo shows, one at a time on one Found line, fewer when many
           photos wait; then the photo's sum. How each item looks is read too and kept, never shown. */
        var fnd = A.Find ? A.Find.forPhoto(h, it.k, p) : [], sum = null, nt = skip ? 'Not measured outside' : note;
        if(fnd.length){
          var show = f < .6 ? fnd.slice(0, 2) : f < 1 ? fnd.slice(0, 3) : fnd;
          for(var j = 0; j < show.length; j++){ c.set('find', {step:4, room:room, size:size, note:nt, skipDims:skip, mine:mine, found:{c:show[j].c, t:show[j].t, n:j + 1}}); await sleep(sp(850, 380)); }
          var cs = []; fnd.forEach(function(x){ if(cs.indexOf(x.c) < 0) cs.push(x.c); });
          sum = {c:cs.length + (cs.length === 1 ? ' kind of work' : ' kinds of work'), t:cs.join(', '), n:fnd.length};
        }
        c.set('done', {room:room, sees:sees, size:size, note:nt, skipDims:skip, mine:mine, found:sum});
      } else {
        c.set('unsure', {step:2, alts:(p.alts || []).filter(function(k){ return roomOf(k); }).slice(0, 2).map(nameOf), newType:p.newType ? typeName(p.newType) : '', sees:sees});
      }
      await sleep(sp(700, 220));
      el.classList.remove('is-now');
      var b = tileAt(it.k).r, sc = Math.min(b.w / g.now.w, b.h / g.now.h);
      await fly(el, T(b.x + (b.w - g.now.w * sc) / 2, b.y + (b.h - g.now.h * sc) / 2, sc.toFixed(3)), sp(520, 340));
      el.remove(); S.playing = null; land(it, true); header();
      await sleep(sp(200, 60));
    }
    async function pump(){
      var S = stg; if(S.busy) return; S.busy = true;
      while(S.queue.length && S.el.isConnected){
        var it = S.queue.shift(), n = Object.keys(S.landed).length, now = batch().filter(function(x){ return x.p.id === it.id; })[0];
        if(!now || (now.s !== 'placed' && now.s !== 'unsure')) continue;
        it.k = now.s === 'placed' ? now.k : 'help';
        /* A new photo the homeowner put in a room: the room is known (no detecting); it is read now, then measured */
        it.mine = !!it.p.fresh; if(it.mine){ delete it.p.fresh; A.put(h); maybeMeasure(it.k); }
        if(h.again && it.k !== 'help' && h.again.rooms.indexOf(it.k) < 0) h.again.rooms.push(it.k);
        if(A.reduce || !S.el.offsetWidth){ land(it); if(h.again) h.again.read = (h.again.read || 0) + 1; continue; }
        await play(it, n < 2, S.queue.length > 8 ? .4 : S.queue.length > 4 ? .5 : S.queue.length > 1 ? .75 : 1);
        if(h.again){ h.again.read = (h.again.read || 0) + 1; header(); counters(); }
      }
      S.busy = false; S.playing = null;
      if(S.el.isConnected && !h.sortedOnce) drawSorting();
    }
    /* ---- questions on the stage, for the photos it could not place ---- */
    function cardXY(c){ var g = stg.g, cw = c.offsetWidth; return T(g.narrow ? (g.W - cw) / 2 : 20 + (+c.dataset.slot) * (cw + 16), g.now.y - 6); }
    function popCard(p){
      var S = stg, used = Object.keys(S.cards).map(function(id){ return +S.cards[id].dataset.slot; }), slot = used.indexOf(0) < 0 ? 0 : 1, k = pickParts(p);
      var c = doc.createElement('div'); c.className = 'bk-fc'; c.dataset.slot = slot; c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Which room is this photo?');
      c.innerHTML = '<div class="bk-fc-in"><img src="' + p.src + '" alt="' + RI.esc(p.name || 'Photo') + '"><b>Which room is this?</b><small>' + k.q + '</small>' + k.html + '</div>';
      S.el.appendChild(c); RI.fillIcons(c); S.cards[p.id] = c;
      var hb = tileAt('help').r; c.style.transform = cardXY(c);
      if(!A.reduce) c.animate([{transform:T(hb.x, hb.y, .2), opacity:0}, {transform:c.style.transform, opacity:1}], {duration:620, delay:slot * 160, easing:'cubic-bezier(.2,.7,.2,1.15)', fill:'backwards'});
    }
    function unCard(id, k){
      var S = stg, c = S.cards[id]; delete S.cards[id];
      function done(){ c.remove(); if(k) land({id:id, k:k}, true); else { delete S.landed[id]; drawTiles(); } if(S.el.isConnected && !h.sortedOnce) drawSorting(); }
      if(A.reduce || !k){ if(!k && !A.reduce) c.animate([{opacity:1}, {opacity:0}], {duration:240, fill:'forwards'}).onfinish = done; else done(); return; }
      var b = tileAt(k).r, cw = c.offsetWidth, chh = c.offsetHeight;
      c.animate([{transform:c.style.transform, opacity:1}, {transform:T(b.x + b.w / 2 - cw / 2, b.y + b.h / 2 - chh / 2, (b.h / chh).toFixed(3)), opacity:0}], {duration:560, easing:EIN, fill:'forwards'}).onfinish = done;
    }
    function fadeCard(id){ var c = stg.cards[id]; delete stg.cards[id]; if(A.reduce) c.remove(); else c.animate([{opacity:1}, {opacity:0}], {duration:200, fill:'forwards'}).onfinish = function(){ c.remove(); }; }
    function header(){
      var S = stg, list = S.list || [], tot = S.total || 0, read = Object.keys(S.landed).length, left = Math.max(0, tot - read), b, sm, act;
      var fails = list.filter(function(x){ return x.s === 'fail'; }).length, up = list.filter(function(x){ return x.s === 'up'; }).length, nU = Object.keys(S.landed).filter(function(id){ return S.landed[id] === 'help'; }).length;
      if(S.finishing){ b = 'All sorted'; sm = 'Every photo is in a room'; act = ''; }
      else if(S.asking){ b = nU + ' photo' + (nU === 1 ? ' needs' : 's need') + ' your input'; sm = 'Tap the room ' + (nU === 1 ? 'it' : 'each one') + ' shows'; act = 'later'; }
      else if(h.again){ var ag = h.again, rn = Math.min(ag.read || 0, ag.n), ln = ag.n - rn; b = 'Reading your new photos'; sm = rn + ' of ' + ag.n + ' read' + (ln ? ' · about ' + Math.max(5, Math.round(ln * 1.6 / 5) * 5) + ' seconds left' : ''); act = ''; }
      else { b = 'Reading your photos'; sm = read + ' of ' + tot + ' read' + (left ? ' · about ' + Math.max(5, Math.round(left * 1.6 / 5) * 5) + ' seconds left' : '') + (up ? ' · ' + up + ' uploading' : ''); act = 'add'; }
      var hb = S.el.querySelector('#bk-sh-b'); if(hb.textContent !== b) hb.textContent = b;
      S.el.querySelector('#bk-sh-s').innerHTML = RI.esc(sm) + (fails ? ' · ' + fails + ' did not upload <button type="button" class="linkbtn small" data-retryall="unsorted">Retry</button>' : '');
      if(S.act !== act){
        S.act = act;
        S.el.querySelector('#bk-sh-a').innerHTML = act === 'add' ? '<label class="btn btn-secondary btn-sm file-btn">' + RI.icon('plus','i-sm') + 'Add more<input type="file" accept="' + ACCEPT + '" multiple data-room="unsorted"></label>' :
          act === 'later' ? '<button type="button" class="linkbtn small" id="bk-later">Place them later</button>' : '';
        RI.fillIcons(S.el.querySelector('#bk-sh-a'));
      }
    }
    /* ---- called on every change: new results join the queue, answers go to their room, then questions or done ---- */
    function drawSorting(){
      var S = stage(); if(!S.el || !S.el.offsetWidth) return;
      if(!S.g) geo();
      var list = batch(), by = {};
      list.forEach(function(x){ by[x.p.id] = x; if(x.p.src) S.src[x.p.id] = x.p.src; });
      S.list = list; S.total = list.filter(function(x){ return x.s !== 'fail'; }).length;
      function kOf(x){ return !x ? null : x.s === 'placed' ? x.k : x.s === 'unsure' ? 'help' : null; }
      /* Opened with results already in (a reload): they count, without playing again */
      if(S.first){ list.forEach(function(x){ var k = kOf(x); if(k && !x.p.fresh){ S.seen[x.p.id] = true; S.landed[x.p.id] = k; } }); S.first = false; drawTiles(); }
      list.forEach(function(x){ var k = kOf(x); if(k && !S.seen[x.p.id]){ S.seen[x.p.id] = true; S.queue.push({id:x.p.id, p:x.p, k:k}); } });
      S.queue = S.queue.filter(function(it){ return by[it.id]; });
      /* A photo that changed after it landed: answered (Needs your input -> a room), or taken out */
      Object.keys(S.landed).forEach(function(id){
        var k = kOf(by[id]); if(k === S.landed[id]) return;
        if(S.cards[id]) unCard(id, k); else { if(k) S.landed[id] = k; else delete S.landed[id]; drawTiles(); }
      });
      var busy = working() || S.queue.length > 0 || S.busy || list.some(function(x){ return x.s === 'up' || x.s === 'reading'; }), unsure = list.filter(function(x){ return x.s === 'unsure'; });
      S.asking = !busy && unsure.length > 0 && !S.finishing;
      if(!S.asking) Object.keys(S.cards).forEach(function(id){ if(by[id] && by[id].s === 'unsure') fadeCard(id); });
      else unsure.forEach(function(x){ if(!S.cards[x.p.id] && Object.keys(S.cards).length < (S.g.narrow ? 1 : 2)) popCard(x.p); });
      S.el.classList.toggle('asking', !!S.asking); S.core.dim(!!S.asking);
      drawPile(list);
      if(!S.busy && !S.finishing){
        if(S.asking) S.core.set('ask', {count:unsure.length});
        else S.core.set('idle', {});
      }
      /* Everything has a room: the orb settles with a check, then the rooms */
      if(!busy && !unsure.length && S.total && !S.finishing){
        S.finishing = true; S.core.set('all', {});
        setTimeout(function(){ if(!S.el.isConnected) return; h.sortedOnce = true; againDone(); A.put(h); drawPhase(); }, A.reduce ? 0 : 1600);
      }
      header();
      if(S.queue.length && !S.busy) pump();
    }
    function relayout(){
      if(!main.isConnected){ removeEventListener('resize', relayout); return; }
      if(!stg || !stg.el.offsetWidth) return;
      geo(); drawPile(stg.list || []);
      Object.keys(stg.cards).forEach(function(id){ stg.cards[id].style.transform = cardXY(stg.cards[id]); });
    }
    addEventListener('resize', relayout);
    /* A room card: the cover photo with the count, or a drop area when it has none */
    function drawRoom(key){
      if(key === 'unsorted'){ drawUnsorted(); return; }
      var sec = main.querySelector('.rc2[data-room="' + key + '"]'); if(!sec) return;
      var done = h.photos[key] || [], pd = pending[key] || [], n = done.length, nm = RI.esc(nameOf(key));
      var up = pd.filter(function(p){ return p.state === 'up'; }), fl = pd.filter(function(p){ return p.state === 'fail'; });
      var m = sec.querySelector('.rc3-media'), cv = coverOf(key) || up[0];
      if(cv){
        var rest = done.filter(function(p){ return p !== cv; }), more = rest.length - 2;
        m.innerHTML = '<button type="button" class="rc3-cover" data-edit="' + key + '" tabindex="-1" aria-hidden="true"><img src="' + cv.src + '" alt=""></button>' +
          (n ? (sugIn(key) === n ? '<span class="rc3-ready is-sug">' + RI.icon('eye','i-sm') + 'Check</span>' : '<span class="rc3-ready">' + RI.icon('check','i-sm') + 'Ready</span>') + '<span class="rc3-cnt">' + RI.icon('camera','i-sm') + n + ' photo' + (n === 1 ? '' : 's') + '</span>' : '') +
          '<button type="button" class="rc3-edit" data-edit="' + key + '">' + RI.icon('pencil','i-sm') + 'Edit<span class="sr"> ' + nm + ' photos</span></button>' +
          (rest.length ? '<span class="rc3-mini" aria-hidden="true">' + rest.slice(0, 2).map(function(p){ return '<span><img src="' + p.src + '" alt=""></span>'; }).join('') + (more > 0 ? '<span class="more">+' + more + '</span>' : '') + '</span>' : '') +
          (up.length ? '<span class="rc3-up" data-p="' + up[0].id + '"><span>Uploading ' + up.length + ' photo' + (up.length === 1 ? '' : 's') + '</span><span class="th-bar"><i style="width:' + (up[0].pct || 0) + '%"></i></span></span>' : '');
      } else {
        var r0 = roomOf(key), gone = noRoomOk(key);
        m.innerHTML = '<div class="rc3-empty"><input type="file" accept="' + ACCEPT + '" multiple data-room="' + key + '" tabindex="-1" aria-hidden="true">' +
          '<span class="rc3-e-ic">' + RI.icon(r0 ? iconFor(r0) : 'camera') + '</span><span class="rc3-e-t"><b class="bk-none">No photos yet</b><span>Without photos this room shows as unverified.</span></span>' +
          '<span class="rc3-e-btns"><label class="rc3-chip">' + RI.icon('upload','i-sm') + 'Upload<input type="file" accept="' + ACCEPT + '" multiple data-room="' + key + '" aria-label="Upload photos of ' + nm + '"></label>' +
            '<label class="rc3-chip">' + RI.icon('camera','i-sm') + 'Camera<input type="file" accept="image/*" capture="environment" data-room="' + key + '" aria-label="Take a photo of ' + nm + '"></label></span>' +
          (gone ? '<button type="button" class="linkbtn small bk-noroom" data-noroom="' + key + '">There is no ' + nm + '</button>' : '') + '</div>';
      }
      var auto = done.some(function(p){ return p.auto; }), hint = sec.querySelector('.rc3-hint');
      if(hint) hint.innerHTML = n ? n + ' photo' + (n === 1 ? '' : 's') + (auto ? ' · sorted for you' : '') : A.hintFor((roomOf(key) || [])[2] || key);
      var dup = sec.querySelector('.bk-dup'); if(dup) dup.hidden = !done.some(function(p){ return (p.flags || []).indexOf('near') > -1; });
      if(fl.length) m.insertAdjacentHTML('beforeend', '<span class="rc3-fail">' + RI.icon('warn','i-sm') + '<span>' + fl.length + ' did not upload</span><button type="button" data-retryall="' + key + '">Retry</button><button type="button" data-dropfail="' + key + '">Remove</button></span>');
      sec.classList.toggle('has', !!(n || up.length));
      foot(key);
      if(editing && editing.key === key) drawEd();
    }
    function total(){ var n = 0; Object.keys(h.photos).forEach(function(k){ n += (h.photos[k] || []).length; }); Object.keys(pending).forEach(function(k){ n += pending[k].filter(function(p){ return p.state === 'up'; }).length; }); return n; }
    /* The submit bar counts, live. While the board reads (Nov 30), only what it has shown counts, so the numbers never
       run ahead of the photos on screen */
    function counts(){
      var rs = rooms.filter(function(r){ return r[0] !== 'other' || A.photoCount(h, 'other'); });
      var live = !h.sortedOnce && !!(stg && stg.el && stg.el.isConnected), has = {};
      if(live) Object.keys(stg.landed).forEach(function(id){ has[stg.landed[id]] = 1; });
      var withP = rs.filter(function(r){ return live ? has[r[0]] : A.photoCount(h, r[0]); }).length;
      var szk = Object.keys(h.sizes).filter(function(k){ return h.sizes[k] && h.sizes[k].l && (!live || has[k]); });
      var est = szk.filter(function(k){ return h.sizes[k].src === 'photo' && !h.sizes[k].ok; }).length;
      return {rs:rs, rooms:rs.length, withP:withP, sizes:szk.length, est:est, unver:rs.length - withP, live:live, read:live ? Object.keys(stg.landed).length : 0, total:live ? (stg.total || 0) : 0,
        unsorted:(h.photos.unsorted || []).filter(function(p){ return p.state === 'done' && !reading[p.id] && !p.fresh; }).length};
    }
    /* The pill, the bottom bar and the step bar. On Check what we found the bar is the room's (ckBar) */
    function counters(){
      var c = counts(), added = A.photoCount(h) + c.unsorted;
      var none = !added && !Object.keys(pending).some(function(k){ return pending[k].length; });
      var wb = doc.querySelector('.wiz-bar'); if(wb) wb.classList.toggle('wb-empty', none);
      main.querySelector('#rp3-prog').innerHTML = none || h.sortedOnce ? '' : '<p><b>' + c.withP + ' of ' + c.rooms + ' rooms</b> ' + (c.live ? 'read so far' : 'have photos') + '</p><span class="rp3-seg" aria-hidden="true">' + c.rs.map(function(r, i){ return '<i' + (i < c.withP ? ' class="on"' : '') + '></i>'; }).join('') + '</span>';
      var bar = doc.getElementById('sub-sum');
      if(bar && none) bar.innerHTML = '<span class="sb-short"><b>Add photos</b> to start</span><span class="sb-long"><b>Add your photos to start.</b> We sort them into rooms for you.</span>';
      else if(bar && h.again){ var an = Math.min(h.again.read || 0, h.again.n); bar.innerHTML = '<span class="sb-short"><b>' + an + '/' + h.again.n + '</b> new read</span><span class="sb-long"><b>' + an + ' of ' + h.again.n + '</b> new photo' + (h.again.n === 1 ? '' : 's') + ' read<span class="sb-dot">·</span>then back to your rooms</span>'; }
      else if(bar && c.live) bar.innerHTML = '<span class="sb-short"><b>' + c.read + '/' + c.total + '</b> photos read</span><span class="sb-long"><b>' + c.read + ' of ' + c.total + '</b> photos read<span class="sb-dot">·</span>' + c.withP + ' room' + (c.withP === 1 ? '' : 's') + ' so far' + (c.sizes ? '<span class="sb-dot">·</span>' + c.sizes + ' size' + (c.sizes === 1 ? '' : 's') + (c.est ? ', ' + c.est + ' to confirm' : '') : '') + '</span>';
      else if(bar && !h.sortedOnce) bar.innerHTML = '<span class="sb-short"><b>' + c.withP + '/' + c.rooms + '</b> rooms with photos</span><span class="sb-long"><b>' + c.withP + ' of ' + c.rooms + '</b> rooms have photos<span class="sb-dot">·</span>' + c.sizes + ' size' + (c.sizes === 1 ? '' : 's') + (c.est ? ', ' + c.est + ' to confirm' : '') + (c.unsorted ? '<span class="sb-dot">·</span>' + c.unsorted + ' photo' + (c.unsorted === 1 ? '' : 's') + ' to place' : '') + (c.unver ? '<span class="sb-dot">·</span><span class="sb-un">' + c.unver + ' will show as unverified</span>' : '') + '</span>';
      metaRefresh(h);
      return c;
    }
    function totals(){
      var c = counters(), inRooms = A.photoCount(h), added = inRooms + c.unsorted;
      if(main.querySelector('#ph-total')) main.querySelector('#ph-total').innerHTML = added ? '<span class="up3-ok"><span class="c">' + RI.icon('check') + '</span>' + added + ' photo' + (added === 1 ? '' : 's') + ' added · ' + (c.unsorted ? inRooms + ' in rooms' : 'all in rooms') + '</span>' : '';
      /* "looks like another photo" goes once that other photo is gone */
      Object.keys(h.photos).forEach(function(k){ (h.photos[k] || []).forEach(function(p){ if((p.flags || []).indexOf('near') > -1 && !photoTwin(p)) p.flags = p.flags.filter(function(x){ return x !== 'near'; }); }); });
      var fl = {small:0, blurry:0, near:0}; Object.keys(h.photos).forEach(function(k){ (h.photos[k] || []).forEach(function(p){ (p.flags || []).forEach(function(x){ if(fl[x] != null) fl[x]++; }); }); });
      var parts = []; if(fl.blurry) parts.push(fl.blurry + ' may be blurry'); if(fl.small) parts.push(fl.small + ' too small'); if(fl.near) parts.push(fl.near + ' look' + (fl.near > 1 ? '' : 's') + ' like another photo');
      /* which photos (user, Dec 4): See which ones opens them in one window, to keep or remove each */
      main.querySelector('#flags-sum').innerHTML = parts.length ? '<p class="rp2-flags">' + RI.icon('eye','i-sm') + '<span><b>' + parts.join(', ') + '.</b> They are kept. ' + (fl.near && !fl.blurry && !fl.small ? 'More angles help, and we count everything once.' : 'A sharper photo helps.') + '</span><button type="button" class="btn btn-secondary btn-sm ck-mini-btn rp2-see" data-flags-see>' + RI.icon('eye','i-sm') + 'See which ones</button></p>' : '';
      RI.fillIcons(main.querySelector('#flags-sum'));
      drawPhase();
    }
    /* ---------- Check what we found (client, Nov 30): after the reading, room by room. Your rooms down the left (a
       picker on a phone); the room card: its photos, room type, size and Move a photo; then the work found, by Sam's
       components, each item with how many or how much we could see and Change; the questions (usually here but not in
       the photos, or not sure it is there); and Something else we missed. Items are accepted when the room is
       confirmed (no press per item). How each item looks is never shown here. findings.js prices the answers. ---------- */
    var ckPh = 0, ckEd = null, ckDraft = '', ckMore = false, ckMoreN = '', ckV = null, againMsg = '';
    /* Something else we missed: the item picked from our list, its kind of work, the search, and Not in our list (typed) */
    var ckPick = '', ckPickC = '', ckPkQ = '', ckTyped = false;
    var ckMoreC = '', ckMoreF = null, ckMoreSrc = ''; /* the typed form: its work, and its photo held until Add it (user, Dec 4) */
    /* The item just added, confirmed by a card where the list was (user, Dec 4): {id, n, key, src, photo} */
    var ckDone = null;
    /* Which component rows are open, by 'room|component' (user, Dec 2): a row with a question starts open, the rest
       closed; after that the homeowner's own clicks count, so a row never closes when its question is answered */
    var ckOpen = {};
    /* ---- New photos after the first reading (user, Nov 30): they wait, marked "not read yet", while the homeowner adds
       and changes what they want; "Read new photos" opens the board again for them only. A photo put in a room by the
       homeowner keeps its room (no detecting); one added without a room is sorted then. Rooms that got new photos are
       opened again to check. ---- */
    function freshOf(k){ return (h.photos[k] || []).filter(function(p){ return p.fresh && p.state === 'done'; }); }
    function freshAll(){ var out = []; Object.keys(h.photos).forEach(function(k){ freshOf(k).forEach(function(p){ out.push([k, p]); }); }); return out; }
    function startReread(){
      var fr = freshAll(); if(!fr.length) return;
      if(working()){ RI.toast('A few photos are still uploading. One moment.', 'clock'); return; }
      h.again = {rooms:[], n:fr.length, read:0}; h.sortedOnce = false; ckEd = null; ckMore = false; ckDone = null;
      if(stg) stg.finishing = false;
      fr.forEach(function(x){ if(x[0] === 'unsorted'){ delete x[1].fresh; read(x[1]); } });
      saved(h); totals();
      var bk = main.querySelector('#bk'); if(bk) bk.scrollIntoView({block:'start', behavior:A.reduce ? 'auto' : 'smooth'});
    }
    function againDone(){
      var ag = h.again; if(!ag) return; delete h.again;
      h.check = h.check || {}; ag.rooms = ag.rooms.filter(function(k){ return roomOf(k); });

      if(ag.rooms.length){ h.checkAt = ag.rooms[0]; ckPh = 0; }
      var names = ag.rooms.map(function(k){ return ckName(roomOf(k)).toLowerCase(); });
      againMsg = (ag.n === 1 ? 'Your new photo is read.' : 'Your ' + ag.n + ' new photos are read.') + (names.length ? ' Have a look at the ' + (names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]) + '.' : '');
    }
    var CK_SRC = {seen:'seen in your photos', room:'from the room size', you:'your number', allow:'4 per room, not asked', lib:'from your new photo'};
    function ckRooms(){ return rooms.filter(function(r){ return r[0] !== 'other' || A.photoCount(h, 'other'); }); }
    function ckC(k){ h.check = h.check || {}; return h.check[k] = h.check[k] || {}; }
    function ckName(r){ var c = h.check && h.check[r[0]]; return c && c.type && c.type !== A.Find.baseType(h, r) ? A.Find.typeName(c.type) : r[1]; }
    /* Every room is taken as we found it (user, Nov 30): no Confirm per room. The homeowner changes what is wrong,
       answers what we were not sure of in each room's list, and submits; Submit reminds, never blocks. */
    function ckCur(){ var rs = ckRooms(), k = h.checkAt; if(!rs.some(function(r){ return r[0] === k; })) k = (rs[0] || [])[0]; return k; }
    function ckNextKey(cur){ var rs = ckRooms(), i = rs.findIndex(function(r){ return r[0] === cur; }); return rs.length > 1 ? rs[(i + 1) % rs.length][0] : null; }
    function ckState(r){
      var k = r[0], nf = freshOf(k).length;
      if(nf) return ['new', nf + ' new, not read'];
      if(!A.photoCount(h, k)) return ['none', 'No photos'];
      var v = A.Find.view(h, k); return v && v.open ? ['ask', v.open + ' to answer'] : ['done', 'Ready'];
    }
    /* The questions of every room: what the photos did not show, or what we are not sure of. Each is answered in its
       room's list; the bar and Submit count the open ones (the list of all of them first was removed, user, Dec 1) */
    function ckAllQs(rs){
      var out = [];
      rs.forEach(function(r){ var v = A.Find.view(h, r[0]); if(!v || !v.photos.length) return; v.items.forEach(function(it){ if(it.status !== 'seen') out.push({r:r, v:v, it:it}); }); });
      return out;
    }
    /* a or an, none for a plural ("interior doors", and "walls and ceiling" by its first word) */
    function ckA(w){ return (/s$/.test(w) || /^\S+s\b/.test(w) ? '' : /^[aeiou]/i.test(w) ? 'an ' : 'a ') + w; }
    function ckThumb(v, it){
      var p = it.ph > -1 && v.photos[it.ph];
      if(p && it.box){ var b = it.box, sw = 100 / b[2] * 100, px = b[2] >= 100 ? 0 : b[0] / (100 - b[2]) * 100, py = b[3] >= 100 ? 0 : b[1] / (100 - b[3]) * 100; return '<span class="ck-th" style="background-image:url(\'' + p.src + '\');background-size:' + sw.toFixed(1) + '% auto;background-position:' + px.toFixed(1) + '% ' + py.toFixed(1) + '%"></span>'; }
      if(p) return '<img class="ck-th" src="' + p.src + '" alt="">';
      return '<span class="ck-th none">' + RI.icon('camera','i-sm') + '</span>';
    }
    /* ---------- What an assembly includes (user, Dec 7): so Sam sees Room > Component > Assembly > Items, like the
       architecture PDF's "Included materials". Each found thing (Sam's assembly) lists the items its job uses:
       the product and the extra materials, with amounts. No labor: Sam does not want it shown (Dec 8). One list, not per
       goal (user); no prices, they come
       on the price step. No level labels on the screen (user). "View details" opens it as a tooltip on hover or keyboard
       focus, and on a tap where there is no hover (user, Dec 7); Esc closes it. Sample data. In main since Dec 10 (Sam,
       8 Dec call, C1: show the assemblies and their items, never the labor); it was ?v=2 only before. ---------- */
    /* [name, amount, kind]. Amount: '{q}' = what was found; {k:per unit, u:unit, w:waste} works it out */
    var CK_INC = {
      k1:[['Base and wall cabinets', '{q}', 'prod'], ['Pulls and hinges', '18 positions', 'prod'], ['Primer and paint, or trim and fillers', 'in the job', 'mat']],
      k2:[['Countertop', '{q}', 'prod'], ['Sink cutout', '1 each', 'mat'], ['Edges, end caps and adhesive', 'in the job', 'mat']],
      k3:[['Sink and faucet', '1 set', 'prod'], ['Drain kit and supply lines', 'in the job', 'mat']],
      k4:[['Backsplash tile', {k:1, u:'sq ft', w:.1}, 'prod'], ['Thinset mortar', {k:.08, u:'bags', w:.1}, 'mat'], ['Grout', {k:.15, u:'lb', w:.1}, 'mat']],
      k6:[['Light fixture', '{q}', 'prod'], ['Mounting kit and wire nuts', 'in the job', 'mat']]
    };
    /* Everything else: the usual items for that kind of work */
    function ckIncList(it){
      if(CK_INC[it.id]) return CK_INC[it.id];
      var light = /light/i.test(it.n);
      return ({
        floor:[['Flooring', {k:1, u:'sq ft', w:.1}, 'prod'], ['Underlayment or adhesive', '{q}', 'mat'], ['Transitions', 'one per doorway', 'mat']],
        paint:[['Paint', 'for {q}', 'prod'], ['Primer on patches', 'spot prime only', 'mat']],
        trim:[[it.n, '{q}', 'prod'], ['Nails, caulk and paint', 'in the job', 'mat']],
        doors:[[it.n, '{q}', 'prod'], ['Hinges and handle', 'one set per door', 'mat']],
        elec:light ? [[it.n, '{q}', 'prod'], ['Mounting kit and wire nuts', 'in the job', 'mat']]
          : [['Device and cover plate', '{q}', 'prod']]
      })[it.k || it.comp] || [[it.n, '{q}', 'prod'], ['Fittings and materials that go with it', 'in the job', 'mat']];   /* it.k: the kind of work, in ?v=3 */
    }
    function ckAmt(a, it){
      var q = it.q, qt = q == null ? '' : A.Find.qtyText(q, it.u) + (it.u ? '' : ' each');
      if(a && typeof a === 'object'){ if(q == null) return 'needs the size'; var n = q * (1 + (a.w || 0)) * a.k; n = a.u === 'sq ft' ? Math.round(n) : Math.max(1, Math.ceil(n)); return n + ' ' + a.u + (a.w ? ', with ' + Math.round(a.w * 100) + '% waste' : ''); }
      a = String(a || ''); if(a.indexOf('{q}') < 0) return a;
      return q == null ? 'needs the size' : a.replace('{q}', qt);
    }
    function ckTip(v, it){
      var tid = 'ck-tip-' + RI.esc(v.key + '-' + it.id), KIC = {prod:['tag', 'Product'], mat:['tool', 'Material']};
      var body = it.named ? '<span class="ck-inc-n">' + (it.lib ? 'From our list. Its materials are set when it is priced.' : 'Named by you. A contractor prices it.') + '</span>'
        : '<span class="ck-inc-l">' + ckIncList(it).map(function(y){ var k = KIC[y[2]] || KIC.mat;
            return '<span class="ck-inc-i"><span class="ic" aria-hidden="true">' + RI.icon(k[0], 'i-sm') + '</span><b>' + RI.esc(y[0]) + '</b><small>' + k[1] + ' · ' + RI.esc(ckAmt(y[1], it)) + '</small></span>'; }).join('') + '</span>' +
          '<span class="ck-inc-n">Products and prices come on the next step.</span>';
      return '<span class="ck-tipw"><button type="button" class="ck-link ck-inc" data-ck="inc" aria-expanded="false" aria-describedby="' + tid + '">' + RI.icon('info', 'i-sm') + 'View details</button>' +
        '<span class="ck-tip" role="tooltip" id="' + tid + '"><span class="ck-tip-t">Products and materials</span>' + body + '</span></span>';
    }
    function ckRow(v, it){
      var a = it.a || {}, nm = RI.esc(it.n), id = RI.esc(it.id), kind = v.name.replace(/\s*\d+$/, ''), rk = ' data-ckkey="' + v.key + '"';
      if(it.status !== 'seen' && !a.ans){
        var btns = it.status === 'usual'
          ? '<label class="btn btn-primary btn-sm file-btn">' + RI.icon('camera','i-sm') + 'Add a photo<input type="file" accept="' + ACCEPT + '" multiple data-room="' + v.key + '" data-ckfor="' + id + '" aria-label="Add a photo of the ' + nm.toLowerCase() + '"></label><button type="button" class="btn btn-secondary btn-sm" data-ck="no">Not in this room</button><button type="button" class="btn btn-secondary btn-sm" data-ck="unsure">Not sure</button>'
          : '<button type="button" class="btn btn-secondary btn-sm" data-ck="yes">Yes, it is there</button><button type="button" class="btn btn-secondary btn-sm" data-ck="no">No</button>';
        var why = it.status === 'usual' ? RI.esc(kind + (/s$/.test(kind) ? '' : 's')) + ' usually have ' + ckA(nm.toLowerCase()) + '. It is not in your photos.' : 'We think we saw ' + ckA(nm.toLowerCase()) + ', but we are not sure.';
        return '<li class="ck-it q" data-ckit="' + id + '"' + rk + '>' + ckThumb(v, it) + '<span class="ck-nm"><b>' + nm + (it.status === 'unsure' ? '?' : '') + '</b><small>' + why + '</small></span><span class="ck-ans">' + btns + '</span></li>';
      }
      if(a.ans === 'no' || a.ans === 'unsure'){
        var okA = a.ans === 'yes' || a.ans === 'photo';
        return '<li class="ck-it res' + (a.ans === 'no' ? ' gone' : '') + '" data-ckit="' + id + '"' + rk + '><span class="ck-th none">' + RI.icon(a.ans === 'no' ? 'x' : okA ? 'check' : 'info','i-sm') + '</span><span class="ck-nm"><b>' + nm + '</b><small>' +
          ({no:'It leaves the price. Undo if it is there.', unsure:'"Not sure" is never counted as $0. It stays listed so a contractor checks it.', yes:'It is in the price.', photo:'It is in the price. Your photo is read with your new photos.'})[a.ans] + '</small></span>' +
          '<span class="ck-res"><span class="ck-st' + (okA ? ' ok' : '') + '">' + ({no:'Not in this room', unsure:'Needs checking, not in the total', yes:'Yes, it is there', photo:'Photo added'})[a.ans] + '</span><button type="button" class="ck-link" data-ck="undo">' + RI.icon('refresh','i-sm') + 'Undo</button></span></li>';
      }
      /* Allowance (Sam, doc section 5): never asked, marked so it is clear where the number came from */
      var tag = it.src === 'allow' ? 'Allowance' : it.lib ? 'From our list' : a.ans === 'photo' ? 'From your new photo' : a.ans === 'yes' ? 'You said it is there' : it.named ? 'Named by you' : a.q != null ? 'Changed by you' : '';
      var src = it.lib ? CK_SRC.lib : it.named ? 'a contractor prices it' : CK_SRC[it.src] || '';
      /* picked from our list with a photo: their photo, and "Not read yet" until the new photos are read */
      var own = it.lib && it.fp ? ckPhotoFp(v.key, it.fp) : null, wait = own && (own.fresh || own.state !== 'done');
      if(wait) src = 'read with your new photos';
      var hh = '<li class="ck-it" data-ckit="' + id + '"' + rk + ' tabindex="0">' + (it.allow ? '<span class="ck-th none ck-th-allow" aria-hidden="true">' + RI.icon('tag','i-sm') + '</span>' : own ? '<img class="ck-th" src="' + own.src + '" alt="">' : ckThumb(v, it)) + '<span class="ck-nm"><b>' + nm + (tag ? '<span class="ck-tag">' + tag + '</span>' : '') + '</b><small>' + RI.esc(it.d || '') + '</small>' +
          ckTip(v, it) + '</span>' +
        '<span class="ck-q">' + (wait ? '<b class="ck-q0">Not read yet</b>' : it.q == null ? '<b class="ck-q0">Needs the size</b>' : '<b>' + A.Find.qtyText(it.q, it.u) + '</b>') + '<small class="' + (it.src === 'you' ? 'you' : '') + '">' + src + '</small></span>' +
        '<button type="button" class="ck-chg" data-ck="edit" aria-expanded="' + (ckEd === it.id) + '" aria-label="Change ' + nm + '">' + RI.icon('pencil','i-sm') + 'Change</button>';
      if(ckEd === it.id){
        var was = it.q0 != null ? it.q0 : it.q, seen = was == null ? 'No size yet.' : it.allow ? 'An allowance of ' + was + ' per room. Change it if you know the number.' : it.src === 'room' ? 'From the room size: ' + A.Find.qtyText(was, it.u) + '.' : 'We saw ' + A.Find.qtyText(was, it.u) + ' in your photos.';
        hh += '<div class="ck-ed" role="group" aria-label="Change ' + nm + '">' + (it.named ? '<p class="small muted">' + (it.lib ? 'From our list. Its photo is read to check it.' : 'Named by you. A contractor prices it.') + '</p>' :
          '<div class="row"><label class="lb" for="ck-q">Estimated</label><input type="number" min="0" step="any" inputmode="decimal" id="ck-q" value="' + RI.esc(ckDraft) + '" aria-describedby="ck-err"><span>' + (it.u || 'item' + (it.q === 1 ? '' : 's')) + '</span><span class="hint">' + seen + '</span></div><p class="err" id="ck-err" role="alert"></p>') +
          '<div class="acts"><button type="button" class="ck-link ck-rmv" data-ck="remove">Not in this room</button><div><button type="button" class="btn btn-secondary btn-sm" data-ck="cancel">Cancel</button>' + (it.named ? '' : '<button type="button" class="btn btn-primary btn-sm" data-ck="save">Save</button>') + '</div></div></div>';
      }
      return hh + '</li>';
    }
    function ckSize(k){
      var s = h.sizes[k], head = '<span class="l">Size</span>';
      if(measuring[k]) return head + '<p class="ck-szm">' + RI.icon('ruler','i-sm') + 'Measuring from your photos…</p>';
      if(s && s.l){
        var est = s.src === 'photo' && !s.ok;
        return head + '<div class="ck-size"><span>' + (est ? 'About ' : '') + s.l + ' × ' + s.w + ' ft</span><small>' + Math.round(s.l * s.w).toLocaleString('en-US') + ' sq ft · ' + (est ? 'measured from your photos' : s.src === 'user' ? 'your size' : 'confirmed') + '</small></div>' +
          /* No "Size looks right" (user, Dec 2): the measured size stands; Edit size only when it is wrong */
          (est ? '<div class="ck-2b"><button type="button" class="btn btn-secondary btn-sm" data-szedit="' + k + '">' + RI.icon('pencil','i-sm') + 'Edit size</button></div>'
            : '<div class="ck-ok">' + RI.icon('check','i-sm') + (s.src === 'user' ? 'Your size' : 'Size confirmed') + '<button type="button" class="ck-link" data-szedit="' + k + '">Edit</button></div>');
      }
      return head + '<p class="ck-szm">' + RI.icon('ruler','i-sm') + '<span>' + (h.measured[k] === 'none' ? 'We could not size this room from the photos.' : 'No size yet.') + ' <button type="button" class="ck-link" data-szedit="' + k + '">Add the size</button></span></p>';
    }
    function ckCard(v){
      var r = v.room, k = v.key, ps = v.photos, nm = RI.esc(v.name), fr = freshOf(k);
      if(ckPh >= ps.length) ckPh = 0;
      /* Photos still uploading to this room, or that did not upload (Retry, Remove: the handlers of the room cards) */
      var upN = (pending[k] || []).filter(function(p){ return p.state === 'up'; }).length, flN = (pending[k] || []).filter(function(p){ return p.state === 'fail'; }).length;
      var upHtml = (upN ? '<p class="ck-up"><span class="bk-sp" aria-hidden="true"></span>Adding ' + upN + ' photo' + (upN === 1 ? '' : 's') + '…</p>' : '') +
        (flN ? '<p class="ck-up ck-upfail">' + RI.icon('warn','i-sm') + '<span>' + flN + ' did not upload</span><button type="button" class="ck-link" data-retryall="' + k + '">Retry</button><button type="button" class="ck-link" data-dropfail="' + k + '">Remove</button></p>' : '');
      var newPh = upHtml + (fr.length ? '<div class="ck-fresh" tabindex="-1"><span class="ck-fresh-t">' + RI.icon('clock','i-sm') + '<span><b>' + fr.length + ' new photo' + (fr.length === 1 ? '' : 's') + ', not read yet</b></span><button type="button" class="btn btn-secondary btn-sm ck-mini-btn" data-ck-review>' + RI.icon('eye','i-sm') + 'Check them</button></span><span class="ck-fresh-ph">' + fr.map(function(p){ var sh = (p.flags || []).indexOf('shot') > -1; return '<span class="ck-fresh-i' + (sh ? ' warn' : '') + '"' + (sh ? ' title="This may not be a photo of the room"' : '') + '><img src="' + p.src + '" alt="">' + (sh ? '<i aria-hidden="true">!</i>' : '') + '</span>'; }).join('') + '</span></div>' : '');
      var photos = !ps.length && !fr.length && (upN || flN) ? '<div class="ck-photos">' + newPh + '</div>'
        : !ps.length && fr.length
        ? '<div class="ck-photos"><div class="ck-ph"><img id="ck-ph" src="' + fr[0].src + '" alt="' + nm + ', new photo"><span class="ck-ph-n ck-ph-new">Not read yet</span></div>' + newPh + '</div>'
        : ps.length
        ? '<div class="ck-photos"><div class="ck-ph"><img id="ck-ph" src="' + ps[ckPh].src + '" alt="' + nm + ', photo ' + (ckPh + 1) + ' of ' + ps.length + '" draggable="true" data-ckdrag="' + k + '|' + ps[ckPh].id + '"><span class="ck-ph-n">' + RI.icon('camera','i-sm') + '<span id="ck-phn">' + (ckPh + 1) + ' of ' + ps.length + '</span></span><div class="ck-box" id="ck-box"><span id="ck-boxt"></span></div>' + ckMoveCtl(k, ps[ckPh].id) + '</div>' +
          (ps.length > 1 ? '<div class="ck-thumbs">' + ps.map(function(p, i){ var fq = flagWords(p); return '<button type="button" data-ckph="' + i + '" draggable="true" data-ckdrag="' + k + '|' + p.id + '" aria-pressed="' + (i === ckPh) + '" aria-label="Photo ' + (i + 1) + (fq ? ', ' + fq : '') + '"' + (fq ? ' class="warn" title="' + fq + '"' : '') + '><img src="' + p.src + '" alt="">' + (fq ? '<i aria-hidden="true">!</i>' : '') + '</button>'; }).join('') + '</div>' : '') + newPh + '</div>'
        : '<div class="ck-photos"><div class="ck-empty"><span class="ck-e-ic">' + RI.icon(iconFor(r)) + '</span><b>No photos yet</b><span>Without photos this room shows as unverified.</span>' +
          '<span class="ck-e-btns"><label class="btn btn-primary btn-sm file-btn">' + RI.icon('upload','i-sm') + 'Add photos<input type="file" accept="' + ACCEPT + '" multiple data-room="' + k + '" aria-label="Add photos of ' + nm + '"></label><label class="btn btn-secondary btn-sm file-btn">' + RI.icon('camera','i-sm') + 'Camera<input type="file" accept="image/*" capture="environment" data-room="' + k + '" aria-label="Take a photo of ' + nm + '"></label></span>' +
          (noRoomOk(k) ? '<button type="button" class="ck-link" data-noroom="' + k + '">There is no ' + nm + '</button>' : '') + '</div></div>';
      function opt(t){ return '<option value="' + t[0] + '"' + (t[0] === v.type ? ' selected' : '') + '>' + t[1] + '</option>'; }
      var lw = v.name.toLowerCase(), fn;
      var facts = '<div class="ck-facts"><div class="ck-fact"><label for="ck-type">Room type</label><select class="ck-sel" id="ck-type"><optgroup label="Inside">' + RI.ROOM_TYPES.inside.map(opt).join('') + '</optgroup><optgroup label="Outside">' + RI.ROOM_TYPES.outside.map(opt).join('') + '</optgroup></select>' +
          (v.changed ? '<p class="ck-note">' + RI.icon('info','i-sm') + '<span>We read ' + (ps.length === 1 ? 'this photo' : 'these ' + ps.length + ' photos') + ' again as ' + ckA(RI.esc(lw)) + ' and list the work ' + ckA(RI.esc(lw)) + ' has. Nothing else is read again.</span></p>' : '') + '</div>' +
        (sizeable(r) && ps.length ? '<div class="ck-fact">' + ckSize(k) + '</div>' : '') +
        /* How to move a photo, below Edit size (user, Dec 4): drag on a computer (Your rooms is there), Move on a phone */
        (ps.length ? '<p class="ck-mvhint">' + RI.icon('arrow','i-sm') + '<span class="ck-mvh-d">Wrong room? Drag the photo onto a room, or use Move.</span><span class="ck-mvh-m">Wrong room? Tap Move on the photo.</span></p>' : '') +
        /* Photos: only what a ! on a photo means (the wrong-room line and its Move it were removed, user Dec 4: Move is on the photo) */
        (ps.length && (fn = ckFlagNote(k, ps)) ? '<div class="ck-fact"><span class="l">Photos</span>' + fn + '</div>' : '') + '</div>';
      return '<section class="ck-side" aria-label="' + nm + '">' + photos + facts + '</section>';
    }
    /* foot: the Next room button, on the same line as "Something else we missed?" at the foot of the card (user, Dec 4) */
    function ckWork(v, foot){
      var lw = RI.esc(v.name.toLowerCase()), only = foot ? '<div class="ck-more has-next">' + foot + '</div>' : '';
      if(!v.photos.length && freshOf(v.key).length) return '<section class="ck-work"><p class="ck-nowork">' + RI.icon('clock','i-sm') + '<span>These photos are not read yet. Add everything you want, then press Read new photos; we list the work in the ' + lw + ' then.</span></p>' + only + '</section>';
      if(!v.photos.length) return '<section class="ck-work"><p class="ck-nowork">' + RI.icon('camera','i-sm') + '<span>Add photos of the ' + lw + ' and we list the work in it. Without photos it shows as unverified.</span></p>' + only + '</section>';
      var order = A.Find.COMP.filter(function(c){ return v.items.some(function(it){ return it.comp === c.k; }); });
      var html = order.map(function(c){
        var its = v.items.filter(function(it){ return it.comp === c.k; }), n = its.filter(function(it){ return (it.status === 'seen' || it.a.ans === 'yes' || it.a.ans === 'photo') && it.a.ans !== 'no'; }).length;
        /* A collapsible row per component (user, Dec 2): open or closed with the arrow on the right; a closed row still
           says when a question in it is open */
        var q = its.filter(function(it){ return it.status !== 'seen' && !(it.a && it.a.ans); }).length, ok = v.key + '|' + c.k;
        if(!(ok in ckOpen)) ckOpen[ok] = q > 0;
        return '<details class="ck-comp" data-ckcomp="' + RI.esc(ok) + '"' + (ckOpen[ok] ? ' open' : '') + '><summary class="ck-ch"><span class="ck-ci">' + A.Find.icon(c.k) + '</span><h3>' + c.t + (c.sub ? '<small>' + c.sub + '</small>' : '') + '</h3>' +
          (q ? '<span class="ck-cq">' + q + ' to answer</span>' : '') + '<span class="n">' + n + ' item' + (n === 1 ? '' : 's') + '</span>' + RI.icon('chev', 'i-sm ck-chev') + '</summary><ul class="ck-list">' + its.map(function(it){ return ckRow(v, it); }).join('') + '</ul></details>';
      }).join('');
      /* after an add: the card, and "Something else we missed?" stays under it to add another (user, Dec 4) */
      /* the done card goes full width above the foot row; "Something else we missed?" and Next room share the row under it (user, Dec 4) */
      var doneC = ckDone && ckDone.key === v.key && !ckMore ? ckDoneCard(v) : '';
      var more = doneC ? '<button type="button" class="btn btn-secondary" data-ck-more>' + RI.icon('plus','i-sm') + 'Something else we missed?</button>' : ckMore && !ckTyped ? ckPicker(v) : ckMore ? ckTypedForm(v)
        : '<button type="button" class="btn btn-secondary" data-ck-more>' + RI.icon('plus','i-sm') + 'Something else we missed?</button>';
      var title = v.room[0] === 'exterior' ? 'What we found outside' : 'What we found in the ' + lw;
      return '<section class="ck-work" aria-labelledby="ck-wh"><header class="ck-wh"><h2 id="ck-wh">' + title + '</h2><div class="ck-sum"><span>' + order.length + ' kind' + (order.length === 1 ? '' : 's') + ' of work</span><span>' + v.found + ' item' + (v.found === 1 ? '' : 's') + '</span><span class="ask' + (v.open ? '' : ' zero') + '">' + (v.open ? v.open + ' to answer' : 'All answered') + '</span></div></header>' + html + '<div class="ck-more' + (foot ? ' has-next' : '') + '">' + doneC + '<div class="ck-more-l">' + more + '</div>' + (foot || '') + '</div></section>';
    }
    /* ---------- Something else we missed: pick it from our list (Sam, Dec 1; doc 4.7 proposed) ----------
       Our assembly library, grouped by component: every assembly in our room templates and a few common ones Sam would
       confirm (sample data). Only what this room does not have yet is offered. A photo is required: it is read on its own,
       to check the assembly. "Not in our list?" keeps the typed form (doc section 8: does the list replace typing?) */
    var LIB_EXTRA = {kitchen:['Range hood', 'Dishwasher', 'Kitchen island', 'Pantry shelves', 'Garbage disposal'], bath:['Shower door', 'Mirror and cabinet'], floor:['Stair treads'],
      paint:['Ceiling repair'], doors:['Pantry door'], trim:['Crown molding'], elec:['Under-cabinet lights']};
    function ckLib(v){
      var have = {}; v.items.forEach(function(it){ have[it.n.toLowerCase()] = 1; });
      return A.Find.COMP.map(function(c){
        /* ?v=3: Sam's components, and the assemblies in them (findings.js libNames) */
        var names = A.Find.libNames(c.k);
        Object.keys(LIB_EXTRA).forEach(function(o){ if(A.Find.group(o) === c.k) LIB_EXTRA[o].forEach(function(n){ if(names.indexOf(n) < 0) names.push(n); }); });
        return {c:c, names:names.filter(function(n){ return !have[n.toLowerCase()]; })};
      }).filter(function(g){ return g.names.length; });
    }
    function ckPkList(v){
      var q = ckPkQ.trim().toLowerCase();
      var html = ckLib(v).map(function(g){
        var ns = g.names.filter(function(n){ return !q || n.toLowerCase().indexOf(q) > -1; }); if(!ns.length) return '';
        return '<div class="ck-pk-g" role="group" aria-label="' + g.c.t + '"><span class="ck-pk-gh">' + A.Find.icon(g.c.k) + g.c.t + '</span>' + ns.map(function(n){
          var on = n === ckPick && g.c.k === ckPickC;
          return '<button type="button" class="ck-pk-o' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-pk="' + RI.esc(n) + '" data-pkc="' + g.c.k + '"><span>' + RI.esc(n) + '</span>' + (on ? RI.icon('check','i-sm') : '') + '</button>';
        }).join('') + '</div>';
      }).join('');
      return html || '<p class="ck-pk-none">Nothing in our list matches "' + RI.esc(ckPkQ.trim()) + '". Try another word, or use Not in our list.</p>';
    }
    function ckPkGo(v){
      var lw = RI.esc(ckPick.toLowerCase());
      return '<label class="btn btn-primary btn-sm file-btn ck-pk-photo' + (ckPick ? '' : ' is-off') + '">' + RI.icon('camera','i-sm') + '<span>' + (ckPick ? 'Add a photo of the ' + lw : 'Pick it, then add a photo') + '</span>' +
        '<input type="file" accept="' + ACCEPT + '" data-room="' + v.key + '" data-ckpick aria-label="' + (ckPick ? 'Add a photo of the ' + lw : 'Pick it from the list first') + '"' + (ckPick ? '' : ' disabled') + '></label>';
    }
    function ckPicker(v){
      return '<div class="ck-more-f ck-pk"><p class="small"><b>Pick it from our list</b>, then add a photo of it. We read only the new photo, to check it.</p>' +
        '<label class="ck-pk-s">' + RI.icon('search','i-sm') + '<span class="sr">Search our list</span><input class="input" id="ck-pks" type="search" placeholder="Search, for example hood" autocomplete="off" value="' + RI.esc(ckPkQ) + '"></label>' +
        '<div class="ck-pk-l" id="ck-pkl" role="group" aria-label="Our list">' + ckPkList(v) + '</div>' +
        '<div class="ck-pk-acts"><span id="ck-pkgo">' + ckPkGo(v) + '</span><button type="button" class="btn btn-secondary btn-sm" data-ck-mcancel>Cancel</button><button type="button" class="ck-link ck-pk-alt" data-ck-typed>Not in our list?</button></div></div>';
    }
    /* The photo a photo looks like (same small fingerprint), as [room, photo], or null */
    function photoTwin(p){ var out = null; if(!p.hash) return null; Object.keys(h.photos).some(function(k2){ return (h.photos[k2] || []).some(function(q){ if(q !== p && q.hash && hamming(q.hash, p.hash) <= 6){ out = [k2, q]; return true; } }); }); return out; }
    /* A photo's quality flags in plain words (too small, may be blurry, looks like another photo), or '' */
    var QF = ['small', 'blurry', 'near'];
    function flagWords(p){ var f = (p.flags || []).filter(function(x){ return QF.indexOf(x) > -1; }); return f.map(function(x){ return {small:'too small', blurry:'may be blurry', near:'looks like another photo'}[x]; }).join(', '); }
    /* See which ones (user, Dec 4; redesigned): the photos the notice counts, grouped by what is wrong, explained once per
       group; one white row per photo with its room and detail, Keep it or Remove; a look-alike shown once, as a pair.
       Done stays in view at the bottom */
    var FL_G = [['small', 'Too small', 'Some details may be missed. A bigger photo helps.'], ['blurry', 'May be blurry', 'Some details may be missed. A sharper photo helps.'],
      ['near', 'Looks like another photo', 'Two photos of almost the same view. That is fine: more angles help, and we count everything once.']]   /* Sam, 8 Dec call (C6): duplicates help, never priced twice */;
    function flagsWindow(){
      var d = A.dialog('Photos to look at', '<div id="fl-rv"></div>', {wide:true}); d.classList.add('fl-dlg');
      function rn(k){ return RI.esc(k === 'unsorted' ? 'Not sorted yet' : nameOf(k)); }
      function draw(){
        var box = d.querySelector('#fl-rv'); if(!box) return;
        var all = []; Object.keys(h.photos).forEach(function(k){ (h.photos[k] || []).forEach(function(p){ if(flagWords(p)) all.push([k, p]); }); });
        if(!all.length){ d.close(); RI.toast('Every photo looks fine now.', 'check'); return; }
        var shown = {}, groups = FL_G.map(function(g){
          var rows = all.filter(function(x){ var f = x[1].flags || []; if(f.indexOf(g[0]) < 0 || shown[x[1].id]) return false; /* each photo in its first group only */
            return !FL_G.some(function(o){ return o[0] !== g[0] && FL_G.indexOf(o) < FL_G.indexOf(g) && f.indexOf(o[0]) > -1; }); });
          var html = rows.map(function(x){
            var k = x[0], p = x[1], f = p.flags || [], more = f.filter(function(y){ return y !== g[0] && QF.indexOf(y) > -1; }).map(function(y){ return {small:'too small', blurry:'may be blurry', near:'looks like another photo'}[y]; });
            if(g[0] === 'near'){
              var tw = photoTwin(p); if(tw && shown[tw[1].id]) return ''; shown[p.id] = 1; if(tw) shown[tw[1].id] = 1;
              return '<li class="fl-row"><span class="fl-pair"><img class="fl-th" src="' + p.src + '" alt="This photo"><span class="fl-eq" aria-hidden="true">≈</span>' + (tw ? '<img class="fl-th" src="' + tw[1].src + '" alt="The photo it looks like">' : '') + '</span>' +
                '<span class="fl-info"><b>' + rn(k) + (tw && tw[0] !== k ? ' and ' + rn(tw[0]).toLowerCase() : '') + '</b><small>Same view in both photos' + (more.length ? ' · ' + more.join(', ') : '') + '</small></span>' +
                '<span class="fl-acts"><button type="button" class="btn btn-secondary btn-sm ck-mini-btn" data-flkeep="' + k + '|' + p.id + '"' + (tw ? ' data-fltwin="' + tw[0] + '|' + tw[1].id + '"' : '') + '>' + RI.icon('check','i-sm') + 'Keep both</button><button type="button" class="fl-rm" data-fldel="' + k + '|' + p.id + '">' + RI.icon('trash','i-sm') + 'Remove this one</button></span></li>';
            }
            shown[p.id] = 1;
            return '<li class="fl-row"><img class="fl-th" src="' + p.src + '" alt="' + rn(k) + ' photo"><span class="fl-info"><b>' + rn(k) + '</b><small>' + (g[0] === 'small' ? (p.px ? RI.esc(p.px) + ' px' : 'A small photo') : 'Looks soft or out of focus') + (more.length ? ' · ' + more.join(', ') : '') + '</small></span>' +
              '<span class="fl-acts"><button type="button" class="btn btn-secondary btn-sm ck-mini-btn" data-flkeep="' + k + '|' + p.id + '">' + RI.icon('check','i-sm') + 'Keep it</button><button type="button" class="fl-rm" data-fldel="' + k + '|' + p.id + '">' + RI.icon('trash','i-sm') + 'Remove</button></span></li>';
          }).join('');
          var n = (html.match(/class="fl-row"/g) || []).length;
          return n ? '<section class="fl-g"><h3 class="fl-gh"><span class="fl-gt">' + RI.icon('warn','i-sm') + g[1] + '<b>' + n + '</b></span><small>' + g[2] + '</small></h3><ul class="fl-rows">' + html + '</ul></section>' : '';
        }).join('');
        box.innerHTML = '<p class="fl-lead">These photos are kept and read as they are. Fix the ones you can.</p>' + groups + '<div class="fl-foot"><button type="button" class="btn btn-primary" data-dlg-close>Done</button></div>';
        RI.fillIcons(box);
      }
      draw();
      d.addEventListener('click', function(e){
        var kp = e.target.closest('[data-flkeep]'), dl = e.target.closest('[data-fldel]');
        var clear = function(ref){ if(!ref) return; var kk = ref.split('|'), p = (h.photos[kk[0]] || []).filter(function(x){ return x.id === kk[1]; })[0]; if(p) p.flags = (p.flags || []).filter(function(x){ return QF.indexOf(x) < 0; }); };
        if(kp){ clear(kp.getAttribute('data-flkeep')); clear(kp.getAttribute('data-fltwin')); saved(h); totals(); draw(); return; }
        if(dl){ var kk = dl.getAttribute('data-fldel').split('|'); delPhoto(kk[0], kk[1]); RI.toast('Photo removed.', 'check'); draw(); }
      });
    }
    /* What the ! on a photo means (user, Dec 4: Move it did not clear the !). The ! is a photo problem, not a wrong
       room: the Photos part of the card says what it is for the photo on show, with Keep it (the ! goes) or Remove
       (with Undo). When the photo on show is fine but another one here has a !, Show it brings that one up */
    function ckFlagNote(k, ps){
      var cur = ps[ckPh]; if(!cur) return '';
      var f = (cur.flags || []).filter(function(x){ return QF.indexOf(x) > -1; });
      if(!f.length){
        var bad = ps.map(function(p, i){ return flagWords(p) ? i : -1; }).filter(function(i){ return i > -1; });
        return bad.length ? '<div class="ck-flag is-other"><i aria-hidden="true">!</i><span><b>' + (bad.length === 1 ? 'Another photo here' : bad.length + ' other photos here') + ' ' + (bad.length === 1 ? 'needs' : 'need') + ' a look.</b></span><button type="button" class="btn btn-secondary btn-sm ck-mini-btn" data-ckph="' + bad[0] + '">' + RI.icon('eye','i-sm') + 'Show it</button></div>' : '';
      }
      var g = FL_G.filter(function(x){ return f.indexOf(x[0]) > -1; })[0], near = g[0] === 'near', tw = near ? photoTwin(cur) : null, ref = k + '|' + cur.id;
      var t = near ? 'This photo looks like another photo' + (tw ? (tw[0] === k ? ' in this room' : ' in the ' + RI.esc(nameOf(tw[0]).toLowerCase())) : '') + '.'
        : g[0] === 'small' ? 'This photo is too small.' : 'This photo may be blurry.';
      var more = f.filter(function(x){ return x !== g[0]; }).map(function(x){ return {small:'It is also small.', blurry:'It may also be blurry.', near:'It also looks like another photo.'}[x]; }).join(' ');
      return '<div class="ck-flag" role="note"><i aria-hidden="true">!</i><span><b>' + t + '</b><small>' + g[2] + (more ? ' ' + more : '') + '</small></span>' +
        '<span class="ck-flag-acts"><button type="button" class="btn btn-secondary btn-sm ck-mini-btn" data-ckfkeep="' + ref + '"' + (tw ? ' data-fltwin="' + tw[0] + '|' + tw[1].id + '"' : '') + '>' + RI.icon('check','i-sm') + (near ? 'Keep both' : 'Keep it') + '</button>' +
        '<button type="button" class="fl-rm" data-ckfdel="' + ref + '">' + RI.icon('trash','i-sm') + (near ? 'Remove this one' : 'Remove') + '</button></span></div>';
    }
    function ckFlagKeep(ref, twin){
      var kk = ref.split('|'), p = (h.photos[kk[0]] || []).filter(function(x){ return x.id === kk[1]; })[0]; if(!p) return;
      p.flags = (p.flags || []).filter(function(x){ return QF.indexOf(x) < 0; });
      if(twin){ var tt = twin.split('|'), q = (h.photos[tt[0]] || []).filter(function(x){ return x.id === tt[1]; })[0]; if(q) q.flags = (q.flags || []).filter(function(x){ return x !== 'near'; }); }
      saved(h); totals(); drawCheck(); RI.toast('Kept. We read it as it is.', 'check');
    }
    function ckFlagDel(ref){
      var kk = ref.split('|'), k = kk[0], list = h.photos[k] || [], at = list.map(function(x){ return x.id; }).indexOf(kk[1]), p = list[at]; if(!p) return;
      var cov = !!(h.covers && h.covers[k] === p.id), marks = {};
      Object.keys(h.photos).forEach(function(k2){ (h.photos[k2] || []).forEach(function(x){ marks[x.id] = (x.flags || []).slice(); }); });
      delPhoto(k, p.id); ckPh = Math.max(0, Math.min(ckPh, (h.photos[k] || []).length - 1)); drawCheck();
      ckUndo('Photo removed.', function(){
        var l = h.photos[k] = h.photos[k] || []; l.splice(Math.min(at, l.length), 0, p); if(p.fp && h.fps.indexOf(p.fp) < 0) h.fps.push(p.fp);
        Object.keys(h.photos).forEach(function(k2){ (h.photos[k2] || []).forEach(function(x){ if(marks[x.id]) x.flags = marks[x.id]; }); }); /* its look-alike gets its ! back */
        if(cov){ h.covers = h.covers || {}; h.covers[k] = p.id; } saved(h); ckPh = Math.min(at, l.length - 1); totals(); drawCheck(); RI.toast('Photo put back.', 'refresh');
      });
    }
    /* ---------- Moving a photo to another room, made easy (Sam, Dec 4: "very easy to move photos to other rooms") ----------
       Move on the photo itself (pick the room, done, no window and no Save), or drag a photo onto a room in Your rooms.
       It counts for that room at once; Undo puts it back */
    function ckMoveCtl(k, id){
      var to = rooms.filter(function(r){ return r[0] !== k && (r[0] !== 'other' || A.photoCount(h, 'other')); });
      return '<label class="ck-ph-mv">' + RI.icon('arrow','i-sm') + '<span>Move</span><select data-mvph="' + k + '|' + id + '" aria-label="Move this photo to another room"><option value="" selected disabled>Move this photo to…</option>' +
        to.map(function(r){ return '<option value="' + r[0] + '">' + RI.esc(ckName(r)) + '</option>'; }).join('') + '</select></label>';
    }
    function ckMovePhoto(from, id, to){
      if(!to || to === from) return;
      var at = (h.photos[from] || []).map(function(x){ return x.id; }).indexOf(id), cov = !!(h.covers && h.covers[from] === id), was = ckPh;
      move(from, id, to); ckPh = 0; drawCheck();
      ckUndo('Moved to the ' + RI.esc(ckName(roomOf(to)).toLowerCase()) + '.', function(){
        move(to, id, from);
        var l = h.photos[from] || [], i = l.map(function(x){ return x.id; }).indexOf(id); if(i > -1 && at > -1 && i !== at) l.splice(at, 0, l.splice(i, 1)[0]);
        if(cov){ h.covers = h.covers || {}; h.covers[from] = id; } saved(h); ckPh = Math.min(was, l.length - 1); drawCheck(); RI.toast('Moved back.', 'refresh');
      });
    }
    /* A short message with Undo (6 seconds) */
    function ckUndo(msg, fn){
      var host = doc.querySelector('.toasts'); if(!host){ host = doc.createElement('div'); host.className = 'toasts'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); doc.body.appendChild(host); }
      var t = doc.createElement('div'), gone = false; t.className = 'toast toast-undo'; t.innerHTML = RI.icon('check') + '<span>' + msg + '</span><button type="button" class="toast-act">Undo</button>';
      host.appendChild(t);
      var close = function(){ if(gone) return; gone = true; t.classList.add('out'); setTimeout(function(){ t.remove(); }, 260); };
      t.querySelector('.toast-act').addEventListener('click', function(){ if(gone) return; fn(); close(); });
      setTimeout(close, 6000);
    }
    /* Drag a photo onto a room in Your rooms (a computer): the rooms show they can take it, the one under it lights up */
    var ckDrag = null;
    main.addEventListener('dragstart', function(e){
      var c = e.target.closest && e.target.closest('#ck [data-ckdrag]'); if(!c) return;
      ckDrag = c.getAttribute('data-ckdrag'); e.dataTransfer.setData('text/plain', 'ck:' + ckDrag); e.dataTransfer.effectAllowed = 'move';
      /* What follows the pointer is a small copy of the photo, thumbnail size, so the rooms stay in view; the photo itself fades */
      var im = c.tagName === 'IMG' ? c : c.querySelector('img');
      if(im && im.naturalWidth && e.dataTransfer.setDragImage){
        var W = 88, H = 60, r = window.devicePixelRatio || 1, g = doc.createElement('div'), cv = doc.createElement('canvas'), x2 = cv.getContext('2d');
        cv.width = W * r; cv.height = H * r; var sc = Math.max(W / im.naturalWidth, H / im.naturalHeight), sw = W / sc, sh = H / sc;
        x2.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, 0, 0, W * r, H * r);
        g.className = 'ck-ghost'; g.appendChild(cv); doc.body.appendChild(g);
        e.dataTransfer.setDragImage(g, W / 2, H / 2); setTimeout(function(){ g.remove(); }, 0);
      }
      c.classList.add('ck-lifted');
      var ck = main.querySelector('#ck'); if(ck) ck.classList.add('ck-dragging');
    });
    function ckDragOff(){ ckDrag = null; var ck = main.querySelector('#ck'); if(ck) ck.classList.remove('ck-dragging'); main.querySelectorAll('#ck .ck-lifted').forEach(function(x){ x.classList.remove('ck-lifted'); }); main.querySelectorAll('#ck .ck-rm.drop-on').forEach(function(x){ x.classList.remove('drop-on'); }); }
    main.addEventListener('dragend', ckDragOff);
    main.addEventListener('dragover', function(e){
      if(!ckDrag) return; var rm = e.target.closest && e.target.closest('#ck .ck-rm[data-ckroom]');
      main.querySelectorAll('#ck .ck-rm.drop-on').forEach(function(x){ if(x !== rm) x.classList.remove('drop-on'); });
      if(!rm || rm.getAttribute('data-ckroom') === ckDrag.split('|')[0]) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'move'; rm.classList.add('drop-on');
    });
    main.addEventListener('drop', function(e){
      if(!ckDrag) return; var rm = e.target.closest && e.target.closest('#ck .ck-rm[data-ckroom]'), dd = ckDrag.split('|');
      ckDragOff(); if(!rm) return; e.preventDefault(); e.stopPropagation();
      ckMovePhoto(dd[0], dd[1], rm.getAttribute('data-ckroom'));
    }, true);
    /* A room chip in the new-photos banner: that room opens and the page glides to its new photos */
    function ckToNew(k){
      if(k === 'unsorted'){ ckReview(); return; }
      if(ckCur() !== k){
        h.checkAt = k; ckPh = 0; ckEd = null; ckMore = false; ckDone = null; A.put(h); drawCheck();
        var cm = main.querySelector('#ck .ck-main'); if(cm && !A.reduce){ cm.classList.remove('ck-in'); void cm.offsetWidth; cm.classList.add('ck-in'); A.later(function(){ cm.classList.remove('ck-in'); }, 450); }
      }
      var fb = main.querySelector('#ck .ck-fresh'); if(fb) ckLand(fb, true);
    }
    /* Check them: every new photo in one window, by room, to remove one or move it to the right room before anything is
       read (user, Dec 4). Then Read from here */
    function ckReview(){
      var d = A.dialog('Check your new photos', '<div id="ck-rv"></div>', {wide:true}); d.classList.add('ck-rv-dlg');
      var opts = rooms.filter(function(r){ return r[0] !== 'other' || A.photoCount(h, 'other'); });
      function draw(){
        var fr = freshAll(), box = d.querySelector('#ck-rv'); if(!box) return;
        if(!fr.length){ d.close(); RI.toast('No new photos left to read.', 'info'); return; }
        var by = {}, order = []; fr.forEach(function(x){ if(!by[x[0]]){ by[x[0]] = []; order.push(x[0]); } by[x[0]].push(x[1]); });
        box.innerHTML = '<p class="ck-rv-lead">Before we read them, make sure each photo shows its room. Remove one, or move it to the right room.</p>' +
          order.map(function(k){
            return '<section class="ck-rv-g" aria-label="' + RI.esc(k === 'unsorted' ? 'Not sorted yet' : ckName(roomOf(k))) + '"><h3>' + RI.esc(k === 'unsorted' ? 'Not sorted yet' : ckName(roomOf(k))) + '<span>' + by[k].length + '</span></h3><ul class="ck-rv-l">' + by[k].map(function(p, i){
              var sh = (p.flags || []).indexOf('shot') > -1;
              return '<li class="ck-rv-p' + (sh ? ' warn' : '') + '"><span class="ck-rv-im"><img src="' + p.src + '" alt="New photo ' + (i + 1) + '">' + (sh ? '<span class="ck-rv-flag">' + RI.icon('warn','i-sm') + 'Not a room photo?</span>' : '') + '</span>' +
                '<span class="ck-rv-m"><label class="ck-rv-mv"><span class="sr">Move this photo to</span><select class="ck-sel" data-rvmove="' + k + '|' + p.id + '">' + (k === 'unsorted' ? '<option value="unsorted" selected>Not sorted yet</option>' : '') + opts.map(function(r){ return '<option value="' + r[0] + '"' + (r[0] === k ? ' selected' : '') + '>' + RI.esc(ckName(r)) + '</option>'; }).join('') + '</select></label>' +
                '<button type="button" class="ck-rv-x" data-rvdel="' + k + '|' + p.id + '">' + RI.icon('trash','i-sm') + 'Remove</button></span></li>';
            }).join('') + '</ul></section>';
          }).join('') +
          '<div class="cta-row ck-rv-acts"><button type="button" class="btn btn-secondary" data-dlg-close>Done</button><button type="button" class="btn btn-primary" data-rvread>' + RI.icon('eye','i-sm') + 'Read ' + fr.length + ' new photo' + (fr.length === 1 ? '' : 's') + '</button></div>';
        RI.fillIcons(box);
      }
      draw();
      d.addEventListener('click', function(e){
        var x = e.target.closest('[data-rvdel]'); if(x){ var kk = x.getAttribute('data-rvdel').split('|'); delPhoto(kk[0], kk[1]); RI.toast('Photo removed. It is not read.', 'check'); drawCheck(); draw(); return; }
        if(e.target.closest('[data-rvread]')){ d.close(); startReread(); }
      });
      d.addEventListener('change', function(e){
        var sv = e.target.closest('[data-rvmove]'); if(!sv) return; var kk = sv.getAttribute('data-rvmove').split('|');
        if(sv.value !== kk[0]){ move(kk[0], kk[1], sv.value); RI.toast('Moved to ' + nameOf(sv.value).toLowerCase() + '.', 'check'); drawCheck(); draw(); }
      });
    }
    /* A photo of this room by its fingerprint: in the room (read or new) or still uploading */
    function ckPhotoFp(k, fp){ return (h.photos[k] || []).concat(pending[k] || []).filter(function(p){ return p.fp === fp; })[0] || null; }
    /* Added: a card where the list was, so they see it worked without scrolling (user, Dec 4): their photo, where it went,
       what happens next, and one button, See it in the list */
    /* Not in our list: what is it, which work, and an optional photo. The photo waits in the form (a preview, Change,
       Remove) and goes to the room only with Add it, together with the item (user, Dec 4: it was added at once) */
    function ckTypedForm(v){
      var cur = ckMoreC || A.Find.COMP[0].k;
      var ph = ckMoreF
        ? '<div class="ck-mf-ph">' + (ckMoreSrc ? '<img src="' + ckMoreSrc + '" alt="Your photo of it">' : '') + '<span class="ck-mf-pn">' + RI.esc(ckMoreF.name) + '<small>Added with it when you press Add it</small></span>' +
          '<span class="ck-mf-pa"><label class="btn btn-secondary btn-sm ck-mini-btn file-btn">' + RI.icon('refresh','i-sm') + 'Change<input type="file" accept="' + ACCEPT + '" data-ckmph aria-label="Change the photo"></label>' +
          '<button type="button" class="fl-rm" data-ckmph-x>' + RI.icon('trash','i-sm') + 'Remove</button></span></div>'
        : '<label class="ck-mf-up file-btn">' + RI.icon('camera','i-sm') + '<span>Add a photo</span><input type="file" accept="' + ACCEPT + '" data-ckmph aria-label="Add a photo of it, optional"></label>';
      return '<div class="ck-more-f"><p class="small">Say what it is, and add a photo if you can. We read only the new photo.</p>' +
        '<div class="ck-mf-grid"><label class="ck-fl">What is it?<input class="input" id="ck-mn" maxlength="60" placeholder="For example, open shelves" value="' + RI.esc(ckMoreN) + '" aria-describedby="ck-merr"></label>' +
          '<label class="ck-fl">Which work?<select class="ck-sel" id="ck-mc">' + A.Find.COMP.map(function(c){ return '<option value="' + c.k + '"' + (c.k === cur ? ' selected' : '') + '>' + c.t + '</option>'; }).join('') + '</select></label>' +
          '<div class="ck-fl ck-mf-phf"><span>Photo <span class="opt">(optional)</span></span>' + ph + '</div></div>' +
        '<p class="err" id="ck-merr" role="alert"></p><div class="row ck-mf-acts"><button type="button" class="btn btn-primary btn-sm" data-ck-add>' + RI.icon('plus','i-sm') + 'Add it</button><button type="button" class="btn btn-secondary btn-sm" data-ck-mcancel>Cancel</button><button type="button" class="ck-link ck-pk-alt" data-ck-list>Back to our list</button></div></div>';
    }
    function ckMfClear(){ if(ckMoreSrc && window.URL && URL.revokeObjectURL) URL.revokeObjectURL(ckMoreSrc); ckMoreF = null; ckMoreSrc = ''; }
    function ckDoneCard(v){
      var d = ckDone, where = v.room[0] === 'exterior' ? 'outside' : 'to the ' + RI.esc(v.name.toLowerCase());
      var own = d.fp ? ckPhotoFp(v.key, d.fp) : null, src = (own && own.src) || d.src;
      return '<div class="ck-done" role="status" tabindex="-1">' + (d.photo && src ? '<img class="ck-done-ph" src="' + src + '" alt="Your photo of the ' + RI.esc(d.n.toLowerCase()) + '">' : '<span class="ck-done-ph none" aria-hidden="true">' + RI.icon('check') + '</span>') +
        '<div class="ck-done-t"><b>' + RI.icon('check','i-sm') + RI.esc(d.n) + ' added ' + where + '</b><span>' + (d.typed ? 'Named by you. A contractor prices it.' + (d.photo ? ' Your photo goes with it.' : '') : d.photo ? 'Its photo is waiting to be read, together with your other new photos.' : 'Named by you. A contractor prices it.') + '</span></div>' +
        /* one action (user, Dec 4): reading is in the bottom bar, and "Something else we missed?" comes back when the card folds */
        '<button type="button" class="btn ck-done-go" data-ck-seeit>' + RI.icon('eye','i-sm') + 'See it in the list</button></div>';
    }
    /* The list and the photo button change in place, so the search box and the picked item keep the focus */
    function ckPkSync(focusName){
      var l = main.querySelector('#ck-pkl'), g = main.querySelector('#ck-pkgo'); if(!ckV || !l) return;
      l.innerHTML = ckPkList(ckV); RI.fillIcons(l); if(g){ g.innerHTML = ckPkGo(ckV); RI.fillIcons(g); }
      if(focusName) [].some.call(l.querySelectorAll('[data-pk]'), function(b){ if(b.getAttribute('data-pk') === focusName){ b.focus(); return true; } });
    }
    function ckBar(rs, openN){
      var bar = doc.getElementById('sub-sum'), nb = doc.getElementById('next'), nf = freshAll().length, lab;
      if(nf){
        if(bar) bar.innerHTML = '<span class="sb-short"><span class="sb-un"><b>' + nf + ' new</b> to read</span></span><span class="sb-long"><b>' + nf + ' new photo' + (nf === 1 ? '' : 's') + '</b> not read yet<span class="sb-dot">·</span>add everything first, then read them together</span>';
        lab = '<span>Read ' + nf + '<span class="wb-to"> new photo' + (nf === 1 ? '' : 's') + '</span></span>' + RI.icon('eye','i-sm');
      } else {
        if(bar) bar.innerHTML = openN ? '<span class="sb-short"><span class="sb-un"><b>' + openN + '</b> to answer</span></span><span class="sb-long"><button type="button" class="sb-q" data-ck-goqs>' + RI.icon('warn','i-sm') + '<span><b>' + openN + ' question' + (openN === 1 ? '' : 's') + '</b> left</span></button><span class="sb-dot">·</span>everything else is ready</span>'
          : '<span class="sb-short"><b>All</b> ready</span><span class="sb-long"><b>All ' + rs.length + ' rooms</b> ready<span class="sb-dot">·</span>change anything that is not right, then submit</span>';
        lab = '<span>Submit my house</span>' + RI.icon('check','i-sm');
        var gq = bar && bar.querySelector('[data-ck-goqs]'); if(gq){ RI.fillIcons(bar); gq.onclick = ckToQs; }
      }
      if(nb && nb.getAttribute('aria-busy') !== 'true' && nb.getAttribute('data-ck') !== lab){ nb.setAttribute('data-ck', lab); nb.innerHTML = lab; RI.fillIcons(nb); }
    }
    function drawCheck(){
      var el = main.querySelector('#ck'); if(!el || !A.Find) return;
      var rs = ckRooms(); if(!rs.length){ el.innerHTML = ''; return; }
      var cur = ckCur(); if(h.checkAt !== cur){ h.checkAt = cur; A.put(h); }
      var v = ckV = A.Find.view(h, cur), idx = rs.findIndex(function(r){ return r[0] === cur; }), st = {};
      rs.forEach(function(r){ st[r[0]] = ckState(r); });
      var qs = ckAllQs(rs), openN = qs.filter(function(x){ return !x.it.a.ans; }).length, nx = ckNextKey(cur);
      var keepQ = doc.activeElement && doc.activeElement.id === 'ck-q', keepM = doc.activeElement && doc.activeElement.id === 'ck-mn', keepS = doc.activeElement && doc.activeElement.id === 'ck-pks';
      var rail = '<nav class="ck-rail" aria-label="Your rooms"><h2>Your rooms</h2><ol class="ck-rlist">' + rs.map(function(r){
          var s0 = st[r[0]], cv = coverOf(r[0]);
          return '<li><button type="button" class="ck-rm ' + s0[0] + '" data-ckroom="' + r[0] + '"' + (r[0] === cur ? ' aria-current="true"' : '') + '>' + (cv ? '<img src="' + cv.src + '" alt="">' : '<span class="none">' + RI.icon(iconFor(r),'i-sm') + '</span>') + '<b>' + RI.esc(ckName(r)) + '</b><small>' + s0[1] + '</small></button></li>';
        }).join('') + '</ol><div class="ck-rprog">' + (openN ? '<b>' + openN + '</b> to answer, the rest is ready' : '<b>All rooms ready</b>') + '</div></nav>';
      var pick = '<div class="ck-rpick"><label for="ck-pick">Room ' + (idx + 1) + ' of ' + rs.length + '</label><select class="ck-sel" id="ck-pick">' + rs.map(function(r){ return '<option value="' + r[0] + '"' + (r[0] === cur ? ' selected' : '') + '>' + RI.esc(ckName(r)) + ': ' + st[r[0]][1].toLowerCase() + '</option>'; }).join('') + '</select></div>';
      var nf = freshAll().length, inRooms = freshAll().filter(function(x){ return x[0] !== 'unsorted'; }).length;
      /* The new photos say where they are (user, Dec 4): a chip per room opens it at its new photos, and Check them shows
         all of them in one window to remove or move a wrong one before anything is read. A photo that looks like a
         screenshot is flagged */
      var frR = {}, frOrder = [], nShot = 0;
      freshAll().forEach(function(x){ if(!frR[x[0]]){ frR[x[0]] = 0; frOrder.push(x[0]); } frR[x[0]]++; if((x[1].flags || []).indexOf('shot') > -1) nShot++; });
      var chips = frOrder.map(function(k){ return '<button type="button" class="ck-new-chip" data-cknew="' + k + '">' + RI.esc(k === 'unsorted' ? 'Not sorted yet' : ckName(roomOf(k))) + '<b>' + frR[k] + '</b></button>'; }).join('');
      var banner = nf ? '<div class="ck-new" role="status"><span class="ck-new-ic">' + RI.icon('image') + '</span><span class="ck-new-t"><b>' + nf + ' new photo' + (nf === 1 ? '' : 's') + ', not read yet.</b> Check ' + (nf === 1 ? 'it' : 'them') + ' first; then we read ' + (nf === 1 ? 'it' : 'them together') + '.' +
        (nShot ? ' <span class="ck-new-warn">' + RI.icon('warn','i-sm') + nShot + (nShot === 1 ? ' may not be a room photo' : ' may not be room photos') + '</span>' : '') +
        '<span class="ck-new-rooms">' + chips + '</span></span><span class="ck-new-acts"><button type="button" class="btn btn-secondary" data-ck-review>' + RI.icon('image','i-sm') + 'Check them</button><button type="button" class="btn btn-primary" data-ck-read>' + RI.icon('eye','i-sm') + 'Read ' + nf + ' new photo' + (nf === 1 ? '' : 's') + '</button></span></div>' : '';
      /* Next room as a real button (user, Dec 4): "Next room" small, the room's name, an arrow */
      /* just "Next room" (user, Dec 4); the room's name is in its label for screen readers and its tooltip. Hidden while
         "Something else we missed?" is open */
      var nxN = nx ? RI.esc(ckName(roomOf(nx))) : '';
      var nextL = nx && !ckMore ? '<p class="ck-nextroom ck-next-in"><button type="button" class="ck-next-btn" data-ckroom="' + nx + '" aria-label="Next room: ' + nxN + '" title="Next room: ' + nxN + '"><b>Next room</b>' + RI.icon('arrow','i-sm') + '</button></p>' : '';
      /* The card that confirms an added item stays where it is on the screen while the page redraws around it (the photo
         uploading, the new-photo notice above), and keeps the focus (user, Dec 4) */
      var anc = el.querySelector('.ck-done, .ck-pk'), ancTop = anc ? anc.getBoundingClientRect().top : null, ancFocus = !!anc && doc.activeElement === anc;
      el.innerHTML = banner + pick + '<div class="ck-room">' + rail + '<div class="ck-main">' + ckCard(v) + ckWork(v, nextL) + '</div></div>';
      RI.fillIcons(el);
      if(ckDone && ancTop != null){ var na = el.querySelector('.ck-done'); if(na){ var dy = na.getBoundingClientRect().top - ancTop; if(Math.abs(dy) > 1) window.scrollTo({top:scrollY + dy, behavior:'instant'}); if(ancFocus) na.focus({preventScroll:true}); } }
      main.querySelector('#rp3-k').textContent = 'Screen 2 of 2 · Check what we found';
      if(keepQ){ var q = el.querySelector('#ck-q'); if(q) q.focus(); }
      if(keepM){ var m = el.querySelector('#ck-mn'); if(m) m.focus(); }
      if(keepS){ var sx = el.querySelector('#ck-pks'); if(sx){ sx.focus(); sx.setSelectionRange(sx.value.length, sx.value.length); } }
      ckBar(rs, openN);
    }
    /* The bar's "questions left" and Submit's "Answer them now": the first room with a question open, at that question */
    /* to: 'room|item' for one question (a row in the Submit list, user Dec 4); none: the first one open */
    function ckToQs(to){
      var open = ckAllQs(ckRooms()).filter(function(q){ return !q.it.a.ans; }), tk = to ? to.split('|') : null;
      var x = (tk && open.filter(function(q){ return q.r[0] === tk[0] && q.it.id === tk[1]; })[0]) || open[0]; if(!x) return;
      var moved = ckCur() !== x.r[0];
      if(moved){ h.checkAt = x.r[0]; ckPh = 0; ckEd = null; ckMore = false; ckMoreN = ''; A.put(h); drawCheck(); }
      var row = main.querySelector('#ck .ck-work [data-ckit="' + x.it.id + '"][data-ckkey="' + x.r[0] + '"]'); if(!row) return;
      /* Smooth, not a blink (user, Dec 4): another room slides softly in, then ckLand */
      var cm = moved && main.querySelector('#ck .ck-main');
      if(cm && !A.reduce){ cm.classList.remove('ck-in'); void cm.offsetWidth; cm.classList.add('ck-in'); A.later(function(){ cm.classList.remove('ck-in'); }, 450); }
      ckLand(row);
    }
    /* Take them to a row: its component opens, the page glides to it, and only once it has arrived does a soft glow come
       up, hold and fade; then the focus moves to its first answer (self: to the row itself) */
    function ckLand(row, self){
      var cd = row.closest('details.ck-comp'); if(cd && !cd.open){ cd.open = true; ckOpen[cd.getAttribute('data-ckcomp')] = true; }   /* a closed row opens first */
      var landed = false, land = function(){
        if(landed || !row.isConnected) return; landed = true;
        row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); A.later(function(){ row.classList.remove('flash'); }, 2400);
        var f = self ? row : row.querySelector('.ck-ans input, .ck-ans button'); if(f) f.focus({preventScroll:true});
      };
      var rb = row.getBoundingClientRect(), inView = rb.top >= 90 && rb.bottom <= innerHeight - 110;
      if(A.reduce || inView){ if(!inView) row.scrollIntoView({block:'center'}); A.later(land, A.reduce ? 0 : 180); }
      else ckGlide(row, land);
    }
    /* A slower glide than the browser's own smooth scroll (user, Dec 4: "you scroll too fast"): 1 to 1.6 seconds by
       distance, easing in and out, so the homeowner sees the page travel to the question. It stops if they scroll
       themselves. Each step is instant, since the page's CSS asks for smooth scrolling. */
    function ckGlide(el, done){
      var r = el.getBoundingClientRect(), max = doc.documentElement.scrollHeight - innerHeight;
      var from = scrollY, to = Math.max(0, Math.min(max, from + r.top - (innerHeight - r.height) / 2)), dist = to - from;
      if(Math.abs(dist) < 4){ done(); return; }
      var dur = Math.max(1000, Math.min(1600, 600 + Math.abs(dist) * 0.9)), t0 = null, stop = false;
      var cancel = function(){ stop = true; }; window.addEventListener('wheel', cancel, {once:true, passive:true}); window.addEventListener('touchstart', cancel, {once:true, passive:true});
      var ease = function(t){ return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
      (function step(now){
        if(stop){ done(); return; }
        if(t0 == null) t0 = now;
        var p = Math.min(1, (now - t0) / dur);
        window.scrollTo({top:from + dist * ease(p), behavior:'instant'});
        if(p < 1) requestAnimationFrame(step);
        else { window.removeEventListener('wheel', cancel); window.removeEventListener('touchstart', cancel); A.later(done, 120); }
      })(performance.now());
    }
    function ckTop(){ var el = main.querySelector('#ck'); if(el && el.getBoundingClientRect().top < 120) el.scrollIntoView({block:'start', behavior:A.reduce ? 'auto' : 'smooth'}); }
    function ckGo(k){ h.checkAt = k; ckPh = 0; ckEd = null; ckMore = false; ckMoreN = ''; ckDone = null; A.put(h); drawCheck(); ckTop(); }
    /* Point at an item, or focus it: it is marked on the room's photo, when we know where */
    function ckMark(id){
      var bx = main.querySelector('#ck-box'), img = main.querySelector('#ck-ph'); if(!bx || !img || !ckV) return;
      var it = id && ckV.items.filter(function(x){ return x.id === id; })[0];
      if(!it || !it.box || it.ph < 0 || !ckV.photos[it.ph]){ bx.classList.remove('on'); return; }
      if(ckPh !== it.ph){ ckPh = it.ph; img.src = ckV.photos[it.ph].src; var pn = main.querySelector('#ck-phn'); if(pn) pn.textContent = (ckPh + 1) + ' of ' + ckV.photos.length; main.querySelectorAll('#ck [data-ckph]').forEach(function(b){ b.setAttribute('aria-pressed', String(+b.getAttribute('data-ckph') === ckPh)); }); }
      var b = it.box; bx.style.left = b[0] + '%'; bx.style.top = b[1] + '%'; bx.style.width = b[2] + '%'; bx.style.height = b[3] + '%';
      bx.classList.toggle('low', b[1] < 12); bx.classList.toggle('rt', b[0] + b[2] / 2 > 60); main.querySelector('#ck-boxt').textContent = it.n; bx.classList.add('on');
    }
    function ckAct(btn){
      var a = btn.getAttribute('data-ck'), row = btn.closest('[data-ckit]'), k = (row && row.getAttribute('data-ckkey')) || ckCur(), c = ckC(k), id = row && row.getAttribute('data-ckit');
      var v = k === ckCur() && ckV ? ckV : A.Find.view(h, k), it = v.items.filter(function(x){ return x.id === id; })[0]; if(!it) return;
      if(a === 'inc'){
        /* A tap or a click pins the tooltip open (no hover on a phone); again closes it */
        var tw = btn.closest('.ck-tipw'), on = !tw.classList.contains('open');
        ckTipClose(); if(on){ tw.classList.add('open'); tw.classList.remove('esc'); btn.setAttribute('aria-expanded', 'true'); } else tw.classList.add('esc');
        return;
      }
      c.items = c.items || {}; var ans = c.items[id] = c.items[id] || {}, back = null;
      if(a === 'edit'){ ckEd = ckEd === id ? null : id; ckDraft = it.q != null ? String(it.q) : ''; if(!ckEd) back = 'edit'; }
      else if(a === 'cancel'){ ckEd = null; back = 'edit'; }
      else if(a === 'save'){
        var inp = main.querySelector('#ck-q'), q = parseFloat(inp && inp.value);
        if(!(q >= 0) || q > 100000){ main.querySelector('#ck-err').textContent = 'Type a number, 0 or more.'; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
        var was = it.q0 != null ? it.q0 : it.q;
        if(q === 0){ ans.ans = 'no'; delete ans.q; }
        else if(was != null && Math.abs(q - was) < 0.001) delete ans.q; else ans.q = q;
        ckEd = null; back = 'edit'; RI.toast(it.n + (q === 0 ? ' taken out of the price.' : ': ' + A.Find.qtyText(q, it.u) + ', your number.'), 'check');
      }
      else if(a === 'remove'){ if(it.named){ c.added = (c.added || []).filter(function(x){ return x.id !== id; }); delete c.items[id]; } else { ans.ans = 'no'; delete ans.q; } ckEd = null; RI.toast(it.n + ' taken out. Undo is on the line.', 'check'); }
      else if(a === 'undo'){ delete ans.ans; back = 'edit'; }
      else if(a === 'no' || a === 'unsure' || a === 'yes') ans.ans = a;
      if(c.items[id] && !Object.keys(c.items[id]).length) delete c.items[id];
      saved(h); drawCheck();
      var nr = main.querySelector('#ck .ck-work [data-ckit="' + id + '"][data-ckkey="' + k + '"]');
      if(a === 'edit' && ckEd){ var qi = main.querySelector('#ck-q'); if(qi){ qi.focus(); qi.select(); } }
      else if(nr){ var f = (back && nr.querySelector('[data-ck="' + back + '"]')) || nr.querySelector('[data-ck], input') || nr; f.focus(); }
    }

    function all(){ rooms.forEach(function(r){ drawRoom(r[0]); }); drawUnsorted(); totals(); dots(); }
    function upload(p, key){
      p.state = 'up'; p.pct = 0; if(!p.n){ h.seq = (h.seq || 0) + 1; p.n = h.seq; } (pending[key] = pending[key] || []).push(p);
      var fail = !p.retried && Math.random() < .09, dur = 700 + Math.random() * 900, t0 = performance.now();
      drawRoom(key); if(!pending[key].some(function(x){ return x !== p; })) totals();
      (function tick(now){
        var k = Math.min(1, (now - t0) / dur); p.pct = Math.round(k * (fail ? 62 : 100));
        doc.querySelectorAll('[data-p="' + p.id + '"] .th-bar i').forEach(function(bar){ bar.style.width = p.pct + '%'; });
        if(k < 1){ requestAnimationFrame(tick); return; }
        pending[key] = (pending[key] || []).filter(function(x){ return x !== p; });
        if(p.drop){ drawRoom(key); totals(); return; }
        if(fail){ p.state = 'fail'; (pending[key] = pending[key] || []).push(p); }
        /* After the first reading a new photo waits, not read yet, so the homeowner can add and change everything first and
           then read the new ones together (user, Nov 30) */
        else { p.state = 'done'; delete p.pct; if(h.sortedOnce) p.fresh = true; (h.photos[key] = h.photos[key] || []).push(p); if(p.fp) h.fps.push(p.fp); saved(h); }
        drawRoom(key); totals(); if(p.state === 'done' && !p.fresh) (key === 'unsorted' ? read(p) : maybeMeasure(key)); else if(key === 'unsorted') drawUnsorted();
      })(t0);
    }
    function existingHashes(){ var out = []; Object.keys(h.photos).forEach(function(k){ (h.photos[k] || []).forEach(function(p){ if(p.hash) out.push(p.hash); }); }); Object.keys(pending).forEach(function(k){ pending[k].forEach(function(p){ if(p.hash) out.push(p.hash); }); }); return out; }
    /* Consent once: the photo rights tick appears as a small sheet on the first upload, never on every room */
    function rightsSheet(then){
      var d = A.dialog('Before your first photo', '<label class="rights on-sheet"><input type="checkbox" id="rs-cb"><span><b>' + RIGHTS.text + '</b><span class="small muted">Photos stay private and are used only for your estimate. Location data is removed from every copy we show or share.</span></span></label><span class="err" id="rs-err"></span>' +
        '<div class="cta-row" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" id="rs-ok">Add my photos</button></div>');
      d.querySelector('#rs-ok').addEventListener('click', function(){
        if(!d.querySelector('#rs-cb').checked){ d.querySelector('#rs-err').textContent = 'Tick the box to add photos.'; return; }
        h.rights = true; h.consents.rights = {at:Date.now(), version:RIGHTS.version, text:RIGHTS.text}; saved(h); d.close(); then();
      });
    }
    function addFiles(files, key){
      files = [].slice.call(files); if(!files.length) return;
      if(!h.rights){ rightsSheet(function(){ addFiles(files, key); }); return; }
      files.forEach(function(file){
        var isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
        var typeOk = /^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) || TYPES_OK.test(file.name);
        if(!typeOk || /svg/i.test(file.type)){ RI.toast(file.name + ' was not added. We accept JPG, PNG, WebP and HEIC photos.', 'warn'); return; }
        if(file.size > MAX_MB * 1048576){ RI.toast(file.name + ' is over ' + MAX_MB + ' MB. Use a smaller copy.', 'warn'); return; }
        if(total() >= MAX_PHOTOS){ RI.toast('A house can have up to ' + MAX_PHOTOS + ' photos.', 'warn'); return; }
        var fp = file.name + '|' + file.size + '|' + file.lastModified;
        if(h.fps.indexOf(fp) > -1 || Object.keys(pending).some(function(k){ return pending[k].some(function(p){ return p.fp === fp; }); })){ RI.toast(file.name + ' is already added.', 'info'); return; }
        var sug = ''; /* the room is decided by reading the photo once it is in (read, below) */
        if(isHeic){ upload({id:A.uid('p'), name:file.name, src:heicThumb(file.name), fp:fp, flags:['heic'], suggest:sug}, key); return; }
        A.shrink(file).then(function(r){
          var flags = [];
          if(Math.max(r.w, r.h) < 800) flags.push('small');
          if(r.sharp < 18) flags.push('blurry');
          if(existingHashes().some(function(x){ return hamming(x, r.hash) <= 6; })) flags.push('near');
          /* Prototype: a screenshot by its name. In the product the reading checks each new photo shows the room it is in */
          if(/screen ?shot|screenshot|cleanshot|screen recording/i.test(file.name)) flags.push('shot');
          upload({id:A.uid('p'), name:file.name, src:r.src, fp:fp, hash:r.hash, flags:flags, px:r.w + ' by ' + r.h, suggest:sug}, key);
        }, function(){ RI.toast(file.name + ' could not be opened as an image, so it was not added.', 'warn'); });
      });
    }
    function move(from, id, to, auto){
      var p = (h.photos[from] || []).filter(function(x){ return x.id === id; })[0]; if(!p || from === to) return;
      h.photos[from] = h.photos[from].filter(function(x){ return x.id !== id; }); delete p.suggest; delete p.unsure; delete p.alts; if(!auto) delete p.sug; (h.photos[to] = h.photos[to] || []).push(p);
      if(h.covers && h.covers[from] === id) delete h.covers[from];
      dropEstimate(from); saved(h); drawRoom(from); drawRoom(to); totals(); maybeMeasure(to);
    }
    function delPhoto(k, id){
      var gone = (h.photos[k] || []).filter(function(x){ return x.id === id; })[0]; if(gone && gone.fp) h.fps = h.fps.filter(function(f){ return f !== gone.fp; });
      (pending[k] || []).forEach(function(x){ if(x.id === id) x.drop = true; });
      h.photos[k] = (h.photos[k] || []).filter(function(x){ return x.id !== id; }); pending[k] = (pending[k] || []).filter(function(x){ return x.id !== id; });
      if(h.covers && h.covers[k] === id) delete h.covers[k];
      dropEstimate(k); saved(h); drawRoom(k); totals();
    }
    function retry(k, id){ var p = (pending[k] || []).filter(function(x){ return x.id === id; })[0]; if(p){ pending[k] = pending[k].filter(function(x){ return x !== p; }); p.retried = true; upload(p, k); } }
    /* ---------- The room window (make-ui, Nov 2026): one place to change a room. Photos (cover, move, remove, add), Size
       (with whether it is our estimate, confirmed, or yours, and Looks right), Note. Nothing changes until Save changes;
       the footer says what will change. Cancel also takes back photos added here. A full-screen sheet on a phone. ---------- */
    var editing = null;
    function sizeState(key, l, w, ok){
      var s0 = h.sizes[key];
      if(!l && !w) return s0 ? ['off', 'Will be cleared'] : ['none', 'No size yet'];
      if(s0 && s0.l === l && s0.w === w){ if(s0.src === 'user') return ['ok', 'Your size']; return ok || s0.ok ? ['ok', 'Confirmed'] : ['est', 'Estimate from your photos']; }
      return ['ok', 'Your size'];
    }
    function editRoom(key, focusTo){
      var r = roomOf(key); if(!r) return;
      var before = {}; (h.photos[key] || []).concat(pending[key] || []).forEach(function(p){ before[p.id] = true; });
      var s0 = h.sizes[key] || {}, nm = RI.esc(r[1]), canSize = sizeable(r);
      var ed = editing = {key:key, rm:{}, mv:{}, cover:(coverOf(key) || {}).id || null, cover0:(coverOf(key) || {}).id || null, before:before, saved:false, szOk:false, note0:h.notes[key] || ''};
      var d = A.dialog(nm,
        '<section class="ed-sec" aria-labelledby="ed-h-ph"><div class="ed-sh"><h3 id="ed-h-ph">Photos</h3><small>Tap a photo to make it the cover.</small></div><div id="ed-grid"></div></section>' +
        /* Size (Nov 2026 redesign): labelled Length and Width with ft inside the box, the floor area beside the heading,
           and one status strip under the boxes (our estimate with Looks right, confirmed, yours, none, or cleared) */
        (canSize ? '<section class="ed-sec" id="ed-s-size" aria-labelledby="ed-h-sz"><div class="ed-sh"><h3 id="ed-h-sz">Size</h3><span class="ed-area" id="ed-area"></span></div>' +
          '<div class="ed-szr"><label class="ed-fld"><span>Length</span><span class="ed-in"><input class="input" id="ed-l" inputmode="decimal" autocomplete="off" aria-describedby="ed-err" value="' + (s0.l || '') + '"><i aria-hidden="true">ft</i></span></label>' +
          '<span class="ed-x" aria-hidden="true">×</span>' +
          '<label class="ed-fld"><span>Width</span><span class="ed-in"><input class="input" id="ed-w" inputmode="decimal" autocomplete="off" aria-describedby="ed-err" value="' + (s0.w || '') + '"><i aria-hidden="true">ft</i></span></label></div>' +
          '<p class="err" id="ed-err"></p><div class="ed-stat" id="ed-stat" aria-live="polite"></div></section>' : '') +
        '<section class="ed-sec" aria-labelledby="ed-h-n"><div class="ed-sh"><h3 id="ed-h-n"><label for="ed-t">Note</label></h3><small>Optional</small></div>' +
          '<textarea class="input" id="ed-t" maxlength="140" rows="2" placeholder="For example: a water stain on the ceiling" aria-describedby="ed-ncnt">' + RI.esc(h.notes[key] || '') + '</textarea><span class="ed-ncnt" id="ed-ncnt"></span></section>' +
        '<div class="ed-foot"><p class="ed-chg" id="ed-chg" aria-live="polite"></p><span class="ed-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" id="ed-save">' + RI.icon('check','i-sm') + 'Save changes</button></span></div>',
        {wide:true, onClose:function(){ if(!ed.saved) edRevert(ed); if(editing === ed) editing = null; }});
      d.classList.add('ed-dlg');
      d.querySelector('.dlg-head').innerHTML = '<span class="ed-ic" aria-hidden="true">' + RI.icon(iconFor(r)) + '</span><div class="ed-ht"><h2>' + nm + '</h2><p class="ed-sub" id="ed-sub"></p></div>' +
        '<button class="icon-btn" type="button" data-dlg-close aria-label="Close">' + RI.icon('x') + '</button>';
      d.appendChild(d.querySelector('.ed-foot'));
      ed.d = d;
      d.addEventListener('change', function(e){
        var t = e.target;
        if(t.matches('[data-edroom]')){ addFiles(t.files, key); t.value = ''; return; }
        if(t.matches('[data-edmove]') && t.value){ ed.mv[t.getAttribute('data-edmove')] = t.value; drawEd(); }
      });
      d.addEventListener('input', function(e){ if(e.target.matches('#ed-l, #ed-w')){ ed.szOk = false; var er = d.querySelector('#ed-err'); if(er) er.textContent = ''; d.querySelectorAll('#ed-l, #ed-w').forEach(function(x){ x.removeAttribute('aria-invalid'); }); } if(e.target.matches('#ed-l, #ed-w, #ed-t')) drawEd(); });
      d.addEventListener('click', function(e){
        var c = e.target.closest('[data-cover]'); if(c){ ed.cover = c.getAttribute('data-cover'); drawEd(); return; }
        var rm = e.target.closest('[data-edrm]'); if(rm){ ed.rm[rm.getAttribute('data-edrm')] = true; drawEd(); return; }
        if(e.target.closest('#ed-undo')){ ed.rm = {}; ed.mv = {}; ed.cover = ed.cover0; drawEd(); return; }
        if(e.target.closest('#ed-szok')){ ed.szOk = true; drawEd(); d.querySelector('#ed-save').focus(); return; }
        var dl = e.target.closest('[data-del]'); if(dl){ delPhoto(key, dl.getAttribute('data-del')); return; }
        var rt = e.target.closest('[data-retry]'); if(rt){ retry(key, rt.getAttribute('data-retry')); return; }
        if(e.target.closest('#ed-save')) edSave(ed);
      });
      d.addEventListener('dragover', function(e){ e.preventDefault(); d.classList.add('over'); });
      d.addEventListener('dragleave', function(e){ if(!d.contains(e.relatedTarget)) d.classList.remove('over'); });
      d.addEventListener('drop', function(e){ e.preventDefault(); d.classList.remove('over'); if(e.dataTransfer.files.length) addFiles(e.dataTransfer.files, key); });
      drawEd();
      /* From the size Edit on the card: straight to Size, the first box selected */
      if(focusTo === 'size' && canSize) setTimeout(function(){ var sz = d.querySelector('#ed-s-size'), li = d.querySelector('#ed-l'); sz.scrollIntoView({block:'center'}); li.focus({preventScroll:true}); var n = li.value.length; li.setSelectionRange(n, n); }, 60);
    }
    function drawEd(){
      var ed = editing; if(!ed || !ed.d) return;
      var key = ed.key, d = ed.d;
      var done = (h.photos[key] || []).filter(function(p){ return !ed.rm[p.id] && !ed.mv[p.id]; }), pd = pending[key] || [];
      var cv = done.filter(function(p){ return p.id === ed.cover; })[0] || done[0];
      var order = cv ? [cv].concat(done.filter(function(p){ return p !== cv; })) : done;
      function tile(p){
        var isC = p === cv, flags = isC ? '' : (p.flags || []).map(function(k){ return '<span class="th-flag' + (k === 'heic' ? ' info' : '') + '">' + FLAG[k] + '</span>'; }).join('');
        return '<li class="ed-ph' + (isC ? ' is-cover' : '') + '"><button type="button" class="ed-pick" data-cover="' + p.id + '" aria-label="' + (isC ? 'The cover photo' : 'Make this the cover photo') + '"><img src="' + p.src + '" alt="' + RI.esc(p.name) + '"></button>' +
          (isC ? '<span class="ed-tag">Cover</span>' : flags ? '<span class="th-flags">' + flags + '</span>' : '') +
          '<span class="ed-acts"><label class="ed-mv">' + RI.icon('arrow','i-sm') + '<span class="ed-mv-t">Move</span><select data-edmove="' + p.id + '" aria-label="Move this photo to another room"><option value="">Move to</option>' +
            rooms.filter(function(r){ return r[0] !== key; }).map(function(r){ return '<option value="' + r[0] + '">' + RI.esc(r[1]) + '</option>'; }).join('') + '<option value="unsorted">Back to not sorted</option></select></label>' +
          '<button type="button" class="ed-del" data-edrm="' + p.id + '" aria-label="Remove this photo">' + RI.icon('trash','i-sm') + '</button></span></li>';
      }
      var grid = d.querySelector('#ed-grid'), had = grid.contains(doc.activeElement) && doc.activeElement.matches('[data-edroom]');
      grid.innerHTML = '<ul class="ed-list">' + order.map(tile).join('') + pd.map(function(p){ return '<li class="ed-ph">' + thumb(p, key) + '</li>'; }).join('') +
        '<li class="ed-add"><label class="ed-add-up">' + RI.icon('upload') + '<b>Add photos</b><span class="ed-drag">or drag here</span><input type="file" accept="' + ACCEPT + '" multiple data-edroom="' + key + '" aria-label="Add photos"></label>' +
          '<label class="ed-add-cam">' + RI.icon('camera','i-sm') + 'Camera<input type="file" accept="image/*" capture="environment" data-edroom="' + key + '" aria-label="Take a photo"></label></li></ul>';
      RI.fillIcons(grid);
      if(had){ var fi = grid.querySelector('.ed-add-up input'); if(fi) fi.focus(); }
      /* Size: what it is now (no Looks right button, user Dec 2: change it only if it is off) */
      var li = d.querySelector('#ed-l'), wi = d.querySelector('#ed-w'), l = li ? parseFloat(li.value) || 0 : 0, w = wi ? parseFloat(wi.value) || 0 : 0;
      if(li){
        var st = sizeState(key, l, w, ed.szOk), sb = d.querySelector('#ed-stat');
        sb.className = 'ed-stat is-' + st[0];
        sb.innerHTML = st[0] === 'est' ? RI.icon('ruler','i-sm') + '<span><b>Our estimate</b> from your photos. Change it if it is off.</span>'
          : st[0] === 'ok' ? RI.icon('check','i-sm') + '<span><b>' + st[1] + '</b>' + (st[1] === 'Confirmed' ? ', you said it looks right.' : ', as you typed it.') + '</span>'
          : st[0] === 'off' ? RI.icon('info','i-sm') + '<span>The size will be cleared when you save.</span>'
          : RI.icon('ruler','i-sm') + '<span>No size yet. Add it if you know it.</span>';
        RI.fillIcons(sb);
        d.querySelector('#ed-area').textContent = l > 2 && w > 2 ? (st[0] === 'est' ? 'About ' : '') + Math.round(l * w).toLocaleString() + ' sq ft' : '';
      }
      var nt = d.querySelector('#ed-t'); d.querySelector('#ed-ncnt').textContent = nt.value.length + ' / 140';
      /* The header line and what Save will do */
      var added = done.concat(pd).filter(function(p){ return !ed.before[p.id]; }).length, rmN = Object.keys(ed.rm).length, mvTo = {}, parts = [];
      Object.keys(ed.mv).forEach(function(id){ var t = ed.mv[id]; mvTo[t] = (mvTo[t] || 0) + 1; });
      if(added) parts.push(added + ' added');
      if(rmN) parts.push(rmN + ' removed');
      Object.keys(mvTo).forEach(function(t){ parts.push(mvTo[t] + ' moved to ' + (t === 'unsorted' ? 'not sorted' : RI.esc(nameOf(t)))); });
      if(ed.cover !== ed.cover0 && cv) parts.push('new cover');
      var s0 = h.sizes[key] || {};
      if(li){ if(l !== (s0.l || 0) || w !== (s0.w || 0)) parts.push(l || w ? 'size changed' : 'size cleared'); else if(ed.szOk && s0.l && !s0.ok) parts.push('size confirmed'); }
      if(d.querySelector('#ed-t').value.trim() !== ed.note0) parts.push('note changed');
      var photoUndo = rmN || Object.keys(ed.mv).length || ed.cover !== ed.cover0;
      d.querySelector('#ed-chg').innerHTML = parts.length ? '<span>' + parts.join(' · ').replace(/^./, function(c){ return c.toUpperCase(); }) + '</span>' + (photoUndo ? '<button type="button" class="linkbtn small" id="ed-undo">Undo photo changes</button>' : '') : '<span class="ed-none">No changes yet</span>';
      d.querySelector('#ed-sub').textContent = done.length + ' photo' + (done.length === 1 ? '' : 's') + (li && l && w ? ' · ' + (sizeState(key, l, w, ed.szOk)[0] === 'est' ? 'about ' : '') + l + ' × ' + w + ' ft' : '');
    }
    function edSave(ed){
      var key = ed.key, d = ed.d, r = roomOf(key);
      var li = d.querySelector('#ed-l'), wi = d.querySelector('#ed-w');
      if(li && sizeable(r)){
        var l = parseFloat(li.value), w = parseFloat(wi.value), any = li.value.trim() || wi.value.trim();
        if(any && !(l > 2 && l < 80 && w > 2 && w < 80)){ d.querySelector('#ed-err').textContent = 'Use feet, from 3 to 79, for both.'; li.setAttribute('aria-invalid', 'true'); wi.setAttribute('aria-invalid', 'true'); li.focus(); return; }
        var prev = h.sizes[key], same = prev && prev.l === l && prev.w === w;
        if(any && !same){ h.sizes[key] = {l:l, w:w, src:'user', ok:true}; h.measured[key] = 'user'; }
        else if(any && same && ed.szOk){ prev.ok = true; }
        else if(!any && prev){ delete h.sizes[key]; h.measured[key] = 'cleared'; }
      }
      var note = d.querySelector('#ed-t').value.trim(); if(note) h.notes[key] = note; else delete h.notes[key];
      ed.saved = true; editing = null;
      Object.keys(ed.rm).forEach(function(id){ delPhoto(key, id); });
      Object.keys(ed.mv).forEach(function(id){ move(key, id, ed.mv[id]); });
      if(ed.cover && (h.photos[key] || []).some(function(p){ return p.id === ed.cover; })){ h.covers = h.covers || {}; h.covers[key] = ed.cover; }
      confirmRoom(key); /* saving the window means the room was checked */
      saved(h); drawRoom(key); drawUnsorted(); totals(); d.close(); RI.toast(nameOf(key) + ' saved.', 'check'); maybeMeasure(key);
      var eb = main.querySelector('.rc2[data-room="' + key + '"] .rc3-edit'); if(eb) eb.focus();
    }
    function edRevert(ed){
      var key = ed.key, n = 0;
      (h.photos[key] || []).concat(pending[key] || []).slice().forEach(function(p){ if(!ed.before[p.id]){ delPhoto(key, p.id); n++; } });
      if(n) RI.toast('Not saved. ' + (n === 1 ? 'The photo you just added was' : 'The ' + n + ' photos you just added were') + ' taken out.', 'info');
    }
    var deb;
    main.addEventListener('input', function(e){
      var t = e.target, k;
      if(t.id === 'ck-q'){ ckDraft = t.value; var ce = main.querySelector('#ck-err'); if(ce) ce.textContent = ''; t.removeAttribute('aria-invalid'); return; }
      if(t.id === 'ck-mn'){ ckMoreN = t.value; var me = main.querySelector('#ck-merr'); if(me) me.textContent = ''; t.removeAttribute('aria-invalid'); return; }
      if(t.id === 'ck-pks'){ ckPkQ = t.value; ckPkSync(); return; }
      /* Anything else in Check what we found (a select's input comes before its change): no redraw here, so the
         change handler still finds the control and its new value */
      if(t.closest && t.closest('#ck')) return;
      if((k = t.getAttribute('data-l') || t.getAttribute('data-w'))){
        var l = parseFloat(main.querySelector('[data-l="' + k + '"]').value), w = parseFloat(main.querySelector('[data-w="' + k + '"]').value);
        if(l > 2 && l < 80 && w > 2 && w < 80){ h.sizes[k] = {l:l, w:w, src:'user', ok:true}; h.measured[k] = 'user'; } else { delete h.sizes[k]; h.measured[k] = 'cleared'; }
      }
      if(k) foot(k);
      if((k = t.getAttribute('data-note'))){ if(t.value.trim()) h.notes[k] = t.value.trim(); else delete h.notes[k]; foot(k); }
      totals(); clearTimeout(deb); deb = setTimeout(function(){ saved(h); }, 400);
    });
    main.addEventListener('change', function(e){
      var t = e.target;
      if(t.id === 'ck-type'){
        var tk = ckCur(), r0 = roomOf(tk), base = A.Find.baseType(h, r0), tc = ckC(tk);
        if(t.value === base) delete tc.type; else tc.type = t.value;
        tc.items = {}; delete tc.done; ckEd = null; saved(h); drawCheck();
        RI.toast(t.value === base ? 'Back to ' + r0[1].toLowerCase() + '.' : 'Read again as ' + ckA(A.Find.typeName(t.value).toLowerCase()) + '.', 'check');
        var ty = main.querySelector('#ck-type'); if(ty) ty.focus(); return;
      }
      if(t.id === 'ck-pick'){ ckGo(t.value); var pk2 = main.querySelector('#ck-pick'); if(pk2) pk2.focus(); return; }
      if(t.hasAttribute && t.hasAttribute('data-mvph')){ var mm = t.getAttribute('data-mvph').split('|'); if(t.value) ckMovePhoto(mm[0], mm[1], t.value); return; }
      if(t.type === 'file' && t.hasAttribute('data-ckfor') && t.files.length){ var fc = ckC(t.getAttribute('data-room')); fc.items = fc.items || {}; fc.items[t.getAttribute('data-ckfor')] = {ans:'photo'}; saved(h); }
      if(t.id === 'plans' || t.hasAttribute('data-plans')){ addPlans(t.files); t.value = ''; return; }
      if(t.type === 'file' && t.hasAttribute('data-ckmph')){
        if(t.files.length){ ckMfClear(); ckMoreF = t.files[0]; ckMoreSrc = window.URL && URL.createObjectURL ? URL.createObjectURL(ckMoreF) : ''; }
        t.value = ''; drawCheck(); var mn2 = main.querySelector('#ck-mn'); if(mn2 && !mn2.value.trim()) mn2.focus(); else { var ad2 = main.querySelector('[data-ck-add]'); if(ad2) ad2.focus(); }
        return;
      }
      if(t.id === 'ck-mc'){ ckMoreC = t.value; return; }
      if(t.type === 'file' && t.hasAttribute('data-ckpick') && t.files.length && ckPick){
        var pr = t.getAttribute('data-room'), pc = ckC(pr), pn = ckPick, f0 = t.files[0], nid = 'n' + A.uid('');
        var pfp = f0.name + '|' + f0.size + '|' + f0.lastModified;
        pc.added = (pc.added || []).concat([{id:nid, n:pn, comp:ckPickC, lib:true, fp:pfp}]);
        ckDone = {id:nid, n:pn, key:pr, fp:pfp, src:window.URL && URL.createObjectURL ? URL.createObjectURL(f0) : '', photo:true};
        ckMore = false; ckPick = ''; ckPickC = ''; ckPkQ = ''; saved(h); drawCheck();
        var dc = main.querySelector('#ck .ck-done'); if(dc) dc.focus({preventScroll:true});
      }
      if(t.type === 'file' && t.getAttribute('data-room')){ addFiles(t.files, t.getAttribute('data-room')); t.value = ''; return; }
      if(t.id === 'bulk-to') bulkTo = t.value;
      if(t.id === 'bk-rights'){ main.querySelector('#bk-ok').classList.remove('is-err'); main.querySelector('#bk-ok-err').textContent = ''; }
      if(t.id === 'bk-rights'){ if(t.checked){ h.rights = true; h.consents.rights = {at:Date.now(), version:RIGHTS.version, text:RIGHTS.text}; } else h.rights = false; saved(h); }
    });
    main.addEventListener('click', function(e){
      /* No tick, no upload (APP_FLOW): the file picker does not open; the tick says so and takes the focus */
      if(e.target.matches && e.target.matches('#bk-drop input[type=file]') && !h.rights){
        e.preventDefault();
        var okl = main.querySelector('#bk-ok'), cb = main.querySelector('#bk-rights');
        okl.classList.remove('is-err'); void okl.offsetWidth; okl.classList.add('is-err');
        main.querySelector('#bk-ok-err').textContent = 'Tick this first to add your photos.';
        cb.focus({preventScroll:true}); if(okl.getBoundingClientRect().top < 80) okl.scrollIntoView({block:'center', behavior:A.reduce ? 'auto' : 'smooth'});
        return;
      }
      if(e.target.closest('#bk-rmore')){ var rb = main.querySelector('#bk-rbox'), op = !rb.classList.contains('is-open'); rb.classList.toggle('is-open', op); e.target.closest('#bk-rmore').setAttribute('aria-expanded', String(op)); e.target.closest('#bk-rmore').textContent = op ? 'Show less' : 'Show all'; return; }
      /* Check what we found */
      if(e.target.closest('[data-ck-read]')){ startReread(); return; }
      if(e.target.closest('[data-ck-review]')){ ckReview(); return; }
      if(e.target.closest('[data-flags-see]')){ flagsWindow(); return; }
      var nw = e.target.closest('[data-cknew]'); if(nw){ ckToNew(nw.getAttribute('data-cknew')); return; }
      var ckr = e.target.closest('[data-ckroom]'); if(ckr){ ckGo(ckr.getAttribute('data-ckroom')); var rb0 = main.querySelector('#ck [data-ckroom="' + ckr.getAttribute('data-ckroom') + '"]'); if(rb0) rb0.focus({preventScroll:true}); return; }
      var fk = e.target.closest('[data-ckfkeep]'); if(fk){ ckFlagKeep(fk.getAttribute('data-ckfkeep'), fk.getAttribute('data-fltwin')); return; }
      var fdl = e.target.closest('[data-ckfdel]'); if(fdl){ ckFlagDel(fdl.getAttribute('data-ckfdel')); return; }
      var ckp = e.target.closest('[data-ckph]'); if(ckp){ ckPh = +ckp.getAttribute('data-ckph'); drawCheck(); var pb0 = main.querySelector('#ck [data-ckph="' + ckPh + '"]'); if(pb0) pb0.focus(); return; }
      var cka = e.target.closest('[data-ck]'); if(cka && cka.closest('#ck')){ ckAct(cka); return; }
      /* See it in the list (user, Dec 4): the page glides to the item while the card, no longer needed, fades and folds
         away; "Something else we missed?" under it stays */
      if(e.target.closest('[data-ck-seeit]')){
        var sr = ckDone && main.querySelector('#ck .ck-work [data-ckit="' + ckDone.id + '"][data-ckkey="' + ckDone.key + '"]'), card = main.querySelector('#ck .ck-done');
        ckDone = null;
        var back = function(){ if(card && card.parentNode) card.parentNode.removeChild(card); };
        if(card && !A.reduce){ var ch = card.offsetHeight; card.style.overflow = 'hidden'; card.animate([{opacity:1, height:ch + 'px', marginBottom:'12px'}, {opacity:0, height:'0px', paddingTop:'0px', paddingBottom:'0px', borderWidth:'0px', marginBottom:'0px'}], {duration:400, easing:'cubic-bezier(.4,0,.2,1)', fill:'forwards'}).onfinish = back; }
        else back();
        if(sr) ckLand(sr, true);
        return;
      }
      if(e.target.closest('[data-ck-more]')){ ckDone = null; ckMore = true; ckPick = ''; ckPickC = ''; ckPkQ = ''; ckTyped = false; drawCheck(); var ps0 = main.querySelector('#ck-pks'); if(ps0) ps0.focus(); return; }
      var pko = e.target.closest('[data-pk]'); if(pko){ ckPick = pko.getAttribute('data-pk'); ckPickC = pko.getAttribute('data-pkc'); ckPkSync(ckPick); return; }
      if(e.target.closest('[data-ck-typed]')){ ckTyped = true; drawCheck(); var mn = main.querySelector('#ck-mn'); if(mn) mn.focus(); return; }
      if(e.target.closest('[data-ck-list]')){ ckTyped = false; drawCheck(); var ps1 = main.querySelector('#ck-pks'); if(ps1) ps1.focus(); return; }
      if(e.target.closest('[data-ckmph-x]')){ ckMfClear(); drawCheck(); var up2 = main.querySelector('.ck-mf-up input'); if(up2) up2.focus(); return; }
      if(e.target.closest('[data-ck-mcancel]')){ ckMore = false; ckMoreN = ''; ckMoreC = ''; ckMfClear(); drawCheck(); var mb = main.querySelector('[data-ck-more]'); if(mb) mb.focus(); return; }
      if(e.target.closest('[data-ck-add]')){
        var mi = main.querySelector('#ck-mn'), n0 = mi.value.trim();
        if(!n0){ main.querySelector('#ck-merr').textContent = 'Say what it is.'; mi.setAttribute('aria-invalid', 'true'); mi.focus(); return; }
        var ak = ckCur(), ac = ckC(ak), tid = 'n' + A.uid(''), f1 = ckMoreF, afp = f1 ? f1.name + '|' + f1.size + '|' + f1.lastModified : null, ait = {id:tid, n:n0, comp:main.querySelector('#ck-mc').value};
        if(afp) ait.fp = afp; ac.added = (ac.added || []).concat([ait]);
        ckDone = {id:tid, n:n0, key:ak, photo:!!f1, fp:afp, src:ckMoreSrc, typed:true};
        ckMore = false; ckMoreN = ''; ckMoreC = ''; ckMoreF = null; ckMoreSrc = ''; /* the preview URL stays for the done card */
        saved(h); drawCheck(); if(f1) addFiles([f1], ak);
        var dc2 = main.querySelector('#ck .ck-done'); if(dc2) dc2.focus({preventScroll:true}); return;
      }
      var tk = e.target.closest('[data-pick]');
      if(!tk){ var ph = e.target.closest('.us-ph'); if(ph && !e.target.closest('.th-x,[data-retry]')) tk = ph.querySelector('[data-pick]'); }
      if(tk){ var pid = tk.getAttribute('data-pick'); if(picked[pid]) delete picked[pid]; else picked[pid] = true; drawUnsorted(); return; }
      if(e.target.closest('#pick-all')){ var all = (h.photos.unsorted || []).filter(function(p){ return p.state === 'done'; }); if(Object.keys(picked).length === all.length) picked = {}; else all.forEach(function(p){ picked[p.id] = true; }); drawUnsorted(); return; }
      if(e.target.closest('#pick-clear')){ picked = {}; drawUnsorted(); return; }
      if(e.target.closest('#bulk-go')){
        var sel = main.querySelector('#bulk-to'), to = sel && sel.value, ids = Object.keys(picked);
        if(!to){ RI.toast('Choose a room first.', 'info'); if(sel) sel.focus(); return; }
        picked = {}; bulkTo = to; ids.forEach(function(id){ move('unsorted', id, to); }); RI.toast(ids.length + ' photo' + (ids.length === 1 ? '' : 's') + ' moved to ' + nameOf(to) + '.'); return;
      }
      var ed = e.target.closest('[data-edit]'); if(ed){ editRoom(ed.getAttribute('data-edit')); return; }
      var ra = e.target.closest('[data-retryall]'); if(ra){ var rk = ra.getAttribute('data-retryall'); (pending[rk] || []).filter(function(x){ return x.state === 'fail'; }).forEach(function(x){ retry(rk, x.id); }); return; }
      var df = e.target.closest('[data-dropfail]'); if(df){ var dk = df.getAttribute('data-dropfail'); (pending[dk] || []).filter(function(x){ return x.state === 'fail'; }).forEach(function(x){ delPhoto(dk, x.id); }); return; }
      var del = e.target.closest('[data-del]'), re = e.target.closest('[data-retry]'), acc = e.target.closest('[data-accept]');
      if(acc){ var an = nameOf(acc.getAttribute('data-to')); move('unsorted', acc.getAttribute('data-accept'), acc.getAttribute('data-to')); RI.toast('Moved to ' + an + '.', 'check'); var nxt = main.querySelector('#unsorted .bk-chip'); if(nxt) nxt.focus(); return; }
      if(e.target.closest('#accept-all')){ (h.photos.unsorted || []).slice().forEach(function(p){ if(p.suggest) move('unsorted', p.id, p.suggest); }); RI.toast('Suggestions accepted.'); return; }
      if(del) delPhoto(del.getAttribute('data-room'), del.getAttribute('data-del'));
      if(re) retry(re.getAttribute('data-room'), re.getAttribute('data-retry'));
      var pok = e.target.closest('[data-psok]'); if(pok){ var pk = pok.getAttribute('data-psok'), pn = sugIn(pk); confirmRoom(pk); saved(h); drawRoom(pk); drawUnsorted(); totals(); maybeMeasure(pk); var ps2 = main.querySelector('.rc2[data-room="' + pk + '"] .rc3-edit'); if(ps2) ps2.focus(); RI.toast(nameOf(pk) + ': ' + pn + ' photo' + (pn === 1 ? '' : 's') + ' confirmed.', 'check'); return; }
      var pfx = e.target.closest('[data-psfix]'); if(pfx){ editRoom(pfx.getAttribute('data-psfix')); return; }
      if(e.target.closest('[data-psall]')){ var cn = 0; rooms.forEach(function(r){ var x = sugIn(r[0]); if(x){ cn += x; confirmRoom(r[0]); } }); saved(h); all(); rooms.forEach(function(r){ maybeMeasure(r[0]); }); RI.toast(cn + ' photo' + (cn === 1 ? '' : 's') + ' confirmed in their rooms.', 'check'); return; }
      var szok = e.target.closest('[data-szok]'); if(szok){ var sk = szok.getAttribute('data-szok'); if(h.sizes[sk]){ h.sizes[sk].ok = true; saved(h); foot(sk); totals(); var sm = main.querySelector('.rc2[data-room="' + sk + '"] .rc3-edit'); if(sm) sm.focus(); RI.toast(nameOf(sk) + ': ' + h.sizes[sk].l + ' × ' + h.sizes[sk].w + ' ft confirmed.', 'check'); } return; }
      var sze = e.target.closest('[data-szedit]'); if(sze){ editRoom(sze.getAttribute('data-szedit'), 'size'); return; }
      if(e.target.closest('#sample')){
        /* Team only: a mixed bulk set lands in the tray, is read, and each photo moves to its room */
        if(!h.rights){ h.rights = true; h.consents.rights = {at:Date.now(), version:RIGHTS.version, text:RIGHTS.text}; }
        var added = 0, types = {}; rooms.forEach(function(r){ if(!A.photoCount(h, r[0])) types[r[2] || r[0]] = true; });
        SAMPLE_BULK.forEach(function(x, i){
          var fp = 'sample|' + x[0]; if(x[1] !== '?' && !types[x[1]]) return; if(h.fps.indexOf(fp) > -1) return;
          upload({id:A.uid('p'), name:'IMG_' + (4101 + i) + '.jpg', src:RI.img(x[0]), fp:fp, retried:true, demo:x[1], demoSees:x[2], demoAlts:x[1] === '?' ? ['living','basement','bedrooms'] : null, demoFinds:x[3] && x[3].length ? x[3] : null}, 'unsorted'); added++;
        });
        RI.toast(added ? added + ' sample photos added. Watch them sort themselves.' : 'The sample photos are already in.');
      }
      if(e.target.closest('#add-room')) roomPicker();
      var nr = e.target.closest('[data-newroom]'); if(nr){ roomPicker(nr.getAttribute('data-newroom')); return; }
      var nt = e.target.closest('[data-newtype]'); if(nt){ addRoomFor(nt.getAttribute('data-newtype'), typeName(nt.getAttribute('data-newtype')), nt.getAttribute('data-p')); return; }
      var nx = e.target.closest('[data-notroom]'); if(nx){ delPhoto('unsorted', nx.getAttribute('data-notroom')); RI.toast('Photo taken out. It is not used.'); return; }
      var nb = e.target.closest('[data-noroom]'); if(nb){ noRoom(nb.getAttribute('data-noroom')); return; }
      if(e.target.closest('#bk-later')){ h.sortedOnce = true; againDone(); A.put(h); drawPhase(); return; }
      var vp = e.target.closest('[data-viewplan]'); if(vp) viewPlan(+vp.getAttribute('data-viewplan'));
      var rp = e.target.closest('[data-rmplan]'); if(rp){ var box = rp.closest('.pl-box'), nm = h.plans[+rp.getAttribute('data-rmplan')].name; h.plans.splice(+rp.getAttribute('data-rmplan'), 1); saved(h); plans(); planErr(''); var ad = box.querySelector('.pl-add input'); if(ad) ad.focus(); RI.toast(nm + ' removed.'); }
      var dr = e.target.closest('[data-delroom]'); if(dr){ var key = dr.getAttribute('data-delroom'), n = A.photoCount(h, key);
        var go = function(){ h.extraRooms = (h.extraRooms || []).filter(function(x){ return x.key !== key; }); delete h.photos[key]; delete h.sizes[key]; delete h.notes[key]; saved(h); A.render(); };
        if(n) A.confirm('Remove this room?', 'Its ' + n + ' photo' + (n > 1 ? 's are' : ' is') + ' removed too.', 'Remove room', go, true); else go(); }
      if(e.target.closest('#rc2-next')){ var g = main.querySelector('#rc2-grid'); g.scrollTo({left:step() * (Math.round(g.scrollLeft / step()) + 1), behavior:A.reduce ? 'auto' : 'smooth'}); }
      var dt = e.target.closest('[data-dot]'); if(dt){ var g2 = main.querySelector('#rc2-grid'); g2.scrollTo({left:step() * +dt.getAttribute('data-dot'), behavior:A.reduce ? 'auto' : 'smooth'}); }
    });
    main.addEventListener('keydown', function(e){
      var t = e.target;
      if(t.id === 'ck-q' && e.key === 'Enter'){ e.preventDefault(); var sv = main.querySelector('#ck [data-ck="save"]'); if(sv) sv.click(); }
      else if(t.closest && t.closest('#ck .ck-ed') && e.key === 'Escape'){ e.preventDefault(); var cx = main.querySelector('#ck [data-ck="cancel"]'); if(cx) cx.click(); }
      else if(t.id === 'ck-mn' && e.key === 'Enter'){ e.preventDefault(); var ad = main.querySelector('[data-ck-add]'); if(ad) ad.click(); }
      else if(t.id === 'ck-pks' && (e.key === 'ArrowDown' || e.key === 'Enter')){
        var opts = main.querySelectorAll('#ck-pkl [data-pk]'); if(!opts.length) return; e.preventDefault();
        if(e.key === 'Enter' && opts.length === 1) opts[0].click(); else opts[0].focus();
      }
      else if(t.closest && t.closest('#ck-pkl') && /^(ArrowDown|ArrowUp|ArrowRight|ArrowLeft|Home|End)$/.test(e.key)){
        var all = [].slice.call(main.querySelectorAll('#ck-pkl [data-pk]')), i0 = all.indexOf(t); if(i0 < 0) return; e.preventDefault();
        var to = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : i0 + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1);
        if(to < 0){ var sb = main.querySelector('#ck-pks'); if(sb) sb.focus(); return; }
        if(all[Math.min(to, all.length - 1)]) all[Math.min(to, all.length - 1)].focus();
      }
    });
    main.addEventListener('mouseover', function(e){ if(!ckV || !e.target.closest) return; var r = e.target.closest('#ck .ck-work [data-ckit]'); ckMark(r ? r.getAttribute('data-ckit') : null); });
    main.addEventListener('focusin', function(e){ if(!ckV || !e.target.closest) return; var r = e.target.closest('#ck .ck-work [data-ckit]'); if(r) ckMark(r.getAttribute('data-ckit')); });
    /* A component row opened or closed by the homeowner is kept that way through every redraw (toggle does not bubble) */
    /* The details tooltips: Esc hides one (and it stays hidden until the pointer or focus leaves); a tap elsewhere closes a pinned one */
    function ckTipClose(){ main.querySelectorAll('#ck .ck-tipw.open').forEach(function(x){ x.classList.remove('open'); var b = x.querySelector('[data-ck="inc"]'); if(b) b.setAttribute('aria-expanded', 'false'); }); }
    main.addEventListener('keydown', function(e){
      if(e.key !== 'Escape') return; var hit = false;
      main.querySelectorAll('#ck .ck-tipw').forEach(function(x){ if(x.classList.contains('open') || x.matches(':hover') || x.matches(':focus-within')){ hit = true; x.classList.add('esc'); } });
      if(hit){ ckTipClose(); e.stopPropagation(); }
    });
    main.addEventListener('mouseout', function(e){ var x = e.target.closest && e.target.closest('.ck-tipw'); if(x && !x.contains(e.relatedTarget) && !x.matches(':focus-within')) x.classList.remove('esc'); });
    main.addEventListener('focusout', function(e){ var x = e.target.closest && e.target.closest('.ck-tipw'); if(x && !x.contains(e.relatedTarget)){ x.classList.remove('esc'); if(x.classList.contains('open')) ckTipClose(); } });
    main.addEventListener('click', function(e){ if(!e.target.closest('.ck-tipw')) ckTipClose(); });
    main.addEventListener('toggle', function(e){ var d = e.target; if(d && d.matches && d.matches('details.ck-comp[data-ckcomp]')) ckOpen[d.getAttribute('data-ckcomp')] = d.open; }, true);
    /* Drag and drop: files from the computer onto the tray or a room; sorted photos from the tray onto a room */
    main.addEventListener('dragstart', function(e){ var th = e.target.closest('[data-drag]'); if(th){ e.dataTransfer.setData('text/plain', 'ri:' + th.getAttribute('data-drag')); e.dataTransfer.effectAllowed = 'move'; } });
    function dropTarget(e){ return e.target.closest('.rc2') || e.target.closest('#bk-drop, .bk-stage, .bk-need, .bk-prog, .bk-more'); }
    main.addEventListener('dragover', function(e){ var d = dropTarget(e); if(d){ e.preventDefault(); d.classList.add('over'); } });
    main.addEventListener('dragleave', function(e){ var d = dropTarget(e); if(d && !d.contains(e.relatedTarget)) d.classList.remove('over'); });
    main.addEventListener('drop', function(e){
      var d = dropTarget(e); if(!d) return; e.preventDefault(); d.classList.remove('over');
      var to = d.classList.contains('rc2') ? d.getAttribute('data-room') : 'unsorted';
      var txt = e.dataTransfer.getData('text/plain');
      if(txt && txt.indexOf('ri:') === 0){ var x = txt.slice(3).split('|'); move(x[0], x[1], to); return; }
      addFiles(e.dataTransfer.files, to);
    });
    /* Phones: one room card at a time, with dots and Next room; the open card is remembered */
    function dots(){
      var host = main.querySelector('#rc2-dots'), at = h.cardAt || 0;
      host.innerHTML = rooms.map(function(r, i){ return '<button type="button" data-dot="' + i + '" class="' + (i === at ? 'on' : '') + (A.photoCount(h, r[0]) ? ' has' : '') + '" aria-label="' + RI.esc(r[1]) + '"></button>'; }).join('');
    }
    var grid = main.querySelector('#rc2-grid'), sdeb;
    /* One card's width plus the gap, so the carousel lands on a card's edge */
    function step(){ var c = grid.children; return c.length > 1 ? (c[1].offsetLeft - c[0].offsetLeft) || grid.clientWidth : grid.clientWidth; }
    grid.addEventListener('scroll', function(){ clearTimeout(sdeb); sdeb = setTimeout(function(){ if(!grid.clientWidth) return; var i = Math.round(grid.scrollLeft / step()); if(i !== h.cardAt){ h.cardAt = i; A.put(h); dots(); } }, 120); }, {passive:true});
    /* A new room, and the photo that showed it goes straight in */
    function addRoomFor(type, name, pid){
      var n = (h.extraRooms || []).filter(function(x){ return x.type === type; }).length + 1, key = 'x-' + type + '-' + A.uid('');
      h.extraRooms = (h.extraRooms || []).concat([{key:key, type:type, name:name + (n > 1 ? ' ' + n : '')}]);
      var ph = pid && (h.photos.unsorted || []).filter(function(x){ return x.id === pid; })[0];
      if(ph){ h.photos.unsorted = h.photos.unsorted.filter(function(x){ return x !== ph; }); delete ph.unsure; delete ph.alts; delete ph.newType; (h.photos[key] = h.photos[key] || []).push(ph); }
      saved(h); RI.toast(name + ' added' + (ph ? ', with the photo.' : '.'), 'check'); A.render();
    }
    /* A room from step 1 with no photos can be taken off: the last bedroom or bath, the basement, or a room added here */
    function noRoomOk(key){
      var r = roomOf(key); if(!r || A.photoCount(h, key)) return false;
      if(r[3] || key === 'basement') return true;
      var g = r[2]; if(['bedrooms','hallbath','halfbath'].indexOf(g) < 0) return false;
      var grp = rooms.filter(function(x){ return x[2] === g; });
      return grp[grp.length - 1][0] === key && (g !== 'hallbath' || grp.length > 1);
    }
    function noRoom(key){
      var r = roomOf(key), f = h.facts = h.facts || {}; if(!noRoomOk(key)) return;
      if(r[3]) h.extraRooms = (h.extraRooms || []).filter(function(x){ return x.key !== key; });
      else if(key === 'basement') f.basement = 'none';
      else if(r[2] === 'bedrooms') f.beds = Math.max(0, (f.beds != null ? +f.beds : 3) - 1);
      else if(r[2] === 'hallbath') f.baths = Math.max(1, (+f.baths || 1) - 1);
      else if(r[2] === 'halfbath') f.halfBaths = Math.max(0, (+f.halfBaths || 0) - 1);
      delete h.photos[key]; delete h.sizes[key]; delete h.notes[key];
      saved(h); RI.toast(r[1] + ' taken off your house.', 'check'); A.render();
    }
    function roomPicker(pid){
      var cnt = {}; (h.extraRooms || []).forEach(function(x){ cnt[x.type] = (cnt[x.type] || 0) + 1; });
      function grp(title, arr){ return '<div class="rp-g"><h3>' + title + '</h3><div class="rp-chips">' + arr.map(function(t){ return '<button type="button" data-rt="' + t[0] + '" data-rn="' + RI.esc(t[1]) + '">' + t[1] + (cnt[t[0]] ? ' <span class="n">' + cnt[t[0]] + '</span>' : '') + '</button>'; }).join('') + '</div></div>'; }
      var d = A.dialog(pid ? 'Which room is it?' : 'Add a room', (pid ? '<p class="small muted">We add the room to your house and put the photo in it.</p>' : '') + grp('Inside', RI.ROOM_TYPES.inside) + grp('Outside', RI.ROOM_TYPES.outside), {wide:true});
      d.addEventListener('click', function(e){
        var b2 = e.target.closest('[data-rt]'); if(!b2) return;
        d.close(); addRoomFor(b2.getAttribute('data-rt'), b2.getAttribute('data-rn'), pid);
      });
    }
    function addPlans(files){
      [].slice.call(files).forEach(function(file){
        var isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name), isImg = /^image\/(jpeg|png|webp)$/i.test(file.type);
        if(!isPdf && !isImg){ planErr(file.name + ' was not added. Use JPG, PNG, WebP or PDF.'); return; }
        if(file.size > MAX_MB * 1048576){ planErr(file.name + ' was not added. It is over ' + MAX_MB + ' MB.'); return; }
        var rec = {name:file.name, kb:Math.round(file.size / 1024), kind:isPdf ? 'pdf' : 'image'};
        function done(){ h.plans = (h.plans || []).concat([rec]); saved(h); planErr(''); plans(h.plans.length - 1); }
        if(isImg){ A.shrink(file).then(function(r){ rec.src = r.src; done(); }, function(){ planErr(file.name + ' could not be opened.'); }); }
        else if(file.size <= MAX_PLAN_KEEP * 1048576){ var fr = new FileReader(); fr.onload = function(){ rec.src = fr.result; done(); }; fr.readAsDataURL(file); }
        else { rec.big = true; done(); }
      });
    }
    function viewPlan(i){
      var p = h.plans[i];
      A.dialog(RI.esc(p.name), p.src ? (p.kind === 'pdf' ? '<object class="plan-view" data="' + p.src + '" type="application/pdf"><p><a href="' + p.src + '" download="' + RI.esc(p.name) + '">Download it</a>.</p></object>' : '<img class="plan-view" src="' + p.src + '" alt="Floor plan">') : '<p class="muted">In the product this file is stored privately and opens here.</p>', {wide:true});
    }
    function planErr(msg){ main.querySelectorAll('.pl-err').forEach(function(e){ e.textContent = msg; }); }
    function plans(fresh){
      var list = h.plans || [];
      main.querySelectorAll('.pl-box').forEach(function(box){
        box.classList.toggle('has', list.length > 0);
        box.querySelector('.pl-add-t').textContent = list.length ? 'Add another' : 'Add a plan';
        box.querySelector('.pl-list').innerHTML = list.map(function(p, i){
          var th = p.kind === 'image' && p.src ? '<img class="pl-th" src="' + p.src + '" alt="">' : '<span class="pl-th pl-pdf" aria-hidden="true">PDF</span>';
          return '<li class="pl-row' + (i === fresh ? ' is-new' : '') + '">' + th + '<span class="pl-n"><b title="' + RI.esc(p.name) + '">' + RI.esc(p.name) + '</b><small>' + (p.kind === 'pdf' ? 'PDF' : 'Image') + ' · ' + (p.kb >= 1024 ? (p.kb / 1024).toFixed(1) + ' MB' : p.kb < 1 ? 'under 1 KB' : p.kb + ' KB') + '</small></span>' +
            '<span class="pl-acts"><button type="button" class="linkbtn small" data-viewplan="' + i + '" aria-label="View ' + RI.esc(p.name) + '">View</button><button type="button" class="linkbtn small pl-rm" data-rmplan="' + i + '" aria-label="Remove ' + RI.esc(p.name) + '">Remove</button></span></li>';
        }).join('');
      });
    }
    metaLive = function(){
      if(h.sortedOnce && A.Find){ var n = A.photoCount(h), nf = freshAll().length, o = ckAllQs(ckRooms()).filter(function(x){ return !x.it.a.ans; }).length;
        return n + ' photo' + (n === 1 ? '' : 's') + ' · ' + (nf ? nf + ' new to read' : o ? o + ' to answer' : 'ready to submit'); }
      var c = counts(); return c.live ? c.total + ' photo' + (c.total === 1 ? '' : 's') + ' · ' + c.withP + ' of ' + c.rooms + ' rooms so far' : null;
    };
    plans(); all(); rooms.forEach(function(r){ maybeMeasure(r[0]); });
    syncBusy(); A.every(syncBusy, 250);
    /* Team only: Fill sample data in the ribbon adds the sample photos */
    RI.setDevFill(function(){ var sb = main.querySelector('#sample'); if(sb) sb.click(); }, 'Add sample photos', main);
    (h.photos.unsorted || []).forEach(function(p){ if(p.state === 'done' && !p.fresh) read(p); });
    if(h.cardAt) requestAnimationFrame(function(){ grid.scrollLeft = step() * h.cardAt; });
    /* Submit is always allowed. What is missing shows on the room card and, after the run, as unverified */
    function ckSubmit(){
      var rs = ckRooms(), all = ckAllQs(rs), open = all.filter(function(x){ return !x.it.a.ans; }), n = open.length, need = !h.consents.estimate;
      var nm = function(r){ return RI.esc(ckName(r)); }, list = function(a){ return a.length === 1 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
      var bare = rs.filter(function(r){ return !A.photoCount(h, r[0]); }).map(nm);
      var est = rs.filter(function(r){ var z = h.sizes[r[0]]; return A.photoCount(h, r[0]) && z && z.l && z.src === 'photo' && !z.ok; }).map(nm);
      var uns = all.filter(function(x){ return x.it.a.ans === 'unsure'; }).length;
      var cons = consents();
      var body, title;
      if(n){
        title = 'Submit with ' + n + ' question' + (n === 1 ? '' : 's') + ' open?';
        body = '<div class="ck-dw"><span class="ck-dw-ic">' + RI.icon('warn') + '</span><p><b>Your total leaves ' + (n === 1 ? 'it' : 'them') + ' out.</b> ' + (n === 1 ? 'It is' : 'They are') + ' marked "needs checking" until a contractor looks, so your estimate may come in lower than the real cost.</p></div>' +
          /* Every open question, one compact line each; more than four scroll in their own box, so the window fits
             on one screen without scrolling (user, Dec 3) */
          '<div class="ck-dq"><p class="ck-dlh"><b>' + n + ' open</b><span aria-hidden="true">·</span>' + RI.icon('clock','i-sm') + 'Most take one tap</p>' +
          /* each question opens its room at that question (user, Dec 4) */
          '<ul class="ck-dl' + (n > 4 ? ' ck-dl-scroll' : '') + '" aria-label="Open questions">' + open.map(function(x){ return '<li class="go"><button type="button" class="ck-dq-go" data-goq="' + x.r[0] + '|' + RI.esc(x.it.id) + '" aria-label="Answer ' + RI.esc(x.it.n) + ' in the ' + RI.esc(x.v.name.toLowerCase()) + '">' + ckThumb(x.v, x.it) + '<span><small>' + RI.esc(x.v.name) + '</small><b>' + RI.esc(x.it.n) + (x.it.status === 'unsure' ? '?' : '') + '</b></span>' + RI.icon('arrow','i-sm ck-dq-arrow') + '</button></li>'; }).join('') + '</ul></div>' + cons +
          '<div class="cta-row ck-dlb"><button type="button" class="btn btn-secondary" id="c-ok">Submit anyway</button><button type="button" class="btn btn-primary" id="c-alt">Answer ' + (n === 1 ? 'it' : 'them') + ' now</button></div>';
      } else {
        var items = rs.reduce(function(t, r){ var v = A.Find.view(h, r[0]); return t + (v && v.photos.length ? v.found : 0); }, 0), np = A.photoCount(h);
        var look = [];
        if(est.length) look.push('<li>' + RI.icon('ruler','i-sm') + '<span>' + (est.length > 3 ? '<b>' + est.length + ' room sizes are measured from your photos.</b> Fix any where you know the real size.' : '<b>' + (est.length === 1 ? 'Size' : 'Sizes') + ' measured from your photos:</b> ' + list(est) + '. Fix ' + (est.length === 1 ? 'it' : 'any') + ' if you know the real size.') + '</span></li>');
        if(bare.length) look.push('<li>' + RI.icon('camera','i-sm') + '<span><b>' + list(bare) + (bare.length === 1 ? ' has' : ' have') + ' no photos,</b> so ' + (bare.length === 1 ? 'it shows' : 'they show') + ' as unverified.</span></li>');
        if(uns) look.push('<li>' + RI.icon('info','i-sm') + '<span><b>' + uns + ' item' + (uns === 1 ? '' : 's') + ' you were not sure of</b> stay' + (uns === 1 ? 's' : '') + ' out of the total until a contractor checks.</span></li>');
        title = 'Ready to submit your house?';
        body = '<p>We price your house from this screen, so a last look now saves a correction later.</p>' +
          '<div class="ck-rc"><div><b>' + rs.length + '</b><span>room' + (rs.length === 1 ? '' : 's') + '</span></div><div><b>' + items + '</b><span>item' + (items === 1 ? '' : 's') + ' found</span></div><div><b>' + np + '</b><span>photo' + (np === 1 ? '' : 's') + ' read</span></div></div>' +
          (look.length ? '<div class="ck-look"><h3>Worth a last look</h3><ul>' + look.join('') + '</ul></div>' : '<p class="ck-allok">' + RI.icon('check','i-sm') + 'Every room has photos, every size is confirmed and every question is answered.</p>') + cons +
          '<div class="cta-row ck-dlb"><button type="button" class="btn btn-secondary" data-dlg-close>Check again</button><button type="button" class="btn btn-primary" id="c-ok">Submit my house</button></div>';
      }
      var d = A.dialog(title, body);
      d.classList.add('ck-sub');   /* both Submit windows fit on one screen (user, Dec 3) */
      var alt = d.querySelector('#c-alt'); if(alt) alt.addEventListener('click', function(){ d.close(); ckToQs(); });
      d.addEventListener('click', function(e){ var g = e.target.closest('[data-goq]'); if(g){ d.close(); ckToQs(g.getAttribute('data-goq')); } });
      d.querySelector('#c-ok').addEventListener('click', function(){
        if(!consentsOk(d)) return;
        consentsSave();
        /* what is on this screen is accepted as it is: the rooms the photos were put in, and the items */
        rooms.forEach(function(r){ confirmRoom(r[0]); }); saved(h); d.close(); finish();
      });
    }
    /* At Submit, one tick covers both statements: the estimate one and the photo one. Then a link to the photo
       policy in the Terms. Asked on every Submit, since new photos may have been added */
    function consents(){
      return '<div class="sb-cons"><label class="rights on-sheet"><input type="checkbox" id="c-est" aria-describedby="c-err"><span class="sb-lines"><b>' + DISC.text + '</b><b>' + OWN.text + '</b><span class="small muted">No contractor is contacted and no work is done.</span></span></label><span class="err" id="c-err" role="alert"></span>' +
        '<a class="textlink small sb-policy" href="' + RI.url('terms/') + '#photos" target="_blank" rel="noopener">Read the photo policy and terms<span class="sr"> (opens in a new tab)</span></a></div>';
    }
    function consentsOk(d){
      var est = d.querySelector('#c-est');
      d.querySelector('#c-err').textContent = est.checked ? '' : 'Please tick this to submit.';
      if(!est.checked) est.focus();
      return est.checked;
    }
    function consentsSave(){ var t = Date.now(); h.consents.estimate = {at:t, version:DISC.version, text:DISC.text}; h.rights = true; h.consents.own = {at:t, version:OWN.version, text:OWN.text}; }
    function disclaimer(){
      if(phase() === 'check' && A.Find){ ckSubmit(); return; }
      var d = A.dialog('Submit your house', consents() +
        '<div class="cta-row" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn btn-secondary" data-dlg-close>Not yet</button><button type="button" class="btn btn-primary" id="c-ok">Submit my house</button></div>');
      d.querySelector('#c-ok').addEventListener('click', function(){
        if(!consentsOk(d)) return;
        consentsSave(); saved(h); d.close(); finish();
      });
    }
    /* ---------- Photo tips video (Sam's comment, Dec 4): a 30-second video on taking good photos, in a window.
       It opens by itself once per house, half a second after this screen loads, while no photo is added yet; not again
       for that house however it is closed, and on no house after "Don't show this again" (this browser). The Good photos
       card opens it any time, without the tick. Nothing plays or downloads before Play. The files in assets/video/ are
       made by mockups/photo-tips-video/previous/v1-30s/source/prototype-assets.sh ---------- */
    var TV = '../assets/video/';
    function tipsVideo(auto){
      var on = false;
      var d = A.dialog('<span class="tv-k">Before you take photos</span><span class="tv-t">How to photograph your rooms</span>',
        '<p class="tv-sub">Five quick tips. Better photos give you a closer estimate.</p>' +
        '<div class="tv-frame">' +
          '<video class="tv-v" src="' + TV + 'photo-tips.mp4" preload="none" playsinline poster="' + TV + 'photo-tips-poster.jpg" aria-label="How to photograph your rooms, a 30-second video">' +
            '<track kind="captions" src="' + TV + 'photo-tips.vtt" srclang="en" label="English"></video>' +
          '<button type="button" class="tv-play" data-tv="play" aria-label="Play the video"><span class="tv-play-c">' + RI.icon('play') + '</span></button>' +
          '<span class="tv-len" aria-hidden="true">0:30</span>' +
          '<button type="button" class="btn btn-secondary tv-again" data-tv="again" hidden>' + RI.icon('refresh','i-sm') + 'Watch again</button>' +
        '</div>' +
        '<p class="tv-err" role="alert"></p>' +
        '<div class="tv-foot">' + (auto ? '<label class="tv-off"><input type="checkbox" id="tv-off"><span>Don\'t show this again</span></label>' : '') +
          '<div class="tv-btns"><button type="button" class="btn btn-secondary" data-tv="skip">Skip</button></div></div>',
        {wide:true, onClose:function(){
          v.pause();
          var off = d.querySelector('#tv-off');
          if(off && off.checked){ RI.store.set('photoTips.off', true); RI.track('photo_tips_off'); }
          if(!on) RI.track('photo_tips_skipped', {auto:auto});
        }});
      d.classList.add('tv-dlg'); d.setAttribute('aria-label', 'How to photograph your rooms');
      var v = d.querySelector('video'), skip = d.querySelector('[data-tv="skip"]'), err = d.querySelector('.tv-err');
      function fail(){ d.classList.remove('is-on'); v.controls = false; err.textContent = 'The video did not load. Check your connection and try again.'; }
      function play(){
        err.textContent = ''; d.classList.add('is-on'); d.classList.remove('is-end'); d.querySelector('.tv-again').hidden = true; v.controls = true; skip.textContent = 'Skip';
        var p = v.play(); if(p && p.catch) p.catch(function(e){ if(!e || e.name !== 'AbortError') fail(); });
      }
      /* One footer button (user, Dec 4): Skip, and Close once the video has ended; the play button on the video starts it */
      v.addEventListener('playing', function(){ if(on) return; on = true; RI.track('photo_tips_played', {auto:auto}); });
      v.addEventListener('ended', function(){
        d.classList.add('is-end'); v.controls = false; d.querySelector('.tv-again').hidden = false;
        skip.textContent = 'Close'; RI.track('photo_tips_finished', {auto:auto}); skip.focus();
      });
      v.addEventListener('error', fail);
      d.addEventListener('click', function(e){
        var b = e.target.closest('[data-tv]'); if(!b) return;
        var k = b.getAttribute('data-tv');
        if(k === 'play' || k === 'again') play();
        else if(k === 'skip') d.close();
      });
      d.querySelector('.tv-play').focus();
    }
    main.querySelector('#tv-open').addEventListener('click', function(){ RI.track('photo_tips_opened'); tipsVideo(false); });
    var tvSeen = RI.store.get('photoTips.seen', []);
    if(tvSeen.indexOf(h.id) < 0 && !RI.store.get('photoTips.off', false) && phase() === 'empty') A.later(function(){
      if(!main.isConnected || phase() !== 'empty' || doc.querySelector('dialog[open]')) return;
      RI.store.set('photoTips.seen', [h.id].concat(RI.store.get('photoTips.seen', []).filter(function(x){ return x !== h.id; })).slice(0, 100));
      RI.track('photo_tips_shown'); tipsVideo(true);
    }, 500);
    return function(){
      /* Review: leave the sorting board for the room cards, like Place them later */
      if(phase() === 'sorting'){
        if(working()){ RI.toast('A few photos are still being read. One moment.', 'clock'); return false; }
        h.sortedOnce = true; againDone(); A.put(h); drawPhase();
        var bkEl = main.querySelector('#bk'); if(bkEl) bkEl.scrollIntoView({behavior:A.reduce ? 'auto' : 'smooth', block:'start'});
        return false;
      }
      /* Check what we found: new photos are read first; then Submit, which warns about open questions or reminds */
      if(phase() === 'check' && A.Find && freshAll().length){ startReread(); return false; }
      if(A.regionBlocked(h)) return false;
      var up = Object.keys(pending).some(function(k){ return pending[k].some(function(p){ return p.state === 'up'; }); });
      if(up){ RI.toast('A few photos are still uploading. One moment.', 'clock'); return false; }
      if(Object.keys(reading).length){ RI.toast('A few photos are still being read. One moment.', 'clock'); return false; }
      function trayThenSubmit(){
        var n = (h.photos.unsorted || []).length;
        if(n){ A.confirm(n + ' photo' + (n > 1 ? 's are' : ' is') + ' not in a room yet', 'Photos left in the tray are not used. Sort them first, or submit without them.', 'Submit without them', disclaimer); return; }
        disclaimer();
      }
      /* Photos still only suggested get one clear question first, before the estimate tick */
      var sg = 0; rooms.forEach(function(r){ sg += sugIn(r[0]); });
      if(sg && phase() !== 'check'){ A.confirm(sg + ' photo' + (sg === 1 ? ' is' : 's are') + ' still suggested', 'We put ' + (sg === 1 ? 'it' : 'them') + ' in rooms by reading the photos. Confirm ' + (sg === 1 ? 'it' : 'them') + ' as ' + (sg === 1 ? 'it is' : 'they are') + ', or check each room first.', 'Confirm them', function(){ rooms.forEach(function(r){ confirmRoom(r[0]); }); saved(h); all(); rooms.forEach(function(r){ maybeMeasure(r[0]); }); trayThenSubmit(); }); return false; }
      trayThenSubmit(); return false;
    };
  }

  /* ---------- Submit checks: a verified email (SECURITY 5). No free-estimate limit and no invite credits:
     the business model v1.0 has neither (user, Nov 27 2026) ---------- */
  /* A house in a region that is not live yet stays a draft; it is never priced with another region's rates */
  A.regionBlocked = function(h){
    var st = RI.stateOfHouse(h), g = RI.regionOf(st); if(!g || g.live) return false;
    A.dialog('We do not price the ' + g.name + ' yet', '<div class="mark bronze">' + RI.icon('pin') + '</div><p>Your house in ' + RI.esc(RI.STATES[st] || st) + ' is saved as a draft. We price houses with the rates of their region, and the ' + RI.esc(g.name) + ' is not open yet. We will let you know when it is.</p>' +
      '<div class="cta-row" style="justify-content:flex-end"><button type="button" class="btn btn-primary" data-dlg-close>Keep my draft</button></div>');
    return true;
  };
  function canSubmit(h, again){
    if(A.regionBlocked(h)) return false;
    var s = A.me();
    if(!s.demo){
      var u = RI.users.get(s.email) || {};
      if(!u.verified){
        A.dialog('Confirm your email to submit', '<p>We need a confirmed email before we read your photos. Your draft is saved.</p><div class="cta-row" style="justify-content:flex-end"><a class="btn btn-primary" href="' + RI.url('verify-email/?email=' + encodeURIComponent(s.email)) + '">Confirm my email</a></div>');
        return false;
      }
    }
    return true;
  }

  A.route('/houses/:id/intake/:step', function(view, p){
    var h = A.get(p.id); if(!h){ view.innerHTML = A.notFound(); return; }
    if(OLD[p.step]){ A.go('#/houses/' + h.id + '/intake/' + OLD[p.step]); return; }
    if(OLD[h.step]){ h.step = OLD[h.step]; A.put(h); }
    var at = STEPS.findIndex(function(s){ return s[0] === p.step; }); if(at < 0){ A.go('#/houses/' + h.id + '/intake/house'); return; }
    if(h.status === 'draft' && STEPS.findIndex(function(s){ return s[0] === h.step; }) < at) { h.step = p.step; A.put(h); }
    h.facts = h.facts || {}; h.addr = h.addr || {}; h.sizes = h.sizes || {};
    var main = layout(view, h, p.step);
    var nextBtn = view.querySelector('#next');
    function submit(){
        var again = !!h.run; if(!canSubmit(h, again)) return;
        var b = nextBtn; RI.form.busy(b, true, 'Submitting');
        A.later(function(){
          if(again && A.keepVersion) A.keepVersion(h); /* the version being replaced moves to Versions */
          h.status = 'submitted'; h.step = 'rooms'; h.run = {start:Date.now()}; h.version = (h.version || 1) + (again ? 1 : 0); h.submittedAt = Date.now();
          A.put(h); RI.track('intake_submitted', {again:again}); RI.toast(again ? 'Submitted again. A new version of your estimate is on its way.' : 'Submitted. Your house is in line.', 'check');
          A.go('#/houses/' + h.id);
        }, 700);
    }
    var done = [stepHouse, stepRooms][at](main, h, submit);
    var sd = view.querySelector('#save-draft'); if(sd) sd.addEventListener('click', function(){ A.put(h); RI.toast('Draft saved. Pick up where you left off.'); });
    nextBtn.addEventListener('click', function(){
      var r = done(); if(!r) return;
      A.go('#/houses/' + h.id + '/intake/' + STEPS[at + 1][0]);
    });
  }, {focus:true});
})();
