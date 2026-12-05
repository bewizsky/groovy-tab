import React,{useEffect,useRef,useState} from 'react';
import {ensurePermission} from './permission-setup.js';

export const YOUTUBE_ANALYTICS_ORIGIN='https://youtubeanalytics.googleapis.com';
export const YOUTUBE_DATA_ORIGIN='https://www.googleapis.com';
export const YOUTUBE_ANALYTICS_SCOPE='https://www.googleapis.com/auth/yt-analytics.readonly';
export const YOUTUBE_READONLY_SCOPE='https://www.googleapis.com/auth/youtube.readonly';
export const YOUTUBE_ANALYTICS_SCOPES=[YOUTUBE_ANALYTICS_SCOPE,YOUTUBE_READONLY_SCOPE];

const periods=[7,28,90];
const permissions={origins:[YOUTUBE_DATA_ORIGIN+'/*',YOUTUBE_ANALYTICS_ORIGIN+'/*']};
const dayRE=/^\d{4}-\d{2}-\d{2}$/,channelRE=/^UC[A-Za-z0-9_-]{22}$/;
const metricNames=['views','estimatedMinutesWatched','subscribersGained','subscribersLost'];
const MAX_RESPONSE=256*1024;
const whenPacific=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
const numberFmt=new Intl.NumberFormat(undefined,{maximumFractionDigits:0});
const hourFmt=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});

