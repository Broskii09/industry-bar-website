import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {hoursStatus,hoursMessage,upcomingHoursDate} from '../src/lib/business-hours.js';
import {mapHours,parseCsv,prepareContent} from '../scripts/sync-sheets.mjs';
import {ibManifest,ibSameManifest,ibCheckManifest} from '../scripts/cms-release-contract.mjs';
const weekly=JSON.parse(readFileSync(new URL('../src/data/site.json',import.meta.url))).hours;
const msg=(iso,exceptions=[])=>hoursMessage(hoursStatus(weekly,exceptions,new Date(iso)));
const override=(date,status,open=null,close=null)=>({date,status,open,close,published:true});
test('Central local opening and exclusive overnight closing boundaries, independent of client zone',()=>{
 assert.equal(msg('2026-12-07T01:00:00Z'),'Open now · Closes tomorrow at 3 AM CT');
 assert.equal(msg('2026-12-07T08:59:59Z'),'Open now · Closes today at 3 AM CT');
 assert.equal(msg('2026-12-07T09:00:00Z'),'Closed · Opens today at 4 PM CT');
 assert.equal(msg('2026-12-07T22:00:00Z'),'Open now · Closes tomorrow at 3 AM CT');
 assert.equal(msg('2026-12-11T20:00:00Z'),'Open now · Closes tomorrow at 3 AM CT');
});
test('regular schedule respects spring and fall DST transitions',()=>{
 assert.match(msg('2027-03-14T07:59:00Z'),/Open now/);
 assert.match(msg('2027-03-14T08:00:00Z'),/Closed/);
 assert.match(msg('2027-11-07T06:30:00Z'),/Open now/);
 assert.match(msg('2027-11-07T07:30:00Z'),/Open now/);
 assert.match(msg('2027-11-07T09:00:00Z'),/Closed/);
});
test('closed service date preserves prior night and skips to next custom period',()=>{
 const exceptions=[override('2026-12-07','closed'),override('2026-12-08','custom','18:00','23:00')];
 assert.match(msg('2026-12-07T07:00:00Z',exceptions),/Open now · Closes today at 3 AM/);
 assert.match(msg('2026-12-07T09:00:00Z',exceptions),/Closed · Opens tomorrow at 6 PM/);
 assert.match(msg('2026-12-09T00:00:00Z',exceptions),/Open now · Closes today at 11 PM/);
 assert.match(msg('2026-12-09T05:00:00Z',exceptions),/Closed · Opens tomorrow at 4 PM/);
});
test('overlapping custom shift merges with previous service, no false closing',()=>{
 const exceptions=[override('2026-12-07','custom','02:00','10:00')];
 assert.match(msg('2026-12-07T08:30:00Z',exceptions),/Open now · Closes today at 10 AM/);
});
test('special hours calendar uses Central dates, filters past/far future',()=>{
 assert.equal(upcomingHoursDate('2026-12-06',new Date('2026-12-07T01:00:00Z')),true);
 assert.equal(upcomingHoursDate('2026-12-05',new Date('2026-12-07T01:00:00Z')),false);
 assert.equal(upcomingHoursDate('2027-02-01',new Date('2026-12-07T01:00:00Z')),false);
});
const header='date,status,open,close,note,published\n';
const hoursCsv=header+'2026-12-25,closed,,,Christmas,TRUE\n2026-12-26,custom,18:00,01:00,Special,TRUE\n2026-12-27,closed,,,Draft,FALSE\n';
test('hours schema validates dates, duplicate dates, closed times, DST and published-only',()=>{
 assert.equal(mapHours(parseCsv(hoursCsv,'Hours')).length,2);
 for(const row of ['2026-02-30,closed,,,,TRUE','2026-12-25,closed,12:00,,,TRUE','2026-12-25,custom,18:00,18:00,,TRUE','2027-03-14,custom,02:30,03:30,,TRUE','2027-11-07,custom,01:30,03:00,,TRUE','2026-12-25,unknown,,,,TRUE']){
  assert.throws(()=>mapHours(parseCsv(header+row+'\n','Hours')));
 }
 assert.throws(()=>mapHours(parseCsv(hoursCsv+'2026-12-25,closed,,,,TRUE\n','Hours')),/Duplicate/);
});
test('legacy snapshot accepted without hours feed; new snapshot binds hours, rejects stale and missing feed',async()=>{
 const menu='id,name,category,published\nx,QA,Classic,TRUE\n';
 const url='https://docs.google.com/spreadsheets/d/e/synthetic/pub?output=csv';
 const hash=x=>createHash('sha256').update(x).digest('hex');
 const rows={Cocktails:parseCsv(menu,'Cocktails')};
 const old=ibManifest(rows,hash),next=ibManifest({...rows,Hours:parseCsv(hoursCsv,'Hours')},hash);
 assert.equal(Object.keys(ibCheckManifest(old)).length,3);
 assert.equal(Object.keys(ibCheckManifest(next)).length,4);
 assert.equal(ibSameManifest(old,next),false);
 const loader=async(_,kind)=>kind==='Hours'?hoursCsv:menu;
 const base={MENU_CSV_URL:url};
 const legacy=await prepareContent({...base,CMS_RELEASE_SNAPSHOT:JSON.stringify(old)},loader);
 assert.equal(legacy.find(x=>x[0]==='hours.generated.json')[1].source,'none');
 const valid=await prepareContent({...base,HOURS_CSV_URL:url,CMS_RELEASE_SNAPSHOT:JSON.stringify(next)},loader);
 assert.equal(valid.find(x=>x[0]==='hours.generated.json')[1].items.length,2);
 await assert.rejects(prepareContent({...base,HOURS_CSV_URL:url,CMS_RELEASE_SNAPSHOT:JSON.stringify(old)},loader),/Hours snapshot\/feed mismatch/);
 await assert.rejects(prepareContent({...base,CMS_RELEASE_SNAPSHOT:JSON.stringify(next)},loader),/Hours snapshot\/feed mismatch/);
 await assert.rejects(prepareContent({...base,HOURS_CSV_URL:url,CMS_RELEASE_SNAPSHOT:JSON.stringify(next)},async(_,kind)=>kind==='Hours'?hoursCsv.replace('Christmas','New note'):menu),/snapshot does not match/);
});
