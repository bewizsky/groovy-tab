const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('extension/desktop.html','utf8'),bundle=fs.readFileSync('extension/groovy.js','utf8');
const saved={},calls=[],events=new Set(),windows=[],allowed=new Set(),key='groovy.private-ai-connection.v1';
const tick=()=>new Promise(r=>setTimeout(r,40));
const changes=(oldValue,newValue)=>{for(const fn of events)fn({[key]:{oldValue,newValue}},'local')};
function open(setup=false,incognito=false){
 const d0=new JSDOM(html,{url:'https://groovy.test',runScripts:'outside-only'}),w=d0.window,d=w.document;windows.push(w);
 const q=s=>d.querySelector(s);
 if(setup)w.localStorage.setItem('groovy.permission-setup.v1','seen');
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
 w.requestAnimationFrame=fn=>w.setTimeout(fn,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);w.TextDecoder=TextDecoder;
 const all=spec=>[...(spec.origins||[]),...(spec.permissions||[])];
 w.chrome={extension:{inIncognitoContext:incognito},storage:{local:{
  setAccessLevel:async s=>assert.equal(s.accessLevel,'TRUSTED_CONTEXTS'),
  get:async name=>{assert.equal(name,key);return {...saved}},
  set:async v=>{assert.deepEqual(Object.keys(v),[key]);const old=saved[key];saved[key]=v[key];changes(old,saved[key])},
  remove:async n=>{assert.equal(n,key);const old=saved[key];if(old){delete saved[key];changes(old,undefined)}}
 },onChanged:{addListener:fn=>events.add(fn)}},permissions:{contains:async s=>all(s).every(x=>allowed.has(x)),request:async s=>{for(const x of all(s))allowed.add(x);return true}}};
 w.fetch=async(url,opt)=>{calls.push([url,opt]);return Response.json({choices:[{message:{content:'A reply'}}]})};
 w.eval(bundle);
 const hit=async(text,scope=d)=>{const b=[...scope.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===text||x.textContent.trim()===text);assert.ok(b,text);b.click();await tick()};
 const set=(el,value)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}))};
 return {q,w,hit,set,d};
}
(async()=>{
 const a=open();
 await tick();const modal=a.q('dialog[open]');
 assert.equal(a.q('.onboard-ai input[type=checkbox]').checked,true);
 a.set(a.q('[aria-label="Gemini API key"]'),'saved-test-key');
 await tick();await a.hit('Continue to permissions',modal);
 assert.equal(saved[key].token,'saved-test-key');
 assert.match(modal.textContent,/set for this browser/);
 await a.hit('Enable selected features',modal);
 assert.equal(calls.length,0);
 assert.ok(!JSON.stringify(a.w.localStorage).includes('saved-test-key'));
 assert.ok(!a.d.body.innerHTML.includes('saved-test-key'));

 const b=open(true);await tick();assert.equal(b.q('dialog[open]'),null);
 assert.equal(b.q('.chat-model-choice').textContent.trim().split(' ')[0],'Gemini');
 assert.equal(b.q('.chat-first-setup'),null);assert.equal(calls.length,0);
 b.set(b.q('.groovy-chat textarea[aria-label=Message]'),'Check after restart');await tick();await b.hit('Send message');
 assert.equal(calls.length,1);assert.equal(calls[0][1].headers.Authorization,'Bearer saved-test-key');

 const c=open(true,true);await tick();assert.match(c.q('.chat-model-choice').textContent,/Choose a model/);
 await b.hit('Chat menu');await b.hit('Model settings');assert.ok(!b.d.body.innerHTML.includes('saved-test-key'));await b.hit('Disconnect');
 assert.equal(saved[key],undefined);
 assert.match(a.q('.chat-model-choice').textContent,/Choose a model/);
 const after=open(true);await tick();assert.match(after.q('.chat-model-choice').textContent,/Choose a model/);

 await after.hit('Chat menu');await after.hit('Model settings');await after.hit('Gemini');
 after.q('.chat-page-settings input[type=checkbox]').click();
 after.set(after.q('.chat-page-settings input[type=password]'),'tab-only-key');await tick();await after.hit('Use provider');
 assert.equal(saved[key],undefined);
 assert.match(after.q('.chat-model-choice').textContent,/Gemini/);
 assert.equal(calls.length,1);
 await after.hit('Chat menu');await after.hit('Model settings');await after.hit('Gemini');
 after.set(after.q('.chat-page-settings input[type=password]'),'gemini-two-key');
 // Since this tab set remember off earlier, turn it back on for both slots.
 if(!after.q('.chat-page-settings input[type=checkbox]').checked)after.q('.chat-page-settings input[type=checkbox]').click();
 await tick();await after.hit('Use provider');
 await after.hit('Gemini ⌄');await after.hit('Select Claude');
 after.set(after.q('.chat-page-settings input[type=password]'),'claude-two-key');
 const checks=[...after.d.querySelectorAll('.chat-page-settings input[type=checkbox]')];
 checks[0].click();if(!checks[1].checked)checks[1].click();
 await tick();await after.hit('Use provider');
 assert.equal(saved[key].provider,'Claude');assert.equal(saved[key].profiles.Gemini.token,'gemini-two-key');
 const both=open(true);await tick();assert.match(both.q('.chat-model-choice').textContent,/Claude/);
 await both.hit('Claude ⌄');await both.hit('Select Gemini');
 assert.equal(saved[key].provider,'Gemini');assert.equal(calls.length,1);
 await both.hit('Chat menu');await both.hit('Model settings');await both.hit('Disconnect');
 assert.equal(saved[key].profiles.Gemini,undefined);
 assert.equal(saved[key].profiles.Claude.token,'claude-two-key');
 const remaining=open(true);await tick();await remaining.hit('Choose a model ⌄');await remaining.hit('Select Claude');
 assert.match(remaining.q('.chat-model-choice').textContent,/Claude/);assert.equal(calls.length,1);
 console.log('PASS AI remember: private profile storage, new-page restore, no startup network, cross-tab forget, incognito isolation, and tab-only choice.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>windows.forEach(w=>w.close()));
