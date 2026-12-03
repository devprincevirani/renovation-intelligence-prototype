/* Renovation Intelligence console: AI model (user, Dec 2, 2026; redesigned the same day with make-ui).
   Sam chooses the AI platform and model that read every house's photos (sorting them into rooms, reading items and
   condition, room sizes), so a switch never needs a developer (INTEGRATIONS 3: "the pick is a setting, not a rewrite").
   - One platform is on at a time: one model does all the AI work. Turning another platform on opens its window to
     confirm the model and the key, then switches. The platform that is on can't be switched off by itself.
   - Each platform's window: the model (a dropdown of the models that read images and are not being retired, checked
     on each platform's official pages on Dec 2, 2026), the API key, Test connection, and Why.
     (No Organization or Project ID for OpenAI: its keys are made inside one project, so they already carry both; user, Dec 3.)
   - Keys: written straight to the key store, never shown again and never logged; the prototype keeps only the last
     4 characters. Typing keys in the console is a change to SECURITY 10 that the lead must approve.
   - No accuracy and no cost on this screen (user's call). Sam only (the Publish right). Every change is in the audit log.
   - #/ai-model?demo=retiring shows the warning for a model in use that is being shut down (nothing is saved then).
   Not in APP_FLOW 7: a proposal for Sam, and a change request in the real build. */
