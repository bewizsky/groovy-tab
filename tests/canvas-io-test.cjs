const {readFileSync}=require('node:fs');
const {strict:assert}=require('node:assert');
(async()=>{
 const url=p=>'data:text/javascript;base64,'+readFileSync(p).toString('base64');
 const indexed=readFileSync('src/canvas-io.js','utf8').replace('./widget-workflow.js',url('src/widget-workflow.js'));
 const {parseCanvasFile:p,intersects}=await import('data:text/javascript;base64,'+Buffer.from(indexed).toString('base64'));
 const file=(name,base)=>{const b=Buffer.from(base);return {name,size:b.length,text:async()=>b.toString(),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}};
 const json=s=>file('focus.json',s);
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+rsk8AAAAASUVORK5CYII=','base64');
 const image=await p(file('Focus.png',png));
 assert.equal(image.title,'Focus');assert.match(image.imageData,/^data:image\/png;base64,/);
 await assert.rejects(p(file('x.svg','<svg/>')),/Drop a PNG/);
 await assert.rejects(p(file('x.png','<svg/>')),/supported image/);
 await assert.rejects(p(file('x.png',Buffer.alloc(785001))),/smaller than 785 KB/);
 await assert.rejects(p(json(' '.repeat(16385))),/16 KB/);
 await assert.rejects(p(json('invalid')),/not valid/);
 const list=await p(json('{"title":"List","layout":"List","path":"items","sample":{"items":["first",2,false]}}'));
 assert.equal(list.value,'• first\n• 2\n• false');
 assert.equal((await p(json('{"title":"Test","layout":"Metric","sample":{"value":76}}'))).value,'76');
 const specification={title:'Outdoor shoot',layout:'Text',sample:{value:'19 °C'},workflow:{input:{from:'weather',path:'temperature'},output:{key:'outsideTemp'}}};
 assert.deepEqual((await p(json(JSON.stringify(specification)))).workflow,specification.workflow);
 for(const input of [{from:'gmail',path:'body'},{from:'weather',path:'constructor.name'},{from:'weather',path:'temperature[0]'}]){
  await assert.rejects(p(json(JSON.stringify({...specification,workflow:{...specification.workflow,input}}))),/safe dotted field path/);
 }
 for(const payload of [
   '{"title":"X","layout":"Text","endpoint":"https://example.org","sample":{"value":"x"}}',
   '{"title":"X","layout":"Text","sample":{"value":"x","__proto__":{"evil":true}}}',
   '{"title":"X","layout":"Text","sample":{"value":{"toString":"oops"}}}',
   '{"title":"X","layout":"List","path":"constructor","sample":{"constructor":["oops"]}}'
 ]) await assert.rejects(p(json(payload)));
 assert(intersects({x:0,y:10,w:40,h:40},{left:35,top:0,right:50,bottom:20}));
 assert(!intersects({x:0,y:10,w:40,h:40},{left:40,top:0,right:50,bottom:20}));
 console.log('Canvas file-drop schema, image signatures and selection intersection passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
