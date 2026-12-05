import React,{useEffect,useRef,useState} from 'react';
import {ensurePermission} from './permission-setup.js';

const origin='https://youtube.googleapis.com';
const maxResults=12;
const videoId=/^[A-Za-z0-9_-]{11}$/;
const keyFormat=/^[A-Za-z0-9_-]{20,128}$/;
const orders=new Set(['relevance','date','viewCount']);
const symbols={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '};
const textValue=(value,limit)=>typeof value==='string'?value
  .replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|amp|quot|apos|lt|gt|nbsp);/gi,(full,entity)=>{
    const lower=entity.toLowerCase();
    if(lower[0]!=='#')return symbols[lower]??full;
    const code=lower[1]==='x'?parseInt(lower.slice(2),16):parseInt(lower.slice(1),10);
    return code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):full;
  }).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,limit):'';

function cleanResults(body){
  if(!Array.isArray(body?.items))throw new Error('YouTube did not return a valid search response.');
  const unique=new Map();
  for(const item of body.items.slice(0,maxResults)){
    const id=item?.id?.videoId;
    if(typeof id!=='string'||!videoId.test(id)||unique.has(id))continue;
    const title=textValue(item.snippet?.title,220);
    if(!title)continue;
    const candidate=item.snippet?.publishedAt;
    const date=typeof candidate==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(candidate)&&Number.isFinite(Date.parse(candidate))?candidate.slice(0,10):'';
    unique.set(id,{id,title,channel:textValue(item.snippet?.channelTitle,100),date});
  }
  return Array.from(unique.values());
}
async function readResponse(response){
  const reader=response.body?.getReader();
  if(!reader)throw new Error('YouTube returned an empty response.');
  const decoder=new TextDecoder();
  let text='',size=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>96*1024){void reader.cancel().catch(()=>{});throw new Error('YouTube returned too much data. Try a narrower search.')}
      text+=decoder.decode(value,{stream:true});
    }
    text+=decoder.decode();
    try{return JSON.parse(text)}catch{throw new Error('YouTube did not return a valid search response.')}
  }finally{reader.releaseLock()}
}
function safeError(response,body){
  const reasonList=[...(Array.isArray(body?.error?.errors)?body.error.errors:[]),...(Array.isArray(body?.error?.details)?body.error.details:[])].slice(0,16).map(x=>x?.reason);
  if(reasonList.some(reason=>['quotaExceeded','dailyLimitExceeded','rateLimitExceeded','userRateLimitExceeded','RATE_LIMIT_EXCEEDED'].includes(reason))||response.status===429)
    return 'The YouTube search quota or rate limit was reached. Try again later or check your Google Cloud quotas.';
  if(reasonList.some(reason=>['accessNotConfigured','SERVICE_DISABLED'].includes(reason)))
    return 'Enable YouTube Data API v3 in the Google Cloud project for this API key.';
  if([400,401,403].includes(response.status))
    return 'Google rejected this request. Check that the API key is valid and allowed to use YouTube Data API v3.';
  return 'YouTube search is temporarily unavailable. Try again later.';
}

export function YouTubeVideoSearch(){
  const [key,setKey]=useState(''),[query,setQuery]=useState(''),[order,setOrder]=useState('relevance');
  const [items,setItems]=useState([]),[message,setMessage]=useState(''),[loading,setLoading]=useState(false);
  const current=useRef(null);
  useEffect(()=>()=>{current.current?.abort();current.current=null},[]);
  async function search(event){
    event.preventDefault();
    if(current.current)return;
    const apiKey=key.trim(),phrase=query.trim();
    if(!phrase){setMessage('Enter a video search term.');return}
    if(!keyFormat.test(apiKey)){setMessage('Enter a valid Google Cloud API key first.');return}
    const request=new AbortController();
    current.current=request;
    setLoading(true);setItems([]);setMessage('Searching YouTube…');
    let timeout=null,timedOut=false;
    try{
      if(!await ensurePermission({origins:[origin+'/*']}))throw new Error('YouTube Data API access was not granted. Try Search videos again.');
      if(request.signal.aborted)return;
      timeout=setTimeout(()=>{timedOut=true;request.abort()},10000);
      const url=new URL('/youtube/v3/search',origin);
      url.search=new URLSearchParams({
        part:'snippet',type:'video',q:phrase,order:orders.has(order)?order:'relevance',
        maxResults:String(maxResults),fields:'items(id(videoId),snippet(title,channelTitle,publishedAt))'
      });
      const response=await fetch(url.href,{headers:{Accept:'application/json','X-Goog-Api-Key':apiKey},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:request.signal});
      let body;
      try{body=await readResponse(response)}catch(error){if(response.ok||request.signal.aborted)throw error}
      if(!response.ok)throw new Error(safeError(response,body));
      const results=cleanResults(body);
      if(current.current===request&&!request.signal.aborted){setItems(results);setMessage(results.length?'':'No videos found. Try another search term.')}
    }catch(error){
      if(current.current===request)setMessage(timedOut?'YouTube search timed out. Try again.':error instanceof TypeError?'Could not reach the YouTube Data API.':error.message);
    }finally{
      clearTimeout(timeout);
      if(current.current===request){current.current=null;setLoading(false)}
    }
  }
  function clearKey(){
    current.current?.abort();current.current=null;
    setKey('');setItems([]);setLoading(false);setMessage('API key cleared.');
  }
  return <section className="youtube-feed youtube-video-search" aria-label="YouTube video search">
    <form className="youtube-load" onSubmit={search}>
      <label>YouTube video search<input type="search" required maxLength={160} value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search public videos"/></label>
      <button type="submit" disabled={loading}>{loading?'Searching…':'Search videos'}</button>
      <label>Google Cloud API key<input type="password" autoComplete="off" spellCheck="false" maxLength={128} value={key} onChange={event=>setKey(event.target.value)} placeholder="YouTube Data API key"/></label>
      <button type="button" disabled={!key} onClick={clearKey}>Clear key</button>
      <label>Sort results<select value={order} onChange={event=>setOrder(event.target.value)}><option value="relevance">Relevance</option><option value="date">Newest</option><option value="viewCount">Most viewed</option></select></label>
    </form>
    <details><summary>Set up video search</summary><small>In Google Cloud, enable YouTube Data API v3, then create a key under APIs &amp; Services → Credentials and restrict it to YouTube Data API v3. The key is kept in this panel’s memory only, and your search is sent to Google only when you click Search videos.</small> <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer">Open Google Cloud credentials ↗</a></details>
    {items.length>0&&<ol className="youtube-upload-list" aria-label="Video results">{items.map(item=><li key={item.id}><a href={'https://www.youtube.com/watch?v='+item.id} target="_blank" rel="noopener noreferrer"><span className="youtube-upload-play" aria-hidden="true">▶</span><span><strong>{item.title}</strong>{(item.channel||item.date)&&<small>{[item.channel,item.date].filter(Boolean).join(' · ')}</small>}</span></a></li>)}</ol>}
    <output aria-live="polite">{message}</output>
  </section>;
}
