const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('node:fs');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
const key='groovy.workspace.v2',requests=[],permissions=[];
w.localStorage.setItem(key,JSON.stringify({active:'d',boards:[{id:'d',name:'Desk',widgets:[{id:'x',type:'xDesk',title:'X Desk'},{id:'tic',type:'gameTic',title:'Tic-Tac-Toe'},{id:'echo',type:'gameEcho',title:'Neon Echo'}]}]}));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
w.TextDecoder=TextDecoder;w.Math.random=()=>0;
let allowed=false,wrong=false;
w.chrome={permissions:{contains:async()=>false,request:async p=>{permissions.push(p);return allowed}}};
w.fetch=async(url,options)=>{
 requests.push({url,options});
 return Response.json({author_name:'Creator',html:'<blockquote class="twitter-tweet"><p>Groovy news<br>Second line<img src="https://invalid.test/"><script>window.poison=1</script></p><a href="https://twitter.com/Eyes4AI/status/'+(wrong?'54321':'12345')+'">Now</a></blockquote>'});
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const q=s=>d.querySelector(s), wait=(ms=55)=>new Promise(r=>setTimeout(r,ms));
async function set(el,value){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}));await wait()}
async function hit(label,scope=d){const b=[...scope.querySelectorAll('button')].find(x=>x.textContent.trim()===label||x.getAttribute('aria-label')===label);assert.ok(b,label);b.click();await wait()}
(async()=>{
 await wait();const desk=q('.x-desk');assert.ok(desk);assert.equal(requests.length,0);
 await set(desk.querySelector('input'),'https://x.com.evil.test/person/status/12345');await hit('Preview',desk);
 assert.equal(permissions.length,0);assert.match(desk.querySelector('output').textContent,/specific public post/);
 await set(desk.querySelector('input'),'https://twitter.com/Eyes4AI/status/12345?s=3');await hit('Preview',desk);assert.equal(requests.length,0);assert.match(desk.querySelector('output').textContent,/wasn’t granted/);
 allowed=true;wrong=true;await hit('Preview',desk);assert.match(desk.querySelector('output').textContent,/exact post/);
 wrong=false;await hit('Preview',desk);
 assert.equal(new URL(requests.at(-1).url).origin,'https://publish.x.com');
 assert.equal(new URL(requests.at(-1).url).searchParams.get('url'),'https://x.com/Eyes4AI/status/12345');
 assert.equal(requests.at(-1).options.credentials,'omit');
 assert.equal(permissions.at(-1).origins[0],'https://publish.x.com/*');
 assert.equal(desk.querySelector('.x-post-card p').textContent,'Groovy news\nSecond line');
 assert.equal(desk.querySelector('.x-post-card img'),null);assert.equal(w.poison,undefined);
 await hit('Save link',desk);assert.match(desk.querySelector('.x-saved').textContent,/1\/8/);
 await hit('Draft',desk);await set(desk.querySelector('textarea'),'New Groovy demo & notes.');
 assert.equal(new URL(desk.querySelector('a').href).searchParams.get('text'),'New Groovy demo & notes.');
 assert.equal(requests.length,2);
 assert.equal(JSON.parse(w.localStorage.getItem(key)).boards[0].widgets.find(x=>x.id==='x').body,'New Groovy demo & notes.');
 const tic=q('[aria-label="Tic-tac-toe"]');await hit('Square 1: empty',tic);assert.match(tic.querySelector('.ttt-board').textContent,/X.*O/);await hit('2 players',tic);
 for(const n of [1,4,2,5,3])await hit('Square '+n+': empty',tic);
 assert.match(tic.querySelector('output').textContent,/X wins/);
 const echo=q('[aria-label="Neon Echo"]');await hit('Start',echo);await wait(1300);
 assert.match(echo.querySelector('output').textContent,/Your turn/);await hit('Cyan',echo);assert.equal(w.localStorage.getItem('groovy-neon-echo-best'),'1');
 console.log('PASS X Desk: explicit public preview, inert content, canonical links, saved drafts, no sending; offline Tic-Tac-Toe and Neon Echo.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
