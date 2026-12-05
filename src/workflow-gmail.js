const staged=new Map(), listeners=new Map();
const destination=(boardId,nodeId)=>{
 if(typeof boardId!=='string'||!boardId||typeof nodeId!=='string'||!nodeId)throw Error('Choose a Gmail node on this board.');
 return JSON.stringify([boardId,nodeId]);
};
function validate(draft){
 if(!draft||Array.isArray(draft)||typeof draft!=='object'||Object.keys(draft).length!==2||
   !Object.hasOwn(draft,'subject')||!Object.hasOwn(draft,'body')||
   typeof draft.subject!=='string'||typeof draft.body!=='string') throw Error('The model must return a subject and message, without recipients.');
 const subject=draft.subject.trim(),body=draft.body.replace(/\r\n?/g,'\n').trim();
 if(!subject||!body||subject.length>150||body.length>900||
   /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(subject)||
   /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(body))
  throw Error('The Gmail draft must be plain text: up to 150 characters for the subject and 900 for the message.');
 return Object.freeze({subject,body});
}
export function parseGmailDraft(raw){
 if(typeof raw!=='string'||raw.length>6000)throw Error('Expected a short Gmail draft in JSON.');
 const text=raw.trim(), fence=/^```(?:json)?\s*([\s\S]+?)\s*```$/i.exec(text);
 let draft;try{draft=JSON.parse(fence?.[1]??text)}catch{throw Error('The model did not return a readable Gmail draft.')}
 return validate(draft);
}
const mailPattern=/[A-Z0-9.!#$%&'*+\/=?^_{}|~-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)+/gi;
export function gmailRecipient(raw){
 const address=typeof raw==='string'?raw.trim():'';
 if(!address)return '';
 const [local,domain]=address.split('@');
 if(address.length>254||!domain||local.length>64||local.startsWith('.')||local.endsWith('.')||local.includes('..')||
    !/^[A-Z0-9.!#$%&'*+\/=?^_{}|~-]+@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?$/i.test(address))
    throw Error('Enter one complete email address in To.');
 return address;
}
export function prepareGmailRecipient(field,goal){
 const typed=gmailRecipient(field);
 if(typed)return {to:typed,goal};
 // Only act on an explicit recipient in the user's instruction, never the model or source nodes.
 const explicit=/(?:^|[\r\n])\s*(?:to\s*:|(?:please\s+)?(?:(?:draft|write|send|compose)\b[^.\r\n]{0,65}?\bto\b|email\b))\s*([^\r\n]+)/i.exec(goal);
 if(!explicit)return {to:'',goal};
 const listed=[...explicit[1].matchAll(mailPattern)].map(match=>match[0]);
 if(listed.length>1)throw Error('More than one address was found. Enter the recipient explicitly in To.');
 if(!listed.length)return {to:'',goal};
 const address=listed[0];
 const prefix=explicit[1].slice(0,explicit[1].indexOf(address));
 if(prefix.trim()&&(!prefix.trimEnd().endsWith('<')||prefix.length>65||/[,:;!?()]/.test(prefix)))return {to:'',goal};
 return {to:gmailRecipient(address),goal:goal.replaceAll(address,'[specified recipient]')};
}
export function stageGmailDraft(boardId,nodeId,draft,recipient=''){
 const id=destination(boardId,nodeId),to=gmailRecipient(recipient),text=validate(draft);
 const item=to?Object.freeze({...text,to}):text;
 const receive=listeners.get(id);
 if(receive){receive(item);return}
 staged.delete(id);staged.set(id,item);
 if(staged.size>24)staged.delete(staged.keys().next().value);
}
export function listenGmailDraft(boardId,nodeId,receive){
 if(!boardId||!nodeId)return ()=>{};
 const id=destination(boardId,nodeId);
 listeners.set(id,receive);
 if(staged.has(id)){const item=staged.get(id);staged.delete(id);receive(item)}
 return ()=>{if(listeners.get(id)===receive)listeners.delete(id)};
}
