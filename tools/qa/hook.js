const {bundleName,readBuild,normalizeBuild,localIndex}=require('./build-source');
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),https=require('https');
const puppeteer=require('puppeteer-core');
const get=(u)=>new Promise((res,rej)=>https.get(u,(r)=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c).toString()))}).on('error',rej));
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const [EXPECT,...FNS]=process.argv.slice(2);
(async()=>{
  const html=await get(GAME+'?k='+KEY+'&v=ct&qa=1');
  const bn=bundleName(html,true);
  const js=await get(GAME+bn);
  const build=readBuild(js);
  const md5=require('crypto').createHash('md5').update(js).digest('hex');
  if(EXPECT&&build!==EXPECT){console.log(JSON.stringify({fail:'tag',build,md5}));process.exit(1);}
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ct4hk-'));
  fs.writeFileSync(path.join(dir,'bundle.js'),js);
  fs.writeFileSync(path.join(dir,'index.html'),localIndex(html,'bundle.js'));
  const srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,bb)=>{if(e){res.writeHead(404);return res.end('x')}res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bb)})});s.listen(0,'127.0.0.1',()=>r(s))});
  const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const page=await browser.newPage();
  await page.setViewport({width:480,height:320});
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,150)));
  await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html?k='+KEY+(process.env.QS||'&v=ct&padtest&qa'),{waitUntil:'domcontentloaded'});
  let ok=false;for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,500));ok=await page.evaluate(()=>!!(window.__qa&&window.__ct4)).catch(()=>false);if(ok)break;}
  const out={build,md5,calls:{},errs};
  for(const fn of FNS){
    try{
      out.calls[fn]=await page.evaluate((name)=>new Promise((res)=>{
        const t=setTimeout(()=>res({timeout:true}),25000);
        try{const r=window.__qa[name]();Promise.resolve(r).then(v=>{clearTimeout(t);res(v)}).catch(e=>{clearTimeout(t);res({err:String(e)})});}
        catch(e){clearTimeout(t);res({err:String(e)})}
      }),fn);
    }catch(e){out.calls[fn]={err:String(e)};}
  }
  console.log(JSON.stringify(out));
  await browser.close();srv.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
