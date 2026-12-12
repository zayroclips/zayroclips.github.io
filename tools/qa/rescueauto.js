// rescueauto.js — هل الـrescue التلقائي بيشتغل فعلاً؟ (حالات: مقلوبة · برّه الطريق · زنقة ببنزين)
const puppeteer=require('puppeteer-core');
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const https=require('https'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const get=(u)=>new Promise((res,rej)=>https.get(u,r=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/',KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
(async()=>{
const html=await get(GAME+'?k='+KEY+'&v=ra');
const bn=(html.match(/bundle\.b\d+\.js/)||[])[0];
const js=await get(GAME+bn);
const mb=js.match(/__ct4=\{build:"(b\d+)"/);const build=mb[1];
const wt=js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/);
const taxi=wt[1], world=wt[4];
let out=js.replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+'",__world:'+world+
 ',__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:0,y:0,z:0},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}'+
 ',__flip:()=>{try{'+taxi+'.body.setRotation({x:1,y:0,z:0,w:0},true);'+taxi+'.body.setLinvel({x:0,y:0,z:0},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4ra-'));
fs.writeFileSync(path.join(dir,'bundle.local.js'),out);
fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.local.js'));
const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,b)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(b)})});s.listen(0,'127.0.0.1',()=>r(s))});
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:320,height:240});
p.on('pageerror',e=>console.log('PAGEERROR',String(e).slice(0,150)));
await p.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=ra',{waitUntil:'domcontentloaded'});
for(let i=0;i<90;i++){await sleep(500);if(await p.evaluate(()=>!!(window.__ct4&&window.__ct4.__flip)).catch(()=>false))break;}
const pos=()=>p.evaluate(()=>{const q=window.__ct4.vehicle.pos();return [+q[0].toFixed(1),+q[1].toFixed(2),+q[2].toFixed(1)]});
const info=()=>p.evaluate(()=>window.__ct4.rescueInfo?window.__ct4.rescueInfo():null);
console.log('build',await p.evaluate(()=>window.__ct4.build));

async function watch(label,secs,keys){
  if(keys) for(const k of keys) await p.keyboard.down(k);
  const t0=Date.now();let fired=null;
  for(let i=0;i<secs;i++){
    await sleep(1000);
    const inf=await info();
    if(i%3===0||(inf&&inf.count>0&&!fired)) console.log('  ['+label+'] t+'+(i+1)+'s pos',await pos(),'rescue',JSON.stringify(inf));
    if(inf&&inf.count>0&&!fired){fired=((Date.now()-t0)/1000).toFixed(1);console.log('  ['+label+'] ⏱ اشتغل بعد '+fired+' ث · ',JSON.stringify(inf.last));break;}
  }
  if(keys) for(const k of keys) await p.keyboard.up(k);
  if(!fired) console.log('  ['+label+'] ✗ مفيش rescue تلقائي بعد '+secs+' ث');
  return fired;
}

const tilt=()=>p.evaluate(()=>{const r=window.__ct4.vehicle.body?window.__ct4.vehicle.body.rotation():null;return r?Math.round(Math.abs(Math.acos(Math.max(-1,Math.min(1,1-2*(r.x*r.x+r.z*r.z)))))*180/Math.PI*10)/10:null});
// 1) مقلوبة على الشارع
await p.evaluate(()=>{window.__ct4.__tp(-8,0,0,0);});await sleep(600);
await p.evaluate(()=>window.__ct4.__flip());
await sleep(400);console.log('CASE1 flipped on street, pos',await pos(),'tilt',await tilt());
await watch('مقلوبة بدون بنزين',12);
console.log('  tilt بعد 12 ث:',await tilt());
console.log('CASE1b مقلوبة + بنزين');
await watch('مقلوبة+بنزين',20,['KeyW']);
console.log('  tilt في الآخر:',await tilt());
// 2) برّه الطريق (جوه بلوك)
await p.evaluate(()=>{window.__ct4.__tp(40,40,0,0);});await sleep(600);
console.log('CASE2 off-road pos',await pos());
await watch('برّه الطريق',18);
// 3) زنقة: بنزين مستمر من غير حركة
await p.evaluate(()=>{window.__ct4.__tp(-8,-40,0,0);});await sleep(600);
console.log('CASE3 stuck-with-throttle start pos',await pos());
await watch('زنقة ببنزين',22,['KeyW']);
await b.close();srv.close();
})().catch(e=>{console.error('ERR',e);process.exit(1)});
