const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('extension/desktop.html','utf8'),bundle=fs.readFileSync('extension/groovy.js','utf8');
const D=new JSDOM(html,{url:'https://groovy.test',runScripts:'outside-only'}), w=D.window,d=w.document;
let calls=0;w.fetch=()=>{calls++;throw Error('Unwanted network request')};w.alert=()=>{};w.confirm=()=>true;
w.chrome={permissions:{request:async()=>true}};w.TextDecoder=TextDecoder;w.TextEncoder=TextEncoder;
w.requestAnimationFrame=fn=>w.setTimeout(fn,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
w.HTMLElement.prototype.setPointerCapture=()=>{};
Object.defineProperties(w.HTMLElement.prototype,{clientWidth:{get(){return this.matches('.node-viewport')?1440:0}},clientHeight:{get(){return this.matches('.node-viewport')?1000:0}}});
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
w.eval(bundle);
const q=s=>d.querySelector(s),qa=s=>[...d.querySelectorAll(s)],tick=()=>new Promise(r=>setTimeout(r,22));
const press=async name=>{const b=qa('button').find(x=>x.textContent.trim()===name||x.getAttribute('aria-label')===name);assert.ok(b,name);b.click();await tick()};
const mouse=(n,type,x,y,opt={})=>n.dispatchEvent(new w.MouseEvent(type,{button:0,clientX:x,clientY:y,bubbles:true,cancelable:true,...opt}));
const coord=n=>[parseFloat(n.style.left),parseFloat(n.style.top)];
const drag=async(n,x,y,dx,dy)=>{mouse(n,'pointerdown',x,y);n.onpointermove({clientX:x+dx,clientY:y+dy});await tick();n.onpointerup({clientX:x+dx,clientY:y+dy});await tick()};
const drop=async file=>{const e=new w.MouseEvent('drop',{clientX:960,clientY:490,bubbles:true,cancelable:true});Object.defineProperty(e,'dataTransfer',{value:{files:[file]}});q('.node-viewport').dispatchEvent(e);await tick()};
(async()=>{
 assert.ok(q('.full-canvas article.websearch .search')&&q('.full-canvas article.chat .ai-embedded')&&q('.full-canvas article.tabsWork'));
 assert.equal(q('article.clock').dataset.clockFont,'Space Grotesk');
 mouse(q('article.clock'),'contextmenu',200,220,{button:2});await tick();
 const font=[...q('dialog').querySelectorAll('label')].find(l=>l.textContent==='Clock font');d.getElementById(font.htmlFor).value='Digital Mono';
 await press('Save clock font');assert.equal(q('article.clock').dataset.clockFont,'Digital Mono');
 assert.equal(qa('article.favorite').length,16);assert.equal(q('.ai-launcher'),null);
 assert.ok(!q('article.websearch .cardhead')&&!q('article.favorite .cardhead'));
 assert.equal(qa('article.shopping .service-node').length,1);assert.equal(q('article.shopping').dataset.id,'ui-shopping');assert.equal(q('article.shopping .ebay-wordmark').textContent,'ebay');assert.match(q('article.shopping .ebay-foot').textContent,/Affiliate tracking: coming soon/);
 assert.equal(q('article.weather .weather-art svg').tagName.toLowerCase(),'svg');assert.ok(q('article.weather .weather-landscape svg'));assert.ok(q('article.dailyFocus blockquote'));assert.ok(q('article.dailyFocus figcaption'));await press('Mark complete');assert.equal(q('article.dailyFocus button[aria-pressed]').getAttribute('aria-pressed'),'true');await press('✓ Completed');assert.equal(q('article.clock').style.getPropertyValue('--tile-alpha'),'76%');
 assert.match(q('article.weather .presetvalue').textContent,/^0/);assert.equal(qa('.cloud-chart span').length,12);assert.equal(qa('.market-badge').length,6);
 // Select all via empty-canvas context menu, preserving pairwise spacing.
 mouse(q('.node-viewport'),'contextmenu',200,220,{button:2});await tick();await press('Select all widgets');
 let a=q('article.clock'),b=q('article.websearch');assert.equal(qa('#grid article[data-selected=true]').length,qa('#grid article').length);
 const [x,y]=coord(a),[u,v]=coord(b);
 await drag(a.querySelector('.draggable-title'),100,100,75,43);
 assert.equal(coord(a)[0]-x,coord(b)[0]-u);assert.equal(coord(a)[1]-y,coord(b)[1]-v);
 assert.notDeepEqual(coord(a),[x,y]);
 const saved=JSON.parse(w.localStorage.getItem('groovy.workspace.v2')).boards[0];assert.equal(saved.canvasPositions['ui-search'].nodeX,coord(b)[0]);
 // Use graph coordinates mapped to the current camera to marquee only the clock.
 const surface=q('.node-viewport');const transform=q('#grid').style.transform.match(/translate3d\(\s*([-\d.e+]+)px,\s*([-\d.e+]+)px,\s*0(?:px)?\s*\)\s*scale\(([-\d.e+]+)\)/);assert.ok(transform,q('#grid').style.transform);
 const [tx,ty,z]=transform.slice(1).map(Number), ca=coord(a);
 const sx=tx+(ca[0]+40)*z,sy=ty+(ca[1]+30)*z;
 mouse(surface,'pointerdown',sx,sy,{shiftKey:true});surface.onpointermove({clientX:sx+25,clientY:sy+24});assert.equal(q('.selection-marquee').hidden,false);
 surface.onpointerup({clientX:sx+25,clientY:sy+24});await tick();
 assert.equal(q('.selection-marquee').hidden,true);assert.deepEqual(qa('article[data-selected=true]').map(n=>n.dataset.id),[a.dataset.id]);
 await press('Canvas controls');await press('Box select');assert.ok(q('.box-select-indicator'));
 mouse(surface,'pointerdown',sx,sy);surface.onpointermove({clientX:sx+25,clientY:sy+24});surface.onpointerup({clientX:sx+25,clientY:sy+24});await tick();
 assert.equal(q('.box-select-indicator'),null);assert.equal(q('.node-viewport.select-mode'),null);assert.equal(qa('article[data-selected=true]').length,1);
 await press('Canvas controls');await press('Box select');await press('Cancel Box Select');assert.equal(q('.box-select-indicator'),null);
 await press('Canvas controls');await press('Box select');mouse(surface,'contextmenu',sx,sy,{button:2});await tick();
 assert.equal(q('.box-select-indicator'),null);assert.equal(q('.canvas-menu'),null);
 mouse(surface,'contextmenu',sx,sy,{button:2});await tick();assert.ok(q('.canvas-menu'));
 w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await tick();
 await press('Canvas controls');await press('Box select');
 q('article.websearch input').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await tick();assert.equal(q('.box-select-indicator'),null);

 const favorite=q('article.favorite'),link=favorite.querySelector('a'),original=coord(favorite);
 let suppressed;d.addEventListener('click',e=>{if(e.target===link){suppressed=e.defaultPrevented;e.preventDefault()}});
 await drag(link,200,160,45,25);
 assert.notDeepEqual(coord(favorite),original);
 mouse(link,'click',245,185,{detail:1});assert.equal(suppressed,true);
 mouse(link,'click',245,185,{detail:0});assert.equal(suppressed,false);
 mouse(link,'pointerdown',245,185);link.onpointerup({clientX:245,clientY:185});
 mouse(link,'click',245,185,{detail:1});assert.equal(suppressed,false);
 // Corner handles work in normal browsing, without entering Arrange, and preserve position.
 assert.equal(q('.edit-mode'),null);
 assert.equal(q('article.clock .tile-sizing'),null);
 assert.equal(q('article.favorite button.resize-drag'),null);
 for(const selector of ['article.clock','article.websearch','article.favorite']){
   if(selector==='article.favorite')await press('Arrange');
   const node=q(selector), grip=node.querySelector(':scope > button.resize-drag');
   const position=coord(node),width=parseFloat(node.style.width),height=parseFloat(node.style.height);
   const icon=parseFloat(node.style.getPropertyValue('--launcher-size'));
   assert.ok(grip,selector);
   await drag(grip,200,200,77,59);
   assert.deepEqual(coord(node),position);
   assert.ok(parseFloat(node.style.width)>width&&parseFloat(node.style.height)>height);
   if(selector==='article.favorite'){
     assert.ok(parseFloat(node.style.getPropertyValue('--launcher-size'))>icon);
     const savedFavorite=JSON.parse(w.localStorage.getItem('groovy.workspace.v2')).boards[0].canvasPositions[node.dataset.id];
     assert.equal(savedFavorite.nodeWidth,parseFloat(node.style.width));
   }
 }
 assert.ok(q('.edit-mode'));await press('Done');assert.equal(q('article.favorite button.resize-drag'),null);
 assert.equal(q('article.tasksWork').dataset.nodeTheme,'tasksWork');assert.equal(q('article.chat').dataset.nodeTheme,'chat');
 mouse(q('article.tasksWork'),'contextmenu',240,240,{button:2});await tick();assert.equal(q('#heading').textContent,'Widget settings');q('dialog').close();
 const bar=q('article.websearch form'),oldSearch=coord(q('article.websearch'));
 mouse(bar.querySelector('input'),'pointerdown',230,210);assert.equal(bar.onpointermove,null);
 await drag(bar,230,210,34,18);assert.notDeepEqual(coord(q('article.websearch')),oldSearch);
 await drop({name:'Focus.json',size:75,text:async()=>'{"title":"A local signal","layout":"Text","sample":{"value":"Hello canvas"}}'});
 assert.ok(qa('article.custom').find(n=>n.textContent.includes('Hello canvas')));
 const tiny=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/ax4ZV0AAAAASUVORK5CYII=','base64');await drop({name:'tiny.png',size:tiny.length,arrayBuffer:async()=>Uint8Array.from(tiny).buffer});
 assert.ok(q('article.image img').src.startsWith('data:image/png;base64,'));
 await drop({name:'bad.json',size:75,text:async()=>'{"title":"Not safe","layout":"Text","sample":{"value":1},"endpoint":"https://example.org"}'});
 assert.ok(!qa('article').some(a=>a.querySelector('.cardhead')?.textContent.includes('Not safe')));
 await press('＋ Add widget');assert.ok(!qa('#drawer button').some(b=>/weather readout/i.test(b.textContent)));await press('Data display');await press('Connect output from A local signal');await press('Connect input to Data display');
 assert.equal(q('.signal-display output').textContent,'Hello canvas');assert.equal(qa('.signal-wires path').length,1);
 await press('Disconnect');assert.equal(qa('.signal-wires path').length,0);
 for(const [label,type] of [['Gmail','gmail'],['Google Drive','drive'],['YouTube feed','youtube'],['Facebook','facebook']]){
   await press(label);assert.ok(q('article.'+type+' .service-node'));
 }
 const opened=[];w.open=(url)=>opened.push(new URL(url));
 const setText=(selector,val)=>{
   const x=q(selector);Object.getOwnPropertyDescriptor(Object.getPrototypeOf(x),'value').set.call(x,val);x.dispatchEvent(new w.Event('input',{bubbles:true}));
 };
 setText('article.gmail input[name=to]','me@example.com');
 setText('article.gmail input[name=subject]','Check layout');
 setText('article.gmail textarea','No email actually sent');
 await press('Preview email');assert.equal(opened.length,0);assert.match(q('.service-preview').textContent,/Check layout/);
 await press('Open reviewed draft in Gmail ↗');assert.equal(opened.pop().origin,'https://mail.google.com');
 setText('article.shopping input','USB-C hub');await press('Search eBay');
 const shopping=opened.pop();assert.equal(shopping.searchParams.get('_nkw'),'USB-C hub');assert.deepEqual([...shopping.searchParams.keys()].sort(),['_nkw']);
 await press('Shopping');assert.equal(qa('article.shopping').length,1);assert.notEqual(q('article.shopping').dataset.id,'ui-shopping');
 assert.ok(q('nav.icon-rail[aria-label="Workspace tools"]'));assert.ok(qa('.icon-rail>button svg').length<=6);assert.ok(q('[aria-label="More tools"]'));
 assert.equal(q('#canvas-controls').hidden,true);await press('Canvas controls');assert.equal(q('#canvas-controls').hidden,false);await press('Close canvas controls');
 const amazon=q('article.amazon');assert.ok(amazon);assert.equal(amazon.style.width,'384px');assert.equal(amazon.style.height,'168px');
 assert.match(amazon.textContent,/As an Amazon Associate/);
 const amazonInput=amazon.querySelector('input');amazonInput.value='USB-C hub';amazonInput.dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.equal(opened.length,0);
 await press('Search Amazon (affiliate)');
 const dest=opened.pop();assert.equal(dest.hostname,'www.amazon.com');assert.equal(dest.searchParams.get('k'),'USB-C hub');assert.equal(dest.searchParams.get('tag'),'eyeforai-20');
 await press('Arrange');await press('Lock layout');assert.equal(q('.edit-mode'),null);assert.equal(qa('button.resize-drag').length,0);assert.equal([...qa('#canvas-controls button')].find(b=>b.textContent==='Box select').disabled,true);
 assert.equal(calls,0);
 console.log('PASS full packaged dashboard: utilities, group move and storage, box selection, safe JSON/image drops, wiring, lock, untouched network.');
})().catch(e=>{console.error(e,e.stack);process.exitCode=1}).finally(()=>w.close());
