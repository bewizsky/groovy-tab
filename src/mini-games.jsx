import React,{useEffect,useRef,useState} from 'react';

const faces=[['✦','Star'],['☾','Moon'],['◆','Diamond'],['☀','Sun'],['♣','Clover'],['♫','Music']];
const directions={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
function readBest(key){
 try{const n=Number(localStorage.getItem(key));return Number.isFinite(n)&&n>0?n:0}catch{return 0}
}
function writeBest(key,value){try{localStorage.setItem(key,String(value))}catch{}}
export function dealMemory(random=Math.random){
 const deck=faces.flatMap((_,i)=>[i,i]);
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];
 }
 return deck;
}
export function flipMemory(state,index){
 if(state.open.length===2||state.open.includes(index)||state.matched.includes(index)||!Number.isInteger(index)||index<0||index>=state.deck.length)return state;
 if(!state.open.length)return {...state,open:[index]};
 const first=state.open[0];
 return state.deck[first]===state.deck[index]
  ? {...state,open:[],matched:[...state.matched,first,index],moves:state.moves+1}
  : {...state,open:[first,index],moves:state.moves+1};
}
const newMemory=()=>({deck:dealMemory(),open:[],matched:[],moves:0});
export function MemoryGame(){
 const [game,setGame]=useState(newMemory);
 const [best,setBest]=useState(()=>readBest('groovy-arcade-memory-best'));
 const {deck,open,matched,moves}=game;
 const won=matched.length===deck.length;
 useEffect(()=>{
  if(open.length!==2)return;
  const timer=setTimeout(()=>setGame(s=>s.open===open?{...s,open:[]}:s),850);
  return ()=>clearTimeout(timer);
 },[open]);
 useEffect(()=>{
  if(won&&(!best||moves<best)){writeBest('groovy-arcade-memory-best',moves);setBest(moves)}
 },[won,moves,best]);
 function navigate(e,i){
  const delta={left:-1,right:1,up:-4,down:4}[directions[e.key]];
  if(delta===undefined)return;
  e.preventDefault();e.stopPropagation();
  e.currentTarget.parentElement.children[(i+delta+deck.length)%deck.length]?.focus();
 }
 return <section className="arcade arcade-memory" aria-label="Memory Match">
  <div className="arcade-intro"><span className="arcade-kicker">MEMORY CLUB</span><p>Flip two cards and find all six pairs.</p></div>
  <div className="arcade-stats"><span>Moves <b>{moves}</b></span><span>Pairs <b>{matched.length/2}/6</b></span><span>Best <b>{best||'—'}</b></span></div>
  <div className="arcade-memory-grid" role="group" aria-label="Memory cards">{deck.map((n,i)=>{
   const saved=matched.includes(i),shown=open.includes(i)||saved;
   return <button type="button" key={i} className="arcade-card" data-face={shown?'up':undefined} data-matched={saved?'true':undefined}
    aria-disabled={saved} aria-label={`Card ${i+1}: ${shown?faces[n][1]+(saved?', matched':''):'face down'}`}
    onKeyDown={e=>navigate(e,i)} onClick={()=>setGame(s=>flipMemory(s,i))}><span aria-hidden="true">{shown?faces[n][0]:'✷'}</span></button>;
  })}</div>
  <div className="arcade-footer"><output aria-live="polite">{won?'All pairs matched!':open.length===2?'Try another pair.':open.length?'Choose a second card.':matched.length?`${matched.length/2} of 6 pairs found.`:'Ready to flip.'}</output>
  <button type="button" className="arcade-restart" onClick={()=>setGame(newMemory())}>Shuffle</button></div>
 </section>;
}
const size=4;
export function slide2048(board,dir){
 const next=board.slice();let gained=0;
 if(!['up','down','left','right'].includes(dir))return {board:next,gained,changed:false};
 for(let i=0;i<size;i++){
  const ids=Array.from({length:size},(_,j)=>dir==='left'?i*size+j:dir==='right'?i*size+size-1-j:dir==='up'?j*size+i:(size-1-j)*size+i);
  const values=ids.map(p=>board[p]).filter(Boolean),line=[];
  for(let j=0;j<values.length;j++){
   if(values[j]===values[j+1]){const m=values[j]*2;line.push(m);gained+=m;j++}else line.push(values[j]);
  }
  ids.forEach((p,j)=>{next[p]=line[j]||0});
 }
 return {board:next,gained,changed:next.some((n,i)=>n!==board[i])};
}
export function spawn2048(board,random=Math.random){
 const available=board.flatMap((n,i)=>n?[]:[i]);
 if(!available.length)return board;
 const next=board.slice();next[available[Math.floor(random()*available.length)]]=random()<.9?2:4;return next;
}
export function hasMove2048(board){
 return board.some((n,i)=>n===0||(i%size<size-1&&n===board[i+1])||(i+size<board.length&&n===board[i+size]));
}
const newMerge=(random=Math.random)=>({board:spawn2048(spawn2048(Array(16).fill(0),random),random),score:0});
export function MergeGame(){
 const [game,setGame]=useState(()=>newMerge());
 const [best,setBest]=useState(()=>readBest('groovy-arcade-merge-best'));
 const finger=useRef(null);
 const {board,score}=game;
 const over=!hasMove2048(board),top=Math.max(...board);
 useEffect(()=>{
  if(score>best){writeBest('groovy-arcade-merge-best',score);setBest(score)}
 },[score,best]);
 function move(dir){
  setGame(s=>{
   const result=slide2048(s.board,dir);
   if(!result.changed)return s;
   return {board:spawn2048(result.board),score:s.score+result.gained};
  });
 }
 function keys(e){
  const dir=directions[e.key];if(!dir)return;
  e.preventDefault();e.stopPropagation();move(dir);
 }
 function finish(e){
  const start=finger.current;finger.current=null;
  if(!start||start.id!==e.pointerId)return;
  const x=e.clientX-start.x,y=e.clientY-start.y;
  if(Math.max(Math.abs(x),Math.abs(y))<24)return;
  move(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up');
 }
 return <section className="arcade arcade-merge" aria-label="2048" onKeyDown={keys}>
  <div className="arcade-intro"><span className="arcade-kicker">TILE LAB</span><p>Slide matching numbers together. Reach 2048.</p></div>
  <div className="arcade-stats"><span>Score <b>{score}</b></span><span>Best <b>{best||'—'}</b></span><span>Top tile <b>{top}</b></span></div>
  <div className="arcade-merge-grid" tabIndex={0} role="group" aria-label="2048 board. Use arrow keys or swipe to move."
   onPointerDown={e=>{if(e.pointerType==='mouse')return;finger.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture?.(e.pointerId)}}
   onPointerUp={finish} onPointerCancel={()=>{finger.current=null}}>
   {board.map((n,i)=><span key={i} className="arcade-number" data-value={n>2048?'high':n} aria-label={`Tile ${i+1}: ${n||'empty'}`}>{n||''}</span>)}
  </div>
  <div className="arcade-footer"><div className="arcade-arrows" role="group" aria-label="Slide tiles">
   {[['left','←'],['up','↑'],['down','↓'],['right','→']].map(([dir,icon])=><button type="button" key={dir} aria-label={`Slide ${dir}`} onClick={()=>move(dir)} disabled={over}>{icon}</button>)}
  </div><button type="button" className="arcade-restart" onClick={()=>setGame(newMerge())}>New game</button></div>
  <output className="arcade-status" aria-live="polite">{over?`No moves left. Final score: ${score}.`:top>=2048?'2048 reached! Keep playing for a higher score.':'Swipe the board or use the arrows.'}</output>
 </section>;
}
