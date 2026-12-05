import {safeClips} from './clip-data.js';
export const workflowSourceTypes=new Set('tabsWork note image workflowText workflowProject favorite shortcut webpage custom display weather dailyFocus calendar tasksWork gmail drive youtube facebook social market links shopping amazon websearch search clock breathing stopwatch dice tarot tabRecycle api resumeWork gameMemory gameMerge gameTic gameEcho xDesk xkcd workflowReplay clipInbox reviewGate'.split(' '));
const maxNodes=8,maxImages=3,maxTabs=12,maxImageData=1024*1024;
const clean=(value,limit)=>typeof value==='string'?value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,limit):'';

// Workflow links never carry browser credentials, query strings, or fragments.
function workflowURL(raw,httpsOnly=true){
 if(typeof raw!=='string'||raw.length>4096)return '';
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'&&(httpsOnly||u.protocol!=='http:'))return '';
  const h=u.hostname.toLowerCase().replace(/\.$/,'');
  if(u.username||u.password||u.port||!h.includes('.')||h.includes(':')||/^\d[.\d]*$/.test(h)||
    /(?:^|\.)(?:localhost|local|lan|internal|home|onion|test|invalid|example)$/.test(h))return '';
  const path=decodeURIComponent(u.pathname);
  if(/(?:^|\/)(?:oauth2?|login|log-in|signin|sign-in|logout|reset-password|account-recovery|checkpoint|access[_-]?token|api[_-]?key)(?:\/|$)/i.test(path))return '';
  u.search='';u.hash='';
  return u.href.length<=1024?u.href:'';
 }catch{return ''}
}
function imageFromData(raw){
 if(typeof raw!=='string'||raw.length>maxImageData||raw.length<32)return null;
 const match=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(raw);
 if(!match||match[2].length%4!==0)return null;
 const [,,data]=match,mime=match[1];
 try{
  const b=atob(data.slice(0,24)), bytes=[...b].map(ch=>ch.charCodeAt(0));
  if(mime==='image/png'&&![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return null;
  if(mime==='image/jpeg'&&![255,216,255].every((v,i)=>bytes[i]===v))return null;
  if(mime==='image/webp'&&!(b.slice(0,4)==='RIFF'&&b.slice(8,12)==='WEBP'))return null;
  return {mime,data};
 }catch{return null}
}
export async function listOpenTabs(includeRefs=false){
 const api=globalThis.chrome;
 if(api?.extension?.inIncognitoContext)throw Error('Tab input is unavailable in incognito.');
 if(!api?.permissions?.contains||!api?.tabs?.query||!await api.permissions.contains({permissions:['tabs']}))throw Error('Enable tabs access in Tab Workbench before previewing this workflow.');
 const rows=await api.tabs.query({currentWindow:true});
 const seen=new Set(), result=[];
 for(const tab of Array.isArray(rows)?rows:[]){
  if(tab?.incognito)continue;
  const url=workflowURL(tab?.url,false);
  if(!url||(!includeRefs&&seen.has(url))||(includeRefs&&!Number.isInteger(tab.id)))continue;
  seen.add(url);
  result.push({title:clean(tab.title,160)||new URL(url).hostname,url,...(includeRefs?{ref:result.length+1,tabId:tab.id,exactUrl:tab.url,windowId:tab.windowId}: {})});
  if(result.length>=maxTabs)break;
 }
 return result;
}
export async function collectWorkflowInputs(nodes,{tabActionTarget=null}={}){
 if(!Array.isArray(nodes))throw Error('Choose which nodes to connect before previewing.');
 const selected=[...new Map(nodes.filter(n=>n&&typeof n.id==='string'&&workflowSourceTypes.has(n.type)&&n.type!=='reviewGate').map(n=>[n.id,n])).values()];
 if(selected.length>maxNodes)throw Error('Use up to eight input nodes in one workflow.');
 if(selected.filter(n=>n.type==='image').length>maxImages)throw Error('Use up to three images in one workflow.');
 const blocks=[];let tabs,actionTabs,extraClips=0;
 for(const node of selected){
  try{
  if(node.workflowMappingError)throw Error(node.workflowMappingError);
  const block={id:node.id,title:clean(node.title,80)||({tabsWork:'Tab Workbench',note:'Note',image:'Image',workflowText:'Selected webpage text'}[node.type]),text:'',links:[]};
  if(node.type==='clipInbox'){
   const clips=safeClips(node.clips).filter(c=>c.selected);
   if(!clips.length)throw Error('Select clips in Clip Inbox before running, or uncheck the Inbox input.');
   extraClips+=clips.length;
   if(extraClips>8)throw Error('Select up to eight clips for one workflow run.');
   for(const clip of clips){
    const picked={...block,id:JSON.stringify([node.id,clip.id]),title:clean('Clip · '+clip.title,80)};
    if(clip.kind==='image'){
     picked.image=imageFromData(clip.value);
     if(!picked.image)throw Error('A selected screenshot is unreadable. Remove it and add it again.');
    }else if(clip.kind==='link'){
     const url=workflowURL(clip.value);
     if(!url)throw Error('A selected link is not a public HTTPS address. Uncheck it before running.');
     picked.links=[{title:picked.title,url}];
    }else picked.text=clean(clip.value,4000);
    blocks.push(picked);
   }
   continue;
  }
  if(node.type==='tabsWork'){const actionSource=tabActionTarget===node.id,items=actionSource?(actionTabs??=await listOpenTabs(true)):(tabs??=await listOpenTabs());block.links=items.map(({title,url,ref})=>({title,url,...(ref?{ref}:{})}));if(actionSource)Object.defineProperty(block,'tabSnapshot',{value:items});}
  else if(node.type==='image'){
   block.image=imageFromData(node.imageData);
   if(!block.image)throw Error('Use a local JPEG, PNG, or WebP under 1 MB for “'+block.title+'”.');
  }else{
   block.text=clean(node.body,4000);
   if(!['note','workflowText','workflowProject','xDesk'].includes(node.type)){
     block.text=clean(node.workflowSnapshot,node.type==='tasksWork'?10000:4000);
     if(node.workflowData){block.data=node.workflowData;}
     if(!block.text&&node.type==='custom'&&typeof node.value==='string')block.text=clean(node.value,4000);
     if(!block.text&&node.type==='weather'&&node.city)block.text='Configured city: '+clean(typeof node.city==='string'?node.city:node.city.name,160);
     if(!block.text&&!block.data)block.text='Widget: '+block.title+' (no page, account, or live data included)';
    }
    if(['workflowText','favorite','shortcut','webpage'].includes(node.type)){
    const url=workflowURL(node.sourceUrl||node.webpageUrl||node.url);
    if(url)block.links=[{title:block.title,url}];
   }
  }
  blocks.push(block);
  }catch(error){error.nodeId=node.id;throw error}
 }
 if(blocks.filter(b=>b.image).length>maxImages)throw Error('Use up to three screenshots or images per run, including those in Clip Inbox.');
 return blocks;
}

const plain=(value,max)=>{
 if(typeof value!=='string'||/[<>]/.test(value)) throw Error('The model returned a draft that is not plain text.');
 return clean(value,max);
};
export function parseWorkflowResult(raw,mode,approvedLinks=[]){
 if(!['tasks','ideas'].includes(mode))throw Error('Choose a workflow output type.');
 if(typeof raw!=='string'||raw.length>16000)throw Error('The model returned an unreadable workflow draft.');
 let draft;
 // A single JSON fence is accepted; prose around the result is not.
 const text=raw.trim();const fenced=/^```(?:json)?\s*([\s\S]+?)\s*```$/i.exec(text);
 try{draft=JSON.parse(fenced?.[1]||text)}catch{throw Error('The model did not return valid JSON. Try the workflow again.')}
 if(!draft||typeof draft!=='object'||Array.isArray(draft)||Object.keys(draft).length!==1||
   !Array.isArray(draft[mode])||draft[mode].length>8)throw Error('The model returned a draft in the wrong format.');
 const allowed=new Map();
 for(const item of Array.isArray(approvedLinks)?approvedLinks:[]){
  const url=typeof item==='string'?item:item?.url;
  if(!url||workflowURL(url)!==url)continue;
  allowed.set(url,clean(item?.title,160)||new URL(url).hostname);
 }
 const out=[],seen=new Set(),keys=mode==='tasks'?['title','links']:['title','body','links'];
 for(const item of draft[mode]){
  if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).some(k=>!keys.includes(k))||
    (item.links!==undefined&&(!Array.isArray(item.links)||item.links.length>12||item.links.some(l=>typeof l!=='string'))))throw Error('The model returned a draft in the wrong format.');
  const title=plain(item.title,160);
  if(!title||seen.has(title.toLowerCase()))continue;
  seen.add(title.toLowerCase());
  const links=[...new Set(item.links||[])].filter(url=>allowed.has(url)).slice(0,4).map(url=>({title:allowed.get(url),url}));
  if(mode==='ideas'){const body=plain(item.body,1600);if(body)out.push({title,body,links});}
  else out.push({title,links});
 }
 if(!out.length)throw Error('The model returned no usable drafts.');
 return out;
}
