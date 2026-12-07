// Shared workbook adapter. No credentials, networking or trigger creation.
const IB_CONTROL='Website Release';
const IB_CONTROL_HEADERS=['request_id','mode','requested_at','snapshot','status','updated_at','workflow_url','message'];
function ibSheetHash(text){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text,Utilities.Charset.UTF_8).map(b=>(b&255).toString(16).padStart(2,'0')).join('');}
function ibWorkbookManifest(ss){
 const rows={};
 for(const kind of Object.keys(IB_RELEASE_FIELDS)){
  const s=ss.getSheetByName(kind);
  if(!s&&kind==='Hours')continue; // legacy workbook before coordinated Hours activation
  if(!s)throw Error(kind+': missing content tab');
  if(s.getLastRow()>5001||s.getLastColumn()>IB_RELEASE_FIELDS[kind].length)throw Error(kind+': sheet exceeds supported bounds');
  rows[kind]=ibMatrixRows(kind,s.getDataRange().getDisplayValues());
 }
 return ibManifest(rows,ibSheetHash);
}
function ibControl(ss){
 const s=ss.getSheetByName(IB_CONTROL);
 if(!s||s.getRange(1,1,1,8).getDisplayValues()[0].join('|')!==IB_CONTROL_HEADERS.join('|'))throw Error('Website Release control tab missing or invalid; contact maintainer');
 return s;
}
function ibReadRequest(s){return s.getRange(2,1,1,8).getDisplayValues()[0];}
function ibStatus(s,id,status,message,url=''){
 if(ibReadRequest(s)[0]!==id)return false;
 s.getRange(2,5,1,4).setValues([[status,new Date().toISOString(),url,message]]);
 return true;
}
