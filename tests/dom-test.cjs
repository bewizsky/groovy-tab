// Install jsdom as a development-only dependency to run: node tests/dom-test.cjs
const {JSDOM}=require('jsdom');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ext=path.join(path.dirname(__dirname),'extension'),read=name=>fs.readFileSync(path.join(ext,name),'utf8');
const html=read(JSON.parse(read('manifest.json')).chrome_url_overrides.newtab);
const dom=new JSDOM(html,{url:'https://bewiz.test',runScripts:'outside-only'});
const win=dom.window,d=win.document,requests=[],grants=[];
let allow=true;
win.HTMLDialogElement.prototype.showModal=function(){this.open=true};
win.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
win.chrome={permissions:{request:async q=>{grants.push(q.origins[0]);return allow}}};
win.TextDecoder=TextDecoder;
win.fetch=async (url,opts)=>{requests.push({url,opts});return Response.json(opts.method?{choices:[{message:{content:'Test reply'}}]}:{nested:{status:47}})};
Object.defineProperties(win.HTMLElement.prototype,{clientWidth:{get(){return this.matches('.node-viewport')?1030:0}},clientHeight:{get(){return this.matches('.node-viewport')?560:0}}});
win.eval(read('groovy.js'));
const button=(text)=>[...d.querySelectorAll('button')].find(b=>b.textContent===text);
const field=(text)=>d.getElementById([...d.querySelectorAll('label')].find(l=>l.textContent.startsWith(text)).htmlFor);
const set=(label,value)=>{const n=field(label);n.value=value;n.dispatchEvent(new win.Event('input'))};
const click=text=>button(text).click();
const tick=()=>new Promise(r=>setTimeout(r,12));
(async()=>{
assert.equal(d.querySelectorAll('article').length,7);
assert.equal(requests.length,0);
assert.equal(d.querySelectorAll('.resize-drag').length,0);d.querySelector('[aria-label="Configure Groovy Tab"]').click();click('Edit layout');await tick();
win.requestAnimationFrame=fn=>win.setTimeout(fn,0);win.cancelAnimationFrame=id=>win.clearTimeout(id);
win.HTMLElement.prototype.setPointerCapture=()=>{};
const tiles=[...d.querySelectorAll('article')],grip=tiles[0].querySelector('.draggable-title');
const startX=parseFloat(tiles[0].style.left), startY=parseFloat(tiles[0].style.top);
const other=[tiles[1].style.left,tiles[1].style.top];
function pointer(node,type,x,y){node.dispatchEvent(new win.MouseEvent(type,{button:0,clientX:x,clientY:y,bubbles:true}))}
pointer(grip,'pointerdown',20,20);grip.onpointermove({clientX:50,clientY:62});await tick();
assert.match(tiles[0].style.transform,/30px, *42px/);grip.onpointerup({clientX:50,clientY:62});
assert.equal(parseFloat(tiles[0].style.left),startX+30);assert.equal(parseFloat(tiles[0].style.top),startY+42);
assert.deepEqual([tiles[1].style.left,tiles[1].style.top],other);
const storageKey='groovy.workspace.v2';
const saved=JSON.parse(win.localStorage.getItem(storageKey));
assert.equal(saved.boards[0].widgets[0].nodeX,startX+30);
assert.equal(saved.boards[0].widgets[0].nodeY,startY+42);
grip.dispatchEvent(new win.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
assert.equal(parseFloat(tiles[0].style.left),startX+22);
pointer(grip,'pointerdown',40,40);grip.onpointermove({clientX:52,clientY:59});grip.onpointercancel();
assert.equal(parseFloat(tiles[0].style.left),startX+22);assert.equal(tiles[0].style.transform,'');
d.querySelector('[aria-label="Zoom out"]').click();await tick();
assert.equal(d.querySelector('[aria-label="Canvas zoom"]').textContent,'80%');
pointer(grip,'pointerdown',40,40);grip.onpointermove({clientX:56,clientY:48});grip.onpointerup({clientX:56,clientY:48});
assert.equal(parseFloat(tiles[0].style.left),startX+42);
const surface=d.querySelector('.node-viewport'),world=d.querySelector('#grid'),camera=world.style.transform;
pointer(surface,'pointerdown',20,20);surface.onpointermove({clientX:35,clientY:65});surface.onpointerup({clientX:35,clientY:65});
assert.notEqual(world.style.transform,camera);click('Fit all');await tick();
assert.equal(parseFloat(tiles[0].style.left),startX+42);
const handle=d.querySelector('.resize-drag'), card=handle.closest('article'),height=parseFloat(card.style.height);
handle.onpointerdown({clientX:0,clientY:0,pointerId:1});handle.onpointermove({clientX:48,clientY:47});assert.equal(parseFloat(card.style.height),height+47);handle.onpointerup({clientX:48,clientY:47});
assert.equal(JSON.parse(win.localStorage.getItem(storageKey)).boards[0].widgets[0].nodeHeight,height+47);
assert.equal(d.querySelectorAll('article .resize').length,7);
assert.equal(d.querySelector('.ai-launcher').getAttribute('aria-expanded'),'false'); assert.ok(d.querySelector('.assistant').hasAttribute('inert')); d.querySelector('.ai-launcher').click(); await tick(); assert.ok(!d.querySelector('.assistant').hasAttribute('inert')); assert.ok(button('Connect an LLM ↗'));
d.querySelector('[aria-label="Configure Groovy Tab"]').click();set('Theme','Light');field('Theme').dispatchEvent(new win.Event('change'));set('Workspace accent','Lilac');field('Workspace accent').dispatchEvent(new win.Event('change'));click('Background');click('Aurora');d.getElementById('close').click();
assert.equal(d.documentElement.dataset.theme,'Light');assert.equal(JSON.parse(win.localStorage.getItem('groovy.appearance.v1')).accent,'Lilac');
const selectedTile=d.querySelector('article');selectedTile.querySelector('.resize').click();click('Large · 2 × 2');
assert.ok(selectedTile.classList.contains('wide')&&selectedTile.classList.contains('tall'));
selectedTile.querySelector('.cardhead button').click();set('Tile color','Ocean');click('Apply tile color');assert.equal(selectedTile.dataset.color,'Ocean');
click('Create a custom widget');assert.equal(d.querySelector('pre').textContent,'Ready');d.getElementById('close').click();
const firstMonth=d.querySelector('.monthbar h3').textContent;
d.querySelector('[aria-label="Next month"]').click();assert.notEqual(d.querySelector('.monthbar h3').textContent,firstMonth);
d.querySelector('[aria-label="Previous month"]').click();assert.equal(d.querySelector('.monthbar h3').textContent,firstMonth);
assert.equal(button('Refresh weather').disabled,true);
set('City','Tokyo');field('City').dispatchEvent(new win.Event('change'));assert.equal(requests.length,0);
const baseFetch=win.fetch, calls=[];
win.fetch=async(url,opts)=>{calls.push({url,opts});return Response.json(url.includes('open-meteo')?
  {current:{temperature_2m:17,time:1770000000},current_units:{temperature_2m:'°C'}}:
  {error:[],result:{XXBTZUSD:{c:['123.45']},XETHZUSD:{c:['78.90']}}})};
allow=false;click('Refresh weather');await tick();assert.match(d.querySelector('.weather output').textContent,/declined/);assert.equal(calls.length,0);
allow=true;click('Refresh weather');await tick();assert.equal(d.querySelector('.weather .presetvalue').textContent,'17 °C');
assert.match(d.querySelector('article.weather').textContent,/Model time/);assert.equal(grants.at(-1),'https://api.open-meteo.com/*');assert.equal(new URL(calls[0].url).searchParams.get('latitude'),'35.68');
click('Refresh prices');await tick();assert.match(d.querySelector('.market .presetvalue').textContent,/USD/);assert.match(d.querySelector('.market small').textContent,/Observed in tab/);
assert.equal(grants.at(-1),'https://api.kraken.com/*');assert.equal(calls[1].opts.credentials,'omit');assert.equal(calls[1].opts.redirect,'error');
win.fetch=async()=>Response.json({error:['offline']});click('Refresh prices');await tick();assert.match(d.querySelector('.market output').textContent,/retry/);assert.match(d.querySelector('.market .presetvalue').textContent,/123/);
assert.ok(!JSON.stringify(win.localStorage).includes('123.45'));assert.ok(JSON.stringify(win.localStorage).includes('Tokyo'));
win.fetch=baseFetch;
const note=d.querySelector('article textarea');note.value='private';note.dispatchEvent(new win.Event('input'));
d.querySelector('[aria-label="Configure Groovy Tab"]').click();click('Boards');[...d.querySelectorAll('dialog button')].find(b=>b.textContent==='＋ Board').click();set('Board name','Research');click('Create board');
click('＋ Build widget');set('Widget title','Test metric');set('Field path','missing');assert.match(d.querySelector('pre').textContent,/not found/);
set('JSON endpoint','http://127.0.0.1:8765/status');set('Field path','nested.status');
allow=false;click('Preview endpoint');await tick();assert.match(d.querySelector('dialog details output').textContent,/declined/);assert.equal(requests.length,0);
allow=true;click('Preview endpoint');await tick();assert.equal(d.querySelector('pre').textContent,'47');
click('Save widget');assert.equal(d.querySelector('.metric').textContent,'Refresh to load');
allow=false;click('Refresh data');await tick();assert.match(d.querySelector('article output').textContent,/declined/);
allow=true;click('Retry refresh');await tick();assert.equal(d.querySelector('.metric').textContent,'47');assert.equal(grants.at(-1),'http://127.0.0.1:8765/*');
d.querySelector('[aria-label="Edit Test metric"]').click();click('Double width');assert.ok(d.querySelector('article.wide'));
click('＋ Add widget');click('＋ Shortcut');set('Shortcut name','Docs');set('Website URL','https://example.org/');click('Save shortcut');assert.equal(d.querySelector('.shortcutlink').href,'https://example.org/');click('Lock layout');assert.equal(d.querySelectorAll('.resize').length,0);assert.ok(d.getElementById('build').disabled);click('Unlock layout');
click('My desktop');assert.equal(d.querySelector('article textarea').value,'private');assert.equal(parseFloat(d.querySelector('article').style.left),startX+42);
async function input(node,value){
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node),'value').set.call(node,value);
  node.dispatchEvent(new win.Event(node.tagName==='SELECT'?'change':'input',{bubbles:true}));await tick();
}
const opened=[];win.open=(...args)=>opened.push(args);
d.querySelector('[aria-label="Configure Groovy Tab"]').click();click('Shortcuts');click('Edit pins');await tick();click('Add pin');await tick();
await input(d.querySelector('[aria-label="Pin name 7"]'),'Docs');await input(d.querySelector('[aria-label="Pin URL 7"]'),'https://example.org/docs');
click('Save pins');await tick();assert.equal(d.querySelectorAll('.pinrow a').length,7);
await input(d.querySelector('[aria-label="Search engine"]'),'DuckDuckGo');await input(d.querySelector('[aria-label="Search the web"]'),'music theory');d.querySelector('.search').dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));assert.match(opened[0][0],/music(?:%20|\+)theory/);
click('Dashboard controls');await tick();
async function command(str){
  await input(d.querySelector('.dashboard-controls textarea'),str);click('Preview command');await tick();assert.ok(d.querySelector('.proposal'));
}
async function approve(){click('Confirm action');await tick()}
await command('create board Music');assert.equal(d.querySelector('h1').textContent,'My desktop');await approve();
await command('add note');await approve();assert.equal(d.querySelectorAll('article').length,1);
await command('rename Notes to Ideas');await approve();await command('resize Ideas wide');await approve();assert.ok(d.querySelector('article.wide'));
await command('remove Ideas');click('Cancel');await tick();assert.ok(d.querySelector('article'));
await command('remove Ideas');await approve();assert.equal(d.querySelectorAll('article').length,0);
await command('open https://example.org');assert.equal(opened.length,1);await approve();assert.equal(opened[1][0],'https://example.org/');
click('Conversation');await tick();await input(d.querySelector('.assistant select'),'AI provider');
const controls=d.querySelectorAll('.assistant input');
await input(controls[0],'https://model.test/v1/chat/completions');await input(controls[1],'test');await input(controls[2],'temporary-test-token');await input(d.querySelector('.assistant textarea'),'Hello');
click('Send to provider');await tick();assert.match(d.querySelector('.assistant output').textContent,/Test reply/);
assert.deepEqual(JSON.parse(requests.at(-1).opts.body).messages,[{role:'user',content:'Hello'}]);assert.equal(requests.at(-1).opts.credentials,'omit');
assert.equal(grants.at(-1),'https://model.test/*');assert.ok(!JSON.stringify(win.localStorage).includes('temporary-test-token'));assert.equal(requests.at(-1).opts.redirect,'error');
const basicFetch=win.fetch;
function toolResponse(name,args){win.fetch=async()=>Response.json({choices:[{message:{tool_calls:[{type:'function',function:{name,arguments:JSON.stringify(args)}}]}}]})}
assert.equal(JSON.parse(requests.at(-1).opts.body).tools,undefined);
toolResponse('open_page',{url:'https://unrequested.example'});await input(d.querySelector('.chat-conversation textarea'),'No commands please');click('Send to provider');await tick();assert.match(d.querySelector('.assistant output').textContent,/No action was taken/);assert.equal(opened.length,2);
toolResponse('add_widget',{type:'calendar'});await input(d.querySelector('.chat-conversation textarea'),'No changes');click('Send to provider');await tick();assert.ok(!d.querySelector('.proposal'));assert.equal(d.querySelectorAll('article').length,0);
win.fetch=basicFetch;click('Research');
if(!button('Site search')){click('＋ Add widget');await tick()}
click('Site search');click('Choose search site');set('HTTPS search page','https://example.org/find');set('Query parameter','term');click('Save search');
set('Search example.org','two words');const destination=d.querySelector('article.search a');assert.equal(destination.href,'https://example.org/find?term=two+words');assert.equal(opened.length,2);
const realFetch=win.fetch;
for(const [simulate,expected] of [
  [()=>{throw new win.DOMException('deadline','TimeoutError')},/timed out/],
  [()=>new Response('not json'),/invalid JSON/],
  [()=>Response.json({different:1}),/Field not found/],
  [()=>new Response('almost',{status:503}),/HTTP 503/],
  [()=>new Response('x'.repeat(1048577)),/exceeds/]
]){
  win.fetch=simulate;(button('Refresh data')||button('Retry refresh')).click();await tick();
  assert.match(d.querySelector('article output').textContent,expected);
}
const hostile='<img src=x onerror=alert(1)>';
win.fetch=()=>Response.json({nested:{status:hostile}});click('Retry refresh');await tick();assert.equal(d.querySelector('.metric').textContent,hostile);assert.equal(d.querySelectorAll('article img').length,0);assert.ok(!JSON.stringify(win.localStorage).includes(hostile));
win.fetch=realFetch;
d.querySelector('[aria-label="Configure Groovy Tab"]').click();click('Import / Export');click('Open layout transfer');
let exported;win.Blob=Blob;win.URL.createObjectURL=blob=>{exported=blob;return 'blob:local'};win.URL.revokeObjectURL=()=>{};
win.HTMLAnchorElement.prototype.click=()=>{};
click('Download layout');const serialized=JSON.stringify(JSON.parse(await exported.text()));
async function importText(text){
  Object.defineProperty(field('Choose a layout file'),'files',{configurable:true,value:[{size:text.length,text:async()=>text}]});
  click('Import as new board');await tick();
}
for(const privateText of ['Test metric','model.test','example.org','127.0.0.1','nested.status','Research','47'])assert.ok(!serialized.includes(privateText));
for(const invalid of [serialized.replace('"wide":true','"wide":42'),serialized.replace('"type":"custom"','"type":"script"'),serialized.replace('"format":','"token":"bad","format":'),'{','x'.repeat(65537)]){await importText(invalid);assert.ok(d.getElementById('status').textContent);assert.equal(d.querySelector('h1').textContent,'Research')}
await importText(serialized);
assert.equal(d.querySelector('h1').textContent,'Imported layout');assert.equal(d.querySelector('article.custom .metric').textContent,'Ready');
const dom2=new JSDOM(html,{url:'https://bewiz.test',runScripts:'outside-only'});
for(let i=0;i<win.localStorage.length;i++){const k=win.localStorage.key(i);dom2.window.localStorage.setItem(k,win.localStorage.getItem(k))}
dom2.window.eval(read('groovy.js'));assert.equal(dom2.window.document.documentElement.dataset.theme,'Light');assert.equal(dom2.window.document.documentElement.dataset.accent,'Lilac');assert.equal(dom2.window.document.querySelector('h1').textContent,'Imported layout');
[...dom2.window.document.querySelectorAll('nav button')].find(n=>n.textContent==='My desktop').click();assert.equal(dom2.window.document.querySelector('.weather select').value,'Tokyo');assert.match(dom2.window.document.querySelector('.market .presetvalue').textContent,/unavailable/);dom2.window.close();

