const {bundleName,readBuild,normalizeBuild,localIndex,withToastTrace,ecoRef,physicsAnchors}=require('./build-source');
// tow2.js — توست الونش لما المحفظة أقل من الغرامة (الحالة اللي كانت بتفشل)
// node qa4/tow2.js <tag> <money>
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT=process.argv[2]||null;
const MONEY=Number(process.argv[3]||0);
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct&qa=1');
  const bn=bundleName(html,true);
  const js=await get(GAME+bn);
  const build=readBuild(js);
  const md5=require('crypto').createHash('md5').update(js).digest('hex');
  if(EXPECT&&build!==EXPECT){console.log(JSON.stringify({fail:'tag',build,md5}));process.exit(1);}
  const inp=(js.match(/([\w$]+)=\{throttle:0,brake:0,steer:0/)||[])[1];
  let out=normalizeBuild(js).replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+
    '",__in:(o)=>{'+inp+'.keys=Object.assign(Object.create(null),o||{});return true}'+
    ',__ecoSet:(o)=>{try{'+ecoRef(js)+'.qaSet(o);return '+ecoRef(js)+'.state()}catch(e){return String(e)}}');
  out=withToastTrace(out);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4tw-'));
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
  const res=await page.evaluate((MONEY)=>{
    window.__ct4.__in({});
    const before=window.__qa.state();
    window.__ct4.__ecoSet({money:MONEY,fuel:0.06});
    const t0=(window.__toasts||[]).length;
    let towed=null;
    for(let i=0;i<400;i++){
      window.__qa.step(1,50);
      const to=(window.__toasts||[]).slice(t0);
      if(to.some(x=>/ونش/.test(x.t))){towed={i,toasts:to.map(x=>x.t)};break;}
    }
    const after=window.__qa.state();
    const el=document.getElementById('ct4toast');
    return {moneyBefore:before.money,moneySet:MONEY,moneyAfter:after.money,fuelBefore:before.fuel,fuelAfter:after.fuel,towed,
      allToasts:(window.__toasts||[]).slice(t0).map(x=>x.t),toastDom:el?el.textContent:null};
  },MONEY);
  let shot=null;
  if(res.towed){
    await page.evaluate(()=>{window.__qa.noRender(false);});
    await new Promise(r=>setTimeout(r,500));
    shot='/downloads/'+build+'-tow-toast-m'+MONEY+'.png';
    await page.screenshot({path:shot});
  }
  console.log(JSON.stringify({build,md5,...res,shot,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
