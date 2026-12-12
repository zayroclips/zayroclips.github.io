const puppeteer=require('puppeteer-core');const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/',KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const FNS=process.argv.slice(2);
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
await p.goto(GAME+'?k='+KEY+'&qa=1',{waitUntil:'domcontentloaded'});
for(let i=0;i<120;i++){await sleep(500);if(await p.evaluate(()=>!!(window.__ct4&&window.__qa)).catch(()=>0))break;}
await sleep(2500);
const o=await p.evaluate((fns)=>fns.map(f=>({f,src:(typeof window.__qa[f]==='function'?window.__qa[f].toString():'MISSING')})),FNS).catch(e=>[{err:String(e)}]);
console.log(JSON.stringify(o));await b.close();})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
