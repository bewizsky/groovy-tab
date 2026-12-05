const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
const q=s=>d.querySelector(s),tick=()=>new Promise(ok=>setTimeout(ok,35));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.chrome={permissions:{contains:async()=>false}};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
w.requestAnimationFrame=fn=>w.setTimeout(fn,0);
let now=0;Object.defineProperty(w.performance,'now',{value:()=>now});
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
async function hit(label){
 const b=[...d.querySelectorAll('button')].find(x=>x.textContent.trim()===label||x.getAttribute('aria-label')===label);
 assert.ok(b,label);b.click();await tick();
}
const cue=()=>q('.breath-cue').textContent,count=()=>q('.breath-count').textContent,step=()=>q('.breath-steps li[aria-current=step]').textContent;
async function at(ms){now=ms;await new Promise(ok=>setTimeout(ok,90))}
(async()=>{
 await tick();assert.equal(d.querySelectorAll('article.breathing').length,1);
 const breathing=q('article.breathing');
 assert.equal(breathing.dataset.breathRound,'true');
 assert.deepEqual([breathing.style.width,breathing.style.height],['270px','226px']);
 assert.ok(q('article.breathing .resize-drag'));assert.equal(d.querySelectorAll('.breath-outline circle').length,2);
 assert.match(cue(),/Ready.*4 seconds/);assert.equal(count(),'4s');assert.equal(step(),'Inhale');
 await hit('Start breathing');assert.match(cue(),/Breathe in/);
 await at(1001);assert.equal(count(),'3s');
 await at(4000);assert.equal(step(),'Hold');assert.match(cue(),/after breathing in/);
 await at(8000);assert.equal(step(),'Exhale');assert.match(cue(),/Breathe out/);
 await hit('Pause breathing');await at(15000);assert.match(cue(),/^Paused/);assert.equal(step(),'Exhale');
 await hit('Resume breathing');await at(19000);assert.match(cue(),/after breathing out/);assert.equal(step(),'Hold');
 await at(23000);assert.match(cue(),/Breathe in/);assert.equal(count(),'4s');
 await hit('Reset breathing');assert.match(cue(),/Ready/);assert.equal(count(),'4s');assert.equal(step(),'Inhale');
 console.log('PASS add Box Breathing to canvas, four 4-second phases, pause/resume, cycle, and reset.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
