/** Published service-day hours in Evansville Central time.
 * Close <= open is not a 24-hour shift: equal times are rejected on import.
 * An overnight shift belongs to its opening date. Explicit DST-boundary
 * ambiguity/nonexistence is rejected by the CSV importer.
 */
const DAY=1440;
const WEEK=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const labelDate=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'});
const dateKey=day=>new Date(day*86400000).toISOString().slice(0,10);
const dayOf=date=>Date.parse(date+'T00:00:00Z')/86400000;
export function centralCivil(now=new Date()){
 const p=Object.fromEntries(clock.formatToParts(now).map(x=>[x.type,x.value]));
 const day=dayOf(p.year+'-'+p.month+'-'+p.day);
 return {day,minute:day*DAY+Number(p.hour)*60+Number(p.minute)};
}
function timeMinutes(value){
 const regular=/^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(value);
 if(regular)return (Number(regular[1])%12+(regular[3]==='PM'?12:0))*60+Number(regular[2]);
 const custom=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
 if(custom)return Number(custom[1])*60+Number(custom[2]);
 throw Error('Invalid scheduled time');
}
function interval(day,weekly,overrides){
 const entry=overrides.get(dateKey(day))||weekly.get(WEEK[new Date(day*86400000).getUTCDay()]);
 if(!entry||entry.status==='closed')return null;
 const open=timeMinutes(entry.open),close=timeMinutes(entry.close);
 if(open===close)throw Error('Equal opening and closing times are unsupported');
 return {start:day*DAY+open,end:day*DAY+close+(close<open?DAY:0)};
}
/** Merge adjoining/overlapping service periods so an overnight extension never
 * creates a false closed gap. Search bounded by number of dated exceptions + a week.
 */
export function hoursStatus(weekly,exceptions=[],now=new Date()){
 const {day,minute}=centralCivil(now);
 const regular=new Map(weekly.map(e=>[e.day,e]));
 const overrides=new Map(exceptions.filter(e=>e.published===true).map(e=>[e.date,e]));
 const result=period=>({open:period.start<=minute&&minute<period.end,next:period.start<=minute?period.end:period.start,day});
 let pending=null;
 for(let i=-1;i<=overrides.size+8;i++){
  const next=interval(day+i,regular,overrides);
  if(!next)continue;
  if(pending&&next.start<=pending.end){pending.end=Math.max(pending.end,next.end);continue;}
  if(pending&&pending.end>minute)return result(pending);
  pending=next;
 }
 return pending&&pending.end>minute?result(pending):{open:false,next:null,day};
}
export function formatTime(value){
 const min=((value%DAY)+DAY)%DAY,h=Math.floor(min/60),m=min%60;
 return (h%12||12)+(m?':'+String(m).padStart(2,'0'):'')+(h<12?' AM':' PM');
}
export function hoursMessage(status){
 if(status.next===null)return 'Closed · See posted hours';
 const target=Math.floor(status.next/DAY),when=target===status.day?'today':target===status.day+1?'tomorrow':labelDate.format(new Date(target*86400000));
 return (status.open?'Open now · Closes ':'Closed · Opens ')+when+' at '+formatTime(status.next)+' CT';
}
export function upcomingHoursDate(date,now=new Date(),days=30){
 const day=centralCivil(now).day,target=dayOf(date);
 return target>=day&&target<=day+days;
}
export function hoursDateLabel(date){return labelDate.format(new Date(date+'T12:00:00Z'));}
export function hoursPeriodLabel(item){
 if(item.status==='closed')return 'Closed (no service beginning this date)';
 const open=timeMinutes(item.open),close=timeMinutes(item.close);
 return formatTime(open)+' – '+formatTime(close)+(close<open?' next morning':'');
}
