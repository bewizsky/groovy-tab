const radians=x=>x*Math.PI/180;
export function nearestCity(entries,latitude,longitude){
 if(![latitude,longitude].every(Number.isFinite)||Math.abs(latitude)>90||Math.abs(longitude)>180)return '';
 const lat=radians(latitude),lon=radians(longitude);
 let nearest='',score=Infinity;
 for(const [name,[y,x]] of entries){
  const other=radians(y),delta=radians(x)-lon;
  // Haversine's monotonic component: no distance conversion needed for ranking.
  const h=Math.sin((other-lat)/2)**2+Math.cos(lat)*Math.cos(other)*Math.sin(delta/2)**2;
  if(h<score){score=h;nearest=name}
 }
 return nearest;
}
