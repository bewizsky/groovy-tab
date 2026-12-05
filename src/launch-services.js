import {openOrFocus} from './open-or-focus.js';
const historyKey='groovy.opens.v1';
const engineKey='groovy.engine.v1';
const historyOpt='groovy.browser-recent.v1';
export const engines={
 'Browser default':null,Google:['https://www.google.com/search','q'],Bing:['https://www.bing.com/search','q'],
 DuckDuckGo:['https://duckduckgo.com/','q'],Brave:['https://search.brave.com/search','q'],Ecosia:['https://www.ecosia.org/search','q']
};
export function getEngine(){const s=localStorage.getItem(engineKey);return Object.hasOwn(engines,s)?s:'Google'}
export function saveEngine(type){if(Object.hasOwn(engines,type))localStorage.setItem(engineKey,type)}
export async function openSearch(text,engine=getEngine()){
 const terms=text.trim();if(!terms)return;
 if(engine==='Browser default'&&globalThis.chrome?.search?.query){await chrome.search.query({text:terms,disposition:'NEW_TAB'});return}
 // Development preview lacks Chrome's search API.
 const [base,param]=engines[engine]||engines.Google;
 const url=new URL(base);url.searchParams.set(param,terms);await openOrFocus(url.href);
}
function normalize(raw){
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.hostname==='localhost')return null;
 return {url:u.origin+u.pathname,host:u.hostname};
 }catch{return null}
}
function safeRows(input){
 const seen=new Set();
 return input.map(x=>{const clean=normalize(x?.url);return clean&&{...clean,title:(typeof x.title==='string'?x.title:clean.host).slice(0,120)||clean.host}})
 .filter(x=>{if(!x||seen.has(x.url))return false;seen.add(x.url);return true}).slice(0,8);
}
export function recentLaunches(){try{return safeRows(JSON.parse(localStorage.getItem(historyKey)||'[]'))}catch{return []}}
export function rememberLaunch(url,title){localStorage.setItem(historyKey,JSON.stringify(safeRows([{url,title},...recentLaunches()])))}
export function clearRecentLaunches(){localStorage.removeItem(historyKey)}
export function browserRecentsEnabled(){return localStorage.getItem(historyOpt)==='yes'}
export function setBrowserRecents(enabled){if(enabled)localStorage.setItem(historyOpt,'yes');else localStorage.removeItem(historyOpt)}
export async function loadBrowserRecents({onClick=false}={}){
 if(!globalThis.chrome?.history?.search||!chrome.permissions)throw Error('Browser recents are unavailable in this preview.');
 const capability={permissions:['history']};
 const allowed=onClick?await chrome.permissions.request(capability):await chrome.permissions.contains(capability);
 if(!allowed)throw Error('Browser recents permission is off. Groovy Tab launches are still shown.');
 const records=await chrome.history.search({text:'',startTime:Date.now()-7*86400000,maxResults:35});
 // Browser history exists only in component memory, not extension storage.
 return safeRows(records);
}
