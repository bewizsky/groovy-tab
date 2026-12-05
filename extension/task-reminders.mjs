const prefix='groovy.reminder:';
const permission={permissions:['notifications']};
const validId=s=>typeof s==='string'&&/^[a-z0-9_-]{1,80}$/i.test(s);
function validKey(s){return typeof s==='string'&&s.startsWith(prefix)&&s.slice(prefix.length).split(':').length===2&&s.slice(prefix.length).split(':').every(validId)}
export function installReminders(api,now=Date.now){
 let pending=Promise.resolve();
 const enqueue=fn=>{const next=pending.then(fn);pending=next.catch(()=>{});return next};
 const done=()=>({ok:true});
 async function clear(key){
  // Delete first: if Chrome delivers an already queued alarm it finds nothing.
  await api.storage.local.remove(key);await api.alarms.clear(key);
  if(await api.permissions.contains(permission))await api.notifications?.clear(key).catch(()=>{});
 }
 async function notify(key,when){
  const scheduled=(await api.storage.local.get(key))[key];
  if(typeof scheduled?.when!=='number'||scheduled.when!==when) return;
  if(when>now()+1000){await api.alarms.create(key,{when});return}
  await api.storage.local.remove(key);
  if(!await api.permissions.contains(permission)) return;
  await api.notifications?.create(key,{type:'basic',iconUrl:'icon-128.png',title:'Groovy Tab task reminder',message:'A task is due. Open Groovy Tab to see it.'});
 }
 async function reconcile(){
  const all=await api.storage.local.get(null);
  for(const [key,state] of Object.entries(all)){
   if(!validKey(key)||!Number.isSafeInteger(state?.when))continue;
   try{if(state.when<=now())await notify(key,state.when);
    else if(!await api.alarms.get(key))await api.alarms.create(key,{when:state.when});
   }catch{/* Keep processing sibling alarms. */}
  }
 }
 api.runtime.onMessage.addListener((m,sender,respond)=>{
  if(sender.id!==api.runtime.id||sender.url!==api.runtime.getURL('desktop.html')||m?.channel!=='groovy-reminders'||!validId(m.boardId))return;
  if(!['set','clear','clear-board'].includes(m.action)||m.action!=='clear-board'&&!validId(m.taskId))return;
  enqueue(async()=>{
   const boardPrefix=prefix+m.boardId+':',key=boardPrefix+m.taskId;
   if(m.action==='clear-board'){
    const all=await api.storage.local.get(null);
    for(const k of Object.keys(all))if(k.startsWith(boardPrefix)&&validKey(k))await clear(k);
    return done();
   }
   if(m.action==='clear'){await clear(key);return done()}
   if(!Number.isSafeInteger(m.when)||m.when<now()+10000||m.when>now()+365*86400000)throw Error('Choose a date from one minute to one year from now.');
   await api.storage.local.set({[key]:{when:m.when}});
   try{await api.alarms.create(key,{when:m.when})}catch(e){await api.storage.local.remove(key);throw e}
   return done();
  }).then(respond,e=>respond({ok:false,error:e.message||'Chrome could not schedule the reminder.'}));
  return true;
 });
 api.alarms.onAlarm.addListener(({name,scheduledTime})=>{if(validKey(name))enqueue(async()=>{
  const item=(await api.storage.local.get(name))[name];
  if(!item||Math.abs(scheduledTime-item.when)>60000)return;
  await notify(name,item.when);
 })});
 api.runtime.onStartup.addListener(()=>enqueue(reconcile));api.runtime.onInstalled.addListener(()=>enqueue(reconcile));
}
if(globalThis.chrome?.alarms?.onAlarm)installReminders(globalThis.chrome);
