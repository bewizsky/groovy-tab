const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const manifest=JSON.parse(fs.readFileSync('extension/manifest.json','utf8'));
assert.ok(manifest.optional_permissions.includes('topSites'));
assert.ok(!manifest.permissions.includes('topSites'));
const dom=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://extension.test',runScripts:'outside-only'});
const w=dom.window,d=w.document,q=s=>d.querySelector(s),qa=s=>[...d.querySelectorAll(s)];
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
const callbacks=new Set();let grant=false,calls=0,requests=0;
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.localStorage.setItem('groovy.pins.v1',JSON.stringify([['YouTube','https://youtube.com/']]));
w.chrome={permissions:{contains:async p=>grant&&p.permissions?.includes('topSites'),request:async p=>{assert.deepEqual([...p.permissions],['topSites']);requests++;grant=true;return true},onAdded:{addListener(){},removeListener(){}},onRemoved:{addListener(fn){callbacks.add(fn)},removeListener(fn){callbacks.delete(fn)}}},topSites:{get:async()=>{calls++;return [
 {url:'https://youtube.com/watch?v=private',title:'Private video title'},{url:'https://www.kaggle.com/hidden/path?q=secret',title:'Private document'},
 {url:'https://kaggle.com/duplicate'},{url:'https://chatgpt.com/private-thread'},{url:'javascript:evil()'},{url:'https://user:pass@bad.test/'}]}}};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const tick=()=>new Promise(r=>setTimeout(r,23));
async function click(text,scope=d){const b=[...scope.querySelectorAll('button')].find(x=>x.textContent.trim()===text||x.getAttribute('aria-label')===text);assert.ok(b,text);b.click();await tick()}
(async()=>{
 await tick();
 assert.equal(calls,0);assert.equal(qa('.quick-sites-grid a').length,0);
 await click('Enable most visited sites');assert.equal(requests,1);assert.equal(calls,1);
 const urls=qa('.quick-sites-grid a').map(a=>a.href);assert.deepEqual(urls,['https://www.kaggle.com/','https://chatgpt.com/']);
 assert.doesNotMatch(q('.quick-sites').textContent,/Private document|Private video title|YouTube/);
 assert.ok(q('.quick-sites-grid img').getAttribute('src').startsWith('site-icons/'));
 grant=false;for(const fn of callbacks)fn({permissions:['topSites']});await tick();assert.equal(qa('.quick-sites-grid a').length,0);
 const pane=q('.node-viewport');pane.dispatchEvent(new w.MouseEvent('contextmenu',{clientX:300,clientY:250,button:2,bubbles:true,cancelable:true}));await tick();
 await click('Add shortcut',q('.canvas-menu'));assert.equal(q('#heading').textContent,'Shortcut designer');
 assert.ok(q('[aria-label="Pick a common website"]'));
 const search=q('.shortcut-site-picker input[type=search]');search.value='Kaggle';search.dispatchEvent(new w.Event('input',{bubbles:true}));await tick();
 await click('Choose Kaggle',q('dialog'));const nameLabel=qa('label').find(l=>l.textContent==='Shortcut name');
 assert.equal(d.getElementById(nameLabel.htmlFor).value,'Kaggle');
 for(const [label,val] of [['Shortcut name','My test shortcut'],['Website URL','https://example.com']]){
  const caption=qa('label').find(l=>l.textContent===label);d.getElementById(caption.htmlFor).value=val;
 }
 await click('Save shortcut',q('dialog'));assert.equal(q('article.shortcut a').href,'https://example.com/');
 const widget=JSON.parse(w.localStorage.getItem('groovy.workspace.v2')).boards[0].widgets.find(w=>w.type==='shortcut');
 assert.ok(Number.isFinite(widget.nodeX)&&Number.isFinite(widget.nodeY));
 await click('Lock layout');pane.dispatchEvent(new w.MouseEvent('contextmenu',{clientX:300,clientY:250,button:2,bubbles:true,cancelable:true}));await tick();
 assert.equal(qa('.canvas-menu button').find(x=>x.textContent==='Add shortcut').disabled,true);
 await click('Unlock layout');pane.dispatchEvent(new w.MouseEvent('contextmenu',{clientX:420,clientY:310,button:2,bubbles:true,cancelable:true}));await tick();
 await click('Add shortcut',q('.canvas-menu'));
 const filter=q('dialog .shortcut-site-picker input');filter.value='youtube';filter.dispatchEvent(new w.Event('input',{bubbles:true}));
 await click('Choose YouTube',q('dialog'));await click('Save shortcut',q('dialog'));
 assert.ok(qa('article.shortcut a').some(a=>new URL(a.href).hostname.replace(/^www\./,'')==='youtube.com'));

 console.log('PASS Quick Links: optional local topSites, ranked sanitized unique hosts, no duplicate Favorites, revoke clearing, local icons, positioned right-click shortcut, lock.');
})().catch(e=>{console.error(e,e.stack);process.exitCode=1}).finally(()=>w.close());
