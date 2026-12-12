// dump colliders inside the square + along streets, from the live (patched) build
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const get=(u)=>new Promise((res,rej)=>https.get(u,r=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
(async()=>{
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/',KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const html=await get(GAME+'?k='+KEY+'&v=col');
const bn=(html.match(/bundle\.b\d+\.js/)||[])[0];
const js=await get(GAME+bn);
const m=js.match(/__ct4=\{build:"(b\d+)",engine:([\w$]+),scene:([\w$]+),vehicle:\{pos:\(\)=>\{let \w+=([\w$]+)\.body\.translation\(\)/);
const w=js.match(new RegExp(m[4]+'\\.update\\(([\\w$]+),([\\w$]+)\\),([\\w$]+)\\.step\\(\\)'));
let out=js.replace('__ct4={build:"'+m[1]+'"','__ct4={build:"'+m[1]+'",__world:'+w[3]);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4col-'));
fs.writeFileSync(path.join(dir,'bundle.local.js'),out);
fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.local.js'));
const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,b)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(b)})});s.listen(0,'127.0.0.1',()=>r(s))});
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();
await p.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=col',{waitUntil:'domcontentloaded'});
for(let i=0;i<90;i++){await sleep(500);if(await p.evaluate(()=>!!(window.__ct4&&window.__ct4.__world)).catch(()=>false))break;}
const cols=await p.evaluate(()=>{
  const W=window.__ct4.__world, out=[];
  const it = W.colliders && (W.colliders instanceof Map ? W.colliders.values() : Object.values(W.colliders));
  for(const c of (it||[])){
    try{
      const t=c.translation();
      const sh=c.shape;
      const hs=sh&&sh.halfExtents?[sh.halfExtents.x,sh.halfExtents.y,sh.halfExtents.z]:(sh&&sh.radius?[sh.radius,sh.radius,sh.radius]:null);
      out.push({x:+t.x.toFixed(1),y:+t.y.toFixed(1),z:+t.z.toFixed(1),hs:hs&&hs.map(v=>+v.toFixed(1)),type:sh&&sh.type, sensor:!!c.isSensor()});
    }catch(e){}
  }
  return out;
});
console.log('colliders',cols.length);
const sq=cols.filter(c=>c.x>-140&&c.x<-8&&c.z>-56&&c.z<56);
console.log('in square region',sq.length);
sq.slice(0,60).forEach(c=>console.log(JSON.stringify(c)));
const big=sq.filter(c=>!c.hs||c.hs[0]>2||c.hs[2]>2);
console.log('big ones',big.length);
big.slice(0,30).forEach(c=>console.log('BIG',JSON.stringify(c)));
await b.close();srv.close();
})().catch(e=>{console.error('ERR',e);process.exit(1)});
