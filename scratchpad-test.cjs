const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('extension/desktop.html','utf8');
const w=new JSDOM(html,{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
const css=fs.readFileSync('extension/scratchpad.css','utf8'),svg=fs.readFileSync('extension/scratchpad-pin.svg','utf8');
assert.ok(css.includes('scratchpad-pin.svg'));assert.equal(/<script|href=|https?:\/\/(?!www\.w3\.org)/i.test(svg),false);
w.fetch=()=>{throw Error('Unexpected network')};
w.requestAnimationFrame=fn=>w.setTimeout(fn,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
w.chrome={permissions:{request:async()=>false}};w.HTMLElement.prototype.setPointerCapture=()=>{};
const style=d.createElement('style');style.textContent=css;d.head.append(style);
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const q=s=>d.querySelector(s), tick=()=>new Promise(r=>setTimeout(r,22));
const node=()=>q('.node-viewport article.note[data-color]');
const field=label=>d.getElementById([...q('dialog').querySelectorAll('label')].find(l=>l.textContent===label).htmlFor);
async function labelClick(name){let el=[...d.querySelectorAll('button')].find(b=>b.textContent.trim()===name||b.getAttribute('aria-label')===name);assert.ok(el,name);el.click();await tick()}
function evt(e,type,options){e.dispatchEvent(new w.MouseEvent(type,{bubbles:true,cancelable:true,...options}))}
const open=async()=>{evt(node(),'contextmenu',{button:2,clientX:63,clientY:81});await tick();assert.ok(q('dialog').open)}
(async()=>{
 const original=node().querySelector('textarea.note');
 assert.match(w.getComputedStyle(node()).getPropertyValue('--paper-base').trim(),/#fff0af/i);
 assert.ok(original.getAttribute('aria-label'));original.focus();assert.equal(d.activeElement,original);
 original.value='Keep this note\nthrough changes';original.dispatchEvent(new w.Event('input',{bubbles:true}));
 await open();field('Tile color').value='Mint';field('Tile opacity · percent').value='48';await labelClick('Apply tile color');
 assert.equal(node().dataset.color,'Mint');assert.equal(node().style.getPropertyValue('--tile-alpha'),'48%');assert.equal(node().querySelector('textarea.note').value,'Keep this note\nthrough changes');
 assert.match(w.getComputedStyle(node()).getPropertyValue('--paper-base').trim(),/#d5f8dd/i);
 await open();field('Tile color').value='Custom';field('Custom accent color').value='#d63370';await labelClick('Apply tile color');
 assert.equal(node().dataset.color,'Custom');assert.equal(node().style.getPropertyValue('--local-accent'),'#d63370');
 assert.match(w.getComputedStyle(node()).getPropertyValue('--paper-base'),/color-mix/);
 const n=node(),grip=n.querySelector('button.resize-drag');assert.ok(grip,'resize handle');
 const width=parseFloat(n.style.width),height=parseFloat(n.style.height);
 evt(grip,'pointerdown',{button:0,clientX:30,clientY:40});grip.onpointermove({clientX:100,clientY:95});await tick();grip.onpointerup({clientX:100,clientY:95});
 assert.ok(parseFloat(node().style.width)>width&&parseFloat(node().style.height)>height);
 assert.equal(node().querySelector('textarea.note').value,'Keep this note\nthrough changes');
 let copied='';Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async value=>{copied=value}}});
 await labelClick('Google Keep');
 assert.equal(q('dialog .widget-action').href,'https://keep.google.com/');
 assert.equal(copied,'');
 await labelClick('Copy scratchpad text');
 assert.equal(copied,'Keep this note\nthrough changes');assert.match(q('#status').textContent,/Copied/);
 q('.keep-link-settings').open=true;
 const linkField=field('URL of an open Google Keep note');
 for(const bad of ['https://keep.google.com.other.test/#NOTE/abcdef','https://keep.google.com/u/0/#home','https://keep.google.com:8443/#NOTE/abcdef']){
  linkField.value=bad;await labelClick('Save Keep link');
  assert.match(q('#status').textContent,/Paste the address/);
  assert.equal(q('dialog .widget-action').href,'https://keep.google.com/');
 }
 linkField.value='https://keep.google.com/u/2/?utm_source=private#NOTE/abc123xyz';await labelClick('Save Keep link');
 assert.equal(q('dialog .widget-action').href,'https://keep.google.com/u/2/#NOTE/abc123xyz');
 assert.ok(q('dialog .widget-action').rel.includes('noopener'));
 await labelClick('Close');await labelClick('Google Keep');
 assert.match(q('dialog .widget-action').textContent,/Open linked Keep note/);
 q('.keep-link-settings').open=true;await labelClick('Remove Keep link');
 assert.equal(q('dialog .widget-action').href,'https://keep.google.com/');
 assert.equal(node().querySelector('textarea.note').value,'Keep this note\nthrough changes');
 console.log('PASS: pinned paper stylesheet, default and Mint paper styles, custom accent, opacity, textarea keyboard focus and persistence, resize, explicit Keep clipboard and safe linked-note persistence.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
