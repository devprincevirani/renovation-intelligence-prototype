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
  /* The area pages on the site today (Area pages will add and edit them) */
  var AREAS = [['renovation-cost/clinton-township/', 'Clinton Township'], ['renovation-cost/dearborn/', 'Dearborn'], ['renovation-cost/livonia/', 'Livonia'], ['renovation-cost/sterling-heights/', 'Sterling Heights'], ['renovation-cost/warren/', 'Warren']];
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
      function others(){ var m = seo(); return PAGES.concat(AREAS).filter(function(p){ return p[0] !== path; }).map(function(p){ return (m[p[0]] || {}).slug || p[0].replace(/\/$/, ''); }); }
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
        el.innerHTML = '<div class="' + (d ? 'c-savebar' : 'bg-bar') + '" role="region" aria-label="Page actions"><span>' + RI.icon(d ? 'info' : seo()[path] ? 'check' : 'file', 'i-sm') + '<span>' + (d ? '<b>Unsaved changes.</b> The page shows the saved values until you save.' : stateLine() + '.') + '</span></span>' +
          (d ? '<button type="button" class="btn btn-secondary btn-sm" id="wp-undo">Undo</button><button type="button" class="btn btn-primary btn-sm" id="wp-save">Save changes</button>' : '') + '</div>';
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

  /* ---------- Website > Area pages (the page only, for now) ---------- */
  C.route('/area-pages', function(view){
    view.innerHTML = C.page({kicker:'Website', title:'Area pages',
      sub:'The public page for each area: add an area and write what its page shows, its intro, the common houses, questions and answers, a photo, and what search results show for it.',
      body:'<div class="wp-soon"><span class="wp-soon-ic" aria-hidden="true">' + RI.icon('pin') + '</span><div><b>Adding and editing areas comes next.</b><p>The area pages on the site today are listed below.</p></div></div>' +
        '<ul class="wp-areas" role="list">' + AREAS.map(function(p){ return '<li><span>' + RI.icon('pin', 'i-sm') + '<b>' + esc(p[1]) + '</b><small>/' + esc(p[0]) + '</small></span><a class="btn btn-secondary btn-sm" href="' + RI.url(p[0]) + '" target="_blank" rel="noopener">' + RI.icon('eye', 'i-sm') + 'View</a></li>'; }).join('') + '</ul>'});
    RI.fillIcons(view);
  }, {nav:'areas', perm:'content.edit'});

  /* ---------- Website > Brand and theme (the page only, for now) ---------- */
  C.route('/brand', function(view){
    view.innerHTML = C.page({kicker:'Website', title:'Brand and theme',
      sub:'How the website and the homeowner app look: the colours, the fonts and the tag colours.',
      body:'<div class="wp-soon"><span class="wp-soon-ic" aria-hidden="true">' + RI.icon('image') + '</span><div><b>These settings come next.</b><p>Only Sam will change them. Every change will go in the audit log.</p></div></div>'});
    RI.fillIcons(view);
  }, {nav:'brand', perm:'publish'});
})();
