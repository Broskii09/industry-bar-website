/** Owner workbook setup. Bound to a NEW blank workbook only. No network, token, publishing or triggers. */
const IB_PHOTOS=['bar-social','cheers-detail','cocktail-citrus','cocktail-copper','cocktail-coupe','cocktail-red','darts-throw','darts-wide','group-toast','pool-action','pool-detail','pool-friends','pool-together','team-bar'];
const IB_TABS={
 Cocktails:['id','name','category','ingredients','description','price','image','featured','published','sort_order','available_from','available_until'],
 Food:['id','name','category','description','price','published','sort_order'],
 Events:['slug','title','description','start_at','end_at','published','start_local','end_local','image']
};
const IB_NOTES={
 id:'Stable unique identifier. Keep it when editing an item.',name:'Actual menu item name.',category:'Use consistent categories; suggested dropdown values are optional.',
 ingredients:'Public ingredients, not private recipe details.',description:'Approved public description. No confidential notes.',price:'Public display price, e.g. $12. Leave blank if not listed.',
 image:'Optional approved photo key; no external URL.',featured:'Check to feature on homepage (first three published featured items in display order).',
 published:'Check only when ready for website release. Unchecked rows are still visible in a published CSV.',
 sort_order:'Optional whole number 0–999999; smaller values first. Blank uses sheet order after numbered rows.',
 available_from:'Optional first available date (YYYY-MM-DD) in Evansville Central time. Blank = no start restriction.',
 available_until:'Optional last available date (YYYY-MM-DD), inclusive through local midnight. Blank = no expiration. Published must also be checked.',
 slug:'Stable lowercase URL key, words separated by hyphens.',title:'Actual event title.',
 start_at:'Optional explicit ISO timestamp with UTC offset, e.g. 2027-01-15T19:00:00-06:00. Use this OR start_local.',
 end_at:'Optional explicit end timestamp. Use this OR end_local.',
 start_local:'Evansville local time as YYYY-MM-DD HH:mm (24-hour). Leave start_at blank.',
 end_local:'Optional local end date/time, including next day after midnight. Leave end_at blank.'
};
function onOpen(){
 SpreadsheetApp.getUi().createMenu('Industry Bar').addItem('Initialize NEW blank workbook','initializeIndustryBarWorkbook').addItem('Check published rows','checkIndustryBarRows').addToUi();
}
function initializeIndustryBarWorkbook(){
 const ss=SpreadsheetApp.getActiveSpreadsheet(),ui=SpreadsheetApp.getUi();
 const sheets=ss.getSheets();
 if(sheets.length!==1||sheets[0].getLastRow()>0)throw new Error('Safety stop: use a NEW empty spreadsheet with a single blank tab. Existing workbooks are not modified.');
 if(ui.alert('Initialize template','Create three content tabs and instructions in this empty workbook? Nothing will be published.',ui.ButtonSet.YES_NO)!==ui.Button.YES)return;
 const lock=LockService.getDocumentLock();
 if(!lock||!lock.tryLock(5000))throw new Error('Workbook is busy. Try again.');
 try{
  if(ss.getSheets().length!==1||ss.getSheets()[0].getLastRow()>0)throw new Error('Workbook is no longer empty.');
  ss.setSpreadsheetTimeZone('America/Chicago');
  const readme=ss.getSheets()[0];readme.setName('Start here');
  const instructions=[
   ['INDUSTRY BAR','Website content workbook — not connected or published'],
   ['1. Edit','Add public-safe content in Cocktails, Food or Events. Keep IDs stable.'],
   ['2. Organize','Use category, sort_order and featured. Do not rename the machine-readable headers.'],
   ['3. Approve rows','Check published only when content is ready. Unchecked rows are not confidential.'],
   ['4. Check','Industry Bar > Check published rows is a preliminary local check. Maintainer runs full CSV validation before release.'],
   ['5. Release','Contact the website maintainer. This workbook cannot deploy the website.'],
   ['Event times','Use start_local/end_local as YYYY-MM-DD HH:mm, Evansville time. For DST ambiguity, maintainer can use explicit ISO offsets.'],
   ['Public data only','Published CSVs can expose ALL rows, including unchecked rows. Keep private notes, costs, staff details and credentials elsewhere.'],
   ['Photos','Choose approved asset keys; request new photography through the maintainer. A photo key is not an upload.'],
   ['Hours','Weekly hours remain in the approved website data. Ask maintainer for temporary or permanent changes.'],
   ['Important','Use File > Share > Publish to web only after authorization. Publish individual content tabs, never the whole workbook.']
  ];
  readme.getRange(1,1,instructions.length,2).setValues(instructions).setWrap(true).setVerticalAlignment('middle');
  readme.getRange(1,1,1,2).setBackground('#0B172E').setFontColor('#F2E5D7').setFontWeight('bold');
  readme.getRange(2,1,instructions.length-1,1).setBackground('#F2E5D7').setFontWeight('bold');
  readme.setColumnWidth(1,185);readme.setColumnWidth(2,650);readme.setRowHeights(1,instructions.length,54);readme.setFrozenRows(1);
  for(const [name,headers] of Object.entries(IB_TABS)){
   const sheet=ss.insertSheet(name);
   const rows=250,cols=headers.length;
   if(sheet.getMaxRows()<rows+1)sheet.insertRowsAfter(sheet.getMaxRows(),rows+1-sheet.getMaxRows());
   const all=sheet.getRange(1,1,rows+1,cols);
   all.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY);
   all.setVerticalAlignment('middle').setWrap(true);
   const header=sheet.getRange(1,1,1,cols);
   header.setValues([headers]).setNotes([headers.map(h=>IB_NOTES[h]||'')]).setBackground('#0B172E').setFontColor('#F2E5D7').setFontWeight('bold');
   sheet.setFrozenRows(1);sheet.setRowHeight(1,38);all.createFilter();
   headers.forEach((field,i)=>{
    const col=i+1,range=sheet.getRange(2,col,rows,1);
    sheet.setColumnWidth(col,field==='description'?340:field==='ingredients'?260:field==='name'||field==='title'?210:field.includes('_local')||field.includes('_at')?205:field==='published'||field==='featured'?100:field==='sort_order'?115:150);
    range.setNumberFormat('@');
    if(field==='published'||field==='featured'){
     range.setNumberFormat('General').insertCheckboxes();
    }else if(field==='image'){
     range.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(IB_PHOTOS,true).setAllowInvalid(false).setHelpText('Choose an existing photo key or leave blank.').build());
    }else if(field==='category'){
     const suggestions=name==='Food'?['Snacks','Food']:['Refreshing','Spirit-forward','Seasonal','Classic','Other'];
     range.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(suggestions,true).setAllowInvalid(true).setHelpText('Suggestions only; use approved, consistent category names.').build());
    }else if(field==='available_from'||field==='available_until'){
     range.setNumberFormat('yyyy-mm-dd').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).setHelpText('Optional valid date; leave blank for no restriction.').build());
    }else if(field==='sort_order'){
     range.setNumberFormat('0').setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(0,999999).setAllowInvalid(false).setHelpText('Use whole numbers; smaller values appear first.').build());
    }
   });
   sheet.setTabColor(name==='Cocktails'?'#CF7629':name==='Food'?'#586378':'#0B172E');
  }
  ss.setActiveSheet(readme);
  ui.alert('Template ready. No data was published and no release trigger was installed.');
 }finally{lock.releaseLock();}
}
function checkIndustryBarRows(){
 const ss=SpreadsheetApp.getActiveSpreadsheet(),errors=[];let published=0;
 for(const [name,headers] of Object.entries(IB_TABS)){
  const sheet=ss.getSheetByName(name);
  if(!sheet){errors.push(name+': missing tab');continue;}
  const actual=sheet.getRange(1,1,1,headers.length).getDisplayValues()[0];
  if(actual.join('|')!==headers.join('|')){errors.push(name+': headers changed');continue;}
  const n=sheet.getLastRow()-1;if(n<=0)continue;
  const data=sheet.getRange(2,1,n,headers.length).getDisplayValues();
  const seen=new Set();
  data.forEach((row,i)=>{
   const v=Object.fromEntries(headers.map((h,j)=>[h,String(row[j]).trim()]));
   const issue=message=>errors.push(name+' row '+(i+2)+': '+message);
   const flag=v.published.toLowerCase();
   if(!['','true','false','yes','no','y','n','1','0','published','unpublished','draft'].includes(flag)){issue('Use the published checkbox.');return;}
   if(!['true','yes','y','1','published'].includes(flag))return;
   published++;
   const id=name==='Events'?v.slug:v.id;
   for(const key of (name==='Events'?['slug','title','description']:name==='Cocktails'?['id','name','category']:['id','name']))if(!v[key])issue('Missing '+key);
   if(id&&seen.has(id.toLowerCase()))issue('Duplicate identifier.');seen.add(id.toLowerCase());
   if(v.image&&!IB_PHOTOS.includes(v.image))issue('Unknown image key.');
   if(v.sort_order&&!/^\d+$/.test(v.sort_order))issue('sort_order must be a whole number.');
   if(name==='Cocktails'){
    for(const field of ['available_from','available_until'])if(v[field]&&!/^\d{4}-\d{2}-\d{2}$/.test(v[field]))issue(field+' must use YYYY-MM-DD.');
    if(v.available_from&&v.available_until&&v.available_until<v.available_from)issue('available_until precedes available_from.');
   }
   if(name==='Events'){
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.slug))issue('Use a lowercase hyphenated slug.');
    if(!v.start_local&&!v.start_at)issue('Missing start time.');
    for(const key of ['start','end']){
     if(v[key+'_local']&&v[key+'_at'])issue('Use only one '+key+' time field.');
     if(v[key+'_local']&&!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(v[key+'_local']))issue('Invalid local '+key+' format.');
     if(v[key+'_at']&&!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(v[key+'_at']))issue('Invalid explicit '+key+' format.');
    }
   }
  });
 }
 SpreadsheetApp.getUi().alert(errors.length?'Preliminary check: '+errors.length+' issue(s)\n\n'+errors.slice(0,25).join('\n')+(errors.length>25?'\nMore issues not shown.':''):'Preliminary check passed: '+published+' published row(s).\nFull CSV validation is still required. No release was triggered.');
}
