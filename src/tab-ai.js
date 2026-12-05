let active=null, serial=0;
export function registerTabAI(handler){
 const binding={...handler,id:++serial};active=binding;
 return ()=>{if(active===binding)active=null};
}
export const tabAIProvider=()=>active?{label:active.label,id:active.id}:null;
export function tabAISuggestions(rows,expectedId){
 if(active&&active.id!==expectedId)throw Error('The AI connection changed. Reopen the preview before sharing tab data.');
 if(!active)throw Error('Connect a model in the AI Chat widget first.');
 return active.send(rows);
}
export function checkedTabGroups(raw,tabs){
 let body=typeof raw==='string'?raw.trim():'';
 body=body.replace(/^```(?:json)?\s*|\s*```$/gi,'');
 let data;try{data=JSON.parse(body)}catch{throw Error('The model did not return usable groups. Try local suggestions.')}
 if(!Array.isArray(data?.groups)||data.groups.length>16)throw Error('The model did not return usable groups. Try local suggestions.');
 const used=new Set(),rows=[];
 for(const g of data.groups){
  if(typeof g?.label!=='string'||!g.label.trim()||!Array.isArray(g.ids))continue;
  const items=[];
  for(const n of g.ids){if(Number.isInteger(n)&&tabs[n]&&!used.has(n)){used.add(n);items.push(tabs[n])}}
  if(items.length)rows.push({key:'ai:'+rows.length,label:g.label.trim().slice(0,64),tabs:items});
 }
 if(!rows.length)throw Error('The model didn’t group any tabs. Try local suggestions.');
 const left=tabs.filter((_,i)=>!used.has(i));if(left.length)rows.push({key:'ai:rest',label:'Other tabs',tabs:left});
 return rows;
}
