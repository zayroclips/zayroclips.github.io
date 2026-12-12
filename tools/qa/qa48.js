const puppeteer=require('puppeteer-core');
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const Q=process.argv[2]||'qatest&padtest&steertest';
(async()=>{
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:320,height:240});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERROR '+String(e).slice(0,120)));
const t0=Date.now();
await p.goto('https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/?k=k4dc15ee044f1e43091abf0d9d0102a2e&'+Q,{waitUntil:'domcontentloaded',timeout:60000});
let out=null;
for(let i=0;i<42;i++){
  await sleep(2000);
  out=await p.evaluate(()=>window.__qa||null).catch(()=>null);
  if(out){console.log('ظهر بعد',((Date.now()-t0)/1000).toFixed(0),'ث');break;}
}
console.log(out?JSON.stringify(out,null,1).slice(0,3000):'لسه مفيش __qa بعد '+((Date.now()-t0)/1000).toFixed(0)+' ث');
console.log('build',await p.evaluate(()=>window.__ct4?window.__ct4.build:null).catch(()=>null),'errors',errs.slice(0,3));
await b.close();
})().catch(e=>{console.error('ERR',e);process.exit(1)});
