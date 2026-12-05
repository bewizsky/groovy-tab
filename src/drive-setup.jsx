import React,{useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {DRIVE_METADATA} from './drive-files.js';

const chromeOAuth='https://developer.chrome.com/docs/extensions/how-to/integrate/oauth';
const driveAuth='https://developers.google.com/workspace/drive/api/guides/api-specific-auth';
const cloudAPI='https://console.cloud.google.com/apis/library/drive.googleapis.com';
const cloudAuth='https://console.cloud.google.com/auth/overview';
const cloudClients='https://console.cloud.google.com/auth/clients';
const external={target:'_blank',rel:'noopener noreferrer'};
const DRIVE_MOVE='https://www.googleapis.com/auth/drive';
const validClientId=raw=>typeof raw==='string'&&/^[A-Za-z0-9_-]{1,180}\.apps\.googleusercontent\.com$/.test(raw.trim());
const add=(existing,item)=>[...new Set([...(Array.isArray(existing)?existing:[]),item])];

export function driveSetupManifest(source,rawClientId,allowMoves=source?.oauth2?.scopes?.includes(DRIVE_MOVE)){
 if(source?.manifest_version!==3)throw Error('Can’t read this Chrome extension’s installed manifest.');
 if(!validClientId(rawClientId))throw Error('Enter the public OAuth client ID ending in .apps.googleusercontent.com. Do not paste a secret or JSON.');
 const metadata=add(source.oauth2?.scopes,DRIVE_METADATA);
 return {...source,
  permissions:add(source.permissions,'identity'),
  host_permissions:add(source.host_permissions,'https://www.googleapis.com/*'),
  oauth2:{...source.oauth2,client_id:rawClientId.trim(),scopes:allowMoves?add(metadata,DRIVE_MOVE):metadata.filter(scope=>scope!==DRIVE_MOVE)}
 };
}

function downloadManifest(manifest){
 const blob=new Blob([JSON.stringify(manifest,null,2)+'\n'],{type:'application/json'});
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 try{
  link.href=url;link.download='manifest.json';document.body.append(link);link.click();
 }finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
}

export function DriveSetup({enabled,onClose,onConnect}){
 const element=useRef(null),extensionField=useRef(null),title=useId();
 const runtime=globalThis.chrome?.runtime,manifest=runtime?.getManifest?.(),id=runtime?.id||'';
 const usableId=/^[a-p]{32}$/.test(id),existing=manifest?.oauth2?.client_id||'';
 const privateMode=Boolean(globalThis.chrome?.extension?.inIncognitoContext);
 const [client,setClient]=useState(validClientId(existing)?existing:''),[notice,setNotice]=useState(''),[downloaded,setDownloaded]=useState(false);
 const [showConfiguration,setShowConfiguration]=useState(!enabled);
 const [allowMoves,setAllowMoves]=useState(()=>Boolean(manifest?.oauth2?.scopes?.includes(DRIVE_MOVE)));
 useEffect(()=>{
  const node=element.current,focus=document.activeElement;
  node.showModal();
  return ()=>{if(node.open)node.close();if(focus?.isConnected)focus.focus({preventScroll:true})};
 },[]);
 const copy=async()=>{
  try{await navigator.clipboard.writeText(id);setNotice('Extension ID copied.')}
  catch{extensionField.current?.focus();extensionField.current?.select();setNotice('Extension ID selected. Press Ctrl+C or Cmd+C to copy it.')}
 };
 function download(event){
  event.preventDefault();setDownloaded(false);
  try{
   if(!usableId||privateMode)throw Error('Open a regular Chrome window with Groovy Tab installed before configuring Drive.');
   downloadManifest(driveSetupManifest(manifest,client,allowMoves));
   setDownloaded(true);setNotice('Manifest downloaded. Replace the file in your current unpacked folder, then reload Groovy Tab.');
  }catch(error){setNotice(error.message||'Couldn’t download this manifest.')}
 }
 return createPortal(<dialog className="drive-setup-dialog" ref={element} aria-labelledby={title} onCancel={event=>{event.preventDefault();onClose()}}>
  <header><div><h2 id={title}>Google Drive settings</h2><p>{enabled?'Chrome OAuth configured':'Connect live Drive files'}</p></div><button type="button" className="groovy-popup-close" aria-label="Close Google Drive settings" onClick={onClose}>×</button></header>
  <div className="drive-setup-content">
   {enabled&&<section className="drive-setup-ready">
    <p>This install is set up for Google sign-in. Connect to browse names, folders, recent files and starred items. Drive file contents aren’t copied or sent to AI.</p>
    <button type="button" className="drive-setup-primary" onClick={onConnect}>Connect Google Drive</button>
    <button type="button" aria-expanded={showConfiguration} onClick={()=>setShowConfiguration(v=>!v)}>{showConfiguration?'Hide connection options':'Change connection options'}</button>
   </section>}
   {showConfiguration&&<>
    <p>Chrome needs a Google OAuth client registered to this exact extension ID. A Google sign-in or an AI key by itself won’t activate Drive.</p>
    {usableId&&<label>Installed extension ID<span className="drive-setup-copy"><input ref={extensionField} value={id} readOnly/><button type="button" onClick={copy}>Copy extension ID</button></span></label>}
    {(!usableId||privateMode)&&<p role="note">Open the installed extension in a regular Chrome window to generate a manifest for it.</p>}
    <ol>
     <li>Choose a Google Cloud project and <a href={cloudAPI} {...external}>enable Google Drive API</a>.</li>
     <li>In <a href={cloudAuth} {...external}>Google Auth Platform</a>, configure Branding, Audience and Data Access. Add <code>{DRIVE_METADATA}</code>. If your app is in Testing, add the Google account you’ll use as a test user. <a href={driveAuth} {...external}>Drive scopes guide ↗</a></li>
     <li>In <a href={cloudClients} {...external}>Clients</a>, create a <strong>Chrome Extension</strong> OAuth client, using the ID above as its Item ID. <a href={chromeOAuth} {...external}>Chrome setup guide ↗</a></li>
    </ol>
    <form onSubmit={download}>
     <label>Public Chrome OAuth client ID<input value={client} onChange={event=>{setClient(event.target.value);setDownloaded(false);setNotice('')}} placeholder="example.apps.googleusercontent.com" maxLength={256} spellCheck={false} autoComplete="off"/></label>
     <p>Paste the client ID only, never a client secret or access token. The manifest is generated on this device. Any existing Calendar scopes are kept.</p>
     {validClientId(existing)&&client.trim()!==existing&&<p className="drive-setup-caution">Drive and Calendar share one OAuth client. To keep the same Google Cloud project, reuse the client ID already in this install.</p>}
     <label className="drive-setup-moves"><input type="checkbox" checked={allowMoves} onChange={event=>{setAllowMoves(event.target.checked);setDownloaded(false);setNotice('')}}/> Allow file moves (full Drive permission)</label>
     {allowMoves&&<p className="drive-setup-caution">This is broader Google access. Add <code>{DRIVE_MOVE}</code> under Data Access in Google Cloud. Browsing still uses the read-only scope. Moves require a separate Google consent and a confirmed move.</p>}
     <button type="submit" disabled={!usableId||privateMode||!client.trim()} className="drive-setup-primary">Download configured manifest</button>
    </form>
    <section className="drive-setup-reload" data-downloaded={downloaded?'true':undefined}>
     <h3>Use the downloaded file</h3>
     <p>Back up the original <code>manifest.json</code>. Replace it with the downloaded <code>manifest.json</code> in the <strong>same unpacked extension folder</strong>. Don’t remove or reinstall the extension. In <code>chrome://extensions</code>, click <strong>Reload</strong>, reopen Groovy Tab, then choose <strong>Connect Google Drive</strong>.</p>
     <p>If Google rejects the Item ID, see Chrome’s <a href={chromeOAuth+'#keep-a-consistent-extension-id'} {...external}>stable extension ID guide</a>. This setup does not publish the extension.</p>
    </section>
   </>}
   <output aria-live="polite">{notice}</output>
  </div>
 </dialog>,document.body);
}
