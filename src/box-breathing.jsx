import React,{useEffect,useState,useRef} from 'react';

const stepMs=4000,cycleMs=4*stepMs;
const phases=[
 {name:'Inhale',cue:'Breathe in gently',start:0,end:1},
 {name:'Hold',cue:'Hold after breathing in',start:1,end:1},
 {name:'Exhale',cue:'Breathe out gently',start:1,end:0},
 {name:'Hold',cue:'Hold after breathing out',start:0,end:0}
];

export function BoxBreathing(){
 const [elapsed,setElapsed]=useState(0),[running,setRunning]=useState(false);
 const accumulated=useRef(0),started=useRef(0);
 useEffect(()=>{
  if(!running)return;
  const tick=()=>setElapsed(accumulated.current+Math.max(0,performance.now()-started.current));
  const timer=setInterval(tick,60);
  return ()=>clearInterval(timer);
 },[running]);
 const phaseIndex=Math.floor(elapsed%cycleMs/stepMs);
 const offset=elapsed%stepMs,phase=phases[phaseIndex];
 const count=Math.ceil((stepMs-offset)/1000);
 const level=phase.start+(phase.end-phase.start)*offset/stepMs;
 function toggle(){
  if(running){
   accumulated.current+=Math.max(0,performance.now()-started.current);
   setElapsed(accumulated.current);setRunning(false);
  }else{
   started.current=performance.now();setRunning(true);
  }
 }
 function reset(){accumulated.current=0;setElapsed(0);setRunning(false)}
 return <section className="box-breathing-panel" aria-label="Four-second box breathing">
  <div className="breath-visual" style={{'--breath-zoom':.83+.17*level}}>
   <svg className="breath-outline" viewBox="0 0 80 80" aria-hidden="true">
    <circle cx="40" cy="40" r="36"/>
    <circle className="breath-line" cx="40" cy="40" r="36" transform="rotate(-90 40 40)" pathLength="100" strokeDasharray={Math.max(.1,elapsed%cycleMs/cycleMs*100)+' 100'}/>
   </svg>
   <strong className="breath-count" aria-hidden="true">{count}<sup>s</sup></strong>
  </div>
  <div className="breath-phase">
   <span className="breath-kicker" aria-hidden="true">{phase.name}</span>
   <span className="breath-cue" role="status">{running?phase.cue:elapsed?'Paused · '+phase.cue:'Ready · 4 seconds per step'}</span>
   <ol className="breath-steps" aria-label="Breathing steps">
    {phases.map((p,i)=><li key={i} aria-current={phaseIndex===i?'step':undefined}>{p.name}</li>)}
   </ol>
  </div>
  <div className="breath-actions">
   <button type="button" onClick={toggle}>{running?'Pause breathing':elapsed?'Resume breathing':'Start breathing'}</button>
   <button type="button" onClick={reset} aria-label="Reset breathing" disabled={!running&&!elapsed}>Reset</button>
  </div>
 </section>;
}
