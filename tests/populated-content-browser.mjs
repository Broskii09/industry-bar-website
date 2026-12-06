// CI-only isolated real-content fixture; no owner data or deployment.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
const paths=['menu','food','events'].map(n=>'src/data/'+n+'.generated.json');
const originals=paths.map(p=>readFileSync(p));
const item=(id,name,category,ingredients,featured=false)=>({id,name,category,ingredients,description:'Synthetic QA fixture',price:'$10',image:'cocktail-coupe',featured,published:true});
const future=new Date(Date.now()+86400000).toISOString(),past=new Date(Date.now()-86400000).toISOString();
const data=[
 [item('qa-1','QA Lime','Refreshing','lime',true),item('qa-2','QA Whiskey','Spirit-forward','whiskey')],
 [{id:'qa-food',name:'QA Snack',category:'Snacks',description:'Synthetic fixture',price:'$5',published:true}],
 [{slug:'qa-future',title:'QA Upcoming Event',description:'Synthetic event',start_at:future,end_at:future,published:true},{slug:'qa-past',title:'QA Past Event',description:'Synthetic event',start_at:past,end_at:past,published:true}]
];
let server,browser;
try {
 for(let i=0;i<paths.length;i++)writeFileSync(paths[i],JSON.stringify({source:'google-sheets',items:data[i],generatedAt:new Date().toISOString()}));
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
 assert.equal(await page.locator('.featured-card').count(),1);
 assert.equal(await page.getByText('QA Lime',{exact:true}).count(),1);
 assert.equal(await page.getByText('QA Upcoming Event',{exact:true}).count(),1);
 assert.equal(await page.getByText('QA Past Event',{exact:true}).count(),0);
 await page.goto(origin+'menu/',{waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('.menu-item:visible').count(),2);
 assert.equal(await page.locator('.menu-coming-soon').count(),0);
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
 await page.goto(origin+'events/qa-past/',{waitUntil:'domcontentloaded'});
 assert.equal(await page.getByText('This event has ended.').count(),1);
 console.log('PASS populated menu search, categories, empty state, food, featured cards and event routes');
} finally {
 if(browser)await browser.close();
 if(server)server.kill();
 for(let i=0;i<paths.length;i++)writeFileSync(paths[i],originals[i]);
 rmSync('dist-fixtures',{recursive:true,force:true});
}
