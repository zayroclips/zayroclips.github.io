const {bundleName,readBuild,normalizeBuild,localIndex,withToastTrace,ecoRef,physicsAnchors}=require('./build-source');
// radar.js — اختبار رادار/لجنة: هل الغرامة 150 ج.م والتوست الأحمر بيتفعّلوا؟
// الطريقة: تليبورت للموضع بس (سرعة 0)، بعدها تسريع بالبنزين لحد السرعة المستهدفة،
// والمرور على كشك اللجنة على نفس الطريق. مفيش تليبورت بسرعة ومفيش فرملة/لف في نفس الفريم.
// node qa4/radar.js <tag> [dtMs]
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
  const cap=(js.match(/Math\.min\(([0-9.]+),[\w$]+\.getDeltaTime\(\)\/1e3\)/)||[])[1];
  const taxi = physicsAnchors(js).taxi;
  const inp=(js.match(/([\w$]+)=\{throttle:0,brake:0,steer:0/)||[])[1];
  let out=normalizeBuild(js).replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+
    '",__in:(o)=>{'+inp+'.keys=Object.assign(Object.create(null),o||{});return true}'+
    ',__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}'+
    ',__ecoSet:(o)=>{try{'+ecoRef(js)+'.qaSet(o);return '+ecoRef(js)+'.state()}catch(e){return String(e)}}');
  // الأسماء بتتغير بين البيلدات — دوّر على نمط push الكشك نفسه
  const re=/([\w$]+)\.push\(\{x:([\w$]+)\.x,z:\2\.z,warn:0,cool:0,lamp:([\w$]+)\}\)/;
  const mm=out.match(re);
  if(!mm)throw new Error('radar anchor missing');
  const [_,list,a1]=mm;
  const road=out.slice(Math.max(0,mm.index-1250),mm.index).match(new RegExp(`\\b${a1.replace(/[$]/g,'\\\\$&')}=([\\w$]+)\\.axis===`))?.[1];
  if(!road)throw new Error('radar road anchor missing');
  out=out.replace(re,mm[0]+',(window.__radars=window.__radars||[]).push({r:'+list+'['+list+'.length-1],x:'+a1+'.x,z:'+a1+'.z,ax:'+road+'.axis,c:'+road+'.c,w:'+road+'.w,from:'+road+'.from,to:'+road+'.to})');
  out=withToastTrace(out);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4rd-'));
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
  const radars=await page.evaluate(()=>(window.__radars||[]).map(r=>({x:r.x,z:r.z,ax:r.ax,c:r.c,w:r.w,from:r.from,to:r.to})));
  const st0=await page.evaluate(()=>{const s=window.__qa.state();return {money:s.money,viols:s.viols,dmg:s.dmg}});
  const doPass=(idx,target,dt,money)=>{
    return page.evaluate((idx,target,dt,money)=>{
      const rd=window.__radars[idx];
      if(money!=null)window.__ct4.__ecoSet({money:money});
      rd.r.cool=0;rd.r.warn=0;
      const dirn=Math.sign(rd.to-rd.from)||1;
      let sx,sz,yaw;
      if(rd.ax==='z'){sx=rd.c;sz=rd.z-260*dirn;yaw=dirn>0?0:Math.PI;}
      else{sz=rd.c;sx=rd.x-260*dirn;yaw=dirn>0?Math.PI/2:-Math.PI/2;}
      const before={viols:window.__qa.state().viols,money:window.__qa.state().money,toasts:(window.__toasts||[]).length,dmg:window.__qa.state().dmg};
      try{window.__ct4.hud&&window.__ct4.hud().takeViols&&window.__ct4.hud().takeViols()}catch(e){}
      window.__ct4.__tp(sx,sz,yaw,0);
      window.__ct4.__in({up:true});
      let minD=1e9,minSp=null,steps=0,events=[],coolAtHit=null;
      for(let i=0;i<1600;i++){
        if(target===null)window.__ct4.__in({up:true});
        else{const sp0=window.__ct4.vehicle.speed();window.__ct4.__in(sp0<target?{up:true}:{});}
        const v0=window.__qa.state().viols;
        window.__qa.step(1,dt);steps++;
        const p=window.__ct4.vehicle.pos(),sp=window.__ct4.vehicle.speed();
        const d=Math.hypot(p[0]-rd.x,p[2]-rd.z);
        if(d<minD){minD=d;minSp=+sp.toFixed(1);}
        if(d<13&&coolAtHit===null)coolAtHit=+(rd.r.cool||0).toFixed(1);
        const v1=window.__qa.state().viols;
        if(v1!==v0)events.push({i,kmh:+sp.toFixed(1),x:+p[0].toFixed(1),z:+p[2].toFixed(1),dist:+d.toFixed(1),viols:v1,
          types:(()=>{try{return window.__ct4.hud().peekViols()}catch(e){return null}})(),
          dmg:+window.__qa.state().dmg.toFixed(2)});
        if(d>minD+80&&minD<60)break;
      }
      const after=window.__qa.state();
      // اقف بالفرامل قبل أي تليبورت تاني — عشان كاشف «الخبطة» ميعدّش فرق السرعة من التليبورت
      for(let k=0;k<400&&Math.abs(window.__ct4.vehicle.speed())>2;k++){window.__ct4.__in({brake:true});window.__qa.step(1,dt);}
      window.__ct4.__in({});
      const newT=(window.__toasts||[]).slice(before.toasts).map(x=>({t:x.t,p:x.p,ms:x.ms}));
      let violTypes=null,crashCount=null;
      try{violTypes=window.__ct4.hud().peekViols();crashCount=window.__ct4.hud().bumpCount()}catch(e){}
      const el=document.getElementById('ct4toast');
      return {target,dt,moneySet:money,sx:+sx.toFixed(1),sz:+sz.toFixed(1),steps,minD:+minD.toFixed(1),speedAtMin:minSp,coolAtHit,
        violsBefore:before.viols,violsAfter:after.viols,moneyBefore:before.money,moneyAfter:after.money,dmgBefore:before.dmg,dmgAfter:after.dmg,
        events,toasts:newT,toastDom:el?el.textContent:null,violTypes,crashCount};
    },idx,target,dt,money);
  };
  const MONEYS=(process.argv[4]||'0,100').split(',').map(Number);
  const runs=[];
  let shot=null;
  for(const m of MONEYS){
    const r=await doPass(0,100,DT,m);
    runs.push({label:'m'+m+'_100',...r});
    if(!shot&&r.toasts.some(t=>/غرامة/.test(t.t))){
      await page.evaluate(()=>{window.__qa.noRender(false);});
      await new Promise(r2=>setTimeout(r2,500));
      shot='/downloads/'+build+'-radar-toast-m'+m+'.png';
      await page.screenshot({path:shot});
      await page.evaluate(()=>{window.__qa.noRender(true);});
    }
    await new Promise(r2=>setTimeout(r2,300));
  }
  runs.push({label:'m500_45',...(await doPass(0,45,DT,500))});
  await new Promise(r2=>setTimeout(r2,300));
  runs.push({label:'m500_100_dt250',...(await doPass(0,100,250,500))});
  console.log(JSON.stringify({build,md5,dtCap:cap,radars,st0,runs,shot,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
