/* أرقام القناة على لوحة المكتب — مصدر.
   لازم يتحمّل بعد boot.js/office.js، وبيحقن كروت .zo-stat[data-zo-channel] في لوحة المكتب.
   نفس البلوك موجود في الـ inner المشفّر جوه office/index.html (scripts/office-channel-stats-inline.mjs). */
(function(){
  if (window.__zoChannelStats) return 'already';
  window.__zoChannelStats = 1;
  var FALLBACK = {subscribers:6, views:10642, videos:46};
  var KEY='zayro.channel.stats.v2';
  var data=null; try{data=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
  if(!data) data=FALLBACK;
  function fmt(n){ n=Number(n)||0;
    if(n>=1000000) return (n/1000000).toFixed(1).replace(/\.0$/,'')+'M';
    if(n>=1000) return (n/1000).toFixed(1).replace(/\.0$/,'')+'K';
    return String(n);
  }
  function cards(){ return [
    {a:'#ff4d9d', l:'المشتركون / SUBSCRIBERS', v:fmt(data.subscribers), s:'قناة يوتيوب / YouTube'},
    {a:'#ffc43c', l:'المشاهدات / VIEWS', v:fmt(data.views), s:'إجمالي المشاهدات / total'},
    {a:'#68e4ed', l:'الفيديوهات / VIDEOS', v:String(data.videos||0), s:'مرفوعة / uploaded'}
  ];}
  function paint(){
    var host=document.querySelector('main .zo-stats');
    if(!host) return 'no-host';
    var first=host.querySelector('article.zo-stat span');
    if(!first || first.textContent.indexOf('PROJECTS')<0) return 'not-dashboard';
    var ex=host.querySelectorAll('article.zo-stat[data-zo-channel]');
    var cs=cards();
    if(ex.length===3){ cs.forEach(function(c,i){ ex[i].querySelector('strong').textContent=c.v; }); return 'updated'; }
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
      if(!j) return; data={subscribers:j.subscribers,views:j.views,videos:j.videos};
      try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}
      paint();
    }).catch(function(){});
  }
  var r=paint(); setInterval(paint,2000); load(); setInterval(load,1800000);
  return r;
})();

