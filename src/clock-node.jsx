import React,{useEffect,useState} from 'react';

export function clockMode(mode){
 const k=typeof mode==='string'?mode.trim().toLowerCase():'';
 return k==='analog'?'Analog':k==='digital'?'Digital':'Both';
}
const ticks=Array.from({length:60},(_,i)=>i);
const formatTime=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true});
const formatZone=new Intl.DateTimeFormat(undefined,{timeZoneName:'short'});
const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone;
const getParts=t=>Object.fromEntries(formatTime.formatToParts(t).map(({type,value})=>[type,value]));
const angles=t=>[30*(t.getHours()%12+t.getMinutes()/60+t.getSeconds()/3600),6*(t.getMinutes()+t.getSeconds()/60),6*t.getSeconds()];
function AnalogDial({now}){
 const [hour,minute,second]=angles(now);
 return <svg className="clock-dial" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
   <circle className="clock-dial-outer" cx="50" cy="50" r="47"/>
   <circle className="clock-dial-inner" cx="50" cy="50" r="35"/>
   {ticks.map(i=><line className={i%5===0?'clock-dial-major':'clock-dial-minor'} key={i} x1="50" x2="50" y1={i%5===0?7:8} y2={i%5===0?12:10} transform={'rotate('+i*6+' 50 50)'}/>)}
   <text x="50" y="20">12</text><text x="81" y="50">3</text><text x="50" y="81">6</text><text x="19" y="50">9</text>
   <line className="clock-hour" x1="50" y1="53" x2="50" y2="30" transform={'rotate('+hour+' 50 50)'}/>
   <line className="clock-minute" x1="50" y1="54" x2="50" y2="22" transform={'rotate('+minute+' 50 50)'}/>
   <line className="clock-second" x1="50" y1="58" x2="50" y2="15" transform={'rotate('+second+' 50 50)'}/>
   <circle className="clock-center" cx="50" cy="50" r="2.6"/>
 </svg>;
}
export function ClockNode({mode}){
 const selected=clockMode(mode);
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{
   let id=null;
   function sync(){
     clearTimeout(id);
     const t=new Date();setNow(t);
     id=setTimeout(sync,1000-t.getMilliseconds()+10);
   }
   document.addEventListener('visibilitychange',sync);
   sync();
   return ()=>{clearTimeout(id);document.removeEventListener('visibilitychange',sync)};
 },[]);
 const p=getParts(now);
 const zone=formatZone.formatToParts(now).find(x=>x.type==='timeZoneName')?.value||timezone;
 const verbal=formatTime.format(now)+' '+zone;
 const local=[String(now.getHours()),p.minute,p.second].map(x=>x.padStart(2,'0')).join(':');
 return <section className="clock-node" data-clock-mode={selected} aria-label="Local clock">
   <div className="clock-node-face">
     {selected!=='Digital'&&<AnalogDial now={now}/>}
     <time className={selected==='Analog'?'clock-node-assist':'clock-readout'} dateTime={local} aria-label={verbal}>
       {selected==='Analog'?verbal:<><span className="clock-digits" aria-hidden="true">{p.hour}<i>:</i>{p.minute}</span><span className="clock-readout-detail" aria-hidden="true"><span className="clock-period">{p.dayPeriod}</span><span className="clock-seconds">{p.second}</span></span></>}
     </time>
   </div>
   <div className="clock-zone" title={timezone}><span aria-hidden="true"/> <small>{zone}</small></div>
 </section>;
}
