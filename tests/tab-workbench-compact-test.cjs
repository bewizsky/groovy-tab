const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const path=require('node:path');

const projectRoot = path.dirname(__dirname);
(async()=>{
const {build}=await import('vite');
const entry=path.join(projectRoot,'src','workbench-test-entry.jsx');
const result=await build({configFile:false,define:{'process.env.NODE_ENV':JSON.stringify('production')},root:projectRoot,logLevel:'silent',plugins:[{
  name:'isolated-groovy-tab-test-entry',
  resolveId(id){if(id===entry)return entry},
  load(id){if(id===entry)return `import React from 'react';
  import {createRoot} from 'react-dom/client';
  import {TabsWorkbench} from './tab-workbench.jsx';
  createRoot(document.getElementById('test')).render(<TabsWorkbench/>);`}
}],build:{write:false,minify:false,lib:{entry,formats:['iife'],name:'WorkbenchTest'}}});
const source=result[0].output.find(x=>x.type==='chunk').code;
const w=new JSDOM('<div id="test"></div>',{url:'https://groovy.test',runScripts:'outside-only'}).window;
try{
 const d=w.document, req=[],queries=[],creates=[],updates=[];
 let grant=false,allow=false;
 w.chrome={permissions:{
    contains:async()=>grant,
    request:async data=>{req.push(data);grant=allow;return allow},
    onRemoved:{addListener(){},removeListener(){}}
 },tabs:{
    query:async data=>{queries.push(data);return [
     {id:1,title:'Useful page',url:'https://example.org/a?key=hidden#private'},
     {id:2,title:'Local',url:'chrome://newtab'},
     {id:3,title:'Private',url:'https://private.test/',incognito:true},
     {id:4,title:'Second page',url:'https://example.com/b'},
     {id:5,title:'Duplicate',url:'https://example.org/a?key=also-hidden'}
    ]},
    update:async (id,opts)=>{updates.push({id,...opts})},
    create:async opts=>{creates.push(opts)}
 }};
 w.fetch=()=>{throw Error('unexpected network')};
 w.eval(source);
 const wait=()=>new Promise(r=>setTimeout(r,30));
 const button=t=>[...d.querySelectorAll('button')].find(x=>x.textContent.trim()===t);
 const click=async label=>{const b=button(label);assert.ok(b,label);b.click();await wait()};
 const fill=async(ph,text)=>{const input=d.querySelector('[placeholder="'+ph+'"]');const setter=Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set;setter.call(input,text);input.dispatchEvent(new w.Event('input',{bubbles:true}));await wait()};
 await wait();
 assert.equal(req.length,0);assert.equal(queries.length,0);
 const widget=d.querySelector('.tab-workbench-compact');
 assert.equal(widget.getAttribute('aria-label'),'Tab workbench');
 assert.equal(widget.querySelector('.tab-workbench-head, .workbench-kicker, h2'),null);
 assert.equal(widget.querySelector('.workbench-count').textContent,'Open tabs');
 assert.ok(widget.querySelector('.workbench-topbar button'));
 await click('Load open tabs');assert.match(d.querySelector('[role=status]').textContent,/wasn’t granted/);assert.equal(queries.length,0);
 allow=true;await click('Load open tabs');assert.equal(req.length,2);assert.equal(JSON.stringify(req[1]),'{"permissions":["tabs"]}');
 assert.equal(JSON.stringify(queries[0]),'{"currentWindow":true}');assert.equal(d.querySelectorAll('.tab-workbench-list button').length,3);
 assert.equal(widget.querySelector('.workbench-count').textContent,'3 open tabs');
 await fill('Search titles and sites','Second');assert.equal(d.querySelectorAll('.tab-workbench-list button').length,1);
 d.querySelector('.tab-workbench-list button').click();await wait();assert.equal(JSON.stringify(updates[0]),'{"id":4,"active":true}');
 await fill('e.g. Research session','Research');await click('Save current window');
 const saved=JSON.parse(w.localStorage.getItem('groovy.tab-snapshots.v1'));
 assert.deepEqual(saved[0].urls,['https://example.org/a','https://example.com/b']);
 assert.equal(saved[0].name,'Research');assert.ok(!JSON.stringify(saved).includes('Useful page'));assert.equal(creates.length,0);
 await click('Review & restore');assert.match(d.querySelector('.tab-workbench-review p').textContent,/Open 2 tabs/);assert.equal(creates.length,0);
 await click('Open 2 tabs');assert.equal(creates.length,1);assert.equal(JSON.stringify(creates[0]),'{"url":"https://example.org/a","active":false}');
 assert.match(d.querySelector('[role=status]').textContent,/Opened 1 of 2.*1 already open/);
 console.log('PASS compact Tab Workbench: compact actions and counts, permission prompts, filters, and deduplicated snapshot restore.');
}finally{w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
