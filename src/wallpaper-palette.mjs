// Preset hues are chosen to match the bundled artwork, with no browser requests.
export const presetWallpaperSeeds=Object.freeze({
 'Yosemite Valley':'#81918b','Prism Tide':'#7177d4','Alpine Night':'#4a719a',
 'Copper Horizon':'#bd7457','Quiet Orbit':'#816592','Indigo Current':'#525db8',
 'Glass Garden':'#588e78','Night grid':'#5b87a8','Aurora':'#5b9d8d','Solid':'#626d81'
});
export const hexColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
function hsl([r,g,b]){
 r/=255;g/=255;b/=255;
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
 const s=d?d/(1-Math.abs(2*l-1)):0;
 const h=!d?0:max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4;
 return [(h*60+360)%360,s,l];
}
const toHex=rgb=>'#'+rgb.map(c=>Math.round(c).toString(16).padStart(2,'0')).join('');
export function wallpaperSeed(data){
 const bins=Array.from({length:16},()=>({weight:0,channels:[0,0,0]}));
 const neutrals=[0,0,0];let n=0,colors=0;
 for(let i=0;i+3<data.length;i+=4){
  if(data[i+3]<128)continue;
  const rgb=[data[i],data[i+1],data[i+2]],[h,s,l]=hsl(rgb);
  n++;rgb.forEach((c,k)=>{neutrals[k]+=c});
  if(s<.17||l<.07||l>.92)continue;
  const weight=.45+s*.55,bin=bins[Math.floor((h+11.25)%360/22.5)];
  bin.weight+=weight;colors++;rgb.forEach((c,k)=>{bin.channels[k]+=weight*c});
 }
 if(!n)return null;
 if(colors<Math.max(3,n*.06))return toHex(neutrals.map(x=>x/n));
 const dominant=bins.reduce((a,b)=>b.weight>a.weight?b:a);
 return toHex(dominant.channels.map(x=>x/dominant.weight));
}
export function wallpaperColors(seed,light=false){
 if(!hexColor(seed))return null;
 const [h,s]=hsl(seed.slice(1).match(/../g).map(val=>parseInt(val,16)));
 const round=Math.round,sat=s<.12?10:Math.min(66,Math.max(26,s*100));
 const css=(ch,l)=>'hsl('+round(h)+' '+round(ch)+'% '+l+'%)';
 return {
  accent:css(sat,light?27:77),ink:light?'#fff':'#10161f',
  highlight:css(sat,light?29:82),
  surface:css(sat*.66,light?96:20),shade:css(sat*.60,light?89:12),
  border:css(sat*.70,light?57:56),text:light?'#16202c':'#f3f7fb',
  well:css(sat*.40,light?91:15)
 };
}
export function sampleWallpaper(source){
 const c=document.createElement('canvas');c.width=c.height=40;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 if(!ctx?.getImageData)return null;
 try{ctx.drawImage(source,0,0,40,40);return wallpaperSeed(ctx.getImageData(0,0,40,40).data)}
 catch{return null}
}
