const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const E=()=>({fns:[],addListener(f){this.fns.push(f)},removeListener(f){this.fns=this.fns.filter(x=>x!==f)},emit(...args){return this.fns.map(f=>f(...args))}});
(async()=>{
 let time=Date.now(), allowed=false;const records={}, alarms=new Map(), published=[];
 const api={
  storage:{local:{get:async k=>k===null?{...records}:{[k]:records[k]},set:async v=>Object.assign(records,v),remove:async k=>delete records[k]}},
  runtime:{id:'abc',getURL:p=>'chrome-extension://abc/'+p,onMessage:E(),onStartup:E(),onInstalled:E()},
  alarms:{create:async(k,v)=>alarms.set(k,v.when),clear:async k=>alarms.delete(k),get:async k=>alarms.has(k)?{name:k}:null,onAlarm:E()},
  permissions:{contains:async()=>allowed,request:async()=>{allowed=true;return true},onAdded:E(),onRemoved:E()},
  notifications:{create:async(id,o)=>published.push({id,...o}),clear:async()=>true}
 };
 const manifest=JSON.parse(fs.readFileSync('extension/manifest.json'));
 assert.equal(manifest.background.service_worker,'task-reminders.mjs');
 assert.ok(manifest.optional_permissions.includes('notifications'));
 assert.ok(!manifest.permissions.includes('notifications'));
 const {installReminders}=await import('../extension/task-reminders.mjs');
 installReminders(api,()=>time);
 const send=(action,taskId,when,boardId='main')=>new Promise(resolve=>assert.equal(api.runtime.onMessage.emit({channel:'groovy-reminders',action,boardId,taskId,when},{id:'abc',url:api.runtime.getURL('desktop.html')},resolve)[0],true));
 const tick=()=>new Promise(r=>setTimeout(r,25));
 assert.equal(api.runtime.onMessage.emit({channel:'groovy-reminders',boardId:'main',action:'set',taskId:'x',when:time+40e3},{id:'abc',url:'https://evil.test/'},()=>{})[0],undefined);
 assert.equal((await send('set','first',time+60000)).ok,true);
 const first=alarms.get('groovy.reminder:main:first');
 alarms.clear();await Promise.all(api.runtime.onStartup.emit());assert.equal(alarms.get('groovy.reminder:main:first'),first);
 time=first;api.alarms.onAlarm.emit({name:'groovy.reminder:main:first',scheduledTime:first});await tick();assert.equal(published.length,0);
 await send('set','second',time+60000);const second=alarms.get('groovy.reminder:main:second');
 allowed=true;time=second;api.alarms.onAlarm.emit({name:'groovy.reminder:main:second',scheduledTime:second});await tick();
 assert.equal(published.length,1);assert.match(published[0].message,/A task is due/);
 api.alarms.onAlarm.emit({name:'groovy.reminder:main:second',scheduledTime:second});await tick();assert.equal(published.length,1);
 await send('set','third',time+60000);await send('clear','third');assert.ok(!alarms.has('groovy.reminder:main:third'));
 await send('set','fourth',time+60000,'other');await send('set','fifth',time+60000,'other');await send('clear-board',undefined,undefined,'other');
 assert.equal([...alarms.keys()].filter(k=>k.startsWith('groovy.reminder:other:')).length,0);
 allowed=false;
 const dom=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test/',runScripts:'outside-only'}),w=dom.window,d=w.document;
 w.chrome={runtime:{id:'abc',sendMessage:m=>send(m.action,m.taskId,m.when,m.boardId)},permissions:api.permissions};
 w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.requestAnimationFrame=f=>w.setTimeout(f,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
 w.localStorage.setItem('groovy.permission-setup.v1','seen');time=Date.now();
 w.eval(fs.readFileSync('extension/groovy.js','utf8'));
 try{
 const node=d.querySelector('.task-workbench'),sel=x=>node.querySelector(x),press=async label=>{let b=[...node.querySelectorAll('button')].find(x=>x.textContent.trim()===label);assert.ok(b,label);b.click();await tick()};
 const change=(e,v)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set.call(e,v);e.dispatchEvent(new w.Event('input',{bubbles:true}));e.dispatchEvent(new w.Event('change',{bubbles:true}))};
 change(sel('textarea'),'A private task');await tick();await press('Add tasks');
 assert.match(node.textContent,/A private task/);
 await press('Remind me');assert.ok(sel('input[type="datetime-local"]').value);await press('Save reminder');
 assert.match(node.textContent,/Due time saved\. Enable notifications/);assert.ok(sel('.task-reminder-state'));
 assert.equal(Object.values(records).some(x=>JSON.stringify(x).includes('private')),false);
 await press('Enable notifications');assert.match(node.textContent,/Browser notifications on/);
 sel('input[type=checkbox]').click();await tick();assert.equal(sel('.task-reminder-state'),null);
 assert.ok(!Object.keys(records).length);
 }finally{w.close();}
 console.log('PASS reminder worker alarms, startup reconciliation, permission, private notifications, completion, board delete, and packaged Tasks UI.');
})().catch(e=>{console.error(e);process.exitCode=1});
