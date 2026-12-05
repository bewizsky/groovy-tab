const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const D=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}),w=D.window,d=w.document;
const q=(s,scope=d)=>scope.querySelector(s),tick=()=>new Promise(r=>setTimeout(r,37)),calls=[],downloads=[];
const key='groovy.workspace.v2',pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==';
w.localStorage.setItem(key,JSON.stringify({active:'test',boards:[{id:'test',name:'Test',widgets:[]}]}));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
w.HTMLCanvasElement.prototype.getContext=function(){return {clearRect(){},fillRect(){},drawImage(){calls.push('draw')},fillText(text){calls.push(text)}}};
w.HTMLCanvasElement.prototype.toDataURL=function(){return pixel};
w.HTMLAnchorElement.prototype.click=function(){downloads.push(this.download)};
w.Image=class{set src(data){this.naturalWidth=640;this.naturalHeight=480;queueMicrotask(()=>this.onload?.())}};
w.requestAnimationFrame=cb=>w.setTimeout(cb,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
w.fetch=()=>{throw Error('Studio must not contact a remote service')};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
function set(el,value){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}));el.dispatchEvent(new w.Event('change',{bubbles:true}));}
async function hit(label,scope=d){const b=[...scope.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===label||x.textContent.trim()===label);assert.ok(b,label);b.click();await tick()}
(async()=>{
 await tick();await hit('Groovy Studio');const studio=q('dialog.groovy-studio');
 assert.ok(studio.open);assert.equal(q('canvas',studio).width,1280);assert.equal(q('canvas',studio).height,720);
 const input=q('input[type=file]',studio);
 Object.defineProperty(input,'files',{value:[new w.File([new Uint8Array([137,80,78,71])],'test.png',{type:'image/png'})]});input.dispatchEvent(new w.Event('change',{bubbles:true}));await tick();assert.match(q('.studio-layers',studio).textContent,/test/);assert.ok(calls.includes('draw'));
 await hit('Fill & crop',studio);assert.equal(q('.studio-metrics input:nth-of-type(1)',studio).value,'0');
 await hit('＋ Rectangle',studio);await hit('＋ Text',studio);
 set(q('textarea',studio),'Eyes4AI thumbnail');await tick();assert.ok(calls.includes('Eyes4AI thumbnail'));assert.equal(studio.querySelectorAll('.studio-layers button').length,3);
 await hit('Undo',studio);assert.equal(q('textarea',studio).value,'Your headline');
 await hit('Redo',studio);assert.equal(q('textarea',studio).value,'Eyes4AI thumbnail');
 set(q('select',studio),'Vertical cover');await tick();assert.equal(q('canvas',studio).width,1080);assert.equal(q('canvas',studio).height,1920);
 await hit('Download PNG',studio);assert.deepEqual(downloads,['groovy-studio-vertical-cover.png']);
 await hit('Add to Workflow',studio);assert.equal(studio.open,false);
 const b=JSON.parse(w.localStorage.getItem(key)).boards[0],image=b.widgets.find(x=>x.type==='image');
 assert.equal(image.imageData,pixel);assert.deepEqual(b.workflowEdges,[{from:image.id,to:'ui-chat'}]);
 assert.ok(q('.workflow-panel'));assert.match(q('.workflow-run-sources').textContent,/Studio · Vertical cover/);
 assert.equal(q('.workflow-mode-switch [aria-pressed=true]').textContent,'Image');
 await hit('Edit Studio · Vertical cover');await hit('Edit in Groovy Studio',q('dialog:not(.groovy-studio)'));
 assert.ok(studio.open);assert.match(q('.studio-layers',studio).textContent,/Studio · Vertical cover/);
 console.log('PASS Studio: local import, crop, text/shapes, undo, resize, clean export, canvas image, no-send workflow wiring, and re-open from Image node.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
