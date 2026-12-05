import React,{useRef,useState,useEffect} from 'react';
import {clipLimit,clipInboxBytes,clipURL,safeClips,captureClipImage} from './clip-data.js';

export function ClipInbox({widget,save}){
 const [draft,setDraft]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[hover,highlight]=useState(false);
 const [clips,setClips]=useState(()=>safeClips(widget.clips));
 const live=useRef(clips),processing=useRef(false),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 useEffect(()=>{const next=safeClips(widget.clips);live.current=next;setClips(next)},[widget.clips]);
 function commit(next){
  if(next.length>clipLimit||next.reduce((n,x)=>n+x.value.length,0)>clipInboxBytes){setStatus('Inbox full. Remove a clip before adding another.');return false}
  if(!save(next)){setStatus('Could not save this clip.');return false}
  live.current=next;setClips(next);return true;
 }
 function append(kind,value,title){
  if(live.current.some(c=>c.kind===kind&&c.value===value)){setStatus('That clip is already in this inbox.');return}
  if(commit([{id:crypto.randomUUID(),kind,title,value,selected:false},...live.current]))setStatus('Clip saved on this board.');
 }
 function addText(raw){
  const value=raw.trim().slice(0,4000);if(!value){setStatus('Paste a link or type a snippet first.');return}
  const url=clipURL(value);
  append(url?'link':'text',url||value,url?new URL(url).hostname:value.split(/\s+/).slice(0,8).join(' ').slice(0,72));
 }
 async function addFile(file){
  if(processing.current)return;processing.current=true;setBusy(true);setStatus('');
  try{const image=await captureClipImage(file);if(mounted.current)append('image',image,file.name?.slice(0,80)||'Pasted screenshot')}
  catch(e){setStatus(e.message)}
  finally{processing.current=false;setBusy(false)}
 }
 const count=clips.filter(c=>c.selected).length;
 const accepted=['Files','text/uri-list','text/plain'];
 return <section className="clip-inbox" aria-label="Clip Inbox">
  <div className="clip-drop" data-active={hover||undefined}
   onDragOver={e=>{if(!e.dataTransfer||!Array.from(e.dataTransfer.types).some(t=>accepted.includes(t)))return;e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='copy';highlight(true)}}
   onDragLeave={e=>{if((!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget)))highlight(false)}}
   onDrop={e=>{e.preventDefault();e.stopPropagation();highlight(false);const d=e.dataTransfer;if(d.files?.length){if(d.files.length>1){setStatus('Drop one screenshot at a time.');return}void addFile(d.files[0]);return}const uri=d.getData('text/uri-list').split(/\r?\n/).find(s=>s&&!s.startsWith('#'));addText(uri||d.getData('text/plain')||'')}}>
   <form onSubmit={e=>{e.preventDefault();addText(draft);setDraft('')}}>
    <label>Link or snippet<textarea aria-label="Link or snippet" value={draft} maxLength={4000} placeholder="Paste a link, snippet, or screenshot…"
      onPaste={e=>{const image=[...e.clipboardData.items].find(i=>i.kind==='file');if(image){e.preventDefault();void addFile(image.getAsFile())}}} onChange={e=>setDraft(e.target.value)}/></label>
    <div className="clip-buttons"><button type="submit" disabled={busy||!draft.trim()}>Add clip</button><label className="clip-file">Add image<input type="file" aria-label="Add image" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void addFile(file);e.target.value=''}}/></label></div>
   </form>
  </div>
  <p className="clip-meta">{clips.length}/{clipLimit} clips · {count} selected for Workflow</p>
  {clips.length>0&&<ol className="clip-list">{clips.map(clip=><li key={clip.id}>
   <label><input type="checkbox" checked={clip.selected} aria-label={'Use '+clip.title+' in Workflow'} onChange={()=>commit(live.current.map(c=>c.id===clip.id?{...c,selected:!c.selected}:c))}/> <strong>{clip.title}</strong></label>
   {clip.kind==='image'?<img src={clip.value} alt={clip.title}/>:clip.kind==='link'?<a href={clip.value} target="_blank" rel="noopener noreferrer">{new URL(clip.value).hostname} ↗</a>:<p>{clip.value}</p>}
   <button type="button" className="clip-remove" aria-label={'Remove '+clip.title} onClick={()=>{if(commit(live.current.filter(c=>c.id!==clip.id)))setStatus('Clip removed.')}}>×</button>
  </li>)}</ol>}
  <small>Saved locally. Check clips, wire this node to AI Chat, then click Run.</small>
  <output aria-live="polite">{busy?'Preparing screenshot…':status}</output>
 </section>;
}
