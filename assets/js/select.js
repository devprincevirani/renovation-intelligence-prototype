/* Theme dropdowns (user, Dec 11; console first, then the homeowner app and the website): the list a <select> opens is
   drawn by us, in the theme's colours, instead of the browser's own grey menu. The <select> itself stays as it is (its box, label, value and change events), so every screen
   keeps working unchanged: only the open list is ours. Long lists get a search box; groups (optgroup) keep their names.
   Keyboard: arrows, Home, End, Enter or Space to choose, Escape to close, typing finds a name. Touch screens keep the
   phone's own picker, which is easier with a thumb. A select inside [data-native] keeps the browser's list. */
(function(){
  var RI = window.RI, doc = document;
  if(!window.matchMedia || !matchMedia('(pointer:fine)').matches) return;
  var dI = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
  var open = null, uid = 0;
  var esc = function(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]; }); };
  var CHECK = RI && RI.icon ? RI.icon('check', 'i-sm') : '';
  var ours = function(el){ return el && el.tagName === 'SELECT' && !el.multiple && !(el.size > 1) && !el.disabled && !el.closest('[data-native]'); };

  function labelOf(sel){ var l = sel.labels && sel.labels[0]; return l ? l.textContent.trim() : (sel.getAttribute('aria-label') || ''); }
  function items(){ return Array.prototype.slice.call(open.list.querySelectorAll('.ns-o:not(.off)')); }
  function setAct(i){
    if(!open) return;
    var on = open.list.querySelector('.ns-o.act'); if(on) on.classList.remove('act');
    var li = open.list.querySelector('.ns-o[data-i="' + i + '"]');
    open.act = li ? i : -1;
    (open.q || open.list).setAttribute('aria-activedescendant', li ? li.id : '');
    if(li){ li.classList.add('act'); var lr = li.getBoundingClientRect(), r = open.list.getBoundingClientRect(); if(lr.top < r.top) open.list.scrollTop -= r.top - lr.top + 4; else if(lr.bottom > r.bottom) open.list.scrollTop += lr.bottom - r.bottom + 4; }
  }
  function draw(q){
    var sel = open.sel, ql = (q || '').trim().toLowerCase(), first = -1, h = '';
    var opt = function(o){
      if(o.hidden || o.tagName !== 'OPTION') return '';
      if(o.value === '' && /(…|\.\.\.)\s*$/.test(o.textContent)) return '';   /* a placeholder ("Add an item…") is the box's prompt, not a choice */
      var t = o.textContent; if(ql && t.toLowerCase().indexOf(ql) < 0) return '';
      var i = o.index, on = i === sel.selectedIndex; if(first < 0 && !o.disabled) first = i;
      return '<li role="option" id="' + open.id + '-' + i + '" data-i="' + i + '" class="ns-o' + (on ? ' on' : '') + (o.disabled ? ' off' : '') + '" aria-selected="' + on + '"' + (o.disabled ? ' aria-disabled="true"' : '') + '><span>' + esc(t) + '</span>' + CHECK + '</li>';
    };
    Array.prototype.forEach.call(sel.children, function(c){
      if(c.tagName === 'OPTGROUP'){ var inner = Array.prototype.map.call(c.children, opt).join(''); if(inner) h += '<li role="presentation" class="ns-g">' + esc(c.label) + '</li>' + inner; }
      else h += opt(c);
    });
    open.list.innerHTML = h || '<li class="ns-none" role="presentation">Nothing matches</li>';
    var cur = sel.options[sel.selectedIndex];
    setAct(!ql && cur && !cur.hidden ? sel.selectedIndex : first);
  }
  /* Under the select, or above it when there is more room there; as wide as the select at least. Inside a dialog the
     list is put in the dialog (the top layer), and its place is corrected if the dialog moves its contents */
  function place(){
    if(!open) return;
    var sel = open.sel; if(!sel.isConnected){ close(false); return; }
    var r = sel.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, p = open.pop;
    if(r.bottom < 0 || r.top > vh){ close(false); return; }
    var w = Math.min(Math.max(r.width, 200), vw - 16), left = Math.max(8, Math.min(r.left, vw - w - 8));
    var below = vh - r.bottom - 10, above = r.top - 10, up = below < 220 && above > below, room = Math.max(120, Math.min(360, up ? above : below));
    p.style.width = w + 'px'; p.style.maxHeight = room + 'px';
    p.style.left = left + 'px'; p.style.top = (up ? r.top - 4 - Math.min(room, p.scrollHeight) : r.bottom + 4) + 'px';
    var m = p.getBoundingClientRect(), want = up ? r.top - 4 - m.height : r.bottom + 4;
    p.style.left = (left + (left - m.left)) + 'px'; p.style.top = (parseFloat(p.style.top) + (want - m.top)) + 'px';
  }
  function show(sel){
    close(false);
    var host = sel.closest('dialog') || doc.body, many = sel.options.length > 9, id = 'ns' + (++uid);
    var pop = doc.createElement('div'); pop.className = 'ns-pop'; pop.style.fontSize = getComputedStyle(sel).fontSize;   /* the list reads at the size of its field: 16 px on the website, smaller in the console */
    pop.innerHTML = (many ? '<div class="ns-q"><input type="text" autocomplete="off" spellcheck="false" placeholder="Search" aria-label="Search ' + esc(labelOf(sel) || 'the list') + '" aria-controls="' + id + '" role="combobox" aria-expanded="true"></div>' : '') +
      '<ul class="ns-list" role="listbox" id="' + id + '" tabindex="-1" aria-label="' + esc(labelOf(sel) || 'Choices') + '"></ul>';
    host.appendChild(pop);
    open = {sel:sel, pop:pop, id:id, list:pop.querySelector('.ns-list'), q:pop.querySelector('.ns-q input'), act:-1, typed:'', at:0};
    sel.setAttribute('aria-expanded', 'true'); sel.classList.add('ns-open');
    draw(''); place();
    (open.q || open.list).focus({preventScroll:true});
    if(open.q) open.q.addEventListener('input', function(){ draw(this.value); place(); });
    pop.addEventListener('mousemove', function(e){ var li = e.target.closest('.ns-o:not(.off)'); if(li && +li.dataset.i !== open.act) setAct(+li.dataset.i); });
    pop.addEventListener('mousedown', function(e){ if(!e.target.closest('input')) e.preventDefault(); });
    pop.addEventListener('click', function(e){ var li = e.target.closest('.ns-o'); if(li && !li.classList.contains('off')) pick(+li.dataset.i); });
    pop.addEventListener('keydown', keys);
  }
  function close(refocus){
    if(!open) return;
    var o = open; open = null;
    o.pop.remove(); o.sel.removeAttribute('aria-expanded'); o.sel.classList.remove('ns-open');
    if(refocus && o.sel.isConnected) o.sel.focus({preventScroll:true});
  }
  function pick(i){
    var sel = open.sel; close(true);
    if(sel.selectedIndex === i) return;
    dI.set.call(sel, i);
    sel.dispatchEvent(new Event('input', {bubbles:true}));
    sel.dispatchEvent(new Event('change', {bubbles:true}));
  }
  function move(step){
    var list = items(); if(!list.length) return;
    var at = list.findIndex(function(li){ return +li.dataset.i === open.act; });
    var n = step === 'home' ? 0 : step === 'end' ? list.length - 1 : Math.max(0, Math.min(list.length - 1, (at < 0 ? (step > 0 ? -1 : list.length) : at) + step));
    setAct(+list[n].dataset.i);
  }
  function keys(e){
    if(!open) return;
    var k = e.key;
    if(k === 'ArrowDown' || k === 'ArrowUp'){ e.preventDefault(); move(k === 'ArrowDown' ? 1 : -1); }
    else if(k === 'PageDown' || k === 'PageUp'){ e.preventDefault(); move(k === 'PageDown' ? 8 : -8); }
    else if((k === 'Home' || k === 'End') && !open.q){ e.preventDefault(); move(k === 'Home' ? 'home' : 'end'); }
    else if(k === 'Enter' || (k === ' ' && !open.q)){ e.preventDefault(); if(open.act > -1) pick(open.act); }
    else if(k === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(true); }
    else if(k === 'Tab'){ close(true); }
    else if(!open.q && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey){
      var now = Date.now(); open.typed = (now - open.at < 700 ? open.typed : '') + k.toLowerCase(); open.at = now;
      var hit = items().filter(function(li){ return li.textContent.trim().toLowerCase().indexOf(open.typed) === 0; })[0]; if(hit) setAct(+hit.dataset.i);
    }
  }
  /* Open instead of the browser's list: a press on the select, or the keys that would open its list */
  doc.addEventListener('mousedown', function(e){
    var sel = e.target.closest && e.target.closest('select');
    if(open && !open.pop.contains(e.target) && sel !== open.sel) close(false);
    if(!ours(sel) || e.button !== 0) return;
    e.preventDefault();
    if(open && open.sel === sel){ close(true); return; }
    sel.focus({preventScroll:true}); show(sel);
  }, true);
  doc.addEventListener('keydown', function(e){
    var sel = e.target;
    if(!ours(sel) || open) return;
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter' || e.key === 'F4'){ e.preventDefault(); show(sel); }
  }, true);
  addEventListener('resize', place);
  addEventListener('scroll', function(e){ if(open && !open.pop.contains(e.target)) place(); }, true);
})();
