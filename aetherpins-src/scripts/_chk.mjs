import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'] });
for (const [w,h] of [[900,700],[360,640]]) {
  const p = await b.newPage(); await p.setViewport({width:w,height:h});
  await p.goto('http://127.0.0.1:8099/', {waitUntil:'domcontentloaded'});
  await p.evaluate(()=>localStorage.setItem('aetherpins3d.v2', JSON.stringify({stars:Array(100).fill(0),coins:60,inv:{hint:1,time:1,skip:1},wb:[false,false,false],lang:'ar',sound:false,hq:false,seen:['door','trap','ordered','wind','fragile','magnet','sort','bounce']})));
  await p.goto('http://127.0.0.1:8099/', {waitUntil:'domcontentloaded'});
  await new Promise(r=>setTimeout(r,1200));
  await p.evaluate(()=>document.querySelector('[data-act="play"]')?.click());
  await new Promise(r=>setTimeout(r,1500));
  const o = await p.evaluate(()=>{const i=document.querySelector('#hint .hintIn'); if(!i) return {none:true}; const cs=getComputedStyle(i); return {maxH:cs.maxHeight, overflow:cs.overflow, clientH:i.clientHeight, scrollH:i.scrollHeight, clipped:i.scrollHeight>i.clientHeight+1, more:getComputedStyle(document.querySelector('#hint .hMore')||document.body).display};});
  console.log(w+'x'+h, JSON.stringify(o));
  await p.close();
}
await b.close();
