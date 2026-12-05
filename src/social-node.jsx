import {youtubeLookup,resolveYouTubeChannel,fetchYouTubeText} from './youtube-public.js';
import {ensurePermission} from './permission-setup.js';
import React,{useRef,useState} from 'react';

const YC=/^UC[A-Za-z0-9_-]{22}$/, YV=/^[A-Za-z0-9_-]{11}$/;
const HANDLE=/^(?=.{4,253}$)(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z](?:[a-z\d-]{0,61}[a-z\d])?$/i;
const SHORTCUTS={
  'www.youtube.com':/^\/(?:@[\w.-]+|c\/[\w.-]+|user\/[\w.-]+)\/?$/,
  'www.instagram.com':/^\/[a-z\d_.]+\/?$/i,
  'www.tiktok.com':/^\/@[a-z\d_.-]+\/?$/i,
  'x.com':/^\/[a-z\d_]+\/?$/i,
  'www.threads.com':/^\/@[a-z\d_.]+\/?$/i,
  'www.reddit.com':/^\/(?:r|u|user)\/[a-z\d_-]+\/?$/i,
  'www.facebook.com':/^\/[a-z\d_.-]+\/?$/i,
  'mastodon.social':/^\/@[a-z\d_.-]+\/?$/i
};
const aliases={'youtube.com':'www.youtube.com','instagram.com':'www.instagram.com','tiktok.com':'www.tiktok.com','twitter.com':'x.com','www.twitter.com':'x.com','threads.com':'www.threads.com','www.threads.net':'www.threads.com','threads.net':'www.threads.com','reddit.com':'www.reddit.com','facebook.com':'www.facebook.com'};

export function socialSource(raw){
  const text=String(raw||'').trim();
  if(YC.test(text))return {kind:'youtube',profile:'https://www.youtube.com/channel/'+text,endpoint:'https://www.youtube.com/feeds/videos.xml?channel_id='+text,id:text};
  let bsky=HANDLE.test(text)&&text.endsWith('.bsky.social')?text:'';
  let url;
  if(!bsky){
    try{url=new URL(text)}catch{throw Error('Enter a full HTTPS profile URL or a YouTube channel ID.')}
    if(url.protocol!=='https:'||url.username||url.password||url.port)throw Error('Use an HTTPS profile URL without credentials or a custom port.');
    const host=aliases[url.hostname]||url.hostname;
    if(host==='bsky.app'){const m=/^\/profile\/([^/]+)\/?$/.exec(url.pathname);if(!m||!HANDLE.test(m[1]))throw Error('Paste a Bluesky profile URL containing a handle.');bsky=m[1];}
    else if(host==='www.youtube.com'){
      const m=/^\/channel\/([^/]+)\/?$/.exec(url.pathname);
      const feed=/^\/(?:xml\/)?feeds\/videos\.xml$/.test(url.pathname)?url.searchParams.get('channel_id'):null;
      const channel=m?.[1]||feed;
      if(YC.test(channel||''))return socialSource(channel);
    }
    if(!bsky&&Object.hasOwn(SHORTCUTS,host)&&SHORTCUTS[host].test(url.pathname))
      return {kind:'link',profile:'https://'+host+url.pathname};
    if(!bsky)throw Error('Live previews support YouTube channel IDs and Bluesky profiles. Other supported platforms accept public profile links as shortcuts.');
  }
  return {kind:'bluesky',profile:'https://bsky.app/profile/'+bsky,endpoint:'https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?'+new URLSearchParams({actor:bsky,filter:'posts_no_replies',limit:'8'}),id:bsky};
}

async function boundedText(url,accept){
  const res=await fetch(url,{method:'GET',headers:{Accept:accept},credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error(res.status===429?'Rate limited. Try again later.':res.status===404?'That public profile or channel was not found.':'Provider returned HTTP '+res.status+'.');
  if(!res.body)throw Error('The provider returned no feed.');
  const reader=res.body.getReader(), decoder=new TextDecoder();let text='',size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>524288){await reader.cancel();throw Error('Feed exceeded the 512 KB limit.')}text+=decoder.decode(value,{stream:true});}}finally{reader.releaseLock()}
  return text+decoder.decode();
}

