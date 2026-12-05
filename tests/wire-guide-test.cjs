const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
const key='groovy.workspace.v2',q=s=>d.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,48));
w.localStorage.setItem(key,JSON.stringify({active:'d',boards:[{id:'d',name:'Desk',widgets:[
 {id:'note',type:'note',title:'Scratchpad',body:'Keep this.',nodeX:400,nodeY:180},
 {id:'weather',type:'weather',title:'City Weather',nodeX:30,nodeY:380},
 {id:'clip',type:'clipInbox',title:'Clip Inbox',nodeX:300,nodeY:480},
 {id:'mail',type:'gmail',title:'Gmail',nodeX:800,nodeY:480},
 {id:'drive',type:'drive',title:'Drive',nodeX:900,nodeY:480}
]}]}));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.chrome={permissions:{contains:async()=>false,request:async()=>{throw Error('Wiring requested access');}}};
let network=0;w.fetch=async()=>{network++;throw Error('Unexpected network')};
w.TextDecoder=TextDecoder;w.requestAnimationFrame=cb=>w.setTimeout(cb,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const port=(id,side)=>q('[data-workflow-node="'+id+'"][data-workflow-role="'+side+'"]');
const board=()=>JSON.parse(w.localStorage.getItem(key)).boards[0],edges=()=>board().workflowEdges||[];
const guide=()=>q('[aria-label="Workflow wire guide"]');
const hit=async (title,scope=d)=>{
 const button=[...scope.querySelectorAll('button')].find(x=>x.textContent.trim()===title||x.getAttribute('aria-label')===title||x.querySelector('strong')?.textContent===title);
 assert.ok(button,title);button.click();await wait();
};
const dispatch=(target,type,x,y=150)=>{
 const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,button:0,clientX:x,clientY:y});
 Object.defineProperty(e,'pointerId',{value:1});target.dispatchEvent(e);
};
async function pull(id,side,hit){
 const source=port(id,side);assert.ok(source);
 d.elementFromPoint=()=>hit();
 dispatch(source,'pointerdown',200);await wait();
 assert.ok(guide(),'guidance opens on press');
 dispatch(w,'pointermove',270);await wait();
 assert.ok(q('.workflow-pending-path'));
 dispatch(w,'pointerup',270);await wait();
}
(async()=>{
 await wait();
 port('ui-chat','out').click();await wait();
 assert.equal(port('note','in').dataset.wireFit,'match');
 assert.equal(port('weather','in'),null);
 assert.equal(port('drive','out'),null,'no label-only source');
 assert.match(port('ui-chat','in').getAttribute('aria-description'),/can’t connect to itself/);
 assert.equal(edges().length,0);
 await hit('Suggest a widget',guide());
 assert.match(guide().textContent,/both text and images/);
 assert.equal(board().widgets.length,5);
 await hit('Cancel wiring',guide());assert.equal(guide(),null);
 await pull('ui-chat','out',()=>q('.node-viewport'));
 assert.equal(board().widgets.length,5);
 await hit('Add Result Scratchpad',guide());
 const result=board().widgets.find(w=>w.title==='Result Scratchpad');assert.ok(result);
 assert.deepEqual(edges(),[{from:'ui-chat',to:result.id}]);
 assert.equal(board().widgets.find(w=>w.id==='note').body,'Keep this.');
 await pull('ui-chat','out',()=>port('ui-chat','in'));
 assert.deepEqual(edges(),[{from:'ui-chat',to:result.id}],'bad drop keeps the existing output');
 port('weather','out').click();await wait();
 assert.equal(port('clip','in'),null);
 assert.equal(port('mail','in').dataset.wireFit,'blocked');
 assert.match(port('mail','in').title,/cannot use that output/);
 port('note','in').click();await wait();
 assert.ok(edges().some(e=>e.from==='weather'&&e.to==='note'));
 port('note','out').click();await wait();
 assert.equal(port('note','in').dataset.wireFit,'blocked');
 assert.match(port('note','in').title,/itself/);
 await hit('Cancel wiring',guide());
 await pull(result.id,'in',()=>q('.node-viewport'));
 assert.ok(!edges().some(e=>e.to===result.id),'dragging existing wire out still disconnects');
 assert.match(guide().textContent,/Connect a widget/);
 await hit('Cancel wiring',guide());
 port('ui-chat','in').click();await wait();
 assert.equal(port('clip','out').dataset.wireFit,'match');
 port('clip','out').click();await wait();
 assert.ok(edges().some(e=>e.from==='clip'&&e.to==='ui-chat'),'click can start at the receiving port');
 assert.equal(network,0);
 console.log('PASS wire guide: compatible and blocked hints, keyboard/click and drag, safe suggestions, atomic add, loop rejection, and no network.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
