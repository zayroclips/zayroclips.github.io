// brakejump.js — هل الفرامل على فريم بطيء (dt كبير) بتقذف العربية؟
// الاستخدام: node qa4/brakejump.js <tag> <dtMs> <fromstop|aftercrash>
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const [EXPECT,DTMS,SCEN]=process.argv.slice(2);
const dt=Number(DTMS||250);
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct');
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
    ',__q:()=>{const r='+taxi+'.body.rotation();return{rx:r.x,ry:r.y,rz:r.z,rw:r.w}}'+
    ',__rc:()=>(window.__ct4&&window.__ct4.rescueInfo?window.__ct4.rescueInfo().count:null)'+
    ',__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4bj-'));
  fs.writeFileSync(path.join(dir,'bundle.local.js'),out);
  fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.local.js'));
  const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,bb)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bb)})});s.listen(0,'127.0.0.1',()=>r(s))});
  const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:480,height:320});
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,120)));
  await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=ct&padtest',{waitUntil:'domcontentloaded'});
  let ok=false;for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,500));ok=await page.evaluate(()=>!!(window.__ct4&&window.__ct4.__in&&window.__qa&&window.__qa.step)).catch(()=>false);if(ok)break;}
  if(!ok){console.log(JSON.stringify({fail:'no qa'}));await browser.close();srv.close();process.exit(1);}
  await page.evaluate(()=>{window.__ct4.pad(!0);window.__qa.noRender(!0);});
  await new Promise(r=>setTimeout(r,600));
  const res=await page.evaluate((dt,SCEN)=>{
    const V=()=>{const p=window.__ct4.vehicle.pos();const q=window.__ct4.__q();
      const pitch=Math.asin(Math.max(-1,Math.min(1,2*(q.ry*q.rz-q.rw*q.rx))))*180/Math.PI;
      const roll=Math.atan2(2*(q.rw*q.rx+q.ry*q.rz),1-2*(q.rx*q.rx+q.ry*q.ry))*180/Math.PI;
      const upy=1-2*(q.rx*q.rx+q.rz*q.rz);
      return{kmh:+window.__ct4.vehicle.speed().toFixed(1),x:+p[0].toFixed(1),y:+p[1].toFixed(2),z:+p[2].toFixed(1),pitch:+pitch.toFixed(1),roll:+roll.toFixed(1),upy:+upy.toFixed(2),resc:window.__ct4.__rc()};};
    const rows=[];
    if(SCEN==='fromstop'){
      window.__ct4.__tp(500,-230,0,0);
      window.__ct4.__in({down:true});
      for(let i=0;i<12;i++){window.__qa.step(1,dt);rows.push({i,...V()});}
    } else if(SCEN==='run4'){
      window.__ct4.__tp(-8,62,Math.PI,0);
      window.__ct4.__in({up:true});
      for(let i=0;i<60;i++){window.__qa.step(1,dt);if(window.__ct4.vehicle.speed()>=55)break;}
      rows.push({i:0,phase:'driveEnd',...V()});
      window.__ct4.__in({up:true,right:true});
      for(let i=0;i<20;i++){window.__qa.step(1,dt);rows.push({i:i+1,phase:'steer',...V()});}
      window.__ct4.__in({down:true});
      for(let i=0;i<10;i++){window.__qa.step(1,dt);rows.push({i:i+21,phase:'brake',...V()});}
    } else {
      // اقترب من رصيف الجزيرة بسرعة 55 وبعدها فرمل
      window.__ct4.__tp(37,90,Math.PI/2,55/3.6);
      window.__ct4.__in({up:true});
      for(let i=0;i<6;i++){window.__qa.step(1,dt);rows.push({i,phase:'drive',...V()});}
      window.__ct4.__in({down:true});
      for(let i=6;i<16;i++){window.__qa.step(1,dt);rows.push({i,phase:'brake',...V()});}
    }
    return rows;
  },dt,SCEN);
  console.log(JSON.stringify({build,md5,dtCap:cap,dt,scen:SCEN,rows:res,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
