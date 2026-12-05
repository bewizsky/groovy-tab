import React,{useEffect,useState} from 'react';
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export function winningLine(b){return lines.find(([a,c,d])=>b[a]&&b[a]===b[c]&&b[a]===b[d])}
export function cpuSquare(b){
 for(const mark of ['O','X']){
  const i=b.findIndex((v,i)=>!v&&winningLine(b.map((x,j)=>i===j?mark:x)));if(i>=0)return i;
 }
 return [4,0,2,6,8,1,3,5,7].find(i=>!b[i])??-1;
}
const empty=()=>Array(9).fill(null);
export function TicTacToeGame(){
 const [solo,setSolo]=useState(true),[board,setBoard]=useState(empty);
 const winner=winningLine(board),full=board.every(Boolean),mark=board.filter(Boolean).length%2?'O':'X';
 function play(i){if(board[i]||winner||full)return;
  const b=[...board];b[i]=mark;if(solo&&!winningLine(b)&&b.includes(null))b[cpuSquare(b)]='O';setBoard(b)}
 return <section className="groovy-extra" aria-label="Tic-tac-toe">
  <div className="extra-head"><p>Get three in a row.</p><div role="group" aria-label="Players">
   {[true,false].map(x=><button key={String(x)} type="button" aria-pressed={solo===x} onClick={()=>{if(x!==solo){setSolo(x);setBoard(empty())}}}>{x?'Solo':'2 players'}</button>)}
  </div></div>
  <div className="ttt-board" role="group" aria-label="Game board">{board.map((v,i)=><button key={i} type="button"
   aria-label={'Square '+(i+1)+': '+(v||'empty')} aria-disabled={Boolean(v||winner||full)} data-mark={v||undefined} data-win={winner?.includes(i)||undefined}
   onClick={()=>play(i)}>{v||'·'}</button>)}</div>
  <div className="extra-head"><output aria-live="polite">{winner?board[winner[0]]+' wins!':full?'Draw.':solo?'Your turn: X':mark+' to play.'}</output><button type="button" onClick={()=>setBoard(empty())}>New round</button></div>
 </section>;
}
const pads=[['Cyan','✦'],['Rose','♥'],['Gold','●'],['Violet','◆']],rand=()=>Math.floor(Math.random()*4);
const bestKey='groovy-neon-echo-best';
export function PatternGame(){
 const [sequence,setSequence]=useState([]),[phase,setPhase]=useState('ready'),[step,setStep]=useState(0),[best,setBest]=useState(()=>{
  try{return Math.max(0,Number(localStorage.getItem(bestKey))||0)}catch{return 0}
 });
 useEffect(()=>{
  if(phase==='next'){const t=setTimeout(()=>{setSequence([...sequence,rand()]);setStep(0);setPhase('watch')},650);return ()=>clearTimeout(t)}
  if(phase==='watch'){const t=setTimeout(()=>{if(step>=sequence.length*2){setStep(0);setPhase('repeat')}else setStep(step+1)},step%2?540:340);return ()=>clearTimeout(t)}
 },[phase,step,sequence]);
 function start(){setSequence([rand()]);setStep(0);setPhase('watch')}
 function choose(i){if(phase!=='repeat')return;if(sequence[step]!==i){setPhase('miss');return}
  if(step+1<sequence.length){setStep(step+1);return}
  if(sequence.length>best){setBest(sequence.length);try{localStorage.setItem(bestKey,String(sequence.length))}catch{}}
  setPhase('next')}
 const lit=phase==='watch'&&step%2?sequence[Math.floor(step/2)]:null;
 const status=phase==='watch'?(lit===null?'Watch':pads[lit][0]):phase==='repeat'?'Your turn: '+(step+1)+' of '+sequence.length:phase==='next'?'Right! Next round…':phase==='miss'?'Pattern missed. Try again!':'Ready?';
 return <section className="groovy-extra neon-echo" aria-label="Neon Echo">
  <div className="extra-head"><p>Watch the lights, then repeat the pattern.</p></div>
  <div className="extra-head echo-metrics"><span>Round {sequence.length||1}</span><span>Best {best||'—'}</span></div>
  <div className="echo-pads" role="group" aria-label="Pattern controls">{pads.map(([name,symbol],i)=><button type="button" key={name} aria-label={name} aria-disabled={phase!=='repeat'} data-lit={lit===i||undefined} data-pad={i} onClick={()=>choose(i)}>{symbol}</button>)}</div>
  <div className="extra-head"><output aria-live="polite">{status}</output><button type="button" onClick={start}>{phase==='ready'||phase==='miss'?'Start':'Restart'}</button></div>
 </section>;
}
