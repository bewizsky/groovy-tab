const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const D=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only',pretendToBeVisual:true}),w=D.window,d=w.document;
const tick=()=>new Promise(r=>setTimeout(r,42)),calls=[],permEvents=new Set();
let allowed=false,num=123,bad=false,denyRequests=0;
const specs={origins:['https://xkcd.com/*','https://imgs.xkcd.com/*']};
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==','base64');
const scope=o=>assert.deepEqual(JSON.parse(JSON.stringify(o)),specs);
w.localStorage.setItem('groovy.workspace.v2',JSON.stringify({active:'test',boards:[{id:'test',name:'Test',widgets:[{id:'comic',type:'xkcd',title:'xkcd Comics'}]}]}));
w.localStorage.setItem('groovy.permission-setup.v1','seen');w.TextDecoder=TextDecoder;
w.chrome={permissions:{contains:async spec=>{scope(spec);return allowed},request:async spec=>{scope(spec);denyRequests++;allowed=true;return true},onRemoved:{addListener:f=>permEvents.add(f),removeListener:f=>permEvents.delete(f)}}};
w.fetch=async(url,options)=>{
 assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');calls.push(url);
 if(url==='https://xkcd.com/info.0.json')return Response.json({num,safe_title:'Strip '+num,alt:'Official alt text',img:bad?'https://tracking.test/evil.png':'https://imgs.xkcd.com/comics/test_'+num+'.png'});
 assert.equal(url,'https://imgs.xkcd.com/comics/test_'+num+'.png');return new Response(png);
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
const q=s=>d.querySelector('article.xkcd '+s);
async function hit(label){const b=[...d.querySelectorAll('article.xkcd button')].find(x=>x.getAttribute('aria-label')===label||x.textContent.trim()===label);assert.ok(b,label);b.click();await tick()}
(async()=>{
 await tick();assert.equal(calls.length,0);assert.equal(denyRequests,0);
 await hit('Enable xkcd');assert.equal(denyRequests,1);assert.equal(calls.length,2);
 assert.equal(q('.xkcd-picture').title,'Official alt text');assert.match(q('.xkcd-comic img').src,/^data:image\/png/);
 assert.equal(q('footer a').href,'https://xkcd.com/123/');assert.equal(q('a[title="CC BY-NC 2.5"]').href,'https://xkcd.com/license.html');
 await hit('Refresh comic');assert.equal(calls.length,3);
 num=124;await hit('Refresh comic');assert.equal(calls.length,5);assert.equal(q('header strong').textContent,'Strip 124');
 num=125;bad=true;await hit('Refresh comic');assert.equal(calls.length,6);assert.equal(q('.xkcd-comic img'),null);assert.equal(q('footer a').href,'https://xkcd.com/125/');
 allowed=false;for(const f of permEvents)f(specs);await tick();assert.equal(q('.xkcd-comic img'),null);assert.match(q('output').textContent,/removed/);
 console.log('PASS xkcd widget: permission gate, original alt text and attribution, refresh, safe same-strip cache, and rejected foreign image.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
