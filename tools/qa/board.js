const {bundleName,readBuild,normalizeBuild,localIndex,withToastTrace,ecoRef,physicsAnchors}=require('./build-source');
// board.js — اختبار الركوب: هل الراكب بيركب فعلاً عند نقطة الـpickup؟
// الطريقة: مهمة جديدة (resetToStart) → قراءة الهدف → تليبورت للموضع بس (السرعة المطلوبة في اللحظة دي
// هي جزء من الاختبار) → خطوات ثابتة ومراقبة تحوّل حالة المهمة pickup → chase/drop.
// node qa4/board.js <tag> [dtMs]
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT=process.argv[2]||null;
const DT=Number(process.argv[3]||50);
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct&qa=1');
  const bn=bundleName(html,true);
  const js=await get(GAME+bn);
  const build=readBuild(js);
  const md5=require('crypto').createHash('md5').update(js).digest('hex');
  if(EXPECT&&build!==EXPECT){console.log(JSON.stringify({fail:'tag',build,md5}));process.exit(1);}
  const taxi = physicsAnchors(js).taxi;
  const inp=(js.match(/([\w$]+)=\{throttle:0,brake:0,steer:0/)||[])[1];
  let out=normalizeBuild(js).replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+
    '",__in:(o)=>{'+inp+'.keys=Object.assign(Object.create(null),o||{});return true}'+
    ',__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  out=withToastTrace(out);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4bd-'));
  fs.writeFileSync(path.join(dir,'bundle.local.js'),out);
  fs.writeFileSync(path.join(dir,'index.html'),localIndex(html,'bundle.local.js'));
  const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,bb)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bb)})});s.listen(0,'127.0.0.1',()=>r(s))});
  const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:480,height:320});
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,140)));
  await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=ct&padtest&qa',{waitUntil:'domcontentloaded'});
  let ok=false;for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,500));ok=await page.evaluate(()=>!!(window.__qa&&window.__ct4)).catch(()=>false);if(ok)break;}
  if(!ok){console.log(JSON.stringify({fail:'no qa'}));await browser.close();srv.close();process.exit(1);}
  await page.evaluate(()=>{window.__ct4.pad(!0);window.__qa.noRender(!0);});
  await new Promise(r=>setTimeout(r,600));
  const res=await page.evaluate((DT)=>{
    const runs=[];
    const test=(v)=>{  // v بالمتر/ث
      window.__ct4.__in({});
      window.__ct4.vehicle.resetToStart();
      window.__qa.step(6,DT);
      const g=window.__qa.goal();
      const st0=window.__qa.state();
      if(!g)return {v,err:'no goal'};
      const t0=(window.__toasts||[]).length;
      window.__ct4.__tp(g.x,g.z+2,Math.PI,v);
      const seq=[];let prev=st0.job;
      for(let i=0;i<200;i++){
        window.__qa.step(1,DT);
        const s=window.__qa.state();
        if(s.job!==prev){seq.push({i,sec:+(i*DT/1000).toFixed(2),from:prev,to:s.job});prev=s.job;}
        if(s.job==='chase'||s.job==='done')break;
      }
      const st=window.__qa.state();
      return {v:+v.toFixed(1),kmh:+(v*3.6).toFixed(0),goalKind:g.kind,jobStart:st0.job,jobEnd:st.job,seq,
        toasts:(window.__toasts||[]).slice(t0).map(x=>x.t),meters:st.meters,trips:st.trips,money:st.money};
    };
    // الأسرع الأول: لو ركب على 40 يبقى الشرط مش بيتحقق
    for(const v of [40/3.6,20/3.6,0])runs.push(test(v));
    // رحلة كاملة: ركوب على 0 وبعدها التوصيل لنقطة النزول
    window.__ct4.__in({});window.__ct4.vehicle.resetToStart();window.__qa.step(6,DT);
    const g0=window.__qa.goal();
    const m0=window.__qa.state().money;
    window.__ct4.__tp(g0.x,g0.z+2,Math.PI,0);
    for(let i=0;i<120;i++){window.__qa.step(1,DT);if(window.__qa.state().job!=='pickup')break;}
    const g1=window.__qa.goal();
    const afterBoard=window.__qa.state().job;
    let dropSeq=[],prev=afterBoard;
    if(g1){window.__ct4.__tp(g1.x,g1.z+2,Math.PI,0);
      for(let i=0;i<300;i++){window.__qa.step(1,DT);const s=window.__qa.state();if(s.job!==prev){dropSeq.push({i,from:prev,to:s.job});prev=s.job;}if(s.job==='done'||s.job==='idle')break;}}
    const st=window.__qa.state();
    const trip={afterBoard,goalKindDrop:g1&&g1.kind,dropSeq,jobEnd:st.job,moneyBefore:m0,moneyAfter:st.money,trips:st.trips,meters:st.meters,fare:st.fare};
    return {runs,trip};
  },DT);
  console.log(JSON.stringify({build,md5,...res,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
