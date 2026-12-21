/* __zoCommentsCounters — عدّادات التعليقات وطلبات الحذف من API الموقع (zayroclips.pages.dev). */
(function(){
  var API='https://zayroclips.pages.dev/api?stats=1';
  function paint(){
    var c=document.getElementById('zoCommentsValue'), r=document.getElementById('zoRequestsValue');
    if(!c || !r) return;
    fetch(API,{cache:'no-store'}).then(function(x){ return x.json(); }).then(function(d){
      c.textContent = (d && typeof d.pending==='number') ? String(d.pending) : '—';
      r.textContent = (d && typeof d.requests==='number') ? String(d.requests) : '—';
    }).catch(function(){ c.textContent='—'; r.textContent='—'; });
  }
  var tries = 0;
  (function wait(){
    if (document.getElementById('zoCommentsValue')) { paint(); }
    else if (tries++ < 40) { setTimeout(wait, 2000); }
  })();
  setInterval(paint, 120000);
})();
