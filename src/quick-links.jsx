import React,{useEffect,useRef,useState} from 'react';
import {SiteMark,siteFor,usePins} from './panels.jsx';
import {hostOf,safe,useTopSites} from './top-sites.jsx';

export function rankQuickLinks(rows,pins){
 const seen=new Set(pins.map(row=>safe(row[1])).filter(Boolean).map(hostOf));
 const out=[];
 for(const row of Array.isArray(rows)?rows:[]){
  const url=safe(row?.url);
  if(!url||seen.has(hostOf(url)))continue;
  const host=hostOf(url);seen.add(host);
  // Keep Chrome's order; drop paths, query strings, and private page titles.
  out.push({host,url:url.origin+'/',name:siteFor(url.origin)?.name||host});
  if(out.length===8)break;
 }
 return out;
}
const moreKey='groovy.quick-links.more.v1',scope={permissions:['history']};
function canReadMore(){
 const api=globalThis.chrome;
 return Boolean((api?.runtime?.id||api?.history?.search)&&api?.permissions?.request&&!api?.extension?.inIncognitoContext);
}
async function frequentOrigins(ask=false){
 const api=globalThis.chrome;
 if(!canReadMore())throw Error('Browsing history is unavailable here.');
 const granted=ask?await api.permissions.request(scope):await api.permissions.contains(scope);
 if(!granted)throw Error('Browsing history access wasn’t granted.');
 if(!api.history?.search)throw Error('Browsing history is unavailable here.');
 const rows=await api.history.search({text:'',startTime:Date.now()-21*86400000,maxResults:300});
 const grouped=new Map();
 for(const row of rows){
  const url=safe(row?.url);
  if(!url)continue;
  const host=hostOf(url),prior=grouped.get(host),weight=Math.max(1,Math.min(100,Number(row.visitCount)||1)),last=Number(row.lastVisitTime)||0;
  grouped.set(host,{url:prior?.url||url.origin+'/',weight:(prior?.weight||0)+weight,last:Math.max(prior?.last||0,last)});
 }
 return [...grouped.values()].sort((a,b)=>b.weight-a.weight||b.last-a.last).map(({url})=>({url}));
}
export function QuickLinks({custom=[]}){
 const pins=usePins(), {phase,rows,enable,refresh}=useTopSites();
 const [more,setMore]=useState(()=>localStorage.getItem(moreKey)==='yes'&&canReadMore()),[busy,setBusy]=useState(false);
 const [extra,setExtra]=useState([]),[notice,setNotice]=useState('');
 const revision=useRef(0);
 async function readMore(ask=false){
  const id=++revision.current;setBusy(true);setNotice('');
  try{
   const result=await frequentOrigins(ask);if(revision.current!==id)return;
   if(ask){localStorage.setItem(moreKey,'yes');setMore(true)}
   setExtra(result);setNotice(result.length?'':'No other browsing history found.');
  }catch(err){if(revision.current===id){setExtra([]);setNotice(err.message);if(!ask){localStorage.removeItem(moreKey);setMore(false)}}}
  finally{if(revision.current===id)setBusy(false)}
 }
 useEffect(()=>{
  const revoke=change=>{if(!change.permissions?.includes('history'))return;revision.current++;localStorage.removeItem(moreKey);setMore(false);setExtra([]);setBusy(false)};
  const events=globalThis.chrome?.permissions?.onRemoved;events?.addListener(revoke);
  if(more)readMore();
  return()=>{revision.current++;events?.removeListener(revoke)}
 },[]);
 function disableMore(){
  revision.current++;localStorage.removeItem(moreKey);setMore(false);setExtra([]);setNotice('');setBusy(false);
 }
 const top=rankQuickLinks(more?[...extra,...rows]:rows,pins);
 return <section className="quick-sites" aria-label="Frequently visited sites">
  <div className="quick-sites-heading"><span>Most visited</span>{(phase==='ready'||more)&&<button type="button" aria-label="Refresh Quick Links" title="Refresh" onClick={()=>{refresh();if(more)readMore()}}>↻</button>}</div>
  {canReadMore()&&(more||top.length<8)&&<div className="quick-sites-more">
    {more?<button type="button" onClick={disableMore}>Stop using browsing history</button>:<button type="button" disabled={busy} onClick={()=>readMore(true)}>Find more visited sites</button>}
  </div>}
  {top.length>0?<div className="quick-sites-grid">{top.map(site=><a key={site.host} href={site.url} target="_blank" rel="noopener noreferrer" title={site.host}><SiteMark url={site.url} name={site.name}/><span>{site.name}</span></a>)}</div>:
   <div className="quick-sites-empty"><p>{phase==='ready'&&rows.length?'Chrome’s top sites are already in Favorites.':phase==='ready'?'Chrome hasn’t returned any frequent sites yet.':phase==='unavailable'?'Most visited sites are available in the installed Chrome extension.':phase==='declined'?'Access wasn’t granted. Your Favorites are unchanged.':phase==='error'?'Chrome couldn’t load your most visited sites.':'Show sites you visit often. This stays on your device.'}</p>
   {!['ready','unavailable'].includes(phase)&&!more&&<button type="button" onClick={enable}>Enable most visited sites</button>}</div>}
  {!more&&!top.length&&canReadMore()&&<small className="quick-sites-status">Optional: checks recent Chrome history on this device. Keeps Favorites out.</small>}
  {notice&&<small className="quick-sites-status" role="status">{notice}</small>}
  {!!custom.length&&<details className="quick-sites-custom"><summary>Saved links</summary>{custom.flatMap(([name,url])=>safe(url)?[<a key={url} href={url} target="_blank" rel="noopener noreferrer">{name}</a>]:[])}</details>}
 </section>
}
