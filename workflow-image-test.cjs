const assert=require('node:assert/strict'),{readFileSync}=require('node:fs');
(async()=>{
 const {generateWorkflowImage,workflowImageModel}=await import('data:text/javascript;base64,'+readFileSync('src/workflow-image.js').toString('base64'));
 const data='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==',image={mime:'image/png',data};
 const calls=[];
 let output=[{thought:true,inlineData:{mimeType:'image/png',data}},{inlineData:{mimeType:'image/png',data}}];
 const request=async(url,options,limits)=>{
  const body=JSON.parse(options.body);
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/'+workflowImageModel+':generateContent');
  assert.equal(options.method,'POST');assert.equal(options.headers['x-goog-api-key'],'test-only-key');
  assert.doesNotMatch(options.body,/test-only-key/);
  assert.deepEqual(limits,{maxBytes:9*1024*1024,timeoutMs:90000});
  assert.deepEqual(body.generationConfig,{responseModalities:['IMAGE'],imageConfig:{imageSize:'512'}});
  assert.equal(body.tools,undefined);calls.push(body);
  return {candidates:[{finishReason:'STOP',content:{parts:output}}]};
 };
 const base={request,token:' test-only-key ',prompt:'Add snow'};
 assert.deepEqual(await generateWorkflowImage(base),image);
 assert.match(calls[0].contents[0].parts[0].text,/Add snow/);
 assert.deepEqual(await generateWorkflowImage({...base,blocks:[{title:'My snowy mountain',image,text:'A cold scene'}]}),image);
 assert.deepEqual(calls[1].contents[0].parts[0],{inlineData:{mimeType:'image/png',data}});
 assert.match(calls[1].contents[0].parts[1].text,/A cold scene/);
 await assert.rejects(generateWorkflowImage({...base,blocks:[{image:{...image,mime:'image/svg+xml'}}]}),/local JPEG/);
 await assert.rejects(generateWorkflowImage({...base,token:''}),/API key/);
 assert.equal(calls.length,2);
 output=[{thought:true,inlineData:{mimeType:'image/png',data}},{inlineData:{mimeType:'image/jpeg',data}},{text:'No picture'}];
 await assert.rejects(generateWorkflowImage(base),/did not return/);assert.equal(calls.length,3);
 console.log('PASS Gemini workflow: generation and referenced edits, fixed endpoint, no retry, valid image output only.');
})().catch(e=>{console.error(e);process.exitCode=1});
