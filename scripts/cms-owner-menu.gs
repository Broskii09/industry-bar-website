/**
 * BOUND workbook project. Paste alongside cms-release-contract.gs and cms-sheet-adapter.gs.
 * No token, external requests, automatic edit triggers or deployment rights here.
 * If an onOpen already exists, call ibAddReleaseMenu() from it instead of replacing it.
 */
function onOpen(){ibAddReleaseMenu();}
function ibAddReleaseMenu(){SpreadsheetApp.getUi().createMenu('Website Release').addItem('Validate website content','ibRequestValidation').addItem('Publish website changes (TEST)','ibRequestPublish').addItem('View release status','ibShowReleaseStatus').addToUi();}
function ibRequestValidation(){ibQueue('validate');}
function ibRequestPublish(){ibQueue('publish');}
function ibShowReleaseStatus(){const ss=SpreadsheetApp.getActiveSpreadsheet();ss.setActiveSheet(ibControl(ss));}
function ibQueue(mode){
 const ss=SpreadsheetApp.getActiveSpreadsheet(),ui=SpreadsheetApp.getUi();
 // Confirm exact content; after the dialog closes, recompute under a lock.
 const manifest=ibWorkbookManifest(ss);
 const summary=Object.entries(manifest).map(([k,v])=>k+': '+v.count).join('\n');
 const prompt=mode==='publish'?'Request publication of this exact approved snapshot to the public TEST site?':'Request read-only validation of this exact approved snapshot?';
 if(ui.alert('Website '+mode,prompt+'\n\n'+summary+'\n\nOnly public-safe content belongs in published tabs.',ui.ButtonSet.YES_NO)!==ui.Button.YES)return;
 const lock=LockService.getDocumentLock();
 if(!lock||!lock.tryLock(5000))throw Error('Another request is being submitted. Try again.');
 try{
  const s=ibControl(ss),previous=ibReadRequest(s);
  if(['QUEUED','DISPATCHING','RUNNING','UNKNOWN'].includes(previous[4]))throw Error('A request is active or needs maintainer reconciliation. Do not submit another.');
  const next=ibWorkbookManifest(ss);
  if(!ibSameManifest(manifest,next))throw Error('Content changed during confirmation. Review and submit again.');
  s.getRange(2,1,1,8).setValues([[Utilities.getUuid(),mode,new Date().toISOString(),JSON.stringify(next),'QUEUED',new Date().toISOString(),'','Waiting for private publishing worker; no deployment yet.']]);
  SpreadsheetApp.flush();ss.setActiveSheet(s);
 }finally{lock.releaseLock();}
}
