const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const load=name=>fs.readFileSync('extension/'+name,'utf8');
const tick=()=>new Promise(resolve=>setTimeout(resolve,30));
function start(saved){
 const w=new JSDOM(load('desktop.html'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
 if(saved)w.localStorage.setItem('groovy.workspace.v2',saved);
 w.localStorage.setItem('groovy.permission-setup.v1','seen');
 w.localStorage.setItem('groovy.engine.v1','Ecosia');
 w.requestAnimationFrame=fn=>w.setTimeout(fn,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
 w.HTMLElement.prototype.setPointerCapture=()=>{};
 Object.defineProperties(w.HTMLElement.prototype,{
  clientWidth:{get(){return this.matches('.node-viewport')?1440:0}},
  clientHeight:{get(){return this.matches('.node-viewport')?900:0}}
 });
 w.chrome={permissions:{contains:async()=>false}};w.eval(load('groovy.js'));
 return {w,d};
}
(async()=>{
 const {w,d}=start(),q=sel=>d.querySelector(sel);
 let reload;
 const css=load('desktop.css');
 assert.match(css,/websearch>\.tilebody :is\(\.search-widget,\.launchline,\.engine-search\)\{height:100%;min-height:0\}/);
 assert.match(css,/websearch>button\.search-resize-grip\{\s*right:8px;bottom:5px;width:30px;height:30px/);
 const board=()=>JSON.parse(w.localStorage.getItem('groovy.workspace.v2')).boards[0];
 const grip=()=>q('article.websearch button.search-resize-grip'),search=()=>q('article.websearch');
 const size=()=>[parseFloat(search().style.width),parseFloat(search().style.height)];
 try{
  for(let i=0;i<12&&!grip();i++)await tick();
  assert.equal(search().querySelector('form').dataset.searchEngine,'ecosia');
  assert.ok(grip());assert.equal(grip().type,'button');assert.equal(grip().getAttribute('aria-label'),'Resize Web search');
  assert.ok(!q('article.favorite .resize-drag'),'shortcuts still resize only in Arrange');
  const old=size();
  function gesture(dx,dy,commit){
   const handle=grip(),zoom=Number(q('#grid').style.transform.match(/scale\(([^)]+)\)/)[1]);
   handle.dispatchEvent(new w.MouseEvent('pointerdown',{button:0,clientX:800,clientY:400,bubbles:true,cancelable:true}));
   const next={clientX:800+dx*zoom,clientY:400+dy*zoom};
   handle.onpointermove(next);
   return ()=>handle[commit?'onpointerup':'onpointercancel'](next);
  }
  let finish=gesture(70,24,false);
  assert.deepEqual(size(),[old[0]+70,old[1]+24]);
  assert.equal(board().canvasPositions?.['ui-search']?.nodeHeight,undefined);
  finish();assert.deepEqual(size(),old);
  finish=gesture(86,26,true);finish();await tick();
  assert.deepEqual(size(),[old[0]+86,old[1]+26]);
  const geometry=()=>board().canvasPositions['ui-search'];
  assert.deepEqual([geometry().nodeWidth,geometry().nodeHeight],size());
  const key=(code,shiftKey=false)=>grip().dispatchEvent(new w.KeyboardEvent('keydown',{key:code,shiftKey,bubbles:true,cancelable:true}));
  key('ArrowRight');await tick();assert.equal(geometry().nodeWidth,old[0]+92);
  key('ArrowDown',true);await tick();assert.equal(geometry().nodeHeight,old[1]+50);
  assert.equal(d.activeElement,grip(),'rebuilt grip keeps keyboard focus');
  finish=gesture(-1000,-1000,true);finish();await tick();
  assert.deepEqual([geometry().nodeWidth,geometry().nodeHeight],[245,65]);
  reload=start(w.localStorage.getItem('groovy.workspace.v2'));
  for(let i=0;i<12&&!reload.d.querySelector('article.websearch');i++)await tick();
  assert.equal(reload.d.querySelector('article.websearch').style.height,'65px');
  q('[aria-label="Arrange"]').click();await tick();
  assert.ok(q('article.favorite .resize-drag'));assert.ok(grip());
  q('button[aria-label="More tools"]').click();await tick();const lock=[...d.querySelectorAll('.secondary-rail-panel button')].find(x=>x.textContent.trim()==='Lock layout');assert.ok(lock);lock.click();await tick();
  assert.equal(grip(),null);assert.equal(q('article.favorite .resize-drag'),null);
  assert.deepEqual(size(),[245,65]);
  console.log('PASS attached search resize styling, preview and cancel, pointer and keyboard persistence, min size, reload and layout lock.');
 }finally{w.close();reload?.w.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
