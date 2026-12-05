const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const path=require('node:path');

const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite');
 const entry=path.join(projectRoot,'src','social-test-entry.jsx');
 const bundle=await build({configFile:false,define:{'process.env.NODE_ENV':JSON.stringify('production')},root:projectRoot,logLevel:'silent',plugins:[{
   name:'social-test',resolveId(id){if(id===entry)return entry},load(id){if(id===entry)return `import React from 'react';
   import {createRoot} from 'react-dom/client';
   import {SocialNode,socialSource,parseVideoFeed} from './social-node.jsx';
   globalThis.check={socialSource,parseVideoFeed};
   createRoot(document.querySelector('main')).render(<SocialNode save={x=>globalThis.saves.push(x)}/>);`}
 }],build:{write:false,lib:{entry,formats:['iife'],name:'SocialTest'}}});
 const win=new JSDOM('<main></main>',{url:'https://groovy.test/',runScripts:'outside-only'}).window;
 try {
  const id='UC_x5XG1OV2P6uZZ5FSM9Ttw',xml='<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015"><entry><yt:videoId>abcdefghijk</yt:videoId><yt:channelId>'+id+'</yt:channelId><title>One &lt;img onerror=bad&gt;</title><published>2026-12-01</published><link href="javascript:bad"/></entry><entry><yt:videoId>lmnopqrstuv</yt:videoId><yt:channelId>wrong</yt:channelId></entry></feed>';
  const d=win.document,requests=[],asked=[];let allowed=false;
  win.TextDecoder=TextDecoder;win.saves=[];
  win.chrome={permissions:{request:async x=>{asked.push(x);return allowed}}};
  win.fetch=async(url,options)=>{requests.push({url,options});return new Response(url.includes('youtube')?xml:JSON.stringify({feed:[{post:{uri:'at://did:plc:abc/app.bsky.feed.post/a1',author:{handle:'example.bsky.social'},record:{$type:'app.bsky.feed.post',text:'Public Bluesky update',createdAt:'2026-12-01'}}}]}))};
  win.eval(bundle[0].output.find(x=>x.type==='chunk').code);
  const tick=()=>new Promise(r=>setTimeout(r,60));
  const until=async f=>{for(let i=0;i<16&&!f();i++)await tick();assert.ok(f(),d.querySelector('output')?.textContent)};
  const click=async t=>{const b=[...d.querySelectorAll('button')].find(e=>e.textContent.trim()===t);assert.ok(b,t);b.click();await tick()};
  const configure=async value=>{const e=d.querySelector('input');Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype,'value').set.call(e,value);e.dispatchEvent(new win.Event('input',{bubbles:true}));await tick();await click('Save profile');};
  await tick();
  assert.equal(requests.length,0); assert.equal(asked.length,0);
  assert.throws(()=>win.check.socialSource('https://www.youtube.com.evil.org/channel/'+id));
  assert.throws(()=>win.check.socialSource('https://fake@www.youtube.com/channel/'+id));
  assert.throws(()=>win.check.parseVideoFeed('<!DOCTYPE any>'+xml,win.check.socialSource(id)));
  await configure(id);assert.equal(win.saves.at(-1).socialProfile,'https://www.youtube.com/channel/'+id);assert.equal(asked.length,0);
  await click('Refresh posts');assert.match(d.querySelector('output').textContent,/not granted/);assert.equal(requests.length,0);
  allowed=true;await click('Refresh posts');await until(()=>d.querySelector('ol a'));
  assert.equal(asked.at(-1).origins[0],'https://www.youtube.com/*');
  assert.equal(requests.at(-1).options.credentials,'omit');assert.equal(requests.at(-1).options.redirect,'error');
  assert.equal(d.querySelectorAll('ol li').length,1);assert.equal(d.querySelectorAll('ol img').length,0);
  assert.equal(d.querySelector('ol a').href,'https://www.youtube.com/watch?v=abcdefghijk');
  await configure('https://bsky.app/profile/example.bsky.social');
  assert.equal(d.querySelectorAll('ol li').length,0);assert.equal(requests.length,1);
  await click('Refresh posts');await until(()=>d.querySelector('ol a'));assert.equal(asked.at(-1).origins[0],'https://public.api.bsky.app/*');
  assert.match(d.querySelector('ol').textContent,/Public Bluesky update/);
  await configure('https://x.com/example?private=abc#secret');
  assert.equal(d.querySelector('a').href,'https://x.com/example');assert.match(d.querySelector('.social-node-actions small').textContent,/Shortcut only/);
  assert.equal(requests.length,2);
  console.log('PASS: explicit single-origin permission, no network on mount/configuration, safe feed text/links, Bluesky, and shortcut-only social profiles.');
 }finally{win.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
