const puppeteer=require('puppeteer-core');const GAME=process.argv[2],KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
const bad=[],all=[];
p.on('response',r=>{all.push(r.status()+' '+r.url());if(r.status()>=400)bad.push(r.status()+' '+r.url());});
await p.goto(GAME+(GAME.includes('?')?'&':'?')+'k='+KEY+'&qa=1',{waitUntil:'domcontentloaded'});
for(let i=0;i<80;i++){await sleep(400);if(await p.evaluate(()=>!!(window.__ct4&&window.__qa)).catch(()=>0))break;}
await sleep(3000);
const st=await p.evaluate(()=>({build:(window.__ct4||{}).build,env:!!(window.__ct4&&window.__ct4.scene&&window.__ct4.scene.environmentTexture)})).catch(()=>null);
console.log(JSON.stringify({url:GAME,st,bad,envRequests:all.filter(u=>/env|\.dds|specular/i.test(u))},null,1));await b.close();})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
