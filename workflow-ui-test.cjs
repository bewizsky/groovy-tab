const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const D=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}),w=D.window,d=w.document;
const q=s=>d.querySelector(s),qa=s=>[...d.querySelectorAll(s)],tick=()=>new Promise(r=>setTimeout(r,35)),requests=[];
const key='groovy.workspace.v2',taskKey='groovy.task-shelf.v1.test';
w.localStorage.setItem(key,JSON.stringify({active:'test',boards:[{id:'test',name:'Test',widgets:[
 {id:'note1',type:'note',title:'Ideas scratchpad',body:'A visual about overthinking'},
 {id:'image1',type:'image',title:'Moodboard',imageData:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg=='}
]}]}));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
w.TextDecoder=TextDecoder;w.requestAnimationFrame=cb=>w.setTimeout(cb,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
let query=0;
const tabsOpts={currentWindow:true};let tabTitle='Eyes4AI Channel';
w.chrome={permissions:{request:async()=>true,contains:async()=>true},tabs:{query:async opt=>{query++;assert.equal(opt.currentWindow,tabsOpts.currentWindow);return [{id:1,title:tabTitle,url:'https://www.youtube.com/@Eyes4AI?secret=dont-send#hide'}]}}};
w.fetch=async(url,opts)=>{
 const payload=JSON.parse(opts.body),system=payload.messages?.[0]?.content||'';
 if(url.includes(':generateContent')){
   requests.push(payload);
   assert.match(payload.contents[0].parts.at(-1).text,/watercolor/);
   assert.ok(payload.contents[0].parts.some(p=>p.inlineData));
   return Response.json({candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg=='}}]}}]});
 }
 assert.match(url,/generativelanguage\.googleapis\.com/);
 requests.push(payload);
 const content=system.includes('"tasks"')?{tasks:[{title:'Write the opening hook',links:['https://www.youtube.com/@Eyes4AI','https://unapproved.example/']},{title:'Find a shot'}]}:{ideas:[{title:'The message at 1:14',body:'One text, two interpretations. Shoot the first scene tonight.'}]};
 return Response.json({choices:[{message:{content:JSON.stringify(content)}}]});
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
function set(el,value){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}))}
async function hit(label,scope=d){const b=[...scope.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===label||x.textContent.trim()===label);assert.ok(b,label);b.click();await tick()}
(async()=>{
 await tick();
 assert.equal(q('.canvas-corner-brand').textContent,'GroovyTab');
 assert.equal(q('.canvas-corner-brand img').getAttribute('src'),'groovy-mark-48.png');
 assert.ok(fs.readFileSync('extension/desktop.css','utf8').includes('@media(prefers-reduced-motion:reduce){.canvas-corner-brand .canvas-brand-mark{animation:none'));
 const chat=q('.groovy-chat');
 await hit('Set up AI',chat);await hit('Gemini',chat);
 set(q('.groovy-chat input[type=password]'),'local-test-key');await tick();
 await hit('Use provider',chat);
 let prior=query;await hit('Workflow Mode');assert.ok(q('.workflow-panel'));
 await hit('Workflow output: Tab workbench');await hit('Workflow input: AI Chat');
 const instruction=()=>q('.workflow-panel textarea');
 const run=async()=>hit('▶ Run');
 const fill=async text=>{set(instruction(),text);await tick()};
 await fill('Summarize my tabs.');
 assert.equal(requests.length,0);assert.equal(query,prior);
 await run();assert.equal(requests.length,1);assert.ok(q('[aria-label="Workflow answer"]'));
 assert.doesNotMatch(JSON.stringify(requests[0]),/dont-send|#hide/);
 assert.equal(w.localStorage.getItem(taskKey),null);

 await hit('Workflow output: AI Chat');await hit('Workflow input: Tasks');
 assert.equal(qa('.workflow-wires path').length,2);
 await fill('Make three tasks for today.');
 await run();assert.equal(requests.length,2);assert.equal(w.localStorage.getItem(taskKey),null);
 q('.workflow-draft input').click();await tick();await hit('Add selected tasks to today');
 const shelf=JSON.parse(w.localStorage.getItem(taskKey));
 assert.equal(shelf.tasks.length,1);assert.equal(shelf.tasks[0].text,'Write the opening hook');
 assert.ok(!q('.task-workbench').innerHTML.includes('unapproved.example'));
 await hit('Save replay button');const replay=q('article.workflowReplay');assert.ok(replay);
 await hit('Close Workflow Mode');tabTitle='Fresh tabs, not yesterday';
 await hit('Open workflow',replay);assert.equal(requests.length,2);
 assert.equal(instruction().value,'Make three tasks for today.');
 await run();assert.equal(requests.length,3);assert.match(JSON.stringify(requests[2]),/Fresh tabs, not yesterday/);

 await hit('Disconnect AI Chat from Tasks');
 await hit('Workflow output: Ideas scratchpad');await hit('Workflow input: AI Chat');
 await hit('Workflow output: Moodboard');await hit('Workflow input: AI Chat');
 await hit('＋ Web excerpt');const clip=q('article.workflowText');assert.ok(clip);
 set(clip.querySelector('textarea'),'The pasted page passage');await tick();
 await hit('Workflow output: Web excerpt');await hit('Workflow input: AI Chat');
 q('.workflow-run-sources input').click();await tick();
 await hit('Inspect inputs');assert.match(q('.workflow-review').textContent,/pasted page passage/);
 assert.ok(q('.workflow-review img'));assert.equal(requests.length,3);
 await fill('Describe what you see.');await run();assert.equal(requests.length,4);
 const user=requests[3].messages[1].content;assert(Array.isArray(user));
 assert(user.some(b=>b.type==='image_url'));
 assert.match(user[0].text,/pasted page passage/);assert.doesNotMatch(user[0].text,/Fresh tabs/);
 await hit('Image');await fill('Turn this into a watercolor image.');
 assert.equal(requests.length,4);
 await run();assert.equal(requests.length,5,q('.workflow-panel output').textContent);
 assert.ok(q('[aria-label="Workflow image"] img'));
 assert.ok(!JSON.stringify(w.localStorage).includes('local-test-key'));
 assert.equal(qa('article.image').length,1);
 await hit('Add image to board');assert.equal(qa('article.image').length,2);
 console.log('PASS Workflow Mode: one-click answer, planner review, fresh replay, opt-out context, preview, image edit and deliberate add to canvas.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
