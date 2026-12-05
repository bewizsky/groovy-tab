const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('extension/desktop.html','utf8'),bundle=fs.readFileSync('extension/groovy.js','utf8');
const prefs='groovy.appearance.v1', key='groovy.workspace.v2', seedKey='groovy.wallpaper.palette.v1';
const tick=()=>new Promise(ok=>setTimeout(ok,25));
const jpeg='data:image/jpeg;base64,AAAB';
const pixels=new Uint8ClampedArray(Array.from({length:40},(_,i)=>i<32?[28,172,111,255]:[220,70,65,255]).flat());
function start(saved={}){
 const w=new JSDOM(html,{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
 w.localStorage.setItem('groovy.permission-setup.v1','seen');
 w.localStorage.setItem(prefs,JSON.stringify({theme:'Dark',nodeTint:'#973d63',accent:'Apricot',...saved}));
 w.localStorage.setItem(key,JSON.stringify({active:'b',boards:[{id:'b',name:'Test',widgets:[
  {type:'clock',title:'Accent test',id:'auto',nodeX:20,nodeY:99},
  {type:'clock',title:'Custom test',id:'custom',color:'Berry',nodeX:400,nodeY:99}
 ]}]}));
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
 w.createImageBitmap=async()=>({width:1200,height:800,close(){}});
 w.HTMLCanvasElement.prototype.getContext=()=>({drawImage(){},getImageData(){return {data:pixels}}});
 w.HTMLCanvasElement.prototype.toDataURL=()=>jpeg;
 w.fetch=()=>{throw Error('The wallpaper palette must not use network')};
 if(saved.backdrop==='Local image'){w.localStorage.setItem('groovy.wallpaper.v1',jpeg);w.localStorage.setItem(seedKey,'#1cac6f')}
 w.eval(bundle);return w;
}
(async()=>{
 const pure=await import('../src/wallpaper-palette.mjs');
 assert.equal(pure.wallpaperSeed(pixels),'#1cac6f');
 assert.equal(pure.wallpaperSeed(new Uint8Array([255,0,0,0])),null);
 assert.equal(pure.wallpaperSeed(new Uint8Array([139,139,139,255])),'#8b8b8b');
 assert.equal(pure.wallpaperColors('bad CSS'),null);
 assert.notEqual(pure.wallpaperColors('#bb6041').surface,pure.wallpaperColors('#bb6041',true).surface);
 const w=start(),d=w.document,root=d.documentElement;
 const click=async label=>{const b=[...d.querySelectorAll('button')].find(n=>n.textContent.trim()===label||n.getAttribute('aria-label')===label);assert.ok(b,label);b.click();await tick();return b};
 try{
  assert.equal(root.dataset.wallpaperPalette,undefined);
  const before=w.localStorage.getItem(key);
  await click('Configure Groovy Tab');await click('Background');
  const swatches=()=>d.querySelectorAll('.wallpaper-match-swatches i').length;
  assert.equal(swatches(),3);
  const toggle=await click('Match colors to background');assert.equal(toggle.getAttribute('aria-pressed'),'true');assert.equal(root.dataset.wallpaperPalette,'true');
  assert.equal(d.querySelector('[data-id=auto]').dataset.wallpaperMatch,'true');
  assert.equal(d.querySelector('[data-id=custom]').dataset.wallpaperMatch,undefined);
  const first=root.style.getPropertyValue('--accent');
  await click('Copper Horizon');assert.notEqual(root.style.getPropertyValue('--accent'),first);
  const copper=root.style.getPropertyValue('--accent');
  const input=d.querySelector('input[type=file]');Object.defineProperty(input,'files',{value:[new w.File(['ok'],'image.png',{type:'image/png'})]});
  await click('Use my image');
  assert.equal(w.localStorage.getItem(seedKey),'#1cac6f');assert.notEqual(root.style.getPropertyValue('--accent'),copper);
  assert.match(d.body.style.backgroundImage,/data:image\/jpeg;base64,AAAB/);
  const persisted=JSON.parse(w.localStorage.getItem(prefs)),next=start(persisted);
  try{assert.equal(next.document.documentElement.style.getPropertyValue('--accent'),root.style.getPropertyValue('--accent'))}finally{next.close()}
  await click('Match colors to background');assert.equal(root.dataset.wallpaperPalette,undefined);
  assert.equal(root.style.getPropertyValue('--accent'),'');assert.equal(root.dataset.accent,'Apricot');
  assert.equal(root.style.getPropertyValue('--board-tint'),'#973d63');assert.equal(w.localStorage.getItem(key),before);
  await click('Remove saved image');assert.equal(w.localStorage.getItem(seedKey),null);
  console.log('PASS wallpaper palette: opt-in, instant presets, local image sampling, persistence, untouched custom nodes, and reversible manual colors.');
 }finally{w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
