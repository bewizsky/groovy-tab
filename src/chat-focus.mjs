import {assistedDrop} from './assisted-layout.mjs';

export function focusChatLayout(boxes, id, width, height, view){
 const prior=boxes.get(id);
 if(!prior||width<190||height<190)return null;
 const gutter=width<550?18:Math.max(36,Math.round(width*.11));
 const top=height<480?38:52;
 const chat={...prior,width:Math.max(144,width-gutter*2),height:Math.max(132,height-top-42)};
 chat.x=Math.round((width/2-view.x)/view.z-chat.width/2);
 chat.y=Math.round((height/2-view.y)/view.z-chat.height/2);
 const pad=14, block={x:chat.x-pad,y:chat.y-pad,width:chat.width+pad*2,height:chat.height+pad*2};
 const intersects=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
 const fixed=new Map([[id,block]]), moving=[];
 for(const [key,box] of boxes){if(key!==id)(intersects(box,block)?moving.push([key,box]):fixed.set(key,box));}
 for(const [key,box] of moving.sort(([,a],[,b])=>b.width*b.height-a.width*a.height)){
  const next=assistedDrop(new Set([key]),new Map([...fixed,[key,box]]),0,0,Math.max(width,height)*2);
  const at={...box};
  if(next.status==='blocked')at.y=Math.max(...Array.from(fixed.values(),o=>o.y+o.height))+pad;
  else {at.x+=next.x;at.y+=next.y;}
  fixed.set(key,at);
 }
 fixed.set(id,chat);
 return {boxes:fixed,view:{x:Math.round((width-chat.width)/2-chat.x),y:top-chat.y,z:1}};
}
