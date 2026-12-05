const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const D=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}),w=D.window,d=w.document;
const key='groovy.workspace.v2',q=s=>d.querySelector(s),tick=()=>new Promise(r=>setTimeout(r,40)),runs=[];
w.localStorage.setItem(key,JSON.stringify({active:'test',boards:[{id:'test',name:'Test',widgets:[
 {id:'note',type:'note',title:'Scratchpad',body:'Mention the demo too.',nodeX:200,nodeY:200,nodeWidth:300,nodeHeight:240},
 {id:'mail',type:'gmail',title:'Gmail',nodeX:780,nodeY:300,nodeWidth:330,nodeHeight:400}
]}]}));
w.localStorage.setItem('groovy.task-shelf.v1.test',JSON.stringify({tasks:[{id:'demo',text:'Prepare the Eyes4AI demo',important:true,plannedDay:'2026-12-04'}]}));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.chrome={permissions:{request:async()=>true,contains:async()=>true}};w.TextDecoder=TextDecoder;
w.requestAnimationFrame=cb=>w.setTimeout(cb,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
w.fetch=async(url,o)=>{
 assert.match(url,/generativelanguage\.googleapis\.com/);
 const p=JSON.parse(o.body);runs.push(p);
 return Response.json({choices:[{message:{content:JSON.stringify({subject:runs.length===1?'Project status':'Second draft',body:'First prepare the Eyes4AI demo.'})}}]});
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const edges=()=>JSON.parse(w.localStorage.getItem(key)).boards[0].workflowEdges||[];
const port=(id,side)=>q('[data-workflow-node="'+id+'"][data-workflow-role="'+side+'"]');
const field=name=>q('article.gmail [name="'+name+'"]');
const event=(target,type,x)=>{
 const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,button:0,clientX:x,clientY:120});
 Object.defineProperty(e,'pointerId',{value:1});target.dispatchEvent(e);
};
async function drag(from,to,cancel=false){
 assert.ok(from);d.elementFromPoint=()=>to;
 event(from,'pointerdown',200);event(w,'pointermove',306);await tick();
 assert.ok(q('.workflow-pending-path'),'the string follows the pointer');
 event(w,cancel?'pointercancel':'pointerup',312);await tick();
 assert.equal(q('.workflow-pending-path'),null);
}
function set(el,value){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}))}
async function hit(label,scope=d){const b=[...scope.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===label||x.textContent.trim()===label);assert.ok(b,label);b.click();await tick()}
(async()=>{
 await tick();
 assert.ok(port('note','out'),'Scratchpad has a port before opening Workflow Mode');
 await drag(port('ui-tasks','out'),port('note','in'));
 await drag(port('note','out'),port('ui-chat','in'));
 await drag(port('ui-chat','out'),port('mail','in'));
 assert.deepEqual(edges(),[{from:'ui-tasks',to:'note'},{from:'note',to:'ui-chat'},{from:'ui-chat',to:'mail'}]);
 assert.match(q('.scratchpad-linked').textContent,/Prepare the Eyes4AI demo/);
 assert.equal(q('textarea[aria-label="Scratchpad"]').value,'Mention the demo too.');
 assert.equal(runs.length,0);
 await drag(port('ui-chat','out'),port('ui-tasks','in'));
 assert.equal(edges().at(-1).to,'mail','cycle rejected without breaking old output');
 await drag(port('mail','in'),q('.node-viewport'),true);
 assert.equal(edges().at(-1).to,'mail','cancelling keeps the original');
 const chat=q('.groovy-chat');
 await hit('Set up AI',chat);await hit('Gemini',chat);
 set(q('.groovy-chat input[type=password]'),'local-test-key');await tick();await hit('Use provider',chat);
 set(q('.workflow-panel input[type=email]'),'keeper@example.com');await tick();
 set(q('.workflow-panel textarea'),'Draft a short update.');await tick();
 await hit('▶ Run');assert.equal(runs.length,1);
 assert.match(runs[0].messages[1].content,/Mention the demo too/);
 assert.match(runs[0].messages[1].content,/Prepare the Eyes4AI demo.*Important.*2026-12-04/);
 assert.equal(field('subject').value,'Project status');assert.equal(field('body').value,'First prepare the Eyes4AI demo.');
 assert.equal(field('to').value,'keeper@example.com');
 assert.doesNotMatch(JSON.stringify(runs[0]),/keeper@example.com/);
 set(q('.workflow-panel input[type=email]'),'');set(q('.workflow-panel textarea'),'To: writer@example.com\nGive them a quick update.');await tick();
 await hit('▶ Run');assert.equal(field('subject').value,'Project status');assert.ok(q('[aria-label="Review AI draft"]'));
 assert.equal(field('to').value,'keeper@example.com');assert.doesNotMatch(JSON.stringify(runs[1]),/writer@example.com/);
 await hit('Use this draft');assert.equal(field('subject').value,'Second draft');assert.equal(field('to').value,'writer@example.com');
 await drag(q('.workflow-wires path:last-child'),q('.node-viewport'));
 assert.equal(edges().length,2,'dragging a string away disconnects only that edge');
 assert.equal(runs.length,2);
 console.log('PASS drag/drop, cancellation, cycle rejection, transitive linked Scratchpad/Planner, and safe Gmail draft filling.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
