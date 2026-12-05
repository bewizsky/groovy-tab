const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const dom=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}),w=dom.window,d=w.document;
const q=s=>d.querySelector(s);
w.TextDecoder=TextDecoder;
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.localStorage.setItem('groovy.workspace.v2',JSON.stringify({active:'main',boards:[{id:'main',name:'Clock test',widgets:[
 {id:'default',type:'clock',title:'Default clock'},
 {id:'digital',type:'clock',title:'Digital clock',clockMode:'Digital'},
 {id:'analog',type:'clock',title:'Analog clock',clockMode:'Analog'},
 {id:'both',type:'clock',title:'Both',clockMode:'both'},
]}]}));
let time=new Date(2026,11,4,13,6,23,0).getTime();
const NativeDate=w.Date;
w.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[time]))}static now(){return time}};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
(async()=>{
 const digital=q('[data-id=digital] .clock-node'),analog=q('[data-id=analog] .clock-node'),both=q('[data-id=both] .clock-node');
 const main=q('[data-id=default] .clock-node');assert.equal(main.dataset.clockMode,'Both');assert.ok(main.querySelector('svg')&&main.querySelector('.clock-digits'));
 assert.equal(digital.dataset.clockMode,'Digital');
 assert.equal(analog.dataset.clockMode,'Analog');
 assert.equal(both.dataset.clockMode,'Both');
 assert.equal(digital.querySelector('svg'),null);
 assert.equal(digital.querySelector('.clock-digits').textContent,'1:06');
 assert.equal(digital.querySelector('.clock-period').textContent,'PM');
 assert.equal(digital.querySelector('time').dateTime,'13:06:23');
 assert.match(analog.querySelector('time').getAttribute('aria-label'),/1:06:23 PM/);
 assert.equal(analog.querySelector('.clock-second').getAttribute('transform'),'rotate(138 50 50)');
 assert.equal(analog.querySelector('svg').getAttribute('aria-hidden'),'true');
 assert.ok(both.querySelector('svg')&&both.querySelector('.clock-digits'));
 time+=1000;
 d.dispatchEvent(new w.Event('visibilitychange'));await new Promise(r=>setTimeout(r,30));
 assert.equal(both.querySelector('.clock-second').getAttribute('transform'),'rotate(144 50 50)');
 assert.equal(digital.querySelector('.clock-seconds').textContent,'24');
 console.log('PASS clock: installed dashboard renders Digital, Analog, and Both with 12h local time and second-accurate hands.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
