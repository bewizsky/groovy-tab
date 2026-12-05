// In-memory only; linked widget data never goes into board exports.
const snapshots=new Map();
const key=(board,id)=>JSON.stringify([board,id]);
export function getLiveWorkflowData(board,id){return snapshots.get(key(board,id))}
export function setLiveWorkflowData(board,id,value){
 const k=key(board,id), prev=snapshots.get(k);
 if(value===undefined){if(!snapshots.delete(k))return}
 else {if(JSON.stringify(prev)===JSON.stringify(value))return; snapshots.set(k,value)}
 window.dispatchEvent(new Event('groovy:workflow-refresh'));
}
