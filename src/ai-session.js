import {claudeURL} from './claude-provider.js';
export const aiPresets={
 Gemini:{url:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',model:'gemini-3.1-flash-lite',keys:'https://aistudio.google.com/app/apikey',pricing:'https://ai.google.dev/gemini-api/docs/pricing'},
 Groq:{url:'https://api.groq.com/openai/v1/chat/completions',model:'openai/gpt-oss-20b',keys:'https://console.groq.com/keys',pricing:'https://groq.com/pricing/'},
 Grok:{url:'https://api.x.ai/v1/chat/completions',model:'grok-4.7',keys:'https://console.x.ai/',pricing:'https://x.ai/api'},
 Claude:{url:claudeURL,model:'claude-haiku-4-5',keys:'https://platform.claude.com/settings/keys',pricing:'https://platform.claude.com/docs/en/about-claude/pricing'},
 OpenAI:{url:'https://api.openai.com/v1/chat/completions',model:'gpt-5-mini',keys:'https://platform.openai.com/api-keys',pricing:'https://openai.com/api/pricing/'}
};
export const aiGuideKey='groovy.ai-guide.v1';
// A saved key is separate from boards, exports, URL parameters, and sync storage.
const key='groovy.private-ai-connection.v1',listeners=new Set();
let connection=null,revision=0,loaded,watching=false,op=Promise.resolve();
const store=()=>!globalThis.chrome?.extension?.inIncognitoContext&&globalThis.chrome?.storage?.local;
export const canRememberAI=()=>Boolean(store()?.set&&store()?.get&&store()?.remove);
const profiles=new Map(),savedProfiles=new Map();
export const hasAIProfile=name=>profiles.has(name);
const emit=()=>{for(const listen of listeners)listen(connection)};
function validate(input){
 if(!input||!Object.hasOwn(aiPresets,input.provider))throw Error('Choose an available AI provider.');
 const token=typeof input.token==='string'?input.token.trim():'',model=(input.provider==='Gemini'?aiPresets.Gemini.model:String(input.model||aiPresets[input.provider].model||'')).trim();
 if(!token||token.length>2048||/\s/.test(token))throw Error('Enter your provider API key without spaces.');
 if(!model||model.length>160||/[\s<>]/.test(model))throw Error('Enter the model ID from your provider.');
 if(input.provider!=='Gemini'&&!input.billing)throw Error('Confirm the provider may bill for API usage.');
 return {provider:input.provider,model,token,billing:input.billing===true,remember:input.remember===true};
}
function see(){try{localStorage.setItem(aiGuideKey,'seen')}catch{}}
function receive(next){
 if(next&&connection&&['provider','token','model','billing','remember'].every(k=>next[k]===connection[k]))return;
 if(!next&&!connection)return;
 connection=next;see();emit();
}
function readSaved(value){
 savedProfiles.clear();
 for(const [name,profile] of Object.entries(value?.profiles||{})){
  try{const valid=validate({...profile,provider:name,remember:true});savedProfiles.set(name,valid)}catch{}
 }
 let active=null;
 try{if(value?.provider)active=validate({...value,remember:true})}catch{}
 if(active)savedProfiles.set(active.provider,active);
 for(const [name,profile] of profiles)if(profile.remember)profiles.delete(name);
 for(const [name,profile] of savedProfiles)if(!profiles.has(name))profiles.set(name,profile);
 return active;
}
async function saveProfiles(active){
 if(!canRememberAI())return;
 const storage=await trusted();
 if(savedProfiles.size)await storage.set({[key]:{...(active?.remember?active:{}),profiles:Object.fromEntries(savedProfiles)}});
 else await storage.remove(key);
}
function watch(){
 if(watching||!canRememberAI())return;
 watching=true;
 globalThis.chrome.storage.onChanged?.addListener((changes,area)=>{
  if(area!=='local'||!Object.hasOwn(changes,key))return;
  ++revision;
  const active=readSaved(changes[key].newValue);
  if(connection&&!connection.remember)return;
  receive(active);
 });
}
async function trusted(){
 const storage=store();if(!canRememberAI())throw Error('This browser can’t remember the key here. Uncheck Remember key to use this tab only.');
 await storage.setAccessLevel?.({accessLevel:'TRUSTED_CONTEXTS'});
 return storage;
}
export function currentOnboardingAI(){return connection}
export function clearOnboardingAI(){++revision;connection=null}
export function subscribeOnboardingAI(listener){listeners.add(listener);return()=>listeners.delete(listener)}
export function restoreOnboardingAI(){
 if(loaded)return loaded;
 if(!canRememberAI())return Promise.resolve(connection);
 const stamp=revision;watch();
 loaded=(async()=>{try{
  const data=await (await trusted()).get(key),v=data[key];
  if(stamp===revision&&!connection&&v)receive(readSaved(v));
 }catch{}return connection})();
 return loaded;
}
export function finishOnboardingAI(input){
 if(input===null){see();emit();return Promise.resolve(connection)}
 const next=validate(input);
 const run=async()=>{
  ++revision;watch();
  if(next.remember&&!canRememberAI())throw Error("This browser cannot remember the key.");
  const old=new Map(savedProfiles);
  if(next.remember)savedProfiles.set(next.provider,next);else savedProfiles.delete(next.provider);
  try{await saveProfiles(next)}catch(e){savedProfiles.clear();for(const [n,v] of old)savedProfiles.set(n,v);throw e}
  profiles.set(next.provider,next);
  see();receive(next);return connection;
 };
 const tx=op.then(run);op=tx.catch(()=>{});return tx;
}
export function switchAIProfile(name){
 const value=profiles.get(name);
 return value?finishOnboardingAI(value):Promise.resolve(null);
}
export function forgetOnboardingAI(provider){
 const run=async()=>{
  ++revision;
  const name=provider||connection?.provider;
  if(name){profiles.delete(name);savedProfiles.delete(name);await saveProfiles(null)}
  see();receive(null);
 };
 const tx=op.then(run);op=tx.catch(()=>{});return tx;
}
