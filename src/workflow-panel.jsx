import React,{useRef,useState,useEffect} from 'react';
import {collectWorkflowInputs,parseWorkflowResult,workflowSourceTypes} from './workflow-data.js';
import {draftWorkflow,runWorkflowImage,subscribeWorkflowProvider,workflowProvider} from './workflow-provider.js';
import {parseGmailDraft,stageGmailDraft,prepareGmailRecipient} from './workflow-gmail.js';
import {applyTabActions,parseTabActions} from './workflow-tabs.js';
import {setLiveWorkflowData} from './workflow-live.js';
import {ensurePermission} from './permission-setup.js';
import {widgetWorkflow} from './widget-workflow.js';

export {workflowSourceTypes};
const destinations=['note','workflowText','gmail','tabsWork','tasksWork'];
const results=[...destinations,'reviewGate'];
const usefulSources=new Set(['tabsWork','note','image','workflowText','workflowProject','webpage','custom','weather','youtube','tasksWork','clock','resumeWork','xDesk','clipInbox','reviewGate']);
const usefulInputs=new Set(['chat','note','workflowText','reviewGate','gmail','tabsWork','tasksWork']);
export function workflowPorts(node){
  return {out:node.type==='chat'||usefulSources.has(node.type),in:usefulInputs.has(node.type)||node.type==='custom'&&Boolean(widgetWorkflow(node.workflow)?.input)};
}
function usefulWire(output,input){
 const a=output.type,b=input.type;
 if(a==='chat')return results.includes(b);
 if(b==='custom'){
  const map=widgetWorkflow(input.workflow)?.input;
  return map?.from===a&&(a!=='custom'||Boolean(widgetWorkflow(output.workflow)?.output));
 }
 if(!usefulSources.has(a))return false;
 if(a==='reviewGate')return b==='chat'||b==='note'||b==='workflowText';
 return b==='chat'||b==='note'||b==='workflowText'||b==='reviewGate';
}
export function workflowResultRoute(edges,nodes){
 const types=new Map(nodes.map(n=>[n.id,n.type]));
 const outgoing=edges.find(e=>e.from==='ui-chat');
 const gates=[],visited=new Set(['ui-chat']);
 let target=outgoing?.to;
 while(target&&types.get(target)==='reviewGate'){
  if(visited.has(target))return {outgoing,gates,error:'The result path loops. Reconnect the Review Gate.'};
  visited.add(target);gates.push(target);
  const next=edges.filter(e=>e.from===target);
  if(next.length!==1)return {outgoing,gates,error:'Connect the output Review Gate to exactly one destination, such as Scratchpad or Gmail.'};
  target=next[0].to;
 }
 if(outgoing&&!destinations.includes(types.get(target)))return {outgoing,gates,error:'The Review Gate needs a supported result widget: Scratchpad, Web excerpt, Gmail, Planner, or Tab Workbench.'};
 return {outgoing,gates,target};
}

