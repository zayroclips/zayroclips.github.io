const https=require('https'),puppeteer=require('puppeteer-core');
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/', KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,160)));
let block=true;
await p.setRequestInterception(true);
p.on('request',(r)=>{ if(block&&/bundle\.b\d+.*\.js/.test(r.url())) r.abort(); else r.continue(); });
const t0=Date.now();
await p.goto(GAME+'?k='+KEY+'&qa=1',{waitUntil:'domcontentloaded'}).catch(()=>{});
let btn=null, btnAt=null;
for(let i=0;i<40;i++){ await sleep(500);
  btn=await p.evaluate(()=>{const b=document.querySelector('#boot button, #err button, [data-retry]');if(!b)return null;const r=b.getBoundingClientRect();return {t:(b.textContent||'').trim(),x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),vis:r.width>0};});
  if(btn&&btn.vis){ btnAt=Date.now()-t0; break; }
}
const out={build_before:await p.evaluate(()=>window.__ct4&&window.__ct4.build).catch(()=>null), retryBtn:btn, retryAfterMs:btnAt};
block=false; // اسمح بالباندل دلوقتي
if(btn&&btn.vis){ await p.mouse.click(btn.x,btn.y); }
let ready=null;
for(let i=0;i<60;i++){ await sleep(500);
  const ok=await p.evaluate(()=>!!(window.__ct4&&window.__ct4.engine&&window.__ct4.scene)).catch(()=>false);
  if(ok){ ready=Date.now()-t0; break; }
}
out.recovered=!!ready; out.recoveredAfterMs=ready; out.build_after=await p.evaluate(()=>window.__ct4&&window.__ct4.build).catch(()=>null);
out.errs=errs;
console.log(JSON.stringify(out));
await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
