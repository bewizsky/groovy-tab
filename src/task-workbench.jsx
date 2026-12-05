import React,{useEffect,useState} from 'react';

const clip=s=>String(s).trim().slice(0,180);
const permission={permissions:['notifications']};
function initial(key){
 try{const v=JSON.parse(localStorage.getItem(key)||'{}');return {tasks:Array.isArray(v.tasks)?v.tasks.filter(t=>typeof t.id==='string'&&typeof t.text==='string').slice(0,50):[],focus:v.focus&&typeof v.focus.name==='string'&&Number.isFinite(v.focus.until)?v.focus:null}}catch{return {tasks:[],focus:null}}
}
export function workflowTaskSnapshot(boardId){
 const tasks=initial('groovy.task-shelf.v1.'+boardId).tasks.slice(0,50);
 return tasks.map(t=>(t.done?'Done: ':'To do: ')+clip(t.text)+(t.important?' [Important]':'')+(taskDay(t)?' · '+taskDay(t):'')).join('\n')||'No tasks saved to this board.';
}
async function bridge(action,boardId,taskId,when){
 const api=globalThis.chrome;
 if(!api?.runtime?.sendMessage||!api?.runtime?.id)throw Error('Browser reminders need the installed extension.');
 const res=await api.runtime.sendMessage({channel:'groovy-reminders',action,boardId,taskId,when});
 if(!res?.ok)throw Error(res?.error||'Chrome could not save the browser reminder.');
}
export function clearBoardReminders(boardId){return bridge('clear-board',boardId);}
export function parseReminderDate(value){
 const stamp=Date.parse(value), match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value), date=new Date(stamp);
 if(!match||!Number.isFinite(stamp))return NaN;
 const components=[date.getFullYear(),date.getMonth()+1,date.getDate(),date.getHours(),date.getMinutes()];
 return components.every((part,i)=>part===Number(match[i+1]))?stamp:NaN;
}
function timeInput(stamp){
 const d=new Date(stamp), pad=n=>String(n).padStart(2,'0');
 return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
}
const civil=value=>timeInput(value).slice(0,10);
const validDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T12:00:00'))&&civil(Date.parse(value+'T12:00:00'))===value;
const taskDay=t=>validDay(t.plannedDay)?t.plannedDay:Number.isFinite(t.reminderAt)?civil(t.reminderAt):'';
const shelfChange='groovy:task-shelf-change';
function taskSources(links){
 const refs=new Map();
 for(const link of Array.isArray(links)?links.slice(0,8):[]){
  if(typeof link?.url!=='string'||link.url.length>2048)continue;
  try{
   const url=new URL(link.url);
   if(url.protocol!=='https:'||url.username||url.password||url.href.length>2048||refs.has(url.href))continue;
   refs.set(url.href,{url:url.href,title:(typeof link.title==='string'?clip(link.title).slice(0,80):'')||url.hostname});
   if(refs.size>=4)break;
  }catch{}
 }
 return [...refs.values()];
}
export function appendWorkflowTasks(boardId,entries){
 if(typeof boardId!=='string'||!boardId.trim()||boardId.length>100||!Array.isArray(entries))return 0;
 const key='groovy.task-shelf.v1.'+boardId,day=civil(Date.now());
 let current;
 try{
  current=JSON.parse(localStorage.getItem(key)||'{}');
  if(!current||typeof current!=='object'||Array.isArray(current)||(current.tasks!==undefined&&!Array.isArray(current.tasks)))throw Error();
 }catch{throw Error('Could not read this board’s existing tasks. No tasks were changed.')}
 const tasks=current.tasks||[],normalize=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
 const seen=new Set(tasks.filter(t=>t&&typeof t.text==='string'&&(!taskDay(t)||taskDay(t)===day)).map(t=>normalize(t.text)));
 const added=[];
 for(const entry of entries.slice(0,20)){
  if(tasks.length+added.length>=50)break;
  const title=typeof entry?.title==='string'?clip(entry.title.replace(/[\x00-\x1f\x7f]+/g,' ')):'';
  const normalized=normalize(title);
  if(!normalized||seen.has(normalized))continue;
  seen.add(normalized);
  const links=taskSources(entry.links);
  added.push({id:crypto.randomUUID(),text:title,plannedDay:day,done:false,...(links.length?{links}:{})});
 }
 if(!added.length)return 0;
 try{localStorage.setItem(key,JSON.stringify({...current,tasks:[...tasks,...added]}))}
 catch{throw Error('Could not save the workflow tasks. Browser storage may be full.')}
 window.dispatchEvent(new CustomEvent(shelfChange,{detail:{key,day,count:added.length}}));
 return added.length;
}
const tabIcons={
 check:'m4 12 5 5L20 6',plus:'M12 4v16M4 12h16',send:'M3 11 21 3l-8 18-2-8-8-2z M11 13 21 3',
 today:'M5 5h14v15H5z M8 3v4 M16 3v4 M5 9h14 M9 13h.1M13 13h.1M9 16h.1',
 clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2',
 star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z',
 all:'M4 6h16M4 12h13M4 18h9',more:'M5 12h.1M12 12h.1M19 12h.1',settings:'M4 7h16M4 17h16M9 4v6m6 4v6',undock:'M6 18 18 6m-8 0h8v8'
};
function Glyph({name}){return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={tabIcons[name]} /></svg>}
const tabs=[['Today','today'],['Later','clock'],['Important','star'],['All','all']];
const human=stamp=>new Date(stamp).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});