const atom='http://www.w3.org/2005/Atom',yt='http://www.youtube.com/xml/schemas/2015';
const compact=(s,max)=>typeof s==='string'?s.trim().replace(/\s+/g,' ').slice(0,max):'';
const feedTime=s=>{const d=typeof s==='string'?Date.parse(s):NaN;return Number.isFinite(d)?d:0};
const dateLabel=s=>{const d=new Date(s);return Number.isFinite(d.valueOf())?d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):''};
export function parseVideoFeed(raw,source){
  if(/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(raw))throw Error('Feed included an unsupported declaration.');
  const doc=new DOMParser().parseFromString(raw,'application/xml');
  if(doc.documentElement?.localName!=='feed'||doc.documentElement?.namespaceURI!==atom||doc.getElementsByTagName('parsererror').length)throw Error('YouTube did not return a valid Atom feed.');
  const get=(entry,ns,tag)=>entry.getElementsByTagNameNS(ns,tag)[0]?.textContent;
  return Array.from(doc.getElementsByTagNameNS(atom,'entry')).flatMap(entry=>{
    const id=get(entry,yt,'videoId');
    if(!YV.test(id||'')||get(entry,yt,'channelId')!==source.id)return [];
    return [{id,title:compact(get(entry,atom,'title'),180)||'Video',published:dateLabel(get(entry,atom,'published')),time:feedTime(get(entry,atom,'published')),url:'https://www.youtube.com/watch?v='+id}];
  }).slice(0,6);
}
export function parseBlueFeed(raw,source){
  const data=JSON.parse(raw);
  if(!Array.isArray(data?.feed))throw Error('Bluesky did not return a valid feed.');
  return data.feed.flatMap(row=>{
    const p=row?.post, handle=p?.author?.handle, id=/^at:\/\/(?:did:[^/]+)\/app\.bsky\.feed\.post\/([A-Za-z0-9._~-]{1,80})$/.exec(p?.uri||'')?.[1];
    if(row?.reason||!id||typeof handle!=='string'||handle.toLowerCase()!==source.id.toLowerCase()||p.record?.$type!=='app.bsky.feed.post')return [];
    return [{id,title:compact(p.record.text,260)||'Post',published:dateLabel(p.record.createdAt),time:feedTime(p.record.createdAt),url:'https://bsky.app/profile/'+handle+'/post/'+id}];
  }).slice(0,6);
}

export function SocialNode({widget={},save=()=>{}}){
  const [draft,setDraft]=useState(()=>String(widget.socialProfile||'')),[input,setInput]=useState(()=>String(widget.socialProfile||''));
  const [items,setItems]=useState([]),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const generation=useRef(0);
  let source;try{if(input)source=socialSource(input)}catch{}
  function configure(e){
    e.preventDefault();
    try{const next=socialSource(draft);generation.current++;setInput(next.profile);setDraft(next.profile);setItems([]);setBusy(false);setMessage('');save({socialProfile:next.profile});}
    catch(error){setMessage(error.message)}
  }
  async function refresh(){
    if(busy||!source?.endpoint)return;
    let ticket=++generation.current;setBusy(true);setMessage('Loading public posts…');
    try{
      const origin=new URL(source.endpoint).origin;
      if(!await ensurePermission({origins:[origin+'/*']}))throw Error('Site permission was not granted.');
      if(ticket!==generation.current)return;
      const video=source.kind==='youtube';
      const text=await boundedText(source.endpoint,video?'application/atom+xml, application/xml, text/xml':'application/json');
      const list=video?parseVideoFeed(text,source):parseBlueFeed(text,source);
      if(ticket!==generation.current)return;
      setItems(list);setMessage(list.length?'':'No recent public posts found.');
    }catch(error){if(ticket===generation.current)setMessage(error.name==='TimeoutError'?'The provider timed out. Try again.':error.name==='TypeError'?'Could not reach the public feed. Check connectivity or open the profile.':error.message)}
    finally{if(ticket===generation.current)setBusy(false)}
  }
  return <section className="social-node" aria-label="Social updates">
    <form className="social-node-config" onSubmit={configure}>
      <label>Public social profile<input type="text" maxLength={320} placeholder="Profile URL or YouTube channel ID" value={draft} onChange={e=>setDraft(e.target.value)}/></label>
      <button type="submit">Save profile</button>
    </form>
    <small>YouTube channel IDs and Bluesky support public updates. No browser login is shared.</small>
    {source&&<div className="social-node-actions">
      <a href={source.profile} target="_blank" rel="noopener noreferrer">Open profile ↗</a>
      {source.endpoint&&<button type="button" onClick={refresh} disabled={busy}>Refresh posts</button>}
      {source.kind==='link'&&<small>Shortcut only. Signed-in feeds open on the original site.</small>}
    </div>}
    {items.length>0&&<ol className="social-node-posts">{items.map(item=><li key={item.id}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title} ↗</a>{item.published&&<small>{item.published}</small>}</li>)}</ol>}
    <output aria-live="polite">{message}</output>
  </section>;
}

