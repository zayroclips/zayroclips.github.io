const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT=process.argv[2]||null;
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct');
  const bn=(html.match(/bundle\.b\d+\.js/)||[])[0];
  const js=await get(GAME+bn);
  const build=js.match(/__ct4=\{build:"(b\d+)"/)[1];
  const md5=require('crypto').createHash('md5').update(js).digest('hex');
  if(EXPECT&&build!==EXPECT){console.log(JSON.stringify({fail:'tag',build,md5}));process.exit(1);}
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4to-'));
  fs.writeFileSync(path.join(dir,'bundle.js'),js);
  fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.js'));
  const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,bb)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bb)})});s.listen(0,'127.0.0.1',()=>r(s))});
  const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:390,height:844,deviceScaleFactor:2});
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
  await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=ct',{waitUntil:'domcontentloaded'});
  let ok=false;for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,500));ok=await page.evaluate(()=>!!(window.__ct4&&window.__ct4.hud)).catch(()=>false);if(ok)break;}
  const keys=await page.evaluate(()=>window.__ct4&&window.__ct4.hud?Object.keys(window.__ct4.hud):null);
  const hasToast=await page.evaluate(()=>!!(window.__ct4&&window.__ct4.hud&&window.__ct4.hud.toast));
  let shown=null;
  if(hasToast){
    await page.evaluate(()=>{window.__ct4.hud.toast('\u063A\u0631\u0627\u0645\u0629 50 \u062C.\u0645 \u00B7 \u0648\u0646\u0634 (\u0627\u0644\u0628\u0646\u0632\u064A\u0646 \u062E\u0644\u0635)',4200,'danger');});
    await new Promise(r=>setTimeout(r,700));
    shown=await page.evaluate(()=>{const e=document.getElementById('ct4toast');if(!e)return null;const cs=getComputedStyle(e);return{text:e.textContent,bg:cs.backgroundColor,color:cs.color,opacity:cs.opacity,bottom:cs.bottom};});
    await page.screenshot({path:'/downloads/b101-toast-fuel.png'});
    await new Promise(r=>setTimeout(r,300));
    await page.evaluate(()=>{window.__ct4.hud.toast('\u063A\u0631\u0627\u0645\u0629 150 \u062C.\u0645 \u00B7 \u0645\u062E\u0627\u0644\u0641\u0629 \u0644\u062C\u0646\u0629',3800,'danger');});
    await new Promise(r=>setTimeout(r,700));
    await page.screenshot({path:'/downloads/b101-toast-viol.png'});
  }
  console.log(JSON.stringify({build,md5,hudKeys:keys,hasToast,shown,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
