const puppeteer=require('puppeteer-core');
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const Q=process.argv[2]||'qatest&steertest';
(async()=>{
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();
await p.setViewport({width:320,height:240});
p.on('pageerror',e=>console.log('PAGEERROR',String(e).slice(0,150)));
await p.goto('https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/?k=k4dc15ee044f1e43091abf0d9d0102a2e&v=qa&'+Q,{waitUntil:'domcontentloaded',timeout:60000});
let r=null;
for(let i=0;i<88;i++){await sleep(1000);r=await p.evaluate(()=>window.__qa||null).catch(()=>null);if(r)break;}
console.log(JSON.stringify(r,null,1).slice(0,6000));
await b.close();
})().catch(e=>{console.error('ERR',e);process.exit(1)});
