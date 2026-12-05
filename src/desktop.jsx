import {focusChatLayout} from './chat-focus.mjs';
import {openOrFocus,installTabReuse} from './open-or-focus.js';
import {presetWallpaperSeeds,hexColor,wallpaperColors,sampleWallpaper} from './wallpaper-palette.mjs';
import {coins,lists as marketLists,tickerRows,closes,historicalChange,sparkline} from './market-data.js';
import {ApiNode} from './api-node.jsx';
import {WebpageNode,embeddedPage} from './webpage-node.jsx';
import {assistedDrop,makeRoomDrop} from './assisted-layout.mjs';
import {nearestCity} from './nearest-city.js';
import {KEEP_HOME,keepNoteLink} from './keep-links.js';
import {conditions,weatherLandscape,weatherLooks} from './weather-scenes.js';
import {GALLERY_DRAG_TYPE,galleryTransfer} from './gallery-drag.js';
import {TopSitesProvider} from './top-sites.jsx';
import shortcutSites from './site-catalog.json';
import {ClockNode,clockMode} from './clock-node.jsx';
import {QuickLinks} from './quick-links.jsx';
import {CalendarNode} from './calendar-node.jsx';
import {DailyFocus} from './daily-focus.jsx';
import {MemoryGame,MergeGame} from './mini-games.jsx';
import {XkcdNode} from './xkcd-node.jsx';
import {GraphicStudio} from './graphic-studio.jsx';
import {SecondaryRail} from './rail-polish.jsx';
import {WidgetStore} from './widget-store.jsx';
import {TarotNode} from './tarot-node.jsx';
import {StopwatchNode,DiceNode} from './simple-tools.jsx';
import {TicTacToeGame,PatternGame} from './extra-games.jsx';
import {safeClips} from './clip-data.js';
import {ClipInbox} from './clip-inbox.jsx';
import {XDesk} from './x-desk.jsx';
import {BoxBreathing} from './box-breathing.jsx';
import React,{useState,useRef,useEffect,useLayoutEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {SearchWidget,FavoriteTile,LaunchTools,usePins,Chat,siteFor,preserveLegacyPins,pinCustomOrder} from './panels.jsx';
import {TabRecycle} from './tab-recycle.jsx';
import {TabsWorkbench} from './tab-workbench.jsx';
import {getLiveWorkflowData} from './workflow-live.js';
import {WorkflowPanel,workflowSourceTypes,safeWorkflowEdges,workflowUpstream,workflowWirePlan,workflowOutputHint,workflowResultRoute,workflowPorts} from './workflow-panel.jsx';
import {TaskWorkbench,clearBoardReminders,appendWorkflowTasks,workflowTaskSnapshot} from './task-workbench.jsx';
import {SocialFeedNode} from './social-node.jsx';
import {createElement} from 'react';
import {restoreOnboardingAI} from './ai-session.js';
import {PermissionPanel,permissionsSetupKey} from './permission-panel.jsx';
import {ensurePermission} from './permission-setup.js';
import {ServiceNode} from './service-nodes.jsx';
const serviceTypes=new Set(['gmail','drive','youtube','facebook','shopping']);
import {materials,densities,corners,tileColors,boundedPercent,readTileAppearance,materialStyle} from './appearance-schema.js';
import {limit,nodeBoxes,worldDelta,zoomAt,fitNodes,resizeNode,shortcutIconSize} from './node-canvas.js';
import {parseCanvasFile} from './canvas-io.js';
import {validateWidgetWorkflow,widgetWorkflow,widgetField,mapWidgetOutput} from './widget-workflow.js';
const $ = id => document.getElementById(id);
const dialog=document.querySelector('dialog');
const root=createRoot($('workspace'));
installTabReuse(document);
const key='groovy.workspace.v2';
const uid = () => crypto.randomUUID();
const starter = (type,title,extra={}) => ({id:uid(),type,title,...extra});
const dockLimit=5;
const place=(nodeX,nodeY,nodeWidth,nodeHeight)=>({nodeX,nodeY,nodeWidth,nodeHeight});
const horizontalOffset={daily:0,connected:1910,tools:3560};
// Board coordinates traced from the supplied 1307 × 791 reference, without edit overlays.
const screenshotDesk=Object.freeze({
 clock:place(679,0,440,200),tasksWork:place(0,212,436,501),websearch:place(539,212,720,83),
 chat:place(1350,212,560,460),calendar:place(0,730,276,505),shopping:place(288,730,384,145),
 note:place(686,516,320,132),market:place(686,664,320,322),dailyFocus:place(686,999,320,226),
 weather:place(1018,516,260,300),tabsWork:place(1018,831,260,257),links:place(1018,1100,260,225),
 breathing:place(1350,686,270,226),amazon:place(1350,930,384,168),tabRecycle:place(1350,1110,484,238),resumeWork:place(288,925,270,150)
});
const screenshotPin=i=>i<16?place(448+(i%8)*114,301+Math.floor(i/8)*89,104,84):place(448+(i%8)*114,1365+Math.floor((i-16)/8)*92,104,84);
const freshBoard = name => {
  const tile=(zone,type,title,x,y,w,h,extra={})=>starter(type,title,{starterZone:zone,...(zone==='daily'&&screenshotDesk[type]||place(horizontalOffset[zone]+x,y,w,h)),...extra});
  return {id:uid(),name,starterLayout:true,widgetShowcase:true,horizontalZones:true,tasksLayoutV2:true,paperPlannerDefault:true,screenshotDesk:true,dock:[],widgets:[
    tile('daily','calendar','Calendar',20,535,276,505),
    tile('daily','clock','Local time',308,535,386,146),
    tile('daily','note','Scratchpad',706,325,318,132),
    tile('daily','links','Quick links',1036,903,260,210,{useFavorites:true}),
    tile('daily','market','Crypto watchlist',706,469,318,325,{assets:'Top coins'}),
    tile('daily','dailyFocus','Daily focus',706,805,318,226),
    tile('daily','weather','City weather',1036,325,260,296),
    tile('daily','amazon','Amazon search · affiliate',1308,733,384,168),
    tile('daily','breathing','Box Breathing',308,694,268,236),
    tile('daily','tabRecycle','Tab Recycle Bin',1308,913,484,238),
    tile('connected','gmail','Gmail',20,309,420,425),
    tile('connected','drive','Google Drive',454,309,480,425),
    tile('connected','youtube','YouTube',948,309,530,425),
    tile('connected','facebook','Facebook',20,748,420,410),
    tile('connected','social','Social feed',454,748,480,410),
    tile('tools','api','Feeds & Live Data',20,18,460,354),
    tile('tools','webpage','Web page',494,18,460,354),
    tile('tools','display','Data display',20,386,460,340),
    tile('tools','search','Site search',494,386,460,340),
    tile('tools','stopwatch','Stopwatch',20,740,302,283),
    tile('tools','dice','Dice',336,740,270,235),
    tile('tools','tarot','Groovy Tarot',620,740,421,395)
  ]};
};
const workflowStarters=[
  {id:'research',title:'Research tabs to action plan',description:'Group open research tabs and draft tasks in Paper Planner.',source:'tabsWork',inputTitle:'Tab Workbench',target:'tasksWork',outputTitle:'Paper Planner',mode:'tasks',prompt:'Group the open research tabs by topic. Draft up to three specific next actions, with a source link for each when available.'},
  {id:'handoff',title:'Project notes to email draft',description:'Turn notes into an email you can review in Gmail.',source:'note',inputTitle:'Project notes',target:'gmail',outputTitle:'Gmail',mode:'mail',prompt:'Turn my notes into a concise status email covering progress, blockers, and next steps. Ask me about any missing details.'},
  {id:'brief',title:'Article to research brief',description:'Summarize a pasted excerpt and keep the result in Scratchpad.',source:'workflowText',inputTitle:'Web excerpt',target:'note',outputTitle:'Scratchpad',mode:'answer',prompt:'Summarize the excerpt in three bullets. Separate confirmed facts from follow-up questions and preserve any source link.'}
];
function newWorkspace(name,kind,template){
  const b={id:uid(),name,workspaceKind:kind,starterLayout:true,widgets:[],dock:[]};
  if(template){
    const input=starter(template.source,template.inputTitle,{...place(0,120,350,425)});
    const output=starter(template.target,template.outputTitle,{...place(975,120,380,425)});
    const review=starter('reviewGate','Review result',{...place(456,620,390,190)});
    b.widgets.push(input,output,review);
    b.workflowEdges=[{from:input.id,to:'ui-chat'},{from:'ui-chat',to:review.id},{from:review.id,to:output.id}];
    b.workflowRecipe={workflowMode:template.mode,body:template.prompt};
  }
  return b;
}
const workspaceViewKey=id=>'groovy.workspace-view.v1:'+id;
function readWorkspaceView(id){
  try{
    const view=JSON.parse(localStorage.getItem(workspaceViewKey(id)));
    return view&&[view.x,view.y,view.z].every(Number.isFinite)&&view.z>0&&view.z<=5?view:null;
  }catch{return null}
}
const home=freshBoard('Daily Desk');
const initial = {boards:[home],active:home.id};
function read(){return JSON.parse(localStorage.getItem(key)) || initial}
if(!localStorage.getItem(key)){
  const legacy=localStorage.getItem('bewiz.desktop.v1');
  const start=legacy?JSON.parse(legacy):initial;
  if(legacy)for(const b of start.boards)for(const w of b.widgets)w.classic=true;
  localStorage.setItem(key,JSON.stringify(start));
}
let state=read();
if(state.boards.some(b=>!b.starterLayout))preserveLegacyPins(state);
const liveValues=new Map();
let cleaned=false;
for(const b of state.boards){
  const kept=b.widgets.filter(w=>w.type!=='weatherMetric');
  if(kept.length!==b.widgets.length){b.widgets=kept;cleaned=true}
  for(const w of b.widgets)if(w.type==='custom'&&w.demo&&w.path==='focus'&&w.title==='Daily focus'){w.type='dailyFocus';w.nodeHeight=Math.max(w.nodeHeight||0,190);cleaned=true}
}
for(const b of state.boards)for(const w of b.widgets){
  if(w.type==='custom' && w.endpoint && w.value!=='Refresh to load'){w.value='Refresh to load';cleaned=true}
}
if(cleaned)localStorage.setItem(key,JSON.stringify(state));
const board=()=>state.boards.find(b=>b.id===state.active) || state.boards[0];
function update(change,paint=true){
  const target=board().id;
  state=read();
  const current=state.boards.find(b=>b.id===target);
  if(current) change(current);
  let saved=true;
  try{localStorage.setItem(key,JSON.stringify(state))}catch{saved=false;alert('Workspace storage is full. Your change could not be saved.');state=read()}
  if(paint) render();
  return saved;
}
function edit(id,props,paint=true){return update(b=>Object.assign(b.widgets.find(w=>w.id===id)||{},props),paint)}
function el(tag,text,cls){const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node}
function button(text,run,cls){const n=el('button',text,cls);n.onclick=run;return n}
let widgetSettingsGuard=null,widgetStoreRoot=null;
function modal(title){widgetStoreRoot?.unmount();widgetStoreRoot=null;widgetSettingsGuard=null;dialog.classList.remove('configure');$('fields').classList.remove('keep-note-dialog');$('heading').textContent=title;$('fields').replaceChildren();$('status').textContent='';if(!dialog.open)dialog.showModal();return $('fields')}
function requestDialogClose(){
  if(widgetSettingsGuard){widgetSettingsGuard();return}
  dialog.close();
}
$('close').onclick=requestDialogClose;
dialog.addEventListener('cancel',event=>{
  if(!widgetSettingsGuard)return;
  event.preventDefault();requestDialogClose();
});
dialog.onclose=()=>{if(!dialog.open){widgetStoreRoot?.unmount();widgetStoreRoot=null;widgetSettingsGuard=null;$('fields').replaceChildren();$('status').textContent=''}};
function field(root,label,value='',kind='input',options=[]){
  const id=uid(), caption=el('label',label), control=el(kind);
  caption.htmlFor=id;control.id=id;
  options.forEach(v=>control.append(el('option',v)));
  control.value=value;root.append(caption,control);return control;
}
function actions(root,...items){const row=el('div',null,'actions');row.append(...items);root.append(row)}
function dateText(d,opts){return d.toLocaleDateString(undefined,opts)}
const clockFonts=['Space Grotesk','Digital Mono','Editorial Serif','System Sans'];
function clockText(){return new Date().toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',hour12:true})}
function setNodeGeometry(b,id,props){
  const w=b.widgets.find(x=>x.id===id);
  if(w)Object.assign(w,props);
  else{b.canvasPositions||={};b.canvasPositions[id]={...b.canvasPositions[id],...props}}
}
const lastCanvasMoves=new Map();
function moveNodes(boardId,ids,boxes,dx,dy,moved){
  if(board().id!==boardId)return false;
  let changed=false;
  const saved=update(b=>{
    if(b.locked||b.id!==boardId)return;
    for(const [id,box] of boxes){
      const current=b.widgets.find(x=>x.id===id)||b.canvasPositions?.[id];
      const neighbor=moved?.get(id);
      if(neighbor)setNodeGeometry(b,id,{nodeX:neighbor.x,nodeY:neighbor.y});
      else if(ids.has(id)||!Number.isFinite(current?.nodeX))setNodeGeometry(b,id,{nodeX:Math.round(box.x+(ids.has(id)?dx:0)),nodeY:Math.round(box.y+(ids.has(id)?dy:0))});
    }
    b.layerCounter=Math.max(b.layerCounter||0,...b.widgets.map(w=>w.layer||0),...Object.values(b.canvasPositions||{}).map(w=>w.layer||0))+1;
    for(const id of ids)setNodeGeometry(b,id,{layer:b.layerCounter});
    changed=true;
  });
  return saved&&changed;
}
function utilityNodes(b,pins){
  if(b.workspaceKind==='board')return [];
  if(b.workspaceKind==='workflow')return [{id:'ui-chat',type:'chat',title:'AI Chat',virtual:true,...place(397,100,522,460),...b.canvasPositions?.['ui-chat']}];
  // Keep the launcher shelf over Daily Desk without rewriting saved widget geometry.
  const dailyTop=Math.min(18,...b.widgets.filter(w=>w.starterZone==='daily'&&Number.isFinite(w.nodeY)).map(w=>w.nodeY));
  const standard=[
    ['ui-search','websearch','Web search',place(505,18,720,70),place(16,-235,564,72)],
    ['ui-chat','chat','AI Chat',place(1308,325,484,404),place(1000,-235,466,575)],
    ['ui-tabs','tabsWork','Tab workbench',place(1036,633,260,257),place(1000,348,365,235)],
    ['ui-tasks','tasksWork','Tasks',(b.widgetShowcase?place(20,18,436,501):b.paperPlannerDefault?place(20,18,386,480):place(308,483,386,b.tasksLayoutV2?302:250)),place(16,655,372,210)],
    ...(!b.widgets.some(w=>w.type==='shopping')?[['ui-shopping','shopping','eBay Shopping',place(308,b.horizontalZones?944:b.widgetShowcase?856:b.tasksLayoutV2?797:745,386,145),place(1000,608,365,225)]]:[]),
    ...(b.resume?[['ui-resume','resumeWork','Resume Card',place(1486,913,270,150),place(400,655,372,180)]]:[])
  ];
  const center=b.horizontalZones?{
    'ui-search':place(horizontalOffset.daily+540,dailyTop-266,720,70),
    'ui-chat':place(horizontalOffset.daily+1308,18,560,460)
  }:{};
  const list=standard.map(([id,type,title,next,legacy])=>({id,type,title,...(b.screenshotDesk&&screenshotDesk[type]?{...screenshotDesk[type],starterZone:'daily'}:center[id]?{...center[id],starterZone:'daily'}:b.starterLayout?next:legacy)}));
  const hasExtra=pins.length>16;
  pins.forEach(([name,url],i)=>{
    const pos=b.screenshotDesk?{...screenshotPin(i),starterZone:'daily'}:b.horizontalZones?{...place(horizontalOffset.daily+448+(i%8)*114,i<16?dailyTop-178+Math.floor(i/8)*86:1200+Math.floor((i-16)/8)*92,104,84),starterZone:'daily'}:b.starterLayout
      ?place((b.widgetShowcase?468:416)+(i%8)*114,104+Math.floor(i/8)*92+(i>=16&&hasExtra?720:0),104,84)
      :place(16+(i%6)*158,i<6?-127:-375-(Math.floor(i/6)-1)*124,150,112);
    list.push({id:'ui-pin-'+encodeURIComponent(url),type:'favorite',title:name,url,...pos});
  });
  // The same site may be pinned twice in older saved setups.
  return [...new Map(list.map(w=>[w.id,{...w,virtual:true,...b.canvasPositions?.[w.id]}])).values()];
}
const starters={reviewGate:'Review Gate',clipInbox:'Clip Inbox',gameTic:'Tic-Tac-Toe',gameEcho:'Neon Echo',xDesk:'X Desk',xkcd:'xkcd Comics',gameMemory:'Memory Match',gameMerge:'2048',tarot:'Groovy Tarot',stopwatch:'Stopwatch',dice:'Dice',tabRecycle:'Tab Recycle Bin',gmail:'Gmail',drive:'Google Drive',youtube:'YouTube feed',facebook:'Facebook',webpage:'Web page',api:'Feeds & Live Data',shopping:'Shopping',display:'Data display',clock:'Clock',dailyFocus:'Daily focus',breathing:'Box Breathing',note:'Notes',links:'Links',calendar:'Calendar',shortcut:'Shortcut',weather:'City Weather',social:'Social feed',market:'Crypto watchlist',search:'Site search',amazon:'Amazon search · affiliate'};
function addTile(type,before,position){
  if(board().locked)return;
  if(type==='shortcut')return shortcutForm(null,before,position);
  if(type==='webpage')return webAddressForm(null,position);
  const size=serviceTypes.has(type)?{wide:true,tall:true,nodeWidth:type==='facebook'?345:330,nodeHeight:type==='gmail'?430:type==='facebook'?390:310}
    :type==='amazon'?{nodeWidth:384,nodeHeight:168}:type==='api'?{nodeWidth:370,nodeHeight:335}:type==='social'?{wide:true,tall:true,nodeWidth:380,nodeHeight:420}
    :type==='clipInbox'?{nodeWidth:365,nodeHeight:390}:type==='reviewGate'?{nodeWidth:306,nodeHeight:182}:['gameTic','gameEcho'].includes(type)?{nodeWidth:275,nodeHeight:240}:type==='xDesk'?{nodeWidth:360,nodeHeight:340}:type==='xkcd'?{nodeWidth:435,nodeHeight:390}:type==='gameMemory'?{nodeWidth:306,nodeHeight:330}:type==='gameMerge'?{nodeWidth:312,nodeHeight:391}:type==='tarot'?{nodeWidth:421,nodeHeight:395}:type==='stopwatch'?{nodeWidth:302,nodeHeight:283}:type==='dice'?{nodeWidth:270,nodeHeight:235}:type==='tabRecycle'?{nodeWidth:445,nodeHeight:400}:type==='market'?{nodeWidth:530,nodeHeight:363,assets:'Top coins'}:type==='note'?{nodeWidth:280,nodeHeight:170}:type==='calendar'?{nodeWidth:270,nodeHeight:337}:type==='dailyFocus'?{nodeWidth:318,nodeHeight:226}:type==='breathing'?{nodeWidth:268,nodeHeight:236}:{};
  const item=starter(type,starters[type],{...size,...position});
  if(update(b=>{const pos=b.widgets.findIndex(w=>w.id===before);b.widgets.splice(pos<0?b.widgets.length:pos,0,item)}))return item.id;
}
function widgetPicker(position){
  if(board().locked)return;
  const fields=modal('Add widget'),mount=el('div',null,'canvas-widget-picker widget-store-mount');
  fields.append(mount);widgetStoreRoot=createRoot(mount);
  widgetStoreRoot.render(<WidgetStore starters={starters}
    onAdd={type=>{if(type!=='shortcut'&&type!=='webpage')dialog.close();addTile(type,null,position)}}
    onBuild={()=>builder(undefined,position)}/>);
}
function shortcutForm(w,before,position){
  const root=modal('Shortcut designer');
  const preview=el('div',null,'shortcut-preview'),iconPreview=el('span'),labelPreview=el('strong');preview.append(iconPreview,labelPreview);root.append(preview);
  const picker=el('section',null,'shortcut-site-picker');picker.setAttribute('aria-label','Pick a common website');root.append(picker);
  const filter=field(picker,'Find a website');filter.type='search';filter.placeholder='Search sites like YouTube or Gmail';
  const results=el('div',null,'shortcut-site-results');results.setAttribute('aria-label','Website choices');picker.append(results);
  const count=el('small',null,'shortcut-site-count');count.setAttribute('aria-live','polite');picker.append(count);
  const renderResults=()=>{
    results.replaceChildren();const q=filter.value.trim().toLocaleLowerCase();
    const list=shortcutSites.filter(site=>(site.name+' '+site.host).toLocaleLowerCase().includes(q));
    count.textContent=list.length>12?'Showing 12 of '+list.length+' · Search to find more':list.length?list.length+' sites':'No matching sites. You can enter a custom URL below.';
    for(const site of list.slice(0,12)){
      const pick=button('',()=>{title.value=site.name;url.value=site.url;symbol.value='';draw();count.textContent=site.name+' selected. Save to add it to the canvas.'},'shortcut-site-choice');
      pick.type='button';pick.setAttribute('aria-label','Choose '+site.name);pick.title=site.host;
      const img=el('img');img.src='site-icons/'+site.slug+'.svg';img.alt='';pick.append(img,el('span',site.name));results.append(pick);
    }
  };
  filter.oninput=renderResults;renderResults();
  const title=field(root,'Shortcut name',w?.title||''),url=field(root,'Website URL',w?.url||'https://');
  const symbol=field(root,'Emoji or symbol · optional',w?.shortcutSymbol||'');symbol.maxLength=14;
  const colors=['Automatic','Ocean','Mint','Lilac','Apricot','Slate'],color=field(root,'Shortcut color',w?.color||'Automatic','select',colors);
  const symbols=el('div',null,'shortcut-symbols');root.append(symbols);
  for(const value of ['★','◆','☀','☾','♥','⚡','🎬','♪','🧠','📷','📓','🎮','📚','🌐']){
    const choose=button(value,()=>{symbol.value=value;draw()});choose.title='Use '+value;symbols.append(choose);
  }
  symbols.append(button('Use site icon',()=>{symbol.value='';draw()}));
  function draw(){
    preview.dataset.color=color.value;labelPreview.textContent=title.value.trim()||'Shortcut';
    iconPreview.replaceChildren();
    const mark=siteFor(url.value);
    if(symbol.value.trim())iconPreview.textContent=symbol.value.trim();
    else if(mark){const img=el('img');img.src='site-icons/'+mark.slug+'.svg';img.alt='';iconPreview.append(img)}
    else iconPreview.textContent='↗';
  }
  for(const node of [title,url,symbol,color]){node.oninput=draw;node.onchange=draw}
  draw();
  actions(root,button('Save shortcut',()=>{try{
    const target=new URL(url.value.includes('://')?url.value:'https://'+url.value.trim());
    if(!['http:','https:'].includes(target.protocol)||target.username||target.password)throw Error();
    const props={title:title.value.trim()||target.hostname,url:target.href,color:color.value,shortcutSymbol:symbol.value.trim().slice(0,14)};
    if(w)edit(w.id,props);else update(b=>{const pos=b.widgets.findIndex(x=>x.id===before);b.widgets.splice(pos<0?b.widgets.length:pos,0,starter('shortcut',props.title,{...props,...position}))});dialog.close();
  }catch{$('status').textContent='Enter a valid HTTP or HTTPS URL without credentials.'}},'primary'));
}
function placeWebpage(url,title,position={}){
  if(board().locked)return;
  const item=starter('webpage',title||new URL(url).hostname,{...place(18,18,520,370),...position,webpageUrl:url});
  update(b=>{b.layerCounter=Math.max(b.layerCounter||0,...b.widgets.map(x=>x.layer||0),...Object.values(b.canvasPositions||{}).map(x=>x.layer||0))+1;b.widgets.push({...item,layer:b.layerCounter})});
  if(board().widgets.some(w=>w.id===item.id))window.dispatchEvent(new CustomEvent('groovy:focus-node',{detail:item.id}));
}
function webAddressForm(w,position){
  const root=modal(w?'Change web page':'Add web page');
  root.append(el('p','Add a public HTTPS website. Open it in Chrome or try an isolated preview when the site permits it.'));
  const url=field(root,'Public HTTPS page',w?.webpageUrl||'');url.type='url';url.maxLength=2048;
  actions(root,button(w?'Save page address':'Open as web node',()=>{
    if(board().locked)return;
    const safe=embeddedPage(url.value);
    if(!safe){$('status').textContent='Enter a public HTTPS URL without credentials or a custom port.';return}
    if(w)edit(w.id,{webpageUrl:safe});else placeWebpage(safe,'',position);
    dialog.close();
  },'primary'));
}
function keepDialog(w){
  const root=modal('Google Keep');
  root.classList.add('keep-note-dialog');
  const note=()=>board().widgets.find(item=>item.id===w.id);
  const original=keepNoteLink(note()?.keepNoteUrl);
  const link=el('a',original?'Open linked Keep note ↗':'Open Google Keep ↗','widget-action');
  link.href=original||KEEP_HOME;link.target='_blank';link.rel='noopener noreferrer';
  root.append(el('p','Copy your scratchpad text, then paste it into Google Keep. Edits do not sync.'));
  const copy=button('Copy scratchpad text',async()=>{
    const body=note()?.body;
    if(typeof body!=='string'||!body.trim()){ $('status').textContent='This scratchpad is empty.';return; }
    try{
      await navigator.clipboard.writeText(body);
      if(root.contains(copy))$('status').textContent='Copied. Open Keep and paste into a note.';
    }catch{if(root.contains(copy))$('status').textContent='Clipboard access is unavailable. Select and copy the text from your scratchpad instead.';}
  },'primary');
  actions(root,copy,link);
  const details=el('details',null,'keep-link-settings');
  details.append(el('summary',original?'Manage linked Keep note':'Link an existing Keep note'));
  const url=field(details,'URL of an open Google Keep note',original);url.type='url';url.maxLength=500;
  url.placeholder='https://keep.google.com/#NOTE/…';
  details.append(el('small','Open a note in Keep and copy its address. Only the link is saved to this scratchpad.'));
  const saveLink=button('Save Keep link',()=>{
    if(!note())return;
    const href=keepNoteLink(url.value);
    if(!href){$('status').textContent='Paste the address of an open note on keep.google.com.';return;}
    edit(w.id,{keepNoteUrl:href});url.value=href;link.href=href;link.textContent='Open linked Keep note ↗';
    details.querySelector('summary').textContent='Manage linked Keep note';remove.hidden=false;
    $('status').textContent='Keep note linked. Scratchpad text still stays on this device.';
  });
  const remove=button('Remove Keep link',()=>{
    if(!note())return;
    edit(w.id,{keepNoteUrl:''});url.value='';link.href=KEEP_HOME;link.textContent='Open Google Keep ↗';remove.hidden=true;
    details.querySelector('summary').textContent='Link an existing Keep note';$('status').textContent='Link removed. Your scratchpad and Google note were not deleted.';
  });
  remove.hidden=!original;actions(details,saveLink,remove);root.append(details);
}
function resizeGrip(card,w,box,zoom,onCustomize){
  const handle=button('',()=>{},'resize-drag');
  handle.type='button';
  if(w.type==='websearch')handle.classList.add('search-resize-grip');
  handle.title='Drag the corner to resize · arrow keys also work';
  handle.setAttribute('aria-label','Resize '+w.title);
  card.append(handle);
  const fit=(x,y)=>resizeNode(w,x,y);
  const paint=({nodeWidth,nodeHeight})=>{
    card.style.width=nodeWidth+'px';card.style.height=nodeHeight+'px';
    if(w.type==='favorite'||w.canvasIcon)card.style.setProperty('--launcher-size',shortcutIconSize(nodeWidth,nodeHeight)+'px');
  };
  const commit=next=>{
    paint(next);
    if(next.nodeWidth===box.width&&next.nodeHeight===box.height)return;
    onCustomize?.();
    update(b=>{if(!b.locked){
      const old=b.widgets.find(x=>x.id===w.id)||b.canvasPositions?.[w.id];
      setNodeGeometry(b,w.id,{...next,...(!Number.isFinite(old?.nodeX)?{nodeX:box.x,nodeY:box.y}:{})});
    }});
  };
  handle.onkeydown=e=>{
    const offset={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!offset)return;
    e.preventDefault();e.stopPropagation();
    const step=e.shiftKey?24:6;
    commit(fit(box.width+offset[0]*step,box.height+offset[1]*step));
    card.querySelector('.resize-drag')?.focus();
  };
  let cancelGesture=null;
  handle.onpointerdown=e=>{
    if(e.button!==0||cancelGesture)return;
    e.preventDefault();e.stopPropagation();
    const start={clientX:e.clientX,clientY:e.clientY},pointer=e.pointerId;
    const own=ev=>pointer==null||ev.pointerId==null||ev.pointerId===pointer;
    if(pointer!=null)try{handle.setPointerCapture?.(pointer)}catch{}
    card.classList.add('resizing');
    const size=ev=>{const d=worldDelta(start,ev,zoom);return fit(box.width+d.x,box.height+d.y)};
    const clear=()=>{cancelGesture=null;card.classList.remove('resizing');handle.onpointermove=handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=null};
    cancelGesture=()=>{clear();paint(fit(box.width,box.height))};
    handle.onpointermove=ev=>{if(own(ev))paint(size(ev))};
    handle.onpointerup=ev=>{if(own(ev)){clear();commit(size(ev))}};
    handle.onpointercancel=handle.onlostpointercapture=ev=>{if(own(ev))cancelGesture?.()};
  };
  return ()=>{cancelGesture?.();handle.remove()};
}
function searchForm(w){
  const root=modal('Configure site search');
  const address=field(root,'HTTPS search page',w.searchPage||''),param=field(root,'Query parameter',w.searchParam||'q');
  address.placeholder='https://example.org/search';
  root.append(el('p','Enter the search page and the parameter that holds the search terms. The tile previews the full destination before opening it.'));
  actions(root,button('Save search',()=>{try{
    const url=new URL(address.value.trim());
    if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!/^[-a-zA-Z0-9_]{1,48}$/.test(param.value))throw Error();
    edit(w.id,{searchPage:url.href,searchParam:param.value});dialog.close();
  }catch{$('status').textContent='Use a complete HTTPS address without a query, fragment or credentials, and a valid parameter name.'}},'primary'));
}
function siteSearch(card,w,locked){
  if(!w.searchPage){card.append(locked?el('p','Unlock to choose a search site.'):button('Choose search site',()=>searchForm(w)));return}
  const terms=field(card,'Search '+new URL(w.searchPage).hostname),preview=el('output'),open=el('a','Open search ↗','widget-action');
  open.target='_blank';open.rel='noopener noreferrer';open.hidden=true;
  terms.oninput=()=>{const dest=new URL(w.searchPage);dest.searchParams.set(w.searchParam,terms.value.trim());
    open.hidden=!terms.value.trim();preview.textContent=open.hidden?'':dest.href;
    if(open.hidden)open.removeAttribute('href');else open.href=dest.href;
  };
  card.append(preview,open);
}
function affiliateSearch(card){
  const disclosure=el('p','As an Amazon Associate I earn from qualifying purchases.','affiliate-disclosure');
  const form=el('form',null,'amazon-query');
  form.setAttribute('role','search');form.setAttribute('aria-label','Amazon affiliate search');
  const terms=el('input');terms.type='search';terms.placeholder='Search Amazon';terms.required=true;terms.maxLength=150;terms.setAttribute('aria-label','Search Amazon');
  const open=el('button','⌕','amazon-search-submit');open.type='submit';open.setAttribute('aria-label','Search Amazon (affiliate)');
  open.title='Search Amazon (affiliate)';
  form.onsubmit=e=>{
    e.preventDefault();const query=terms.value.trim();if(!query)return;
    const url=new URL('https://www.amazon.com/s');
    url.searchParams.set('k',query);url.searchParams.set('tag','eyeforai-20');
    void openOrFocus(url.href).catch(()=>window.open(url.href,'_blank','noopener,noreferrer'));
  };
  form.append(terms,open);card.append(form,disclosure);
}
function LinkedWorkflowInputs({items}){
 if(!items?.length)return null;
 return <details className="scratchpad-linked" open={items.some(s=>s.id==='chat-answer')}>
  <summary>Linked results · {items.length}</summary>
  {items.map(source=><div key={source.id}><strong>{source.title}</strong>{source.id==='chat-answer'?<>
   {source.workflowData?.text&&<pre>{source.workflowData.text}</pre>}
   {source.workflowData?.image&&<img className="linked-result-image" src={'data:'+source.workflowData.image.mime+';base64,'+source.workflowData.image.data} alt="Image returned by AI Chat"/>}
   </>:<>
    {source.linkedImages?.map(({id,url,title})=><img className="linked-result-image" key={id} src={url} alt={title}/>)}
    {(source.workflowData||source.workflowSnapshot||source.body||source.url||!source.linkedImages?.length)&&<pre>{JSON.stringify(source.workflowData??{text:source.workflowSnapshot||source.body||'',...(source.url?{url:source.url}:{})},null,2)}</pre>}
   </>}</div>)}
 </details>;
}
function Tile({w,b,editing,box,zoom,selected,pick,shiftNodes,getDragging,previewPlacement,wireFrom,chooseWire,docked=false,onDock,onDragDock,onUndock,onCustomize,workflow,pendingWire,wireClick,wireDrag,wireHint,runMark,replay,linkedInputs,chatFocused,onToggleChatFocus,workflowPortsVisible,mappedWidget}){
  const bodyRef=useRef(null),cardRef=useRef(null),suppressClick=useRef(false);
  const iconShortcut=w.type==='favorite'||(w.type==='shortcut'&&w.canvasIcon);
  const free=w.type==='websearch'||iconShortcut;
  useLayoutEffect(()=>{
    if(iconShortcut||w.type==='note'||w.type==='webpage'||w.type==='api'||w.type==='clock'||w.type==='dailyFocus'||w.type==='breathing'||w.type==='calendar'||w.type==='links'||w.type==='social'||w.type==='display'||['reviewGate','clipInbox','gameTic','gameEcho','xDesk','tabRecycle','stopwatch','dice','tarot','gameMemory','gameMerge','xkcd'].includes(w.type)||['workflowText','workflowReplay','workflowProject'].includes(w.type)||w.virtual||serviceTypes.has(w.type))return;
    const card=bodyRef.current;card.replaceChildren();
    if(w.type==='shortcut'){if(w.url){const link=el('a',w.title+' ↗','shortcutlink');link.target='_blank';link.rel='noopener noreferrer';link.href=w.url;const mark=siteFor(w.url);if(w.shortcutSymbol){const emoji=el('span',w.shortcutSymbol,'shortcut-emoji');emoji.setAttribute('aria-hidden','true');link.prepend(emoji)}else if(mark){const icon=el('img',null,'shortcut-mark');icon.src='site-icons/'+mark.slug+'.svg';icon.alt='';link.prepend(icon)}card.append(link,el('small',new URL(w.url).hostname))}else card.append(b.locked?el('p','Unlock to set destination'):button('Set destination',()=>shortcutForm(w)))}
    if(w.type==='image'){const img=el('img',null,'image-drop-content');img.src=w.imageData;img.alt=w.title;card.append(img)}
    if(w.type==='search')siteSearch(card,w,b.locked);
    if(w.type==='amazon')affiliateSearch(card);
    if(w.type==='weather'){
      weatherNode(card,w,b);
      const sync=e=>{if(e.detail?.id===w.id&&e.detail.origin!==card){card.replaceChildren();weatherNode(card,w,b)}};
      window.addEventListener('groovy:weather',sync);
      return ()=>window.removeEventListener('groovy:weather',sync);
    }
    if(w.type==='market')marketNode(card,w);
    if(w.type==='custom'){
      card.append(el('div',mappedWidget?.workflowMappingError??mappedWidget?.workflowSnapshot??liveValues.get(w.id)??w.value??'No preview yet',w.layout==='Metric'?'metric':'result'));
      if(w.demo && !b.locked)card.append(el('p','Build a tile from a sample or your own JSON endpoint.'),button('Create a custom widget',()=>builder()));
      if(w.endpoint){const msg=el('output');const refresh=button('Refresh data',async()=>{refresh.disabled=true;msg.textContent='Loading…';try{const value=mapped(await requestJSON(w.endpoint),w.path,w.layout);liveValues.set(w.id,value);card.querySelector('.metric,.result').textContent=value;msg.textContent='Updated in this tab.';window.dispatchEvent(new Event('groovy:signal'))}catch(e){msg.textContent=explain(e);refresh.textContent='Retry refresh'}finally{refresh.disabled=false}});card.append(refresh,msg)}
    }
  },[w,b,mappedWidget?.workflowSnapshot,mappedWidget?.workflowMappingError]);
  function drag(e){
    if(docked||b.locked||e.button!==0||e.target.closest('button,input,select,textarea,[contenteditable]'))return;
    suppressClick.current=false;
    const grip=e.currentTarget,card=cardRef.current,start={clientX:e.clientX,clientY:e.clientY};
    const selection=pick(w.id,e.shiftKey),cards=getDragging(selection);
    let frame=0,dx=0,dy=0,active=false,freeDrop=false,overDock=false;
    grip.setPointerCapture?.(e.pointerId);
    grip.onpointermove=event=>{
      const d=worldDelta(start,event,zoom); dx=d.x;dy=d.y;
      if(!active&&Math.hypot(dx,dy)*zoom<3)return;
      overDock=Boolean(onDragDock?.('hover',selection,event,start));freeDrop=Boolean(event.altKey);
      if(!active){cards.forEach(n=>n.classList.add('moving'));active=true}
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;cards.forEach(n=>n.style.transform='translate3d('+dx+'px, '+dy+'px, 0)');previewPlacement?.(selection,dx,dy,freeDrop,overDock)});
    };
    const clear=()=>{onDragDock?.('clear');previewPlacement?.();cancelAnimationFrame(frame);cards.forEach(n=>{n.style.transform='';n.classList.remove('moving')});grip.onpointermove=grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=null};
    grip.onpointercancel=grip.onlostpointercapture=clear;
    grip.onpointerup=event=>{
      const d=worldDelta(start,event,zoom);
      if(active||Math.hypot(d.x,d.y)*zoom>=3){suppressClick.current=iconShortcut;if(!onDragDock?.('drop',selection,event,start))shiftNodes(selection,d.x,d.y,event.altKey)}
      clear();
    };
  }
  function nudge(e){
    if(docked||b.locked)return;
    const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(!offsets[e.key])return;
    e.preventDefault();
    const [x,y]=offsets[e.key], step=e.shiftKey?32:8;
    shiftNodes(pick(w.id,false),x*step,y*step);
  }
  useLayoutEffect(()=>{
    if(docked||b.locked||(iconShortcut&&!editing))return;
    return resizeGrip(cardRef.current,w,box,zoom,onCustomize);
  },[w,b,editing,box.x,box.y,box.width,box.height,zoom,docked]);
  const theme=['tasksWork','chat','shopping','gmail','drive','calendar','youtube'].includes(w.type);
  const look=readLook();const wallpaperMatch=look.wallpaperMatch===true&&Boolean(activeWallpaperSeed(look))&&!w.color&&(!w.appearance||w.inheritOpacity===true); const inherit=!w.appearance||w.inheritOpacity===true;
  const breathingDefault=w.type==='breathing'&&!w.appearance?.corners;
  const visual=readTileAppearance({...(breathingDefault?{corners:'Rounded'}:{}),...w.appearance,...(inherit?{opacity:boundedPercent(look.nodeOpacity,76)}:{})});
  if(w.type==='api'&&w.title==='API widgets')w={...w,title:'Feeds & Live Data'};
  return <article data-breath-round={w.type==='breathing'&&visual.corners==='Rounded'?'true':undefined} data-clock-font={w.type==='clock'?(clockFonts.includes(w.clockFont)?w.clockFont:clockFonts[0]):undefined} data-material={visual.material} data-wallpaper-match={wallpaperMatch?'true':undefined} data-node-theme={theme&&!w.color&&!look.nodeTint&&!wallpaperMatch?w.type:undefined} data-custom-style={!inherit?'true':undefined} data-global-tint={w.color||!look.nodeTint?undefined:'true'} style={{...materialStyle(visual),...(wallpaperMatch?{'--local-accent':'var(--wall-highlight)'}:{}),...(iconShortcut?{'--launcher-size':shortcutIconSize(box.width,box.height)+'px'}:{}),...(docked?{'--docked-height':Math.max(w.type==='tasksWork'?430:150,Math.min(box.height,440))+'px'}:{left:box.x,top:box.y,width:box.width,height:box.height,zIndex:chatFocused?10000:w.layer||0})}} data-color={w.color||'Automatic'} data-id={w.id} data-chat-focused={chatFocused?'true':undefined} data-workflow-run={runMark} data-selected={selected?'true':undefined} ref={cardRef} className={[w.type,w.canvasIcon?'favorite':'',w.classic?'classic':'',w.wide?'wide':'',w.tall?'tall':''].join(' ')}>
    {w.type!=='tasksWork'&&(docked||!free||editing)&&<div className="cardhead"><strong className={b.locked||docked?undefined:"draggable-title"} title={b.locked||docked?undefined:"Drag this title to move the widget"} tabIndex={b.locked||docked?undefined:0} onKeyDown={nudge} onPointerDown={drag}>{!b.locked&&!docked&&!['amazon','shopping','dailyFocus','facebook'].includes(w.type)&&<span className="grip" aria-hidden="true">⠿</span>}{w.type==='facebook'&&<span className="fb-heading-mark" aria-hidden="true"><img width="15" height="15" src="site-icons/facebook.svg" alt=""/></span>}{w.type==='dailyFocus'&&<span className="daily-focus-heading-mark" aria-hidden="true">✦</span>}{w.type==='amazon'&&<span className="amazon-wordmark" aria-hidden="true">amazon</span>}{w.type==='shopping'&&<svg className="ebay-heading-mark" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M7 9V7a5 5 0 0 1 10 0v2" fill="none" stroke="#0658a2" strokeWidth="2.4"/><path d="M2 8h5v13H3q-1 0-1-1z" fill="#e53238"/><path d="M7 8h5v13H7z" fill="#0064d2"/><path d="M12 8h5v13h-5z" fill="#f5af02"/><path d="M17 8h5v12q0 1-1 1h-4z" fill="#86b817"/></svg>}{w.title}</strong>
    {w.type==='note'&&<button type="button" className="note-keep-button" aria-label="Google Keep" title={keepNoteLink(w.keepNoteUrl)?'Open Google Keep tools · linked note':'Google Keep tools'} onClick={()=>keepDialog(w)}><img src="site-icons/googlekeep.svg" width="13" height="13" alt=""/></button>}
    {!b.locked&&<button id={'edit-'+w.id} aria-label={'Edit '+w.title} onClick={()=>widgetMenu(w,onDock)}>•••</button>}
    {w.type==='webpage'&&!b.locked&&<button type="button" className="groovy-popup-close web-node-close" aria-label="Close web node" title="Close this web node" onClick={()=>window.dispatchEvent(new CustomEvent('groovy:delete-canvas-node',{detail:w.id}))}>×</button>}{docked&&!b.locked&&<button type="button" className="dock-undock" aria-label={'Undock '+w.title} onClick={onUndock}>↗</button>}</div>}<div className="tilebody" ref={bodyRef}>
    {w.type==='note'&&<div className={'scratchpad-editor'+(linkedInputs?.length?' with-linked-inputs':'')}><textarea className="note" aria-label={w.title} placeholder="Write a note…" defaultValue={w.body||''} onInput={e=>{edit(w.id,{body:e.currentTarget.value},false);window.dispatchEvent(new Event('groovy:workflow-refresh'))}}/>
     <LinkedWorkflowInputs items={linkedInputs}/>
    </div>}
    {w.type==='api'&&<ApiNode widget={w} save={patch=>edit(w.id,patch)}/>}
    {w.type==='webpage'&&<WebpageNode key={w.webpageUrl} widget={w} editAddress={()=>webAddressForm(w)}/>}
    {serviceTypes.has(w.type)&&<ServiceNode widget={w} boardId={b.id} save={patch=>edit(w.id,patch)}/>}
    {w.type==='workflowText'&&<div className="workflow-excerpt"><label>Selected text<textarea maxLength={6000} defaultValue={w.body||''} placeholder="Copy a passage from a web page and paste it here." onChange={e=>edit(w.id,{body:e.target.value},false)}/></label><label>Source URL (optional)<input maxLength={900} type="url" defaultValue={w.sourceUrl||''} onChange={e=>edit(w.id,{sourceUrl:e.target.value},false)}/></label><LinkedWorkflowInputs items={linkedInputs}/></div>}
    {w.type==='workflowReplay'&&<div className="workflow-replay"><p>{({ideas:'Idea remix',tasks:'Paper Planner',image:'Image',answer:'Text'})[w.workflowMode]||'Workflow'} · Uses the current wires</p><button type="button" onClick={()=>replay?.(w)}>Open workflow</button></div>}
    {w.type==='workflowProject'&&<div className="workflow-project"><p>{w.body}</p><ul>{(w.workflowLinks||[]).slice(0,4).map(link=>{let href;try{const u=new URL(link.url);if(u.protocol==='https:'&&!u.username&&!u.password)href=u.href}catch{}return href?<li key={href}><a href={href} target="_blank" rel="noopener noreferrer">{link.title||href} ↗</a></li>:null})}</ul></div>}
    {w.type==='reviewGate'&&<section className="review-gate-node" aria-label="Review Gate">
     <strong>{runMark==='active'?'Waiting for review':runMark==='error'?'Check Workflow Console':'Approval checkpoint'}</strong>
     <small>Before AI: review data. After AI: review the result.</small>
     <button type="button" onClick={()=>replay?.()}>Open Workflow</button>
    </section>}
    {w.type==='clipInbox'&&<ClipInbox key={b.id+':'+w.id} widget={w} save={clips=>board().id===b.id&&edit(w.id,{clips},false)}/>}
    {w.type==='xDesk'&&<XDesk widget={w} save={patch=>edit(w.id,patch,false)}/>}
    {w.type==='social'&&<SocialFeedNode widget={w} save={patch=>edit(w.id,patch)}/>}
    {w.type==='websearch'&&<SearchWidget onPointerDown={drag} draggableBar={!b.locked}/>}
    {iconShortcut&&<FavoriteTile name={w.title} url={w.url} onPointerDown={drag} onClickGuard={e=>{if(suppressClick.current&&e.detail!==0){suppressClick.current=false;return false}return true}}/>}
    {w.type==='chat'&&<Chat embedded focused={chatFocused} toggleFocus={onToggleChatFocus} board={b} apply={applyAction} request={requestJSON} saveBrief={(text,links=[])=>update(cur=>{cur.resume=text.slice(0,6000);cur.resumeLinks=links.slice(0,5)})}/>}
    {w.type==='tabsWork'&&<TabsWorkbench boardId={b.id} nodeId={w.id}/>}
    {w.type==='tabRecycle'&&<TabRecycle widget={w} save={patch=>edit(w.id,patch,false)}/>}
    {w.type==='dailyFocus'&&<DailyFocus/>}
    {w.type==='breathing'&&<BoxBreathing/>}
    {w.type==='stopwatch'&&<StopwatchNode/>}
    {w.type==='dice'&&<DiceNode widget={w} save={patch=>edit(w.id,patch,false)}/>}
    {w.type==='tarot'&&<TarotNode widget={w} save={patch=>edit(w.id,patch,false)}/>}
    {w.type==='xkcd'&&<XkcdNode/>}
    {w.type==='gameTic'&&<TicTacToeGame/>}
    {w.type==='gameEcho'&&<PatternGame/>}
    {w.type==='gameMemory'&&<MemoryGame/>}
    {w.type==='gameMerge'&&<MergeGame/>}
    {w.type==='clock'&&<ClockNode mode={w.clockMode}/>}
    {w.type==='links'&&<QuickLinks custom={!w.useFavorites&&JSON.stringify(w.links)!==JSON.stringify([['Wikipedia','https://www.wikipedia.org/'],['Internet Archive','https://archive.org/']])?w.links:undefined}/>}
    {w.type==='calendar'&&<CalendarNode boardId={b.id}/>}
    {w.type==='tasksWork'&&<TaskWorkbench boardId={b.id} defaultLook={b.paperPlannerDefault?'paper':'glass'} drag={!b.locked&&!docked?drag:undefined} nudge={!b.locked&&!docked?nudge:undefined} editId={!b.locked?'edit-'+w.id:undefined} editWidget={!b.locked?()=>widgetMenu(w,onDock):undefined} roomy={!b.locked&&!docked?()=>update(current=>{if(!current.locked)setNodeGeometry(current,w.id,{nodeWidth:Math.max(436,box.width),nodeHeight:Math.max(501,box.height)})}):undefined} undock={docked&&!b.locked?onUndock:undefined}/>} 
    {w.type==='resumeWork'&&<><p>{b.resume}</p><button onClick={()=>window.dispatchEvent(new Event('groovy:handoff'))}>Open brief</button><button aria-label="Clear Resume Card" onClick={()=>update(cur=>{delete cur.resume;delete cur.resumeLinks})}>Clear</button></>}
    {w.type==='display'&&<SignalDisplay source={b.widgets.find(x=>x.id===w.sourceId)} clear={!b.locked?()=>edit(w.id,{sourceId:undefined}):null}/>}
    </div>
    {!docked&&!b.locked&&wireDrag&&(workflowPortsVisible?.out||workflowPortsVisible?.in)&&<>
     {workflowPortsVisible.out&&<button type="button" className={'workflow-port workflow-port-out'+(workflow?'':' workflow-port-quiet')} data-workflow-role="out" data-workflow-node={w.id} aria-pressed={pendingWire===w.id} aria-label={'Workflow output: '+w.title} aria-description={wireHint?.out?.reason} data-wire-fit={wireHint?.out?.status} title={wireHint?.out?.reason||workflowOutputHint(w.type)+' · Drag or click to connect'} onPointerDown={e=>wireDrag(e,w,'out')} onClick={()=>wireClick(w,'out')}/>}
     {workflowPortsVisible.in&&<button type="button" className={'workflow-port workflow-port-in'+(workflow?'':' workflow-port-quiet')} data-workflow-role="in" data-workflow-node={w.id} aria-label={'Workflow input: '+w.title} aria-description={wireHint?.in?.reason} data-wire-fit={wireHint?.in?.status} title={wireHint?.in?.reason||'Drop a wire here or drag an existing wire away'} onPointerDown={e=>wireDrag(e,w,'in')} onClick={()=>wireClick(w,'in')}/>}
    </>}
    {!docked&&!b.locked&&['weather','custom'].includes(w.type)&&<button className="signal-port signal-out" aria-label={'Connect output from '+w.title} aria-pressed={wireFrom===w.id} onClick={()=>chooseWire(w,'out')}>●</button>}
    {!docked&&!b.locked&&w.type==='display'&&<button className="signal-port signal-in" aria-label={'Connect input to '+w.title} onClick={()=>chooseWire(w,'in')}>●</button>}
    </article>;
}
const looksKey='groovy.appearance.v1';
const wallpapers={
  'Yosemite Valley':'yosemite-valley.jpg','Prism Tide':'prism-tide.svg','Alpine Night':'alpine-night.svg','Copper Horizon':'copper-horizon.svg','Quiet Orbit':'quiet-orbit.svg','Indigo Current':'indigo-current.svg','Glass Garden':'glass-garden.svg'
};
const defaultLook={theme:'Dark',backdrop:'Yosemite Valley',accent:'Mint',searchOpacity:83,nodeOpacity:76,nodeTint:'',wallpaperMatch:false};
function readLook(){return {...defaultLook,...JSON.parse(localStorage.getItem(looksKey)||'{}')}}
const wallpaperSeedKey='groovy.wallpaper.palette.v1';
const wallpaperVarNames={accent:'--accent',ink:'--ink',highlight:'--wall-highlight',surface:'--wall-surface',shade:'--wall-shade',border:'--wall-border',text:'--wall-text',well:'--wall-well'};
let samplingWallpaper='';
function activeWallpaperSeed(look){
 if(look.backdrop!=='Local image')return presetWallpaperSeeds[look.backdrop]||presetWallpaperSeeds['Yosemite Valley'];
 const stored=localStorage.getItem(wallpaperSeedKey);
 return hexColor(stored)?stored:null;
}
function extractSavedWallpaper(image){
 if(!image||image===samplingWallpaper)return;
 samplingWallpaper=image;
 const node=new Image();
 node.onload=()=>{
  const seed=sampleWallpaper(node);
  if(seed&&localStorage.getItem('groovy.wallpaper.v1')===image){
   try{localStorage.setItem(wallpaperSeedKey,seed);applyLook();render();document.querySelector('.wallpaper-match-control')?.dispatchEvent(new Event('groovy:wallpaper-colors'))}catch{}
  }
 };
 node.src=image;
}
function applyLook(){
  const look=readLook(),doc=document.documentElement;
  if(look.theme==='System')look.theme=window.matchMedia?.('(prefers-color-scheme: light)').matches?'Light':'Dark';
  doc.style.setProperty('--flyout-alpha',boundedPercent(look.nodeOpacity,76)+'%');
  doc.dataset.theme=look.theme;doc.dataset.backdrop=look.backdrop;doc.dataset.accent=look.accent;doc.style.setProperty('--search-alpha',String(boundedPercent(look.searchOpacity,83)/100));doc.style.setProperty('--board-tint',/^#[0-9a-f]{6}$/i.test(look.nodeTint)?look.nodeTint:'#34455f');
  const image=look.backdrop==='Local image' && localStorage.getItem('groovy.wallpaper.v1');
  const seed=look.wallpaperMatch===true?activeWallpaperSeed(look):null;
  const palette=wallpaperColors(seed,look.theme==='Light');
  if(palette){
   doc.dataset.wallpaperPalette='true';
   for(const [k,v] of Object.entries(wallpaperVarNames))doc.style.setProperty(v,palette[k]);
  }else{
   delete doc.dataset.wallpaperPalette;
   for(const v of Object.values(wallpaperVarNames))doc.style.removeProperty(v);
   if(look.wallpaperMatch===true&&image)extractSavedWallpaper(image);
  }

  if(image && image.startsWith('data:image/jpeg;base64,'))document.body.style.backgroundImage='linear-gradient(#10131bbb,#10131bbb),url("'+image+'")';
  else if(Object.hasOwn(wallpapers,look.backdrop))document.body.style.backgroundImage='linear-gradient(#0c101629,#0c101679),url("wallpapers/'+wallpapers[look.backdrop]+'")';
  else document.body.style.backgroundImage='';
}
function preferences(initial='General',{editMode,showBoards}={}){
  const root=modal('Groovy Tab / Configure');dialog.classList.add('configure');
  const shell=el('div',null,'settings-shell'),nav=el('nav',null,'settings-nav'),pane=el('section',null,'settings-pane');
  nav.setAttribute('aria-label','Settings sections');shell.append(nav,pane);root.append(shell);
  const sections=['General','Node colors','Background','Shortcuts','Boards','Keyboard','Import / Export'];
  let buttons=[];
  function choose(name){
    $('status').textContent='';pane.replaceChildren();buttons.forEach(([label,btn])=>btn.setAttribute('aria-current',label===name?'page':'false'));
    pane.append(el('h3',name==='Background'?'Choose a background':name));
    const look=readLook();
    if(name==='General'){
      pane.append(el('p','Drag widget corners to resize. Open Edit mode to resize shortcuts, or lock the board to prevent layout changes.'));
      const theme=field(pane,'Theme',look.theme,'select',['Dark','Light','System']);
      const accent=field(pane,'Workspace accent',look.accent,'select',['Mint','Lilac','Apricot','Sky']);
      const searchOpacity=field(pane,'Search bar opacity · percent');searchOpacity.type='range';searchOpacity.min='25';searchOpacity.max='100';searchOpacity.value=String(boundedPercent(look.searchOpacity,83));
      const save=()=>{localStorage.setItem(looksKey,JSON.stringify({...readLook(),theme:theme.value,accent:accent.value,searchOpacity:boundedPercent(searchOpacity.value,83)}));applyLook()};
      theme.onchange=accent.onchange=searchOpacity.onchange=save;searchOpacity.oninput=save;
      actions(pane,button('Edit layout',()=>{dialog.close();editMode?.()}));
    }else if(name==='Node colors'){
      pane.append(el('p','Choose a shared tint and transparency, or override individual widgets below. Scratchpad keeps its paper texture when tinted.'));
      const opacity=field(pane,'Default node opacity · percent');opacity.type='range';opacity.min='25';opacity.max='100';opacity.value=String(boundedPercent(look.nodeOpacity,76));
      const tint=field(pane,'Tint for automatic colors',look.nodeTint||'#34455f');tint.type='color';
      function save(theme){localStorage.setItem(looksKey,JSON.stringify({...readLook(),...theme}));applyLook();render()}
      opacity.oninput=()=>save({nodeOpacity:boundedPercent(opacity.value,76)});
      tint.oninput=()=>save({nodeTint:tint.value});
      actions(pane,button('Reset shared colors',()=>{save({nodeOpacity:76,nodeTint:''});choose('Node colors')}));
      const current=board();
      const pinRows=[...document.querySelectorAll('article.favorite[data-id^="ui-pin-"]')].map(n=>[n.dataset.id,n.querySelector('.favorite-tile')?.textContent?.trim()||'Favorite']);
      const utilities=[['ui-search','Web search'],['ui-chat','AI Chat'],['ui-tabs','Tab workbench'],['ui-tasks','Tasks'],...(document.querySelector('[data-id="ui-shopping"]')?[['ui-shopping','eBay Shopping']]:[]),...(current.resume?[['ui-resume','Resume Card']]:[]),...pinRows];
      for(const w of [...current.widgets,...utilities.map(([id,title])=>({id,title,...current.canvasPositions?.[id]}))]){
        if(w.type==='note')continue;
        const c=field(pane,w.title+' color',w.color||'Automatic','select',tileColors);
        const hex=field(pane,w.title+' custom tint',readTileAppearance(w.appearance).accent);hex.type='color';hex.hidden=c.value!=='Custom';hex.previousElementSibling.hidden=hex.hidden;
        function recolor(){hex.hidden=c.value!=='Custom';hex.previousElementSibling.hidden=hex.hidden;update(b=>{if(b.locked)return;const old=b.widgets.find(x=>x.id===w.id)||b.canvasPositions?.[w.id]||{};setNodeGeometry(b,w.id,{color:c.value==='Automatic'?undefined:c.value,...(c.value==='Custom'?{appearance:{...old.appearance,accent:hex.value},inheritOpacity:old.inheritOpacity??!old.appearance}:{})});})}
        c.disabled=hex.disabled=!!current.locked;c.onchange=recolor;hex.oninput=recolor;
      }
      if(current.locked)pane.append(el('p','Unlock the board to change individual node colors.'));
    }else if(name==='Background'){
      pane.append(el('p','Pick a wallpaper to preview it immediately. Presets ship with the extension.'));
      const colorCard=el('div',null,'wallpaper-match-control');
      const match=button('Match colors to background',()=>{
        const next=!readLook().wallpaperMatch;
        localStorage.setItem(looksKey,JSON.stringify({...readLook(),wallpaperMatch:next}));applyLook();render();drawMatch();
        $('status').textContent=next?'Wallpaper color matching is on.':'Your previous colors are restored.';
      });
      const sample=el('span',null,'wallpaper-match-swatches');sample.setAttribute('aria-hidden','true');
      colorCard.append(match,sample,el('small','Updates dashboard accents and automatic widget colors as wallpapers change. Keeps custom widget colors and brand icons.'));pane.append(colorCard);
      function drawMatch(){
        const current=readLook(),seed=activeWallpaperSeed(current);
        match.setAttribute('aria-pressed',String(current.wallpaperMatch===true));sample.replaceChildren();
        if(seed){const p=wallpaperColors(seed,current.theme==='Light');for(const c of [seed,p.surface,p.accent]){const dot=el('i');dot.style.backgroundColor=c;sample.append(dot);}}
      }
      colorCard.addEventListener('groovy:wallpaper-colors',drawMatch);drawMatch();

      const wall=el('div',null,'wallpaper-grid');pane.append(wall);
      for(const [title,filename] of [...Object.entries(wallpapers),['Night grid',null],['Aurora',null],['Solid',null]]){
        const item=button(title,()=>{
          localStorage.setItem(looksKey,JSON.stringify({...readLook(),backdrop:title}));applyLook();render();
          for(const n of wall.children)n.setAttribute('aria-pressed',String(n===item));
          drawMatch();$('status').textContent=title+' applied.';
        },'wallpaper-card');
        if(filename)item.style.backgroundImage='linear-gradient(transparent,#0d1116cb),url("wallpapers/'+filename+'")';
        else item.dataset.wall=title;
        item.setAttribute('aria-pressed',String(title===look.backdrop));wall.append(item);
      }
      const file=field(pane,'Import your own image · JPEG, PNG, or WebP');file.type='file';file.accept='image/jpeg,image/png,image/webp';
      const apply=button('Use my image',async()=>{
        const selected=file.files[0];
        if(!selected){$('status').textContent='Choose an image first.';return}
        apply.disabled=true;
        try{
          if(selected.size>8000000||!['image/jpeg','image/png','image/webp'].includes(selected.type))throw Error('Choose a JPEG, PNG, or WebP under 8 MB.');
          const bitmap=await createImageBitmap(selected);
          let image,seed;
          try{
            seed=sampleWallpaper(bitmap);
            const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),c=document.createElement('canvas');
            c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
            c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);image=c.toDataURL('image/jpeg',0.72);
            if(!/^data:image\/jpeg;base64,/.test(image)||image.length>1800000)throw Error('Choose a smaller image.');
          }finally{bitmap.close()}
          if(!apply.isConnected)return;
          localStorage.setItem('groovy.wallpaper.v1',image);
          localStorage.removeItem(wallpaperSeedKey);if(seed)localStorage.setItem(wallpaperSeedKey,seed);
          localStorage.setItem(looksKey,JSON.stringify({...readLook(),backdrop:'Local image'}));applyLook();render();
          for(const n of wall.children)n.setAttribute('aria-pressed','false');
          drawMatch();$('status').textContent='Your wallpaper is applied and stored only in this browser.';
        }catch(e){if(apply.isConnected)$('status').textContent=e.name==='QuotaExceededError'?'Local storage is full. Choose a smaller image.':e.message}
        finally{apply.disabled=false}
      },'primary');
      actions(pane,apply,button('Remove saved image',()=>{
        localStorage.removeItem('groovy.wallpaper.v1');localStorage.removeItem(wallpaperSeedKey);if(readLook().backdrop==='Local image'){
          localStorage.setItem(looksKey,JSON.stringify({...readLook(),backdrop:defaultLook.backdrop}));applyLook()
        }choose('Background');
      }));
    }else if(name==='Shortcuts'){
      pane.append(el('p','Browse the icon gallery, or edit, remove, and reorder your own pinned sites.'));
      for(const [label,type] of [['Site gallery','gallery'],['Edit pins','edit']])actions(pane,button(label,()=>{dialog.close();window.dispatchEvent(new CustomEvent('groovy:shortcuts',{detail:type}))}));
    }else if(name==='Boards'){
      pane.append(el('p','Create a new board or switch between workspaces.'));
      for(const item of state.boards)actions(pane,button(item.name,()=>{update(()=>state.active=item.id);dialog.close();showBoards?.()}));
      actions(pane,button('＋ Board',()=>boardForm(true)),button('Board settings',()=>boardForm(false)));
    }else if(name==='Keyboard'){
      pane.append(el('p','Press / to focus search when not typing. Press Enter to search. Use Esc to close a dialog or the open AI Chat.'));
    }else{
      pane.append(el('p','Export a reusable tile arrangement without notes, private links, or credentials.'));
      actions(pane,button('Open layout transfer',transferLayout));
    }
  }
  buttons=sections.map(label=>[label,button(label,()=>choose(label))]);nav.append(...buttons.map(([,btn])=>btn));choose(initial);
}
function appearance(){preferences('General')}
function SignalDisplay({source,clear}){
  const [,refresh]=useState(0);
  useEffect(()=>{const redraw=()=>refresh(n=>n+1);window.addEventListener('groovy:signal',redraw);window.addEventListener('groovy:weather',redraw);return()=>{window.removeEventListener('groovy:signal',redraw);window.removeEventListener('groovy:weather',redraw)}},[]);
  const weather=source?.type==='weather'?weatherRecord(source.id,source.city)?.weather:null;
  const value=source?.type==='custom'?(liveValues.get(source.id)??source.value):weather?tempText(weather.temperature_2m,source.units):null;
  return <div className="signal-display"><small>{source?.title||'No signal connected'}</small><output>{value??(source?'Awaiting data':'Connect a weather or JSON output')}</output>{source&&clear&&<button onClick={clear}>Disconnect</button>}</div>;
}
const railPaths={
 home:'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',desk:'M4 5h16v11H4z M8 20h8 M12 16v4',apps:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',tools:'M13 8a4 4 0 0 0-5-5l3 3-2 2-3-3a4 4 0 0 0 5 5l7 9 3-3z',
 studio:'M4 4h16v16H4z M4 16l5-5 4 4 3-3 4 4 M15 8h.1',
 flow:'M5 4h5v5H5z M14 15h5v5h-5z M7.5 9v6h9v-3m0-7h3v5h-5V5z',boards:'M4 6h16v13H4z M4 10h16 M9 10v9', widgets:'M9 3H4v5m11-5h5v5M9 21H4v-5m11 5h5v-5M12 8v8m-4-4h8',tabs:'M6 7h14v12H6z M3 15V4h14',clock:'M4 7v4h4 M4.6 11A7 7 0 1 1 5 16 M12 8v4l3 2',heart:'M12 20 5 13a4 4 0 0 1 6-5l1 1 1-1a4 4 0 0 1 6 5z',gallery:'M3 4h18v16H3z M3 16l5-5 4 3 4-5 5 6 M7 8h.1',sliders:'M4 7h16 M4 12h16 M4 17h16 M8 5v4 M15 10v4 M10 15v4',gear:'M10 3h4l.6 2.4 2 .8 2.1-1.1 2.8 2.8-1.1 2.1.8 2 2.4.6v4l-2.4.6-.8 2 1.1 2.1-2.8 2.8-2.1-1.1-2 .8-.6 2.4h-4l-.6-2.4-2-.8-2.1 1.1-2.8-2.8 1.1-2.1-.8-2-2.4-.6v-4l2.4-.6.8-2-1.1-2.1 2.8-2.8 2.1 1.1 2-.8z',edit:'M5 17v3h3L20 8l-3-3L5 17z M14 8l3 3',check:'m5 12 5 5 9-10',close:'M6 6l12 12M18 6 6 18',lock:'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',unlock:'M5 11h14v10H5z M8 11V7a4 4 0 0 1 7-3',box:'M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4 M8 8h8v8H8z',all:'M4 4h16v16H4z M7 7h4v4H7z M13 13h4v4h-4z',minus:'M6 12h12',plus:'M6 12h12m-6-6v12',fit:'M5 9V5h4m6 0h4v4m0 6v4h-4m-6 0H5v-4',arrow:'M5 19 18 6 M9 6h9v9'
};
function RailButton({label,icon,children,...attrs}){
 return <button type="button" title={label} aria-label={label} data-rail-label={label.replace(/^＋\s*/,'')} {...attrs}>
    {icon==='gear'?<svg viewBox="0 0 26 28" aria-hidden="true"><path d={railPaths.gear} transform="translate(1 -1) scale(.91)"/><circle cx="11.9" cy="12.9" r="3.2"/></svg>:<svg viewBox="0 0 24 24" aria-hidden="true"><path d={railPaths[icon]}/></svg>}
    <span className="sr-only">{children||label}</span>
 </button>
}
const dockPaths={
 xkcd:'M3 4h18v13H9l-6 4V4z M8 8h8 M8 12h5',
 gameMemory:'M5 5h9v14H5z M10 5V3h9v14h-3 M8 9h3 M8 13h3',gameMerge:'M3 3h8v8H3z M13 3h8v8h-8z M3 13h8v8H3z M13 13h8v8h-8z M15 17h4',
 tarot:'M5 3h14v18H5z M12 6l1.6 4.4L18 12l-4.4 1.6L12 18l-1.6-4.4L6 12l4.4-1.6z',
 stopwatch:'M9 3h6 M12 3v3 M18 8l2-2 M12 10v5l3 2 M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0z',
 dice:'M5 4h14l1 2v13l-2 1H5l-1-2V6z M8 8h.1 M12 12h.1 M16 16h.1',
 tabRecycle:'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 10v6 M14 10v6',
 tasksWork:'M5 4h14v17H5z M8 2v4 M16 2v4 M8 11l2 2 5-5 M8 17h8',
 weather:'M8 16a4 4 0 1 1 .6-7.9 5 5 0 0 1 9.7 2.4A2.8 2.8 0 0 1 18 16z',
 calendar:'M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5 M8 14h2m4 0h2m-8 3h2',
 note:'M5 3h14v14l-4 4H5z M15 21v-4h4 M8 8h8 M8 12h7',
 chat:'M4 5h16v11H9l-5 4z M8 10h.1m3.9 0h.1m3.9 0h.1',
 links:'M9 15l6-6 M8 17l-1 1a3 3 0 0 1-4-4l5-5a3 3 0 0 1 4 0 M12 15a3 3 0 0 0 4 0l5-5a3 3 0 0 0-4-4l-1 1',
 amazon:'M4 9h16v11H4z M4 9l4-5h8l4 5 M9 14q3 3 6 0',shopping:'M4 8h16l-1 13H5z M8 10V7a4 4 0 0 1 8 0v3',
 gmail:'M3 6h18v12H3z M3 7l9 6 9-6',drive:'M9 4h6l6 10-3 5H6l-3-5z M3 14h18 M9 4l6 10 M15 4l-6 10',
 youtube:'M4 6h16v12H4z M10 9l5 3-5 3z',facebook:'M14 21v-8h3l1-3h-4V8c0-1 .5-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8',
 market:'M3 3v18h18 M6 15l4-5 4 3 6-7',dailyFocus:'M12 2l2.6 6.8L22 12l-7.4 3.2L12 22l-2.6-6.8L2 12l7.4-3.2Z',
 breathing:'M3 8h11a2 2 0 1 0-2-2 M3 12h16a2 2 0 1 0-2-2 M3 16h11a2 2 0 1 1-2 2',
 api:'M8 6l-5 6 5 6 M16 6l5 6-5 6 M14 4l-4 16',display:'M3 4h18v13H3z M8 21h8 M12 17v4',
 websearch:'M10 16a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M14.5 14.5L21 21',
 webpage:'M3 5h18v14H3z M3 9h18',social:'M7 8h.1 M7 12h.1 M7 16h.1 M11 8h6 M11 12h6 M11 16h6 M4 4h16v16H4z',
 resumeWork:'M6 3h12v18H6z M9 7h6 M9 11h6 M9 15h4'
};
function DockGlyph({w}){
 const brand={xDesk:'x',facebook:'facebook',gmail:'gmail',drive:'googledrive',youtube:'youtube',amazon:'amazon'}[w.type];
 const site=(w.type==='favorite'||w.type==='shortcut')?siteFor(w.url):null;
 if(site&&w.shortcutSymbol)return <span aria-hidden="true">{w.shortcutSymbol}</span>;
 const slug=site?.slug||(brand==='amazon'?null:brand);
 const bundled=slug?'site-icons/'+slug+'.svg':'';
 if(bundled)return <img src={bundled} alt="" width="17" height="17"/>;
 const d=dockPaths[w.type]||railPaths[({clock:'clock',tabsWork:'tabs',image:'gallery',favorite:'heart',shortcut:'heart'})[w.type]]||railPaths.widgets;
 return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d}/></svg>;
}
function NodeCanvas({b,editing,pins,controls,secondaryActions}){
  const pane=useRef(null),world=useRef(null);
  const [savedView]=useState(()=>readWorkspaceView(b.id));
  const camera=useRef(savedView||{x:0,y:0,z:1});
  const zoneRef=useRef(savedView?.zone??(b.widgetShowcase?'daily':''));
  const revision=useRef(b.screenshotDeskRevision);
  const [view,setView]=useState(camera.current);
  const nodes=[...b.widgets,...utilityNodes(b,pins)], allBoxes=nodeBoxes(nodes);
  const dockItems=(Array.isArray(b.dock)?b.dock:[]).flatMap(d=>{const w=nodes.find(n=>n.id===d?.id);return w?[{...d,w}]:[]});
  const dockIds=new Set(dockItems.map(d=>d.id));
  const freeNodes=nodes.filter(w=>!dockIds.has(w.id)),baseBoxes=new Map([...allBoxes].filter(([id])=>!dockIds.has(id)));
  const [chatFocus,setChatFocus]=useState(null);
  const chatRestore=useRef(savedView?.chatRestore||null);
  const boxes=chatFocus?.boxes||baseBoxes;
  const [zoneView,setZoneView]=useState(zoneRef.current);
  const dockRef=useRef(null),[dockOpen,setDockOpen]=useState(false),[dockTarget,setDockTarget]=useState(''),[dockDismissed,setDockDismissed]=useState(false);
  const [dockPeek,setDockPeek]=useState(false),[dockLift,setDockLift]=useState(null),dockLiftCleanup=useRef(null),dockClickGuard=useRef(false);
  const dockExpanded=!dockDismissed&&(dockOpen||dockPeek);
  useEffect(()=>()=>dockLiftCleanup.current?.(),[]);
  const [railOpen,setRailOpen]=useState(false),[selected,setSelected]=useState(new Set()),selectionRef=useRef(selected),[mode,setMode]=useState(false),[menu,setMenu]=useState(null),[note,setNote]=useState(''),[wireFrom,setWire]=useState(null),[hoverDrop,setHoverDrop]=useState(false);
  const marquee=useRef(null),abortMarquee=useRef(null),suggestions=useRef(null),placementHint=useRef(null);
  function select(ids){selectionRef.current=ids;setSelected(ids)}
  function pick(id,toggle){const prev=selectionRef.current; if(!toggle&&prev.has(id))return prev;
    const next=toggle?new Set(prev):new Set();if(toggle&&next.has(id))next.delete(id);else next.add(id);select(next);return next}
  const [workflowOpen,setWorkflowOpen]=useState(savedView?.workflowOpen??(b.workspaceKind==='workflow'));
  const [workflowRequest,setWorkflowRequest]=useState(()=>b.workflowRecipe?{key:b.id,mode:b.workflowRecipe.workflowMode,prompt:b.workflowRecipe.body}:null);
  const [workflowSource,setWorkflowSource]=useState(null);
  useEffect(()=>{
    const previous=readWorkspaceView(b.id);
    if(previous&&previous.workflowOpen===workflowOpen)return;
    if(!previous&&!workflowOpen)return;
    try{localStorage.setItem(workspaceViewKey(b.id),JSON.stringify({...camera.current,zone:zoneRef.current,workflowOpen,chatRestore:chatRestore.current}));}catch{}
  },[b.id,workflowOpen]);
  const workflowEdges=safeWorkflowEdges(b,nodes);
  const [workflowRun,reportWorkflowRun]=useState(null);
  const resultRoute=workflowResultRoute(workflowEdges,nodes);
  const runMark=id=>workflowRun?.phase==='Stopped'&&workflowRun.target===id?'error':
   (['Checking inputs','Running AI','Review inputs','Review result','Delivering result'].includes(workflowRun?.phase)&&
    (workflowRun?.target===id||workflowRun?.gates?.includes(id)))?'active':undefined;
  const [studioOpen,setStudioOpen]=useState(false),[studioSeed,setStudioSeed]=useState(null);
  useEffect(()=>{
    const studio=e=>{
      const id=e.detail,source=board().widgets.find(w=>w.id===id&&w.type==='image');
      if(source?.imageData){setStudioSeed({imageData:source.imageData,title:source.title});setStudioOpen(true)}
    };
    window.addEventListener('groovy:open-in-studio',studio);
    return ()=>window.removeEventListener('groovy:open-in-studio',studio);
  },[b.id]);
  function openWorkflow(recipe){
    setWorkflowRequest(recipe?{key:uid(),mode:recipe.workflowMode,prompt:recipe.body}:null);
    setWorkflowOpen(true);setWorkflowSource(null);setWireInput(null);setWirePopup(null);
  }
  useLayoutEffect(()=>{
    const open=e=>openWorkflow(e.detail);
    window.addEventListener('groovy:open-saved-workflow',open);
    return ()=>window.removeEventListener('groovy:open-saved-workflow',open);
  },[]);
  const [wireInput,setWireInput]=useState(null),[wireGrab,setWireGrab]=useState(null),[wirePopup,setWirePopup]=useState(null);
  const [wirePreview,setWirePreview]=useState(null),gestureCleanup=useRef(null),skipWireClick=useRef(false);
  useEffect(()=>()=>gestureCleanup.current?.(),[]);
  const sameWire=(a,b)=>a?.from===b?.from&&a?.to===b?.to;
  const activeWire=wireGrab||(workflowSource?{id:workflowSource,role:'out'}:wireInput?{id:wireInput,role:'in'}:null);
  const guide=wirePopup||activeWire;
  const guideNode=guide&&nodes.find(w=>w.id===guide.id);
  function visibleWorkflowPorts(w){
   const defaults=workflowPorts(w);
   return {in:defaults.in||workflowEdges.some(edge=>edge.to===w.id),out:defaults.out||workflowEdges.some(edge=>edge.from===w.id)};
  }
  function wireFit(anchor,id){
    return anchor.role==='out'?workflowWirePlan(b,nodes,anchor.id,id,anchor.old):workflowWirePlan(b,nodes,id,anchor.id,anchor.old)
  }
  const matches=guideNode?freeNodes.filter(w=>w.id!==guide.id&&visibleWorkflowPorts(w)[guide.role==='out'?'in':'out']).map(w=>({w,fit:wireFit(guide,w.id)})):[];
  const choices=matches.filter(({fit})=>fit.status==='match');
  const badChoices=matches.filter(({fit})=>fit.status==='blocked');
  const hints=new Map(activeWire&&!wirePopup?matches.map(({w,fit})=>[w.id,{[activeWire.role==='out'?'in':'out']:fit}]):[]);
  if(activeWire&&!wirePopup)hints.set(activeWire.id,{[activeWire.role==='out'?'in':'out']:{status:'blocked',reason:'A widget can’t connect to itself.'}});
  const wirePickerRef=useRef(null);
  useEffect(()=>{if(wirePopup)wirePickerRef.current?.querySelector('.wire-quick-add button')?.focus({preventScroll:true})},[wirePopup]);
  function suggestNearPort(anchor){
   const pt=portPoint(anchor.id,anchor.role),r=pane.current?.getBoundingClientRect(),c=camera.current;
   if(!pt||!r)return;
   const point={x:pt.x+(anchor.role==='out'?28:-325),y:pt.y-50};
   setWirePopup({...anchor,point,x:r.left+c.x+pt.x*c.z,y:r.top+c.y+pt.y*c.z});
  }
  function dismissWireGuide(){setWorkflowSource(null);setWireInput(null);setWirePopup(null);setWireGrab(null)}
  function setWireConnection(from,to,replace){
    if(board().id!==b.id||board().locked||!from||!to)return false;
    const fit=workflowWirePlan(board(),nodes,from,to,replace);
    if(fit.status==='blocked'){setNote(fit.reason);return false;}
    if(fit.status!=='wired'&&!update(current=>{if(!current.locked)current.workflowEdges=fit.edges})){
      setNote('Could not save this connection.');return false;
    }
    dismissWireGuide();setNote(fit.status==='wired'?fit.reason:'Connected. '+fit.reason+' Nothing was sent.');return true;
  }
  function wireWorkflow(w,role){
    if(b.locked)return;
    if(skipWireClick.current){skipWireClick.current=false;return}
    setWorkflowOpen(true);setWirePopup(null);
    if(role==='out'&&wireInput){setWireConnection(w.id,wireInput);return}
    if(role==='in'&&workflowSource){setWireConnection(workflowSource,w.id);return}
    if(role==='out'){setWorkflowSource(workflowSource===w.id?null:w.id);setWireInput(null)}
    else{setWireInput(wireInput===w.id?null:w.id);setWorkflowSource(null)}
  }
  function quickSuggestions(anchor){
    const source=nodes.find(w=>w.id===anchor.id);
    if(!source)return [];
    if(anchor.role==='in'&&source.type==='custom')return [];
    if(anchor.role==='in')return source.type==='chat'?
     [{type:'note',title:'Scratchpad',why:'Write context or instructions for AI Chat.'},{type:'clipInbox',title:'Clip Inbox',why:'Supply selected notes, links, or screenshots.'}]:
     [{type:'note',title:'Scratchpad',why:'Start with editable text that can pass forward.'}];
    if(source.type==='chat')return [
     {type:'note',title:'Result Scratchpad',why:'Works with both text and images. Keeps the result separate from your notes.'},
     {type:'workflowText',title:'Text result',why:'Keep a written result separate from its source excerpt.'},
     {type:'gmail',title:'Gmail draft',why:'For a recipient, subject, and message. You send it yourself.'},
     {type:'reviewGate',title:'Review Gate',why:'Pause to inspect the result before passing it on.'}
    ];
    return [{type:'note',title:source.type==='image'?'Image reference note':'Linked Scratchpad',why:'Inspect this source beside your own notes.'},{type:'reviewGate',title:'Review Gate',why:'Preview exactly what will be shared before AI runs.'}];
  }
  function addWireTarget(anchor,option){
    if(board().id!==b.id||board().locked)return;
    const [width,height]=({note:[305,235],workflowText:[340,267],gmail:[337,410],clipInbox:[350,345]})[option.type]||[300,240];
    const id=uid(),node={id,type:option.type,title:option.title,body:'',nodeWidth:width,nodeHeight:height,
      nodeX:Math.round(anchor.point.x),nodeY:Math.round(anchor.point.y)};
    const fit=workflowWirePlan(board(),[...nodes,node],anchor.role==='out'?anchor.id:id,anchor.role==='out'?id:anchor.id,anchor.old);
    if(fit.status==='blocked'){setNote(fit.reason);return}
    const ok=update(current=>{if(current.locked)return;current.widgets.push(node);current.workflowEdges=fit.edges});
    if(ok){dismissWireGuide();setNote(option.title+' added and wired. Nothing was sent.');requestAnimationFrame(()=>focusNode(id))}
    else setNote('The board couldn’t save the new widget.');
  }
  function removeWorkflowEdge(edge){
    update(current=>{if(!current.locked)current.workflowEdges=safeWorkflowEdges(current,nodes).filter(x=>!sameWire(x,edge))});
  }
  function snapshotInputs(ids){const latest=read().boards.find(x=>x.id===b.id);if(!latest)throw Error('This board is no longer available.');const available=[...latest.widgets,...utilityNodes(latest,pins)];const byId=new Map(available.map(w=>[w.id,w]));
      const capture=(w,visited=new Set())=>{
       let workflowSnapshot='',workflowData=getLiveWorkflowData(b.id,w.id);
       if(w.type==='clock')workflowSnapshot='Local time: '+new Date().toLocaleString();
       if(w.type==='weather'){
        const current=weatherRecord(w.id,w.city)?.weather;
        if(current){const [sky]=conditions(current.weather_code,current.is_day,current.wind_speed_10m);const city=typeof w.city==='string'?w.city:w.city?.name||w.title; const temperature=tempText(current.temperature_2m,w.units==='°F'?'°F':'°C');workflowSnapshot=city+': '+temperature+', '+sky+'. Latest reading shown in this widget.';workflowData={city,temperature,conditions:sky,observedAt:current.time??null};}
       }
       if(w.type==='custom'){
        workflowSnapshot=liveValues.get(w.id)??w.value;
        const config=widgetWorkflow(w.workflow);
        if(config)try{
         if(visited.has(w.id)||visited.size>=8)throw Error('This widget mapping is too deeply nested.');
         const edge=workflowEdges.find(e=>e.to===w.id),source=byId.get(edge?.from);
         let raw;
         if(config.input&&edge){
          if(source?.type!==config.input.from)throw Error('Connect the source type specified in Workflow JSON.');
          const upstream=capture(source,new Set([...visited,w.id]));
          if(upstream.workflowMappingError)throw Error(upstream.workflowMappingError);
          if(!upstream.workflowData)throw Error('Load the connected source before running.');
          raw=widgetField(upstream.workflowData,config.input.path);
         }else if(w.endpoint){
          const next=liveValues.get(w.id);
          if(next===undefined)throw Error('Refresh the widget endpoint before running.');
          raw=w.layout==='List'?(next==='Empty list'?[]:next.split('\n').map(row=>row.replace(/^• /,''))):next;
         }else raw=widgetField(JSON.parse(w.sample||'{}'),w.path||'value');
         const result=mapWidgetOutput(config,raw,w.layout);
         workflowData=result.data;
         workflowSnapshot=result.display;
        }catch(e){return {...w,workflowSnapshot:'',workflowData:undefined,workflowMappingError:e.message}}
       }
       if(w.type==='tasksWork')workflowSnapshot=workflowTaskSnapshot(b.id);
       if(w.type==='resumeWork')workflowSnapshot=latest.resume;
       return {...w,workflowSnapshot,workflowData};
      };
      return ids.map(id=>byId.get(id)).filter(Boolean).map(w=>capture(w));
  }
  function linkedSnapshots(id){
   const items=snapshotInputs(workflowUpstream(workflowEdges,id,nodes)).slice(0,8).map(item=>{
    if(item.type==='image'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(item.imageData||''))return {...item,linkedImages:[{id:item.id,url:item.imageData,title:item.title}]};
    if(item.type==='clipInbox'){
     const clips=safeClips(item.clips).filter(c=>c.selected);
     return {...item,workflowData:{clips:clips.map(c=>({title:c.title,kind:c.kind,...(c.kind==='image'?{}:{value:c.value})}))},
      linkedImages:clips.filter(c=>c.kind==='image').map(c=>({id:c.id,url:c.value,title:c.title}))};
    }
    return item;
   });
   const data=workflowEdges.some(e=>e.from==='ui-chat'&&e.to===id)&&getLiveWorkflowData(b.id,'answer:'+id);
   return data?[...items,{id:'chat-answer',title:'AI Chat result',workflowData:data}]:items;
  }
  const [,redrawSnapshot]=useState(0);
  useEffect(()=>{
    const refresh=()=>redrawSnapshot(n=>n+1);
    const events=['groovy:workflow-refresh','groovy:task-shelf-change','groovy:weather','groovy:signal','storage'];
    for(const event of events)window.addEventListener(event,refresh);
    return ()=>events.forEach(event=>window.removeEventListener(event,refresh));
  },[]);
  function portPoint(id,role){
    const box=boxes.get(id);return box&&{x:role==='out'?box.x+box.width-10:box.x+10,y:box.y+64};
  }
  function wireCurve(a,z){
    const h=Math.max(45,Math.min(260,Math.abs(z.x-a.x)*.48+Math.abs(z.y-a.y)*.13));
    return `M ${a.x} ${a.y} C ${a.x+h} ${a.y}, ${z.x-h} ${z.y}, ${z.x} ${z.y}`;
  }
  function startWire(e,w,role,exact){
    if(e.button!==0||b.locked||!pane.current)return;
    e.stopPropagation();
    gestureCleanup.current?.();
    const pointer=e.pointerId,x=e.clientX,y=e.clientY,grip=e.currentTarget;
    const old=exact||(role==='in'?workflowEdges.filter(row=>row.to===w.id).at(-1):null);
    const anchorId=old?.from||w.id,anchorRole=old?'out':role;
    const origin=portPoint(anchorId,anchorRole);
    if(!origin)return;
    let moving=false;setWirePopup(null);setWireGrab({id:anchorId,role:anchorRole,old});
    grip.setPointerCapture?.(pointer);
    function stop(){
      window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',finish,true);
      window.removeEventListener('pointercancel',cancel,true);window.removeEventListener('keydown',escape,true);
      gestureCleanup.current=null;
    }
    const match=event=>event.pointerId===pointer;
    const point=event=>{const r=pane.current.getBoundingClientRect(),c=camera.current;return {x:(event.clientX-r.left-c.x)/c.z,y:(event.clientY-r.top-c.y)/c.z}};
    function move(event){
      if(!match(event))return;
      if(!moving&&Math.hypot(event.clientX-x,event.clientY-y)<5)return;
      if(!moving){moving=true;setWorkflowOpen(true);setWorkflowSource(null);setWireInput(null)}
      event.preventDefault();
      const p=point(event);
      const hit=document.elementFromPoint?.(event.clientX,event.clientY)?.closest?.('[data-workflow-role]');
      const snapped=hit&&hit.dataset.workflowRole!==anchorRole;
      const fit=snapped?(anchorRole==='out'?workflowWirePlan(b,nodes,anchorId,hit.dataset.workflowNode,old):workflowWirePlan(b,nodes,hit.dataset.workflowNode,anchorId,old)):null;
      const endpoint=fit&&fit.status!=='blocked'?portPoint(hit.dataset.workflowNode,hit.dataset.workflowRole)||p:p;
      setWirePreview({from:anchorRole==='out'?origin:endpoint,to:anchorRole==='out'?endpoint:origin,detached:old,fit:fit?.status});
    }
    function suppress(){skipWireClick.current=true;setTimeout(()=>{skipWireClick.current=false},0)}
    function finish(event){
      if(!match(event))return;
      stop();setWirePreview(null);setWireGrab(null);
      if(!moving)return;
      suppress();event.preventDefault();
      const hit=document.elementFromPoint?.(event.clientX,event.clientY),port=hit?.closest?.('[data-workflow-role]');
      if(port){
        const target=port.dataset.workflowNode,side=port.dataset.workflowRole;
        if(old&&side==='in'&&target===old.to)return;
        if(anchorRole===side){setNote('Connect an output to an input. Existing wire kept.');return}
        if(anchorRole==='out')setWireConnection(anchorId,target,old);else setWireConnection(target,anchorId);
      }else if(hit&&pane.current.contains(hit)&&!hit?.closest?.('article')){
        if(old){removeWorkflowEdge(old);setNote('Wire disconnected. Nothing was sent.');}
        setWirePopup({id:anchorId,role:anchorRole,point:point(event),x:event.clientX,y:event.clientY});
      }else if(old)setNote('Drop a wire on empty canvas to disconnect it.');
      else setNote('Drop on a highlighted port, or on empty canvas for suggestions.');
    }
    function cancel(event){if(match(event)){stop();setWirePreview(null);setWireGrab(null);if(moving)suppress()}}
    function escape(event){if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();stop();setWirePreview(null);dismissWireGuide();if(moving)suppress()}}
    gestureCleanup.current=stop;
    window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',finish,true);
    window.addEventListener('pointercancel',cancel,true);window.addEventListener('keydown',escape,true);
  }
  function addWorkflowTile(type,{title,body='',workflowMode,links=[],imageData,wire=false}){
    if(b.locked||board().id!==b.id)throw Error('Unlock this board before adding a workflow card.');
    const id=uid(),v=camera.current;
    const paneW=pane.current?.clientWidth||1024;
    const x=Math.round((Math.min(190,paneW/4)-v.x)/v.z),y=Math.round((136-v.y)/v.z);
    const width=type==='workflowText'?340:320,height=type==='workflowReplay'?152:255;
    let slot=y;
    for(let i=0;i<100;i++){
      const overlaps=[...boxes.values()].filter(box=>x<box.x+box.width+12&&x+width+12>box.x&&slot<box.y+box.height+12&&slot+height+12>box.y);
      if(!overlaps.length)break;
      slot=Math.max(...overlaps.map(box=>box.y+box.height+14));
    }
    if(wire&&(type!=='image'||workflowEdges.filter(e=>e.to==='ui-chat').length>=8))throw Error('AI Chat has eight inputs already. Disconnect one first, or add the graphic to the board only.');
    const ok=update(current=>{
      current.widgets.push({id,type,title,body,workflowMode,workflowLinks:links,...(imageData?{imageData}:{}),nodeX:x,nodeY:slot,nodeWidth:width,nodeHeight:height});
      if(wire)current.workflowEdges=[...workflowEdges,{from:id,to:'ui-chat'}];
    });
    if(!ok)throw Error('The board could not save this card.');
    if(wire){setWorkflowRequest({key:uid(),mode:'image'});setWorkflowOpen(true);setWorkflowSource(null);setNote('Studio image wired to AI Chat. Nothing was sent.')}
    requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('groovy:focus-node',{detail:id})));
  }
  function all(){if(!b.locked)select(new Set(freeNodes.map(w=>w.id)));setMenu(null)}
  function chooseWire(w,role){
    if(b.locked)return;
    if(role==='out'){setWire(wireFrom===w.id?null:w.id);setNote(wireFrom===w.id?'':'Now click an input port on a Data display node.');return}
    const source=b.widgets.find(x=>x.id===wireFrom);
    if(source&&['weather','custom'].includes(source.type)){edit(w.id,{sourceId:source.id});setWire(null);setNote('Connected. Data updates locally when you refresh its source.')}
    else setNote('Click a weather or JSON output port first.');
  }
  function pinToDock(id){
    if(b.locked||dockIds.has(id)||dockItems.length>=dockLimit){if(dockItems.length>=dockLimit)setNote('The dock holds five nodes. Undock one to make room.');return false;}
    const box=boxes.get(id);if(!box)return false;
    if(id.startsWith('ui-pin-'))keepPinOrder();
    update(current=>{if(current.locked)return;
      const old=current.widgets.find(w=>w.id===id)||current.canvasPositions?.[id];
      if(!Number.isFinite(old?.nodeX))setNodeGeometry(current,id,{nodeX:box.x,nodeY:box.y});
      current.dock=[...(Array.isArray(current.dock)?current.dock:[]).filter(d=>d?.id!==id),{id,collapsed:false}];
    });
    select(new Set());setDockTarget('');setNote('Docked · Hover at the left edge to reveal the dock.');return true;
  }
  function closeDock(restoreFocus=false){
    setDockOpen(false);setDockPeek(false);setDockDismissed(true);
    if(restoreFocus)dockRef.current?.querySelector('.dock-peek')?.focus({preventScroll:true});
  }
  function openDock(){setDockDismissed(false);setDockOpen(true)}
  function unpinDock(id,placement){
    if(board().id!==b.id||board().locked||!dockIds.has(id))return false;
    const saved=update(current=>{
      if(current.locked)return;
      current.dock=(current.dock||[]).filter(d=>d?.id!==id);
      if(placement)setNodeGeometry(current,id,placement);
    });
    if(!saved)return false;
    closeDock();select(placement?new Set([id]):new Set());
    requestAnimationFrame(()=>[...world.current?.querySelectorAll('article[data-id]')||[]].find(e=>e.dataset.id===id)?.querySelector('.draggable-title')?.focus({preventScroll:true}));
    setNote(placement?'Widget placed back on the canvas.':'Widget returned to its canvas position.');return true;
  }
  function liftDock(e,id){
    if(b.locked||e.button!==0||!pane.current)return;
    e.stopPropagation();dockLiftCleanup.current?.();
    let moving=false;
    const down={x:e.clientX,y:e.clientY,pointer:e.pointerId},title=dockItems.find(d=>d.id===id)?.w.title;
    const grip=e.currentTarget;
    grip.setPointerCapture?.(e.pointerId);
    const canDrop=event=>{
      const view=pane.current.getBoundingClientRect(),panel=dockRef.current?.querySelector('.dock-scroll')?.getBoundingClientRect();
      const start=panel?.width?panel.right+5:view.left+65;
      return event.clientX>Math.max(view.left+54,start)&&(!view.width||event.clientX<view.right-50)&&(!view.height||event.clientY>view.top+8&&event.clientY<view.bottom-8);
    };
    const stop=()=>{
      window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',finish,true);window.removeEventListener('pointercancel',cancel,true);window.removeEventListener('keydown',escape,true);dockLiftCleanup.current=null;
    };
    function move(event){
      if(event.pointerId!==down.pointer)return;
      if(!moving&&Math.hypot(event.clientX-down.x,event.clientY-down.y)<7)return;
      moving=true;event.preventDefault();setDockLift({x:event.clientX,y:event.clientY,title,valid:canDrop(event)});
    }
    function clear(){stop();setDockLift(null);if(moving){dockClickGuard.current=true;setTimeout(()=>{dockClickGuard.current=false},0)}}
    function finish(event){
      if(event.pointerId!==down.pointer)return;
      clear();if(!moving)return;event.preventDefault();
      if(!canDrop(event)){setNote('Drop to the right of the dock to place the widget.');return}
      const r=pane.current.getBoundingClientRect(),v=camera.current,box=allBoxes.get(id);
      unpinDock(id,{nodeX:Math.round((event.clientX-r.left-v.x)/v.z-(box?.width||180)/2),nodeY:Math.round((event.clientY-r.top-v.y)/v.z-20)});
    }
    function cancel(event){if(event.pointerId===down.pointer)clear()}
    function escape(event){if(event.key==='Escape'){clear();if(moving)event.stopImmediatePropagation()}}
    dockLiftCleanup.current=stop;
    window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',finish,true);window.addEventListener('pointercancel',cancel,true);window.addEventListener('keydown',escape,true);
  }
  function toggleDockNode(id){
    update(current=>{current.dock=(current.dock||[]).map(d=>d?.id===id?{...d,collapsed:!d.collapsed}:d)});
  }
  function dragDock(phase,ids,event,start){
    if(phase==='clear'){setDockTarget('');return false}
    if(!pane.current||b.locked||ids.size!==1)return false;
    const rect=pane.current.getBoundingClientRect(),validY=!rect.height||(event.clientY>=rect.top&&event.clientY<=rect.bottom);
    const movedLeft=event.clientX<start.clientX-24;
    const near=validY&&movedLeft&&event.clientX>=rect.left-3&&event.clientX<=rect.left+50;
    if(phase==='hover'){setDockTarget(near?(dockItems.length>=dockLimit?'full':'ready'):(movedLeft&&dockItems.length<dockLimit?'available':''));return near}
    return near&&pinToDock([...ids][0]);
  }
  const keepPinOrder=()=>pinCustomOrder(pins);
  const [dropUndo,setDropUndo]=useState(()=>lastCanvasMoves.get(b.id)||null);
  const undoOnBoard=dropUndo?.boardId===b.id;
  function rememberMove(move){
    if(move)lastCanvasMoves.set(b.id,move);
    else lastCanvasMoves.delete(b.id);
    setDropUndo(move);
  }
  function applyScreenshotDesk(){
    if(b.locked||!b.horizontalZones)return;
    const ids=new Map(pins.slice(0,16).map(([,url],i)=>['ui-pin-'+encodeURIComponent(url),screenshotPin(i)]));
    const seen=new Set(), positions=[];
    const current=freeNodes.filter(n=>n.virtual||n.starterZone==='daily');
    // Place the one Daily Desk instance of a type, not every scratchpad or shopping widget.
    for(const node of current){
      const target=ids.get(node.id)||(node.type!=='favorite'&&!seen.has(node.type)&&screenshotDesk[node.type]);
      const box=boxes.get(node.id);if(!target||!box)continue;
      if(node.type!=='favorite')seen.add(node.type);
      positions.push({id:node.id,layer:node.layer||0,...box,afterX:target.nodeX,afterY:target.nodeY,afterWidth:box.width,afterHeight:box.height});
    }
    if(!positions.length)return;
    const old=Boolean(b.screenshotDesk);
    const saved=update(db=>{
      db.screenshotDesk=true;db.screenshotDeskRevision=(db.screenshotDeskRevision||0)+1;
      for(const p of positions)setNodeGeometry(db,p.id,{nodeX:p.afterX,nodeY:p.afterY,nodeWidth:p.afterWidth,nodeHeight:p.afterHeight});
    });
    if(!saved)return;
    rememberMove({boardId:b.id,positions,priorScreenshotDesk:old});
    setRailOpen(false);setNote('Screenshot layout applied. Ctrl+Z restores your previous layout.');
  }
  function toggleAssist(){
    if(b.locked)return;
    update(current=>{current.assistedPlacement=!current.assistedPlacement});
    setNote(b.assistedPlacement?'Freeform placement restored. Your widgets stay where they are.':'Smart placement is on. Hold Alt while dropping for freeform.');
  }
  function toggleMakeRoom(){
    if(b.locked||!b.assistedPlacement)return;
    update(current=>{current.makeRoomPlacement=!current.makeRoomPlacement});
    setNote(b.makeRoomPlacement?'Avoid overlap without moving neighbors.':'Make room: overlapping widgets get their own dashed destinations.');
  }
  function placement(ids,x,y){
    return (b.assistedPlacement&&b.makeRoomPlacement?makeRoomDrop:assistedDrop)(ids,boxes,x,y);
  }
  function undoAssistedDrop(){
    if(b.locked||!undoOnBoard)return false;
    if(dropUndo.deleted){
      if(dropUndo.deleted.some(({widget})=>b.widgets.some(w=>w.id===widget.id))){rememberMove(null);return false}
      let changed=false;
      const saved=update(current=>{
        if(current.locked||current.id!==dropUndo.boardId||dropUndo.deleted.some(({widget})=>current.widgets.some(w=>w.id===widget.id)))return;
        for(const {widget,index} of dropUndo.deleted)current.widgets.splice(Math.min(index,current.widgets.length),0,widget);
        for(const {entry,index} of dropUndo.docked){
          if(!Array.isArray(current.dock))current.dock=[];
          if(!current.dock.some(d=>d.id===entry.id))current.dock.splice(Math.min(index,current.dock.length),0,entry);
        }
        changed=true;
      });
      if(!saved||!changed)return false;
      select(new Set(dropUndo.deleted.map(({widget})=>widget.id)));
      rememberMove(null);setNote('Deleted widgets restored.');return true;
    }
    const valid=dropUndo.positions.every(({id,afterX,afterY,afterWidth,afterHeight})=>{const box=boxes.get(id);return box?.x===afterX&&box?.y===afterY&&(afterWidth===undefined||box.width===afterWidth)&&(afterHeight===undefined||box.height===afterHeight)});
    if(!valid){rememberMove(null);setNote('Those widgets have changed; undo skipped.');return false}
    let changed=false;
    const saved=update(current=>{if(current.locked||current.id!==dropUndo.boardId)return;
      if(typeof dropUndo.priorScreenshotDesk==='boolean'){
        current.screenshotDesk=dropUndo.priorScreenshotDesk;current.screenshotDeskRevision=(current.screenshotDeskRevision||0)+1;
      }
      for(const {id,x,y,layer,width,height} of dropUndo.positions)setNodeGeometry(current,id,{nodeX:x,nodeY:y,layer,...(width===undefined?{}:{nodeWidth:width,nodeHeight:height})});
      changed=true;
    });
    if(!saved||!changed)return false;
    rememberMove(null);setNote('Last move undone.');return true;
  }
  function deleteSelected(selectedIds=selectionRef.current){
    if(b.locked||!selectedIds.size||board().id!==b.id||!b.widgets.some(widget=>selectedIds.has(widget.id)))return false;
    const deleted=[],docked=[];
    const saved=update(current=>{
      if(current.locked||current.id!==b.id)return;
      current.widgets.forEach((widget,index)=>{if(selectedIds.has(widget.id))deleted.push({widget,index})});
      if(!deleted.length)return;
      const ids=new Set(deleted.map(({widget})=>widget.id));
      current.widgets=current.widgets.filter(w=>!ids.has(w.id));
      if(Array.isArray(current.dock))current.dock=current.dock.filter((entry,index)=>{
        if(!ids.has(entry.id))return true;
        docked.push({entry,index});return false;
      });
    });
    if(!saved||!deleted.length)return false;
    const removed=new Set(deleted.map(({widget})=>widget.id));
    if(removed.has(wireFrom))setWire(null);
    select(new Set([...selectionRef.current].filter(id=>!removed.has(id))));
    rememberMove({boardId:b.id,deleted,docked});
    setNote(deleted.length+' widget'+(deleted.length===1?'':'s')+' deleted. Ctrl+Z to restore.');
    return true;
  }
  useEffect(()=>{
    const remove=e=>{if(typeof e.detail==='string')deleteSelected(new Set([e.detail]))};
    window.addEventListener('groovy:delete-canvas-node',remove);
    return()=>window.removeEventListener('groovy:delete-canvas-node',remove);
  });
  function previewPlacement(ids,dx,dy,forceFree,overDock){
    const ghost=suggestions.current,hint=placementHint.current;
    if(!ghost||!hint)return;
    const result=ids&&!forceFree&&!overDock&&!b.locked?placement(ids,dx,dy):null;
    const status=result?.status;
    const label=status==='reflowed'?'Make room · '+result.moved.size+' nearby widget'+(result.moved.size===1?' moves':'s move')+' on release · Alt for freeform':
      status==='adjusted'?(b.assistedPlacement?'Suggested spot · Release to place · Alt for freeform':'Overlap detected · Turn on Smart placement in Edit mode for suggestions'):
      status==='blocked'&&b.assistedPlacement?'No nearby space · Hold Alt to drop freely':'';
    if(hint.textContent!==label)hint.textContent=label;
    hint.hidden=!label;
    const outlineBoxes=status==='reflowed'?[...result.moved]:b.assistedPlacement&&status==='adjusted'?[...ids].flatMap(id=>{
      const box=boxes.get(id);return box?[[id,{...box,x:box.x+result.x,y:box.y+result.y}]]:[];
    }):[];
    const signature=JSON.stringify(outlineBoxes);
    if(ghost.dataset.signature===signature)return;
    ghost.dataset.signature=signature;
    const outlines=outlineBoxes.map(([id,box])=>{
      const outline=el('span',null,'canvas-placement-ghost');
      outline.dataset.nodeId=id;
      if(status==='reflowed')outline.classList.add('canvas-placement-neighbor');
      Object.assign(outline.style,{left:box.x+'px',top:box.y+'px',width:box.width+'px',height:box.height+'px'});
      return outline;
    });
    ghost.replaceChildren(...outlines);
  }
  function shiftNodes(ids,dx,dy,forceFree=false){
    if(b.locked)return;
    const next=b.assistedPlacement&&!forceFree?placement(ids,dx,dy):{x:dx,y:dy,status:'free'};
    if(next.status==='blocked'){setNote('No nearby space. Hold Alt while dropping to place it freely.');return;}
    const affected=new Set([...ids,...(next.moved?.keys()||[])]);
    const positions=[...affected].flatMap(id=>{
      const box=boxes.get(id),node=freeNodes.find(item=>item.id===id),neighbor=next.moved?.get(id);
      return box&&node?[{id,x:box.x,y:box.y,layer:node.layer||0,afterX:neighbor?.x??Math.round(box.x+next.x),afterY:neighbor?.y??Math.round(box.y+next.y)}]:[];
    });
    if(!positions.some(p=>p.x!==p.afterX||p.y!==p.afterY))return;
    if([...affected].some(id=>id.startsWith('ui-pin-')))keepPinOrder();
    if(!moveNodes(b.id,ids,boxes,next.x,next.y,next.moved))return;
    rememberMove({boardId:b.id,positions,assisted:next.status!=='free'});
    if(next.status==='adjusted')setNote('Moved to nearby space. Ctrl+Z to undo.');
    else if(next.status==='reflowed')setNote('Moved and made room for your drop. Ctrl+Z to undo.');
  }
  useEffect(()=>{
    const addVisible=e=>{
      const type=e.detail?.type;if(b.locked||!pane.current||!Object.hasOwn(starters,type))return;
      const v=camera.current,paneWidth=pane.current.clientWidth||900;
      const x=Math.round((Math.min(205,paneWidth/4)-v.x)/v.z),start=Math.round((96-v.y)/v.z);
      // Use the open part of the current board, without moving existing widgets.
      let y=start;
      for(let i=0;i<freeNodes.length+1;i++){
        const hit=[...boxes.values()].filter(box=>box.x<x+410&&box.x+box.width>x&&box.y<y+410&&box.y+box.height>y);
        if(!hit.length)break;y=Math.max(...hit.map(box=>box.y+box.height))+14;
      }
      const id=addTile(type,null,{nodeX:x,nodeY:y});
      if(id&&e.detail?.focus===true)requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('groovy:focus-node',{detail:id})));
    };
    window.addEventListener('groovy:add-widget-visible',addVisible);
    return()=>window.removeEventListener('groovy:add-widget-visible',addVisible);
  });
  function getDragging(ids){return [...world.current.querySelectorAll('article[data-id]')].filter(n=>ids.has(n.dataset.id))}
  async function drop(e){
    const siteDrop=galleryTransfer(e.dataTransfer);
    if(!siteDrop&&!e.dataTransfer?.files?.length)return;
    e.preventDefault();setHoverDrop(false);
    if(b.locked){setNote('Unlock the canvas before adding a shortcut or file.');return}
    const current=b.id;
    const rect=pane.current.getBoundingClientRect(),v=camera.current;
    const x=Math.round((e.clientX-rect.left-v.x)/v.z),y=Math.round((e.clientY-rect.top-v.y)/v.z);
    if(siteDrop){
      const chosen=shortcutSites.find(site=>site.slug===e.dataTransfer.getData(GALLERY_DRAG_TYPE));
      if(!chosen)return;
      const w=starter('shortcut',chosen.name,{url:chosen.url,canvasIcon:true,...place(x,y,104,84)});
      const oldCount=board().widgets.length;update(cur=>{cur.layerCounter=Math.max(cur.layerCounter||0,...Object.values(cur.canvasPositions||{}).map(p=>p.layer||0),...cur.widgets.map(p=>p.layer||0))+1;cur.widgets.push({...w,layer:cur.layerCounter})});
      if(board().widgets.length>oldCount){select(new Set([w.id]));setNote(chosen.name+' shortcut added.')}
      else setNote('Not enough local storage for this shortcut.');
      return;
    }
    const files=Array.from(e.dataTransfer.files).slice(0,8), imported=[], failed=[];
    for(const file of files){try{imported.push(await parseCanvasFile(file))}catch(err){failed.push(err.message)}}
    if(board().id!==current||board().locked)return;
    const widgets=imported.map((w,i)=>starter(w.type,w.title,{...w,nodeX:x+i*36,nodeY:y+i*36,nodeWidth:w.type==='image'?330:230,nodeHeight:w.type==='image'?245:165}));
    if(widgets.length){const oldCount=board().widgets.length;update(cur=>cur.widgets.push(...widgets));if(board().widgets.length===oldCount){setNote('Not enough local storage for these files.');return}select(new Set(widgets.map(w=>w.id)))}
    setNote([widgets.length?widgets.length+' node'+(widgets.length===1?'':'s')+' added locally.':'',...new Set(failed)].filter(Boolean).join(' '));
  }
  function selectionMove(e){
    const surface=e.currentTarget, rect=surface.getBoundingClientRect(),v=camera.current;
    const px=e.clientX-rect.left,py=e.clientY-rect.top,prior=e.shiftKey&&e.ctrlKey?new Set(selectionRef.current):new Set();
    const shape=marquee.current;shape.hidden=false;
    surface.setPointerCapture?.(e.pointerId);
    function pos(ev){
      const nx=ev.clientX-rect.left,ny=ev.clientY-rect.top;
      const left=Math.min(px,nx),top=Math.min(py,ny),width=Math.abs(nx-px),height=Math.abs(ny-py);
      Object.assign(shape.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      return {left:(left-v.x)/v.z,top:(top-v.y)/v.z,right:(left+width-v.x)/v.z,bottom:(top+height-v.y)/v.z};
    }
    pos(e);
    const stop=()=>{shape.hidden=true;abortMarquee.current=null;surface.onpointermove=surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=null};
    abortMarquee.current=stop;surface.onpointermove=pos;
    surface.onpointerup=ev=>{const r=pos(ev);stop();const ids=new Set(prior);
      if(Math.abs(ev.clientX-e.clientX)+Math.abs(ev.clientY-e.clientY)>3)for(const [id,q] of boxes)if(q.x<r.right&&q.x+q.width>r.left&&q.y<r.bottom&&q.y+q.height>r.top)ids.add(id);
      select(ids);setMode(false);
    };
    surface.onpointercancel=surface.onlostpointercapture=()=>{stop();setMode(false)};
  }

  function show(next,persist=true){
    camera.current=next;
    if(persist)try{
      localStorage.setItem(workspaceViewKey(b.id),JSON.stringify({...next,zone:zoneRef.current,workflowOpen,chatRestore:chatRestore.current}));
    }catch{}
    if(world.current)world.current.style.transform='translate3d('+next.x+'px,'+next.y+'px,0) scale('+next.z+')';
    setView(next);
  }
  function toggleChatFocus(){
    if(chatFocus){chatRestore.current=null;setChatFocus(null);show(chatFocus.before);setNote('Previous layout restored.');return}
    const before=camera.current,t=pane.current;
    const plan=t&&focusChatLayout(baseBoxes,'ui-chat',t.clientWidth,t.clientHeight,before);
    if(!plan){setNote('Make the browser window a little larger to maximize AI Chat.');return}
    closeDock(true);setMenu(null);exitBox();dismissWireGuide();select(new Set());
    chatRestore.current=before;setChatFocus({...plan,before});show(plan.view);
    setNote('AI Chat maximized. Restore to return to your layout.');
  }
  useEffect(()=>{
    if(!chatFocus)return;
    const resize=()=>{const t=pane.current;
      const plan=t&&focusChatLayout(baseBoxes,'ui-chat',t.clientWidth,t.clientHeight,chatFocus.before);
      if(!plan){chatRestore.current=null;setChatFocus(null);show(chatFocus.before);return}
      setChatFocus({...plan,before:chatFocus.before});show(plan.view);
    };
    window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);
  },[chatFocus,b.id]);
  function fit(zone){
    if(!pane.current)return;
    if(chatFocus)setChatFocus(null);
    chatRestore.current=null;
    const group=typeof zone==='string'?new Map([...baseBoxes].filter(([id])=>{
      const node=freeNodes.find(w=>w.id===id);
      if(b.screenshotDesk&&zone==='daily'&&(node?.type==='favorite'&&b.screenshotDesk&&pins.findIndex(([,url])=>'ui-pin-'+encodeURIComponent(url)===id)>=16))return false;
      return (node?.starterZone||'daily')===zone;
    })):baseBoxes;
    const W=pane.current.clientWidth,H=pane.current.clientHeight;
    zoneRef.current=typeof zone==='string'&&group.size?zone:'';
    if(zone==='daily'&&b.screenshotDesk&&group.size&&W&&H){
      const nodes=[...group.values()],left=Math.min(...nodes.map(n=>n.x)),right=Math.max(...nodes.map(n=>n.x+n.width));
      const top=Math.min(...nodes.map(n=>n.y)),bottom=Math.max(...nodes.map(n=>n.y+n.height));
      const margin=W>=1000?28:15,upper=H>=600?56:35,lower=H>=600?29:31;
      const z=Math.min(1,(W-2*margin)/(right-left),(H-upper-lower)/(bottom-top));
      const x=W>=1000?W-margin-right*z:(W-(left+right)*z)/2;
      show({x,y:upper-top*z,z});
    }else show(fitNodes(group.size?group:baseBoxes,W,H));
    setZoneView(zoneRef.current);
  }
  useLayoutEffect(()=>{
    const layoutChanged=revision.current!==b.screenshotDeskRevision;
    revision.current=b.screenshotDeskRevision;
    if(!savedView||layoutChanged){fit(b.widgetShowcase?'daily':undefined);return}
    const before=chatRestore.current;
    if(before&&[before.x,before.y,before.z].every(Number.isFinite)&&before.z>0){
      const plan=focusChatLayout(baseBoxes,'ui-chat',pane.current.clientWidth,pane.current.clientHeight,before);
      if(plan)setChatFocus({...plan,before});
      else chatRestore.current=null;
    }
  },[b.screenshotDesk,b.screenshotDeskRevision]);
  useEffect(()=>{
    const target=pane.current;
    const wheel=e=>{
      if(chatFocus||e.target.closest('article')&&!e.ctrlKey&&!e.metaKey)return;
      e.preventDefault();
      const rect=target.getBoundingClientRect();
      show(zoomAt(camera.current,camera.current.z*Math.exp(-limit(e.deltaY,-150,150)*.003),e.clientX-rect.left,e.clientY-rect.top));
    };
    target.addEventListener('wheel',wheel,{passive:false});
    return ()=>target.removeEventListener('wheel',wheel);
  },[]);
  const shortcutMenuRef=useRef(null);
  const shortcutOrigin=useRef(null);
  const shortcut=menu?.shortcut;
  function dismissShortcut(returnFocus=false){
    setMenu(null);
    if(returnFocus)shortcutOrigin.current?.focus({preventScroll:true});
    shortcutOrigin.current=null;
  }
  function openShortcutMenu(e,useKeyboard=false){
    const article=e.target.closest('article[data-id]');
    const item=article&&nodes.find(w=>w.id===article.dataset.id);
    if(!item||!['shortcut','favorite'].includes(item.type))return false;
    const origin=article.querySelector('a.favorite-tile')||e.target,rect=origin.getBoundingClientRect();
    e.preventDefault();
    shortcutOrigin.current=origin;
    const x=useKeyboard?rect.left:e.clientX,y=useKeyboard?rect.bottom:e.clientY;
    setMenu({shortcut:item,x:limit(x,8,Math.max(8,window.innerWidth-242)),y:limit(y,8,Math.max(8,window.innerHeight-160))});
    return true;
  }
  useEffect(()=>{
    if(!shortcut)return;
    shortcutMenuRef.current?.querySelector('button[data-shortcut-action]:not(:disabled)')?.focus();
    const outside=e=>{if(!shortcutMenuRef.current?.contains(e.target))dismissShortcut()};
    window.addEventListener('pointerdown',outside,true);
    return()=>window.removeEventListener('pointerdown',outside,true);
  },[shortcut]);
  function shortcutKeys(e){
    if(!['ArrowDown','ArrowUp','Home','End','Escape','Tab'].includes(e.key))return;
    if(e.key==='Tab'){dismissShortcut(true);return}
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismissShortcut(true);return}
    const choices=[...shortcutMenuRef.current.querySelectorAll('button[data-shortcut-action]:not(:disabled)')];
    if(!choices.length)return;
    const index=choices.indexOf(document.activeElement);
    const next=e.key==='Home'?0:e.key==='End'?choices.length-1:(index+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length;
    e.preventDefault();e.stopPropagation();choices[next].focus();
  }
  function openFromShortcut(item){
    const url=embeddedPage(item.url),box=boxes.get(item.id);
    if(url&&!b.locked)placeWebpage(url,item.title+' · Web',{nodeX:(box?.x??20)+18,nodeY:(box?box.y+box.height:95)+12});
    dismissShortcut(true);
  }
  function pan(e){
    if(chatFocus||e.button!==0&&e.button!==1||e.target.closest('article,button'))return;
    setMenu(null);
    if(!b.locked&&e.button===0&&(mode||e.shiftKey)){e.preventDefault();selectionMove(e);return}
    const surface=e.currentTarget,v=camera.current,x=e.clientX,y=e.clientY;
    e.preventDefault();
    surface.setPointerCapture?.(e.pointerId);
    surface.classList.add('panning');
    let latest=v;
    const draw=ev=>{latest={...v,x:v.x+ev.clientX-x,y:v.y+ev.clientY-y};world.current.style.transform='translate3d('+latest.x+'px,'+latest.y+'px,0) scale('+v.z+')'};
    const stop=()=>{surface.classList.remove('panning');surface.onpointermove=surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=null};
    surface.onpointermove=draw;
    surface.onpointerup=ev=>{draw(ev);stop();show(latest)};
    surface.onpointercancel=surface.onlostpointercapture=()=>{stop();show(v)};
  }
  function zoomBy(factor){show(zoomAt(camera.current,camera.current.z*factor,pane.current.clientWidth/2,pane.current.clientHeight/2))}
  function focusNode(id){
    if(dockIds.has(id)){
      openDock();if(dockItems.find(d=>d.id===id)?.collapsed)toggleDockNode(id);
      requestAnimationFrame(()=>[...dockRef.current?.querySelectorAll('[data-dock-id]')||[]].find(e=>e.dataset.dockId===id)?.scrollIntoView?.({block:'nearest'}));return;
    }
    const q=boxes.get(id);if(!q)return;
    const w=pane.current.clientWidth,h=pane.current.clientHeight,z=Math.min(1,Math.max(.3,Math.min((w-44)/q.width,(h-44)/q.height)));
    show({x:w/2-(q.x+q.width/2)*z,y:h/2-(q.y+q.height/2)*z,z});
  }
  useEffect(()=>{const receive=e=>focusNode(e.detail);const handoff=()=>focusNode('ui-chat');window.addEventListener('groovy:focus-node',receive);window.addEventListener('groovy:handoff',handoff);return()=>{window.removeEventListener('groovy:focus-node',receive);window.removeEventListener('groovy:handoff',handoff)}});
  useEffect(()=>{
    const placeRight=()=>{
      const id='ui-chat',prior=boxes.get(id),paneEl=pane.current;
      if(chatFocus||b.locked||board().id!==b.id||!paneEl)return;
      if(!prior){setNote('Undock AI Chat to move it on the canvas.');return}
      const v=camera.current,W=paneEl.clientWidth,H=paneEl.clientHeight;
      const width=Math.round(Math.max(prior.width,560)),height=Math.round(Math.max(prior.height,460));
      const right=Math.min(W-42,Math.round(W*.965));
      const sx=Math.round(right-width*v.z),top=Math.max(51,Math.round(H*.08));
      if(!W||!H||sx<W*.45){setNote('Zoom out a little to fit the larger AI Chat on the right.');return}
      const x=Math.round((sx-v.x)/v.z),minY=Math.round((top-v.y)/v.z);
      const maxY=Math.floor((H-38-v.y)/v.z-height);
      const neighbors=[...boxes].filter(([key,q])=>key!==id&&x<q.x+q.width+8&&x+width+8>q.x).map(([,q])=>q);
      const candidates=[minY,...neighbors.map(q=>Math.ceil(q.y+q.height+8))].filter(y=>y>=minY&&y<=maxY).sort((a,b)=>a-b);
      const y=candidates.find(y=>!neighbors.some(q=>y<q.y+q.height+8&&y+height+8>q.y));
      if(y===undefined){setNote('No open space on the right at this zoom. Zoom out or move a widget and try again.');return}
      if(x===prior.x&&y===prior.y&&width===prior.width&&height===prior.height)return;
      const layer=nodes.find(node=>node.id===id)?.layer||0;
      if(update(current=>setNodeGeometry(current,id,{nodeX:x,nodeY:y,nodeWidth:width,nodeHeight:height}))){
        rememberMove({boardId:b.id,positions:[{id,x:prior.x,y:prior.y,width:prior.width,height:prior.height,layer,afterX:x,afterY:y,afterWidth:width,afterHeight:height}]});
        setNote('AI Chat moved to the right. Ctrl+Z to undo.');
      }
    };
    window.addEventListener('groovy:place-chat-right',placeRight);
    return ()=>window.removeEventListener('groovy:place-chat-right',placeRight);
  });
  function exitBox(){abortMarquee.current?.();setMode(false)}
  function keys(e){
    if(document.querySelector('dialog[open]'))return;
    if(chatFocus&&e.key==='Escape'&&!e.defaultPrevented&&!e.target.closest?.('input,textarea,select,[contenteditable]')){e.preventDefault();toggleChatFocus();return}
    if(chatFocus)return;
    if(e.key==='Escape'&&(wirePopup||activeWire)){e.preventDefault();dismissWireGuide();return}
    if(e.key==='Escape'&&dockExpanded){e.preventDefault();closeDock(true);return}
    if(e.key==='Escape'&&(mode||abortMarquee.current)){e.preventDefault();exitBox();setMenu(null);return}
    if(e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    if(!e.defaultPrevented&&!e.repeat&&!e.altKey&&!e.shiftKey&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
      if(undoAssistedDrop())e.preventDefault();
      return;
    }
    if(e.key==='Delete'&&!e.defaultPrevented&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&deleteSelected()){
      e.preventDefault();return;
    }
    if(!b.locked&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'){e.preventDefault();all()}
    if(e.key==='Escape'){select(new Set());exitBox();setMenu(null);setWire(null);setRailOpen(false);setDockOpen(false)}
  }
  useEffect(()=>{if(b.locked){abortMarquee.current?.();setMode(false);dismissWireGuide()}},[b.locked]);
  useEffect(()=>{window.addEventListener('keydown',keys);return()=>window.removeEventListener('keydown',keys)});
  return <section className={'node-board full-canvas'+(wirePreview?' dragging-workflow-wire':'')} aria-label="Widget canvas">
    <span className="canvas-brand canvas-corner-brand"><img className="canvas-brand-mark" src="groovy-mark-48.png" width="24" height="24" alt=""/>Groovy<span>Tab</span></span>
    {editing&&!b.locked&&<div className="canvas-placement-tools">
      <button type="button" aria-pressed={Boolean(b.assistedPlacement)} onClick={toggleAssist} title="Preview suggested positions while dragging a widget over another">Smart placement: {b.assistedPlacement?'On':'Off'}</button>
      {b.assistedPlacement&&<button type="button" aria-pressed={Boolean(b.makeRoomPlacement)} onClick={toggleMakeRoom} title="Move only the widgets in the way of your drop">Make room: {b.makeRoomPlacement?'On':'Off'}</button>}
      {undoOnBoard&&<button type="button" onClick={undoAssistedDrop}>{dropUndo.deleted?'Undo delete':'Undo move'}</button>}
    </div>}
    <nav className="node-toolbar icon-rail" aria-label="Workspace tools">
      {controls}
      <RailButton label="Canvas controls" icon="sliders" aria-controls="canvas-controls" aria-expanded={railOpen} onClick={()=>setRailOpen(!railOpen)}/>
      <SecondaryRail actions={[...secondaryActions,
        {label:'Groovy Studio',icon:'studio',group:'Create',onClick:()=>setStudioOpen(true)},
        {label:'Workflow Mode',icon:'workflow',group:'Create',active:workflowOpen,onClick:()=>workflowOpen?(setWorkflowOpen(false),dismissWireGuide()):openWorkflow()}]}/>
    </nav>
    <aside id="canvas-controls" className="canvas-controls-panel" aria-label="Canvas controls" hidden={!railOpen}>
      <div className="canvas-controls-heading">
        <h2>Canvas controls</h2>
        <RailButton label="Close canvas controls" icon="close" onClick={()=>setRailOpen(false)}/>
      </div>
      <div className="canvas-controls-section" role="group" aria-label="Zoom">
        <div className="canvas-controls-zoom">
          <RailButton label="Zoom out" icon="minus" onClick={()=>zoomBy(.8)}/>
          <output aria-label="Canvas zoom">{Math.round(view.z*100)}%</output>
          <RailButton label="Zoom in" icon="plus" onClick={()=>zoomBy(1.25)}/>
          <button type="button" onClick={()=>fit()}>Fit all</button>
        </div>
      </div>
      <div className="canvas-controls-section" role="group" aria-label="Selection">
        <div className="canvas-controls-selection">
          <button type="button" disabled={b.locked} aria-pressed={mode} onClick={()=>{setMode(!mode);setMenu(null);setRailOpen(false)}}>Box select</button>
          <button type="button" disabled={b.locked} onClick={()=>{all();setRailOpen(false)}}>Select all</button>
        </div>
        {editing&&!b.locked&&<button type="button" onClick={()=>shortcutForm(null)}>Add shortcut</button>}
      </div>
      <div className="canvas-controls-section canvas-controls-placement" role="group" aria-label="Placement">
        <button type="button" aria-pressed={Boolean(b.assistedPlacement)} disabled={b.locked} onClick={toggleAssist}>Avoid overlap on drop</button>
        {b.assistedPlacement&&<button type="button" aria-pressed={Boolean(b.makeRoomPlacement)} disabled={b.locked} onClick={toggleMakeRoom}>Make room for the drop</button>}
        {b.assistedPlacement&&<small>Hold Alt to place a widget freely.</small>}
        {undoOnBoard&&<button type="button" disabled={b.locked} onClick={undoAssistedDrop}>{dropUndo.deleted?'Undo delete':'Undo last move'}</button>}
        {b.horizontalZones&&<button type="button" disabled={b.locked} onClick={applyScreenshotDesk}>Use screenshot layout</button>}
      </div>
    </aside>
    <div className={'node-viewport'+(chatFocus?' chat-focus-active':'')+(mode?' select-mode':'')+(hoverDrop?' dropping':'')} ref={pane} onPointerDown={pan} onClick={e=>{
     if(!activeWire||wireGrab||skipWireClick.current||b.locked||e.target.closest('article,button,input,select,textarea,a,.signal-wires'))return;
     const r=pane.current.getBoundingClientRect(),v=camera.current;
     setWirePopup({...activeWire,point:{x:(e.clientX-r.left-v.x)/v.z,y:(e.clientY-r.top-v.y)/v.z},x:e.clientX,y:e.clientY})
    }} onKeyDown={e=>{if(!chatFocus&&(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')))openShortcutMenu(e,true)}} onContextMenu={e=>{if(chatFocus)return;if(mode||abortMarquee.current){e.preventDefault();exitBox();setMenu(null);return}if(e.target.closest('input,textarea,[contenteditable]'))return;if(openShortcutMenu(e))return;const node=e.target.closest('article[data-id]');if(node&&!b.locked){const item=nodes.find(w=>w.id===node.dataset.id);if(item){e.preventDefault();setMenu(null);widgetMenu(item,()=>pinToDock(item.id));return}}if(e.target.closest('a'))return;e.preventDefault();setMenu({x:limit(e.clientX,8,window.innerWidth-180),y:limit(e.clientY,8,window.innerHeight-214),atX:e.clientX,atY:e.clientY})}}
      onDragOver={e=>{if(chatFocus)return;const gallery=galleryTransfer(e.dataTransfer);if(gallery||e.dataTransfer?.types?.includes('Files')){e.preventDefault();e.dataTransfer.dropEffect=b.locked?'none':'copy';const reason=b.locked?'locked':gallery?'site':'file';if(hoverDrop!==reason)setHoverDrop(reason)}}}
      onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setHoverDrop(false)}} onDrop={chatFocus?undefined:drop}>
      <div id="grid" ref={world} style={{transform:'translate3d('+view.x+'px,'+view.y+'px,0) scale('+view.z+')'}} aria-label={b.locked?'Layout locked. Unlock layout to resize widgets.':'Freeform widget nodes'}>
        <svg className="signal-wires" width="1" height="1" aria-hidden="true">{b.widgets.filter(w=>w.type==='display'&&w.sourceId&&boxes.has(w.sourceId)).map(w=>{const a=boxes.get(w.sourceId),z=boxes.get(w.id),x=a.x+a.width-4,y=a.y+43,u=z.x+4,v=z.y+43,h=Math.max(45,Math.abs(u-x)*.47);return <path key={w.id} d={`M ${x} ${y} C ${x+h} ${y}, ${u-h} ${v}, ${u} ${v}`}/>})}</svg>
        {workflowOpen&&<svg className="signal-wires workflow-wires" width="1" height="1" aria-hidden="true">{workflowEdges.map(edge=>{
          const a=portPoint(edge.from,'out'),z=portPoint(edge.to,'in');if(!a||!z)return null;
          return <path key={edge.from+'>'+edge.to} className={sameWire(edge,wirePreview?.detached)?'wire-detaching':''} d={wireCurve(a,z)} onPointerDown={!b.locked&&!chatFocus?e=>startWire(e,{id:edge.to},'in',edge):undefined}/>;
        })}{wirePreview&&<path className="workflow-pending-path" data-wire-fit={wirePreview.fit} d={wireCurve(wirePreview.from,wirePreview.to)}/>}</svg>}
        {freeNodes.map(w=><Tile key={w.id} w={w} b={chatFocus?{...b,locked:true}:b} editing={!chatFocus&&editing} chatFocused={Boolean(chatFocus&&w.id==='ui-chat')} onToggleChatFocus={w.id==='ui-chat'?toggleChatFocus:undefined} box={boxes.get(w.id)} zoom={view.z} selected={selected.has(w.id)} pick={pick} shiftNodes={shiftNodes} getDragging={getDragging} previewPlacement={previewPlacement} wireFrom={wireFrom} chooseWire={chooseWire} onDock={()=>pinToDock(w.id)} onDragDock={dragDock} workflow={workflowOpen} pendingWire={workflowSource} wireHint={hints.get(w.id)} workflowPortsVisible={visibleWorkflowPorts(w)} mappedWidget={w.type==='custom'&&widgetWorkflow(w.workflow)?snapshotInputs([w.id])[0]:undefined} runMark={runMark(w.id)} wireClick={wireWorkflow} wireDrag={startWire} linkedInputs={['note','workflowText'].includes(w.type)?linkedSnapshots(w.id):undefined} replay={openWorkflow} onCustomize={w.type==='favorite'?keepPinOrder:undefined}/>)}
        <div className="canvas-placement-outlines" aria-hidden="true" ref={suggestions}/>
      </div>
      <div className="canvas-placement-hint" role="status" hidden ref={placementHint}/>
      <div className="selection-marquee" ref={marquee} hidden/>
      {hoverDrop&&<div className="drop-indicator">{hoverDrop==='locked'?'Unlock layout to add to the canvas':hoverDrop==='site'?'Drop to place shortcut':'Drop image or widget JSON'}</div>}
      {dockTarget&&<div className="dock-drop-zone" data-state={dockTarget}>{dockTarget==='full'?'Dock full · 5 max':'Dock left'}</div>}
    </div>
    {dockItems.length>0&&<aside className="widget-dock" data-pinned-open={dockOpen?'true':undefined} data-dismissed={dockDismissed?'true':undefined} data-open={dockExpanded?'true':undefined} aria-label="Left widget dock" ref={dockRef}
     onPointerLeave={e=>{if(e.pointerType!=='touch'){setDockPeek(false);setDockDismissed(false)}}}>
      <nav className="dock-rail" aria-label="Dock shortcuts" onPointerEnter={e=>{if(e.pointerType!=='touch'&&!dockDismissed)setDockPeek(true)}}>
        <button type="button" className="dock-peek" aria-label="Toggle left dock" aria-expanded={dockExpanded} aria-controls="dock-contents" aria-pressed={dockOpen} onClick={()=>dockExpanded?closeDock():openDock()} title={dockExpanded?'Hide widget dock':'Open widget dock'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z M9 5v14 M12 9l3 3-3 3"/></svg></button>
        {dockItems.slice(0,dockLimit).map(({id,w,collapsed})=>{
          const label=w.type==='tasksWork'&&b.paperPlannerDefault?'Daily planner':w.title;
          return <button type="button" key={id} className="dock-shortcut" data-dock-shortcut={id} aria-label={'Open '+label+' in dock'} aria-expanded={dockExpanded&&!collapsed} title={label+(b.locked?'':' · Drag onto canvas')} onPointerDown={e=>liftDock(e,id)} onClick={()=>{if(!dockClickGuard.current)focusNode(id)}}><DockGlyph w={w}/></button>
        })}
      </nav>
      <div className="dock-scroll" id="dock-contents" inert={!dockExpanded} onFocus={()=>{if(dockExpanded&&!dockDismissed)setDockOpen(true)}}>
        <div className="dock-heading"><div><strong>Widget dock</strong><small>{dockItems.length} of {dockLimit}</small></div><div className="dock-heading-actions">
          <button type="button" aria-label="Collapse all dock widgets" title="Collapse all to icons" onClick={()=>update(cur=>{cur.dock=(cur.dock||[]).map(d=>({...d,collapsed:true}))})}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14 M8 5h8 M8 19h8"/></svg></button>
          <button type="button" aria-label="Hide widget dock" title="Hide dock panel" onClick={()=>closeDock(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6 M18 6v12"/></svg></button>
        </div></div>
        {dockItems.map(({id,w,collapsed})=><div key={id} data-dock-id={id} className={'dock-slot'+(collapsed?' dock-collapsed':'')}>
          <button type="button" className="dock-toggle" aria-label={(collapsed?'Expand ':'Minimize ')+w.title} aria-expanded={!collapsed} title={(collapsed?'Expand ':'Minimize ')+w.title} onClick={()=>toggleDockNode(id)}>{collapsed?<DockGlyph w={w}/>:'−'}</button>
          {!collapsed&&!b.locked&&<button type="button" className="dock-lift" aria-label={'Drag '+w.title+' to canvas'} title="Drag to canvas · click to return" onPointerDown={e=>liftDock(e,id)} onClick={()=>{if(!dockClickGuard.current)unpinDock(id)}}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h.01M16 5h.01M8 12h.01M16 12h.01M8 19h.01M16 19h.01"/></svg></button>}
          <div className="dock-widget" hidden={collapsed}><Tile docked mappedWidget={w.type==='custom'&&widgetWorkflow(w.workflow)?snapshotInputs([w.id])[0]:undefined} runMark={runMark(w.id)} w={w} b={b} box={allBoxes.get(id)} zoom={1} replay={openWorkflow} linkedInputs={['note','workflowText'].includes(w.type)?linkedSnapshots(w.id):undefined} onUndock={()=>unpinDock(id)}/></div>
        </div>)}
      </div>
    </aside>}
    {dockLift&&<div className="dock-lift-preview" aria-hidden="true" data-valid={dockLift.valid} style={{left:dockLift.x,top:dockLift.y}}><b>{dockLift.title}</b><small>{dockLift.valid?'Drop on canvas':'Drag out of the dock'}</small></div>}
    <GraphicStudio boardId={b.id} open={studioOpen} close={()=>setStudioOpen(false)} seed={studioSeed} locked={b.locked}
      addToBoard={(draft,wire)=>addWorkflowTile('image',{...draft,wire})}/>
    {workflowOpen&&<WorkflowPanel key={workflowRequest?.key||'workflow'} boardId={b.id} nodes={nodes} edges={workflowEdges} request={workflowRequest} layoutLocked={b.locked}
      getInputs={snapshotInputs} reportRun={reportWorkflowRun}
      close={()=>{setWorkflowOpen(false);dismissWireGuide()}} disconnect={removeWorkflowEdge} focusChat={()=>focusNode('ui-chat')} focusNode={focusNode}
      addText={()=>addWorkflowTile('workflowText',{title:'Web excerpt'})}
      saveWorkflow={b.workspaceKind==='workflow'?recipe=>{
        if(!update(current=>{current.workflowRecipe={workflowMode:recipe.mode,body:recipe.prompt}}))
          throw Error('The workflow could not be saved.');
      }:undefined}
      addReplay={recipe=>addWorkflowTile('workflowReplay',{title:'Replay · '+(({ideas:'Idea remix',tasks:'Today’s plan',answer:'Ask AI',image:'Image',mail:'Email draft'})[recipe.mode]||'Workflow'),body:recipe.prompt,workflowMode:recipe.mode})}
      addImage={async({mime,data})=>{
       if(b.locked||board().id!==b.id)throw Error('Unlock this board to add an image.');
       let imageData='data:'+mime+';base64,'+data;
       if(imageData.length>=1000000){
        const image=new Image();image.src=imageData;
        try{await image.decode()}catch{throw Error('Chrome could not decode this image. Use Download image instead.')}
        const canvas=document.createElement('canvas'),scale=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight));
        canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
        imageData=canvas.toDataURL('image/webp',.83);
        if(imageData.length>=1000000)throw Error('This image exceeds local board storage. Download the full-size file instead.');
       }
       addWorkflowTile('image',{title:'Workflow image',imageData});
      }}
      applyTasks={tasks=>appendWorkflowTasks(b.id,tasks)} addIdea={idea=>addWorkflowTile('workflowProject',idea)}/>}
    {guideNode&&<aside className={'wire-guide'+(wirePopup?' wire-picker':'')+(wireGrab?' wire-pressing':'')} role="region" ref={wirePickerRef} aria-label="Workflow wire guide"
     style={wirePopup?{left:limit(wirePopup.x,8,Math.max(8,window.innerWidth-310)),top:limit(wirePopup.y,8,Math.max(8,window.innerHeight-315))}:undefined}
     onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();dismissWireGuide()}}}>
     <header><div><strong>{wirePopup?'Connect a widget':guideNode.title}</strong><small>{guide.role==='out'?workflowOutputHint(guideNode.type):'Choose a source for '+guideNode.title}</small></div>
      <button type="button" className="groovy-popup-close" aria-label="Cancel wiring" onClick={dismissWireGuide}>×</button></header>
     {wirePopup&&<div className="wire-quick-add">{quickSuggestions(wirePopup).map(option=><button type="button" key={option.type} onClick={()=>addWireTarget(wirePopup,option)}><strong>Add {option.title}</strong><small>{option.why}</small></button>)}</div>}
     {!wirePopup&&<small className="wire-key"><b>Green: usable connection</b> · <b>Dim: blocked</b></small>}
     {choices.length>0&&<details open={Boolean(wirePopup)}><summary>{choices.length} compatible {guide.role==='out'?'destinations':'sources'}</summary><div className="wire-existing">{choices.map(({w,fit})=><button type="button" key={w.id} data-wire-fit={fit.status} onClick={()=>guide.role==='out'?setWireConnection(guide.id,w.id,guide.old):setWireConnection(w.id,guide.id,guide.old)}><b>{w.title}</b><small>{fit.reason}</small></button>)}</div></details>}
     {!choices.length&&<small>No compatible unwired widget on the canvas.</small>}
     {badChoices.length>0&&<small>Dimmed ports explain why they can’t use this data.</small>}
     {!wirePopup&&<><small>Drop or click empty canvas for a suggested widget.</small><button type="button" onClick={()=>suggestNearPort(guide)}>Suggest a widget</button></>}
    </aside>}
    {shortcut&&<div className="canvas-menu shortcut-context-menu" ref={shortcutMenuRef} role="group" aria-label={'Shortcut actions for '+shortcut.title} style={{left:menu.x,top:menu.y}} onKeyDown={shortcutKeys}>
      <div className="canvas-popup-label"><strong title={shortcut.title}>{shortcut.title}</strong><button type="button" className="groovy-popup-close" aria-label="Close shortcut menu" onClick={()=>dismissShortcut(true)}>×</button></div>
      <button type="button" data-shortcut-action disabled={b.locked||!embeddedPage(shortcut.url)} onClick={()=>openFromShortcut(shortcut)}>Open in a movable node</button>
      <button type="button" data-shortcut-action disabled={b.locked} onClick={()=>{dismissShortcut(true);widgetMenu(shortcut,()=>pinToDock(shortcut.id),'Shortcut settings')}}>Shortcut settings</button>
      {b.locked&&<small>Unlock layout to use these actions.</small>}
      {!b.locked&&!embeddedPage(shortcut.url)&&<small>Movable nodes require a public HTTPS URL.</small>}
    </div>}
    {menu&&!shortcut&&<div className="canvas-menu" style={{left:menu.x,top:menu.y}}><div className="canvas-popup-label"><strong>Canvas</strong><button type="button" className="groovy-popup-close" aria-label="Close canvas menu" onClick={()=>setMenu(null)}>×</button></div><button disabled={b.locked} onClick={()=>{const v=camera.current,r=pane.current.getBoundingClientRect();shortcutForm(null,null,{nodeX:Math.round((menu.atX-r.left-v.x)/v.z),nodeY:Math.round((menu.atY-r.top-v.y)/v.z)});setMenu(null)}}>Add shortcut</button><button disabled={b.locked} onClick={()=>{const v=camera.current,r=pane.current.getBoundingClientRect();widgetPicker({nodeX:Math.round((menu.atX-r.left-v.x)/v.z),nodeY:Math.round((menu.atY-r.top-v.y)/v.z)});setMenu(null)}}>Add widget</button><button onClick={all} disabled={b.locked}>Select all widgets</button><button onClick={()=>{setMode(true);setMenu(null)}} disabled={b.locked}>Box select</button><button onClick={()=>{select(new Set());setMenu(null)}}>Clear selection</button></div>}
    {mode&&<div className="box-select-indicator" role="status"><span>Drag a box around widgets. Right-click to cancel.</span><button type="button" aria-label="Cancel Box Select" onClick={exitBox}>Cancel Box Select <kbd>Esc</kbd></button></div>}
    {b.widgetShowcase&&freeNodes.some(w=>w.starterZone==='connected'||w.starterZone==='tools')&&<nav className="starter-zone-nav" aria-label="Widget groups">
      <RailButton label="Home" icon="home" aria-pressed={!zoneView} onClick={()=>fit()}/><RailButton label="Daily desk" icon="desk" aria-pressed={zoneView==='daily'} onClick={()=>fit('daily')}/>{freeNodes.some(w=>w.starterZone==='connected')&&<RailButton label="Connected apps" icon="apps" aria-pressed={zoneView==='connected'} onClick={()=>fit('connected')}/>}{freeNodes.some(w=>w.starterZone==='tools')&&<RailButton label="Tools" icon="tools" aria-pressed={zoneView==='tools'} onClick={()=>fit('tools')}/>}
    </nav>}
    <output className="canvas-info" aria-live="polite">{note|| (selected.size?selected.size+' selected · Drag any selected title to move together':'Shift + drag to select · Drop an image or widget JSON')}</output>
  </section>
}

function Desktop(){
  const [drawer,setDrawer]=useState(false),[editing,setEditing]=useState(false),[boardsOpen,setBoardsOpen]=useState(false),[workflowsOpen,setWorkflowsOpen]=useState(false),[recentOpen,setRecentOpen]=useState(false), b=board();
  const selectBoard=id=>{setBoardsOpen(false);setWorkflowsOpen(false);setEditing(false);setDrawer(false);update(()=>state.active=id);};
  const createBoard=(kind,template)=>{setBoardsOpen(false);setWorkflowsOpen(false);boardForm(true,kind,template);};
  const editMode=()=>{if(b.locked)update(cur=>cur.locked=false);setEditing(true)};
  const pins=usePins();
  useEffect(()=>{const close=e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!dialog.open&&!e.target.closest?.('input,textarea,select,[contenteditable]')){setDrawer(false);setBoardsOpen(false);setWorkflowsOpen(false);setRecentOpen(false)}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[]);
  const configure=()=>preferences('General',{editMode,showBoards:()=>setBoardsOpen(true)});
  const secondaryActions=[
    {label:b.locked?'Unlock layout':'Lock layout',icon:b.locked?'unlock':'lock',group:'Workspace',onClick:()=>update(cur=>cur.locked=!cur.locked)},
    {label:'Widget permissions',icon:'permissions',group:'Workspace',onClick:showPermissionSetup},
    {label:'Open tabs',icon:'tabs',group:'Browser',onClick:()=>window.dispatchEvent(new CustomEvent('groovy:focus-node',{detail:'ui-tabs'}))},
    {label:'Recents',icon:'recents',group:'Browser',active:recentOpen,onClick:()=>setRecentOpen(!recentOpen)},
    {label:'Edit favorites',icon:'favorites',group:'Browser',onClick:()=>window.dispatchEvent(new CustomEvent('groovy:shortcuts',{detail:'edit'}))},
    {label:'Site gallery',icon:'gallery',group:'Browser',onClick:()=>window.dispatchEvent(new CustomEvent('groovy:shortcuts',{detail:'gallery'}))}
  ];
  return <main className={'full-desktop'+(editing&&!b.locked?' edit-mode':'')+(recentOpen?' show-recents':'')}><section className="desk">
    <h1 className="sr-only">{b.name}</h1>
    <NodeCanvas key={b.id} b={b} editing={editing} pins={pins} secondaryActions={secondaryActions} controls={<>
      <RailButton label="Boards" icon="boards" onClick={()=>{setWorkflowsOpen(false);setBoardsOpen(!boardsOpen)}} aria-expanded={boardsOpen}/>
      <RailButton label="Workflows" icon="workflow" onClick={()=>{setBoardsOpen(false);setWorkflowsOpen(!workflowsOpen)}} aria-expanded={workflowsOpen}/>
      <RailButton label="＋ Add widget" icon="widgets" aria-expanded={drawer&&!b.locked} onClick={()=>{if(b.locked)editMode();setDrawer(!drawer)}}/>
      {!editing?<RailButton label="Arrange" icon="edit" className="arrange" onClick={editMode}/>:<RailButton label="Done" icon="check" onClick={()=>setEditing(false)}/>}
      <RailButton label="Configure Groovy Tab" icon="gear" onClick={configure}/>
      <LaunchTools hideTriggers onCloseRecents={()=>setRecentOpen(false)}/>
    </>}/>
    <nav id="boards" aria-label="Workspace boards" className="canvas-boards" hidden={!boardsOpen}>
      <div className="canvas-popup-label"><strong>Boards</strong><button type="button" className="groovy-popup-close" aria-label="Close boards" onClick={()=>setBoardsOpen(false)}>×</button></div>
      <button onClick={()=>createBoard('board')}>＋ Blank board</button><button onClick={()=>createBoard('desk')}>＋ Daily Desk board</button>
      {state.boards.filter(item=>item.workspaceKind!=='workflow').map(item=><button key={item.id} id={'board-'+item.id} aria-pressed={item.id===b.id} className={item.id===b.id?'selected':''} onClick={()=>selectBoard(item.id)}>{item.name}</button>)}
    </nav>
    <nav aria-label="Workflow library" className="canvas-boards workflow-library" hidden={!workflowsOpen}>
      <div className="canvas-popup-label"><strong>Workflows</strong><button type="button" className="groovy-popup-close" aria-label="Close workflows" onClick={()=>setWorkflowsOpen(false)}>×</button></div>
      <button onClick={()=>createBoard('workflow')}>＋ New workflow</button>
      <strong>My workflows</strong>
      {state.boards.filter(item=>item.workspaceKind==='workflow').map(item=><button key={item.id} aria-pressed={item.id===b.id} onClick={()=>selectBoard(item.id)}>{item.name}</button>)}
      {state.boards.flatMap(item=>item.widgets.filter(w=>w.type==='workflowReplay').map(w=><button key={item.id+':'+w.id} onClick={()=>{selectBoard(item.id);window.dispatchEvent(new CustomEvent('groovy:open-saved-workflow',{detail:w}))}}>{w.title} <small>{item.name}</small></button>))}
      <strong>Starter workflows</strong>
      {workflowStarters.map(template=><button key={template.id} onClick={()=>createBoard('workflow',template)}>{template.title}<small>{template.description}</small></button>)}
    </nav>
    {drawer&&!b.locked&&<aside id="drawer" className="canvas-drawer widget-store-drawer" aria-label="Widget library">
      <div className="canvas-popup-label"><strong>Widget library</strong><button type="button" className="groovy-popup-close" aria-label="Close widget library" onClick={()=>setDrawer(false)}>×</button></div>
      <WidgetStore starters={starters} onAdd={type=>window.dispatchEvent(new CustomEvent('groovy:add-widget-visible',{detail:{type,focus:true}}))} onBuild={()=>builder()}/>
    </aside>}
    {editing&&!b.locked&&!drawer&&<button className="canvas-build" id="build" onClick={()=>builder()}>＋ Build widget</button>}
    {document.documentElement.dataset.backdrop==='Yosemite Valley'&&<a className="wallpaper-credit" href="https://commons.wikimedia.org/wiki/File:Tunnel_View,_Yosemite_Valley,_Yosemite_NP_-_Diliff.jpg" target="_blank" rel="noopener noreferrer">Yosemite · David Iliff · CC BY-SA 3.0</a>}
    </section></main>
}

let permissionRoot;
function showPermissionSetup(){
 const firstRun=!localStorage.getItem(permissionsSetupKey);
 const mount=modal('Set up Groovy Tab'),slot=el('div');mount.append(slot);
 permissionRoot=createRoot(slot);
 function dismiss(){localStorage.setItem(permissionsSetupKey,'seen');dialog.close()}
 dialog.addEventListener('close',()=>{permissionRoot?.unmount();permissionRoot=null;localStorage.setItem(permissionsSetupKey,'seen')},{once:true});
 permissionRoot.render(createElement(PermissionPanel,{dismiss,firstRun}));
}
function render(){flushSync(()=>root.render(<TopSitesProvider><Desktop/></TopSitesProvider>))}
function boardForm(create,kind='desk',template){
  const workflow=kind==='workflow';
  const root=modal(create?(workflow?'New workflow':'New board'):'Board settings');
  const name=field(root,workflow?'Workflow name':'Board name',create?(template?.title||''):board().name);
  const save=button(create?(workflow?'Create workflow':'Create board'):'Save name',()=>{
    const title=name.value.trim();
    if(!title)return name.focus();
    if(update(b=>{
      if(create){
        const next=kind==='desk'?freshBoard(title):newWorkspace(title,kind,template);
        state.boards.push(next);state.active=next.id;
      }else b.name=title;
    }))dialog.close();
  },'primary');
  name.maxLength=80;
  name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click()}};
  actions(root,save);
  name.focus();
  if(!create)actions(root,button('Transfer layout',transferLayout));
  if(!create && state.boards.length>1)root.append(button('Delete board',()=>{if(confirm('Delete this board and its widgets?')){clearBoardReminders(board().id).catch(()=>{});update(b=>{state.boards=state.boards.filter(i=>i.id!==b.id);state.active=state.boards[0].id});dialog.close()}}));
}
const widgetActionIcons={
 studio:'M4 4h16v16H4z M4 16l5-5 4 4 3-3 4 4 M15 8h.1',
 right:'M4 5h16v14H4z M14 5v14 M6 12h5 M9 10l2 2-2 2',
 palette:'M12 3a9 9 0 1 0 0 18h1.2a1.7 1.7 0 0 0 1.3-2.8 1.6 1.6 0 0 1 1.2-2.7H18a3 3 0 0 0 3-3c0-5.2-3.9-9.5-9-9.5z M7.5 11h.01 M10 7.5h.01 M14.5 7.5h.01 M17 11h.01',
 reset:'M4 10a8 8 0 1 1 2 7.6 M4 4v6h6',
 dock:'M4 5h16v14H4z M9 5v14 M16 9l-3 3 3 3',
 save:'M5 4h12l3 3v13H4V4z M8 4v6h8V4 M8 20v-6h8v6',
 clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2',
 link:'M10 13.5a3 3 0 0 0 4.2 0l5-5a3 3 0 0 0-4.2-4.3l-2.2 2.2 M14 10.5a3 3 0 0 0-4.2 0l-5 5A3 3 0 0 0 9 19.8l2.2-2.2',
 search:'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M16 16l4 4',
 edit:'M4 17v3h3L20 7l-3-3z M14 7l3 3',
 trash:'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7'
};
function widgetActionIcon(icon,label,run,kind){
  const control=button('',run,'widget-settings-icon');
  control.type='button';control.title=label;control.setAttribute('aria-label',label);
  if(kind)control.dataset.kind=kind;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  path.setAttribute('d',widgetActionIcons[icon]);svg.append(path);control.append(svg);return control;
}
function widgetMenu(w,onDock,title='Widget settings'){
  const opener=document.activeElement;
  dialog.addEventListener('close',()=>($('edit-'+w.id)||(opener?.isConnected&&opener!==document.body?opener:$('build')))?.focus(),{once:true});
  const openedBoard=board().id;
  const ensureEditable=()=>{
    const stored=read().boards.find(b=>b.id===openedBoard);
    if(!stored||stored.locked||(!w.virtual&&!stored.widgets.some(item=>item.id===w.id))||board().id!==openedBoard){
      throw Error('This widget is no longer editable on the active board. Keep editing to copy your changes, or discard.');
    }
  };
  const saveNode=patch=>{
    ensureEditable();
    const saved=w.virtual?update(b=>setNodeGeometry(b,w.id,patch)):edit(w.id,patch);
    if(!saved)throw Error('Workspace storage is full. Your draft is still here.');
  };
  const fields=modal(title),root=el('div',null,'widget-settings-fields');fields.append(root);
  const name=w.virtual?null:field(root,'Title',w.title),drafts=[];
  const toolbar=el('div',null,'widget-settings-actions'), normal=el('div',null,'widget-settings-tools');
  toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Widget actions');toolbar.append(normal);
  const add=(icon,label,action,kind='')=>{
    const control=widgetActionIcon(icon,label,action,kind);
    (kind==='danger'?toolbar:normal).append(control);
  };
  const watch=(kind,value,patch)=>drafts.push({kind,initial:value(),value,patch});
  if(name)watch('title',()=>name.value.trim()||w.title,value=>({title:value}));
  if(w.virtual)root.append(el('p',w.title));
  const look=readTileAppearance({...(w.type==='breathing'&&!w.appearance?.corners?{corners:'Rounded'}:{}),...w.appearance,...(!w.appearance||w.inheritOpacity?{opacity:w.type==='favorite'?100:readLook().nodeOpacity}:{})});
  const color=field(root,'Tile color',w.color||'Automatic','select',tileColors);
  const material=field(root,'Surface',look.material,'select',materials), density=field(root,'Density',look.density,'select',densities), shape=field(root,'Corners',look.corners,'select',corners);
  const opacity=field(root,'Tile opacity · percent');opacity.type='range';opacity.min='25';opacity.max='100';opacity.value=String(look.opacity);
  const accent=field(root,'Custom accent color');accent.type='color';accent.value=look.accent;
  const mini=el('div',w.title,'tile-style-preview');root.append(mini);
  const settings=()=>readTileAppearance({material:material.value,density:density.value,corners:shape.value,opacity:opacity.value,accent:accent.value});
  watch('style',()=>JSON.stringify([color.value,settings()]),value=>{
    const [chosen,appearance]=JSON.parse(value);
    return {color:chosen==='Automatic'?undefined:chosen,appearance,inheritOpacity:false};
  });
  function draw(){const opts=settings();mini.dataset.color=color.value;mini.dataset.material=opts.material;Object.entries(materialStyle(opts)).forEach(([k,v])=>mini.style.setProperty(k,v))}
  for(const f of [color,material,density,shape,opacity,accent]){f.oninput=draw;f.onchange=draw}draw();
  const dirty=d=>d.initial!==d.value();
  let prompt=null,priorFocus=null;
  function removePrompt(restoreFocus){
    prompt?.remove();prompt=null;root.hidden=false;
    if(restoreFocus&&root.contains(priorFocus))priorFocus.focus();
    else if(restoreFocus)$('close').focus();
  }
  function complete(next){
    removePrompt(false);
    if(!next){widgetSettingsGuard=null;dialog.close();return}
    next();
    if(dialog.open&&root.isConnected)$('close').focus();
  }
  function save(next,{force,overrides,skip}={}){
    try{
      const patch=Object.assign({},...drafts.filter(d=>(dirty(d)||d.kind===force)&&d.kind!==skip).map(d=>d.patch(d.value())),overrides);
      if(Object.keys(patch).length)saveNode(patch);
      for(const draft of drafts)draft.initial=draft.value();
      complete(next);
    }catch(err){$('status').textContent=explain(err)}
  }
  function ask(next){
    if(prompt){removePrompt(true);return}
    if(!drafts.some(dirty)){complete(next);return}
    priorFocus=document.activeElement;
    $('status').textContent='';
    root.hidden=true;
    prompt=el('section',null,'widget-settings-unsaved');
    prompt.setAttribute('role','group');prompt.setAttribute('aria-label','Unsaved widget changes');
    prompt.append(el('h3','Save your changes?'),el('p','This widget has unsaved settings.'));
    const choices=[
      button('Save changes',()=>save(next),'primary'),
      button('Discard changes',()=>{for(const draft of drafts)draft.initial=draft.value();complete(next)}),
      button('Keep editing',()=>{removePrompt(true);$('status').textContent=''})];
    choices.forEach(control=>control.type='button');
    actions(prompt,...choices);fields.append(prompt);choices[2].focus();
  }
  widgetSettingsGuard=()=>ask();
  add('palette','Apply tile color',()=>save(undefined,{force:'style'}));
  add('reset','Reset tile style',()=>save(undefined,{skip:'style',overrides:{color:undefined,appearance:undefined,inheritOpacity:true}}));
  if(onDock)add('dock','Dock to left',()=>ask(()=>{if(onDock()){widgetSettingsGuard=null;dialog.close()}else $('status').textContent='Unlock the layout or make room in the dock.'}));
  if(w.type==='image')add('studio','Edit in Groovy Studio',()=>ask(()=>{widgetSettingsGuard=null;dialog.close();window.dispatchEvent(new CustomEvent('groovy:open-in-studio',{detail:w.id}))}));
  if(w.type==='chat')add('right','Place AI Chat on the right',()=>ask(()=>{widgetSettingsGuard=null;dialog.close();window.dispatchEvent(new Event('groovy:place-chat-right'))}));
  if(w.type==='favorite')add('link','Edit pinned websites',()=>ask(()=>{widgetSettingsGuard=null;dialog.close();window.dispatchEvent(new CustomEvent('groovy:shortcuts',{detail:'edit'}))}));
  if(w.virtual){root.append(toolbar);return}
  add('save','Save title',()=>save(undefined,{force:'title'}),'save');
  if(w.type==='clock'){
    const font=field(root,'Clock font',clockFonts.includes(w.clockFont)?w.clockFont:clockFonts[0],'select',clockFonts);
    const modes=['Digital','Analog','Both'],mode=field(root,'Clock style',clockMode(w.clockMode),'select',modes);
    const preview=el('p',clockText(),'clock-font-preview');preview.dataset.clockFont=font.value;
    font.onchange=()=>preview.dataset.clockFont=font.value;root.append(preview);
    watch('clock',()=>JSON.stringify([font.value,mode.value]),value=>{const [clockFont,clockMode]=JSON.parse(value);return {clockFont,clockMode}});
    add('clock','Save clock font',()=>save(undefined,{force:'clock'}));
  }
  if(w.type==='webpage')add('link','Change page address',()=>ask(()=>webAddressForm(w)));
  if(w.type==='search')add('search','Configure site search',()=>ask(()=>searchForm(w)));
  if(w.type==='shortcut')add('edit','Edit shortcut',()=>ask(()=>shortcutForm(w)));
  if(w.type==='custom')add('edit','Edit template',()=>ask(()=>builder(w)));
  if(w.type==='links'){const lines=field(root,'Links · one Label | URL per line',(w.links||[]).map(a=>a.join(' | ')).join('\n'),'textarea');
    watch('links',()=>lines.value,value=>{
      try{return {links:value.split('\n').filter(x=>x.trim()).map(line=>{const [label,url]=line.split('|').map(x=>x.trim());if(!label||!/^https?:$/.test(new URL(url).protocol))throw Error();return [label,url]}),useFavorites:false}}
      catch{throw Error('Use Label | https://example.com on each line.')}
    });
    add('link','Save links',()=>save(undefined,{force:'links'}));
  }
  add('trash','Remove widget',()=>{
    if(!confirm('Remove this widget?'))return;
    try{
      ensureEditable();
      window.dispatchEvent(new CustomEvent('groovy:delete-canvas-node',{detail:w.id}));
      if(!board().widgets.some(item=>item.id===w.id)){widgetSettingsGuard=null;dialog.close()}
      else $('status').textContent='Could not remove the widget. Your draft is still here.';
    }catch(err){$('status').textContent=explain(err)}
  },'danger');
  root.append(toolbar);
}
function endpoint(raw){
  let u;try{u=new URL(raw)}catch{throw Error('Enter a complete endpoint URL.')}
  if(u.username||u.password||u.search||u.hash)throw Error('Use an endpoint without credentials, query parameters or fragments.');
  if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('Use HTTPS or an HTTP loopback endpoint.');
  return u;
}
async function requestJSON(raw,options={},limits){
  const u=endpoint(raw);
  return fetchPermittedJSON(u,options,true,u.origin==='https://generativelanguage.googleapis.com'&&u.pathname==='/v1beta/models/gemini-3.1-flash-image:generateContent'?limits:undefined);
}
async function fetchPermittedJSON(u,options={},interactive=true,limits){
  const ceiling=Math.max(1048576,Math.min(9*1048576,Number(limits?.maxBytes)||0));
  const timeout=Math.max(30000,Math.min(90000,Number(limits?.timeoutMs)||0));
  const spec={origins:[u.origin+'/*']};
  if(!(interactive?await ensurePermission(spec):await chrome.permissions.contains(spec)))throw Error('Host access was declined or removed.');
  const response=await fetch(u.href,{...options,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(timeout)});
  if(!response.ok)throw Error('Endpoint returned HTTP '+response.status+'.');
  if(!response.body)throw Error('The endpoint returned an empty response.');
  const reader=response.body.getReader(),decoder=new TextDecoder();let size=0,body='';
  while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>ceiling){await reader.cancel();throw Error('Response exceeds '+Math.round(ceiling/1048576)+' MiB.')}body+=decoder.decode(chunk.value,{stream:true})}
  try{return JSON.parse(body+decoder.decode())}catch{throw Error('Endpoint returned invalid JSON.')}
}
function mapped(data,path,layout){
  for(const part of path.trim().split('.').filter(Boolean)){
    if(data===null||typeof data!=='object'||!Object.hasOwn(data,part))throw Error('Field not found: '+part);
    data=data[part];
  }
  if(layout==='List'){if(!Array.isArray(data))throw Error('List templates need an array.');return data.slice(0,30).map(x=>'• '+(typeof x==='object'?JSON.stringify(x):String(x)).slice(0,320)).join('\n')||'Empty list'}
  if(data===null||typeof data==='object')throw Error('Map a text, number or boolean field.');
  return String(data).slice(0,10000);
}
function explain(error){
  if(error.name==='TimeoutError'||error.name==='AbortError')return 'The endpoint timed out. Check the service and try again.';
  if(error.name==='TypeError')return 'Could not reach this URL. Check the address, host access and service, then retry.';
  return error.message;
}
function builder(w,position){
  const root=modal(w?'Edit template':'Widget builder');
  root.append(el('p','Start with the working local example. Connect a JSON service when you are ready.'));
  const title=field(root,'Widget title',w?.title||'My signal');
  const layout=field(root,'Template',w?.layout||'Metric','select',['Metric','Text','List']);
  const sample=field(root,'Sample JSON for offline preview',w?.sample||'{"status":"Ready","items":["Design","Review"]}','textarea');
  sample.maxLength=16384;
  const path=field(root,'Field path · dot notation',w?.path??'status');
  const flow=el('details'),flowLabel=el('summary','Workflow JSON mapping · optional');
  flow.append(flowLabel,el('p','Choose an output key. Optionally choose a source type and the dotted field to read. No code runs and no data is sent by wiring.'));
  const workflowField=field(flow,'Workflow JSON',w?.workflow?JSON.stringify(w.workflow,null,2):'','textarea');
  workflowField.maxLength=2048;
  workflowField.placeholder='{"input":{"from":"weather","path":"temperature"},"output":{"key":"outsideTemp"}}';
  flow.open=Boolean(w?.workflow);root.append(flow);
  function readWorkflow(){
   if(!workflowField.value.trim())return null;
   const workflow=validateWidgetWorkflow(JSON.parse(workflowField.value));
   if(workflow?.input&&url.value.trim())throw Error('Choose a workflow input or a JSON endpoint, not both.');
   return workflow;
  }
  const suggestions=el('div',null,'choices');
  root.append(suggestions);
  const origin=el('small','Local sample'),preview=el('pre');
  preview.setAttribute('aria-live','polite');
  root.append(origin,preview);
  const panel=el('details'),summary=el('summary','Connect a JSON endpoint');
  panel.append(summary,el('p','Preview sends one GET request. Chrome may ask for access to that host. Use a public HTTPS address or HTTP on localhost. Keep secrets out of URLs and samples.'));
  panel.open=Boolean(w?.endpoint);root.append(panel);
  const url=field(panel,'JSON endpoint · optional',w?.endpoint||'');
  url.placeholder='https://api.example.com/status';
  const notice=el('output');panel.append(notice);
  let live, generation=0;
  function show(){
    origin.textContent=live===undefined?'Local sample':'Endpoint preview';
    suggestions.replaceChildren();
    try{
      const data=live===undefined?JSON.parse(sample.value):live;
      if(data && typeof data==='object'){
        for(const k of Object.keys(data).slice(0,6)){
          if(!/^[a-zA-Z0-9_-]{1,48}$/.test(k))continue;
          suggestions.append(button(k,()=>{path.value=k;if(Array.isArray(data[k]))layout.value='List';else if(layout.value==='List')layout.value='Text';show()}));
        }
      }
      preview.textContent=mapped(data,path.value,layout.value);
    }catch(e){preview.textContent=e instanceof SyntaxError?'Sample must be valid JSON. Check its commas and quotes.':explain(e)}
  }
  const load=button('Preview endpoint',async()=>{
    const seq=++generation;
    load.disabled=true;notice.textContent='Requesting access…';
    try{
      const result=await requestJSON(url.value);
      if(seq===generation){live=result;show();notice.textContent='Preview received.'}
    }catch(e){if(seq===generation){live=undefined;show();notice.textContent=explain(e)+' You can preview again or use the local sample.'}}
    finally{load.disabled=false}
  });
  panel.append(load);
  for(const n of [layout,path,sample,url])n.oninput=()=>{
    if(n===sample||n===url){generation++;live=undefined;notice.textContent=''}
    show();
  };
  show();
  const shareBox=el('details'),shareTitle=el('summary','Prepare a community submission'),sharePreview=el('pre');
  shareBox.append(shareTitle,el('p','Create a portable JSON widget for someone to review or import. Only the title, layout and selected part of your offline sample are included. Check for private text before downloading. Live endpoints, keys and board data stay here.'));
  let shareText='';
  const downloadDraft=button('Download widget JSON',()=>{
    if(!shareText)return;
    const objectURL=URL.createObjectURL(new Blob([shareText],{type:'application/json'})),a=el('a');
    a.href=objectURL;a.download='groovy-community-widget.json';a.click();setTimeout(()=>URL.revokeObjectURL(objectURL),1000);
  });
  downloadDraft.disabled=true;
  const reviewDraft=button('Preview submission JSON',async()=>{
    shareText='';downloadDraft.disabled=true;
    try{
      const data=JSON.parse(sample.value),fieldPath=path.value.trim().split('.').filter(Boolean);
      const fieldValue=fieldPath.reduce((value,k)=>{
        if(!value||typeof value!=='object'||!Object.hasOwn(value,k))throw Error('Choose a field in the offline sample first.');
        return value[k];
      },data);
      const workflow=readWorkflow();
      const json=JSON.stringify({type:'custom',title:(title.value.trim()||'My signal').slice(0,80),layout:layout.value,path:'value',sample:{value:fieldValue},...(workflow?{workflow}:{})},null,2);
      await parseCanvasFile({name:'widget.json',size:new Blob([json]).size,text:async()=>json});
      shareText=json;sharePreview.textContent=json;downloadDraft.disabled=false;
    }catch(e){sharePreview.textContent=explain(e)}
  });
  for(const field of [title,layout,path,sample,workflowField,url])field.addEventListener('input',()=>{shareText='';downloadDraft.disabled=true;sharePreview.textContent=''});
  sharePreview.setAttribute('aria-live','polite');
  shareBox.append(reviewDraft,sharePreview,downloadDraft);root.append(shareBox);
  actions(root,button('Save widget',()=>{
    try{
      const dest=url.value.trim();if(dest)endpoint(dest);
      const value=mapped(live===undefined?JSON.parse(sample.value):live,path.value,layout.value);
      const workflow=readWorkflow();
      const props={title:title.value.trim()||'My signal',layout:layout.value,path:path.value.trim(),sample:sample.value,endpoint:dest,value:dest?'Refresh to load':value,workflow};
      if(w){liveValues.delete(w.id);edit(w.id,props)}else update(b=>b.widgets.push(starter('custom',props.title,{...props,...position})));
      dialog.close();
    }catch(e){$('status').textContent=explain(e)}
  },'primary'));
}
window.addEventListener('storage',e=>{if(e.key==='groovy.appearance.v1'||e.key==='groovy.wallpaper.v1'){applyLook();render()};if(e.key===key){state=read();if(!widgetSettingsGuard)dialog.close();render()}});


