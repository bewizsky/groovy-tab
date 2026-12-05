const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const D=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}),w=D.window,d=w.document;
const key='groovy.workspace.v2',q=s=>d.querySelector(s),tick=()=>new Promise(r=>setTimeout(r,55)),runs=[],changes=[];
const channel='UCmRg6NJrBxl8GWHv0DzYSiw';
const widgets=[
 {id:'note',type:'note',title:'Scratchpad',body:'Film outside if it is dry.',nodeX:200,nodeY:200,nodeWidth:300,nodeHeight:240},
 {id:'weather',type:'weather',title:'City Weather',city:'Raleigh',nodeX:400,nodeY:400},
 {id:'youtube',type:'youtube',title:'YouTube Feed',nodeX:780,nodeY:300,nodeWidth:330,nodeHeight:400},
 {id:'forecast',type:'custom',title:'Shoot temperature',layout:'Text',path:'value',sample:'{"value":"offline preview"}',value:'offline preview',
  workflow:{input:{from:'weather',path:'temperature'},output:{key:'outsideTemp'}},nodeX:1110,nodeY:300}
];
w.localStorage.setItem(key,JSON.stringify({active:'test',boards:[{id:'test',name:'Test',widgets}]}));
w.localStorage.setItem('groovy.weather.public.v1:Raleigh',JSON.stringify({selection:'Raleigh',fetched:Date.now(),weather:{time:1796371200,temperature_2m:19,weather_code:61,is_day:1,wind_speed_10m:10}}));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
const rows=[
 {id:28,windowId:3,url:'https://news.example.com/read?private=LEAVE_OUT',title:'Reading list',active:false},
 {id:29,windowId:3,url:'https://video.example.com/clip',title:'Unfinished edit',active:false},
 {id:30,windowId:3,url:'https://media.example.com/watch',title:'Playing',audible:true}
];
w.chrome={permissions:{request:async()=>true,contains:async()=>true},tabs:{query:async()=>rows.map(x=>({...x})),update:async(id,patch)=>changes.push({id,patch}),remove:async id=>changes.push({closed:id})}};
w.TextDecoder=TextDecoder;
w.HTMLDialogElement.prototype.close=function(){this.removeAttribute("open")};
w.requestAnimationFrame=cb=>w.setTimeout(cb,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
const video=(id,title)=>'<entry><yt:videoId>'+id+'</yt:videoId><yt:channelId>'+channel+'</yt:channelId><title>'+title+'</title><published>2026-12-03</published></entry>';
w.fetch=async(url,o)=>{
 if(url.includes('youtube.com/feeds'))return new Response('<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">'+video('abcdefghijk','Kaggle launch')+video('aaaaaaaaaaa','RunningHub tutorial')+'</feed>');
 assert.match(url,/generativelanguage\.googleapis\.com/);
 const p=JSON.parse(o.body);runs.push(p);
 const content=/numbered tab refs/.test(p.messages[0].content)?JSON.stringify({actions:[{ref:1,action:'pin'},{ref:2,action:'close'},{ref:3,action:'close'}]}):'Film indoors.';
 return Response.json({choices:[{message:{content}}]});
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const edges=()=>JSON.parse(w.localStorage.getItem(key)).boards[0].workflowEdges||[];
const port=(id,side)=>q('[data-workflow-node="'+id+'"][data-workflow-role="'+side+'"]');
async function connect(from,to){assert.ok(port(from,'out'),from);port(from,'out').click();await tick();port(to,'in').click();await tick();}
function set(el,value){Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}))}
async function hit(label,scope=d){const b=[...scope.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')===label||x.textContent.trim()===label);assert.ok(b,label);b.click();await tick()}
(async()=>{
 await tick();
 const yt=q('article.youtube');
 set(yt.querySelector('input'),channel);await tick();await hit('Load channel',yt);await tick();
 assert.equal(yt.querySelectorAll('.youtube-upload-list li').length,2);
 set(yt.querySelector('[aria-label="Filter video titles"]'),'Kaggle');await tick();
 assert.equal(yt.querySelectorAll('.youtube-upload-list li').length,1);
 await connect('youtube','note');await connect('weather','note');await connect('note','ui-chat');await connect('ui-chat','note');
 assert.match(q('.scratchpad-linked').textContent,/"title": "Kaggle launch"/);
 assert.match(q('.scratchpad-linked').textContent,/"temperature": "19 °C"/);
 assert.equal(runs.length,0);
 const chat=q('.groovy-chat');
 await hit('Set up AI',chat);await hit('Gemini',chat);
 set(q('.groovy-chat input[type=password]'),'local-test-key');await tick();await hit('Use provider',chat);
 set(q('.workflow-panel textarea'),'What should I film?');await tick();await hit('▶ Run');
 const payload=JSON.parse(runs[0].messages[1].content);
 assert.match(JSON.stringify(payload.inputs),/Kaggle launch/);
 assert.doesNotMatch(JSON.stringify(payload.inputs),/RunningHub tutorial/);
 assert.match(JSON.stringify(payload.inputs),/Film outside if it is dry/);
 assert.match(JSON.stringify(payload.inputs),/Raleigh/);
 assert.match(q('.scratchpad-linked').textContent,/Film indoors/);
 assert.equal(q('textarea.note').value,'Film outside if it is dry.');
 await connect('weather','forecast');
 assert.match(q('article.custom').textContent,/19 °C/);
 // A mapped node shields the parent source unless the user wires it through another route as well.
 const saved=JSON.parse(w.localStorage.getItem(key));saved.boards[0].workflowEdges=[];
 w.localStorage.setItem(key,JSON.stringify(saved));w.dispatchEvent(new w.StorageEvent('storage',{key}));await tick();
 await connect('weather','forecast');await connect('forecast','ui-chat');
 set(q('.workflow-panel textarea'),'Read just the mapped temperature.');await tick();await hit('▶ Run');
 const mapped=JSON.parse(runs[1].messages[1].content);
 assert.equal(mapped.inputs.length,1);
 assert.deepEqual(mapped.inputs[0].data,{outsideTemp:'19 °C'});
 assert.doesNotMatch(JSON.stringify(mapped.inputs),/Raleigh|conditions|latitude/);
 await connect('ui-chat','ui-tabs');await connect('ui-tabs','ui-chat');
 assert.ok(edges().some(x=>x.from==='ui-chat'&&x.to==='ui-tabs'));
 assert.ok(edges().some(x=>x.from==='ui-tabs'&&x.to==='ui-chat'));
 set(q('.workflow-panel textarea'),'Pin my reading and close the others.');await tick();await hit('▶ Run');
 assert.equal(runs.length,3);
 assert.doesNotMatch(runs[2].messages[1].content,/LEAVE_OUT|tabId|exactUrl/);
 assert.deepEqual(changes,[]);
 const review=q('[aria-label="Review tab actions"]'),checks=review.querySelectorAll('input');
 assert.deepEqual([...checks].map(x=>x.checked),[true,false,false]);
 checks[1].click();checks[2].click();await tick();
 rows[1].url='https://video.example.com/new';
 await hit('Apply selected tab actions',review);
 assert.deepEqual(JSON.parse(JSON.stringify(changes)),[{id:28,patch:{pinned:true}}]);
 assert.match(q('.workflow-panel > output').textContent,/1 applied, 2 skipped/);
 console.log('PASS live Workflow Mode: filtered YouTube uploads, weather JSON, notes, explicit tab approvals and stale-tab protection.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
