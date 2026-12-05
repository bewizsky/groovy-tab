const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('extension/desktop.html','utf8'),bundle=fs.readFileSync('extension/groovy.js','utf8');
const tick=()=>new Promise(ok=>setTimeout(ok,25));
const local='groovy.workspace.v2';
function dashboard(reduced){
 const w=new JSDOM(html,{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
 w.matchMedia=q=>({matches:reduced&&q.includes('reduced-motion')});
 w.localStorage.setItem('groovy.permission-setup.v1','seen');
 w.localStorage.setItem(local,JSON.stringify({active:'board',boards:[{id:'board',name:'Board',widgets:[{id:'site',type:'webpage',title:'Example',webpageUrl:'https://example.org/'}],dock:[]}]}));
 w.eval(bundle);
 return {d,w};
}
(async()=>{
 const style=fs.readFileSync('extension/motion-polish.css','utf8');
 assert.match(style,/--scroll-pigment:var\(--wall-highlight,var\(--accent/);
 assert.match(style,/#workspace article\{[^}]+--scroll-thumb/);
 assert.match(style,/prefers-reduced-motion/);
 for(const reduced of [false,true]){
  const {w,d}=dashboard(reduced);
  try{
   const close=d.querySelector('.web-node-close');assert.ok(close,'web node has a direct close button');
   assert.equal(close.getAttribute('aria-label'),'Close web node');
   close.getBoundingClientRect=()=>({width:24,height:24,left:100,top:200});
   close.click();await tick();
   assert.equal(d.querySelector('article.webpage'),null);
   assert.equal(JSON.parse(w.localStorage.getItem(local)).boards[0].widgets.length,0);
   const burst=d.querySelector('.groovy-close-burst');
   assert.equal(Boolean(burst),!reduced);
   if(burst){assert.equal(burst.style.top,'212px');burst.dispatchEvent(new w.Event('animationend'));assert.equal(d.querySelector('.groovy-close-burst'),null)}
   d.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true,cancelable:true}));await tick();
   assert.ok(d.querySelector('article.webpage'),'Ctrl+Z restores a closed website node');
  }finally{w.close()}
 }
 console.log('PASS theme scroll tokens, web node close, synchronized glow, cleanup, and reduced motion.');
})().catch(e=>{console.error(e);process.exitCode=1});
