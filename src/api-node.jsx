import React,{useRef,useState} from 'react';
import {parsePublicXML} from './social-node.jsx';
import {ensurePermission} from './permission-setup.js';

const presets=Object.freeze({
 releases:{title:'ComfyUI releases',badge:'Release watch',icon:'◈',origin:'https://api.github.com',doc:'https://docs.github.com/en/rest/releases/releases#get-the-latest-release',description:'Latest stable version, release date, and release notes link.',url:'https://api.github.com/repos/Comfy-Org/ComfyUI/releases/latest'},
 news:{title:'Hacker News',badge:'Tech headlines',icon:'▤',origin:'https://hacker-news.firebaseio.com',doc:'https://github.com/HackerNews/API',description:'Three current top stories with scores and discussion links.',url:'https://hacker-news.firebaseio.com/v0/topstories.json'},
 quakes:{title:'USGS earthquakes',badge:'Earth activity',icon:'∿',origin:'https://earthquake.usgs.gov',doc:'https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php',description:'Worldwide magnitude 4.5+ events reported in the past day.',url:'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson'},
 bbc:{title:'BBC News',badge:'World news · RSS',icon:'◉',origin:'https://feeds.bbci.co.uk',doc:'https://www.bbc.co.uk/news/10628494',description:'Top stories from the BBC News feed.',url:'https://feeds.bbci.co.uk/news/rss.xml',format:'xml'},
 verge:{title:'The Verge',badge:'Technology · Atom',icon:'▤',origin:'https://www.theverge.com',doc:'https://www.theverge.com/pages/rss-feeds',description:'Latest articles about technology, culture, and science.',url:'https://www.theverge.com/rss/index.xml',format:'xml'},
 nasa:{title:'NASA news releases',badge:'Space · RSS',icon:'✦',origin:'https://www.nasa.gov',doc:'https://www.nasa.gov/rss-feeds/',description:'The latest official news releases from NASA.',url:'https://www.nasa.gov/news-release/feed/',format:'xml'},
 arxiv:{title:'arXiv · Artificial Intelligence',badge:'Research · RSS',icon:'◈',origin:'https://rss.arxiv.org',doc:'https://info.arxiv.org/help/rss.html',description:'Newly announced research papers in arXiv’s Artificial Intelligence category.',url:'https://rss.arxiv.org/rss/cs.AI',format:'xml'}
});
const text=(v,length=120)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,length):'';
const timestamp=(raw)=>{
 const d=new Date(raw);return Number.isFinite(d.valueOf())?d.toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';
};
function safeLink(v,origin,path){
 try{const u=new URL(v);if(u.origin!==origin||u.username||u.password||!path.test(u.pathname))return '';return u.origin+u.pathname}catch{return ''}
}
const blockedUntil=new Map();
function retryMoment(response,now){
 const header=response.headers.get('retry-after');
 const delay=header&&/^\d+$/.test(header)?now+Number(header)*1000:header?Date.parse(header):NaN;
 const reset=Number(response.headers.get('x-ratelimit-reset'))*1000;
 return Math.max(now+1000,Number.isFinite(delay)?delay:reset>now?reset:now+60000);
}
function rateMessage(until){
 const seconds=Math.max(1,Math.ceil((until-Date.now())/1000));
 const wait=seconds<90?seconds+' seconds':Math.ceil(seconds/60)+' minutes';
 return 'Rate limited (HTTP 429 or provider quota). Try again in '+wait+'. Any last results are kept.';
}
async function publicData(address,host,asXML=false){
 const url=new URL(address);
 const now=Date.now(),blocked=blockedUntil.get(host)||0;
 if(blocked>now)throw Error(rateMessage(blocked));
 blockedUntil.delete(host);
 if(url.origin!==host||url.username||url.password||url.hash)throw Error('Invalid preset destination.');
 const response=await fetch(address,{method:'GET',headers:{Accept:asXML?'application/rss+xml, application/atom+xml, application/xml, text/xml':'application/json, application/geo+json'},credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
 if(response.status===429||(response.status===403&&response.headers.get('x-ratelimit-remaining')==='0')){
  const until=retryMoment(response,now);blockedUntil.set(host,until);throw Error(rateMessage(until));
 }
 if(!response.ok)throw Error(response.status===403?'Access denied (HTTP 403). The source refused this request.':'The provider returned HTTP '+response.status+'.');
 if(!response.body)throw Error('No data was returned.');
 const reader=response.body.getReader(),decoder=new TextDecoder();let payload='',size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>524288){await reader.cancel();throw Error('The provider response exceeded 512 KB.')}payload+=decoder.decode(value,{stream:true})}}
 finally{reader.releaseLock()}
 payload+=decoder.decode();
 if(asXML)return payload;
 try{return JSON.parse(payload)}catch{throw Error('The provider did not return valid data.')}
}
async function loadPreset(key){
 const p=presets[key],data=await publicData(p.url,p.origin,p.format==='xml');
 if(p.format==='xml'){
  const items=parsePublicXML(data,{endpoint:p.url}).slice(0,8).map(item=>({title:item.title,description:item.published,url:item.url}));
  return {metric:String(items.length),metricLabel:'Headlines shown',items};
 }
 if(key==='releases'){
   const tag=text(data?.tag_name,45),title=text(data?.name)||tag, link=safeLink(data?.html_url,'https://github.com',/^\/comfy-org\/comfyui\/releases\/tag\/[^/]+$/i);
   if(!tag)throw Error('No published release data was returned.');
   return {metric:tag,metricLabel:'Latest stable',items:[{title,description:data.published_at?timestamp(data.published_at):'',url:link||'https://github.com/Comfy-Org/ComfyUI/releases'}]};
 }
 if(key==='news'){
   if(!Array.isArray(data))throw Error('The top stories list is unavailable.');
   const ids=[...new Set(data.filter(id=>Number.isSafeInteger(id)&&id>0))].slice(0,3);
   const stories=await Promise.allSettled(ids.map(id=>publicData(p.origin+'/v0/item/'+id+'.json',p.origin)));
   const items=stories.flatMap((r,i)=>{
     const v=r.value,title=text(v?.title);
     if(!title||v.id!==ids[i]||v.type!=='story'||v.deleted||v.dead)return [];
     return [{title,description:Number.isSafeInteger(v.score)&&v.score>=0?v.score+' points':'Discussion',url:'https://news.ycombinator.com/item?id='+ids[i]}];
   });
   if(ids.length&&!items.length){const until=blockedUntil.get(p.origin);throw Error(until>Date.now()?rateMessage(until):'Top story details are temporarily unavailable.');}
   return {metric:String(items.length),metricLabel:'Top stories shown',items};
 }
 if(data?.type!=='FeatureCollection'||!Array.isArray(data.features))throw Error('USGS did not return an earthquake list.');
 const events=data.features.flatMap(e=>{
   const d=e?.properties,id=text(e?.id,50);
   if(!d||!Number.isFinite(d.mag)||d.mag<4.5||!Number.isFinite(d.time)||!/^[A-Za-z0-9]+$/.test(id))return [];
   return [{title:text(d.place)||'Location unavailable',description:'M '+d.mag.toFixed(1)+' · '+timestamp(d.time),url:'https://earthquake.usgs.gov/earthquakes/eventpage/'+id+'/executive',time:d.time}];
 }).sort((a,b)=>b.time-a.time);
 return {metric:String(events.length),metricLabel:'M4.5+ past day',items:events.slice(0,4)};
}

