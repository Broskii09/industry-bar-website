import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {parseCsv,mapMenu,mapFood,mapEvents,localToIso,prepareContent,writePrepared,validateCsvUrl,IMAGE_SLUGS} from '../scripts/sync-sheets.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const u='https://docs.google.com/spreadsheets/d/e/test/pub?gid=0&output=csv';
const env={MENU_CSV_URL:u,FOOD_CSV_URL:u,EVENTS_CSV_URL:u};
const sheets={
 Cocktails:'id,name,category,published,featured,sort_order,image\na,One,Classic,TRUE,TRUE,20,cocktail-red\nb,Two,Classic,TRUE,FALSE,10,cocktail-coupe\nc,Three,Classic,TRUE,TRUE,,\nd,Draft,,FALSE,,,\n',
 Food:'id,name,published,sort_order\nf1,One,TRUE,20\nf2,Two,TRUE,10\n',
 Events:'slug,title,description,start_local,end_local,published,image\nshow,Show,Public event,2027-01-15 19:00,2027-01-16 01:00,TRUE,group-toast\n'
};
test('strict CSV parsing reports physical row and rejects broken quotes and headers',()=>{
 assert.throws(()=>parseCsv('id,name,published\na,"broken"x,TRUE','Food'),/Row 2/);
 assert.throws(()=>parseCsv('id,name,publshed\na,One,TRUE','Food'),/Missing CSV column/);
 assert.throws(()=>parseCsv('id,name,published,prce\na,One,TRUE,10','Food'),/Unrecognized CSV column/);
 assert.throws(()=>parseCsv('id,name,published\na,"line\nsecond",FALSE\nb,Two,MAYBE','Food').map(x=>x)&&mapFood(parseCsv('id,name,published\na,"line\nsecond",FALSE\nb,Two,MAYBE','Food')),/Row 4.*published/);
 assert.throws(()=>parseCsv('id,,published'),/blank header/);
 assert.throws(()=>parseCsv('id,id,published'),/Duplicate CSV headers/);
});
test('checkbox flags are strict, drafts excluded, sorting stable',()=>{
 const items=mapMenu(parseCsv(sheets.Cocktails,'Cocktails'));
 assert.deepEqual(items.map(x=>x.id),['b','a','c']);
 assert.deepEqual(items.filter(x=>x.featured).map(x=>x.id),['a','c']);
 assert.throws(()=>mapMenu(parseCsv('id,name,category,published,featured\na,One,Classic,TRUE,typo','Cocktails')),/Invalid featured/);
 assert.throws(()=>mapMenu(parseCsv('id,name,category,published,sort_order\na,One,Classic,TRUE,2.5','Cocktails')),/sort_order/);
 assert.deepEqual(mapFood(parseCsv(sheets.Food,'Food')).map(x=>x.id),['f2','f1']);
 assert.throws(()=>mapFood(parseCsv('id,name,published\na,One,TRUE\nA,Two,TRUE','Food')),/Duplicate food id/);
 assert.equal(mapMenu(parseCsv('id,name,category,published','Cocktails')).length,0);
});
test('Central local time handles winter, summer, overnight, invalid dates and DST',()=>{
 assert.equal(localToIso('2027-01-15 19:00'),'2027-01-16T01:00:00.000Z');
 assert.equal(localToIso('2027-07-15 19:00'),'2027-07-16T00:00:00.000Z');
 assert.throws(()=>localToIso('2027-02-30 19:00'),/Invalid calendar/);
 assert.throws(()=>localToIso('2027-03-14 02:30'),/does not exist/);
 assert.throws(()=>localToIso('2027-11-07 01:30'),/ambiguous/);
 const event=mapEvents(parseCsv(sheets.Events,'Events'))[0];
 assert.equal(event.end_at,'2027-01-16T07:00:00.000Z');
 assert.equal(event.image,'group-toast');
 const row={slug:'show',title:'Show',description:'Public details',published:'TRUE',start_at:'2027-11-07T01:30:00-05:00'};
 assert.equal(mapEvents([row])[0].start_at,row.start_at);
 assert.throws(()=>mapEvents([{...row,start_local:'2027-11-07 01:30'}]),/not both/);
 assert.throws(()=>mapEvents([{...row,start_at:'2027-02-30T19:00:00-06:00'}]),/timezone-qualified/);
 assert.throws(()=>mapEvents([{...row,end_at:'2027-11-06T19:00:00-05:00'}]),/ends before start/);
});
test('allowlist is backed by all required local photo files',()=>{
 for(const slug of IMAGE_SLUGS)for(const ext of ['.jpg','-640.webp','-1280.webp'])assert.ok(readFileSync(new URL('../public/images/'+slug+ext,import.meta.url)).length);
});
test('only HTTPS Google Sheets URLs and approved Google redirects',()=>{
 assert.equal(validateCsvUrl(u).hostname,'docs.google.com');
 for(const url of ['http://docs.google.com/spreadsheets/a','https://docs.google.com.evil.com/spreadsheets/a','https://docs.google.com/document/a','https://user@docs.google.com/spreadsheets/a','https://docs.google.com:8443/spreadsheets/a'])assert.throws(()=>validateCsvUrl(url));
 assert.equal(validateCsvUrl('https://doc-test-sheets.googleusercontent.com/export',true).hostname,'doc-test-sheets.googleusercontent.com');
 assert.throws(()=>validateCsvUrl('https://evil.com/',true));
});
test('all feeds validated before writing, check mode requires menu, preview resets stale demo',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'industry-cms-'));
 try{
  const file=path.join(dir,'menu.generated.json');writeFileSync(file,'old menu');
  await assert.rejects(prepareContent(env,async(_,kind)=>kind==='Food'?'id,name,published\nf,Food,MAYBE\n':sheets[kind]),/Food: Row 2/);
  assert.equal(readFileSync(file,'utf8'),'old menu');
  await assert.rejects(prepareContent({},undefined,{requireMenu:true}),/MENU_CSV_URL/);
  await assert.rejects(prepareContent({SITE_MODE:'production'}),/MENU_CSV_URL/);
  await assert.rejects(prepareContent({PUBLIC_ALLOW_INDEXING:'true'}),/Preview mode/);
  const valid=await prepareContent(env,async(_,kind)=>sheets[kind]);
  assert.equal(readFileSync(file,'utf8'),'old menu');
  writePrepared(valid,dir);
  assert.equal(JSON.parse(readFileSync(file,'utf8')).items[0].id,'b');
  const preview=await prepareContent({});
  assert.equal(preview[0][1].source,'demo');
  assert.equal(preview[1][1].source,'none');
  assert.equal(preview[2][1].source,'none');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('CSV templates, Apps Script and importer schemas stay aligned',()=>{
 for(const [kind,file] of [['Cocktails','cocktails'],['Food','food'],['Events','events']]){
  const header=read('templates/'+file+'.csv').trim();
  assert.deepEqual(parseCsv(header,kind),[]);
  assert.ok(read('scripts/sheet-template.gs').includes(kind+':['+header.split(',').map(h=>"'"+h+"'").join(',')+']'));
 }
 const setup=read('scripts/sheet-template.gs');
 assert.doesNotMatch(setup,/UrlFetchApp|GITHUB_TOKEN|newTrigger/);
 assert.match(setup,/getLastRow\(\)>0/);
 assert.match(read('.github/workflows/pages.yml'),/if: github\.ref == 'refs\/heads\/main'/);
 assert.doesNotMatch(read('.github/workflows/content-validation.yml'),/deploy-pages|upload-pages-artifact/);
});

test('cocktail availability validates real dates, supports open bounds and preserves old schema',()=>{
 const head='id,name,category,published,available_from,available_until\n';
 const items=mapMenu(parseCsv(head+'a,Seasonal,Holiday,TRUE,2028-12-01,2028-12-31\nb,Always,Classic,TRUE,,\nc,Draft,Holiday,FALSE,invalid,invalid\n','Cocktails'));
 assert.equal(items.length,2);
 assert.equal(items[0].available_from,'2028-12-01');
 assert.equal(items[0].available_until,'2028-12-31');
 assert.equal(items[1].available_from,null);
 assert.equal(mapMenu(parseCsv('id,name,category,published\na,Old,Classic,TRUE','Cocktails'))[0].available_until,null);
 for(const dates of ['2028-02-30,','2027-02-29,','12/01/2028,','2028-12-31,2028-12-01']){
  assert.throws(()=>mapMenu(parseCsv(head+'a,Seasonal,Holiday,TRUE,'+dates,'Cocktails')),/available_from|available_until/);
 }
 assert.equal(mapMenu(parseCsv(head+'a,Leap,Classic,TRUE,2028-02-29,2028-02-29','Cocktails'))[0].available_from,'2028-02-29');
});

test('missing cocktail photo remains null instead of substituting an unrelated image',()=>{
 const [item]=mapMenu(parseCsv('id,name,category,published,image\na,Test,Classic,TRUE,','Cocktails'));
 assert.equal(item.image,null);
});

test('GitHub workflows use the configured Industry Bar cocktail secret',()=>{
 for(const workflow of ['.github/workflows/pages.yml','.github/workflows/content-validation.yml']){
  const content=read(workflow);
  assert.ok(content.includes('MENU_CSV_URL: ${{ secrets.INDUSTRYBAR_COCKTAIL_MENU }}'));
  assert.ok(!content.includes('secrets.MENU_CSV_URL'));
 }
});
