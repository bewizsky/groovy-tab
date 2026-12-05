export const KEEP_HOME='https://keep.google.com/';
export function keepNoteLink(raw){
 const text=typeof raw==='string'?raw.trim():'';
 if(!text||text.length>500)return '';
 let u;try{u=new URL(text)}catch{return ''}
 if(u.origin!=='https://keep.google.com'||u.username||u.password||!/^\/(?:u\/\d{1,3}\/?|)?$/.test(u.pathname)||!/^#NOTE\/[a-zA-Z0-9_-]{6,220}$/.test(u.hash))return '';
 return u.origin+u.pathname+u.hash;
}
