// Calculate a drop near the requested point, without moving or resizing any
// neighbouring widgets. The group moves by a single shared translation.
export function assistedDrop(ids, boxes, x, y, radius=240) {
 const target={x:Math.round(x),y:Math.round(y)};
 const moving=[],fixed=[];
 for(const [id,box] of boxes) (ids.has(id)?moving:fixed).push(box);
 if(!moving.length || !fixed.length) return {...target,status:'free'};
 const pairs=[];
 let collided=false;
 for(const a of moving) for(const b of fixed){
  const l=b.x-a.x-a.width,r=b.x+b.width-a.x,t=b.y-a.y-a.height,d=b.y+b.height-a.y;
  if(l<target.x && target.x<r && t<target.y && target.y<d) collided=true;
  const g=8, boundary={l:Math.floor(l-g),r:Math.ceil(r+g),t:Math.floor(t-g),d:Math.ceil(d+g)};
  if(boundary.r>=target.x-radius && boundary.l<=target.x+radius && boundary.d>=target.y-radius && boundary.t<=target.y+radius) pairs.push(boundary);
 }
 if(!collided)return {...target,status:'free'};

 // In translation space each obstacle blocks an open rectangle. A nearest
 // allowed x is the requested x or a rectangle edge. At each such x, merge
 // forbidden y intervals and try the endpoints of the one that contains y.
 const candidates=new Set([target.x]);
 for(const p of pairs){
  if(Math.abs(p.l-target.x)<=radius)candidates.add(p.l);
  if(Math.abs(p.r-target.x)<=radius)candidates.add(p.r);
 }
 let best=null,cost=radius*radius;
 for(const u of [...candidates].sort((a,b)=>Math.abs(a-target.x)-Math.abs(b-target.x)||a-b)){
  const dx=(u-target.x)**2;
  if(dx>cost)break;
  const active=pairs.filter(p=>p.l<u&&u<p.r).sort((a,b)=>a.t-b.t);
  let lo=Infinity,hi=-Infinity, ys=[target.y];
  for(const p of active){
   if(p.t<hi){hi=Math.max(hi,p.d);continue;}
   if(lo<target.y&&target.y<hi){ys=[lo,hi];break;}
   lo=p.t;hi=p.d;
  }
  if(lo<target.y&&target.y<hi)ys=[lo,hi];
  for(const v of ys){
   const next=dx+(v-target.y)**2;
   if(next<=radius*radius&&(!best||next<cost)){cost=next;best={x:u,y:v,status:'adjusted'};}
  }
 }
 return best??{x:0,y:0,status:'blocked'};
}

const overlaps=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;

// Preserve the user's requested drop. Relocate only original fixed widgets
// actually intersecting the landed group. Do not cascade to further widgets.
// If a fully clear plan cannot be found within the move budget, discard it.
export function makeRoomDrop(ids,boxes,x,y,radius=240){
 const target={x:Math.round(x),y:Math.round(y)};
 const landed=new Map(),fixed=[];
 for(const [id,box] of boxes){
  if(ids.has(id))landed.set(id,{...box,x:Math.round(box.x+target.x),y:Math.round(box.y+target.y)});
  else fixed.push([id,box]);
 }
 const occupied=new Map(landed),neighbors=[];
 for(const [id,box] of fixed){
  if([...landed.values()].some(moving=>overlaps(moving,box)))neighbors.push([id,box]);
  else occupied.set(id,box);
 }
 if(!neighbors.length)return {...target,status:'free'};
 // Larger widgets usually have fewer valid spots, so place them first.
 // Stable sort uses the existing board order for same-sized neighbours.
 neighbors.sort(([,a],[,b])=>b.width*b.height-a.width*a.height);
 const moved=new Map();
 for(const [id,box] of neighbors){
  // Neighbour destinations are integral. The solver finds the nearest
  // translation clear of both the dropped group and previous destinations.
  const baseline={...box,x:Math.round(box.x),y:Math.round(box.y)};
  const next=assistedDrop(new Set([id]),new Map([...occupied,[id,baseline]]),0,0,radius);
  if(next.status==='blocked')return assistedDrop(ids,boxes,target.x,target.y,radius);
  const destination={...baseline,x:baseline.x+next.x,y:baseline.y+next.y};
  occupied.set(id,destination);moved.set(id,destination);
 }
 return {...target,status:'reflowed',moved};
}
