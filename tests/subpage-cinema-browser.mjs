import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const origin='http://127.0.0.1:4321/industry-bar-website/';
const widths=[360,390,768,1024,1440];
const pages=['menu','about','gallery','visit'];
const errors=[];
await mkdir('subpage-screenshots',{recursive:true});
const browser=await chromium.launch({headless:true});
try {
 for(const width of widths){
  const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1});
  const page=await context.newPage();
  let jsErrors=[];
  page.on('pageerror',e=>jsErrors.push(e.message));
  for(const name of pages){
   try{
    jsErrors=[];
    const response=await page.goto(origin+name+'/',{waitUntil:'domcontentloaded',timeout:30000});
    assert.equal(response?.status(),200);
    assert.equal(await page.locator('h1').count(),1);
    const headings={menu:'Menu',about:'Our story',gallery:'Gallery',visit:'Visit'};
    assert.equal(await page.locator('h1').innerText(),headings[name]);
    assert.equal(await page.locator('.footer-hours>div').count(),2);
    assert.match(await page.locator('.footer-hours').innerText(),/Mon–Thu/);
    assert.match(await page.locator('.footer-hours').innerText(),/Fri–Sun/);
    assert.doesNotMatch(await page.locator('main').innerText(),/Good drinks, good company|Come see us|A little competition|Pull up a chair|What'll it be|Plan your visit/i);
    assert.equal(await page.locator('.sub-cinema').count(),1);
    await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';});
    const height=await page.evaluate(()=>document.documentElement.scrollHeight);
    for(let y=0;y<=height+900;y+=650){await page.evaluate(y=>scrollTo(0,y),y);await page.waitForTimeout(90);}
    await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(1100);
    const info=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,broken:[...document.images].filter(i=>i.getAttribute('src')&&i.complete&&!i.naturalWidth).map(i=>i.src),unrevealed:[...document.querySelectorAll('[data-reveal]')].filter(el=>getComputedStyle(el).opacity==='0').map(el=>el.className)}));
    assert.ok(info.scroll<=info.width+2,'overflow '+JSON.stringify(info));
    assert.equal(info.broken.length,0,'broken photos '+JSON.stringify(info.broken));
    assert.equal(info.unrevealed.length,0,'unrevealed '+JSON.stringify(info.unrevealed));
    assert.equal(jsErrors.length,0,jsErrors.join(';'));
    if(name==='menu'){
      assert.equal(await page.locator('.menu-coming-soon').count(),1);assert.equal(await page.locator('.menu-item').count(),0);
      if(width<=820)assert.ok(await page.locator('.menu-coming-soon-copy').evaluate(el=>el.getBoundingClientRect().top<document.querySelector('.menu-coming-soon-photo').getBoundingClientRect().top),'menu status precedes imagery');
    }
    if(name==='about'){
      assert.equal(await page.locator('.story-paragraph p').count(),6);
      assert.equal(await page.locator('.owners-portrait img').count(),1);
      const groupPhoto=await page.locator('.about-cinema-photo img').evaluate(async img=>{
        await img.decode();
        const rect=img.getBoundingClientRect();
        return {natural:img.naturalWidth/img.naturalHeight,rendered:rect.width/rect.height,fit:getComputedStyle(img).objectFit};
      });
      assert.equal(groupPhoto.fit,'contain','group photo must never crop faces');
      assert.ok(Math.abs(groupPhoto.natural-groupPhoto.rendered)<.025,'group photo must preserve natural aspect ratio');
    }
    if(name==='gallery'){
      assert.equal(await page.locator('[data-gallery-src]').count(),14);
      assert.equal(await page.locator('.gallery-cinema-hero img').count(),0,'no duplicate gallery hero photo');
      assert.ok(await page.locator('.gallery-cinema-hero').evaluate(el=>el.getBoundingClientRect().height<=220),'gallery header should be compact');
      if(width<=820){const tiles=page.locator('[data-gallery-src]');const last=await tiles.last().boundingBox();const first=await tiles.first().boundingBox();assert.ok(last && first && Math.abs(last.width-first.width)<2,'final mobile tile must fill its row');}
      await page.locator('[data-gallery-src]').first().click();
      assert.equal(await page.locator('#gallery-dialog').evaluate(d=>d.open),true);
      await page.locator('#gallery-dialog img').evaluate(async i=>{await i.decode();if(!i.naturalWidth)throw Error('Modal image failed');});
      await page.locator('[data-dialog-close]').click();
      assert.equal(await page.locator('#gallery-dialog').evaluate(d=>d.open),false);
      await page.waitForFunction(()=>document.activeElement===document.querySelector('[data-gallery-src]'));
      await page.locator('[data-gallery-src]').last().focus();
      assert.equal(await page.locator('[data-gallery-src]').last().evaluate(el=>el.classList.contains('is-visible')),true);
    }
    if(name==='visit'){
      const rows=await page.locator('.hours-list-row').allTextContents();
      assert.equal(rows.length,7);
      assert.ok(rows.every((r,i)=>r.includes('3:00 AM')&&r.includes(i<4?'4:00 PM':'2:00 PM')));
      assert.equal(await page.locator('iframe[loading="lazy"]').count(),1);
      assert.equal(await page.locator('.map-directions').count(),1);
      assert.ok((await page.locator('.map-directions').getAttribute('href')).startsWith('https://www.google.com/maps/'));
      assert.equal(await page.locator('.visit-map-intro').evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('.map-frame')) & Node.DOCUMENT_POSITION_FOLLOWING)),true);
    }
    if(width===390||width===1440){
      await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();window.scrollTo({top:0,behavior:'instant'});});
      await page.waitForFunction(()=>window.scrollY===0);
      await page.waitForTimeout(280);
      await page.screenshot({path:'subpage-screenshots/'+name+'-top-'+width+'.png',animations:'disabled',timeout:30000});
      await page.screenshot({path:'subpage-screenshots/'+name+'-'+width+'.png',fullPage:true,animations:'disabled',timeout:30000});
    }
    console.log('PASS',width,name,'layout, images, reveals, page-specific checks');
   } catch(e){errors.push(width+' '+name+': '+e.message);console.error('FAIL',errors.at(-1));}
  }
  await context.close();
 }
 const reduced=await browser.newContext({viewport:{width:390,height:820},reducedMotion:'reduce'});
 const page=await reduced.newPage();
 for(const name of pages){await page.goto(origin+name+'/',{waitUntil:'domcontentloaded'});assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('cinema-reveal')),false);}
 await reduced.close();
 console.log('PASS all subpages reduced motion');
} finally{await browser.close();}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('ALL SUBPAGE BROWSER QA PASSED');
