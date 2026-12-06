/** Local synthetic browser lab. No live business feeds, analytics, or external map calls. */
import {chromium} from 'playwright';
import axe from 'axe-core';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const origin='http://127.0.0.1:4321',base=origin+'/industry-bar-website/';
const paths=['','menu/','about/','gallery/','visit/','404.html'];
const report={commit:process.env.GITHUB_SHA||null,measuredAt:new Date().toISOString(),method:'Chromium local static build. External requests blocked. Mobile lab: 390x820, 4x CPU slowdown, 150ms latency, 1.6 Mbps down/750 kbps up. Desktop: 1440x900 unthrottled. Cold contexts. Not field Core Web Vitals.',performance:[],accessibility:[],security:[],integrity:[],errors:[]};
await mkdir('launch-audit',{recursive:true});
const browser=await chromium.launch({headless:true});
async function blockExternal(ctx){
 await ctx.route('**/*',route=>{
  const url=new URL(route.request().url());
  return url.origin===origin?route.continue():route.abort();
 });
}
function installObservers(){
 const state={lcp:null,cls:0,session:0,firstShift:0,lastShift:0,longTasks:0,blocked:0,violations:[]};
 window.__ibLab=state;
 try{new PerformanceObserver(list=>{for(const e of list.getEntries())state.lcp={ms:Math.round(e.startTime),element:e.element?.tagName||null};}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
 try{new PerformanceObserver(list=>{
  for(const e of list.getEntries()){
   if(e.hadRecentInput)continue;
   if(!state.lastShift||e.startTime-state.lastShift>1000||e.startTime-state.firstShift>5000){state.session=0;state.firstShift=e.startTime;}
   state.session+=e.value;state.lastShift=e.startTime;state.cls=Math.max(state.cls,state.session);
  }
 }).observe({type:'layout-shift',buffered:true});}catch{}
 try{new PerformanceObserver(list=>{for(const e of list.getEntries()){state.longTasks++;state.blocked+=Math.max(0,e.duration-50);}}).observe({type:'longtask',buffered:true});}catch{}
 document.addEventListener('securitypolicyviolation',e=>state.violations.push({directive:e.effectiveDirective,blockedURI:e.blockedURI}));
}
function recordError(error){report.errors.push(String(error?.message||error));}
try{
 for(const mobile of [true,false]){
  for(const route of paths){
   const context=await browser.newContext({viewport:mobile?{width:390,height:820}:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'no-preference',hasTouch:mobile,isMobile:mobile});
   try{
    await blockExternal(context);
    await context.addInitScript(installObservers);
    const page=await context.newPage(),errors=[],failed=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>{if(r.url().startsWith(origin+'/'))failed.push({url:r.url(),reason:r.failure()?.errorText});});
    const session=await context.newCDPSession(page);
    if(mobile){
     await session.send('Emulation.setCPUThrottlingRate',{rate:4});
     await session.send('Network.enable');
     await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'});
    }
    const response=await page.goto(base+route,{waitUntil:'load',timeout:60000});
    assert.equal(response?.status(),200,'local document status');
    await page.waitForTimeout(1200);
    const result=await page.evaluate(()=>{
     const nav=performance.getEntriesByType('navigation')[0];
     const entries=performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin+'/'));
     const sums=entries.reduce((a,e)=>{a.encodedBytes+=e.encodedBodySize||0;a.transferredBytes+=e.transferSize||0;return a;},{encodedBytes:0,transferredBytes:0});
     const fcp=performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
     return {lcpMs:window.__ibLab.lcp?.ms??null,lcpElement:window.__ibLab.lcp?.element??null,cls:Number(window.__ibLab.cls.toFixed(4)),fcpMs:fcp===undefined?null:Math.round(fcp),loadMs:Math.round(nav?.loadEventEnd||0),longTasks:window.__ibLab.longTasks,longTaskBlockingMs:Math.round(window.__ibLab.blocked),requests:entries.length,...sums,largestResources:entries.sort((a,b)=>b.encodedBodySize-a.encodedBodySize).slice(0,5).map(e=>({path:new URL(e.name).pathname,bytes:e.encodedBodySize})),cspViolations:window.__ibLab.violations};
    });
    report.performance.push({page:route||'home',device:mobile?'mobile':'desktop',...result});
    const metadata=await page.evaluate(()=>{
     const links=[...document.querySelectorAll('a[href]')];
     return {
      title:document.title,lang:document.documentElement.lang,description:document.querySelector('meta[name=description]')?.content,
      canonical:document.querySelector('link[rel=canonical]')?.href,robots:document.querySelector('meta[name=robots]')?.content,
      csp:document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content,
      h1:document.querySelectorAll('main h1').length,
      unsafeBlankLinks:links.filter(a=>a.target==='_blank'&&!a.relList.contains('noopener')&&!a.relList.contains('noreferrer')).map(a=>a.href),
      insecureResources:[...document.querySelectorAll('script[src],link[rel=stylesheet],iframe[src],img[src]')].map(e=>e.getAttribute('src')||e.getAttribute('href')).filter(v=>v?.startsWith('http://')),
      jsonLd:[...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(e=>JSON.parse(e.textContent||'[]')),
      photos:[...document.querySelectorAll('picture.photo img')].map(i=>({src:i.getAttribute('src'),width:i.getAttribute('width'),height:i.getAttribute('height'),alt:i.getAttribute('alt')})),
      brokenAnchors:links.filter(a=>a.getAttribute('href')?.startsWith('#')&&a.hash.length>1&&!document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a=>a.hash)
     };
    });
    report.integrity.push({page:route||'home',device:mobile?'mobile':'desktop',title:metadata.title,canonical:metadata.canonical,robots:metadata.robots,headingCount:metadata.h1,photoCount:metadata.photos.length,brokenAnchors:metadata.brokenAnchors});
    assert.ok(metadata.lang==='en'&&metadata.title&&metadata.description,'document metadata');
    assert.equal(metadata.h1,1);
    assert.match(metadata.robots||'',/noindex/);
    assert.equal(metadata.canonical,base+route);
    assert.ok(metadata.csp&&metadata.csp.includes("object-src 'none'"));
    assert.doesNotMatch(metadata.csp,/script-src[^;]*unsafe-inline/);
    assert.deepEqual(metadata.unsafeBlankLinks,[]);
    assert.deepEqual(metadata.insecureResources,[]);
    assert.deepEqual(metadata.brokenAnchors,[]);
    assert.ok(metadata.photos.every(i=>Number(i.width)>0&&Number(i.height)>0&&i.alt!==null));
    const biz=metadata.jsonLd.find(x=>x['@type']==='BarOrPub');
    assert.ok(biz&&biz['@id']===base+'#industry-bar');
    assert.equal(biz.openingHoursSpecification.length,7);
    assert.deepEqual(biz.openingHoursSpecification.map(x=>[x.opens,x.closes]),Array.from({length:7},(_,i)=>[i<4?'16:00':'14:00','03:00']));
    assert.deepEqual(result.cspViolations,[],'unexpected CSP violation');
    assert.deepEqual(errors,[],'runtime errors');
    assert.deepEqual(failed,[],'failed local requests');
    assert.ok(result.cls<=0.1,'lab CLS regression budget');
    if(mobile)assert.ok(result.lcpMs!==null&&result.lcpMs<=3500,'mobile lab LCP regression budget (not field performance)');
    if(route===''&&mobile){
     await page.evaluate(()=>{const probe=document.createElement('script');probe.textContent='window.__ibCspProbe=true';document.body.append(probe);probe.remove();});
     await page.waitForFunction(()=>window.__ibLab.violations.some(e=>e.directive.startsWith('script-src')));
     assert.equal(await page.evaluate(()=>window.__ibCspProbe),undefined,'CSP blocks unapproved inline script');
     // Confirm approved application JS still runs under the same policy.
     const before=await page.locator('[data-hero-count]').innerText();
     await page.locator('[data-hero-next]').click();
     assert.notEqual(await page.locator('[data-hero-count]').innerText(),before);
     report.security.push({page:'home',policy:'enforced',inlineProbeBlocked:true,carouselWorks:true});
    }
   }catch(err){recordError((route||'home')+' '+(mobile?'mobile':'desktop')+': '+err.message);}
   finally{await context.close();}
  }
 }
 // Accessibility scan is separate from performance measurement; injected axe is
 // an audit-only DevTools script, never part of the site or its CSP whitelist.
 for(const width of [320,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',bypassCSP:true});
  await blockExternal(context);
  try{
   const page=await context.newPage();
   async function scan(label){
    const result=await page.evaluate(async()=>{
     const a=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},iframes:false});
     const compact=items=>items.map(v=>({id:v.id,impact:v.impact,help:v.help,helpUrl:v.helpUrl,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));
     return {violations:compact(a.violations),incomplete:compact(a.incomplete),passes:a.passes.length,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
    });
    report.accessibility.push({page:label,width,...result});
    if(result.violations.length)recordError('axe '+label+' '+width+': '+result.violations.map(v=>v.id+' ('+v.nodes.length+')').join(', '));
    if(result.scrollWidth>result.viewport+2)recordError('reflow '+label+' '+width+': '+result.scrollWidth+'px');
   }
   for(const route of paths){
    try{
     await page.goto(base+route,{waitUntil:'domcontentloaded'});
     await page.evaluate(axe.source);
     await page.evaluate(()=>document.fonts.ready);
     await scan(route||'home');
     if(route===''&&width===320){
      await page.locator('#nav-toggle').click();await scan('home/mobile navigation open');await page.keyboard.press('Escape');
     }
     if(route==='gallery/'){
      await page.locator('[data-gallery-src]').first().click();
      await page.locator('#gallery-dialog img').evaluate(img=>img.decode());
      await scan('gallery/lightbox open');await page.keyboard.press('Escape');
     }
    }catch(err){recordError('axe '+route+' '+width+': '+err.message);}
   }
  }finally{await context.close();}
 }
}finally{
 await browser.close();
 await writeFile('launch-audit/browser-audit.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({performance:report.performance.map(({page,device,lcpMs,cls,fcpMs,encodedBytes,requests})=>({page,device,lcpMs,cls,fcpMs,encodedBytes,requests})),accessibility:report.accessibility.map(x=>({page:x.page,width:x.width,violations:x.violations.map(v=>({id:v.id,nodes:v.nodes.length})),incomplete:x.incomplete.length,overflow:x.scrollWidth>x.viewport+2})),security:report.security,errors:report.errors},null,2));
}
if(report.errors.length)process.exitCode=1;
