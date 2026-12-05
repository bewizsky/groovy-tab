import {openOrFocus} from './open-or-focus.js';
import React,{useEffect,useId,useRef,useState} from 'react';
import {listenGmailDraft} from './workflow-gmail.js';
import {DriveNode} from './drive-node.jsx';
import {YouTubeFeedNode} from './youtube-feed-node.jsx';
import {FacebookNode} from './facebook-node.jsx';

const extern={target:'_blank',rel:'noopener noreferrer'};
const brandIcon={gmail:'gmail',drive:'googledrive',youtube:'youtube',facebook:'facebook'};
const signatures={gmail:['✉','Gmail'],drive:['◈','Google Drive'],youtube:['▶','YouTube'],facebook:['f','Facebook'],shopping:['','eBay Shopping']};
const ebay='https://www.ebay.com/sch/i.html';
const epnPolicy='https://partnernetwork.ebay.com/page/browser-extension-policy-update';
const make=(base,params)=>{const url=new URL(base);for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);return url.href};
const open=url=>void openOrFocus(url).catch(()=>window.open(url,'_blank','noopener,noreferrer'));
const gmail='https://mail.google.com/mail/u/0/';
const drive='https://drive.google.com/drive/';
export const serviceUrls={
 gmail:({to,subject,body})=>make(gmail,{view:'cm',fs:'1',to, su:subject,body}),
 drive:q=>make(drive+'search',{q}),
 shopping:q=>make(ebay,{_nkw:q}),

};

function GmailNode({boardId,nodeId}){
  const [draft,setDraft]=useState({to:'',subject:'',body:''}),[review,setReview]=useState(null);
  const [suggestion,setSuggestion]=useState(null),[filled,setFilled]=useState(false);
  const current=useRef(draft);
  function apply(next){current.current=next;setReview(null);setDraft(next)}
  function useDraft(item){apply({...current.current,...(item.to?{to:item.to}:{}),subject:item.subject,body:item.body});setSuggestion(null);setFilled(true)}
  useEffect(()=>listenGmailDraft(boardId,nodeId,item=>{
    if(!current.current.subject&&!current.current.body&&(!item.to||!current.current.to||current.current.to===item.to)){useDraft(item);return}
    setSuggestion(item);
  }),[boardId,nodeId]);
  const update=e=>apply({...current.current,[e.target.name]:e.target.value});
  return <>
    <p>Prepare an email here. Only you can send it in Gmail.</p>
    {filled&&<small role="status">Draft fields filled. Review the recipient and message before opening Gmail.</small>}
    {suggestion&&<div className="service-preview" aria-label="Review AI draft">
      <small>New AI draft · Your current draft is unchanged</small>{suggestion.to&&<small>To: {suggestion.to}</small>}<strong>{suggestion.subject}</strong><p>{suggestion.body}</p>
      <div className="service-actions"><button type="button" onClick={()=>useDraft(suggestion)}>Use this draft</button><button type="button" onClick={()=>setSuggestion(null)}>Keep my draft</button></div>
    </div>}
    <form onSubmit={e=>{e.preventDefault();setReview(draft)}}>
      <label>To<input name="to" required type="email" maxLength={254} value={draft.to} onChange={update}/></label>
      <label>Subject<input name="subject" maxLength={150} value={draft.subject} onChange={update}/></label>
      <label>Message<textarea name="body" maxLength={900} rows={3} value={draft.body} onChange={update}/></label>
      <div className="service-actions"><button>Preview email</button><a href={gmail} {...extern}>Open inbox ↗</a></div>
    </form>
    {review&&<div className="service-preview" aria-label="Review draft">
      <small>To: {review.to}</small><strong>{review.subject||'(No subject)'}</strong><p>{review.body||'(No message)'}</p>
      <button type="button" onClick={()=>open(serviceUrls.gmail(review))}>Open reviewed draft in Gmail ↗</button>
      <small>Check the sending account before pressing Send.</small>
    </div>}
  </>;
}

function ShoppingNode(){
  const [query,setQuery]=useState('');
  return <>
    <div className="ebay-hero">
      <div className="ebay-brand"><span className="ebay-wordmark" aria-hidden="true"><i>e</i><i>b</i><i>a</i><i>y</i></span><strong>eBay Shopping</strong><small>Find something good.</small></div>
      <svg viewBox="0 0 110 65" className="ebay-illustration" aria-hidden="true">
        <circle cx="81" cy="33" r="26" fill="#b4d8ff" opacity=".46"/>
        <path fill="#0064d2" d="M46 26h30l6 28H40z"/><path fill="none" stroke="#0064d2" strokeWidth="3" d="M50 28v-7a11 11 0 0 1 22 0v7"/>
        <path fill="#e53238" d="M56 30h29l6 26H51z"/><path fill="none" stroke="#e53238" strokeWidth="3" d="M61 30v-5a10 10 0 0 1 20 0v5"/>
        <path fill="#f5af02" d="m84 15 16 2 5 10-15 14-13-13z"/><circle cx="93" cy="23" r="2.2" fill="#e53238"/>
        <path stroke="#fff" strokeWidth="2" strokeLinecap="round" d="M31 23v8m-4-4h8m62 19v8m-4-4h8"/>
      </svg>
    </div>
    <form className="ebay-search" onSubmit={e=>{e.preventDefault();if(query.trim())open(serviceUrls.shopping(query.trim()))}}>
      <input required aria-label="Search eBay listings" maxLength={150} placeholder="Try ‘RTX 4090’" value={query} onChange={e=>setQuery(e.target.value)}/>
      <button type="submit" aria-label="Search eBay"><svg aria-hidden="true" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="8.5" cy="8.5" r="4.5"/><path d="m12 12 4 4"/></svg><span>Search</span></button>
    </form>
    <div className="ebay-foot"><small>Affiliate tracking: coming soon</small><a href={epnPolicy} title="eBay Partner Network approval is required for extension referrals" {...extern}>Partner policy ↗</a></div>
  </>;
}

export function ServiceNode({widget={},boardId,save=()=>{}}){
  const id=useId(),[glyph,title]=signatures[widget.type]||[];
  if(!title)return null;
  if(widget.type==='shopping')return <section aria-label={title} className="service-node service-shopping ebay-node"><ShoppingNode/></section>;
  return <section aria-labelledby={id} className={'service-node service-'+widget.type}>
    <header><span aria-hidden="true">{brandIcon[widget.type]?<img src={'site-icons/'+brandIcon[widget.type]+'.svg'} alt="" width="17" height="17"/>:glyph}</span><strong id={id}>{title}</strong><small>{widget.type==='youtube'?'Public feed':widget.type==='drive'?'Google connection':widget.type==='facebook'?'Social hub':'Open on site'}</small></header>
    {widget.type==='gmail'&&<GmailNode boardId={boardId} nodeId={widget.id}/>}
    {widget.type==='drive'&&<DriveNode/>}
    {widget.type==='youtube'&&<YouTubeFeedNode widget={widget} boardId={boardId} save={save}/>}
    {widget.type==='facebook'&&<FacebookNode widget={widget} save={save}/>}
  </section>;
}
