const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('extension/'+n,'utf8');
const now=Date.now(),key='groovy.market.public.v1:BTC + ETH';
const wait=()=>new Promise(r=>setTimeout(r,45));
const work={active:'main',boards:[{id:'main',name:'Market',widgets:[{id:'market1',title:'Watch prices',type:'market',tall:true},{id:'market2',title:'Duplicate prices',type:'market',tall:true}]}]};
function mount({allowed=false,cache,offline=false}={}){
 const w=new JSDOM(read('desktop.html'),{url:'https://groovy.test',runScripts:'outside-only'}).window;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};
 w.TextDecoder=TextDecoder;
 w.localStorage.setItem('groovy.permission-setup.v1','seen');
 w.localStorage.setItem('groovy.workspace.v2',JSON.stringify(work));
 if(cache)w.localStorage.setItem(key,JSON.stringify(cache));
 const calls=[];let requests=0;
 w.chrome={permissions:{contains:async()=>allowed,request:async()=>{requests++;allowed=true;return true}}};
 w.fetch=async(url,opts)=>{
   calls.push({url,opts});await wait();
   if(offline)throw Error('Offline test');
   return Response.json({error:[],result:{XXBTZUSD:{c:['110000.00','1']},XETHZUSD:{c:['4000.00','1']}}});
 };
 w.eval(read('groovy.js'));
 return {w,calls,requests:()=>requests,rows:()=>[...w.document.querySelectorAll('article.market')]};
}
(async()=>{
 let current=mount();await wait();assert.equal(current.rows().length,2);assert.equal(current.calls.length,0);assert.equal(current.requests(),0);
 const refresh=[...current.rows()[0].querySelectorAll('button')].find(x=>x.textContent==='Refresh prices');
 refresh.click();await wait();await wait();
 assert.equal(current.requests(),1);assert.equal(current.calls.length,1);assert.match(current.rows()[0].querySelector('.presetvalue').textContent,/110,000/);current.w.close();

 const cached={prices:{BTC:90500,ETH:3200},fetched:now-1000};
 current=mount({allowed:true,cache:cached});await wait();
 assert.equal(current.calls.length,0);assert.match(current.rows()[0].querySelector('.presetvalue').textContent,/90,500/);current.w.close();

 cached.fetched=now-180000;
 current=mount({allowed:true,cache:cached});await wait();assert.match(current.rows()[0].querySelector('.presetvalue').textContent,/90,500/);
 await wait();await wait();
 assert.equal(current.requests(),0);assert.equal(current.calls.length,1);
 assert.equal(new URL(current.calls[0].url).searchParams.get('pair'),'XXBTZUSD,XETHZUSD');
 assert.equal(current.calls[0].opts.credentials,'omit');
 assert.deepEqual(current.rows().map(n=>n.querySelector('.presetvalue').textContent.match(/110,000/)!==null),[true,true]);
 assert.equal(JSON.parse(current.w.localStorage.getItem(key)).prices.ETH,4000);
 current.w.close();

 current=mount({allowed:true,cache:cached,offline:true});await wait();await wait();await wait();
 assert.match(current.rows()[0].querySelector('.presetvalue').textContent,/90,500/);
 assert.match(current.rows()[0].querySelector('output').textContent,/Showing saved prices/);
 current.w.close();
 console.log('PASS market: fresh cache, stale automatic refresh, no prompting without a click, same-tab dedup, offline cache.');
})().catch(e=>{console.error(e);process.exitCode=1});