export function safeWorkflowEdges(board,nodes){
 const byId=new Map(nodes.map(n=>[n.id,n.type])),clean=[],next=new Map(),incoming=new Map();
 const seenPath=(from,to,seen=new Set())=>from===to||(!seen.has(from)&&(seen.add(from),(next.get(from)||[]).some(id=>!(byId.get(from)==='chat'&&['tabsWork','note','workflowText','reviewGate'].includes(byId.get(id)))&&seenPath(id,to,seen))));
 for(const row of Array.isArray(board.workflowEdges)?board.workflowEdges.slice(0,40):[]){
  if(!row||typeof row.from!=='string'||typeof row.to!=='string'||row.from===row.to)continue;
  const from=byId.get(row.from),to=byId.get(row.to),outputs=next.get(row.from)||[];
  const terminal=from==='chat'&&['tabsWork','note','workflowText','reviewGate'].includes(to);
  const compatible=from==='chat'?results.includes(to):workflowSourceTypes.has(from)&&(to==='chat'||workflowSourceTypes.has(to));
  if(!compatible||outputs.includes(row.to)||(from==='chat'&&outputs.length)||(incoming.get(row.to)||0)>=8||(!terminal&&seenPath(row.to,row.from)))continue;
  outputs.push(row.to);next.set(row.from,outputs);incoming.set(row.to,(incoming.get(row.to)||0)+1);
  clean.push({from:row.from,to:row.to});
 }
 return clean;
}
const isNoteTarget=type=>['note','workflowText'].includes(type);
export function workflowWirePlan(board,nodes,from,to,replaced){
 const output=nodes.find(n=>n.id===from),input=nodes.find(n=>n.id===to);
 if(!output||!input)return {status:'blocked',reason:'This port is no longer on the board.'};
 if(from===to)return {status:'blocked',reason:'A widget can’t connect to itself.'};
 const edges=safeWorkflowEdges(board,nodes);
 if(edges.some(e=>e.from===from&&e.to===to))return {status:'wired',reason:'These ports are already connected.',edges};
 const outputChat=output.type==='chat';
 if(outputChat&&!results.includes(input.type))
  return {status:'blocked',reason:'AI Chat needs Scratchpad, Web excerpt, Gmail, Paper Planner, Tab Workbench, or Review Gate. This widget can’t use that result.'};
 if(!outputChat&&!workflowSourceTypes.has(output.type)||input.type!=='chat'&&!workflowSourceTypes.has(input.type))
  return {status:'blocked',reason:'These ports don’t share workflow data.'};
 const prior=edges.filter(e=>!(e.from===replaced?.from&&e.to===replaced?.to)&&!(outputChat&&e.from===from));
 const resultGate=workflowResultRoute(edges,nodes).gates.includes(from);
 if(!usefulWire(output,input)&&!(resultGate&&results.includes(input.type)))
  return {status:'blocked',reason:input.type==='custom'?'This widget needs the source type in its Workflow JSON input.':'This widget cannot use that output. Connect a Scratchpad, AI Chat or Review Gate instead.'};
 if(input.type==='custom'&&prior.some(e=>e.to===to))
  return {status:'blocked',reason:'A mapped widget takes one input. Disconnect its existing input to connect another.'};

 if(prior.filter(e=>e.to===to).length>=8)return {status:'blocked',reason:'That input already has eight wires.'};
 if(prior.length>=40)return {status:'blocked',reason:'This board already has 40 workflow wires.'};
 const next=safeWorkflowEdges({workflowEdges:[...prior,{from,to}]},nodes);
 if(!next.some(e=>e.from===from&&e.to===to))return {status:'blocked',reason:'This would create a loop. Choose another input.'};
 const guardRoute=workflowResultRoute(next,nodes);
 if(guardRoute.gates.includes(from)&&!results.includes(input.type))
  return {status:'blocked',reason:'An output Review Gate needs a supported result widget, such as Scratchpad or Gmail.'};
 if(guardRoute.gates.includes(from)&&next.filter(e=>e.from===from).length>1)
  return {status:'blocked',reason:'An output Review Gate has one destination. Disconnect its other output first.'};
 const reason=outputChat?({
  reviewGate:'Pauses the generated result for review before it moves on.',gmail:'Fills a draft for review. Never sends.',tasksWork:'Drafts tasks you can approve.',tabsWork:'Proposes tab actions for review. Also wire Tab Workbench back to AI Chat.',
  note:'Displays written results and supported images without replacing your note.',workflowText:'Displays linked text and supported images separately from the excerpt.'
 }[input.type]):input.type==='reviewGate'?'Pauses the connected data for review.':input.type==='chat'?'Adds this source to AI Chat on Run.':isNoteTarget(input.type)?'Shows linked context without replacing your text.':input.type==='custom'?'Reads the configured JSON field and exposes only the mapped output.':'Delivers the reviewed result to this destination.';
 const replacing=outputChat&&edges.some(e=>e.from===from);
 return {status:'match',reason:reason+(replacing?' Replaces AI Chat’s current output wire.':''),edges:next};
}
export function workflowOutputHint(type){
 return ({
  chat:'AI result · text, image, or draft',image:'Image',clipInbox:'Selected text, links & images',weather:'Current weather data',
  youtube:'Loaded channel uploads',tabsWork:'Open tabs',tasksWork:'Planner tasks',note:'Note text and linked context',workflowText:'Text and source link',
  reviewGate:'Reviewed workflow data',custom:'Loaded data',clock:'Local time',xDesk:'Local post draft',calendar:'Calendar label, not private events',
  drive:'Drive label, not private files',gmail:'Gmail label, not email contents',facebook:'Facebook label, not private posts'
 })[type]||'Widget context';
}
export function workflowUpstream(edges,target,nodes=[]){
 const transforms=new Set(nodes.filter(n=>n.type==='custom'&&widgetWorkflow(n.workflow)?.input).map(n=>n.id));
 const got=new Set(),todo=[target];
 while(todo.length&&got.size<40){
  const to=todo.shift();
  if(to!==target&&transforms.has(to))continue;
  for(const e of edges)if(e.to===to&&e.from!==target&&e.from!=='ui-chat'&&!got.has(e.from)){got.add(e.from);todo.push(e.from)}
 }
 return [...got];
}
const starters=[
 ['Summarize a page','Summarize the pasted page in three bullets. List one thing worth following up.','answer'],
 ['Untangle my tabs','Cluster the tabs by project. For each cluster, suggest one next step. Do not close or rearrange tabs.','answer'],
 ['Plan the next 45 minutes','Using only the connected context, suggest three things I can actually finish in 45 minutes.','auto'],
 ['Draft a status email','Write a short status update from the connected planner and notes. Say what’s done, what’s next, and mention any clear blocker.','auto'],
 ['Plan around the weather','Use the connected weather and planner to suggest which tasks to do outside and what to bring. Flag any missing weather information.','answer'],
 ['Polish this graphic','Use the connected graphic as the reference. Preserve the layout and legible text. Improve contrast and spacing.','image']
];
const imageURL=({mime,data})=>'data:'+mime+';base64,'+data;
function InputBlocks({items}){
 return items.map(block=><div key={block.id} className="workflow-source"><strong>{block.title}</strong>{block.text&&<pre>{block.text}</pre>}{block.data&&<pre>{JSON.stringify(block.data,null,2)}</pre>}
  {!!block.links.length&&<ul>{block.links.map(link=><li key={link.ref??link.url}>{link.ref?link.ref+'. ':''}{link.title} <code>{link.url}</code></li>)}</ul>}
  {block.image&&<img src={imageURL(block.image)} alt={'Input: '+block.title}/>}</div>);
}
export function WorkflowPanel({boardId,nodes,edges,request,getInputs,layoutLocked,close,disconnect,addText,addReplay,saveWorkflow,applyTasks,addIdea,addImage,focusChat,focusNode,reportRun}){
 const [prompt,setPrompt]=useState(request?.prompt||''),[recipient,setRecipient]=useState('');
 const [recipe,setRecipe]=useState(['ideas','image','answer'].includes(request?.mode)?request.mode:'auto');
 const [reply,setReply]=useState(null),[preview,setPreview]=useState(null),[kept,setKept]=useState([]);
 const [message,say]=useState(''),[busy,setBusy]=useState(false),[withheld,setWithheld]=useState(new Set());
 const [,providerChanged]=useState(0);
 useEffect(()=>subscribeWorkflowProvider(()=>providerChanged(i=>i+1)),[]);
 const [phase,setPhase]=useState('Ready'),[review,setReview]=useState(null),[history,setHistory]=useState([]);
 const [runTarget,setRunTarget]=useState(null),[consoleOpen,setConsoleOpen]=useState(false),[logs,setLogs]=useState([]);
 const stageTarget=useRef(null);
 function step(label,target){
  stageTarget.current=target||null;setRunTarget(target||null);setPhase(label);
  setLogs(old=>[...old.slice(-29),{phase:label,node:target?names.get(target):null,time:Date.now()}]);
 }
 function noteError(error){
  const message=String(error?.message||'Workflow couldn’t continue.').slice(0,500);
  const target=error?.nodeId||stageTarget.current;
  setRunTarget(target||null);say(message);
  setLogs(old=>[...old.slice(-29),{phase:'Error',node:target?names.get(target):null,detail:message,time:Date.now()}]);
 }
 const sending=useRef(false),live=useRef(true),activeGraph=useRef(''),approval=useRef(null),discard=useRef(false),approveButton=useRef(null);
 useEffect(()=>{live.current=true;return()=>{live.current=false;approval.current?.(false);reportRun?.(null)}},[]);
 useEffect(()=>{reportRun?.({phase,gates:review?.ids||[],target:runTarget});if(review)approveButton.current?.focus({preventScroll:true})},[phase,review,runTarget]);
 function gateReview(payload){
  if(!payload.ids.length)return Promise.resolve(true);
  step(payload.side==='input'?'Review inputs':'Review result',payload.ids[0]);
  setReview(payload);
  return new Promise(resolve=>{approval.current=resolve});
 }
 function decide(allowed){
  const resolve=approval.current;approval.current=null;setReview(null);resolve?.(allowed);
 }
 function cancel(){
  discard.current=true;
  if(approval.current)decide(false);
  else if(sending.current){setPhase('Discarding');say('The request may already be at your provider. Its result won’t be applied.');}
 }

 const names=new Map(nodes.map(n=>[n.id,n.title]));
 const upstream=workflowUpstream(edges,'ui-chat',nodes).map(id=>nodes.find(n=>n.id===id)).filter(Boolean);
 const sourceNodes=upstream.filter(n=>n.type!=='reviewGate');
 const route=workflowResultRoute(edges,nodes),sink=route.outgoing;
 const outputNode=nodes.find(n=>n.id===route.target);
 const gmailSink=outputNode?.type==='gmail'?outputNode:null;
 const hasSink=outputNode?.type==='tasksWork';
 const tabSink=outputNode?.type==='tabsWork'?outputNode:null;
 const noteSink=['note','workflowText'].includes(outputNode?.type)?outputNode:null;
 const mode=recipe==='auto'?(gmailSink?'mail':hasSink?'tasks':tabSink?'tabActions':'answer'):recipe;
 const graph=JSON.stringify(edges);activeGraph.current=graph;
 const picked=sourceNodes.filter(n=>!withheld.has(n.id)),provider=workflowProvider(boardId);
 const imageMode=mode==='image';
 function toggle(id){setPreview(null);setWithheld(prev=>{const n=new Set(prev);n.has(id)?n.delete(id):n.add(id);return n})}
 async function execute(previewOnly=false){
  if(sending.current)return;
  if(!previewOnly&&!prompt.trim()){say('Type an instruction first.');return}
  const connection=workflowProvider(boardId);
  if(!previewOnly&&!connection){step('Stopped','ui-chat');noteError(Error('Connect a provider in AI Chat first, then click Run.'));return}
  if(!previewOnly&&imageMode&&!connection.images){step('Stopped','ui-chat');noteError(Error('Image generation and editing currently require a connected Gemini API key.'));return}
  if(!previewOnly&&route.error){step('Stopped',route.gates.at(-1)||'ui-chat');noteError(Error(route.error));return}
  if(!previewOnly&&route.gates.length&&!(mode==='mail'||mode==='tasks'||mode==='tabActions'||noteSink&&(mode==='answer'||imageMode))){
   step('Stopped',route.gates.at(-1));noteError(Error('The output gate needs a matching result. Switch to its text or draft mode, or connect a Scratchpad for images.'));return;
  }
  sending.current=true;discard.current=false;setBusy(true);say('');
  if(!previewOnly)step('Checking inputs',picked[0]?.id||'ui-chat');
  let finalPhase='Complete';
  const check=()=>{
   if(!live.current||discard.current)throw Error('Run discarded. No result was applied.');
   if(activeGraph.current!==graph)throw Error('The workflow wires changed. Run again with the updated graph.');
  };
  try{
   const envelope=!previewOnly&&mode==='mail'?prepareGmailRecipient(recipient,prompt.trim()):null;
   if(mode==='tabActions'&&!picked.some(n=>n.id===tabSink.id))throw Error('Connect Tab Workbench’s output back to AI Chat and check it as an input before running.');
   const captured=await collectWorkflowInputs(getInputs(picked.map(n=>n.id)),{tabActionTarget:mode==='tabActions'?tabSink.id:null});
   const tabSnapshot=captured.find(x=>x.id===tabSink?.id)?.tabSnapshot;
   if(mode==='tabActions'&&!tabSnapshot?.length&&!previewOnly)throw Error('No supported tabs found in this Chrome window.');
   check();
   if(previewOnly){setPreview(captured);return}
   setReply(null);setKept([]);setPreview(null);
   const selectedIds=new Set(picked.map(n=>n.id));
   const inputGates=upstream.filter(n=>n.type==='reviewGate'&&workflowUpstream(edges,n.id,nodes).some(id=>selectedIds.has(id))).map(n=>n.id);
   if(upstream.some(n=>route.gates.includes(n.id)))throw Error('Use separate Review Gate nodes before and after AI Chat.');
   const goal=envelope?.goal||prompt.trim();
   if(inputGates.length&&!await gateReview({side:'input',ids:inputGates,blocks:captured,goal,provider:connection.label,model:imageMode?'Gemini Image':connection.model})){
     finalPhase='Canceled';say('Canceled before sending anything to AI.');return;
   }
   check();step('Running AI','ui-chat');
   const release=async result=>{
    check();
    if(route.gates.length&&!await gateReview({side:'output',ids:route.gates,result,destination:outputNode?.title})){
      finalPhase='Discarded';say('Result discarded. Nothing reached '+(outputNode?.title||'the destination')+'.');return false;
    }
    check();if(outputNode)step('Delivering result',outputNode.id);return true;
   };
   if(imageMode){
    const result=await runWorkflowImage(boardId,connection.identity,{prompt:goal,blocks:captured,mixed:Boolean(noteSink)});
    const img=result.data?{mime:result.mime,data:result.data}:null,text=result.text||'';
    if(!await release({text,img}))return;
    if(noteSink)setLiveWorkflowData(boardId,'answer:'+noteSink.id,{...(text?{text}:{}),...(img?{image:img}:{})});
    setReply({mode,img,text});say(noteSink?'Result displayed in '+noteSink.title+'.':'Image ready. Your source images weren’t changed.');
   }else{
    const raw=await draftWorkflow(boardId,connection.identity,{mode,prompt:goal,blocks:captured});
    check();
    if(mode==='mail'){
     const draft=parseGmailDraft(raw),mail={...draft,to:envelope.to};
     if(!await release({mail}))return;
     stageGmailDraft(boardId,gmailSink.id,draft,envelope.to);
     setReply({mode,mail,gmailId:gmailSink.id});say('Gmail draft ready. Open the node to review it. Nothing was sent.');
    }else if(mode==='tabActions'){
     const actions=parseTabActions(raw,tabSnapshot);
     if(!await release({actions}))return;
     setReply({mode,actions,graph});setKept(actions.flatMap((row,i)=>row.action==='close'?[]:[i]));
     say(actions.length?'Review the tab actions. Nothing has changed yet.':'No tab changes proposed.');
    }else if(mode==='answer'){
     const text=raw.slice(0,16000);
     if(!await release({text}))return;
     if(noteSink)setLiveWorkflowData(boardId,'answer:'+noteSink.id,{text});
     setReply({mode,text});say(noteSink?'Answer displayed in linked results.':'Run complete.');
    }else{
     const drafts=parseWorkflowResult(raw,mode,captured.flatMap(b=>b.links||[]));
     if(!await release({drafts}))return;
     setReply({mode,drafts,graph});say('Drafts ready. Nothing was added automatically.');
    }
   }
  }catch(error){finalPhase=discard.current?'Discarded':'Stopped';if(live.current){if(discard.current)say('Run discarded. No result was applied.');else noteError(error)}}
  finally{
   sending.current=false;
   if(live.current){setBusy(false);if(!previewOnly){if(finalPhase==='Stopped')setPhase(finalPhase);else step(finalPhase,finalPhase==='Complete'?outputNode?.id:null);setHistory(old=>[{status:finalPhase,mode},...old].slice(0,5))}}
  }
 }
 useEffect(()=>{
  const key=e=>{
   if(e.defaultPrevented||e.repeat||e.key!=='Enter'||!(e.ctrlKey||e.metaKey)||document.querySelector('dialog[open]'))return;
   if(e.altKey){if(sending.current){e.preventDefault();cancel()}return}
   if(!e.target.closest?.('input,textarea,select,[contenteditable]')){e.preventDefault();void execute()}
  };
  window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
 });
 function saveLocal(action,confirmation){try{action();say(confirmation)}catch(error){say(error.message)}}
 const outputMode=reply?.mode,drafts=reply?.drafts||[],picture=reply?.img;
 return <section className="workflow-panel workflow-runner" role="region" aria-label="Workflow Mode" onKeyDown={e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();close()}}}>
  <header><div><small>GROOVY TAB</small><h2>Workflow Mode</h2></div><button type="button" className="groovy-popup-close" aria-label="Close Workflow Mode" onClick={close}>×</button></header>
  <p>Run the wired graph. Review Gates pause only the runs that pass through them.</p>
  <fieldset className="workflow-mode-switch" disabled={busy}><legend className="sr-only">What to make</legend>
   <button type="button" aria-pressed={!imageMode} onClick={()=>{setRecipe('auto');setPreview(null)}}>{mode==='ideas'?'Project cards':gmailSink?'Text → Gmail':hasSink?'Text → Planner':tabSink?'Text → Tab Workbench':noteSink?'Text → '+noteSink.title:'Text'}</button>
   <button type="button" aria-pressed={imageMode} onClick={()=>{setRecipe('image');setPreview(null)}}>{noteSink?'Text + image':'Image'}</button>
  </fieldset>
  <form onSubmit={e=>{e.preventDefault();void execute()}}>
   {mode==='mail'&&<><label>To<input type="email" maxLength={254} placeholder="name@example.com" value={recipient} disabled={busy} onChange={e=>setRecipient(e.target.value)}/></label><small>Enter the address here, or write “To: address” in the instruction. No address is guessed.</small></>}
   <label>Instruction<textarea value={prompt} placeholder={imageMode?'Describe an image, or tell Gemini how to edit a connected image…':'Summarize my scratchpad, outline my next video…'} maxLength={2000} onChange={e=>setPrompt(e.target.value)} disabled={busy} onKeyDown={e=>{if(e.key==='Enter'&&!e.altKey&&(e.ctrlKey||e.metaKey)){e.preventDefault();void execute()}}}/></label>
   <div className="workflow-actions workflow-run-row workflow-run-bar" role="group" aria-label="Canvas workflow run bar" data-run-phase={phase}>
    <button type="submit" className="primary" disabled={busy||!prompt.trim()} title="Run workflow (Ctrl or Command + Enter)">▶ Run</button>
    <output aria-label="Run status" aria-live="polite">{phase}</output>
    <small>{!provider?'Connect AI Chat to run':imageMode?(provider.images?'Gemini Image · billed API':'Image runs require Gemini'):provider.label+' · '+provider.model}</small>
    <button type="button" aria-pressed={consoleOpen} onClick={()=>setConsoleOpen(!consoleOpen)}>Console</button>
    {busy&&<button type="button" onClick={cancel} disabled={phase==='Discarding'}>{review?'Cancel run':phase==='Running AI'?'Discard result':'Cancel run'}</button>}</div>
  </form>
  {!!sourceNodes.length&&<ul className="workflow-wires-list workflow-run-sources" aria-label="Inputs sent on Run">{sourceNodes.map(node=><li key={node.id}><label><input type="checkbox" disabled={busy} checked={!withheld.has(node.id)} onChange={()=>toggle(node.id)}/> {node.title}</label>{edges.some(e=>e.from===node.id&&e.to==='ui-chat')?<button type="button" aria-label={'Disconnect '+node.title+' from AI Chat'} disabled={busy||layoutLocked} onClick={()=>{disconnect({from:node.id,to:'ui-chat'});setPreview(null)}}>×</button>:<small> via another node</small>}</li>)}</ul>}
  <small>Run sends {picked.length?picked.length+' checked input'+(picked.length===1?'':'s')+' and ':''}your instruction to {provider?.label||'the connected provider'}. Wires alone send nothing.</small>
  {gmailSink&&<div className="workflow-actions"><small>Output → Gmail draft · never sends</small><button type="button" aria-label="Disconnect AI Chat from Gmail" disabled={busy||layoutLocked} onClick={()=>disconnect(sink)}>×</button></div>}
  {tabSink&&<div className="workflow-actions"><small>Output → Tab Workbench · review before applying</small><button type="button" aria-label="Disconnect AI Chat from Tab Workbench" disabled={busy||layoutLocked} onClick={()=>disconnect(sink)}>×</button></div>}
  {hasSink&&<div className="workflow-actions"><small>Output → Paper Planner</small><button type="button" aria-label="Disconnect AI Chat from Tasks" disabled={busy||layoutLocked} onClick={()=>disconnect(sink)}>×</button></div>}
  <details className="workflow-extras"><summary>Try a workflow</summary><div className="workflow-actions">
   {starters.map(([label,goal,type])=><button type="button" key={label} disabled={busy} onClick={()=>{setPrompt(goal);setRecipe(type);setPreview(null);say('Starter instruction filled in. Connect the inputs you want and click Run.')}}>{label}</button>)}
  </div></details>
  <details className="workflow-extras"><summary>More options</summary><div className="workflow-actions">
   <button type="button" disabled={busy||!picked.length} onClick={()=>void execute(true)}>Inspect inputs</button>
   <button type="button" disabled={busy||layoutLocked} onClick={()=>saveLocal(addText,'Web excerpt added.')}>＋ Web excerpt</button>
   <button type="button" onClick={focusChat}>Go to AI Chat</button>
   <button type="button" disabled={busy} aria-pressed={recipe==='ideas'} onClick={()=>setRecipe(recipe==='ideas'?'auto':'ideas')}>Idea remix</button>
   <button type="button" disabled={busy||layoutLocked||!prompt.trim()} onClick={()=>saveLocal(
    ()=>{const settings={mode,prompt:prompt.trim()};if(saveWorkflow)saveWorkflow(settings);else addReplay(settings)},
    saveWorkflow?'Workflow instruction saved.':'Replay button saved. It will reopen with fresh inputs.'
   )}>{saveWorkflow?'Save workflow instruction':'Save replay button'}</button>
   {sourceNodes.some(n=>n.type==='tabsWork')&&<button type="button" disabled={busy} onClick={async()=>{try{say(await ensurePermission({permissions:['tabs']})?'Tab access enabled.':'Tab access was not granted.')}catch(e){say(e.message)}}}>Enable tab access</button>}
  </div></details>
  {route.gates.length>0&&<small>Result path: AI Chat → {route.gates.map(id=>names.get(id)||'Review Gate').join(' → ')}{outputNode?' → '+outputNode.title:''}</small>}
  {route.error&&<p className="workflow-route-error">{route.error}</p>}
  {review&&<section className="workflow-review gate-approval" aria-label={review.side==='input'?'Review inputs before sending':'Review output before release'}>
   <h3>{review.side==='input'?'Review before sending':'Review before release'}</h3>
   <small>{review.ids.map(id=>names.get(id)||'Review Gate').join(' · ')}</small>
   {review.side==='input'?<><p>Nothing has been sent. Approve these exact inputs to {review.provider} ({review.model}).</p>
    <div className="workflow-source"><strong>Instruction</strong><pre>{review.goal}</pre></div><InputBlocks items={review.blocks}/></>:<>
    <p>Let this result reach {review.destination}? This does not send mail, save tasks, or change Chrome tabs.</p>
    {review.result.mail&&<div className="workflow-source"><small>To: {review.result.mail.to||'No recipient specified'}</small><strong>{review.result.mail.subject}</strong><pre>{review.result.mail.body}</pre></div>}
    {review.result.text&&<pre>{review.result.text}</pre>}
    {review.result.img&&<div className="workflow-source"><img src={imageURL(review.result.img)} alt="Output waiting for approval"/></div>}
    {!!review.result.drafts?.length&&<ul>{review.result.drafts.map((d,i)=><li key={i}>{d.title}{d.links?.map(l=><small key={l.url}> · {l.url}</small>)}</li>)}</ul>}
    {!!review.result.actions?.length&&<ul>{review.result.actions.map(a=><li key={a.tab.ref}>{a.action}: {a.tab.title} · {a.tab.url}</li>)}</ul>}
   </>}
   <div className="workflow-actions"><button ref={approveButton} type="button" className="primary" onClick={()=>decide(true)}>{review.side==='input'?'Approve and send to AI':'Release result'}</button><button type="button" onClick={()=>decide(false)}>Reject</button></div>
  </section>}
  {preview&&<section className="workflow-review" aria-label="Data ready to send"><h3>Inputs right now</h3><InputBlocks items={preview}/></section>}
  {consoleOpen&&<section className="workflow-review run-console" aria-label="Workflow console"><header><h3>Console</h3><button type="button" aria-label="Close console" onClick={()=>setConsoleOpen(false)}>×</button></header>
   {logs.length?<ol>{logs.map((line,i)=><li key={i} data-error={line.phase==='Error'||undefined}><time>{new Date(line.time).toLocaleTimeString()}</time> <b>{line.phase}</b>{line.node?' · '+line.node:''}{line.detail&&<p>{line.detail}</p>}</li>)}</ol>:<p>No workflow events yet.</p>}
   <small>Run events only. No prompts, clips, or keys are recorded.</small>
  </section>}
  {history.length>0&&<details className="workflow-extras"><summary>Run history ({history.length})</summary><ol>{history.map((run,i)=><li key={i}>{run.status} · {run.mode}</li>)}</ol></details>}
  {reply?.actions?.length>0&&<section className="workflow-review" aria-label="Review tab actions"><h3>Review tab actions</h3>
   {reply.actions.map(({action,tab},i)=><label className="workflow-draft" key={tab.ref}><input type="checkbox" checked={kept.includes(i)} disabled={busy||reply.graph!==graph} onChange={e=>setKept(e.target.checked?[...kept,i]:kept.filter(n=>n!==i))}/> {action[0].toUpperCase()+action.slice(1)}: {tab.title} <small>{tab.url}</small></label>)}
   <p>Closing a tab may lose unsaved work. Changed, active, pinned, playing, or grouped tabs are protected from closure.</p>
   <button type="button" className="primary" disabled={busy||!kept.length||reply.graph!==graph} onClick={async()=>{if(sending.current||activeGraph.current!==reply.graph)return;sending.current=true;setBusy(true);try{const r=await applyTabActions(reply.actions.filter((_,i)=>kept.includes(i)),()=>live.current&&activeGraph.current===reply.graph);setReply(null);setKept([]);say(r.applied+' applied, '+r.skipped+' skipped.')}catch(e){say(e.message)}finally{sending.current=false;setBusy(false)}}}>Apply selected tab actions</button>
  </section>}
  {reply?.mail&&<section className="workflow-review" aria-label="Gmail draft"><h3>{reply.mail.subject}</h3>{reply.mail.to&&<small>To: {reply.mail.to}</small>}<pre>{reply.mail.body}</pre><button type="button" onClick={()=>focusNode(reply.gmailId)}>Show Gmail node</button></section>}
  {outputMode==='answer'&&<section className="workflow-review" aria-label="Workflow answer"><h3>Answer</h3><pre>{reply.text}</pre><button type="button" disabled={layoutLocked} onClick={()=>saveLocal(()=>addIdea({title:'Workflow answer',body:reply.text.slice(0,6000),links:[]}),'Answer added to the board.')}>Add to board</button></section>}
  {outputMode==='image'&&reply.text&&<section className="workflow-review" aria-label="Written image result"><h3>Written result</h3><pre>{reply.text}</pre></section>}
  {picture&&<section className="workflow-review workflow-image-result" aria-label="Workflow image"><h3>Image result</h3><img src={imageURL(picture)} alt="Generated workflow image"/><div className="workflow-actions">
   <a href={imageURL(picture)} download={'groovy-image.'+({ 'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[picture.mime])}>Download image</a>
   <button type="button" disabled={layoutLocked} onClick={async()=>{try{await addImage(picture);say('Image added to the board. Connect it again for another edit.')}catch(e){say(e.message)}}}>Add image to board</button>
  </div></section>}
  {!!drafts.length&&<section className="workflow-review" aria-label="Review draft output"><h3>{outputMode==='tasks'?'Draft tasks for today':'Draft project cards'}</h3>
   {drafts.map((d,i)=><div key={i} className="workflow-draft">
    {outputMode==='tasks'?<label><input type="checkbox" checked={kept.includes(i)} onChange={e=>setKept(e.target.checked?[...kept,i]:kept.filter(n=>n!==i))}/> {d.title}</label>:<><strong>{d.title}</strong><p>{d.body}</p></>}
    {d.links?.length>0&&<ul>{d.links.map(l=><li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer">{l.title||l.url}</a></li>)}</ul>}
    {outputMode==='ideas'&&<button type="button" disabled={layoutLocked||kept.includes(i)} onClick={()=>saveLocal(()=>{addIdea(d);setKept(old=>[...old,i])},'Project card added.')}>{kept.includes(i)?'Added':'Add project card'}</button>}
   </div>)}
   {outputMode==='tasks'&&<button type="button" className="primary" disabled={!kept.length||!hasSink||reply.graph!==graph} onClick={()=>saveLocal(()=>{applyTasks(kept.map(i=>drafts[i]));setReply(null);setKept([])},'Selected tasks added to today.')}>Add selected tasks to today</button>}
  </section>}
  <output aria-live="polite">{busy?'Working…':message}</output>
 </section>;
}
