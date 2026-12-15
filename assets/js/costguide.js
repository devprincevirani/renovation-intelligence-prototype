/* Renovation cost page (Sam, Dec 14: "a quick simple page about renovations cost, maybe some education about the house
   systems", no prices). Two pictures that answer to one control each: a countertop (what one price holds) and a house (its systems). */
(function(){
  var RI = window.RI, doc = document, $ = function(id){ return doc.getElementById(id); }, esc = RI.esc;

  /* ---------- 1. What is inside one price: the picture whole or taken apart (our own 3D model, house3d/surprise.c) ---------- */
  if($('ip')) $('ip-seg').addEventListener('click', function(e){
    var b = e.target.closest('[data-v]'); if(!b) return; var v = +b.getAttribute('data-v');
    [].forEach.call(this.children, function(x, i){ x.setAttribute('aria-pressed', String(i === v)); });
    $('ip').classList.toggle('open', v === 1);
    [].forEach.call($('ip-pic').querySelectorAll('.kt-i'), function(m, i){ m.classList.toggle('on', i === v); m.setAttribute('aria-hidden', String(i !== v)); });
  });

  /* ---------- 2. House systems: name, usual life from and to (years), what to look for (data.js mechanicals) ---------- */
  var SYS = {
    roof:['Roof', 20, 25, 'The roof keeps water out of every room below it. Most are asphalt shingles. Look for curled or missing ones, and for stains on the ceiling below.'],
    heat:['Heating and cooling', 15, 20, 'This warms and cools every room. The ages here are for a gas furnace. Ask for the last service record, and look at the filter and the flue.'],
    water:['Water heater', 8, 12, 'This heats the water for the kitchen, the bath and the laundry. The ages here are for a tank. Read the year on its label, and look for rust at the base and the fittings.'],
    panel:['Electrical panel', 0, 0, 'The panel sends power to every room. Its age says little. Only an electrician can judge its capacity and condition.']
  }, KEYS = ['roof', 'heat', 'water', 'panel'], cur = 'water', MAX = 30;
  /* The house is one rendered picture (mockups/renovation-cost/house3d) and a mask per system: the mask is filled with the
     system's colour and multiplied over the picture, so the light and shadow stay. SPOT = the tap area, in picture pixels */
  var SPOT = {
    roof:'265,470 805,105 1050,145 1560,460 1500,470 1040,165 500,525 440,570',
    heat:'885,820 1375,760 1375,810 1270,840 1270,950 1180,975 1120,945 1120,850 925,860',
    heat2:'190,680 335,680 335,790 240,815 195,785', water:'1005,850 1100,850 1100,1000 1005,1000', panel:'675,825 768,825 768,930 675,930'
  };
  $('cg-draw').innerHTML = '<div class="cg-3d"><img src="' + RI.img('house/house.webp') + '" width="1800" height="1240" alt="A house cut open like a model: roof and attic on top, bathroom, living room and kitchen in the middle, and a basement with the furnace, water heater and electrical panel" loading="lazy">' +
    KEYS.map(function(k){ return '<span class="cg-t" data-k="' + k + '"><i style="-webkit-mask-image:url(' + RI.img('house/house-' + k + '.webp') + ');mask-image:url(' + RI.img('house/house-' + k + '.webp') + ')"></i></span>'; }).join('') +
    '<svg viewBox="0 0 1800 1240" aria-hidden="true"><path class="cg-lead" d="M340 190L520 345M722 905L620 1235M1052 985L1052 1200M1200 930L1390 1150"/>' +
      [[520, 345], [722, 905], [1052, 985], [1200, 930]].map(function(c){ return '<circle class="cg-dot" cx="' + c[0] + '" cy="' + c[1] + '" r="8"/>'; }).join('') + Object.keys(SPOT).map(function(k){ return '<polygon data-k="' + k.replace('2', '') + '" points="' + SPOT[k] + '"/>'; }).join('') + '</svg></div>' +
    KEYS.map(function(k){ return '<button type="button" class="cg-tag t-' + k + '" data-k="' + k + '"><i></i>' + SYS[k][0] + '</button>'; }).join('');
  $('cg-rows').innerHTML = KEYS.map(function(k){ var s = SYS[k];
    return '<li data-row="' + k + '"><button type="button" data-k="' + k + '" aria-controls="cg-t-' + k + '"><span class="cg-rn">' + s[0] + '</span><span class="cg-st"></span>' +
      (s[2] ? '<span class="cg-bar" aria-hidden="true"><span class="cg-life" style="left:' + s[1] / MAX * 100 + '%;width:' + (s[2] - s[1]) / MAX * 100 + '%"></span><span class="cg-now"></span></span><span class="cg-yrs">Usually lasts ' + s[1] + ' to ' + s[2] + ' years</span>' : '<span class="cg-yrs">No usual age</span>') +
      '</button><p id="cg-t-' + k + '">' + s[3] + '</p></li>'; }).join('');
  function sys(){
    var y = +$('cg-yr').value; $('cg-out').textContent = y + (y === 1 ? ' year' : ' years'); $('cg-yr').style.setProperty('--p', y / MAX * 100 + '%');
    KEYS.forEach(function(k){ var s = SYS[k], st = !s[2] ? ['ask', 'Ask an electrician'] : y > s[2] ? ['past', 'Past its usual life'] : y >= s[1] ? ['near', 'Near the end'] : ['ok', 'Within its usual life'];
      var row = doc.querySelector('[data-row="' + k + '"]'), tag = row.querySelector('.cg-st'); tag.textContent = st[1]; tag.className = 'cg-st s-' + st[0];
      var now = row.querySelector('.cg-now'); if(now) now.style.left = y / MAX * 100 + '%';
      row.classList.toggle('on', k === cur); row.querySelector('button').setAttribute('aria-expanded', String(k === cur)); row.querySelector('p').hidden = k !== cur;
      doc.querySelectorAll('#cg-draw [data-k="' + k + '"]').forEach(function(g){ g.setAttribute('data-st', st[0]); g.classList.toggle('on', k === cur); }); });
  }
  $('cg-yr').addEventListener('input', sys);
  $('cg-draw').closest('.cg-sys').addEventListener('click', function(e){ var b = e.target.closest('[data-k]'); if(b){ cur = b.getAttribute('data-k'); sys(); } });
  sys();

  /* ---------- 3. The regions map: open regions from RI.regions() (the console turns them on), the rest still to come ---------- */
  var M = RI.USMAP, regs = RI.regions();
  $('cg-map').innerHTML = '<svg viewBox="0 0 ' + M.w + ' ' + M.h + '" role="img" aria-label="Map of the United States. Open now: ' + esc(regs.filter(function(g){ return g.live; }).map(function(g){ return g.name; }).join(', ')) + '">' +
    regs.map(function(g){ return '<g class="' + (g.live ? 'is-live' : '') + '">' + g.states.filter(function(c){ return M.s[c]; }).map(function(c){ return '<path d="' + M.s[c].d + '"><title>' + esc(RI.STATES[c] + (g.live ? ', open' : ', not open yet')) + '</title></path>' + (g.live && M.s[c].a > 900 ? '<text x="' + M.s[c].c[0] + '" y="' + M.s[c].c[1] + '">' + c + '</text>' : ''); }).join('') + '</g>'; }).join('') +
    '</svg><ul class="cg-key"><li><i class="k-live"></i>Open now</li><li><i></i>Not open yet</li></ul>';
  $('cg-towns').innerHTML = Object.keys(RI.AREAS).map(function(k){ return '<a href="' + RI.areaUrl(k) + '">' + esc(RI.AREAS[k].name) + '</a>'; }).join('');
  RI.fillIcons(doc.getElementById('main')); RI.applyCtas();
})();
