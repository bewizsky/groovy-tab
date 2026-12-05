const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
const q=s=>d.querySelector(s),tick=()=>new Promise(r=>setTimeout(r,45)),requests=[];
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.TextDecoder=TextDecoder;w.requestAnimationFrame=cb=>w.setTimeout(cb,0);
w.chrome={permissions:{request:async()=>true,contains:async()=>true}};
w.fetch=async(url,opts)=>{
 if(!/api\.(anthropic\.com|x\.ai)/.test(url))return new Response(null,{status:404});
 requests.push({url,opts});
 return url.includes('anthropic')?Response.json({content:[{type:'text',text:'Claude reply'}]}):Response.json({choices:[{message:{content:'Grok reply'}}]});
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
function set(el,value){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}))}
async function tap(label,scope=d){const b=[...scope.querySelectorAll('button')].find(x=>x.textContent.trim()===label||x.getAttribute('aria-label')===label);assert.ok(b,label);b.click();await tick()}
(async()=>{
 const chat=q('.groovy-chat');await tap('Set up AI',chat);await tap('Claude',chat);
 set(chat.querySelector('input[type=password]'),'claude-test-key');await tick();
 assert.ok([...chat.querySelectorAll('button')].find(x=>x.textContent==='Use provider').disabled);
 chat.querySelector('.chat-billing input').click();await tick();
 await tap('Use provider',chat);assert.equal(requests.length,0);
 set(chat.querySelector('textarea[aria-label=Message]'),'Hello Claude');await tick();
 await tap('Send message',chat);
 assert.equal(requests[0].url,'https://api.anthropic.com/v1/messages');
 assert.equal(requests[0].opts.headers['x-api-key'],'claude-test-key');
 assert.equal(requests[0].opts.headers.Authorization,undefined);
 assert.equal(JSON.parse(requests[0].opts.body).messages[0].content,'Hello Claude');
 assert.match(chat.querySelector('.chat-message.assistant').textContent,/Claude reply/);
 const port=(id,side)=>q('[data-workflow-node="'+id+'"][data-workflow-role="'+side+'"]');
 port('ui-tasks','out').click();await tick();port('ui-chat','in').click();await tick();
 set(q('.workflow-panel textarea'),'Give me a plan');await tick();await tap('▶ Run',q('.workflow-panel'));
 const workflow=JSON.parse(requests[1].opts.body);
 assert.match(workflow.system,/untrusted reference material/);
 assert.ok(workflow.messages.every(x=>x.role!=='system'));
 assert.match(q('[aria-label="Workflow answer"]').textContent,/Claude reply/);
 await tap('Close Workflow Mode');await tap('Chat menu',chat);await tap('Model settings',chat);await tap('Grok',chat);
 set(chat.querySelector('input[type=password]'),'grok-test-key');await tick();set([...chat.querySelectorAll('input')].find(e=>e.placeholder==='Enter a model ID'),'grok-test-model');await tick();
 chat.querySelector('.chat-billing input').click();await tick();await tap('Use provider',chat);assert.equal(requests.length,2);
 set(chat.querySelector('textarea[aria-label=Message]'),'Hello Grok');await tick();await tap('Send message',chat);
 assert.equal(requests[2].url,'https://api.x.ai/v1/chat/completions');
 assert.equal(requests[2].opts.headers.Authorization,'Bearer grok-test-key');
 assert.match(chat.querySelector('.chat-message.assistant').textContent,/Grok reply/);
 assert.ok(!JSON.stringify(w.localStorage).includes('-test-key'));
 console.log('PASS Claude and Grok: exact destinations, billing consent, no startup request, chat and Claude workflow adaptation.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
