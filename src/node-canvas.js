// World coordinates stay independent of viewport size and zoom.
export const limit=(n,min,max)=>Math.min(max,Math.max(min,n));
const number=(value,fallback)=>Number.isFinite(value)?value:fallback;
export function resizeNode(w,width,height){
  const [minW,minH]=w.type==='favorite'?[86,84]:w.type==='websearch'?[245,65]:[144,104];
  return {nodeWidth:limit(Math.round(width),minW,1100),nodeHeight:limit(Math.round(height),minH,850)};
}
export function shortcutIconSize(width,height){
  // Respect the short side so a resized shortcut remains readable within its node.
  return limit(Math.round(Math.min(width*.53,height*.56,Math.sqrt(width*height)*.48)),38,176);
}
export function nodeSize(w){
  const d=resizeNode(w,number(w.nodeWidth,w.classic||w.wide?372:180),number(w.nodeHeight,w.classic||w.tall?272:130));
  return {width:d.nodeWidth,height:d.nodeHeight};
}
export function nodeBoxes(widgets){
  const boxes=new Map();
  const occupied=widgets.filter(w=>Number.isFinite(w.nodeX)&&Number.isFinite(w.nodeY)).map(w=>{
    const box={x:w.nodeX,y:w.nodeY,...nodeSize(w)};boxes.set(w.id,box);return box;
  });
  for(const w of widgets){
    if(boxes.has(w.id))continue;
    const size=nodeSize(w);
    scan:for(let row=0;;row++){
      for(let col=0;col<5;col++){
        if(col*192+size.width>960&&col)continue;
        const x=16+col*192,y=16+row*142;
        if(occupied.some(q=>x<q.x+q.width+11&&x+size.width+11>q.x&&y<q.y+q.height+11&&y+size.height+11>q.y))continue;
        const box={x,y,...size};boxes.set(w.id,box);occupied.push(box);break scan;
      }
    }
  }
  return boxes;
}
export const worldDelta=(a,b,zoom)=>({x:(b.clientX-a.clientX)/zoom,y:(b.clientY-a.clientY)/zoom});
export function zoomAt(view,scale,x,y){
  const z=limit(scale,.2,2);
  return {z,x:x-(x-view.x)*z/view.z,y:y-(y-view.y)*z/view.z};
}
export function fitNodes(boxes,width,height){
  if(!boxes.size||!width||!height)return {x:0,y:0,z:1};
  const nodes=[...boxes.values()],left=Math.min(...nodes.map(n=>n.x)),top=Math.min(...nodes.map(n=>n.y));
  const right=Math.max(...nodes.map(n=>n.x+n.width)),bottom=Math.max(...nodes.map(n=>n.y+n.height));
  const z=limit(Math.min((width-40)/(right-left),(height-40)/(bottom-top)),.2,1);
  return {x:(width-(left+right)*z)/2,y:(height-(top+bottom)*z)/2,z};
}
