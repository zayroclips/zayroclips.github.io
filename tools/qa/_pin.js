const puppeteer=require('puppeteer-core');
const GAME='https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/', KEY='k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 const p=await b.newPage(); await p.setViewport({width:1280,height:800});
 const seen=[], cerr=[], perr=[];
 p.on('console',m=>{ if(m.type()==='error') cerr.push(m.text().slice(0,150)); });
 p.on('pageerror',e=>perr.push(String(e).slice(0,150)));
 await p.setRequestInterception(true);
 p.on('request',r=>{ const u=r.url(); if(/bundle\.[^/]+\.js/.test(u)) seen.push(u.split('/').pop()); if(/bundle\.[^/]+\.qa\.js(\?.*)?$/.test(u)) return r.continue({url:u.replace(/bundle\.[^/]+\.qa\.js/,'bundle.b131.qa.js')}).catch(()=>{}); r.continue().catch(()=>{}); });
 await p.goto(GAME+'?k='+KEY+'&qa=1',{waitUntil:'domcontentloaded'});
 for(let i=0;i<60;i++){ await sleep(500); if(await p.evaluate(()=>!!window.__ct4).catch(()=>0)) break; }
 await sleep(4000);
 const sample=()=>p.evaluate(()=>{const perf=window.__ct4.perf(),s=window.__ct4.scene,e=window.__ct4.engine;let stats=null;try{stats=window.__ct4.stats?window.__ct4.stats():null}catch(x){}let bytes=0,n=0;const cache=e.getLoadedTexturesCache?e.getLoadedTexturesCache():[];for(const it of cache){let w=null,h=null;try{if(it&&it.getSize){const z=it.getSize();if(z&&z.width){w=z.width;h=z.height}}}catch(x){}if(w==null&&it&&it.width&&it.height){w=it.width;h=it.height}if(w&&h){bytes+=w*h*4*1.34*(it.isCube?6:1);n++}}return{dc:perf.dc,dcMax:perf.max,tri:perf.triangles,meshes:s.meshes.length,texMB:Math.round(bytes/1048576*10)/10,cars:stats?stats.cars:null,peds:stats?stats.peds:null,phys:stats?stats.phys_bodies:null,quality:window.__ct4.quality&&window.__ct4.quality()}}).catch(e=>({err:String(e).slice(0,80)}));
 const btn=await p.evaluate(()=>{const el=document.querySelector('#lobby [data-mode="play"]');if(!el)return null;const r=el.getBoundingClientRect();return{x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),open:!!(window.__ct4.lobby&&window.__ct4.lobby().open)}}).catch(()=>null);
 const idle=[];for(let i=0;i<5;i++){await sleep(600);idle.push(await sample());}
 if(btn&&btn.open){await p.mouse.click(btn.x,btn.y);await sleep(1200);}
 await p.keyboard.down('KeyW'); await sleep(1500);
 const drive=[];for(let i=0;i<5;i++){await sleep(600);drive.push(await sample());}
 await p.keyboard.up('KeyW');
 const st={btn,idle,drive,build:await p.evaluate(()=>window.__ct4.build).catch(()=>null),errs:perr.slice(0,3),cerrs:cerr.slice(0,3)};
 console.log(JSON.stringify({seen,st}));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
