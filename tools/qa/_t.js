const puppeteer=require('puppeteer-core');const fs=require('fs');const path=require('path');const http=require('http');
const dir='/tmp/ct4/cairo-taxi-4';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.wasm':'application/wasm','.env':'application/octet-stream','.woff2':'font/woff2','.json':'application/json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';fs.readFile(path.join(dir,p),(e,b)=>{if(e){r.writeHead(404);return r.end('x')}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)})});
srv.listen(0,'127.0.0.1',async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const p=await b.newPage();
  await p.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await p.goto('http://127.0.0.1:'+srv.address().port+'/bench.html?v=401&t=5',{waitUntil:'domcontentloaded'});
  await new Promise(r=>setTimeout(r,30000));
  const out=await p.evaluate(()=>({fps:document.getElementById('fpsNum').textContent,sub:document.getElementById('fpsSub').textContent,detail:document.getElementById('detail').textContent,boot:document.getElementById('boot').style.display,err:document.getElementById('err').style.display}));
  console.log(JSON.stringify(out,null,1));
  await p.screenshot({path:'/downloads/qa4-bench-phone.png'});
  await b.close(); srv.close();
});
