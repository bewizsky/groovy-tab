import React,{createContext,useContext,useEffect,useState} from 'react';
const TopSites=createContext({phase:'unavailable',rows:[]});
const permission={permissions:['topSites']};
export function safe(raw){
 try{const u=new URL(raw);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return null;return u}catch{return null}
}
export const hostOf=u=>u.hostname.replace(/^www\./,'');
function useSource(){
 const api=globalThis.chrome, canAsk=!!api?.permissions?.request&&!api?.extension?.inIncognitoContext;
 const [state,set]=useState({phase:'unavailable',rows:[]});
 const read=async(valid=()=>true,granted=false)=>{
  try{
   if(!granted&&!await api?.permissions?.contains?.(permission)){if(valid())set({phase:canAsk?'disabled':'unavailable',rows:[]});return}
   if(!api?.topSites?.get){if(valid())set({phase:'unavailable',rows:[]});return}
   const rows=(await api.topSites.get()).flatMap(row=>{
    const url=safe(row?.url);return url?[{url:url.origin+'/'}]:[];
   });if(valid())set({phase:'ready',rows});return rows;
  }catch{if(valid())set({phase:'error',rows:[]})}
 };
 useEffect(()=>{
  let live=true,revision=0;
  const refresh=()=>{const key=++revision;read(()=>live&&key===revision)};
  const sync=e=>{if(e.permissions?.includes('topSites'))refresh()};
  refresh();api?.permissions?.onAdded?.addListener(sync);api?.permissions?.onRemoved?.addListener(sync);
  return()=>{live=false;api?.permissions?.onAdded?.removeListener(sync);api?.permissions?.onRemoved?.removeListener(sync)};
 },[api,canAsk]);
 const enable=async()=>{
  if(!canAsk)return;
  try{if(await api.permissions.request(permission))return await read(undefined,true);else set({phase:'declined',rows:[]})}
  catch{set({phase:'error',rows:[]})}
 };
 return {...state,enable,refresh:()=>read()};
}
export function TopSitesProvider({children}){
 const value=useSource();
 return <TopSites.Provider value={value}>{children}</TopSites.Provider>;
}
export function useTopSites(){return useContext(TopSites)}
