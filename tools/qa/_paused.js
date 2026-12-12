const puppeteer=require('puppeteer-core');const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/',KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
const client=await p.target().createCDPSession();
await p.goto(GAME+'?k='+KEY+'&qa=1',{waitUntil:'domcontentloaded'});
for(let i=0;i<160;i++){await sleep(300);if(await p.evaluate(()=>!!(window.__ct4&&window.__qa)).catch(()=>0))break;}
await sleep(1500);
const btn=await p.evaluate(()=>{const el=document.querySelector('#lobby [data-mode="play"]');if(!el)return null;const r=el.getBoundingClientRect();return{x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),open:!!(window.__ct4.lobby&&window.__ct4.lobby().open)}}).catch(()=>null);
if(btn&&btn.open){const tp=[{x:btn.x,y:btn.y,radiusX:6,radiusY:6,force:1}];await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:tp});await sleep(60);await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:tp});await sleep(900);}
const snap=()=>p.evaluate(()=>{const s=window.__qa.state();const m=window.__ct4.map();return{paused:s.paused,speed:s.speed,big:m&&m.big,screen:window.__ct4.screens?window.__ct4.screens():null}}).catch(e=>({err:String(e)}));
const out={closed:await snap()};
await p.evaluate(()=>{try{window.__ct4.toggleMap(true)}catch(e){}}).catch(()=>{});
await sleep(600); out.open=await snap();
await p.keyboard.down('KeyW'); await sleep(1500); await p.keyboard.up('KeyW');
out.openAfterGas=await snap();
await p.evaluate(()=>{try{window.__ct4.toggleMap(false)}catch(e){}}).catch(()=>{});
await sleep(500); out.closedAgain=await snap();
console.log(JSON.stringify(out,null,1));await b.close();})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