export function analyticsRange(days,now=new Date()){
 if(!periods.includes(days))throw Error('Choose a supported date range.');
 const parts=Object.fromEntries(whenPacific.formatToParts(now).map(p=>[p.type,p.value]));
 const calendar=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day));
 const iso=(offset)=>new Date(calendar+offset*86400000).toISOString().slice(0,10);
 return {startDate:iso(-days),endDate:iso(-1)};
}
export function canConnectYouTubeAnalytics(api=globalThis.chrome){
 const config=api?.runtime?.getManifest?.()?.oauth2;
 return Boolean(!api?.extension?.inIncognitoContext&&config?.client_id&&
  YOUTUBE_ANALYTICS_SCOPES.every(scope=>config?.scopes?.includes(scope))&&api?.identity?.getAuthToken);
}
function reconnectError(message){const err=Error(message);err.reconnect=true;return err}
async function getToken(interactive){
 const api=globalThis.chrome;
 if(!canConnectYouTubeAnalytics(api))throw Error('Add a Chrome OAuth client and both read-only YouTube scopes in YouTube setup, then reload.');
 if(interactive){
  if(!await ensurePermission(permissions))throw Error('Google API access was not granted.');
 }else if(!await api.permissions?.contains?.(permissions))throw reconnectError('YouTube access is disconnected. Connect again to refresh.');
 let res;
 try{res=await api.identity.getAuthToken({interactive,scopes:YOUTUBE_ANALYTICS_SCOPES,enableGranularPermissions:true})}
 catch{throw reconnectError(interactive?'Google sign-in did not complete. Check the OAuth client, test account and Chrome profile.':'Google sign-in has expired. Connect again.')}
 const token=typeof res==='string'?res:res?.token;
 if(!token||(Array.isArray(res?.grantedScopes)&&!YOUTUBE_ANALYTICS_SCOPES.every(scope=>res.grantedScopes.includes(scope))))
  throw reconnectError('Both read-only YouTube permissions are required. Connect again to grant them.');
 return token;
}
async function forgetToken(token){
 if(token)try{await globalThis.chrome?.identity?.removeCachedAuthToken?.({token})}catch{/* widget is disconnected even if browser cache changed */}
}
async function boundedJSON(endpoint,token,signal){
 const timeout=AbortSignal.timeout(12000);
 const response=await fetch(endpoint.href,{
  method:'GET',headers:{Authorization:'Bearer '+token},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
  signal:signal&&AbortSignal.any?AbortSignal.any([signal,timeout]):timeout
 });
 if(response.status===401){await forgetToken(token);throw reconnectError('YouTube authorization expired. Connect again.')}
 if(response.status===403)throw Error('Google denied access. Enable the YouTube Data API v3 and YouTube Analytics API in your project, and check both scopes and your channel access.');
 if(response.status===429)throw Error('Google is limiting requests. Wait before refreshing.');
 if(!response.ok)throw Error('Google returned HTTP '+response.status+'. Try again later.');
 if(Number(response.headers?.get?.('content-length'))>MAX_RESPONSE||!response.body?.getReader)throw Error('Google returned an empty or oversized report.');
 const reader=response.body.getReader(),decoder=new TextDecoder();
 try{
  let bytes=0,raw='';
  for(;;){
   const {value,done}=await reader.read();if(done)break;
   bytes+=value.byteLength;if(bytes>MAX_RESPONSE){await reader.cancel();throw Error('Google returned an oversized report.')}
   raw+=decoder.decode(value,{stream:true});
  }
  try{return JSON.parse(raw+decoder.decode())}catch{throw Error('Google returned an unreadable report.')}
 }finally{reader.releaseLock()}
}
const count=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;
function numberString(s){return typeof s==='string'&&/^\d{1,16}$/.test(s)?Number(s):null}
async function ownChannels(token,signal){
 const url=new URL('/youtube/v3/channels',YOUTUBE_DATA_ORIGIN);
 url.search=new URLSearchParams({part:'snippet,statistics',mine:'true',maxResults:'25',fields:'nextPageToken,items(id,snippet/title,statistics/subscriberCount,statistics/hiddenSubscriberCount)'});
 const data=await boundedJSON(url,token,signal);
 if(!Array.isArray(data.items))throw Error('YouTube did not return an owned channel list.');
 const seen=new Set();
 const channels=data.items.slice(0,25).flatMap(ch=>{
  if(!channelRE.test(ch?.id||'')||seen.has(ch.id))return [];
  seen.add(ch.id);
  const title=typeof ch.snippet?.title==='string'?ch.snippet.title.trim().slice(0,150):'';
  return [{id:ch.id,title:title||'YouTube channel',subscribers:ch.statistics?.hiddenSubscriberCount===true?null:numberString(ch.statistics?.subscriberCount)}];
 });
 if(!channels.length)throw Error('This Google profile did not return an owned YouTube channel. Connect using the channel owner’s Chrome profile.');
 return channels;
}
export function parseAnalyticsReport(data,{startDate,endDate}){
 const headings=Array.isArray(data?.columnHeaders)?data.columnHeaders.map(x=>x?.name):[];
 const required=['day',...metricNames];
 const indices=required.map(k=>headings.indexOf(k));
 if(indices.some(x=>x<0)||new Set(headings).size!==headings.length)
  throw Error('YouTube did not return the requested analytics metrics.');
 if(data.rows!==undefined&&!Array.isArray(data.rows))throw Error('YouTube returned an unreadable analytics report.');
 const seen=new Set(),days=[];
 for(const row of (data.rows||[]).slice(0,90)){
  if(!Array.isArray(row))continue;
  const [day,...nums]=indices.map(i=>row[i]);
  if(typeof day!=='string'||!dayRE.test(day)||day<startDate||day>endDate||seen.has(day)||nums.some(n=>count(n)===null))continue;
  seen.add(day);days.push({day,views:nums[0],minutes:nums[1],gained:nums[2],lost:nums[3]});
 }
 if((data.rows?.length||0)>0&&!days.length)throw Error('YouTube returned an unreadable analytics report.');
 days.sort((x,y)=>x.day.localeCompare(y.day));
 return {startDate,endDate,days,latest:days.at(-1)?.day||'',
  totals:days.reduce((a,x)=>({views:a.views+x.views,minutes:a.minutes+x.minutes,subscribers:a.subscribers+x.gained-x.lost}),{views:0,minutes:0,subscribers:0})};
}
async function report(token,id,days,signal){
 if(!channelRE.test(id))throw Error('Pick an owned YouTube channel first.');
 const range=analyticsRange(days),url=new URL('/v2/reports',YOUTUBE_ANALYTICS_ORIGIN);
 url.search=new URLSearchParams({ids:'channel=='+id,...range,metrics:metricNames.join(','),dimensions:'day',sort:'day'});
 return parseAnalyticsReport(await boundedJSON(url,token,signal),range);
}
function Trend({data}){
 if(!data.length)return null;
 const high=Math.max(1,...data.map(x=>x.views)),points=data.map((x,i)=>{
  const h=44-(x.views/high)*40;
  return ((i/(Math.max(1,data.length-1)))*280+4)+','+h;
 }).join(' ');
 return <svg width="100%" height="48" viewBox="0 0 288 48" role="img" aria-label="Daily views trend" focusable="false">
  <path stroke="currentColor" strokeOpacity=".2" d="M4 44h280"/>
  {data.length===1?<circle cx="4" cy={44-data[0].views/high*40} r="2.5" fill="currentColor"/>:<polyline fill="none" stroke="currentColor" strokeWidth="2" points={points} vectorEffect="non-scaling-stroke"/>}
 </svg>;
}
export function YouTubeAnalyticsPanel({onSetup}={}){
 const enabled=canConnectYouTubeAnalytics();
 const [period,setPeriod]=useState(28),[channels,setChannels]=useState([]),[channel,setChannel]=useState('');
 const [data,setData]=useState(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const active=useRef(null),tokenCache=useRef('');
 const cancel=()=>{const old=active.current;active.current=null;old?.abort()};
 useEffect(()=>()=>{cancel();tokenCache.current=''},[]);
 function reset(){setData(null);setChannels([]);setChannel('')}
 async function disconnect(){
  cancel();const token=tokenCache.current;tokenCache.current='';
  reset();setBusy(false);setMessage('Disconnected. Analytics cleared from this widget.');
  await forgetToken(token);
 }
 async function load({connect=false,id=channel,days=period}={}){
  if(active.current)return;
  const controller=new AbortController();active.current=controller;
  const live=()=>active.current===controller&&!controller.signal.aborted;
  setBusy(true);setMessage('');setData(null);
  try{
   const token=await getToken(connect);if(!live())return;
   tokenCache.current=token;
   let owned=channels;
   if(connect){owned=await ownChannels(token,controller.signal);if(!live())return;setChannels(owned);id=owned[0].id;setChannel(id)}
   if(!owned.some(ch=>ch.id===id))throw Error('Connect a YouTube channel first.');
   const analytics=await report(token,id,days,controller.signal);if(!live())return;
   setData(analytics);
   if(!analytics.days.length)setMessage('YouTube has no daily data for this date range yet.');
  }catch(err){if(live()){
   if(err.reconnect){reset();tokenCache.current=''}
   setMessage(err.name==='TimeoutError'?'YouTube took too long. Try Refresh.':err.message||'Could not load YouTube Analytics.');
  }}finally{if(live()){active.current=null;setBusy(false)}}
 }
 const chosen=channels.find(x=>x.id===channel);
 return <section className="youtube-analytics" aria-label="My YouTube Analytics">
  <p className="youtube-analytics-note">Read-only stats for a channel you own. Analytics stay in memory on this tab.</p>
  {!enabled&&<div className="youtube-analytics-setup">
   <p>Use a Google OAuth client registered for this extension, enable the YouTube Data API v3 and YouTube Analytics API, and allow both read-only YouTube scopes.</p>
   {onSetup&&<button type="button" onClick={onSetup}>YouTube setup</button>}
  </div>}
  <div className="youtube-analytics-controls">
   <label>Date range<select value={period} disabled={busy} onChange={e=>{const v=Number(e.target.value);setPeriod(v);if(chosen)void load({days:v})}}>
    {periods.map(n=><option value={n} key={n}>Last {n} days</option>)}
   </select></label>
   {enabled&&!chosen&&<button type="button" disabled={busy} onClick={()=>void load({connect:true})}>Connect YouTube</button>}
   {chosen&&<>
    <button type="button" disabled={busy} onClick={()=>void load()}>Refresh</button>
    <button type="button" onClick={()=>void disconnect()}>Disconnect</button>
   </>}
  </div>
  {chosen&&(channels.length>1?<label>My channel<select value={channel} disabled={busy} onChange={e=>{const id=e.target.value;setChannel(id);void load({id})}}>{channels.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>:<strong>{chosen.title}</strong>)}
  {data?.days.length>0&&<>
   <dl className="youtube-analytics-kpis">
    <div><dt>Views</dt><dd>{numberFmt.format(data.totals.views)}</dd></div>
    <div><dt>Watch hours</dt><dd>{hourFmt.format(data.totals.minutes/60)}</dd></div>
    <div><dt>Net subscribers</dt><dd>{data.totals.subscribers>0?'+':''}{numberFmt.format(data.totals.subscribers)}</dd></div>
   </dl>
   <Trend data={data.days}/>
   <small>Reported through {data.latest} · Pacific dates · YouTube may lag</small>
   <details className="youtube-analytics-details"><summary>Daily numbers</summary><ul>
    {data.days.slice().reverse().map(day=><li key={day.day}>{day.day} · {numberFmt.format(day.views)} views · {hourFmt.format(day.minutes/60)}h watched</li>)}
   </ul></details>
  </>}
  {chosen&&chosen.subscribers!==null&&<small>Current subscriber count: {numberFmt.format(chosen.subscribers)} (YouTube may round this)</small>}
  {chosen&&<a href={'https://studio.youtube.com/channel/'+chosen.id+'/analytics'} target="_blank" rel="noopener noreferrer">Open YouTube Studio ↗</a>}
  <output aria-live="polite">{busy?'Loading channel analytics…':message}</output>
 </section>;
}
