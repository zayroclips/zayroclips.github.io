const puppeteer=require('puppeteer-core');
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const p=await b.newPage();
  await p.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await p.goto('https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/bench.html?v=401&t=10',{waitUntil:'domcontentloaded'});
  await new Promise(r=>setTimeout(r,60000));
  const o=await p.evaluate(()=>({fps:document.getElementById('fpsNum').textContent,sub:document.getElementById('fpsSub').textContent,mini:document.getElementById('mini').textContent,detail:document.getElementById('detail').textContent,bottom:getComputedStyle(document.getElementById('bottom')).display,err:getComputedStyle(document.getElementById('err')).display}));
  console.log(JSON.stringify(o,null,1));
  await p.screenshot({path:'/downloads/qa4-bench-live.png'});
  await b.close();
})();
