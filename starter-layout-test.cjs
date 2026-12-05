const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const html=fs.readFileSync('extension/desktop.html','utf8'), bundle=fs.readFileSync('extension/groovy.js','utf8');
const state='groovy.workspace.v2',pinStore='groovy.pins.v1',look='groovy.appearance.v1';
const tick=()=>new Promise(resolve=>setTimeout(resolve,36));
function init(existing=false){
 const dom=new JSDOM(html,{url:'https://extension.test',runScripts:'outside-only'}),w=dom.window,d=w.document;
 const q=s=>d.querySelector(s),qa=s=>[...d.querySelectorAll(s)];
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
 w.localStorage.setItem('groovy.permission-setup.v1','seen');
 w.localStorage.setItem(look,JSON.stringify({nodeOpacity:66,accent:'Lilac',nodeTint:'#223344'}));
 w.fetch=()=>{throw Error('No network on startup')};
 let grant=false,reads=0;
 const events={added:new Set(),removed:new Set()};
 const listeners=set=>({addListener:f=>set.add(f),removeListener:f=>set.delete(f)});
 w.chrome={permissions:{contains:async p=>grant&&p.permissions?.includes('topSites'),request:async()=>true,onAdded:listeners(events.added),onRemoved:listeners(events.removed)},topSites:{get:async()=>{reads++;return [
  {url:'https://www.kaggle.com/notebook/private?key=dont-store',title:'Private Kaggle'},
  {url:'https://reddit.com/private?p=true',title:'Private Reddit'},
  {url:'https://www.reddit.com/duplicate'}, {url:'https://name:pw@bad.test/'},{url:'javascript:alert(1)'},
 ]}}};
 const dims={clientWidth:1357,clientHeight:682};
 for(const [prop,value] of Object.entries(dims))Object.defineProperty(w.HTMLElement.prototype,prop,{get(){return this.matches('.node-viewport')?value:0}});
 w.requestAnimationFrame=fn=>w.setTimeout(fn,0);w.cancelAnimationFrame=w.clearTimeout.bind(w);
 if(existing){
  w.localStorage.setItem(state,JSON.stringify({active:'d',boards:[{id:'d',name:'Saved',...(existing==='horizontal'?{starterLayout:true,widgetShowcase:true,horizontalZones:true}:{}),widgets:[{id:'saved-mail',type:'gmail',title:'Existing Gmail',...(existing==='horizontal'?{starterZone:'connected'}:{}),nodeX:800,nodeY:355,nodeWidth:330,nodeHeight:340},{id:'clock',type:'clock',title:'Local time',...(existing==='horizontal'?{starterZone:'daily'}:{}),nodeX:75,nodeY:97,nodeWidth:230,nodeHeight:110}],canvasPositions:{'ui-chat':{nodeWidth:420,nodeHeight:510},['ui-pin-'+encodeURIComponent('https://www.wikipedia.org/')]:{nodeX:42,nodeY:26}}}]}));
 }
 w.eval(bundle);
 const press=async name=>{const b=qa('button').find(x=>x.getAttribute('aria-label')===name||x.textContent.trim()===name);assert.ok(b,name);b.click();await tick()};
 const allow=async on=>{grant=on;for(const f of events[on?'added':'removed'])f({permissions:['topSites']});await tick()};
 return {w,q,qa,press,allow,getReads:()=>reads};
}
const names=env=>env.qa('#grid article.favorite:not(.shortcut) a').map(x=>x.textContent);
function box(n){return ['left','top','width','height'].map(k=>parseFloat(n.style[k]))}
function event(w,node,type,dt,x=600,y=380){
 const e=new w.MouseEvent(type,{clientX:x,clientY:y,bubbles:true,cancelable:true});
 Object.defineProperty(e,'dataTransfer',{value:dt});node.dispatchEvent(e);
}
(async()=>{
 const fresh=init(),existing=init(true),horizontal=init('horizontal');
 try{
  const {w,q,qa,press}=fresh;
  await tick();
  assert.equal(fresh.getReads(),0);assert.equal(names(fresh).length,16);assert.equal(names(fresh)[0],'YouTube');
  assert.equal(new Set(qa('#grid article.favorite').map(n=>n.style.top)).size,2);
  const planner=q('#grid article.tasksWork');
  assert.ok(planner);
  assert.equal(q('[data-dock-shortcut="ui-tasks"]'),null);
  assert.equal(planner.querySelector('[data-task-style]').dataset.taskStyle,'paper');
  assert.ok(box(planner)[0]<40&&box(planner)[2]>=380&&box(planner)[3]>=460);
  assert.ok(existing.q('#grid article.tasksWork [data-task-style="glass"]'));
  assert.deepEqual(box(q('article.clock')),[679,0,440,200]);
  assert.ok(box(q('article.calendar'))[3]>=500);
  assert.deepEqual(box(q('article.chat')).slice(2),[560,460]);
  assert.ok(box(q('article.chat'))[1]<box(q('article.youtube'))[1],'AI Chat occupies the upper-right Daily Desk spot');
  assert.ok(box(q('article.chat'))[0]>box(planner)[0]&&box(q('article.chat'))[0]<1900);
  const cards=qa('#grid article').map(box);
  for(const type of ['gmail','drive','youtube','facebook','social','api','webpage','display','search','stopwatch','dice','tarot'])assert.ok(q('#grid article.'+type),type+' should be present by default');
  const expected=['tasksWork','websearch','calendar','clock','note','links','market','dailyFocus','weather','amazon','shopping','chat','tabsWork','breathing','tabRecycle'];
  for(const type of expected)assert.ok(q('#grid article.'+type),type+' should be in the Daily Desk');
  assert.equal(qa('#grid article').length,expected.length+16+12);
  assert.deepEqual(box(planner).slice(2),[436,501]);
  assert.equal(existing.q('[aria-label="Widget groups"]'),null);
  for(const [i,[x,y,a,b]] of cards.entries())for(const [u,v,c,d] of cards.slice(i+1))
   assert.ok(x+a<=u || u+c<=x || y+b<=v || v+d<=y,'no overlapping starter tiles');
  const [,tx,ty,z]=q('#grid').style.transform.match(/translate3d\(([-.\d]+)px,\s*([-.\d]+)px,\s*0(?:px)?\)\s*scale\(([-.\d]+)\)/).map(Number);
  for(const [x,y,a,b] of cards.filter(box=>box[0]<1900))assert.ok(x*z+tx>=0&&y*z+ty>=0&&(x+a)*z+tx<=1357&&(y+b)*z+ty<=682);
  const daily=q('#grid').style.transform;
  assert.equal(q('.starter-zone-nav button[aria-pressed=true]').getAttribute('aria-label'),'Daily desk');
  const [searchX,searchY,,searchH]=box(q('article.websearch'));
  assert.ok(searchX>box(planner)[0]+box(planner)[2] && Math.abs(searchY-box(planner)[1])<5);
  assert.ok(box(q('article.clock'))[1]+box(q('article.clock'))[3]<searchY);
  assert.ok(qa('#grid article.favorite').every(n=>{const [x,y,,h]=box(n);return x>=440 && y>=searchY+searchH && y+h<box(q('article.note'))[1]}),'shortcuts below search, above center widgets');
  assert.ok(box(planner)[0]<box(q('#grid article.youtube'))[0]);
  assert.ok(box(q('#grid article.youtube'))[0]<box(q('#grid article.api'))[0]);
  assert.ok(Math.abs(box(q('#grid article.api'))[1]-box(q('article.clock'))[1])<20,'the right zone starts beside the left one, not below');
  await press('Connected apps');assert.notEqual(q('#grid').style.transform,daily);
  const center=q('#grid').style.transform;
  assert.equal(q('.starter-zone-nav button[aria-pressed=true]').getAttribute('aria-label'),'Connected apps');
  await press('Tools');assert.notEqual(q('#grid').style.transform,center);
  await press('Daily desk');assert.equal(q('#grid').style.transform,daily);
  await press('＋ Add widget');
  for(const label of ['Gmail','Google Drive','YouTube feed','Facebook','Social feed','Feeds & Live Data','Data display','Web page','Site search','Tab Recycle Bin','Stopwatch','Dice','Groovy Tarot'])assert.ok(qa('#drawer button').some(b=>b.getAttribute('aria-label')===label||b.textContent===label),label+' must remain in Add widget');
  await press('Close widget library');
  assert.equal(w.document.documentElement.style.getPropertyValue('--flyout-alpha'),'66%');
  assert.equal(w.document.documentElement.style.getPropertyValue('--board-tint'),'#223344');
  assert.equal(w.document.documentElement.dataset.accent,'Lilac');
  await fresh.allow(true);assert.equal(fresh.getReads(),1);
  assert.deepEqual(names(fresh).slice(0,2),['Kaggle','Reddit']);assert.equal(names(fresh).length,16);
  assert.equal(q('#grid article.favorite a').href,'https://www.kaggle.com/');
  assert.ok(!w.localStorage.getItem(pinStore));
  await fresh.allow(false);assert.equal(names(fresh)[0],'YouTube');

  await press('Site gallery');
  const source=q('#site-library button[title="kaggle.com"]'),pane=q('.node-viewport');
  assert.ok(source?.draggable);
  const data={},dt={get types(){return Object.keys(data)},setData:(k,v)=>data[k]=v,getData:k=>data[k]};
  event(w,source,'dragstart',dt);assert.equal(data['application/x-groovy-catalog-site'],'kaggle');
  event(w,pane,'dragover',dt);await tick();assert.equal(q('.drop-indicator').textContent,'Drop to place shortcut');
  event(w,pane,'drop',dt);await tick();
  const made=q('#grid article.shortcut.favorite');
  assert.equal(made?.querySelector('a').href,'https://kaggle.com/');
  assert.equal(made.style.left,Math.round((600-tx)/z)+'px');assert.equal(made.style.top,Math.round((380-ty)/z)+'px');
  data['application/x-groovy-catalog-site']='https://bad.test/';event(w,pane,'drop',dt);await tick();assert.equal(qa('#grid article.shortcut').length,1);
  data['application/x-groovy-catalog-site']='kaggle';
  await press('Lock layout');event(w,pane,'drop',dt);await tick();assert.equal(qa('#grid article.shortcut').length,1);

  assert.ok(existing.q('article.gmail[data-id=saved-mail]'));
  assert.deepEqual(box(existing.q('article.clock')),[75,97,230,110]);
  assert.deepEqual(box(existing.q('article.chat')).slice(2),[420,510]);
  assert.equal(existing.q('article.favorite').style.left,'42px');
  await existing.allow(true);
  assert.equal(names(existing)[0],'Wikipedia','customized coordinates and pins are not replaced automatically');
  await existing.press('Edit favorites');await existing.press('Use most visited');await existing.press('Save pins');
  assert.equal(names(existing)[0],'Kaggle');assert.equal(names(existing).length,16);
  const oldChat=box(existing.q('article.chat')),oldClock=box(existing.q('article.clock'));
  await existing.press('Edit AI Chat');await existing.press('Place AI Chat on the right');
  const rightChat=box(existing.q('article.chat'));
  assert.equal(rightChat[2],560,existing.q('.canvas-info').textContent);
  assert.ok(rightChat[0]>oldChat[0]);assert.deepEqual(box(existing.q('article.clock')),oldClock);
  existing.w.document.body.dispatchEvent(new existing.w.KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true,cancelable:true}));await tick();
  assert.deepEqual(box(existing.q('article.chat')),oldChat);
  const customClock=box(horizontal.q('article.clock')),customMail=box(horizontal.q('article.gmail'));
  await horizontal.press('Canvas controls');await horizontal.press('Use screenshot layout');
  assert.deepEqual(box(horizontal.q('article.clock')),[679,0,230,110]);
  assert.deepEqual(box(horizontal.q('article.gmail')),customMail);
  horizontal.w.document.body.dispatchEvent(new horizontal.w.KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true,cancelable:true}));await tick();
  assert.deepEqual(box(horizontal.q('article.clock')),customClock);
  assert.deepEqual(box(horizontal.q('article.gmail')),customMail);
  console.log('PASS starter dashboard, opt-in ranking and revocation, saved board preservation, color, and gallery drag-to-canvas.');
 }finally{fresh.w.close();existing.w.close();horizontal.w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
