import {openOrFocus} from './open-or-focus.js';
import React,{useCallback,useState} from 'react';

// Public HTTPS pages only. Private host names, numeric addresses, credentials and
// nondefault ports belong in a regular browser tab, not on the shared canvas.
export function embeddedPage(raw){
 const input=typeof raw==='string'?raw.trim():'';
 if(!input||input.length>2048)return '';
 let u;try{u=new URL(input)}catch{return ''}
 const host=u.hostname.toLowerCase().replace(/\.$/,'');
 if(u.protocol!=='https:'||u.username||u.password||u.port
   ||!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(host)
   ||/\.(?:localhost|local|internal|test|invalid|lan|home|arpa|onion)$/.test(host)
   ||/^(?:localhost)\./.test(host))return '';
 return u.href;
}
const denied="camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; clipboard-read 'none'; clipboard-write 'none'; fullscreen 'none'; display-capture 'none'";
const browserOnly=new Set(['accounts.google.com','mail.google.com','drive.google.com','docs.google.com','sheets.google.com','calendar.google.com','photos.google.com','keep.google.com']);
const external={target:'_blank',rel:'noopener noreferrer'};
function FloatingWebsite({url}){
 const [pending,setPending]=useState(false),[failed,setFailed]=useState(false);
 const browser=globalThis.chrome;
 // Never move a private browsing destination into a normal-profile window.
 if(!browser?.windows?.create||browser.extension?.inIncognitoContext)return null;
 async function open(){
  const destination=embeddedPage(url);
  if(!destination||pending)return;
  setFailed(false);setPending(true);
  try{
   const opened=await browser.windows.create({url:destination,type:'popup',incognito:false,focused:true,width:900,height:700});
   if(!opened)throw Error('Window unavailable.');
  }catch{setFailed(true)}
  finally{setPending(false)}
 }
 return <>
  <button type="button" className="webpage-float-button" disabled={pending} onClick={open}>{pending?'Opening window…':'Open in floating window'}</button>
  {failed&&<small role="status" className="webpage-float-error">Couldn’t open a floating window. Use Open in Chrome instead.</small>}
 </>;
}
function GoogleSearchPreview({url}){
 const [query,setQuery]=useState(url.searchParams.get('q')||'');
 function search(event){
  event.preventDefault();
  const value=query.trim();
  if(!value)return;
  const destination=new URL('https://www.google.com/search');
  destination.searchParams.set('q',value);
  void openOrFocus(destination.href).catch(()=>window.open(destination.href,'_blank','noopener,noreferrer'));
 }
 return <div className="webpage-launch-card">
  <strong><span className="webpage-google-mark" aria-hidden="true">G</span> Google Search</strong>
  <form onSubmit={search}><input aria-label="Search Google" type="search" placeholder="What are you looking for?" value={query} maxLength={512} onChange={event=>setQuery(event.target.value)}/><button type="submit" disabled={!query.trim()}>Search ↗</button></form>
  <p>Google pages open in a normal Chrome tab, where your existing sign-in can work.</p>
 </div>;
}
export function WebpageNode({widget,editAddress}){
 const url=embeddedPage(widget.webpageUrl);
 const supported=typeof HTMLIFrameElement!=='undefined'&&'credentialless' in HTMLIFrameElement.prototype;
 const [approvedUrl,approvePreview]=useState(''),[generation,bump]=useState(0);
 const loaded=Boolean(supported&&url&&approvedUrl===url);
 const guardedFrame=useCallback(frame=>{
   if(!frame||!supported||!url)return;
   // React versions may not reflect this attribute. Set the native flag before
   // setting src so even the very first request opens in the isolated context.
   frame.credentialless=true;
   frame.setAttribute('credentialless','');
   if(frame.credentialless)frame.src=url;
 },[url,supported]);
 if(!url)return <div className="webpage-panel"><p>Add a public HTTPS page to preview here.</p><button type="button" onClick={editAddress}>Set page address</button></div>;
 const address=new URL(url),host=address.hostname.toLowerCase().replace(/\.$/,'');
 const google=host==='google.com'||host==='www.google.com';
 if(google||browserOnly.has(host))return <section className="webpage-panel" aria-label="Web page launcher">
  <div className="webpage-controls"><strong title={url}>{host}</strong><button type="button" onClick={editAddress}>Change website</button><a href={url} {...external}>Open in Chrome ↗</a><FloatingWebsite key={url} url={url}/></div>
  {google&&['/','/search','/webhp'].includes(address.pathname)?<GoogleSearchPreview key={url} url={address}/>:<div className="webpage-launch-card"><strong>Open in Chrome</strong><p>Groovy Tab opens this service in a normal tab instead of attempting an embedded preview. This preserves your existing browser sign-in.</p></div>}
 </section>;
 return <section className="webpage-panel" aria-label={loaded?'Web page preview':'Web page launcher'}>
  <div className="webpage-controls">
   <strong title={url}>{host}</strong>
   <button type="button" onClick={()=>{approvePreview('');editAddress()}}>Change website</button>
   {loaded&&<><button type="button" onClick={()=>approvePreview('')}>Back to launcher</button>
    <button type="button" aria-label="Reload embedded web page" title="Reload" onClick={()=>bump(n=>n+1)}>↻</button>
    <a href={url} {...external}>Open in Chrome ↗</a><FloatingWebsite key={url} url={url}/></>}
  </div>
  {loaded?<><small>Some sites refuse embedded previews. If that happens, go back to the launcher or open the site in Chrome.</small><iframe key={url+':'+generation} ref={guardedFrame} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" allow={denied} title={'Isolated preview: '+host}/></>:
   <div className="webpage-launch-card">
    <strong>Open {host}</strong>
    <p>Use your existing Chrome sign-in in a regular tab or a separate, movable browser window.</p>
    <div className="webpage-launch-actions"><a href={url} {...external}>Open in Chrome ↗</a><FloatingWebsite key={url} url={url}/>
    {supported&&<button type="button" onClick={()=>approvePreview(url)}>Try embedded preview</button>}</div>
    <small>{supported?'Optional preview starts signed out and only works on sites that allow embedding.':'This browser can’t run an isolated preview.'}</small>
   </div>}
 </section>;
}
