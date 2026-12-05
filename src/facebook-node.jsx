import {openOrFocus} from './open-or-focus.js';
import React,{useState} from 'react';
import {FacebookPageFeed} from './facebook-page-feed.jsx';

const origin='https://www.facebook.com';
const outbound={target:'_blank',rel:'noopener noreferrer'};
const destinations=[
 ['⌂','Home','/'],['≡','Feeds','/?filter=all&sk=h_chr'],['◎','Groups','/groups/feed/'],
 ['◉','Notifications','/notifications/'],['✉','Messages','/messages/'],['☆','Facebook Saved','/saved/']
];
const hostnames=new Set(['facebook.com','www.facebook.com','m.facebook.com','web.facebook.com']);
const reserved=/^\/(?:login|logout|l\.php|flx|redirect|settings|help|plugins|sharer(?:\.php)?|share(?:\.php)?|dialog|checkpoint|recovery)(?:\/|$)/i;
export function facebookLink(raw,{page=false}={}){
 let u;
 try{u=new URL(String(raw||'').trim())}catch{throw Error('Enter a full https://www.facebook.com/ link.')}
 if(u.protocol!=='https:'||!hostnames.has(u.hostname)||u.username||u.password||u.port||reserved.test(u.pathname))throw Error('Use a direct Facebook link, not a sign-in or redirect link.');
 const slug=/^\/[a-z\d_.-]{2,80}\/?$/i.test(u.pathname)&&!/^\/(?:home|watch|reel|groups|events|marketplace|messages|notifications|saved|feeds|profile\.php|story\.php|permalink\.php)\/?$/i.test(u.pathname);
 const namedPage=/^\/pages\/[a-z\d_.-]{2,80}\/\d+\/?$/i.test(u.pathname);
 const profileId=u.pathname==='/profile.php'&&/^\d{1,30}$/.test(u.searchParams.get('id')||'');
 if(page&&!slug&&!namedPage&&!profileId)throw Error('Use the direct URL of a public Facebook Page.');
 if(!page&&!slug&&!namedPage&&!profileId&&!/^\/(?:groups\/[\w.-]+(?:\/(?:posts|permalink)\/\d+)?|[\w.-]+\/posts\/[\w.-]+|reels?\/\d+|watch\/?|events\/\d+|photo(?:\.php)?\/?|story\.php|permalink\.php|videos\/\d+)\/?$/i.test(u.pathname))throw Error('Use a direct link to a Facebook Page, post, group, or video.');
 const result=new URL(u.pathname,origin);
 for(const k of ['id','story_fbid','fbid','v']){
  const val=u.searchParams.get(k);
  if(/^[\w.-]{1,140}$/.test(val||'')&&['/profile.php','/story.php','/permalink.php','/watch','/watch/','/photo','/photo/','/photo.php'].includes(u.pathname))result.searchParams.set(k,val);
 }
 return result.href;
}
const validPage=raw=>{try{return facebookLink(raw,{page:true})}catch{return ''}};
const frameFor=(href,tab)=>origin+'/plugins/page.php?'+new URLSearchParams({href,tabs:tab==='events'?'events':'timeline',width:'500',height:'350',small_header:'true',adapt_container_width:'true',hide_cover:'false',show_facepile:'false'});
const pageName=url=>{const u=new URL(url);return (u.pathname==='/profile.php'?'Page '+(u.searchParams.get('id')||''):u.pathname.split('/').filter(Boolean).join(' / ')).slice(0,80)||'Facebook Page'};
function pageList(widget){
 const raw=Array.isArray(widget.facebookPages)?widget.facebookPages: [widget.facebookPage||widget.facebookProfile];
 return [...new Set(raw.slice(0,8).map(validPage).filter(Boolean))];
}
export function FacebookNode({widget,save}){
 const pages=pageList(widget);
 const [tab,setTab]=useState('Page posts'),[status,say]=useState(''),[page,setPage]=useState(()=>validPage(widget.facebookPage)||pages[0]||''),
  [pageDraft,setPageDraft]=useState(()=>validPage(widget.facebookPage||widget.facebookProfile)),[show,setShow]=useState(false);
 const [preview,setPreview]=useState('timeline'),[query,setQuery]=useState('');
 const [name,rename]=useState(''),[link,relink]=useState(''),[filter,setFilter]=useState('');
 const bookmarks=(Array.isArray(widget.facebookSaved)?widget.facebookSaved.slice(0,20):[]).flatMap(x=>{try{return [{name:String(x.name||'Facebook link').slice(0,80),url:facebookLink(x.url)}]}catch{return []}});
 function choose(next){setTab(next);say('');if(next!=='Pages')setShow(false)}
 function setPublic(e){
  e.preventDefault();
  try{
   const clean=facebookLink(pageDraft,{page:true});
   if(!pages.includes(clean)&&pages.length>=8)throw Error('You can save up to eight Pages. Remove one first.');
   setPage(clean);setPageDraft(clean);setShow(false);
   save({facebookPage:clean,facebookPages:[...new Set([...pages,clean])]});say('Page saved. Load the preview when you want to see it.');
  }catch(error){say(error.message)}
 }
 function pickPage(next){
  if(!pages.includes(next))return;
  setPage(next);setPageDraft(next);setShow(false);say('');
  save({facebookPage:next,facebookPages:pages});
 }
 function removePage(){
  const next=pages.filter(url=>url!==page);const selected=next[0]||'';
  setPage(selected);setPageDraft(selected);setShow(false);say('Page removed from this node.');
  save({facebookPage:selected,facebookPages:next});
 }
 function search(e){
  e.preventDefault();const q=query.trim();if(!q)return;
  const href=origin+'/search/top/?'+new URLSearchParams({q});
  void openOrFocus(href).catch(()=>say('Could not open the search.'));
 }

 function pin(e){
  e.preventDefault();
  try{
   const url=facebookLink(link);if(bookmarks.some(x=>x.url===url))throw Error('That link is already saved.');
   if(bookmarks.length>=20)throw Error('Remove a saved link before adding another.');
   save({facebookSaved:[...bookmarks,{name:name.trim().slice(0,80)||new URL(url).pathname.split('/').filter(Boolean).at(-1)||'Facebook',url}]});rename('');relink('');say('Saved to this node.');
  }catch(error){say(error.message)}
 }
 return <div className="fb-hub" data-facebook-panel={tab}>
  <div className="fb-navigation" role="group" aria-label="Facebook sections">{['Page posts','Feeds','Pages','Saved links'].map(t=><button key={t} type="button" aria-pressed={t===tab} onClick={()=>choose(t)}>{t}</button>)}</div>
  <FacebookPageFeed enabled={tab==='Page posts'}/>
  {tab==='Feeds'&&<>
   <div className="fb-destinations">{destinations.map(([icon,label,path])=><a key={label} href={origin+path} {...outbound}><span aria-hidden="true">{icon}</span>{label}<span aria-hidden="true">↗</span></a>)}</div>
   <form className="fb-search" role="search" aria-label="Search on Facebook" onSubmit={search}><input aria-label="Search Facebook" maxLength={120} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search Facebook" required/><button>Search ↗</button></form>
   <small className="fb-note">Personal feeds, messages, and notifications open on Facebook.</small>
  </>}
  {tab==='Pages'&&<>
   {pages.length>0&&<div className="fb-page-picker"><label>Saved Pages<select aria-label="Saved Facebook Pages" value={page} onChange={e=>pickPage(e.target.value)}>{pages.map(url=><option key={url} value={url}>{pageName(url)}</option>)}</select></label><button type="button" onClick={removePage} aria-label="Remove selected Facebook Page">×</button></div>}
   <form onSubmit={setPublic}><label>Public Facebook Page<input required type="url" maxLength={300} value={pageDraft} onChange={e=>setPageDraft(e.target.value)} placeholder="https://www.facebook.com/your-page"/></label><button>Save Page</button></form>
   {page&&<><div className="fb-view-switch" role="group" aria-label="Public Page preview type">
     <button type="button" aria-pressed={preview==='timeline'} onClick={()=>{setPreview('timeline');setShow(false)}}>Timeline</button>
     <button type="button" aria-pressed={preview==='events'} onClick={()=>{setPreview('events');setShow(false)}}>Events</button>
   </div><div className="service-actions"><button type="button" className="fb-primary" onClick={()=>setShow(!show)}>{show?'Hide Page preview':'Load Page preview'}</button><a href={page} {...outbound}>Open Page ↗</a></div></>}
   <small className="fb-note">Previews connect to Meta only when you load them. Eligible public Pages only.</small>
   {show&&page&&<iframe className="fb-preview" title={'Public Facebook Page '+preview} src={frameFor(page,preview)} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" loading="lazy"/>}
   {show&&<small>Blank preview? Use Open Page. Facebook or your browser may block the embed.</small>}
  </>}
  {tab==='Saved links'&&<>
   <form onSubmit={pin} className="fb-save"><label>Label (optional)<input value={name} maxLength={80} onChange={e=>rename(e.target.value)}/></label><label>Facebook link<input required type="url" value={link} maxLength={300} placeholder="Paste a post, group, or Page link" onChange={e=>relink(e.target.value)}/></label><button>Save to widget</button></form>
   {bookmarks.length>0&&<label>Find a saved link<input type="search" value={filter} onChange={e=>setFilter(e.target.value)} maxLength={80}/></label>}
   <ul className="fb-bookmarks">{bookmarks.filter(x=>x.name.toLowerCase().includes(filter.toLowerCase())).map(x=><li key={x.url}><a href={x.url} {...outbound}>{x.name} ↗</a><button type="button" aria-label={'Remove '+x.name} onClick={()=>save({facebookSaved:bookmarks.filter(item=>item.url!==x.url)})}>×</button></li>)}</ul>
   {!bookmarks.length&&<small>Save links to this board without following or posting on Facebook.</small>}
  </>}
  {status&&<output aria-live="polite">{status}</output>}
 </div>
}
