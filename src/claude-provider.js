export const claudeURL='https://api.anthropic.com/v1/messages';
export async function requestClaude(request,{token,model,messages,maxTokens}){
 const system=messages.filter(m=>m.role==='system').map(m=>m.content).join('\n\n');
 const turns=messages.filter(m=>m.role==='user'||m.role==='assistant').map(m=>({
  role:m.role,content:Array.isArray(m.content)?m.content.map(part=>{
   if(part.type==='text')return {type:'text',text:part.text};
   const image=/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(part.image_url?.url||'');
   if(!image)throw Error('Claude requires a local PNG, JPEG, or WebP image.');
   return {type:'image',source:{type:'base64',media_type:image[1],data:image[2]}};
  }):m.content
 }));
 const result=await request(claudeURL,{method:'POST',headers:{
  'Content-Type':'application/json','x-api-key':token,'anthropic-version':'2023-06-01',
  'anthropic-dangerous-direct-browser-access':'true'
 },body:JSON.stringify({model,messages:turns,max_tokens:maxTokens,...(system?{system}:{})})});
 if(!Array.isArray(result?.content)||result.content.some(p=>p.type==='tool_use'||p.type==='server_tool_use'))throw Error('Claude did not return a text response.');
 const content=result.content.filter(p=>p.type==='text'&&typeof p.text==='string').map(p=>p.text).join('\n');
 if(!content.trim())throw Error('Claude did not return a text response.');
 return {choices:[{message:{content}}]};
}
