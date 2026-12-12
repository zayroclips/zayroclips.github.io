const puppeteer=require('puppeteer-core');
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const https=require('https'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const get=(u)=>new Promise((res,rej)=>https.get(u,r=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/',KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
(async()=>{
const html=await get(GAME+'?k='+KEY+'&v=res');
const bn=(html.match(/bundle\.b\d+\.js/)||[])[0];
const js=await get(GAME+bn);
const m=js.match(/__ct4=\{build:"(b\d+)",engine:([\w$]+),scene:([\w$]+),vehicle:\{pos:\(\)=>\{let \w+=([\w$]+)\.body\.translation\(\)/);
const taxi=m[4];
const w=js.match(new RegExp(taxi+'\\.update\\(([\\w$]+),([\\w$]+)\\),([\\w$]+)\\.step\\(\\)'));
let out=js.replace('__ct4={build:"'+m[1]+'"','__ct4={build:"'+m[1]+'",__world:'+w[3]+
 ',__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:0,y:0,z:0},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4res-'));
fs.writeFileSync(path.join(dir,'bundle.local.js'),out);
fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.local.js'));
const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,b)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(b)})});s.listen(0,'127.0.0.1',()=>r(s))});
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:390,height:844});
p.on('pageerror',e=>console.log('PAGEERROR',String(e).slice(0,150)));
await p.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=res',{waitUntil:'domcontentloaded'});
for(let i=0;i<90;i++){await sleep(500);if(await p.evaluate(()=>!!(window.__ct4&&window.__ct4.__tp)).catch(()=>false))break;}
const pos=()=>p.evaluate(()=>{const q=window.__ct4.vehicle.pos();return [+q[0].toFixed(1),+q[1].toFixed(2),+q[2].toFixed(1)]});
const info=()=>p.evaluate(()=>window.__ct4.rescueInfo?window.__ct4.rescueInfo():null);
console.log('build',await p.evaluate(()=>window.__ct4.build),'has rescue fn',await p.evaluate(()=>typeof window.__ct4.rescue));
// 1) عربية في نص الشارع
await p.evaluate(()=>window.__ct4.__tp(0,0,0,0));await sleep(800);
console.log('A on-street pos',await pos(),'info',JSON.stringify(await info()));
// 2) manual rescue
const r=await p.evaluate(()=>window.__ct4.rescue());
await sleep(1200);
console.log('B after manual rescue ->',JSON.stringify(r),'pos',await pos(),'info',JSON.stringify(await info()));
// 3) عربية مقلوبة برّه الطريق (auto?) — نحركها فوق رصيف بعيد ونستنى
await p.evaluate(()=>window.__ct4.__tp(-75,0,0,0));await sleep(500);
console.log('C square pos',await pos(),'info',JSON.stringify(await info()));
await p.evaluate(()=>{const b=window.__ct4.vehicle;try{b.body.setRotation({x:1,y:0,z:0,w:0},true)}catch(e){}});
await sleep(500);console.log('D flipped pos',await pos(),'info',JSON.stringify(await info()));
for(let i=0;i<10;i++){await sleep(1000);const inf=await info();const ps=await pos();console.log('  t+'+(i+1)+'s pos',ps,'info',JSON.stringify(inf));if(inf&&inf.count>0)break;}
await b.close();srv.close();
})().catch(e=>{console.error('ERR',e);process.exit(1)});
