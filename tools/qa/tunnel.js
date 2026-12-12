// tunnel.js — هل العربية بتعدّي جوه الحاجز على الفريمات البطيئة (tunnelling)؟
// بيحط العربية على 100 كم/س على مسافة من الهدف وبيقدّم المحاكاة بخطوة dt محددة،
// وبيقول: عدّى الهدف ولا الحاجز وقفها، والسرعة عند العبور.
// الاستخدام: node qa4/tunnel.js <tag> <wall|curb> <dtMs> [speedKmh]
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const [EXPECT,MODE,DTMS,KMH]=process.argv.slice(2);
const dt=Number(DTMS||250), kmh=Number(KMH||100);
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
  if(!inp){console.log(JSON.stringify({fail:'no input object'}));process.exit(1);}
  const out=js.replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+'",__in:(o)=>{'+inp+'.keys=Object.assign(Object.create(null),o||{});return true},__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4tun-'));
  fs.writeFileSync(path.join(dir,'bundle.local.js'),out);
  fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.local.js'));
  const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,bb)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bb)})});s.listen(0,'127.0.0.1',()=>r(s))});
  const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:480,height:320});
  const errs=[]; page.on('pageerror',e=>errs.push(String(e).slice(0,120)));
  await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=ct&padtest',{waitUntil:'domcontentloaded'});
  let ok=false;
  for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,500));ok=await page.evaluate(()=>!!(window.__ct4&&window.__ct4.__tp&&window.__qa&&window.__qa.step)).catch(()=>false);if(ok)break;}
  if(!ok){console.log(JSON.stringify({fail:'no qa'}));await browser.close();srv.close();process.exit(1);}
  await page.evaluate(()=>{window.__ct4.pad(!0);window.__qa.noRender(!0);});
  await new Promise(r=>setTimeout(r,600));
  const res=await page.evaluate((MODE,dt,kmh)=>{
    const sc=window.__ct4.scene;
    const info=(m)=>{const b=m.getBoundingInfo().boundingBox;const c=b.centerWorld,e=b.extendSizeWorld;return{n:m.name,x:+c.x.toFixed(1),y:+c.y.toFixed(2),z:+c.z.toFixed(1),sx:+(e.x*2).toFixed(1),sy:+(e.y*2).toFixed(1),sz:+(e.z*2).toFixed(1),h:+e.y.toFixed(2)}};
    let target=null;
    if(MODE==='curb'){
      const c=sc.meshes.filter(m=>/^island$|^grass$|curb|kerb|sidewalk|swUnit/i.test(m.name)).map(info);
      target=c.find(t=>/^island$/i.test(t.n))||c[0];
    } else {
      const cands=sc.meshes.map(m=>{try{if(!m.isVisible||!m.isEnabled())return null;const t=info(m);if(t.sy<6||t.sy>60)return null;const mn=Math.min(t.sx,t.sz),mx=Math.max(t.sx,t.sz);if(mn<6||mx>70)return null;if(/sky|sun|cloud|ground|nile|water|arch|tower|frieze|sil_/i.test(t.n))return null;return t;}catch(e){return null}}).filter(Boolean);
      cands.sort((a,b)=>Math.hypot(a.x+8,a.z-62)-Math.hypot(b.x+8,b.z-62));
      target=cands[0];
    }
    if(!target) return {err:'no target'};
    // اتجاه الاقتراب: من ناحية الطريق (نستخدم محور x أو z الأطول)
    const half=Math.max(target.sx,target.sz)/2;
    const dirx=(target.sx>=target.sz)?1:0, dirz=1-dirx;
    const yaw=Math.atan2(dirx,dirz);
    let sx=0,sz=0,okStart=false,startY=null;
    for(const extra of [30,40,50,60,70,80]){
      const d=half+extra;
      const cx=target.x-dirx*d, cz=target.z-dirz*d;
      window.__ct4.__tp(cx,cz,yaw,kmh/3.6);
      window.__ct4.__in({});
      window.__qa.step(1,dt);
      const p=window.__ct4.vehicle.pos();
      if(p[1]>0.6&&p[1]<1.6){sx=cx;sz=cz;okStart=true;startY=+p[1].toFixed(2);break;}
    }
    if(!okStart){sx=target.x-dirx*(half+50);sz=target.z-dirz*(half+50);}
    window.__ct4.__tp(sx,sz,yaw,kmh/3.6);
    const frames=[];let crossed=false,crossAt=null;
    for(let i=0;i<30;i++){
      window.__ct4.__in({up:true});
      window.__qa.step(1,dt);
      const p=window.__ct4.vehicle.pos();const v=window.__ct4.vehicle.speed();
      const along=(p[0]-target.x)*dirx+(p[2]-target.z)*dirz; // سالب قبل الهدف، موجب بعده
      frames.push({i,kmh:+v.toFixed(1),x:+p[0].toFixed(2),y:+p[1].toFixed(2),z:+p[2].toFixed(2),along:+along.toFixed(2)});
      const inside=Math.abs(p[0]-target.x)<=target.sx/2&&Math.abs(p[2]-target.z)<=target.sz/2;
      if(!crossed&&inside){crossed=true;crossAt={i,kmh:+v.toFixed(1),y:+p[1].toFixed(2)};}
      if(Math.abs(v)<1&&i>2) break;
    }
    return {target,dt,kmh,start:{x:+sx.toFixed(1),z:+sz.toFixed(1)},okStart,startY,crossed,crossAt,last:frames[frames.length-1],frames};
  },MODE,dt,kmh);
  console.log(JSON.stringify({build,md5,dtCap:cap,mode:MODE,...res,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
