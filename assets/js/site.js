/* Renovation Intelligence prototype: shared behavior for every public page.
   Plain JavaScript, no build step. Data lives in localStorage only (no backend). */
(function(){
  var RI = window.RI = window.RI || {};
  var doc = document, html = doc.documentElement;
  var ROOT = html.getAttribute('data-root') || '';
  var PAGE = html.getAttribute('data-page') || '';
  RI.ROOT = ROOT;
  /* ---------- Versions (user, Dec 8): main is the prototype with every approved change and loads with no v= in the
     address. ?v=2 adds the v2 proposals for Sam; ?v=3 adds the v3 proposals on top of v2. The version lives in the
     address only, never in the browser ("Always main"): a bookmark, a new tab or a pasted link without v= is main.
     The old ?v2=1 link counts as ?v=2. Links and redirects inside the prototype carry the version (RI.keepV) ---------- */
  RI.ver = (function(){
    /* A link with a second ? (user, Dec 12: /?dev=1/?v=3) reads as /?dev=1&v=3: tidied before anything reads it */
    var raw = location.search.slice(1);
    if(/\/?\?/.test(raw) && history.replaceState) history.replaceState(history.state, '', location.pathname + '?' + raw.split(/\/?\?|&/).filter(Boolean).join('&') + location.hash);
    var s = location.search, m = /[?&]v=([23])(?=&|$)/.exec(s);
    return m ? +m[1] : /[?&]v2=1(?=&|$)/.test(s) ? 2 : 1;
  })();
  /* Adds v=N to an address on this site, before any #. Leaves alone: main, addresses that already say v=, hash-only
     links, files (images, styles, scripts, documents), mailto:, tel: and other sites */
  RI.keepV = function(u){
    if(RI.ver < 2 || u == null) return u;
    u = String(u);
    if(!u || u.charAt(0) === '#' || /^(mailto|tel|javascript|data|blob):/i.test(u)) return u || '?v=' + RI.ver;
    if(/^([a-z][a-z0-9+.-]*:)?\/\//i.test(u)){ try { if(new URL(u, location.href).origin !== location.origin) return u; } catch(err){ return u; } }
    var h = u.indexOf('#'), hash = h > -1 ? u.slice(h) : '', base = h > -1 ? u.slice(0, h) : u, q = base.indexOf('?');
    var path = q > -1 ? base.slice(0, q) : base, query = q > -1 ? base.slice(q + 1) : '';
    if(/\.(?!html?$)[a-z0-9]{2,5}$/i.test(path) || /(^|&)v=\d/.test(query)) return u;
    query = query.split('&').filter(function(x){ return x && !/^v2=/.test(x); }).concat('v=' + RI.ver).join('&');
    return path + '?' + query + hash;
  };
  /* "Illustration" notices show on the public pages only, the sample report too, never in the signed-in app (user, Dec 16) */
  RI.illusNotes = PAGE !== 'app';
  RI.url = function(p){ return RI.keepV(ROOT + p); };
  RI.img = function(f){ return /^(https?:|data:)/.test(f || '') ? f : ROOT + 'assets/img/' + f; };   /* a full link or an uploaded picture is used as it is (product Photo URL, Dec 11) */

  /* ---------- Storage (wrapped: private windows can throw) ---------- */
  RI.store = {
    get:function(k, d){ try{ var v = localStorage.getItem('ri.' + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
    set:function(k, v){ try{ localStorage.setItem('ri.' + k, JSON.stringify(v)); }catch(e){} },
    del:function(k){ try{ localStorage.removeItem('ri.' + k); }catch(e){} },
    clearAll:function(){ try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf('ri.') === 0) localStorage.removeItem(k); }); }catch(e){} }
  };
  RI.mode = function(){ return RI.store.get('mode', 'prelaunch'); };
  /* Area pages: the first sentence of the opening, for the lists (hub, home, map) */
  RI.areaBlurb = function(intro){ var t = ((intro || [])[0] || '').trim(), m = t.match(/^.{20,140}?[.!?](\s|$)/); return m ? m[0].trim() : t.slice(0, 120); };
  /* An area's address: its own folder for the five first areas, the shared page for the rest; extra = a query, e.g. "type=colonial" */
  RI.areaUrl = function(k, extra){ var own = (RI.AREA_FOLDERS || []).indexOf(k) > -1, p = own ? 'areas/' + k + '/' + (extra ? '?' + extra : '') : 'areas/?a=' + encodeURIComponent(k) + (extra ? '&' + extra : ''); return RI.url(p); };
  /* The questions an area page starts with, when staff wrote none (Dec 15: about coverage, not cost) */
  RI.areaFaqDefault = function(name){ return [
    ['Do you cover my home in ' + name + '?', 'Yes. If your home is in another town, type your ZIP code at the top of this page, and we will tell you right away.'],
    ['What do I need to start?', 'Your address, a few facts about your home, and photos of the rooms. A phone camera is fine.'],
    ['What if a photo does not show everything?', 'We tell you what is missing and what would help, such as one more photo or the size of a room.'],
    ['Does it cost anything?', 'It is free to start. You pay only if you want the full report.'],
    ['Will you do the work?', 'No. We help you plan. A contractor still needs to see your home and give you their own price.']]; };
  /* What search shows for a town page when nobody wrote its own */
  RI.areaSeoAuto = function(a){ var where = a.name + (a.st ? ', ' + a.st : ''); return {title:'Renovating a home in ' + where + ' | Renovation Intelligence',
    desc:'Yes, we cover ' + a.name + '. See what we look at in your home, who we help and how it works.'}; };
  /* Admin > Plans and offers (console, Dec 9): the plan values Sam saves (con.offers, only those that differ from
     data.js) replace RI.OFFERS before anything reads it, so the website, the app and the console all show them.
     RI.OFFERS_DEFAULT keeps data.js's values for the console to compare */
  (function(){
    var O = RI.OFFERS; if(!O) return;
    var P = O.pro || {};
    RI.OFFERS_DEFAULT = {price:O.price, corrections:O.corrections, pro:{price:P.price, credits:P.credits, extra:P.extra}};
    var s = RI.store.get('con.offers', null); if(!s) return;
    ['price', 'corrections'].forEach(function(k){ if(typeof s[k] === 'number') O[k] = s[k]; });
    if(s.pro && O.pro) ['price', 'credits', 'extra'].forEach(function(k){ if(typeof s.pro[k] === 'number') O.pro[k] = s.pro[k]; });
  })();
  /* Admin > Plans and offers, the pricing page text (user, Dec 12): who each plan is for, its name, what is included and
     Pro's extra line. The defaults are here; Sam's saved copy (con.plantext, each plan whole) replaces them, so the
     pricing page and the console preview show the same words. Prices stay in RI.OFFERS. Pro's first line ("10 property
     analyses a month") is not text: it follows the houses included */
  RI.PLAN_TEXT_DEFAULT = {
    free:{who:'Homebuyers and homeowners', name:'Free', items:['Enter your property and upload photos', 'Preliminary renovation cost ranges', 'Compare Essential, Standard and Premium', 'Assumptions, exclusions and what needs checking']},
    report:{who:'Homebuyers and homeowners', name:'Detailed renovation report', items:['A room-by-room renovation plan', 'Detailed cost breakdowns and ranges', 'Essential, Standard and Premium compared', 'Recommended materials and products', 'Estimated labor and material costs', 'Quantities and project scope', 'Priorities and improvement recommendations', 'A report to download and share', 'Before and after pictures, where supported']},
    pro:{who:'Agents, builders, investors and other professionals', name:'Pro', items:['A full detailed report for each property', 'All three packages', 'Product and material recommendations', 'Client reports to download and share', 'Saved properties and history', 'Task lists and scope documents'], extra:'Extra properties'}
  };
  RI.planText = function(){ var d = JSON.parse(JSON.stringify(RI.PLAN_TEXT_DEFAULT)), s = RI.store.get('con.plantext', null) || {};
    Object.keys(d).forEach(function(k){ if(s[k]) Object.keys(d[k]).forEach(function(f){ if(s[k][f] != null) d[k][f] = s[k][f]; }); }); return d; };
  /* Admin > Emails (console, Dec 9): Price ready on or off, and the reminder on or off and after how many days
     (con.emails, only what differs from data.js). RI.EMAILS_DEFAULT keeps data.js's values for the console */
  (function(){
    var O = RI.OFFERS; if(!O) return;
    var r = O.reminderEmail || {};
    RI.EMAILS_DEFAULT = {priceReady:O.priceReadyEmail !== false, reminder:{on:r.on !== false, days:r.days || 3}};
    var e = RI.store.get('con.emails', null); if(!e) return;
    if(typeof e.priceReady === 'boolean') O.priceReadyEmail = e.priceReady;
    if(e.reminder){ O.reminderEmail = {on:e.reminder.on !== false, days:typeof e.reminder.days === 'number' ? e.reminder.days : r.days || 3}; }
  })();
  /* Website > Area pages (console, Dec 9): the areas staff add or edit (con.areas) over the five in data.js. Hidden areas
     stay reachable at their address but leave every list and link: RI.AREAS holds the areas on the website, RI.AREAS_ALL
     every one. The five first areas have their own folders; a new one opens the shared page areas/?a=key */
  RI.AREAS_SEED = RI.AREAS;
  RI.areasMerge = function(){   /* run again by the console after a save */
    var seeds = RI.AREAS_SEED; if(!seeds) return;
    var saved = RI.store.get('con.areas', null) || {}, all = {};
    RI.AREA_FOLDERS = Object.keys(seeds);
    Object.keys(seeds).forEach(function(k){ all[k] = Object.assign({key:k, st:'MI', region:seeds[k].county + ', Michigan', live:true}, seeds[k]); });
    Object.keys(saved).forEach(function(k){ var s = saved[k]; if(!s || s.removed) return; all[k] = Object.assign({key:k, live:true}, all[k] || {}, s); });
    Object.keys(all).forEach(function(k){ var a = all[k]; if(!a.county) a.county = a.region || ''; if(!a.blurb) a.blurb = RI.areaBlurb(a.intro); });
    RI.AREAS_ALL = all;
    RI.AREAS = {}; Object.keys(all).forEach(function(k){ if(all[k].live !== false) RI.AREAS[k] = all[k]; });
    return all;
  };
  RI.areasMerge();
  /* Free corrections per house (RI.OFFERS.corrections; Sam, Nov 30: one) */
  RI.freeCorrections = function(){ var c = (RI.OFFERS || {}).corrections; return typeof c === 'number' ? c : 1; };
  /* Website > Pages (console, Dec 9): a public page's search and sharing values, set by staff (con.pageSeo, keyed by the
     page's path such as "pricing/"), replace its own title, description and share image. The web address is kept for
     the real build, where it moves the page; the prototype keeps its files where they are. Applied again on load, in
     case a page script sets its own title */
  (function(){
    try {
      var map = RI.store.get('con.pageSeo', null); if(!map) return;
      var base = new URL(ROOT || './', location.href).pathname, p = location.pathname;
      var key = (p.indexOf(base) === 0 ? p.slice(base.length) : '').replace(/index\.html$/, ''), o = map[key];
      if(!o || /^(admin|app)\//.test(key)) return;
      var meta = function(attr, name, val){ var m = doc.head.querySelector('meta[' + attr + '="' + name + '"]'); if(!val){ if(m && attr === 'property') m.remove(); return; } if(!m){ m = doc.createElement('meta'); m.setAttribute(attr, name); doc.head.appendChild(m); } m.setAttribute('content', val); };
      var apply = function(){
        if(o.title){ doc.title = o.title; meta('property', 'og:title', o.title); }
        if(o.desc){ meta('name', 'description', o.desc); meta('property', 'og:description', o.desc); }
        var img = o.img && !/^data:/.test(o.img) ? new URL(ROOT + 'assets/img/' + o.img, location.href).href : '';
        if(img){ meta('property', 'og:image', img); meta('name', 'twitter:card', 'summary_large_image'); }
      };
      apply(); window.addEventListener('load', apply);
    } catch(err){}
  })();
  /* ---------- Website > Brand and theme (console, Dec 9) ----------
     Sam's five colours, the two fonts and the tag colours (con.theme, only what differs from these defaults). Applied on
     the public site, in the homeowner app and in the console (user, Dec 9: "apply on admin page also"); the contrast
     checks keep every page readable. A colour left as it is keeps its hand-set shades; a changed one brings the shades that follow from it
     (hover, pressed, soft surfaces, small highlight text darkened until it reads at 4.5:1). DESIGN.md: one accent,
     no gradients, contrast 4.5:1, avoid Inter, Geist and Space Grotesk */
  RI.THEME_DEFAULT = {colors:{forest:'#203B38', bronze:'#A17D58', ivory:'#F5F2EC', charcoal:'#303332', stone:'#D8C9B5'}, fonts:{display:'Jost', body:'Hanken Grotesk'},
    tags:{ok:['#31693F', '#E6F2E7'], info:['#33607E', '#E5EFF5'], warn:['#7F5314', '#F8EEDC'], bad:['#9D3629', '#FBE9E5'], state:['#5A544D', '#9C9286']}};
  RI.THEME_SET = {muted:'#655F58', hlText:'#815E3A'};   /* the hand-set shades the checks compare when nothing changed */
  RI.FONTS = {display:[['Jost', 'sans'], ['Outfit', 'sans'], ['Manrope', 'sans'], ['Sora', 'sans'], ['Libre Franklin', 'sans'], ['Fraunces', 'serif'], ['Lora', 'serif']],
    body:[['Hanken Grotesk', 'sans'], ['Source Sans 3', 'sans'], ['Work Sans', 'sans'], ['IBM Plex Sans', 'sans'], ['Nunito Sans', 'sans'], ['Figtree', 'sans'], ['Libre Franklin', 'sans']]};
  RI.color = (function(){
    function rgb(h){ h = String(h || '').replace('#', ''); if(h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    function hex(c){ return '#' + c.map(function(v){ return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join('').toUpperCase(); }
    function mix(a, b, t){ var x = rgb(a), y = rgb(b); return hex(x.map(function(v, i){ return v + (y[i] - v) * t; })); }
    function lum(h){ return rgb(h).map(function(v){ v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function(s, v, i){ return s + v * [.2126, .7152, .0722][i]; }, 0); }
    function contrast(a, b){ var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
    function ok(h){ return /^#[0-9a-f]{6}$/i.test(String(h || '')); }
    /* Moves a colour towards "to" until it reads at the ratio on the ground */
    function readable(fg, ground, to, ratio){ var c = fg; for(var i = 0; i < 24 && contrast(c, ground) < ratio; i++) c = mix(c, to, .1); return c; }
    return {rgb:rgb, hex:hex, mix:mix, lum:lum, contrast:contrast, ok:ok, readable:readable};
  })();
  RI.themeMerge = function(t){ var D = RI.THEME_DEFAULT, o = {colors:{}, fonts:{}, tags:{}}; t = t || {}; ['colors', 'fonts', 'tags'].forEach(function(g){ Object.keys(D[g]).forEach(function(k){ o[g][k] = (t[g] && t[g][k]) || D[g][k]; }); }); return o; };
  RI.themeDark = function(m){ return RI.color.lum(RI.themeMerge(m).colors.ivory) < .2; };
  RI.fontStack = function(name){ var all = RI.FONTS.display.concat(RI.FONTS.body), f = all.filter(function(x){ return x[0] === name; })[0]; return '"' + name + '",' + (f && f[1] === 'serif' ? 'Georgia,"Times New Roman",serif' : '"Helvetica Neue",Arial,system-ui,sans-serif'); };
  /* The CSS variables a theme sets. The tokens that point at a brand colour (accent, page, text...) are set too, so the
     theme also works when applied on one element (the console's preview) and not only on <html> */
  RI.themeVars = function(t){
    var D = RI.THEME_DEFAULT, m = RI.themeMerge(t), c = m.colors, X = RI.color, v = {};
    var ch = function(g, k){ return JSON.stringify(m[g][k]) !== JSON.stringify(D[g][k]); };
    if(ch('colors', 'forest')){ v['--deep-forest'] = v['--accent'] = v['--inverse'] = c.forest; v['--accent-hover'] = X.mix(c.forest, '#FFFFFF', .1); v['--accent-pressed'] = X.mix(c.forest, '#000000', .35); v['--inverse-raised'] = X.mix(c.forest, '#FFFFFF', .06); v['--inverse-line'] = X.mix(c.forest, '#FFFFFF', .16); }
    if(ch('colors', 'bronze') || ch('colors', 'ivory')){ v['--bronze'] = v['--hl'] = c.bronze; v['--hl-text'] = X.readable(c.bronze, c.ivory, '#000000', 4.6); v['--hl-on-dark'] = X.mix(c.bronze, '#FFFFFF', .3); }
    if(ch('colors', 'ivory')){ v['--soft-ivory'] = v['--page'] = v['--on-inverse'] = c.ivory; }
    if(ch('colors', 'ivory') || ch('colors', 'stone')){ v['--sunken'] = X.mix(c.ivory, c.stone, .18); v['--border-soft'] = X.mix(c.ivory, c.stone, .42); }
    if(ch('colors', 'stone')){ v['--warm-stone'] = v['--border'] = c.stone; }
    if(ch('colors', 'stone') || ch('colors', 'charcoal')) v['--border-strong'] = X.mix(c.stone, c.charcoal, .48);
    if(ch('colors', 'charcoal') || ch('colors', 'ivory')){ v['--charcoal'] = v['--text'] = c.charcoal; v['--muted'] = X.readable(X.mix(c.charcoal, c.ivory, .28), c.ivory, c.charcoal, 4.6); }
    if(ch('colors', 'forest') || ch('colors', 'ivory')) v['--on-inverse-muted'] = X.mix(c.ivory, c.forest, .22);
    ['ok', 'info', 'warn', 'bad'].forEach(function(k){ if(ch('tags', k)){ v['--' + k] = m.tags[k][0]; v['--' + k + '-bg'] = m.tags[k][1]; } });
    if(ch('tags', 'state')){ v['--state-ink'] = m.tags.state[0]; v['--state-line'] = m.tags.state[1]; }
    /* Button text: white, or near black when white would not read on the main colour (a light main colour) */
    if(ch('colors', 'forest')) v['--on-accent'] = X.contrast('#FFFFFF', c.forest) >= 4.5 ? '#FFFFFF' : '#111414';
    if(ch('colors', 'forest') || ch('colors', 'ivory')) v['--on-accent-soft'] = (v['--on-accent'] || '#FFFFFF') !== '#FFFFFF' ? v['--on-accent'] : c.ivory;   /* light text on the main colour (chips, tips) */
    /* A dark theme (user, Dec 10: "Night"): a dark page background. Cards and raised parts are the page lifted a little,
       sunken parts are darker, bands and the menu are a raised dark surface (not the main colour, which is light here),
       and the highlight text is lightened until it reads */
    if(RI.themeDark(m)){
      v['--raised'] = v['--dk-surface'] = X.mix(c.ivory, '#FFFFFF', .06);   /* --dk-surface: the fixed near-white surfaces in the CSS (var(--dk-surface,#FBFAF7)) */ v['--sunken'] = X.mix(c.ivory, '#000000', .32); v['--border-soft'] = X.mix(c.ivory, c.stone, .6);
      v['--inverse'] = X.mix(c.ivory, '#FFFFFF', .1); v['--inverse-raised'] = X.mix(c.ivory, '#FFFFFF', .15); v['--inverse-line'] = X.mix(c.ivory, '#FFFFFF', .22);
      v['--on-inverse'] = c.charcoal; v['--on-inverse-muted'] = X.readable(X.mix(c.charcoal, c.ivory, .3), v['--inverse'], c.charcoal, 4.6);
      v['--hl-text'] = X.readable(c.bronze, c.ivory, '#FFFFFF', 4.6); v['--hl-on-dark'] = X.readable(c.bronze, v['--inverse'], '#FFFFFF', 4.6);
      v['--accent-hover'] = X.mix(c.forest, '#FFFFFF', .14); v['--accent-pressed'] = X.mix(c.forest, '#000000', .2);
      v['--shadow-float'] = '0 18px 40px -18px rgba(0,0,0,.7),0 2px 6px rgba(0,0,0,.35)';
    }
    if(ch('fonts', 'display')) v['--display'] = RI.fontStack(m.fonts.display);
    if(ch('fonts', 'body')) v['--body'] = RI.fontStack(m.fonts.body);
    return v;
  };
  /* Every theme variable, the defaults included: the console's preview sets them all on itself, so it shows the form's
     theme even while the console wears the saved one */
  RI.THEME_BASE = {'--deep-forest':'#203B38', '--warm-stone':'#D8C9B5', '--soft-ivory':'#F5F2EC', '--bronze':'#A17D58', '--charcoal':'#303332',
    '--page':'#F5F2EC', '--sunken':'#F2EAE0', '--inverse':'#203B38', '--text':'#303332', '--muted':'#655F58', '--hl':'#A17D58', '--hl-text':'#815E3A', '--hl-on-dark':'#C9A57F',
    '--on-inverse':'#F5F2EC', '--on-inverse-muted':'#CFC3B2', '--inverse-line':'#3F5956', '--inverse-raised':'#2A4744', '--border':'#D8C9B5', '--border-soft':'#EAE1D5', '--border-strong':'#887F72',
    '--accent':'#203B38', '--accent-hover':'#2E4B48', '--accent-pressed':'#122C29', '--on-accent':'#FFFFFF', '--on-accent-soft':'#F5F2EC', '--raised':'#FFFFFF', '--dk-surface':'initial',
    '--shadow-float':'0 18px 40px -18px rgba(32,59,56,.35),0 2px 6px rgba(32,59,56,.06)',
    '--ok':'#31693F', '--ok-bg':'#E6F2E7', '--warn':'#7F5314', '--warn-bg':'#F8EEDC', '--bad':'#9D3629', '--bad-bg':'#FBE9E5', '--info':'#33607E', '--info-bg':'#E5EFF5', '--state-ink':'#5A544D', '--state-line':'#9C9286',
    '--display':'"Jost","Century Gothic","Avenir Next",system-ui,sans-serif', '--body':'"Hanken Grotesk","Helvetica Neue",Arial,system-ui,sans-serif'};
  RI.themeVarsAll = function(t){ return Object.assign({}, RI.THEME_BASE, RI.themeVars(t)); };
  RI.fontHref = function(names){ return 'https://fonts.googleapis.com/css2?' + names.filter(function(x, i, a){ return a.indexOf(x) === i; }).map(function(n){ return 'family=' + n.replace(/ /g, '+') + ':wght@400;500;600'; }).join('&') + '&display=swap'; };
  /* Puts a theme on the page: its variables on <html> (the ones from the last theme are cleared first, so a theme saved in
     the console shows at once without a reload) */
  RI.applyTheme = function(t){
    var de = doc.documentElement, v = RI.themeVars(t);
    Object.keys(RI.THEME_BASE).concat(['--on-accent-soft', '--hl-on-dark', '--on-inverse-muted']).forEach(function(k){ if(!(k in v)) de.style.removeProperty(k); });
    Object.keys(v).forEach(function(k){ de.style.setProperty(k, v[k]); });
    de.style.colorScheme = RI.themeDark(t) ? 'dark' : '';   /* form controls and scrollbars follow a dark theme */
  };
  (function(){
    var t = RI.store.get('con.theme', null); if(!t) return;
    var base = new URL(ROOT || './', location.href).pathname, p = location.pathname, key = p.indexOf(base) === 0 ? p.slice(base.length) : '';
    RI.applyTheme(t);
    var m = RI.themeMerge(t), D = RI.THEME_DEFAULT;
    if(m.fonts.display !== D.fonts.display || m.fonts.body !== D.fonts.body){
      var l = doc.querySelector('link[href*="fonts.googleapis.com/css2"]'), href = RI.fontHref([m.fonts.display, m.fonts.body]);
      if(l) l.href = href; else { l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = href; doc.head.appendChild(l); }
    }
    var tc = doc.querySelector('meta[name="theme-color"]'); if(tc) tc.setAttribute('content', m.colors.forest);
  })();
  /* Funnel events (APP_FLOW 3, guide p76). Counted in this browser for the demo; the product counts them on the server */
  RI.track = function(name, props){
    var ev = RI.store.get('events', []); ev.push({e:name, at:Date.now(), page:location.pathname.replace(/.*prototype/, ''), p:props || null});
    if(ev.length > 500) ev = ev.slice(-500); RI.store.set('events', ev);
  };
  RI.FUNNEL = [['page_view','Page views'],['waitlist_joined','Waitlist joined'],['signup_completed','Sign ups'],['intake_started','Intakes started'],['intake_submitted','Intakes submitted'],['price_viewed','Prices viewed'],['sample_opened_from_price','Sample opened from price'],['locked_room_tapped','Locked rooms tapped'],['checkout_started','Checkouts started'],['payment_completed','Payments'],['presentation_opened','Presentations opened'],['share_created','Share links made'],['share_viewed','Share links viewed'],['pdf_downloaded','PDFs downloaded'],['feedback_sent','Feedback sent']];
  RI.session = function(){ return RI.store.get('session', null); };

  /* ---------- Formatting ---------- */
  RI.money = function(n){ return '$' + Math.round(n).toLocaleString('en-US'); };
  RI.moneyRate = function(n){ return n >= 100 ? RI.money(n) : '$' + n.toFixed(2); };
  RI.range = function(lo, hi, f){ f = f || RI.money; return f(lo) + '<span class="to">to</span>' + f(hi); };
  RI.esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  RI.ev = function(key){
    var e = RI.EVIDENCE && RI.EVIDENCE[key]; if(!e) return '';
    var b = ''; for(var i = 0; i < 4; i++) b += '<b' + (i < e.fill ? ' class="f"' : '') + '></b>';
    return '<span class="ev" title="' + RI.esc(e.meaning) + '"><i aria-hidden="true">' + b + '</i>' + e.label + '</span>';
  };

  /* House systems guidance card (guide p49): what to look for, the typical lifespan and the inspect note. Never a
     price (user, Nov 2026, from the client documents: the roof, heating, water heater and panel are advice only) */
  RI.mechCard = function(m){
    return '<div class="mech-card"><h4>' + m.name + '<span class="state state-guidance">Guidance</span></h4><span class="src">' + m.src + '</span><p>' + m.text + '</p>' +
      '<dl class="mech-kv">' + (m.life ? '<div><dt>Typical lifespan</dt><dd>' + m.life + '</dd></div>' : '') + '</dl>' +
      '<span class="src">Guidance only, not priced. Have it inspected by a professional.</span></div>';
  };

  /* ---------- Icons: one small hand-drawn set, regular weight ---------- */
  var ICONS = {
    /* More (⋯): the menu on a theme of your own (Brand and theme, Dec 10) */
    /* Brand and theme tabs (Dec 10): a paint palette (Colours) and a type mark (Fonts) */
    palette:'<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.9-.9 1.4-1.9-.6-1.3.2-2.6 1.6-2.6H17a3.5 3.5 0 0 0 3.5-3.5c0-5-3.8-9-8.5-9Z"/><circle cx="7.6" cy="11" r="1.1" fill="currentColor"/><circle cx="10.2" cy="7.4" r="1.1" fill="currentColor"/><circle cx="14.6" cy="7.6" r="1.1" fill="currentColor"/>',
    type:'<path d="M5 7.5V5h14v2.5"/><path d="M12 5v14"/><path d="M9 19h6"/>',
    dots:'<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
    /* Account types (console trial invite, Dec 10): a house in the lens (buyer), a for-sale sign (seller),
       a handshake (agent), a hard hat (builder). Homeowner keeps "house", investor keeps "trend" */
    'house-search':'<circle cx="10.5" cy="10.5" r="7"/><path d="M15.6 15.6L21 21"/><path d="M7.2 11.2l3.3-2.9 3.3 2.9"/><path d="M8.3 10.3v3.6h4.4v-3.6"/>',
    'sale-sign':'<path d="M5.5 21V3.5"/><path d="M3.5 21h5"/><path d="M5.5 5.5h13.5"/><path d="M9.5 5.5v2.5M16 5.5v2.5"/><rect x="7.5" y="8" width="11" height="7" rx="1"/>',
    handshake:'<path d="M11 17l2 2a1 1 0 103-3"/><path d="M14 14l2.5 2.5a1 1 0 103-3l-3.88-3.88a3 3 0 00-4.24 0l-.88.88a1 1 0 11-3-3l2.81-2.81a5.79 5.79 0 017.06-.87l.47.28a2 2 0 001.42.25L21 4"/><path d="M21 3l1 11h-2"/><path d="M3 3L2 14l6.5 6.5a1 1 0 103-3"/><path d="M3 4h8"/>',
    hardhat:'<path d="M10 10V5a1 1 0 011-1h2a1 1 0 011 1v5"/><path d="M14 6a6 6 0 016 6v3"/><path d="M4 15v-3a6 6 0 016-6"/><rect x="2" y="15" width="20" height="4" rx="1"/>',
    arrow:'<path d="M4 12h15M13 6l6 6-6 6"/>',
    check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x:'<path d="M6 6l12 12M18 6L6 18"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    chat:'<path d="M4.5 5.5h15v10h-9l-4.5 3.5v-3.5h-1.5z"/>',
    download:'<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>',
    menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    warn:'<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5v.5"/>',
    lock:'<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
    camera:'<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    play:'<path class="i-fill" d="M7.5 6.3v11.4a.8.8 0 0 0 1.2.69l9.4-5.7a.8.8 0 0 0 0-1.38l-9.4-5.7A.8.8 0 0 0 7.5 6.3z"/>', /* optically centred: the box sits 1 unit right of centre */
    house:'<path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    ruler:'<path d="M3 15.5L15.5 3 21 8.5 8.5 21z"/><path d="M7 11.5l2 2M10 8.5l2 2M13 5.5l2 2"/>',
    list:'<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.5 6.5h.5M4.5 12h.5M4.5 17.5h.5"/>',
    mail:'<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M4 7l8 6 8-6"/>',
    user:'<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
    hammer:'<path d="M14 6.5l3.5 3.5M5 19l9.5-9.5M12.5 4.5l7 7-2 2-7-7z"/>',
    shield:'<path d="M12 3.5l7.5 3v5.5c0 4.5-3.2 7.6-7.5 9-4.3-1.4-7.5-4.5-7.5-9V6.5z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    file:'<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 12.5h6M9 16h6"/>',
    share:'<circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="6" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="M8.3 10.8l7-3.6M8.3 13.2l7 3.6"/>',
    eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/>',
    sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    console:'<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><path d="M3.5 9h17M8 9v10.5"/>',
    refresh:'<path d="M19.5 8A8 8 0 005 9M4.5 16a8 8 0 0014.5-1"/><path d="M19.5 3.5V8H15M4.5 20.5V16H9"/>',
    tool:'<path d="M14.5 6.5a4 4 0 015 5l-9 9-3-3 9-9"/><path d="M14.5 6.5L17 9"/>',
    ai:'<path d="M10 5c.7 4.3 2.7 6.3 7 7-4.3.7-6.3 2.7-7 7-.7-4.3-2.7-6.3-7-7 4.3-.7 6.3-2.7 7-7z"/><path d="M18.5 2.5v6M15.5 5.5h6"/>',
    minus:'<path d="M5 12h14"/>',
    image:'<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><circle cx="9" cy="10" r="1.8"/><path d="M3.5 17l5-5 4 4 2.5-2.5 5.5 5.5"/>',
    upload:'<path d="M7.5 18H7a4 4 0 01-.6-8A5.5 5.5 0 0117 8.5a4.5 4.5 0 01.5 9.5h-1"/><path d="M12 12.5v8M9 15.5l3-3 3 3"/>',
    pencil:'<path d="M4.5 19.5h4l10-10-4-4-10 10z"/><path d="M13 7l4 4"/>',
    trash:'<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/><path d="M10 11v5.5M14 11v5.5"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    swap:'<g transform="rotate(-45 12 12)"><path d="M6 7.5h12M15 4.5l3 3-3 3"/><path d="M18 16.5H6M9 13.5l-3 3 3 3"/></g>',
    kitchen:'<rect x="4" y="3.5" width="16" height="17" rx="1.5"/><path d="M4 9h16M7.5 6.3h.01M10.5 6.3h.01"/><rect x="7" y="12" width="10" height="5.5" rx="1"/>',
    sofa:'<path d="M5.5 11V8.5A2.5 2.5 0 018 6h8a2.5 2.5 0 012.5 2.5V11"/><path d="M3.5 13a1.5 1.5 0 013 0v1.5h11V13a1.5 1.5 0 013 0v5h-17z"/><path d="M5.5 18v1.5M18.5 18v1.5"/>',
    bed:'<path d="M3.5 19V6M3.5 15h17v4"/><path d="M10 15v-4h7a3.5 3.5 0 013.5 3.5v.5"/><circle cx="6.8" cy="11.5" r="1.7"/>',
    bath:'<path d="M3.5 12h17v2.5A4.5 4.5 0 0116 19H8a4.5 4.5 0 01-4.5-4.5z"/><path d="M6 12V6.5a2 2 0 014 0"/><path d="M7.5 19l-1 1.5M16.5 19l1 1.5"/>',
    stairs:'<path d="M3.5 19.5h4.5v-4h4v-4h4v-4h4.5"/>',
    door:'<path d="M6 20.5V4.5a1 1 0 011-1h10a1 1 0 011 1v16M4 20.5h16"/><path d="M14.5 12.5v.5"/>',
    grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    chev:'<path d="M6 9.5l6 6 6-6"/>',
    unfold:'<path d="M7 15l5 5 5-5"/><path d="M7 9l5-5 5 5"/>',   /* open all (Room templates, Dec 10) */
    fold:'<path d="M7 20l5-5 5 5"/><path d="M7 4l5 5 5-5"/>',     /* close all */
    dot:'<circle cx="12" cy="12" r="3"/>',
    trend:'<path d="M3.5 20h17"/><path d="M5.5 15.5l4.5-5 3.5 3.5 6-7"/><path d="M15 7h4.5v4.5"/>',
    copy:'<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="1.5"/><path d="M15.5 8.5V5.5A1.5 1.5 0 0 0 14 4H5.5A1.5 1.5 0 0 0 4 5.5V14a1.5 1.5 0 0 0 1.5 1.5h3"/>',
    tag:'<path d="M3.5 12.2V4.5a1 1 0 011-1h7.7l8.3 8.3a1.2 1.2 0 010 1.7l-7 7a1.2 1.2 0 01-1.7 0z"/><circle cx="8" cy="8" r="1.6"/>',
    key:'<circle cx="8" cy="15" r="4.5"/><path d="M11.3 11.8L20 3.5M16.5 7l2.5 2.5M14 9.5l2 2"/>',
    exit:'<path d="M14 4.5h3.5a2 2 0 012 2v11a2 2 0 01-2 2H14"/><path d="M10 16l4-4-4-4M14 12H4.5"/>',
    more:'<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>'
  };
  RI.icon = function(name, cls){ return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>'; };
  function fillIcons(scope){ (scope || doc).querySelectorAll('i[data-i]').forEach(function(el){ el.outerHTML = RI.icon(el.getAttribute('data-i'), (el.getAttribute('class') || '') + ' i-' + el.getAttribute('data-i')); }); }
  RI.fillIcons = fillIcons;

  /* ---------- Account screens: small illustrations, one per situation ---------- */
  var ART = {
    mail:'<svg viewBox="0 0 96 96" aria-hidden="true"><rect class="a-lt" x="30" y="24" width="36" height="30" rx="3"/><path class="a-ln" d="M36 33h18M36 40h24M36 47h14"/><path class="a-env" d="M20 40l28 20 28-20v32a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z"/><path class="a-st" d="M20 40l28 20 28-20M20 76l22-18M76 76L54 58"/></svg>',
    clock:'<svg viewBox="0 0 96 96" aria-hidden="true"><circle class="a-face" cx="48" cy="50" r="26"/><path class="a-st" d="M48 50V34"/><path class="a-st a-hand" d="M48 50l12 8"/><circle class="a-dot" cx="48" cy="50" r="2.5"/><circle class="a-badge" cx="70" cy="28" r="10"/><path class="a-bang" d="M70 23v6M70 32.5v.5"/></svg>',
    key:'<svg viewBox="0 0 96 96" aria-hidden="true"><g class="a-key"><circle class="a-face" cx="32" cy="48" r="17"/><circle class="a-hole" cx="32" cy="48" r="6"/><path class="a-st" d="M49 48h31M68 48v10M77 48v7"/></g></svg>',
    lock:'<svg viewBox="0 0 96 96" aria-hidden="true"><path class="a-st a-shackle" d="M36 44V34a12 12 0 0 1 24 0v10"/><rect class="a-face" x="28" y="44" width="40" height="30" rx="6"/><circle class="a-dot" cx="48" cy="56" r="3.5"/><path class="a-st" d="M48 59v6"/></svg>',
    check:'<svg viewBox="0 0 96 96" aria-hidden="true"><circle class="a-ok" cx="48" cy="48" r="28"/><path class="a-tick" d="M35 49l9 9 18-20"/></svg>',
    ticket:'<svg viewBox="0 0 96 96" aria-hidden="true"><path class="a-tk" d="M16 30h64v12a6 6 0 0 0 0 12v12H16V54a6 6 0 0 0 0-12z"/><path class="a-perf" d="M58 32v32"/><path class="a-ln" d="M24 42h24M24 50h18"/></svg>'
  };
  /* The card's dark top band and the journey strip at its foot (account screens) */
  RI.fxTop = function(kicker, count, art, opt){ opt = opt || {}; return '<div class="fx-top"><span class="fx-kick">' + kicker + '</span>' + '<div class="fx-art' + (opt.warn ? ' fx-warn' : '') + '" data-art="' + art + '"' + (opt.stamp ? ' data-stamp="' + opt.stamp + '"' : '') + '></div></div>'; };
  RI.fxFlow = function(labels, cur){ return '<ol class="fx-flow" aria-label="Steps">' + labels.map(function(t, i){ return '<li class="' + (i < cur ? 'done' : i === cur ? 'cur' : '') + '"><span>' + (i < cur ? '' : i + 1) + '</span>' + t + '</li>'; }).join('') + '</ol>'; };
  RI.fillArt = function(scope){
    (scope || doc).querySelectorAll('[data-art]:not([data-art-done])').forEach(function(el){
      var k = el.getAttribute('data-art'), stamp = el.getAttribute('data-stamp');
      el.innerHTML = '<span class="fx-ring" aria-hidden="true"></span>' + (ART[k] || '') + (stamp ? '<span class="fx-stamp">' + stamp + '</span>' : '');
      el.classList.add('fx-art-' + k); el.setAttribute('data-art-done', '');
    });
  };

  var LOGO = '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x=".5" y=".5" width="33" height="33" rx="4" fill="none" stroke="currentColor" stroke-opacity=".35"/><path d="M8 17.5L17 10l9 7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10.5 16v7.5h13V16" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 27.5h18" stroke="#C9A57F" stroke-width="1.6"/><path d="M8 25.5v4M26 25.5v4" stroke="#C9A57F" stroke-width="1.6"/></svg>';
  RI.LOGO = LOGO;
  /* Logo and browser icon (Brand and theme > Logo and icon, user, Dec 10). con.brand keeps only what differs: the name
     beside the mark, or an uploaded logo (and a light one for dark bars), and the browser icon (our mark in the main
     colour, or an uploaded square). The images live in this browser in the prototype */
  RI.BRAND_DEFAULT = {logo:{mode:'mark', name:'Renovation Intelligence', img:'', imgDark:''}, icon:{mode:'mark', img:''}};
  RI.brandMerge = function(b){ var d = JSON.parse(JSON.stringify(RI.BRAND_DEFAULT)); ['logo', 'icon'].forEach(function(g){ if(b && b[g]) Object.keys(d[g]).forEach(function(k){ if(b[g][k] != null) d[g][k] = b[g][k]; }); }); return d; };
  RI.brand = function(){ return RI.brandMerge(RI.store.get('con.brand', null)); };
  RI.logoName = function(b){ b = b || RI.brand(); return (b.logo.name || '').trim() || RI.BRAND_DEFAULT.logo.name; };
  RI.logoIsImg = function(b){ b = b || RI.brand(); return !!b.logo.img; };   /* one screen (user, Dec 10): an uploaded logo is used, else the mark and the name */
  /* The mark itself: our house SVG, or the uploaded logo (on a dark bar its light version, else a small white chip) */
  RI.logoMark = function(dark, b){
    b = b || RI.brand(); if(!RI.logoIsImg(b)) return LOGO;
    var L = b.logo, own = dark && L.imgDark;
    return '<span class="brand-img' + (dark && !own ? ' brand-chip' : '') + '"><img src="' + RI.esc(own ? L.imgDark : L.img) + '" alt="' + RI.esc(RI.logoName(b)) + '"></span>';
  };
  /* Mark and name together, with an optional line under the name (the app's "My houses", the console's "Console") */
  RI.logoHTML = function(dark, sub, b){
    b = b || RI.brand(); var nm = RI.esc(RI.logoName(b));
    return RI.logoMark(dark, b) + (RI.logoIsImg(b) ? (sub ? '<span><small>' + sub + '</small></span>' : '') : '<span><span class="bn">' + nm + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>');
  };
  RI.faviconHref = function(main, b){
    b = b || RI.brand(); if(b.icon.img) return b.icon.img;
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34"><rect width="34" height="34" rx="6" fill="' + main + '"/><path d="M8 17.5L17 10l9 7.5" fill="none" stroke="#F5F2EC" stroke-width="2" stroke-linejoin="round"/><path d="M10.5 16v7.5h13V16" fill="none" stroke="#F5F2EC" stroke-width="2"/><path d="M8 27.5h18M8 25.5v4M26 25.5v4" stroke="#C9A57F" stroke-width="2"/></svg>');
  };
  /* Every page: the browser icon follows the main colour (SEO_CONVERSION: a favicon set from the palette) or the upload */
  (function(){
    var b = RI.brand(), main = RI.themeMerge(RI.store.get('con.theme', null)).colors.forest;
    if(!b.icon.img && main === RI.THEME_DEFAULT.colors.forest) return;   /* Sam's own file stays */
    var l = doc.querySelector('link[rel="icon"]'); if(!l){ l = doc.createElement('link'); l.rel = 'icon'; doc.head.appendChild(l); }
    l.href = RI.faviconHref(main, b); if(b.icon.img) l.removeAttribute('type'); else l.type = 'image/svg+xml';
  })();
  function brand(dark){ return '<a class="brand" href="' + (RI.url('') || './') + '" aria-label="' + RI.esc(RI.logoName()) + ', home">' + RI.logoHTML(dark !== false) + '</a>'; }

  /* ---------- Primary action, per site state (docs/APP_FLOW.md section 3) ---------- */
  function ctaFor(variant){
    var pre = RI.mode() === 'prelaunch';
    if(variant === 'builder') return pre ? {t:'Join the waitlist as a builder', h:'waitlist/?type=builder'} : {t:'Create a builder account', h:'signup/?type=builder'};
    /* Business model v1.0 (Nov 2026): free cost ranges, the $50 detailed report, Pro at $99 a month */
    var O = RI.OFFERS || {}, P = O.pro || {};
    if(variant === 'free') return pre ? {t:'Join the waitlist', h:'waitlist/'} : {t:'Explore renovation costs for free', h:'signup/'};
    if(variant === 'report') return pre ? {t:'See what the $' + O.price + ' report includes', h:'pricing/#report'} : {t:'Get your detailed renovation report, $' + O.price, h:'signup/?next=report'};
    if(variant === 'pro') return pre ? {t:'Join the waitlist as a professional', h:'waitlist/?type=agent'} : {t:'Get Renovation Intelligence Pro', h:'signup/?plan=pro'};
    return pre ? {t:'Join the waitlist', h:'waitlist/'} : {t:'Start your estimate', h:'signup/'};
  }
  /* The pricing page cards' words follow Plans and offers (RI.planText): run before the icons are drawn and the prices filled */
  function fillPlanText(){
    var T = RI.planText(), e = RI.esc, chk = '<i data-i="check" class="i-sm"></i>';
    Object.keys(T).forEach(function(k){
      var a = doc.querySelector('article.pr-plan#' + k); if(!a) return; var t = T[k];
      var w = a.querySelector('.pr-who'), h = a.querySelector('.pr-top h3'), ul = a.querySelector('.pr-list'), x = a.querySelector('.pr-extra');
      if(w) w.textContent = t.who; if(h) h.textContent = t.name;
      if(ul) ul.innerHTML = (k === 'pro' ? '<li>' + chk + '<b><span data-offer="credits">10</span> property analyses a month</b></li>' : '') + t.items.map(function(s){ return '<li>' + chk + e(s) + '</li>'; }).join('');
      if(x && t.extra) x.innerHTML = '<i data-i="plus" class="i-sm"></i>' + e(t.extra) + ' <b data-offer="extra">$10</b> each';
    });
  }
  /* Prices written on public pages follow RI.OFFERS: <span data-offer="price|pro|credits|extra|corr-h|corr-t"> */
  function fillOffers(){
    var O = RI.OFFERS || {}, P = O.pro || {}, n = RI.freeCorrections(), v = {price:'$' + O.price, pro:'$' + P.price, credits:String(P.credits), extra:'$' + P.extra,
      'corr-h':n === 1 ? 'One free correction' : n + ' free corrections',
      'corr-t':(n === 1 ? 'One correction to the same property is' : 'The first ' + n + ' corrections to the same property are') + ' free: add photos or fix a size and it runs again.'};
    doc.querySelectorAll('[data-offer]').forEach(function(el){ var k = el.getAttribute('data-offer'); if(v[k] && v[k].indexOf('undefined') < 0) el.textContent = v[k]; });
  }
  function applyCtas(){
    fillOffers();
    doc.querySelectorAll('[data-cta]').forEach(function(a){
      var c = ctaFor(a.getAttribute('data-cta'));
      a.setAttribute('href', RI.url(c.h));
      var t = a.querySelector('.t'); if(t) t.textContent = c.t; else a.innerHTML = '<span class="t">' + c.t + '</span>' + (a.hasAttribute('data-arrow') ? RI.icon('arrow','i-arrow') : '');
    });
    doc.querySelectorAll('[data-when]').forEach(function(el){ el.hidden = el.getAttribute('data-when') !== RI.mode(); });
    html.setAttribute('data-mode', RI.mode());
  }
  RI.applyCtas = applyCtas;

  /* ---------- Header, drawer, footer ---------- */
  var NAV = [['how-it-works/','How it works','how'],['pricing/','Pricing','pricing'],['professionals/','For professionals','pro'],['sample/','Sample report','sample'],['renovation-cost/','Renovation cost','cost','nav-wide']];
  function renderHeader(){
    var host = doc.getElementById('site-head'); if(!host) return;
    var s = RI.session();
    var acct = s ? '<a class="navlink" href="' + RI.url(s.role === 'admin' ? 'admin/' : 'app/') + '">' + (s.role === 'admin' ? 'Console' : 'My houses') + '</a>'
                 : '<a class="navlink" href="' + RI.url('login/') + '"' + (PAGE === 'login' ? ' aria-current="page"' : '') + '>Log in</a>';
    var links = NAV.map(function(n){ return '<a class="navlink' + (n[3] ? ' ' + n[3] : '') + '" href="' + RI.url(n[0]) + '"' + (PAGE === n[2] ? ' aria-current="page"' : '') + '>' + n[1] + '</a>'; }).join('');
    host.outerHTML = '<header class="site-head" id="site-head"><div class="wrap">' + brand() +
      '<nav class="mainnav" aria-label="Main">' + links + acct + '<a class="btn btn-ivory" data-cta></a></nav>' +
      '<button class="menu-btn" type="button" aria-expanded="false" aria-controls="drawer">' + RI.icon('menu') + 'Menu</button></div></header>' +
      '<div class="drawer" id="drawer" aria-hidden="true"><div class="drawer-scrim" data-close></div><div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Menu">' +
      '<div class="drawer-top">' + brand() + '<button class="icon-btn" type="button" data-close aria-label="Close menu">' + RI.icon('x') + '</button></div>' +
      '<nav aria-label="Main">' + '<a href="' + RI.url('') + '"' + (PAGE === 'home' ? ' aria-current="page"' : '') + '>Home</a>' + NAV.map(function(n){ return '<a href="' + RI.url(n[0]) + '"' + (PAGE === n[2] ? ' aria-current="page"' : '') + '>' + n[1] + '</a>'; }).join('') + '</nav>' +
      '<div class="drawer-cta"><a class="btn btn-ivory btn-block" data-cta></a>' +
      (s ? '<a class="btn btn-ghost-inv btn-block" href="' + RI.url(s.role === 'admin' ? 'admin/' : 'app/') + '">' + (s.role === 'admin' ? 'Open the console' : 'Open my houses') + '</a>'
         : '<a class="btn btn-ghost-inv btn-block" href="' + RI.url('login/') + '">Log in</a>') + '</div></div></div>';
    var head = doc.getElementById('site-head'), drawer = doc.getElementById('drawer'), btn = head.querySelector('.menu-btn');
    function setOpen(o){
      drawer.classList.toggle('open', o); drawer.setAttribute('aria-hidden', o ? 'false' : 'true'); btn.setAttribute('aria-expanded', o);
      doc.body.style.overflow = o ? 'hidden' : '';
      if(o) drawer.querySelector('[data-close].icon-btn').focus(); else btn.focus();
    }
    btn.addEventListener('click', function(){ setOpen(true); });
    drawer.addEventListener('click', function(e){ if(e.target.closest('[data-close]')) setOpen(false); });
    doc.addEventListener('keydown', function(e){ if(e.key === 'Escape' && drawer.classList.contains('open')) setOpen(false); });
    var onScroll = function(){ head.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, {passive:true}); onScroll();
  }

  function renderFocusHeader(){
    var host = doc.getElementById('focus-head'); if(!host) return;
    var exit = host.getAttribute('data-exit') || '';
    var exitText = host.getAttribute('data-exit-text') || 'Back to the site';
    host.outerHTML = '<header class="focus-head"><div class="wrap">' + brand(false) + '<a class="fh-back" href="' + RI.url(exit) + '" aria-label="' + exitText + '"><span class="fh-ic" aria-hidden="true">' + RI.icon('arrow','i-sm') + '</span><span class="fh-long">' + exitText + '</span><span class="fh-short" aria-hidden="true">Back</span></a></div></header>';
  }

  function renderFooter(){
    var host = doc.getElementById('site-foot'); if(!host) return;
    var areas = RI.AREAS ? Object.keys(RI.AREAS).map(function(k){ return '<li><a href="' + RI.areaUrl(k) + '">' + RI.AREAS[k].name + '</a></li>'; }).join('') : '';
    /* A page may hand the footer its closing block (the last screen is the close and the footer together)
       and one credit line for its photos (home page, Nov 2026) */
    var closeT = doc.getElementById('page-close'), credT = doc.getElementById('page-credits');
    host.outerHTML = '<footer class="site-foot' + (closeT ? ' has-close closing' : '') + '">' + (closeT ? '<div class="foot-close"><div class="wrap">' + closeT.innerHTML + '</div></div>' : '') + '<div class="wrap">' + (closeT ? '<div class="foot-rest">' : '') + '<div class="foot-grid">' +
      '<div class="foot-brand">' + brand() + '<p>An estimate for one specific house, with a Low and a High under three goals, and every unknown named.</p>' + (closeT ? '' : '<div><a class="btn btn-ivory btn-sm" data-cta></a></div>') + '</div>' +
      '<div><h4>Product</h4><ul><li><a href="' + RI.url('how-it-works/') + '">How it works</a></li><li><a href="' + RI.url('pricing/') + '">Pricing</a></li><li><a href="' + RI.url('professionals/') + '">For professionals</a></li><li><a href="' + RI.url('sample/') + '">Sample report</a></li><li><a href="' + RI.url('renovation-cost/') + '">Renovation cost</a></li><li><a href="' + RI.url('blog/') + '">Blog</a></li><li><a href="' + RI.url('referral/') + '">Referral program</a></li><li><a href="' + RI.url('waitlist/') + '">Waitlist</a></li><li><a href="' + RI.url('login/') + '">Log in</a></li></ul></div>' +
      '<div><h4>Towns we cover</h4><p class="xsmall" style="margin:0 0 6px;opacity:.75">Michigan</p><ul>' + areas + '</ul></div>' +
      '<div><h4>Legal</h4><ul><li><a href="' + RI.url('terms/') + '">Terms of use</a></li><li><a href="' + RI.url('privacy/') + '">Privacy</a></li><li><a href="' + RI.url('disclaimer/') + '">Estimate disclaimer</a></li><li><a href="' + RI.url('contact/') + '">Contact</a></li></ul></div>' +
      '</div><div class="foot-bottom"><div class="disc"><p>Every figure is an estimate for planning, not a contractor\'s bid or a fixed price. Items we could not confirm are labeled and left out of the total. The roof, heating and cooling, water heater and electrical panel get guidance only, never a price.</p><p>Sample houses and figures shown on this site are sample data.</p>' + (credT ? '<p class="foot-credit">' + credT.innerHTML + '</p>' : '') + '</div>' +
      (RI.devTools ? '<div class="foot-state"><span class="xsmall">Team: site state</span>' + modeSeg(true) + '</div>' : '') + '</div>' + (closeT ? '</div>' : '') + '</div></footer>';
  }

  /* ---------- Segmented control with sliding thumb ---------- */
  function modeSeg(inv){
    var m = RI.mode();
    return '<div class="seg' + (inv ? ' inv' : '') + '" role="group" aria-label="Site state" data-mode-seg><span class="seg-thumb"></span>' +
      '<button type="button" data-set-mode="prelaunch" aria-pressed="' + (m === 'prelaunch') + '">Before launch</button>' +
      '<button type="button" data-set-mode="launched" aria-pressed="' + (m === 'launched') + '">After launch</button></div>';
  }
  RI.syncSeg = function(seg){
    var on = seg.querySelector('[aria-pressed="true"],[aria-selected="true"]'), th = seg.querySelector('.seg-thumb');
    if(!on || !th) return;
    th.style.width = on.offsetWidth + 'px'; th.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
  };
  function syncAllSegs(){ doc.querySelectorAll('.seg').forEach(RI.syncSeg); }
  RI.syncAllSegs = syncAllSegs;
  doc.addEventListener('click', function(e){
    var b = e.target.closest('[data-set-mode]'); if(!b) return;
    var m = b.getAttribute('data-set-mode'); if(m === RI.mode()) return;
    RI.store.set('mode', m);
    doc.querySelectorAll('[data-set-mode]').forEach(function(x){ x.setAttribute('aria-pressed', x.getAttribute('data-set-mode') === m); });
    syncAllSegs(); applyCtas();
    RI.toast(m === 'prelaunch' ? 'Showing the site before launch: the main button is Join the waitlist.' : 'Showing the site after launch: the main button is Start your estimate.');
    doc.dispatchEvent(new CustomEvent('ri:mode'));
  });

  /* ---------- Developer shortcuts switch ----------
     Demo access, the Pages menu and the floating Demo button are developer shortcuts. They are off by
     default, so reviewers use the prototype like the product. Turn them on in this browser by opening
     any page with ?team=1 (or ?dev=1) (for example /?dev=1 or /app/?dev=1#/houses). Turn them off again with ?dev=0.
     The choice is remembered in this browser only. */
  RI.devTools = (function(){
    var on = false;
    try {
      var q = /[?&](?:dev|team)=([01])\b/.exec(location.search);
      if(q) localStorage.setItem('ri-dev-tools', q[1]);
      on = localStorage.getItem('ri-dev-tools') === '1';
    } catch(err){}
    return on;
  })();
  if(RI.devTools) document.documentElement.classList.add('team');

  /* ---------- Version switches (RI.ver, set at the top of this file) ----------
     v2 is what we propose to Sam (console Assemblies; View details moved into main on Dec 10), for example
     /admin/?v=2#/assemblies. v3 holds everything in v2 plus rates that include the product (Rates and Assemblies,
     Dec 8). When Sam approves a change it moves into main and loses its switch (Dec 8: the blog changes and the
     one-number Room templates count). */
  RI.v2 = RI.ver >= 2;
  RI.v3 = RI.ver >= 3;
  if(RI.v2) document.documentElement.classList.add('v2');
  if(RI.v3) document.documentElement.classList.add('v3');
  try { localStorage.removeItem('ri-v2'); } catch(err){}   /* the old remembered v2 switch: nothing is remembered now */
  /* Links written into the pages (menus, footers, cards) get the version just before they are followed: a click, a
     Ctrl or middle click into a new tab, the context menu, or the keyboard */
  if(RI.ver > 1){
    var tagV = function(e){
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if(!a || a.hasAttribute('download')) return;
      var h = a.getAttribute('href'), n = RI.keepV(h); if(h && n !== h) a.setAttribute('href', n);
    };
    ['pointerdown', 'focusin', 'click', 'auxclick', 'contextmenu'].forEach(function(t){ document.addEventListener(t, tagV, true); });
  }

  /* ---------- Team only: Fill sample data (user, Nov 2026) ----------
     A button beside Pages that fills the screen in front of you with sample data, so a demo needs no typing. A screen
     offers it with RI.setDevFill(fn, label, el); the button hides once that screen is gone. */
  var devFill = null;
  function fillBtn(){
    var b = doc.getElementById('pb-fill'); if(!b) return;
    var on = !!(devFill && (!devFill.el || devFill.el.isConnected));
    b.hidden = !on; if(on) b.querySelector('span').textContent = devFill.label || 'Fill sample data';
  }
  RI.setDevFill = function(fn, label, el){ devFill = fn ? {fn:fn, label:label, el:el} : null; fillBtn(); };
  addEventListener('hashchange', function(){ setTimeout(fillBtn, 80); });

  /* ---------- Prototype ribbon and demo panel ---------- */
  /* The prototype ribbon shows only in developer mode, because it holds the shortcuts. */
  function renderProtoBar(){
    var dev = RI.devTools;
    if(dev){
      var bar = doc.createElement('div'); bar.className = 'proto-bar';
      bar.innerHTML = '<div class="wrap"><span class="tag-proto">Prototype</span><span class="pb-long">A design prototype for review. Houses, prices and text are <b>sample data</b>.</span><span class="pb-short">Sample data only.</span>' +
        '<button type="button" data-open-demo>Demo access</button><button type="button" class="pb-pages" id="pb-pages" aria-haspopup="true" aria-expanded="false" aria-controls="pages-menu">Pages<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>' +
        '<div class="pb-ver" role="group" aria-label="Prototype version"><span class="pb-vl">Version</span>' +
          [[1, 'Main'], [2, 'v2'], [3, 'v3']].map(function(v){ return '<button type="button" data-ver="' + v[0] + '" aria-pressed="' + (RI.ver === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="pb-pages pb-fill" id="pb-fill" hidden>' + RI.icon('pencil','i-sm') + '<span>Fill sample data</span></button></div>';
      doc.body.insertBefore(bar, doc.body.firstChild);
      pagesMenu(bar);
      /* Version picker (user, Dec 12): reloads the same screen in Main, v2 or v3; other settings in the address stay */
      bar.querySelector('.pb-ver').addEventListener('click', function(e){
        var b = e.target.closest('[data-ver]'); if(!b || +b.getAttribute('data-ver') === RI.ver) return;
        var q = location.search.slice(1).split('&').filter(function(x){ return x && !/^v2?=/.test(x); }), n = +b.getAttribute('data-ver');
        if(n > 1) q.push('v=' + n);
        location.href = location.pathname + (q.length ? '?' + q.join('&') : '') + location.hash;
      });
      bar.querySelector('#pb-fill').addEventListener('click', function(){ if(devFill && (!devFill.el || devFill.el.isConnected)) devFill.fn(); else fillBtn(); });
      fillBtn();
    }
    var skip = doc.createElement('a'); skip.className = 'skip'; skip.href = '#main'; skip.textContent = 'Skip to content';
    doc.body.insertBefore(skip, doc.body.firstChild);
    if(dev){
      var fab = doc.createElement('button'); fab.type = 'button'; fab.className = 'demo-fab'; fab.setAttribute('data-open-demo', '');
      fab.innerHTML = '<span class="dot" aria-hidden="true"></span><span class="txt">Demo</span><span class="sr">Open demo access</span>';
      doc.body.appendChild(fab);
    }
  }

  /* ---------- Pages menu: a screen navigator for reviewing the prototype ----------
     Groups in a sidebar, screens as cards that say what they show, the intake as a numbered flow,
     search across everything, recent screens, and keyboard shortcuts (Cmd or Ctrl K, and /).
     Signed-in screens log in as the right demo role first. App links of the form #/go/<state>/<path>
     open a demo house in that state (the app resolves them). */
  var PM = [
    {key:'public', name:'Public site', icon:'house', sections:[
      ['Main pages', [['Home', '', 'The first screen a visitor sees', 'house'], ['How it works', 'how-it-works/', 'Three steps, from photos to price', 'list'], ['Pricing', 'pricing/', 'Free, the $50 report and Pro at $99 a month', 'tag'], ['For professionals', 'professionals/', 'Pro for agents, builders and investors', 'hammer'], ['Sample report', 'sample/', 'A full presentation for one house', 'file'], ['Renovation cost', 'renovation-cost/', 'What moves the cost, and the house systems', 'sliders'], ['Referral program', 'referral/', 'Rewards, who can take part, your link', 'share']]],
      ['Area and house type', [['Area page: Livonia', 'areas/livonia/', 'What we cover in one town', 'pin'], ['House type: brick ranch', 'renovation-cost/house-types/brick-ranch/', 'Typical costs for one house type', 'house']]],
      ['Blog', [['Blog', 'blog/', 'Articles by topic, the newest first', 'file'], ['Blog article', 'blog/kitchen-renovation-cost/', 'One article, with the free-estimate button', 'file']]],
      ['Waitlist and contact', [['Waitlist', 'waitlist/', 'Email and account type, before launch', 'mail'], ['Contact', 'contact/', 'A message form', 'mail']]],
      ['Legal and other', [['Terms', 'terms/', 'Terms of use', 'file'], ['Privacy', 'privacy/', 'How data is handled', 'shield'], ['Disclaimer', 'disclaimer/', 'An estimate, not a bid', 'info'], ['Page not found', '404.html', 'The 404 screen', 'warn']]]
    ]},
    {key:'accounts', name:'Accounts', icon:'user', sections:[
      ['Sign up', [['Sign up', 'signup/', 'Email, password and who they are', 'user', '', 'launched'], ['Sign up for Pro', 'signup/?plan=pro', 'Then on to the Pro checkout', 'tag', '', 'launched'], ['Sign up closed', 'signup/', 'Points to the waitlist', 'lock', '', 'prelaunch'], ['Sign up from Sam\'s trial invite', 'signup/?invite=demo-trial', 'The invited path', 'mail', '', 'prelaunch'], ['Sign up for the 15-day trial', 'signup/?invite=trial-invite', 'Email locked, choose a password', 'clock', '', 'prelaunch'],['Check your email', 'verify-email/?email=homeowner@demo.ri', 'Confirm the address after sign up', 'mail'], ['Email link expired', 'verify-email/?email=homeowner@demo.ri&state=expired', 'The link is older than 24 hours', 'clock']]],
      ['Log in and passwords', [['Log in', 'login/', 'Email and password, plus the demo roles', 'lock'], ['Forgot password', 'forgot-password/', 'Ask for a reset link', 'refresh'], ['Set a new password', 'reset-password/?email=homeowner@demo.ri', 'Opened from the reset link', 'lock']]],
      ['Staff', [['Staff invite', 'invite/?t=demo-staff', 'Accept Sam\'s invite and set a password', 'shield'], ['Staff invite expired', 'invite/?t=old', 'The invite link no longer works', 'clock']]]
    ]},
    {key:'homeowner', name:'Homeowner app', icon:'house', role:'homeowner', sections:[
      ['Houses', [['My houses', 'app/#/houses', 'Cards with status and the next step', 'house'], ['Add a house', 'app/#/houses/new', 'Starts a new intake', 'house']]],
      ['Intake', [['Tell us about the home', 'app/#/go/draft/intake~house', 'Address, size, rooms', 'house'], ['Rooms and photos', 'app/#/go/draft/intake~rooms', 'Photos sorted into rooms, check what we found, submit', 'camera']], 'flow'],
      ['After submit', [['House being read', 'app/#/go/working/-', 'Progress while the photos are read', 'clock'], ['Price by package', 'app/#/go/ready/-', 'Free: Low and High for three goals', 'sliders'], ['Checkout', 'app/#/go/ready/checkout', 'One payment for the presentation', 'lock'], ['Presentation', 'app/#/go/open/presentation', 'Rooms, products, share and PDF', 'file']]],
      ['Other', [['Refer and earn', 'app/#/refer', 'Your link, credit and referrals', 'share'], ['Account', 'app/#/account', 'Profile, password, your plan', 'user'],['Error screen', 'app/#/demo-error', 'When a screen fails to load', 'warn']]]
    ]},
    {key:'builder', name:'Builder app', icon:'hammer', role:'builder', sections:[
      ['Builder', [['Client houses', 'app/#/houses', 'Six client houses with names', 'hammer'], ['Presentation with task lists', 'app/#/go/open/presentation', 'Task lists per trade, as CSV', 'list'], ['Resources', 'app/#/resources', 'Scope documents', 'file'], ['Account and Pro plan', 'app/#/account', 'Your plan and the credits left this month', 'user']]]
    ]},
    {key:'console', name:'Admin console', icon:'console', role:'admin', sections:[
      /* The same groups and order as the console menu (core.js C.SCREENS, option A, Dec 10) */
      ['Overview', [['Overview', 'admin/#/overview', 'Proposal: what needs Sam and how the engine is doing', 'console']]],
      ['Houses', [['Houses', 'admin/#/houses', 'Every house, with search and filters', 'house'], ['House inspector', 'admin/#/go/inspector', 'One house end to end', 'list'], ['Decision tree', 'admin/#/go/tree', 'Follow a branch and grade it', 'sliders']]],
      ['Quality', [['Check results', 'admin/#/checks', 'Lines held by the seven checks', 'shield'], ['Failed jobs', 'admin/#/jobs', 'Photo checks and emails that still failed', 'warn'], ['Photo accuracy', 'admin/#/accuracy', 'Labelled photos and the score', 'eye']]],
      ['Rulebook', [['Room templates', 'admin/#/room-templates', 'What each room type holds', 'ruler'], ['Condition sheets', 'admin/#/condition-sheets', 'Thresholds per component', 'sliders'], ['Rules and families', 'admin/#/rules', 'The rule registry by family', 'list'], ['One rule', 'admin/#/rules/CORE-01', 'Why it exists, values, tests and versions', 'list']].concat(RI.v2 ? [['Assemblies', 'admin/#/assemblies', 'Jobs that join a rate and products', 'hammer'], ['One assembly', 'admin/#/assemblies/A-FL-TILE-SF', 'Its rate, a product per goal, the line maths', 'hammer']] : []).concat([['Packages and catalog', 'admin/#/packages', 'Goals and the 23 presets', 'tag']])],
      ['Pricing', [['Rates', 'admin/#/rates', 'Low and High per line', 'file'], ['Products', 'admin/#/products', 'The product library by tier', 'tag'], ['Regions', 'admin/#/regions', 'US regions, and whose rates each state uses', 'pin']]],
      ['Changes', [['Publish queue', 'admin/#/publish', 'Drafts waiting for Sam', 'refresh'], ['Back-tests', 'admin/#/backtests', 'Replay houses after a change', 'clock'], ['Back-test report', 'admin/#/go/backtest', 'One finished run, house by house', 'clock']]],
      ['Admin', [['Users and staff', 'admin/#/users', 'Accounts, staff, waitlist', 'user'], ['Plans and offers', 'admin/#/plans', 'The free room, prices and sign-up', 'tag'], ['Emails', 'admin/#/emails', 'The automatic emails to homeowners', 'mail'], ['AI model', 'admin/#/ai-model', 'The platform and model that read the photos', 'ai'], ['Audit log', 'admin/#/audit', 'Every change, who and why', 'console']]],
      ['Website', [['Blog', 'admin/#/blog', 'Write, schedule and publish articles', 'pencil'], ['Blog: new article', 'admin/#/blog?new=1', 'The article editor with preview and checks', 'pencil'], ['SEO', 'admin/#/pages', 'SEO title, meta description, URL slug and image of each public page', 'search'], ['Area pages', 'admin/#/area-pages', 'The public page for each area', 'pin'], ['Brand and theme', 'admin/#/brand', 'Colours, fonts and tag colours', 'image']]],
      ['App content', [['Guidance', 'admin/#/guidance', 'Systems guidance and texts', 'info'], ['Builder documents', 'admin/#/resources', 'Scope documents', 'file']]],
      ['Customers', [['Contacts and feedback', 'admin/#/feedback', 'Feedback and the updates list', 'mail'], ['Referrals', 'admin/#/referrals', 'Rewards to review, settings', 'share'], ['Funnel', 'admin/#/funnel', 'Where people leave', 'sliders']]]
    ]},
    {key:'other', name:'Shared view', icon:'share', sections:[
      ['Shared view', [['Shared estimate', 'app/#/go/open/share', 'Read only, as the person it was sent to sees it', 'eye', 'homeowner'], ['Share link not valid', 's/?t=nope', 'What a dead share link shows', 'share']]]
    ]}
  ];
  /* v3 (Dec 12): Shopping > Store links, after Pricing, like the console menu */
  if(RI.v3) PM.forEach(function(g){ if(g.key !== 'console') return; var i = g.sections.map(function(x){ return x[0]; }).indexOf('Pricing');
    g.sections.splice(i + 1, 0, ['Shopping', [['Store links', 'admin/#/store-links', 'Where homeowners can buy each product: links, status, fit check', 'tag'], ['To match', 'admin/#/store-links/match', 'Store products from an import with no library product', 'tag'],
      ['Stores', 'admin/#/store-links/stores', 'Amazon and The Home Depot: tracking IDs and program rules', 'tag'], ['Clicks and sales', 'admin/#/store-links/sales', 'Clicks, commissions and payouts', 'trend'], ['Disclosure', 'admin/#/store-links/disclosure', 'What homeowners read next to store links', 'info']]]); });
  var ROLE_NAME = {homeowner:'Homeowner', builder:'Builder', admin:'Admin'};
  /* A screen that only exists in one site state (x[5]) switches to it first, like a role, and says so on its card */
  var MODE_NAME = {prelaunch:'Before launch', launched:'After launch'};
  function pagesMenu(bar){
    var btn = bar.querySelector('#pb-pages'), all = [], active = null, mac = /Mac|iP/.test(navigator.platform || '');
    PM.forEach(function(g){ g.sections.forEach(function(sec){ sec[1].forEach(function(x, i){ all.push({g:g, sec:sec[0], flow:sec[2] === 'flow', n:i + 1, title:x[0], path:x[1], desc:x[2], icon:x[3], role:x[4] || g.role || '', mode:x[5] || '', href:RI.url(x[1])}); }); }); });
    function rid(path, role, mode){ return path + '|' + role + (mode ? '|' + mode : ''); }
    function key(u){ return u.pathname + u.search + u.hash; }
    function here(){ return location.pathname + location.search + (location.hash || (/\/app\/$/.test(location.pathname) ? '#/houses' : '')); }
    function isHere(it){
      var who = RI.session(); if(it.role && !(who && who.role === it.role)) return false;
      if(it.mode && RI.mode() !== it.mode) return false;
      var g = /^app\/#\/go\/([^/]+)\/(.+)$/.exec(it.path);
      if(g && /\/app\/$/.test(location.pathname)){
        /* A house screen: match the screen part, and the house's state where it tells two screens apart */
        var mh = /^#\/houses\/([^/]+)(\/.*)?$/.exec(location.hash); if(!mh || mh[1] === 'new') return false;
        var sub = g[2] === '-' ? '' : '/' + g[2].replace(/~/g, '/'); if((mh[2] || '') !== sub) return false;
        if(sub) return true;
        var A = RI.App, h = A && A.get ? A.get(mh[1]) : null, st = h ? A.status(h) : '';
        return g[1] === 'working' ? ['queued','reading','planning'].indexOf(st) > -1 : g[1] === st;
      }
      return key(new URL(it.href, location.href)) === here();
    }
    function recent(){ return RI.store.get('pm.recent', []).map(function(h){ return all.filter(function(it){ return rid(it.path, it.role, it.mode) === h; })[0]; }).filter(Boolean); }
    function attrs(it){ return ' data-path="' + RI.esc(it.path) + '"' + (it.role ? ' data-as="' + it.role + '"' : '') + (it.mode ? ' data-mode="' + it.mode + '"' : ''); }

    var m = doc.createElement('div'); m.className = 'pm'; m.id = 'pages-menu'; m.hidden = true; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'All screens');
    m.innerHTML = '<div class="pm-scrim" data-pm-close></div><div class="pm-panel">' +
      '<header class="pm-top"><div class="pm-title"><b>Screens</b><span>' + all.length + ' in this prototype</span></div>' +
        '<label class="pm-search">' + RI.icon('search','i-sm') + '<input type="search" id="pm-q" placeholder="Find a screen" aria-label="Find a screen" autocomplete="off" spellcheck="false"><kbd>' + (mac ? '⌘' : 'Ctrl') + ' K</kbd></label>' +
        '<span class="pm-who" id="pm-who"></span><button type="button" class="pm-x" data-pm-close aria-label="Close">' + RI.icon('x','i-sm') + '</button></header>' +
      '<div class="pm-body"><nav class="pm-nav" aria-label="Groups">' + PM.map(function(g){
          var n = all.filter(function(it){ return it.g === g; }).length;
          return '<button type="button" data-pm-g="' + g.key + '"><span class="pm-gi">' + RI.icon(g.icon,'i-sm') + '</span><span class="pm-gn">' + g.name + (g.role ? '<small>as ' + ROLE_NAME[g.role] + '</small>' : '') + '</span><span class="pm-gc">' + n + '</span></button>';
        }).join('') + '</nav><div class="pm-main" id="pm-main"></div></div>' +
      '<footer class="pm-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span><span class="pm-foot-r">Screens in the app sign in as the right demo role</span></footer></div>';
    doc.body.appendChild(m);
    var q = m.querySelector('#pm-q'), main = m.querySelector('#pm-main');

    function card(it, showGroup){
      var on = isHere(it);
      return '<a class="pm-card' + (on ? ' here' : '') + '" href="' + it.href + '"' + attrs(it) + (on ? ' aria-current="page"' : '') + '>' +
        '<span class="pm-ci">' + (it.flow ? '<b>' + it.n + '</b>' : RI.icon(it.icon,'i-sm')) + '</span>' +
        '<span class="pm-ct"><span class="pm-cn">' + RI.esc(it.title) + (on ? '<em>You are here</em>' : '') + '</span><span class="pm-cd">' + RI.esc(showGroup ? it.g.name + ' · ' + it.desc : it.desc) + '</span></span>' +
        (it.role && it.role !== it.g.role || (showGroup && it.role) ? '<span class="pm-role">' + ROLE_NAME[it.role] + '</span>' : '') +
        (it.mode ? '<span class="pm-role">' + MODE_NAME[it.mode] + '</span>' : '') + RI.icon('arrow','i-sm pm-go') + '</a>';
    }
    function showGroup(k){
      active = k; var g = PM.filter(function(x){ return x.key === k; })[0];
      m.querySelectorAll('[data-pm-g]').forEach(function(b){ b.setAttribute('aria-current', b.getAttribute('data-pm-g') === k ? 'true' : 'false'); });
      var rc = recent();
      main.innerHTML = (rc.length ? '<div class="pm-recent"><span>Recent</span>' + rc.map(function(it){ return '<a href="' + it.href + '"' + attrs(it) + '>' + RI.esc(it.title) + '</a>'; }).join('') + '</div>' : '') +
        '<div class="pm-gh"><h2>' + g.name + '</h2>' + (g.role ? '<span class="pm-as">' + RI.icon('user','i-sm') + 'Opens signed in as ' + ROLE_NAME[g.role] + '</span>' : '') + '</div>' +
        g.sections.map(function(sec){
          var items = all.filter(function(it){ return it.g === g && it.sec === sec[0]; });
          return '<section class="pm-sec"><h3>' + sec[0] + (sec[2] === 'flow' ? '<span>' + items.length + ' steps</span>' : '') + '</h3><div class="' + (sec[2] === 'flow' ? 'pm-flow' : 'pm-grid') + '">' + items.map(function(it){ return card(it); }).join('') + '</div></section>';
        }).join('');
      main.scrollTop = 0;
    }
    function search(){
      var v = q.value.trim().toLowerCase();
      if(!v){ m.classList.remove('searching'); showGroup(active || 'public'); return; }
      m.classList.add('searching');
      var hits = all.filter(function(it){ return (it.title + ' ' + it.desc + ' ' + it.g.name + ' ' + it.sec).toLowerCase().indexOf(v) > -1; });
      main.innerHTML = '<div class="pm-gh"><h2>' + hits.length + ' result' + (hits.length === 1 ? '' : 's') + '</h2></div>' +
        (hits.length ? '<div class="pm-grid">' + hits.map(function(it){ return card(it, true); }).join('') + '</div>' : '<p class="pm-none">No screen matches “' + RI.esc(q.value.trim()) + '”. Try “photos”, “invite” or “price”.</p>');
    }
    function groupOfHere(){ var it = all.filter(isHere)[0]; return it ? it.g.key : 'public'; }
    function open(o){
      m.hidden = !o; btn.setAttribute('aria-expanded', o); doc.documentElement.classList.toggle('pm-open', o);
      if(o){ var s = RI.session(); m.querySelector('#pm-who').innerHTML = s ? '<i class="dot on"></i>Signed in as ' + RI.esc(s.type) : '<i class="dot"></i>Not signed in'; q.value = ''; m.classList.remove('searching'); showGroup(groupOfHere()); setTimeout(function(){ q.focus(); }, 30); }
    }
    btn.addEventListener('click', function(e){ e.stopPropagation(); open(m.hidden); });
    m.addEventListener('click', function(e){
      if(e.target.closest('[data-pm-close]')){ open(false); btn.focus(); return; }
      var gb = e.target.closest('[data-pm-g]'); if(gb){ q.value = ''; m.classList.remove('searching'); showGroup(gb.getAttribute('data-pm-g')); return; }
      var a = e.target.closest('a[data-path]'); if(!a) return;
      /* Remember it, sign in as the right role if needed, then go */
      var role = a.getAttribute('data-as') || '', mode = a.getAttribute('data-mode') || '', id = rid(a.getAttribute('data-path'), role, mode), rc = RI.store.get('pm.recent', []).filter(function(x){ return x !== id; });
      rc.unshift(id); RI.store.set('pm.recent', rc.slice(0, 4));
      var now = RI.session(), target = new URL(a.href, location.href), switched = role && (!now || now.role !== role);
      if(switched){ var r = ROLES.filter(function(x){ return x.role === role; })[0]; if(r) RI.store.set('session', {role:r.role, name:r.name, email:r.email, type:r.type, demo:true, at:Date.now()}); }
      if(mode && RI.mode() !== mode){ RI.store.set('mode', mode); switched = true; }
      open(false);
      if(target.pathname === location.pathname && target.search === location.search){ e.preventDefault(); if(location.hash === target.hash){ if(switched) location.reload(); return; } location.hash = target.hash; if(switched) location.reload(); }
    });
    q.addEventListener('input', search);
    /* Keyboard: Cmd or Ctrl K and / open it; arrows move through the screens; Enter opens */
    doc.addEventListener('keydown', function(e){
      var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)){ e.preventDefault(); open(m.hidden); return; }
      if(e.key === '/' && !typing && m.hidden){ e.preventDefault(); open(true); return; }
      if(m.hidden) return;
      if(e.key === 'Escape'){ e.preventDefault(); open(false); btn.focus(); return; }
      if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){
        var cards = [].slice.call(main.querySelectorAll('.pm-card')), i = cards.indexOf(doc.activeElement);
        if(!cards.length) return; e.preventDefault();
        var n = e.key === 'ArrowDown' ? (i < 0 ? 0 : Math.min(cards.length - 1, i + 1)) : (i <= 0 ? -1 : i - 1);
        if(n < 0) q.focus(); else { cards[n].focus(); cards[n].scrollIntoView({block:'nearest'}); }
      }
      if(e.key === 'Enter' && t === q){ var first = main.querySelector('.pm-card'); if(first){ e.preventDefault(); first.click(); } }
    });
  }
  var ROLES = [
    {role:'homeowner', name:'Jordan Lee', email:'homeowner@demo.ri', type:'Homeowner', d:'Three houses: one presentation, one priced, one in progress', icon:'house'},
    {role:'builder', name:'Avery Brooks', email:'builder@demo.ri', type:'Builder', d:'Six client houses, task lists, scope documents', icon:'hammer'},
    {role:'admin', name:'Sam (super admin)', email:'admin@demo.ri', type:'Admin', d:'Console: decisions, rules, rates, back-tests', icon:'console'}
  ];
  RI.ROLES = ROLES;
  RI.roleButtons = function(){
    return ROLES.map(function(r){ return '<button type="button" class="role-btn" data-demo-role="' + r.role + '"><span class="av">' + RI.icon(r.icon) + '</span><span><strong>' + r.type + '</strong><span>' + r.d + '</span></span>' + RI.icon('arrow','i-arrow') + '</button>'; }).join('');
  };
  RI.loginAs = function(role){
    var r = ROLES.filter(function(x){ return x.role === role; })[0]; if(!r) return;
    RI.store.set('session', {role:r.role, name:r.name, email:r.email, type:r.type, demo:true, at:Date.now()});
    RI.toast('Logged in with the sample ' + r.type.toLowerCase() + ' account.');
    var nx = role === 'admin' ? '' : RI.store.get('next', ''); RI.store.del('next');
    setTimeout(function(){
      var target = new URL(RI.url(role === 'admin' ? 'admin/' : 'app/') + (nx || ''), location.href);
      /* Already on that page (for example the app's login prompt): reload so the app starts signed in */
      if(target.pathname === location.pathname){ location.hash = target.hash; location.reload(); }
      else location.href = target.href;
    }, 450);
  };
  doc.addEventListener('click', function(e){
    var b = e.target.closest('[data-demo-role]'); if(b){ e.preventDefault(); RI.loginAs(b.getAttribute('data-demo-role')); }
  });
  function demoDialog(){
    var d = doc.getElementById('demo-dlg');
    if(!d){
      d = doc.createElement('dialog'); d.className = 'dlg'; d.id = 'demo-dlg'; d.setAttribute('aria-labelledby', 'demo-dlg-t');
      d.innerHTML = '<div class="dlg-head"><h2 id="demo-dlg-t">Team panel</h2><button class="icon-btn" type="button" data-dlg-close aria-label="Close">' + RI.icon('x') + '</button></div>' +
        '<div class="dlg-body"><div class="dlg-sec"><h3>Log in as</h3><div class="role-list">' + RI.roleButtons() + '</div><p class="xsmall muted">No password needed. The dashboards are built in the next phases; for now each opens a preview page.</p></div>' +
        '<div class="dlg-sec"><h3>Site state</h3>' + modeSeg(false) + '<p class="xsmall muted">Before launch, the main button is Join the waitlist and only the contacts Sam invites can sign up. <a href="' + RI.url('signup/?invite=demo-trial') + '">Open Sam\'s trial invite</a></p></div>' +
        '<div class="dlg-sec"><h3>Staff</h3><p class="xsmall muted">Sam invites staff from the console. <a href="' + RI.url('invite/?t=demo-staff') + '">Open a demo staff invite</a></p></div>' +
        '<div class="dlg-sec"><h3>Prices</h3><p class="xsmall muted">The prices in the business model (RI.OFFERS in data.js).</p>' +
          '<p class="xsmall muted">Detailed report $' + RI.OFFERS.price + ' · Pro $' + RI.OFFERS.pro.price + ' a month, ' + RI.OFFERS.pro.credits + ' houses, extra houses $' + RI.OFFERS.pro.extra + ' · price ready email ' + (RI.OFFERS.priceReadyEmail ? 'on' : 'off') + ' · reminder after ' + RI.OFFERS.reminderEmail.days + ' days ' + (RI.OFFERS.reminderEmail.on ? 'on' : 'off') + '</p></div>' +
        '<div class="dlg-sec"><h3>Funnel events</h3><div class="funnel-mini" id="funnel-mini"></div><p class="xsmall muted">Counted in this browser. The console\'s funnel view counts them on the server.</p></div>' +
        '<div class="dlg-sec"><h3>Demo data</h3><div class="cta-row"><button type="button" class="btn btn-secondary btn-sm" data-reset-demo>' + RI.icon('refresh','i-sm') + 'Reset demo data</button>' +
        (RI.session() ? '<button type="button" class="btn btn-secondary btn-sm" data-logout>Log out</button>' : '') + '</div><p class="xsmall muted">Accounts, waitlist entries and choices are kept in this browser only.</p></div></div>';
      doc.body.appendChild(d);
      d.addEventListener('click', function(e){ if(e.target === d || e.target.closest('[data-dlg-close]')) d.close(); });
    }
    var counts = {}; RI.store.get('events', []).forEach(function(e){ counts[e.e] = (counts[e.e] || 0) + 1; });
    d.querySelector('#funnel-mini').innerHTML = RI.FUNNEL.map(function(f){ return '<div><span>' + f[1] + '</span><b>' + (counts[f[0]] || 0) + '</b></div>'; }).join('');
    d.showModal(); requestAnimationFrame(syncAllSegs);
  }
  doc.addEventListener('click', function(e){
    if(e.target.closest('[data-open-demo]')){ e.preventDefault(); demoDialog(); }
    if(e.target.closest('[data-reset-demo]')){ RI.store.clearAll(); RI.toast('Demo data cleared.'); setTimeout(function(){ location.reload(); }, 600); }
    if(e.target.closest('[data-logout]')){ RI.store.del('session'); RI.toast('Logged out.'); setTimeout(function(){ location.href = RI.url(''); }, 500); }
  });

  /* ---------- Toast ---------- */
  RI.toast = function(msg, icon){
    var host = doc.querySelector('.toasts');
    if(!host){ host = doc.createElement('div'); host.className = 'toasts'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); doc.body.appendChild(host); }
    var t = doc.createElement('div'); t.className = 'toast'; t.innerHTML = RI.icon(icon || 'check') + '<span>' + RI.esc(msg) + '</span>';
    host.appendChild(t);
    setTimeout(function(){ t.classList.add('out'); setTimeout(function(){ t.remove(); }, 260); }, 3200);
  };

  /* ---------- Range lines: one scale per group, drawn once in view ---------- */
  RI.scaleOf = function(el){ var s = el.closest('[data-scale]'); var v = (el.getAttribute('data-scale') || (s && s.getAttribute('data-scale')) || '0,100').split(',').map(Number); return v; };
  RI.drawRange = function(el){
    var sc = RI.scaleOf(el), lo = +el.getAttribute('data-low'), hi = +el.getAttribute('data-high');
    var span = sc[1] - sc[0] || 1, l = Math.max(0, (lo - sc[0]) / span * 100), w = Math.max(.8, (hi - lo) / span * 100);
    if(!el.querySelector('.rl-track')){
      el.innerHTML = '<span class="rl-track"></span><span class="rl-bar"></span>';
      el.setAttribute('role', 'img');
    }
    var bar = el.querySelector('.rl-bar'); bar.style.left = l + '%'; bar.style.width = Math.min(w, 100 - l) + '%';
    var f = hi < 100 ? RI.moneyRate : RI.money;
    el.setAttribute('aria-label', 'Low ' + f(lo) + ', High ' + f(hi) + (el.classList.contains('partial') ? ', some items not confirmed yet' : ''));
  };
  var drawObs = 'IntersectionObserver' in window ? new IntersectionObserver(function(es){ es.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('drawn'); drawObs.unobserve(en.target); } }); }, {rootMargin:'0px 0px -8% 0px'}) : null;
  RI.initRanges = function(scope){
    (scope || doc).querySelectorAll('.rl[data-low]').forEach(function(el){
      RI.drawRange(el);
      if(el.closest('[data-hold-draw]')){ el.setAttribute('data-draw', ''); return; }
      if(!el.hasAttribute('data-draw') && !el.classList.contains('drawn')){
        el.setAttribute('data-draw', '');
        if(drawObs) drawObs.observe(el); else el.classList.add('drawn');
      }
    });
    (scope || doc).querySelectorAll('.axis[data-ticks]').forEach(function(ax){
      var sc = RI.scaleOf(ax), span = sc[1] - sc[0];
      ax.innerHTML = ax.getAttribute('data-ticks').split(',').map(Number).map(function(t){ return '<span style="left:' + ((t - sc[0]) / span * 100) + '%">' + (t === 0 ? '$0' : '$' + (t / 1000) + 'k') + '</span>'; }).join('');
    });
  };

  /* ---------- Reveal, used on a few blocks only ---------- */
  var revObs = 'IntersectionObserver' in window ? new IntersectionObserver(function(es){ es.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('in'); en.target.classList.remove('pre'); revObs.unobserve(en.target); } }); }, {rootMargin:'0px 0px -10% 0px'}) : null;
  function initReveal(){
    doc.querySelectorAll('.reveal,.steps').forEach(function(el){
      if(!revObs){ el.classList.add('in'); return; }
      if(el.classList.contains('steps')){
        el.classList.add('pre');
        el.querySelectorAll('li').forEach(function(li, i){ li.style.transitionDelay = (150 + i * 110) + 'ms'; });
      }
      revObs.observe(el);
    });
  }

  /* ---------- FAQ: smooth open and close ---------- */
  function initFaq(scope){
    (scope || doc).querySelectorAll('.faq details:not([data-bound])').forEach(function(d){
      d.setAttribute('data-bound', '');
      var s = d.querySelector('summary'), a = d.querySelector('.a'); if(!a) return;
      s.addEventListener('click', function(e){
        if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        e.preventDefault();
        if(d.open){
          a.style.overflow = 'hidden'; a.style.height = a.scrollHeight + 'px';
          requestAnimationFrame(function(){ a.style.transition = 'height 260ms cubic-bezier(.5,0,.75,0), opacity 200ms'; a.style.height = '0px'; a.style.opacity = '0'; });
          setTimeout(function(){ d.open = false; a.removeAttribute('style'); }, 270);
        } else {
          d.open = true; var h = a.scrollHeight; a.style.overflow = 'hidden'; a.style.height = '0px'; a.style.opacity = '0';
          requestAnimationFrame(function(){ a.style.transition = 'height 320ms cubic-bezier(.2,.7,.2,1), opacity 320ms'; a.style.height = h + 'px'; a.style.opacity = '1'; });
          setTimeout(function(){ a.removeAttribute('style'); }, 340);
        }
      });
    });
  }

  RI.initFaq = initFaq;

  /* ---------- Forms ---------- */
  RI.form = {
    emailOk:function(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); },
    setInvalid:function(input, msg){
      var f = input.closest('.field'); if(!f) return;
      var err = f.querySelector('.err');
      if(msg){ f.classList.add('invalid'); f.classList.remove('valid'); input.setAttribute('aria-invalid', 'true'); if(err) err.innerHTML = RI.icon('warn','i-sm') + '<span>' + RI.esc(msg) + '</span>'; }
      else { f.classList.remove('invalid'); input.removeAttribute('aria-invalid'); }
    },
    busy:function(btn, on, text){
      if(on){ btn.dataset.label = btn.innerHTML; btn.setAttribute('aria-busy', 'true'); btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span>' + (text || 'Working'); }
      else { btn.removeAttribute('aria-busy'); btn.disabled = false; if(btn.dataset.label) btn.innerHTML = btn.dataset.label; }
    },
    strength:function(pw){ var s = 0; if(pw.length >= 8) s++; if(/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++; if(/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s++; if(pw.length < 8) s = Math.min(s, 1); return pw ? s : 0; },
    /* Prototype only: a light obfuscation so demo passwords are not stored as typed. Not security. */
    hash:function(s){ var h = 5381; for(var i = 0; i < s.length; i++){ h = ((h << 5) + h + s.charCodeAt(i)) | 0; } return 'h' + (h >>> 0).toString(36); },
    /* Show or hide a password: an eye icon, crossed out while the text shows (user, Dec 12). What it does is in its
       label and tooltip. what: "password" by default; the AI model key field passes "key" */
    pwEye:function(b, shown, what){ what = what || 'password'; var t = (shown ? 'Hide ' : 'Show ') + what;
      b.innerHTML = RI.icon(shown ? 'eyeoff' : 'eye', 'i-sm'); b.classList.add('pw-eye'); b.setAttribute('aria-label', t); b.title = t; b.setAttribute('aria-pressed', String(shown)); },
    pwToggle:function(scope){
      (scope || doc).querySelectorAll('.pw-wrap button').forEach(function(b){
        RI.form.pwEye(b, false);
        b.addEventListener('click', function(){ var i = b.parentNode.querySelector('input'); var show = i.type === 'password'; i.type = show ? 'text' : 'password'; RI.form.pwEye(b, show); });
      });
    },
    params:function(){ var p = {}; location.search.replace(/^\?/, '').split('&').forEach(function(kv){ if(!kv) return; var a = kv.split('='); p[decodeURIComponent(a[0])] = decodeURIComponent((a[1] || '').replace(/\+/g, ' ')); }); return p; }
  };
  RI.users = {
    all:function(){ return RI.store.get('users', {}); },
    get:function(email){ return RI.users.all()[email.trim().toLowerCase()]; },
    put:function(u){ var a = RI.users.all(); a[u.email] = u; RI.store.set('users', a); }
  };

  /* ---------- How it works, at a glance: price ranges and presentation rows, read from the sample house ----------
     Range lines share one scale, Low at the left tick and High at the right, never a middle mark; partial is dashed */
  function fillGlance(){
    if(!RI.totals || !RI.SAMPLE) return;
    var T = {E:RI.totals('E'), S:RI.totals('S'), P:RI.totals('P')}, max = T.P.high * 1.04;
    var full = function(n){ return '$' + Math.round(n).toLocaleString('en-US'); };
    doc.querySelectorAll('[data-gv="ranges"]').forEach(function(el){
      el.innerHTML = [['E','Essential'],['S','Standard'],['P','Premium']].map(function(k){ var t = T[k[0]], on = k[0] === 'S';
        return '<div class="gv-r' + (on ? ' on' : '') + '"><span class="gv-rn">' + k[1] + '</span><span class="gv-rv">' + full(t.low) + ' <em>to</em> ' + full(t.high) + '</span><span class="gv-rl" aria-hidden="true"><span class="gv-rz' + (t.partial ? ' part' : '') + '" style="left:' + (t.low / max * 100) + '%;width:' + ((t.high - t.low) / max * 100) + '%"></span></span></div>'; }).join('');
    });
    /* Step 3 on the home page: the price card for one house. The three goals on one scale, and what is left out
       of the total named in plain words (DESIGN.md 8.4). From the sample house only.
       The range lines stay dashed (user, Dec 14: keep the old line look after the home page went fully priced). */
    doc.querySelectorAll('[data-gv="price"]').forEach(function(el){
      var S = RI.SAMPLE, m = 0, u = 0;
      S.rooms.forEach(function(r){ r.items.forEach(function(it){ if(it.state === 'measure') m++; else if(it.state === 'unverified') u++; }); });
      var ph = (S.facts.filter(function(f){ return f[0] === 'Photos'; })[0] || [])[1] || '';
      var parts = []; if(m) parts.push(m + ' need' + (m === 1 ? 's' : '') + ' measurement'); if(u) parts.push(u + ' unverified');
      el.innerHTML = '<div class="gp-head"><img src="' + RI.img(S.img) + '" alt=""><span class="gp-t"><b>' + RI.esc(S.street) + '</b><small>' + RI.esc(ph ? ph.replace(/^(\d+),? in /, '$1 photos in ') : '') + '</small></span>' + (m + u ? '<span class="state state-partial">' + (m + u) + ' not confirmed yet</span>' : '') + '</div>' +
        '<div class="gp-rows">' + RI.PACKAGES.map(function(p){ var t = T[p.key], on = p.key === 'S';
          return '<div class="gp-r' + (on ? ' on' : '') + '"><span class="gp-n"><b>' + p.name + '</b><small>' + p.goal + '</small></span><span class="gp-v">' + full(t.low) + ' <em>to</em> ' + full(t.high) + '</span>' +
            '<span class="gv-rl gp-l"><span class="gv-rz part" style="left:' + (t.low / max * 100) + '%;width:' + ((t.high - t.low) / max * 100) + '%"></span></span></div>';
        }).join('') + '</div>' +
        (parts.length ? '<p class="gp-unk">' + RI.icon('info','i-sm') + '<span><b>' + (m + u) + ' item' + (m + u === 1 ? '' : 's') + '</b> left out of the total: ' + parts.join(', ') + '.</span></p>' : '');
    });
    var items = (RI.SAMPLE.rooms[0] || {}).items || [], item = function(id){ return items.filter(function(x){ return x.id === id; })[0]; };
    doc.querySelectorAll('[data-gv="pres"]').forEach(function(el){
      el.innerHTML = [['k1','cabinet-run.jpg','Cabinets'],['k2','kitchen-dated-wide.jpg','Countertop'],['k5','wood-floor.jpg','Kitchen floor']].map(function(r){
        var it = item(r[0]); if(!it) return ''; var sp = it.pk.S, hold = it.state === 'measure' || it.state === 'unverified';
        return '<div class="gv-row"><img src="' + RI.img(r[1]) + '" alt=""><span><b>' + r[2] + '</b><small>' + RI.esc(sp[0].split(',')[0]) + '</small></span>' + (hold ? '<span class="v hold">' + (it.state === 'measure' ? 'Needs measurement' : 'Unverified') + '</span>' : '<span class="v">' + full(sp[1]) + ' to ' + full(sp[2]) + '</span>') + '</div>'; }).join('');
    });
  }

  /* ---------- Boot ---------- */
  function boot(){
    renderProtoBar(); renderHeader(); renderFocusHeader(); renderFooter();
    fillPlanText(); fillGlance(); fillIcons(); applyCtas(); RI.initRanges(); initReveal(); initFaq();
    syncAllSegs(); window.addEventListener('resize', syncAllSegs);
    if(doc.fonts && doc.fonts.ready) doc.fonts.ready.then(syncAllSegs);
    if(!/^(app|admin)$/.test(PAGE)) RI.track('page_view', {page:PAGE});
    doc.dispatchEvent(new CustomEvent('ri:ready'));
  }
  if(doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})();
