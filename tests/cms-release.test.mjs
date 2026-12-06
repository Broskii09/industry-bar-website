import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {ibManifest,ibMatrixRows,ibSameManifest,ibCheckManifest} from '../scripts/cms-release-contract.mjs';
import {parseCsv,prepareContent} from '../scripts/sync-sheets.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex');
const csv='id,name,category,published,featured,price,available_until\none,QA Rosé,Classic,TRUE,FALSE,$11,2099-12-31\ndraft,Secret,Classic,FALSE,FALSE,,\n';
const env={MENU_CSV_URL:'https://docs.google.com/spreadsheets/d/e/synthetic/pub?output=csv'};
const snapshot=ibManifest({Cocktails:parseCsv(csv,'Cocktails')},hash);
test('Apps Script and Node snapshot implementations are identical and normalize omitted fields/flags',()=>{
 assert.equal(read('scripts/cms-release-contract.mjs').split('\nexport {')[0],read('scripts/cms-release-contract.gs'));
 const context=vm.createContext({});
 vm.runInContext(read('scripts/cms-release-contract.gs'),context);
 const matrix=[['id','name','category','published','price','available_until'],['one','QA Rosé','Classic','true','$11','2099-12-31'],['draft','Changed draft','Classic','FALSE','','']];
 const rows=vm.runInContext('ibMatrixRows',context)('Cocktails',matrix);
 const actual=vm.runInContext('ibManifest',context)({Cocktails:rows},hash);
 assert.ok(ibSameManifest(snapshot,actual));
 assert.throws(()=>ibCheckManifest({Cocktails:{count:1,hash:'fake'}}),/Invalid/);
 assert.throws(()=>ibMatrixRows('Cocktails',[['id','name','published']]),/header/);
});
test('approved snapshot validates the exact imported release; stale price, expiry, draft publication and missing optional feeds fail closed',async()=>{
 const e={...env,CMS_RELEASE_SNAPSHOT:JSON.stringify(snapshot)};
 const prepared=await prepareContent(e,async()=>csv);
 assert.equal(prepared[0][1].items.length,1);
 for(const changed of [csv.replace('$11','$12'),csv.replace('2099-12-31','2099-12-30'),csv.replace('draft,Secret,Classic,FALSE','draft,Secret,Classic,TRUE')]){
  await assert.rejects(prepareContent(e,async()=>changed),/snapshot does not match/);
 }
 const expected=ibManifest({Cocktails:parseCsv(csv,'Cocktails'),Food:[{id:'f',name:'QA food',published:'TRUE'}]},hash);
 await assert.rejects(prepareContent({...env,CMS_RELEASE_SNAPSHOT:JSON.stringify(expected)},async()=>csv),/snapshot does not match/);
 await assert.rejects(prepareContent({CMS_RELEASE_SNAPSHOT:JSON.stringify(snapshot)},async()=>csv),/connected cocktail/);
 assert.equal((await prepareContent(env,async()=>csv))[0][1].items.length,1);
});
test('bound menu contains no credential or network access; workflows use inputs as environment values',()=>{
 const owner=read('scripts/cms-owner-menu.gs');
 assert.doesNotMatch(owner,/UrlFetchApp|GITHUB_TOKEN|PropertiesService|newTrigger/);
 for(const p of ['.github/workflows/pages.yml','.github/workflows/content-validation.yml']){
  const w=read(p);
  assert.match(w,/CMS_RELEASE_SNAPSHOT: \$\{\{ inputs.snapshot \}\}/);
  assert.match(w,/CMS_REQUEST_ID: \$\{\{ inputs.request_id \}\}/);
  assert.match(w,/refs\/heads\/main/);
  assert.match(w,/secrets.INDUSTRYBAR_COCKTAIL_MENU/);
 }
});
test('worker correlates exact request, persists state before dispatch, and never retries ambiguous dispatch',()=>{
 const source=read('scripts/cms-private-worker.gs');
 const calls=[],state=new Map(),status=[];
 const props={getProperty:k=>state.get(k)||null,setProperty:(k,v)=>state.set(k,v),deleteProperty:k=>state.delete(k)};
 const id='12345678-1234-1234-1234-123456789abc';
 let row=[id,'publish',new Date().toISOString(),JSON.stringify(snapshot),'QUEUED'];
 const ctx=vm.createContext({Date,JSON,Number,Error,LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},SpreadsheetApp:{openById:()=>({})},ibControl:()=>({}),ibReadRequest:()=>row,ibStatus:(_,i,s,m,u)=>{status.push({s,m,u});row[4]=s;return true;},ibWorkbookManifest:()=>snapshot,ibCheckManifest,ibSameManifest,PropertiesService:{getScriptProperties:()=>props},UrlFetchApp:{fetch:(url,options)=>{
 calls.push({url,method:options.method});
 if(options.method==='post'){assert.ok(state.has('IB_ACTIVE_REQUEST_V1'));throw Error('timeout');}
 return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({workflow_runs:[]})};
 }}});
 state.set('WORKBOOK_ID','test');state.set('GITHUB_TOKEN','fake');state.set('ENABLE_TEST_RELEASES','true');
 vm.runInContext(source,ctx);
 vm.runInContext('ibProcessRequest()',ctx);
 assert.equal(row[4],'UNKNOWN');
 vm.runInContext('ibProcessRequest()',ctx);
 assert.equal(calls.filter(x=>x.method==='post').length,1);
 assert.ok(state.has('IB_ACTIVE_REQUEST_V1'));
});

