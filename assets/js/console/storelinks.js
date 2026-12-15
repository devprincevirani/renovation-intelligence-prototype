/* Shopping > Store links (affiliate commerce brief v1.0, user, Dec 12, 2026). ?v=3 only: the signed SOW defers affiliate
   purchasing (DEF-07). Design approved in mockups/store-links. RI picks the product; a store link only says where to buy
   it. A link never changes a price, a package, the scope or a published estimate, so it saves straight away (audit log),
   with no draft. Five tabs: Links, To match, Stores, Clicks and sales, Disclosure. Data: con.storelinks (RI.STORE_SEED
   in data.js), clicks from the homeowner app: con.storeclicks. */
(function(){
  var RI = window.RI, C = RI.Con, doc = document, esc = RI.esc;
  if(!RI.v3 || !C) return;
  var I = function(n, c){ return RI.icon(n, c || 'i-sm'); };
  /* the menu's bag icon (the shared icon set has none) */
  var baseIcon = RI.icon; RI.icon = function(n, c){ return n === 'bag' ? '<svg class="i ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7.5h14l-1.2 11a1.5 1.5 0 01-1.5 1.3H7.7a1.5 1.5 0 01-1.5-1.3z"/><path d="M9 7.5V6a3 3 0 016 0v1.5"/></svg>' : baseIcon(n, c); };
  var BAG = '<svg class="i i-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7.5h14l-1.2 11a1.5 1.5 0 01-1.5 1.3H7.7a1.5 1.5 0 01-1.5-1.3z"/><path d="M9 7.5V6a3 3 0 016 0v1.5"/></svg>';
  var EXT = '<svg class="i i-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4.5h5.5V10M19.5 4.5L11 13"/><path d="M17 14v4.5a1 1 0 01-1 1H5.5a1 1 0 01-1-1V8a1 1 0 011-1H10"/></svg>';
  var HIST = '<svg class="i i-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 102.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9M12 8v4.5l3 1.5"/></svg>';

  /* ---------- data ---------- */
  function data(){ var d = C.get('storelinks', null); if(!d || !d.v){ d = RI.STORE_SEED(); C.set('storelinks', d); return d; } return RI.storeData(); } /* RI.storeData runs the demo API sync */
  function save(d){ C.set('storelinks', d); }
  function who(){ var m = C.me(); return (m && m.name) || 'Sam'; }
  function today(){ return new Date().toISOString().slice(0, 10); }
  function day(iso){ return iso ? new Date(String(iso).length > 10 ? iso : iso + 'T12:00:00').toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}) : ''; }
  function dayTime(iso){ return !iso ? '' : String(iso).length > 10 ? day(iso) + ', ' + new Date(iso).toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'}) : day(iso); }
  function ago(iso){ var m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 6e4)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : day(iso); }
  function note(o, text){ (o.hist = o.hist || []).unshift([today(), text, who()]); }
  function lib(){ return RI.libraryProducts(); }
  function prodOf(l){ var p = RI.storeProduct(RI.storeKey(l)); if(p) return p;
    var e = l.pid && (RI.PRODUCT_MORE || []).filter(function(x){ return x[0] === l.pid; })[0]; /* seeded product not in this browser's library: keep its name */
    if(e) return {key:e[0], id:e[0], name:e[3], item:e[1], tier:e[2], price:e[4], img:e[6], lib:true};
    return {key:l.pname, name:l.pname || l.pid || '', item:l.item, tier:'', price:null, img:null, lib:false}; }
  function stateOf(d, l){ return RI.storeState(d, l, prodOf(l).item || l.item); }
  function recorded(){ return C.get('storeclicks', []) || []; }
  function clicksOf(l){ return (l.clicks || 0) + recorded().filter(function(c){ return c.link === l.id; }).length; }
  var NEED = {stale:1, broken:1, match:1, nofit:1};
  C.storeNeed = function(){ var d = data(); return d.links.filter(function(l){ return NEED[stateOf(d, l).s]; }).length; };
  function money(v){ return '$' + (+v).toLocaleString('en-US', {minimumFractionDigits:v % 1 ? 2 : 0, maximumFractionDigits:2}); }
  function money2(v){ return '$' + (+v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function mark(st, sm){ return RI.storeMark(st, sm); }
  function photo(p){ return p.img ? '<img src="' + RI.img(p.img) + '" alt="" loading="lazy">' : I('tag', 'i'); }
  var TN = {E:'Essential', S:'Standard', P:'Premium'};
  function canEdit(){ return C.can('storelinks.edit'); }
  function idLabel(st){ return st ? st.idLabel : 'Store ID'; }
  /* read the store's product ID from a product page link */
  function readId(url, st){
    var m = st && st.id === 'amz' ? /\/dp\/([A-Z0-9]{6,})/i.exec(url || '') : /\/p\/(?:[^/]*\/)?([0-9A-Z-]{4,})\/?$/i.exec(url || '');
    return m ? m[1] : '';
  }

  /* ---------- status of one link, in words and an icon (never colour alone) ---------- */
  function status(x, l){
    var s = x.s;
    if(s === 'live') return '<span class="sl-st ok"><i class="sl-dot" aria-hidden="true"></i>Live</span><small>' + (x.out ? (x.store.oos === 'hide' ? 'Out of stock: hidden' : 'Out of stock: no Buy button') : 'Homeowners see it') + '</small>';
    if(s === 'stale') return '<span class="sl-st warn">' + I('clock') + 'Price too old</span><small>Shown without a price. <button type="button" class="linkbtn sl-fix" data-edit="' + l.id + '">Update price</button></small>';
    if(s === 'broken') return '<span class="sl-st bad">' + I('warn') + 'Link not working</span><small>Hidden since ' + day(l.broken) + '. <button type="button" class="linkbtn sl-fix" data-edit="' + l.id + '">Fix link</button></small>';
    if(s === 'match') return '<span class="sl-st warn">' + I('info') + 'Check the match</span><small>Off until checked. <button type="button" class="linkbtn sl-fix" data-edit="' + l.id + '">Check now</button></small>';
    if(s === 'nofit') return '<span class="sl-st bad">' + I('x') + 'Does not fit</span><small>' + esc(x.fit.fails.join(', ')) + ' does not fit the job. <button type="button" class="linkbtn sl-fix" data-edit="' + l.id + '">See why</button></small>';
    if(s === 'inelig') return '<span class="sl-st off">' + I('minus') + 'Not eligible</span><small>The store does not pay on this product. Hidden.</small>';
    if(s === 'storeoff') return '<span class="sl-st off">' + I('minus') + 'Store off</span><small>All ' + esc(x.store ? x.store.name : '') + ' links are hidden</small>';
    return '<span class="sl-st off">' + I('minus') + 'Off</span><small>Turned off' + (l.offBy ? ' by ' + esc(l.offBy) : '') + '</small>';
  }
  function canSwitch(s){ return s === 'live' || s === 'stale' || s === 'off'; }

  /* ---------- page ---------- */
  var F = {show:'all', q:'', store:'all', sort:'need'};
  function render(view, tab){
    var d = data(), ed = canEdit();
    tab = ['links', 'match', 'stores', 'sales', 'disclosure'].indexOf(tab) > -1 ? tab : 'links';
    var tabs = [['links', 'Links', d.links.length], ['match', 'To match', d.match.length], ['stores', 'Stores', d.stores.length], ['sales', 'Clicks and sales'], ['disclosure', 'Disclosure']];
    var body = '<nav class="sl-tabs" aria-label="Store links"><div class="c-seg" role="tablist">' + tabs.map(function(t){ return '<a role="tab" href="#/store-links/' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + (t[2] != null ? '<span class="n">' + t[2] + '</span>' : '') + '</a>'; }).join('') + '</div></nav>' +
      '<div id="sl-tab">' + ({links:linksTab, match:matchTab, stores:storesTab, sales:salesTab, disclosure:discTab})[tab](d) + '</div>';
    view.innerHTML = C.page({kicker:'Shopping', title:'Store links', sub:'Where homeowners can buy the products in their estimate. RI picks the product; a store link only says where to buy it. A link never changes a price, a package or the scope.',
      actions:(C.can('storelinks.view') ? '<button type="button" class="btn btn-secondary" id="sl-exp">' + I('download') + 'Export CSV</button>' : '') + (ed ? '<button type="button" class="btn btn-secondary" id="sl-imp">' + I('upload') + 'Import CSV</button><button type="button" class="btn btn-primary" id="sl-add">' + I('plus') + 'Add store link</button>' : ''),
      body:body});
    RI.fillIcons(view);
    bind(view, tab);
  }
  function rerender(){ var v = doc.getElementById('view'); if(v && /^#\/store-links/.test(location.hash)) render(v, (location.hash.split('/')[2] || 'links')); }   /* not on Products, where the drawer also opens */

  /* ---------- Links ---------- */
  /* ---------- Health: four tiles (Dec 14, option M from mockups/store-links/health-more) ---------- */
  function hDaily(total, seed){ /* SAMPLE clicks per day for 30 days that add up to the store's real total (the sample has 30-day totals only) */
    var w = [], i, sum = 0; for(i = 0; i < 30; i++){ var dw = new Date(Date.now() - (29 - i) * 864e5).getDay(); var v = 1 + .45 * Math.sin(i * .55 + seed) + .3 * Math.sin(i * 1.7 + seed * 2) + (dw === 0 || dw === 6 ? .5 : 0) + i * .015; w.push(Math.max(v, .15)); sum += w[i]; }
    var out = w.map(function(x){ return Math.floor(total * x / sum); }), left = total - out.reduce(function(a, b){ return a + b; }, 0);
    var order = w.map(function(x, j){ return [total * x / sum - out[j], j]; }).sort(function(a, b){ return b[0] - a[0]; }); for(i = 0; i < left; i++) out[order[i % 30][1]]++; return out; }
  function healthTiles(d){
    var rows = d.links.map(function(l){ return stateOf(d, l); }), cnt = function(s){ return rows.filter(function(x){ return x.s === s; }).length; };
    var tot = rows.length, live = cnt('live') + cnt('stale'), need = cnt('stale') + cnt('broken') + cnt('match') + cnt('nofit');
    var PROB = [['stale', 'Price too old', '#C99A3B'], ['broken', 'Link not working', '#B4473A'], ['match', 'Model to check', '#B4473A'], ['nofit', 'Does not fit', '#B4473A']].filter(function(p){ return cnt(p[0]); });
    var SC = ['#2A6FA8', '#B97A3F'], stores = d.stores.map(function(s, i){ var ls = d.links.filter(function(l){ return l.store === s.id; });
      return {s:s, color:SC[i % 2], clicks:ls.reduce(function(a, l){ return a + clicksOf(l); }, 0), orders:(((d.report || {}).comm || {})[s.id] || {}).orders || 0}; });
    var shown = d.links.reduce(function(a, l){ return a + (l.shown || 0); }, 0), clicks = stores.reduce(function(a, s){ return a + s.clicks; }, 0), orders = stores.reduce(function(a, s){ return a + s.orders; }, 0);
    var daily = stores.map(function(s, i){ return hDaily(s.clicks, i * 1.9 + .4); }), totals = daily[0] ? daily[0].map(function(_, i){ return daily.reduce(function(a, v){ return a + v[i]; }, 0); }) : [];
    var mxv = Math.max.apply(null, totals.concat([1])), R = 30, C2 = 2 * Math.PI * R, nf = function(n){ return n.toLocaleString('en-US'); };
    var spark = totals.length > 1 ? '<svg viewBox="0 0 100 30" preserveAspectRatio="none" class="hc-spark" role="img" aria-label="Clicks per day, sample data"><title>Clicks per day (sample data)</title><polyline points="' + totals.map(function(n, i){ return (100 * i / (totals.length - 1)).toFixed(1) + ',' + (28 - 26 * n / mxv).toFixed(1); }).join(' ') + '" fill="none" stroke="#2A6FA8" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' : '';
    return '<section class="hc-tiles" aria-label="Store links health">' +
      '<div class="hc-tile"><small>Live links</small><div class="hc-gauge"><svg viewBox="0 0 80 80" width="72" height="72" role="img" aria-label="' + live + ' of ' + tot + ' links live"><circle r="' + R + '" cx="40" cy="40" fill="none" stroke="var(--sunken)" stroke-width="9"/>' + (live ? '<circle r="' + R + '" cx="40" cy="40" fill="none" stroke="#2E8549" stroke-width="9" stroke-dasharray="' + (C2 * live / Math.max(tot, 1)).toFixed(1) + ' ' + C2.toFixed(1) + '" stroke-linecap="round" transform="rotate(-90 40 40)"/>' : '') + '</svg><span><b>' + live + '</b>of ' + tot + '</span></div></div>' +
      '<button type="button" class="hc-tile hc-tneed" data-show="need" aria-label="Need a look: ' + need + '. Show them"><small>Need a look</small><b class="hc-big' + (need ? '' : ' ok') + '">' + need + '</b>' +
        (need ? '<span class="hc-seg" aria-hidden="true">' + PROB.map(function(p){ return '<i style="flex:' + cnt(p[0]) + ';background:' + p[2] + '" title="' + p[1] + ': ' + cnt(p[0]) + '"></i>'; }).join('') + '</span><span class="hc-tl">' + PROB.map(function(p){ return p[1] + ' ' + cnt(p[0]); }).join(' · ') + '</span>' : '<span class="hc-tl">Nothing waiting</span>') + '</button>' +
      '<div class="hc-tile"><small>Clicks, 30 days</small><b class="hc-big">' + nf(clicks) + '</b>' + spark + '<span class="hc-tl">' + (shown ? (100 * clicks / shown).toFixed(1) : '0') + '% of ' + nf(shown) + ' shown</span></div>' +
      '<div class="hc-tile"><small>Orders</small><b class="hc-big">' + orders + '</b><span class="hc-ob" aria-hidden="true">' + stores.map(function(s){ return '<span><i style="width:' + Math.round(100 * s.orders / Math.max(orders, 1)) + '%;background:' + s.color + '"></i></span>'; }).join('') + '</span><span class="hc-tl">' + stores.map(function(s){ return esc(s.s.name) + ' ' + s.orders; }).join(' · ') + '</span></div>' +
      '</section>';
  }
  function linksTab(d){
    var st = d.links.map(function(l){ return stateOf(d, l); }), live = st.filter(function(x){ return x.s === 'live' || x.s === 'stale'; }).length;
    var cnt = function(s){ return st.filter(function(x){ return x.s === s; }).length; }, need = cnt('stale') + cnt('broken') + cnt('match') + cnt('nofit');
    var keys = {}; d.links.forEach(function(l){ keys[RI.storeKey(l)] = 1; });
    var liveKeys = {}; d.links.forEach(function(l, i){ if(st[i].s === 'live' || st[i].s === 'stale') liveKeys[RI.storeKey(l)] = 1; });
    var noLink = lib().filter(function(p){ return !keys[p.id]; });
    var shown = d.links.reduce(function(a, l){ return a + (l.shown || 0); }, 0), clicks = d.links.reduce(function(a, l){ return a + clicksOf(l); }, 0);
    var health = '<section class="lh" aria-label="Store links health"><header class="lh-h"><b>Store links health</b><span>' + d.links.length + ' links on ' + Object.keys(keys).length + ' products · ' + d.stores.length + ' stores</span></header><div class="lh-cols">' +
      '<div class="lh-c"><p class="lh-k">Live for homeowners</p><p class="lh-big"><b>' + live + '</b> of ' + d.links.length + ' links</p><span class="sl-bar"><i style="width:' + Math.round(100 * live / Math.max(1, d.links.length)) + '%"></i></span><p class="lh-sub">On ' + Object.keys(liveKeys).length + ' products. These show a Buy button.</p></div>' +
      '<div class="lh-c' + (need ? ' sl-warnc' : '') + '"><p class="lh-k">Need a look</p><p class="lh-big"><b>' + need + '</b> ' + (need === 1 ? 'link' : 'links') + '</p><ul class="sl-need">' +
        (cnt('stale') ? '<li>' + I('clock') + '<span><b>' + cnt('stale') + '</b> ' + (cnt('stale') === 1 ? 'price' : 'prices') + ' too old</span><em>shown without a price</em></li>' : '') +
        (cnt('broken') ? '<li>' + I('warn') + '<span><b>' + cnt('broken') + '</b> link not working</span><em>hidden</em></li>' : '') +
        (cnt('match') ? '<li>' + I('info') + '<span><b>' + cnt('match') + '</b> match to check</span><em>off until checked</em></li>' : '') +
        (cnt('nofit') ? '<li>' + I('x') + '<span><b>' + cnt('nofit') + '</b> does not fit</span><em>never shown</em></li>' : '') +
        (need ? '' : '<li>' + I('check') + '<span>Nothing waiting</span></li>') + '</ul></div>' +
      '<div class="lh-c"><p class="lh-k">Clicks, last 30 days</p><p class="lh-big"><b>' + clicks.toLocaleString('en-US') + '</b> clicks to stores</p><p class="lh-sub">' + shown.toLocaleString('en-US') + ' times shown · ' + (shown ? (100 * clicks / shown).toFixed(1) : '0') + '% clicked</p><p class="sl-priv">' + I('shield') + 'No names, emails or addresses go to stores.</p></div>' +
      '</div></section>';
    health = healthTiles(d); /* Dec 14: four tiles replace the three-column panel */
    var chips = [['all', 'All links', d.links.length], ['live', 'Live', live], ['need', 'Need a look', need], ['off', 'Off', cnt('off') + cnt('inelig') + cnt('storeoff')], ['nolink', 'Products with no link', noLink.length]];
    var bar = '<div class="pl-bar"><div class="pl-chips" role="radiogroup" aria-label="Show">' + chips.map(function(c){ return '<button type="button" role="radio" data-show="' + c[0] + '" aria-checked="' + (F.show === c[0]) + '">' + c[1] + ' <span class="pl-tn">' + c[2] + '</span></button>'; }).join('') + '</div>' +
      '<div class="pl-right">' + C.search('sl-q', 'Search products or store IDs', F.q) +
      '<label class="c-select"><span class="sr">Store</span><select id="sl-st"><option value="all">All stores</option>' + d.stores.map(function(s){ return '<option value="' + s.id + '"' + (F.store === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="c-select"><span class="sr">Sort</span><select id="sl-so"><option value="need"' + (F.sort === 'need' ? ' selected' : '') + '>Need a look first</option><option value="clicks"' + (F.sort === 'clicks' ? ' selected' : '') + '>Most clicked</option><option value="name"' + (F.sort === 'name' ? ' selected' : '') + '>Product name</option></select></label></div></div>';
    return health + bar + '<div id="sl-list">' + listHtml(d) + '</div>';
  }
  function listHtml(d){
    var q = F.q.trim().toLowerCase();
    if(F.show === 'nolink'){
      var keys = {}; d.links.forEach(function(l){ keys[RI.storeKey(l)] = 1; });
      var ps = lib().filter(function(p){ return !keys[p.id] && (!q || (p.name + ' ' + p.item).toLowerCase().indexOf(q) > -1); });
      return '<p class="sl-count">' + ps.length + ' products with no store link</p><div class="sl-list">' + ps.slice(0, 40).map(function(p){
        return '<article class="sl-p"><header class="sl-ph"><span class="sl-img">' + photo(p) + '</span><div class="sl-pt"><p class="sl-it">' + esc(p.item) + ' · ' + (TN[p.tier] || '') + '</p><h3>' + esc(p.name) + '</h3></div><div class="sl-pp"><b>' + money(p.price) + '</b><small>RI price, ' + esc(p.per || 'each') + '</small></div>' +
          (canEdit() ? '<button type="button" class="al-ibtn sl-addp" data-add="' + p.id + '" data-hint="Add store link" aria-label="Add store link for ' + esc(p.name) + '">' + I('plus') + '</button>' : '') + '</header>' +
          '<p class="sl-none">' + BAG + '<span><b>No store link yet.</b> Homeowners see this product without a Buy button.</span></p></article>'; }).join('') + '</div>' + (ps.length > 40 ? '<p class="sl-count">Showing 40 of ' + ps.length + '. Search to find the rest.</p>' : '');
    }
    var groups = {}, order = [];
    d.links.forEach(function(l){
      var x = stateOf(d, l), p = prodOf(l);
      if(F.store !== 'all' && l.store !== F.store) return;
      if(F.show === 'live' && !(x.s === 'live' || x.s === 'stale')) return;
      if(F.show === 'need' && !NEED[x.s]) return;
      if(F.show === 'off' && !(x.s === 'off' || x.s === 'inelig' || x.s === 'storeoff')) return;
      if(q && (p.name + ' ' + (p.item || '') + ' ' + l.sid + ' ' + (l.model || '')).toLowerCase().indexOf(q) < 0) return;
      var k = RI.storeKey(l); if(!groups[k]){ groups[k] = {p:p, rows:[]}; order.push(k); } groups[k].rows.push({l:l, x:x});
    });
    var score = function(g){ return g.rows.some(function(r){ return NEED[r.x.s]; }) ? 0 : 1; };
    order.sort(function(a, b){ var A = groups[a], B = groups[b];
      if(F.sort === 'name') return A.p.name.localeCompare(B.p.name);
      if(F.sort === 'clicks') return B.rows.reduce(function(s, r){ return s + clicksOf(r.l); }, 0) - A.rows.reduce(function(s, r){ return s + clicksOf(r.l); }, 0);
      return score(A) - score(B); });
    if(!order.length) return '<div class="c-empty">' + I('info', 'i') + '<p>No store links match. Clear the search or pick another filter.</p></div>';
    return '<p class="sl-count">' + order.length + (order.length === 1 ? ' product' : ' products') + '</p><div class="sl-list">' + order.map(function(k){ return card(d, groups[k]); }).join('') + '</div>';
  }
  function card(d, g){
    var p = g.p, sp = d.specs[p.key] || {}, nd = d.needs[p.item] || null;
    var specLine = Object.keys(sp).filter(function(k){ return k !== 'model'; }).map(function(k){ return esc(sp[k]); }).join(' · ');
    return '<article class="sl-p" aria-label="' + esc(p.name) + '"><header class="sl-ph"><span class="sl-img">' + photo(p) + '</span>' +
      '<div class="sl-pt"><p class="sl-it">' + esc(p.item || '') + (p.tier ? ' · ' + TN[p.tier] : p.lib ? '' : ' · Sample house product') + '</p><h3>' + esc(p.name) + '</h3>' +
      '<p class="sl-meta">' + (sp.model ? '<span>Sample Co. · Model <code>' + esc(sp.model) + '</code></span>' : '') + (nd ? '<span class="sl-fit">' + I('check') + 'Fits ' + esc(nd.job) + '</span>' : '') + '</p>' + (specLine ? '<p class="sl-specs">' + specLine + '</p>' : '') + '</div>' +
      (p.price != null ? '<div class="sl-pp"><b>' + money(p.price) + '</b><small>RI price, ' + esc(p.per || 'each') + '</small></div>' : '<div class="sl-pp"></div>') +
      (canEdit() ? '<button type="button" class="al-ibtn sl-addp" data-add="' + esc(p.key) + '" data-hint="Add store link" aria-label="Add store link for ' + esc(p.name) + '">' + I('plus') + '</button>' : '') + '</header>' +
      '<div class="sl-os" role="table" aria-label="Store links for ' + esc(p.name) + '"><div class="sl-oh" role="row"><span role="columnheader">Store</span><span role="columnheader">Store price</span><span role="columnheader">Stock</span><span role="columnheader">Status</span><span role="columnheader">Last 30 days</span><span role="columnheader">On</span><span role="columnheader"><span class="sr">Actions</span></span></div>' +
      g.rows.map(function(r){ return row(d, r.l, r.x); }).join('') + '</div></article>';
  }
  function row(d, l, x){
    var st = x.store, on = l.on && canSwitch(x.s), dis = !canSwitch(x.s) || !canEdit();
    var price = x.api ? '<b class="muted">From ' + esc(st.name) + '</b><small>API not connected</small>' : l.price == null ? '<b class="muted">No price</b><small>' + (l.checked ? 'Last checked ' + day(l.checked) : 'Not checked') + '</small>' :
      '<b' + (x.stale ? ' class="sl-strike"' : '') + '>' + money(l.price) + '<em class="sl-cur">' + esc(l.cur || 'USD') + '</em></b><small' + (x.stale ? ' class="warn"' : '') + '>' + RI.storeAgeText(x.age).replace(/^c/, 'C') + (RI.storeApiLive(st) ? ' · API' : '') + '</small>';
    var stock = x.api ? 'From ' + esc(st.name) : {in:'In stock', out:'Out of stock', unknown:'Not known'}[l.stock] || 'Not known';
    return '<div class="sl-o sl-o-' + x.s + '" role="row">' +
      '<div class="sl-c sl-cs" role="cell">' + mark(st) + '<span><b>' + esc(st ? st.name : l.store) + '</b><small>' + idLabel(st) + ' <code>' + esc(l.sid) + '</code></small></span></div>' +
      '<div class="sl-c sl-cp" role="cell">' + price + '</div>' +
      '<div class="sl-c sl-ck" role="cell"><span class="sl-stock' + (l.stock === 'out' ? ' out' : '') + '">' + stock + '</span></div>' +
      '<div class="sl-c sl-cst" role="cell">' + status(x, l) + '</div>' +
      '<div class="sl-c sl-cc" role="cell"><span><b>' + clicksOf(l) + '</b><small>clicks</small></span><span class="sl-shown">' + (st && st.count ? (l.shown || 0).toLocaleString('en-US') + ' shown' : 'Shown not counted') + '</span></div>' +
      '<div class="sl-c sl-ct" role="cell"><label class="switch" title="' + (dis && canEdit() ? 'Fix the status first' : 'Show to homeowners') + '"><input type="checkbox" data-on="' + l.id + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + ' aria-label="Show this ' + esc(st ? st.name : '') + ' link to homeowners"><span class="track"></span></label></div>' +
      '<div class="sl-c sl-ca" role="cell"><a class="icon-btn" href="' + esc(st ? RI.storeUrl(l, st, '') : '#') + '" target="_blank" rel="noopener sponsored" aria-label="Open on ' + esc(st ? st.name : '') + '" title="Open the store page">' + EXT + '</a>' +
        (canEdit() ? '<button type="button" class="icon-btn" data-edit="' + l.id + '" aria-label="Edit this link" title="Edit">' + I('pencil') + '</button>' : '') + '</div></div>';
  }

  /* ---------- the add or edit drawer: product, store, store page, price, can it show ---------- */
  C.storeLinkDrawer = function(o){
    o = o || {}; var d = data(), l = o.id ? d.links.filter(function(x){ return x.id === o.id; })[0] : null, isNew = !l;
    var a = l ? JSON.parse(JSON.stringify(l)) : {id:'L' + Date.now().toString(36), pid:o.key && RI.storeProduct(o.key) ? o.key : '', pname:o.key && !RI.storeProduct(o.key) ? o.key : '', item:o.item || '', store:o.store || d.stores[0].id, sid:o.sid || '', model:o.model || '', price:o.price != null ? o.price : null, cur:'USD', checked:today(), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0};
    if(l && !a.aff){ var st0 = RI.storeById(d, a.store); if(st0 && a.sid) a.aff = RI.storeUrl(Object.assign({}, a, {aff:''}), st0, ''); }
    var products = lib().slice().sort(function(x, y){ return (x.item + x.name).localeCompare(y.item + y.name); }), items = {};
    products.forEach(function(p){ (items[p.item] = items[p.item] || []).push(p); });
    var pick = '<label class="c-select sl-pick"><span class="sr">Product</span><select id="ld-p"><option value="">Pick a product from the library</option>' +
      (a.pname ? '<option value="' + esc(a.pname) + '" selected>' + esc(a.pname) + ' (sample house)</option>' : '') +
      Object.keys(items).sort().map(function(it){ return '<optgroup label="' + esc(it) + '">' + items[it].map(function(p){ return '<option value="' + p.id + '"' + (a.pid === p.id ? ' selected' : '') + '>' + esc(p.name) + ' · ' + (TN[p.tier] || '') + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></label>';
    var dlg = C.dialog(isNew ? 'Add a store link' : 'Edit store link', '<div class="ax-scroll sl-db" id="ld">' +
      '<section class="sl-sec"><h3 class="sl-h">1. The product</h3>' + pick + '<div id="ld-prod"></div><p class="sl-help">Only products that fit an assembly can get a store link. The product decides the fit; the store only sells it.</p></section>' +
      '<section class="sl-sec"><h3 class="sl-h">2. The store</h3><div class="seg-pick sl-storepick" role="radiogroup" aria-label="Store">' + d.stores.map(function(s){ return '<label><input type="radio" name="ld-st" value="' + s.id + '"' + (a.store === s.id ? ' checked' : '') + '><span>' + mark(s, 1) + esc(s.name) + '</span></label>'; }).join('') + '</div><p class="sl-help" id="ld-sth"></p></section>' +
      '<section class="sl-sec"><h3 class="sl-h">3. The store page</h3>' +
        '<div class="field"><label for="ld-url" id="ld-url-l">Product page</label><div class="sl-urlrow"><input class="input" id="ld-url" type="url" value="' + esc(a.url || '') + '" placeholder="Paste the product page link"><a class="btn btn-secondary" id="ld-open" href="#" target="_blank" rel="noopener">' + EXT + 'Open</a></div><span class="err"></span></div>' +
        '<div class="sl-4"><div class="field"><label for="ld-sid" id="ld-sid-l">Store ID</label><input class="input" id="ld-sid" value="' + esc(a.sid) + '"><span class="err"></span></div><div class="field"><label for="ld-model">Model on the store page</label><input class="input" id="ld-model" value="' + esc(a.model || '') + '"></div></div>' +
        '<div class="field"><label for="ld-aff">Approved affiliate link <span class="opt">(what homeowners open)</span></label><input class="input" id="ld-aff" type="url" value="' + esc(a.aff || '') + '" placeholder="Paste the approved link" aria-describedby="ld-affh ld-affc"><span class="help" id="ld-affh"></span><div class="sl-affchk" id="ld-affc" aria-live="polite"></div><span class="err"></span></div>' +
        '<div id="ld-fit"></div></section>' +
      '<section class="sl-sec"><h3 class="sl-h">4. Price and stock <span class="opt" id="ld-prt">(optional)</span></h3><div class="sl-4">' +
        '<div class="field"><label for="ld-pr">Store price</label><div class="sl-pre"><span class="sl-dol">$</span><input class="input" id="ld-pr" inputmode="decimal" value="' + (a.price != null ? a.price : '') + '"></div></div>' +
        '<div class="field"><label for="ld-cur">Currency</label><select class="select" id="ld-cur"><option' + (a.cur === 'USD' ? ' selected' : '') + '>USD</option><option' + (a.cur === 'CAD' ? ' selected' : '') + '>CAD</option></select></div>' +
        '<div class="field"><label for="ld-ck">Checked on <span class="opt">(set for you)</span></label><input class="input sl-ro" id="ld-ck" readonly value="' + (!isNew && a.checked ? day(a.checked) : 'Set when you save') + '"></div>' +
        '<div class="field"><label for="ld-sk">Stock</label><select class="select" id="ld-sk"><option value="api" hidden>From the store</option><option value="in"' + (a.stock === 'in' ? ' selected' : '') + '>In stock</option><option value="out"' + (a.stock === 'out' ? ' selected' : '') + '>Out of stock</option><option value="unknown"' + (a.stock === 'unknown' ? ' selected' : '') + '>Not known</option></select></div></div>' +
        '<p class="sl-help" id="ld-prh"></p></section>' +
      '<section class="sl-sec"><h3 class="sl-h">5. Can it show?</h3><div class="field"><label for="ld-el">Eligibility</label><select class="select" id="ld-el"><option value="yes"' + (a.elig === 'yes' ? ' selected' : '') + '>Eligible: the store pays on this product</option><option value="no"' + (a.elig === 'no' ? ' selected' : '') + '>Not eligible: the store\'s program excludes it</option><option value="unknown"' + (a.elig === 'unknown' ? ' selected' : '') + '>Not checked yet</option></select><span class="help">From the store\'s program rules. A link that is not eligible never shows.</span></div>' +
        '<div class="sl-show"><label class="switch"><input type="checkbox" id="ld-on"' + (a.on ? ' checked' : '') + '><span class="track"></span></label><div><b>Show to homeowners</b><span id="ld-onh"></span></div></div></section>' +
      (isNew ? '' : '<section class="sl-sec"><h3 class="sl-h">' + HIST + ' History</h3><ol class="sl-hist">' + ((l.hist || []).map(function(h){ return '<li><span class="sl-hd">' + day(h[0]) + '</span><b>' + esc(h[1]) + '</b><small>' + esc(h[2]) + '</small></li>'; }).join('') || '<li><b>No changes yet</b></li>') + '</ol><p class="sl-help">Every change is kept here and in the audit log.</p></section>' +
        '<section class="sl-sec"><button type="button" class="btn btn-secondary sl-danger" id="ld-rm">Remove this link</button><p class="sl-help">Removing hides it everywhere and keeps its history in the audit log.</p></section>') +
      '</div><div class="ax-foot"><p class="sl-saved">' + I('info') + 'Saved straight away and written to the audit log. No draft: a link never changes a price.</p><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" id="ld-save">Save link</button></div></div>');
    dlg.classList.add('dlg-drawer', 'sl-dlg'); RI.fillIcons(dlg);
    var $ = function(id){ return dlg.querySelector('#' + id); };
    var affTried = false; /* Save was pressed: an empty approved link stays marked */
    var priceTouched = false; /* a price, currency or stock typed or picked here: saving records today as Checked on */
    function cur(){
      var key = $('ld-p').value, isLib = !!RI.storeProduct(key);
      a.pid = isLib ? key : ''; a.pname = isLib ? '' : key; if(!isLib && key) a.item = a.item || '';
      a.store = (dlg.querySelector('input[name=ld-st]:checked') || {}).value || a.store;
      a.url = $('ld-url').value.trim(); a.sid = $('ld-sid').value.trim(); a.model = $('ld-model').value.trim(); a.aff = $('ld-aff').value.trim();
      var pr = $('ld-pr').value.replace(/[^\d.]/g, ''); a.price = pr === '' ? null : +pr; a.cur = $('ld-cur').value; if(isNew || priceTouched) a.checked = today(); /* Checked on is recorded, never typed: set when a price is saved */ a.stock = $('ld-sk').value; a.elig = $('ld-el').value;
      var stA = RI.storeById(d, a.store);
      if(RI.storeApiOnly(stA)){ /* Amazon: price and stock only from its API */
        if(RI.storeApiLive(stA)){ var same = l && l.store === a.store && l.sid === a.sid; /* dummy API: same link keeps its synced values, a new ASIN is looked up */
          a.price = same && l.price != null ? l.price : a.sid ? RI.storeApiPrice(a.sid) : null; a.stock = same && l.stock && l.stock !== 'unknown' ? l.stock : a.sid ? 'in' : 'unknown'; a.checked = same && l.checked ? l.checked : a.sid ? new Date().toISOString() : null; }
        else { a.price = null; a.stock = 'unknown'; a.checked = null; } }
      dlg.querySelectorAll('[data-need]').forEach(function(i){ a.fit[i.getAttribute('data-need')] = i.value.trim(); });
      var c = dlg.querySelector('#ld-conf'); if(c) a.confirmed = c.checked;
      return a;
    }
    function draw(){
      var st = RI.storeById(d, a.store), p = prodOf(a), sp = d.specs[RI.storeKey(a)] || {}, nd = d.needs[p.item] || null;
      $('ld-prod').innerHTML = RI.storeKey(a) ? '<div class="sl-prod"><span class="sl-img">' + photo(p) + '</span><div><p class="sl-it">' + esc(p.item || '') + (p.tier ? ' · ' + TN[p.tier] : '') + (p.price != null ? ' · RI price ' + money(p.price) : '') + '</p><b>' + esc(p.name) + '</b>' +
        (sp.model ? '<span>Sample Co. · Model <code>' + esc(sp.model) + '</code></span>' : '') + (nd ? '<span class="sl-fit">' + I('check') + 'Fits the assembly ' + esc(nd.job) + ' <code>' + esc(nd.code) + '</code></span>' : '<span class="muted">No fit rules for this item yet: only the model is checked</span>') + '</div></div>' : '';
      $('ld-sth').innerHTML = st ? 'Your ' + esc(st.network) + ' ' + (st.id === 'amz' ? 'tag' : 'partner ID') + ' is <code>' + esc(st.track) + '</code>. The link you paste must carry it.' + (st.on ? '' : ' <b>This store is off:</b> its links stay hidden.') : '';
      $('ld-affh').textContent = (st && st.id === 'amz' ? 'Copy it from Amazon Associates: SiteStripe on the product page, then Get link.' : st && st.network === 'impact.com' ? 'Copy it from impact.com: create a link for this product page.' : 'Copy it from ' + (st ? st.network : 'the network') + '.') + ' When a homeowner opens it, RI adds the place it was clicked, never who clicked.';
      var ac = RI.storeAffCheck(a.aff, st, a.sid), affIn = $('ld-aff');
      $('ld-affc').innerHTML = a.aff && ac.ok ? '<p class="sl-fitok">' + I('check') + '<span>' + esc(ac.msg) + '</span></p>' : '';
      if(a.aff) RI.form.setInvalid(affIn, ac.ok ? null : ac.msg); else if(!affTried) RI.form.setInvalid(affIn, null);
      var api = RI.storeApiOnly(st), live = api && RI.storeApiLive(st), pr = $('ld-pr'), cu = $('ld-cur'), sk = $('ld-sk'), apiOpt = sk.querySelector('option[value=api]');
      if(api){ if(!pr.disabled){ pr.dataset.keep = pr.value; sk.dataset.keep = sk.value; } apiOpt.hidden = false; sk.value = 'api';
        if(live){ pr.value = a.price != null ? a.price : ''; pr.placeholder = 'After the ASIN'; apiOpt.textContent = a.sid ? ({in:'In stock', out:'Out of stock'}[a.stock] || 'Not known') : 'After the ASIN'; }
        else { pr.value = ''; pr.placeholder = 'From ' + st.name; apiOpt.textContent = 'From ' + st.name; } }
      else if(pr.disabled){ pr.value = pr.dataset.keep || ''; sk.value = sk.dataset.keep && sk.dataset.keep !== 'api' ? sk.dataset.keep : 'in'; pr.placeholder = ''; apiOpt.hidden = true; }
      pr.disabled = cu.disabled = sk.disabled = api;
      $('ld-ck').value = live ? (a.checked ? dayTime(a.checked) : 'After the ASIN') : api ? 'Not checked yet' : (!isNew && a.checked && !priceTouched ? day(a.checked) : (priceTouched || isNew ? 'Set when you save' : 'Not checked yet'));
      $('ld-url-l').textContent = 'Product page on ' + (st ? st.name : 'the store'); $('ld-sid-l').textContent = idLabel(st);
      var op = $('ld-open'); op.href = a.url || '#'; op.classList.toggle('disabled', !a.url);
      $('ld-prt').textContent = live ? '(from the ' + (RI.storeApi(st).name || st.name + ' API') + ')' : api ? '(from ' + st.name + ')' : st && st.network === 'impact.com' ? '(optional, until the impact.com feed is connected)' : '(optional)';
      if(live) $('ld-prh').innerHTML = '<span class="sl-locknote sl-apinote">' + I('refresh') + '<span>Filled by the ' + esc(RI.storeApi(st).name) + ' <span class="sl-demo">Demo connection</span>, synced every hour. Homeowners see the price for ' + st.priceDays + (st.priceDays === 1 ? ' day' : ' days') + ' after a sync, then the button shows without it. Nothing to type here.</span></span>';
      else if(api) $('ld-prh').innerHTML = '<span class="sl-locknote">' + I('lock') + '<span>' + esc(st.name) + ' allows only prices and stock that come from its own API. That is not connected yet, so homeowners see the ' + esc(st.name) + ' button without a price. Nothing to type here.</span></span>';
      else $('ld-prh').textContent = 'Type the price from the store page. Checked on is set when you save. Homeowners see the price for ' + (st ? st.priceDays + (st.priceDays === 1 ? ' day' : ' days') : 'a while') + ' after that (' + (st ? st.name : 'store') + ' setting), then the button shows without it. A store price never changes the estimate.';
      /* fit check */
      var f = RI.storeFit(d, a, p.item), fit = '';
      if(RI.storeKey(a)){
        fit = '<div class="sl-fitchk"><p class="sl-h2">Fit check <span class="sl-sam">Needs Sam: new spec fields</span></p>';
        if(nd){ fit += '<table class="sl-tbl sl-fittbl"><thead><tr><th>What the job needs <small>' + esc(nd.job) + '</small></th><th>The product</th><th>The store page</th></tr></thead><tbody>' +
          nd.list.map(function(n){ var r = f.rows.filter(function(x){ return x.key === n[0]; })[0] || {};
            return '<tr><td>' + esc(n[1]) + ': ' + esc(n[2].join(' or ')) + '</td><td>' + esc(sp[n[0]] || 'Not added') + '</td><td class="' + (r.empty ? '' : r.ok ? 'ok' : 'bad') + '"><input class="input sl-fitin" data-need="' + n[0] + '" list="ld-dl-' + n[0] + '" value="' + esc((a.fit || {})[n[0]] || '') + '" placeholder="From the store page" aria-label="' + esc(n[1]) + ' on the store page"><datalist id="ld-dl-' + n[0] + '">' + n[2].map(function(v){ return '<option value="' + esc(v) + '">'; }).join('') + '</datalist></td></tr>'; }).join('') +
          '<tr><td>Same model</td><td><code>' + esc(f.productModel || 'Not added') + '</code></td><td class="' + (a.model ? (f.modelOk ? 'ok' : 'warn') : '') + '">' + (a.model ? (f.modelOk ? I('check') : I('warn')) + '<code>' + esc(a.model) + '</code>' : '<span class="muted">Enter the model above</span>') + '</td></tr></tbody></table>'; }
        fit += '<p class="sl-help">The job\'s needs come from the assembly; the product\'s specs from the library. You fill in the store column from the store page.</p></div>';
        if(f.fails.length) fit += '<div class="sl-match sl-nofit" role="alert">' + I('x') + '<div><b>Does not fit this job</b><p>' + esc(f.fails.join(' and ')) + ' on the store page ' + (f.fails.length > 1 ? 'do' : 'does') + ' not match what ' + esc(nd ? nd.job.toLowerCase() : 'the job') + ' needs. The link is saved as Does not fit and never shows to homeowners.</p><p class="sl-small">A model difference alone can be confirmed. A part that does not fit cannot.</p></div></div>';
        else if(a.model && !f.modelOk) fit += '<div class="sl-match" role="alert">' + I('warn') + '<div><b>The model does not match</b><p>The product is <code>' + esc(f.productModel) + '</code>. The store page says <code>' + esc(a.model) + '</code>. It stays off until you confirm it is the same product.</p><label class="sl-chk"><input type="checkbox" id="ld-conf"' + (a.confirmed ? ' checked' : '') + '><span>I checked the store page: same maker, model, size and finish</span></label></div></div>';
        else if(nd && f.rows.every(function(r){ return !r.empty; })) fit += '<p class="sl-fitok">' + I('check') + 'Fits the job and matches the product.</p>';
      }
      $('ld-fit').innerHTML = fit;
      var blocked = f.fails.length ? 'Off: it does not fit the job' : a.elig === 'no' ? 'Off: not eligible' : (a.model && !f.modelOk && !a.confirmed) ? 'Off until the match is checked' : '';
      var on = $('ld-on'); on.disabled = !!blocked; if(blocked) on.checked = false; $('ld-onh').textContent = blocked || (on.checked ? 'On: homeowners see it' : 'Off');
      $('ld-save').textContent = f.fails.length ? 'Save as Does not fit' : 'Save link';
      RI.fillIcons(dlg);
      /* redraw after the field has finished losing focus (it is rebuilt by the redraw) */
      dlg.querySelectorAll('[data-need]').forEach(function(i){ i.addEventListener('change', function(){ setTimeout(function(){ cur(); draw(); }, 0); }); });
      var c = dlg.querySelector('#ld-conf'); if(c) c.addEventListener('change', function(){ setTimeout(function(){ cur(); draw(); }, 0); });
    }
    ['input', 'change'].forEach(function(ev){ dlg.addEventListener(ev, function(e){ if(e.target.matches('#ld-pr,#ld-cur,#ld-sk')){ priceTouched = true; $('ld-ck').value = 'Set when you save'; } }); });
    dlg.addEventListener('input', function(e){ if(e.target.id === 'ld-url'){ var st = RI.storeById(d, (dlg.querySelector('input[name=ld-st]:checked') || {}).value); var id = readId(e.target.value, st); if(id && !$('ld-sid').value) $('ld-sid').value = id; }
      if(e.target.id === 'ld-aff' && !$('ld-sid').value){ var st2 = RI.storeById(d, (dlg.querySelector('input[name=ld-st]:checked') || {}).value), raw = e.target.value; try { raw = decodeURIComponent(raw); } catch(x){} var id2 = readId(raw.split('?')[0], st2) || readId((/[?&]u=([^&]+)/.exec(raw) || [])[1] || '', st2); if(id2) $('ld-sid').value = id2; }
      if(e.target.matches('#ld-sid,#ld-model,#ld-url,#ld-aff')){ cur(); draw(); } });
    dlg.addEventListener('change', function(e){ if(e.target.matches('#ld-p,input[name=ld-st],#ld-el,#ld-on')){ cur(); draw(); } });
    cur(); draw();
    var rm = $('ld-rm'); if(rm) rm.addEventListener('click', function(){
      C.confirm('Remove this store link?', 'It stops showing to homeowners at once. Its history stays in the audit log.', 'Remove link', function(){
        var dd = data(); dd.links = dd.links.filter(function(x){ return x.id !== l.id; }); save(dd);
        C.log('Removed a store link', prodOf(l).name + ', ' + (RI.storeById(dd, l.store) || {}).name, '', 'Store links'); dlg.close(); C.toast('Store link removed.', 'check'); rerender(); o.done && o.done(); }, true); });
    $('ld-save').addEventListener('click', function(){
      cur(); var ok = true, F2 = RI.form;
      if(!RI.storeKey(a)){ C.toast('Pick a product first.', 'warn'); $('ld-p').focus(); return; }
      F2.setInvalid($('ld-sid'), a.sid ? null : 'Enter the store\'s product ID, or paste the product page.'); if(!a.sid) ok = false;
      if(!ok){ $('ld-sid').focus(); return; }
      var ac = RI.storeAffCheck(a.aff, RI.storeById(d, a.store), a.sid); affTried = true; F2.setInvalid($('ld-aff'), ac.ok ? null : ac.msg); if(!ac.ok){ $('ld-aff').focus(); return; }
      var f = RI.storeFit(d, a, prodOf(a).item); if(f.fails.length || a.elig === 'no' || (a.model && !f.modelOk && !a.confirmed)) a.on = false; else a.on = $('ld-on').checked;
      if(!a.pid) a.item = a.item || prodOf(a).item; delete a.broken;
      var dd = data(), was = dd.links.filter(function(x){ return x.id === a.id; })[0];
      note(a, isNew ? 'Added' + (o.from ? ' from ' + o.from : '') : (f.fails.length ? 'Saved as Does not fit' : (was && was.price !== a.price && !RI.storeApiOnly(RI.storeById(dd, a.store)) ? 'Price checked: ' + (a.price != null ? money(a.price) + ' ' + a.cur : 'no price') + (was.price != null ? ' (was ' + money(was.price) + ')' : '') : 'Changed')) );
      if(was) dd.links[dd.links.indexOf(was)] = a; else dd.links.push(a);
      if(o.matchId) dd.match = dd.match.filter(function(m){ return m.id !== o.matchId; });
      save(dd);
      C.log(isNew ? 'Added a store link' : 'Changed a store link', prodOf(a).name + ', ' + (RI.storeById(dd, a.store) || {}).name, f.fails.length ? 'Does not fit: ' + f.fails.join(', ') : '', 'Store links');
      dlg.close(); C.toast(f.fails.length ? 'Saved as Does not fit. It never shows to homeowners.' : 'Store link saved.', 'check'); rerender(); o.done && o.done();
    });
    return dlg;
  };

  /* ---------- To match ---------- */
  function matchTab(d){
    if(!d.match.length) return '<div class="c-empty">' + I('check', 'i') + '<p>Nothing to match. Store products from an import that have no library product land here.</p></div>';
    var models = {}; Object.keys(d.specs).forEach(function(k){ if(d.specs[k].model) models[d.specs[k].model.toUpperCase()] = k; });
    return '<p class="sl-intro">' + I('info') + 'Store products from an import that are not linked to a library product yet. They never show to homeowners until they are linked.</p><div class="sl-mlist">' +
      d.match.map(function(m){
        var st = RI.storeById(d, m.store), same = models[String(m.model).toUpperCase()], near = null;
        if(!same) Object.keys(models).forEach(function(md){ if(!near && md.slice(0, 6) === String(m.model).toUpperCase().slice(0, 6)) near = models[md]; });
        var sp = same || near, p = sp ? (RI.storeProduct(sp) || {key:sp, name:sp, img:null}) : null, right;
        if(same) right = '<div class="sl-sug"><span class="sl-img">' + photo(p) + '</span><div><small>Suggested product</small><b>' + esc(p.name) + '</b><span class="sl-fit">' + I('check') + 'Same model <code>' + esc(m.model) + '</code></span></div></div>' +
          (canEdit() ? '<div class="sl-macts"><button type="button" class="btn btn-primary btn-sm" data-mlink="' + m.id + '" data-key="' + esc(sp) + '">' + I('check') + 'Link to this product</button><button type="button" class="btn btn-secondary btn-sm" data-mpick="' + m.id + '">' + I('swap') + 'Pick another</button><button type="button" class="btn btn-secondary btn-sm sl-danger" data-mno="' + m.id + '">' + I('x') + 'Not a fit</button></div>' : '');
        else if(near) right = '<div class="sl-sug warn"><span class="sl-img">' + photo(p) + '</span><div><small>Similar name, different model</small><b>' + esc(p.name) + '</b><span class="sl-warnt">' + I('warn') + 'Product model <code>' + esc(d.specs[near].model) + '</code></span></div></div>' +
          (canEdit() ? '<div class="sl-macts"><button type="button" class="btn btn-secondary btn-sm" data-mpick="' + m.id + '" data-key="' + esc(near) + '">' + I('eye') + 'Check and link</button><button type="button" class="btn btn-secondary btn-sm" data-mpick="' + m.id + '">' + I('swap') + 'Pick another</button><button type="button" class="btn btn-secondary btn-sm sl-danger" data-mno="' + m.id + '">' + I('x') + 'Not a fit</button></div>' : '');
        else right = '<div class="sl-sug none"><div><small>No product in the library has this model</small><b>Add it to Products first, or pick one</b></div></div>' +
          (canEdit() ? '<div class="sl-macts"><button type="button" class="btn btn-secondary btn-sm" data-mpick="' + m.id + '">' + I('search') + 'Pick a product</button><a class="btn btn-secondary btn-sm" href="#/products">' + I('tag') + 'Open Products</a><button type="button" class="btn btn-secondary btn-sm sl-danger" data-mno="' + m.id + '">' + I('x') + 'Not a fit</button></div>' : '');
        return '<article class="sl-mrow"><div class="sl-mleft">' + mark(st) + '<div><small>From ' + esc(m.from || 'an import') + ' · ' + esc(st ? st.name : m.store) + '</small><b>' + esc(m.title) + '</b><span>' + idLabel(st) + ' <code>' + esc(m.sid) + '</code> · Model <code>' + esc(m.model) + '</code></span></div></div>' +
          '<span class="sl-arrow" aria-hidden="true">→</span><div class="sl-mright">' + right + '</div></article>'; }).join('') + '</div>';
  }

  /* ---------- Stores ---------- */
  function storesTab(d){
    var money_ = C.can('storelinks.money'), comm = (d.report && d.report.comm) || {};
    var cards = d.stores.map(function(s){
      var ls = d.links.filter(function(l){ return l.store === s.id; }), live = ls.filter(function(l){ var x = stateOf(d, l); return x.s === 'live' || x.s === 'stale'; }).length;
      var clicks = ls.reduce(function(a, l){ return a + clicksOf(l); }, 0), h = (s.hist || [])[0], rp = comm[s.id];
      var line = function(ic, html, sm){ return '<li><span class="sl-sri">' + I(ic) + '</span><span>' + html + (sm ? '<small>' + sm + '</small>' : '') + '</span></li>'; };
      var stat = function(v, k, t){ return '<div' + (t ? ' title="' + esc(t) + '"' : '') + '><b>' + v + '</b><span>' + k + '</span></div>'; };
      var api = '';
      if(RI.storeApiOnly(s)){ var ap = RI.storeApi(s) || {};
        api = RI.storeApiLive(s) ? '<div class="sl-sapi ok"><b><i class="sl-dot" aria-hidden="true"></i>API connected <span class="sl-demo">Demo</span></b><span>' + esc(ap.name || 'Store API') + ' · synced ' + (ap.synced ? ago(ap.synced) : 'not yet') + ', every hour. The key stays on the server, never on this screen.</span></div>'
          : '<div class="sl-sapi warn"><b>' + I('warn') + 'API not connected</b><span>No price or stock shows for ' + esc(s.name) + ' until the API is connected.</span></div>'; }
      /* commission: a short figure on top ("Up to 4%"), the rest of the note under it */
      var rate = s.rate || '', m = rate.match(/^(?:up to\s*)?\d+(?:\.\d+)?%(?:\s*to\s*\d+(?:\.\d+)?%)?/i), rShort = m ? m[0] : '', rRest = rShort ? rate.slice(rShort.length).replace(/^[\s:,-]+/, '').replace(/[()]/g, '') : '';
      return '<article class="sl-store' + (s.on ? '' : ' is-off') + '"><header>' + mark(s) + '<div><h2>' + esc(s.name) + '</h2><p>' + esc(s.network) + ' · tracking ID <code>' + esc(s.track || 'not added') + '</code>' + (s.track ? ', added to every link' : '') + '</p></div><span class="sl-st ' + (s.on ? 'ok' : 'off') + '">' + (s.on ? '<i class="sl-dot" aria-hidden="true"></i>On' : I('minus') + 'Off') + '</span></header>' +
        (s.on ? '' : '<p class="sl-soff">' + I('info') + '<span>The store is off: ' + (ls.length === 1 ? 'its 1 link is' : 'all ' + ls.length + ' of its links are') + ' hidden from homeowners. Nothing is deleted.</span></p>') +
        '<div class="sl-sstats">' + stat(ls.length, 'links · ' + live + ' live') + stat(clicks, 'clicks, 30 days') + stat(rp ? rp.orders : '–', 'orders') +
          (money_ ? stat(rate ? esc(rShort || 'Contract') : '–', 'commission', rate ? rate + '. For reference only. Never used in a price.' : 'Not added') : '') + '</div>' +
        api +
        '<ul class="sl-srules">' +
          line('clock', 'Price shows for <b>' + (s.priceDays ? s.priceDays + (s.priceDays === 1 ? ' day' : ' days') + '</b> after a check' : 'never</b>'), s.priceDays ? 'Then the Buy button shows without a price' : 'The Buy button always shows without a price') +
          line('refresh', 'Links checked <b>' + esc(String(s.check || 'Every day').toLowerCase()) + '</b>', 'A link that stops opening is hidden') +
          line('tag', 'Out of stock: <b>' + (s.oos === 'hide' ? 'hide the link until it is back' : 'show “Out of stock”, no Buy button') + '</b>') +
          line('trend', 'Reports <b>' + ({each:'each order', totals:'totals only', none:'nothing yet'}[s.orders] || 'nothing yet') + '</b>', {each:'Matched to the link and campaign that sent it', totals:'Orders per day, not per link', none:'Clicks only'}[s.orders] || 'Clicks only') +
          line('eye', 'Counts how often a link is shown: <b>' + (s.count ? 'On' : 'Off') + '</b>', s.count ? 'The program allows it' : 'Only clicks are counted') +
          (money_ ? line('key', 'Commission: <b>' + (rate ? esc(rate) : 'not added') + '</b>', 'For reference only. Never used in a price.') : '') + '</ul>' +
        (s.words ? '<p class="sl-sq">&ldquo;' + esc(s.words) + '&rdquo;<small>Required wording, shown next to every ' + esc(s.name) + ' link</small></p>' : '<p class="sl-sq none">No extra wording. The general disclosure covers it.</p>') +
        (s.note ? '<p class="sl-snote">' + I('info') + esc(s.note) + '</p>' : '') +
        '<footer>' + (canEdit() ? '<button type="button" class="btn btn-secondary btn-sm" data-sedit="' + s.id + '">' + I('pencil') + 'Edit</button><button type="button" class="btn btn-secondary btn-sm' + (s.on ? ' sl-danger' : '') + '" data-stog="' + s.id + '">' + (s.on ? 'Turn off store' : 'Turn on store') + '</button>' + (RI.storeApiLive(s) ? '<button type="button" class="btn btn-secondary btn-sm" data-ssync="' + s.id + '">' + I('refresh') + 'Sync now</button>' : '') : '') +
          (h ? '<span class="sl-slast">Last change: ' + esc(h[1].charAt(0).toLowerCase() + h[1].slice(1)) + ' · ' + esc(h[2]) + ' · ' + day(h[0]) + ' · <a href="#/audit">audit log</a></span>' : '') + '</footer></article>'; }).join('');
    var on = d.stores.filter(function(s){ return s.on; }).length;
    return '<div class="sl-sbar"><p><b>' + d.stores.length + (d.stores.length === 1 ? ' store' : ' stores') + '</b> · ' + on + ' on<span>Other stores join through affiliate networks such as impact.com, once their program approves RI.</span></p>' +
      (canEdit() ? '<button type="button" class="btn btn-secondary" data-sedit="">' + I('plus') + 'Add a store</button>' : '') + '</div>' +
      '<div class="sl-stores">' + cards + '</div>';
  }
  function storeDrawer(id){
    var d = data(), s = id ? RI.storeById(d, id) : null, isNew = !s;
    var a = s ? JSON.parse(JSON.stringify(s)) : {id:'s' + Date.now().toString(36), name:'', mark:'', network:'impact.com', track:'', idLabel:'Store SKU', priceDays:7, check:'Every day', count:false, oos:'show', orders:'none', rate:'', words:'', approved:'', on:false, note:'', hist:[]};
    var radio = function(name, opts, curv){ return '<div class="sl-radios" role="radiogroup">' + opts.map(function(o){ return '<label class="sl-chk"><input type="radio" name="' + name + '" value="' + o[0] + '"' + (curv === o[0] ? ' checked' : '') + '><span><b>' + o[1] + '</b><small>' + o[2] + '</small></span></label>'; }).join('') + '</div>'; };
    /* Option A: three plain groups in one scroll (Store · How links behave · Reports); choices are tap buttons, picture cards and switches */
    var choice = function(name, opts, curv, cls){ return '<div class="sl-chc ' + (cls || '') + '">' + opts.map(function(o){ return '<label class="sl-chcard"><input type="radio" name="' + name + '" value="' + o[0] + '"' + (curv === o[0] ? ' checked' : '') + '><span class="sl-chb"><b>' + o[1] + '</b>' + (o[3] ? '<span class="sl-chpic" aria-hidden="true">' + o[3] + '</span>' : '') + '<small>' + o[2] + '</small></span></label>'; }).join('') + '</div>'; };
    var pills = function(name, opts, curv){ return '<div class="sl-pillrow">' + opts.map(function(o){ return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(curv) === String(o[0]) ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div>'; };
    var group = function(ic, title, sub){ return '<header class="sl-gh"><span class="sl-sri">' + I(ic) + '</span><div><h3>' + title + '</h3><small>' + sub + '</small></div></header>'; };
    var dlg = C.dialog(isNew ? 'Add a store' : 'Edit ' + esc(a.name), '<div class="ax-scroll sl-db sl-sdb">' +
      '<section class="sl-grp">' + group('house', 'Store', 'Who it is and how RI is paid') +
        '<div class="sl-ident"><div class="sl-lgwrap"><input type="file" id="sd-lg" class="sl-lgin" accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-labelledby="sd-lg-t" aria-describedby="sd-lg-h"><label class="sl-lgtile" for="sd-lg" id="sd-lgdrop"><span id="sd-lgp"></span><span class="sl-lgadd" id="sd-lg-add">' + I('upload') + '<b>Click or drag</b>a logo here</span><span class="sl-lgchg" aria-hidden="true">' + I('upload') + 'Change</span><span class="sl-vh" id="sd-lg-t">Upload logo</span></label></div>' +
          '<div class="sl-identr"><div class="sl-namel"><div class="field"><label for="sd-n">Store name</label><input class="input" id="sd-n" value="' + esc(a.name) + '" placeholder="For example Lowe\'s"><span class="err"></span></div>' +
            '<div class="field sl-letters"><div class="sl-lblrow"><label for="sd-m">Letters</label>' + '<span class="rl-cus po-i sl-itip" id="sd-lg-h" tabindex="0" role="img" data-hint-title="Logo" data-hint="Click the box or drag a picture onto it. A square PNG, JPG, WebP or SVG up to 2 MB, shown next to every link for this store. Until there is one, the letters show." aria-label="Logo: Click the box or drag a picture onto it. A square PNG, JPG, WebP or SVG up to 2 MB, shown next to every link for this store. Until there is one, the letters show.">' + I('info') + '</span>' + '</div><input class="input" id="sd-m" maxlength="3" value="' + esc(a.mark) + '" placeholder="LW" aria-describedby="sd-lg-h"></div></div>' +
            '<div class="sl-logoline"><button type="button" class="linkbtn" id="sd-lgx">Remove logo</button></div>' +
            '<span class="err" id="sd-lg-e"></span></div></div>' +
        '<div class="sl-4"><div class="field"><label for="sd-net">Affiliate network</label><select class="select" id="sd-net">' + ['Amazon Associates', 'impact.com', 'CJ Affiliate', 'Rakuten Advertising', 'Other network'].map(function(n){ return '<option' + (a.network === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label for="sd-t">Tracking ID</label><input class="input" id="sd-t" value="' + esc(a.track) + '" placeholder="From the network"></div></div>' +
        '<div class="sl-4"><div class="field"><label for="sd-ap">Program approved on</label><input class="input" id="sd-ap" type="date" value="' + esc(a.approved || '') + '"></div>' +
          '<div class="field"><label for="sd-id">Product ID is called</label><input class="input" id="sd-id" value="' + esc(a.idLabel) + '" placeholder="ASIN, Store SKU"></div></div>' +
        (C.can('storelinks.money') ? '<div class="field"><div class="sl-lblrow"><label for="sd-r">Commission rate <span class="opt">(for reference)</span></label>' + '<span class="rl-cus po-i sl-itip" id="sd-r-h" tabindex="0" role="img" data-hint-title="Commission rate" data-hint="Only a note for the team. It never changes a price or which product is shown." aria-label="Commission rate: Only a note for the team. It never changes a price or which product is shown.">' + I('info') + '</span>' + '</div><input class="input" id="sd-r" value="' + esc(a.rate) + '" placeholder="For example 2% to 4%" aria-describedby="sd-r-h"></div>' : '') + '</section>' +
      '<section class="sl-grp">' + group('refresh', 'How links behave', 'What the program allows') +
        '<fieldset class="sl-fs"><legend class="flabel">Price shows for</legend>' + pills('sd-pd', [[1, '1 day'], [7, '7 days'], [30, '30 days'], [0, 'Never']], a.priceDays) + '<span class="help">After a check. Then the Buy button shows without a price.</span></fieldset>' +
        '<fieldset class="sl-fs"><legend class="flabel">When it is out of stock</legend>' + choice('sd-oos', [['show', 'Show “Out of stock”', 'No Buy button. Homeowners still see the store sells it.', '<span class="sl-chstore">' + esc(a.name || 'Store') + '</span><span class="sl-choos">Out of stock</span>'], ['hide', 'Hide the link', 'Until it is back. Nothing shows for that store.', '<span class="sl-chnone">Nothing shows</span>']], a.oos) + '</fieldset>' +
        '<div class="sl-4 sl-4b"><fieldset class="sl-fs"><legend class="flabel">Check links</legend>' + pills('sd-ck', [['Every day', 'Daily'], ['Every week', 'Weekly']], a.check) + '<span class="help">A link that stops opening is hidden.</span></fieldset>' +
          '<div class="sl-swl"><label class="switch"><input type="checkbox" id="sd-co"' + (a.count ? ' checked' : '') + ' aria-describedby="sd-co-h"><span class="track"></span><span class="sl-swt">Count showings</span></label><span class="help" id="sd-co-h">How often a link is shown. Only if the program allows it.</span></div></div>' +
        (RI.storeApiOnly(a) ? '<div class="sl-swrow"><label class="switch"><input type="checkbox" id="sd-api"' + (RI.storeApiLive(a) ? ' checked' : '') + ' aria-describedby="sd-api-h"><span class="track"></span><span class="sl-swt">Prices and stock from the ' + esc((RI.storeApi(a) || {}).name || a.name + ' API') + '</span></label><span class="help" id="sd-api-h">' + esc(a.name) + ' allows prices and stock only from its API. On: they fill themselves every hour. Off: homeowners see the button without a price.</span><span class="help"><span class="sl-demo">Demo connection</span> No real call is made in this prototype. In the real product a developer adds the API key on the server; it never shows on this screen (brief §9).</span></div>' : '') + '</section>' +
      '<section class="sl-grp">' + group('trend', 'Reports', 'What the network sends RI') +
        '<fieldset class="sl-fs"><legend class="flabel">Order data</legend>' + choice('sd-ord', [['each', 'Each order', 'Matched to a link and campaign'], ['totals', 'Totals only', 'Orders and commission per day or month'], ['none', 'Nothing yet', 'Clicks only']], a.orders, 'three') + '</fieldset>' +
        '<div class="field"><label for="sd-w">Required wording <span class="opt">(if the program asks for its own sentence)</span></label><input class="input" id="sd-w" value="' + esc(a.words) + '" placeholder="Leave empty if the general disclosure is enough"><span class="help">Shown next to every link for this store, word for word.</span></div></section>' +
      (isNew ? '' : '<section class="sl-grp">' + group('clock', 'History', 'Every change to this store') + '<ol class="sl-hist">' + (a.hist || []).map(function(h){ return '<li><span class="sl-hd">' + day(h[0]) + '</span><b>' + esc(h[1]) + '</b><small>' + esc(h[2]) + '</small></li>'; }).join('') + '</ol></section>') +
      '</div><div class="ax-foot"><p class="sl-saved">' + I('info') + 'Every change to a store is kept in its history and in the audit log.</p><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" id="sd-save">' + (isNew ? 'Add store' : 'Save store') + '</button></div></div>');
    dlg.classList.add('dlg-drawer', 'sl-dlg'); RI.fillIcons(dlg);
    var $ = function(x){ return dlg.querySelector('#' + x); };
    var logo = RI.storeLogo(a) ? (a.logo === undefined ? RI.storeLogo(a).replace(document.documentElement.getAttribute('data-root') || '', '') : a.logo) : '';
    var drawLogo = function(){ var tmp = {id:'_', mark:$('sd-m').value.trim() || $('sd-n').value.trim().slice(0, 2) || '?', logo:logo};
      $('sd-lgp').innerHTML = RI.storeMark(tmp).replace('class="sl-mark', 'class="sl-mark sl-mark-lg');
      $('sd-lg-t').textContent = logo ? 'Change logo' : 'Upload logo'; $('sd-lgx').hidden = !logo; $('sd-m').closest('.sl-letters').hidden = !!logo; $('sd-lg-add').hidden = !!logo; $('sd-lgp').hidden = !logo; $('sd-lgdrop').classList.toggle('has', !!logo); };
    drawLogo();
    $('sd-m').addEventListener('input', drawLogo); $('sd-n').addEventListener('input', drawLogo);
    $('sd-lgx').addEventListener('click', function(){ logo = ''; drawLogo(); $('sd-lg').focus(); });
    (function(z){ var on = function(e){ e.preventDefault(); z.classList.add('over'); }, off = function(){ z.classList.remove('over'); };
      ['dragenter', 'dragover'].forEach(function(ev){ z.addEventListener(ev, on); }); ['dragleave', 'dragend'].forEach(function(ev){ z.addEventListener(ev, off); });
      z.addEventListener('drop', function(e){ e.preventDefault(); off(); var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if(!f) return;
        try { var dt = new DataTransfer(); dt.items.add(f); $('sd-lg').files = dt.files; } catch(x){ return; } $('sd-lg').dispatchEvent(new Event('change')); }); })($('sd-lgdrop'));
    $('sd-lg').addEventListener('change', function(){ var f = this.files && this.files[0], err = $('sd-lg-e'); err.textContent = ''; this.value = '';
      if(!f) return; if(!/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)){ err.textContent = 'Choose a PNG, JPG, WebP or SVG picture.'; return; }
      if(f.size > 2e6){ err.textContent = 'This picture is over 2 MB. Choose a smaller one.'; return; }
      var rd = new FileReader(); rd.onload = function(){ var im = new Image(); im.onload = function(){
          /* keep it small: draw it into a 160 px square, whole and centred, on white */
          var c = document.createElement('canvas'); c.width = c.height = 160; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 160, 160);
          var r = Math.min(160 / (im.naturalWidth || 160), 160 / (im.naturalHeight || 160)), w = (im.naturalWidth || 160) * r, h = (im.naturalHeight || 160) * r;
          x.drawImage(im, (160 - w) / 2, (160 - h) / 2, w, h); logo = c.toDataURL('image/png'); drawLogo(); };
        im.onerror = function(){ err.textContent = 'This picture could not be read. Try another file.'; }; im.src = rd.result; };
      rd.readAsDataURL(f); });
    $('sd-save').addEventListener('click', function(){
      var nm = $('sd-n').value.trim(); RI.form.setInvalid($('sd-n'), nm ? null : 'Enter the store name.'); if(!nm){ $('sd-n').focus(); return; }
      var b = JSON.parse(JSON.stringify(a)), ch = [];
      b.name = nm; b.mark = $('sd-m').value.trim() || nm.slice(0, 2); b.logo = logo; b.network = $('sd-net').value; b.track = $('sd-t').value.trim(); b.approved = $('sd-ap').value; b.idLabel = $('sd-id').value.trim() || 'Store ID';
      if($('sd-r')) b.rate = $('sd-r').value.trim(); b.priceDays = +((dlg.querySelector('input[name=sd-pd]:checked') || {}).value || 0); b.check = (dlg.querySelector('input[name=sd-ck]:checked') || {}).value || 'Every day'; b.count = $('sd-co').checked; b.words = $('sd-w').value.trim();
      if($('sd-api')){ var was0 = RI.storeApiLive(a); b.api = JSON.parse(JSON.stringify(RI.storeApi(a) || {name:a.name + ' API'})); b.api.on = $('sd-api').checked; if(was0 !== b.api.on) ch.push(b.api.on ? 'API connection: on' : 'API connection: off'); }
      b.oos = (dlg.querySelector('input[name=sd-oos]:checked') || {}).value || 'show'; b.orders = (dlg.querySelector('input[name=sd-ord]:checked') || {}).value || 'none';
      ['track', 'priceDays', 'oos', 'orders', 'words', 'rate', 'count'].forEach(function(k){ if(String(a[k]) !== String(b[k])) ch.push({track:'tracking ID', priceDays:'price time', oos:'out-of-stock rule', orders:'order data', words:'required wording', rate:'commission rate', count:'counting when shown'}[k]); });
      if(!isNew && (RI.storeLogo(a) || '') !== (RI.storeLogo(b) || '')) ch.push(logo ? 'logo' : 'logo removed');
      note(b, isNew ? 'Store added' : (ch.length ? 'Changed ' + ch.join(', ') : 'Saved'));
      var dd = data(); if(isNew) dd.stores.push(b); else dd.stores[dd.stores.map(function(x){ return x.id; }).indexOf(b.id)] = b; save(dd);
      C.log(isNew ? 'Added a store' : 'Changed a store', b.name, ch.join(', '), 'Store links'); dlg.close(); C.toast('Store saved.', 'check'); rerender();
    });
  }

  /* ---------- Clicks and sales ---------- */
  /* Ring chart for 2-3 parts: slices with a 2px gap, the total in the middle, a list with clicks and share beside it; hover or focus a slice or a row */
  var RING = ['#203B38', '#A17D58', '#8FB3A8'];
  function ring(parts, total, unit, side){ /* side: markup to show beside the ring instead of the list (its items carry data-ri) */
    var sum = parts.reduce(function(a, p){ return a + p.v; }, 0) || 1, R = 80, r = 52, c = 85, a0 = -Math.PI / 2, P = function(g, q){ return (c + q * Math.cos(g)).toFixed(2) + ' ' + (c + q * Math.sin(g)).toFixed(2); };
    var paths = parts.map(function(p, i){ var f = p.v / sum, a1 = a0 + f * 2 * Math.PI, lg = f > .5 ? 1 : 0, d = f >= .9999 ? 'M' + P(-Math.PI / 2, R) + ' A' + R + ' ' + R + ' 0 1 1 ' + P(-Math.PI / 2 - .0001, R) + ' L' + P(-Math.PI / 2 - .0001, r) + ' A' + r + ' ' + r + ' 0 1 0 ' + P(-Math.PI / 2, r) + 'Z'
        : 'M' + P(a0, R) + ' A' + R + ' ' + R + ' 0 ' + lg + ' 1 ' + P(a1, R) + ' L' + P(a1, r) + ' A' + r + ' ' + r + ' 0 ' + lg + ' 0 ' + P(a0, r) + 'Z';
      a0 = a1; return p.v ? '<path d="' + d + '" fill="' + p.c + '" data-ri="' + i + '"><title>' + esc(p.t) + ': ' + p.v + ' (' + Math.round(100 * p.v / sum) + '%)</title></path>' : ''; }).join('');
    var svg = '<svg viewBox="0 0 170 170" role="img" aria-label="' + esc(parts.map(function(p){ return p.t + ' ' + p.v + ' ' + unit; }).join(', ')) + '">' + paths +
      '<text x="85" y="84" text-anchor="middle" class="sl-rt">' + total.toLocaleString('en-US') + '</text><text x="85" y="104" text-anchor="middle" class="sl-rs">' + esc(unit) + '</text></svg>';
    if(side) return '<div class="sl-ring sl-ring-st">' + svg + side + '</div>';
    return '<div class="sl-ring">' + svg +
      '<ul class="sl-rl">' + parts.map(function(p, i){ return '<li data-ri="' + i + '" tabindex="0" title="' + esc(p.sub || '') + '"><span class="sl-rd" style="background:' + p.c + '"></span><span>' + esc(p.t) + '</span><b>' + p.v + '</b><span class="sl-rp">' + Math.round(100 * p.v / sum) + '%</span></li>'; }).join('') + '</ul></div>';
  }
  function salesTab(d){
    var rec = recorded(), shown = d.links.reduce(function(a, l){ return a + (l.shown || 0); }, 0), clicks = d.links.reduce(function(a, l){ return a + clicksOf(l); }, 0);
    var byStore = d.stores.map(function(s){ return [s, d.links.filter(function(l){ return l.store === s.id; }).reduce(function(a, l){ return a + clicksOf(l); }, 0)]; });
    var max = Math.max.apply(null, byStore.map(function(x){ return x[1]; }).concat([1]));
    var share = {'ri-pres-change':.74, 'ri-pres-products':.2, 'ri-pres-rooms':.06}, base = clicks - rec.length;
    var camps = d.campaigns.map(function(c){ var n = Math.round(base * (share[c[0]] || 0)) + rec.filter(function(r){ return r.camp === c[0]; }).length; return [c, n, Math.round(shown * (share[c[0]] || 0))]; });
    var cm = d.report.comm, money_ = C.can('storelinks.money');
    var tops = d.links.map(function(l){ return [l, clicksOf(l)]; }).filter(function(x){ return x[1] > 0; }).sort(function(a, b){ return b[1] - a[1]; }).slice(0, 8);
    var ords = byStore.map(function(x){ return (cm[x[0].id] || {}).orders || 0; }), oTot = ords.reduce(function(a, n){ return a + n; }, 0), rate = shown ? 100 * clicks / shown : 0;
    var sum3 = function(k){ return Object.keys(cm).reduce(function(a, id){ return a + (cm[id][k] || 0); }, 0); }, ap = sum3('approved'), pe = sum3('pending'), rj = sum3('rejected');
    var split = function(vals){ return '<span class="sl-tmini" aria-hidden="true">' + byStore.map(function(x, i){ return vals[i] ? '<i style="flex:' + vals[i] + ';background:' + RING[i % RING.length] + '" title="' + esc(x[0].name) + ': ' + vals[i] + '"></i>' : ''; }).join('') + '</span><span class="sl-tml">' + byStore.map(function(x, i){ return '<span>' + esc(x[0].name.replace(/^The /, '')) + ' ' + vals[i] + '</span>'; }).join('') + '</span>'; };
    var C2 = 2 * Math.PI * 22, arc = (C2 * Math.min(rate, 100) / 100).toFixed(2);
    return '<p class="sl-tper">Last 30 days · clicks from the homeowner app to a store page' + (rec.length ? ' · ' + rec.length + ' recorded in this browser' : '') + '</p><div class="sl-tiles">' +
      '<div class="sl-tile"><p class="lh-k">Clicks to stores</p><p class="sl-tbig">' + clicks.toLocaleString('en-US') + '</p>' + split(byStore.map(function(x){ return x[1]; })) + '</div>' +
      '<div class="sl-tile"><p class="lh-k">Click rate</p><div class="sl-tring"><svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true"><circle cx="28" cy="28" r="22" fill="none" stroke="var(--border-soft)" stroke-width="7"/>' + (rate > 0 ? '<circle cx="28" cy="28" r="22" fill="none" stroke="' + RING[0] + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + arc + ' ' + C2.toFixed(2) + '" transform="rotate(-90 28 28)"/>' : '') + '</svg><div><p class="sl-tbig">' + rate.toFixed(1) + '%</p><p class="sl-tsub">of ' + shown.toLocaleString('en-US') + ' showings</p></div></div></div>' +
      '<div class="sl-tile"><p class="lh-k">Orders</p><p class="sl-tbig">' + oTot + '</p>' + split(ords) + '</div>' +
      '<div class="sl-tile"><p class="lh-k">Commission approved</p>' + (money_ ? '<p class="sl-tbig">' + money2(ap) + '</p><span class="sl-tmini sl-tmoney" aria-hidden="true">' + [['ok', ap, 'Approved'], ['pend', pe, 'Pending'], ['rej', rj, 'Rejected']].filter(function(x){ return x[1] > 0; }).map(function(x){ return '<i class="' + x[0] + '" style="flex:' + x[1] + '" title="' + x[2] + ' ' + money2(x[1]) + '"></i>'; }).join('') + '</span><span class="sl-tml"><span>' + money2(pe) + ' pending</span><span>' + money2(rj) + ' rejected</span></span>'
        : '<p class="sl-tsub">Only Sam sees commissions.</p>') + '</div></div>' +
      '<div class="sl-2"><section class="c-card sl-bystore"><header><h2>By store</h2><span class="muted small">Last 30 days</span></header>' +
        ring(byStore.map(function(x, i){ return {v:x[1], c:RING[i % RING.length], t:x[0].name}; }), clicks, 'clicks',
          '<div class="sl-scs">' + byStore.map(function(x, i){ var c = cm[x[0].id] || {}; return '<div class="sl-sc" data-ri="' + i + '" tabindex="0"><div class="sl-sch"><span class="sl-rd" style="background:' + RING[i % RING.length] + '"></span>' + mark(x[0], 1) + '<b>' + esc(x[0].name) + '</b><span>' + (clicks ? Math.round(100 * x[1] / clicks) : 0) + '%</span></div>' +
            '<div class="sl-scn"><span><b>' + x[1] + '</b>clicks</span><span><b>' + (c.orders || 0) + '</b>orders</span>' + (money_ ? '<span><b>' + money2(c.approved || 0).replace(/\.00$/, '') + '</b>approved</span>' : '') + '</div></div>'; }).join('') + '</div>') + '</section>' +
      '<section class="c-card sl-where2"><header><h2>Where they click</h2><span class="muted small">Last 30 days</span></header>' + ring(camps.map(function(c, i){ return {v:c[1], c:RING[i % RING.length], t:c[0][1], sub:c[0][0] + ' · ' + c[1] + ' clicks of ' + c[2].toLocaleString('en-US') + ' shown'}; }), clicks, 'clicks') + '</section></div>' +
      (money_ ? '<section class="c-card sl-comm"><header><h2>Commissions</h2><p class="sl-commact">Last reports: ' + d.stores.map(function(s){ var r = d.report.last[s.id]; return esc(s.name) + ' ' + (r ? new Date(r + 'T12:00:00').toLocaleDateString('en-US', {month:'short', day:'numeric'}) : 'none yet'); }).join(', ') + ' · <button type="button" class="linkbtn sl-replink" id="sl-rep">Import report</button></p></header>' +
        '<div class="sl-cbars">' + d.stores.map(function(s){ var c = cm[s.id]; if(!c) return ''; var t = c.approved + c.pending + c.rejected;
          var parts = [['ok', 'Approved', c.approved], ['pend', 'Pending', c.pending], ['rej', 'Rejected', c.rejected]].filter(function(x){ return x[2] > 0; });
          return '<div class="sl-cb"><div class="sl-cbh"><span class="sl-cs2">' + mark(s, 1) + '<b>' + esc(s.name) + '</b></span><span class="sl-cbo" title="' + esc({each:'Each order, matched to its link', totals:'Totals only: no order per link', none:'Not reported'}[s.orders] || '') + '">' + c.orders + (c.orders === 1 ? ' order' : ' orders') + '</span><span class="sl-cbp">Paid so far <b>' + money2(c.paid) + '</b></span></div>' +
            '<div class="sl-seg">' + (t ? parts.map(function(x, i){ return '<span class="sl-sg ' + x[0] + (i === parts.length - 1 && parts.length > 1 ? ' last' : '') + '" style="flex:' + x[2] + '" tabindex="0" aria-label="' + x[1] + ' ' + money2(x[2]) + ', ' + Math.round(100 * x[2] / t) + '% of ' + money2(t) + '"><span class="sl-tip" aria-hidden="true"><b>' + x[1] + '</b> ' + money2(x[2]) + '<small>' + Math.round(100 * x[2] / t) + '% of ' + money2(t) + ' · ' + esc(s.name) + '</small></span></span>'; }).join('') : '<span class="sl-sg none">No commission yet</span>') + '</div>' +
            '<p class="sl-ckey"><span><i class="ok"></i>Approved <b>' + money2(c.approved) + '</b></span><span><i class="pend"></i>Pending <b>' + money2(c.pending) + '</b></span><span><i class="rej"></i>Rejected <b>' + money2(c.rejected) + '</b></span></p></div>'; }).join('') + '</div>' +
        '<h3 class="sl-h3">Payouts</h3><div class="sl-pays">' +
        d.report.payouts.map(function(p){ var s = RI.storeById(d, p.store), df = Math.round((p.got - p.due) * 100) / 100, dt = new Date(p.date + 'T12:00:00').toLocaleDateString('en-US', {month:'short', day:'numeric'});
          return '<div class="sl-pay' + (df ? ' bad' : '') + '">' + mark(s, 1) + '<div class="sl-payt"><b>' + money2(p.got) + ' paid</b><span>' + dt + ' · expected ' + money2(p.due) + '</span>' +
            (df === 0 ? '<span class="sl-payst ok">' + I('check') + 'Matches</span>' : '<span class="sl-payst warn">' + I('warn') + (df < 0 ? 'Short ' : 'Over ') + money2(Math.abs(df)) + '</span>') + '</div></div>'; }).join('') +
        '</div><p class="sl-help">Numbers come from each network\'s own report. RI does not count sales itself. Matching each sale to a click comes later.</p></section>' : '') +
      '<section class="c-card sl-top"><header><h2>Most clicked</h2><span class="muted small">Store links, last 30 days</span></header>' + (tops.length ? '<ol class="sl-rank">' +
        tops.map(function(x, i){ var l = x[0], s = RI.storeById(d, l.store), p = prodOf(l), sh = l.shown || 0;
          return '<li><span class="sl-rk">' + (i + 1) + '</span><span class="sl-rn"><b>' + esc(p.name) + '</b><small>' + mark(s, 1) + esc(s ? s.name : '') + ' · <code>' + esc(l.sid) + '</code></small></span>' +
            '<span class="sl-rbar" aria-hidden="true"><i style="width:' + Math.round(100 * x[1] / tops[0][1]) + '%"></i></span>' +
            '<span class="sl-rv"><b>' + x[1] + (x[1] === 1 ? ' click' : ' clicks') + '</b><small>' + (sh ? (100 * x[1] / sh).toFixed(1) + '% of ' + sh.toLocaleString('en-US') : 'not counted') + '</small></span></li>'; }).join('') + '</ol>' : '<p class="muted">No clicks yet.</p>') +
        '<p class="sl-priv">' + I('shield') + 'A click records the product, the store, the campaign and the time. Never a name, an email, an address or the house.</p></section>';
  }
  function reportDialog(){
    C.csv.importDialog({title:'Import a commission report', direct:true, noun:'store',
      help:'A CSV with the columns Store, Orders, Pending, Approved, Rejected, Paid (one row per store), from the network\'s own report.',
      read:function(text){ var rows = C.csv.parse(text), head = (rows.shift() || []).map(function(h){ return String(h).trim().toLowerCase(); }), d = data(), out = {total:rows.length, changes:[], added:[], same:[], bad:[]};
        rows.forEach(function(r, i){ var g = function(k){ var j = head.indexOf(k); return j < 0 ? '' : String(r[j] || '').trim(); }, s = d.stores.filter(function(x){ return x.name.toLowerCase() === g('store').toLowerCase() || x.id === g('store').toLowerCase(); })[0];
          if(!s){ out.bad.push([i + 2, 'No store called ' + g('store'), g('store')]); return; }
          var v = {orders:+g('orders') || 0, pending:+g('pending') || 0, approved:+g('approved') || 0, rejected:+g('rejected') || 0, paid:+g('paid') || 0}, was = d.report.comm[s.id] || {};
          out.changes.push({n:i + 2, name:s.name, meta:'Commissions', diff:Object.keys(v).filter(function(k){ return was[k] !== v[k]; }).map(function(k){ return [k.charAt(0).toUpperCase() + k.slice(1), String(was[k] == null ? '' : was[k]), String(v[k])]; }), store:s.id, v:v}); });
        return out; },
      save:function(res){ var d = data(); res.changes.forEach(function(c){ d.report.comm[c.store] = c.v; d.report.last[c.store] = today(); }); save(d); C.log('Imported a commission report', res.changes.map(function(c){ return c.name; }).join(', '), '', 'Store links'); rerender(); return res.changes.length; }});
  }

  /* ---------- Disclosure ---------- */
  var SAVED = '<p class="sl-dsaved">' + I('check') + 'All changes saved.</p>';
  /* Disclosure: the floating save bar shows once a field differs from what is saved (c-savebar, so leaving asks first) */
  function discBar(view){
    var el = view.querySelector('#sl-dbar'); if(!el) return; var x = data().disc, ch = [];
    if(view.querySelector('#sl-dt').value.trim() !== x.text) ch.push('wording');
    if(view.querySelector('#sl-de').checked !== !!x.atEnd) ch.push('Products tab line');
    if(view.querySelector('#sl-dl').checked !== !!x.leave) ch.push('note before leaving RI');
    if(view.querySelector('#sl-dc').checked !== !!x.cookie) ch.push('cookie notice');
    var sig = ch.join('|'); if(el.getAttribute('data-sig') === sig) return; el.setAttribute('data-sig', sig);
    var msg = ch.length ? '<b>' + (ch.length === 1 ? '1 unsaved change' : ch.length + ' unsaved changes') + ': ' + esc(ch.join(', ')) + '.</b> Homeowners see the saved disclosure until you save.' : '',
        cur = el.querySelector('.c-savebar [data-msg]');
    /* The bar is drawn once; after that only its words change, so it never fades in again (no blink) */
    if(ch.length && cur){ cur.innerHTML = msg; return; }
    el.innerHTML = ch.length ? '<div class="c-savebar" role="region" aria-label="Unsaved changes"><span>' + I('info') + '<span data-msg aria-live="polite">' + msg + '</span></span>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="sl-dundo">Undo</button><button type="button" class="btn btn-primary btn-sm" id="sl-dsave">Save disclosure</button></div>' : SAVED;
  }
  function discTab(d){
    var x = d.disc, ed = canEdit();
    var LAB = function(t){ return '<p class="sl-plab">Preview · ' + t + '</p>'; };
    var pvItem = function(k, on, t, body, off){ return '<div class="sl-pvi" data-pv="' + k + '"><p class="sl-pvt">' + t + '</p><div class="sl-pvon"' + (on ? '' : ' hidden') + '>' + body + '</div><p class="sl-pvoff"' + (on ? ' hidden' : '') + '>' + off + '</p></div>'; };
    return '<section class="c-card sl-dcard"><header><h2>What homeowners read</h2><span class="muted small">Each setting beside what the homeowner sees</span></header>' +
      '<div class="sl-drow"><div class="sl-dset">' +
        '<div class="field"><label for="sl-dt">Disclosure next to store links</label><textarea class="input" id="sl-dt" rows="4"' + (ed ? '' : ' readonly') + '>' + esc(x.text) + '</textarea><span class="help">Plain words, one or two sentences.</span></div>' +
        '<fieldset class="field sl-where"><legend class="flabel">Store wording</legend>' + d.stores.map(function(s){ return '<div class="sl-sw"><span class="sl-cs2">' + mark(s, 1) + '<b>' + esc(s.name) + '</b></span>' + (s.words ? '<p>&ldquo;' + esc(s.words) + '&rdquo;</p><small>Required by the program. Shown next to every ' + esc(s.name) + ' link, word for word. Change it in the store.</small>' : '<p class="muted">No extra wording. The general disclosure covers it.</p>') + '</div>'; }).join('') + '</fieldset></div>' +
      '<div class="sl-dpv">' + LAB('Change product panel') + '<div class="sl-hcard"><span class="sl-himg"><img src="' + RI.img('products/p1390.jpg') + '" alt=""></span><div class="sl-ht"><small>Vanity and faucet · Standard</small><b>24 in shaker vanity, single-handle faucet</b>' +
        '<span class="sl-hbtns">' + d.stores.filter(function(s){ return s.on; }).map(function(s){ return '<span class="btn btn-secondary btn-sm">Buy at ' + esc(s.name) + ' ' + EXT + '</span>'; }).join('') + '</span>' +
        '<p class="sl-hdisc">' + I('info') + '<span><span data-pvtext>' + esc(x.text) + '</span> ' + d.stores.filter(function(s){ return s.on && s.words; }).map(function(s){ return esc(s.words); }).join(' ') + '</span></p></div></div></div></div>' +
      '<div class="sl-drow"><div class="sl-dset">' +
        '<fieldset class="field sl-where"><legend class="flabel">Where it shows</legend><label class="sl-chk"><input type="checkbox" checked disabled><span><b>Next to every store link</b><small>Always on. A store link never shows without it.</small></span></label>' +
          '<label class="sl-chk"><input type="checkbox" id="sl-de"' + (x.atEnd ? ' checked' : '') + (ed ? '' : ' disabled') + '><span><b>On the Products tab of the presentation</b><small>One line above the products</small></span></label></fieldset>' +
        '<fieldset class="field sl-where"><legend class="flabel">Privacy and tracking <span class="sl-sam">Needs Sam: consent wording</span></legend>' +
          '<label class="sl-chk"><input type="checkbox" id="sl-dl"' + (x.leave ? ' checked' : '') + (ed ? '' : ' disabled') + '><span><b>Tell homeowners before they leave RI</b><small>A short note the first time they open a store link</small></span></label>' +
          '<label class="sl-chk"><input type="checkbox" id="sl-dc"' + (x.cookie ? ' checked' : '') + (ed ? '' : ' disabled') + '><span><b>Mention store links in the cookie notice</b><small>Stores set their own cookies on their own site</small></span></label></fieldset></div>' +
      '<div class="sl-dpv">' + LAB('Where homeowners see it') +
        pvItem('de', x.atEnd, 'Products tab, above the products', '<p class="sl-hdisc sl-pvline">' + I('info') + '<span data-pvtext>' + esc(x.text) + '</span></p>', 'Off. The line shows only next to each store link.') +
        pvItem('dl', x.leave, 'First time they open a store link', '<div class="sl-lv"><b>You are going to Amazon</b><p>Amazon may use cookies to record that you came from RI. RI does not share your name, email or address.</p><div class="sl-lvb"><span class="btn btn-secondary btn-sm">Stay here</span><span class="btn btn-primary btn-sm">Continue to Amazon</span></div></div>', 'Off. Homeowners go straight to the store.') +
        pvItem('dc', x.cookie, 'Cookie notice', '<p class="sl-pvline">Store links: when you open one, the store may set its own cookies on its own site.</p>', 'Off. The cookie notice does not mention store links.') + '</div></div>' +
      (ed ? '<div id="sl-dbar">' + SAVED + '</div>' : '') + '</section>' +
      '<div class="sl-dlow">' +
      '<section class="c-card sl-rules"><header><h2>Rules RI always follows</h2><span class="muted small">Built in, not settings</span></header><ul>' +
        '<li>' + I('check') + '<span><b>A store price never changes an estimate.</b> Rates, packages, scope and published versions stay as they are.</span></li>' +
        '<li>' + I('check') + '<span><b>Only products that fit the job.</b> A link that does not fit, or whose model is not confirmed, stays off.</span></li>' +
        '<li>' + I('check') + '<span><b>Buying is never required.</b> The estimate works the same without a click.</span></li>' +
        '<li>' + I('check') + '<span><b>No personal details in links.</b> No name, email, address or house goes to a store.</span></li>' +
        '<li>' + I('check') + '<span><b>Old prices are not shown.</b> After the store\'s time limit, the button shows without a price.</span></li></ul>' +
        '<div class="sl-drec"><p class="sl-h2">What RI records for a click</p><ul class="sl-rec"><li>' + I('check') + 'The product, the store, the campaign ID and the time</li><li>' + I('x') + 'Never a name, email, address or the house</li></ul></div></section>' +
      '<section class="c-card sl-dhist"><header><h2>History</h2><span class="muted small">' + (x.hist || []).length + ' changes</span></header><div class="sl-dhw" tabindex="0" role="region" aria-label="Disclosure history"><ol class="sl-hist">' + (x.hist || []).map(function(h){ return '<li><span class="sl-hd">' + day(h[0]) + '</span><b>' + esc(h[1]) + '</b><small>' + esc(h[2]) + '</small></li>'; }).join('') + '</ol></div></section></div>';
  }

  /* ---------- CSV in and out ---------- */
  var COLS = ['Product ID or name', 'Store', 'Product page', 'Affiliate link', 'Store ID', 'Model', 'Price', 'Currency', 'Stock', 'Checked on', 'On'];
  function exportCsv(){
    var d = data(); C.csv.download('store-links.csv', [COLS].concat(d.links.map(function(l){ var s = RI.storeById(d, l.store); return [RI.storeKey(l), s ? s.name : l.store, l.url || '', l.aff || (s && l.sid ? RI.storeUrl(Object.assign({}, l, {aff:''}), s, '') : ''), l.sid, l.model || '', l.price == null ? '' : l.price, l.cur || 'USD', l.stock, l.checked || '', l.on ? 'yes' : 'no']; })));
    C.log('Exported store links', d.links.length + ' links', '', 'Store links');
  }
  function importCsv(){
    C.csv.importDialog({title:'Import store links', direct:true, noun:'link',
      help:'<b>Only files from the store\'s own program or network,</b> such as the impact.com product feed or your Amazon Associates links. Never copy prices, photos or text from store websites. Columns: ' + COLS.join(', ') + '. <b>The export</b> has them all. Checked on is set to the day of the import, whatever the file says. Amazon prices and stock in a file are skipped: they come only from Amazon\'s API. Rows with no library product go to To match.',
      read:function(text){
        var d = data(), rows = C.csv.parse(text), head = (rows.shift() || []).map(function(h){ return String(h).trim().toLowerCase(); }), out = {total:rows.length, changes:[], added:[], same:[], bad:[]};
        var lp = lib(); rows.forEach(function(r, i){
          var g = function(k){ var j = head.indexOf(k.toLowerCase()); return j < 0 ? '' : String(r[j] == null ? '' : r[j]).trim(); }, n = i + 2;
          var s = d.stores.filter(function(x){ return x.name.toLowerCase() === g('Store').toLowerCase() || x.id === g('Store').toLowerCase(); })[0];
          if(!s){ out.bad.push([n, 'No store called ' + (g('Store') || '(empty)'), g('Product ID or name')]); return; }
          var url = g('Product page'), sid = g('Store ID') || readId(url, s);
          if(url && !/amazon\.com|homedepot\.com|\.sjv\.io/i.test(url) && (s.id === 'amz' || s.id === 'hd')){ out.bad.push([n, 'The link is not an ' + s.name + ' page', g('Product ID or name')]); return; }
          if(!sid){ out.bad.push([n, 'No store ID', g('Product ID or name')]); return; }
          var aff = g('Affiliate link'), ac = aff ? RI.storeAffCheck(aff, s, sid) : {ok:true};
          if(!ac.ok){ out.bad.push([n, ac.msg, g('Product ID or name')]); return; }
          var key = g('Product ID or name'), p = lp.filter(function(x){ return x.id === key || x.name.toLowerCase() === key.toLowerCase(); })[0];
          var rec = {store:s.id, sid:sid, url:url, model:g('Model'), price:g('Price') === '' ? null : +g('Price').replace(/[^\d.]/g, ''), cur:g('Currency') || 'USD', stock:/out/i.test(g('Stock')) ? 'out' : /in/i.test(g('Stock')) ? 'in' : 'unknown', checked:today(), on:!/^(no|off|0)$/i.test(g('On'))};
          if(aff) rec.aff = aff;
          if(RI.storeApiOnly(s)){ rec.price = null; rec.stock = 'unknown'; rec.checked = null; } /* Amazon: price and stock only from its API, never from a file */
          if(!p){ out.added.push({n:n, name:key || g('Store ID'), meta:s.name + ' · ' + sid, line:'No library product: goes to To match', warn:true, rec:rec, match:true}); return; }
          rec.pid = p.id; var was = d.links.filter(function(l){ return l.store === s.id && l.sid === sid; })[0];
          if(was){ var diff = []; [['price', 'Price'], ['stock', 'Stock'], ['model', 'Model'], ['aff', 'Affiliate link']].filter(function(k){ return k[0] !== 'aff' || rec.aff; }).forEach(function(k){ if(String(was[k[0]] == null ? '' : was[k[0]]) !== String(rec[k[0]] == null ? '' : rec[k[0]])) diff.push([k[1], String(was[k[0]] == null ? '' : was[k[0]]), String(rec[k[0]] == null ? '' : rec[k[0]])]); });
            if(diff.length) out.changes.push({n:n, name:p.name, meta:s.name + ' · ' + sid, diff:diff, how:'store ID', id:was.id, rec:rec}); else out.same.push({n:n, name:p.name, meta:s.name + ' · ' + sid}); return; }
          var f = RI.storeFit(d, rec, p.item); out.added.push({n:n, name:p.name, meta:s.name + ' · ' + sid, line:rec.model && !f.modelOk ? 'Model ' + rec.model + ' does not match ' + f.productModel + ': added, off until checked' : 'New link', warn:!!(rec.model && !f.modelOk), rec:rec});
        });
        return out; },
      save:function(res, file){
        var d = data(), n = 0;
        res.changes.forEach(function(c){ var l = d.links.filter(function(x){ return x.id === c.id; })[0]; if(!l) return; ['price', 'stock', 'model', 'checked', 'url', 'aff'].forEach(function(k){ if(c.rec[k] != null && c.rec[k] !== '') l[k] = c.rec[k]; });
          if(RI.storeApiOnly(RI.storeById(d, l.store))){ l.price = null; l.stock = 'unknown'; l.checked = null; } note(l, 'Updated from import ' + (file || '')); n++; });
        res.added.forEach(function(a){
          if(a.match){ d.match.push({id:'M' + Date.now().toString(36) + n, store:a.rec.store, title:a.name, sid:a.rec.sid, model:a.rec.model, price:a.rec.price, from:file || 'an import'}); n++; return; }
          var l = Object.assign({id:'L' + Date.now().toString(36) + n, elig:'yes', fit:{}, shown:0, clicks:0}, a.rec); note(l, 'Added from import ' + (file || '')); d.links.push(l); n++; });
        save(d); C.log('Imported store links', (file || 'a file') + ': ' + n + ' rows', '', 'Store links'); rerender(); return n; }});
  }

  /* ---------- events ---------- */
  function bind(view, tab){
    /* listeners sit on this render's own page, so they never pile up or reach other screens */
    view = view.querySelector('.c-page') || view;
    var on = function(id, ev, fn){ var el = view.querySelector('#' + id); if(el) el.addEventListener(ev, fn); };
    on('sl-exp', 'click', exportCsv); on('sl-imp', 'click', importCsv); on('sl-add', 'click', function(){ C.storeLinkDrawer({}); }); on('sl-rep', 'click', reportDialog);
    view.addEventListener('click', function(e){
      var t;
      if((t = e.target.closest('[data-show]'))){ F.show = t.getAttribute('data-show'); rerender(); return; }
      if((t = e.target.closest('[data-edit]'))){ C.storeLinkDrawer({id:t.getAttribute('data-edit')}); return; }
      if((t = e.target.closest('[data-add]'))){ C.storeLinkDrawer({key:t.getAttribute('data-add')}); return; }
      if((t = e.target.closest('[data-sedit]'))){ storeDrawer(t.getAttribute('data-sedit')); return; }
      if((t = e.target.closest('[data-ssync]'))){ var dS = data(), sS = RI.storeById(dS, t.getAttribute('data-ssync')), nS = RI.storeApiSync(dS, sS, true);
        note(sS, 'Synced ' + (sS.api.count || 0) + ' links from the API (demo)'); save(dS); C.log('Synced store prices', sS.name, (sS.api.count || 0) + ' links, demo connection', 'Store links'); C.toast('Synced ' + (sS.api.count || 0) + ' ' + sS.name + ' links. Demo: no real call.', 'check'); rerender(); return; }
      if((t = e.target.closest('[data-stog]'))){ var d = data(), s = RI.storeById(d, t.getAttribute('data-stog'));
        var go = function(){ s.on = !s.on; note(s, s.on ? 'Store turned on' : 'Store turned off: all its links hidden'); save(d); C.log(s.on ? 'Turned a store on' : 'Turned a store off', s.name, '', 'Store links'); C.toast(s.on ? s.name + ' is on.' : s.name + ' is off. Its links are hidden.', 'check'); rerender(); };
        if(s.on) C.confirm('Turn off ' + esc(s.name) + '?', 'All ' + d.links.filter(function(l){ return l.store === s.id; }).length + ' of its links stop showing to homeowners at once. Nothing is deleted.', 'Turn off store', go, true); else go(); return; }
      if((t = e.target.closest('[data-mlink]'))){ var dm = data(), m = dm.match.filter(function(x){ return x.id === t.getAttribute('data-mlink'); })[0]; if(!m) return;
        var key = t.getAttribute('data-key'), rec = {id:'L' + Date.now().toString(36), pid:RI.storeProduct(key) ? key : '', pname:RI.storeProduct(key) ? '' : key, store:m.store, sid:m.sid, model:m.model, price:m.price, cur:'USD', checked:today(), stock:'in', elig:'yes', on:true, fit:{}, shown:0, clicks:0};
        note(rec, 'Linked from To match (' + (m.from || 'import') + ')'); dm.links.push(rec); dm.match = dm.match.filter(function(x){ return x.id !== m.id; }); save(dm);
        C.log('Linked a store product', (RI.storeProduct(key) || {name:key}).name, 'From To match', 'Store links'); C.toast('Linked. Fill in the fit check from the store page.', 'check'); C.storeLinkDrawer({id:rec.id}); rerender(); return; }
      if((t = e.target.closest('[data-mpick]'))){ var dp = data(), mp = dp.match.filter(function(x){ return x.id === t.getAttribute('data-mpick'); })[0]; if(!mp) return;
        C.storeLinkDrawer({key:t.getAttribute('data-key') || '', store:mp.store, sid:mp.sid, model:mp.model, price:mp.price, matchId:mp.id, from:'To match'}); return; }
      if((t = e.target.closest('[data-mno]'))){ var dn = data(), mn = dn.match.filter(function(x){ return x.id === t.getAttribute('data-mno'); })[0]; if(!mn) return;
        dn.match = dn.match.filter(function(x){ return x.id !== mn.id; }); save(dn); C.log('Marked a store product as not a fit', mn.title, '', 'Store links'); C.toast('Removed from To match.', 'check'); rerender(); return; }
      if(e.target.id === 'sl-dundo'){ rerender(); C.toast('Changes undone.', 'check'); return; }
      if(e.target.id === 'sl-dsave'){ var dd = data(), x = dd.disc, txt = view.querySelector('#sl-dt').value.trim(), ch = [];
        if(!txt){ C.toast('The disclosure cannot be empty.', 'warn'); return; }
        if(txt !== x.text) ch.push('wording'); var de = view.querySelector('#sl-de').checked, dl = view.querySelector('#sl-dl').checked, dc = view.querySelector('#sl-dc').checked;
        if(de !== x.atEnd) ch.push('Products tab line'); if(dl !== x.leave) ch.push('note before leaving RI'); if(dc !== x.cookie) ch.push('cookie notice');
        x.text = txt; x.atEnd = de; x.leave = dl; x.cookie = dc; note(x, ch.length ? 'Changed ' + ch.join(', ') : 'Saved'); save(dd); C.log('Changed the store link disclosure', ch.join(', ') || 'no change', '', 'Store links'); C.toast('Disclosure saved.', 'check'); rerender(); return; }
    });
    ['mouseover', 'focusin'].forEach(function(ev){ view.addEventListener(ev, function(e){ var t = e.target.closest && e.target.closest('.sl-ring [data-ri]'); var rg = e.target.closest && e.target.closest('.sl-ring'); if(!rg) return;
      rg.classList.toggle('hl', !!t); rg.querySelectorAll('[data-ri]').forEach(function(n){ n.classList.toggle('on', !!t && n.getAttribute('data-ri') === t.getAttribute('data-ri')); }); }); });
    view.addEventListener('mouseout', function(e){ var rg = e.target.closest && e.target.closest('.sl-ring'); if(rg && !rg.contains(e.relatedTarget)){ rg.classList.remove('hl'); rg.querySelectorAll('.on').forEach(function(n){ n.classList.remove('on'); }); } });
    view.addEventListener('input', function(e){ /* disclosure previews follow the text as it is typed (saved only with Save disclosure) */
      if(e.target.id !== 'sl-dt') return; var v = e.target.value.trim();
      view.querySelectorAll('[data-pvtext]').forEach(function(n){ n.textContent = v; });
      discBar(view);
    });
    view.addEventListener('change', function(e){
      var t = e.target;
      if(/^sl-d[elc]$/.test(t.id)){ var pi = view.querySelector('[data-pv="' + t.id.slice(3) + '"]'); if(pi){ pi.querySelector('.sl-pvon').hidden = !t.checked; pi.querySelector('.sl-pvoff').hidden = t.checked; } discBar(view); }
      if(t.matches('[data-on]')){ var d = data(), l = d.links.filter(function(x){ return x.id === t.getAttribute('data-on'); })[0]; if(!l) return;
        l.on = t.checked; if(!l.on) l.offBy = who(); note(l, l.on ? 'Turned on for homeowners' : 'Turned off'); save(d); C.log(l.on ? 'Turned a store link on' : 'Turned a store link off', prodOf(l).name + ', ' + (RI.storeById(d, l.store) || {}).name, '', 'Store links');
        /* update in place, no full redraw (it blinked): this row's status, the health tiles and the filter counts; the switch keeps focus */
        var x = stateOf(d, l), r = t.closest('.sl-o'); if(r){ r.className = 'sl-o sl-o-' + x.s; var sc = r.querySelector('.sl-cst'); if(sc){ sc.innerHTML = status(x, l); RI.fillIcons(sc); } }
        var tmp = doc.createElement('div'); tmp.innerHTML = linksTab(d);
        ['.hc-tiles', '.pl-chips'].forEach(function(sel){ var a = view.querySelector(sel), b = tmp.querySelector(sel); if(a && b){ a.innerHTML = b.innerHTML; RI.fillIcons(a); } });
        return; }
      if(t.id === 'sl-st'){ F.store = t.value; redrawList(view); }
      if(t.id === 'sl-so'){ F.sort = t.value; redrawList(view); }
    });
    var q = view.querySelector('#sl-q'), deb; if(q) q.addEventListener('input', function(){ clearTimeout(deb); deb = setTimeout(function(){ F.q = q.value; redrawList(view); }, 200); });
  }
  function redrawList(view){ var el = view.querySelector('#sl-list'); if(el){ el.innerHTML = listHtml(data()); RI.fillIcons(el); } }

  C.route('/store-links', function(view){ render(view, 'links'); }, {nav:'storelinks', perm:'storelinks.view'});
  C.route('/store-links/:tab', function(view, p){ render(view, p.tab); }, {nav:'storelinks', perm:'storelinks.view'});
})();
