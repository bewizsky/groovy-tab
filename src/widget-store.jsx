import React,{useState} from 'react';

const categories={
 'Daily Desk':'Tools for right now',
 'Connected Apps':'View or work with your favorite services',
 'Web & Utilities':'Make the canvas your own',
 'Play & Pause':'A little room to play and reset'
};

const listing={
 reviewGate:['Web & Utilities','gate','Pause a workflow to review the exact inputs going to AI or the result going to a widget.','Workflow connection'],
 clipInbox:['Web & Utilities','inbox','Collect links, text, and screenshots, then pick which clips to send to a workflow.','Local storage'],
 xDesk:['Connected Apps','x','Read and save public X (Twitter) posts, or draft a post and review it on X.','No API key'],
 xkcd:['Play & Pause','chat','Read the latest xkcd strip and its original hover text. It checks for new strips automatically.','Personal use · xkcd access'],
 weather:['Daily Desk','weather','Check local conditions and the forecast with artwork that changes with the sky.','Location optional'],
 clock:['Daily Desk','clock','See the local time on a digital display, an analog face, or both.'],
 dailyFocus:['Daily Desk','spark','Start with a fresh quote and a small challenge for the day.'],
 note:['Daily Desk','note','Pin editable notes to the canvas. Copy a note to Google Keep when you need it there.'],
 calendar:['Daily Desk','calendar','Plan across several days and set recurring events. Connect Google to view your calendar.','Google connection optional'],
 tasks:['Daily Desk','note','Check off tasks and switch between glass and paper planner looks.'],
 links:['Daily Desk','link','Revisit frequently used sites without repeating your pinned shortcuts.','Chrome access optional'],
 chat:['Daily Desk','chat','Have a back-and-forth conversation or connect a workflow.','AI provider key'],
 workbench:['Daily Desk','tabs','Find, group and revisit open Chrome tabs.','Chrome access'],
 tabWorkbench:['Daily Desk','tabs','Find, group and revisit open Chrome tabs.','Chrome access'],
 gmail:['Connected Apps','mail','Compose and preview a draft, then open it in Gmail to send.'],
 drive:['Connected Apps','folder','Browse recent and starred files or open a folder without leaving the board.','Google connection'],
 youtube:['Connected Apps','play','Read channel uploads, search videos and check analytics for your own channel.','Setup for search and analytics'],
 facebook:['Connected Apps','social','Read posts from a connected Page and keep handy Facebook links together.','Meta setup for Page posts'],
 social:['Connected Apps','rss','Combine supported public feeds, including YouTube, Bluesky and RSS, in one timeline.'],
 shopping:['Connected Apps','bag','Run an eBay search from a compact storefront.'],
 market:['Connected Apps','coin','Track crypto prices and open a quote without resizing your watchlist.','Price data access'],
 search:['Web & Utilities','search','Look up anything from the board with your preferred search engine.'],
 shortcut:['Web & Utilities','link','Pin a favorite website as a movable desktop-style shortcut.'],
 webpage:['Web & Utilities','globe','Open supported website embeds on the board, or open the full site in Chrome.'],
 api:['Web & Utilities','rss','Follow RSS headlines, software releases, and data from public APIs.','Public sources'],
 display:['Web & Utilities','display','Show data passed in from a compatible node.','Workflow connection'],
 amazon:['Web & Utilities','bag','Open the Amazon search shortcut from your board.'],
 tabRecycle:['Web & Utilities','bin','Review unused tabs, close a selected batch, and reopen pages from that cleanup.','Chrome access'],
 stopwatch:['Web & Utilities','clock','Time anything with a round stopwatch and a lap list.'],
 breathing:['Play & Pause','air','Follow a four-second box breathing rhythm at your own pace.','Plays offline'],
 dice:['Play & Pause','dice','Roll one or two dice for quick decisions or tabletop breaks.','Plays offline'],
 tarot:['Play & Pause','cards','Browse or shuffle illustrated Major Arcana cards and reflect on their meanings.','Works offline'],
 gameTic:['Play & Pause','grid','Get three in a row solo or play with two people on the same screen.','Plays offline'],
 gameEcho:['Play & Pause','spark','Watch the neon pads light up, then repeat the growing pattern.','Plays offline'],
 gameMemory:['Play & Pause','cards','Flip tiles, find matching pairs and see how few moves it takes.','Plays offline'],
 gameMerge:['Play & Pause','grid','Slide matching tiles together to make bigger numbers.','Plays offline']
};

