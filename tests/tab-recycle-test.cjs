const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('extension/desktop.html','utf8'),js=fs.readFileSync('extension/groovy.js','utf8');
const removed=[],created=[],queries=[],asks=[],sessions={};
const now=Date.now(),h=3600000;
function tab(id,age,extra={}){return {id,windowId:1,active:false,pinned:false,incognito:false,audible:false,groupId:-1,status:'complete',lastAccessed:now-age*h,url:'https://www.site'+id+'.com/episode?keep=exact',title:'Page '+id,...extra}}
const tabs=new Map([
 tab(1,50),tab(2,26),tab(3,22),tab(4,80,{pinned:true}),tab(5,82,{audible:true}),
 tab(6,88,{active:true}),tab(7,90,{incognito:true}),tab(8,99,{groupId:1}),tab(9,99,{lastAccessed:undefined}),
 tab(10,56,{windowId:2}),tab(11,100,{url:'chrome://settings/'}),tab(12,100,{mutedInfo:{reason:'capture'}}),
 tab(13,100,{pendingUrl:'https://pending.org/'}),tab(14,100,{autoDiscardable:false})
].map(t=>[t.id,t]));
let grant=true;
function open(){
 const w=new JSDOM(html,{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
 w.localStorage.setItem('groovy.permission-setup.v1','seen');
 w.chrome={extension:{inIncognitoContext:false},permissions:{contains:async()=>grant,request:async p=>{asks.push(p);return grant}},
  windows:{getCurrent:async()=>({id:1,incognito:false})},
  tabs:{
   query:async spec=>{queries.push(spec);return [...tabs.values()].filter(t=>!spec.currentWindow||t.windowId===1)},
   get:async id=>tabs.get(id),remove:async id=>{removed.push(id);tabs.delete(id)},
   create:async opts=>{created.push({...opts});return {id:999}}
  },
  storage:{session:{get:async key=>({[key]:sessions[key]}),set:async values=>Object.assign(sessions,values)}}};
 w.eval(js);
 const q=s=>d.querySelector(s),tick=()=>new Promise(r=>setTimeout(r,35));
 const hit=async label=>{const x=[...q('.tab-recycle').querySelectorAll('button')].find(n=>n.textContent.trim()===label||n.getAttribute('aria-label')===label);assert.ok(x,label);x.click();await tick()};
 const set=async(label,value,type='input')=>{const el=[...q('.tab-recycle').querySelectorAll('label')].find(x=>x.textContent.includes(label)).querySelector(type==='input'?'input':'select');Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event(type,{bubbles:true}));await tick()};
 const results=()=>[...q('.tab-recycle').querySelectorAll('.tab-recycle-list strong')].map(n=>n.textContent);
 return {w,q,tick,hit,set,results};
}
(async()=>{
 const a=open();let b;
 try{
   await a.tick();assert.ok(a.q('#grid article.tabRecycle'));assert.equal(a.q('.tab-recycle input[type=number]').value,'24');
   assert.equal(asks.length,0);assert.equal(queries.length,0);assert.equal(removed.length,0);
   grant=false;await a.hit('Find idle tabs');assert.match(a.q('.tab-recycle output').textContent,/wasn’t granted/);assert.equal(queries.length,0);
   grant=true;await a.hit('Find idle tabs');assert.deepEqual(a.results(),['Page 1','Page 2']);
   await a.hit('Review and close selected');assert.deepEqual(removed,[]);await a.hit('Cancel');assert.deepEqual(removed,[]);
   await a.set('Idle for','48');await a.hit('Find idle tabs');assert.deepEqual(a.results(),['Page 1']);
   await a.set('Idle for','12');await a.set('Windows','all','change');await a.hit('Find idle tabs');
   assert.deepEqual(a.results(),['Page 10','Page 1','Page 2','Page 3']);
   const row=[...a.q('.tab-recycle').querySelectorAll('li')].find(x=>x.textContent.includes('Page 10'));row.querySelector('input').click();await a.tick();
   await a.hit('Review and close selected');assert.deepEqual(removed,[]);
   tabs.set(2,tab(2,26,{active:true}));await a.hit('Close 3 tabs');
   assert.deepEqual(removed,[1,3]);assert.match(a.q('.tab-recycle output').textContent,/Closed 2 tabs.*Skipped 1/);
   assert.deepEqual(a.results(),['Page 3','Page 1']);
   assert.ok(!JSON.stringify(a.w.localStorage).includes('keep=exact'));
   b=open();await b.tick();await b.hit('Recycle bin (2)');assert.deepEqual(b.results(),['Page 3','Page 1']);
   await b.hit('Reopen Page 1');assert.deepEqual(created,[{url:tab(1,50).url,active:false}]);assert.deepEqual(b.results(),['Page 3']);
   await b.hit('Empty bin');assert.equal(b.results().length,1);
   await b.hit('Confirm empty bin');assert.equal(b.results().length,0);assert.match(b.q('.tab-recycle output').textContent,/No open tabs were closed/);
   console.log('PASS Tab Recycle Bin: 24 hours default, adjustable scope and age, protected tabs, no early closes, stale recheck, session bin and reopen.');
 }finally{a.w.close();b?.w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
