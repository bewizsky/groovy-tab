import React,{useEffect,useRef,useState} from 'react';

export const CALENDAR_SCOPE='https://www.googleapis.com/auth/calendar.events.owned.readonly';
const appStore='groovy.calendar.v1.';
const maxLocalEvents=500;
const calendarLink='https://calendar.google.com/calendar/u/0/r';
const clip=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
const validTime=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
export const calendarDate=(d=new Date())=>[String(d.getFullYear()),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function asDate(day){return new Date(day+'T12:00:00')}
function validDate(day){return typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(+asDate(day))&&calendarDate(asDate(day))===day}
const cleanEvent=(r,day)=>{
 const title=clip(r?.title,120);
 if(!title||!validDate(day)||!validTime(r.start)||!validTime(r.end)||r.start>=r.end)return null;
 return {title,day,start:r.start,end:r.end};
};
export function daysInPlan(from,through){
 if(!validDate(from)||!validDate(through)||from>through)throw Error('Choose a start date and an end date on or after it.');
 const result=[],date=asDate(from);
 while(calendarDate(date)<=through){
  if(result.length>=62)throw Error('Choose a range of 62 days or fewer.');
  result.push(calendarDate(date));date.setDate(date.getDate()+1);
 }
 return result;
}
export function calendarPlanRange(day,mode,customFrom,customThrough){
 if(!validDate(day))throw Error('Select a valid calendar day.');
 const d=asDate(day);
 if(mode==='custom')return {from:customFrom,through:customThrough};
 if(mode==='week'){d.setDate(d.getDate()+6);return {from:day,through:calendarDate(d)}}
 if(mode==='month'||mode==='next-month'){
  const i=d.getMonth()+(mode==='next-month'?1:0),y=d.getFullYear();
  return {from:calendarDate(new Date(y,i,1,12)),through:calendarDate(new Date(y,i+1,0,12))};
 }
 return {from:day,through:day};
}
const dailyRequest=req=>/\b(?:every day|each day|daily)\b/i.test(req);
export function parseCalendarDraft(raw,plan){
 const {day,from=day,through=day,daily=false}=typeof plan==='string'?{day:plan}:plan||{};
 const dates=daysInPlan(from,through);
 if(typeof raw!=='string'||raw.length>22000)throw Error('The AI did not return a valid draft.');
 let data;try{data=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi,''))}catch{throw Error('The AI did not return usable calendar blocks. Try a simpler request.')}
 if(!Array.isArray(data?.events)||!data.events.length||data.events.length>80)throw Error('The AI did not return valid calendar blocks.');
 const allowed=new Set(dates), events=[];
 for(const row of data.events){
  if(!row||typeof row!=='object'||(row.repeat!==undefined&&row.repeat!=='daily'))throw Error('The AI returned an unsupported repeat setting. Nothing was saved.');
  const useAll=row.repeat==='daily'||(data.events.length===1&&daily&&!row.day);
  const applicable=useAll?dates:[row.day||(dates.length===1?from:'')];
  for(const date of applicable){
   const event=cleanEvent(row,date);
   if(!event||!allowed.has(date))throw Error('An AI block had a missing date or invalid time. Nothing was saved.');
   events.push(event);
   if(events.length>248)throw Error('The draft has too many blocks. Choose a smaller range.');
  }
 }
 events.sort((a,b)=>a.day.localeCompare(b.day)||a.start.localeCompare(b.start));
 if(events.some((x,i)=>i&&events[i-1].day===x.day&&events[i-1].end>x.start))throw Error('The AI draft has overlapping blocks on the same day. Nothing was saved.');
 if(daily&&new Set(events.map(x=>x.day)).size!==dates.length)throw Error('The draft skipped some days. Nothing was saved. Try “repeat daily” or add the block manually.');
 return events;
}
let activeAI, serial=0;
export function registerCalendarAI(handler){
 const attachment={...handler,id:++serial};activeAI=attachment;
 return ()=>{if(activeAI===attachment)activeAI=null};
}
export const calendarAIProvider=()=>activeAI?{id:activeAI.id,label:activeAI.label}:null;
export async function requestCalendarDraft(payload,id){
 if(!activeAI||activeAI.id!==id)throw Error('The AI connection changed. Review the request again.');
 return parseCalendarDraft(await activeAI.send(payload),payload);
}
export function liveCalendarEnabled(api=globalThis.chrome){
 const oauth=api?.runtime?.getManifest?.()?.oauth2;
 return Boolean(!api?.extension?.inIncognitoContext&&oauth?.client_id&&oauth.scopes?.includes(CALENDAR_SCOPE)&&api?.identity?.getAuthToken);
}
export async function fetchGoogleAgenda({api=globalThis.chrome,request=globalThis.fetch,now=new Date()}={}){
 if(!liveCalendarEnabled(api))throw Error('This build is not configured for Google Calendar sync.');
 const res=await api.identity.getAuthToken({interactive:true,scopes:[CALENDAR_SCOPE],enableGranularPermissions:true});
 const token=typeof res==='string'?res:res?.token;
 if(!token||(Array.isArray(res?.grantedScopes)&&!res.grantedScopes.includes(CALENDAR_SCOPE)))throw Error('Read-only Calendar access was not granted.');
 const start=new Date(now);start.setHours(0,0,0,0);
 const end=new Date(start);end.setDate(end.getDate()+14);
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
 const url=new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events');
 url.search=new URLSearchParams({timeMin:start.toISOString(),timeMax:end.toISOString(),timeZone:zone,singleEvents:'true',orderBy:'startTime',maxResults:'30',fields:'items(id,summary,start(date,dateTime)),nextPageToken'});
 const response=await request(url.href,{method:'GET',headers:{Authorization:'Bearer '+token},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
 if(response.status===401){await api.identity.removeCachedAuthToken?.({token});throw Error('Google Calendar needs to reconnect.')}
 if(response.status===403)throw Error('Google denied access. Check Calendar API and OAuth setup.');
 if(!response.ok)throw Error('Google Calendar returned HTTP '+response.status+'.');
 const body=await response.json();
 if(!Array.isArray(body.items))return [];
 return body.items.slice(0,30).flatMap(event=>{
  const when=event?.start?.dateTime;
  const date=typeof when==='string'?new Date(when):null;
  const day=event?.start?.date||((date&&Number.isFinite(+date))?calendarDate(date):'');
  return validDate(day)?[{key:String(event.id||'')+day,title:clip(event.summary,120)||'Busy',day,start:date&&Number.isFinite(+date)?date.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):'All day'}]:[];
 });
}
function readStore(key){
 try{
  const data=JSON.parse(localStorage.getItem(key)||'{}');
  return {mode:data.mode==='Google'?'Google':'Planner',events:(Array.isArray(data.events)?data.events:[]).slice(0,maxLocalEvents).flatMap(x=>{
   const clean=cleanEvent(x,x?.day);return clean&&typeof x.id==='string'?[{...clean,id:x.id}]:[];
  })};
 }catch{return {mode:'Planner',events:[]}}
}
export function CalendarNode({boardId}){
 const key=appStore+boardId;
 const [saved,setSaved]=useState(()=>readStore(key));
 const [day,setDay]=useState(calendarDate),[title,setTitle]=useState(''),[start,setStart]=useState('09:00'),[end,setEnd]=useState('09:30');
 const [rangeMode,setRangeMode]=useState('day'),[fromDate,setFromDate]=useState(''),[throughDate,setThroughDate]=useState('');
 const [request,setRequest]=useState(''),[review,setReview]=useState(null),[draft,setDraft]=useState(null),[google,setGoogle]=useState(null);
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false),[view,setView]=useState('Month');
 const outstanding=useRef(false),generation=useRef(0);
 useEffect(()=>()=>{generation.current++},[]);
 function persist(next){
  try{localStorage.setItem(key,JSON.stringify(next));setSaved(next);return true}
  catch{setStatus('Could not save the calendar in this browser.');return false}
 }
 function changeMode(mode){
  if(saved.mode===mode)return;
  generation.current++;setDraft(null);setReview(null);setGoogle(null);setStatus('');
  setView(mode==='Google'?'Agenda':'Month');
  persist({...saved,mode});
 }
 async function run(action){
  if(outstanding.current)return;
  outstanding.current=true;const version=generation.current,valid=()=>generation.current===version;
  setBusy(true);setStatus('');
  try{await action(valid)}catch(e){if(valid())setStatus(e.message||'Calendar action failed.')}
  finally{outstanding.current=false;setBusy(false)}
 }
 function add(rows){
  const current=readStore(key), known=new Set(current.events.map(e=>JSON.stringify([e.day,e.start,e.end,e.title])));
  const accepted=rows.filter(e=>{const k=JSON.stringify([e.day,e.start,e.end,e.title]);if(known.has(k))return false;known.add(k);return true});
  if(!accepted.length){setStatus('These blocks already exist.');return false}
  if(current.events.length+accepted.length>maxLocalEvents){setStatus('The local planner can hold '+maxLocalEvents+' blocks. Remove an old block first.');return false}
  if(persist({...current,events:[...current.events,...accepted.map(e=>({...e,id:crypto.randomUUID()}))]})){
   setStatus('Saved '+accepted.length+(accepted.length===1?' block':' blocks')+' to this browser.');return true;
  }
  return false;
 }
 const range=calendarPlanRange(day,rangeMode,fromDate,throughDate);
 let selectedDates=[];try{selectedDates=daysInPlan(range.from,range.through)}catch{}
 function create(e){
  e.preventDefault();
  let dates;try{dates=daysInPlan(range.from,range.through)}catch(err){setStatus(err.message);return}
  const times={title,start:start.trim(),end:end.trim()};
  const entries=dates.map(date=>cleanEvent(times,date));
  if(entries.some(x=>!x)){setStatus('Enter a title and times like 07:30 and 08:00 (24-hour format). End must be after start.');return}
  if(add(entries))setTitle('');
 }
 function preview(){
  const provider=calendarAIProvider();if(!provider){setStatus('Connect a model in AI Chat first. You can still add blocks yourself.');return}
  if(!request.trim())return;
  let days;try{days=daysInPlan(range.from,range.through)}catch(err){setStatus(err.message);return}
  const payload=days.length===1?{day:days[0],request:request.trim().slice(0,800)}:{...range,daily:dailyRequest(request),request:request.trim().slice(0,800)};
  setDraft(null);setReview({provider,payload});setStatus('')
 }
 function onPlanText(text){
  generation.current++;setRequest(text);setReview(null);setDraft(null);
  if(!dailyRequest(text)||rangeMode==='custom')return;
  if(/\bnext month\b/i.test(text))setRangeMode('next-month');
  else if(/\b(?:the|this|each|selected) month\b|\b(?:of|all) month\b/i.test(text))setRangeMode('month');
  else if(/\b(?:this|the|next) week\b/i.test(text))setRangeMode('week');
 }
 function getDraft(){const pending=review;if(!pending)return;run(async valid=>{const blocks=await requestCalendarDraft(pending.payload,pending.provider.id);if(valid()){setReview(null);setDraft(blocks);setStatus('Draft only. Nothing has been saved.')}})}
 const today=calendarDate(),date=validDate(day)?asDate(day):asDate(today);
 const month=new Date(date.getFullYear(),date.getMonth(),1,12), offset=month.getDay(), days=new Date(date.getFullYear(),date.getMonth()+1,0,12).getDate();
 const row=Array.from({length:offset+days},(_,i)=>i<offset?null:calendarDate(new Date(date.getFullYear(),date.getMonth(),i-offset+1,12)));
 const local=saved.events.filter(x=>x.day===day).sort((a,b)=>a.start.localeCompare(b.start));
 const connected=liveCalendarEnabled(),isGoogle=saved.mode==='Google';
 const items=isGoogle?(google||[]):saved.events;
 const dates=new Set(items.map(e=>e.day));
 const weekEnd=asDate(day);weekEnd.setDate(weekEnd.getDate()+7);
 const agenda=items.filter(e=>e.day>=day&&e.day<calendarDate(weekEnd)).sort((a,b)=>a.day.localeCompare(b.day)||(!isGoogle?a.start.localeCompare(b.start):0));
 const shown=view==='Agenda'?agenda:isGoogle?items.filter(x=>x.day===day):local;
 const heading=new Intl.DateTimeFormat(undefined,{weekday:'long',month:'short',day:'numeric'}).format(date);
 const compactDay=d=>asDate(d).toLocaleDateString(undefined,{month:'short',day:'numeric'});
 const switchDate=next=>{generation.current++;setDay(next);setReview(null);setDraft(null);setStatus('')};
 return <section className="groovy-calendar" aria-label="Calendar">
  <div className="calendar-mode" role="group" aria-label="Calendar source">
    <button type="button" aria-pressed={!isGoogle} onClick={()=>changeMode('Planner')}>Planner + AI</button>
    <button type="button" aria-pressed={isGoogle} onClick={()=>changeMode('Google')}><img src="site-icons/googlecalendar.svg" alt="" width="14" height="14"/> Google Calendar</button>
  </div>
  <div className="calendar-sheet">
   <div className="calendar-viewbar">
    <div className="calendar-view-options" role="group" aria-label="Calendar view">
     {['Month','Agenda'].map(name=><button key={name} type="button" aria-pressed={view===name} onClick={()=>setView(name)}>{name}</button>)}
    </div>
    <button className="calendar-today" type="button" onClick={()=>switchDate(today)}>Today</button>
   </div>
   {isGoogle&&<div className="calendar-connect" aria-label="Google Calendar connection">
    <a className="widget-action" href={calendarLink} target="_blank" rel="noopener noreferrer">Open Google Calendar ↗</a>
    {connected?<><button type="button" disabled={busy} onClick={()=>run(async valid=>{const events=await fetchGoogleAgenda();if(valid()){setGoogle(events);switchDate(today);setStatus(events.length?'Read-only agenda loaded.':'No events in the next 14 days.')}})}>{busy?'Connecting…':google?'Refresh agenda':'Connect & load'}</button>
    {google&&<button type="button" onClick={()=>{generation.current++;setGoogle(null);setStatus('Agenda cleared from this tab.')}}>Clear view</button>}</>:<p>Live sync requires a Google OAuth-enabled build. An AI key is not needed.</p>}
   </div>}
   {view==='Month'&&<><div className="monthbar"><button type="button" aria-label="Previous month" onClick={()=>switchDate(calendarDate(new Date(date.getFullYear(),date.getMonth()-1,1,12)))}>‹</button>
    <strong>{month.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</strong>
    <button type="button" aria-label="Next month" onClick={()=>switchDate(calendarDate(new Date(date.getFullYear(),date.getMonth()+1,1,12)))}>›</button></div>
   <div className="cal calendar-grid">
    {['Su','Mo','Tu','We','Th','Fr','Sa'].map(x=><b key={x}>{x}</b>)}
    {row.map((n,i)=>n?<button key={n} type="button" aria-label={n} aria-pressed={n===day} aria-current={n===today?'date':undefined} className={n===today?'today':undefined} onClick={()=>switchDate(n)}>{Number(n.slice(-2))}{dates.has(n)&&<i className="calendar-event-dot" aria-label="Has events"/>}</button>:<span key={'pad'+i}/>)}
   </div></>}
   {view==='Agenda'&&<div className="calendar-agenda-nav"><button type="button" aria-label="Previous seven days" onClick={()=>{const d=asDate(day);d.setDate(d.getDate()-7);switchDate(calendarDate(d))}}>‹</button><span>{compactDay(day)} · next 7 days</span><button type="button" aria-label="Next seven days" onClick={()=>switchDate(calendarDate(weekEnd))}>›</button></div>}
   <section className="calendar-picked" aria-label="Selected date agenda">
    <div className="calendar-picked-header"><strong>{view==='Month'?heading:'Upcoming'}</strong><span>{shown.length} {shown.length===1?'event':'events'}</span></div>
    {shown.length===0?<p className="calendar-empty">{isGoogle&&!google?'Connect to show events here.':view==='Month'?'Nothing scheduled for this day.':'Nothing scheduled in this week.'}</p>:<ul className="calendar-local-events">
      {shown.map((event,i)=><li key={(event.id||event.key)+i}><span className="calendar-agenda-marker" aria-hidden="true"/><div><strong>{event.title}</strong><small>{view==='Agenda'?compactDay(event.day)+' · ':''}{event.start}{event.end?'–'+event.end:''}</small></div>{!isGoogle&&<button type="button" aria-label={'Remove '+event.title} onClick={()=>{const current=readStore(key);persist({...current,events:current.events.filter(e=>e.id!==event.id)})}}>×</button>}</li>)}
    </ul>}
   </section>
  </div>
  {!isGoogle&&
   <details className="calendar-compose"><summary>Add a block or plan with AI</summary>
    <label>Plan dates<select value={rangeMode} onChange={e=>{generation.current++;setRangeMode(e.target.value);setReview(null);setDraft(null);if(e.target.value==='custom'){setFromDate(day);setThroughDate(day)}}}>
      <option value="day">Selected day</option><option value="week">Seven days from selected date</option><option value="month">Selected month</option><option value="next-month">Next month</option><option value="custom">Custom date range</option>
    </select></label>
    {rangeMode==='custom'&&<div className="calendar-time-fields"><label>From date<input type="date" value={fromDate} onChange={e=>{generation.current++;setFromDate(e.target.value);setReview(null);setDraft(null)}}/></label><label>Through date<input type="date" value={throughDate} onChange={e=>{generation.current++;setThroughDate(e.target.value);setReview(null);setDraft(null)}}/></label></div>}
    {rangeMode!=='day'&&<p className="calendar-range-hint">{selectedDates.length?range.from+' through '+range.through+' · '+selectedDates.length+' days':'Enter a valid date range of up to 62 days.'}</p>}
    <form onSubmit={create}><label>Block title<input required value={title} maxLength={120} onChange={e=>setTitle(e.target.value)}/></label>
    <div className="calendar-time-fields"><label>Starts (24h)<input required type="text" maxLength={5} placeholder="09:00" value={start} onChange={e=>setStart(e.target.value)}/></label><label>Ends (24h)<input required type="text" maxLength={5} placeholder="09:30" value={end} onChange={e=>setEnd(e.target.value)}/></label></div>
    <button type="submit">{rangeMode==='day'?'Add local block':'Repeat daily across range'}</button></form>
    <label>What should AI plan?<textarea rows={2} value={request} maxLength={800} onChange={e=>onPlanText(e.target.value)} placeholder="Wake up every day this month at 07:30."/></label>
    <button type="button" disabled={busy||!request.trim()} onClick={preview}>Review AI request</button>
    {review&&<div className="calendar-draft"><strong>Send to {review.provider.label}?</strong><p>Only the selected date and text, or date range and text, will be sent. No calendar entries or chat history are included.</p>
     <p>{review.payload.day||review.payload.from+' through '+review.payload.through} · {review.payload.request}</p><button type="button" disabled={busy} onClick={getDraft}>{busy?'Drafting…':'Send to AI'}</button> <button type="button" disabled={busy} onClick={()=>setReview(null)}>Cancel</button></div>}
    {draft&&<div className="calendar-draft"><strong>Review AI draft · {draft.length} {draft.length===1?'block':'blocks'}</strong><ul>{draft.map((block,i)=><li key={i}>{draft.length>1?compactDay(block.day)+' · ':''}{block.start}–{block.end} · {block.title}</li>)}</ul>
     {draft.some(x=>saved.events.some(y=>x.day===y.day&&x.start<y.end&&y.start<x.end))&&<p>Some draft blocks overlap your local calendar. Nothing has been saved.</p>}
     <button type="button" onClick={()=>{if(add(draft))setDraft(null)}}>Add draft to planner</button> <button type="button" onClick={()=>setDraft(null)}>Discard</button></div>}
   </details>
  }
  <output aria-live="polite">{status}</output>
 </section>;
}
