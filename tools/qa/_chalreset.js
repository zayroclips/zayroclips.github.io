const https=require('https'),puppeteer=require('puppeteer-core');
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/', KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage(); await p.setViewport({width:1280,height:800});
const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await p.goto(GAME+'?k='+KEY+'&v=ct&qa=1',{waitUntil:'domcontentloaded'});
for(let i=0;i<140;i++){await sleep(500);if(await p.evaluate(()=>!!(window.__ct4&&window.__qa&&window.__qa.chalFinish)).catch(()=>0))break;}
await sleep(1500);
const out={build:await p.evaluate(()=>window.__ct4.build)};
const snap=()=>p.evaluate(()=>({money:window.__qa.state().money,wallet:localStorage.getItem('ct4.qa.cairo-taxi4.wallet.v1'),chal:localStorage.getItem('ct4.qa.cairo-taxi4.chal.v1'),real:localStorage.getItem('cairo-taxi4.wallet.v1')}));
const start=async()=>{
  await p.evaluate(()=>{try{window.__ct4.lobbyOpen()}catch(e){}}); await sleep(500);
  const cb=await p.evaluate(()=>{const el=document.querySelector('#lobby [data-mode="chals"]');if(!el)return null;const r=el.getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),vis:r.width>0};});
  if(cb&&cb.vis) await p.mouse.click(cb.x,cb.y); await sleep(900);
  const rr=await p.evaluate(()=>Array.from(document.querySelectorAll('#chals .clist > *')).map(n=>{const r=n.getBoundingClientRect();return {t:(n.textContent||'').replace(/\s+/g,' ').trim().slice(0,30),x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),vis:r.width>0};}));
  const ii=Math.max(0,rr.findIndex(r=>r.t.indexOf('الكورنيش')>=0));
  if(rr[ii]&&rr[ii].vis) await p.mouse.click(rr[ii].x,rr[ii].y);
  for(let i=0;i<30;i++){await sleep(400);const st=await p.evaluate(()=>{try{return window.__qa.chalState()}catch(e){return null}});if(st&&st.active)return st;}
  return null;
};
// 1) إتمام أول
out.started1=await start();
out.finish1=await p.evaluate(()=>window.__qa.chalFinish('trial-corniche',{seconds:55,score:600}));
out.after1=await snap();
// 2) chalReset ثم إتمام تاني
out.reset=await p.evaluate(()=>{try{return window.__qa.chalReset('trial-corniche')}catch(e){return 'ERR '+String(e)}});
out.afterReset=await snap();
out.started2=await start();
out.finish2=await p.evaluate(()=>window.__qa.chalFinish('trial-corniche',{seconds:50,score:700}));
out.after2=await snap();
// 3) إتمام تالت بنتيجة أقوى بدون reset
out.started3=await start();
out.finish3=await p.evaluate(()=>window.__qa.chalFinish('trial-corniche',{seconds:42,score:800}));
out.after3=await snap();
out.errs=errs;
console.log(JSON.stringify(out,null,1).slice(0,2200));
await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
