import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const origin = 'http://127.0.0.1:4321/industry-bar-website/';
const widths = [360, 390, 768, 1024, 1440];
const failures = [];
await mkdir('cinema-screenshots', { recursive: true });
const browser = await chromium.launch({ headless:true });
try {
  for(const width of widths) {
    const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'no-preference'});
    const page=await context.newPage();
    const issues=[];
    page.on('pageerror',e=>issues.push(e.message));
    try {
      const response=await page.goto(origin,{waitUntil:'domcontentloaded',timeout:30000});
      assert.equal(response?.status(),200,'homepage response');
      await page.locator('#hero-title').waitFor();
      assert.equal(await page.locator('#hero-title').innerText(),'Industry Bar');
      assert.equal(await page.locator('#home-owners-title').innerText(),'Ally & Zane');
      assert.doesNotMatch(await page.locator('main').innerText(),/Your place downtown|No big production|More than just drinks|See you at the bar/i);
      assert.equal(await page.locator('.cinema-hero-background img').count(),1);
      assert.equal(await page.locator('.cinema-hero-background img').evaluate(img=>getComputedStyle(img).objectPosition),'50% 0%','group photo framed from top');
      assert.equal(await page.locator('.cinema-hero-carousel-wrap [data-hero-card]').count(),6);
      assert.equal(await page.locator('.cinema-gallery-photo').count(),3);
      assert.equal(await page.locator('.menu-preview-feature').count(),1);
      assert.equal(await page.locator('.home-owners-portrait img').count(),1);
      const hero=await page.locator('.cinema-hero').boundingBox();
      assert.ok(hero && hero.height <= (width>820?680:780),'homepage hero must stay compact');
      if(width<=820) {
        assert.equal(await page.locator('.header-visit').isVisible(),true);
        assert.ok(await page.locator('.header-visit').evaluate(el=>el.getBoundingClientRect().height>=44),'directions tap target');
        assert.ok(await page.locator('.cinema-drinks-copy').evaluate(el=>el.getBoundingClientRect().top < document.querySelector('.cinema-drinks-photos').getBoundingClientRect().top),'menu status comes before photos on mobile');
      }
      // Trigger all progressive enhancement and lazy images, then capture the fully revealed page.
      await page.evaluate(()=>{ document.documentElement.style.scrollBehavior='auto'; });
      const height=await page.evaluate(()=>document.documentElement.scrollHeight);
      for(let y=0;y<=height+900;y+=600) {
        await page.evaluate(y=>window.scrollTo(0,y),y);
        await page.waitForTimeout(75);
      }
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.waitForTimeout(1250);
      const info=await page.evaluate(()=>{
        const doc=document.documentElement;
        const loadedImages=[...document.querySelectorAll('img')].filter(im=>im.getAttribute('src')&&im.complete&&im.naturalWidth===0).map(im=>im.getAttribute('src'));
        const hiddenReveals=[...document.querySelectorAll('[data-reveal]')].filter(el=>getComputedStyle(el).opacity==='0').map(el=>el.className);
        return {scroll:doc.scrollWidth,viewport:innerWidth,images:loadedImages,hiddenReveals};
      });
      assert.ok(info.scroll<=info.viewport+2,'horizontal overflow: '+JSON.stringify(info));
      assert.equal(info.images.length,0,'broken photos: '+JSON.stringify(info.images));
      assert.equal(info.hiddenReveals.length,0,'hidden reveal elements: '+JSON.stringify(info.hiddenReveals));
      assert.equal(issues.length,0,'JS page errors: '+issues.join('; '));
      if(width<=560){
        const locationPhoto=await page.locator('.cinema-visit-photo img').evaluate(async img=>{
          await img.decode();
          const rect=img.getBoundingClientRect();
          return {natural:img.naturalWidth/img.naturalHeight,rendered:rect.width/rect.height};
        });
        assert.ok(Math.abs(locationPhoto.natural-locationPhoto.rendered)<.025,'mobile location photo must preserve full frame');
      }
      const first=await page.locator('[data-hero-count]').innerText();
      await page.locator('[data-hero-next]').click();
      const second=await page.locator('[data-hero-count]').innerText();
      assert.notEqual(first,second,'original carousel must respond');
      await page.locator('[data-hero-prev]').click();
      await page.evaluate(()=>{ document.documentElement.style.scrollBehavior='auto'; if(document.activeElement instanceof HTMLElement)document.activeElement.blur(); window.scrollTo({top:0,behavior:'instant'}); });
      await page.waitForFunction(()=>window.scrollY===0);
      await page.waitForTimeout(280);
      if(width===390||width===1440)await page.screenshot({path:'cinema-screenshots/home-top-'+width+'.png',animations:'disabled'});
      await page.screenshot({path:'cinema-screenshots/home-'+width+'.png',fullPage:true,animations:'disabled'});
      if(width<=820) {
        await page.locator('#nav-toggle').click();
        assert.equal(await page.locator('#nav-toggle').getAttribute('aria-expanded'),'true');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#nav-toggle').getAttribute('aria-expanded'),'false');
        assert.equal(await page.locator('#nav-toggle').evaluate(el=>el===document.activeElement),true);
      }
      console.log('PASS',width,'layout, photos, reveals, carousel, navigation');
    } catch(e) {failures.push(width+': '+e.message);console.log('FAIL',width,e.message);}
    await context.close();
  }
  // In reduced motion, components remain fully visible without scroll-based entrance effects.
  const reduced=await browser.newContext({viewport:{width:390,height:820},reducedMotion:'reduce'});
  const page=await reduced.newPage();
  await page.goto(origin,{waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('cinema-reveal')),false);
  await reduced.close();
  console.log('PASS reduced-motion enhancement disabled');
} finally {await browser.close();}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}else console.log('ALL CINEMATIC BROWSER CHECKS PASSED');