export function TaskWorkbench({boardId,defaultLook='glass',drag,nudge,editId,editWidget,roomy,undock}){
 const key='groovy.task-shelf.v1.'+boardId;
 const [{tasks,focus},setShelf]=useState(()=>initial(key)),[draft,setDraft]=useState(''),[status,setStatus]=useState(''),[now,setNow]=useState(Date.now());
 const [selected,setSelected]=useState(''),[date,setDate]=useState(''),[busy,setBusy]=useState(false),[allowed,setAllowed]=useState(false);
 const viewKey=key+'.look';
 const preferred=()=>{const saved=localStorage.getItem(viewKey);return saved==='paper'||saved==='glass'?saved:defaultLook};
 const [look,setLook]=useState(preferred),[filter,setFilter]=useState(()=>preferred()==='paper'?'Today':'All');
 const [day,setDay]=useState(()=>civil(Date.now()));
 const today=civil(now);
 function setStyle(next){try{localStorage.setItem(viewKey,next)}catch{}setLook(next);setFilter(next==='paper'?'Today':'All');setDay(civil(Date.now()))}
 function turnPage(n){const time=new Date(day+'T12:00:00');time.setDate(time.getDate()+n);setDay(civil(time));setFilter('Today')}
 function patchTask(id,fields){
  const live=initial(key);if(!live.tasks.some(t=>t.id===id))return;
  save({...live,tasks:live.tasks.map(t=>t.id===id?{...t,...fields}:t)});
 }
 const perm=globalThis.chrome?.permissions;
 useEffect(()=>{
  let live=true;const check=()=>{perm?.contains?.(permission)?.then(on=>{if(live)setAllowed(on)},()=>{});};
  const change=details=>{if(details.permissions?.includes('notifications'))check()};
  const sync=e=>{if(e.key===key)setShelf(initial(key))};
  const workflow=e=>{if(e.detail?.key!==key)return;setShelf(initial(key));setNow(Date.now());setDay(e.detail.day);setFilter('Today');setStatus(e.detail.count+' added to today’s plan.')};check();
  perm?.onAdded?.addListener(change);perm?.onRemoved?.addListener(change);window.addEventListener('storage',sync);window.addEventListener(shelfChange,workflow);
  return()=>{live=false;perm?.onAdded?.removeListener(change);perm?.onRemoved?.removeListener(change);window.removeEventListener('storage',sync);window.removeEventListener(shelfChange,workflow)}
 },[perm,key]);
 useEffect(()=>{

  setNow(Date.now());
  const timer=setInterval(()=>setNow(Date.now()),focus?1000:30000);return()=>clearInterval(timer)
 },[focus,tasks]);
 function save(next){try{localStorage.setItem(key,JSON.stringify(next));setShelf(next);window.dispatchEvent(new Event('groovy:workflow-refresh'));return true}catch{setStatus('Could not save. Browser storage may be full.');return false}}
 function add(){
   const lines=draft.split(/\r?\n/).map(s=>clip(s.replace(/^\s*(?:(?:[-*]|\d+\.)\s+)?(?:\[[ xX]\]\s*)?/,''))).filter(Boolean);
   const fresh=[...new Set(lines)].filter(t=>!tasks.some(old=>old.text===t)).slice(0,50-tasks.length).map(text=>({id:crypto.randomUUID(),text,done:false,...(look==='paper'?{plannedDay:day}:{})}));
   if(!fresh.length){setStatus('Enter a new task; the shelf holds up to 50.');return}
   if(save({tasks:[...tasks,...fresh],focus})){setDraft('');setStatus(fresh.length+' added to this board.')}
 }
 async function grant(){
  if(!perm?.request){setStatus('Browser notifications need the installed extension.');return}
  try{const ok=await perm.request(permission);setAllowed(ok);setStatus(ok?'Browser notifications enabled.':'Notifications stayed off. Due tasks still show in this shelf.');}catch{setStatus('Chrome could not enable notifications.')}
 }
 async function mutate(task,action,stamp){
  if(busy)return;setBusy(true);
  try{
   if(action==='set'){
    // Save in the shelf even if Chrome notifications aren't supported in a preview.
    const ack=await bridge('set',boardId,task.id,stamp).then(()=>true,()=>false);
    const live=initial(key);
    if(!live.tasks.some(x=>x.id===task.id&&!x.done)){
     if(ack)await bridge('clear',boardId,task.id);return;
    }
    if(save({...live,tasks:live.tasks.map(t=>t.id===task.id?{...t,reminderAt:stamp}:t)})){
     setSelected('');setStatus(ack&&allowed?'Browser reminder set.':ack?'Due time saved. Enable notifications for browser alerts.':'Due time saved in the shelf only; browser alarm unavailable.');
    }else if(ack)await bridge('clear',boardId,task.id);
   }else{
    if(task.reminderAt&&!task.done){try{await bridge('clear',boardId,task.id)}catch{setStatus('Could not confirm browser alarm cancellation. The shelf will still be updated.');}}
    const live=initial(key);
    save({...live,tasks:action==='remove'?live.tasks.filter(t=>t.id!==task.id):live.tasks.map(t=>t.id===task.id?{...t,done:action==='toggle'?!t.done:t.done,reminderAt:undefined}:t)});
    if(selected===task.id)setSelected('');
   }
  }catch{setStatus('Chrome could not complete the reminder change.') }finally{setBusy(false)}
 }
 function schedule(e,task){
  e.preventDefault();
  const stamp=parseReminderDate(date);
  if(!Number.isFinite(stamp)||stamp<Date.now()+10000||stamp>Date.now()+365*86400000){setStatus('Choose a valid local date and time from one minute to one year from now.');return}
  void mutate(task,'set',stamp)
 }
 const seconds=focus?Math.max(0,Math.ceil((focus.until-now)/1000)):0;
 const done=tasks.filter(t=>t.done).length,progress=tasks.length?done/tasks.length:0;
 const page=look==='paper'?day:today;
 const visible=tasks.filter(t=>{
  const when=taskDay(t);
  return filter==='All'||(filter==='Important'&&t.important)||(filter==='Later'&&when>page)||
   (filter==='Today'&&(when===page||(!when&&page===today)||(look==='glass'&&when&&when<page&&!t.done)));
 });
 return <section className="task-workbench designed-tasks" data-task-style={look} aria-label="Task shelf">
 <header className="task-planner-head">
  <div className={'task-head-identity'+(drag?' draggable-title':'')} tabIndex={drag?0:undefined} title={drag?'Drag to move Tasks':undefined} onPointerDown={drag} onKeyDown={nudge}>
   <span className="task-head-icon"><Glyph name="check"/></span>
   <div className="task-head-copy"><h2>{look==='paper'?'Daily planner':'Tasks'}</h2><small>{look==='paper'?'Plan a little. Do what matters.':'Plan · Organize · Get it done'}</small></div>
  </div>
  <div className="task-progress" role="img" aria-label={done+' of '+tasks.length+' tasks complete'}>
   <svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="17"/><circle cx="21" cy="21" r="17" pathLength="100" strokeDasharray={progress*100+' 100'}/></svg>
   <b aria-hidden="true">{done}/{tasks.length}</b>
  </div>
  <details className="task-shelf-options"><summary id={editId} aria-label="Task shelf options" title="Task shelf options"><Glyph name="more"/></summary><div>
   <button type="button" aria-pressed={look==='glass'} onClick={e=>{setStyle('glass');e.currentTarget.closest('details').open=false}}>Glass Tasks</button>
   <button type="button" aria-pressed={look==='paper'} onClick={e=>{setStyle('paper');e.currentTarget.closest('details').open=false}}>Paper Planner</button>
   {editWidget&&<button type="button" aria-label="Edit Tasks" onClick={e=>{e.currentTarget.closest('details').open=false;editWidget()}}><Glyph name="settings"/> Widget settings</button>}
   {roomy&&look==='paper'&&<button type="button" onClick={e=>{e.currentTarget.closest('details').open=false;roomy()}}>Use roomy size</button>}
   {undock&&<button type="button" aria-label="Undock Tasks" onClick={undock}><Glyph name="undock"/> Undock</button>}
   <div className="task-alert-control"><small>{allowed?'Browser notifications on':'Browser notifications off'}</small>{!allowed&&<button type="button" onClick={grant}>Enable notifications</button>}</div>
  </div></details>
 </header>
 <div className="task-planner-scroll">
 {look==='paper'&&<div className="task-paper-date">
   <button type="button" aria-label="Previous day" title="Previous day" onClick={()=>turnPage(-1)}>‹</button>
   <time dateTime={day}>{new Date(day+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</time>
   <button type="button" aria-label="Next day" title="Next day" onClick={()=>turnPage(1)}>›</button>
   {day!==today&&<button type="button" onClick={()=>{setDay(today);setFilter('Today')}}>Jump to today</button>}
   <span className="task-paper-stamp" aria-hidden="true">{done&&done===tasks.length?'DONE':'DAY PLAN'}</span>
 </div>}
 {focus&&<section className="focus-timer" aria-label="Focus timer"><strong>{focus.name}</strong><p>{seconds?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' left':'Focus session complete'}</p><button type="button" onClick={()=>save({tasks,focus:null})}>Clear timer</button></section>}
 <ul className="task-planner-list">{visible.map(t=>{const sources=taskSources(t.links);return <li key={t.id} className="task-planner-row" data-done={t.done?'true':undefined}>
  <div className="task-row-line">
   <label className="task-checkbox"><input type="checkbox" disabled={busy} checked={!!t.done} onChange={()=>void mutate(t,'toggle')}/><span>{t.text}</span></label>
   <div className="task-badges">
    {t.important&&<span className="task-tag" data-kind="important"><Glyph name="star"/>Important</span>}
    {taskDay(t)===today&&<span className="task-tag" data-kind="today"><Glyph name="today"/>Today</span>}
    {!t.done&&t.reminderAt&&<small className="task-reminder-state" data-overdue={t.reminderAt<=now||undefined}>{t.reminderAt<=now?'Due · ':'Reminder · '}{human(t.reminderAt)}</small>}
   </div>
  </div>
  {sources.length>0&&<ul className="task-source-links" aria-label="Task source links" style={{margin:'3px 0 0',padding:0,display:'flex',flexWrap:'wrap',gap:'4px 10px',listStyle:'none'}}>{sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" title={source.title} style={{color:'var(--task-blue)',fontSize:'11px',overflowWrap:'anywhere'}}>{source.title} ↗</a></li>)}</ul>}
   <details className="task-row-options"><summary aria-label={'Task options for '+t.text} title="Task options"><Glyph name="more"/></summary><div className="task-reminder-actions">
    <button type="button" aria-pressed={Boolean(t.important)} onClick={()=>patchTask(t.id,{important:!t.important})}>{t.important?'Unmark important':'Mark important'}</button>
    <label>Plan on<input aria-label={'Plan date for '+t.text} type="date" value={validDay(t.plannedDay)?t.plannedDay:''} onChange={e=>{const v=e.target.value;if(!v||validDay(v))patchTask(t.id,{plannedDay:v||undefined})}}/></label>
    {!t.done&&<>
     <button type="button" onClick={()=>{const stamp=Date.now();setNow(stamp);save({tasks,focus:{name:t.text,until:stamp+25*60*1000}})}}>Focus 25m</button>
     <button type="button" disabled={busy} aria-expanded={selected===t.id} onClick={()=>{setDate(timeInput(t.reminderAt||Date.now()+30*60000));setSelected(selected===t.id?'':t.id)}}>{t.reminderAt?'Edit reminder':'Remind me'}</button>
     {t.reminderAt&&<button type="button" disabled={busy} onClick={()=>void mutate(t,'clear')}>Clear reminder</button>}
    </>}
    <button type="button" disabled={busy} aria-label={'Remove '+t.text} onClick={()=>void mutate(t,'remove')}>Remove task</button>
   </div></details>
  {!t.done&&selected===t.id&&<form className="task-reminder-form" onSubmit={e=>schedule(e,t)}><label>Local date and time<input type="datetime-local" required value={date} onChange={e=>setDate(e.target.value)}/></label><button type="submit" disabled={busy}>Save reminder</button></form>}
 </li>})}</ul>
 {!visible.length&&<div className="task-planner-empty">
  <span className="task-empty-icon"><Glyph name={tasks.length?'all':'check'}/></span>
  <div><strong>{tasks.length?'Nothing on this list':look==='paper'?'A fresh page':'Your list is clear'}</strong>
  <p>{tasks.length?'Try a different filter.':look==='paper'?'What matters today?':'Add one thing you want to get done.'}</p></div>
 </div>}
 </div>
 <footer className="task-planner-bottom">
 <form className="task-compose" onSubmit={e=>{e.preventDefault();add()}}>
  <span className="task-compose-mark"><Glyph name="plus"/></span>
  <label><span className="sr-only">Tasks</span><textarea rows="1" maxLength={6000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Add a new task…" onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();add()}}}/></label>
  <button type="submit" aria-label="Add tasks" title="Add tasks"><Glyph name="send"/><span className="sr-only">Add tasks</span></button>
 </form>
 <nav className="task-planner-filters" aria-label="Task filters">{tabs.map(([name,icon])=><button type="button" key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}><Glyph name={icon}/><span>{name}</span></button>)}</nav>
 <output aria-live="polite">{status}</output>
 </footer></section>
}
