const {readFileSync}=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const clipURL='data:text/javascript;base64,'+readFileSync('src/clip-data.js').toString('base64');
 const source=readFileSync('src/workflow-data.js','utf8').replace('./clip-data.js',clipURL);
 const {collectWorkflowInputs,parseWorkflowResult}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 const tab={id:'open-tabs',type:'tabsWork',title:'Window tabs'};
 let asked=0,queried=0,allowed=false;
 global.chrome={extension:{inIncognitoContext:false},permissions:{contains:async scope=>{assert.deepEqual(scope,{permissions:['tabs']});return allowed},request:async()=>{asked++;throw Error('Unexpected permission request')}},tabs:{query:async options=>{
  queried++;assert.deepEqual(options,{currentWindow:true});
  return [
   {title:'Real tab',url:'https://www.kaggle.com/notebook?token=private#draft'},
   {title:'Duplicate',url:'https://www.kaggle.com/notebook?token=again'},
   {title:'Local',url:'http://192.168.1.1/secret'},
   {title:'Loopback hex',url:'http://0x7f000001/secret'},
   {title:'Internal',url:'https://staff.home/private'},
   {title:'Browser',url:'chrome://extensions'},
   {title:'Hidden',url:'https://groovy-tab.org/private',incognito:true},
   {title:'Auth',url:'https://groovy-tab.org/oauth/123'},
   {title:'User info',url:'https://secret:pw@groovy-tab.org'},
   {title:'HTTP tab',url:'http://www.wikipedia.org/'}
  ];
 }}};
 await assert.rejects(()=>collectWorkflowInputs([tab]),/Enable tabs access/);
 assert.equal(asked,0);assert.equal(queried,0);
 allowed=true;
 const note={id:'n',title:'A sticky note',type:'note',body:'  Plan something great.  '};
 const clip={id:'clip',type:'workflowText',body:'Only the exact text the user pasted.',sourceUrl:'https://www.wikipedia.org/page?token=private#top'};
 const imageData='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADElEQVR42mP4z8AAAAMBAQDJ+i/4AAAAAElFTkSuQmCC';
 const pic={id:'pic',type:'image',imageData};
 const inputs=await collectWorkflowInputs([tab,note,clip,pic,tab,{id:'mail',type:'gmail'}]);
 assert.equal(queried,1);assert.equal(asked,0);assert.equal(inputs.length,5);
 assert.deepEqual(inputs[0].links,[{title:'Real tab',url:'https://www.kaggle.com/notebook'},{title:'HTTP tab',url:'http://www.wikipedia.org/'}]);
 assert.match(inputs[4].text,/no page, account, or live data included/);
 assert.equal(inputs[1].text,'Plan something great.');
 assert.equal(inputs[2].text,clip.body);
 assert.equal(inputs[2].links[0].url,'https://www.wikipedia.org/page');
 assert.deepEqual(inputs[3].image,{mime:'image/png',data:imageData.split(',')[1]});
 await assert.rejects(()=>collectWorkflowInputs([{...pic,imageData:'https://www.wikipedia.org/test.png'}]),/local JPEG/);
 await assert.rejects(()=>collectWorkflowInputs([{...pic,imageData:imageData.replace('image/png','image/webp')}]),/local JPEG/);
 await assert.rejects(()=>collectWorkflowInputs(Array.from({length:4},(_,i)=>({...pic,id:'i'+i}))),/three images/);
 const approved=inputs.flatMap(b=>b.links),root=approved[0].url;
 const tasks=parseWorkflowResult(JSON.stringify({tasks:[{title:'One',links:[root,root,'https://www.evil.net/','http://www.wikipedia.org/']},{title:'one'}]}),'tasks',approved);
 assert.deepEqual(tasks,[{title:'One',links:[approved[0]]}]);
 const ideas=parseWorkflowResult('~~~'.replaceAll('~',String.fromCharCode(96))+'json\n'+JSON.stringify({ideas:[{title:'Idea',body:'A video you can make today.',links:[approved[2].url]}]})+'\n'+String.fromCharCode(96).repeat(3),'ideas',approved);
 assert.deepEqual(ideas,[{title:'Idea',body:'A video you can make today.',links:[approved[2]]}]);
 assert.throws(()=>parseWorkflowResult('{"tasks":[{"title":"<img src=x>"}]}','tasks',approved),/plain text/);
 assert.throws(()=>parseWorkflowResult('{"tasks":[{"title":"Task","links":[{"url":"https://www.kaggle.com/notebook"}]}]}','tasks',approved),/wrong format/);
 assert.throws(()=>parseWorkflowResult('{"tasks":[{"title":"Task","execute":true}]}','tasks',approved),/wrong format/);
 assert.throws(()=>parseWorkflowResult('Not JSON','ideas',approved),/valid JSON/);
 console.log('PASS workflow sources: exact local review, bounded media, current-window permission gate, and source-linked draft validation.');
})().catch(e=>{console.error(e);process.exitCode=1});
