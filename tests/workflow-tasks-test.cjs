const {JSDOM}=require('jsdom'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite'),entry=path.join(projectRoot,'src/workflow-tasks-test-entry.jsx');
 const out=await build({configFile:false,root:projectRoot,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'workflow-tasks-fixture',resolveId:id=>id===entry?entry:null,load:id=>id===entry?`import React from 'react';import {createRoot} from 'react-dom/client';import {appendWorkflowTasks,TaskWorkbench} from './task-workbench.jsx';globalThis.appendWorkflowTasks=appendWorkflowTasks;createRoot(document.querySelector('main')).render(<TaskWorkbench boardId="desk" defaultLook="paper"/>);`:null}],build:{write:false,lib:{entry,formats:['iife'],name:'TaskSink'}}});
 const w=new JSDOM('<main></main>',{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document,key='groovy.task-shelf.v1.desk',wait=()=>new Promise(r=>setTimeout(r,40));
 let next;
 try{
  w.localStorage.setItem(key,JSON.stringify({tasks:[{id:'old',text:'Original task',done:false,reminderAt:1}],focus:{name:'A focus',until:120},extra:'keep'}));
  w.eval(out[0].output.find(x=>x.type==='chunk').code);await wait();
  d.querySelector('[aria-label="Next day"]').click();await wait();
  assert.equal(w.appendWorkflowTasks('desk',[{title:'  Review the video  ',links:[{title:'Video tab',url:'https://example.org/watch?v=1'},{title:'Duplicate',url:'https://example.org/watch?v=1'},{title:'Forbidden',url:'javascript:alert(1)'},{title:'Credential link',url:'https://login:secret@example.org'}]},{title:'review  the video'},{title:7}]),1);
  await wait();next=JSON.parse(w.localStorage.getItem(key));
  assert.equal(next.extra,'keep');assert.deepEqual(next.tasks[0],{id:'old',text:'Original task',done:false,reminderAt:1});
  assert.equal(next.focus.name,'A focus');assert.equal(next.tasks[1].plannedDay,d.querySelector('.task-paper-date time').dateTime);
  assert.equal(next.tasks[1].text,'Review the video');assert.equal(next.tasks[1].links.length,1);
  assert.ok(d.querySelector('.task-checkbox span').textContent.includes('Review the video'));
  const link=d.querySelector('.task-source-links a');assert.equal(link.href,'https://example.org/watch?v=1');assert.equal(link.rel,'noopener noreferrer');
  assert.match(d.querySelector('output').textContent,/1 added to today’s plan/);
  assert.equal(w.appendWorkflowTasks('desk',[{title:'Review the video'}]),0);
  w.localStorage.setItem(key,'bad data');
  assert.throws(()=>w.appendWorkflowTasks('desk',[{title:'Protect old data'}]),/No tasks were changed/);
  assert.equal(w.localStorage.getItem(key),'bad data');
  console.log('PASS Workflow tasks: explicit ask, same-tab planner refresh, validated links, dedupe and no overwrite on corrupt data.');
 }finally{w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
