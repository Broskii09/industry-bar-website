/** Build-time import of public CSV exports. No credentials or sheet URLs in diagnostics. */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {createHash} from 'node:crypto';
import {ibManifest,ibCheckManifest,ibSameManifest} from './cms-release-contract.mjs';

export const IMAGE_SLUGS = Object.freeze(['bar-social','cheers-detail','cocktail-citrus','cocktail-copper','cocktail-coupe','cocktail-red','darts-throw','darts-wide','group-toast','pool-action','pool-detail','pool-friends','pool-together','team-bar']);
const photos = new Set(IMAGE_SLUGS);
const normalize = v => String(v ?? '').trim();
const ROW = Symbol('CSV row');
const MAX_BYTES=2*1024*1024;
const MAX_ROWS=5000;
const schemas = {
  Cocktails:{required:['id','name','category','published'],allowed:['id','name','category','ingredients','description','price','image','featured','published','sort_order','available_from','available_until']},
  Food:{required:['id','name','published'],allowed:['id','name','category','description','price','published','sort_order']},
  Events:{required:['slug','title','description','published'],allowed:['slug','title','description','start_at','end_at','start_local','end_local','image','published']},
  Hours:{required:['date','status','open','close','note','published'],allowed:['date','status','open','close','note','published']}
};
const fail = (row, message) => {throw new Error('Row '+row+': '+message);};
const required = (value,name,row) => normalize(value) || fail(row,'Missing '+name);
const bool = (value,name,row) => {
  const v=normalize(value).toLowerCase();
  if(['true','yes','y','1','published'].includes(v))return true;
  if(['','false','no','n','0','unpublished','draft'].includes(v))return false;
  fail(row,'Invalid '+name+' flag; use TRUE or FALSE');
};
const order = (value,row) => {
  const v=normalize(value);
  if(!v)return null;
  if(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v))||Number(v)>999999)fail(row,'sort_order must be a whole number from 0 to 999999');
  return Number(v);
};
const sortItems = items => items.sort((a,b)=>(a.sort_order??Infinity)-(b.sort_order??Infinity));
const imageKey = (value,row,fallback=null) => {
  const key=normalize(value);
  if(key&&!photos.has(key))fail(row,'Unknown image slug; choose an approved image key');
  return key||fallback;
};
const unique = (set,id,row,label) => {
  const key=id.toLowerCase();
  if(set.has(key))fail(row,'Duplicate '+label+': '+id);
  set.add(key);
};
function text(value,name,row,max,needed=false){
  const v=needed?required(value,name,row):normalize(value);
  if(v.length>max)fail(row,name+' exceeds '+max+' characters');
  return v;
}

