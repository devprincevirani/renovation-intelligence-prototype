/* Renovation Intelligence console: Failed jobs.
   Background work (checking each uploaded photo, sending system emails) is retried by itself. A job that still
   fails after its last try is recorded; this screen lists those records so staff can see them, read what happened
   in plain words and know what to do. Read only.
   It uses only what the real API gives, so the real build can port it as it is:
     GET /api/v1/admin/job-failures?page=1&page_size=20  ->  {items, page, page_size, total}, newest first
     item: {id, created_at, job_name, attempts, error_type, request_id, target_id}
   Ids and names only: never an email, a name, an address, an error message or the job's arguments.
   The API has no filter, search, retry, dismiss or resolve, and no house id, so the screen has none of them.
   Access: Sam always; staff with jobs.view. The router shows the usual refusal to anyone else. */
(function(){
  var RI = window.RI, C = RI.Con, doc = document, MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
  /* Rows per page, as on the audit log. The API takes page_size 1 to 100; 20 is its default */
  var PER = [20, 50, 100];

  /* ---------- Sample records in the API's shape (made up; ids are invented uuids) ---------- */
  function hex(n, s){ var out = ''; for(var i = 0; i < n; i++){ s = (s * 1103515245 + 12345) % 2147483648; out += ((s >> 16) & 15).toString(16); } return out; }
  function uuid(s){ var h = hex(32, s); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-' + '89ab'.charAt(parseInt(h.charAt(16), 16) % 4) + h.slice(17, 20) + '-' + h.slice(20, 32); }
  var P = 'photos.check_upload', E = 'emails.send';
  /* [how long ago, job, tries, error kind, has a request id] */
  var SAMPLE = [
    [38 * MIN, P, 5, 'retries_used_up', 1], [2 * HOUR + 10 * MIN, E, 5, 'retries_used_up', 1], [5 * HOUR, P, 1, 'time_limit', 1],
    [9 * HOUR, P, 1, 'TimeLimitExceeded', 0], [DAY + 3 * HOUR, P, 3, 'no_result_after_three_starts', 1], [DAY + 7 * HOUR, E, 5, 'SMTPServerDisconnected', 1],
    [DAY + 9 * HOUR, P, 5, 'retries_used_up', 1], [2 * DAY, P, 5, 'retries_used_up', 1], [2 * DAY + 4 * HOUR, P, 1, 'time_limit', 1],
    [3 * DAY, E, 5, 'retries_used_up', 1], [3 * DAY + 6 * HOUR, P, 3, 'no_result_after_three_starts', 0], [4 * DAY, P, 1, 'TimeLimitExceeded', 0],
    [4 * DAY + 8 * HOUR, P, 5, 'retries_used_up', 1], [5 * DAY, E, 5, 'SMTPServerDisconnected', 1], [6 * DAY, P, 1, 'time_limit', 1],
    [6 * DAY + 2 * HOUR, P, 5, 'retries_used_up', 1], [7 * DAY, P, 5, 'retries_used_up', 1], [7 * DAY + MIN, P, 5, 'retries_used_up', 1],
    [8 * DAY, E, 5, 'retries_used_up', 0], [9 * DAY, P, 3, 'no_result_after_three_starts', 1], [10 * DAY, P, 1, 'TimeLimitExceeded', 0],
    [11 * DAY, P, 1, 'time_limit', 1], [12 * DAY, P, 5, 'retries_used_up', 1], [13 * DAY, E, 5, 'ConnectionResetError', 1], [13 * DAY + 20 * HOUR, P, 5, 'retries_used_up', 1]
  ];
  function sample(){
    var now = Date.now();
    return SAMPLE.map(function(x, i){ return {id:uuid(101 + i * 7), created_at:new Date(now - x[0]).toISOString(), job_name:x[1], attempts:x[2], error_type:x[3],
      request_id:x[4] ? uuid(503 + i * 11) : null, target_id:x[1] === P ? uuid(907 + i * 13) : null}; });
  }
  C.REPAIRS.push(function(){
    if(C.get('jobFailures') == null) C.set('jobFailures', sample());
    /* The built-in roles that hold every staff permission get the new one too */
    var r = C.get('roles'); if(r && r.length){ var ch = false; r.forEach(function(x){ if((x.id === 'super' || x.id === 'sub') && x.perms.indexOf('jobs.view') < 0){ x.perms.push('jobs.view'); ch = true; } }); if(ch) C.set('roles', r); }
  });

  /* The API, as the prototype plays it. #/jobs?demo=empty, ?demo=error and ?demo=slow show the other states (typed in the address bar) */
  function api(page, size, demo){
    return new Promise(function(ok, fail){
      C.later(function(){
        if(demo === 'error') return fail(new Error('The server did not answer'));
        var all = demo === 'empty' ? [] : (C.get('jobFailures', []) || []).slice().sort(function(a, b){ return b.created_at < a.created_at ? -1 : b.created_at > a.created_at ? 1 : a.id < b.id ? -1 : 1; });
        ok({items:all.slice((page - 1) * size, page * size), page:page, page_size:size, total:all.length});
      }, demo === 'slow' ? 4000 : 380);
    });
  }

  /* ---------- Plain words for each kind ----------
     Each kind answers the questions staff open a row with, in this order: do I need to do anything (the verdict),
     what happened (the cause), what happens now (to the photo or the email), and what can I do. The raw values
     sit apart, for a developer. tag: the audit log's colors. Blue: it sorts itself out. Amber: the photo was
     refused. Red: something was not sent. Grey: a kind with no plain words yet.
     verdict: ok = no action needed, watch = tell a developer if it repeats, act = tell a developer */
  var JOB = {'photos.check_upload':'Photo check', 'emails.send':'Email'};
  function jobName(r){ return JOB[r.job_name] ? JOB[r.job_name] : '<code>' + RI.esc(r.job_name) + '</code>'; }
  var VERDICT = {ok:['check', 'No action needed'], watch:['info', 'Tell a developer if you see more of these'], act:['warn', 'Tell a developer']};
  var REFUSED = 'The photo was refused. Its owner sees it as not readable and can add it again.';
  function kind(r){
    var photo = r.job_name === 'photos.check_upload', email = r.job_name === 'emails.send';
    var give = r.request_id ? 'Give them the request id.' : 'Give them the exact time. This one has no request id.';
    switch(r.error_type){
      case 'retries_used_up':
        if(photo) return {tag:'chk', short:'Failed, checks again later', verdict:'ok',
          happened:'Every try to check this photo failed. Storage or the database could not be reached.',
          now:'The photo is kept and still waiting. It is checked again by itself in about 10 minutes.',
          todo:'Nothing for this photo. If many photos fail at the same time, tell a developer.'};
        if(email) return {tag:'bad', short:'Failed, email not sent', verdict:'act',
          happened:'Every try to send this email failed.',
          now:'The email was not sent. If a customer says an email never arrived, this may be why.',
          todo:'Tell a developer. ' + give + ' They find the full details in the server logs.'};
        return {tag:'bad', short:'Every try failed', verdict:'act', happened:'Every try of this job failed.', todo:'Tell a developer. ' + give};
      case 'time_limit':
        return {tag:'acc', short:'Over 90 seconds, refused', verdict:'ok',
          happened:'The photo check took more than 90 seconds, so it was stopped.', now:REFUSED,
          todo:'Nothing. If this happens often, tell a developer.'};
      case 'no_result_after_three_starts':
        return {tag:'acc', short:'Never finished, refused', verdict:'ok',
          happened:'The photo check started three times and never finished. The background worker stopped each time.', now:REFUSED,
          todo:'Nothing for this photo. If you see several of these, tell a developer. Workers may be stopping too often.'};
      case 'TimeLimitExceeded':
        return {tag:'acc', short:'Hit the 2 minute limit', verdict:'watch',
          happened:'The ' + (photo ? 'photo check' : 'job') + ' reached the hard limit of 2 minutes and was stopped.',
          todo:'If you see several of these, tell a developer. ' + give};
      default:
        return {tag:'off', short:'Unexpected error', code:r.error_type, verdict:'act',
          happened:'The job failed with an error that has no plain description yet.',
          todo:'Tell a developer. ' + give + ' They find the full details in the server logs.'};
    }
  }

  /* ---------- Bits ---------- */
  var cap = function(s){ return s.charAt(0).toUpperCase() + s.slice(1); };
  var at = function(iso){ return new Date(iso).getTime(); };
  var exact = function(iso){ return new Date(iso).toLocaleString('en-US', {month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit', second:'2-digit'}); };
  var short = function(id){ return id.slice(0, 8); };
  /* Copy: an icon button (a tick for a moment once copied); "Copy all" keeps a short label so it is not mistaken for one id's copy */
  function copyBtn(id, what, label){
    return '<button type="button" class="fj-copy' + (label ? ' fj-copy-all' : '') + '" data-copy="' + RI.esc(id) + '" data-what="' + what + '"' +
      (label ? '' : ' aria-label="Copy the ' + what.toLowerCase() + ' ' + RI.esc(id) + '" title="Copy ' + what.toLowerCase() + '"') + '>' + RI.icon('copy') + (label ? '<span>' + label + '</span>' : '') + '</button>';
  }
  function idCell(id, what, none){
    if(!id) return '<span class="au-none">' + none + '</span>';
    return '<span class="fj-id"><code title="' + RI.esc(id) + '">' + RI.esc(short(id)) + '</code>' + copyBtn(id, what) + '</span>';
  }
  /* What "Copy details" puts on the clipboard: every field of the record, ready to paste to a developer */
  function details(r){
    return ['Failed job ' + r.id, 'Time: ' + r.created_at + ' (' + exact(r.created_at) + ')', 'Job: ' + r.job_name, 'Kind: ' + r.error_type, 'Tries: ' + r.attempts,
      'Photo id: ' + (r.target_id || 'none'), 'Request id: ' + (r.request_id || 'not recorded')].join('\n');
  }
  function panel(r, k){
    var v = VERDICT[k.verdict], u = 'fj-dev-' + r.id;
    var line = function(label, text){ return text ? '<div><dt>' + label + '</dt><dd>' + text + '</dd></div>' : ''; };
    /* Label line with its Copy button on the right, the full value under it, so an id never breaks around the button */
    var kv = function(label, val, cls, copy){ return '<div' + (cls ? ' class="' + cls + '"' : '') + '><dt><span>' + label + '</span>' + (copy || '') + '</dt><dd>' + val + '</dd></div>'; };
    var code = function(x){ return '<code>' + RI.esc(x) + '</code>'; };
    return '<div class="fj-dw">' +
      '<div class="fj-help"><p class="fj-verdict fj-v-' + k.verdict + '">' + RI.icon(v[0]) + '<span>' + v[1] + '</span></p>' +
        '<dl class="fj-steps">' + line('What happened', k.happened) + line('What happens now', k.now) + line('What you can do', k.todo) + '</dl></div>' +
      '<section class="fj-dev" aria-labelledby="' + u + '"><div class="fj-dev-h"><h3 id="' + u + '">For a developer</h3>' + copyBtn(details(r), 'All details', 'Copy all') + '</div>' +
        '<dl class="fj-kv">' +
          kv('Request id', r.request_id ? code(r.request_id) : '<span class="au-none">Not recorded</span><span class="fj-hint">Give the exact time instead.</span>', 'fj-kv-key', r.request_id ? copyBtn(r.request_id, 'Request id') : '') +
          kv('Exact time', exact(r.created_at)) +
          (r.target_id ? kv('Photo id', code(r.target_id), '', copyBtn(r.target_id, 'Photo id')) : '') +
          kv('Job name', code(r.job_name)) + kv('Kind', code(r.error_type)) + kv('Record id', code(r.id)) +
        '</dl></section></div>';
  }
  function row(r, i){
    var k = kind(r), t = at(r.created_at), rel = cap(C.ago(t)), name = (JOB[r.job_name] || r.job_name).toLowerCase();
    return '<tr class="fj-r" data-i="' + i + '">' +
      '<td class="fj-c-when" data-label="When"><time datetime="' + RI.esc(r.created_at) + '" title="' + exact(r.created_at) + '"><b>' + rel + '</b><small>' + C.time(t) + '</small></time></td>' +
      '<td class="fj-c-job" data-label="Job">' + jobName(r) + '</td>' +
      '<td class="fj-c-what" data-label="What happened">' + tagHtml(k) + '</td>' +
      '<td class="fj-c-n num" data-label="Tries">' + r.attempts + '</td>' +
      '<td class="fj-c-photo" data-label="Photo">' + idCell(r.target_id, 'Photo id', 'None') + '</td>' +
      '<td class="fj-c-req" data-label="Request id">' + idCell(r.request_id, 'Request id', 'Not recorded') + '</td>' +
      '<td class="fj-c-more" data-label=""><button type="button" class="fj-more" data-i="' + i + '" aria-haspopup="dialog" aria-label="View details, ' + RI.esc(name) + ', ' + rel.toLowerCase() + '" title="View details">' + RI.icon('eye') + '</button></td></tr>';
  }
  function tagHtml(k){ return '<span class="au-tag au-' + k.tag + '">' + k.short + '</span>' + (k.code ? '<code class="fj-code">' + RI.esc(k.code) + '</code>' : ''); }
  var COLS = '<thead><tr><th scope="col" class="fj-c-when">When</th><th scope="col" class="fj-c-job">Job</th><th scope="col" class="fj-c-what">What happened</th><th scope="col" class="num fj-c-n">Tries</th><th scope="col" class="fj-c-photo">Photo</th><th scope="col" class="fj-c-req">Request id</th><th scope="col" class="fj-c-more"><span class="sr">Details</span></th></tr></thead>';
  /* Loading: the same table (or cards) with grey bars where the words will be, so nothing jumps when the rows arrive */
  function skeleton(n){
    var bar = function(w, cls){ return '<span class="sk-b' + (cls ? ' ' + cls : '') + '" style="--w:' + w + '"></span>'; };
    var rows = ''; for(var i = 0; i < n; i++){
      rows += '<tr><td class="fj-c-when" data-label="When">' + bar('84px') + bar('110px', 'sm') + '</td><td class="fj-c-job" data-label="Job">' + bar('86px') + '</td>' +
        '<td class="fj-c-what" data-label="What happened">' + bar(['190px', '160px', '150px', '210px'][i % 4], 'tag') + '</td><td class="fj-c-n num" data-label="Tries">' + bar('14px') + '</td>' +
        '<td class="fj-c-photo" data-label="Photo">' + bar('96px') + '</td><td class="fj-c-req" data-label="Request id">' + bar('96px') + '</td><td class="fj-c-more" data-label="">' + bar('36px', 'btn') + '</td></tr>';
    }
    return '<p class="sr" role="status">Loading failed jobs</p><div class="c-tbl-wrap" aria-hidden="true"><table class="c-tbl fj-tbl fj-skel">' + COLS + '<tbody>' + rows + '</tbody></table></div>';
  }

  /* ---------- The screen ---------- */
  C.route('/jobs', function(view){
    var demo = C.query().demo || '', page = 1, shown = false, per = C.get('fj.per', 20), items = [];
    if(PER.indexOf(per) < 0) per = 20;
    view.innerHTML = C.page({kicker:'Quality', title:'Failed jobs', sub:'Photo checks and system emails that still failed after every automatic try. Nothing here can be changed.',
      body:'<p class="au-sum" id="fj-sum" aria-live="polite"></p><div id="fj-list"></div>'});
    var sum = view.querySelector('#fj-sum'), list = view.querySelector('#fj-list');
    function loading(){
      if(shown){ list.setAttribute('aria-busy', 'true'); list.classList.add('is-loading'); return; }
      sum.innerHTML = '<span class="sk-b" aria-hidden="true"></span>';
      list.setAttribute('aria-busy', 'true'); list.innerHTML = skeleton(Math.min(per, 8));
    }
    function failed(){
      shown = false; sum.innerHTML = ''; list.removeAttribute('aria-busy'); list.classList.remove('is-loading');
      list.innerHTML = '<div class="c-empty fj-err" role="alert">' + RI.icon('warn') + '<p><b>The failed jobs did not load.</b><br>Nothing was changed. Try again.</p><button type="button" class="btn btn-secondary btn-sm" id="fj-retry">Try again</button></div>';
      RI.fillIcons(list);
    }
    function draw(res){
      list.removeAttribute('aria-busy'); list.classList.remove('is-loading'); items = res.items || [];
      if(!res.total){
        shown = false; sum.innerHTML = '';
        list.innerHTML = '<div class="c-empty big fj-none">' + RI.icon('check') + '<p><b>No failed jobs</b><br>Background work is running fine. A photo check or system email that fails after all its tries shows up here.</p></div>';
        RI.fillIcons(list); return;
      }
      shown = true;
      sum.innerHTML = '<span><b>' + res.total + '</b> ' + (res.total === 1 ? 'failed job' : 'failed jobs') + ', newest first</span>';
      list.innerHTML = '<div class="c-tbl-wrap"><table class="c-tbl fj-tbl"><caption class="sr">Failed jobs, page ' + res.page + '</caption>' + COLS +
        '<tbody>' + items.map(row).join('') + '</tbody></table></div>' +
        C.pager({page:res.page - 1, per:res.page_size, total:res.total, noun:res.total === 1 ? 'failed job' : 'failed jobs', perOpts:PER}) +
        C.note('Give the request id to a developer. They use it to find the full details in the server logs.');
      RI.fillIcons(list);
    }
    function load(p, focusPager){
      page = p; loading();
      api(page, per, demo).then(function(res){
        if(!view.isConnected) return;
        draw(res);
        if(focusPager === 'per'){ var sel = list.querySelector('[data-per]'); if(sel) sel.focus({preventScroll:true}); }
        else if(focusPager){ var cur = list.querySelector('[aria-current="page"]'); if(!cur || !cur.offsetParent) cur = list.querySelector('.pg-' + focusPager + ':not(:disabled)'); if(cur) cur.focus({preventScroll:true}); }
      }, function(){ if(view.isConnected) failed(); });
    }
    /* The side panel: one failure at a time, Previous and Next through this page, Esc or the X closes it and
       focus goes back to the row it ended on */
    function openPanel(i){
      var rows = list.querySelectorAll('.fj-r');
      var title = function(k){ var r = items[k]; return (JOB[r.job_name] || r.job_name) + ', ' + C.ago(at(r.created_at)); };
      var body = function(k){
        var r = items[k], kk = kind(r);
        return '<div class="fj-sh-top">' + tagHtml(kk) + '<span class="fj-sh-meta">' + C.time(at(r.created_at)) + ' &middot; ' + r.attempts + (r.attempts === 1 ? ' try' : ' tries') + '</span></div>' + panel(r, kk);
      };
      /* Previous and Next sit in a footer pinned to the bottom of the panel */
      var nav = function(k){
        return '<button type="button" class="btn btn-secondary btn-sm" data-step="-1"' + (k ? '' : ' disabled') + '>' + RI.icon('chev', 'i-sm fj-prev') + 'Previous</button>' +
          '<span aria-live="polite">' + (k + 1) + ' of ' + items.length + '</span>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-step="1"' + (k < items.length - 1 ? '' : ' disabled') + '>Next' + RI.icon('chev', 'i-sm fj-next') + '</button>';
      };
      var mark = function(k){ rows.forEach(function(x, n){ x.classList.toggle('open', n === k); }); };
      var d = C.dialog(RI.esc(title(i)), '<div id="fj-sh">' + body(i) + '</div>', {onClose:function(){
        mark(-1); var b = rows[i] && rows[i].querySelector('.fj-more'); if(b && b.isConnected) setTimeout(function(){ b.focus(); }, 0);
      }});
      d.classList.add('fj-sheet'); d.setAttribute('aria-label', 'Failed job details');
      d.insertAdjacentHTML('beforeend', '<div class="fj-sh-nav" id="fj-sh-nav">' + nav(i) + '</div>'); mark(i); RI.fillIcons(d);
      d.addEventListener('click', function(e){
        var cp = e.target.closest('.fj-copy'); if(cp){ copy(cp); return; }
        var st = e.target.closest('[data-step]'); if(!st || st.disabled) return;
        var dir = st.getAttribute('data-step'); i += +dir;
        d.querySelector('#fj-sh').innerHTML = body(i); d.querySelector('#fj-sh-nav').innerHTML = nav(i); d.querySelector('.dlg-head h2').textContent = title(i); RI.fillIcons(d); mark(i);
        d.querySelector('.dlg-body').scrollTop = 0;
        var f = d.querySelector('[data-step="' + dir + '"]:not(:disabled)') || d.querySelector('[data-step]:not(:disabled)'); if(f) f.focus();
        if(rows[i]) rows[i].scrollIntoView({block:'nearest'});
      });
    }
    function copy(btn){
      var text = btn.getAttribute('data-copy'), what = btn.getAttribute('data-what');
      var done = function(){
        RI.toast(what === 'All details' ? 'All details copied. Paste them to a developer.' : what + ' copied.', 'check');
        if(!btn._was) btn._was = btn.innerHTML;
        btn.classList.add('done'); btn.innerHTML = RI.icon('check') + (btn.classList.contains('fj-copy-all') ? '<span>Copied</span>' : '');
        setTimeout(function(){ btn.classList.remove('done'); btn.innerHTML = btn._was; }, 1600);
      };
      var fallback = function(){ var t = doc.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; (btn.closest('dialog') || doc.body).appendChild(t); t.select(); try { doc.execCommand('copy'); } catch(e){} t.remove(); done(); };
      if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    }
    /* A new page size starts again at page 1 and is remembered in this browser */
    view.addEventListener('change', function(e){ if(!e.target.matches('[data-per]')) return; per = C.set('fj.per', +e.target.value); load(1, 'per'); });
    view.addEventListener('click', function(e){
      if(e.target.closest('#fj-retry')){ load(page); return; }
      var cp = e.target.closest('.fj-copy'); if(cp){ copy(cp); return; }
      var mb = e.target.closest('.fj-more'); if(mb){ openPanel(+mb.getAttribute('data-i')); return; }
      var pg = e.target.closest('[data-pg]');
      if(pg && !pg.disabled){
        load(+pg.getAttribute('data-pg') + 1, pg.classList.contains('pg-prev') ? 'prev' : pg.classList.contains('pg-next') ? 'next' : '');
        var top = list.getBoundingClientRect().top; if(top < 80) window.scrollTo({top:window.scrollY + top - 96, behavior:'smooth'});
        return;
      }
      /* A click anywhere on a row opens it too, unless the click was on a link, a button or selected text */
      var tr = e.target.closest('.fj-r'); if(tr && !e.target.closest('a,button') && !String(window.getSelection())) openPanel(+tr.getAttribute('data-i'));
    });
    load(1);
  }, {nav:'jobs', perm:'jobs.view'});
})();
