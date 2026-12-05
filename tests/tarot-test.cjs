const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{JSDOM}=require('jsdom');
const home=path.dirname(__dirname),bundle=fs.readFileSync(path.join(home,'extension/groovy.js'),'utf8'),html=fs.readFileSync(path.join(home,'extension/desktop.html'),'utf8');
const dom=new JSDOM(html,{url:'https://groovy.test/',runScripts:'outside-only'}),w=dom.window,d=w.document;
const q=s=>d.querySelector(s),tick=()=>new Promise(r=>setTimeout(r,20));
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.fetch=()=>{throw Error('No network from Tarot')};
w.eval(bundle);
const tap=async name=>{const button=[...q('article.tarot').querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===name||b.textContent.trim()===name);assert.ok(button,name);button.click();await tick()};
const title=()=>q('.tarot-copy h3').textContent;
const set=async key=>{const sel=q('select[aria-label="Choose tarot deck"]');sel.value=key;sel.dispatchEvent(new w.Event('change',{bubbles:true}));await tick()};
(async()=>{
 await tick();assert.ok(q('article.tarot'));assert.equal(title(),'The Fool');
 assert.match(q('.tarot-type').textContent,/Major Arcana/);assert.match(q('.tarot-copy').textContent,/Ask yourself/);
 await tap('Next card');assert.equal(title(),'The Magician');await tap('Previous card');assert.equal(title(),'The Fool');
 const seen=new Set();
 for(let i=0;i<78;i++){
  assert.ok(!seen.has(title()),title()+' should not repeat');seen.add(title());
  const asset=q('.tarot-illustration img').getAttribute('src');assert.ok(fs.existsSync(path.join(home,'extension',asset)),asset+' must ship');
  await tap('Next card');
 }
 assert.equal(title(),'The Fool');assert.match(q('.tarot-nav').textContent,/1 \/ 78/);
 await set('major');await tap('Shuffle');const first=title();assert.notEqual(first,'The Fool');
 await tap('Next card');assert.notEqual(title(),first);await tap('Previous card');assert.equal(title(),first);
 assert.match(q('.tarot-nav').textContent,/1 \/ 22/);
 await set('Cups');assert.equal(title(),'Ace of Cups');assert.match(q('.tarot-type').textContent,/Minor Arcana.*Cups/);
 await tap('Previous card');assert.equal(title(),'King of Cups');assert.match(q('.tarot-type').textContent,/Court card/);
 const section=q('.tarot-reading');section.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));await tick();assert.equal(title(),'Ace of Cups');
 assert.match(w.localStorage.getItem('groovy.workspace.v2'),/"tarotFilter":"Cups"/);
 assert.match(q('article.tarot').textContent,/reflection, not prediction/i);
 console.log('PASS 78 distinct cards, local art, typed deck filters, shuffle, forward/back, keyboard and saved deck preference.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
