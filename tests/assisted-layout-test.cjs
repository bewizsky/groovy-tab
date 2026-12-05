const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const shape=(x,y,width=40,height=40)=>({x,y,width,height});
const overlaps=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
(async()=>{
 const {assistedDrop,makeRoomDrop}=await import('../src/assisted-layout.mjs');
 const group=new Set(['a','g']),boxes=new Map([['a',shape(0,0)],['g',shape(0,65)],['b',shape(80,0)],['c',shape(80,65)]]);
 assert.deepEqual(assistedDrop(group,boxes,12,-5),{x:12,y:-5,status:'free'});
 assert.deepEqual(assistedDrop(group,boxes,80,0),{x:32,y:0,status:'adjusted'});
 assert.deepEqual(assistedDrop(group,boxes,80,0,20),{x:0,y:0,status:'blocked'});
 const crowded=new Map([...boxes,['unaffected',shape(140,0)]]);
 const made=makeRoomDrop(group,crowded,80,0);
 assert.deepEqual([made.x,made.y,made.status],[80,0,'reflowed']);
 assert.deepEqual([...made.moved.keys()],['b','c']);
 const after=[...crowded].map(([id,rect])=>made.moved.get(id)||{...rect,x:rect.x+(group.has(id)?80:0)});
 for(const [i,a] of after.entries())for(const b of after.slice(i+1))assert.equal(overlaps(a,b),false,'no dropped or displaced widget intersects another');
 assert.equal(makeRoomDrop(group,crowded,80,0,20).status,'blocked');
 // Compare to an integer brute-force oracle on small deterministic layouts.
 let seed=8276;
 const rnd=n=>((seed=(seed*1664525+1013904223)>>>0)%n);
 for(let run=0;run<60;run++){
  const x=10+rnd(8),y=10+rnd(8),radius=26,a=shape(0,0,6,6);
  const others=Array.from({length:4},()=>shape(rnd(34),rnd(34),2+rnd(10),2+rnd(10)));
  const out=assistedDrop(new Set(['a']),new Map([['a',a],...others.map((b,i)=>['b'+i,b])]),x,y,radius);
  if(!others.some(b=>overlaps({...a,x,y},b))){assert.deepEqual(out,{x,y,status:'free'});continue}
  const padded=others.map(({x,y,width,height})=>shape(x-8,y-8,width+16,height+16));
  let best=Infinity;
  for(let u=x-radius;u<=x+radius;u++)for(let v=y-radius;v<=y+radius;v++){
   const cost=(u-x)**2+(v-y)**2;
   if(cost<=radius**2&&cost<best&&!padded.some(b=>overlaps({...a,x:u,y:v},b)))best=cost;
  }
  if(best===Infinity)assert.equal(out.status,'blocked');else assert.equal((out.x-x)**2+(out.y-y)**2,best);
 }
 const html=fs.readFileSync('extension/desktop.html','utf8'),bundle=fs.readFileSync('extension/groovy.js','utf8');
 const {window:w}=new JSDOM(html,{url:'https://groovy.test',runScripts:'outside-only'}),d=w.document;
 try{
  const key='groovy.workspace.v2',q=s=>d.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,28));
  w.localStorage.setItem('groovy.permission-setup.v1','seen');
  const initial={active:'one',boards:[{id:'one',name:'Board',widgets:[
    {id:'first',type:'note',title:'First',nodeX:2000,nodeY:1200,nodeWidth:200,nodeHeight:155},
    {id:'second',type:'note',title:'Second',body:'Keep this note',nodeX:2300,nodeY:1200,nodeWidth:200,nodeHeight:155},
    {id:'third',type:'note',title:'Third',nodeX:2508,nodeY:1200,nodeWidth:200,nodeHeight:155}
  ]}]};
  w.localStorage.setItem(key,JSON.stringify(initial));w.chrome={permissions:{contains:async()=>false}};
  w.requestAnimationFrame=fn=>w.setTimeout(fn,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
  w.HTMLElement.prototype.setPointerCapture=()=>{};
  Object.defineProperties(w.HTMLElement.prototype,{clientWidth:{get(){return this.matches('.node-viewport')?1440:0}},clientHeight:{get(){return this.matches('.node-viewport')?900:0}}});
  w.eval(bundle);await wait();
  const saved=()=>JSON.parse(w.localStorage.getItem(key)).boards[0];
  const first=()=>saved().widgets[0],second=()=>saved().widgets[1];
  const toggle=()=>[...d.querySelectorAll('button')].find(b=>b.textContent==='Avoid overlap on drop');
  const zoom=()=> Number(q('#grid').style.transform.match(/scale\(([^)]+)\)/)[1]);
  async function drag(dx,dy,altKey=false,inspect){
   const handle=q('article[data-id="first"] .draggable-title'),s=zoom();
   handle.dispatchEvent(new w.MouseEvent('pointerdown',{button:0,clientX:800,clientY:400,bubbles:true,cancelable:true}));
   const event={clientX:800+dx*s,clientY:400+dy*s,altKey};
   handle.onpointermove(event);await wait();if(inspect)inspect();handle.onpointerup(event);await wait();
  }
  q('[aria-label="Canvas controls"]').click();await wait();
  assert.equal(toggle().getAttribute('aria-pressed'),'false');
  // The same opt-in is visible without opening Canvas controls after entering Arrange.
  q('[aria-label="Close canvas controls"]').click();
  q('[aria-label="Arrange"]').click();await wait();
  const quick=()=>q('.canvas-placement-tools button');
  assert.equal(quick().textContent,'Smart placement: Off');
  const hint=()=>q('.canvas-placement-hint'),ghost=()=>q('.canvas-placement-ghost');
  await drag(300,0,false,()=>{assert.match(hint().textContent,/Turn on Smart placement/);assert.equal(ghost(),null)});
  await drag(-300,0);
  quick().click();await wait();assert.equal(toggle().getAttribute('aria-pressed'),'true');
  assert.equal(quick().textContent,'Smart placement: On');
  await drag(300,0,false,()=>{
   assert.equal(hint().hidden,false);assert.match(hint().textContent,/Suggested spot/);
   assert.equal(ghost().style.left,'2300px');assert.equal(ghost().style.top,'1037px');
   assert.equal(first().nodeX,2000,'preview must not commit the coordinates');
  });
  assert.equal(ghost(),null);assert.equal(hint().hidden,true);
  assert.equal(first().nodeX,2300);assert.equal(first().nodeY,1037);assert.equal(first().nodeWidth,200);assert.equal(second().nodeY,1200);
  [...d.querySelectorAll('button')].find(b=>b.textContent==='Undo assisted move').click();await wait();
  assert.deepEqual([first().nodeX,first().nodeY],[2000,1200]);
  await drag(300,0,true,()=>{assert.equal(ghost(),null);assert.equal(hint().hidden,true)});assert.deepEqual([first().nodeX,first().nodeY],[2300,1200]);
  quick().click();await wait();assert.equal(saved().assistedPlacement,false);assert.equal(toggle().getAttribute('aria-pressed'),'false');
  await drag(20,0);assert.deepEqual([first().nodeX,first().nodeY],[2320,1200]);
  function keydown(key,mods={},target=d.body){
   const event=new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...mods});target.dispatchEvent(event);return event;
  }
  assert.equal(keydown('z',{ctrlKey:true}).defaultPrevented,true);await wait();assert.equal(first().nodeX,2300);
  assert.equal(keydown('z',{ctrlKey:true}).defaultPrevented,false,'no Groovy action means native undo remains unclaimed');
  await drag(-300,0);
  quick().click();await wait();q('.canvas-placement-tools button[title^="Move only"]').click();await wait();
  await drag(300,0,false,()=>{
   assert.match(hint().textContent,/Make room/);
   assert.equal(ghost().dataset.nodeId,'second');assert.ok(ghost().classList.contains('canvas-placement-neighbor'));
   assert.equal(second().nodeY,1200,'neighbors should not persist before drop');
  });
  assert.deepEqual([first().nodeX,first().nodeY],[2300,1200]);
  assert.deepEqual([second().nodeX,second().nodeY,second().nodeWidth,second().nodeHeight],[2300,1037,200,155]);
  assert.deepEqual([saved().widgets[2].nodeX,saved().widgets[2].nodeY],[2508,1200]);
  const typing=q('textarea[aria-label="First"]');
  assert.equal(keydown('z',{ctrlKey:true},typing).defaultPrevented,false);assert.equal(second().nodeY,1037);
  assert.equal(keydown('z',{metaKey:true}).defaultPrevented,true);await wait();
  assert.deepEqual([first().nodeX,first().nodeY,second().nodeX,second().nodeY],[2000,1200,2300,1200]);
  keydown('a',{ctrlKey:true});await wait();
  const beforeDelete=saved().widgets;
  assert.equal(keydown('Delete',{},typing).defaultPrevented,false);assert.equal(saved().widgets.length,3);
  assert.equal(keydown('Delete').defaultPrevented,true);await wait();assert.equal(saved().widgets.length,0);
  assert.ok(q('article[data-id="ui-search"]'),'built-in tools are not keyboard-deleted');
  assert.equal(keydown('z',{ctrlKey:true}).defaultPrevented,true);await wait();assert.deepEqual(saved().widgets,beforeDelete);
  w.dispatchEvent(new w.CustomEvent('groovy:delete-canvas-node',{detail:'second'}));await wait();
  assert.deepEqual(saved().widgets.map(w=>w.id),['first','third']);
  keydown('z',{ctrlKey:true});await wait();assert.deepEqual(saved().widgets,beforeDelete);
 }finally{w.close()}
 console.log('PASS nearest spot, Make room, bounded fallback, preview, Alt, freeform/assisted undo, and keyboard or click deletion undo.');
})().catch(e=>{console.error(e);process.exitCode=1});
