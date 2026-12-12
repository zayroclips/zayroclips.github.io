const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT=process.argv[2]||null;
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct');
  const bn=(html.match(/bundle\.b\d+\.js/)||[])[0];
  let js=await get(GAME+bn);
  const build=js.match(/__ct4=\{build:"(b\d+)"/)[1];
  const md5=require('crypto').createHash('md5').update(js).digest('hex');
  if(EXPECT&&build!==EXPECT){console.log(JSON.stringify({fail:'tag',build,md5}));process.exit(1);}
  // تسريع استهلاك البنزين عشان الغرامة تحصل (نفس مسار اللعبة، بس المعدل متعدل)
  let patched=js.replace('fuel:{idle:.03,perSpeed:.12','fuel:{idle:60,perSpeed:.12');
  patched=patched.replace('x=nA=>i&&i.spend?i.spend(nA):!1','x=nA=>!0');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4tow-'));
  fs.writeFileSync(path.join(dir,'bundle.local.js'),patched);
  fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.local.js'));
  const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,bb)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bb)})});s.listen(0,'127.0.0.1',()=>r(s))});
  const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:390,height:844,deviceScaleFactor:2});
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
  await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=ct&padtest&qa',{waitUntil:'domcontentloaded'});
  let ok=false;for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,500));ok=await page.evaluate(()=>!!(window.__ct4)).catch(()=>false);if(ok)break;}
  const snap=()=>page.evaluate(()=>{const e=document.getElementById('ct4toast');return{toast:e?e.textContent:null,toastOpacity:e?getComputedStyle(e).opacity:null,money:(window.__ct4.stats?null:null),fuel:(window.__ct4.hud&&window.__ct4.hud.state)?window.__ct4.hud.state().fuel:null};}).catch(()=>null);
  const series=[];let shot=0;
  for(let i=0;i<40;i++){
    const s=await page.evaluate(()=>{const e=document.getElementById('ct4toast');const st=window.__qa?window.__qa.state():null;return{toast:e?e.textContent:null,op:e?getComputedStyle(e).opacity:null,fuel:st?st.fuel:null,money:st?st.money:null,dmg:st?st.dmg:null,viols:st?st.viols:null};}).catch(()=>null);
    series.push({t:i*250,...(s||{})});
    if(s&&s.toast&&shot===0){await page.screenshot({path:'/downloads/b101-tow-toast.png'});shot=1;}
    await new Promise(r=>setTimeout(r,250));
  }
  console.log(JSON.stringify({build,md5,series:series.filter(x=>x.toast).slice(0,8),last:series[series.length-1],errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
