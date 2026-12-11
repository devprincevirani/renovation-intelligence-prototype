/* Console: the Website group (user, Dec 9). Everything about the public site in one place: Pages, Area pages, Blog
   (console/blog.js) and Brand and theme.
   - Pages: each main public page's search and sharing values: title, description, web address (slug) and image.
     Staff with content rights set them; they apply at once (like the blog) and go in the audit log. Stored as
     con.pageSeo[path]; an empty value means the page's own (its <title>, meta description, its address, no image).
     The public pages read them in site.js. One flat list (user: "all pages are public pages", no groups). The pages
     under Renovation cost (areas, house types) are not listed: there will be many, so they get theirs in Area pages.
     Blog articles keep theirs in the blog editor, section 8. A page opens in its own editor, like a blog article:
     the fields on the left, how a search result and a share show it on the right, one bar to save (user, Dec 9: no drawer).
   - Area pages and Brand and theme: the pages only, for now (user, Dec 9: "create menu and page only"). */
(function(){
  var RI = window.RI, C = RI.Con, doc = document;
  if(!C) return;
  var esc = RI.esc;
  var TITLE_MAX = 60, DESC_MAX = 160;
  /* The main public pages search engines may show. Account pages (log in, sign up, password, invites, shared reports) are kept
     out of search, so they have no search settings here */
  var PAGES = [['', 'Home'], ['how-it-works/', 'How it works'], ['pricing/', 'Pricing'], ['professionals/', 'For professionals'], ['sample/', 'Sample report'],
    ['renovation-cost/', 'Renovation cost'], ['blog/', 'Blog'], ['referral/', 'Referral program'], ['waitlist/', 'Waitlist'], ['contact/', 'Contact'],
    ['terms/', 'Terms of use'], ['privacy/', 'Privacy'], ['disclaimer/', 'Disclaimer']];
  /* Every area page's path (Website > Area pages), so no page and area share an address */
  var areaPaths = function(){ var all = RI.AREAS_ALL || {}; return Object.keys(all).map(function(k){ return ['renovation-cost/' + (all[k].slug || k) + '/', all[k].name]; }); };
  var PHOTOS = ['hero-kitchen-remodel.jpg', 'kitchen-dated-wide.jpg', 'kitchen-dated.jpg', 'cabinet-run.jpg', 'wood-floor.jpg', 'brick-ranch.jpg', 'colonial.jpg', 'split-level.jpg', 'livonia-street.jpg', 'questions-painter.jpg',
                'rooms/living-arches.jpg', 'rooms/basement-finished.jpg', 'rooms/bath-tub.jpg', 'rooms/bedroom-front.jpg'];
  var nameOf = function(path){ return (PAGES.filter(function(p){ return p[0] === path; })[0] || [path, path])[1]; };
  var seo = function(){ return C.get('pageSeo', {}) || {}; };
  var imgSrc = function(v){ return !v ? '' : /^data:/.test(v) ? v : RI.img(v); };
  var slugOk = function(s){ return /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/.test(s); };
  /* The Home page has an empty path; in the address it is "home" */
  var token = function(path){ return path === '' ? 'home' : path; };
  var untoken = function(t){ return t === 'home' ? '' : t; };

  /* Each page's own title and description, read from the page itself (its HTML), once */
  var OWN = {};
  function own(path){
    if(OWN[path]) return Promise.resolve(OWN[path]);
    return fetch(RI.ROOT + path, {cache:'no-cache'}).then(function(r){ return r.ok ? r.text() : ''; }).catch(function(){ return ''; }).then(function(html){
      var d = new DOMParser().parseFromString(html || '', 'text/html'), m = d.querySelector('meta[name="description"]');
      OWN[path] = {title:(d.querySelector('title') || {}).textContent || nameOf(path) + ' | Renovation Intelligence', desc:m ? m.getAttribute('content') || '' : ''};
      return OWN[path];
    });
  }
  /* What the page shows now: the saved value, else its own */
  function shown(path){ var s = seo()[path] || {}, o = OWN[path] || {}; return {title:s.title || o.title || '', desc:s.desc || o.desc || '', slug:s.slug || path.replace(/\/$/, ''), img:s.img || '', changed:!!(s.title || s.desc || s.slug || s.img)}; }
  function lastSave(path){ return (C.get('audit', []) || []).filter(function(a){ return (a.action === 'Page SEO saved' || a.action === 'Page search settings saved') && a.what.indexOf('(/' + path + ')') > -1; })[0]; }

  C.route('/pages', function(view){
    var q = C.query();
    if(q.edit != null && PAGES.some(function(p){ return p[0] === untoken(q.edit); })) return editor(view, untoken(q.edit));
    list(view);
  }, {nav:'pages', perm:'content.edit'});

  /* ---------- The list (redesigned Dec 9: "too simple, looks AI made"). Built around what an admin needs from SEO:
     what to fix first, what a search result really shows (the site icon, name and path, then the whole title and
     description: no fade, user Dec 9, the row has room for all of it), and quiet states ("Default", or who edited it and when).
     Each row: the page, its search result and a pencil to edit (user, Dec 9: no warnings and no image in the row; the
     tabs show the problems). On top, one tab per check with how many pages fail it, plus Edited (user picked the counts from the options page,
     Dec 9, then asked for them in the tab line, not as cards; "Needs a fix" went: it listed every page). The words say "search results", never
     one search engine: the admin may use another one (user, Dec 9) ---------- */
  function issues(s){
    var out = [];
    if(s.title.length > TITLE_MAX) out.push(['Title too long', 'Search results cut titles after about ' + TITLE_MAX + ' characters. This one has ' + s.title.length + '.', 'title']);
    if(!s.desc.trim()) out.push(['No description', 'Search engines write their own from the page.', 'desc']); else if(s.desc.length > DESC_MAX) out.push(['Description too long', 'Search results cut descriptions after about ' + DESC_MAX + ' characters. This one has ' + s.desc.length + '.', 'desc']); else if(s.desc.length < 70) out.push(['Description too short', 'Write 70 to ' + DESC_MAX + ' characters.', 'desc']);
    if(!s.img) out.push(['No share image', 'A shared link shows no picture.', 'image']);
    return out;
  }
  function list(view){
    var term = '', tab = ['title', 'desc', 'image', 'edited'].indexOf(C.query().tab) > -1 ? C.query().tab : 'all';
    view.innerHTML = C.page({kicker:'Website', title:'SEO',
      sub:'What each public page shows in search results and when it is shared: its SEO title, meta description, URL slug and image.',
      body:'<div class="wp-bar2"><div id="wp-tabs"></div>' + C.search('wp-q', 'Find a page', '') + '</div><div id="wp-body"><div class="c-empty">' + RI.icon('clock') + '<p>Reading the pages…</p></div></div>' +
        '<div class="c-mt">' + C.note('Area pages get their SEO in <a href="#/area-pages">Area pages</a>, and blog articles in <a href="#/blog">Blog</a>, section 8. Log in, sign up and the other account pages are kept out of search results, so they are not listed.', 'info') + '</div>'});
    RI.fillIcons(view);
    function draw(){
      var info = PAGES.map(function(p){ var s = shown(p[0]); return {p:p, s:s, iss:issues(s)}; });
      var fails = function(x, k){ return k === 'all' || (k === 'edited' ? x.s.changed : x.iss.some(function(t){ return t[2] === k; })); };
      var count = function(k){ return info.filter(function(x){ return fails(x, k); }).length; };
      /* A description can also be missing or too short; then the tab says "to fix" */
      var dOther = info.some(function(x){ return x.iss.some(function(t){ return t[2] === 'desc' && t[0] !== 'Description too long'; }); });
      doc.getElementById('wp-tabs').innerHTML = C.seg('wp-tab', [['all', 'All pages', count('all')], ['title', 'Titles too long', count('title')],
        ['desc', dOther ? 'Descriptions to fix' : 'Descriptions too long', count('desc')], ['image', 'No share image', count('image')], ['edited', 'Edited', count('edited')]], tab);
      var v = term.toLowerCase(), rows = info.filter(function(x){ return fails(x, tab) && (!v || (x.p[1] + ' /' + x.p[0] + ' ' + x.s.title).toLowerCase().indexOf(v) > -1); });
      var el = doc.getElementById('wp-body'), fav = RI.img('favicon.svg');
      el.innerHTML = rows.length ? '<ul class="wp-list" role="list">' + rows.map(function(x){
          var s = x.s, path = s.slug ? ' &rsaquo; ' + esc(s.slug.split('/').join(' › ')) : '', a = lastSave(x.p[0]);
          return '<li class="wp-row"><a class="wp-hit" href="#/pages?edit=' + encodeURIComponent(token(x.p[0])) + '" aria-label="Edit the SEO of ' + esc(x.p[1]) + '">' +
            '<span class="wp-page"><b>' + esc(x.p[1]) + '</b><span class="wp-when">' + (s.changed ? '<i class="wp-dot ed" aria-hidden="true"></i>Edited' + (a ? ' ' + C.ago(a.at) + ' by ' + esc(a.by) : '') : '<i class="wp-dot" aria-hidden="true"></i>Default') + '</span></span>' +
            '<span class="wp-res"><span class="wp-site"><img class="wp-fav" src="' + fav + '" alt=""><span><b>Renovation Intelligence</b><small>renovationintelligence.example' + path + '</small></span></span>' +
              '<span class="wp-rt">' + esc(s.title) + '</span><span class="wp-rd">' + (s.desc ? esc(s.desc) : '<em>No description yet. Search engines write one from the page.</em>') + '</span></span>' +
            /* The whole row is the link; the pencil only shows it (a real button can't sit inside a link). Its word is a
               tooltip (user, Dec 9: "remove edit text, show it on a tooltip") */
            '<span class="wp-edit" data-hint="Edit" aria-hidden="true">' + RI.icon('pencil', 'i-sm') + '</span></a></li>';
        }).join('') + '</ul>'
        : '<div class="c-empty">' + RI.icon(term ? 'search' : 'check') + '<p>' + (term ? 'No page matches “' + esc(term) + '”.' : tab === 'edited' ? 'No page has been edited yet.' : 'Every page passes this check.') + '</p></div>';
      RI.fillIcons(el); RI.fillIcons(doc.getElementById('wp-tabs'));
      /* On a phone the tab line scrolls sideways: keep the chosen tab in view (a link can open on any tab) */
      var bar = doc.getElementById('wp-tab'), on = bar && bar.querySelector('[aria-selected="true"]');
      if(on && bar.scrollWidth > bar.clientWidth){ var d = on.getBoundingClientRect().left - bar.getBoundingClientRect().left; if(d < 0 || d + on.offsetWidth > bar.clientWidth) bar.scrollLeft += d - 8; }
    }
    Promise.all(PAGES.map(function(p){ return own(p[0]); })).then(draw);
    doc.getElementById('wp-q').addEventListener('input', function(){ term = this.value.trim(); draw(); });
    view.addEventListener('click', function(e){
      var b = e.target.closest('#wp-tab [data-v]'); if(!b) return;
      tab = b.getAttribute('data-v'); history.replaceState(null, '', '#/pages' + (tab === 'all' ? '' : '?tab=' + tab)); draw();
      doc.querySelector('#wp-tab [data-v="' + tab + '"]').focus();   /* the tabs are redrawn; keep the focus */
    });
  }

  /* ---------- One page: its editor, like a blog article. The fields on the left; how a search result and a share show it on the
     right; a bar at the bottom that turns into the save bar once something changes (c-savebar, so leaving asks first).
     A value equal to the page's own is not saved, so the list says "The page's own" until something really changes ---------- */
  function editor(view, path){
    var home = path === '', ownSlug = path.replace(/\/$/, '');
    view.innerHTML = C.page({back:['#/pages', 'All pages'], kicker:'Website &middot; SEO', title:esc(nameOf(path)), body:'<div class="c-empty">' + RI.icon('clock') + '<p>Reading the page…</p></div>'});
    RI.fillIcons(view);
    own(path).then(function(o){
      var s0 = seo()[path] || {}, f, saved;
      function start(){ s0 = seo()[path] || {}; f = {title:s0.title || o.title, desc:s0.desc || o.desc, slug:s0.slug || ownSlug, img:s0.img || ''}; saved = JSON.stringify(f); }
      start();
      var box = function(n, label, forId, inner, help){
        return '<div class="gu-f field"><div class="gu-f-h"><span class="gu-n">' + n + '</span>' + (forId ? '<label for="' + forId + '">' + label + '</label>' : '<span class="gu-f-l">' + label + '</span>') + '</div>' +
          (help ? '<p class="gu-help">' + help + '</p>' : '') + inner + '<span class="err"></span></div>';
      };
      function dvHTML(){ return f.img ? '<img src="' + imgSrc(f.img) + '" alt="">' + '<button type="button" class="pf-rm" aria-label="Remove the image">' + RI.icon('x') + '</button>' : ''; }
      function stateLine(){ var a = lastSave(path); return JSON.stringify(f) !== saved ? '' : (seo()[path] ? 'Changed' + (a ? ' ' + C.ago(a.at) + ' by ' + esc(a.by) : '') : 'Shows the page\'s own title, description and address'); }
      view.innerHTML = C.page({back:['#/pages', 'All pages'], kicker:'Website &middot; SEO', title:esc(nameOf(path)),
        sub:'<span id="wp-state">' + (seo()[path] ? '<span class="lb lb-pub">Changed</span>' : '<span class="lb lb-off">The page\'s own</span>') + '</span> <code class="wp-path">/' + esc(path) + '</code>',
        actions:'<a class="btn btn-secondary" href="' + RI.url(path) + '" target="_blank" rel="noopener">' + RI.icon('eye', 'i-sm') + 'View the page</a>',
        body:'<div class="gu-grid bg-ed wp-ed"><div class="gu-form bg-form" id="wp-form">' +
            box(1, 'SEO title', 'wp-t', '<input class="input" id="wp-t" autocomplete="off"><div class="wp-under"><button type="button" class="linkbtn small wp-own" data-own="title">Use the page\'s own</button><span class="gu-count" id="wp-tc"></span></div>', 'Shown as the link in search results and as the browser tab.') +
            box(2, 'Meta description', 'wp-d', '<textarea class="input" id="wp-d" rows="3"></textarea><div class="wp-under"><button type="button" class="linkbtn small wp-own" data-own="desc">Use the page\'s own</button><span class="gu-count" id="wp-dc"></span></div>', 'The short text under the link in search results, and under the image when the page is shared.') +
            box(3, 'URL slug', home ? '' : 'wp-s', home ? '<p class="wp-lock">' + RI.icon('lock', 'i-sm') + '<span>The home page is always <code>/</code>.</span></p>'
              : '<div class="bg-slug"><span>/</span><input class="input" id="wp-s" autocomplete="off" spellcheck="false"></div><div class="wp-under"><button type="button" class="linkbtn small wp-own" data-own="slug">Use the page\'s own</button></div>', home ? '' : 'Lowercase words joined by hyphens. Changing the address of a live page breaks links to it.') +
            box(4, 'SEO image', '', '<label class="pf-drop" id="wp-drop" for="wp-file"><span class="pf-dv" id="wp-dv"></span><span class="pf-dt"><b id="wp-dt"></b><small>A wide photo works best (1200 by 630). Up to 1.5 MB.</small></span></label><input type="file" id="wp-file" accept="image/*" class="sr">' +
              '<div class="bg-lib"><label class="small" for="wp-lib">Or use a photo from the site</label><span class="c-select sm"><select id="wp-lib"><option value="">Choose a photo</option>' + PHOTOS.map(function(x){ return '<option value="' + x + '">' + x + '</option>'; }).join('') + '</select></span></div>', 'Shown when someone shares the page, for example in a message or on social media.') +
          '</div>' +
          '<aside class="gu-side" aria-label="Previews and checks">' +
            '<section class="gu-pane"><header><h3>In search results</h3></header><div id="wp-serp"></div></section>' +
            '<section class="gu-pane"><header><h3>When shared</h3><span class="small muted">A link in a message or a post</span></header><div id="wp-share"></div></section>' +
            '<section class="gu-pane" id="wp-ck"></section></aside></div>' +
          '<div id="wp-bar"></div>'});
      RI.fillIcons(view);
      var $ = function(id){ return doc.getElementById(id); };
      $('wp-t').value = f.title; $('wp-d').value = f.desc; if(!home) $('wp-s').value = f.slug;
      function others(){ var m = seo(); return PAGES.concat(areaPaths()).filter(function(p){ return p[0] !== path; }).map(function(p){ return (m[p[0]] || {}).slug || p[0].replace(/\/$/, ''); }); }
      function checks(){
        var c = [[f.title.trim().length > 0 && f.title.length <= TITLE_MAX, 'Title fits in search results', 'Keep it to ' + TITLE_MAX + ' characters or fewer. Search results cut longer ones.'],
          [f.desc.trim().length >= 70 && f.desc.length <= DESC_MAX, 'Description fits in search results', 'Write 70 to ' + DESC_MAX + ' characters.'],
          [!!f.img, 'Has an image for sharing', 'Without one, a shared link shows no picture.']];
        var bad = c.filter(function(x){ return !x[0]; }).length;
        return '<header><h3>Checks</h3><span class="gu-ck-n ' + (bad ? 'warn' : 'ok') + '">' + (c.length - bad) + ' of ' + c.length + ' pass</span></header><ul class="gu-ck">' +
          c.map(function(x){ return '<li class="' + (x[0] ? 'ok' : 'warn') + '"><span class="gu-ck-i">' + RI.icon(x[0] ? 'check' : 'warn', 'i-sm') + '</span><span><b>' + x[1] + '</b>' + (x[0] ? '' : '<small>' + x[2] + '</small>') + '</span></li>'; }).join('') + '</ul>';
      }
      function bar(){
        var d = JSON.stringify(f) !== saved, el = $('wp-bar');
        var html = '<div class="' + (d ? 'c-savebar' : 'bg-bar') + '" role="region" aria-label="Page actions"><span>' + RI.icon(d ? 'info' : seo()[path] ? 'check' : 'file', 'i-sm') + '<span>' + (d ? '<b>Unsaved changes.</b> The page shows the saved values until you save.' : stateLine() + '.') + '</span></span>' +
          (d ? '<button type="button" class="btn btn-secondary btn-sm" id="wp-undo">Undo</button><button type="button" class="btn btn-primary btn-sm" id="wp-save">Save changes</button>' : '') + '</div>';
        /* Drawn again only when it changes: redrawing on every key replayed the save bar's slide-in, so it blinked */
        if(el._html === html) return;
        el._html = html; el.innerHTML = html;
        RI.fillIcons(el);
      }
      function draw(){
        $('wp-serp').innerHTML = '<div class="bg-serp"><span class="bg-serp-u">…/' + esc(home ? '' : f.slug + '/') + '</span><b>' + esc(f.title || 'Title') + '</b><span>' + esc(f.desc || 'The description shows here.') + '</span></div>';
        $('wp-share').innerHTML = '<div class="wp-share">' + (f.img ? '<img src="' + imgSrc(f.img) + '" alt="">' : '<span class="wp-share-none">' + RI.icon('image', 'i-sm') + 'No image</span>') +
          '<div class="wp-share-t"><small>renovationintelligence.example</small><b>' + esc(f.title || 'Title') + '</b><span>' + esc(f.desc || '') + '</span></div></div>';
        [['wp-tc', f.title.length, TITLE_MAX], ['wp-dc', f.desc.length, DESC_MAX]].forEach(function(c){ var el = $(c[0]); el.textContent = c[1] + ' of ' + c[2]; el.classList.toggle('over', c[1] > c[2]); });
        $('wp-dv').innerHTML = dvHTML(); $('wp-drop').classList.toggle('has', !!f.img);
        $('wp-dt').textContent = f.img ? 'Replace the image' : 'Drop an image here, or choose a file';
        if(!/^data:/.test(f.img || '')) $('wp-lib').value = f.img || ''; else $('wp-lib').value = '';
        view.querySelectorAll('.wp-own').forEach(function(b){ var k = b.getAttribute('data-own'); b.hidden = f[k] === (k === 'slug' ? ownSlug : o[k]); });
        $('wp-ck').innerHTML = checks(); RI.fillIcons($('wp-ck')); RI.fillIcons($('wp-dv')); bar();
      }
      function read(){ f.title = $('wp-t').value; f.desc = $('wp-d').value; if(!home) f.slug = $('wp-s').value.trim().replace(/^\/+|\/+$/g, ''); draw(); }
      $('wp-form').addEventListener('input', function(e){ if(e.target.type === 'file' || e.target.id === 'wp-lib') return;   /* the photo list has its own change handler */ if(e.target.getAttribute('aria-invalid') === 'true') RI.form.setInvalid(e.target, ''); read(); });
      $('wp-lib').addEventListener('change', function(){ if(this.value){ f.img = this.value; draw(); } });
      function readFile(file){
        if(!file) return;
        if(!/^image\//.test(file.type)){ RI.toast('Choose an image file, such as a JPG or PNG.', 'warn'); return; }
        if(file.size > 1.5 * 1024 * 1024){ RI.toast('That image is over 1.5 MB. Choose a smaller one.', 'warn'); return; }
        var rd = new FileReader(); rd.onload = function(){ f.img = rd.result; draw(); }; rd.readAsDataURL(file);
      }
      $('wp-file').addEventListener('change', function(){ readFile(this.files && this.files[0]); this.value = ''; });
      var drop = $('wp-drop');
      ['dragenter', 'dragover'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); }); });
      drop.addEventListener('drop', function(e){ readFile(e.dataTransfer && e.dataTransfer.files[0]); });
      drop.addEventListener('click', function(e){ if(!e.target.closest('.pf-rm')) return; e.preventDefault(); e.stopPropagation(); f.img = ''; draw(); $('wp-file').focus(); });
      view.addEventListener('click', function(e){
        var b = e.target.closest('.wp-own');
        if(b){ var k = b.getAttribute('data-own'); f[k] = k === 'slug' ? ownSlug : o[k]; if(k === 'title') $('wp-t').value = f.title; if(k === 'desc') $('wp-d').value = f.desc; if(k === 'slug') $('wp-s').value = f.slug; draw(); return; }
        if(e.target.closest('#wp-undo')){ start(); $('wp-t').value = f.title; $('wp-d').value = f.desc; if(!home) $('wp-s').value = f.slug; draw(); return; }
        if(!e.target.closest('#wp-save')) return;
        if(!f.title.trim()){ RI.form.setInvalid($('wp-t'), 'Give the page a title.'); $('wp-t').focus(); return; }
        if(!home && (!slugOk(f.slug) || others().indexOf(f.slug) > -1)){ RI.form.setInvalid($('wp-s'), others().indexOf(f.slug) > -1 ? 'Another page uses this address.' : 'Use lowercase words joined by hyphens.'); $('wp-s').focus(); return; }
        var m = seo(), rec = {};
        if(f.title.trim() !== o.title) rec.title = f.title.trim();
        if(f.desc.trim() !== o.desc) rec.desc = f.desc.trim();
        if(!home && f.slug !== ownSlug) rec.slug = f.slug;
        if(f.img) rec.img = f.img;
        if(Object.keys(rec).length) m[path] = rec; else delete m[path];
        C.set('pageSeo', m); C.log('Page SEO saved', nameOf(path) + ' (/' + path + ')', '', 'website');
        start(); $('wp-state').innerHTML = seo()[path] ? '<span class="lb lb-pub">Changed</span>' : '<span class="lb lb-off">The page\'s own</span>';
        draw(); RI.toast('SEO saved. ' + nameOf(path) + ' shows it now.', 'check');
      });
      draw();
    });
  }

  /* ---------- Website > Area pages (user, Dec 9; built with /make-ui and the taste skill) ----------
     The public page of each area: add an area and write what its page shows. Saved in con.areas over the five areas of
     data.js; site.js merges them (RI.areasMerge), so the hub, the footer, the home page, the finder and the map follow.
     An area goes on the website only when its page is complete (SEO_CONVERSION 7: its own opening, 3 to 5 questions,
     house types, a photo); hidden, it keeps its page but leaves every list. Staff with content rights; audit-logged */
  var AREA_PHOTOS = PHOTOS.concat(['dearborn-house.jpg', 'livonia-corner.jpg', 'livonia-pines.jpg', 'colonial-brick.jpg']).filter(function(x, i, a){ return a.indexOf(x) === i; });
  var paras = function(t){ return String(t || '').split(/\n\s*\n/).map(function(x){ return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean); };
  C.route('/area-pages', function(view){
    var q = C.query();
    if(q.new != null) return areaEditor(view, null);
    if(q.edit != null) return areaEditor(view, q.edit);
    areaList(view);
  }, {nav:'areas', perm:'content.edit'});

  function areaList(view){
    var tab = ['live', 'hidden'].indexOf(C.query().tab) > -1 ? C.query().tab : 'all', term = '';
    view.innerHTML = C.page({kicker:'Website', title:'Area pages',
      sub:'The public page for each area: what its houses usually need, the common house types, questions and what search shows. An area goes on the website once its page is complete.',
      actions:'<a class="btn btn-primary" href="#/area-pages?new=1">' + RI.icon('plus', 'i-sm') + 'Add an area</a>',
      body:'<div class="wp-bar2"><div id="ar-tabs"></div>' + C.search('ar-q', 'Find an area', '') + '</div><div id="ar-body"></div>'});
    RI.fillIcons(view);
    function draw(){
      var all = RI.areasMerge() || {}, keys = Object.keys(all), live = keys.filter(function(k){ return all[k].live !== false; }).length;
      doc.getElementById('ar-tabs').innerHTML = C.seg('ar-tab', [['all', 'All areas', keys.length], ['live', 'On the website', live], ['hidden', 'Hidden', keys.length - live]], tab);
      var v = term.toLowerCase(), rows = keys.filter(function(k){ var a = all[k]; return (tab === 'all' || (tab === 'live' ? a.live !== false : a.live === false)) && (!v || (a.name + ' ' + (a.region || '') + ' ' + (a.slug || k)).toLowerCase().indexOf(v) > -1); });
      var el = doc.getElementById('ar-body');
      el.innerHTML = rows.length ? '<ul class="ar-list" role="list">' + rows.map(function(k){
          var a = all[k], on = a.live !== false;
          return '<li class="ar-row"><a class="ar-hit" href="#/area-pages?edit=' + encodeURIComponent(k) + '" aria-label="Edit the ' + esc(a.name) + ' page">' +
            '<span class="ar-th">' + (a.img ? '<img src="' + imgSrc(a.img) + '" alt="">' : RI.icon('image', 'i-sm')) + '</span>' +
            '<span class="ar-t"><b>' + esc(a.name) + '</b><small>' + esc(a.region || '') + '</small></span>' +
            '<span class="ar-url">/renovation-cost/' + esc(a.slug || k) + '</span>' +
            '<span class="lb ' + (on ? 'lb-pub' : 'lb-off') + '">' + (on ? 'On the website' : 'Hidden') + '</span>' +
            '<span class="wp-edit" data-hint="Edit" aria-hidden="true">' + RI.icon('pencil', 'i-sm') + '</span></a></li>';
        }).join('') + '</ul>'
        : '<div class="c-empty">' + RI.icon(term ? 'search' : 'pin') + '<p>' + (term ? 'No area matches “' + esc(term) + '”.' : tab === 'hidden' ? 'Every area is on the website.' : 'No area yet. Add the first one.') + '</p></div>';
      RI.fillIcons(el); RI.fillIcons(doc.getElementById('ar-tabs'));
    }
    draw();
    doc.getElementById('ar-q').addEventListener('input', function(){ term = this.value.trim(); draw(); });
    view.addEventListener('click', function(e){
      var b = e.target.closest('#ar-tab [data-v]'); if(!b) return;
      tab = b.getAttribute('data-v'); history.replaceState(null, '', '#/area-pages' + (tab === 'all' ? '' : '?tab=' + tab)); draw();
      doc.querySelector('#ar-tab [data-v="' + tab + '"]').focus();
    });
  }

  /* One area's page, in its own editor like a blog article: the boxes on the left; on the right whether it is on the
     website, a preview of the page's top, the search result and the checks. One bar to save */
  function areaEditor(view, key){
    var all = RI.areasMerge() || {}, isNew = key == null, base = isNew ? null : all[key];
    var head = {back:['#/area-pages', 'All areas'], kicker:'Website &middot; Area pages'};
    if(!isNew && !base){ view.innerHTML = C.page(Object.assign(head, {title:'Area not found', body:C.note('This area does not exist. Go back to the list to pick another one.', 'info')})); RI.fillIcons(view); return; }
    var own = !isNew && (RI.AREA_FOLDERS || []).indexOf(key) > -1, f, saved, slugTouched = !isNew;
    function start(){
      var a = isNew ? {name:'', region:'', slug:'', img:'', alt:'', intro:[], types:[], faq:[], seo:{}, live:false} : (RI.areasMerge() || {})[key];
      f = {name:a.name || '', region:a.region || '', slug:a.slug || key || '', img:a.img || '', alt:a.alt || '', intro:(a.intro || []).join('\n\n'), types:(a.types || []).slice(),
        faq:(a.faq && a.faq.length ? a.faq : isNew ? [['', ''], ['', ''], ['', '']] : RI.areaFaqDefault(a.name)).map(function(x){ return [x[0], x[1]]; }),
        seoTitle:(a.seo || {}).title || '', seoDesc:(a.seo || {}).desc || '', seoImg:(a.seo || {}).img || '', live:!isNew && a.live !== false};
      saved = JSON.stringify(f);
    }
    start();
    var box = function(n, label, forId, inner, help){
      return '<div class="gu-f field"><div class="gu-f-h"><span class="gu-n">' + n + '</span>' + (forId ? '<label for="' + forId + '">' + label + '</label>' : '<span class="gu-f-l">' + label + '</span>') + '</div>' +
        (help ? '<p class="gu-help">' + help + '</p>' : '') + inner + '<span class="err"></span></div>';
    };
    view.innerHTML = C.page(Object.assign(head, {title:isNew ? 'New area' : esc(f.name),
      sub:isNew ? 'Write its page, then put it on the website when the checks pass.' : '<span id="ar-state"></span> <code class="wp-path">/renovation-cost/' + esc(f.slug) + '</code>',
      actions:isNew ? '' : '<a class="btn btn-secondary" href="' + RI.areaUrl(key) + '" target="_blank" rel="noopener">' + RI.icon('eye', 'i-sm') + 'View the page</a>',
      body:'<div class="gu-grid bg-ed ar-ed"><div class="gu-form bg-form" id="ar-form">' +
          box(1, 'Name and region', '', '<div class="ar-two"><div class="ar-fl"><label for="ar-name">Area name</label><input class="input" id="ar-name" autocomplete="off"></div>' +
            '<div class="ar-fl"><label for="ar-region">Region line</label><input class="input" id="ar-region" autocomplete="off" placeholder="For example, Wayne County, Michigan"></div></div>', 'The name is the heading of the page; the region line sits under it.') +
          box(2, 'Web address', 'ar-slug', '<div class="bg-slug"><span>/renovation-cost/</span><input class="input" id="ar-slug" autocomplete="off" spellcheck="false"></div>',
            own ? 'Lowercase words joined by hyphens. The first five areas keep their folder in the prototype; a new address is kept for the real build.' : 'Lowercase words joined by hyphens. It follows the name until you change it.') +
          box(3, 'Photo', '', '<label class="pf-drop" id="ar-drop" for="ar-file"><span class="pf-dv" id="ar-dv"></span><span class="pf-dt"><b id="ar-dt"></b><small>A wide photo of a typical street or house works best. Up to 1.5 MB.</small></span></label><input type="file" id="ar-file" accept="image/*" class="sr">' +
            '<div class="bg-lib"><label class="small" for="ar-lib">Or use a photo from the site</label><span class="c-select sm"><select id="ar-lib"><option value="">Choose a photo</option>' + AREA_PHOTOS.map(function(x){ return '<option value="' + x + '">' + x + '</option>'; }).join('') + '</select></span></div>' +
            '<div class="ar-fl"><label for="ar-alt">Photo description</label><input class="input" id="ar-alt" autocomplete="off" placeholder="What the photo shows, for people who cannot see it"></div>') +
          box(4, 'Opening', 'ar-intro', '<textarea class="input" id="ar-intro" rows="7"></textarea><span class="gu-count" id="ar-ic"></span>', 'The houses in this area and what they usually need: 1 to 3 short paragraphs, an empty line between them.') +
          box(5, 'Common house types', '', '<div class="ar-types" role="group" aria-label="Common house types">' + Object.keys(RI.TYPES).map(function(k){ return '<label class="ar-type"><input type="checkbox" value="' + k + '"><span><b>' + esc(RI.TYPES[k].name) + '</b><small>' + esc(RI.TYPES[k].era) + '</small></span></label>'; }).join('') + '</div>', 'The house types most common here. Their drawings and what they usually get show on the page.') +
          box(6, 'Questions', '', '<ol class="ar-faq" id="ar-faq"></ol><button type="button" class="btn btn-secondary btn-sm ar-add" id="ar-add">' + RI.icon('plus', 'i-sm') + 'Add a question</button>', 'Three to five real questions people ask about renovating here, each with a direct answer.') +
          box(7, 'Search and sharing', '', '<div class="ar-fl"><label for="ar-st">SEO title</label><input class="input" id="ar-st" autocomplete="off"><div class="wp-under"><small class="ar-auto" id="ar-st-a"></small><span class="gu-count" id="ar-stc"></span></div></div>' +
            '<div class="ar-fl"><label for="ar-sd">Meta description</label><textarea class="input" id="ar-sd" rows="3"></textarea><div class="wp-under"><small class="ar-auto" id="ar-sd-a"></small><span class="gu-count" id="ar-sdc"></span></div></div>' +
            '<div class="ar-fl"><label for="ar-si">SEO image</label><span class="c-select"><select id="ar-si"><option value="">The area photo</option>' + AREA_PHOTOS.map(function(x){ return '<option value="' + x + '">' + x + '</option>'; }).join('') + '</select></span></div>', 'Left empty, each one is made from the name and stays up to date.') +
        '</div>' +
        '<aside class="gu-side" aria-label="Status, preview and checks">' +
          '<section class="gu-pane ar-live" id="ar-live"></section>' +
          '<section class="gu-pane"><header><h3>Page preview</h3><span class="small muted">The top of the page</span></header><div id="ar-pv"></div></section>' +
          '<section class="gu-pane"><header><h3>In search results</h3></header><div id="ar-serp"></div></section>' +
          '<section class="gu-pane" id="ar-ck"></section></aside></div>' +
        '<div id="ar-bar"></div>'}));
    RI.fillIcons(view);
    var $ = function(id){ return doc.getElementById(id); };
    function fill(){
      $('ar-name').value = f.name; $('ar-region').value = f.region; $('ar-slug').value = f.slug; $('ar-alt').value = f.alt; $('ar-intro').value = f.intro;
      $('ar-st').value = f.seoTitle; $('ar-sd').value = f.seoDesc; $('ar-si').value = f.seoImg;
      view.querySelectorAll('.ar-type input').forEach(function(c){ c.checked = f.types.indexOf(c.value) > -1; });
      drawFaq();
    }
    function drawFaq(){
      var n = f.faq.length;
      $('ar-faq').innerHTML = f.faq.map(function(x, i){
        return '<li class="ar-q"><div class="ar-qh"><span class="ar-qn">Question ' + (i + 1) + '</span><span class="ar-qa">' +
          '<button type="button" class="icon-btn" data-up="' + i + '" aria-label="Move question ' + (i + 1) + ' up"' + (i ? '' : ' disabled') + '>' + RI.icon('arrow', 'i-sm') + '</button>' +
          '<button type="button" class="icon-btn" data-down="' + i + '" aria-label="Move question ' + (i + 1) + ' down"' + (i < n - 1 ? '' : ' disabled') + '>' + RI.icon('arrow', 'i-sm') + '</button>' +
          '<button type="button" class="icon-btn" data-del="' + i + '" aria-label="Remove question ' + (i + 1) + '">' + RI.icon('x', 'i-sm') + '</button></span></div>' +
          '<input class="input" data-q="' + i + '" placeholder="The question" aria-label="Question ' + (i + 1) + '" value="' + esc(x[0]) + '">' +
          '<textarea class="input" data-a="' + i + '" rows="3" placeholder="A direct answer" aria-label="Answer to question ' + (i + 1) + '">' + esc(x[1]) + '</textarea></li>';
      }).join('');
      $('ar-add').disabled = n >= 5;
      RI.fillIcons($('ar-faq'));
    }
    function checks(){
      var intro = paras(f.intro), full = f.faq.filter(function(x){ return x[0].trim() && x[1].trim(); }).length, auto = RI.areaSeoAuto({name:f.name || 'this area', st:own ? 'MI' : ''});
      var t = f.seoTitle.trim() || auto.title, d = f.seoDesc.trim() || auto.desc;
      return [
        [!!f.name.trim() && slugOk(f.slug), 'A name and a web address', 'Give the area a name and an address in lowercase words joined by hyphens.', true],
        [intro.length >= 1 && intro.length <= 3 && intro.join(' ').length >= 80, 'Its own opening', '1 to 3 paragraphs, at least a few sentences, about the houses here.', true],
        [full >= 3 && full <= 5 && full === f.faq.length, '3 to 5 questions with answers', 'Every question needs its answer. ' + full + ' of ' + f.faq.length + ' are complete.', true],
        [f.types.length >= 1, 'At least one house type', 'Pick the house types most common here.', true],
        [!!f.img && f.alt.trim().length >= 10, 'A photo with its description', 'Add a photo and say what it shows.', true],
        [t.length <= TITLE_MAX && d.length >= 70 && d.length <= DESC_MAX, 'Title and description fit search results', 'Title up to ' + TITLE_MAX + ' characters, description 70 to ' + DESC_MAX + '. It can still go on the website.', false]];
    }
    var blocking = function(){ return checks().filter(function(c){ return c[3] && !c[0]; }); };
    function draw(){
      var auto = RI.areaSeoAuto({name:f.name || 'this area', st:own ? 'MI' : ''}), t = f.seoTitle.trim() || auto.title, d = f.seoDesc.trim() || auto.desc, ip = paras(f.intro);
      $('ar-st').placeholder = auto.title; $('ar-sd').placeholder = auto.desc;
      $('ar-st-a').textContent = f.seoTitle.trim() ? '' : 'Automatic'; $('ar-sd-a').textContent = f.seoDesc.trim() ? '' : 'Automatic';
      [['ar-stc', t.length, TITLE_MAX], ['ar-sdc', d.length, DESC_MAX]].forEach(function(c){ var el = $(c[0]); el.textContent = c[1] + ' of ' + c[2]; el.classList.toggle('over', c[1] > c[2]); });
      $('ar-ic').textContent = ip.length + (ip.length === 1 ? ' paragraph' : ' paragraphs');
      $('ar-dv').innerHTML = f.img ? '<img src="' + imgSrc(f.img) + '" alt=""><button type="button" class="pf-rm" aria-label="Remove the photo">' + RI.icon('x') + '</button>' : '';
      $('ar-drop').classList.toggle('has', !!f.img); $('ar-dt').textContent = f.img ? 'Replace the photo' : 'Drop a photo here, or choose a file';
      $('ar-lib').value = /^data:/.test(f.img) ? '' : f.img;
      var where = (f.name || 'This area') + (own ? ', MI' : '');
      $('ar-pv').innerHTML = '<div class="ar-pvb">' + (f.img ? '<img src="' + imgSrc(f.img) + '" alt="">' : '<span class="ar-pvn">' + RI.icon('image', 'i-sm') + 'No photo yet</span>') +
        '<p class="ar-pvh">Renovation cost in ' + esc(where) + '</p><small>' + esc(f.region || 'Region line') + '</small><p class="ar-pvp">' + esc(ip[0] || 'The opening shows here.') + '</p></div>';
      $('ar-serp').innerHTML = '<div class="bg-serp"><span class="bg-serp-u">…/renovation-cost/' + esc(f.slug || 'address') + '/</span><b>' + esc(t) + '</b><span>' + esc(d) + '</span></div>';
      var ck = checks(), bad = ck.filter(function(c){ return !c[0]; }).length;
      $('ar-ck').innerHTML = '<header><h3>Checks</h3><span class="gu-ck-n ' + (bad ? 'warn' : 'ok') + '">' + (ck.length - bad) + ' of ' + ck.length + ' pass</span></header><ul class="gu-ck">' +
        ck.map(function(x){ return '<li class="' + (x[0] ? 'ok' : x[3] ? 'bad' : 'warn') + '"><span class="gu-ck-i">' + RI.icon(x[0] ? 'check' : 'warn', 'i-sm') + '</span><span><b>' + x[1] + '</b>' + (x[0] ? '' : '<small>' + x[2] + '</small>') + '</span></li>'; }).join('') + '</ul>';
      var block = blocking().length;
      $('ar-live').innerHTML = '<div class="ar-lh"><label class="switch em-sw"><input type="checkbox" id="ar-on"' + (f.live ? ' checked' : '') + (!f.live && block ? ' disabled' : '') + '><span class="track"></span><span class="em-swt">' + (f.live ? 'On the website' : 'Hidden') + '</span></label></div>' +
        '<p class="small muted">' + (f.live ? 'It shows in the area list, the footer, the home page and the finder.' : block ? 'Complete ' + block + ' more check' + (block === 1 ? '' : 's') + ' to put it on the website.' : 'Only people with its address can see it. Turn it on to add it to the website.') + '</p>';
      if($('ar-state')){ var on = JSON.parse(saved).live; $('ar-state').innerHTML = '<span class="lb ' + (on ? 'lb-pub' : 'lb-off') + '">' + (on ? 'On the website' : 'Hidden') + '</span>'; }
      RI.fillIcons($('ar-ck')); RI.fillIcons($('ar-dv')); RI.fillIcons($('ar-pv')); bar();
    }
    function bar(){
      var d = JSON.stringify(f) !== saved, el = $('ar-bar'), key2 = d ? 'd' : 's';
      if(el.getAttribute('data-n') === key2) return;   /* redraw only when it says something new (keeps the Save click) */
      el.setAttribute('data-n', key2);
      el.innerHTML = d ? '<div class="c-savebar" role="region" aria-label="Unsaved changes"><span>' + RI.icon('info', 'i-sm') + '<span><b>Unsaved changes.</b> ' + (isNew ? 'The area is added when you save.' : 'The page keeps the saved version until you save.') + '</span></span>' +
          '<button type="button" class="btn btn-secondary btn-sm" id="ar-undo">' + (isNew ? 'Clear' : 'Undo') + '</button><button type="button" class="btn btn-primary btn-sm" id="ar-save">' + (isNew ? 'Add the area' : 'Save changes') + '</button></div>'
        : '<p class="po-saved">' + RI.icon('check', 'i-sm') + (isNew ? 'Nothing written yet.' : 'All changes saved.') + '</p>';
      RI.fillIcons(el);
    }
    function read(){
      f.name = $('ar-name').value; f.region = $('ar-region').value; f.alt = $('ar-alt').value; f.intro = $('ar-intro').value;
      if(!slugTouched){ f.slug = f.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); $('ar-slug').value = f.slug; }
      else f.slug = $('ar-slug').value.trim().replace(/^\/+|\/+$/g, '');
      f.seoTitle = $('ar-st').value; f.seoDesc = $('ar-sd').value; f.seoImg = $('ar-si').value;
      f.types = [].slice.call(view.querySelectorAll('.ar-type input:checked')).map(function(c){ return c.value; });
      view.querySelectorAll('[data-q]').forEach(function(el){ f.faq[+el.getAttribute('data-q')][0] = el.value; });
      view.querySelectorAll('[data-a]').forEach(function(el){ f.faq[+el.getAttribute('data-a')][1] = el.value; });
      draw();
    }
    var form = $('ar-form');
    form.addEventListener('input', function(e){
      var t = e.target; if(t.type === 'file' || t.id === 'ar-lib') return;
      if(t.id === 'ar-slug') slugTouched = true;
      if(t.getAttribute('aria-invalid') === 'true') RI.form.setInvalid(t, '');
      read();
    });
    form.addEventListener('change', function(e){ if(e.target.closest('.ar-type') || e.target.id === 'ar-si') read(); });
    $('ar-lib').addEventListener('change', function(){ if(this.value){ f.img = this.value; draw(); } });
    function readFile(file){
      if(!file) return;
      if(!/^image\//.test(file.type)){ RI.toast('Choose an image file, such as a JPG or PNG.', 'warn'); return; }
      if(file.size > 1.5 * 1024 * 1024){ RI.toast('That photo is over 1.5 MB. Choose a smaller one.', 'warn'); return; }
      var rd = new FileReader(); rd.onload = function(){ f.img = rd.result; draw(); }; rd.readAsDataURL(file);
    }
    $('ar-file').addEventListener('change', function(){ readFile(this.files && this.files[0]); this.value = ''; });
    var drop = $('ar-drop');
    ['dragenter', 'dragover'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function(e){ readFile(e.dataTransfer && e.dataTransfer.files[0]); });
    drop.addEventListener('click', function(e){ if(!e.target.closest('.pf-rm')) return; e.preventDefault(); e.stopPropagation(); f.img = ''; draw(); $('ar-file').focus(); });
    view.addEventListener('change', function(e){
      if(e.target.id !== 'ar-on') return;
      if(e.target.checked && blocking().length){ e.target.checked = false; RI.toast('Complete the checks first.', 'warn'); return; }
      f.live = e.target.checked; draw(); $('ar-on').focus();
    });
    view.addEventListener('click', function(e){
      var b;
      if((b = e.target.closest('[data-up]'))){ var i = +b.getAttribute('data-up'); f.faq.splice(i - 1, 0, f.faq.splice(i, 1)[0]); drawFaq(); draw(); return; }
      if((b = e.target.closest('[data-down]'))){ var j = +b.getAttribute('data-down'); f.faq.splice(j + 1, 0, f.faq.splice(j, 1)[0]); drawFaq(); draw(); return; }
      if((b = e.target.closest('[data-del]'))){ f.faq.splice(+b.getAttribute('data-del'), 1); drawFaq(); draw(); return; }
      if(e.target.closest('#ar-add')){ if(f.faq.length < 5){ f.faq.push(['', '']); drawFaq(); draw(); var qs = view.querySelectorAll('[data-q]'); qs[qs.length - 1].focus(); } return; }
      if(e.target.closest('#ar-undo')){ start(); slugTouched = !isNew; fill(); draw(); return; }
      if(!e.target.closest('#ar-save')) return;
      /* Checks before saving: a name, a unique address, and (on the website) a complete page */
      var allNow = RI.areasMerge() || {}, taken = Object.keys(allNow).filter(function(k){ return k !== key; }).reduce(function(o, k){ o.push(k, allNow[k].slug || k); return o; }, []).concat(PAGES.map(function(p){ return p[0].replace(/\/$/, ''); }), ['area', 'house-types']);
      if(!f.name.trim()){ RI.form.setInvalid($('ar-name'), 'Give the area a name.'); $('ar-name').focus(); return; }
      if(!slugOk(f.slug) || taken.indexOf(f.slug) > -1){ RI.form.setInvalid($('ar-slug'), taken.indexOf(f.slug) > -1 ? 'Another page or area uses this address.' : 'Use lowercase words joined by hyphens.'); $('ar-slug').focus(); return; }
      if(f.live && blocking().length){ RI.toast('This area is on the website: complete the checks, or hide it, to save.', 'warn'); $('ar-ck').scrollIntoView({block:'center', behavior:'smooth'}); return; }
      var k = isNew ? f.slug : key, seed = (RI.AREAS_SEED || {})[k], prev = allNow[k] || {}, m = C.get('areas', {}) || {}, ip = paras(f.intro);
      var rec = {name:f.name.trim(), region:f.region.trim(), slug:f.slug, img:f.img, alt:f.alt.trim(), intro:ip, types:f.types.slice(), faq:f.faq.map(function(x){ return [x[0].trim(), x[1].trim()]; }).filter(function(x){ return x[0] || x[1]; }),
        seo:{}, live:!!f.live};
      if(f.seoTitle.trim()) rec.seo.title = f.seoTitle.trim(); if(f.seoDesc.trim()) rec.seo.desc = f.seoDesc.trim(); if(f.seoImg) rec.seo.img = f.seoImg;
      rec.county = seed && rec.region === seed.county + ', Michigan' ? seed.county : rec.region;
      rec.blurb = seed && JSON.stringify(ip) === JSON.stringify(seed.intro) ? seed.blurb : RI.areaBlurb(ip);
      if(seed && f.img !== seed.img){ rec.cap = ''; rec.w = 0; rec.h = 0; }   /* a new photo has no caption or size of its own */
      var wasLive = prev.live !== false && !isNew;
      m[k] = rec; C.set('areas', m); RI.areasMerge();
      C.log(isNew ? 'Area page added' : 'Area page saved', rec.name + ' (/renovation-cost/' + rec.slug + ')', '', 'website');
      if(!isNew && wasLive !== rec.live) C.log(rec.live ? 'Area page put on the website' : 'Area page hidden', rec.name, '', 'website');
      if(isNew && rec.live) C.log('Area page put on the website', rec.name, '', 'website');
      RI.toast(isNew ? rec.name + ' is added.' + (rec.live ? ' It is on the website.' : ' It stays hidden until you turn it on.') : 'Saved. The ' + rec.name + ' page shows it now.', 'check');
      if(isNew){ history.replaceState(null, '', '#/area-pages?edit=' + encodeURIComponent(k)); areaEditor(view, k); return; }
      start(); fill(); $('ar-bar').removeAttribute('data-n'); draw();
    });
    fill(); draw();
  }

  /* ---------- Website > Brand and theme (user, Dec 9; built with /make-ui and the taste skill) ----------
     Sam's five colours, the heading and body fonts, and the tag colours homeowners see. The form on the left, a live style
     tile (DESIGN.md: "a new pair is shown on the style tile first") and the contrast checks on the right. Save is blocked
     while a pair reads under 4.5:1. Saved as con.theme (only what differs); site.js applies it on the website and in the
     app, not in the console. Sam only; every change goes in the audit log ---------- */
  /* Each colour is named by where it shows (user, Dec 10: "Deep Forest" confuses once the colour is changed); Sam's own
     names stay in the audit search below so older entries are still found */
  var COLORS = [['forest', 'Main colour', 'Buttons, links, the menu and dark bands'], ['bronze', 'Highlight colour', 'Small labels, lines and icons'], ['ivory', 'Page background', 'Behind every page'], ['charcoal', 'Text colour', 'Headings and body text'], ['stone', 'Lines and borders', 'Dividers and card edges']];
  var TAGS = [['ok', 'Priced', 'A line with its Low and High'], ['info', 'Guidance', 'A house system we explain, never price'], ['warn', 'Sample', 'Example content, not a real house'], ['bad', 'Needs attention', 'A problem to fix'], ['state', 'Not priced yet', 'A dashed outline: unverified or needs a size']];
  /* Ready-made themes (user, Dec 9: "4 preset themes", as a product manager would). Each passes every contrast check
     (4.5:1 and more), keeps one accent, keeps the tag colours and pairs two fonts from the list. Sam's palette comes
     first: it is the brand, and it replaces the old "Reset to Sam's palette" button */
  var THEMES = [
    ['sam', 'Sam\'s palette', 'The brand: forest, bronze and ivory', null],
    ['harbor', 'Harbor', 'Deep navy and brass, calm and trusted', {colors:{forest:'#1F3A56', bronze:'#9C7A4B', ivory:'#F4F2EE', charcoal:'#262B31', stone:'#D3CDC4'}, fonts:{display:'Manrope', body:'Source Sans 3'}}],
    ['clay', 'Clay', 'Terracotta and warm sand, homely', {colors:{forest:'#7E3A26', bronze:'#B0814F', ivory:'#F7F1EA', charcoal:'#33291F', stone:'#DDCBB6'}, fonts:{display:'Fraunces', body:'Work Sans'}}],
    ['sage', 'Sage', 'Soft green and oak, natural', {colors:{forest:'#2E4A3A', bronze:'#9F7650', ivory:'#F2F3EC', charcoal:'#2A2F2A', stone:'#CDD2C0'}, fonts:{display:'Outfit', body:'Figtree'}}],
    /* Night (user, Dec 10: a dark theme in place of Slate). Dark page, light text, a light main colour with dark button
       text, and tag colours made for a dark page; every pair reads at 7.3:1 or more */
    ['night', 'Night', 'Dark: charcoal, sea green and brass', {colors:{forest:'#7FBFAE', bronze:'#D9AE7E', ivory:'#15191A', charcoal:'#ECE6DC', stone:'#343C3E'}, fonts:{display:'Outfit', body:'Figtree'},
      tags:{ok:['#8FD3A0', '#1E3326'], info:['#9CC8E6', '#1C2C38'], warn:['#E8C27A', '#3A2E17'], bad:['#F0A396', '#3D201C'], state:['#C9C2B8', '#6E675F']}}]];
  C.route('/brand', function(view){
    var X = RI.color, D = RI.THEME_DEFAULT, sv;
    function info(title, text){ return '<span class="rl-cus po-i" tabindex="0" role="img" data-hint-title="' + esc(title) + '" data-hint="' + esc(text) + '" aria-label="' + esc(title + ': ' + text) + '">' + RI.icon('info', 'i-sm') + '</span>'; }
    function last(re){ var a = (C.get('audit', []) || []).filter(function(x){ return x.action === 'Theme changed' && re.test(x.what); })[0]; return a ? '<small class="po-last">Changed ' + C.ago(a.at) + ' by ' + esc(a.by) + '</small>' : ''; }
    /* every font on offer, once, so the lists and the tile show each in its own face */
    if(!doc.getElementById('th-fonts')){ var fl = doc.createElement('link'); fl.id = 'th-fonts'; fl.rel = 'stylesheet'; fl.href = RI.fontHref(RI.FONTS.display.concat(RI.FONTS.body).map(function(f){ return f[0]; })); doc.head.appendChild(fl); }
    /* A colour: its swatch (the browser's picker) and its hex, kept in step */
    function swatch(id, val, name){ return '<span class="th-pick"><input type="color" class="th-sw" id="' + id + '-s" value="' + val + '" aria-label="' + esc(name) + ', pick a colour"><input class="input th-hex" id="' + id + '" value="' + val + '" maxlength="7" spellcheck="false" autocomplete="off" aria-label="' + esc(name) + ', hex"></span>'; }
    function card(id, title, help, lastHtml, body){ return '<section class="c-card th-card" aria-labelledby="' + id + '"><header class="th-h"><span class="po-ht"><h2 id="' + id + '">' + title + '</h2>' + info(title, help) + '</span>' + (lastHtml || '') + '</header>' + body + '</section>'; }
    function fontSel(id, list, cur){ return '<span class="c-select th-fsel"><select id="' + id + '">' + list.map(function(f){ return '<option value="' + esc(f[0]) + '"' + (f[0] === cur ? ' selected' : '') + ' style="font-family:' + esc(RI.fontStack(f[0])) + '">' + esc(f[0]) + (f[0] === (id === 'th-fd' ? D.fonts.display : D.fonts.body) ? ' (Sam\'s)' : '') + '</option>'; }).join('') + '</select></span>'; }
    /* The tile: a small page in the theme, built from the website's own classes (buttons, labels, tags, links) */
    function tile(){
      return '<div class="th-tile" id="th-tile"><div class="th-tbar"><span class="th-logo" id="th-tlogo"></span><span class="th-tnav">How it works<span>Pricing</span></span></div>' +
        '<div class="th-tpg"><p class="label">Renovation cost</p><p class="th-th">Renovation cost for one specific house</p>' +
          '<p class="th-tp">See what your home could become and know what it could cost. <a href="#" tabindex="-1">How it works</a></p>' +
          '<div class="th-tbtns"><span class="btn btn-primary btn-sm">Start your estimate</span><span class="btn btn-secondary btn-sm">See a sample</span></div>' +
          '<div class="th-tcard"><div class="th-tct"><b>Kitchen</b><small>Standard</small></div><div class="th-ttags"><span class="state state-priced">Priced</span><span class="state state-guidance">Guidance</span><span class="state state-sample">Sample</span><span class="state th-tbad">Needs attention</span><span class="state state-unverified">Not priced yet</span></div></div>' +
          '<div class="th-tinv"><span class="label">Before you buy</span><b>Know what the house needs</b></div></div></div>';
    }
    function saved(){ return RI.themeMerge(C.get('theme', null)); }
    /* Option A (user, Dec 10, picked from mockups/brand-page-redesign): the themes on top, the rest in four tabs, the
       preview beside the form with New / In use now, contrast as one line (See all) and flagged at its own field.
       Phone and tablet: a bar at the bottom opens the preview in a sheet */
    var TABS = [['logo', 'Logo and icon', 'image'], ['colors', 'Colours', 'palette'], ['fonts', 'Fonts', 'type'], ['tags', 'Tag colours', 'tag']], tab = 'logo', bs;   /* the first tab, Logo and icon, opens first (user, Dec 10) */
    /* Your own themes (user, Dec 10, approved from mockups/custom-themes). con.themes holds them; con.themeId says which
       card is in use; con.theme stays the look in use (site.js). Ready-made themes never change: the first change to one
       asks to make a theme of your own. "p:key" is a ready-made theme, "c:id" one of yours */
    var sel = null, useKey = null;
    function customs(){ return (C.get('themes', []) || []).slice(); }
    function findCustom(key){ return customs().filter(function(x){ return 'c:' + x.id === key; })[0]; }
    function findPreset(key){ return THEMES.filter(function(x){ return 'p:' + x[0] === key; })[0]; }
    function themeOf(key){ var p = key && findPreset(key), c = key && findCustom(key); return p ? RI.themeMerge(p[3]) : c ? RI.themeMerge(c.t) : null; }
    function nameOf(key){ var p = key && findPreset(key), c = key && findCustom(key); return p ? p[1] : c ? c.name : ''; }
    function nextName(){ var n = 1, have = customs().map(function(x){ return x.name; }); while(have.indexOf('My theme ' + n) > -1) n++; return 'My theme ' + n; }
    function addTheme(name, t){
      var nt = {id:'t' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name:name, t:JSON.parse(JSON.stringify(t)), at:Date.now(), by:(C.me() || {}).name || 'Sam'}, all = customs();
      all.push(nt); C.set('themes', all); C.log('Theme made', name, '', 'website'); return 'c:' + nt.id;
    }
    function inUseKey(){
      var id = C.get('themeId', null), cur = JSON.stringify(saved());
      if(id && themeOf(id) && JSON.stringify(themeOf(id)) === cur) return id;
      var p = THEMES.filter(function(x){ return JSON.stringify(RI.themeMerge(x[3])) === cur; })[0]; if(p) return 'p:' + p[0];
      var c = customs().filter(function(x){ return JSON.stringify(RI.themeMerge(x.t)) === cur; })[0]; if(c) return 'c:' + c.id;
      /* a look saved before themes had names is kept as a theme of its own */
      var k = addTheme('Look in use', saved()); C.set('themeId', k); return k;
    }
    /* A theme card: a small plain web page in its five colours and two fonts; the description slides up on hover or
       focus (user, Dec 10, approved from mockups/theme-picker-options/generic-page.html). A dark theme's cards and band
       are dark, as on the real pages */
    function themeCard(key, name, desc, t){
      var c = t.colors, fonts = t.fonts.display + ' and ' + t.fonts.body, line = '<i></i>', dk = RI.themeDark(t);
      return '<button type="button" class="th-pre" data-theme="' + esc(key) + '" aria-pressed="false" aria-label="' + esc(name + ': ' + desc + '. Fonts ' + fonts) + '">' +
        '<span class="th-gp" aria-hidden="true" style="--g-main:' + c.forest + ';--g-hl:' + c.bronze + ';--g-bg:' + c.ivory + ';--g-text:' + c.charcoal + ';--g-line:' + c.stone + ';--g-head:' + esc(RI.fontStack(t.fonts.display)) + ';--g-body:' + esc(RI.fontStack(t.fonts.body)) +
          (dk ? ';--g-card:' + X.mix(c.ivory, '#FFFFFF', .06) + ';--g-band:' + X.mix(c.ivory, '#FFFFFF', .1) : '') + '">' +
          '<span class="th-gp-nav"><b></b>' + line + line + line + '<em></em></span>' +
          '<span class="th-gp-hero"><span class="th-gp-k"></span><span class="th-gp-h">Page heading</span><span class="th-gp-t">Body text in the second font</span><span class="th-gp-l"></span><span class="th-gp-btns"><b></b><b></b></span></span>' +
          '<span class="th-gp-cards">' + [0, 1, 2].map(function(){ return '<span class="th-gp-c"><em></em>' + line + line + '</span>'; }).join('') + '</span>' +
          '<span class="th-gp-band">' + line + line + '<b></b></span>' +
          '<span class="th-gp-info"><span class="th-gp-d">' + esc(desc) + '</span><span class="th-gp-f">' + esc(fonts) + '</span><span class="th-gp-dots">' + ['forest', 'bronze', 'ivory', 'charcoal', 'stone'].map(function(k){ return '<span style="background:' + c[k] + '"></span>'; }).join('') + '</span></span>' +
        '</span><span class="th-pre-foot"><span class="th-pre-n">' + esc(name) + '</span><span class="th-pre-st"></span></span></button>';
    }
    function pane(id, help, lastHtml, body){ return '<div class="th-pane" role="tabpanel" id="th-pan-' + id + '" aria-labelledby="th-tab-' + id + '" tabindex="0"' + (id === tab ? '' : ' hidden') + '><div class="th-ph"><p>' + help + '</p>' + (lastHtml || '') + '</div>' + body + '</div>'; }
    /* Logo and icon: three columns, Logo, On dark bars, Browser icon (user, Dec 10, approved from mockups/logo-tab-options-v7).
       Each heading has an info tooltip (where it shows, the file rules) and Default or Yours. Under it an upload box
       (click or drop); once uploaded, the picture in a frame with 3 px of its background and a bin on the corner that
       removes it, so the upload box comes back */
    function logoPane(){
      var col = function(id, title, tip, file){ return '<div class="th-lcol"><div class="th-lch"><b>' + title + '</b>' + info(title, tip) + '<span id="th-' + id + '-st"></span></div><div id="th-' + id + '-box"></div>' +
        '<input type="file" class="th-file" id="th-f-' + file + '" data-up="' + file + '" accept=".svg,.png,.jpg,.jpeg,image/svg+xml,image/png,image/jpeg" aria-label="' + esc(title) + ', upload a file"></div>'; };
      return '<div class="th-lg">' +
        '<div class="th-lname"><label for="th-lg-name">Company name</label><input class="input" id="th-lg-name" maxlength="40" autocomplete="off" value="' + esc(bs.logo.name) + '"><small id="th-lg-hint"></small></div>' +
        '<div class="th-lcols" id="th-lcols">' +
          col('lg', 'Logo', 'On light pages: sign in and checkout. SVG or PNG with a see-through background, under 300 KB.', 'lg-img') +
          col('dk', 'On dark bars', 'The top bar, footer and app. A white or light version of your logo; until you add one, your logo sits on a white patch there.', 'lg-dark') +
          col('ic', 'Browser icon', 'The browser tab, bookmarks and a phone\'s home screen. Square, 512 px or more.', 'ic-img') +
        '</div></div>';
    }
    function draw(){
      sv = saved(); bs = RI.brand(); useKey = inUseKey(); if(!sel || !themeOf(sel)) sel = useKey;
      view.innerHTML = C.page({kicker:'Website', title:'Brand and theme',
        sub:'How the website, the homeowner app and this console look.',
        body:'<form class="th-body" id="th-form" novalidate><div class="th-grid"><div class="th-main">' +
          card('th-p-h', 'Themes', 'Ready-made themes pass every contrast check and stay as they are. Your themes are your team\'s own: make one with New theme, or by changing a ready-made one. Pick a theme to try it on the preview; nothing changes until you save.',
            /* New theme in the card's top corner (user, Dec 10) */
            '<button type="button" class="btn btn-secondary btn-sm th-newbtn" id="th-new">' + RI.icon('plus', 'i-sm') + 'New theme</button>',
            '<p class="th-grp">Ready-made <small>stay as they are</small></p><div class="th-presets" role="group" aria-label="Ready-made themes">' + THEMES.map(function(p){ return themeCard('p:' + p[0], p[1], p[2], RI.themeMerge(p[3])); }).join('') + '</div>' +
            '<p class="th-grp">Your themes <small>made by your team, change them any time</small></p><div class="th-presets th-own" id="th-own" role="group" aria-label="Your themes"></div>') +
          '<section class="c-card th-card th-tabcard" aria-label="Brand settings"><div class="th-ed" id="th-ed"></div><div class="th-tabs" role="tablist" aria-label="Brand settings">' + TABS.map(function(x){ var on = x[0] === tab;
            return '<button type="button" role="tab" class="th-tab" id="th-tab-' + x[0] + '" aria-controls="th-pan-' + x[0] + '" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '">' + RI.icon(x[2], 'i-sm') + x[1] +
              (x[0] === 'colors' ? '<span class="th-tdots" id="th-tdots" aria-hidden="true"></span>' : '') + '<span class="th-tw" id="th-tw-' + x[0] + '" hidden>' + RI.icon('warn', 'i-sm') + '<span class="th-sr">, a contrast check fails here</span></span></button>'; }).join('') + '</div>' +
            pane('logo', 'The logo and the browser icon. Changes wait for Save like the colours.', last(/^(Logo|Company name|Browser icon)/), logoPane()) +
            pane('colors', 'Sam\'s five colours. The shades that come from each (hover, pressed, soft surfaces) are worked out for you.', last(/^(Main colour|Highlight colour|Page background|Text colour|Lines and borders|Deep Forest|Bronze|Soft Ivory|Charcoal|Warm Stone):/),
              '<ul class="th-list" role="list">' + COLORS.map(function(c){ return '<li class="th-row"><span class="th-rn"><label for="th-' + c[0] + '">' + c[1] + '</label><small>' + c[2] + '</small></span>' + swatch('th-' + c[0], sv.colors[c[0]], c[1]) + '<p class="th-fw" id="th-fw-' + c[0] + '" hidden></p></li>'; }).join('') + '</ul>') +
            pane('fonts', 'One font for headings and one for text. Sam\'s pair is Jost and Hanken Grotesk.', last(/font:/),
              /* Two specimen cards (user, Dec 10, approved from mockups/brand-settings-before-after): a big Aa and a line in the font, the list under it */
              '<div class="th-fonts"><div class="th-fc"><label for="th-fd">Headings</label><p class="th-fs" id="th-fd-s" aria-hidden="true"><span class="th-aa">Aa</span><span class="th-fl">Renovation cost for one house</span></p>' + fontSel('th-fd', RI.FONTS.display, sv.fonts.display) + '</div>' +
                '<div class="th-fc"><label for="th-fb">Body text</label><p class="th-fs th-fsb" id="th-fb-s" aria-hidden="true"><span class="th-aa">Aa</span><span class="th-fl">See what your home could become and know what it could cost.</span></p>' + fontSel('th-fb', RI.FONTS.body, sv.fonts.body) + '</div></div>') +
            pane('tags', 'The small tags homeowners see on a price. Each has a text colour and a background; the word is always there, so colour is never the only signal.', last(/ tag:/),
              /* The column names once; each colour one field, the swatch inside the hex box (user, Dec 10, approved) */
              '<ul class="th-tt" role="list"><li class="th-tt-h" aria-hidden="true"><span>Tag</span><span>Text</span><span>Background or outline</span></li>' + TAGS.map(function(t){ var v = sv.tags[t[0]], out = t[0] === 'state'; return '<li class="th-trow"><span class="th-tn"><span class="state th-chip" id="th-chip-' + t[0] + '">' + t[1] + '</span><small>' + t[2] + '</small></span>' +
                '<span class="th-tc"><span class="th-tf"><span class="th-tl">Text</span>' + swatch('th-' + t[0] + '-0', v[0], t[1] + ' text') + '</span><span class="th-tf"><span class="th-tl">' + (out ? 'Outline' : 'Background') + '</span>' + swatch('th-' + t[0] + '-1', v[1], t[1] + (out ? ' outline' : ' background')) + '</span></span><p class="th-fw" id="th-fw-tag-' + t[0] + '" hidden></p></li>'; }).join('') + '</ul>') +
          '</section></div>' +
          '<aside class="th-side" id="th-side" aria-label="Preview"><div class="th-sticky"><div class="th-pvh"><p class="th-side-h" id="th-pv-h">Preview</p>' +
            '<span class="th-seg" id="th-cmp" role="group" aria-label="Show on the preview" hidden><button type="button" data-cmp="new" aria-pressed="true">New</button><button type="button" data-cmp="use" aria-pressed="false">In use now</button></span>' +
            '</div>' + tile() +
            '<div class="th-ckl"><span class="gu-ck-n ok" id="th-ckn"></span><button type="button" class="th-ckall" id="th-ck-all">See all</button></div></div></aside></div>' +
          '<div class="th-foot"><div id="th-bar"></div><div class="th-mbar"><span class="th-mdots" id="th-mdots" aria-hidden="true"></span><span class="th-mt"><b id="th-mname"></b><small id="th-mstate"></small></span>' +
            '<button type="button" class="btn btn-primary" id="th-pv-btn" aria-controls="th-side" aria-expanded="false">' + RI.icon('eye', 'i-sm') + 'Preview</button></div></div>' +
          '</form>'});
      RI.fillIcons(view);
      bind();
    }
    function bind(){
      var form = doc.getElementById('th-form'), $ = function(id){ return doc.getElementById(id); };
      /* What the form says now; a hex that is not a colour yet keeps the last good value */
      var good = JSON.parse(JSON.stringify(sv)), bn = JSON.parse(JSON.stringify(bs)), cmp = 'new';
      function now(){
        var t = JSON.parse(JSON.stringify(good));
        COLORS.forEach(function(c){ var v = $('th-' + c[0]).value.trim(); if(X.ok(v)) t.colors[c[0]] = v.toUpperCase(); });
        TAGS.forEach(function(g){ [0, 1].forEach(function(i){ var v = $('th-' + g[0] + '-' + i).value.trim(); if(X.ok(v)) t.tags[g[0]][i] = v.toUpperCase(); }); });
        t.fonts.display = $('th-fd').value; t.fonts.body = $('th-fb').value;
        good = t; return t;
      }
      function diffList(a, b){
        var out = [];
        COLORS.forEach(function(c){ if(a.colors[c[0]] !== b.colors[c[0]]) out.push(c[1] + ': ' + a.colors[c[0]] + ' → ' + b.colors[c[0]]); });
        if(a.fonts.display !== b.fonts.display) out.push('Headings font: ' + a.fonts.display + ' → ' + b.fonts.display);
        if(a.fonts.body !== b.fonts.body) out.push('Body font: ' + a.fonts.body + ' → ' + b.fonts.body);
        TAGS.forEach(function(g){ if(a.tags[g[0]].join() !== b.tags[g[0]].join()) out.push(g[1] + ' tag: ' + a.tags[g[0]].join(' on ') + ' → ' + b.tags[g[0]].join(' on ')); });
        return out;
      }
      /* The logo and icon changes, in words for the save bar and the audit log (never the image data) */
      function brandDiff(a, b){
        var out = [];
        if(RI.logoName(a) !== RI.logoName(b)) out.push('Company name: ' + RI.logoName(a) + ' → ' + RI.logoName(b));
        if(a.logo.img !== b.logo.img) out.push(b.logo.img ? 'Logo image uploaded' : 'Logo image removed');
        if(a.logo.imgDark !== b.logo.imgDark) out.push(b.logo.imgDark ? 'Logo for dark bars uploaded' : 'Logo for dark bars removed');
        if(a.icon.img !== b.icon.img) out.push(b.icon.img ? 'Browser icon image uploaded' : 'Browser icon image removed');
        return out;
      }
      /* The pairs that must read at 4.5:1, with what each one is, how to fix it and the field to flag */
      function checks(t){
        var v = RI.themeVars(t), c = t.colors, mut = v['--muted'] || RI.THEME_SET.muted, hl = v['--hl-text'] || RI.THEME_SET.hlText, card = v['--raised'] || '#FFFFFF', onA = v['--on-accent'] || '#FFFFFF', inv = v['--inverse'] || c.forest, onInv = v['--on-inverse'] || c.ivory;
        var P = [['Text on the page', c.charcoal, c.ivory, 'the text colour or the page background', 'charcoal'], ['Text on cards', c.charcoal, card, 'the text colour', 'charcoal'], ['Grey text on the page', mut, c.ivory, 'the text colour or the page background', 'charcoal'],
          ['Links and main colour on the page', c.forest, c.ivory, 'the main colour', 'forest'], ['Button text on the main colour', onA, c.forest, 'the main colour', 'forest'], ['Small highlight text on the page', hl, c.ivory, 'the highlight colour', 'bronze'],
          ['Text on dark bands and the menu', onInv, inv, 'the main colour or the page background', 'forest']];
        TAGS.forEach(function(g){ var x = t.tags[g[0]]; P.push(g[0] === 'state' ? [g[1] + ' tag', x[0], c.ivory, 'its text colour', 'tag-' + g[0]] : [g[1] + ' tag', x[0], x[1], 'its text or background', 'tag-' + g[0]]); });
        return P.map(function(p){ var r = X.contrast(p[1], p[2]); return {name:p[0], fg:p[1], bg:p[2], fix:p[3], field:p[4], r:r, ok:r >= 4.5}; });
      }
      /* The preview: the tile in a theme, and the logo and icon previews (the form, or what is in use) */
      function paint(t, b){
        var v = RI.themeVarsAll(t), tl = $('th-tile');
        tl.removeAttribute('style'); Object.keys(v).forEach(function(k){ tl.style.setProperty(k, v[k]); });
        tl.style.setProperty('--th-bad', t.tags.bad[0]); tl.style.setProperty('--th-bad-bg', t.tags.bad[1]);
        $('th-tlogo').innerHTML = RI.logoHTML(false, '', b);
        /* the upload frames take the page and dark-bar colours of the theme on the preview */
        $('th-lcols').style.cssText = '--lf-page:' + v['--page'] + ';--lf-dark:' + v['--inverse'];
      }
      /* The form side always shows the form: font specimens, tag chips, the colour dots, the field warnings */
      function formSide(t, ck){
        $('th-fd-s').style.fontFamily = RI.fontStack(t.fonts.display); $('th-fb-s').style.fontFamily = RI.fontStack(t.fonts.body);
        TAGS.forEach(function(g){ var ch = $('th-chip-' + g[0]), x = t.tags[g[0]]; if(g[0] === 'state'){ ch.style.color = x[0]; ch.style.border = '1px dashed ' + x[1]; ch.style.background = 'transparent'; } else { ch.style.color = x[0]; ch.style.background = x[1]; } });
        var dots = COLORS.map(function(c){ return '<i style="background:' + t.colors[c[0]] + '"></i>'; }).join('');
        $('th-tdots').innerHTML = dots; $('th-mdots').innerHTML = dots;
        var by = {};
        ck.filter(function(x){ return !x.ok; }).forEach(function(x){ (by[x.field] = by[x.field] || []).push(x); });
        form.querySelectorAll('.th-fw').forEach(function(p){ var k = p.id.replace('th-fw-', ''), list = by[k];
          p.hidden = !list; p.innerHTML = list ? RI.icon('warn', 'i-sm') + '<span>' + list.map(function(x){ return x.name + ' reads ' + x.r.toFixed(1) + ' to 1; it needs 4.5. Change ' + x.fix + '.'; }).join(' ') + '</span>' : ''; });
        RI.fillIcons(form.querySelector('.th-list')); RI.fillIcons(form.querySelector('.th-tt'));
        var keys = Object.keys(by);
        $('th-tw-colors').hidden = !keys.some(function(k){ return k.indexOf('tag-') !== 0; });
        $('th-tw-tags').hidden = !keys.some(function(k){ return k.indexOf('tag-') === 0; });
        var bad = keys.length ? ck.filter(function(x){ return !x.ok; }).length : 0;
        $('th-ckn').className = 'gu-ck-n ' + (bad ? 'warn' : 'ok');
        $('th-ckn').textContent = bad ? bad + ' contrast ' + (bad === 1 ? 'check fails' : 'checks fail') : ck.length + ' of ' + ck.length + ' contrast checks pass';
      }
      var asking = false;
      function dirty(){ return JSON.stringify(now()) !== JSON.stringify(themeOf(sel)); }
      function drawOwn(){
        var own = customs();
        $('th-own').innerHTML = own.length ? own.map(function(c){ return themeCard('c:' + c.id, c.name, 'Your theme', RI.themeMerge(c.t)); }).join('')
          : '<p class="th-own-none">None yet. New theme, at the top of this card, starts as a copy of Sam\'s palette.</p>';
      }
      function presets(){
        form.querySelectorAll('[data-theme]').forEach(function(b){
          var k = b.getAttribute('data-theme');
          b.setAttribute('aria-pressed', k === sel);
          b.querySelector('.th-pre-st').innerHTML = k === useKey ? '<span class="lb lb-pub">In use</span>' : k === sel ? '<span class="lb lb-off">On the tile</span>' : '';
        });
        $('th-mname').textContent = nameOf(sel);
        var own = sel.indexOf('c:') === 0, st = sel === useKey ? '<span class="lb lb-pub">In use</span>' : '<span class="lb lb-off">On the preview</span>';
        /* One clear "Theme options" button in the Editing line opens Rename, Duplicate and Delete (user, Dec 10: "put it where it
           was, as a button people notice") */
        var edHtml = own ? '<span class="th-ed-n">Editing <b>' + esc(nameOf(sel)) + '</b>' + st + '</span><button type="button" class="btn btn-secondary btn-sm th-optbtn" data-menu="' + esc(sel) + '" aria-haspopup="menu" aria-expanded="false" aria-label="Theme options for ' + esc(nameOf(sel)) + '">' + RI.icon('sliders', 'i-sm') + 'Theme options' + RI.icon('chev', 'i-sm') + '</button>'
          : '<span class="th-ed-n">Showing <b>' + esc(nameOf(sel)) + '</b>' + st + '</span><small>A ready-made theme. Change anything and we make a new theme of your own.</small>';
        if($('th-ed').getAttribute('data-h') !== edHtml){ if(openMenu) closeMenu(false); $('th-ed').innerHTML = edHtml; $('th-ed').setAttribute('data-h', edHtml); RI.fillIcons($('th-ed')); }
      }
      /* A change to a ready-made theme: make a theme of your own, or undo the change */
      function maybeAsk(el){
        if(asking || sel.indexOf('p:') !== 0 || !el.closest('.th-list, .th-fonts, .th-tt') || !dirty()) return;
        asking = true;
        var from = sel, made = false, def = nextName();
        var d = C.dialog('Make a new theme?', '<p>' + esc(nameOf(from)) + ' is a ready-made theme, so it stays as it is. Your change goes into a new theme of your own; the other settings come with it.</p>' +
          '<div class="field"><label for="th-nt-n">Name of the new theme</label><input class="input" id="th-nt-n" maxlength="40" autocomplete="off" value="' + esc(def) + '"></div>' +
          '<div class="cta-row th-nt-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel, undo the change</button><button type="button" class="btn btn-primary" id="th-nt-ok">Make the theme</button></div>',
          {onClose:function(){ asking = false; if(!made){ setForm(themeOf(from)); RI.toast('Change undone. ' + nameOf(from) + ' stays as it is.'); } }});
        var inp = d.querySelector('#th-nt-n'); inp.focus(); inp.select();
        function ok(){ made = true; var nm = inp.value.trim() || def; sel = addTheme(nm, now()); d.close(); drawOwn(); sync(); RI.toast(nm + ' is made. Save to use it on the website.', 'check'); }
        d.querySelector('#th-nt-ok').addEventListener('click', ok);
        inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); ok(); } });
      }
      /* The ⋯ menu: opens under its button; arrows move, Escape or a click elsewhere closes it, focus goes back to ⋯ */
      var openMenu = null;
      function closeMenu(back){
        if(!openMenu) return; var m = openMenu; openMenu = null;
        m.btn.setAttribute('aria-expanded', 'false'); m.el.remove(); doc.removeEventListener('click', m.out, true);
        if(back) m.btn.focus();
      }
      function menu(btn){
        var key = btn.getAttribute('data-menu'), was = openMenu && openMenu.btn === btn; closeMenu(false); if(was) return;
        var el = doc.createElement('div'); el.className = 'th-menu'; el.setAttribute('role', 'menu'); el.setAttribute('aria-label', btn.getAttribute('aria-label'));
        el.innerHTML = [['rename', 'pencil', 'Rename'], ['dup', 'copy', 'Duplicate'], ['del', 'trash', 'Delete']].map(function(x){ return (x[0] === 'del' ? '<hr>' : '') + '<button type="button" role="menuitem" tabindex="-1" data-ed="' + x[0] + '"' + (x[0] === 'del' ? ' class="th-menu-del"' : '') + '>' + RI.icon(x[1], 'i-sm') + x[2] + '</button>'; }).join('');
        btn.parentNode.appendChild(el); RI.fillIcons(el); btn.setAttribute('aria-expanded', 'true');
        var items = [].slice.call(el.querySelectorAll('[role="menuitem"]')); items[0].focus();
        var out = function(e){ if(!el.contains(e.target) && e.target.closest('[data-menu]') !== btn) closeMenu(false); };
        openMenu = {btn:btn, el:el, out:out}; doc.addEventListener('click', out, true);
        el.addEventListener('keydown', function(e){
          var i = items.indexOf(doc.activeElement);
          if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
          else if(e.key === 'Home' || e.key === 'End'){ e.preventDefault(); items[e.key === 'Home' ? 0 : items.length - 1].focus(); }
          else if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); closeMenu(true); }
          else if(e.key === 'Tab') closeMenu(false);
        });
        el.addEventListener('click', function(e){ var b = e.target.closest('[data-ed]'); if(!b) return; e.stopPropagation(); closeMenu(true); edit(b.getAttribute('data-ed'), key); });
      }
      /* Switching away from unsaved edits asks first */
      function leave(go){ if(!dirty()) return go(); C.confirm('Leave your changes?', 'The changes to ' + esc(nameOf(sel)) + ' are not saved yet. Leave them and switch?', 'Leave them', go); }
      function pick(key){ sel = key; setForm(themeOf(key)); var nb = form.querySelector('[data-theme="' + key + '"]'); if(nb) nb.focus(); }
      function edit(kind, key){
        key = key || sel; var c = findCustom(key); if(!c) return;
        if(kind === 'rename'){
          var d = C.dialog('Rename the theme', '<div class="field"><label for="th-rn-n">Name</label><input class="input" id="th-rn-n" maxlength="40" autocomplete="off" value="' + esc(c.name) + '"></div><div class="cta-row th-nt-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="button" class="btn btn-primary" id="th-rn-ok">Rename</button></div>');
          var inp = d.querySelector('#th-rn-n'); inp.focus(); inp.select();
          var go = function(){ var nm = inp.value.trim(); if(!nm){ RI.form.setInvalid(inp, 'Give the theme a name.'); return; } var all = customs(); all.forEach(function(x){ if('c:' + x.id === key) x.name = nm; }); C.set('themes', all); C.log('Theme renamed', c.name + ' → ' + nm, '', 'website'); d.close(); drawOwn(); sync(); };
          d.querySelector('#th-rn-ok').addEventListener('click', go); inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); go(); } });
        }
        if(kind === 'dup'){ var nm = c.name + ' copy', from = key === sel ? now() : RI.themeMerge(c.t); leave(function(){ sel = addTheme(nm, from); drawOwn(); pick(sel); RI.toast(nm + ' is made.', 'check'); }); }
        if(kind === 'del'){
          if(key === useKey){ RI.toast(c.name + ' is in use. Put another theme in use first, then delete it.', 'warn'); return; }
          C.confirm('Delete ' + esc(c.name) + '?', 'It is deleted for your whole team. This cannot be undone.', 'Delete', function(){
            C.set('themes', customs().filter(function(x){ return 'c:' + x.id !== key; })); C.log('Theme deleted', c.name, '', 'website');
            drawOwn(); if(key === sel) pick(useKey); else sync(); RI.toast(c.name + ' is deleted.', 'check');
          }, true);
        }
      }
      function sync(){
        var t = now(), ck = checks(t), bad = ck.filter(function(x){ return !x.ok; }), tl = diffList(sv, t);
        if(sel !== useKey && !tl.length) tl.push('Theme in use: ' + nameOf(sel));
        var changes = tl.concat(brandDiff(bs, bn)), n = changes.length, el = $('th-bar');
        if(!n) cmp = 'new';
        $('th-cmp').hidden = !n;
        form.querySelectorAll('[data-cmp]').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-cmp') === cmp); });
        paint(cmp === 'use' ? sv : t, cmp === 'use' ? bs : bn);
        formSide(t, ck); presets();
        $('th-mstate').textContent = n ? (n === 1 ? '1 unsaved change' : n + ' unsaved changes') : 'All changes saved';
        var key = n + ':' + bad.length;
        if(el.getAttribute('data-n') === key) return;   /* redraw only when it says something new (keeps the Save click) */
        el.setAttribute('data-n', key);
        el.innerHTML = n ? '<div class="c-savebar" role="region" aria-label="Unsaved changes"><span>' + RI.icon(bad.length ? 'warn' : 'info', 'i-sm') + '<span><b>' + (n === 1 ? '1 unsaved change.' : n + ' unsaved changes.') + '</b> ' + (bad.length ? bad.length + ' contrast ' + (bad.length === 1 ? 'check fails' : 'checks fail') + '; fix ' + (bad.length === 1 ? 'it' : 'them') + ' to save.' : 'The website keeps the saved look until you save.') + '</span></span>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="th-undo">Undo</button><button type="submit" class="btn btn-primary btn-sm"' + (bad.length ? ' aria-disabled="true"' : '') + '>Save changes</button></div>'
          : '<p class="po-saved">' + RI.icon('check', 'i-sm') + 'All changes saved.</p>';
        RI.fillIcons(el);
      }
      /* Logo and icon: the mode switches, the upload boxes (a file, or Replace and Remove) */
      function drawLogo(){
        var st = function(own){ return '<span class="th-dot' + (own ? ' own' : '') + '"><i></i>' + (own ? 'Yours' : 'Default') + '</span>'; };
        var box = function(file, title, sub, off){ return off ? '<div class="th-ubox th-ubox-off"><b>' + RI.icon('upload', 'i-sm') + title + '</b><span>' + sub + '</span></div>'
          : '<label class="th-ubox" for="th-f-' + file + '" data-drop="' + file + '"><b>' + RI.icon('upload', 'i-sm') + title + '</b><span>' + sub + '</span></label>'; };
        var pic = function(file, src, cls, what){ return '<div class="th-ufr ' + cls + '" data-drop="' + file + '"><img src="' + esc(src) + '" alt="' + esc(what) + '"><button type="button" class="th-bin" data-rm="' + file + '" aria-label="Remove the ' + esc(what) + '" title="Remove">' + RI.icon('trash', 'i-sm') + '</button></div>'; };
        var L = !!bn.logo.img, Dk = !!bn.logo.imgDark, I = !!bn.icon.img;
        $('th-lg-st').innerHTML = st(L); $('th-dk-st').innerHTML = st(Dk); $('th-ic-st').innerHTML = st(I);
        $('th-lg-hint').textContent = L ? 'Read out to screen readers; your logo shows on the page.' : 'Shown beside the house icon.';
        $('th-lg-box').innerHTML = L ? pic('lg-img', bn.logo.img, '', 'logo') : box('lg-img', 'Upload logo', 'Click or drop a file');
        $('th-dk-box').innerHTML = Dk ? pic('lg-dark', bn.logo.imgDark, 'th-ufr-dk', 'logo for dark bars') : box('lg-dark', 'Upload white logo', L ? 'Click or drop a file' : 'Upload a logo first', !L);
        $('th-ic-box').innerHTML = I ? pic('ic-img', bn.icon.img, 'th-ufr-ic', 'browser icon') : box('ic-img', 'Upload icon', 'Click or drop a file');
        $('th-f-lg-dark').disabled = !L;
        RI.fillIcons($('th-lcols'));
      }
      function setImg(key, url){ if(key === 'lg-img'){ bn.logo.img = url; if(!url) bn.logo.imgDark = ''; } else if(key === 'lg-dark') bn.logo.imgDark = url; else bn.icon.img = url; cmp = 'new'; drawLogo(); sync(); }
      /* A chosen or dropped picture: SVG, PNG or JPG under 300 KB; a size hint when it is small */
      function readImg(f, key){
        if(!/^image\/(svg\+xml|png|jpeg)$/.test(f.type)){ RI.toast('Use an SVG, PNG or JPG file.', 'warn'); return; }
        if(f.size > 300 * 1024){ RI.toast('That file is ' + Math.round(f.size / 1024) + ' KB. Use one under 300 KB.', 'warn'); return; }
        var r = new FileReader();
        r.onload = function(){ var url = r.result, im = new Image();
          im.onload = function(){ var w = im.naturalWidth, h = im.naturalHeight, svg = /svg/.test(f.type);
            if(!svg && key === 'ic-img' && (Math.abs(w - h) > 2 || w < 512)) RI.toast('Best as a square of at least 512 × 512 px; this one is ' + w + ' × ' + h + '.', 'warn');
            else if(!svg && key !== 'ic-img' && w < 400) RI.toast('Best at least 400 px wide; this one is ' + w + ' px.', 'warn');
            setImg(key, url); };
          im.onerror = function(){ RI.toast('That file could not be read as a picture.', 'warn'); };
          im.src = url; };
        r.readAsDataURL(f);
      }
      ['dragenter', 'dragover'].forEach(function(ev){ form.addEventListener(ev, function(e){ var z = e.target.closest && e.target.closest('[data-drop]'); if(!z) return; e.preventDefault(); z.classList.add('th-over'); }); });
      ['dragleave', 'drop'].forEach(function(ev){ form.addEventListener(ev, function(e){ var z = e.target.closest && e.target.closest('[data-drop]'); if(!z) return; e.preventDefault(); z.classList.remove('th-over');
        if(ev === 'drop' && e.dataTransfer && e.dataTransfer.files[0]) readImg(e.dataTransfer.files[0], z.getAttribute('data-drop')); }); });
      /* swatch and hex in step; a hex that is not a colour is marked until it is */
      form.addEventListener('input', function(e){
        var t = e.target;
        if(t.classList.contains('th-sw')){ var hx = $(t.id.replace(/-s$/, '')); hx.value = t.value.toUpperCase(); RI.form.setInvalid(hx, null); }
        if(t.classList.contains('th-hex')){ var v = t.value.trim(); if(v && v[0] !== '#'){ v = '#' + v; t.value = v; } if(X.ok(v)){ $(t.id + '-s').value = v.toLowerCase(); t.removeAttribute('aria-invalid'); } }
        if(t.id === 'th-lg-name') bn.logo.name = t.value;
        cmp = 'new'; sync();
        if(!t.classList.contains('th-sw')) maybeAsk(t);   /* the swatch asks when its picker closes (change) */
      });
      form.addEventListener('change', function(e){
        var t = e.target;
        if(t.classList.contains('th-hex') && !X.ok(t.value.trim())){ t.setAttribute('aria-invalid', 'true'); RI.toast('Use a colour like #203B38.', 'warn'); }
        var up = t.closest('[data-up]');
        if(up){ var f = up.files && up.files[0]; up.value = ''; if(f) readImg(f, up.getAttribute('data-up')); return; }
        sync(); maybeAsk(t);
      });
      function onClick(e){
        var t = e.target;
        if(t.closest('#th-undo')){ sel = null; draw(); return; }
        var b = t.closest('[data-rm]'); if(b){ var k = b.getAttribute('data-rm'); setImg(k, ''); var nx = $('th-f-' + k); if(nx) nx.focus(); return; }   /* the upload control of that card (its preview gets the outline) */
        b = t.closest('[data-cmp]'); if(b){ cmp = b.getAttribute('data-cmp'); sync(); return; }
        b = t.closest('[role="tab"]'); if(b){ selTab(b.id.replace('th-tab-', '')); return; }
        if(t.closest('#th-ck-all')){ seeAll(); return; }
        if(t.closest('#th-pv-btn')){ sheet(); return; }
      }
      form.addEventListener('click', onClick);
      /* Tabs: click, or the arrow keys, Home and End (WAI-ARIA tabs) */
      function selTab(id, focus){
        tab = id;
        form.querySelectorAll('.th-tab').forEach(function(b){ var on = b.id === 'th-tab-' + id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
        form.querySelectorAll('.th-pane').forEach(function(p){ p.hidden = p.id !== 'th-pan-' + id; });
        if(focus) $('th-tab-' + id).focus();
      }
      form.querySelector('.th-tabs').addEventListener('keydown', function(e){
        var ids = TABS.map(function(x){ return x[0]; }), i = ids.indexOf(tab), j = e.key === 'ArrowRight' ? (i + 1) % ids.length : e.key === 'ArrowLeft' ? (i + ids.length - 1) % ids.length : e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : -1;
        if(j < 0) return; e.preventDefault(); selTab(ids[j], true);
      });
      /* Every contrast pair, in a window */
      function seeAll(){
        var ck = checks(now());
        C.dialog('Contrast checks', '<p class="small">Text must read at 4.5 to 1 or more on its background (DESIGN.md). Save stays blocked until every pair passes.</p><ul class="th-ck" role="list">' + ck.map(function(x){ return '<li class="' + (x.ok ? 'ok' : 'warn') + '"><span class="th-ckd" style="color:' + x.fg + ';background:' + x.bg + '" aria-hidden="true">Aa</span><span><b>' + x.name + '</b><small>' + x.r.toFixed(1) + ' to 1' + (x.ok ? '' : ': below 4.5. Change ' + x.fix + '.') + '</small></span><span class="th-ckr">' + RI.icon(x.ok ? 'check' : 'warn', 'i-sm') + '</span></li>'; }).join('') + '</ul>', {wide:true});
      }
      /* Phone and tablet: the preview (tile, New / In use now, contrast) moves into a sheet from the bottom, a native dialog
         so Escape and focus work; it goes back beside the form when the sheet closes */
      function sheet(){
        var st = form.querySelector('.th-sticky'), side = $('th-side');
        var d = C.dialog('Preview', '', {onClose:function(){ side.appendChild(st); var b = $('th-pv-btn'); if(b) b.focus(); }});
        d.classList.add('th-sheet-dlg'); d.querySelector('.dlg-body').appendChild(st); d.addEventListener('click', onClick);
        $('th-pv-btn').setAttribute('aria-expanded', 'true'); d.addEventListener('close', function(){ var b = $('th-pv-btn'); if(b) b.setAttribute('aria-expanded', 'false'); });
      }
      /* A theme fills the form (and so the tile); nothing is saved until Save */
      function setForm(t){
        COLORS.forEach(function(c){ $('th-' + c[0]).value = t.colors[c[0]]; $('th-' + c[0] + '-s').value = t.colors[c[0]].toLowerCase(); RI.form.setInvalid($('th-' + c[0]), null); });
        TAGS.forEach(function(g){ [0, 1].forEach(function(i){ $('th-' + g[0] + '-' + i).value = t.tags[g[0]][i]; $('th-' + g[0] + '-' + i + '-s').value = t.tags[g[0]][i].toLowerCase(); }); });
        $('th-fd').value = t.fonts.display; $('th-fb').value = t.fonts.body;
        good = JSON.parse(JSON.stringify(t)); cmp = 'new'; sync();
      }
      form.addEventListener('click', function(e){
        var b = e.target.closest('[data-theme]');
        if(b){ var key = b.getAttribute('data-theme'); if(key === sel && !dirty()) return;
          leave(function(){ pick(key); RI.toast(key === useKey ? nameOf(key) + ' is in use.' : nameOf(key) + ' is on the preview. Save to use it everywhere.', 'check'); }); return; }
        if(e.target.closest('#th-new')){ leave(function(){ var nm = nextName(); sel = addTheme(nm, RI.themeMerge(null)); drawOwn(); pick(sel); RI.toast(nm + ' is a copy of Sam\'s palette. Change what you want, then save.', 'check'); }); return; }
        var k = e.target.closest('[data-menu]'); if(k){ menu(k); return; }
      });
      form.addEventListener('submit', function(e){
        e.preventDefault();
        var t = now(), list = diffList(sv, t), blist = brandDiff(bs, bn), switched = sel !== useKey; if(!list.length && !blist.length && !switched) return;
        var bad = checks(t).filter(function(x){ return !x.ok; });
        if(bad.length){ RI.toast('Fix the contrast of ' + bad[0].name.toLowerCase() + ' first.', 'warn'); var w = $('th-fw-' + bad[0].field); selTab(bad[0].field.indexOf('tag-') === 0 ? 'tags' : 'colors'); if(w) w.scrollIntoView({block:'center', behavior:'smooth'}); return; }
        /* Stored as the difference from Sam's defaults */
        var st = {}, bd = {}, BD = RI.BRAND_DEFAULT;
        ['colors', 'fonts', 'tags'].forEach(function(g){ Object.keys(D[g]).forEach(function(k){ if(JSON.stringify(t[g][k]) !== JSON.stringify(D[g][k])){ st[g] = st[g] || {}; st[g][k] = t[g][k]; } }); });
        ['logo', 'icon'].forEach(function(g){ Object.keys(BD[g]).forEach(function(k){ if(k === 'mode') return; var v = g === 'logo' && k === 'name' ? RI.logoName(bn) : bn[g][k]; if(v !== BD[g][k]){ bd[g] = bd[g] || {}; bd[g][k] = v; } }); });
        try { if(Object.keys(bd).length) C.set('brand', bd); else RI.store.del('con.brand'); }
        catch(err){ RI.toast('The images are too large to keep in this browser. Use smaller files.', 'warn'); return; }
        if(Object.keys(st).length) C.set('theme', st); else RI.store.del('con.theme');
        if(sel.indexOf('c:') === 0){ var all = customs(); all.forEach(function(x){ if('c:' + x.id === sel){ x.t = JSON.parse(JSON.stringify(t)); x.at = Date.now(); } }); C.set('themes', all); }
        C.set('themeId', sel); useKey = sel;
        RI.applyTheme(C.get('theme', null));   /* the console takes the new look at once */
        if(switched) C.log('Theme in use', nameOf(sel), '', 'website');
        list.forEach(function(x){ C.log('Theme changed', x, '', 'website'); });
        blist.forEach(function(x){ C.log('Theme changed', x, '', 'website'); });
        /* This page's own logo and tab icon follow at once; other pages pick them up when they open */
        var sb = doc.querySelector('#con-side .c-brand');
        if(sb) sb.innerHTML = RI.logoMark(true) + '<span>' + (RI.logoIsImg() ? '' : '<b>' + esc(RI.logoName()) + '</b>') + '<small>Console</small></span>';
        var li = doc.querySelector('link[rel="icon"]'); if(li){ li.href = RI.faviconHref(t.colors.forest); if(RI.brand().icon.img) li.removeAttribute('type'); else li.type = 'image/svg+xml'; }
        RI.toast('Saved. The website, the app and the console use the new look.', 'check');
        draw();
      });
      drawLogo(); drawOwn();
      sync();
    }
    draw();
  }, {nav:'brand', perm:'publish'});
})();
