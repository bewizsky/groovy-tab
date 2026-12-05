const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('extension/desktop.html','utf8'),bundle=fs.readFileSync('extension/groovy.js','utf8');
const manifest=JSON.parse(fs.readFileSync('extension/manifest.json','utf8'));
assert.ok(manifest.permissions.includes('geolocation'));
assert.ok(!manifest.optional_permissions.includes('geolocation'));
const wait=()=>new Promise(ok=>setTimeout(ok,34));
const storeKey='groovy.workspace.v2',noteText='Saved notes stay put';
function open({grant='granted',city,night=false,old=false}={}){
 const w=new JSDOM(html,{url:'https://extension.test',runScripts:'outside-only'}).window,d=w.document;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
 w.localStorage.setItem('groovy.permission-setup.v1','seen');
 if(city!==undefined||old)w.localStorage.setItem(storeKey,JSON.stringify({active:'main',boards:[{id:'main',name:'Saved',widgets:[{id:'weather',type:'weather',title:'City weather',city},{id:'note',type:'note',title:'Scratchpad',nodeWidth:156,nodeHeight:113,body:noteText}]}]}));
 const reads=[];
 w.chrome={permissions:{contains:async()=>false},extension:{inIncognitoContext:night}};
 Object.defineProperty(w.navigator,'permissions',{value:{query:async d=>{assert.equal(d.name,'geolocation');return {state:grant}}}});
 Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition:(success,fail,opts)=>{reads.push({success,fail,opts});}}});
 w.fetch=()=>{throw Error('Location never goes over the network')};
 w.eval(bundle);
 const q=s=>d.querySelector(s),state=()=>JSON.parse(w.localStorage.getItem(storeKey)).boards[0].widgets;
 return {w,d,q,reads,state,value:()=>q('article.weather select').value};
}
const coords={latitude:35.784321,longitude:-78.633443};
(async()=>{
 const fresh=open(),saved=open({city:'London'}),manual=open({old:true}),prompt=open({grant:'prompt'}),privateMode=open({night:true});
 try{
  await wait();assert.equal(fresh.reads.length,1);assert.equal(saved.reads.length,0);assert.equal(prompt.reads.length,0);assert.equal(privateMode.reads.length,0);
  assert.equal(saved.value(),'London');assert.equal(saved.q('article.note').style.width,'156px');assert.equal(saved.q('textarea.note').value,noteText);
  const pad=fresh.q('article.note');assert.ok(parseFloat(pad.style.width)>=280);assert.ok(parseFloat(pad.style.height)>=125);
  fresh.reads[0].success({coords});await wait();assert.equal(fresh.value(),'Raleigh');assert.equal(fresh.q('.nearest-city-badge').textContent,'Nearest');
  const state=fresh.state().find(x=>x.type==='weather');assert.equal(state.city,'Raleigh');assert.equal(state.nearestPicked,true);
  assert.equal(fresh.w.localStorage.getItem(storeKey).includes('35.784321'),false);assert.equal(fresh.w.localStorage.getItem(storeKey).includes('-78.633443'),false);
  const sel=manual.q('article.weather select');sel.value='London';sel.dispatchEvent(new manual.w.Event('change',{bubbles:true}));
  manual.reads[0].success({coords});await wait();assert.equal(manual.value(),'London');assert.equal(manual.q('.nearest-city-badge'),null);
  const btn=[...prompt.d.querySelectorAll('article.weather button')].find(x=>x.textContent==='Use nearest city');assert.ok(btn);btn.click();assert.equal(prompt.reads.length,1);
  prompt.reads[0].fail({code:1});await wait();assert.equal(prompt.value(),'Choose city');assert.match(prompt.q('article.weather output').textContent,/Location unavailable/);
  console.log('PASS nearest city only when empty, manual choice wins, no coordinate persistence, permission refusal, incognito, and new Scratchpad sizing.');
 }finally{for(const x of [fresh,saved,manual,prompt,privateMode])x.w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
