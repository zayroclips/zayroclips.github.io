const puppeteer=require('puppeteer-core');const GAME=process.argv[2],KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage();await p.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
await p.goto(process.argv[3]==='plain'?GAME:GAME+(GAME.includes('?')?'&':'?')+'k='+KEY+'&qa=1',{waitUntil:'domcontentloaded'});
await sleep(6000);
const o=await p.evaluate(()=>{
  const ids=[...document.querySelectorAll('[id]')].map(e=>{const cs=getComputedStyle(e);const r=e.getBoundingClientRect();return{id:e.id,disp:cs.display,vis:cs.visibility,w:Math.round(r.width),h:Math.round(r.height),z:cs.zIndex,txt:(e.innerText||'').trim().slice(0,90)}}).filter(x=>x.w>0&&x.h>0&&x.disp!=='none');
  const btns=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0}).map(e=>({l:(e.textContent||'').trim().slice(0,22),id:e.id||null}));
  return {build:(window.__ct4||{}).build,ids,btns,ls:Object.keys(localStorage),ss:Object.keys(sessionStorage)};
}).catch(e=>({err:String(e)}));
console.log(JSON.stringify(o,null,1));await b.close();})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
