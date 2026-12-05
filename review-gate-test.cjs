const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
const key='groovy.workspace.v2',q=s=>d.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,48));
const requests=[];let pending,fail=false,hold=false;
w.localStorage.setItem(key,JSON.stringify({active:'d',boards:[{id:'d',name:'Desk',widgets:[
 {id:'note',type:'note',title:'Scratchpad',body:'Send my launch update.',nodeX:40,nodeY:300},
 {id:'gate-in',type:'reviewGate',title:'Input Gate',nodeX:370,nodeY:300},
 {id:'gate-out',type:'reviewGate',title:'Output Gate',nodeX:660,nodeY:450},
 {id:'mail',type:'gmail',title:'Gmail',nodeX:1000,nodeY:450}
],workflowEdges:[{from:'note',to:'gate-in'},{from:'gate-in',to:'ui-chat'},{from:'ui-chat',to:'gate-out'},{from:'gate-out',to:'mail'}]}]}));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.chrome={permissions:{request:async()=>true,contains:async()=>true}};w.TextDecoder=TextDecoder;
w.requestAnimationFrame=cb=>w.setTimeout(cb,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
w.fetch=async(url,options)=>{
 if(!url.includes('generativelanguage.googleapis.com'))return new Response(null,{status:404});
 requests.push(JSON.parse(options.body));
 if(fail)return new Response(null,{status:403});
 if(hold)await new Promise(r=>pending=r);
 return Response.json({choices:[{message:{content:JSON.stringify({subject:'Launch update',body:'Everything is ready for review.'})}}]});
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
function set(el,value){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}))}
async function hit(label,scope=d){const b=[...scope.querySelectorAll('button')].find(b=>b.textContent.trim()===label||b.getAttribute('aria-label')===label);assert.ok(b,label);b.click();await wait()}
const panel=()=>q('.workflow-panel');
const input=()=>q('[aria-label="Review inputs before sending"]'),out=()=>q('[aria-label="Review output before release"]');
const subject=()=>q('article.gmail input[name=subject]').value;
const node=id=>q('article[data-id="'+id+'"]');
(async()=>{
 await wait();const chat=q('.groovy-chat');
 await hit('Set up AI',chat);await hit('Gemini',chat);set(chat.querySelector('input[type=password]'),'private-fixture-key');await wait();await hit('Use provider',chat);
 await hit('Open Workflow',node('gate-in'));
 set(panel().querySelector('textarea'),'Draft the status note, please.');await wait();
 set(panel().querySelector('input[type=email]'),'reviewer@example.com');await wait();
 await hit('▶ Run',panel());assert.equal(requests.length,0);
 assert.ok(input());assert.equal(node('gate-in').dataset.workflowRun,'active');
 assert.match(input().textContent,/Send my launch update/);
 assert.doesNotMatch(input().textContent,/reviewer@example.com/,'recipient is not sent to the model');
 await hit('Reject',input());assert.equal(requests.length,0);assert.equal(subject(),'');
 hold=true;await hit('▶ Run',panel());await hit('Approve and send to AI',input());assert.equal(requests.length,1);
 assert.equal(node('ui-chat').dataset.workflowRun,'active');assert.equal(subject(),'');pending();await wait();
 assert.ok(out());assert.equal(node('gate-out').dataset.workflowRun,'active');
 assert.match(out().textContent,/reviewer@example.com.*Launch update.*ready for review/);
 assert.doesNotMatch(JSON.stringify(requests[0]),/reviewer@example.com/);
 await hit('Reject',out());assert.equal(subject(),'');
 hold=false;await hit('▶ Run',panel());await hit('Approve and send to AI',input());assert.equal(subject(),'');
 await hit('Release result',out());assert.equal(subject(),'Launch update');
 assert.equal(q('article.gmail input[name=to]').value,'reviewer@example.com');
 fail=true;await hit('▶ Run',panel());await hit('Approve and send to AI',input());
 assert.equal(node('ui-chat').dataset.workflowRun,'error');
 assert.match(q('[aria-label="Run status"]').textContent,/Stopped/);
 await hit('Console',panel());const list=q('[aria-label="Workflow console"]');
 assert.match(list.textContent,/Error · AI Chat/);
 assert.match(list.textContent,/provider rejected/);
 assert.doesNotMatch(list.textContent,/private-fixture-key|Send my launch update|reviewer@example.com/);
 console.log('PASS Review Gates: before-send rejection, after-output rejection, approved Gmail draft, active-node highlighting, and red error console.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
