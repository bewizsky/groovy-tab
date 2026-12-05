// All scenery comes from local, deterministic SVG primitives. Weather values never enter markup.
export const weatherLooks={
 sun:'Sunny coast',night:'Clear night',cloud:'Partly cloudy',overcast:'Overcast',
 drizzle:'Blossom drizzle',rain:'Rain on glass',breeze:'Amber breeze',fog:'Morning fog',
 snow:'Alpine snow',ice:'Freezing rain',storm:'Thunderstorm'
};
export function conditions(code,isDay=1,wind=0){
 const breezy=Number.isFinite(wind)&&wind>=32;
 if(code===0)return isDay===0?['Clear night','☾','night']:breezy?['Clear · breezy','☀','breeze']:['Clear','☀','sun'];
 if(code===1||code===2)return breezy?['Partly cloudy · breezy','⛅','breeze']:['Partly cloudy','⛅','cloud'];
 if(code===3)return breezy?['Overcast · breezy','☁','breeze']:['Overcast','☁','overcast'];
 if(code===45||code===48)return [code===48?'Rime fog':'Fog','≋','fog'];
 if([95,96,99].includes(code))return [code===95?'Thunderstorms':'Thunderstorms with hail','ϟ','storm'];
 if([71,73,75,77,85,86].includes(code))return ['Snow','❄','snow'];
 if([56,57,66,67].includes(code))return [code<60?'Freezing drizzle':'Freezing rain','❄','ice'];
 if([51,53,55].includes(code))return ['Drizzle','☂','drizzle'];
 if([61,63,65,80,81,82].includes(code))return [code>=80?'Rain showers':'Rain','☂','rain'];
 return ['Unknown','◌','cloud'];
}
const S={
 sun:['#3486b5','#fdcf78','#4b8e9b','#204f45','#ffe9a0'],
 night:['#081530','#354678','#223951','#102537','#cadfff'],
 cloud:['#547aa0','#bfdde4','#688b94','#30584c','#ffdd9d'],
 overcast:['#435d70','#b0bbc4','#526b70','#2c454b','#e5edf3'],
 drizzle:['#557970','#b4d8ce','#78a160','#315848','#f9afbc'],
 rain:['#213248','#657b90','#334754','#172f38','#bbd9ee'],
 breeze:['#8e5140','#f9bc69','#a9865b','#5e6336','#ffde99'],
 fog:['#3b5565','#bbc9c5','#647e80','#3d545c','#dae9dd'],
 snow:['#233553','#a8c2d9','#627f9d','#314a6c','#f1f8ff'],
 ice:['#183649','#8eabb9','#456977','#163c4e','#e0f7ff'],
 storm:['#171e37','#665978','#414660','#202c42','#ffe39c'],
};
const cloudPath='M-47 6q10-12 23-8 8-13 23-8 13 1 18 11 18-4 30 7 3 2 4 4h-98z';
const wave='M0 0q29-5 52 0t50 0 49 0 47 0';
const palm='M0 0q6-23 28-50M27-49q-17-15-42-4 19-4 30 0m13 3q-14-23-35-20 13 2 24 17m11 2q6-20 27-15-17 0-20 14m-7 1q27-13 43 4-22-8-32-1m-11-2q5 15 27 20-14-9-16-18';
const leaf='M0-5 2-2l3-1-1 3 3 1-4 2-2-.5L0 6l-.8-3.5-2 .5-3-2 3-1-1-3 3 1z';
const fir='M0-28-10-14h5L-14-5h7L-18 3h36L7-5h7L5-14h5z';
const seeded=(i,a,b,n)=>((i*a+b)%n+n)%n;
const pct=(i,a,b,n)=>seeded(i,a,b,n);
const items=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
let serial=0;