test('private worker tracks exact workflow identity, completion and duplicate snapshot; validation stays non-deploying',()=>{
 const source=read('scripts/cms-private-worker.gs'),calls=[],state=new Map(),status=[];
 const props={getProperty:k=>state.get(k)||null,setProperty:(k,v)=>state.set(k,v),deleteProperty:k=>state.delete(k)};
 const id='12345678-1234-1234-1234-123456789abc',second='12345678-1234-1234-1234-123456789abd',third='12345678-1234-1234-1234-123456789abe';
 let row=[id,'publish',new Date().toISOString(),JSON.stringify(snapshot),'QUEUED'],runStatus='in_progress',currentId=id,runTitleOverride=null;
 const ctx=vm.createContext({Date,JSON,Number,Error,LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},SpreadsheetApp:{openById:()=>({})},ibControl:()=>({}),ibReadRequest:()=>row,ibStatus:(_,i,s,m,u)=>{if(row[0]!==i)return false;status.push({s,m,u});row[4]=s;return true;},ibWorkbookManifest:()=>snapshot,ibCheckManifest,ibSameManifest,PropertiesService:{getScriptProperties:()=>props},UrlFetchApp:{fetch:(url,options)=>{
 calls.push({url,method:options.method});
 if(options.method==='post')return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({workflow_run_id:42})};
 return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({id:42,display_title:runTitleOverride||'Industry Bar CMS '+currentId,head_branch:'main',event:'workflow_dispatch',status:runStatus,conclusion:runStatus==='completed'?'success':null})};
 }}});
 state.set('WORKBOOK_ID','test');state.set('GITHUB_TOKEN','fake');state.set('ENABLE_TEST_RELEASES','true');
 vm.runInContext(source,ctx);const process=()=>vm.runInContext('ibProcessRequest()',ctx);
 process();assert.equal(row[4],'RUNNING');
 runTitleOverride='Wrong workflow';process();assert.equal(row[4],'UNKNOWN');assert.ok(state.has('IB_ACTIVE_REQUEST_V1'));
 runTitleOverride=null;runStatus='completed';process();assert.equal(row[4],'SUCCESS');assert.ok(!state.has('IB_ACTIVE_REQUEST_V1'));assert.ok(state.has('IB_LAST_SUCCESSFUL_PUBLISH_V1'));assert.match(status.at(-1).u,/actions\/runs\/42$/);
 row=[second,'publish',new Date().toISOString(),JSON.stringify(snapshot),'QUEUED'];process();assert.equal(row[4],'UNCHANGED');assert.equal(calls.filter(x=>x.method==='post').length,1);
 state.delete('ENABLE_TEST_RELEASES');row=[third,'publish',new Date().toISOString(),JSON.stringify(snapshot),'QUEUED'];process();assert.equal(row[4],'FAILED');assert.equal(calls.filter(x=>x.method==='post').length,1);
 row=[third,'validate',new Date().toISOString(),JSON.stringify(snapshot),'QUEUED'];currentId=third;process();assert.equal(row[4],'RUNNING');assert.match(calls.at(-1).url,/content-validation\.yml\/dispatches$/);process();assert.equal(row[4],'SUCCESS');assert.match(status.at(-1).m,/no deployment/);
});
