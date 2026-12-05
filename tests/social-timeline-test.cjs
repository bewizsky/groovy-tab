const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),path=require('node:path');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite'),entry=path.join(projectRoot,'src','timeline-test-entry.jsx');
 const result=await build({configFile:false,define:{'process.env.NODE_ENV':'"production"'},root:projectRoot,logLevel:'silent',plugins:[{
   name:'timeline-test',resolveId:id=>id===entry?entry:null,load:id=>id===entry?`import React from 'react';import{createRoot}from 'react-dom/client';import{SocialFeedNode,timelineSource,parsePublicXML}from './social-node.jsx';
 globalThis.check={timelineSource,parsePublicXML};createRoot(document.querySelector('main')).render(<SocialFeedNode widget={globalThis.seed} save={x=>globalThis.saves.push(x)}/>);`:null
 }],build:{write:false,lib:{entry,formats:['iife'],name:'TimelineTest'}}});
 const win=new JSDOM('<main></main>',{url:'https://groovy.test/',runScripts:'outside-only'}).window;
 const requests=[],asks=[],allowed=new Set(),d=win.document,tick=()=>new Promise(r=>setTimeout(r,50));
 const fixture='<rss version="2.0"><channel><item><title>Current &lt;img onerror=x&gt; post</title><description>&lt;script&gt;bad&lt;/script&gt;</description><link>/story</link><pubDate>Wed, 02 Dec 2026 09:00:00 GMT</pubDate></item><item><title>bad</title><link>javascript:alert(1)</link></item></channel></rss>';
 const id='UCmRg6NJrBxl8GWHv0DzYSiw';
 win.seed=process.env.LIVE_YT_HTML?{}:{socialProfile:'https://www.youtube.com/channel/'+id};win.saves=[];win.TextDecoder=TextDecoder;
 win.chrome={permissions:{contains:async spec=>allowed.has(spec.origins[0]),request:async spec=>{asks.push(spec.origins[0]);allowed.add(spec.origins[0]);return true}}};
 win.fetch=async(url,options)=>{requests.push({url,options});const local=require('node:fs');if(url.includes('youtube.com/@'))return new Response(process.env.LIVE_YT_HTML?local.readFileSync(process.env.LIVE_YT_HTML,'utf8'):'<head></head><body><link rel="canonical" href="https://www.youtube.com/channel/'+id+'"><link rel="alternate" href="https://m.youtube.com/@Eyes4AI"><link rel="alternate" type="application/rss+xml" href="https://www.youtube.com/feeds/videos.xml?channel_id='+id+'"></body>');if(process.env.LIVE_YT_XML&&url.includes('/feeds/videos.xml'))return new Response(local.readFileSync(process.env.LIVE_YT_XML,'utf8'));return new Response(url.includes('youtube')?'<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015"><entry><yt:videoId>abcdefghijk</yt:videoId><yt:channelId>'+id+'</yt:channelId><title>Newest video</title><published>2026-12-03</published></entry></feed>':fixture)};
 const set=(el,val)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,val);el.dispatchEvent(new win.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))};
 const hit=async(label,scope=d)=>{const b=[...scope.querySelectorAll('button')].find(b=>b.textContent.trim()===label);assert.ok(b,label);b.click();await tick()};
 try{
  win.eval(result[0].output.find(x=>x.type==='chunk').code);await tick();
  assert.equal(requests.length,0);assert.equal(asks.length,0);
  if(process.env.LIVE_YT_HTML){
    assert(d.querySelector('details').open);
    set(d.querySelector('[aria-label="New feed source"]'),'@Eyes4AI');await tick();
    await hit('Add source');await tick();
    assert.deepEqual(asks,['https://www.youtube.com/*']);
    assert.equal(requests.length,2);
    assert(d.querySelectorAll('.social-feed-items li').length>0,d.querySelector('output').textContent);
    console.log('PASS Social Feed adds @Eyes4AI and displays its captured live uploads in one action');
    return;
  }
  assert.match(d.querySelector('summary').textContent,/\(1\)/);
  const {timelineSource,parsePublicXML}=win.check;
  for(const bad of ['https://127.0.0.1/feed','https://x.local/feed','https://news.site.org/feed?secret=abc','https://fake:pass@news.site.org/feed','https://news.site.org:123/feed'])assert.throws(()=>timelineSource(bad,true));
  assert.equal(timelineSource('@Eyes4AI').kind,'youtube');
  assert.equal(timelineSource('https://www.youtube.com/@Eyes4AI/shorts').profile,'https://www.youtube.com/@Eyes4AI');
  assert.equal(timelineSource('https://www.tiktok.com/@MeetMrElsewhere').endpoint,undefined);
  assert.throws(()=>parsePublicXML('<!DOCTYPE rss>'+fixture,timelineSource('https://news.site.org/feed',true)));
  await hit('Refresh feeds');assert.equal(requests.length,0);assert.equal(asks.length,0);
  d.querySelector('details').open=true;
  set(d.querySelector('[aria-label="Source type"]'),'rss');await tick();
  set(d.querySelector('[aria-label="New feed source"]'),'https://news.site.org/feed');await tick();
  await hit('Add source');await tick();
  const [yt]=d.querySelectorAll('.social-feed-source');
  assert.equal(requests.length,1);assert.equal(asks.length,1);
  assert.deepEqual(asks,['https://news.site.org/*']);
  assert.equal(d.querySelector('.social-feed-items a').href,'https://news.site.org/story');
  assert.equal(d.querySelectorAll('.social-feed-items img,.social-feed-items script').length,0);
  assert.equal(d.querySelectorAll('.social-feed-items li').length,1);
  await hit('Load posts',yt);assert.equal(asks.length,2);
  assert.match(d.querySelector('.social-feed-items li').textContent,/Newest video/);
  await hit('☆ Save',d.querySelector('.social-feed-items li'));
  await hit('Mark read',d.querySelector('.social-feed-items li'));
  assert.ok(win.saves.some(p=>p.socialSaved?.[0].title==='Newest video'));
  assert.ok(win.saves.some(p=>p.socialRead?.length===1));
  await hit('Unread');assert.equal(d.querySelectorAll('.social-feed-items li').length,1);
  assert.match(d.querySelector('.social-feed-items li').textContent,/Current/);
  await hit('Saved');assert.match(d.querySelector('.social-feed-items li').textContent,/Newest video/);
  await hit('Refresh feeds');assert.equal(asks.length,2);assert.equal(requests.length,4);
  assert(requests.every(r=>r.options.credentials==='omit'&&r.options.redirect==='error'));
  set(d.querySelector('[aria-label="Source type"]'),'social');await tick();
  set(d.querySelector('[aria-label="New feed source"]'),'https://www.tiktok.com/@MeetMrElsewhere');await tick();
  await hit('Add source');assert.equal(requests.length,4);assert.equal(asks.length,2);
  assert.match(d.querySelector('output').textContent,/Shortcut saved/);
  console.log('PASS blended social timeline, legacy migration, RSS safety, read/save, and exact optional permissions.');
 }finally{win.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
