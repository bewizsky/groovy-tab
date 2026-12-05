import React,{useState,useRef,useEffect} from 'react';
import {YouTubeVideoSearch} from './youtube-video-search.jsx';
import {YouTubeAnalyticsPanel} from './youtube-analytics.jsx';
import {YouTubeSetup} from './youtube-setup.jsx';
import {setLiveWorkflowData} from './workflow-live.js';
import {ensurePermission} from './permission-setup.js';
import {socialSource,parseVideoFeed} from './social-node.jsx';

import {youtubeLookup,resolveYouTubeChannel,fetchYouTubeText} from './youtube-public.js';
export {youtubeLookup,youtubeChannelFromHead} from './youtube-public.js';
const origin='https://www.youtube.com',extern={target:'_blank',rel:'noopener noreferrer'};
export function YouTubeFeedNode(props){
  const [tab,setTab]=useState('Uploads'),[seen,setSeen]=useState(()=>new Set(['Uploads'])),[setup,setSetup]=useState(false);
  function choose(name){setTab(name);setSeen(prev=>new Set([...prev,name]))}
  return <section className="youtube-hub" aria-label="YouTube tools">
    <div className="youtube-tools-nav" role="group" aria-label="YouTube tools view">
      {['Uploads','Search','Analytics'].map(name=><button type="button" key={name} aria-pressed={tab===name} onClick={()=>choose(name)}>{name}</button>)}
    </div>
    <div className="youtube-tools-pane" hidden={tab!=='Uploads'}><YouTubeUploads {...props}/></div>
    {seen.has('Search')&&<div className="youtube-tools-pane" hidden={tab!=='Search'}><YouTubeVideoSearch/></div>}
    {seen.has('Analytics')&&<div className="youtube-tools-pane" hidden={tab!=='Analytics'}><YouTubeAnalyticsPanel onSetup={()=>setSetup(true)}/></div>}
    {setup&&<YouTubeSetup close={()=>setSetup(false)}/>}
  </section>
}
function YouTubeUploads({widget={},boardId,save=()=>{}}){
  const [draft,setDraft]=useState(()=>String(widget.socialProfile||'')),[profile,setProfile]=useState(''),[rows,setRows]=useState([]);
  const [text,setText]=useState(''),[order,setOrder]=useState('new'),[message,setMessage]=useState(''),[loading,setLoading]=useState(false);
  const busy=useRef(false);
  async function load(event){
    event.preventDefault();if(busy.current)return;
    let target;try{target=youtubeLookup(draft)}catch(error){setMessage(error.message);return}
    busy.current=true;setLoading(true);setMessage('Finding public uploads…');
    try{
      if(!await ensurePermission({origins:[origin+'/*']}))throw Error('YouTube access was not granted. Click Load channel to try again.');
      const id=await resolveYouTubeChannel(target);
      const source=socialSource(id);
      const next=parseVideoFeed(await fetchYouTubeText(source.endpoint,'application/atom+xml, application/xml, text/xml'),source);
      setRows([...new Map(next.map(row=>[row.id,row])).values()]);setProfile(source.profile);save({socialProfile:source.profile});
      setMessage(next.length?'':'No recent public uploads in this channel feed.');
    }catch(error){
      setMessage(error.name==='TimeoutError'?'YouTube timed out. Try again, or use the channel’s UC ID.':error.name==='TypeError'?'Could not reach a public YouTube feed. Try the channel’s UC ID.':error.message);
    }finally{busy.current=false;setLoading(false)}
  }
  const items=rows.filter(x=>x.title.toLowerCase().includes(text.trim().toLowerCase())).sort((a,b)=>order==='new'?b.time-a.time:a.time-b.time);
  useEffect(()=>{
    if(!boardId||!widget.id)return;
    setLiveWorkflowData(boardId,widget.id,profile?{channel:profile,videos:items.map(({id,title,url,time})=>({id,title,url,published:time>0?new Date(time).toISOString():null}))}:undefined);
  },[boardId,widget.id,profile,rows,text,order]);
  useEffect(()=>()=>{if(boardId&&widget.id)setLiveWorkflowData(boardId,widget.id,undefined)},[boardId,widget.id]);
  return <section className="youtube-feed" aria-label="YouTube public uploads">
    <form className="youtube-load" onSubmit={load}>
      <label>YouTube channel<input required value={draft} maxLength={280} onChange={e=>setDraft(e.target.value)} placeholder="@Eyes4AI or channel URL"/></label>
      <button type="submit" disabled={loading}>{loading?'Loading…':'Load channel'}</button>
    </form>
    {profile&&<div className="youtube-channel-bar"><small>Recent uploads ({rows.length})</small><a href={profile} {...extern}>View channel ↗</a></div>}
    {rows.length>0&&<div className="youtube-feed-filters"><input aria-label="Filter video titles" placeholder="Filter titles" maxLength={100} value={text} onChange={e=>setText(e.target.value)}/><select aria-label="Sort uploads" value={order} onChange={e=>setOrder(e.target.value)}><option value="new">Newest</option><option value="old">Oldest</option></select></div>}
    {items.length>0&&<ol className="youtube-upload-list">{items.map(row=><li key={row.id}><a href={row.url} {...extern}><span className="youtube-upload-play" aria-hidden="true">▶</span><span><strong>{row.title}</strong>{row.published&&<small>{row.published}</small>}</span></a></li>)}</ol>}
    {!items.length&&rows.length>0&&<p>No uploads match this filter.</p>}
    <output aria-live="polite">{message}</output>
    {!profile&&!message&&<small>Loads recent public uploads. No account or API key needed.</small>}
  </section>;
}
