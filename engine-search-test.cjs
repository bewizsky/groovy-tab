const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const manifest=JSON.parse(fs.readFileSync('extension/manifest.json','utf8'));
const shell=fs.readFileSync('extension/desktop.html','utf8'),js=fs.readFileSync('extension/groovy.js','utf8');
const tick=()=>new Promise(r=>setTimeout(r,26));
function start(engine){
 const w=new JSDOM(shell,{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document,visits=[],browser=[];
 w.localStorage.setItem('groovy.permission-setup.v1','seen');
 if(engine)w.localStorage.setItem('groovy.engine.v1',engine);
 w.fetch=()=>{throw Error('Selecting an engine must not make a network request')};
 w.open=(url,target,features)=>visits.push([url,target,features]);
 w.chrome={search:{query:async p=>browser.push(p)}};
 w.eval(js);
 return {w,d,visits,browser};
}
(async()=>{
 assert.match(manifest.version,/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){0,3}$/);
 for(const id of ['google','duckduckgo','brave'])assert.ok(fs.existsSync('extension/site-icons/'+id+'.svg'));
 const css=fs.readFileSync('extension/search-engine.css','utf8');
 for(const id of ['google','duckduckgo','bing','brave','ecosia'])assert.match(css,new RegExp('data-search-engine='+id));
 const {w,d,visits,browser}=start();
 const preserved=start('DuckDuckGo'),form=d.querySelector('.engine-search'),picker=form.querySelector('.engine-search-picker'),field=form.querySelector('input');
 const change=(node,value)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node),'value').set.call(node,value);node.dispatchEvent(new w.Event('input',{bubbles:true}))};
 try{
  assert.equal(picker.getAttribute('aria-label'),'Search engine: Google');assert.equal(form.dataset.searchEngine,'google');
  assert.equal(preserved.d.querySelector('.engine-search').dataset.searchEngine,'duckduckgo','a saved choice wins');
  assert.equal(field.placeholder,'Search Google…');assert.equal(w.localStorage.getItem('groovy.engine.v1'),null);
  assert.equal(form.querySelector('.engine-search-brand strong').textContent,'Google');
  assert.equal(picker,form.firstElementChild,'engine picker is the left provider chip');
  assert.equal(picker.type,'button');
  const key=(node,k,shiftKey=false)=>node.dispatchEvent(new w.KeyboardEvent('keydown',{key:k,shiftKey,bubbles:true,cancelable:true}));
  const options=()=>[...d.querySelectorAll('[role=menuitemradio]')];
  key(picker,'ArrowDown');await tick();
  assert.equal(options().length,6);assert.equal(d.activeElement,options()[0]);
  assert.ok(options().every(item=>item.querySelector('.groovy-engine-option-logo img,.groovy-engine-option-logo svg')));
  key(d.activeElement,'End');assert.equal(d.activeElement,options().at(-1));
  key(d.activeElement,'ArrowDown');assert.equal(d.activeElement,options()[0]);
  key(d.activeElement,'Escape');await tick();assert.equal(d.activeElement,picker);assert.equal(options().length,0);
  picker.click();await tick();key(d.activeElement,'Tab');await tick();assert.equal(d.activeElement,field);
  const select=async name=>{picker.click();await tick();const choice=options().find(o=>o.children[1].textContent===name);assert.ok(choice,name);choice.click();await tick();};
  assert.equal(form.lastElementChild.getAttribute('aria-label'),'Search');
  assert.equal(form.querySelector('button[type=submit]').className,'engine-search-submit');
  assert.doesNotMatch(form.textContent,/Engine\s*$/,'there is no duplicate Engine label on the right');
  change(field,'art & motion');await tick();
  for(const [name,id,host] of [['Google','google','www.google.com'],['DuckDuckGo','duckduckgo','duckduckgo.com'],['Bing','bing','www.bing.com'],['Brave','brave','search.brave.com'],['Ecosia','ecosia','www.ecosia.org']]){
   await select(name);
   assert.equal(form.dataset.searchEngine,id);assert.equal(form.querySelector('.engine-search-brand strong').textContent,name);
   assert.equal(field.placeholder,'Search '+name+'…');assert.equal(field.value,'art & motion');
   assert.equal(visits.length,['google','duckduckgo','bing','brave','ecosia'].indexOf(id),'selection does not submit a query');
   form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();
   const [url,target,features]=visits.at(-1);assert.equal(new URL(url).hostname,host);assert.equal(new URL(url).searchParams.get('q'),'art & motion');assert.equal(target,'_blank');assert.equal(features,'noopener,noreferrer');
  }
  await select('Browser default');assert.equal(form.dataset.searchEngine,'browser');
  form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();
  assert.deepEqual(JSON.parse(JSON.stringify(browser[0])),{text:'art & motion',disposition:'NEW_TAB'});
  d.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'/',bubbles:true}));assert.equal(d.activeElement,field);
  console.log('PASS Google first-use default, saved engine, live engine theme, accessible search, and exact submitted destinations.');
 }finally{w.close();preserved.w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
