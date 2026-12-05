import React,{useEffect,useRef,useState} from 'react';
import {driveToken,performDriveMove,previewDriveMove} from './drive-files.js';

export function DriveMove({file,finish,cancel}){
 const [root,setRoot]=useState(false),[link,setLink]=useState(''),[plan,setPlan]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const pending=useRef(null),mounted=useRef(false),locked=useRef(false),first=useRef(null);
 useEffect(()=>{mounted.current=true;first.current?.focus({preventScroll:true});first.current?.scrollIntoView?.({block:'nearest'});return()=>{mounted.current=false;pending.current?.abort()}},[]);
 const destination=root?'root':link.trim();
 function change(){pending.current?.abort();pending.current=null;setPlan(null);setNotice('')}
 async function review(event){
  event.preventDefault();if(locked.current||!destination)return;
  locked.current=true;setBusy(true);setPlan(null);setNotice('');
  const controller=new AbortController();pending.current=controller;
  try{const token=await driveToken();const result=await previewDriveMove(token,file,destination,{signal:controller.signal});
   if(mounted.current&&!controller.signal.aborted)setPlan(result);
  }catch(error){if(mounted.current&&!controller.signal.aborted)setNotice(error?.message||'Could not review this move.')}
  finally{locked.current=false;if(mounted.current)setBusy(false)}
 }
 async function move(){
  if(locked.current||!plan)return;
  locked.current=true;setBusy(true);setNotice('');
  try{
   const token=await driveToken({interactive:true,move:true});
   if(!mounted.current)return;
   const result=await performDriveMove(token,file,destination,plan);
   if(mounted.current)finish(result);
  }catch(error){if(mounted.current){setPlan(null);setNotice(error?.message||'Could not verify the move. Check in Google Drive before retrying.')}}
  finally{locked.current=false;if(mounted.current)setBusy(false)}
 }
 return <section className="drive-move-panel" aria-label={'Move '+file.name}>
  <div className="drive-move-head"><strong>Move {file.name}</strong><button type="button" className="groovy-popup-close" aria-label="Close Move file" disabled={busy} onClick={cancel}>×</button></div>
  <form onSubmit={review}>
   <label><input ref={first} type="checkbox" checked={root} disabled={busy} onChange={e=>{setRoot(e.target.checked);change()}}/>Move to My Drive root</label>
   {!root&&<label>Destination folder link<input type="url" required maxLength={2000} value={link} disabled={busy} onChange={e=>{setLink(e.target.value);change()}} placeholder="https://drive.google.com/drive/folders/…"/></label>}
   <button type="submit" disabled={busy||!destination}>Review move</button>
  </form>
  {plan&&<div className="drive-move-confirm">
   <p>Move <strong>{plan.fileName}</strong> to <strong>{plan.toName}</strong>?</p>
   <small>Google may ask for full Drive permission to move an existing file. Groovy Tab uses it only for moves you confirm.</small>
   <button type="button" disabled={busy} onClick={move}>Authorize and move</button>
  </div>}
  {busy&&<p role="status">Checking Google Drive…</p>}{notice&&<p role="status">{notice}</p>}
 </section>;
}
