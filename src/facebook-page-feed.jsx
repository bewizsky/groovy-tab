import React,{useRef,useState} from 'react';
import {ensurePermission} from './permission-setup.js';

const graph='https://graph.facebook.com';
const validPage=/^[1-9][0-9]{4,29}$/;
const tokenShape=/^[A-Za-z0-9_.~+/-]{30,2000}={0,2}$/;
const pagePostId=/^[0-9]{1,30}_[0-9]{1,30}$/;
const safeHosts=new Set(['www.facebook.com','facebook.com','m.facebook.com','web.facebook.com']);
function postLink(raw,id,page){
 if(typeof raw==='string')try{
  const u=new URL(raw);
  if(u.protocol==='https:'&&safeHosts.has(u.hostname)&&!u.port&&!u.username&&!u.password&&u.href.length<=600&&
   (/^\/[\w.-]+\/(?:posts|videos)\/[\w.-]+\/?$/i.test(u.pathname)||/^\/(?:reels?\/\d+|permalink\.php|story\.php)\/?$/i.test(u.pathname))){
    const safe=new URL(u.pathname,'https://www.facebook.com');
    if(/\.php$/.test(u.pathname)){
     for(const k of ['id','story_fbid']){const v=u.searchParams.get(k);if(/^[A-Za-z0-9_-]{1,150}$/.test(v||''))safe.searchParams.set(k,v)}
     if(!safe.searchParams.has('story_fbid'))throw Error('Missing post ID');
    }
    return safe.href;
  }
 }catch{}
 return 'https://www.facebook.com/'+page+'/posts/'+id.split('_')[1];
}
export async function loadPagePosts(page,token){
 if(!validPage.test(page)||!tokenShape.test(token))throw Error('Enter a numeric Facebook Page ID and a valid Page access token.');
 const u=new URL('/v27.0/'+page+'/published_posts',graph);
 u.search=new URLSearchParams({fields:'id,message,created_time,permalink_url',limit:'12'});
 const res=await fetch(u.href,{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
 if(!res.body)throw Error('Meta did not return a response.');
 const reader=res.body.getReader(),decoder=new TextDecoder();let body='',size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>262144){await reader.cancel().catch(()=>{});throw Error('Meta returned more data than this widget can display.')}body+=decoder.decode(value,{stream:true})}}
 finally{reader.releaseLock()}
 let parsed;try{parsed=JSON.parse(body+decoder.decode())}catch{throw Error('Meta did not return a valid Page feed.')}
 if(!res.ok||parsed?.error){
  const code=parsed?.error?.code;
  if(code===190||res.status===401)throw Error('Meta did not accept that token. Generate a fresh Page access token.');
  if([10,100,200,283].includes(code)||res.status===403)throw Error('Meta denied Page access. Check the Page ID, Page role, and read permissions.');
  if(res.status===429||[4,17,32,613].includes(code))throw Error('Meta is rate limiting this Page. Try again later.');
  throw Error('Meta could not load the Page posts.');
 }
 if(!Array.isArray(parsed?.data))throw Error('Meta did not return a valid Page feed.');
 return [...new Map(parsed.data.slice(0,12).flatMap(item=>{
  if(typeof item?.id!=='string'||!pagePostId.test(item.id)||!item.id.startsWith(page+'_'))return [];
  const date=Date.parse(item.created_time);
  return [[item.id,{id:item.id,text:typeof item.message==='string'?item.message.trim().slice(0,5000):'',date:Number.isFinite(date)?date:null,url:postLink(item.permalink_url,item.id,page)}]];
 })).values()].sort((a,b)=>(b.date??0)-(a.date??0));
}
export function FacebookPageFeed({enabled=true}){
 const [page,setPage]=useState(''),[rows,setRows]=useState([]),[connected,setConnected]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const secret=useRef(''),input=useRef(null),run=useRef(0),loading=useRef(false);
 function disconnect(){
  ++run.current;secret.current='';loading.current=false;if(input.current)input.current.value='';
  setRows([]);setConnected(false);setBusy(false);setMessage('Page disconnected.');
 }
 async function read(e){
  e.preventDefault();if(loading.current)return;
  const id=page.trim(),candidate=input.current?.value.trim()||secret.current;
  if(!validPage.test(id)||!tokenShape.test(candidate)){setMessage('Enter a numeric Page ID and its Page access token.');return}
  if(input.current)input.current.value='';
  const ticket=++run.current;loading.current=true;setBusy(true);setMessage('Loading Page posts…');
  try{
   if(!await ensurePermission({origins:[graph+'/*']}))throw Error('Meta site access was not granted.');
   if(ticket!==run.current)return;
   const posts=await loadPagePosts(id,candidate);
   if(ticket!==run.current)return;
   secret.current=candidate;setConnected(true);setRows(posts);setMessage(posts.length?'':'No published posts found.');
  }catch(error){
   if(ticket===run.current){
    secret.current='';setConnected(false);setRows([]);setMessage(error.name==='TimeoutError'?'Meta took too long to respond. Try again.':error.name==='TypeError'?'Could not reach Meta. Check your connection and try again.':error.message);
   }
  }finally{if(ticket===run.current){loading.current=false;setBusy(false)}}
 }
 return <section hidden={!enabled} className="fb-page-feed" aria-label="Facebook Page posts">
  <form onSubmit={read}>
   <label>Facebook Page ID<input value={page} onChange={e=>{disconnect();setPage(e.target.value);setMessage('')}} inputMode="numeric" maxLength={30} placeholder="Numeric Page ID" disabled={busy}/></label>
   {!connected&&<label>Page access token<input ref={input} type="password" autoComplete="off" spellCheck={false} maxLength={2002} disabled={busy}/></label>}
   <div className="service-actions"><button className="fb-primary" disabled={busy}>{busy?'Loading…':connected?'Refresh Page posts':'Connect Page and load posts'}</button>{connected&&<button type="button" onClick={disconnect}>Disconnect</button>}</div>
  </form>
  <small className="fb-note">Read-only for a Page you manage, not your personal Home feed. The token stays in this tab and clears when you reload.</small>
  {!connected&&<details><summary>Where to get a Page token</summary><small>In Meta’s Graph API Explorer, select your Meta app, then Get Page Access Token and choose your Page with pages_read_engagement. Use the Page ID, not your personal profile ID. Never share your token in chat.</small> <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener noreferrer">Open Meta setup ↗</a></details>}
  <output aria-live="polite">{message}</output>
  {rows.length>0&&<ol className="fb-post-list">{rows.map(row=><li key={row.id}>
   {row.date!==null&&<small>{new Date(row.date).toLocaleDateString()}</small>}
   <p>{row.text||'Photo, video, or link post'}</p>
   <a href={row.url} target="_blank" rel="noopener noreferrer">View original ↗</a>
  </li>)}</ol>}
 </section>;
}
