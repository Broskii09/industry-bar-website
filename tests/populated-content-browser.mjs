// CI-only isolated real-content fixture; no owner data or deployment.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import axe from 'axe-core';
import { prepareContent, writePrepared } from '../scripts/sync-sheets.mjs';
const paths=['menu','food','events','hours'].map(n=>'src/data/'+n+'.generated.json');
const originals=paths.map(p=>readFileSync(p));
const future=new Date(Date.now()+86400000).toISOString().replace('.000Z','Z').replace(/\.\d{3}Z$/,'Z'),past=new Date(Date.now()-86400000).toISOString().replace(/\.\d{3}Z$/,'Z');
const data={
 Hours:'date,status,open,close,note,published\n2099-12-02,closed,,,QA holiday closure,TRUE\n2099-12-03,custom,18:00,23:00,QA custom hours,TRUE\n2099-12-04,closed,,,QA unpublished closure,FALSE\n',
 Cocktails:'id,name,category,ingredients,description,price,image,featured,published,sort_order,available_from,available_until\nqa-2,QA Whiskey,Spirit-forward,whiskey,Synthetic fixture,$10,,FALSE,TRUE,20,,\nqa-1,QA Lime,Refreshing,lime,Synthetic fixture,$10,cocktail-coupe,TRUE,TRUE,10,,\nqa-seasonal,QA Seasonal,Holiday,pear,Synthetic fixture,$11,cocktail-red,TRUE,TRUE,5,2099-12-01,2099-12-31\nqa-text-1,QA Rosé,Classic,"Synthetic long ingredient list, citrus, syrup, and another ingredient",,$10,,FALSE,TRUE,30,,\nqa-text-2,QA Text 2,Classic,"Synthetic long ingredient list, citrus, syrup, and another ingredient",Synthetic garnish,$11,,FALSE,TRUE,31,,\nqa-text-3,QA Text 3,Classic,"Synthetic long ingredient list, citrus, syrup, and another ingredient",,$12,,FALSE,TRUE,32,,\nqa-text-4,QA Text 4,Classic,"Synthetic long ingredient list, citrus, syrup, and another ingredient",Synthetic garnish,$10,,FALSE,TRUE,33,,\nqa-text-5,QA Text 5,Classic,"Synthetic long ingredient list, citrus, syrup, and another ingredient",,$11,,FALSE,TRUE,34,,\nqa-text-6,QA Text 6,Classic,"Synthetic long ingredient list, citrus, syrup, and another ingredient",Synthetic garnish,$12,,FALSE,TRUE,35,,\nqa-text-7,QA Text 7,Classic,"Synthetic long ingredient list, citrus, syrup, and another ingredient",,$10,,FALSE,TRUE,36,,\nqa-draft,QA Hidden,Classic,,,,,FALSE,FALSE,0,,\n',
 Food:'id,name,category,description,price,published,sort_order\nqa-food,QA Snack,Snacks,Synthetic fixture,$5,TRUE,10\n',
 Events:'slug,title,description,start_at,end_at,published,image\nqa-future,QA Upcoming Event,Synthetic event </script><script>window.__industryXss=1</script>,'+future+','+future+',TRUE,group-toast\nqa-past,QA Past Event,Synthetic event,'+past+','+past+',TRUE,\n'
};
const fixtureUrl='https://docs.google.com/spreadsheets/d/e/synthetic-only/pub?output=csv';
let server,browser;
try {
 const prepared=await prepareContent({MENU_CSV_URL:fixtureUrl,FOOD_CSV_URL:fixtureUrl,EVENTS_CSV_URL:fixtureUrl,HOURS_CSV_URL:fixtureUrl},async(_,kind)=>data[kind]);
 writePrepared(prepared,'src/data');
 const result=spawnSync('npm',['exec','--','astro','build','--outDir','dist-fixtures'],{stdio:'inherit',env:{...process.env,SITE_MODE:'preview',PUBLIC_ALLOW_INDEXING:'false',SITE_URL:'http://127.0.0.1:4322',BASE_PATH:'/industry-bar-website/'}});
 assert.equal(result.status,0,'fixture Astro build');
 symlinkSync('.','dist-fixtures/industry-bar-website','dir');
 server=spawn('python3',['-m','http.server','4322','--bind','127.0.0.1','--directory','dist-fixtures'],{stdio:'ignore'});
 const origin='http://127.0.0.1:4322/industry-bar-website/';
 let ready=false;
 for(let i=0;i<50;i++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{} await new Promise(r=>setTimeout(r,200));}
 assert.ok(ready,'fixture preview server ready');
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:900},reducedMotion:'reduce'});
 await page.goto(origin,{waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('.featured-card:visible').count(),1);
 assert.equal(await page.getByText('QA Lime',{exact:true}).count(),1);
 assert.equal(await page.getByText('QA Upcoming Event',{exact:true}).count(),1);
 assert.equal(await page.getByText('QA Past Event',{exact:true}).count(),0);
 await page.goto(origin+'menu/',{waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('.menu-item:visible').count(),9);
 assert.deepEqual((await page.locator('.menu-item:visible h4').allTextContents()).slice(0,2),['QA Lime','QA Whiskey']);
 assert.equal(await page.locator('[data-menu-collection]:visible').count(),3);
 assert.equal(await page.locator('.menu-item-category').count(),0);
 await page.locator('#menu-search').fill('rose');
 assert.equal(await page.locator('.menu-item:visible h4').innerText(),'QA Rosé');
 assert.equal(await page.locator('[data-menu-collection]:visible').count(),1);
 await page.locator('#menu-search').fill('');
 assert.equal(await page.getByText('QA Hidden',{exact:true}).count(),0);
 assert.equal(await page.locator('.menu-coming-soon').count(),0);
 const photoLess=page.locator('.menu-item').filter({has:page.getByRole('heading',{name:'QA Whiskey',exact:true})});
 assert.equal(await photoLess.locator('img').count(),0);
 assert.equal(await photoLess.evaluate(el=>el.classList.contains('menu-item-text-only')),true);
 await page.locator('#menu-search').fill('lime');
 await page.waitForFunction(()=>document.querySelectorAll('.menu-item:not([hidden])').length===1);
 assert.equal(await page.locator('.menu-item:visible h4').innerText(),'QA Lime');
 await page.locator('#menu-search').fill('');
 await page.locator('[data-filter="Spirit-forward"]').click();
 assert.equal(await page.locator('.menu-item:visible h4').innerText(),'QA Whiskey');
 await page.locator('#menu-search').fill('no such drink');
 await page.locator('#menu-empty').waitFor({state:'visible'});
 assert.equal(await page.locator('.menu-item:visible').count(),0);
 assert.equal(await page.locator('[data-menu-collection]:visible').count(),0);
 await page.getByRole('button',{name:'Show all cocktails'}).click();
 assert.equal(await page.locator('.menu-item:visible').count(),9);
 assert.equal(await page.locator('#menu-search').inputValue(),'');
 assert.equal(await page.locator('[data-filter="all"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#menu-search').evaluate(el=>el===document.activeElement),true);
 assert.equal(await page.locator('[data-menu-reset]:visible').count(),0);
 await page.locator('[data-filter="Classic"]').click();
 await page.getByRole('button',{name:'Clear filters'}).click();
 assert.equal(await page.locator('.menu-item:visible').count(),9);
 assert.equal(await page.getByText('QA Snack',{exact:true}).count(),1);
 await page.goto(origin+'events/qa-future/',{waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('h1').innerText(),'QA Upcoming Event');
 await page.locator('.event-photo img').evaluate(img=>img.decode());
 assert.match(await page.locator('main').innerText(),/<script>window\.__industryXss=1<\/script>/);
 assert.equal(await page.evaluate(()=>typeof window.__industryXss),'undefined','published CSV text must not execute');
 const jsonLd=await page.locator('script[type="application/ld+json"]').first().textContent();
 assert.ok(JSON.parse(jsonLd).some(x=>x['@type']==='Event'&&x.description.includes('<script>window.__industryXss=1</script>')));
 await page.goto(origin+'events/qa-past/',{waitUntil:'domcontentloaded'});
 assert.equal(await page.getByText('This event has ended.').count(),1);
 const scheduled=await browser.newPage({viewport:{width:390,height:900},reducedMotion:'reduce',timezoneId:'Asia/Tokyo'});
 await scheduled.clock.setFixedTime(new Date('2099-12-01T05:59:59Z'));
 await scheduled.goto(origin+'menu/',{waitUntil:'domcontentloaded'});
 assert.equal(await scheduled.getByRole('button',{name:'Holiday',exact:true}).isVisible(),false);
 assert.equal(await scheduled.getByText('QA Seasonal',{exact:true}).isVisible(),false);
 await scheduled.clock.setFixedTime(new Date('2099-12-01T06:00:00Z'));
 await scheduled.reload({waitUntil:'domcontentloaded'});
 assert.equal(await scheduled.getByText('QA Seasonal',{exact:true}).isVisible(),true);
 await scheduled.getByRole('button',{name:'Holiday',exact:true}).click();
 assert.equal(await scheduled.locator('.menu-item:visible h4').innerText(),'QA Seasonal');
 await scheduled.goto(origin,{waitUntil:'domcontentloaded'});
 assert.deepEqual(await scheduled.locator('.featured-card:visible h3').allTextContents(),['QA Seasonal','QA Lime']);
 await scheduled.clock.setFixedTime(new Date('2100-01-01T06:00:00Z'));
 await scheduled.reload({waitUntil:'domcontentloaded'});
 assert.deepEqual(await scheduled.locator('.featured-card:visible h3').allTextContents(),['QA Lime']);
 await scheduled.goto(origin+'menu/',{waitUntil:'domcontentloaded'});
 assert.equal(await scheduled.locator('.menu-item:visible').count(),9);
 assert.equal(await scheduled.locator('[data-menu-collection]:visible').count(),3);
 assert.equal(await scheduled.getByRole('button',{name:'Holiday',exact:true}).isVisible(),false);
 await scheduled.clock.setFixedTime(new Date('2099-12-02T07:00:00Z'));
 await scheduled.goto(origin,{waitUntil:'domcontentloaded'});
 await scheduled.waitForFunction(()=>document.querySelector('[data-hours-status]')?.textContent?.includes('Closes today at 3 AM CT'));
 await scheduled.clock.setFixedTime(new Date('2099-12-02T07:00:00Z')); // 1 AM CT; prior service still open
 await scheduled.goto(origin+'visit/',{waitUntil:'domcontentloaded'});
 await scheduled.waitForFunction(()=>document.querySelector('[data-hours-status]')?.textContent?.includes('Open now'));
 assert.match(await scheduled.locator('[data-hours-status]').innerText(),/Closes today at 3 AM CT/);
 assert.equal(await scheduled.getByText('QA holiday closure',{exact:true}).isVisible(),true);
 assert.equal(await scheduled.getByText('QA unpublished closure',{exact:true}).count(),0);
 await scheduled.clock.setFixedTime(new Date('2099-12-02T09:00:00Z')); // closed precisely at 3 AM
 await scheduled.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
 assert.match(await scheduled.locator('[data-hours-status]').innerText(),/Closed · Opens tomorrow at 6 PM CT/);
 await scheduled.clock.setFixedTime(new Date('2099-12-04T00:00:00Z')); // custom opening at 6 PM prior date
 await scheduled.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
 assert.match(await scheduled.locator('[data-hours-status]').innerText(),/Open now · Closes today at 11 PM CT/);
 await scheduled.close();
 // Exercise populated collection reflow and accessibility, not only the demo page.
 for(const width of [320,390,768,1440]){
  const layoutPage=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',bypassCSP:true});
  await layoutPage.goto(origin+'menu/',{waitUntil:'domcontentloaded'});
  assert.equal(await layoutPage.locator('.menu-item:visible').count(),9);
  assert.equal(await layoutPage.locator('.menu-item-text-only:visible').count(),8);
  const controls=await layoutPage.locator('#menu-filters button:visible').evaluateAll(buttons=>buttons.map(b=>({height:b.getBoundingClientRect().height,font:parseFloat(getComputedStyle(b).fontSize)})));
  assert.ok(controls.every(b=>b.height>=44&&b.font>=12),'readable category touch controls '+width);
  if(width<=390){const top=await layoutPage.locator('.menu-item:visible').first().evaluate(e=>e.getBoundingClientRect().top+scrollY);assert.ok(top<780,'first menu item should start in the first 780px at '+width+': '+top);}
  assert.ok(await layoutPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'populated menu must reflow at '+width);
  const bounds=await layoutPage.locator('.menu-item-text-only:visible').evaluateAll(rows=>rows.map(row=>{
   const item=row.getBoundingClientRect(),price=row.querySelector('.menu-item-price').getBoundingClientRect(),info=row.querySelector('.menu-item-info').getBoundingClientRect();
   return {overlap:info.right>price.left+1,overflow:price.right>item.right+1};
  }));
  assert.ok(bounds.every(x=>!x.overlap&&!x.overflow),'price and ingredient columns must not collide at '+width);
  await layoutPage.evaluate(axe.source);
  const violations=await layoutPage.evaluate(async()=>{const r=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},iframes:false});return r.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}));});
  assert.deepEqual(violations,[],'populated menu accessibility '+width);
  if(width===390||width===1440)await layoutPage.screenshot({path:'subpage-screenshots/menu-populated-synthetic-'+width+'.png',fullPage:true,animations:'disabled'});
  await layoutPage.close();
 }
 console.log('PASS populated menu, date availability, search, categories, empty state, food, featured cards and event routes');
} finally {
 if(browser)await browser.close();
 if(server)server.kill();
 for(let i=0;i<paths.length;i++)writeFileSync(paths[i],originals[i]);
 rmSync('dist-fixtures',{recursive:true,force:true});
}
