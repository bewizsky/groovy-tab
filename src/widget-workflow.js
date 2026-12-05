const atom=/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/;
const forbidden=new Set(['constructor','prototype','__proto__']);
const validAtom=x=>typeof x==='string'&&atom.test(x)&&!forbidden.has(x);
const object=x=>x&&Object.getPrototypeOf(x)===Object.prototype;
const keys=(value,allowed)=>object(value)&&Object.keys(value).every(k=>allowed.includes(k));
const inputs=new Set(['weather','youtube','custom']);
export function validateWidgetWorkflow(value){
 if(value===undefined||value===null)return null;
 if(!keys(value,['input','output'])||!keys(value.output,['key'])||!validAtom(value.output.key))
  throw Error('Workflow JSON needs an output key, such as forecast.');
 let input=null;
 if(Object.hasOwn(value,'input')){
  const x=value.input,path=typeof x?.path==='string'?x.path.split('.'):[];
  if(!keys(x,['from','path'])||!inputs.has(x.from)||path.length<1||path.length>6||!path.every(validAtom))
   throw Error('Workflow input needs weather, youtube, or custom and a safe dotted field path.');
  input={from:x.from,path:x.path};
 }
 return {...(input?{input}:{}),output:{key:value.output.key}};
}
export function widgetWorkflow(value){
 try{return validateWidgetWorkflow(value)}catch{return null}
}
export function widgetField(data,path){
 for(const key of path.split('.')){
  if(!validAtom(key)||!data||typeof data!=='object'||!Object.hasOwn(data,key))
   throw Error('Field not available: '+key);
  data=data[key];
 }
 return data;
}
function boundedAtom(x){
 return typeof x==='string'?x.slice(0,320):
  typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)?x:null;
}
export function mapWidgetOutput(config,raw,layout){
 const value=layout==='List'&&Array.isArray(raw)?raw.slice(0,30).map(x=>{
  if(x&&typeof x==='object')return JSON.stringify(x).slice(0,320);
  return boundedAtom(x);
 }):boundedAtom(raw);
 if(value===null||Array.isArray(value)&&value.some(x=>x===null)||layout==='List'&&!Array.isArray(value))
  throw Error(layout==='List'?'This widget expects a list.':'This widget expects text, a number or a boolean.');
 return {data:{[config.output.key]:value},display:Array.isArray(value)?value.map(x=>'• '+x).join('\n')||'Empty list':String(value)};
}
