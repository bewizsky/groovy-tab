import React,{useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';

export const youtubeReadScopes=['https://www.googleapis.com/auth/youtube.readonly','https://www.googleapis.com/auth/yt-analytics.readonly'];
const validClient=s=>/^[A-Za-z0-9_-]{1,180}\.apps\.googleusercontent\.com$/.test(String(s||'').trim());
export function youtubeSetupManifest(manifest,publicClientId){
 if(manifest?.manifest_version!==3)throw Error('Open Groovy Tab in Chrome to read its installed manifest.');
 const existing=String(manifest.oauth2?.client_id||'').trim(),provided=String(publicClientId||'').trim();
 if(!validClient(provided))throw Error('Enter the public Chrome OAuth client ID ending in .apps.googleusercontent.com. Never paste a secret.');
 if(existing&&existing!==provided)throw Error('Reuse the installed OAuth client ID to preserve Google Drive and Calendar.');
 return {...manifest,permissions:[...new Set([...(manifest.permissions||[]),'identity'])],oauth2:{...manifest.oauth2,client_id:provided,scopes:[...new Set([...(manifest.oauth2?.scopes||[]),...youtubeReadScopes])]}};
}
function exportConfig(manifest){
 const data=new Blob([JSON.stringify(manifest,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(data);
 const link=document.createElement('a');link.href=url;link.download='manifest.json';document.body.append(link);
 try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
}
export function YouTubeSetup({close}){
 const chrome=globalThis.chrome,manifest=chrome?.runtime?.getManifest?.(),extId=chrome?.runtime?.id||'';
 const existing=manifest?.oauth2?.client_id||'',privateMode=chrome?.extension?.inIncognitoContext;
 const [client,setClient]=useState(existing),[status,setStatus]=useState('');
 const box=useRef(null),title=useId(),lookup=useRef(null);
 const ready=/^[a-p]{32}$/.test(extId)&&!privateMode;
 useEffect(()=>{
  const prior=document.activeElement, el=box.current;el.showModal();
  return ()=>{if(el.open)el.close();if(prior?.isConnected)prior.focus({preventScroll:true})};
 },[]);
 function setup(e){
  e.preventDefault();
  if(!ready){setStatus('Open the installed extension in a regular Chrome window.');return}
  try{exportConfig(youtubeSetupManifest(manifest,client));setStatus('Manifest downloaded. Replace it in your current unpacked folder and reload Groovy Tab.')}
  catch(error){setStatus(error.message)}
 }
 const external={target:'_blank',rel:'noopener noreferrer'};
 return createPortal(<dialog ref={box} aria-labelledby={title} className="drive-setup-dialog" onCancel={e=>{e.preventDefault();close()}}>
  <header><div><h2 id={title}>YouTube analytics setup</h2><p>Connect your channel for read-only reporting.</p></div><button type="button" className="groovy-popup-close" aria-label="Close YouTube analytics setup" onClick={close}>×</button></header>
  <div className="drive-setup-content">
   <ol>
    <li>In the same Google Cloud project as your OAuth client, enable <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" {...external}>YouTube Data API v3</a> and <a href="https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com" {...external}>YouTube Analytics API</a>.</li>
    <li>In <a href="https://console.cloud.google.com/auth/overview" {...external}>Google Auth Platform</a>, add the two read-only scopes below. For a project in Testing, add the Google account that owns your channel as a test user.</li>
    <li>{existing?'Reuse the Chrome Extension OAuth client already in this install.':'Create a Chrome Extension OAuth client using your installed extension ID as its Item ID.'} <a href="https://developer.chrome.com/docs/extensions/how-to/integrate/oauth" {...external}>Chrome OAuth guide ↗</a></li>
   </ol>
   <ul>{youtubeReadScopes.map(s=><li key={s}><code>{s}</code></li>)}</ul>
   {ready?<label>Installed extension ID<span className="drive-setup-copy"><input readOnly ref={lookup} value={extId}/><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(extId);setStatus('Extension ID copied.')}catch{lookup.current?.select();setStatus('Extension ID selected. Copy it from the field.')}}}>Copy ID</button></span></label>:<p>Open the installed extension in a regular Chrome window to download a configured manifest.</p>}
   <form onSubmit={setup}>
    <label>Public Chrome OAuth client ID<input readOnly={Boolean(existing)} value={client} onChange={e=>setClient(e.target.value)} placeholder="example.apps.googleusercontent.com" maxLength={256} autoComplete="off" spellCheck={false}/></label>
    <p>Enter the public client ID only. The downloaded manifest keeps your existing Drive and Calendar permissions.</p>
    <button type="submit" disabled={!ready||!client.trim()} className="drive-setup-primary">Download configured YouTube manifest</button>
   </form>
   <p>Back up your current <code>manifest.json</code>, replace it in the same unpacked folder, and select <strong>Reload</strong> at <code>chrome://extensions</code>. Reopen the dashboard and click Connect in the YouTube Analytics tab.</p>
   <output aria-live="polite">{status}</output>
  </div>
 </dialog>,document.body);
}
