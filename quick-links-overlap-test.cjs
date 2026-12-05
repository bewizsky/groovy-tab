const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
const wait=()=>new Promise(ok=>setTimeout(ok,32)),callbacks=new Set();
let historyGranted=false,hReads=0,requests=0;
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.localStorage.setItem('groovy.pins.v1',JSON.stringify([['YouTube','https://youtube.com/']]));
const privilegedHistory={search:async p=>{assert.equal(p.maxResults,300);hReads++;return [
 {url:'https://youtube.com/watch?v=private',visitCount:100},
 {url:'https://www.kaggle.com/private?token=secret',visitCount:2},
 {url:'https://example.net/private/path',title:'PRIVATE NAME',visitCount:9}
]}};
w.chrome={runtime:{id:'test-extension'},permissions:{
 contains:async p=>p.permissions.includes('topSites')||historyGranted,
 request:async p=>{assert.deepEqual([...p.permissions],['history']);requests++;historyGranted=true;return true},
 onRemoved:{addListener:f=>callbacks.add(f),removeListener:f=>callbacks.delete(f)}
},topSites:{get:async()=>[{url:'https://youtube.com/watch?v=private'}]}};
Object.defineProperty(w.chrome,'history',{get(){return historyGranted?privilegedHistory:undefined}});
w.fetch=()=>{throw Error('Quick Links must not use the network')};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
(async()=>{
 await wait();const get=()=>d.querySelector('.quick-sites'),hit=async label=>{const b=[...get().querySelectorAll('button')].find(x=>x.textContent===label);assert.ok(b,label);b.click();await wait()};
 assert.match(get().textContent,/top sites are already in Favorites/);
 assert.equal(hReads,0);
 await hit('Find more visited sites');assert.equal(hReads,1);assert.equal(requests,1);
 assert.deepEqual([...get().querySelectorAll('a')].map(x=>x.href),['https://example.net/','https://www.kaggle.com/']);
 assert.doesNotMatch(get().textContent,/PRIVATE NAME|YouTube|secret/);
 assert.ok(![...Object.keys(w.localStorage)].map(k=>w.localStorage.getItem(k)).join().includes('private/path'));
 await hit('Stop using browsing history');assert.equal(get().querySelectorAll('a').length,0);
 await hit('Find more visited sites');for(const f of callbacks)f({permissions:['history']});await wait();
 assert.equal(get().querySelectorAll('a').length,0);assert.equal(w.localStorage.getItem('groovy.quick-links.more.v1'),null);
 console.log('PASS Quick Links overlap fallback, pre-grant button, private origin-only results, opt-out, revoke.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
