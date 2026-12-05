// The widget model stores only schema-defined presentation preferences, never CSS.
export const materials=['Glass','Solid','Quiet','Outline'];
export const densities=['Compact','Comfortable','Roomy'];
export const corners=['Square','Soft','Rounded'];
export const tileColors=['Automatic','Ocean','Mint','Lilac','Apricot','Berry','Forest','Ochre','Slate','Custom'];
export const widgetDefaults={material:'Glass',density:'Comfortable',corners:'Soft',opacity:84,accent:'#80c8f7'};
export function boundedPercent(value,fallback=84){
  const n=Number(value);return Number.isFinite(n)?Math.min(100,Math.max(25,Math.round(n))):fallback;
}
export function readTileAppearance(value){
  const v=value&&typeof value==='object'?value:{};
  return {
    material:materials.includes(v.material)?v.material:widgetDefaults.material,
    density:densities.includes(v.density)?v.density:widgetDefaults.density,
    corners:corners.includes(v.corners)?v.corners:widgetDefaults.corners,
    opacity:boundedPercent(v.opacity),
    accent:typeof v.accent==='string'&&/^#[0-9a-f]{6}$/i.test(v.accent)?v.accent:widgetDefaults.accent
  };
}
export function materialStyle(v){
  const p=readTileAppearance(v);
  return {'--tile-alpha':p.opacity+'%','--local-accent':p.accent,'--tile-radius':{Square:'3px',Soft:'13px',Rounded:'23px'}[p.corners],'--tile-inset':{Compact:'7px',Comfortable:'10px',Roomy:'15px'}[p.density]};
}
