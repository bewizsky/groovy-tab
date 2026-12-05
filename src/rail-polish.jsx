import React,{useEffect,useId,useRef,useState} from 'react';

const marks={
 more:'M5 4h14v16H5z M13 4v16 M8 8h2 M8 12h2 M8 16h2',
 arrange:'M3 4h7v6H3z M14 4h7v6h-7z M3 14h7v6H3z M14 14h7v6h-7z',
 done:'M4 12l5 5L20 6',
 lock:'M6 11h12v9H6z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2',
 unlock:'M6 11h12v9H6z M8 11V7a4 4 0 0 1 8 0 M12 15v2',
 tabs:'M7 8h14v12H7z M7 12h14 M4 16V5h13',
 recents:'M4 11a8 8 0 1 1 1.6 5 M4 6v5h5 M12 8v4l3 2',
 favorites:'M7 4h10v16l-5-4-5 4z M10 8h4',
 gallery:'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 5 M7.5 8h.1',
 permissions:'M12 3l8 3v5c0 4-4 7-8 10-4-3-8-6-8-10V6z M8.5 12l2 2 4-4',
 studio:'M3 6h13v12H3z M3 15l4-4 4 4 M14 16l5-7 2 1-4 7-3 1z',
 workflow:'M3 4h6v6H3z M15 14h6v6h-6z M6 10v7h9 M15 4h6v5h-6z M18 9v5'
};
function Glyph({name}){return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={marks[name]||marks.more}/></svg>}
export function SecondaryRail({actions=[]}){
 const [open,setOpen]=useState(false),root=useRef(null),trigger=useRef(null),panel=useRef(null),id=useId();
 const groups=new Map();
 for(const action of actions){
  const key=action.group||'More actions';
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(action);
 }
 useEffect(()=>{
  if(!open)return;
  const outside=e=>{if(!root.current?.contains(e.target))setOpen(false)};
  const escape=e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus();}};
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('keydown',escape,true);
  return ()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape,true)};
 },[open]);
 function navigate(e){
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  const buttons=Array.from(panel.current.querySelectorAll('button:not(:disabled)'));
  if(!buttons.length)return;
  const index=buttons.indexOf(document.activeElement);
  const dest=e.key==='Home'?0:e.key==='End'?buttons.length-1:e.key==='ArrowDown'?(index+1)%buttons.length:(index+buttons.length-1)%buttons.length;
  e.preventDefault();buttons[dest]?.focus();
 }
 return <div className="secondary-rail" ref={root}>
  <button type="button" ref={trigger} className="secondary-rail-trigger" title="More tools" aria-label="More tools" aria-expanded={open} aria-controls={id}
   onClick={()=>setOpen(v=>!v)}><Glyph name="more"/></button>
  <section id={id} ref={panel} className="secondary-rail-panel" aria-label="More tools" hidden={!open} onKeyDown={navigate}>
   <header><strong>More tools</strong><small>Workspace controls</small></header>
   {[...groups].map(([label,rows])=><div className="secondary-rail-group" key={label} role="group" aria-label={label}>
    <h3>{label}</h3>
    {rows.map(({label,icon,onClick,active,disabled})=><button type="button" key={label} disabled={disabled} aria-pressed={typeof active==='boolean'?active:undefined} onClick={()=>{setOpen(false);if(panel.current?.contains(document.activeElement))trigger.current?.focus();onClick?.();}}><Glyph name={icon}/><span>{label}</span></button>)}
   </div>)}
  </section>
 </div>;
}
