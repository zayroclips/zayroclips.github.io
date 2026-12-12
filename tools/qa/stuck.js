const {bundleName,readBuild,normalizeBuild,localIndex,physicsAnchors}=require('./build-source');
// stuck.js — نقطة (351,330) اللي مينا قال إن العربية اتحشرت فيها والتليبورت بطّل يستجيب
// node qa4/stuck.js <tag> [x] [z]
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT=process.argv[2]||null;
const X=Number(process.argv[3]||351), Z=Number(process.argv[4]||330);
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct&qa=1');
  const bn=bundleName(html,true);
  const js=await get(GAME+bn);
  const build=readBuild(js);
  const md5=require('crypto').createHash('md5').update(js).digest('hex');
  if(EXPECT&&build!==EXPECT){console.log(JSON.stringify({fail:'tag',build,md5}));process.exit(1);}
  const taxi = physicsAnchors(js).taxi;
  const inp=(js.match(/([\w$]+)=\{throttle:0,brake:0,steer:0/)||[])[1];
  const out=normalizeBuild(js).replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+
    '",__in:(o)=>{'+inp+'.keys=Object.assign(Object.create(null),o||{});return true}'+
    ',__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4st-'));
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
  const res=await page.evaluate((X,Z)=>{
    const runs=[];
    const t=(label,x,z,yaw,keys,steps)=>{
      window.__ct4.__in({});
      const r0=window.__ct4.__tp(x,z,yaw,0);
      const p0=window.__ct4.vehicle.pos();
      window.__ct4.__in(keys);
      let maxSp=0;
      for(let i=0;i<steps;i++){window.__qa.step(1,16.7);const s=Math.abs(window.__ct4.vehicle.speed());if(s>maxSp)maxSp=s;}
      const p1=window.__ct4.vehicle.pos();
      window.__ct4.__in({});
      return {label,tp:r0,p0:p0.map(v=>+v.toFixed(1)),p1:p1.map(v=>+v.toFixed(1)),
        moved:+Math.hypot(p1[0]-p0[0],p1[2]-p0[2]).toFixed(2),maxKmh:+maxSp.toFixed(1),
        endKmh:+Math.abs(window.__ct4.vehicle.speed()).toFixed(1)};
    };
    runs.push(t('at_point_throttle',X,Z,0,{up:true},200));
    runs.push(t('at_point_throttle_after',X,Z,Math.PI,{up:true},200));
    runs.push(t('at_point_reverse',X,Z,0,{down:true},200));
    // والتليبورت العادي بتاع اللعبة كمان
    let tpRes=null;try{window.__qa.teleport(X,Z,0,0);tpRes=window.__ct4.vehicle.pos().map(v=>+v.toFixed(1));}catch(e){tpRes=String(e);}
    return {runs,tpRes,onPad:window.__ct4.onPad()};
  },X,Z);
  console.log(JSON.stringify({build,md5,...res,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
