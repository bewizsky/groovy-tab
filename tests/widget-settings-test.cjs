const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const dom=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}),w=dom.window,d=w.document;
const q=s=>d.querySelector(s),tick=()=>new Promise(r=>setTimeout(r,30));
const key='groovy.workspace.v2';
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.localStorage.setItem(key,JSON.stringify({active:'board',boards:[{id:'board',name:'Board',widgets:[{id:'test-site',type:'webpage',title:'Example Site',webpageUrl:'https://example.org/',nodeX:40,nodeY:60,nodeWidth:420,nodeHeight:290}]}]}));
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));this.onclose?.()};
let approve=false,asks=0;w.confirm=()=>{asks++;return approve};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const stored=()=>JSON.parse(w.localStorage.getItem(key)).boards[0];
const panel=()=>q('.widget-settings-actions');
const item=label=>panel()?.querySelector('[aria-label="'+label+'"]');
const field=label=>d.getElementById([...d.querySelectorAll('#fields label')].find(n=>n.textContent===label).htmlFor);
async function choose(label){const x=item(label);assert.ok(x,label);x.click();await tick()}
async function open(){q('#edit-test-site').click();await tick();assert.equal(q('#heading').textContent,'Widget settings');assert.ok(panel())}
(async()=>{
 await open();
 const labels=['Apply tile color','Reset tile style','Dock to left','Save title','Change page address','Remove widget'];
 assert.deepEqual([...panel().querySelectorAll('button')].map(x=>x.getAttribute('aria-label')),labels);
 for(const label of labels){const control=item(label);assert.equal(control.title,label);assert.equal(control.textContent,'');assert.equal(control.querySelector('svg').getAttribute('aria-hidden'),'true')}
 assert.equal(item('Remove widget').dataset.kind,'danger');assert.equal(item('Remove widget').parentElement,panel());
 field('Tile color').value='Mint';await choose('Apply tile color');assert.equal(stored().widgets[0].color,'Mint');
 await open();await choose('Reset tile style');assert.equal(stored().widgets[0].color,undefined);
 await open();field('Title').value='Renamed';await choose('Save title');assert.equal(stored().widgets[0].title,'Renamed');
 await open();await choose('Change page address');assert.equal(q('#heading').textContent,'Change web page');assert.equal(field('Public HTTPS page').value,'https://example.org/');
 q('#close').click();await tick();
 await open();await choose('Remove widget');assert.equal(asks,1);assert.equal(stored().widgets.length,1);
 await choose('Dock to left');assert.equal(stored().dock[0].id,'test-site');
 await open();approve=true;await choose('Remove widget');assert.equal(stored().widgets.length,0);
 console.log('PASS widget settings: icon-only actions, accessible names, style, title, address, dock, and confirmed remove.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