const legacyDom=new JSDOM(html,{url:'https://legacy.test',runScripts:'outside-only'});
const legacy={boards:[{id:'older',name:'Old board',widgets:[{id:'n',title:'Earlier note',type:'note',body:'Saved text'}]}],active:'older'};
legacyDom.window.localStorage.setItem('bewiz.desktop.v1',JSON.stringify(legacy));legacyDom.window.eval(read('groovy.js'));
assert.equal(legacyDom.window.document.querySelector('article textarea').value,'Saved text');assert.ok(legacyDom.window.document.querySelector('article.classic'));assert.equal(legacyDom.window.localStorage.getItem('bewiz.desktop.v1'),JSON.stringify(legacy));legacyDom.window.close();
for(const width of [390,1440]){
  const viewport=new JSDOM(html,{url:'https://old-pins.test',runScripts:'outside-only'}),v=viewport.window,doc=v.document;
  Object.defineProperty(v,'innerWidth',{value:width});v.localStorage.setItem('groovy.pins.v1',JSON.stringify([['Private','https://private.example/']]));
  v.HTMLDialogElement.prototype.showModal=function(){this.open=true};v.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
  v.eval(read('groovy.js'));const hit=t=>[...doc.querySelectorAll('button')].find(b=>b.textContent===t).click();
  assert.equal(doc.querySelectorAll('.pinrow a').length,1);
  doc.querySelector('[aria-label="Configure Groovy Tab"]').click();hit('Shortcuts');hit('Edit pins');await tick();hit('Add missing starters');await tick();hit('Save pins');await tick();assert.equal(doc.querySelector('.pinrow a').href,'https://private.example/');assert.equal(doc.querySelectorAll('.pinrow a').length,7);
  doc.querySelector('[aria-label="Configure Groovy Tab"]').click();hit('Edit layout');await tick();hit('Lock layout');await tick();assert.equal(doc.querySelectorAll('button.resize').length,0);hit('Unlock layout');await tick();assert.equal(doc.querySelectorAll('button.resize').length,7);
  for(const tile of [...doc.querySelectorAll('article')]){tile.querySelector('button.resize').click();hit('Wide · 2 × 1');assert.ok(tile.classList.contains('wide'))}
  doc.querySelector('.ai-launcher').click();await tick();hit('Connect an LLM ↗');await tick();assert.equal(doc.querySelector('.assistant select').value,'AI provider');assert.ok(doc.querySelector('.assistant input[type=password]'));
  viewport.window.close();
}
console.log('PASS: shipped entry HTML/JS, starter set, notes, boards, builder, mapping error, denied host, mapped GET, sizing, AI POST, local credential handling and idle network silence. Browser APIs and network simulated.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>win.close());
