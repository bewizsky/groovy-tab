const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
w.requestAnimationFrame=fn=>w.setTimeout(fn,0);
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
let permissionCalls=0;w.chrome={permissions:{request:async()=>{permissionCalls++;return false}}};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const q=s=>d.querySelector(s), tick=()=>new Promise(r=>setTimeout(r,24));
async function click(s){const node=q(s);assert.ok(node,s);node.focus();node.click();await tick()}
async function pressEscape(n){n.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await tick()}
async function change(n,v){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(n),'value').set.call(n,v);n.dispatchEvent(new w.Event('input',{bubbles:true}));await tick()}
(async()=>{
 const edit='button[aria-label="Edit favorites"]', starter='[aria-label="Pin name 1"]', closeEdit='.pinedit > .popup-title > [aria-label="Close Edit favorites"]';
 await click(edit);assert.ok(q(closeEdit));const original=q(starter).value;const stored=w.localStorage.getItem('groovy.pins.v1');
 await change(q(starter),'Unsaved changes');await click(closeEdit);
 assert.equal(q('.pinedit'),null);assert.equal(w.localStorage.getItem('groovy.pins.v1'),stored);assert.equal(d.activeElement,q(edit));
 await click(edit);assert.equal(q(starter).value,original);await pressEscape(q(starter));assert.equal(q('.pinedit'),null);
 const gallery='button[aria-label="Site gallery"]';await click(gallery);assert.ok(q('#site-library > .popup-title > [aria-label="Close gallery"]'));
 await click('#site-library [aria-label="Close gallery"]');assert.equal(q('#site-library'),null);assert.equal(d.activeElement,q(gallery));
 await click(gallery);await pressEscape(q('#site-library input'));assert.equal(q('#site-library'),null);
 const chat='button[aria-label="Chat menu"]';await click(chat);await click('[aria-label="Close chat menu"]');
 assert.equal(q('.chat-menu-pane'),null);assert.equal(d.activeElement,q(chat));
 await click(chat);await pressEscape(q('.chat-menu-pane button'));assert.equal(q('.chat-menu-pane'),null);
 assert.equal(permissionCalls,0); console.log('PASS: favorites and gallery header X, Escape, focus, unsaved draft safety; chat menu X and no permission calls.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