const maxSources=8, maxRead=150, maxSaved=40;
function publicURL(raw,base){
  const u=new URL(raw,base), h=u.hostname;
  if(u.protocol!=='https:'||u.username||u.password||u.port||!h.includes('.')||/^\d[\d.]*$/.test(h)||h.includes(':')||/(^|\.)(localhost|local|internal|lan|home|test|invalid|example|onion)\.?$/i.test(h)||u.href.length>380)throw Error('Use a public HTTPS URL without credentials or a custom port.');
  u.hash='';return u;
}
export function timelineSource(raw,allowRSS=false){
  let yt;
  try{yt=youtubeLookup(raw)}catch{}
  if(yt?.id)return socialSource(yt.id);
  if(yt?.handle)return {kind:'youtube',profile:yt.url,endpoint:yt.url,handle:yt.handle};
  try{return socialSource(raw)}catch(error){if(!allowRSS)throw error}
  const u=publicURL(String(raw).trim());
  if([...u.searchParams.keys()].some(k=>/(?:token|auth|pass|secret|key|signature|session|credential)/i.test(k)))throw Error('Use a public feed URL without keys or tokens.');
  return {kind:'rss',profile:u.href,endpoint:u.href,id:u.href};
}
export function parsePublicXML(raw,source){
  if(/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(raw))throw Error('Feed included an unsupported declaration.');
  const doc=new DOMParser().parseFromString(raw,'application/xml'),root=doc.documentElement;
  const isAtom=root?.localName==='feed'&&root.namespaceURI===atom;
  if(doc.getElementsByTagName('parsererror').length||!(root?.localName==='rss'||isAtom))throw Error('This URL did not return an RSS or Atom feed.');
  const entries=[...root.getElementsByTagNameNS(isAtom?atom:'*',isAtom?'entry':'item')];
  const children=(entry,name)=>[...entry.children].filter(e=>e.localName===name&&(!isAtom||e.namespaceURI===atom));
  const get=(entry,name)=>children(entry,name)[0]?.textContent;
  return entries.slice(0,24).flatMap(entry=>{
    const link=isAtom?children(entry,'link').find(x=>!x.hasAttribute('rel')||x.getAttribute('rel')==='alternate')?.getAttribute('href'):get(entry,'link');
    if(!link?.trim())return [];
    let url;try{url=publicURL(link.trim(),source.endpoint).href}catch{return []}
    const date=isAtom?get(entry,'published')||get(entry,'updated'):get(entry,'pubDate');
    const title=compact(get(entry,'title'),180)||'Untitled post';
    return [{id:url,title,url,time:feedTime(date),published:dateLabel(date)}];
  }).slice(0,10);
}
function storedSources(w){
  const items=Array.isArray(w?.socialSources)?w.socialSources:typeof w?.socialProfile==='string'?[w.socialProfile]:[];
  return [...new Set(items.slice(0,maxSources).flatMap(s=>{try{return typeof s==='string'?[timelineSource(s,true).profile]:[]}catch{return []}}))];
}
function sourceLabel(v){
  const u=new URL(v.profile);
  if(v.kind==='youtube')return 'YouTube · '+(v.handle||v.id.slice(0,7)+'…');
  if(v.kind==='bluesky')return v.id;
  return u.hostname+(u.pathname==='/'?'':compact(u.pathname,32));
}
function savedItems(w){
  return Array.isArray(w?.socialSaved)?w.socialSaved.slice(0,maxSaved).flatMap(item=>{
    try{
      if(!item||typeof item.key!=='string'||item.key.length>800||typeof item.source!=='string')return [];
      return [{key:item.key,source:timelineSource(item.source,true).profile,sourceName:compact(item.sourceName,56),title:compact(item.title,260)||'Post',url:publicURL(item.url).href,time:Number.isFinite(item.time)?item.time:0,published:compact(item.published,40)}];
    }catch{return []}
  }):[];
}
async function timelineFetch(source){
  const target=source.handle?socialSource(await resolveYouTubeChannel({handle:source.handle,url:source.endpoint})):source;
  const xml=source.kind!=='bluesky',accept=xml?'application/atom+xml, application/rss+xml, application/xml, text/xml':'application/json';
  const raw=source.kind==='youtube'?await fetchYouTubeText(target.endpoint,accept):await boundedText(target.endpoint,accept);
  const list=source.kind==='youtube'?parseVideoFeed(raw,target):source.kind==='bluesky'?parseBlueFeed(raw,source):parsePublicXML(raw,source);
  return list.map(({id,...rest})=>({...rest,key:source.profile+'|'+id,source:source.profile,sourceName:sourceLabel(source)}));
}
export function SocialFeedNode({widget={},save=()=>{}}){
  const initial=storedSources(widget);
  const [sources,setSources]=useState(initial),state=useRef(initial);
  const [read,setRead]=useState(()=>new Set(Array.isArray(widget.socialRead)?widget.socialRead.filter(k=>typeof k==='string'&&k.length<=800).slice(0,maxRead):[]));
  const [saved,setSaved]=useState(()=>savedItems(widget)),[rows,setRows]=useState({});
  const [draft,setDraft]=useState(''),[kind,setKind]=useState('social'),[view,setView]=useState('Latest'),[filter,setFilter]=useState(''),[query,setQuery]=useState('');
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');const pending=useRef(false);
  const active=sources.map(s=>timelineSource(s,true));
  function changeSources(next){state.current=next;setSources(next);save({socialSources:next})}
  function add(e){
    e.preventDefault();if(pending.current)return;try{
      const src=kind==='rss'?timelineSource(draft,true):timelineSource(draft,false);
      if(state.current.includes(src.profile))throw Error('This source is already on your timeline.');
      if(state.current.length>=maxSources)throw Error('Remove a source before adding another (eight maximum).');
      changeSources([...state.current,src.profile]);setDraft('');setView('Latest');setFilter('');setQuery('');
      if(src.endpoint)void refresh([src],true);else setMessage('Shortcut saved. This site does not show posts in Groovy Tab.');
    }catch(error){setMessage(error.message)}
  }
  function remove(src){
    changeSources(state.current.filter(s=>s!==src.profile));setRows(prev=>{const next={...prev};delete next[src.profile];return next});
    if(filter===src.profile)setFilter('');setMessage('Source removed. Any saved posts stay in Saved.');
  }
  async function refresh(list,interactive=false){
    if(pending.current)return;
    const targets=list.filter(s=>s.endpoint);
    if(!targets.length){setMessage('Add a public feed first.');return}
    pending.current=true;setBusy(true);setMessage('Checking public feeds…');
    try{
      const results=await Promise.all(targets.map(async source=>{
        const spec={origins:[new URL(source.endpoint).origin+'/*']};
        try{
          const ok=interactive?await ensurePermission(spec):await globalThis.chrome?.permissions?.contains?.(spec);
          if(!ok)return {source,problem:interactive?'permission was not granted':'not connected'};
          return {source,items:await timelineFetch(source)};
        }catch(error){return {source,problem:error.name==='TimeoutError'?'timed out':error.name==='TypeError'?'could not connect':error.message}}
      }));
      setRows(prev=>{const next={...prev};for(const r of results)if(r.items&&state.current.includes(r.source.profile))next[r.source.profile]=r.items;return next});
      const problems=results.filter(x=>x.problem).map(x=>sourceLabel(x.source)+': '+x.problem);
      if(problems.length)setMessage(problems.join(' · '));
      else setMessage(results.some(x=>x.items?.length)?'Timeline updated.':'No recent public posts found.');
    }finally{pending.current=false;setBusy(false)}
  }
  function toggleRead(key){
    const next=new Set(read);if(next.has(key))next.delete(key);else next.add(key);
    const kept=[...next].slice(-maxRead);setRead(new Set(kept));save({socialRead:kept});
  }
  function toggleSaved(item){
    const next=saved.some(s=>s.key===item.key)?saved.filter(s=>s.key!==item.key):[item,...saved].slice(0,maxSaved);
    setSaved(next);save({socialSaved:next});
  }
  const items=(view==='Saved'?saved:Object.values(rows).flat()).filter(i=>(!filter||i.source===filter)&&(view!=='Unread'||!read.has(i.key))&&i.title.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>b.time-a.time);
  return <section className="social-feed-reader" aria-label="Social Feed timeline">
    <div className="social-feed-toolbar">
      <div role="group" aria-label="Timeline view">{['Latest','Unread','Saved'].map(v=><button type="button" key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{v}</button>)}</div>
      <button type="button" disabled={busy} onClick={()=>refresh(active)}>Refresh feeds</button>
    </div>
    <div className="social-feed-filters">
      <input aria-label="Search posts" placeholder="Search posts" value={query} maxLength={120} onChange={e=>setQuery(e.target.value)}/>
      <select aria-label="Filter by source" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All sources</option>{active.map(src=><option key={src.profile} value={src.profile}>{sourceLabel(src)}</option>)}</select>
    </div>
    <output aria-live="polite">{message}</output>
    {items.length?<ol className="social-feed-items">{items.map(item=><li key={item.key} data-read={read.has(item.key)}>
      <div className="social-feed-meta"><small>{item.sourceName}{item.published?' · '+item.published:''}</small>{!read.has(item.key)&&<span>New</span>}</div>
      <a href={item.url} target="_blank" rel="noopener noreferrer" onClick={()=>{if(!read.has(item.key))toggleRead(item.key)}}>{item.title} ↗</a>
      <div className="social-feed-actions"><button type="button" onClick={()=>toggleRead(item.key)}>{read.has(item.key)?'Mark unread':'Mark read'}</button><button type="button" aria-pressed={saved.some(s=>s.key===item.key)} onClick={()=>toggleSaved(item)}>{saved.some(s=>s.key===item.key)?'★ Saved':'☆ Save'}</button></div>
    </li>)}</ol>:<p className="social-feed-empty">{view==='Saved'?'Saved posts appear here.':view==='Unread'?'No unread posts in this view.':!active.some(src=>src.endpoint)?'Add a YouTube channel, Bluesky profile or public RSS feed to see posts here.':'No posts loaded yet. Use Load posts to connect a source.'}</p>}
    <details className="social-feed-sources" open={!Object.keys(rows).length||undefined}>
      <summary>Manage sources ({active.length})</summary>
      <form onSubmit={add}>
        <select aria-label="Source type" value={kind} onChange={e=>setKind(e.target.value)}><option value="social">Social profile or channel</option><option value="rss">Public RSS / Atom feed</option></select>
        <input required aria-label="New feed source" maxLength={380} placeholder={kind==='rss'?'https://site.com/feed.xml':'YouTube @handle or public profile URL'} value={draft} onChange={e=>setDraft(e.target.value)}/>
        <button disabled={busy}>Add source</button>
      </form>
      <small>Read public YouTube, Bluesky and RSS posts here. Private accounts and unsupported sites are shortcuts only. Refresh feeds uses access already granted.</small>
      {active.map(src=><div className="social-feed-source" key={src.profile}><a href={src.profile} target="_blank" rel="noopener noreferrer" title={src.profile}>{sourceLabel(src)} ↗</a>
        {src.endpoint?<button type="button" disabled={busy} onClick={()=>refresh([src],true)}>Load posts</button>:<small>Shortcut only</small>}
        <button type="button" aria-label={'Remove '+sourceLabel(src)} onClick={()=>remove(src)}>Remove</button></div>)}
    </details>
  </section>;
}
