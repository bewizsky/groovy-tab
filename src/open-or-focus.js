const tabPermission={permissions:['tabs']};
const pending=new Map();

// Only canonical URL spelling is normalized. Never drop search terms, hashes,
// tracking codes, or page paths: two URLs on the same site may be very different.
export function launchDestination(raw){
 try{
  const u=new URL(String(raw));
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';
  return u.href;
 }catch{return ''}
}
async function matchingTabs(api,url){
 if(!api?.tabs?.query||!await api.permissions?.contains?.(tabPermission))return [];
 let privateWindow=api.extension?.inIncognitoContext===true;
 if(api.windows?.getCurrent)try{const current=await api.windows.getCurrent();if(typeof current?.incognito==='boolean')privateWindow=current.incognito}catch{}
 const tabs=await api.tabs.query({});
 return (Array.isArray(tabs)?tabs:[]).filter(t=>Number.isInteger(t?.id)&&
   (t.incognito===true)===privateWindow&&launchDestination(t.pendingUrl||t.url)===url)
  .sort((a,b)=>Number(Boolean(b.active))-Number(Boolean(a.active))||(Number(b.lastAccessed)||0)-(Number(a.lastAccessed)||0));
}
function normalOpen(url){window.open(url,'_blank','noopener,noreferrer');return 'opened'}
async function run(api,url,active){
 let matches=[];try{matches=await matchingTabs(api,url)}catch{/* Permission revoked or browser unavailable. */}
 if(matches.length&&!active)return 'reused';
 if(api.tabs.update)for(const match of matches){
  if(!api.windows?.update&&Number.isInteger(match.windowId)&&api.windows?.getCurrent){
   try{if((await api.windows.getCurrent()).id!==match.windowId)continue}catch{/* normal fallback */}
  }
  try{await api.tabs.update(match.id,{active:true})}catch{continue}
  if(Number.isInteger(match.windowId))try{await api.windows?.update?.(match.windowId,{focused:true})}catch{/* Already activated; never open a duplicate just for a focus race. */}
  return 'reused';
 }
 if(api.tabs.create){await api.tabs.create({url,active});return 'opened'}
 if(active)return normalOpen(url);
 throw Error('Browser tabs are unavailable here.');
}
export function openOrFocus(raw,{active=true}={}){
 const url=launchDestination(raw);
 if(!url)return Promise.reject(Error('Use a valid web address.'));
 const api=globalThis.chrome;
 if(!api?.tabs?.create)return active?Promise.resolve(normalOpen(url)):Promise.reject(Error('Browser tabs are unavailable here.'));
 const key=(active?'active:':'background:')+url;
 const prior=pending.get(key);if(prior)return prior;
 const launch=run(api,url,active).finally(()=>pending.delete(key));
 pending.set(key,launch);return launch;
}
export function installTabReuse(root=document){
 function follow(event){
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=event.target?.closest?.('a[target="_blank"][href]');
  if(!link||link.hasAttribute('download')||!globalThis.chrome?.tabs?.create||!launchDestination(link.href))return;
  event.preventDefault();
  openOrFocus(link.href).catch(()=>normalOpen(link.href));
 }
 root.addEventListener('click',follow);
 return ()=>root.removeEventListener('click',follow);
}
