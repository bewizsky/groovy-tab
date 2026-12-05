const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),path=require('node:path');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite'),entry=path.join(projectRoot,'src','api-test-entry.jsx');
 const bundle=await build({configFile:false,root:projectRoot,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{
  name:'api-mock',resolveId:id=>id===entry?entry:null,load:id=>id===entry?`import React from 'react';import {createRoot} from 'react-dom/client';import {ApiNode} from './api-node.jsx';createRoot(document.querySelector('main')).render(<ApiNode save={x=>globalThis.records.push(x)}/>);`:null
 }],build:{write:false,lib:{entry,formats:['iife'],name:'ApiMock'}}});
 const w=new JSDOM('<main></main>',{url:'https://tab.example/',runScripts:'outside-only'}).window,d=w.document;
 const called=[],permissions=[];let allowed=false,fail=false;
 w.records=[];w.TextDecoder=TextDecoder;w.chrome={permissions:{request:async x=>{permissions.push(x.origins[0]);return allowed}}};
 w.fetch=async(url,opts)=>{called.push({url,opts});
   if(fail)return new Response('x',{status:429,headers:{'retry-after':'120'}});
   if(url.includes('feeds.bbci.co.uk'))return new Response('<rss version="2.0"><channel><item><title>Headline &amp; news</title><link>https://www.bbc.co.uk/news/test</link></item><item><title>Blocked</title><link>javascript:alert(1)</link></item></channel></rss>');
   if(url.includes('api.github.com'))return Response.json({tag_name:'v1.2.3',name:'Release <img onerror=bad>',html_url:'https://evil.example/x'});
   if(url.includes('topstories'))return Response.json([2,3,1,4,5,'bad']);
   if(url.includes('/item/')){let id=Number(/item\/(\d+)/.exec(url)[1]);return Response.json({id,type:'story',title:'Story '+id,score:id*3})}
   return Response.json({type:'FeatureCollection',features:[{id:'abc1',properties:{mag:5.3,place:'Atlantic Ocean',time:Date.now()}},{id:'../bad',properties:{mag:8,place:'Do not show',time:Date.now()}},{id:'abc2',properties:{mag:2,place:'Filtered',time:Date.now()}}]});
 };
 const tick=()=>new Promise(r=>setTimeout(r,70));
 const select=async v=>{const e=d.querySelector('select');e.value=v;e.dispatchEvent(new w.Event('change',{bubbles:true}));await tick()};
 const load=async()=>{d.querySelector('button').click();await tick();await tick()};
 try{
   w.eval(bundle[0].output.find(x=>x.type==='chunk').code);await tick();
   assert.equal(called.length,0);assert.equal(permissions.length,0);
   await load();assert.equal(called.length,0);assert.match(d.querySelector('output').textContent,/not granted/);
   allowed=true;await load();assert.equal(called.length,1);
   assert.match(d.querySelector('.api-results').textContent,/Release <img onerror=bad>/);
   assert.equal(d.querySelector('img'),null);
   assert.equal(d.querySelector('.api-results a').href,'https://github.com/Comfy-Org/ComfyUI/releases');
   await select('news');assert.equal(called.length,1);assert.equal(w.records.at(-1).apiPreset,'news');
   await load();assert.equal(called.length,5);assert.equal(d.querySelectorAll('.api-results li').length,3);
   assert.equal(d.querySelector('.api-results a').href,'https://news.ycombinator.com/item?id=2');
   await select('quakes');await load();assert.equal(called.length,6);
   assert.match(d.querySelector('.api-results').textContent,/Atlantic Ocean.*M 5.3/);
   assert.equal(d.querySelectorAll('.api-results li').length,1);
   fail=true;await load();assert.match(d.querySelector('output').textContent,/rate limited/i);assert.equal(d.querySelectorAll('.api-results li').length,1);
   assert.deepEqual(permissions,['https://api.github.com/*','https://api.github.com/*','https://hacker-news.firebaseio.com/*','https://earthquake.usgs.gov/*','https://earthquake.usgs.gov/*']);
   const before=called.length;await load();assert.equal(called.length,before);assert.match(d.querySelector('output').textContent,/2 minutes/);fail=false;
   await select('bbc');await load();
   assert.equal(called.at(-1).opts.headers.Accept.includes('rss'),true);
   assert.equal(d.querySelectorAll('.api-results li').length,1);
   assert.match(d.querySelector('.api-results').textContent,/Headline & news/);
   assert(called.every(x=>x.opts.method==='GET'&&x.opts.credentials==='omit'&&x.opts.redirect==='error'));
   console.log('PASS public API presets, exact click-only access, fixed safe destinations, inert data and rate limit fallback.');
 }finally{w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
