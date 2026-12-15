/* CSV import and export for console lists (user, Dec 11): first Rates in ?v=3, then Room templates and Assemblies.
   The same drawer and check as the Products import (products.js): choose a file, check what changes in tabs (Changes,
   New, Unchanged, Skipped), save each change as a draft for the publish queue. Each screen gives:
     C.csv.importDialog({title, help, read(text) -> result, save(result, fileName) -> number saved})
   result = {total, changes:[{n, name, meta, diff:[[field, was, now]], how, note, warn}], added:[{n, name, meta, line, note, warn}],
             same:[{n, name, meta}], bad:[[row, why, label]]}
   Optional count(result) -> drafts to save, when rows share a draft (Room templates: one per room).
   Optional direct:true and noun (Store links, ?v=3): saved straight away, not as drafts; the wording says so.
   C.csv.parse(text) -> rows, C.csv.download(fileName, rows), C.csv.date(value) -> 'YYYY-MM-DD' or ''. */
(function(){
  var RI = window.RI, C = RI.Con, doc = document, esc = RI.esc;
  var I = function(n, c){ return RI.icon(n, c || 'i-sm'); };
  function cell(v){ v = v == null ? '' : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function parse(text){
    var rows = [], row = [], c1 = '', q = false, i, c;
    text = String(text).replace(/^﻿/, '');
    for(i = 0; i < text.length; i++){
      c = text[i];
      if(q){ if(c === '"'){ if(text[i + 1] === '"'){ c1 += '"'; i++; } else q = false; } else c1 += c; }
      else if(c === '"') q = true;
      else if(c === ','){ row.push(c1); c1 = ''; }
      else if(c === '\n' || c === '\r'){ if(c === '\r' && text[i + 1] === '\n') i++; row.push(c1); rows.push(row); row = []; c1 = ''; }
      else c1 += c;
    }
    if(c1 !== '' || row.length){ row.push(c1); rows.push(row); }
    return rows.filter(function(r){ return r.some(function(x){ return String(x).trim() !== ''; }); });
  }
  function download(name, rows){
    var a = doc.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(function(r){ return r.map(cell).join(','); }).join('\r\n')], {type:'text/csv'}));
    a.download = name; doc.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
  }
  function date(v){
    v = String(v || '').trim(); var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v), y, mo, d;
    if(m){ y = +m[1]; mo = +m[2]; d = +m[3]; } else if((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v))){ y = +m[3]; mo = +m[1]; d = +m[2]; } else return '';
    var t = new Date(y, mo - 1, d); if(t.getMonth() !== mo - 1 || t.getDate() !== d) return '';
    return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
  }
  /* A reader for one file: the header row by name (any order, any case), and a getter for each data row */
  function table(text){
    var rows = parse(text), head = (rows[0] || []).map(function(h){ return String(h).trim().toLowerCase(); });
    var col = function(name){ return head.indexOf(String(name).toLowerCase()); };
    return {rows:rows.slice(1), total:Math.max(0, rows.length - 1), has:function(name){ return col(name) > -1; },
      getter:function(r){ return function(name){ var k = col(name); return k < 0 ? '' : String(r[k] == null ? '' : r[k]).trim(); }; }};
  }

  function importDialog(o){
    var res = null, fname = '', tab = '';
    var d = C.dialog(o.title, '<form class="ax-scroll pf pio" id="cio-f" novalidate>' +
      '<section class="pf-sec"><h3 class="pf-h"><span>1</span>Choose a file</h3><p class="pio-help">' + o.help + '</p>' +
        '<label class="pio-drop" id="cio-drop"><input type="file" accept=".csv,text/csv" id="cio-file" class="sr"><span class="pio-ic">' + I('upload') + '</span><span class="pio-dt"><b id="cio-fn">Choose a CSV file</b><small id="cio-fs">or drop it here</small></span></label></section>' +
      '<section class="pf-sec" id="cio-res" hidden aria-live="polite"></section>' +
      '</form><div class="ax-foot pf-foot"><p class="pf-fn">' + I('info') + '<span>' + (o.direct ? 'Saved straight away and written to the audit log.' : 'Saves drafts. Only Sam publishes them.') + '</span></p><div class="ax-btns"><button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button><button type="submit" form="cio-f" class="btn btn-primary" id="cio-go" disabled>' + (o.direct ? 'Save' : 'Save drafts') + '</button></div></div>');
    d.classList.add('dlg-drawer'); RI.fillIcons(d);
    var drop = d.querySelector('#cio-drop'), go = d.querySelector('#cio-go');
    var row = function(n){ return '<span class="pio-row">Row ' + n + '</span>'; };
    var head = function(x){ return '<div class="pio-ch"><span class="pio-nm"><b>' + esc(x.name) + '</b>' + (x.meta ? '<small>' + esc(x.meta) + '</small>' : '') + '</span>' + row(x.n) + '</div>'; };
    var note = function(x){ return (x.warn ? '<p class="pio-pbad">' + I('warn') + '<span>' + esc(x.warn) + '</span></p>' : '') + (x.note ? '<p class="pio-how">' + x.note + '</p>' : ''); };
    var val = function(v){ return v === '' || v == null ? '<i>empty</i>' : esc(v); };
    function panel(t){
      if(t === 'ch') return '<ul class="pio-cards">' + res.changes.map(function(c){ return '<li class="pio-card">' + head(c) +
        '<dl class="pio-diff">' + c.diff.map(function(x){ return '<div><dt>' + esc(x[0]) + '</dt><dd><span class="was">' + val(x[1]) + '</span><span class="arw" aria-label="becomes">→</span><span class="now">' + val(x[2]) + '</span></dd></div>'; }).join('') + '</dl>' + note(c) + '</li>'; }).join('') + '</ul>';
      if(t === 'new') return '<ul class="pio-cards">' + res.added.map(function(a){ return '<li class="pio-card">' + head(a) + '<div class="pio-new"><span class="now">' + esc(a.line || '') + '</span></div>' + note(a) + '</li>'; }).join('') + '</ul>';
      if(t === 'same') return '<ul class="pio-rows">' + res.same.map(function(s){ return '<li><span class="pio-nm"><b>' + esc(s.name) + '</b>' + (s.meta ? '<small>' + esc(s.meta) + '</small>' : '') + '</span>' + row(s.n) + '</li>'; }).join('') + '</ul>';
      return '<ul class="pio-cards bad">' + res.bad.map(function(b){ return '<li class="pio-card"><div class="pio-ch"><span class="pio-nm"><b>' + (b[2] ? esc(b[2]) : 'Row ' + b[0]) + '</b></span>' + row(b[0]) + '</div><p class="pio-why">' + esc(b[1]) + '</p></li>'; }).join('') + '</ul>';
    }
    function show(){
      var el = d.querySelector('#cio-res'), n = o.count ? o.count(res) : res.changes.length + res.added.length;
      var T = [['ch', 'Changes', res.changes.length], ['new', 'New', res.added.length], ['same', 'Unchanged', res.same.length], ['bad', 'Skipped', res.bad.length]];
      if(!tab || !T.filter(function(x){ return x[0] === tab && x[2]; }).length) tab = (T.filter(function(x){ return x[0] !== 'same' && x[2]; })[0] || T.filter(function(x){ return x[2]; })[0] || ['ch'])[0];
      el.hidden = false;
      el.innerHTML = '<h3 class="pf-h"><span>2</span>Check what changes</h3>' +
        (res.total ? '<div class="pio-tabs" role="tablist" aria-label="Rows in the file">' + T.map(function(x){ return '<button type="button" role="tab" id="cio-t-' + x[0] + '" class="pio-tab' + (x[0] === 'bad' ? ' warn' : '') + '" data-tab="' + x[0] + '" aria-selected="' + (tab === x[0]) + '" aria-controls="cio-panel" tabindex="' + (tab === x[0] ? 0 : -1) + '"' + (x[2] ? '' : ' disabled') + '><span>' + x[1] + '</span><b>' + x[2] + '</b></button>'; }).join('') + '</div>' : '') +
        (res.bad.length && tab !== 'bad' ? '<p class="pio-warn">' + I('warn') + '<span><b>' + res.bad.length + (res.bad.length === 1 ? ' row' : ' rows') + '</b> in the file ' + (res.bad.length === 1 ? 'was' : 'were') + ' skipped. Nothing else is changed.</span><button type="button" class="linkbtn" data-tab="bad">See why</button></p>' : '') +
        (res.total ? '<div class="pio-panel" id="cio-panel" role="tabpanel" aria-labelledby="cio-t-' + tab + '">' + panel(tab) + '</div>' : '<p class="pio-help">' + esc((res.bad[0] || [])[1] || 'The file has no rows.') + '</p>') +
        (res.total && !n && !res.bad.length ? '<p class="pio-help">Nothing in this file differs from what is here now.</p>' : '');
      RI.fillIcons(el);
      go.disabled = !n; go.textContent = o.direct ? (n ? 'Save ' + n + ' ' + (o.noun || 'row') + (n === 1 ? '' : 's') : 'Save') : (n ? 'Save ' + n + (n === 1 ? ' draft' : ' drafts') : 'Save drafts');
    }
    function read(file){
      if(!file) return;
      if(!/\.csv$/i.test(file.name)){ d.querySelector('#cio-fn').textContent = 'Choose a .csv file'; d.querySelector('#cio-fs').textContent = file.name + ' is not a CSV file'; drop.classList.add('bad'); return; }
      drop.classList.remove('bad'); fname = file.name; d.querySelector('#cio-fn').textContent = file.name;
      var fr = new FileReader(); fr.onload = function(){ res = o.read(fr.result); tab = ''; d.querySelector('.pio').classList.add('pio-loaded'); d.querySelector('#cio-fs').textContent = res.total + (res.total === 1 ? ' row' : ' rows') + ' · choose another file'; show(); }; fr.readAsText(file);
    }
    d.querySelector('#cio-file').addEventListener('change', function(){ read(this.files && this.files[0]); this.value = ''; });
    ['dragenter', 'dragover'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function(ev){ drop.addEventListener(ev, function(e){ e.preventDefault(); drop.classList.remove('over'); if(ev === 'drop') read(e.dataTransfer.files && e.dataTransfer.files[0]); }); });
    d.addEventListener('click', function(e){
      var ex = e.target.closest('[data-cio-export]'); if(ex && o.exportCsv){ o.exportCsv(); return; }
      var b = e.target.closest('[data-tab]'); if(!b || !res) return; tab = b.getAttribute('data-tab'); show(); var t = d.querySelector('#cio-t-' + tab); if(t) t.focus(); });
    d.addEventListener('keydown', function(e){
      var t = e.target.closest && e.target.closest('.pio-tab'); if(!t || ['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) < 0) return;
      var all = Array.prototype.filter.call(d.querySelectorAll('.pio-tab'), function(b){ return !b.disabled; }), i = all.indexOf(t);
      var j = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length;
      e.preventDefault(); all[j].click();
    });
    d.querySelector('#cio-f').addEventListener('submit', function(e){
      e.preventDefault(); if(!res) return;
      var n = o.save(res, fname); d.close();
      RI.toast(o.direct ? 'Saved ' + n + ' ' + (o.noun || 'row') + (n === 1 ? '' : 's') + '.' : 'Saved ' + n + (n === 1 ? ' draft' : ' drafts') + '. They wait in the publish queue.', 'check');
      if(o.done) o.done();
    });
    return d;
  }
  C.csv = {cell:cell, parse:parse, download:download, date:date, table:table, importDialog:importDialog};
})();
