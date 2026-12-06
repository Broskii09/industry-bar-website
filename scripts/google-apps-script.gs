/**
 * OPTIONAL legacy TEST rebuild integration. DISABLED by default.
 * Install ONLY in a separate, private standalone Apps Script project controlled
 * by the repository maintainer. Never put a GitHub token in a shared bound script.
 * Prefer manual validation and explicit maintainer release (see CONTENT_MANAGEMENT.md).
 * Updating this repository file does not update any previously installed script.
 */
const CONTENT_TABS = ['Cocktails','Food','Events'];
function industryBarOnEdit(e) {
  const props=PropertiesService.getScriptProperties();
  if(props.getProperty('ALLOW_TEST_DEPLOY')!=='true'||props.getProperty('AUTO_TEST_DEPLOY')!=='true')return;
  if(!e||!e.range||!CONTENT_TABS.includes(e.range.getSheet().getName()))return;
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(1000))return;
  try {
    ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='industryBarPublish').forEach(t=>ScriptApp.deleteTrigger(t));
    ScriptApp.newTrigger('industryBarPublish').timeBased().after(60*1000).create();
  } finally {lock.releaseLock();}
}
function industryBarPublish() {
  const props=PropertiesService.getScriptProperties();
  if(props.getProperty('ALLOW_TEST_DEPLOY')!=='true')throw new Error('TEST deployment is disabled. Obtain explicit release authorization first.');
  const owner=props.getProperty('GITHUB_OWNER'),repo=props.getProperty('GITHUB_REPO'),token=props.getProperty('GITHUB_TOKEN');
  if(owner!=='Broskii09'||repo!=='industry-bar-website'||!token)throw new Error('Configure the authorized Industry Bar repository and a restricted token in the PRIVATE script project.');
  const result=UrlFetchApp.fetch('https://api.github.com/repos/'+encodeURIComponent(owner)+'/'+encodeURIComponent(repo)+'/dispatches',{
    method:'post',contentType:'application/json',
    headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},
    payload:JSON.stringify({event_type:'industry-bar-sheet-updated'}),muteHttpExceptions:true
  });
  if(result.getResponseCode()!==204)throw new Error('GitHub dispatch failed: HTTP '+result.getResponseCode());
}
