// brakehold.js — هل العربية بتزحف للخلف لو سبت الفرامل بعد ما تقف؟
const puppeteer=require('puppeteer-core');
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const https=require('https'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const get=(u)=>new Promise((res,rej)=>https.get(u,r=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/',KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT=process.argv[2]||null;
(async()=>{
const html=await get(GAME+'?k='+KEY+'&v=bh');
const bn=(html.match(/bundle\.b\d+\.js/)||[])[0];
const js=await get(GAME+bn);
const mb=js.match(/__ct4=\{build:"(b\d+)"/);const build=mb[1];
if(EXPECT&&build!==EXPECT){console.log('FAIL tag',build,'≠',EXPECT);process.exit(1)}
const e=js.match(/Math\.min\(\.05,([\w$]+)\.getDeltaTime\(\)\/1e3\)/);const engine=e[1];
const w=js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/);const taxi=w[1],world=w[4];
let out=js.replace(new RegExp('Math\\.min\\(\\.05,'+engine+'\\.getDeltaTime\\(\\)/1e3\\)'),'Math.min(.5,'+engine+'.getDeltaTime()/1e3)');
out=out.replace(/for\(;([\w$]+)>=([\w$]+)&&([\w$]+)<4;\)/,'for(;$1>=$2&&$3<40;)');
out=out.replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+'",__world:'+world+
 ',__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4bh-'));
fs.writeFileSync(path.join(dir,'bundle.local.js'),out);
fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.local.js'));
const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,b)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(b)})});s.listen(0,'127.0.0.1',()=>r(s))});
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:320,height:240});
p.on('pageerror',e=>console.log('PAGEERROR',String(e).slice(0,150)));
await p.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=bh',{waitUntil:'domcontentloaded'});
for(let i=0;i<90;i++){await sleep(500);if(await p.evaluate(()=>!!(window.__ct4&&window.__ct4.__tp)).catch(()=>false))break;}
console.log('build',build);
await p.evaluate(()=>{try{window.__ct4.pad&&window.__ct4.pad(!0)}catch(e){}});await sleep(1200);
const sp=()=>p.evaluate(()=>+window.__ct4.vehicle.speed().toFixed(2));
await p.evaluate(()=>window.__ct4.__tp(500,-60,0,60/3.6));await sleep(400);
console.log('سرعة البداية',await sp());
await p.keyboard.down('KeyS');
const t0=Date.now();let tStop=null,vStop=null;
const holdLog=[];
while(Date.now()-t0<15000){
  const v=await sp();
  if(tStop===null&&v<=2.5){tStop=((Date.now()-t0)/1000).toFixed(2);vStop=v;}
  if(tStop!==null) holdLog.push({t:((Date.now()-t0)/1000).toFixed(2),v});
  if(tStop!==null&&(Date.now()-t0)>tStop*1000+2500) break;
  await sleep(120);
}
console.log('وقفت عند',tStop,'ث · السرعة لحظة العتبة',vStop);
console.log('ماسك الفرامل بعد الوقوف (أول 3 وآخر 3):',JSON.stringify(holdLog.slice(0,3)),JSON.stringify(holdLog.slice(-3)));
await p.keyboard.up('KeyS');
const relLog=[];
for(let i=0;i<10;i++){await sleep(300);relLog.push({t:((Date.now()-t0)/1000).toFixed(1),v:await sp()});}
console.log('بعد ما سبت الفرامل:',JSON.stringify(relLog));
await b.close();srv.close();
})().catch(e=>{console.error('ERR',e);process.exit(1)});
