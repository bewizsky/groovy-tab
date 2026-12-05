import React,{useEffect,useRef,useState} from 'react';
import {openOrFocus,launchDestination} from './open-or-focus.js';

const permission={permissions:['tabs']};
const binKey='groovy.tab-recycle-bin.v1';
const HOUR=3600000,maxBatch=100,maxBin=150;
const defaultHours=24;
let memory=[],sessionFailed=false;
const compact=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
function pageURL(raw){
 const href=launchDestination(raw);if(!href||href.length>2048)return '';
 const u=new URL(href),h=u.hostname.toLowerCase().replace(/\.$/,'');
 if(!h.includes('.')||h.includes(':')||/^[\d.]+$/.test(h)||/\.(?:local|localhost|lan|home|internal|test|invalid|onion)$/.test(h)||u.port)return '';
 return href;
}
export function eligibleTab(tab,hours,now=Date.now()){
 if(!tab||!Number.isInteger(tab.id)||tab.id<0||!Number.isInteger(tab.windowId)||tab.incognito!==false||
  tab.active!==false||tab.pinned!==false||tab.audible||tab.groupId>=0||tab.autoDiscardable===false||
  tab.mutedInfo?.reason==='capture'||tab.pendingUrl||tab.status==='loading'||!Number.isFinite(tab.lastAccessed)||
  tab.lastAccessed<=0||now-tab.lastAccessed<=hours*HOUR)return null;
 const url=pageURL(tab.url);if(!url)return null;
 return {id:tab.id,windowId:tab.windowId,url,title:compact(tab.title,160)||new URL(url).hostname,lastAccessed:tab.lastAccessed};
}
function sameTab(a,b){return a&&b&&a.id===b.id&&a.url===b.url&&a.windowId===b.windowId&&a.lastAccessed===b.lastAccessed}
function browserAPI(){
 const api=globalThis.chrome;
 if(!api?.tabs?.query||!api?.tabs?.get||!api?.tabs?.remove||!api?.permissions?.contains||!api?.permissions?.request)throw Error('Tab Recycle Bin is available in the installed Chrome extension.');
 if(api.extension?.inIncognitoContext)throw Error('Tab Recycle Bin is disabled in incognito.');
 return api;
}
async function normalWindow(api){
 if((await api.windows?.getCurrent?.())?.incognito)throw Error('Tab Recycle Bin is disabled in incognito.');
}
function cleanBin(rows){
 return (Array.isArray(rows)?rows:[]).slice(0,maxBin).flatMap(x=>{
  const url=pageURL(x?.url),id=compact(x?.key,100);if(!url||!id)return [];
  return [{key:id,url,title:compact(x.title,160)||new URL(url).hostname,closed:Number(x.closed)||0}];
 });
}
async function readBin(api=globalThis.chrome){
 if(sessionFailed)return cleanBin(memory);
 try{
  const data=await api.storage?.session?.get?.(binKey);
  if(api.storage?.session?.get&&!sessionFailed)return cleanBin(data?.[binKey]);
 }catch{}
 return cleanBin(memory);
}
async function writeBin(api,change){
 const save=async()=>{
  const next=cleanBin(change(await readBin(api)));memory=next;
  try{await api.storage?.session?.set?.({[binKey]:next});sessionFailed=false}catch{sessionFailed=true}
  return next;
 };
 return navigator.locks?.request?navigator.locks.request(binKey,save):save();
}
function age(time){const h=Math.max(0,Math.floor((Date.now()-time)/HOUR));return h<24?h+'h idle':Math.floor(h/24)+'d '+(h%24)+'h idle'}
export function TabRecycle({widget={},save=()=>{}}){
 const savedHours=Number(widget.recycleHours);
 const [hours,setHours]=useState(()=>Number.isInteger(savedHours)&&savedHours>=1&&savedHours<=720?String(savedHours):String(defaultHours));
 const [scope,setScope]=useState(widget.recycleScope==='all'?'all':'window'),[view,setView]=useState('scan');
 const [rows,setRows]=useState([]),[selected,setSelected]=useState(new Set()),[scanned,setScanned]=useState(false);
 const [review,setReview]=useState(false),[busy,setBusy]=useState(false),[message,say]=useState('');
 const [bin,setBin]=useState([]),[emptyReview,setEmptyReview]=useState(false);
 const inProgress=useRef(false),available=Boolean(globalThis.chrome?.tabs?.remove&&!globalThis.chrome?.extension?.inIncognitoContext);
 useEffect(()=>{
  if(!available)return;
  let active=true;
  const refresh=()=>readBin().then(rows=>{if(active)setBin(rows)});
  const change=(changes,area)=>{if(area==='session'&&changes[binKey])refresh()};
  refresh();globalThis.chrome?.storage?.onChanged?.addListener(change);
  return()=>{active=false;globalThis.chrome?.storage?.onChanged?.removeListener(change)};
 },[available]);
 const n=Number(hours),valid=Number.isInteger(n)&&n>=1&&n<=720;
 function clearReview(){setRows([]);setSelected(new Set());setScanned(false);setReview(false);say('')}
 async function action(fn){
  if(inProgress.current)return;
  inProgress.current=true;setBusy(true);say('');
  try{await fn()}catch(e){say(e.message)}finally{inProgress.current=false;setBusy(false)}
 }
 function scan(){
  if(!valid){say('Choose a whole number from 1 to 720 hours.');return}
  void action(async()=>{
   setReview(false);setRows([]);setSelected(new Set());setScanned(false);
   const api=browserAPI();
   // A scan click is the only place this widget requests tab access.
   const granted=await api.permissions.request(permission);
   if(!granted)throw Error('Tab access wasn’t granted. Nothing was closed.');
   await normalWindow(api);
   const results=await api.tabs.query(scope==='all'?{}:{currentWindow:true});
   const now=Date.now(),matches=[...new Map((Array.isArray(results)?results:[]).flatMap(t=>{const tab=eligibleTab(t,n,now);return tab?[[tab.id,tab]]:[]})).values()].sort((a,b)=>a.lastAccessed-b.lastAccessed);
   const batch=matches.slice(0,maxBatch);
   setRows(batch);setSelected(new Set(batch.map(x=>x.id)));setScanned(true);
   try{save({recycleHours:n,recycleScope:scope})}catch{}
   say(matches.length>maxBatch?'Showing the 100 oldest. Scan again after clearing this batch.':'');
  });
 }
 function closeSelected(){
  if(!review||!valid||!selected.size)return;
  const targets=rows.filter(row=>selected.has(row.id));
  void action(async()=>{
   setReview(false);const api=browserAPI();
   if(!await api.permissions.contains(permission))throw Error('Tab access was removed. Scan again before closing anything.');
   await normalWindow(api);
   const closed=[];let skipped=0;
   for(const row of targets){
    try{
     const now=eligibleTab(await api.tabs.get(row.id),n);
     if(!sameTab(row,now)){skipped++;continue}
     await api.tabs.remove(row.id);
     closed.push({key:crypto.randomUUID(),title:row.title,url:row.url,closed:Date.now()});
    }catch{skipped++}
   }
   if(closed.length){
    setBin(await writeBin(api,old=>[...closed.reverse(),...old]));
    setView('bin');
   }
   setRows([]);setSelected(new Set());setScanned(false);
   say('Closed '+closed.length+' tab'+(closed.length===1?'':'s')+'.'+(skipped?' Skipped '+skipped+' because they changed or couldn’t be closed.':''));
  });
 }
 function restore(keys){
  void action(async()=>{
   const api=browserAPI();await normalWindow(api);
   const rows=(await readBin(api)).filter(x=>keys.has(x.key)),restored=new Set();
   for(const entry of rows)try{await openOrFocus(entry.url,{active:false});restored.add(entry.key)}catch{}
   setBin(await writeBin(api,items=>items.filter(x=>!restored.has(x.key))));
   say('Reopened or found '+restored.size+' of '+rows.length+' pages. Unsaved edits aren’t restored.');
  });
 }
 function forget(){
  if(!emptyReview)return;
  void action(async()=>{
   const api=browserAPI();await normalWindow(api);
   setBin(await writeBin(api,()=>[]));setEmptyReview(false);say('Recycle Bin emptied. No open tabs were closed.');
  });
 }
 function toggle(id){setSelected(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next})}
 return <section className="tab-recycle" aria-label="Tab Recycle Bin">
  <div className="tab-bin-badge" data-full={bin.length>0?'true':undefined}>
   <svg viewBox="0 0 66 60" aria-hidden="true">
    <ellipse cx="33" cy="55" rx="23" ry="3" fill="#082524" opacity=".34"/>
    <path d="M14 19h39l-4 30q-.7 5-6 5H24q-5 0-6-5z" fill="#276f66" stroke="#a2e0bd" strokeWidth="1.6"/>
    <path d="M17 22h8l2 28h-4q-3 0-4-5z" fill="#8ee4b1" opacity=".22"/>
    <g className="tab-bin-lid"><path d="M12 15q0-3 3-3h36q3 0 3 3v5H12z" fill="#b3eacc" stroke="#163e3e" strokeWidth="1.5"/><path d="M26 12V8h14v4" stroke="#b3eacc" strokeWidth="3.3" fill="none"/></g>
    <path d="m33 26 4.3 7-2.2-.8m2.1.9 0-2.7m3.6 6.6-3.9 6.3-1-2.6m1.1 2.7 2.4-.6M31 43h-6.5l1-2.5m-1 2.5 2.4 1M25 37l3.4-5.3 2.1 1.4" fill="none" stroke="#ddffd9" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
   </svg><div><strong>{bin.length===0?'Bin is empty':bin.length===1?'1 tab saved':bin.length+' tabs saved'}</strong><small>Recently closed pages can be reopened here.</small></div>
  </div>
  <div className="tab-recycle-switch" role="group" aria-label="Tab recycle view">
   <button type="button" disabled={busy} aria-pressed={view==='scan'} onClick={()=>{setView('scan');setEmptyReview(false);say('')}}>Idle tabs</button>
   <button type="button" disabled={busy} aria-pressed={view==='bin'} onClick={()=>{setView('bin');setReview(false);say('')}}>Recycle bin ({bin.length})</button>
  </div>
  {view==='scan'?<>
   <div className="tab-recycle-controls"><label>Idle for more than (hours)<input type="number" min="1" max="720" step="1" value={hours} disabled={busy||review} onChange={e=>{setHours(e.target.value);clearReview()}}/></label>
    <label>Windows<select value={scope} disabled={busy||review} onChange={e=>{setScope(e.target.value);clearReview()}}><option value="window">This window</option><option value="all">All regular windows</option></select></label>
   </div>
   <button type="button" className="tab-recycle-scan" onClick={scan} disabled={!available||!valid||busy||review}>Find idle tabs</button>
   <small>Active, pinned, grouped, playing, and private tabs stay open. Tabs with no reliable last-used time are skipped.</small>
   {!available&&<small>Requires an installed Groovy Tab in a regular Chrome window.</small>}
   {scanned&&!rows.length&&<p>No eligible tabs are idle that long.</p>}
   {rows.length>0&&<>
    <div className="tab-recycle-actions"><span>{selected.size} selected</span><button type="button" disabled={busy||review} onClick={()=>setSelected(selected.size===rows.length?new Set():new Set(rows.map(r=>r.id)))}>{selected.size===rows.length?'Deselect all':'Select all idle tabs'}</button></div>
    <ul className="tab-recycle-list">{rows.map(row=><li key={row.id}><label><input type="checkbox" checked={selected.has(row.id)} disabled={busy||review} onChange={()=>toggle(row.id)}/><span><strong>{row.title}</strong><small>{new URL(row.url).hostname} · {age(row.lastAccessed)}</small></span></label></li>)}</ul>
    {review?<div className="tab-recycle-confirm" role="group" aria-label="Confirm closing tabs"><p>Close {selected.size} selected tabs? Reopening pages won’t recover unsaved edits.</p><button type="button" className="tab-recycle-danger" disabled={busy} onClick={closeSelected}>Close {selected.size} tabs</button><button type="button" disabled={busy} onClick={()=>setReview(false)}>Cancel</button></div>:
    <button type="button" className="tab-recycle-danger" disabled={!selected.size||busy} onClick={()=>setReview(true)}>Review and close selected</button>}
   </>}
  </>:<>
   <small>Closed pages stay here until Chrome or the extension restarts. Reopening does not restore page state.</small>
   {bin.length?<><ul className="tab-recycle-list">{bin.map(entry=><li key={entry.key}><span><strong>{entry.title}</strong><small>{new URL(entry.url).hostname}</small></span><button type="button" disabled={busy} aria-label={'Reopen '+entry.title} onClick={()=>restore(new Set([entry.key]))}>Reopen</button></li>)}</ul>
    <div className="tab-recycle-actions"><button type="button" disabled={busy} onClick={()=>restore(new Set(bin.map(x=>x.key)))}>Reopen all</button>
     {emptyReview?<><button type="button" disabled={busy} className="tab-recycle-danger" onClick={forget}>Confirm empty bin</button><button type="button" disabled={busy} onClick={()=>setEmptyReview(false)}>Cancel</button></>:<button type="button" disabled={busy} onClick={()=>setEmptyReview(true)}>Empty bin</button>}</div>
    </>:<p>Nothing in the recycle bin yet.</p>}
  </>}
  <output aria-live="polite">{busy?'Working…':message}</output>
 </section>;
}