const portableTypes = Object.freeze(['custom','clock','note','links','calendar','shortcut','weather','market','search','weatherMetric','social','amazon','dailyFocus','breathing']);
function packLayout(current){
  return {format:'bewiz-layout',version:1,tiles:current.widgets.map(w=>{
    const tile={type:w.type,wide:Boolean(w.wide),tall:Boolean(w.tall)};
    if(w.type==='custom')tile.layout=w.layout;
    return tile;
  })};
}
function exactKeys(obj,expected){
  return obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).length===expected.length && expected.every(k=>Object.hasOwn(obj,k));
}
function unpackLayout(text){
  if(text.length>65536)throw Error('Choose a layout file smaller than 64 KiB.');
  let data;try{data=JSON.parse(text)}catch{throw Error('This file is not valid JSON.')}
  if(!exactKeys(data,['format','version','tiles']) || data.format!=='bewiz-layout' ||
    data.version!==1 || !Array.isArray(data.tiles) || data.tiles.length>128)
    throw Error('Expected a version 1 Bewiz layout with at most 128 tiles.');
  const next=freshBoard('Imported layout');
  next.widgets=data.tiles.flatMap((tile,index)=>{
    const custom=tile?.type==='custom';
    if(!exactKeys(tile,custom?['type','wide','tall','layout']:['type','wide','tall']) ||
      !portableTypes.includes(tile.type) || typeof tile.wide!=='boolean' || typeof tile.tall!=='boolean' ||
      (custom && !['Metric','Text','List'].includes(tile.layout)))throw Error('Invalid tile '+(index+1)+'. Check the original export.');
    if(tile.type==='weatherMetric')return [];
    const demo=custom && tile.layout==='List'?['Ready']:'Ready';
    const label=custom?'My signal':starters[tile.type];
    return starter(tile.type,label,{wide:tile.wide,tall:tile.tall,...(custom?{
      layout:tile.layout,path:'status',sample:JSON.stringify({status:demo}),value:mapped({status:demo},'status',tile.layout)
    }:{})});
  });
  return next;
}
function transferLayout(){
  const root=modal('Transfer layout');
  root.append(el('p','Export this board’s tile types, template styles, order and sizes. Names, notes, links, samples, endpoints, results and credentials stay private. Import creates a separate board with empty tiles and local demo widgets.'));
  actions(root,button('Download layout',()=>{
    if(board().widgets.length>128){$('status').textContent='A portable layout supports up to 128 tiles.';return}
    const blob=new Blob([JSON.stringify(packLayout(board()),null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='bewiz-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }));
  const file=field(root,'Choose a layout file');file.type='file';file.accept='.json,application/json';
  const add=button('Import as new board',async()=>{
    const chosen=file.files[0];if(!chosen){$('status').textContent='Choose a JSON file first.';return}
    try{
      if(chosen.size>65536)throw Error('Maximum file size is 64 KiB.');
      add.disabled=true;const next=unpackLayout(await chosen.text());
      if(!add.isConnected)return;
      update(()=>{state.boards.push(next);state.active=next.id});dialog.close();
    }catch(e){$('status').textContent=e.message}finally{add.disabled=false}
  });actions(root,add);
}

const cities = new Map([
  ['Raleigh',[35.78,-78.64]],['Chicago',[41.88,-87.63]],['London',[51.51,-0.13]],['Los Angeles',[34.05,-118.24]],
  ['Mexico City',[19.43,-99.13]],['Nairobi',[-1.29,36.82]],['New York',[40.71,-74.01]],
  ['Paris',[48.86,2.35]],['São Paulo',[-23.55,-46.63]],['Sydney',[-33.87,151.21]],['Tokyo',[35.68,139.69]]
]);
const presetCache=new Map();
const cityAttempted=new Set();
let geoInFlight=null;
const canPickCity=()=>Boolean(navigator.geolocation?.getCurrentPosition&&!globalThis.chrome?.extension?.inIncognitoContext);
function nearbyCity(){
 if(!geoInFlight){
  geoInFlight=new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(
   ({coords})=>resolve(nearestCity(cities,coords?.latitude,coords?.longitude)),reject,
   {enableHighAccuracy:false,maximumAge:300000,timeout:8000}
  )).finally(()=>{geoInFlight=null});
 }
 return geoInFlight;
}
function storeNearestCity(boardId,widgetId,city){
 if(!cities.has(city)||board().id!==boardId)return;
 const current=read().boards.find(x=>x.id===boardId)?.widgets.find(x=>x.id===widgetId);
 if(!current||current.city)return;
 update(b=>{const w=b.widgets.find(item=>item.id===widgetId);if(w&&!w.city)Object.assign(w,{city,nearestPicked:true})});
}

function tempText(value,unit){
  if(!Number.isFinite(value))return '—';
  return Math.round(unit==='°F'?value*9/5+32:value)+' '+unit;
}
const weatherPending=new Map(), weatherRefreshFor='groovy.weather.public.v1';
function weatherSlot(city){return weatherRefreshFor+':'+city}
function weatherRecord(id,city){
  const item=presetCache.get(id);if(item?.weather&&(city===undefined||item.selection===city))return item;
  if(!cities.has(city))return null;
  try{const cached=JSON.parse(localStorage.getItem(weatherSlot(city))||'null');
    if(cached?.selection===city&&Number.isFinite(cached.weather?.temperature_2m)&&Date.now()-cached.fetched<21600000)return cached;
  }catch{}
  return null;
}
const skyShapes={
 sun:'<circle cx="32" cy="32" r="11" fill="#ffdd8f"/><path d="M32 7v8m0 34v8M7 32h8m34 0h8M14 14l6 6m24 24 6 6m-36 0 6-6m24-24 6-6" stroke="#ffe2aa" stroke-width="3" stroke-linecap="round"/>',
 night:'<path fill="#d0e6ff" d="M43 42A18 18 0 0 1 25 17c-10 4-14 14-10 24a18 18 0 0 0 28 1z"/><path d="M44 13v9m-4-4h8m5 9v6m-3-3h6" stroke="#f0f4ff" stroke-width="2" stroke-linecap="round"/>',
 cloud:'<circle cx="27" cy="24" r="10" fill="#ffdb91"/><path fill="#e4efff" d="M17 47a9 9 0 0 1-1-18 13 13 0 0 1 24-2 10 10 0 1 1 5 20z"/>',
 rain:'<path fill="#c9dff7" d="M16 39a8 8 0 0 1-1-16 13 13 0 0 1 24-2 9 9 0 1 1 5 18z"/><path stroke="#97deff" stroke-width="3" stroke-linecap="round" d="m20 45-4 8m15-8-4 8m15-8-4 8"/>',
 snow:'<path fill="#edf5ff" d="M16 37a8 8 0 0 1-1-16 13 13 0 0 1 24-2 9 9 0 1 1 5 18z"/><path stroke="#b5eaff" stroke-width="2" stroke-linecap="round" d="M20 44v9m-4-4h8m7-5v9m-4-4h8m7-5v9m-4-4h8"/>',
 storm:'<path fill="#c9dff7" d="M16 37a8 8 0 0 1-1-16 13 13 0 0 1 24-2 9 9 0 1 1 5 18z"/><path fill="#ffdf87" d="m34 35-13 15h8l-3 10 14-16h-9z"/>',
 fog:'<path fill="#dce8f3" d="M16 34a8 8 0 0 1-1-16 13 13 0 0 1 24-2 9 9 0 1 1 5 18z"/><path stroke="#e2edff" stroke-width="2" stroke-linecap="round" d="M11 40h42m-38 7h34m-29 7h18"/>'
};
function weatherBackdrop(target,theme){target.innerHTML=weatherLandscape(theme)}
function weatherArt(target,theme){
 target.innerHTML='<svg aria-hidden="true" viewBox="0 0 64 64">'+(skyShapes[theme]||skyShapes[({overcast:'cloud',breeze:'cloud',drizzle:'rain',ice:'snow'})[theme]]||skyShapes.cloud)+'</svg>';
}
function weatherNode(card,w,b){
  const city=w.city||'Choose city',unit=w.units==='°F'?'°F':'°C', controls=el('div',null,'weather-controls');
  const select=field(controls,'City',city,'select',['Choose city',...cities.keys()]);
  const unitButton=button(unit,()=>edit(w.id,{units:unit==='°F'?'°C':'°F'}));
  unitButton.setAttribute('aria-label','Switch weather temperature unit');controls.append(unitButton);
  select.onchange=()=>{presetCache.delete(w.id);edit(w.id,{city:select.value,nearestPicked:false})};
  const stage=el('div',null,'weather-stage weather-scene'), landscape=el('span',null,'weather-landscape'), art=el('span',null,'weather-art');weatherArt(art,'cloud');
  stage.dataset.sky='cloud';
  landscape.setAttribute('aria-hidden','true');weatherBackdrop(landscape,'cloud');
  art.setAttribute('aria-hidden','true');
  const summary=el('div',null,'weather-hero-copy'),value=el('div','0 '+unit,'presetvalue'),description=el('span','Preview · no live data yet','weather-condition'),forecast=el('div',null,'weather-forecast'),time=el('small'),status=el('output');
  status.setAttribute('aria-live','polite');
  summary.append(value,description);stage.append(landscape,art,summary);
  const chart=el('div',null,'cloud-chart');
  chart.setAttribute('role','img');chart.setAttribute('aria-label','Illustrative cloud chart, no weather data loaded');
  for(const [ix,height] of [22,33,48,40,56,46,35,26,32,27,38,24].entries()){
    const column=el('span');column.style.setProperty('--bar',height+'%');column.style.setProperty('--bar-index',ix);chart.append(column);
  }
  const chartView=el('div',null,'weather-hourly');
  const chartTitle=el('small','Cloud cover · preview','weather-hourly-label');
  chartView.append(chartTitle,chart);
  const choice=el('details',null,'weather-style-preview');
  choice.append(el('summary','Preview weather styles'));
  const mode=field(choice,'Scene','Automatic','select',['Automatic',...Object.values(weatherLooks)]);
  let currentSky='cloud', live=false, liveLabel='';
  const applyScene=()=>{
    const preset=Object.entries(weatherLooks).find(([,name])=>name===mode.value);
    const theme=preset?.[0]||currentSky;
    stage.dataset.sky=theme;
    weatherArt(art,theme);weatherBackdrop(landscape,theme);
    description.textContent=preset?'Style preview · '+preset[1]:live?liveLabel:'Preview · no live data yet';
    stage.dataset.preview=preset?'style':live?'no':'empty';
  };
  mode.onchange=applyScene;
  function paint(){
    const record=weatherRecord(w.id,city);
    if(!record?.weather)return;
    const current=record.weather,[label,,theme]=conditions(current.weather_code,current.is_day,current.wind_speed_10m);
    currentSky=theme;live=true;liveLabel=label;applyScene();
    const hour=record.hours, start=Array.isArray(hour?.time)?hour.time.findIndex(t=>Number.isSafeInteger(t)&&t+3600>current.time):-1;
    const hourly=start<0?[]:hour.time.slice(start,start+12).flatMap((t,i)=>{
      const x=hour.cloud_cover?.[start+i];return Number.isSafeInteger(t)&&Number.isFinite(x)?[{t,x:limit(x,0,100)}]:[];
    });
    if(hourly.length){
      chartTitle.textContent='Cloud cover · next '+hourly.length+' hours';
      chart.setAttribute('aria-label','Hourly cloud cover: '+hourly.map(x=>Math.round(x.x)+'%').join(', '));
      chart.replaceChildren(...hourly.map(({t,x},i)=>{
        const bar=el('span');bar.style.setProperty('--bar',Math.max(2,x)+'%');bar.style.setProperty('--bar-index',i);
        let label='';try{label=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit',timeZone:record.zone}).format(new Date(t*1000));}catch{}
        bar.title=(label?label+' · ':'')+Math.round(x)+'% cloud cover';return bar;
      }));
    }else{
      chartTitle.textContent='Hourly cloud cover unavailable';
      chart.setAttribute('aria-label','No hourly cloud data');
      chart.replaceChildren();
    }
    value.textContent=tempText(current.temperature_2m,unit);time.textContent=record.time;
    forecast.replaceChildren();
    const data=record.days;
    stats.replaceChildren();
    for(const [label,value] of [['Feels like',tempText(current.apparent_temperature,unit)],['Humidity',Number.isFinite(current.relative_humidity_2m)?current.relative_humidity_2m+'%':'—'],['Wind',Number.isFinite(current.wind_speed_10m)?Math.round(current.wind_speed_10m)+' km/h':'—'],['Rain chance',Number.isFinite(data?.precipitation_probability_max?.[0])?data.precipitation_probability_max[0]+'%':'—'],['UV index',Number.isFinite(data?.uv_index_max?.[0])?String(data.uv_index_max[0]):'—']]){
      const item=el('div');item.append(el('small',label),el('strong',value));stats.append(item);
    }
    for(let i=0;i<5;i++){
      const day=data?.time?.[i],hi=data?.temperature_2m_max?.[i],lo=data?.temperature_2m_min?.[i];
      if(!Number.isSafeInteger(day)||!Number.isFinite(hi)||!Number.isFinite(lo))continue;
      const [caption,mark]=conditions(data.weather_code?.[i]);
      const item=el('div',null,'forecast-day');
      let zone=record.zone||'UTC';try{new Intl.DateTimeFormat('en',{timeZone:zone})}catch{zone='UTC'}
      const weekday=new Intl.DateTimeFormat(undefined,{weekday:'short',timeZone:zone}).format(new Date(day*1000+3600000));
      const symbol=el('span',mark);symbol.title=caption;symbol.setAttribute('aria-label',caption);
      item.append(el('small',i===0?'Today':weekday),symbol,el('b',tempText(hi,unit)),el('small',tempText(lo,unit)));forecast.append(item);
    }
  }
  async function loadWeather(interactive){
    if(!cities.has(city))return;
    select.disabled=true;refresh.disabled=true;status.textContent='Updating weather…';
    try{
      const coords=cities.get(city);
      const url=new URL('https://api.open-meteo.com/v1/forecast');
      url.search=new URLSearchParams({latitude:coords[0],longitude:coords[1],current:'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,is_day,wind_speed_10m',hourly:'cloud_cover',daily:'weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max',forecast_days:'5',timeformat:'unixtime',timezone:'auto'});
      if(!weatherPending.has(city)){
        const promise=fetchPermittedJSON(url,{},interactive).then(data=>{
          const current=data?.current;
          if(!Number.isFinite(current?.temperature_2m)||!Number.isSafeInteger(current?.time)||current.time<=0||data.current_units?.temperature_2m!=='°C')throw Error('Weather data is unavailable.');
          let zone='UTC';try{if(typeof data.timezone==='string'){new Intl.DateTimeFormat(undefined,{timeZone:data.timezone});zone=data.timezone}}catch{}
          const record={selection:city,weather:current,days:data.daily,hours:data.hourly,zone,time:'Model time · '+new Date(current.time*1000).toISOString(),fetched:Date.now()};
          try{localStorage.setItem(weatherSlot(city),JSON.stringify(record))}catch{}
          return record;
        }).finally(()=>weatherPending.delete(city));
        weatherPending.set(city,promise);
      }
      const record=await weatherPending.get(city),live=board().widgets.find(q=>q.id===w.id);
      if(live?.city!==city)return;
      presetCache.set(w.id,record);
      if(refresh.isConnected){paint();status.textContent=''}
      window.dispatchEvent(new CustomEvent('groovy:weather',{detail:{id:w.id,origin:card}}));
    }catch(e){if(status.isConnected)status.textContent=explain(e)+' Refresh to retry.'}
    finally{select.disabled=false;refresh.disabled=!cities.has(city)}
  }
  const refresh=button('Refresh weather',()=>loadWeather(true));
  refresh.disabled=!cities.has(city);
  const stats=el('div',null,'weather-stats');
  for(const [name,zero] of [['Feels like','0 '+unit],['Humidity','0%'],['Wind','0 km/h'],['Rain chance','0%'],['UV index','0']]){
    const item=el('div');item.append(el('small',name),el('strong',zero));stats.append(item);
  }
  const toolbar=el('div',null,'weather-tools');toolbar.append(refresh);
  if(w.nearestPicked&&cities.has(city)){const note=el('span','Nearest','nearest-city-badge');note.title='Nearest city from the available list. Change it any time.';controls.append(note);}
  if(!w.city&&canPickCity()){
    const near=button('Use nearest city',()=>suggest(true));
    near.title='Use your location once. Only the city name is saved.';toolbar.append(near);
    const widgetKey=b.id+':'+w.id;
    async function suggest(clicked){
      if(!card.isConnected)return;
      const current=read().boards.find(x=>x.id===b.id)?.widgets.find(x=>x.id===w.id);
      if(!current||current.city)return;
      if(clicked){near.disabled=true;status.textContent='Finding the nearest city…'}
      try{
        const found=await nearbyCity();
        if(!found)throw Error('No city found');
        storeNearestCity(b.id,w.id,found);
      }catch{
        if(clicked&&card.isConnected)status.textContent='Location unavailable. Choose a city from the list.';
      }finally{near.disabled=false}
    }
    if(!cityAttempted.has(widgetKey)&&navigator.permissions?.query){
      cityAttempted.add(widgetKey);
      navigator.permissions.query({name:'geolocation'}).then(result=>{if(result.state==='granted')suggest(false)}).catch(()=>{});
    }
  }
  const info=el('details'),terms=el('a','Open-Meteo terms and attribution');
  terms.href='https://open-meteo.com/en/terms';terms.target='_blank';terms.rel='noopener noreferrer';
  info.append(el('summary','Data by Open-Meteo · CC BY 4.0'),el('p','Weather requests send the chosen city’s public coordinates, not your device location. Free API for noncommercial use; model estimates.'),terms);
  card.append(controls,stage,stats,chartView,forecast,toolbar,status,time,choice,info);applyScene();paint();
  const existing=weatherRecord(w.id,city);
  if(cities.has(city)&&!weatherPending.has(city)&&Date.now()-(existing?.fetched||0)>900000){
    const check=globalThis.chrome?.permissions?.contains;
    if(check)chrome.permissions.contains({origins:['https://api.open-meteo.com/*']}).then(ok=>{if(ok&&card.isConnected&&!weatherPending.has(city))loadWeather(false)}).catch(()=>{});
  }
}
const marketSelections=Object.keys(marketLists);
const marketOrigin=['https://api.kraken.com/*'],marketTTL=120000,chartTTL=900000;
const marketPending=new Map(),marketCache=new Map(),chartPending=new Map(),chartCache=new Map();
const marketKey=selection=>'groovy.market.public.v1:'+selection,chartKey=symbol=>'groovy.market.candles.v1:'+symbol;
function getCached(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
function remember(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function marketRecord(selection){
 const stored=getCached(marketKey(selection)),symbols=marketLists[selection];
 const valid=r=>Number.isSafeInteger(r?.fetched)&&r.fetched>0&&r.fetched<=Date.now()&&symbols.some(s=>Number.isFinite(r?.prices?.[s])&&r.prices[s]>0);
 const current=marketCache.get(selection);return valid(stored)&&(!valid(current)||stored.fetched>=current.fetched)?stored:valid(current)?current:null;
}
function currentChart(symbol){
 const r=chartCache.get(symbol)||getCached(chartKey(symbol));
 if(!Number.isSafeInteger(r?.fetched)||!Array.isArray(r?.series)||r.series.length<2||r.series.length>25
   ||r.series.some(x=>!Array.isArray(x)||!Number.isSafeInteger(x[0])||!Number.isFinite(x[1])||x[1]<=0))return null;
 return r;
}
function marketQuotes(selection,interactive){
 if(!Object.hasOwn(marketLists,selection))return Promise.reject(Error('Select a supported watchlist.'));
 if(marketPending.has(selection))return marketPending.get(selection);
 const permission=interactive?ensurePermission({origins:marketOrigin}):Promise.resolve(true);
 const now=Date.now(),run=async()=>{
  const saved=marketRecord(selection);
  if(saved&&(!interactive&&Date.now()-saved.fetched<marketTTL||saved.fetched>=now))return saved;
  const symbols=marketLists[selection],url=new URL('https://api.kraken.com/0/public/Ticker');
  url.searchParams.set('pair',symbols.map(s=>coins[s].api).join(','));
  const record={...tickerRows(await fetchPermittedJSON(url,{},false),symbols),fetched:Date.now()};
  marketCache.set(selection,record);remember(marketKey(selection),record);return record;
 };
 const single=permission.then(ok=>{if(!ok)throw Error('Host access was declined or removed.');return navigator.locks?.request?navigator.locks.request(marketKey(selection),run):run()}).finally(()=>marketPending.delete(selection));
 marketPending.set(selection,single);return single;
}
function chartFor(symbol,interactive){
 const cached=currentChart(symbol);
 if(cached&&Date.now()-cached.fetched<chartTTL)return Promise.resolve(cached);
 if(chartPending.has(symbol))return chartPending.get(symbol);
 const allowed=interactive?ensurePermission({origins:marketOrigin}):Promise.resolve(true);
 const pending=allowed.then(async ok=>{
  if(!ok)throw Error('Kraken access was not granted.');
  const u=new URL('https://api.kraken.com/0/public/OHLC');
  u.search=new URLSearchParams({pair:coins[symbol].api,interval:'60',since:String(Math.floor(Date.now()/1000)-30*3600)});
  const series=closes(await fetchPermittedJSON(u,{},false),symbol);
  if(series.length<2)throw Error('This coin has no recent chart.');
  const value={series,fetched:Date.now()};chartCache.set(symbol,value);remember(chartKey(symbol),value);return value;
 }).finally(()=>chartPending.delete(symbol));
 chartPending.set(symbol,pending);return pending;
}
function marketSpark(container,series,symbol){
 container.replaceChildren();
 const points=sparkline(series||[]);if(!points){container.textContent='—';return;}
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),line=document.createElementNS(ns,'polyline'),area=document.createElementNS(ns,'polygon');
 svg.setAttribute('viewBox','0 0 160 44');svg.setAttribute('role','img');svg.setAttribute('aria-label',symbol+' recent hourly closing prices');svg.setAttribute('preserveAspectRatio','none');
 area.setAttribute('points','4,44 '+points+' 156,44');area.setAttribute('class','market-spark-fill');
 line.setAttribute('points',points);line.setAttribute('fill','none');line.setAttribute('class','market-spark-line');
 svg.append(area,line);container.append(svg);
}
const money=new Intl.NumberFormat(undefined,{style:'currency',currency:'USD',maximumFractionDigits:2});
const smallPrice=new Intl.NumberFormat(undefined,{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:5});
const compactUSD=new Intl.NumberFormat(undefined,{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
function priceLabel(n){return Number.isFinite(n)?(n<1?smallPrice:money).format(n):'—'}
function marketNode(card,w){
 const selection=Object.hasOwn(marketLists,w.assets)?w.assets:'BTC + ETH',symbols=marketLists[selection];
 const wrap=el('section',null,'market-dashboard'),top=el('div',null,'market-controls'),selector=el('div',null,'market-view-select');
 const select=field(selector,'USD watchlist',selection,'select',marketSelections);
 select.onchange=()=>edit(w.id,{assets:select.value});
 const views=el('div',null,'market-views');views.setAttribute('aria-label','Watchlist categories');
 for(const name of ['Top coins','Layer 1','Stablecoins']){
  const choice=button(name,()=>edit(w.id,{assets:name}));choice.type='button';choice.setAttribute('aria-pressed',String(selection===name));views.append(choice);
 }
 const result=el('div',null,'presetvalue sr-only'),time=el('small',null,'market-timestamp'),message=el('output');
 message.setAttribute('aria-live','polite');
 const main=el('div',null,'market-main'),rows=el('div',null,'market-rows'),detail=el('dialog',null,'market-price-popup');
 detail.setAttribute('aria-label','Coin price and chart');
 const detailLabel=el('small','Coin overview','market-kicker'),detailName=el('strong',null,'market-detail-name'),detailPrice=el('b',null,'market-detail-price'),detailChart=el('div',null,'market-detail-chart');
 const detailMove=el('small',null,'market-detail-move'),detailVolume=el('small',null,'market-detail-volume'),detailTime=el('small',null,'market-detail-time');
 const close=button('×',()=>detail.close(),'market-popup-close'),detailTop=el('header',null,'market-popup-top');
 close.type='button';close.setAttribute('aria-label','Close coin price');close.setAttribute('autofocus','');detailTop.append(detailLabel,close);
 detail.onclick=e=>{
  if(e.target!==detail)return;
  const r=detail.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)detail.close();
 };
 function openPrice(asset){
  focus=asset;
  edit(w.id,{marketAsset:asset},false);
  paint();
  if(!detail.open)detail.showModal();
 }
 let focus=symbols.includes(w.marketAsset)?w.marketAsset:symbols[0],record=marketRecord(selection);
 const cache=()=>symbols.map(symbol=>[symbol,currentChart(symbol)]);
 const map=new Map();
 const badges=rows;
 for(const asset of symbols){
  const coin=coins[asset],row=button('',()=>openPrice(asset),'market-row');row.type='button';row.style.setProperty('--coin-tone',coin.tone);
  row.setAttribute('aria-label','Show '+coin.name+' overview');row.setAttribute('aria-haspopup','dialog');
  const badge=el('span',null,'market-badge'),mark=el('i',coin.icon);mark.dataset.asset=asset;mark.setAttribute('aria-hidden','true');
  const names=el('span',null,'market-coin-names');names.append(el('b',coin.name),el('small',asset));badge.append(mark,names);
  const plot=el('div',null,'market-inline-chart'),rate=el('span',null,'market-rate'),price=el('b'),move=el('small');
  rate.append(price,move);row.append(badge,plot,rate);badges.append(row);map.set(asset,{row,plot,price,move});
 }
 function paint(){
  const charts=new Map(cache());
  const dayMove=(price,history)=>history?.series?.length&&record?.fetched
    &&Math.abs(record.fetched/1000-history.series.at(-1)[0])<=3*3600
    ?historicalChange(price,history.series):null;
  result.textContent=record?symbols.filter(s=>Number.isFinite(record.prices[s])).map(s=>s+'   '+record.prices[s].toLocaleString(undefined,{style:'currency',currency:'USD',currencyDisplay:'code'})).join('\n'):'Prices unavailable';
  time.textContent=record?'Last quote · '+new Date(record.fetched).toLocaleString():'Refresh once to connect Kraken';
  time.title=record?new Date(record.fetched).toISOString():'';
  for(const [asset,bits] of map){
   const price=record?.prices?.[asset],history=charts.get(asset)?.series||[];
   const pct=dayMove(price,charts.get(asset));bits.row.setAttribute('aria-pressed',String(asset===focus));
   bits.price.textContent=priceLabel(price);
   bits.move.textContent=pct===null?'—':(pct>=0?'+':'')+pct.toFixed(2)+'%';
   if(pct===null)delete bits.move.dataset.delta;else bits.move.dataset.delta=pct>=0?'up':'down';
   marketSpark(bits.plot,history,asset);
  }
  const price=record?.prices?.[focus],history=charts.get(focus),pct=dayMove(price,history);
  detailTime.textContent=Number.isFinite(price)&&record?.fetched?'Kraken quote · '+new Date(record.fetched).toLocaleString():'No saved quote';
  detail.style.setProperty('--coin-tone',coins[focus].tone);detailName.textContent=coins[focus].name+' · '+focus+' / USD';detailPrice.textContent=priceLabel(price);
  marketSpark(detailChart,history?.series||[],focus);
  detailMove.textContent=pct===null?(history?'24h move · not available':'24h move · load charts'):('≈ 24h move · '+(pct>=0?'+':'')+pct.toFixed(2)+'%');
  if(history)detailMove.title='Compared with the hourly close about 24 hours earlier · charts retrieved '+new Date(history.fetched).toLocaleString();
  else detailMove.title='';
  detailVolume.textContent=Number.isFinite(record?.volumes?.[focus])?'Est. Kraken 24h volume · '+compactUSD.format(record.volumes[focus]):'Kraken volume · unavailable';
 }
 async function load(interactive){
  if(interactive){select.disabled=true;refresh.disabled=true;message.textContent='Updating prices…';if(detail.open)popupMessage.textContent=message.textContent}
  try{const value=await marketQuotes(selection,interactive);if(card.isConnected){record=value;paint();message.textContent='';if(detail.open)popupMessage.textContent=''}}
  catch(err){if(card.isConnected){message.textContent=record?'Showing saved prices. Could not update.':explain(err)+' Refresh to retry.';if(detail.open)popupMessage.textContent=message.textContent}}
  finally{select.disabled=false;refresh.disabled=false}
 }
 const refresh=button('Refresh prices',()=>load(true));
 const quote=button('Refresh quote',async()=>{quote.disabled=true;try{await load(true)}finally{quote.disabled=false}},'market-popup-action');
 const chart=button('Load coin chart',async()=>{
  chart.disabled=true;popupMessage.textContent='Loading recent hourly closes…';
  try{await chartFor(focus,true);if(card.isConnected){paint();popupMessage.textContent=''}}
  catch(err){if(card.isConnected)popupMessage.textContent=explain(err)}
  finally{chart.disabled=false}
 },'market-popup-action');
 const popupActions=el('div',null,'market-popup-actions'),popupMessage=el('output');
 popupMessage.setAttribute('aria-live','polite');popupActions.append(quote,chart);
 const charts=button('Load charts',async()=>{
  charts.disabled=true;message.textContent='Loading recent hourly closes…';
  try{
   // Request once on a click. Fetch sequentially to avoid a burst of calls.
   if(!await ensurePermission({origins:marketOrigin}))throw Error('Kraken access was not granted.');
   let done=0;
   for(const symbol of symbols){try{await chartFor(symbol,false);done++}catch{}}
   if(card.isConnected){paint();message.textContent=done?done+' of '+symbols.length+' charts ready.':'Charts unavailable. Try again later.'}
  }catch(err){if(card.isConnected)message.textContent=err.message}
  finally{charts.disabled=false}
 });
 const overview=button('Price card',()=>openPrice(focus));overview.setAttribute('aria-haspopup','dialog');
 detail.append(detailTop,detailName,detailPrice,detailChart,detailMove,detailVolume,detailTime,popupActions,popupMessage);
 main.append(rows);top.append(selector,refresh,charts,overview);
 const info=el('details'),terms=el('a','Kraken market data');
 terms.href='https://docs.kraken.com/api-reference/market-data/get-ticker-information';terms.rel='noopener noreferrer';terms.target='_blank';
 info.append(el('summary','Kraken spot data'),el('p','Quotes refresh when a new tab opens if access is granted and the cache is stale. Chart lines are completed hourly closes, not streaming quotes. Volume is Kraken-only, not worldwide.'),terms);
 wrap.append(views,top,result,main,time,message,info);card.append(wrap,detail);paint();
 if(!record||Date.now()-record.fetched>=marketTTL){
  if(globalThis.chrome?.permissions?.contains)chrome.permissions.contains({origins:marketOrigin}).then(ok=>{if(ok&&card.isConnected)load(false)}).catch(()=>{});
 }
}

document.addEventListener('click',event=>{
  const hit=event.target.closest?.('button:is(#close,.popup-close,.groovy-popup-close,.market-popup-close,[aria-label="Close"],[aria-label^="Close "])');
  if(!hit||hit.disabled||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const box=hit.getBoundingClientRect();if(!box.width||!box.height)return;
  const spark=el('span',null,'groovy-close-burst');
  spark.setAttribute('aria-hidden','true');
  if(typeof spark.showPopover==='function')spark.setAttribute('popover','manual');
  Object.assign(spark.style,{left:box.left+box.width/2+'px',top:box.top+box.height/2+'px'});
  document.body.append(spark);
  try{spark.showPopover?.()}catch{spark.removeAttribute('popover')}
  spark.addEventListener('animationend',()=>spark.remove(),{once:true});
  setTimeout(()=>spark.remove(),380);
},true);
applyLook();render();
if(!localStorage.getItem(permissionsSetupKey)&&globalThis.chrome?.permissions?.contains)queueMicrotask(async()=>{await restoreOnboardingAI();if(!dialog.open)showPermissionSetup()});

function applyAction(name,args,boardId){
  update(b=>{
    if(b.id!==boardId||state.active!==boardId)throw Error('Board changed. Preview again.');
    if(name==='create_board'){const next=freshBoard(args.name);state.boards.push(next);state.active=next.id;return}
    if(b.locked)throw Error('Unlock this board to change its widgets.');
    if(name==='add_widget'){b.widgets.push(starter(args.type,starters[args.type]));return}
    const matches=b.widgets.filter(w=>w.title.toLowerCase()===args.title.toLowerCase());
    if(matches.length!==1)throw Error('Use one unique, exact widget title.');
    const w=matches[0];
    if(name==='remove_widget')b.widgets=b.widgets.filter(item=>item.id!==w.id);
    else if(name==='resize_widget')Object.assign(w,{nodeWidth:undefined,nodeHeight:undefined,classic:false,wide:['large','wide'].includes(args.size),tall:['large','tall'].includes(args.size)});
    else if(name==='rename_widget')w.title=args.name;
    else throw Error('Unsupported command.');
  });
}
