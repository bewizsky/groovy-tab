import {validateWidgetWorkflow} from './widget-workflow.js';
const MiB=1024*1024;
const maxImage=785000;
const maxJson=16384;
const key=/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/;
const banned=new Set(['__proto__','constructor','prototype']);
const primitive=x=>typeof x==='string'&&x.length<=320||typeof x==='number'&&Number.isFinite(x)||typeof x==='boolean';

function imageType(a){
  const eq=(i,s)=>Array.from(s).every((c,j)=>a[i+j]===c.charCodeAt(0));
  if(a.length>=33&&a[0]===137&&eq(1,'PNG\r\n\x1a\n')&&eq(12,'IHDR'))return 'image/png';
  if(a.length>=16&&a[0]===255&&a[1]===216&&a[2]===255&&a.at(-2)===255&&a.at(-1)===217)return 'image/jpeg';
  if(a.length>=14&&(eq(0,'GIF87a')||eq(0,'GIF89a'))&&a.at(-1)===0x3b)return 'image/gif';
  if(a.length>=20&&eq(0,'RIFF')&&eq(8,'WEBP')&&['VP8 ','VP8L','VP8X'].some(x=>eq(12,x))&&new DataView(a.buffer,a.byteOffset,a.byteLength).getUint32(4,true)===a.length-8)return 'image/webp';
}

function staticWidget(s){
  let w;try{w=JSON.parse(s)}catch{throw Error('This widget file is not valid JSON.')}
  if(!w||Object.getPrototypeOf(w)!==Object.prototype||Object.keys(w).some(k=>!['type','title','layout','path','sample','workflow'].includes(k))||(w.type!==undefined&&w.type!=='custom')||typeof w.title!=='string'||!w.title.trim()||w.title.length>80||!['Text','Metric','List'].includes(w.layout))throw Error('Use a local widget JSON file with title, layout (Text, Metric, or List), and sample. URLs and scripts are not supported.');
  const path=w.path===undefined?'value':w.path;
  if(typeof path!=='string'||!key.test(path)||banned.has(path))throw Error('Choose a simple widget data key, such as value.');
  let sample=w.sample;
  if(typeof sample==='string'){
    try{sample=JSON.parse(sample)}catch{throw Error('The widget sample must be a JSON object.')}
  }
  if(!sample||Object.getPrototypeOf(sample)!==Object.prototype||Object.keys(sample).length!==1||!Object.hasOwn(sample,path))throw Error('The widget sample must contain only its selected data key.');
  const item=sample[path];
  if(w.layout==='List'?!(Array.isArray(item)&&item.length<=30&&item.every(primitive)):!primitive(item))throw Error('Use plain text, numbers, or booleans. Lists can contain up to 30 items.');
  const value=w.layout==='List'?(item.map(x=>'• '+x).join('\n')||'Empty list'):String(item);
  const workflow=Object.hasOwn(w,'workflow')?validateWidgetWorkflow(w.workflow):null;
  return {type:'custom',title:w.title.trim(),layout:w.layout,path,sample:JSON.stringify({[path]:item}),value,...(workflow?{workflow}: {})};
}

/**
 * Local JSON shape: {"type":"custom","title":"Focus","layout":"Text",
 *   "path":"value","sample":{"value":"One thing at a time"}}
 * Optional type/path; sample may also be that object serialized as JSON.
 * List uses an array of up to 30 scalars at sample[path]; no endpoints/code.
 */
export async function parseCanvasFile(file){
  const name=String(file?.name||'');
  if(!file||!Number.isSafeInteger(file.size)||file.size<1)throw Error('That file is empty.');
  if(/\.json$/i.test(name)){
    if(file.size>maxJson)throw Error('Widget JSON must be 16 KB or smaller.');
    const s=await file.text();
    if(s.length>maxJson)throw Error('Widget JSON must be 16 KB or smaller.');
    return staticWidget(s);
  }
  if(!/\.(png|jpe?g|gif|webp)$/i.test(name))throw Error('Drop a PNG, JPEG, WebP, GIF, or Groovy widget JSON file.');
  if(file.size>maxImage)throw Error('Use an image smaller than 785 KB so the board can save it locally.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(bytes.length>maxImage)throw Error('Use an image smaller than 785 KB so the board can save it locally.');
  const mime=imageType(bytes);
  if(!mime)throw Error('That file does not contain a supported image.');
  let binary='';
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const imageData='data:'+mime+';base64,'+btoa(binary);
  if(imageData.length>=MiB)throw Error('That image is too large to save locally.');
  return {type:'image',title:name.replace(/\.[^.]+$/,'').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,80)||'Image',imageData};
}

export function intersects(a,b){
  const edges=r=>[r.left??r.x,r.top??r.y,r.right??((r.left??r.x)+(r.width??r.w)),r.bottom??((r.top??r.y)+(r.height??r.h))];
  const [l,t,r,d]=edges(a),[L,T,R,D]=edges(b);
  return l<R&&r>L&&t<D&&d>T;
}
