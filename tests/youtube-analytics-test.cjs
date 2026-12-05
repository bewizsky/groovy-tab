const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),path=require('node:path');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite'),entry=path.join(projectRoot,'src','youtube-analytics-test-entry.jsx');
 const out=await build({configFile:false,root:projectRoot,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{
  name:'analytics-fixture',resolveId:id=>id===entry?entry:null,load:id=>id===entry?`import React from 'react';import {createRoot} from 'react-dom/client';import {YouTubeAnalyticsPanel,analyticsRange,parseAnalyticsReport} from './youtube-analytics.jsx';globalThis.check={analyticsRange,parseAnalyticsReport};createRoot(document.querySelector('main')).render(<><YouTubeAnalyticsPanel onSetup={()=>globalThis.setups++}/></>);`:null
 }],build:{write:false,lib:{entry,formats:['iife'],name:'AnalyticsTest'}}});
 const code=out[0].output.find(x=>x.type==='chunk').code;
 const channel='UC'+'A'.repeat(22),other='UC'+'B'.repeat(22);
 const analytics='https://www.googleapis.com/auth/yt-analytics.readonly',readonly='https://www.googleapis.com/auth/youtube.readonly';
 function fixture({configured=true}={}){
  const w=new JSDOM('<main></main>',{url:'https://groovy.example/',runScripts:'outside-only'}).window;
  const d=w.document,asks=[],calls=[],auth=[],forgot=[];
  const state={allow:true,granted:[analytics,readonly],expired:false,oversized:false};
  w.TextDecoder=TextDecoder;w.setups=0;
  w.chrome={runtime:{getManifest:()=>configured?{oauth2:{client_id:'configured-for-extension',scopes:[analytics,readonly]}}:{}},identity:{
   getAuthToken:async opts=>{auth.push(JSON.parse(JSON.stringify(opts)));return {token:'opaque-token',grantedScopes:state.granted}},
   removeCachedAuthToken:async obj=>{forgot.push(obj.token)}
  },permissions:{
   request:async p=>{asks.push(JSON.parse(JSON.stringify(p)));return state.allow},
   contains:async()=>state.allow
  }};
  w.fetch=async(raw,options)=>{
   const u=new URL(raw);calls.push({u,options});
   assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
   assert.equal(options.headers.Authorization,'Bearer opaque-token');
   if(u.pathname==='/youtube/v3/channels'){
    assert.equal(u.origin,'https://www.googleapis.com');assert.equal(u.searchParams.get('mine'),'true');
    return Response.json({items:[
     {id:channel,snippet:{title:'Eyes4AI'},statistics:{subscriberCount:'10000'}},
     {id:other,snippet:{title:'Other channel'},statistics:{subscriberCount:'900',hiddenSubscriberCount:true}},
     {id:'invalid',snippet:{title:'not a channel'}}
    ]});
   }
   assert.equal(u.origin,'https://youtubeanalytics.googleapis.com');assert.equal(u.pathname,'/v2/reports');
   const id=u.searchParams.get('ids');assert.ok(id==='channel=='+channel||id==='channel=='+other);
   assert.equal(u.searchParams.get('dimensions'),'day');assert.equal(u.searchParams.get('metrics'),'views,estimatedMinutesWatched,subscribersGained,subscribersLost');
   if(state.expired)return new Response(null,{status:401});
   if(state.oversized)return new Response('x'.repeat(262145));
   const start=u.searchParams.get('startDate'),end=u.searchParams.get('endDate');
   return Response.json({columnHeaders:['day','views','estimatedMinutesWatched','subscribersGained','subscribersLost'].map(name=>({name})),rows:[[start,50,60,5,2],[end,70,90,2,1],['0000-01-01',500000,10,0,0]]});
  };
  const wait=()=>new Promise(r=>setTimeout(r,35));
  const press=async(label)=>{const b=Array.from(d.querySelectorAll('button')).find(x=>x.textContent===label);assert.ok(b,label);b.click();await wait();await wait()};
  const select=async(sel,value)=>{const el=d.querySelector(sel);assert.ok(el,sel);el.value=value;el.dispatchEvent(new w.Event('change',{bubbles:true}));await wait();await wait()};
  w.eval(code);
  return {w,d,state,asks,calls,auth,forgot,wait,press,select};
 }
 const f=fixture(),n=fixture({configured:false});
 try{
  const {w,d,state,asks,calls,auth,forgot,wait,press,select}=f;
  await wait();
  assert.equal(calls.length,0);assert.equal(asks.length,0);
  assert.equal(JSON.stringify(w.check.analyticsRange(7,new Date('2026-12-04T01:17:00.000Z'))),'{"startDate":"2026-11-26","endDate":"2026-12-02"}');
  state.allow=false;await press('Connect YouTube');assert.equal(auth.length,0);assert.equal(calls.length,0);assert.match(d.querySelector('output').textContent,/not granted/);
  state.allow=true;state.granted=[readonly];
  await press('Connect YouTube');assert.equal(calls.length,0);assert.match(d.querySelector('output').textContent,/Both read-only/);
  state.granted=[analytics,readonly];await press('Connect YouTube');
  assert.equal(calls.length,2);assert.deepEqual(asks.at(-1).origins,['https://www.googleapis.com/*','https://youtubeanalytics.googleapis.com/*']);
  assert.deepEqual(auth.at(-1),{interactive:true,scopes:[analytics,readonly],enableGranularPermissions:true});
  assert.match(d.querySelector('.youtube-analytics-kpis').textContent,/Views120Watch hours2.5Net subscribers\+4/);
  assert.match(d.querySelector('.youtube-analytics').textContent,/Current subscriber count:/);
  assert.ok(d.querySelector('svg[aria-label="Daily views trend"]'));
  assert.equal(d.querySelector('a').href,'https://studio.youtube.com/channel/'+channel+'/analytics');
  await select('label select',7);
  assert.equal(calls.length,3);assert.equal(auth.at(-1).interactive,false);assert.equal(asks.length,3);
  const params=calls.at(-1).u.searchParams;
  assert.equal((Date.parse(params.get('endDate'))-Date.parse(params.get('startDate')))/86400000,6);
  await select('label:nth-child(4) select',other).catch(async()=>select('section>label select',other));
  assert.equal(calls.at(-1).u.searchParams.get('ids'),'channel=='+other);
  assert.doesNotMatch(d.querySelector('.youtube-analytics').textContent,/Current subscriber count:/);
  state.oversized=true;await press('Refresh');assert.match(d.querySelector('output').textContent,/oversized/);
  state.oversized=false;state.expired=true;await press('Refresh');
  assert.match(d.querySelector('output').textContent,/expired/);assert.equal(d.querySelector('.youtube-analytics-kpis'),null);
  assert.deepEqual(forgot,['opaque-token']);
  state.expired=false;await press('Connect YouTube');await press('Disconnect');
  assert.equal(d.querySelector('.youtube-analytics-kpis'),null);assert.equal(w.localStorage.length,0);
  assert.deepEqual(forgot,['opaque-token','opaque-token']);
  await n.wait();await n.press('YouTube setup');assert.equal(n.w.setups,1);
  assert.equal(n.auth.length,0);assert.equal(n.calls.length,0);
  console.log('PASS YouTube analytics: exact read-only OAuth and destinations, permission/partial scope denial, owned channels, Pacific ranges, metrics, oversized/expired response, disconnect and no persistence.');
 }finally{f.w.close();n.w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
