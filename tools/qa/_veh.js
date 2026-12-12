const puppeteer=require('puppeteer-core');const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/',KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
await p.goto(GAME+'?k='+KEY+'&qa=1',{waitUntil:'domcontentloaded'});
for(let i=0;i<140;i++){await sleep(300);if(await p.evaluate(()=>!!(window.__ct4&&window.__qa)).catch(()=>0))break;}
await sleep(2000);
const o=await p.evaluate(()=>{const v=window.__ct4.vehicle?window.__ct4.vehicle():null;const s=window.__qa.state?window.__qa.state():null;const ctrls=[...document.querySelectorAll('[data-control],[data-touch]')].map(e=>({k:e.getAttribute('data-control')||e.getAttribute('data-touch'),t:(e.textContent||'').trim().slice(0,10)}));return {vehicleKeys:v?Object.keys(v).slice(0,20):null,vehicle:v,stateKeys:s?Object.keys(s).slice(0,20):null,kmh:s?s.kmh:null,ctrls:ctrls.slice(0,12)};}).catch(e=>({err:String(e)}));
console.log(JSON.stringify(o,null,1));await b.close();})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
