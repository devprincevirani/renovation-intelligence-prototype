/* Sample presentation (/sample, APP_FLOW 4.3: "show exactly what the paid presentation looks like"; "it adds no new
   screen"). The page runs the app's own presentation (app/presentation.js) on the sample house, so it looks and works
   like the paid screen and cannot drift from it (user, Dec 2, 2026: "our presentation does not look like this").
   Only what a visitor cannot do changes: no feedback, no "Add the photo" into an intake, Share explains itself, and the
   numbers are never counted as a real presentation. The visitor's goal and switches stay in this browser. */
(function(){
  var RI = window.RI, A = RI.App, doc = document, view = doc.getElementById('view');
  if(!A || !view) return;
  var S = RI.SAMPLE, F = {}; (S.facts || []).forEach(function(f){ F[f[0]] = f[1]; });

  /* The sample house: the same lines as the app's demo house (exact: the sample itself). Each room's first photo is the
     before photo of its before and after pair when there is one (RI.AFTER_PHOTOS), so the slider works; the other photos
     of the room follow it (user, Dec 3: the sample shows every photo of a room, like the paid presentation). */
  var photos = {};
  Object.keys(RI.AFTER_PHOTOS || {}).forEach(function(k){ var m = /([a-z]+)-before\.jpg$/.exec(k); if(m) photos[m[1]] = k; });
  var H = {id:'sample', exact:true, sample:true, status:'submitted', paid:true, version:1,
    title:S.title, type:'brick-ranch', cover:'brick-ranch.jpg',
    addr:{street:S.street, city:'Clinton Township', state:'MI', zip:'48038'}, facts:{year:1986, sqft:1686, beds:3, baths:1, halfBaths:1, stories:1, basement:'finished', basementSqft:300},
    photos:{}, sizes:{}, shares:[], client:'Sample house', run:{start:Date.now() - 6 * 86400000},
    pk:RI.store.get('sample.pk', 'S'), off:RI.store.get('sample.off', {}), end:RI.store.get('sample.end', 'lo')};
  var MORE = {kitchen:['rooms/kitchen-oak-corner.jpg'], living:['rooms/living-arches.jpg'], hallway:['rooms/living-stair-wall.jpg', 'rooms/stairs.jpg'],
    bedrooms:['rooms/bedroom-front.jpg', 'rooms/bedroom-closet.jpg', 'rooms/bedroom-back.jpg'], hallbath:['rooms/bath-tub.jpg', 'rooms/bath-pedestal.jpg'],
    basement:['rooms/basement-finished.jpg', 'rooms/basement-utility.jpg'], exterior:['brick-ranch.jpg']};
  S.rooms.forEach(function(r){
    var src = photos[r.key] ? RI.img(photos[r.key]) : RI.RoomCard.photoFor(r.key);
    if(!src) return;
    H.photos[r.key] = [{id:'sp-' + r.key, name:r.key + '.jpg', src:src, state:'done'}].concat((MORE[r.key] || []).map(function(m, i){
      return {id:'sp-' + r.key + '-' + (i + 2), name:r.key + '-' + (i + 2) + '.jpg', src:RI.img(m), state:'done'};
    }));
  });

  /* The app reads and saves houses through A.get and A.put: here the sample house, kept in this browser only */
  var get = A.get, put = A.put;
  A.get = function(id){ return id === H.id ? H : get(id); };
  A.put = function(h){ if(h !== H) return put(h); RI.store.set('sample.pk', h.pk); RI.store.set('sample.off', h.off || {}); RI.store.set('sample.end', h.end || 'lo'); return true; };
  if(!A.proOn) A.proOn = function(){ return false; };   /* Pro (task lists) is not part of the sample */
  /* A visitor looking at the sample is not a paid presentation opened, a PDF or a share (funnel events) */
  var track = RI.track;
  RI.track = function(name){ if(/^(presentation_opened|pdf_downloaded|share_created|feedback_sent)$/.test(name)) return; return track.apply(RI, arguments); };

  var route = A.routes.filter(function(r){ return r.re.test('/houses/' + H.id + '/presentation'); })[0];
  try { route.fn(view, {id:H.id}); }
  catch(err){ if(window.console) console.error(err); view.innerHTML = A.errorBox(); RI.fillIcons(view); return; }

  /* The header: where the app has "Price by package" and the owner's address, the sample says what it is */
  var back = view.querySelector('.pres > .back');
  if(back) back.outerHTML = '<nav class="crumbs" aria-label="Breadcrumb" style="margin-bottom:18px"><a href="' + RI.url('') + '">Home</a><span aria-hidden="true">/</span><span>Sample presentation</span></nav>';
  var ht = view.querySelector('.pr-ht');
  if(ht){
    var lbl = ht.querySelector('.label'); if(lbl) lbl.textContent = 'Sample presentation';
    var ps = ht.querySelectorAll('p.muted');
    if(ps[0]) ps[0].textContent = A.place(H) + ' · ' + S.title + ' · ' + A.factsLine(H).replace(/^Built \d+ · /, '');
    if(ps[1]) ps[1].textContent = 'Based on: ' + (F.Photos ? F.Photos.replace(/^(\d+),/, '$1 photos,') : A.photoCount(H) + ' photos') + '. The address and every figure are sample data.';
  }
  /* Feedback is for the owner of a presentation; in its place, the way to get one for your own house */
  var fb = view.querySelector('#fb'); if(fb) fb.remove();
  var fbi = view.querySelector('#fb-inline');
  if(fbi){ fbi.className = 'sv-cta'; fbi.innerHTML = '<div><h2>Get this for your own house</h2><p class="muted">The price by package is free. The full presentation is one payment per house.</p></div><a class="btn btn-primary" data-cta data-arrow href="' + RI.url('waitlist/') + '"></a>'; }

  /* What only an owner can do, explained instead of done. Caught before the presentation's own handlers. */
  view.addEventListener('click', function(e){
    var share = e.target.closest('#share'), add = e.target.closest('a[href^="#/"]');
    if(!share && !add) return;
    e.preventDefault(); e.stopPropagation();
    if(share) RI.toast('In your own presentation, Share makes a private read-only link for a partner, an agent or a lender.', 'share');
    else RI.toast('In your own presentation, this opens the room, so you can add it. The house then runs again as a new version.', 'camera');
  }, true);

  RI.fillIcons(view); RI.applyCtas();
})();
