const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const [EXPECT,DTMS]=process.argv.slice(2);
const dt=Number(DTMS||250);
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct&qa=1');
  const bn=(html.match(/bundle\.b\d+\.js/)||[])[0];
  const js=await get(GAME+bn);
  const build=js.match(/__ct4=\{build:"(b\d+)"/)[1];
  const md5=require('crypto').createHash('md5').update(js).digest('hex');
  if(EXPECT&&build!==EXPECT){console.log(JSON.stringify({fail:'tag',build,md5}));process.exit(1);}
  const cap=(js.match(/Math\.min\(([0-9.]+),[\w$]+\.getDeltaTime\(\)\/1e3\)/)||[])[1];
  const taxi=js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/)[1];
  const inp=(js.match(/([\w$]+)=\{throttle:0,brake:0,steer:0/)||[])[1];
  const out=js.replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+
    '",__in:(o)=>{'+inp+'.keys=Object.assign(Object.create(null),o||{});return true}'+
    ',__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4p101-'));
  fs.writeFileSync(path.join(dir,'bundle.local.js'),out);
  fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.local.js'));
  const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,bb)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bb)})});s.listen(0,'127.0.0.1',()=>r(s))});
  const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:480,height:320});
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
  await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=ct&padtest&qa',{waitUntil:'domcontentloaded'});
  let ok=false;for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,500));ok=await page.evaluate(()=>!!(window.__qa&&window.__ct4)).catch(()=>false);if(ok)break;}
  if(!ok){console.log(JSON.stringify({fail:'no qa'}));await browser.close();srv.close();process.exit(1);}
  const dc=[];
  for(let i=0;i<14;i++){
    const t=await page.evaluate(()=>{const m=document.body.innerText.match(/(\d+)\s*dc/);return m?Number(m[1]):null;}).catch(()=>null);
    dc.push(t);
    await new Promise(r=>setTimeout(r,250));
  }
  const kerb=await page.evaluate((dt)=>{
    window.__qa.noRender(!0);
    const st=()=>window.__qa.state();
    const before=st();
    window.__ct4.__tp(-468,-404,Math.PI/2,0);
    window.__ct4.__in({up:true});
    let v=0,steps=0;
    for(let i=0;i<600;i++){window.__qa.step(1,dt);steps++;v=window.__ct4.vehicle.speed();if(v>=100)break;}
    const atSpeed={kmh:+v.toFixed(1),steps};
    const rows=[];
    for(let i=0;i<12;i++){window.__qa.step(1,dt);const p=window.__ct4.vehicle.pos();rows.push({i,kmh:+window.__ct4.vehicle.speed().toFixed(1),x:+p[0].toFixed(1),y:+p[1].toFixed(2)});if(Math.abs(window.__ct4.vehicle.speed())<1)break;}
    const after=st();
    window.__ct4.__in({});
    return {before:{dmg:before.dmg,money:before.money,fuel:before.fuel,viols:before.viols},atSpeed,rows,after:{dmg:after.dmg,money:after.money,fuel:after.fuel,viols:after.viols}};
  },dt).catch(e=>({err:String(e)}));
  console.log(JSON.stringify({build,md5,dtCap:cap,dt,dcSeries:dc,kerb,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