export function weatherLandscape(key){
 const mode=Object.hasOwn(S,key)?key:'cloud';
 const [top,bottom,middle,ground,light]=S[mode];
 const uid='groovy-weather-'+(++serial);
 const warm=['sun','breeze'].includes(mode),alpine=['snow','ice'].includes(mode),wet=['rain','storm','drizzle','ice'].includes(mode);
 const isNight=mode==='night';
 const clouds=isNight?'':items(10,i=>{
  const x=pct(i,113,76,430),y=pct(i,11,18,62),scale=(.55+(i%4)*.34).toFixed(2);
  return '<path d="'+cloudPath+'" transform="translate('+x+' '+y+') scale('+scale+')" fill="'+(wet?'#c7dbe2':'#fff2d8')+'" opacity="'+(wet?.11+i%3*.07:.13+i%4*.07)+'"/>';
 });
 const stars=isNight?items(34,i=>'<circle cx="'+pct(i,89,25,400)+'" cy="'+pct(i,47,7,98)+'" r="'+(i%6===0?1.25:.55)+'" fill="#f4f8ff" opacity="'+(.42+i%4*.13)+'"/>'):'';
 const sun=warm?'<g><circle cx="282" cy="'+(mode==='sun'?43:84)+'" r="60" fill="url(#'+uid+'glow)"/><circle cx="282" cy="'+(mode==='sun'?43:84)+'" r="'+(mode==='sun'?18:15)+'" fill="#fff1bb"/>'+ (mode==='sun'?items(12,i=>'<path d="M280 38l-15-57 22 1z" transform="rotate('+(i*30)+' 282 43)" fill="#ffebaa" opacity=".13"/>'):'')+'</g>':isNight?'<path fill="#f1eaff" d="M302 25a17 17 0 1 0 9 26 17 17 0 0 1-9-26z"/>':'';
 const terrain=alpine?'<path fill="'+middle+'" d="M0 134 49 98 77 112 125 72 150 100 204 32 239 82 261 70 283 94 335 43 400 112v38H0z"/><path fill="#f1f8ff" opacity=".9" d="m125 72 25 28-15-4-10 4-6-11-18 4zm79-40 35 50-17-7-12-2-7-17-9 21-11 4-13 9zm131 11 35 37-16-5-13-11-8 1-8 15-15 3z"/><path d="M0 145 29 131 72 135 110 121l42 14 55-20 30 11 64-24 46 20 53-9v44H0z" fill="'+ground+'"/><path d="M23 143l53-9 35-13 26 10M208 117l29 9 60-23 49 21" fill="none" stroke="#b7dceb" stroke-width="3" opacity=".7"/>'
 :mode==='sun'?'<path d="M0 96q104-29 190-4 98 12 210-12V160H0z" fill="#3c9ea7"/><path d="M0 122q110-34 195-7 32 8 114 12 62 3 91-10v43H0z" fill="#dfb384"/><path d="M0 113q111-23 184 5 65 21 148 16 33-2 68-14" fill="none" stroke="#fff3ca" stroke-width="3" opacity=".9"/>'+items(6,i=>'<path d="'+wave+'" fill="none" stroke="#a4e6de" opacity=".43" transform="translate('+(120+i*28)+' '+(92+i*5)+') scale(.78)"/>')
 :mode==='drizzle'?'<path d="M0 97q73-46 143-7 61 29 145-6 56-25 112-1v77H0z" fill="'+middle+'"/><path d="M0 121q116-36 202-1 44 17 95-6t103-6v52H0z" fill="#699757"/><path d="M0 148q78-27 163-7t146-9 91-5v33H0z" fill="'+ground+'"/>'
 :'<path d="M0 121 72 77l43 20 39-29 77 38 41-22 60-34 68 54v56H0z" fill="'+middle+'"/><path d="M0 127q80-30 159-5t137-13 104 2v49H0z" fill="'+ground+'"/><path d="M0 140q99-18 178-5t117-5 105-6v36H0z" fill="'+(mode==='breeze'?'#aa7953':'#243e44')+'" opacity=".66"/>';
 let detail='';
 if(mode==='sun'){
  detail='<g stroke-linecap="round" fill="none"><path d="'+palm+'" transform="translate(389 148) scale(-1.53 1.53)" stroke="#284b3f" stroke-width="3.8"/><path d="'+palm+'" transform="translate(38 147) scale(1.05)" stroke="#385842" stroke-width="3.3"/></g>'+items(16,i=>'<path d="M0 10Q-22-5 -17-16-8-7 0 10Q10-12 18-13 12-4 0 10Z" fill="'+['#466c44','#718e54','#2e5a4b','#b6a05c'][i%4]+'" transform="translate('+ (i<8?i*9:342+(i-8)*9)+' '+(146+(i%3)*5)+') rotate('+(i*24%70-35)+') scale('+(1+i%3*.25)+')"/>');
 }else if(mode==='drizzle'){
  const blooms=(x,y,flip)=>'<g transform="translate('+x+' '+y+') scale('+flip+' 1)"><path d="M0 22q18-33 27-54m-7 18q10-8 37-11m-31-2Q30-36 48-42m-39 50q14-4 27-11" fill="none" stroke="#604c4e" stroke-width="2.8" stroke-linecap="round"/>'+items(44,i=>{
   const dx=pct(i,23,10,55),dy=-pct(i,19,6,44);const r=.8+(i%8)*.31;
   return '<circle cx="'+dx+'" cy="'+dy+'" r="'+r+'" fill="'+['#f7c8d7','#ef9db5','#ffdfe6','#b96e9b'][i%4]+'"/>';
  })+'</g>';
  detail=blooms(4,140,1)+blooms(396,127,-1)+blooms(326,155,-.65)+items(14,i=>'<ellipse cx="'+pct(i,53,42,398)+'" cy="'+pct(i,59,39,155)+'" rx="1.7" ry="1" fill="#ffd9e6" opacity=".7"/>');
 }else if(mode==='breeze'){
  detail=items(27,i=>'<path d="'+leaf+'" transform="translate('+pct(i,137,59,405)+' '+pct(i,31,11,160)+') rotate('+(i*43%360)+') scale('+(0.38+i%5*.18)+')" fill="'+['#ef994f','#d3663b','#ffba68','#a44733'][i%4]+'" opacity=".86"/>')+'<path d="M292 95q29-12 48-4 7 4 0 7-9 3-10-2m-47 15q26-6 46 1m20-14q13-10 24-9" fill="none" stroke="#f8d0a2" stroke-width="1" opacity=".68"/>';
 }else{
  detail=items(18,i=>'<path d="'+fir+'" transform="translate('+pct(i,109,7,400)+' '+(135+pct(i,17,6,28))+') scale('+(0.44+i%5*.1)+')" fill="'+(alpine?'#1b3754':'#142b35')+'" opacity="'+(.37+(i%3)*.14)+'"/>');
 }
 if(wet)detail+=items(mode==='drizzle'?16:42,i=>'<path d="M'+pct(i,83,22,415)+' '+pct(i,47,15,153)+'l-'+(2+i%5)+' '+(9+i%8)+'" stroke="#cde6f9" stroke-width="'+(i%7===0?1:.55)+'" opacity="'+(.14+i%4*.1)+'" stroke-linecap="round"/>');
 if(alpine)detail+=items(56,i=>'<circle cx="'+pct(i,73,28,400)+'" cy="'+pct(i,59,1,152)+'" r="'+(.45+i%5*.23)+'" fill="#effaff" opacity="'+(.25+i%4*.15)+'"/>');
 if(mode==='fog')detail+='<path d="M-20 103q69-13 166 0t273-4M-20 120q113 15 210 1t230 4M-10 140q144-7 223 1t218-5" stroke="#d5e5df" fill="none" stroke-width="9" opacity=".21"/>';
 if(mode==='storm')detail+='<path d="m320 35-19 31h12l-12 28 32-38h-14l10-21z" fill="#fff2bb" opacity=".82"/>';
 const glass=' <rect width="400" height="160" fill="url(#'+uid+'read)"/>';
 return '<svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-scene="'+mode+'"><defs><linearGradient id="'+uid+'sky" x2="0%" y2="100%"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+bottom+'"/></linearGradient><radialGradient id="'+uid+'glow"><stop stop-color="'+light+'" stop-opacity=".86"/><stop offset="1" stop-color="'+light+'" stop-opacity="0"/></radialGradient><linearGradient id="'+uid+'read"><stop stop-color="#081727" stop-opacity=".67"/><stop offset=".65" stop-color="#081727" stop-opacity=".10"/><stop offset="1" stop-color="#081727" stop-opacity=".04"/></linearGradient></defs><rect width="400" height="160" fill="url(#'+uid+'sky)"/>'+stars+sun+clouds+terrain+detail+glass+'</svg>';
}