export function ApiNode({widget={},save=()=>{}}){
 const [key,setKey]=useState(()=>Object.hasOwn(presets,widget.apiPreset)?widget.apiPreset:'releases');
 const [data,setData]=useState(null),[updated,setUpdated]=useState(0),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const loading=useRef(false),preset=presets[key];
 function choose(e){
   const next=e.target.value;
   if(loading.current||!Object.hasOwn(presets,next))return;
   setKey(next);setData(null);setUpdated(0);setMessage('');save({apiPreset:next});
 }
 async function load(e){
   e.preventDefault();if(loading.current)return;
   loading.current=true;setBusy(true);setMessage('Loading public data…');
   try{
     if(!await ensurePermission({origins:[preset.origin+'/*']}))throw Error('Site access was not granted. Nothing was downloaded.');
     const next=await loadPreset(key);setData(next);setUpdated(Date.now());setMessage(next.items.length?'':'No entries to show right now.');
   }catch(error){setMessage(error.name==='TimeoutError'?'The provider timed out. Try again.':error.name==='TypeError'?'Could not reach the provider. Check your connection and try again.':error.message)}
   finally{loading.current=false;setBusy(false)}
 }
 return <section className="api-catalog" data-preset={key} aria-label="Feeds and Live Data">
   <div className="api-hero"><span aria-hidden="true">{preset.icon}</span><div><small>{preset.badge}</small><strong>{preset.title}</strong></div>{data&&<div className="api-metric"><b>{data.metric}</b><small>{data.metricLabel}</small></div>}</div>
   <form onSubmit={load}><select disabled={busy} aria-label="Public API preset" value={key} onChange={choose}>{[['Live data APIs',false],['RSS and Atom feeds',true]].map(([label,xml])=><optgroup key={label} label={label}>{Object.entries(presets).filter(([,p])=>(p.format==='xml')===xml).map(([value,p])=><option value={value} key={value}>{p.title}</option>)}</optgroup>)}</select><button disabled={busy}>{busy?'Loading…':data?'Refresh':'Load data'}</button></form>
   {!data&&<p>{preset.description}</p>}
   {data?.items.length>0&&<ul className="api-results">{data.items.map((item,i)=><li key={item.url+':'+i}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title} ↗</a><small>{item.description}</small></li>)}</ul>}
   <output aria-live="polite">{message}</output>
   <div className="api-meta"><small>{updated?'Updated '+timestamp(updated):'Public data · no API key'}</small><a href={preset.doc} target="_blank" rel="noopener noreferrer">{preset.format==='xml'?'About this feed ↗':'API source ↗'}</a></div>
 </section>;
}
