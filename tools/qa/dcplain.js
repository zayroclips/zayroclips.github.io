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
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4dc-'));
  fs.writeFileSync(path.join(dir,'bundle.js'),js);
  fs.writeFileSync(path.join(dir,'index.html'),html.replace(/bundle\.b\d+\.js/,'bundle.js'));
  const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,bb)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bb)})});s.listen(0,'127.0.0.1',()=>r(s))});
  const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:480,height:320});
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
  await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+'&v=ct',{waitUntil:'domcontentloaded'});
  let ok=false;for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,500));ok=await page.evaluate(()=>!!(window.__ct4)).catch(()=>false);if(ok)break;}
  const read=()=>page.evaluate(()=>{
    const els=[...document.querySelectorAll('div,span')].filter(e=>e.children.length===0&&/dc \(max/.test(e.textContent||''));
    if(!els.length)return null;
    const m=els[0].textContent.match(/([\d.]+)\s*FPS\s+(\d+)\s*dc\s*\(max\s*(\d+)\)\s*(\d+)\s*mesh/);
    return m?{fps:+m[1],dc:+m[2],max:+m[3],mesh:+m[4]}:{raw:els[0].textContent.slice(0,80)};
  }).catch(()=>null);
  const series=[];
  for(let i=0;i<6;i++){series.push({t:i*250,...(await read()||{})});await new Promise(r=>setTimeout(r,250));}
  await page.keyboard.down('KeyW');
  const moving=[];
  for(let i=0;i<14;i++){moving.push({t:i*250,...(await read()||{})});await new Promise(r=>setTimeout(r,250));}
  await page.keyboard.up('KeyW');
  const stopped=[];
  for(let i=0;i<16;i++){stopped.push({t:i*250,...(await read()||{})});await new Promise(r=>setTimeout(r,250));}
  const sample=await page.evaluate(()=>document.body.innerText.split('\n').filter(l=>/dc/.test(l)).join(' | ')).catch(()=>'');
  console.log(JSON.stringify({build,md5,series,moving,stopped,errs}));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
