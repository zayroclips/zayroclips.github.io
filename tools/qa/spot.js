// spot.js — يشوف إيه اللي عند نقطة معينة في المشهد: تليبورت + رندر + سكرين شوت + جيران حوالين العربية
// الاستخدام: node qa4/spot.js <tag> <x> <z> <yawDeg> <outName>
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const [EXPECT,X,Z,YAWD,OUT]=process.argv.slice(2);
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct');
  const bn=(html.match(/bundle\.b\d+\.js/)||[])[0];
  const js=await get(GAME+bn);
  const build=js.match(/__ct4=\{build:"(b\d+)"/)[1];
  const md5=require('crypto').createHash('md5').update(js).digest('hex');
  if(EXPECT&&build!==EXPECT){console.log('FAIL tag',build,'!=',EXPECT,'md5',md5);process.exit(1);}
  const taxi=js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/)[1];
  const out=js.replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+'",__tp:(x,z,yaw)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4spot-'));
  fs.writeFileSync(path.join(dir,'bundle.local.js'),out);
  fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.local.js'));
  const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,bb)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bb)})});s.listen(0,'127.0.0.1',()=>r(s))});
  const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:900,height:600});
  page.on('pageerror',e=>console.log('PAGEERROR',String(e).slice(0,140)));
  await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=ct&padtest',{waitUntil:'domcontentloaded'});
  let ok=false;
  for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,500));ok=await page.evaluate(()=>!!(window.__ct4&&window.__ct4.__tp&&window.__qa&&window.__qa.step)).catch(()=>false);if(ok)break;}
  if(!ok){console.log('FAIL · __qa.step مش متاح');await browser.close();srv.close();process.exit(1);}
  await page.evaluate((x,z,yaw)=>{window.__ct4.__tp(x,z,yaw);window.__qa.step(30,16.7);},+X,+Z,(+YAWD||0)*Math.PI/180);
  await new Promise(r=>setTimeout(r,2500));
  // جيران حوالين النقطة
  const near=await page.evaluate((x,z)=>{
    const sc=window.__ct4.scene;const out=[];
    sc.meshes.forEach(m=>{try{if(!m.isEnabled()||!m.isVisible)return;const b=m.getBoundingInfo().boundingBox;const c=b.centerWorld;const d=Math.hypot(c.x-x,c.z-z);if(d>14)return;const s=b.extendSizeWorld;out.push({n:m.name,dx:+(c.x-x).toFixed(1),dz:+(c.z-z).toFixed(1),y:+c.y.toFixed(2),sx:+(s.x*2).toFixed(1),sy:+(s.y*2).toFixed(1),sz:+(s.z*2).toFixed(1),mat:(m.material&&m.material.name)||''});}catch(e){}});
    return out.sort((a,b)=>Math.hypot(a.dx,a.dz)-Math.hypot(b.dx,b.dz)).slice(0,18);
  },+X,+Z).catch(e=>[{err:String(e)}]);
  console.log(JSON.stringify({build,md5,at:[+X,+Z],near}));
  await page.screenshot({path:'/downloads/'+(OUT||'spot')+'.png'});
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
