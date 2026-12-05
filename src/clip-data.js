export const clipLimit=18,clipImageLimit=300000,clipInboxBytes=900000;
const MIME=new Set(['image/png','image/jpeg','image/webp']);
const dataPattern=/^data:(?:image\/png|image\/jpeg|image\/webp);base64,[A-Za-z0-9+/]+={0,2}$/;
export function clipURL(raw){
 try{
  const u=new URL(raw);
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.href.length<=1500?u.href:'';
 }catch{return ''}
}
export function safeClips(raw){
 const out=[],seen=new Set();let budget=0;
 for(const v of (Array.isArray(raw)?raw.slice(0,clipLimit):[])){
  if(!v||typeof v.id!=='string'||!/^[A-Za-z0-9_-]{1,70}$/.test(v.id)||seen.has(v.id)||typeof v.value!=='string')continue;
  let value;
  if(v.kind==='link')value=clipURL(v.value);
  else if(v.kind==='text')value=v.value.trim().slice(0,4000);
  else if(v.kind==='image'&&v.value.length<=clipImageLimit&&dataPattern.test(v.value))value=v.value;
  if(!value||budget+value.length>clipInboxBytes)continue;
  budget+=value.length;seen.add(v.id);out.push({id:v.id,kind:v.kind,title:typeof v.title==='string'?v.title.slice(0,100):'',value,selected:v.selected===true});
 }
 return out;
}
export async function captureClipImage(file){
 if(!file||!MIME.has(file.type)||file.size<8||file.size>12*1024*1024)throw Error('Choose a PNG, JPG, or WebP screenshot under 12 MB.');
 let img;try{img=await createImageBitmap(file)}catch{throw Error('Chrome couldn’t decode that image.')}
 try{
  if(!img.width||!img.height||img.width*img.height>36000000)throw Error('That screenshot is too large. Try a smaller crop.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Image previews are unavailable.');
  for(const cap of [1400,1100,850,620]){
   const k=Math.min(1,cap/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*k));canvas.height=Math.max(1,Math.round(img.height*k));
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL('image/jpeg',.84);
   if(data.length<=clipImageLimit&&dataPattern.test(data))return data;
  }
  throw Error('This image won’t fit in the inbox. Try a smaller crop.');
 }finally{img.close?.()}
}
