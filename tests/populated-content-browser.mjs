// CI-only isolated real-content fixture; no owner data or deployment.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { prepareContent, writePrepared } from '../scripts/sync-sheets.mjs';
const paths=['menu','food','events'].map(n=>'src/data/'+n+'.generated.json');
const originals=paths.map(p=>readFileSync(p));
const future=new Date(Date.now()+86400000).toISOString().replace('.000Z','Z').replace(/\.\d{3}Z$/,'Z'),past=new Date(Date.now()-86400000).toISOString().replace(/\.\d{3}Z$/,'Z');
const data={
 Cocktails:'id,name,category,ingredients,description,price,image,featured,published,sort_order,available_from,available_until\nqa-2,QA Whiskey,Spirit-forward,whiskey,Synthetic fixture,$10,,FALSE,TRUE,20,,\nqa-1,QA Lime,Refreshing,lime,Synthetic fixture,$10,cocktail-coupe,TRUE,TRUE,10,,\nqa-seasonal,QA Seasonal,Holiday,pear,Synthetic fixture,$11,cocktail-red,TRUE,TRUE,5,2099-12-01,2099-12-31\nqa-draft,QA Hidden,Classic,,,,,FALSE,FALSE,0,,\n',
 Food:'id,name,category,description,price,published,sort_order\nqa-food,QA Snack,Snacks,Synthetic fixture,$5,TRUE,10\n',
 Events:'slug,title,description,start_at,end_at,published,image\nqa-future,QA Upcoming Event,Synthetic event </script><script>window.__industryXss=1</script>,'+future+','+future+',TRUE,group-toast\nqa-past,QA Past Event,Synthetic event,'+past+','+past+',TRUE,\n'
};
const fixtureUrl='https://docs.google.com/spreadsheets/d/e/synthetic-only/pub?output=csv';
let server,browser;
try {
 const prepared=await prepareContent({MENU_CSV_URL:fixtureUrl,FOOD_CSV_URL:fixtureUrl,EVENTS_CSV_URL:fixtureUrl},async(_,kind)=>data[kind]);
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
 assert.equal(await page.locator('.menu-item:visible').count(),2);
 assert.deepEqual(await page.locator('.menu-item:visible h3').allTextContents(),['QA Lime','QA Whiskey']);
 assert.equal(await page.getByText('QA Hidden',{exact:true}).count(),0);
 assert.equal(await page.locator('.menu-coming-soon').count(),0);
 const photoLess=page.locator('.menu-item').filter({has:page.getByRole('heading',{name:'QA Whiskey',exact:true})});
 assert.equal(await photoLess.locator('img').count(),0);
 assert.equal(await photoLess.evaluate(el=>el.classList.contains('menu-item-text-only')),true);
 await page.locator('#menu-search').fill('lime');
 await page.waitForFunction(()=>document.querySelectorAll('.menu-item:not([hidden])').length===1);
 assert.equal(await page.locator('.menu-item:visible h3').innerText(),'QA Lime');
 await page.locator('#menu-search').fill('');
 await page.locator('[data-filter="Spirit-forward"]').click();
 assert.equal(await page.locator('.menu-item:visible h3').innerText(),'QA Whiskey');
 await page.locator('#menu-search').fill('no such drink');
 await page.locator('#menu-empty').waitFor({state:'visible'});
 assert.equal(await page.locator('.menu-item:visible').count(),0);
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
 assert.equal(await scheduled.locator('.menu-item:visible h3').innerText(),'QA Seasonal');
 await scheduled.goto(origin,{waitUntil:'domcontentloaded'});
 assert.deepEqual(await scheduled.locator('.featured-card:visible h3').allTextContents(),['QA Seasonal','QA Lime']);
 await scheduled.clock.setFixedTime(new Date('2100-01-01T06:00:00Z'));
 await scheduled.reload({waitUntil:'domcontentloaded'});
 assert.deepEqual(await scheduled.locator('.featured-card:visible h3').allTextContents(),['QA Lime']);
 await scheduled.goto(origin+'menu/',{waitUntil:'domcontentloaded'});
 assert.equal(await scheduled.locator('.menu-item:visible').count(),2);
 assert.equal(await scheduled.getByRole('button',{name:'Holiday',exact:true}).isVisible(),false);
 await scheduled.close();
 console.log('PASS populated menu, date availability, search, categories, empty state, food, featured cards and event routes');
} finally {
 if(browser)await browser.close();
 if(server)server.kill();
 for(let i=0;i<paths.length;i++)writeFileSync(paths[i],originals[i]);
 rmSync('dist-fixtures',{recursive:true,force:true});
}
