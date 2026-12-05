const assert=require('node:assert/strict');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite');
 const entry=path.join(projectRoot,'src','arcade-test-entry.jsx');
 const output=await build({configFile:false,root:projectRoot,logLevel:'silent',define:{'process.env.NODE_ENV':'"production"'},plugins:[{
  name:'arcade-test',resolveId:id=>id===entry?id:null,load:id=>id===entry?`import React from 'react';import {createRoot} from 'react-dom/client';import * as arcade from './mini-games.jsx';globalThis.arcade=arcade;createRoot(document.querySelector('main')).render(<><arcade.MemoryGame/><arcade.MergeGame/></>);`:null
 }],build:{write:false,lib:{entry,formats:['iife'],name:'ArcadeTest'}}});
 const win=new JSDOM('<main/>',{runScripts:'outside-only',url:'https://extension.test/'}).window;
 const wait=(ms=30)=>new Promise(resolve=>setTimeout(resolve,ms));
 const q=s=>win.document.querySelector(s);
 const all=s=>[...win.document.querySelectorAll(s)];
 const board=(head)=>[...head,...Array(16-head.length).fill(0)];
 const key=(el,key)=>el.dispatchEvent(new win.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
 try{
  win.Math.random=()=>0;
  win.eval(output[0].output.find(c=>c.type==='chunk').code);await wait();
  const {dealMemory,flipMemory,slide2048,spawn2048,hasMove2048}=win.arcade;
  const deck=dealMemory(()=>.3);
  for(let i=0;i<6;i++)assert.equal(deck.filter(n=>n===i).length,2);
  const s={deck:[0,0,1,1],open:[],matched:[],moves:0};
  const first=flipMemory(s,0);assert.equal(flipMemory(first,0),first);
  const wrong=flipMemory(first,3);assert.equal(wrong.moves,1);assert.equal(flipMemory(wrong,1),wrong);
  const pair=flipMemory(first,1);assert.equal(pair.moves,1);assert.equal(pair.matched.join(','),'0,1');
  const noChain=slide2048(board([2,2,4,4]),'left');
  assert.equal(noChain.board.slice(0,4).join(','),'4,8,0,0');assert.equal(noChain.gained,12);
  assert.equal(slide2048(board([2,2,2,2]),'right').board.slice(0,4).join(','),'0,0,4,4');
  assert.equal(slide2048(board([2,0,0,0,2]),'down').board[12],4);
  assert.equal(slide2048(board([2]),'left').changed,false);
  assert.equal(spawn2048(board([]),()=>.99)[15],4);
  assert.equal(hasMove2048([2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2]),false);
  assert.equal(hasMove2048(Array(16).fill(2)),true);
  const cards=all('.arcade-card');assert.equal(cards.length,12);
  cards[0].focus();key(cards[0],'ArrowRight');assert.equal(win.document.activeElement,cards[1]);
  const uiDeck=dealMemory(()=>0);
  const miss=uiDeck.findIndex(n=>n!==uiDeck[0]);
  cards[0].click();await wait();cards[miss].click();await wait();
  assert.equal(all('.arcade-card[data-face=up]').length,2);await wait(885);
  assert.equal(all('.arcade-card[data-face=up]').length,0);
  for(let n=0;n<6;n++){
   const pair=cards.filter((_,i)=>uiDeck[i]===n);
   pair[0].click();await wait();pair[1].click();await wait();
  }
  assert.match(q('.arcade-memory output').textContent,/matched/);
  assert.equal(win.localStorage.getItem('groovy-arcade-memory-best'),'7');
  const merge=q('.arcade-merge-grid');merge.focus();
  assert.equal(all('.arcade-number:not([data-value="0"])').length,2);
  assert.equal(key(merge,'ArrowLeft'),false);await wait();
  assert.match(q('.arcade-merge .arcade-stats').textContent,/Score 4Best 4Top tile 4/);
  const dispatchPointer=(type,x,y)=>{
   const event=new win.MouseEvent(type,{bubbles:true,clientX:x,clientY:y});
   Object.defineProperties(event,{pointerType:{value:'touch'},pointerId:{value:3}});
   merge.dispatchEvent(event);
  };
  dispatchPointer('pointerdown',2,5);dispatchPointer('pointerup',90,5);await wait();
  assert.equal(all('.arcade-number')[2].textContent,'4');assert.equal(all('.arcade-number')[3].textContent,'2');
  q('button[aria-label="Slide down"]').click();await wait();
  assert.equal(all('.arcade-number')[14].textContent,'4');assert.equal(all('.arcade-number')[15].textContent,'2');
  console.log('PASS offline arcade: matched pairs, mismatch reset, keyboard/touch/buttons, 2048 merge rules and game-over, local best scores.');
 }finally{win.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
