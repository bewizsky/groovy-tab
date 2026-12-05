import {openOrFocus} from './open-or-focus.js';
import React,{useState,useEffect,useRef} from 'react';

import {setLiveWorkflowData} from './workflow-live.js';
import {listOpenTabs} from './workflow-data.js';
import {SiteMark} from './panels.jsx';
import {tabAIProvider,tabAISuggestions,checkedTabGroups} from './tab-ai.js';
const storageKey='groovy.tab-snapshots.v1', maxSets=12, maxTabs=20;
const permission={permissions:['tabs']};
function website(raw){
  if(typeof raw!=='string'||raw.length>1800)return null;
  try{
    const u=new URL(raw);
    if(u.protocol!=='https:'||u.username||u.password||['chromewebstore.google.com','chrome.google.com'].includes(u.hostname))return null;
    return u;
  }catch{return null}
}
export function snapshotURL(raw){
  const u=website(raw);
  if(!u)return null;
  u.search='';u.hash='';
  return u.href;
}
function setsFromStorage(){
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');
    if(!Array.isArray(saved))return [];
    return saved.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&Array.isArray(x.urls)).slice(0,maxSets)
      .map(x=>({id:x.id,name:x.name.trim().slice(0,48)||'Tab snapshot',urls:[...new Set(x.urls.slice(0,maxTabs).map(snapshotURL).filter(Boolean))]})).filter(x=>x.urls.length);
  }catch{return []}
}
function tabList(items){
  return (Array.isArray(items)?items:[]).filter(t=>Number.isInteger(t.id)&&!t.incognito&&website(t.url)).slice(0,200).map(t=>(
    {id:t.id,url:t.url,title:typeof t.title==='string'?t.title.slice(0,200):'',active:!!t.active}
  ));
}
const workbenchCategories=[
  ['Build & code',['github.com','github.io','gitlab.com','codepen.io','stackoverflow.com','developer.mozilla.org','developer.chrome.com','kaggle.com','huggingface.co']],
  ['AI & assistants',['chatgpt.com','claude.ai','perplexity.ai','gemini.google.com','grok.com','aistudio.google.com']],
  ['Docs & files',['docs.google.com','drive.google.com','notion.so','notion.site','dropbox.com','office.com','sharepoint.com']],
  ['Messages & calendar',['mail.google.com','calendar.google.com','outlook.com','slack.com','discord.com','teams.microsoft.com']],
  ['Video & audio',['youtube.com','youtu.be','twitch.tv','spotify.com','soundcloud.com','vimeo.com']],
  ['Social & community',['reddit.com','x.com','twitter.com','instagram.com','tiktok.com','linkedin.com','mastodon.social']],
  ['Shopping',['amazon.com','ebay.com','etsy.com','walmart.com','target.com','bestbuy.com']]
];
export function buildTabGroups(tabs){
  const buckets=new Map();
  for(const tab of tabs){
    const url=website(tab.url);
    if(!url||tab.incognito)continue;
    const host=url.hostname.replace(/^www\./,'');
    const theme=workbenchCategories.find(([,sites])=>sites.some(site=>host===site||host.endsWith('.'+site)))?.[0];
    const key=theme?'topic:'+theme:'site:'+host;
    if(!buckets.has(key))buckets.set(key,{key,label:theme||host,tabs:[]});
    buckets.get(key).tabs.push(tab);
  }
  return [...buckets.values()].sort((a,b)=>b.tabs.length-a.tabs.length||a.label.localeCompare(b.label));
}
export function TabsWorkbench({boardId,nodeId}){
  const api=globalThis.chrome, available=!api?.extension?.inIncognitoContext&&!!(api?.permissions?.contains&&api?.permissions?.request&&api?.tabs?.query&&api?.tabs?.update&&api?.tabs?.create);
  const [tabs,setTabs]=useState([]),[query,setQuery]=useState(''),[name,setName]=useState(''),[sets,setSets]=useState(setsFromStorage);
  const [status,setStatus]=useState(''),[busy,setBusy]=useState(false),[confirmId,setConfirm]=useState(null),[loaded,setLoaded]=useState(false);
  const [groupMode,setGroupMode]=useState('off'),[modelGroups,setModelGroups]=useState(null),[includeTitles,setTitles]=useState(false);
  const working=useRef(false), generation=useRef(0);
  const refreshState=()=>{generation.current++;setTabs([]);setLoaded(false);setConfirm(null);setGroupMode('off');setModelGroups(null)};
  useEffect(()=>{
    const revoked=event=>{if(event.permissions?.includes('tabs')){refreshState();setStatus('Tab access removed. Saved snapshots remain local.')}};
    const sync=event=>{if(event.key===storageKey)setSets(setsFromStorage())};
    api?.permissions?.onRemoved?.addListener(revoked);
    window.addEventListener('storage',sync);
    return()=>{generation.current++;api?.permissions?.onRemoved?.removeListener(revoked);window.removeEventListener('storage',sync)};
  },[api]);
  useEffect(()=>{
    let alive=true;
    if(boardId&&nodeId&&loaded)listOpenTabs().then(items=>{if(alive)setLiveWorkflowData(boardId,nodeId,{tabs:items})}).catch(()=>{if(alive)setLiveWorkflowData(boardId,nodeId,undefined)});
    return()=>{alive=false;if(boardId&&nodeId)setLiveWorkflowData(boardId,nodeId,undefined)};
  },[boardId,nodeId,loaded,tabs]);
  useEffect(()=>{
    const changed=()=>{if(loaded)void api.tabs.query({currentWindow:true}).then(rows=>setTabs(tabList(rows))).catch(()=>{})};
    window.addEventListener('groovy:tab-workflow-applied',changed);
    return()=>window.removeEventListener('groovy:tab-workflow-applied',changed);
  },[loaded,api]);
  async function run(action){
    if(working.current||!available)return;
    const version=generation.current;
    const valid=()=>version===generation.current;
    working.current=true;setBusy(true);setStatus('');
    try{await action(valid)}catch{if(valid())setStatus('Chrome could not complete that action. Try again.') }
    finally{working.current=false;setBusy(false)}
  }
  function refresh(){
    run(async valid=>{
      // Call request directly in the button's user gesture, before awaiting anything.
      const granted=await api.permissions.contains(permission)||await api.permissions.request(permission);
      if(!valid())return;
      if(!granted){refreshState();setStatus('Tab access wasn’t granted. Saved snapshots still work.');return}
      const current=tabList(await api.tabs.query({currentWindow:true}));
      if(valid()){setTabs(current);setGroupMode('off');setModelGroups(null);setLoaded(true);setStatus(current.length?'Tabs in this window loaded.':'No supported HTTPS tabs are open in this window.')}
    });
  }
  function activate(id){
    run(async valid=>{
      if(!await api.permissions.contains(permission)){refreshState();setStatus('Tab access is off. Load tabs again to reconnect.');return}
      const current=tabList(await api.tabs.query({currentWindow:true}));
      if(!valid())return;
      if(!current.some(t=>t.id===id)){setTabs(current);setStatus('That tab is no longer in this window.');return}
      await api.tabs.update(id,{active:true});if(valid())setTabs(current.map(t=>({...t,active:t.id===id})));
    });
  }
  function persist(next){
    try{localStorage.setItem(storageKey,JSON.stringify(next));setSets(next);return true}
    catch{setStatus('This browser couldn’t save the snapshot.');return false}
  }
  function save(){
    run(async valid=>{
      const title=name.trim().slice(0,48);
      if(!title){setStatus('Enter a snapshot name first.');return}
      if(!await api.permissions.contains(permission)){refreshState();setStatus('Load tabs again to grant access first.');return}
      const current=tabList(await api.tabs.query({currentWindow:true}));
      if(!valid())return;
      const urls=[...new Set(current.map(t=>snapshotURL(t.url)).filter(Boolean))].slice(0,maxTabs);
      if(!urls.length){setTabs(current);setStatus('There are no HTTPS tabs to save.');return}
      const old=setsFromStorage();
      if(old.length>=maxSets){setStatus('You can keep 12 snapshots. Delete one to make room.');return}
      if(persist([{id:crypto.randomUUID(),name:title,urls},...old])){setName('');setTabs(current);setStatus('Saved '+urls.length+' tabs on this device.')}
    });
  }
  function restore(snapshot){
    run(async valid=>{
      const urls=snapshot.urls.map(snapshotURL).filter(Boolean).slice(0,maxTabs);
      let count=0,reused=0;
      for(const url of urls){
        if(!valid())break;
        try{const result=await openOrFocus(url,{active:false});if(result==='reused')reused++;else count++}catch{/* report partial success */}
      }
      if(valid()){setConfirm(null);setStatus('Opened '+count+' of '+urls.length+' tabs.'+(reused?' '+reused+' already open.':'')+' Your current tabs weren’t closed.')}
    });
  }
  const narrowed=tabs.filter(t=>(t.title+' '+new URL(t.url).hostname).toLowerCase().includes(query.trim().toLowerCase()));
  const provider=tabAIProvider();
  const outgoing=tabs.slice(0,40).map((tab,id)=>({id,site:new URL(tab.url).hostname,...(includeTitles&&tab.title?{title:tab.title.slice(0,100)}:{})}));
  function requestGroups(){
    if(!provider){setStatus('Connect a model in AI Chat first. Local suggestions still work.');return}
    run(async valid=>{
      try{const raw=await tabAISuggestions(outgoing,provider.id);if(valid()){setModelGroups(checkedTabGroups(raw,tabs));setGroupMode('preview');setStatus('AI suggestions ready. Review before applying.');}}
      catch(e){if(valid())setStatus(e.message);}
    });
  }
  const displayed=groupMode==='preview'?tabs:narrowed, displayedIds=new Set(displayed.map(t=>t.id));
  const groups=groupMode==='off'||groupMode==='aiConsent'?[]:modelGroups?modelGroups.map(g=>({...g,tabs:g.tabs.filter(t=>displayedIds.has(t.id))})).filter(g=>g.tabs.length):buildTabGroups(displayed);
  const tabItems=items=>items.map(t=><li key={t.id}><button type="button" disabled={busy} onClick={()=>activate(t.id)}><SiteMark url={t.url} name={t.title||new URL(t.url).hostname}/><span className="workbench-tab-text"><strong>{t.title||new URL(t.url).hostname}</strong><small>{new URL(t.url).hostname}</small></span>{t.active&&<span className="workbench-active">Active</span>}</button></li>);
  return <section className="tab-workbench tab-workbench-compact" aria-label="Tab workbench">
    <div className="workbench-topbar">
      <span className="workbench-count">{loaded?<><strong>{tabs.length}</strong> open {tabs.length===1?'tab':'tabs'}</>:'Open tabs'}</span>
      <button type="button" disabled={busy||!available} onClick={refresh}>{loaded?'Refresh open tabs':'Load open tabs'}</button>
    </div>
    {!available&&<p className="workbench-empty">Live tabs are available in Chrome with the installed extension.</p>}
    {loaded&&<>
    <div className="tab-workbench-controls workbench-list-tools">
      <label className="workbench-filter"><span className="sr-only">Filter tabs</span><input aria-label="Search titles and sites" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search titles and sites"/></label>
      {groupMode==='off'&&<button type="button" disabled={busy||!tabs.length} onClick={()=>{setModelGroups(null);setGroupMode('preview')}}>Suggest groups</button>}
      {groupMode==='off'&&<button type="button" disabled={busy||!tabs.length} onClick={()=>{setTitles(false);setGroupMode('aiConsent')}}>Group with AI</button>}
      {groupMode==='applied'&&<button type="button" disabled={busy} onClick={()=>{setGroupMode('off');setStatus('Showing the original tab list.')}}>Show ungrouped list</button>}
    </div>
    {groupMode==='aiConsent'&&<section className="tab-workbench-review" aria-label="Review tab data for AI">
      <h3>Review before sending</h3><p>{provider?'Send up to 40 open tabs’ hostnames to '+provider.label+' for grouping. No URLs, paths, browsing history or chat messages are included.':'Connect a model in AI Chat to send a grouping request, or use local suggestions.'}</p>
      <label><input type="checkbox" checked={includeTitles} disabled={busy} onChange={e=>setTitles(e.target.checked)}/> Also include page titles</label>
      <details><summary>Review exact tab data ({outgoing.length})</summary><ul>{outgoing.map(t=><li key={t.id}>{t.site}{t.title?' · '+t.title:''}</li>)}</ul></details>
      <div className="tab-workbench-controls"><button type="button" disabled={busy} onClick={requestGroups}>Send to AI for grouping</button><button type="button" disabled={busy} onClick={()=>setGroupMode('off')}>Cancel</button></div>
    </section>}
    {groupMode==='preview'&&<section className="tab-workbench-review tab-workbench-groups" aria-label="Group preview">
      <h3>Group preview</h3><p>{modelGroups?'Suggested by the selected AI provider.':'Suggested from website names on this device.'} Applying changes this list only, not Chrome’s tab bar.</p>
      {groups.map(g=><div className="tab-workbench-group" key={g.key}><strong>{g.label} · {g.tabs.length}</strong><ul>{g.tabs.map(t=><li key={t.id}>{t.title||new URL(t.url).hostname}</li>)}</ul></div>)}
      <div className="tab-workbench-controls"><button type="button" disabled={busy} onClick={()=>{setGroupMode('applied');setStatus('Groups applied in the Workbench. Chrome’s tab bar is unchanged.')}}>Apply to Workbench</button><button type="button" disabled={busy} onClick={()=>setGroupMode('off')}>Cancel grouping</button></div>
    </section>}
    {groupMode==='applied'&&<div className="tab-workbench-groups" aria-label="Grouped tabs">{groups.map(g=><details open className="tab-workbench-group" key={g.key}><summary>{g.label} <span>{g.tabs.length}</span></summary><ul className="tab-workbench-list">{tabItems(g.tabs)}</ul></details>)}</div>}
    {groupMode==='off'&&<ul className="tab-workbench-list">{tabItems(narrowed)}</ul>}
    {groupMode!=='preview'&&!narrowed.length&&<p>No tabs match.</p>}
    <form className="tab-workbench-controls" onSubmit={e=>{e.preventDefault();save()}}><label>Snapshot name <input maxLength={48} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Research session"/></label><button type="submit" disabled={busy||!name.trim()}>Save current window</button></form>
    <small>Saves up to 20 distinct HTTPS pages without titles, query strings or fragments. Filters don’t change which tabs are saved.</small></>}
    <div className="workbench-snapshot-heading"><h3>Saved snapshots</h3><span>{sets.length}</span></div>
    {!sets.length&&<p className="workbench-empty">No saved snapshots yet.</p>}
    <ul className="tab-workbench-list tab-workbench-snapshots">{sets.map(s=><li key={s.id}><strong>{s.name}</strong><small>{s.urls.length} {s.urls.length===1?'tab':'tabs'}</small>
    {confirmId===s.id?<div className="tab-workbench-review"><p>Open {s.urls.length} {s.urls.length===1?'tab':'tabs'} in this window?</p><ul>{s.urls.map(url=><li key={url}>{new URL(url).hostname}</li>)}</ul><button type="button" disabled={busy} onClick={()=>restore(s)}>Open {s.urls.length} {s.urls.length===1?'tab':'tabs'}</button><button type="button" disabled={busy} onClick={()=>setConfirm(null)}>Cancel</button></div>:<><button type="button" disabled={busy||!available} onClick={()=>setConfirm(s.id)}>Review &amp; restore</button><button type="button" disabled={busy} aria-label={'Delete snapshot '+s.name} onClick={()=>{if(persist(setsFromStorage().filter(x=>x.id!==s.id)))setStatus('Snapshot deleted. No tabs were closed.')}}>Delete</button></>}
    </li>)}</ul>
    <output role="status" aria-live="polite">{status}</output>
  </section>
}
