const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),path=require('node:path');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite'),entry=path.join(projectRoot,'src','youtube-search-test-entry.jsx');
 const out=await build({configFile:false,root:projectRoot,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{
  name:'youtube-search-fixture',resolveId:id=>id===entry?entry:null,load:id=>id===entry?`import React from 'react';import {createRoot} from 'react-dom/client';import {YouTubeVideoSearch} from './youtube-video-search.jsx';createRoot(document.querySelector('main')).render(<YouTubeVideoSearch/>);`:null
 }],build:{write:false,lib:{entry,formats:['iife'],name:'YouTubeSearchTest'}}});
 const win=new JSDOM('<main></main>',{url:'https://groovy.example/',runScripts:'outside-only'}).window;
 const d=win.document,calls=[],grantRequests=[];let allow=false,status=200,body={items:[
  {id:{videoId:'abcdefghijk'},snippet:{title:'Good &amp; &lt;script&gt;',channelTitle:'Happy &quot;Channel&quot;',publishedAt:'2026-11-02T05:00:00Z'}},
  {id:{videoId:'abcdefghijk'},snippet:{title:'Duplicate'}},
  {id:{videoId:'javascript:'},snippet:{title:'Not a usable video'}}
 ]};
 const key='AIzaSy_example_key_not_checked_1234';
 const wait=()=>new Promise(r=>setTimeout(r,80));
 const set=(el,val)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,val);el.dispatchEvent(new win.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))};
 win.TextDecoder=TextDecoder;win.chrome={permissions:{request:async spec=>{grantRequests.push(spec.origins[0]);return allow}}};
 win.fetch=async(url,options)=>{calls.push({url,options});return new Response(JSON.stringify(body),{status})};
 try{
  win.eval(out[0].output.find(x=>x.type==='chunk').code);await wait();
  assert.equal(calls.length,0);assert.equal(grantRequests.length,0);
  set(d.querySelector('[type=search]'),'sample & videos');
  set(d.querySelector('[type=password]'),key);set(d.querySelector('select'),'date');await wait();
  assert.equal(calls.length,0);assert.equal(grantRequests.length,0);
  d.querySelector('[type=submit]').click();await wait();
  assert.deepEqual(grantRequests,['https://youtube.googleapis.com/*']);assert.equal(calls.length,0);assert.match(d.querySelector('output').textContent,/not granted/);
  allow=true;d.querySelector('[type=submit]').click();await wait();
  assert.equal(calls.length,1);
  const {url,options}=calls[0],target=new URL(url);
  assert.equal(target.origin,'https://youtube.googleapis.com');
  assert.equal(target.pathname,'/youtube/v3/search');
  assert.equal(target.searchParams.get('type'),'video');
  assert.equal(target.searchParams.get('q'),'sample & videos');
  assert.equal(target.searchParams.get('order'),'date');
  assert.equal(target.searchParams.get('key'),null);
  assert.equal(options.headers['X-Goog-Api-Key'],key);
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.ok(!win.localStorage.length&&!win.sessionStorage.length);
  assert.equal(d.querySelectorAll('ol li').length,1);
  assert.equal(d.querySelector('ol li a').href,'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(d.querySelector('ol li strong').textContent,'Good & <script>');
  assert.equal(d.querySelector('script'),null);
  status=403;body={error:{errors:[{reason:'quotaExceeded'}],message:key}};
  d.querySelector('[type=submit]').click();await wait();
  assert.match(d.querySelector('output').textContent,/quota/);
  assert.ok(!d.querySelector('output').textContent.includes(key));
  d.querySelector('[type=button]').click();await wait();
  assert.equal(d.querySelector('[type=password]').value,'');
  assert.match(d.querySelector('output').textContent,/cleared/);
  console.log('PASS YouTube video search: explicit exact-host permission, private key header, clean video results, quota handling, and key clearing.');
 }finally{win.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
