const ops=new Set(['focus','pin','unpin','close']);
export function parseTabActions(raw,snapshot){
 if(typeof raw!=='string'||raw.length>12000)throw Error('No usable tab action plan returned.');
 const t=raw.trim(), fenced=/^```(?:json)?\s*([\s\S]+?)\s*```$/i.exec(t);
 let data;try{data=JSON.parse(fenced?.[1]||t)}catch{throw Error('The AI did not return a valid tab action plan.')}
 if(!data||Object.keys(data).length!==1||!Array.isArray(data.actions)||data.actions.length>12)throw Error('The AI returned an invalid tab action plan.');
 const byRef=new Map(snapshot.map(row=>[row.ref,row])),used=new Set();
 const result=data.actions.map(item=>{
   if(!item||Object.keys(item).length!==2||!ops.has(item.action)||!byRef.has(item.ref)||used.has(item.ref))throw Error('The AI named an unsupported action or an unknown or repeated tab. No changes were made.');
   used.add(item.ref);
   return {action:item.action,tab:byRef.get(item.ref)};
 });
 if(result.filter(row=>row.action==='focus').length>1)throw Error('A plan can focus only one tab.');
 return result;
}
export async function applyTabActions(rows,stillApproved=()=>true){
 const api=globalThis.chrome;
 if(api?.extension?.inIncognitoContext||!await api?.permissions?.contains?.({permissions:['tabs']}))throw Error('Tab access is unavailable. Nothing changed.');
 let applied=0,skipped=0;
 for(const {action,tab} of rows){
  try{
   if(!ops.has(action))throw Error('Unsupported action');
   const current=(await api.tabs.query({currentWindow:true})).find(t=>t.id===tab.tabId);
   if(!stillApproved()||!current||current.incognito||current.windowId!==tab.windowId||current.url!==tab.exactUrl||current.pendingUrl&&current.pendingUrl!==tab.exactUrl)throw Error('Tab changed');
   if(action==='close'){
    if(current.active||current.pinned||current.audible||current.groupId>=0)throw Error('Protected tab');
    await api.tabs.remove(tab.tabId);
   }else{
    await api.tabs.update(tab.tabId,action==='focus'?{active:true}:{pinned:action==='pin'});
   }
   applied++;
  }catch{skipped++}
 }
 window.dispatchEvent(new Event('groovy:tab-workflow-applied'));
 return {applied,skipped};
}
