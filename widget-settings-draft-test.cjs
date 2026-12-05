const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.();this.dispatchEvent(new w.Event('close'))};
w.requestAnimationFrame=fn=>w.setTimeout(fn,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
w.chrome={permissions:{request:async()=>false}};w.alert=()=>{};
const key='groovy.workspace.v2';
w.localStorage.setItem(key,JSON.stringify({active:'one',boards:[{id:'one',name:'Test',widgets:[
 {type:'clock',id:'clock',title:'Clock draft',clockMode:'Digital',clockFont:'Space Grotesk'},
 {type:'links',id:'links',title:'Links draft',links:[['Example','https://example.com']]}
]}]}));
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const q=s=>d.querySelector(s),dialog=q('dialog'),tick=()=>new Promise(r=>setTimeout(r,30));
const field=label=>d.getElementById([...dialog.querySelectorAll('label')].find(n=>n.textContent===label).htmlFor);
const named=name=>[...dialog.querySelectorAll('button')].find(n=>n.textContent.trim()===name||n.getAttribute('aria-label')===name);
const esc=()=>{const e=new w.Event('cancel',{cancelable:true});if(dialog.dispatchEvent(e))dialog.close()};
const opening=id=>{const opener=q('#edit-'+id);opener.focus();opener.click();assert.equal(dialog.open,true)};
const stored=id=>JSON.parse(w.localStorage.getItem(key)).boards[0].widgets.find(x=>x.id===id);
(async()=>{
 await tick();
 opening('clock');q('#close').click();assert.equal(dialog.open,false);assert.equal(q('.widget-settings-unsaved'),null);
 opening('clock');field('Title').value='My title';field('Title').focus();field('Clock style').value='Both';field('Tile opacity · percent').value='55';
 esc();assert.equal(dialog.open,true);assert.ok(q('.widget-settings-unsaved'));assert.equal(d.activeElement,named('Keep editing'));assert.equal(stored('clock').title,'Clock draft');
 named('Keep editing').click();assert.equal(q('.widget-settings-unsaved'),null);assert.equal(d.activeElement,field('Title'));assert.equal(field('Title').value,'My title');
 q('#close').click();named('Save changes').click();await tick();
 assert.equal(dialog.open,false);assert.equal(stored('clock').title,'My title');assert.equal(stored('clock').clockMode,'Both');assert.equal(stored('clock').appearance.opacity,55);
 opening('clock');field('Clock font').value='Digital Mono';esc();named('Discard changes').click();assert.equal(dialog.open,false);assert.equal(stored('clock').clockFont,'Space Grotesk');
 opening('clock');field('Clock font').value='Digital Mono';q('#close').click();esc();assert.equal(dialog.open,true);assert.equal(q('.widget-settings-unsaved'),null);assert.equal(field('Clock font').value,'Digital Mono');
 named('Save clock font').click();await tick();assert.equal(dialog.open,false);assert.equal(stored('clock').clockFont,'Digital Mono');
 opening('links');field('Links · one Label | URL per line').value='invalid';esc();named('Save changes').click();
 assert.equal(dialog.open,true);assert.match(q('#status').textContent,/Use Label/);assert.deepEqual(stored('links').links,[['Example','https://example.com']]);
 named('Keep editing').click();field('Links · one Label | URL per line').value='A | https://example.org';esc();
 const setter=w.Storage.prototype.setItem;
 w.Storage.prototype.setItem=function(storageKey,...args){if(storageKey===key)throw Error('Storage quota');return setter.call(this,storageKey,...args)};
 named('Save changes').click();assert.equal(dialog.open,true);assert.match(q('#status').textContent,/draft is still here/i);
 w.Storage.prototype.setItem=setter;named('Save changes').click();await tick();
 assert.equal(dialog.open,false);assert.deepEqual(stored('links').links,[['A','https://example.org']]);
 console.log('PASS Widget Settings: clean close, X/Escape confirmation, focus, keep/discard/save, icon save, validation and storage-failure recovery.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
