const puppeteer=require('puppeteer-core');const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/',KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
await p.goto(GAME+'?k='+KEY+'&qa=1',{waitUntil:'domcontentloaded'});
for(let i=0;i<120;i++){await sleep(500);if(await p.evaluate(()=>!!(window.__ct4&&window.__qa)).catch(()=>0))break;}
await sleep(3000);
const o=await p.evaluate(()=>{
 const ct4=Object.keys(window.__ct4||{});
 const els=[...document.querySelectorAll('*')].filter(e=>/map/i.test((e.id||'')+' '+(e.className||''))).slice(0,14).map(e=>{const r=e.getBoundingClientRect();return{tag:e.tagName,id:e.id,cls:String(e.className).slice(0,40),w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x),y:Math.round(r.y)}});
 const qa=Object.keys(window.__qa||{}).filter(k=>/map|zoom|pan/i.test(k));
 return {ct4,els,qa,build:(window.__ct4||{}).build};
}).catch(e=>({err:String(e)}));
console.log(JSON.stringify(o,null,1));await b.close();})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
