import {DriveMove} from './drive-move.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {DriveSetup} from './drive-setup.jsx';
import {cleanDrivePin,driveFiles,driveToken,liveDriveEnabled,liveDriveMovesEnabled,localDrivePinKey,readDrivePins} from './drive-files.js';

const remembered='groovy.drive.opt-in.v1';
const external={target:'_blank',rel:'noopener noreferrer'};
const modes=[['drive','My Drive'],['recent','Recent'],['starred','Starred'],['pins','Local pins']];
const modeTitle=Object.fromEntries(modes);
const root=()=>({view:'drive',path:[],query:''});
function fileType(file){
 if(file.folder)return ['folder','Folder'];
 if(file.mime?.endsWith('.document'))return ['doc','Google Docs'];
 if(file.mime?.endsWith('.spreadsheet'))return ['sheet','Google Sheets'];
 if(file.mime?.endsWith('.presentation'))return ['slide','Google Slides'];
 if(file.mime==='application/pdf')return ['pdf','PDF'];
 return ['file','File'];
}
function Mark({file}){
 const [color,type]=fileType(file);
 return <span className="drive-mark" data-drive-type={color} title={type} aria-hidden="true">
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none">{file.folder?<path d="M3 6h7l2 2h9v11H3z"/>:<path d="M6 3h8l4 4v14H6zM9 12h6m-6 4h6"/>}</svg>
 </span>;
}
function PinnedDriveFiles({onNotice}){
 const [pins,setPins]=useState(readDrivePins),[name,setName]=useState(''),[link,setLink]=useState('');
 useEffect(()=>{const changed=e=>{if(e.type==='groovy:drive-pins'||e.key===localDrivePinKey)setPins(readDrivePins())};window.addEventListener('storage',changed);window.addEventListener('groovy:drive-pins',changed);return()=>{window.removeEventListener('storage',changed);window.removeEventListener('groovy:drive-pins',changed)}},[]);
 function store(next){
  localStorage.setItem(localDrivePinKey,JSON.stringify(next.map(p=>({title:p.title,url:p.url}))));
  setPins(next);window.dispatchEvent(new CustomEvent('groovy:drive-pins'));return;
 }
 function pin(e){
  e.preventDefault();
  try{
   const picked=cleanDrivePin(link),title=name.trim().slice(0,120),prior=readDrivePins();
   if(!title)throw Error('Name the file or folder.');
   const index=prior.findIndex(x=>x.id===picked.id&&x.folder===picked.folder);
   if(index<0&&prior.length>=32)throw Error('Local pins hold up to 32 links.');
   const next=[...prior],entry={...picked,title};
   if(index<0)next.unshift(entry);else next[index]=entry;
   store(next);
   setName('');setLink('');onNotice(index<0?'Pinned on this device.':'Pin updated on this device.');
  }catch(error){onNotice(error?.message||'Could not save this pin.')}
 }
 return <section className="drive-pins" aria-label="Locally pinned Drive links">
  <p>Save specific Google files or folders on this device. Pins are links, not synced Drive results.</p>
  {pins.length>0&&<ul className="drive-file-list">{pins.map(p=><li key={p.url} className="drive-result">
   <Mark file={p}/><a className="drive-file-name" href={p.url} title={p.title} {...external}>{p.title}</a>
   <button className="drive-link-icon" type="button" aria-label={'Remove pin '+p.title} onClick={()=>{try{store(readDrivePins().filter(x=>x.id!==p.id||x.folder!==p.folder));onNotice('Local pin removed.')}catch{onNotice('Could not remove the local pin.')}}}>×</button>
  </li>)}</ul>}
  <details className="drive-pin-editor"><summary>Pin a Drive link</summary>
   <form onSubmit={pin}>
    <label>Pin name<input value={name} onChange={e=>setName(e.target.value)} maxLength={120} required placeholder="Project folder"/></label>
    <label>Google file or folder link<input type="url" value={link} onChange={e=>setLink(e.target.value)} maxLength={2000} required placeholder="https://drive.google.com/…"/></label>
    <button type="submit">Save local pin</button>
   </form>
  </details>
 </section>;
}
export function DriveNode(){
 const enabled=liveDriveEnabled();
 const canMove=liveDriveMovesEnabled();
 const [moveItem,setMoveItem]=useState(null);
 const [setup,setSetup]=useState(false);
 const [nav,setNav]=useState(root),[tab,setTab]=useState(()=>enabled?'drive':'pins');
 const [filter,setFilter]=useState(''),[list,setList]=useState(null),[page,setPage]=useState([]),[status,say]=useState(''),[busy,wait]=useState(false);
 const request=useRef(null),connected=useRef(false);
 const cancel=()=>{const old=request.current;request.current=null;old?.abort()};
 async function load(options,{interactive=false,stack=[]}={}){
  cancel();
  const control=new AbortController();request.current=control;wait(true);say('');
  const live=()=>request.current===control&&!control.signal.aborted;
  const parent=options.path.at(-1);
  try{
   const token=await driveToken({interactive});if(!live())return;
   const found=await driveFiles(token,{view:options.view,folderId:parent?.id||'root',folderResourceKey:parent?.resourceKey,query:options.query,pageToken:stack.at(-1)||'',signal:control.signal});
   if(!live())return;
   connected.current=true;setList(found);setPage(stack);setNav(options);
   if(interactive)try{localStorage.setItem(remembered,'yes')}catch{/* optional preference only */}
  }catch(err){if(live()){
   if(/reconnect|wasn’t granted/i.test(err.message||'')){connected.current=false;setList(null);setPage([])}
   say(err.name==='TimeoutError'?'Google Drive took too long. Try again.':err.message||'Could not read Google Drive.')
  }}finally{if(live()){request.current=null;wait(false)}}
 }
 useEffect(()=>{
  if(enabled&&localStorage.getItem(remembered)==='yes')load(root());
  return cancel;
 },[enabled]);
 function go(view){
  say('');setFilter('');setMoveItem(null);
  if(view==='pins'){cancel();wait(false);setTab(view);return}
  const wasConnected=connected.current;cancel();wait(false);setTab(view);setList(null);setPage([]);
  const next={view,path:[],query:''};setNav(next);if(wasConnected)load(next);
 }
 function browse(path){setMoveItem(null);const next={view:'drive',path,query:''};setFilter('');setNav(next);setList(null);setPage([]);setTab('drive');load(next)}
 const online=tab!=='pins';
 const shown=nav.path.at(-1)?.name||modeTitle[nav.view];
 const cached=list&&nav.view===tab;
 return <section className="drive-node" aria-label="Google Drive browser">
  <div className="drive-hero">
   <img src="site-icons/googledrive.svg" width="22" height="22" alt=""/>
   <span><strong>Drive browser</strong><small>{online?'Read-only Google metadata':'Links saved on this device'}</small></span>
   <div className="drive-hero-actions">
    <button type="button" className="drive-link-icon" aria-haspopup="dialog" aria-label="Google Drive settings" onClick={()=>setSetup(true)}>Settings</button>
    <a className="drive-link-icon" href="https://drive.google.com/drive/my-drive" title="Open Google Drive" aria-label="Open Google Drive" {...external}>↗</a>
   </div>
  </div>
  <div className="drive-view-picker" role="group" aria-label="Drive views">
   {modes.filter(([id])=>enabled||id==='pins').map(([id,label])=><button key={id} type="button" aria-pressed={tab===id} onClick={()=>{if(tab!==id)go(id)}}>{label}</button>)}
  </div>
  {!enabled&&<p className="drive-offline">Live files aren’t connected: this install has no OAuth client set up for Drive. Open Settings for setup, or pin individual file or folder links.</p>}
  {moveItem&&<DriveMove key={moveItem.id} file={moveItem} cancel={()=>setMoveItem(null)} finish={result=>{
    setMoveItem(null);setList(null);load(nav,{stack:page});say('Moved '+result.fileName+' to '+result.toName+'.');
  }}/>}
  {tab==='pins'?<PinnedDriveFiles onNotice={say}/>:<>
   {!cached&&!busy&&<div className="drive-connect"><p>List names and folders inside this node. No file contents are copied, and nothing is sent to AI.</p>
    <button type="button" onClick={()=>load(nav,{interactive:true})}>Connect Google Drive</button></div>}
   {(cached||busy)&&<>
    <form className="drive-search" role="search" aria-label="Find files in Google Drive" onSubmit={e=>{e.preventDefault();load({...nav,query:filter.trim()})}}>
     <input aria-label="Find a file in Drive" maxLength={120} value={filter} onChange={e=>setFilter(e.target.value)} placeholder={nav.path.length?'Search this folder':'Find a file'}/>
     <button type="submit" disabled={busy}>Search files</button>
     {nav.query&&<button type="button" aria-label="Clear Drive search" disabled={busy} onClick={()=>{setFilter('');load({...nav,query:''})}}>×</button>}
    </form>
    {nav.view==='drive'&&nav.path.length>0&&<div className="drive-crumbs" role="group" aria-label="Drive folders">
     <button type="button" aria-label="Back to parent Drive folder" disabled={busy} onClick={()=>browse(nav.path.slice(0,-1))}>‹</button>
     <button type="button" disabled={busy} onClick={()=>browse([])}>My Drive</button>
     {nav.path.map((folder,i)=><React.Fragment key={folder.id}><span aria-hidden="true">/</span>{i===nav.path.length-1?<strong aria-current="location" title={folder.name}>{folder.name}</strong>:<button type="button" disabled={busy} onClick={()=>browse(nav.path.slice(0,i+1))}>{folder.name}</button>}</React.Fragment>)}
    </div>}
    <small className="drive-list-label">{shown}{nav.query?' · “'+nav.query+'”':''}{page.length?' · Page '+(page.length+1):''}</small>
    {cached&&list.files.length>0&&<ul className="drive-file-list" aria-busy={busy}>
     {list.files.map(file=><li className="drive-result" key={file.id}>
      <Mark file={file}/>
      {file.folder?<><button type="button" className="drive-file-name drive-folder" disabled={busy} title={file.name} onClick={()=>browse([...nav.path,file])}>{file.name}</button><a className="drive-link-icon" aria-label={'Open '+file.name+' in Google Drive'} title="Open in Google Drive" href={file.url} {...external}>↗</a></>
       :<><a className="drive-file-name" href={file.url} title={file.name} {...external}>{file.name}</a>{canMove&&<button type="button" className="drive-move-trigger" disabled={busy||Boolean(moveItem)} aria-label={'Move '+file.name} onClick={()=>setMoveItem(file)}>Move…</button>}</>}
     </li>)}
    </ul>}
    {cached&&!list.files.length&&!busy&&<p className="drive-offline">No matching files.</p>}
    {busy&&<p className="drive-offline" role="status">Loading Drive…</p>}
    {cached&&<div className="drive-pager">
     {page.length>0&&<button type="button" disabled={busy} onClick={()=>load(nav,{stack:page.slice(0,-1)})}>Previous page</button>}
     {list.next&&page.length<39&&<button type="button" disabled={busy} onClick={()=>load(nav,{stack:[...page,list.next]})}>Next page</button>}
     <button type="button" disabled={busy} onClick={()=>load(nav,{stack:page})}>Refresh</button>
    </div>}
   </>}
   {cached&&status&&<button type="button" disabled={busy} onClick={()=>load(nav,{interactive:true,stack:page})}>Reconnect</button>}
   {(cached||busy)&&<button className="drive-disconnect" type="button" onClick={()=>{
    cancel();connected.current=false;wait(false);setList(null);setPage([]);setFilter('');setNav(root());setTab('pins');localStorage.removeItem(remembered);say('Disconnected from this widget.');}}>Disconnect widget</button>}
  </>}
  <output role="status" aria-live="polite">{status}</output>
  {setup&&<DriveSetup enabled={enabled} onClose={()=>setSetup(false)} onConnect={()=>{
   const next=tab==='pins'?root():nav;
   setSetup(false);setTab(next.view);setNav(next);load(next,{interactive:true,stack:tab==='pins'?[]:page});
  }}/>}
 </section>;
}
