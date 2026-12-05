const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
const key='groovy.workspace.v2',q=s=>d.querySelector(s),wait=(ms=45)=>new Promise(r=>setTimeout(r,ms)),requests=[];
const captured=Buffer.from([255,216,255,...Array(28).fill(17)]).toString('base64');
const generated=Buffer.from([137,80,78,71,13,10,26,10,...Array(24).fill(3)]).toString('base64');
w.localStorage.setItem(key,JSON.stringify({active:'d',boards:[{id:'d',name:'Desk',widgets:[
 {id:'clip',type:'clipInbox',title:'Clip Inbox',nodeX:150,nodeY:300},
 {id:'note',type:'note',title:'Scratchpad',body:'Do not overwrite my note.',nodeX:800,nodeY:300},
 {id:'text',type:'workflowText',title:'Web excerpt',body:'My saved excerpt',nodeX:900,nodeY:600}
]}]}));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.chrome={permissions:{request:async()=>true,contains:async()=>true}};w.TextDecoder=TextDecoder;
w.requestAnimationFrame=cb=>w.setTimeout(cb,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
let closed=0;
w.createImageBitmap=async()=>({width:900,height:650,close(){closed++}});
w.HTMLCanvasElement.prototype.getContext=()=>({drawImage(){},fillRect(){}});
w.HTMLCanvasElement.prototype.toDataURL=()=>('data:image/jpeg;base64,'+captured);
w.fetch=async(url,opts)=>{
 if(!url.includes('generativelanguage.googleapis.com'))return new Response(null,{status:404});
 const body=JSON.parse(opts.body);requests.push({url,body});
 if(url.endsWith(':generateContent'))return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'Here is the visual and the key finding.'},{thought:true,text:'do not display'},{inlineData:{mimeType:'image/png',data:generated}}]}}]});
 return Response.json({choices:[{message:{content:'Three ideas based on the selected clips.'}}]});
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
function set(el,value){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}))}
async function hit(label,scope=d){const b=[...scope.querySelectorAll('button')].find(x=>x.textContent.trim()===label||x.getAttribute('aria-label')===label);assert.ok(b,label);b.click();await wait()}
const port=(id,side)=>q('[data-workflow-node="'+id+'"][data-workflow-role="'+side+'"]');
async function connect(from,to){assert.ok(port(from,'out'),from);port(from,'out').click();await wait();port(to,'in').click();await wait()}
const inbox=()=>q('.clip-inbox'), runner=()=>q('[aria-label="Workflow Mode"]'),state=()=>JSON.parse(w.localStorage.getItem(key)).boards[0];
async function drop(data){const e=new w.Event('drop',{bubbles:true,cancelable:true});Object.defineProperty(e,'dataTransfer',{value:data});q('.clip-drop').dispatchEvent(e);await wait()}
(async()=>{
 await wait();assert.ok(inbox());
 const entry=inbox().querySelector('textarea');
 set(entry,'Include my video intro');await wait();await hit('Add clip',inbox());
 set(entry,'Private scratch content');await wait();await hit('Add clip',inbox());
 await drop({files:[],getData:t=>t==='text/uri-list'?'https://kaggle.com/code/some-notebook?private=hide-me#draft':''});
 await drop({files:[new w.File(['image fixture bytes'],'capture.png',{type:'image/png'})],getData:()=>''});
 assert.equal(closed,1,inbox().querySelector('output').textContent);
 assert.equal(state().widgets.length,3,'drop stays inside the Clip Inbox, not the canvas');
 assert.equal(inbox().querySelectorAll('.clip-list li').length,4);
 assert.ok([...inbox().querySelectorAll('input[type=checkbox]')].every(i=>!i.checked));
 const picks=[...inbox().querySelectorAll('input[type=checkbox]')].filter(i=>!/Private/.test(i.getAttribute('aria-label')));
 for(const pick of picks){pick.click();await wait()}
 assert.match(inbox().querySelector('.clip-meta').textContent,/3 selected/);
 await connect('clip','ui-chat');await connect('ui-chat','note');assert.equal(requests.length,0);
 const chat=q('.groovy-chat');await hit('Set up AI',chat);await hit('Gemini',chat);
 set(q('.groovy-chat input[type=password]'),'offline-test-key');await wait();await hit('Use provider',chat);
 runner().querySelectorAll('details')[1].open=true;await hit('Inspect inputs',runner());
 const preview=runner().querySelector('[aria-label="Data ready to send"]');
 assert.match(preview.textContent,/Include my video intro/);
 assert.doesNotMatch(preview.textContent,/Private scratch|hide-me/);
 assert.ok(preview.querySelector('img'));assert.equal(requests.length,0);
 set(runner().querySelector('textarea'),'Draft a video outline.');await wait();await hit('▶ Run',runner());
 const sent=requests[0].body.messages[1].content;
 assert.match(sent[0].text,/Include my video intro/);assert.doesNotMatch(sent[0].text,/Private scratch|hide-me/);
 assert.equal(sent.filter(v=>v.type==='image_url').length,1);
 assert.match(q('article.note .scratchpad-linked').textContent,/Three ideas/);
 assert.equal(q('article.note textarea').value,'Do not overwrite my note.');
 await hit('Text + image',runner());set(runner().querySelector('textarea'),'Make an annotated variant and a one-line explanation.');await wait();await hit('▶ Run',runner());
 assert.deepEqual(requests[1].body.generationConfig.responseModalities,['TEXT','IMAGE']);
 assert.match(q('article.note .scratchpad-linked').textContent,/key finding/);
 assert.doesNotMatch(q('article.note .scratchpad-linked').textContent,/do not display/);
 assert.equal(q('article.note .linked-result-image').getAttribute('src'),'data:image/png;base64,'+generated);
 await connect('ui-chat','text');await hit('▶ Run',runner());
 assert.ok(q('article.workflowText .linked-result-image'));assert.equal(q('article.workflowText textarea').value,'My saved excerpt');
 assert.equal(q('article.note .linked-result-image'),null,'disconnect hides the linked output');
 console.log('PASS Clip Inbox and multimedia output: native drop, saved selections, sanitized preview, selected-only requests, and text/image results without overwrites.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
