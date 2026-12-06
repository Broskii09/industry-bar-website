/**
 * PRIVATE standalone Apps Script project; never share with workbook editors.
 * Include cms-release-contract.gs + cms-sheet-adapter.gs. No install or trigger on load.
 * Script Properties: WORKBOOK_ID, GITHUB_TOKEN, ENABLE_TEST_RELEASES=true
 * Only trusted editors may submit requests. GitHub token: repository-specific Actions write.
 */
const IB_REPO='Broskii09/industry-bar-website';
const IB_ACTIVE='IB_ACTIVE_REQUEST_V1';
const IB_LAST='IB_LAST_SUCCESSFUL_PUBLISH_V1';
const IB_SEEN='IB_LAST_HANDLED_REQUEST_V1';
const IB_MAX_AGE=30*60*1000;
function ibWorkerConfig(){
 const props=PropertiesService.getScriptProperties();
 const id=props.getProperty('WORKBOOK_ID'),token=props.getProperty('GITHUB_TOKEN');
 if(!id||!token)throw Error('Private worker configuration incomplete');
 return {props,id,token,enabled:props.getProperty('ENABLE_TEST_RELEASES')==='true'};
}
function ibGithub(config,path,method='get',payload=null){
 const options={method,headers:{Authorization:'Bearer '+config.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},muteHttpExceptions:true,followRedirects:false};
 if(payload){options.contentType='application/json';options.payload=JSON.stringify(payload);}
 const r=UrlFetchApp.fetch('https://api.github.com/repos/'+IB_REPO+path,options);
 const code=r.getResponseCode();
 if(code<200||code>=300)throw Error('GitHub API HTTP '+code);
 const body=r.getContentText();
 return body?JSON.parse(body):null;
}
function ibWorkflow(mode){if(mode==='validate')return 'content-validation.yml';if(mode==='publish')return 'pages.yml';throw Error('Invalid release mode');}
function ibRunTitle(id){return 'Industry Bar CMS '+id;}
function ibFindRun(c,a){
 if(a.runId){
  const r=ibGithub(c,'/actions/runs/'+a.runId);
  if(r.display_title!==ibRunTitle(a.id)||r.head_branch!=='main'||r.event!=='workflow_dispatch')throw Error('Run identity mismatch');
  return r;
 }
 const data=ibGithub(c,'/actions/workflows/'+ibWorkflow(a.mode)+'/runs?branch=main&event=workflow_dispatch&per_page=100');
 const runs=(data.workflow_runs||[]).filter(r=>r.display_title===ibRunTitle(a.id)&&r.head_branch==='main'&&r.event==='workflow_dispatch');
 if(runs.length>1)throw Error('Duplicate workflow runs require maintainer review');
 return runs[0]||null;
}
function ibRunUrl(id){return 'https://github.com/'+IB_REPO+'/actions/runs/'+id;}
function ibFinish(c,s,a,status,message,url=''){
 // Persist duplicate protection before clearing active state.
 if(status==='SUCCESS'&&a.mode==='publish')c.props.setProperty(IB_LAST,JSON.stringify(a.snapshot));
 c.props.setProperty(IB_SEEN,a.id);
 ibStatus(s,a.id,status,message,url);
 c.props.deleteProperty(IB_ACTIVE);
}
function ibPoll(c,s,a){
 const run=ibFindRun(c,a);
 if(!run){
  if(Date.now()-a.started>IB_MAX_AGE)ibStatus(s,a.id,'UNKNOWN','Dispatch outcome not confirmed. Maintainer must reconcile Actions before clearing the request.');
  return;
 }
 if(!Number.isSafeInteger(run.id)||run.id<=0)throw Error('Invalid run identifier');
 a.runId=run.id;c.props.setProperty(IB_ACTIVE,JSON.stringify(a));
 const url=ibRunUrl(run.id);
 if(run.status!=='completed'){ibStatus(s,a.id,'RUNNING','GitHub workflow '+run.status+'; not yet verified.',url);return;}
 if(run.conclusion==='success')ibFinish(c,s,a,'SUCCESS',a.mode==='publish'?'TEST published and hosted cocktail data verified.':'CSV snapshot validated; no deployment.',url);
 else ibFinish(c,s,a,'FAILED','Workflow concluded '+run.conclusion+'. Check the run: failure before deployment preserves the prior site; a post-deploy verification failure may require recovery.',url);
}
function ibProcessRequest(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
 try{
  const c=ibWorkerConfig(),ss=SpreadsheetApp.openById(c.id),s=ibControl(ss);
  const pending=c.props.getProperty(IB_ACTIVE);
  if(pending){try{ibPoll(c,s,JSON.parse(pending));}catch(e){const a=JSON.parse(pending);ibStatus(s,a.id,'UNKNOWN','Status check failed; worker will reconcile the same request, not dispatch again.');}return;}
  const [id,mode,created,snapshot,status]=ibReadRequest(s);
  if(status!=='QUEUED')return;
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)||!['validate','publish'].includes(mode)||!Number.isFinite(Date.parse(created))||Date.now()-Date.parse(created)>IB_MAX_AGE||Date.parse(created)>Date.now()+60000){
   ibStatus(s,id,'FAILED','Invalid or stale request. Submit a new request.');return;
  }
  if(c.props.getProperty(IB_SEEN)===id){ibStatus(s,id,'FAILED','Request already handled.');return;}
  if(mode==='publish'&&!c.enabled){ibStatus(s,id,'FAILED','TEST publishing disabled by maintainer.');return;}
  let expected;
  try{
   expected=ibCheckManifest(JSON.parse(snapshot));
   if(!ibSameManifest(expected,ibWorkbookManifest(ss)))throw Error('Content changed after approval. Submit again.');
  }catch(e){ibStatus(s,id,'FAILED','Snapshot invalid or content changed after approval. Submit again.');return;}
  const last=c.props.getProperty(IB_LAST);
  if(mode==='publish'&&last&&ibSameManifest(expected,JSON.parse(last))){ibFinish(c,s,{id,mode,snapshot:expected},'UNCHANGED','Identical snapshot previously verified by this worker; no new deployment or hosted check performed.');return;}
  // Persist before dispatch. A timeout/ambiguous response is never automatically retried.
  const a={id,mode,snapshot:expected,started:Date.now()};
  c.props.setProperty(IB_ACTIVE,JSON.stringify(a));
  ibStatus(s,id,'DISPATCHING','Sending authorized request to GitHub.');
  try{
   const response=ibGithub(c,'/actions/workflows/'+ibWorkflow(mode)+'/dispatches','post',{ref:'main',inputs:{request_id:id,snapshot:JSON.stringify(expected)}});
   if(response&&Number.isSafeInteger(response.workflow_run_id)&&response.workflow_run_id>0){a.runId=response.workflow_run_id;c.props.setProperty(IB_ACTIVE,JSON.stringify(a));}
   ibStatus(s,id,'RUNNING','Dispatch accepted; awaiting verified workflow result.');
  }catch(e){ibStatus(s,id,'UNKNOWN','Dispatch response uncertain or rejected. Worker will look for the exact run; never automatically retries.');}
 }finally{lock.releaseLock();}
}
function ibInstallWorkerTrigger(){
 const c=ibWorkerConfig();
 ibControl(SpreadsheetApp.openById(c.id));
 if(ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='ibProcessRequest'))throw Error('Worker trigger already installed.');
 ScriptApp.newTrigger('ibProcessRequest').timeBased().everyMinutes(1).create();
}
function ibStopWorkerTrigger(){ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='ibProcessRequest').forEach(t=>ScriptApp.deleteTrigger(t));}
