import React,{useRef,useState} from 'react';
import {ensurePermission} from './permission-setup.js';

const base='https://publish.x.com',maximum=8;
const ext={target:'_blank',rel:'noopener noreferrer'};
const hosts=new Set(['x.com','www.x.com','twitter.com','www.twitter.com','mobile.twitter.com']);
export function xPost(raw){
 try{
  if(typeof raw!=='string'||raw.length>1000)return null;
  const u=new URL(raw.trim());
  if(u.protocol!=='https:'||!hosts.has(u.hostname)||u.port||u.username||u.password)return null;
  const m=/^\/([A-Za-z0-9_]{1,15}|i\/web)\/status\/([1-9][0-9]{0,20})\/?$/.exec(u.pathname);
  return m?{id:m[2],url:'https://x.com/'+m[1]+'/status/'+m[2]}:null;
 }catch{return null}
}
async function readPublicPost(post){
 const url=new URL('/oembed',base);
 url.search=new URLSearchParams({url:post.url,omit_script:'1',hide_thread:'true',hide_media:'true',dnt:'true'});
 const response=await fetch(url.href,{credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error(response.status===404||response.status===403?'That post isn’t available for public preview.':'X couldn’t load the post (HTTP '+response.status+').');
 const reader=response.body?.getReader();if(!reader)throw Error('X did not return a preview.');
 const decoder=new TextDecoder();let body='',read=0;
 try{
  while(true){const {value,done}=await reader.read();if(done)break;read+=value.byteLength;if(read>65536)throw Error('The preview was too large.');body+=decoder.decode(value,{stream:true})}
  body+=decoder.decode();
 }finally{await reader.cancel().catch(()=>{})}
 const data=JSON.parse(body);
 if(typeof data.html!=='string'||data.html.length>55000)throw Error('X did not return a public post preview.');
 // Parse in an inert template. Never attach X markup, links, or scripts to the live page.
 const t=document.createElement('template');t.innerHTML=data.html;
 const quote=t.content.querySelector('blockquote.twitter-tweet,blockquote.x-post');
 if(!quote||![...quote.querySelectorAll('a[href]')].some(a=>xPost(a.getAttribute('href'))?.id===post.id))throw Error('X did not return a preview for that exact post.');
 const paragraph=quote.querySelector('p');if(!paragraph)throw Error('No text preview was available.');
 for(const el of paragraph.querySelectorAll('script,style,img,iframe,object,template,svg'))el.remove();
 for(const br of paragraph.querySelectorAll('br'))br.replaceWith('\n');
 const text=paragraph.textContent.trim().slice(0,3000);
 if(!text)throw Error('This post has no public text to preview.');
 return {text,author:typeof data.author_name==='string'?data.author_name.trim().slice(0,100):''};
}

export function XDesk({widget,save}){
 const [view,setView]=useState('Posts'),[link,setLink]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const [saved,setSaved]=useState(()=>[...new Map((Array.isArray(widget.xSaved)?widget.xSaved:[]).slice(0,maximum).map(xPost).filter(Boolean).map(p=>[p.id,p])).values()]);
 const [selected,setSelected]=useState(null),[preview,setPreview]=useState(null),[draft,setDraft]=useState(()=>typeof widget.body==='string'?widget.body.slice(0,280):'');
 const pending=useRef(false);
 const intent=new URL('https://x.com/intent/tweet');intent.searchParams.set('text',draft.trim());
 function remember(next){setSaved(next);save({xSaved:next.map(p=>p.url)})}
 async function load(post){
  if(pending.current)return;
  if(!post){setStatus('Paste the link to a specific public post on X.');return}
  pending.current=true;setBusy(true);setSelected(post);setPreview(null);setStatus('Loading public preview…');
  try{
   if(!await ensurePermission({origins:[base+'/*']}))throw Error('X preview access wasn’t granted.');
   const result=await readPublicPost(post);setPreview(result);setStatus('');
  }catch(error){setStatus(error.name==='TimeoutError'?'X took too long to respond. Try again.':error instanceof TypeError?'Could not reach X’s public preview service.':error.message)}
  finally{pending.current=false;setBusy(false)}
 }
 return <section className="x-desk" aria-label="X Desk">
  <header><img src="site-icons/x.svg" alt="" width="19" height="19"/><strong>X Desk</strong><small>Public posts & drafts</small></header>
  <div className="x-views" aria-label="X Desk view" role="group">
   {['Posts','Draft'].map(v=><button key={v} type="button" aria-pressed={view===v} onClick={()=>{setView(v);setStatus('')}}>{v}</button>)}
  </div>
  {view==='Posts'?<>
   <form onSubmit={e=>{e.preventDefault();void load(xPost(link))}}><label>Public post link<input type="text" placeholder="https://x.com/…/status/…" maxLength={1000} value={link} onChange={e=>setLink(e.target.value)}/></label><button type="submit" disabled={busy||!link.trim()}>Preview</button></form>
   {selected&&<div className="x-post-card">
    {preview&&<><strong>{preview.author||'Post on X'}</strong><p>{preview.text}</p></>}
    <div className="x-actions"><a href={selected.url} {...ext}>View on X ↗</a>
    {!!preview&&!saved.some(p=>p.id===selected.id)&&<button type="button" disabled={saved.length>=maximum} onClick={()=>{remember([...saved,selected]);setStatus('Post link saved on this board.')}}>Save link</button>}</div>
   </div>}
   {saved.length>0&&<details className="x-saved"><summary>Saved posts ({saved.length}/{maximum})</summary><ul>{saved.map(p=><li key={p.id}><button disabled={busy} type="button" onClick={()=>{setLink(p.url);void load(p)}}>{p.url.replace('https://x.com/','@').replace('/status/',' · ')}</button><button type="button" aria-label={'Remove saved post '+p.id} onClick={()=>remember(saved.filter(s=>s.id!==p.id))}>×</button></li>)}</ul></details>}
   {!selected&&<small>Shows public post text. Use X for media, threads, and your private feed.</small>}
  </>:<>
   <label>Post draft<textarea value={draft} maxLength={280} placeholder="Write a short post…" onChange={e=>{setDraft(e.target.value);save({body:e.target.value})}}/></label>
   <small>{draft.length}/280 typed characters. X checks the final length.</small>
   <div className="x-actions"><button type="button" disabled={!draft.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(draft);setStatus('Draft copied.')}catch{setStatus('Copy the text directly from the draft box.')}}}>Copy draft</button>{draft.trim()&&<a href={intent.href} {...ext}>Review on X ↗</a>}</div>
   <small>Stays on this board until you copy it or open X. Groovy never posts.</small>
  </>}
  <output aria-live="polite">{status}</output>
 </section>;
}
