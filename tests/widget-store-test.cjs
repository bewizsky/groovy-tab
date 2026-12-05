const assert=require('node:assert/strict');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite'),entry=path.join(projectRoot,'src','widget-store-test-entry.jsx');
 const output=await build({configFile:false,root:projectRoot,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{
  name:'widget-store-test',resolveId:id=>id===entry?id:null,load:id=>id===entry?`import React from 'react';import {createRoot} from 'react-dom/client';import {WidgetStore} from './widget-store.jsx';
  const store={weather:'City Weather',drive:'Google Drive',tarot:'Groovy Tarot',gameMemory:'Memory Match',gameMerge:'Tile Merge',tabRecycle:'Tab Recycle Bin'};
  createRoot(document.querySelector('main')).render(<WidgetStore starters={store} onAdd={id=>globalThis.added=id} onBuild={()=>globalThis.built=true}/>);`:null
 }],build:{write:false,lib:{entry,formats:['iife'],name:'WidgetStoreTest'}}});
 const win=new JSDOM('<main/>',{runScripts:'outside-only'}).window;
 const q=s=>win.document.querySelector(s),all=s=>[...win.document.querySelectorAll(s)],wait=()=>new Promise(resolve=>setTimeout(resolve,35));
 const click=async(el)=>{assert.ok(el);el.click();await wait()};
 const label=text=>all('button').find(b=>b.textContent===text);
 const enter=async(value)=>{const input=q('input[type=search]');Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new win.Event('input',{bubbles:true}));await wait()};
 try{
  win.eval(output[0].output.find(c=>c.type==='chunk').code);await wait();
  assert.equal(all('article').length,6);
  assert.equal(all('.groovy-market-feature article').length,3);
  assert.equal(all('article svg').length,6);
  assert.match(q('button[aria-label="Google Drive"]').closest('article').textContent,/Google connection/);
  assert.equal(all('button[aria-label="Memory Match"]').length,1);
  await click(q('button[aria-label="Memory Match"]'));assert.equal(win.added,'gameMemory');
  await click(label('Connected Apps'));assert.equal(all('article').length,1);
  assert.equal(label('Connected Apps').getAttribute('aria-pressed'),'true');
  await enter('starred files');assert.match(q('article').textContent,/Google Drive/);
  await enter('nothing here');assert.equal(all('article').length,0);assert.match(q('.groovy-market-empty').textContent,/No widgets matched/);
  await click(label('Show all widgets'));assert.equal(all('article').length,6);
  await enter('RECYCLE');assert.equal(all('article').length,1);
  await click(q('button[aria-label="Tab Recycle Bin"]'));assert.equal(win.added,'tabRecycle');
  await click(label('＋ Build original'));assert.equal(win.built,true);
  console.log('PASS Widget Store features items once, matches metadata search, filters categories, shows setup notes and dispatches add/build actions.');
 }finally{win.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
