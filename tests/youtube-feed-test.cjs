const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),path=require('node:path');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite'),entry=path.join(projectRoot,'src','youtube-test-entry.jsx');
 const out=await build({configFile:false,root:projectRoot,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{
  name:'youtube-fixture',resolveId:id=>id===entry?entry:null,load:id=>id===entry?`import React from 'react';import {createRoot} from 'react-dom/client';import {YouTubeFeedNode,youtubeLookup,youtubeChannelFromHead} from './youtube-feed-node.jsx';globalThis.check={youtubeLookup,youtubeChannelFromHead};createRoot(document.querySelector('main')).render(<YouTubeFeedNode save={data=>globalThis.saved=data}/>);`:null
 }],build:{write:false,lib:{entry,formats:['iife'],name:'YoutubeTest'}}});
 const win=new JSDOM('<main></main>',{url:'https://groovy.example/',runScripts:'outside-only'}).window;
 const d=win.document,asks=[],calls=[];let allow=false;
 const id='UCmRg6NJrBxl8GWHv0DzYSiw', meta='<head><link rel="canonical" href="https://www.youtube.com/@Eyes4AI"><meta itemprop="channelId" content="'+id+'"></head>';
 const video=(vid,title,date)=>'<entry><yt:videoId>'+vid+'</yt:videoId><yt:channelId>'+id+'</yt:channelId><title>'+title+'</title><published>'+date+'</published></entry>';
 const feed='<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">'+video('abcdefghijk','Kaggle new edit','2026-12-03')+video('aaaaaaaaaaa','RunningHub video','2026-11-25')+'</feed>';
 const lateMeta='<head><script>'+' '.repeat(870000)+'</script></head><body><link rel="canonical" href="https://www.youtube.com/channel/'+id+'"><link rel="alternate" media="handheld" href="https://m.youtube.com/@Eyes4AI"><link rel="alternate" type="application/rss+xml" href="https://www.youtube.com/feeds/videos.xml?channel_id='+id+'"></body>';
 const wait=()=>new Promise(r=>setTimeout(r,80));
 const set=(el,val)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,val);el.dispatchEvent(new win.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))};
 win.TextDecoder=TextDecoder;win.chrome={permissions:{contains:async()=>allow,request:async x=>{asks.push(x.origins[0]);return allow}}};
 win.fetch=async(url,options)=>{calls.push({url,options});return new Response(url.includes('/feeds/')?(process.env.LIVE_YT_XML?require('node:fs').readFileSync(process.env.LIVE_YT_XML,'utf8'):feed):(process.env.LIVE_YT_HTML?require('node:fs').readFileSync(process.env.LIVE_YT_HTML,'utf8'):lateMeta))};
 try{
  win.eval(out[0].output.find(x=>x.type==='chunk').code);await wait();
  assert.equal(calls.length,0);assert.equal(asks.length,0);
  const {youtubeLookup,youtubeChannelFromHead}=win.check;
  assert.equal(youtubeLookup('https://www.youtube.com/channel/'+id+'/shorts').id,id);
  assert.equal(youtubeLookup('https://m.youtube.com/@Eyes4AI/shorts?t=5').url,'https://www.youtube.com/@Eyes4AI');
  assert.throws(()=>youtubeLookup('https://www.youtube.com.evil.org/@Eyes4AI'));
  assert.throws(()=>youtubeLookup('https://www.youtube.com/watch?v=abcdefghijk'));
  assert.equal(youtubeChannelFromHead(meta,'@Eyes4AI'),id);
  assert.equal(youtubeChannelFromHead(lateMeta,'@Eyes4AI'),id);
  assert.throws(()=>youtubeChannelFromHead(meta,'@Other'));
  assert.throws(()=>youtubeChannelFromHead(lateMeta,'@Other'));
  assert.throws(()=>youtubeChannelFromHead(lateMeta.replace('m.youtube.com/@Eyes4AI','other.example/@Eyes4AI'),'@Eyes4AI'));
  assert.throws(()=>youtubeChannelFromHead(lateMeta.replace('channel_id='+id,'channel_id=UC'+'0'.repeat(22)),'@Eyes4AI'));
  assert.throws(()=>youtubeChannelFromHead('<head><script>\'<link rel="canonical" href="https://www.youtube.com/channel/'+id+'">\'</script></head>','@Eyes4AI'));
  assert.throws(()=>youtubeChannelFromHead('<head><link rel="canonical" href="https://fake.example/channel/'+id+'"></head>','@Eyes4AI'));
  set(d.querySelector('input'),'@Eyes4AI');await wait();d.querySelector('.youtube-load button').click();await wait();
  assert.equal(asks.length,1);assert.equal(calls.length,0);assert.match(d.querySelector('output').textContent,/not granted/);
  allow=true;d.querySelector('.youtube-load button').click();await wait();await wait();
  assert.equal(calls.length,2);assert.deepEqual(asks,['https://www.youtube.com/*','https://www.youtube.com/*']);
  assert.equal(calls[0].url,'https://www.youtube.com/@Eyes4AI');
  assert.equal(new URL(calls[1].url).searchParams.get('channel_id'),id);
  assert(calls.every(c=>c.options.credentials==='omit'&&c.options.redirect==='error'));
  assert.equal(win.saved.socialProfile,'https://www.youtube.com/channel/'+id);
  if(process.env.LIVE_YT_XML){assert(d.querySelectorAll('ol li').length>0);console.log('PASS captured live Eyes4AI page and upload feed through widget UI');return}
  assert.equal(d.querySelectorAll('ol li').length,2);
  assert.match(d.querySelector('ol li').textContent,/Kaggle/);
  set(d.querySelector('select'),'old');await wait();assert.match(d.querySelector('ol li').textContent,/RunningHub/);
  set(d.querySelector('[aria-label="Filter video titles"]'),'Kaggle');await wait();assert.equal(d.querySelectorAll('ol li').length,1);
  console.log('PASS YouTube feed: one action resolves handle and displays filtered video cards with narrow access.');
 }finally{win.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
