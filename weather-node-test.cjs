const {JSDOM}=require('jsdom'), fs=require('node:fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('extension/'+n,'utf8');
const w=new JSDOM(read('desktop.html'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
w.TextDecoder=TextDecoder;
const calls=[];let allow=true,auto=false,weatherCode=61,wind=25,daylight=1;
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.localStorage.setItem('groovy.workspace.v2',JSON.stringify({active:'main',boards:[{id:'main',name:'Original board',widgets:[{id:'old-readout',type:'weatherMetric',title:'Old weather readout'},{id:'city',type:'weather',title:'City weather',tall:true}]}]}));
w.chrome={permissions:{request:async()=>allow,contains:async()=>auto}};
w.fetch=async url=>{calls.push(url);return Response.json({timezone:'America/New_York',current_units:{temperature_2m:'°C'},current:{time:1796371200,temperature_2m:19,weather_code:weatherCode,is_day:daylight,wind_speed_10m:wind},hourly:{time:Array.from({length:12},(_,i)=>1796371200+i*3600),cloud_cover:Array.from({length:12},(_,i)=>i*5)},daily:{time:[1796331600,1796418000,1796504400],weather_code:[61,0,3],temperature_2m_max:[21,23,14],temperature_2m_min:[10,12,5]}})};
w.eval(read('groovy.js'));
const q=s=>d.querySelector(s), wait=()=>new Promise(r=>setTimeout(r,24));
const hit=async(label, scope=d)=>{const b=[...scope.querySelectorAll('button')].find(x=>x.textContent.trim()===label);assert.ok(b,label);b.click();await wait()};
const choose=async(control,v)=>{control.value=v;control.dispatchEvent(new w.Event('change',{bubbles:true}));await wait()};
(async()=>{
 const node=()=>q('article.weather'), workspace=()=>JSON.parse(w.localStorage.getItem('groovy.workspace.v2'));
 assert.ok(!workspace().boards[0].widgets.some(x=>x.type==='weatherMetric'));
 const id=node().dataset.id;
 assert.equal(calls.length,0);
 const handle=node().querySelector('button.resize-drag');
 const width=parseFloat(node().style.width);
 handle.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',shiftKey:true,bubbles:true,cancelable:true}));await wait();
 assert.equal(workspace().boards[0].widgets.find(x=>x.id===id).nodeWidth,width+24);
 await choose(node().querySelector('select'),'Raleigh');allow=false;
 await hit('Refresh weather',node());assert.match(node().querySelector('output').textContent,/declined/);assert.equal(calls.length,0);
 allow=true;await hit('Refresh weather',node());
 assert.equal(node().querySelector('.weather-stage').dataset.sky,'rain');assert.ok(node().querySelectorAll('.weather-landscape svg path').length>35);
 assert.equal(node().querySelector('.presetvalue').textContent,'19 °C');assert.equal(node().querySelectorAll('.forecast-day').length,3);
 assert.equal(new URL(calls[0]).searchParams.get('forecast_days'),'5');
 assert.equal(new URL(calls[0]).searchParams.get('hourly'),'cloud_cover');
 assert.equal(node().querySelectorAll('.cloud-chart span').length,12);
 assert.ok(node().querySelector('.cloud-chart').getAttribute('aria-label').includes('55%'));
 const preview=node().querySelector('.weather-style-preview select');
 const expected={'Sunny coast':'sun','Clear night':'night','Partly cloudy':'cloud','Overcast':'overcast','Blossom drizzle':'drizzle','Rain on glass':'rain','Amber breeze':'breeze','Morning fog':'fog','Alpine snow':'snow','Freezing rain':'ice','Thunderstorm':'storm'};
 for(const [label,mode] of Object.entries(expected)){
   await choose(preview,label);assert.equal(node().querySelector('.weather-stage').dataset.sky,mode);
   assert.equal(node().querySelector('.weather-stage').dataset.preview,'style');
   assert.equal(node().querySelector('.weather-landscape svg').dataset.scene,mode);
   assert.match(node().querySelector('.weather-condition').textContent,/Style preview/);
   assert.equal(node().querySelector('.presetvalue').textContent,'19 °C');
 }
 await choose(preview,'Automatic');assert.equal(node().querySelector('.weather-stage').dataset.sky,'rain');assert.equal(calls.length,1);
 assert.equal(node().querySelector('.weather-art svg').tagName.toLowerCase(),'svg');
 assert.ok(!node().textContent.includes('Link readout'));
 node().querySelector('[aria-label="Switch weather temperature unit"]').click();await wait();
 assert.equal(node().querySelector('.presetvalue').textContent,'66 °F');assert.equal(calls.length,1);
 auto=true;await choose(node().querySelector('select'),'London');await wait();
 assert.equal(calls.length,2);assert.equal(new URL(calls[1]).searchParams.get('latitude'),'51.51');assert.equal(node().querySelector('.presetvalue').textContent,'66 °F');
 for(const [city,code,windSpeed,isDay,mode] of [['Paris',0,15,1,'sun'],['Chicago',0,15,0,'night'],['Tokyo',0,38,1,'breeze'],['New York',51,15,1,'drizzle'],['Sydney',66,15,1,'ice'],['Nairobi',75,15,1,'snow'],['São Paulo',45,15,1,'fog'],['Los Angeles',99,40,1,'storm'],['Mexico City',3,15,1,'overcast']]){
  weatherCode=code;wind=windSpeed;daylight=isDay;await choose(node().querySelector('select'),city);
  assert.equal(node().querySelector('.weather-stage').dataset.sky,mode);
  assert.equal(node().querySelector('.weather-stage').dataset.preview,'no');
 }
 await hit('＋ Add widget');assert.ok(!d.querySelector('#drawer').textContent.includes('Weather readout'));
 console.log('PASS weather: artwork, automatic permission reuse, unit/cache state, and retirement of legacy readout.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
