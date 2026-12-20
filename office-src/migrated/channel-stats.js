/* أرقام القناة على لوحة المكتب — مصدر.
   لازم يتحمّل بعد boot.js/office.js، وبيحقن كروت .zo-stat[data-zo-channel] في لوحة المكتب.
   نفس البلوك موجود في الـ inner المشفّر جوه office/index.html (scripts/office-channel-stats-inline.mjs). */
(function(){
  if (window.__zoChannelStats) return 'already';
  window.__zoChannelStats = 1;
  var FALLBACK = {subscribers:6, views:10642, videos:46, updatedAt:null};
  function readAt(){ if(!data.updatedAt) return ''; try { return ' · قراءة ' + new Date(data.updatedAt).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit',timeZone:'Africa/Cairo'}); } catch(e){ return ''; } }
  var KEY='zayro.channel.stats.v2';
  var data=null; try{data=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
  if(!data) data=FALLBACK;
  function fmt(n){ n=Number(n)||0;
    if(n>=1000000) return (n/1000000).toFixed(1).replace(/\.0$/,'')+'M';
    if(n>=1000) return (n/1000).toFixed(1).replace(/\.0$/,'')+'K';
    return String(n);
  }
  function cards(){ return [
    {a:'#ff4d9d', l:'المشتركون / SUBSCRIBERS', v:fmt(data.subscribers), s:'قناة YouTube' + readAt()},
    {a:'#ffc43c', l:'المشاهدات / VIEWS', v:fmt(data.views), s:'الصفحة العامة للقناة' + readAt()},
    {a:'#68e4ed', l:'الفيديوهات / VIDEOS', v:String(data.videos||0), s:'مرفوعة' + readAt()}
  ];}
  function paint(){
    var host=document.querySelector('main .zo-stats');
    if(!host) return 'no-host';
    var first=host.querySelector('article.zo-stat span');
    if(!first || first.textContent.indexOf('PROJECTS')<0) return 'not-dashboard';
    var ex=host.querySelectorAll('article.zo-stat[data-zo-channel]');
    var cs=cards();
    if(ex.length===3){ cs.forEach(function(c,i){ var el=ex[i]; el.querySelector('strong').textContent=c.v; var sm=el.querySelector('small'); if(sm) sm.textContent=c.s; el.title='channel-stats.json — الصفحة العامة للقناة'; }); return 'updated'; }
    cs.forEach(function(c){
      var el=document.createElement('article');
      el.className='zo-stat'; el.setAttribute('data-zo-channel','1');
      el.style.setProperty('--zo-accent',c.a);
      el.innerHTML='<span></span><strong></strong><small></small>';
      el.title='channel-stats.json';
      el.querySelector('span').textContent=c.l;
      el.querySelector('strong').textContent=c.v;
      el.querySelector('small').textContent=c.s;
      host.appendChild(el);
    });
    return 'injected';
  }
  function load(){
    fetch('channel-stats.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){
      if(!j) return; data={subscribers:j.subscribers,views:j.views,videos:j.videos,updatedAt:j.updatedAt||null};
      try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}
      paint();
    }).catch(function(){});
  }
  var r=paint(); setInterval(paint,2000); load(); setInterval(load,1800000);
  return r;
})();
/* كارت الموافقات: رقم واحد — قرارات مستنية + مهام مستنية المالك (نفس رقم سطر الأنشطة). */
(function(){
  if (window.__zoApprovals) return; window.__zoApprovals = 1;
  var needs = null;
  function bytes(s){ return Uint8Array.from(atob(s), function(c){ return c.charCodeAt(0); }); }
  function decisionsPending(){ try { var st=JSON.parse(localStorage.getItem('zayro.office.v1')||'{}'); return (st.decisions||[]).filter(function(d){return d&&d.status==='pending';}).length; } catch(e){ return 0; } }
  var noFeed = /(?:^|[?&])noFeed=1(?:&|$)/.test(location.search);
  function paint(){
    var v=document.getElementById('zoApprovalsValue'); if(!v) return;
    var n=document.getElementById('zoApprovalsNote');
    if (noFeed) { v.textContent='—'; if(n) n.textContent='وضع اختبار — الفيد متجاهل · الرقم مش متاح'; return; }
    if (needs===null) { v.textContent='—'; if(n) n.textContent='الرقم مش متاح قبل فتح المكتب — بيتحسب من مهام المالك والقرارات'; return; }
    v.textContent=String(decisionsPending()+needs);
    if (n) n.textContent='قرارات ومهام مستنية المالك · منها '+needs+' مهمة في نظام المهام';
  }
  function load(){
    if (noFeed) return;   /* وضع الاختبار: مش بنقرا الفيد خالص */
    var raw=''; try { raw=sessionStorage.getItem('zayro.office.key.v1'); } catch(e){}
    if(!raw){ if((window.__apw=(window.__apw||0)+1) < 120){ setTimeout(load, 500); } return; }
    Promise.all([
      crypto.subtle.importKey('raw',bytes(raw),{name:'AES-GCM'},false,['decrypt']),
      fetch('tasks-live.enc',{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; })
    ]).then(function(p){
      if(!p[1]) return null;
      return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(p[1].iv)},p[0],bytes(p[1].ct));
    }).then(function(b){
      if(!b) return;
      var j=JSON.parse(new TextDecoder().decode(b));
      needs=(j.todos||[]).filter(function(t){return t && t.needsYou;}).length;
      paint();
    }).catch(function(){});
  }
  setInterval(paint,1500); load(); setInterval(load,600000);
})();


