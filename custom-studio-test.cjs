const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('extension/'+n,'utf8');
const w=new JSDOM(read('desktop.html'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
let grants=[],reads=0,allow=false;const links=[],searches=[];
w.chrome={
 search:{query:async x=>searches.push(x)},
 permissions:{request:async p=>{grants.push(p);return allow},remove:async()=>true},
 history:{search:async q=>{reads++;assert.equal(q.maxResults,35);return [{url:'https://example.com/board?token=never-save#tip',title:'Recent board'},{url:'chrome://settings',title:'Ignore'}]}}
};
w.open=(...args)=>links.push(args);
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
w.eval(read('groovy.js'));
const flush=()=>new Promise(r=>setTimeout(r,20));
const b=(text,root=d)=>[...root.querySelectorAll('button')].find(e=>e.textContent.trim()===text);
async function click(text,root=d){const button=b(text,root);assert.ok(button,text);button.click();await flush()}
async function set(node,value){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node),'value').set.call(node,value);node.dispatchEvent(new w.Event(node.tagName==='SELECT'?'change':'input',{bubbles:true}));await flush()}
const form=()=>d.querySelector('.command-search').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
const field=name=>d.getElementById([...d.querySelectorAll('dialog label')].find(l=>l.textContent===name).htmlFor);
(async()=>{
 const manifest=JSON.parse(read('manifest.json'));assert.ok(manifest.optional_permissions.includes('history'));assert.ok(!manifest.permissions.includes('history'));
 assert.equal(reads,0);assert.equal(grants.length,0);
 const submit=d.querySelector('[aria-label="Search the web"]');await set(submit,'two words');form();await flush();assert.deepEqual(JSON.parse(JSON.stringify(searches[0])),{text:'two words',disposition:'NEW_TAB'});
 await set(d.querySelector('[aria-label="Search engine"]'),'Brave');form();assert.match(links[0][0],/^https:\/\/search\.brave\.com/);assert.equal(new URL(links[0][0]).searchParams.get('q'),'two words');
 await click('Show browser recents');assert.equal(reads,0);allow=true;await click('Show browser recents');assert.equal(reads,1);assert.equal(d.querySelector('.recents-bar a').href,'https://example.com/board');assert.ok(!JSON.stringify(w.localStorage).includes('Recent board'));
 await click('Turn off browser recents');assert.ok(!d.querySelector('.recents-bar a'));
 await click('Edit favorites');assert.ok(d.querySelector('[aria-label="Pin name 1"]'));await click('Cancel');
 await click('Arrange');const tile=d.querySelector('article');tile.querySelector('.cardhead button').click();await set(field('Tile color'),'Custom');await set(field('Surface'),'Outline');await set(field('Density'),'Roomy');await set(field('Corners'),'Rounded');await set(field('Custom accent color'),'#4488aa');await set(field('Tile opacity · percent'),'66');await click('Apply tile color');
 const styled=d.querySelector('article');assert.equal(styled.dataset.material,'Outline');assert.equal(styled.style.getPropertyValue('--tile-alpha'),'66%');assert.equal(styled.style.getPropertyValue('--local-accent'),'#4488aa');
 d.querySelector('.ai-launcher').click();await flush();await click('Dot Handoff');
 await set(d.querySelector('.handoff textarea'),'Review the notes');d.querySelector('.capsule-sources input').click();await flush();assert.match(d.querySelector('.capsule-links a').href,/wikipedia/);
 await click('Save as Resume Card');assert.match(d.querySelector('.resume-card').textContent,/1 saved source/);
 assert.equal(reads,1);
 console.log('PASS: Chrome default/selected engine routing, optional private recents, favorite editing, persistent visual tokens, and explicit Work Capsule sources.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
