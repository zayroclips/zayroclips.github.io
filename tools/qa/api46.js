const puppeteer=require('puppeteer-core');
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();
await p.setViewport({width:390,height:844});
p.on('pageerror',e=>console.log('PAGEERROR',String(e).slice(0,150)));
await p.goto('https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/?k=k4dc15ee044f1e43091abf0d9d0102a2e&v=api',{waitUntil:'domcontentloaded',timeout:60000});
let ok=false;
for(let i=0;i<80;i++){await sleep(500);ok=await p.evaluate(()=>!!(window.__ct4&&window.__ct4.vehicle)).catch(()=>false);if(ok)break;}
console.log('ready',ok);
if(ok){console.log('keys',JSON.stringify(await p.evaluate(()=>Object.keys(window.__ct4))));
console.log('build',await p.evaluate(()=>window.__ct4.build));
console.log('state',JSON.stringify(await p.evaluate(()=>window.__ct4.state?window.__ct4.state():null)).slice(0,400));}
await b.close();
})().catch(e=>{console.error('ERR',e);process.exit(1)});
