/** Date-only availability in the bar's local calendar, inclusive endpoints. */
const centralCalendar=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
export function centralDate(now=new Date()){
 const p=Object.fromEntries(centralCalendar.formatToParts(now).map(x=>[x.type,x.value]));
 return p.year.padStart(4,'0')+'-'+p.month+'-'+p.day;
}
export function isAvailable(item,day=centralDate()){
 return (!item.available_from||item.available_from<=day)&&(!item.available_until||item.available_until>=day);
}
export function availabilityAttributes(item){
 return {'data-available-from':item.available_from||'','data-available-until':item.available_until||''};
}
