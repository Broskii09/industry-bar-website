/** Read-only visual audit of the exact successfully deployed public Pages artifact.
 * No sheet credentials or live CSV; no deployment. Serve the artifact in isolation.
 */
import { chromium } from 'playwright';
import axe from 'axe-core';
import assert from 'node:assert/strict';
import { mkdirSync,writeFileSync } from 'node:fs';
const origin='http://127.0.0.1:4330/industry-bar-website/';
const out='hosted-release-audit';
mkdirSync(out,{recursive:true});
const report={release:'47728246477',artifact:'16020985195',commit:'69d5065c0cc0674f42cb7d279804367939b3853b',network:'local replay of deployed Pages artifact; external map and services intentionally blocked',pages:[],errors:[]};
const browser=await chromium.launch({headless:true});
const sizes=[{width:390,height:844},{width:768,height:1024},{width:1440,height:900}];
try{
 for(const viewport of sizes){
  const page=await browser.newPage({viewport,reducedMotion:'reduce',bypassCSP:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e.message)));
  await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
  for(const path of ['','menu/','about/','gallery/','visit/']){
   const label=path.replace('/','')||'home';
   errors.length=0;
   const response=await page.goto(origin+path,{waitUntil:'domcontentloaded'});
   assert.equal(response?.status(),200,label);
   await page.evaluate(async()=>{
    const images=[...document.images].filter(i=>!i.closest('dialog:not([open])'));
    for(const image of images)image.loading='eager';
    await Promise.allSettled(images.map(i=>i.decode()));
    await document.fonts.ready;
    window.scrollTo(0,0);
   });
   await page.screenshot({path:out+'/'+label+'-'+viewport.width+'-top.png',animations:'disabled'});
   await page.screenshot({path:out+'/'+label+'-'+viewport.width+'.png',fullPage:true,animations:'disabled'});
   const metrics=await page.evaluate(()=>{
    const pos=s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().top+scrollY):null};
    return {height:document.documentElement.scrollHeight,overflow:document.documentElement.scrollWidth-innerWidth,firstCocktail:pos('.menu-item:not([hidden])'),menuToolbar:pos('.menu-toolbar'),heroHeight:Math.round(document.querySelector('main>section')?.getBoundingClientRect().height||0),brokenImages:[...document.images].filter(i=>!i.closest('dialog:not([open])')&&i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src')),noindex:document.querySelector('meta[name="robots"]')?.content.includes('noindex'),visibleCocktails:document.querySelectorAll('.menu-item:not([hidden])').length,categoryControls:[...document.querySelectorAll('#menu-filters button:not([hidden])')].map(b=>({label:b.textContent.trim(),height:Math.round(b.getBoundingClientRect().height),fontSize:getComputedStyle(b).fontSize}))};
   });
   await page.evaluate(axe.source);
   const violations=await page.evaluate(async()=>{const r=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},iframes:false});return r.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}));});
   const item={page:label,...viewport,...metrics,violations,pageErrors:[...errors]};
   report.pages.push(item);
   if(metrics.overflow>2||metrics.brokenImages.length||!metrics.noindex||violations.length||errors.length)report.errors.push(label+' '+viewport.width+': inspect report');
   if(label==='gallery'){
    const tile=page.locator('.gallery-tile').first();
    await tile.click();
    const dialog=page.locator('#gallery-dialog');
    await dialog.waitFor({state:'visible'});
    const img=dialog.locator('img');
    await img.evaluate(i=>i.decode());
    assert.ok(await img.evaluate(i=>i.naturalWidth>0),'opened gallery photo loads');
    const first=await img.getAttribute('src');
    await dialog.getByRole('button',{name:'Next photo'}).click();
    await img.evaluate(i=>i.decode());
    assert.notEqual(await img.getAttribute('src'),first,'next gallery photo loads');
    assert.ok(await img.evaluate(i=>i.naturalWidth>0));
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.ok(await tile.evaluate(e=>document.activeElement===e),'gallery focus restored');
    item.galleryInteraction='passed';
   }
   if(label==='menu'){
    assert.equal(metrics.visibleCocktails,9,'exact first controlled release');
    const names=await page.locator('.menu-item:visible h4').allTextContents();
    const prices=await page.locator('.menu-item:visible .menu-item-price').allTextContents();
    const categories=await page.locator('[data-menu-collection]:visible .menu-collection-title').allTextContents();
    item.menu={names,prices,categories};
    await page.locator('#menu-search').fill('rose');
    assert.equal(await page.locator('.menu-item:visible h4').innerText(),'Rosé 75');
    await page.locator('#menu-search').fill('');
    await page.getByRole('button',{name:'Holiday Cocktails',exact:true}).click();
    assert.equal(await page.locator('.menu-item:visible').count(),4);
    await page.getByRole('button',{name:'Year-round Cocktails',exact:true}).click();
    assert.equal(await page.locator('.menu-item:visible').count(),5);
    await page.getByRole('button',{name:'All cocktails',exact:true}).click();
    assert.equal(await page.locator('.menu-item:visible').count(),9);
   }
  }
  await page.close();
 }
}finally{
 await browser.close();
 writeFileSync(out+'/report.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({pages:report.pages.length,errors:report.errors,menu:report.pages.filter(p=>p.page==='menu').map(({width,firstCocktail,heroHeight,categoryControls})=>({width,firstCocktail,heroHeight,categoryControls}))},null,2));
}
assert.deepEqual(report.errors,[],'release artifact layout/automated accessibility checks');
