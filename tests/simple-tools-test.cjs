const assert=require('node:assert/strict');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite');
 const entry=path.join(projectRoot,'src','simple-test-entry.jsx');
 const output=await build({configFile:false,root:projectRoot,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{
  name:'tools-test',resolveId:id=>id===entry?id:null,load:id=>id===entry?`import React from 'react';import {createRoot} from 'react-dom/client';import {StopwatchNode,DiceNode,rollDie} from './simple-tools.jsx';globalThis.rollDie=rollDie;createRoot(document.querySelector('main')).render(<><StopwatchNode/><DiceNode save={v=>globalThis.savedCount=v.diceCount}/></>);`:null
 }],build:{write:false,lib:{entry,formats:['iife'],name:'ToolsTest'}}});
 const win=new JSDOM('<main/>',{runScripts:'outside-only'}).window;
 const wait=(ms=30)=>new Promise(resolve=>setTimeout(resolve,ms));
 let now=0,dice=[4294967295,5,8,3];
 Object.defineProperty(win.performance,'now',{value:()=>now});
 Object.defineProperty(win.crypto,'getRandomValues',{value:arr=>{arr[0]=dice.shift()??0;return arr}});
 const q=s=>win.document.querySelector(s);
 const click=async(s,label)=>{
  const b=[...q(s).querySelectorAll('button')].find(el=>el.textContent===label);assert.ok(b,label);b.click();await wait();
 };
 try{
  win.eval(output[0].output.find(c=>c.type==='chunk').code);await wait();
  const time=()=>q('.stopwatch-readout output').textContent;
  assert.equal(time(),'00:00.0');
  await click('.groovy-stopwatch','Start');
  now=2400;await wait(95);assert.equal(time(),'00:02.4');
  await click('.groovy-stopwatch','Lap');
  assert.match(q('.stopwatch-laps').textContent,/Lap 1.*00:02.4/);
  now=3659;await click('.groovy-stopwatch','Pause');assert.equal(time(),'00:03.6');
  now=5100;await wait(95);assert.equal(time(),'00:03.6');
  await click('.groovy-stopwatch','Resume');
  now=6200;await click('.groovy-stopwatch','Pause');assert.equal(time(),'00:04.7');
  await click('.groovy-stopwatch','Reset');assert.equal(time(),'00:00.0');assert.equal(q('.stopwatch-laps'),null);
  await click('.groovy-dice','Roll die');assert.equal(q('.groovy-dice output').textContent,'Rolled 6');
  assert.equal(win.document.querySelectorAll('.dice-pip.visible').length,6);
  await click('.groovy-dice','2 dice');assert.equal(win.savedCount,2);assert.equal(q('.groovy-dice output').textContent,'Ready to roll');
  await click('.groovy-dice','Roll dice');assert.equal(q('.groovy-dice output').textContent,'3 + 4 = 7');
  assert.equal(win.document.querySelectorAll('.dice-face').length,2);
  assert.equal(win.document.querySelectorAll('.dice-pip.visible').length,7);
  console.log('PASS circular stopwatch monotonic elapsed time/laps and fair one/two-die rolls.');
 }finally{win.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
