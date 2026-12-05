import React,{useEffect,useRef,useState} from 'react';
export const formats={'YouTube thumbnail':[1280,720],'Square post':[1080,1080],'Vertical cover':[1080,1920]};
const defaultScene={format:'YouTube thumbnail',background:'#142232',transparent:false,layers:[]};
const clamp=(n,a,b)=>Math.min(Math.max(n,a),b);
const label=(file)=>file.name.replace(/\.[^.]+$/,'').replace(/[\x00-\x1f\x7f]/g,'').slice(0,70)||'Image';
const identity=()=>crypto.randomUUID();
function readImage(file){
 if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size<1||file.size>8*1024*1024)throw Error('Use a local PNG, JPEG, or WebP up to 8 MB.');
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onerror=()=>reject(Error('The file could not be read.'));
  reader.onload=()=>{const pic=new Image();pic.onerror=()=>reject(Error('That image could not be opened.'));pic.onload=()=>{
   if(!pic.naturalWidth||pic.naturalWidth*pic.naturalHeight>36000000){reject(Error('Use an image under 36 megapixels.'));return}
   resolve(pic);
  };pic.src=reader.result;};
  reader.readAsDataURL(file);
 });
}
export function placedImage(image,width,height){
 const ratio=Math.min(1,width/image.naturalWidth,height/image.naturalHeight);
 return {width:Math.round(image.naturalWidth*ratio),height:Math.round(image.naturalHeight*ratio)};
}
function render(canvas,scene,assets){
 const [W,H]=formats[scene.format];if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Chrome could not start the drawing canvas.');
 ctx.clearRect(0,0,W,H);
 if(!scene.transparent){ctx.fillStyle=scene.background;ctx.fillRect(0,0,W,H)}
 for(const layer of scene.layers){
  ctx.globalAlpha=(layer.opacity??100)/100;
  if(layer.type==='image'){
   const image=assets.get(layer.id);
   if(image)ctx.drawImage(image,layer.x,layer.y,layer.width,layer.height);
  }else if(layer.type==='shape'){
   ctx.fillStyle=layer.color;ctx.fillRect(layer.x,layer.y,layer.width,layer.height);
  }else{
   const size=layer.fontSize;ctx.font='800 '+size+'px system-ui, sans-serif';ctx.textBaseline='top';ctx.fillStyle=layer.color;
   let y=layer.y;
   for(const line of layer.text.split('\n').slice(0,8)){
    ctx.fillText(line,layer.x,y,layer.width);y+=size*1.13;
   }
  }
 }
 ctx.globalAlpha=1;
}
export function GraphicStudio({boardId,open,close,seed,locked,addToBoard}){
 const dialog=useRef(null),preview=useRef(null),files=useRef(null),opener=useRef(null),assets=useRef(new Map());
 const drag=useRef(null),pointerScene=useRef(null),life=useRef(true),inserting=useRef(false);
 const [history,setHistory]=useState({past:[],scene:defaultScene,future:[]}),[selected,select]=useState(''),[offset,setOffset]=useState(null);
 const [message,say]=useState(''),[busy,setBusy]=useState(false),[over,setOver]=useState(false);
 const {scene}=history,[W,H]=formats[scene.format],layer=scene.layers.find(x=>x.id===selected);
 useEffect(()=>{life.current=true;return()=>{life.current=false}},[]);
 useEffect(()=>{
  const modal=dialog.current;
  if(open&&!modal.open){opener.current=document.activeElement;modal.showModal();modal.querySelector('[data-studio-close]')?.focus()}
  if(!open&&modal.open){modal.close();opener.current?.focus()}
 },[open]);
 useEffect(()=>{
  if(!seed?.imageData)return;
  const img=new Image(),id=identity();
  img.onload=()=>{if(!life.current)return;assets.current.set(id,img);appendImage(id,img,seed.title||'Board image')};
  img.onerror=()=>{if(life.current)say('That board image could not be loaded.')};
  img.src=seed.imageData;return()=>{img.onload=null;img.onerror=null};
 },[seed]);
 function commit(recipe){
  setHistory(h=>{const next=recipe(h.scene);if(next===h.scene)return h;return {past:[...h.past,h.scene].slice(-20),scene:next,future:[]}});
 }
 useEffect(()=>{
  const keep=new Set([scene,...history.past,...history.future].flatMap(s=>s.layers.map(l=>l.id)));
  for(const id of assets.current.keys())if(!keep.has(id))assets.current.delete(id);
 },[history]);
 function undo(redo=false){
  setOffset(null);drag.current=null;
  setHistory(h=>{
   if(redo){if(!h.future.length)return h;return {past:[...h.past,h.scene],scene:h.future[0],future:h.future.slice(1)}}
   if(!h.past.length)return h;return {past:h.past.slice(0,-1),scene:h.past.at(-1),future:[h.scene,...h.future]};
  });
 }
 function change(patch){commit(s=>({...s,layers:s.layers.map(x=>x.id===selected?{...x,...patch}:x)}))}
 function add(kind){
  if(scene.layers.length>=12){say('Use up to 12 layers per canvas.');return}
  const id=identity(),x=Math.round(W*.08),y=Math.round(H*.1),width=Math.round(W*.75);
  const item=kind==='text'?{id,type:kind,name:'Text',x,y,width,height:130,text:'Your headline',fontSize:80,color:'#ffffff'}:
   {id,type:kind,name:'Rectangle',x,y,width:Math.round(W*.34),height:Math.round(H*.2),color:'#7956df'};
  commit(s=>s.layers.length>=12?s:{...s,layers:[...s.layers,item]});select(id);say('');
 }
 function appendImage(id,img,name){
  commit(s=>{
   if(s.layers.length>=12)return s;
   const [w,h]=formats[s.format],{width,height}=placedImage(img,w,h);
   return {...s,layers:[...s.layers,{id,name,type:'image',width,height,x:Math.round((w-width)/2),y:Math.round((h-height)/2)}]};
  });select(id);
 }
 async function importFile(file){
  if(!file||inserting.current)return;
  if(scene.layers.length>=12){say('Use up to 12 layers per canvas.');return}
  if(assets.current.size>=12){say('Too many image assets in undo history. Close or reload the board after exporting, then start a fresh canvas.');return}
  inserting.current=true;setBusy(true);say('');
  try{const img=await readImage(file);if(!life.current)return;const id=identity();assets.current.set(id,img);appendImage(id,img,label(file));say('Image added locally. Nothing was uploaded.')}
  catch(err){if(life.current)say(err.message)}
  finally{inserting.current=false;if(life.current)setBusy(false)}
 }
 function order(dir){
  commit(s=>{
   const i=s.layers.findIndex(x=>x.id===selected),to=i+dir;
   if(i<0||to<0||to>=s.layers.length)return s;
   const layers=[...s.layers];[layers[i],layers[to]]=[layers[to],layers[i]];return {...s,layers};
  });
 }
 function remove(){if(!layer)return;commit(s=>({...s,layers:s.layers.filter(x=>x.id!==selected)}));select('')}
 function fit(fill){
  if(layer?.type!=='image')return;
  const img=assets.current.get(layer.id);if(!img)return;
  const k=(fill?Math.max:Math.min)(W/img.naturalWidth,H/img.naturalHeight);
  const width=Math.round(img.naturalWidth*k),height=Math.round(img.naturalHeight*k);
  change({width,height,x:Math.round((W-width)/2),y:Math.round((H-height)/2)});
 }
 function coords(e){const r=preview.current.getBoundingClientRect();return {x:(e.clientX-r.left)*W/(r.width||W),y:(e.clientY-r.top)*H/(r.height||H)}}
 function pick(e){
  if(!open||e.button!==0)return;
  const pt=coords(e);
  const item=[...scene.layers].reverse().find(l=>pt.x>=l.x&&pt.x<l.x+l.width&&pt.y>=l.y&&pt.y<l.y+(l.type==='text'?Math.max(l.height,l.fontSize*1.13*l.text.split('\n').length):l.height));
  if(!item)return select('');
  select(item.id);drag.current={pt,item,pointer:e.pointerId};
  e.currentTarget.setPointerCapture?.(e.pointerId);
 }
 function move(e){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  const pt=coords(e);setOffset({id:d.item.id,x:Math.round(d.item.x+pt.x-d.pt.x),y:Math.round(d.item.y+pt.y-d.pt.y)});
 }
 function finish(e,cancelled=false){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  drag.current=null;setOffset(null);
  const pt=coords(e),x=Math.round(d.item.x+pt.x-d.pt.x),y=Math.round(d.item.y+pt.y-d.pt.y);
  if(!cancelled&&(Math.abs(x-d.item.x)>1||Math.abs(y-d.item.y)>1))commit(s=>({...s,layers:s.layers.map(l=>l.id===d.item.id?{...l,x,y}:l)}));
 }
 pointerScene.current=offset?{...scene,layers:scene.layers.map(l=>l.id===offset.id?{...l,x:offset.x,y:offset.y}:l)}:scene;
 useEffect(()=>{if(open&&preview.current){try{render(preview.current,pointerScene.current,assets.current)}catch(e){say(e.message)}}},[scene,offset,open]);
 function send(destination){
  if(!scene.layers.length)return;
  try{
   const canvas=document.createElement('canvas');render(canvas,scene,assets.current);
   if(destination==='download'){
    const a=document.createElement('a');a.download='groovy-studio-'+scene.format.toLowerCase().replaceAll(' ','-')+'.png';a.href=canvas.toDataURL('image/png');a.click();say('PNG ready to download.');return;
   }
   if(locked)throw Error('Unlock the layout before adding your graphic.');
   let data='';
   for(const [max,quality] of [[1024,.87],[900,.75],[720,.65]]){
    const copy=document.createElement('canvas'),factor=Math.min(1,max/Math.max(W,H));
    copy.width=Math.round(W*factor);copy.height=Math.round(H*factor);copy.getContext('2d').drawImage(canvas,0,0,copy.width,copy.height);
    data=copy.toDataURL('image/webp',quality);
    if(/^data:image\/(webp|png|jpeg);base64,/.test(data)&&data.length<1000000)break;
   }
   if(!/^data:image\/(webp|png|jpeg);base64,/.test(data)||data.length>=1000000)throw Error('The graphic is too large for the board. Download the full PNG instead.');
   addToBoard({imageData:data,title:'Studio · '+scene.format},destination==='workflow');
   say('Image added to the board.');if(destination==='workflow')close();
  }catch(e){say(e.message)}
 }
 function handleKeys(e){
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.closest('input,textarea')){e.preventDefault();e.stopPropagation();undo(e.shiftKey)}
  if(e.target===preview.current&&layer&&/^Arrow/.test(e.key)){
   e.preventDefault();const n=e.shiftKey?12:3;
   change({x:layer.x+(e.key==='ArrowLeft'?-n:e.key==='ArrowRight'?n:0),y:layer.y+(e.key==='ArrowUp'?-n:e.key==='ArrowDown'?n:0)});
  }
 }
 const numeric=(name,key,min,max)=><label>{name}<input type="number" min={min} max={max} value={layer[key]} onChange={e=>{if(e.target.value!=='')change({[key]:clamp(Number(e.target.value),min,max)})}}/></label>;
 const border=offset?.id===selected?offset:layer;
 return <dialog ref={dialog} className="groovy-studio" aria-label="Groovy Studio" onCancel={e=>{e.preventDefault();close()}} onKeyDown={handleKeys} data-board={boardId}>
  <header className="studio-header"><div><small>GROOVY TAB · CREATOR TOOLS</small><h2>Groovy Studio</h2></div>
   <button type="button" className="groovy-popup-close" data-studio-close aria-label="Close Groovy Studio" onClick={close}>×</button>
  </header>
  <div className="studio-toolbar">
   <input ref={files} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>{void importFile(e.target.files?.[0]);e.target.value=''}}/>
   <button type="button" disabled={busy} onClick={()=>files.current.click()}>＋ Image</button>
   <button type="button" onClick={()=>add('text')}>＋ Text</button><button type="button" onClick={()=>add('shape')}>＋ Rectangle</button>
   <label>Format <select value={scene.format} onChange={e=>{const format=e.target.value;commit(s=>({...s,format}))}}>{Object.entries(formats).map(([name,[w,h]])=><option key={name} value={name}>{name} · {w} × {h}</option>)}</select></label>
   <button type="button" disabled={!history.past.length} onClick={()=>undo()}>Undo</button><button type="button" disabled={!history.future.length} onClick={()=>undo(true)}>Redo</button>
  </div>
  <div className="studio-body">
   <div className={'studio-preview'+(over?' is-over':'')} onDragOver={e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();e.stopPropagation();setOver(true)}}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();e.stopPropagation();setOver(false);void importFile(e.dataTransfer.files?.[0])}}>
    <div className="studio-paper" style={{aspectRatio:W+' / '+H,'--studio-ratio':W/H}}>
     <canvas ref={preview} aria-label="Preview artwork. Use arrow keys to move the selected layer." tabIndex={0} onPointerDown={pick} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)}/>
     {!!layer&&border&&<div className="studio-selection" aria-hidden="true" style={{left:border.x/W*100+'%',top:border.y/H*100+'%',width:layer.width/W*100+'%',height:Math.max(layer.height,layer.type==='text'?layer.fontSize*1.13*layer.text.split('\n').length:0)/H*100+'%'}}/>}
     {!scene.layers.length&&<div className="studio-placeholder">Drop a local image here<br/><span>or add text to start from scratch</span></div>}
    </div>
   </div>
   <aside className="studio-inspector" aria-label="Layers and properties"><h3>Layers</h3>
    <div className="studio-layers">{[...scene.layers].reverse().map(l=><button type="button" aria-pressed={l.id===selected} key={l.id} onClick={()=>select(l.id)}>{l.type==='text'?'T':l.type==='image'?'▧':'□'} <span>{l.type==='text'?l.text.slice(0,35)||'Text':l.name}</span></button>)}{!scene.layers.length&&<small>No layers yet.</small>}</div>
    {!!layer&&<><div className="studio-tools"><button type="button" onClick={()=>order(1)}>Forward</button><button type="button" onClick={()=>order(-1)}>Back</button><button type="button" onClick={remove}>Remove</button></div>
     {layer.type==='text'&&<><label>Text<textarea value={layer.text} maxLength={260} onChange={e=>change({text:e.target.value})}/></label>{numeric('Font size','fontSize',14,296)}</>}
     {layer.type!=='image'&&<label>Color<input type="color" value={layer.color} onChange={e=>change({color:e.target.value})}/></label>}
     {layer.type==='image'&&<div className="studio-tools"><button type="button" onClick={()=>fit(false)}>Fit canvas</button><button type="button" onClick={()=>fit(true)}>Fill &amp; crop</button></div>}
     <div className="studio-metrics">{numeric('X','x',-6000,6000)}{numeric('Y','y',-6000,6000)}{numeric('Width','width',10,6000)}{layer.type!=='text'&&numeric('Height','height',10,6000)}</div>
     <label>Opacity<input type="range" min="0" max="100" value={layer.opacity??100} onChange={e=>change({opacity:Number(e.target.value)})}/></label></>}
    <h3>Canvas</h3><label>Background<input type="color" value={scene.background} onChange={e=>{const background=e.target.value;commit(s=>({...s,background}))}}/></label>
    <label className="studio-check"><input type="checkbox" checked={scene.transparent} onChange={e=>{const transparent=e.target.checked;commit(s=>({...s,transparent}))}}/> Transparent background</label>
   </aside>
  </div>
  <footer className="studio-footer"><output aria-live="polite">{busy?'Opening local image…':message||'Drafts stay local until you change boards or reload. Only Run sends to AI.'}</output>
   <div className="studio-tools"><button type="button" disabled={!scene.layers.length} onClick={()=>send('download')}>Download PNG</button><button type="button" disabled={!scene.layers.length||locked} onClick={()=>send('board')}>Add to board</button><button type="button" className="primary" disabled={!scene.layers.length||locked} onClick={()=>send('workflow')}>Add to Workflow</button></div>
  </footer>
 </dialog>;
}
