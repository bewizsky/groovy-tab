const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const dom=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}),w=dom.window,d=w.document;
const q=s=>d.querySelector(s), sleep=()=>new Promise(r=>setTimeout(r,35)),google=[], ai=[];
let manifest={}, allowScope=true, authCount=0;
const scope='https://www.googleapis.com/auth/calendar.events.owned.readonly';
w.TextDecoder=TextDecoder;
w.requestAnimationFrame=fn=>w.setTimeout(fn,0);
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.chrome={runtime:{getManifest:()=>manifest},permissions:{contains:async spec=>!(spec.origins||[]).some(origin=>origin.includes('kraken')),request:async()=>true},identity:{getAuthToken:async spec=>{
 assert.deepEqual(JSON.parse(JSON.stringify(spec)),{interactive:true,scopes:[scope],enableGranularPermissions:true});
 authCount++;
 return {token:'test-calendar-token',grantedScopes:allowScope?[scope]:[]};
}}};
const payload={events:[{title:'Draft item',start:'11:00',end:'11:30'}]};
w.fetch=async(url,opts)=>{
 url=new URL(url);
 if(url.hostname==='www.googleapis.com'){
  google.push({url,opts});
  assert.equal(url.pathname,'/calendar/v3/calendars/primary/events');
  assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,'Bearer test-calendar-token');
  assert.equal(url.searchParams.get('fields'),'items(id,summary,start(date,dateTime)),nextPageToken');
  const day=url.searchParams.get('timeMin').slice(0,10);
  return Response.json({items:[{id:'gcal',summary:'Private Google event',start:{date:day},description:'DO NOT KEEP'}]});
 }
 ai.push({url,opts});
 return Response.json({choices:[{message:{content:JSON.stringify(payload)}}]});
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
async function tap(text,root=d){
 const button=[...root.querySelectorAll('button')].find(x=>x.textContent.trim()===text);assert.ok(button,text);button.click();await sleep();
}
async function input(el,value){
 assert.ok(el);Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}));await sleep();
}
(async()=>{
 const cal=q('.groovy-calendar');assert.ok(cal,'Calendar is rendered in a real workspace tile');
 assert.equal(google.length,0);assert.equal(ai.length,0);assert.match(cal.textContent,/Planner \+ AI/);
 await tap('Google Calendar',cal);assert.match(cal.textContent,/OAuth-enabled build/);
 assert.equal(cal.querySelector('a').href,'https://calendar.google.com/calendar/u/0/r');
 assert.equal(authCount,0);assert.equal(google.length,0);
 await tap('Planner + AI',cal);
 await input(cal.querySelector('input[maxlength="120"]'),'Existing local event');await tap('Add local block',cal);assert.match(cal.textContent,/Existing local event/);assert.ok(cal.querySelector('.calendar-event-dot'));await tap('Agenda',cal);assert.match(cal.textContent,/Upcoming/);assert.match(cal.textContent,/Existing local event/);await tap('Month',cal);
 await input(cal.querySelector('textarea'),'Plan a project');
 await tap('Review AI request',cal);assert.match(cal.textContent,/Connect a model/);
 const chat=q('.groovy-chat');
 const setup=[...chat.querySelectorAll('button')].find(x=>x.textContent.trim()==='Set up AI'||x.textContent.includes('Choose a model'));assert.ok(setup);setup.click();await sleep();
 await tap('Gemini',chat);
 await input(chat.querySelector('input[type=password]'),'test-chat-key');
 await tap('Use provider',chat);
 await tap('Review AI request',cal);
 assert.match(cal.textContent,/Only the selected date and text/);assert.equal(ai.length,0);
 await tap('Send to AI',cal);
 assert.equal(ai.length,1);assert.match(cal.textContent,/Draft only/);
 const outbound=JSON.parse(ai[0].opts.body);
 assert.equal(outbound.messages.length,2);assert.deepEqual(Object.keys(JSON.parse(outbound.messages[1].content)),['day','request']);
 assert.ok(!ai[0].opts.body.includes('Existing local event'));
 assert.ok(!JSON.stringify(w.localStorage).includes('Draft item'));
 await tap('Add draft to planner',cal);assert.ok(JSON.stringify(w.localStorage).includes('Draft item'));
 assert.ok(!JSON.stringify(w.localStorage).includes('test-chat-key'));
 // A month-long prompt must preview and persist each date, even if the mock
 // replies with a single undated template. A manual repeat needs no provider.
 await input(cal.querySelector('textarea'),'Wake up every day of the month at 11:00');
 assert.equal(cal.querySelector('.calendar-compose select').value,'month');
 await tap('Review AI request',cal);assert.equal(ai.length,1);
 assert.match(cal.textContent,/through/);await tap('Send to AI',cal);assert.equal(ai.length,2);
 const multi=JSON.parse(JSON.parse(ai[1].opts.body).messages[1].content);
 assert.deepEqual(Object.keys(multi),['from','through','daily','request']);assert.equal(multi.daily,true);
 const count=Number(multi.through.slice(-2));
 assert.equal(cal.querySelectorAll('.calendar-draft ul li').length,count);
 await tap('Add draft to planner',cal);
 const saved=()=>JSON.parse(w.localStorage.getItem(Object.keys(w.localStorage).find(k=>k.startsWith('groovy.calendar.v1.')))).events;
 assert.equal(new Set(saved().filter(e=>e.title==='Draft item').map(e=>e.day)).size,count);
 await input(cal.querySelector('input[maxlength="120"]'),'Practice daily');
 const times=cal.querySelectorAll('input[maxlength="5"]');
 assert.equal(times[0].type,'text');await input(times[0],'07:20');await input(times[1],'07:35');
 await tap('Repeat daily across range',cal);
 assert.equal(saved().filter(e=>e.title==='Practice daily'&&e.start==='07:20'&&e.end==='07:35').length,count);
 manifest={oauth2:{client_id:'test.apps.googleusercontent.com',scopes:[scope]}};
 await tap('Google Calendar',cal);
 assert.equal(authCount,0);allowScope=false;await tap('Connect & load',cal);assert.equal(google.length,0);
 assert.match(cal.textContent,/was not granted/);
 allowScope=true;await tap('Connect & load',cal);
 assert.equal(google.length,1);assert.match(cal.textContent,/Private Google event/);
 assert.ok(!JSON.stringify(w.localStorage).includes('Private Google event'));
 await tap('Clear view',cal);assert.doesNotMatch(cal.textContent,/Private Google event/);
 console.log('PASS calendar: offline planner, reviewed AI drafts, exact disclosure, explicit apply, optional Google read-only OAuth, no agenda or token persistence.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