// Strict CSV parser: quoted commas/newlines, escaped quotes, physical source rows.
export function parseCsv(csv,kind) {
  if(typeof csv!=='string'||Buffer.byteLength(csv)>MAX_BYTES)throw new Error('CSV exceeds 2 MiB or is not text');
  csv=csv.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const records=[];let fields=[],field='',state='start',line=1,rowStart=1;
  const pushField=()=>{fields.push(field);field='';state='start';};
  const pushRecord=()=>{pushField();records.push({fields,row:rowStart});fields=[];if(records.length>MAX_ROWS+1)throw new Error('CSV exceeds '+MAX_ROWS+' data rows');};
  for(let i=0;i<csv.length;i++){
    const ch=csv[i];
    if(state==='quoted'){
      if(ch==='"'){
        if(csv[i+1]==='"'){field+='"';i++;}
        else state='closed';
      }else{field+=ch;if(ch==='\n')line++;}
      continue;
    }
    if(ch===','){pushField();continue;}
    if(ch==='\n'){pushRecord();line++;rowStart=line;continue;}
    if(state==='closed')fail(line,'Unexpected character after closing quote');
    if(ch==='"'){
      if(state!=='start')fail(line,'Quote inside unquoted field');
      state='quoted';
    }else{field+=ch;state='plain';}
  }
  if(state==='quoted')fail(rowStart,'Unclosed quote in CSV');
  if(field||fields.length||state!=='start')pushRecord();
  const headers=(records.shift()?.fields||[]).map(v=>v.trim().toLowerCase());
  if(!headers.length||headers.some(h=>!h))throw new Error('CSV missing or blank header');
  if(new Set(headers).size!==headers.length)throw new Error('Duplicate CSV headers');
  if(kind){
    const schema=schemas[kind];
    if(!schema)throw new Error('Unknown sheet type');
    const missing=schema.required.filter(h=>!headers.includes(h));
    if(kind==='Events'&&!headers.includes('start_at')&&!headers.includes('start_local'))missing.push('start_at or start_local');
    if(missing.length)throw new Error('Missing CSV column(s): '+missing.join(', '));
    const unknown=headers.filter(h=>!schema.allowed.includes(h));
    if(unknown.length)throw new Error('Unrecognized CSV column(s): '+unknown.join(', '));
  }
  return records.filter(record=>record.fields.some(v=>v.trim())).map(({fields,row})=>{
    if(fields.length!==headers.length)fail(row,'CSV has '+fields.length+' fields; expected '+headers.length);
    const entry=Object.fromEntries(headers.map((key,i)=>[key,fields[i]]));
    Object.defineProperty(entry,ROW,{value:row});
    return entry;
  });
}
function publishedRows(rows,mapper){
  const items=[];
  rows.forEach((entry,index)=>{
    const row=entry[ROW]??index+2;
    if(bool(entry.published,'published',row))items.push(mapper(entry,row));
  });
  return items;
}
function availabilityDate(value,field,row){
  const v=normalize(value);
  if(!v)return null;
  const match=v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!match||!validWall([...match.slice(1).map(Number),0,0,0]))fail(row,field+' must be a valid YYYY-MM-DD calendar date');
  return v;
}
export function mapMenu(rows){
  const ids=new Set();
  return sortItems(publishedRows(rows,(r,n)=>{
    const id=text(r.id,'id',n,100,true);unique(ids,id,n,'menu id');
    const available_from=availabilityDate(r.available_from,'available_from',n);
    const available_until=availabilityDate(r.available_until,'available_until',n);
    if(available_from&&available_until&&available_until<available_from)fail(n,'available_until must not precede available_from');
    return {id,name:text(r.name,'name',n,100,true),category:text(r.category,'category',n,60,true),
      ingredients:text(r.ingredients,'ingredients',n,500),description:text(r.description,'description',n,1000),
      price:text(r.price,'price',n,40)||null,image:imageKey(r.image,n),
      featured:bool(r.featured,'featured',n),published:true,sort_order:order(r.sort_order,n),available_from,available_until};
  }));
}
export function mapFood(rows){
  const ids=new Set();
  return sortItems(publishedRows(rows,(r,n)=>{
    const id=text(r.id,'id',n,100,true);unique(ids,id,n,'food id');
    return {id,name:text(r.name,'name',n,100,true),category:text(r.category,'category',n,60),
      description:text(r.description,'description',n,1000),price:text(r.price,'price',n,40)||null,
      published:true,sort_order:order(r.sort_order,n)};
  }));
}
const localFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const wallParts=ms=>{
  const parts=Object.fromEntries(localFormatter.formatToParts(new Date(ms)).map(p=>[p.type,p.value]));
  return [parts.year,parts.month,parts.day,parts.hour,parts.minute,parts.second].map(Number);
};
const stamp=([y,m,d,h,mi,s])=>Date.UTC(y,m-1,d,h,mi,s);
function validWall(parts){
  const [y,m,d,h,mi,s]=parts;
  if(y<1900||y>9999||m<1||m>12||d<1||d>31||h>23||mi>59||s>59)return false;
  const date=new Date(stamp(parts));
  return date.getUTCFullYear()===y&&date.getUTCMonth()===m-1&&date.getUTCDate()===d;
}
export function localToIso(value,row=2,field='start_local'){
  const match=normalize(value).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if(!match)fail(row,field+' must be YYYY-MM-DD HH:mm in Evansville local time');
  const parts=match.slice(1).map(v=>Number(v??0));
  if(!validWall(parts))fail(row,'Invalid calendar date/time in '+field);
  const wall=stamp(parts);
  // Sample both sides of a DST boundary; round-trip every possible offset.
  const offsets=new Set([-86400000,0,86400000].map(delta=>stamp(wallParts(wall+delta))-(wall+delta)));
  const matches=[...offsets].map(offset=>wall-offset).filter(ms=>wallParts(ms).every((v,i)=>v===parts[i]));
  if(matches.length!==1)fail(row,field+(matches.length?' is ambiguous at the daylight-saving transition; use explicit timezone-qualified timestamp':' does not exist in Evansville local time (daylight-saving transition)'));
  return new Date(matches[0]).toISOString();
}
function explicitIso(value,row,field){
  const match=normalize(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})$/);
  if(!match||!validWall(match.slice(1,7).map(v=>Number(v??0)))||!Number.isFinite(Date.parse(value)))fail(row,'Invalid timezone-qualified '+field);
  const zone=match[7];
  if(zone!=='Z'&&(Number(zone.slice(1,3))>14||Number(zone.slice(4))>59||(Number(zone.slice(1,3))===14&&Number(zone.slice(4))!==0)))fail(row,'Invalid timezone-qualified '+field);
  return normalize(value);
}
function eventTime(row,kind,n,needed=false){
  const local=normalize(row[kind+'_local']),iso=normalize(row[kind+'_at']);
  if(local&&iso)fail(n,'Use either '+kind+'_local or '+kind+'_at, not both');
  if(local)return localToIso(local,n,kind+'_local');
  if(iso)return explicitIso(iso,n,kind+'_at');
  if(needed)fail(n,'Missing '+kind+'_local or '+kind+'_at');
  return null;
}
export function mapEvents(rows){
  const slugs=new Set();
  return publishedRows(rows,(r,n)=>{
    const slug=text(r.slug,'slug',n,100,true);
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))fail(n,'Invalid event slug; use lowercase words separated by hyphens');
    unique(slugs,slug,n,'event slug');
    const start_at=eventTime(r,'start',n,true),end_at=eventTime(r,'end',n);
    if(end_at&&Date.parse(end_at)<Date.parse(start_at))fail(n,'Event ends before start');
    return {slug,title:text(r.title,'title',n,120,true),description:text(r.description,'description',n,3000,true),
      start_at,end_at,image:imageKey(r.image,n),published:true};
  });
}
// A row overrides the service period beginning on its local date, not the previous night's tail.
export function mapHours(rows){
 const dates=new Set();
 return publishedRows(rows,(r,n)=>{
  const date=availabilityDate(r.date,'date',n);
  if(!date||date<'2000-01-01'||date>'2099-12-31')fail(n,'Hours date must be YYYY-MM-DD from 2000 through 2099');
  unique(dates,date,n,'hours date');
  const status=normalize(r.status).toLowerCase(),open=normalize(r.open),close=normalize(r.close);
  if(!['closed','custom'].includes(status))fail(n,'Hours status must be closed or custom');
  if(status==='closed'){
   if(open||close)fail(n,'Closed service dates must have blank opening and closing times');
  }else{
   if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(open)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(close)||open===close)fail(n,'Custom hours require distinct HH:mm opening and closing times');
   const endDate=close<open?new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10):date;
   localToIso(date+' '+open,n,'open');
   localToIso(endDate+' '+close,n,'close');
  }
  return {date,status,open:open||null,close:close||null,note:text(r.note,'note',n,160),published:true};
 }).sort((a,b)=>a.date.localeCompare(b.date));
}
export function validateCsvUrl(raw,redirect=false){
  let u;try{u=new URL(raw);}catch{throw new Error('Invalid CSV URL');}
  const host=u.hostname;
  const permitted=host==='docs.google.com'||(redirect&&host.endsWith('.googleusercontent.com'));
  if(u.protocol!=='https:'||!permitted||u.username||u.password||u.port||(!redirect&&!u.pathname.startsWith('/spreadsheets/')))throw new Error('CSV URL must be an HTTPS Google Sheets export');
  return u;
}
async function pull(raw){
  let url=validateCsvUrl(raw),response;
  const signal=AbortSignal.timeout(20000);
  for(let n=0;n<=4;n++){
    try{response=await fetch(url,{signal,redirect:'manual'});}catch{throw new Error('CSV fetch failed or timed out');}
    if(![301,302,303,307,308].includes(response.status))break;
    const next=response.headers.get('location');
    await response.body?.cancel();
    if(!next||n===4)throw new Error('Too many CSV redirects');
    url=validateCsvUrl(new URL(next,url).href,true);
  }
  if(!response?.ok)throw new Error('CSV request failed: HTTP '+response?.status);
  const type=response.headers.get('content-type')||'';
  if(/text\/html/i.test(type))throw new Error('CSV URL returned HTML; check published access');
  if(Number(response.headers.get('content-length'))>MAX_BYTES)throw new Error('CSV exceeds 2 MiB');
  const reader=response.body?.getReader();if(!reader)throw new Error('Empty CSV response');
  let bytes=0;const decoder=new TextDecoder();let result='';
  try{
    while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BYTES)throw new Error('CSV exceeds 2 MiB');result+=decoder.decode(value,{stream:true});}
    result+=decoder.decode();
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  if(result.trimStart().startsWith('<'))throw new Error('CSV URL returned HTML; check published access');
  return result;
}
const feeds=[
  ['Cocktails','MENU_CSV_URL','menu.generated.json',mapMenu],
  ['Food','FOOD_CSV_URL','food.generated.json',mapFood],
  ['Events','EVENTS_CSV_URL','events.generated.json',mapEvents],
  ['Hours','HOURS_CSV_URL','hours.generated.json',mapHours]
];
export async function prepareContent(env,loadCsv=pull,{requireMenu=false}={}){
  const production=env.SITE_MODE==='production';
  if((production||requireMenu)&&!env.MENU_CSV_URL)throw new Error('MENU_CSV_URL is required; refusing to validate or publish demo content');
  if(!production&&env.PUBLIC_ALLOW_INDEXING==='true')throw new Error('Preview mode cannot enable search indexing');
  const errors=[],prepared=[],snapshotRows={},generatedAt=new Date().toISOString();
  const expected=env.CMS_RELEASE_SNAPSHOT?ibCheckManifest(JSON.parse(env.CMS_RELEASE_SNAPSHOT)):null;
  if(expected&&!env.MENU_CSV_URL)throw Error('Approved release requires a connected cocktail feed');
  if(expected&&Boolean(expected.Hours)!==Boolean(env.HOURS_CSV_URL))throw Error('Hours snapshot/feed mismatch: complete coordinated Hours activation before submitting releases');
  for(const [kind,key,file,map] of feeds){
    if(!env[key]){
      const value=kind==='Cocktails'?JSON.parse(fs.readFileSync(new URL('../src/data/menu.demo.json',import.meta.url),'utf8')):{source:'none',generatedAt:null,items:[]};
      prepared.push([file,value]);continue;
    }
    try{
      validateCsvUrl(env[key]);
      const rows=parseCsv(await loadCsv(env[key],kind),kind);
      const items=map(rows);
      snapshotRows[kind]=rows;
      prepared.push([file,{source:'google-sheets',generatedAt,items}]);
    }catch(err){errors.push(kind+': '+err.message);}
  }
  if(errors.length)throw new Error(errors.join('\n'));
  if(expected){
    const actual=ibManifest(snapshotRows,text=>createHash('sha256').update(text,'utf8').digest('hex'));
    if(!ibSameManifest(expected,actual))throw Error('Approved snapshot does not match published CSV. Check Google publishing delay or changed content; submit a fresh request.');
    console.log('Approved release snapshot matched all configured CSV feeds.');
  }
  return prepared;
}
export function writePrepared(prepared,dir){
  const staged=[];
  try{
    for(const [file,value] of prepared){
      const target=path.join(dir,file),temp=target+'.tmp-'+process.pid;
      staged.push([temp,target]);
      fs.writeFileSync(temp,JSON.stringify(value,null,2)+'\n');
    }
    for(const [temp,target] of staged)fs.renameSync(temp,target);
  }finally{for(const [temp] of staged)fs.rmSync(temp,{force:true});}
}
async function main(){
  if(fs.existsSync('.env')&&typeof process.loadEnvFile==='function')process.loadEnvFile('.env');
  const check=process.argv.includes('--check');
  const prepared=await prepareContent(process.env,pull,{requireMenu:check});
  if(!check)writePrepared(prepared,path.resolve('src/data'));
  for(const [file,value] of prepared)console.log(file+': '+value.items.length+' row(s), source='+value.source);
  console.log(check?'Validation passed; no files written.':'Sheet sync complete.');
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)main().catch(err=>{console.error(err.message);process.exitCode=1;});