(function(){
  var RI = window.RI, C = RI.Con, doc = document, DAY = 86400000;

  /* Platform marks: Simple Icons 15.4.0 (CC0), drawn in one colour. The marks are the companies' trademarks */
  var MARK = {
    anthropic:'M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z',
    openai:'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z',
    google:'M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81'
  };

  /* The models that accept images, give text and are not deprecated or being retired, from each platform's official
     models and deprecations pages on Dec 2, 2026. In the product each platform's adapter lists them, and the team
     keeps the retiring list. [API name, name, note] */
  var P = [
    {id:'anthropic', name:'Anthropic', key:{pre:'sk-ant-', ph:'sk-ant-api03-…', where:'https://console.anthropic.com/settings/keys'},
      latest:[['claude-fable-5-2', 'Claude Fable 5.2'], ['claude-opus-5-5', 'Claude Opus 5.5'], ['claude-sonnet-5-5', 'Claude Sonnet 5.5'], ['claude-haiku-5-5', 'Claude Haiku 5.5']],
      older:[['claude-fable-5-1', 'Claude Fable 5.1'], ['claude-fable-5', 'Claude Fable 5'], ['claude-opus-5', 'Claude Opus 5'], ['claude-sonnet-5', 'Claude Sonnet 5'], ['claude-opus-4-8', 'Claude Opus 4.8'], ['claude-opus-4-7', 'Claude Opus 4.7'], ['claude-opus-4-6', 'Claude Opus 4.6'], ['claude-sonnet-4-6', 'Claude Sonnet 4.6']]},
    {id:'openai', name:'OpenAI', key:{pre:'sk-', ph:'sk-proj-…', where:'https://platform.openai.com/api-keys'},
      latest:[['gpt-6.2-astra', 'GPT-6.2 Astra'], ['gpt-6.2-sol', 'GPT-6.2 Sol'], ['gpt-6.1-terra', 'GPT-6.1 Terra'], ['gpt-6-luna', 'GPT-6 Luna']],
      older:[['gpt-5.6-sol', 'GPT-5.6 Sol'], ['gpt-5.6-terra', 'GPT-5.6 Terra'], ['gpt-5.6-luna', 'GPT-5.6 Luna'], ['gpt-5.5', 'GPT-5.5'], ['gpt-5.4', 'GPT-5.4'], ['gpt-5.4-mini', 'GPT-5.4 mini']]},
    {id:'google', name:'Google', key:{pre:'AIza', ph:'AIza…', where:'https://aistudio.google.com/apikey'},
      latest:[['gemini-4-hydrogen', 'Gemini 4 Hydrogen'], ['gemini-4-neon', 'Gemini 4 Neon', 'paid plan'], ['gemini-4-carbon', 'Gemini 4 Carbon', 'paid plan'], ['gemini-4-argon', 'Gemini 4 Argon', 'paid plan']],
      older:[['gemini-3.8-flash', 'Gemini 3.8 Flash'], ['gemini-3.6-flash', 'Gemini 3.6 Flash'], ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite']]}
  ];
  /* Announced shutdowns of models a house may still be read with: [name, shutdown date] */
  var RETIRING = {'gpt-5':['GPT-5', 'Dec 11, 2026'], 'gpt-5-mini':['GPT-5 mini', 'Dec 11, 2026'], 'gpt-5-nano':['GPT-5 nano', 'Dec 11, 2026'],
    'claude-opus-4-5':['Claude Opus 4.5', 'Jan 22, 2027'], 'gemini-2.5-pro':['Gemini 2.5 Pro', 'Dec 1, 2026'], 'gemini-2.5-flash':['Gemini 2.5 Flash', 'Dec 1, 2026']};

  function plat(id){ return P.filter(function(p){ return p.id === id; })[0]; }
  function list(p){ return p.latest.concat(p.older); }
  function model(pid, mid){
    var p = plat(pid), m = p && mid ? list(p).filter(function(x){ return x[0] === mid; })[0] : null;
    if(m) return {id:m[0], name:m[1]};
    return mid ? {id:mid, name:RETIRING[mid] ? RETIRING[mid][0] : mid, ends:RETIRING[mid] ? RETIRING[mid][1] : null} : null;
  }
  function mark(p){ return '<span class="am-mk" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="' + MARK[p.id] + '"/></svg></span>'; }

  /* The state: the platform in use, each platform's model and key (last 4 only), and every change, newest first */
  C.REPAIRS.push(function(){
    if(C.get('aimodel2') != null) return;
    var now = Date.now();
    C.set('aimodel2', {active:'anthropic', since:now - 4 * DAY, by:'Sam', checked:now - 3 * 3600000,
      plat:{anthropic:{model:'claude-sonnet-5-5', key:{last4:'7Q2f', at:now - 6 * DAY, by:'Sam'}},
        openai:{model:'gpt-6.2-sol', key:{last4:'k9Xw', at:now - 12 * DAY, by:'Sam'}},
        google:{model:null, key:null}},
      log:[{at:now - 4 * DAY, by:'Sam', text:'Switched to Claude Sonnet 5.5 (Anthropic), from GPT-5 (OpenAI)', why:'Picked after the comparison on the lab photos. GPT-5 shuts down on Dec 11.'},
        {at:now - 6 * DAY, by:'Sam', text:'Added the Anthropic key', why:''},
        {at:now - 12 * DAY, by:'Sam', text:'Added the OpenAI key', why:''}]});
  });

  C.route('/ai-model', function(view){
    var demo = C.query().demo === 'retiring', st = C.copy(C.get('aimodel2'));
    if(demo){ st.active = 'openai'; st.plat.openai.model = 'gpt-5'; st.since = Date.now() - 110 * DAY; }
    function save(){ if(!demo) C.set('aimodel2', st); }

    function status(p){
      var s = st.plat[p.id] || {}, m = model(p.id, s.model);
      if(st.active === p.id) return ['on', 'In use · ' + (m ? m.name : 'no model chosen')];
      if(s.key) return ['ready', m ? 'Ready · ' + m.name + ' chosen' : 'Key added · choose a model'];
      return ['off', 'Not set up · add a key to use it'];
    }
    function hero(){
      var p = plat(st.active), m = model(p.id, st.plat[p.id].model), w = m.ends;
      return '<section class="am-hero' + (w ? ' is-warn' : '') + '" id="am-hero" tabindex="-1" aria-labelledby="am-hero-h"><div class="am-hero-in">' + mark(p) +
          '<div class="am-hero-t"><p class="c-kicker" id="am-hero-h">In use</p><p class="am-hero-m">' + m.name + '</p><p class="am-hero-id"><code class="am-code">' + m.id + '</code><span>' + p.name + '</span></p>' +
            '<p class="am-hero-s">Since ' + C.date(st.since) + ', switched by ' + RI.esc(st.by) + '</p></div>' +
          '<button type="button" class="btn btn-secondary btn-sm am-hero-b" data-open="' + p.id + '">Change model</button></div>' +
        (w ? '<div class="am-warn" role="status">' + RI.icon('warn','i-sm') + '<span><b>' + p.name + ' shuts down ' + m.name + ' on ' + w + '.</b> After that, new houses can\'t be read with it. Pick another model before then.</span>' +
          '<button type="button" class="btn btn-primary btn-sm" data-open="' + p.id + '">Pick another model</button></div>' : '') + '</section>';
    }
    function rows(){
      return '<ul class="am-list">' + P.map(function(p){
        var s = status(p);
        return '<li class="am-row' + (s[0] === 'on' ? ' is-on' : '') + '"><button type="button" class="am-row-b" data-open="' + p.id + '" aria-label="' + p.name + ': ' + RI.esc(s[1]) + '. Open its settings">' + mark(p) +
            '<span class="am-row-t"><b>' + p.name + '</b><span class="am-st am-st-' + s[0] + '">' + RI.esc(s[1]) + '</span></span>' +
            '<span class="am-row-n">' + list(p).length + ' models</span>' + RI.icon('chev','i-sm am-chev') + '</button>' +
          '<label class="switch am-sw"><input type="checkbox" role="switch" data-sw="' + p.id + '"' + (s[0] === 'on' ? ' checked' : '') + ' aria-label="Use ' + p.name + ' for the AI work"><span class="track"></span></label></li>';
      }).join('') + '</ul>';
    }
    function hist(){
      return C.table({cls:'am-tbl', empty:'No changes yet.', cols:[{label:'When', w:'130px'}, {label:'Who', w:'100px'}, {label:'Change'}, {label:'Why'}],
        rows:(st.log || []).slice(0, 20).map(function(x){
          return {cells:[C.date(x.at), RI.esc(x.by), '<span class="am-chg">' + RI.esc(x.text) + '</span>', x.why ? '<q class="am-why">' + RI.esc(x.why) + '</q>' : '<span class="muted small">No reason given</span>']};
        })});
    }
    function draw(){
      view.innerHTML = C.page({kicker:'Admin', title:'AI model <span class="o3-tag h-aside">Sample data</span>',
        sub:'Choose the platform and model that read every house\'s photos. Changes apply to new houses right away.',
        body:'<div class="am-body">' + (demo ? C.note('Demo: the model in use is being shut down. Nothing on this screen is saved.', 'eye') : '') + hero() +
          '<section aria-labelledby="am-plats-h"><header class="am-sh"><h2 class="c-h2" id="am-plats-h">Platforms</h2>' +
            '<div class="am-sync"><span id="am-checked">Models checked ' + C.time(st.checked) + '</span><button type="button" class="btn btn-secondary btn-sm" id="am-sync">' + RI.icon('refresh','i-sm') + 'Check for new models</button></div></header>' +
            rows() + '<p class="am-foot">' + RI.icon('lock','i-sm') + '<span>Only models that read photos and are not being retired are listed. Keys go straight to the key store and are never shown again.</span></p></section>' +
          '<section aria-labelledby="am-hist-h"><h2 class="c-h2" id="am-hist-h">Recent changes</h2>' + hist() + '</section></div>'});
      RI.fillIcons(view);
    }

    /* ---------- One platform's window: set up, change the model, or switch to it ---------- */
    function openPlat(pid, how){
      var p = plat(pid), s = st.plat[pid] || (st.plat[pid] = {model:null, key:null}), on = st.active === pid;
      var mode = how === 'switch' ? 'switch' : on ? 'edit' : 'setup';
      var cur = model(pid, s.model), inList = cur && !cur.ends;
      var f = {model:inList ? s.model : '', key:'', replacing:!s.key, test:null, tested:null};
      var label = mode === 'switch' ? 'Switch to ' + p.name : mode === 'edit' ? 'Save changes' : 'Save';
      var lead = mode === 'switch' ? 'New houses are read with ' + p.name + ' from the moment you switch. A house already read keeps the model it was read with.'
        : mode === 'edit' ? p.name + ' is in use. A new model applies to new houses at once.'
        : p.name + ' is off. Save a model and a key now, and turn it on when you want to use it.';
      function opt(m){ return '<option value="' + m[0] + '"' + (m[0] === f.model ? ' selected' : '') + '>' + m[1] + (m[2] ? ' (' + m[2] + ')' : '') + '</option>'; }
      var d = C.dialog(mark(p) + '<span>' + p.name + '</span>',
        '<form class="am-f" id="am-f" novalidate><p class="am-lead">' + lead + '</p>' +
          (cur && cur.ends ? '<p class="am-gone">' + RI.icon('warn','i-sm') + '<span>' + cur.name + ' shuts down on ' + cur.ends + '. Choose another model.</span></p>' : '') +
          '<div class="field"><label for="am-model">Model</label><select class="select" id="am-model" aria-describedby="am-model-h">' + (f.model ? '' : '<option value="" selected disabled>Choose a model</option>') +
            '<optgroup label="Latest">' + p.latest.map(opt).join('') + '</optgroup><optgroup label="Older, still supported">' + p.older.map(opt).join('') + '</optgroup></select>' +
            '<p class="help" id="am-model-h"></p><span class="err" id="am-model-e"></span></div>' +
          '<div class="field"><div class="am-lbl-row"><label for="am-key">API key</label><a class="textlink" href="' + p.key.where + '" target="_blank" rel="noopener">Where do I find it?</a></div>' +
            (s.key ? '<div class="am-saved" id="am-saved"' + (f.replacing ? ' hidden' : '') + '><span class="am-mask">•••• ' + RI.esc(s.key.last4) + '</span><span class="small muted">Added ' + C.date(s.key.at) + ' by ' + RI.esc(s.key.by) + '</span><button type="button" class="linkbtn small" id="am-replace">Replace</button></div>' : '') +
            '<div class="pw-wrap" id="am-keyw"' + (f.replacing ? '' : ' hidden') + '><input class="input am-keyin" id="am-key" type="password" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="' + p.key.ph + '" aria-describedby="am-key-h"><button type="button" id="am-eye" aria-pressed="false">Show</button></div>' +
            (s.key ? '<button type="button" class="linkbtn small am-keep" id="am-keep" hidden>Keep the saved key</button>' : '') +
            '<p class="help" id="am-key-h">Saved straight to the key store. It is never shown again or written to the audit log.</p><span class="err"></span></div>' +
          '<div class="am-test"><button type="button" class="btn btn-secondary btn-sm" id="am-test">Test connection</button><span class="am-test-r" id="am-test-r" role="status" aria-live="polite"></span></div>' +
          '<div class="field"><label for="am-why">Why? <span class="opt">(optional, saved in the audit log)</span></label><textarea class="input" id="am-why" rows="2" placeholder="For example: fewer photos placed in the wrong room"></textarea></div>' +
          '<div class="am-f-foot"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" class="btn btn-primary" id="am-save">' + label + '</button></div></form>',
        {onClose:function(){ f.key = ''; }});
      d.classList.add('am-dlg');
      var q = function(sel){ return d.querySelector(sel); }, sel = q('#am-model'), key = q('#am-key'), saveB = q('#am-save'), testB = q('#am-test'), out = q('#am-test-r');

      function keyVal(){ return (key.value || '').trim(); }
      function keyOk(){ var k = keyVal(); return k.indexOf(p.key.pre) === 0 && k.length >= 24; }
      function hasKey(){ return f.replacing ? keyOk() : !!s.key; }
      function changed(){ return f.model !== (s.model || '') || (f.replacing && !!keyVal()); }
      function canSave(){ return !!f.model && hasKey() && (mode === 'switch' || changed()); }
      function paint(){
        var m = f.model && model(pid, f.model);
        q('#am-model-h').innerHTML = m ? 'API name <code class="am-code">' + m.id + '</code>' : 'Every model here reads photos and is not being retired.';
        saveB.disabled = !canSave() || f.test === 'run';
        testB.disabled = f.test === 'run';
        out.className = 'am-test-r' + (f.test ? ' ' + f.test : '');
        out.innerHTML = f.test === 'run' ? '<span class="spinner" aria-hidden="true"></span>Checking the key and the model…'
          : f.test === 'ok' ? RI.icon('check','i-sm') + 'Connected. ' + model(pid, f.model).name + ' is ready to read photos.'
          : f.test === 'fail' ? RI.icon('warn','i-sm') + p.name + ' refused this key. Check that you copied all of it, then test again.'
          : 'Checks the key and the model with ' + p.name + '.';
        RI.fillIcons(out);
      }
      function keyErr(force){
        var k = keyVal(), msg = null;
        if(f.replacing && k && !keyOk()) msg = 'This doesn\'t look like ' + (p.name === 'OpenAI' ? 'an ' : 'a ') + p.name + ' key. ' + p.name + ' keys start with ' + p.key.pre + '.';
        else if(force && f.replacing && !k) msg = 'Add the ' + p.name + ' key to use this platform.';
        RI.form.setInvalid(key, msg); return !msg;
      }
      function modelErr(){ var ok = !!f.model; RI.form.setInvalid(sel, ok ? null : 'Choose a model.'); return ok; }
      /* Simulated: a key with "bad" in it is refused, to show that state */
      function test(cb){
        if(!modelErr() | !keyErr(true)){ (f.model ? key : sel).focus(); return; }
        f.test = 'run'; paint();
        C.later(function(){
          var bad = f.replacing && /bad/i.test(keyVal());
          f.test = bad ? 'fail' : 'ok'; f.tested = keyVal(); paint();
          if(cb) cb(!bad);
          if(bad) key.focus();
        }, 1100);
      }
      function apply(){
        var now = Date.now(), who = (C.me() || {}).name || 'Sam', why = q('#am-why').value.trim(), logs = [];
        var was = model(pid, s.model), now_m = model(pid, f.model), prevP = plat(st.active), prevM = model(st.active, st.plat[st.active].model);
        if(mode === 'switch') logs.push(['Switched to ' + now_m.name + ' (' + p.name + '), from ' + prevM.name + ' (' + prevP.name + ')', 'AI model switched', prevM.name + ' (' + prevP.name + ') to ' + now_m.name + ' (' + p.name + ')']);
        else if(f.model !== s.model) logs.push(on ? ['Changed the model in use to ' + now_m.name + (was ? ', from ' + was.name : ''), 'AI model changed', (was ? was.name + ' to ' : '') + now_m.name + ' (' + p.name + ')']
          : ['Chose ' + now_m.name + ' for ' + p.name, 'AI model chosen', now_m.name + ' (' + p.name + ')']);
        if(f.replacing && keyVal()){ logs.push([(s.key ? 'Replaced the ' : 'Added the ') + p.name + ' key', s.key ? 'API key replaced' : 'API key added', p.name]); s.key = {last4:keyVal().slice(-4), at:now, by:who}; }
        key.value = ''; f.key = '';   /* the key itself is never kept */
        s.model = f.model;
        if(mode === 'switch' || (on && was && was.id !== s.model)){ st.since = now; st.by = who; }
        if(mode === 'switch') st.active = pid;
        st.log = logs.map(function(l){ return {at:now, by:who, text:l[0], why:why}; }).concat(st.log || []);
        if(!demo) logs.forEach(function(l){ C.log(l[1], l[2], why, 'ai'); });
        save(); d.close(); draw();
        C.toast(mode === 'switch' ? 'New houses are now read with ' + now_m.name + '.' : on && f.model !== (was && was.id) ? 'Saved. New houses use ' + now_m.name + '.' : on ? 'Saved.' : 'Saved. Turn ' + p.name + ' on to use it.', 'check');
        var back = mode === 'switch' ? view.querySelector('[data-sw="' + pid + '"]') : mode === 'edit' ? view.querySelector('#am-hero') : view.querySelector('.am-row-b[data-open="' + pid + '"]');
        if(back) back.focus({preventScroll:mode !== 'edit'});
      }

      sel.addEventListener('change', function(){ f.model = sel.value; f.test = null; RI.form.setInvalid(sel, null); paint(); });
      key.addEventListener('input', function(){ f.key = keyVal(); f.test = null; if(key.getAttribute('aria-invalid')) keyErr(false); paint(); });
      key.addEventListener('blur', function(){ keyErr(false); });
      q('#am-eye').addEventListener('click', function(){ var show = key.type === 'password'; key.type = show ? 'text' : 'password'; this.textContent = show ? 'Hide' : 'Show'; this.setAttribute('aria-pressed', show); });
      var rep = q('#am-replace'), keep = q('#am-keep');
      if(rep) rep.addEventListener('click', function(){ f.replacing = true; q('#am-saved').hidden = true; q('#am-keyw').hidden = false; keep.hidden = false; f.test = null; paint(); key.focus(); });
      if(keep) keep.addEventListener('click', function(){ f.replacing = false; key.value = ''; RI.form.setInvalid(key, null); q('#am-saved').hidden = false; q('#am-keyw').hidden = true; keep.hidden = true; f.test = null; paint(); rep.focus(); });
      testB.addEventListener('click', function(){ test(); });
      q('#am-f').addEventListener('submit', function(e){
        e.preventDefault(); if(f.test === 'run') return;
        if(!canSave()){ modelErr(); keyErr(true); return; }
        /* A new key is tested before it is saved */
        if(f.replacing && keyVal() && !(f.test === 'ok' && f.tested === keyVal())){ RI.form.busy(saveB, true, 'Checking'); test(function(ok){ RI.form.busy(saveB, false); if(ok) apply(); else paint(); }); return; }
        apply();
      });
      paint();
      (f.model ? (f.replacing ? key : sel) : sel).focus();
    }

    view.addEventListener('click', function(e){
      var o = e.target.closest('[data-open]'); if(o){ openPlat(o.getAttribute('data-open'), 'edit'); return; }
      var b = e.target.closest('#am-sync'); if(!b) return;
      RI.form.busy(b, true, 'Checking');
      C.later(function(){
        st.checked = Date.now(); save(); RI.form.busy(b, false); RI.fillIcons(b);
        view.querySelector('#am-checked').textContent = 'Models checked ' + C.time(st.checked);
        C.toast('Model lists are up to date. Nothing new and nothing retiring since the last check.', 'check');
      }, 1300);
    });
    /* The switches: turning one on opens its window to confirm; the one in use stays on */
    view.addEventListener('change', function(e){
      var sw = e.target.closest('[data-sw]'); if(!sw) return;
      var id = sw.getAttribute('data-sw');
      if(id === st.active){ sw.checked = true; C.toast('One platform always does the AI work. To switch, turn on another platform.', 'info'); return; }
      sw.checked = false; openPlat(id, 'switch');
    });
    draw();
  }, {nav:'aimodel', perm:'publish'});
})();
