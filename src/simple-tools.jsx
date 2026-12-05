import React,{useEffect,useRef,useState} from 'react';

const clockLabel=(ms,precision)=> {
 const hh=Math.floor(ms/3600000);
 const mm=String(Math.floor(ms/60000)%60).padStart(2,'0');
 const ss=String(Math.floor(ms/1000)%60).padStart(2,'0');
 return (hh?hh+':':'')+mm+':'+ss+(precision?'.'+Math.floor(ms/100)%10:'');
};
const circumference=2*Math.PI*44;
export function StopwatchNode(){
 const [base,setBase]=useState(0),[started,setStarted]=useState(null),[live,setLive]=useState(0),[laps,setLaps]=useState([]);
 const runStart=useRef(null),carry=useRef(0);
 const running=started!==null,time=running?live:base;
 useEffect(()=>{
  if(started===null)return;
  const update=()=>setLive(carry.current+Math.max(0,performance.now()-started));
  update();const timer=setInterval(update,75);
  return ()=>clearInterval(timer);
 },[started]);
 function toggle(){
  const now=performance.now();
  if(runStart.current!==null){
   carry.current+=Math.max(0,now-runStart.current);
   runStart.current=null;setBase(carry.current);setStarted(null);
  }else{
   runStart.current=now;setLive(carry.current);setStarted(now);
  }
 }
 function reset(){runStart.current=null;carry.current=0;setStarted(null);setBase(0);setLive(0);setLaps([])}
 function lap(){
  if(runStart.current===null)return;
  const t=carry.current+Math.max(0,performance.now()-runStart.current);
  setLaps(prev=>[{number:(prev[0]?.number||0)+1,time:t,split:t-(prev[0]?.time||0)},...prev].slice(0,12));
 }
 return <section className="groovy-stopwatch" aria-label="Stopwatch">
  <div className="stopwatch-dial">
   <svg viewBox="0 0 100 100" aria-hidden="true">
    <circle className="stopwatch-dial-track" cx="50" cy="50" r="44"/>
    <circle className="stopwatch-dial-ticks" cx="50" cy="50" r="39"/>
    <circle className="stopwatch-dial-elapsed" cx="50" cy="50" r="44" pathLength={circumference}
      strokeDasharray={circumference+' '+circumference} strokeDashoffset={circumference*(1-(time%60000)/60000)} transform="rotate(-90 50 50)"/>
   </svg>
   <div className="stopwatch-readout"><span>ELAPSED</span><output aria-live="off" aria-label="Elapsed time">{clockLabel(time,true)}</output></div>
  </div>
  <div className="groovy-tool-actions">
   <button type="button" className="groovy-tool-primary" onClick={toggle}>{running?'Pause':base?'Resume':'Start'}</button>
   <button type="button" onClick={lap} disabled={!running}>Lap</button>
   <button type="button" onClick={reset} disabled={!running&&!base&&!laps.length}>Reset</button>
  </div>
  {laps.length>0&&<details className="stopwatch-laps">
   <summary>Recent laps ({laps.length})</summary>
   <ol aria-label="Recent laps">{laps.map(x=><li key={x.number}><span>Lap {x.number}</span><strong>{clockLabel(x.split,true)}</strong><small>{clockLabel(x.time,true)} total</small></li>)}</ol>
  </details>}
 </section>;
}

const dots={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
const fairLimit=2**32-(2**32%6);
export function rollDie(getRandom=arr=>globalThis.crypto.getRandomValues(arr)){
 const bytes=new Uint32Array(1);
 do{getRandom(bytes)}while(bytes[0]>=fairLimit);
 return bytes[0]%6+1;
}
export function DiceNode({widget={},save}={}){
 const [count,setCount]=useState(()=>widget.diceCount===2?2:1);
 const [results,setResults]=useState([]),[rolls,setRolls]=useState(0),[error,setError]=useState('');
 function choose(n){if(n===count)return;setCount(n);setResults([]);setError('');save?.({diceCount:n})}
 function roll(){
  try{setResults(Array.from({length:count},()=>rollDie()));setRolls(n=>n+1);setError('')}
  catch{setError('Dice couldn’t access the browser’s random number generator.')}
 }
 return <section className="groovy-dice" aria-label="Dice roller">
  <div className="groovy-tool-actions dice-mode" role="group" aria-label="Number of dice">
   <button type="button" aria-pressed={count===1} onClick={()=>choose(1)}>1 die</button>
   <button type="button" aria-pressed={count===2} onClick={()=>choose(2)}>2 dice</button>
  </div>
  <div className="dice-faces" aria-hidden="true" key={rolls} data-rolled={results.length>0?'true':undefined}>
   {Array.from({length:count},(_,i)=><span className="dice-face" key={i}>
    {Array.from({length:9},(_,j)=><i key={j} className={(dots[results[i]||1]).includes(j+1)?'dice-pip visible':'dice-pip'}/>)}
   </span>)}
  </div>
  <output aria-live="polite">{error||(results.length?(results.length===1?'Rolled '+results[0]:results.join(' + ')+' = '+results.reduce((a,b)=>a+b,0)):'Ready to roll')}</output>
  <button type="button" className="groovy-tool-primary" onClick={roll}>{count===1?'Roll die':'Roll dice'}</button>
 </section>;
}
