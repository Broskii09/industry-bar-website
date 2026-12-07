// Shared release snapshot contract. Keep byte-identical between .gs and .mjs.
const IB_RELEASE_FIELDS={
 Cocktails:['id','name','category','ingredients','description','price','image','featured','published','sort_order','available_from','available_until'],
 Food:['id','name','category','description','price','published','sort_order'],
 Events:['slug','title','description','start_at','end_at','start_local','end_local','image','published'],
 Hours:['date','status','open','close','note','published']
};
const IB_RELEASE_REQUIRED={Cocktails:['id','name','category','published'],Food:['id','name','published'],Events:['slug','title','description','published'],Hours:['date','status','open','close','note','published']};
function ibClean(value){return String(value??'').replace(/\r\n?/g,'\n').trim();}
function ibFlag(value){
 const v=ibClean(value).toLowerCase();
 if(['true','yes','y','1','published'].includes(v))return true;
 if(['','false','no','n','0','unpublished','draft'].includes(v))return false;
 throw Error('Invalid checkbox flag');
}
function ibCanonical(kind,rows){
 const fields=IB_RELEASE_FIELDS[kind];
 if(!fields)throw Error('Unknown content type');
 const result=[];
 for(const row of rows){
  if(!ibFlag(row.published))continue;
  result.push(fields.map(key=>key==='published'?'TRUE':key==='featured'?(ibFlag(row[key])?'TRUE':'FALSE'):ibClean(row[key])));
 }
 return result;
}
function ibMatrixRows(kind,matrix){
 if(!matrix.length||matrix.length>5001)throw Error(kind+': invalid row count');
 const fields=IB_RELEASE_FIELDS[kind];
 const headers=matrix[0].map(x=>ibClean(x).toLowerCase());
 if(new Set(headers).size!==headers.length||headers.some(x=>!fields.includes(x))||IB_RELEASE_REQUIRED[kind].some(x=>!headers.includes(x)))throw Error(kind+': missing, duplicate or unsupported header');
 if(kind==='Events'&&!headers.includes('start_at')&&!headers.includes('start_local'))throw Error('Events: start time column required');
 return matrix.slice(1).map((r,i)=>{
  if(r.length!==headers.length)throw Error(kind+' row '+(i+2)+': field count mismatch');
  return Object.fromEntries(headers.map((h,j)=>[h,r[j]]));
 });
}
function ibManifest(rowsByKind,hash){
 return Object.fromEntries(Object.keys(IB_RELEASE_FIELDS).filter(kind=>kind!=='Hours'||Object.prototype.hasOwnProperty.call(rowsByKind,'Hours')).map(kind=>{
  const rows=ibCanonical(kind,rowsByKind[kind]||[]);
  return [kind,{count:rows.length,hash:hash(JSON.stringify(rows))}];
 }));
}
function ibCheckManifest(manifest){
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))throw Error('Invalid release snapshot');
 const kinds=Object.keys(IB_RELEASE_FIELDS).filter(k=>k!=='Hours'||Object.prototype.hasOwnProperty.call(manifest,'Hours'));
 if(Object.keys(manifest).length!==kinds.length)throw Error('Invalid release snapshot');
 for(const kind of kinds){
  const v=manifest[kind];
  if(!v||Object.keys(v).length!==2||!Number.isInteger(v.count)||v.count<0||v.count>5000||!(/^[a-f0-9]{64}$/).test(v.hash))throw Error('Invalid release snapshot for '+kind);
 }
 return manifest;
}
function ibSameManifest(a,b){
 ibCheckManifest(a);ibCheckManifest(b);
 return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>b[k]&&a[k].count===b[k].count&&a[k].hash===b[k].hash);
}

export {IB_RELEASE_FIELDS,ibCanonical,ibMatrixRows,ibManifest,ibCheckManifest,ibSameManifest};
