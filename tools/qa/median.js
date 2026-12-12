const {bundleName,readBuild,normalizeBuild,localIndex,physicsAnchors}=require('./build-source');
// median.js — اختبار الجزيرة الوسطى (رصيف 30 سم) عند 100 و50 كم/س على dt=250 و50
// الطريقة: تسريع بالبنزين لحد السرعة المستهدفة (مش تليبورت بسرعة)، بعدها نقيس هل العربية
// دخلت مساحة الجزيرة ولا اتوقفت على حرفها.
// node qa4/median.js <tag>
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT=process.argv[2]||null;
const ISL={x:90,z:90,hx:23,hz:14};
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct&qa=1');
  const bn=bundleName(html,true);
  const js=await get(GAME+bn);
  const build=readBuild(js);
  const md5=require('crypto').createHash('md5').update(js).digest('hex');
  if(EXPECT&&build!==EXPECT){console.log(JSON.stringify({fail:'tag',build,md5}));process.exit(1);}
  const cap=(js.match(/Math\.min\(([0-9.]+),[\w$]+\.getDeltaTime\(\)\/1e3\)/)||[])[1];
  const taxi = physicsAnchors(js).taxi;
  const inp=(js.match(/([\w$]+)=\{throttle:0,brake:0,steer:0/)||[])[1];
  const out=normalizeBuild(js).replace('__ct4={build:"'+build+'"','__ct4={build:"'+build+
    '",__in:(o)=>{'+inp+'.keys=Object.assign(Object.create(null),o||{});return true}'+
    ',__tp:(x,z,yaw,v)=>{try{'+taxi+'.body.setTranslation({x:x,y:1.2,z:z},true);'+taxi+'.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);'+taxi+'.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);'+taxi+'.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4md-'));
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
  const runs=await page.evaluate((ISL,combos)=>{
    const res=[];
    for(const [kmh,dt] of combos){
      const st=window.__qa.state();
      const before={dmg:st.dmg,viols:st.viols,money:st.money};
      const sx=ISL.x-ISL.hx-360, sz=ISL.z;
      window.__ct4.__tp(sx,sz,Math.PI/2,0);
      window.__ct4.__in({up:true});
      let steps=0,atSpeed=null;
      const frames=[];let crossed=false,crossAt=null,stoppedAt=null,reached=null;
      for(let i=0;i<4000;i++){
        window.__qa.step(1,dt);
        steps++;
        const p=window.__ct4.vehicle.pos();const sp=window.__ct4.vehicle.speed();
        if(reached===null&&sp>=kmh){reached={i,steps,x:+p[0].toFixed(1)};atSpeed=+sp.toFixed(1);}
        const inside=Math.abs(p[0]-ISL.x)<=ISL.hx&&Math.abs(p[2]-ISL.z)<=ISL.hz;
        if(i%2===0||inside)frames.push({i,kmh:+sp.toFixed(1),x:+p[0].toFixed(1),y:+p[1].toFixed(2)});
        if(inside&&!crossed){crossed=true;crossAt={i,kmh:+sp.toFixed(1),y:+p[1].toFixed(2),afterReached:reached!==null};}
        if(reached&&!crossed&&Math.abs(sp)<1&&!stoppedAt){stoppedAt={i,x:+p[0].toFixed(1),y:+p[1].toFixed(2)};break;}
        if(p[0]>ISL.x+ISL.hx+15)break;
      }
      const after=window.__qa.state();
      window.__ct4.__in({});
      res.push({frames,kmh,dt,atSpeed,steps,reached,crossed,crossAt,stoppedAt,maxY:Math.max(...frames.map(f=>f.y)),endX:frames[frames.length-1].x,dmgBefore:before.dmg,dmgAfter:after.dmg,violsBefore:before.viols,violsAfter:after.viols});
    }
    return res;
  },ISL,[[100,250],[100,50],[50,250],[50,50]]);
  console.log(JSON.stringify({build,md5,dtCap:cap,runs,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
