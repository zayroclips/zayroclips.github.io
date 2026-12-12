const puppeteer=require('puppeteer-core');const GAME='https://zayroclips.github.io/cairo-taxi/';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
const client=await p.target().createCDPSession();
await p.goto(GAME,{waitUntil:'domcontentloaded'});
for(let i=0;i<200;i++){await sleep(300);const ok=await p.evaluate(()=>{const l=document.querySelector('#lobby');return !!(l&&l.getBoundingClientRect().width>0)}).catch(()=>false);if(ok)break;}
await sleep(800);
const tap=async(x,y)=>{const t=[{x,y,radiusX:6,radiusY:6,force:1}];await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:t});await sleep(60);await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:t});await sleep(900);};
const btn=await p.evaluate(()=>{const el=document.querySelector('#lobby [data-mode="play"]');if(!el)return null;const r=el.getBoundingClientRect();return{x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}});
if(btn)await tap(btn.x,btn.y);
await sleep(2500);
const dump=()=>p.evaluate(()=>({ids:[...document.querySelectorAll('[id]')].map(e=>{const r=e.getBoundingClientRect();return{id:e.id,w:Math.round(r.width),h:Math.round(r.height),txt:(e.innerText||'').trim().slice(0,100)}}).filter(x=>x.w>0&&x.h>0),ls:Object.keys(localStorage)})).catch(e=>({err:String(e)}));
const a=await dump();
await sleep(4000);
const c=await dump();
console.log(JSON.stringify({afterPlay:a,after4s:c},null,1));await b.close();})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
