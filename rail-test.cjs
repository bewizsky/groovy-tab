const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('extension/'+n,'utf8');
const w=new JSDOM(read('desktop.html'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
let chromeCalls=0;
w.chrome={permissions:{request:async()=>{chromeCalls++;return false}},tabs:{query:async()=>{chromeCalls++;return []}}};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
w.eval(read('groovy.js'));
const tick=()=>new Promise(r=>setTimeout(r,24));
const click=async selector=>{const element=d.querySelector(selector);assert.ok(element,selector);element.click();await tick()};
async function set(node,val){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node),'value').set.call(node,val);node.dispatchEvent(new w.Event('input',{bubbles:true}));await tick()}
(async()=>{
 assert.ok(d.querySelector('.wallpaper-credit'));assert.ok(!d.querySelector('.workspace-flyout'));
 await click('.workspace-rail [aria-label=Weather]');
 assert.ok(d.querySelector('.weather-flyout-content .weather-stats'));assert.equal(chromeCalls,0);
 await click('.workspace-flyout [aria-label="Close workspace tool"]');assert.equal(d.activeElement.getAttribute('aria-label'),'Weather');
 await click('.workspace-rail [aria-label="Open tabs"]');assert.ok(d.querySelector('.tab-workbench'));assert.equal(chromeCalls,0);
 await click('.workspace-rail [aria-label=Tasks]');await set(d.querySelector('.task-workbench textarea'),'- [ ] Plan the render\n2. Check the clip');
 await click('.task-workbench form button');assert.equal(d.querySelectorAll('.task-workbench li').length,2);
 await click('.task-workbench li button');assert.match(d.querySelector('.focus-timer').textContent,/25:00|24:5/);
 await click('.workspace-flyout [aria-label="Close workspace tool"]');
 await click('.workspace-rail [aria-label=Tasks]');assert.equal(d.querySelectorAll('.task-workbench li').length,2);assert.ok(d.querySelector('.focus-timer'));
 assert.equal(chromeCalls,0);
 console.log('PASS: scenic boot, optional tools, weather flyout without automatic network, local task capture and focus persistence.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
