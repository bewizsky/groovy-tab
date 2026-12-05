const bindings=new Map();
const listeners=new Set();
const changed=()=>listeners.forEach(fn=>fn());
export function subscribeWorkflowProvider(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
export function registerWorkflowProvider(boardId,{label,model,destination,send,sendImage}){
 const binding={identity:Symbol('workflow provider'),label,model,destination,send,sendImage};
 bindings.set(boardId,binding); changed();
 return ()=>{if(bindings.get(boardId)===binding){bindings.delete(boardId);changed()}};
}
export function workflowProvider(boardId){
 const item=bindings.get(boardId);
 if(!item)return null;
 const {identity,label,model,destination}=item;return {identity,label,model,destination,images:typeof item.sendImage==='function'};
}
export async function draftWorkflow(boardId,identity,payload){
 const item=bindings.get(boardId);
 if(!item||item.identity!==identity)throw Error('Your AI connection changed. Run again with the new connection.');
 return item.send(payload);
}

export async function runWorkflowImage(boardId,identity,payload){
 const item=bindings.get(boardId);
 if(!item||item.identity!==identity)throw Error('Your AI connection changed. Check it before running again.');
 if(!item.sendImage)throw Error('Connect Gemini to generate or edit images here.');
 return item.sendImage(payload);
}