const icons={
 gate:'M4 12h4m8 0h4M8 5h8v14H8z M11 10l2 2-2 2',
 inbox:'M4 4h16l2 10v6H2v-6z M2 14h6l2 3h4l2-3h6',
 x:'M4 4h4l12 16h-4z M20 4 4 20',
 weather:'M3 15a4 4 0 0 1 4-4 5 5 0 0 1 9.6 1A3.5 3.5 0 1 1 17.5 19H7a4 4 0 0 1-4-4ZM12 3v2m6 1-1 2m3 2h2',
 clock:'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
 spark:'m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z',
 note:'M4 3h16v13l-5 5H4V3Zm11 18v-5h5M8 8h8m-8 4h8',
 calendar:'M4 5h16v16H4V5Zm0 5h16M8 3v4m8-4v4m-8 7h2m4 0h2m-8 3h2',
 link:'m10 14 4-4m-7 7H6a3.5 3.5 0 0 1 0-7h4m4 4h4a3.5 3.5 0 0 0 0-7h-1',
 chat:'M3 4h18v13H9l-6 4V4Zm4 5h10m-10 4h7',
 tabs:'M4 3h16v5H4V3Zm0 8h16v4H4v-4Zm0 7h16v3H4v-3Z',
 mail:'M3 5h18v14H3V5Zm0 1 9 7 9-7',
 folder:'M3 6h7l2 3h9v11H3V6Z',
 play:'M3 5h18v14H3V5Zm7 4 5 3-5 3V9Z',
 social:'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20v-2c0-3 2-5 6-5s6 2 6 5v2H2Zm14-7c4 0 6 2 6 5v2h-5',
 rss:'M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8m-8 0h.01',
 bag:'M4 8h16l1 13H3L4 8Zm4 2V6a4 4 0 0 1 8 0v4',
 coin:'M9 6v12m3-12v2m0 8v2m-3-6h5a2 2 0 0 1 0 4H9m0-4h4a2 2 0 0 0 0-4H9m12 4a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
 search:'M16 16l5 5m-3-10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
 globe:'M3 12h18m-9-9a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 0c5 4 5 14 0 18-5-4-5-14 0-18Z',
 code:'m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16',
 display:'M3 4h18v13H3V4Zm9 13v4m-4 0h8',
 bin:'M4 6h16M7 6l1 15h8l1-15m-7 0V3h4v3m-4 5v5m4-5v5',
 air:'M3 8h12a2 2 0 1 0-2-2M3 12h16a2 2 0 1 1-2 2M3 16h8a2 2 0 1 1-2 2',
 dice:'M4 4h16v16H4V4Zm4 4h.01m4 4h.01m4 4h.01',
 cards:'M8 4h12v16H8V4ZM8 6H4v16h12v-2m-2-12 2 4-2 4-2-4 2-4Z',
 grid:'M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z'
};
const featured=['gameTic','gameEcho','gameMemory','gameMerge','tarot'];
const color={'Daily Desk':'mint','Connected Apps':'blue','Web & Utilities':'amber','Play & Pause':'purple'};

export function WidgetStore({starters={},onAdd,onBuild}){
 const [category,setCategory]=useState('All');
 const [query,setQuery]=useState('');
 const items=Object.entries(starters).map(([id,name])=>{
  const [group,icon,description,requirement]=listing[id]||['Web & Utilities','grid','Add this widget to your Groovy canvas.'];
  return {id,name,group,icon,description,requirement};
 });
 const q=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const visible=items.filter(w=>(category==='All'||category===w.group)&&q.every(word=>[w.name,w.group,w.description,w.requirement].join(' ').toLowerCase().includes(word)));
 const highlights=category==='All'&&!q.length ? featured.map(id=>visible.find(w=>w.id===id)).filter(Boolean) : [];
 const cards=visible.filter(w=>!highlights.includes(w));
 const card=(w,spotlight=false)=><article key={w.id} className="groovy-market-card" data-color={color[w.group]} data-featured={spotlight?'true':undefined}>
  <h4><span className="groovy-market-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d={icons[w.icon]}/></svg></span>{w.name}</h4>
  <p>{w.description}</p>
  <footer><small>{w.requirement||w.group}</small><button type="button" aria-label={w.name} title={'Add '+w.name} onClick={()=>onAdd?.(w.id)}><span aria-hidden="true">+</span> Add</button></footer>
 </article>;
 return <section className="groovy-market" aria-label="Widget Store">
  <header className="groovy-market-heading"><div><span className="groovy-market-kicker">GROOVY TAB</span><h3>Widget Store</h3><p>Add games, tools and connected apps to your board.</p></div></header>
  <label className="groovy-market-search"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={icons.search}/></svg><input type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search widgets" placeholder="Search widgets or apps…"/></label>
  <div className="groovy-market-categories" role="group" aria-label="Widget categories">{['All',...Object.keys(categories)].filter(id=>id==='All'||items.some(w=>w.group===id)).map(id=><button type="button" key={id} aria-pressed={category===id} onClick={()=>setCategory(id)}>{id}</button>)}</div>
  {highlights.length>0&&<section className="groovy-market-feature"><h4>Featured</h4><div className="groovy-market-grid">{highlights.map(w=>card(w,true))}</div></section>}
  <section className="groovy-market-results"><div className="groovy-market-result-head"><h4>{query.trim()?'Search results':category==='All'?'Browse all widgets':category}</h4><small role="status">{visible.length} {visible.length===1?'widget':'widgets'}</small></div>
  {!q.length&&categories[category]&&<p className="groovy-market-category-copy">{categories[category]}</p>}
  {visible.length===0?<div className="groovy-market-empty"><p>No widgets matched. Try another search or browse all categories.</p><button type="button" onClick={()=>{setQuery('');setCategory('All')}}>Show all widgets</button></div>:<div className="groovy-market-grid">{cards.map(w=>card(w))}</div>}</section>
  {typeof onBuild==='function'&&<div className="groovy-market-builder"><div><strong>Make your own</strong><p>Build a custom widget for your board.</p></div><button type="button" aria-label="Build custom widget" onClick={onBuild}>＋ Build original</button></div>}
 </section>;
}
