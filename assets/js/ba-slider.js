/* The before and after slider on the room photo in the presentation (user, Dec 2, 2026).
   Left of the handle: the photo the person uploaded. Right of it: the same room after the work, as an illustration.
   Drag the handle (or anywhere on the photo), or use the arrow keys on the handle. One small nudge the first time
   a slider comes into view, so people see it moves. */
(function(){
  var RI = window.RI, doc = document, drag = null, nudged = false;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function set(fig, v, smooth){
    v = Math.max(0, Math.min(100, v));
    fig.classList.toggle('smooth', !!smooth && !reduce);
    fig.style.setProperty('--pos', v + '%');
    fig.classList.toggle('ba-b', v > 75); fig.classList.toggle('ba-a', v < 25);   /* a label fades when its side is almost hidden */
    if(RI.RoomCard) RI.RoomCard.baPos = v;
    var k = fig.querySelector('.cmp-knob');
    if(k){
      k.setAttribute('aria-valuenow', Math.round(v));
      k.setAttribute('aria-valuetext', v > 90 ? 'Your photo' : v < 10 ? 'After the work' : Math.round(100 - v) + ' percent after the work');
    }
  }
  function at(fig, e){ var r = fig.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; }

  doc.addEventListener('pointerdown', function(e){
    var fig = e.target.closest && e.target.closest('.rc-ba .cmp'); if(!fig) return;
    drag = fig; fig.setPointerCapture(e.pointerId); fig.classList.add('drag'); set(fig, at(fig, e), true);
  });
  doc.addEventListener('pointermove', function(e){ if(drag) set(drag, at(drag, e), false); });
  function end(){ if(drag){ drag.classList.remove('drag'); drag = null; } }
  doc.addEventListener('pointerup', end); doc.addEventListener('pointercancel', end);

  doc.addEventListener('keydown', function(e){
    var k = e.target.closest && e.target.closest('.rc-ba .cmp-knob'); if(!k) return;
    var fig = k.closest('.cmp'), v = parseFloat(k.getAttribute('aria-valuenow')), step = e.shiftKey ? 25 : 5;
    if(e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ e.preventDefault(); set(fig, v - step, true); }
    if(e.key === 'ArrowRight' || e.key === 'ArrowUp'){ e.preventDefault(); set(fig, v + step, true); }
    if(e.key === 'Home'){ e.preventDefault(); set(fig, 0, true); }
    if(e.key === 'End'){ e.preventDefault(); set(fig, 100, true); }
  });

  /* The first slider on the page gets one nudge when it comes into view */
  function watch(){
    if(nudged || reduce || !('IntersectionObserver' in window)) return;
    var fig = doc.querySelector('.rc-ba .cmp'); if(!fig) return;
    nudged = true;
    var io = new IntersectionObserver(function(es){
      if(!es[0].isIntersecting) return; io.disconnect();
      setTimeout(function(){ if(!fig.isConnected) return; set(fig, 30, true); setTimeout(function(){ if(fig.isConnected) set(fig, 50, true); }, 750); }, 400);
    }, {rootMargin:'0px 0px -20% 0px'});
    io.observe(fig);
  }
  new MutationObserver(watch).observe(doc.documentElement, {childList:true, subtree:true});
})();
