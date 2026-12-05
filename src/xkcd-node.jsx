import React,{useEffect,useRef,useState} from 'react';
import {ensurePermission} from './permission-setup.js';
const roots={origins:['https://xkcd.com/*','https://imgs.xkcd.com/*']},feed='https://xkcd.com/info.0.json',hour=3600000;
let cache=null,checked=0,pending,controllers=new Set();
const reveal=new Set();
const publish=()=>reveal.forEach(fn=>fn(cache));
const plain=(s,max)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'';
function imageURL(raw){
 try{const u=new URL(raw);return u.origin==='https://imgs.xkcd.com'&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/comics\/[^/]+\.(?:png|jpe?g|gif|webp)$/i.test(u.pathname)?u.href:''}catch{return ''}
}
const extMime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif'};
async function limited(url,limit,controller){
 const response=await fetch(url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal,cache:'no-cache'});
 if(!response.ok||!response.body)throw Error('xkcd could not load right now.');
 if(Number(response.headers.get('content-length')||0)>limit)throw Error('This comic is too large for the widget. Open it on xkcd.');
 const reader=response.body.getReader(),parts=[];let len=0;
 for(;;){const {done,value}=await reader.read();if(done)break;len+=value.length;
  if(len>limit){void reader.cancel().catch(()=>{});throw Error('This comic is too large for the widget. Open it on xkcd.')}
  parts.push(value);
 }
 const out=new Uint8Array(len);let at=0;
 for(const p of parts){out.set(p,at);at+=p.length}
 return out;
}
export async function loadXkcd({force=false}={}){
 if(!await globalThis.chrome?.permissions?.contains?.(roots))return null;
 if(pending)return pending;
 if(!force&&cache&&Date.now()-checked<hour)return cache;
 const ctl=new AbortController(),deadline=setTimeout(()=>ctl.abort(),20000);controllers.add(ctl);
 pending=(async()=>{
  const meta=JSON.parse(new TextDecoder().decode(await limited(feed,64*1024,ctl)));
  const num=meta?.num;
  if(!Number.isSafeInteger(num)||num<1||num>1000000)throw Error('xkcd returned an invalid comic.');
  if(cache?.num===num&&cache.image){checked=Date.now();return cache}
  const title=plain(meta.safe_title??meta.title,140)||'Latest xkcd',alt=plain(meta.alt,1000);
  const url='https://xkcd.com/'+num+'/';
  const src=imageURL(meta.img);
  if(!src){cache={num,title,alt,url,image:''};checked=Date.now();publish();return cache}
  let data='';
  try{
   const img=await limited(src,2*1024*1024,ctl),ext=new URL(src).pathname.split('.').at(-1).toLowerCase();
   let raw='';for(let i=0;i<img.length;i+=8192)raw+=String.fromCharCode(...img.subarray(i,i+8192));
   const valid=ext==='png'?raw.startsWith('\x89PNG\r\n\x1a\n'):ext==='gif'?/^GIF8[79]a/.test(raw):ext==='webp'?raw.startsWith('RIFF')&&raw.slice(8,12)==='WEBP':raw.startsWith('\xff\xd8\xff');
   if(valid)data='data:'+extMime[ext]+';base64,'+btoa(raw);
  }catch(e){if(ctl.signal.aborted)throw e}
  if(ctl.signal.aborted||!await globalThis.chrome?.permissions?.contains?.(roots))return null;
  cache={num,title,alt,url,image:data};checked=Date.now();publish();return cache;
 })();
 try{return await pending}finally{clearTimeout(deadline);controllers.delete(ctl);pending=null}
}
export function XkcdNode(){
 const [comic,setComic]=useState(null),[state,setState]=useState(''),[busy,setBusy]=useState(false);
 const live=useRef(false);
 async function refresh(force=false,ask=false){
  if(ask)setBusy(true);
  try{
   if(ask&&!await ensurePermission(roots)){if(live.current)setState('Access wasn’t granted.');return}
   const next=await loadXkcd({force});
   if(live.current){setComic(next);setState(next?'':'Enable xkcd to display the latest strip.')}
  }catch{if(live.current)setState('Couldn’t check xkcd. Try again in a moment.')}
  finally{if(ask&&live.current)setBusy(false)}
 }
 useEffect(()=>{
  live.current=true;reveal.add(setComic);
  const revisit=()=>{if(!document.hidden)void refresh()};
  const onRemove=spec=>{
   if(!spec.origins?.some(o=>roots.origins.includes(o)))return;
   for(const ctl of controllers)ctl.abort();
   cache=null;checked=0;publish();setState('xkcd access removed.');
  };
  globalThis.chrome?.permissions?.onRemoved?.addListener?.(onRemove);
  document.addEventListener('visibilitychange',revisit);
  revisit();const interval=setInterval(revisit,hour);
  return ()=>{live.current=false;reveal.delete(setComic);document.removeEventListener('visibilitychange',revisit);clearInterval(interval);globalThis.chrome?.permissions?.onRemoved?.removeListener?.(onRemove)};
 },[]);
 return <div className="xkcd-comic">
  {comic?<><header><strong>{comic.title}</strong><small>#{comic.num}</small></header>
   {comic.image&&<a className="xkcd-picture" href={comic.url} target="_blank" rel="noopener noreferrer" title={comic.alt}><img src={comic.image} alt={comic.title}/></a>}
   {comic.image&&comic.alt&&<details><summary>Comic hover text</summary><p>{comic.alt}</p></details>}
   {!comic.image&&<p>This strip isn’t available as a static image. <a href={comic.url} target="_blank" rel="noopener noreferrer">Read it on xkcd ↗</a></p>}
  </>:<div className="xkcd-empty"><strong>A small break from the web.</strong><p>Read the newest strip without leaving the board.</p><button type="button" disabled={busy} onClick={()=>void refresh(true,true)}>{busy?'Loading…':'Enable xkcd'}</button></div>}
  <footer><a href={comic?.url||'https://xkcd.com/'} target="_blank" rel="noopener noreferrer">xkcd · Randall Munroe ↗</a><a href="https://xkcd.com/license.html" target="_blank" rel="noopener noreferrer" title="CC BY-NC 2.5">License</a>{comic&&<button type="button" aria-label="Refresh comic" title="Refresh comic" onClick={()=>void refresh(true)}>↻</button>}</footer>
  {state&&<output aria-live="polite">{state}</output>}
 </div>;
}
