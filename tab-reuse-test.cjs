const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const D=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}),w=D.window,d=w.document;
const q=s=>d.querySelector(s),tick=()=>new Promise(r=>setTimeout(r,35));
const query=[],created=[],selected=[],focused=[],requested=[];
let granted=true,privateWindow=false,stale=false;
const yt='https://www.youtube.com/',query1='https://www.google.com/search?q=first';
w.localStorage.setItem('groovy.pins.v1',JSON.stringify([['YouTube',yt]]));
const tab=(id,url,rest={})=>({id,url,windowId:2,incognito:false,...rest});
let tabs=[tab(1,yt),tab(2,yt,{incognito:true,windowId:3,lastAccessed:99}),tab(3,query1),tab(4,'https://site.example/one#part'),tab(5,'https://old.example/',{pendingUrl:'https://pending.example/'}),tab(6,'https://elsewhere.example/',{pendingUrl:'https://different.example/'})];
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.chrome={extension:{get inIncognitoContext(){return privateWindow}},permissions:{contains:async spec=>spec.permissions.includes('tabs')&&granted,request:async spec=>{requested.push(spec);return false}},
 windows:{getCurrent:async()=>({id:privateWindow?3:1,incognito:privateWindow}),update:async(id,options)=>{assert.equal(options.focused,true);focused.push(id)}},
 tabs:{query:async spec=>{query.push(spec);return tabs},update:async(id,options)=>{if(stale)throw Error('Closed tab');assert.equal(options.active,true);selected.push(id)},
 create:async({url,active})=>{created.push({url,active});return {id:88}}}};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
function click(el,options={}){return el.dispatchEvent(new w.MouseEvent('click',{button:0,bubbles:true,cancelable:true,...options}))}
function link(href){
 const a=d.createElement('a');a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='External link';d.body.append(a);return a;
}
async function search(text){
 const form=q('form.command-search'),input=form.querySelector('input[type="search"],input:not([type])');
 Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(input,text);
 input.dispatchEvent(new w.Event('input',{bubbles:true}));await tick();
 form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();
}
(async()=>{
 await tick();
 const baseQueries=query.length;
 const favorite=q('a.favorite-tile[href="'+yt+'"]');
 assert.ok(favorite);
 assert.equal(click(favorite),false);await tick();
 assert.equal(query.length,baseQueries+1);assert.deepEqual(selected,[1]);assert.deepEqual(focused,[2]);assert.equal(created.length,0);
 await search('first');assert.deepEqual(selected,[1,3]);assert.equal(created.length,0);
 await search('second');assert.deepEqual(created.at(-1),{url:'https://www.google.com/search?q=second',active:true});
 click(link('https://site.example/one#other'));await tick();assert.equal(created.at(-1).url,'https://site.example/one#other');
 click(link('https://site.example/one#part'));await tick();assert.equal(selected.at(-1),4);
 click(link('https://pending.example/'));await tick();assert.equal(selected.at(-1),5);
 click(link('https://elsewhere.example/'));await tick();assert.equal(created.at(-1).url,'https://elsewhere.example/');
 privateWindow=true;click(favorite);await tick();assert.equal(selected.at(-1),2);assert.equal(focused.at(-1),3);
 privateWindow=false;granted=false;
 const before=query.length;click(favorite);await tick();assert.equal(created.at(-1).url,yt);assert.equal(query.length,before);assert.equal(requested.length,0);
 granted=true;
 const ext=link(yt),modified=w.MouseEvent;
 const ev=new modified('click',{button:0,bubbles:true,cancelable:true,ctrlKey:true});ext.addEventListener('click',()=>w.setTimeout(()=>{},0),{once:true});ext.dispatchEvent(ev);
 assert.equal(ev.defaultPrevented,false);await tick();assert.equal(query.length,before);
 stale=true;click(favorite);await tick();assert.equal(created.at(-1).url,yt);
 stale=false;
 const prior=created.length,other=link('https://no-match.example/');
 click(other);click(other);await tick();assert.equal(created.length,prior+1);
 console.log('PASS local tab reuse: shortcut and search activation, window focus, incognito separation, missing grants, exact URLs, stale tabs, and double clicks.');
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>w.close());
