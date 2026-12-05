export const coins={
 BTC:{name:'Bitcoin',icon:'₿',tone:'#ffa33e',api:'XXBTZUSD',keys:['XXBTZUSD','XBTUSD','BTCUSD']},
 ETH:{name:'Ethereum',icon:'♦',tone:'#a3a3ff',api:'XETHZUSD',keys:['XETHZUSD','ETHUSD']},
 SOL:{name:'Solana',icon:'≋',tone:'#3ddfb9',api:'SOLUSD',keys:['SOLUSD']},
 XRP:{name:'XRP',icon:'✕',tone:'#75cbff',api:'XRPUSD',keys:['XXRPZUSD','XRPUSD']},
 DOGE:{name:'Dogecoin',icon:'Ð',tone:'#ffd57c',api:'XDGUSD',keys:['XXDGZUSD','XDGUSD','DOGEUSD']},
 LINK:{name:'Chainlink',icon:'⬡',tone:'#619dff',api:'LINKUSD',keys:['LINKUSD']},
 USDC:{name:'USD Coin',icon:'$',tone:'#62a9ff',api:'USDCUSD',keys:['USDCUSD']},
 USDT:{name:'Tether',icon:'₮',tone:'#70dfbd',api:'USDTUSD',keys:['USDTZUSD','USDTUSD']},
};
export const lists={
 'BTC + ETH':['BTC','ETH'],'BTC + SOL':['BTC','SOL'],'ETH + SOL':['ETH','SOL'],'BTC + ETH + SOL':['BTC','ETH','SOL'],
 'Top coins':['BTC','ETH','SOL','LINK','XRP','DOGE'],'Layer 1':['BTC','ETH','SOL','XRP'],'Stablecoins':['USDC','USDT']
};
const positive=n=>['number','string'].includes(typeof n)&&Number.isFinite(Number(n))&&Number(n)>0?Number(n):null;
export function tickerRows(input,symbols){
 const result=input?.result;
 if(!Array.isArray(input?.error)||input.error.length||!result||typeof result!=='object')throw Error('Kraken could not return these quotes.');
 const prices={},volumes={};
 for(const symbol of symbols){
  const quote=coins[symbol].keys.map(k=>result[k]).find(Boolean);
  const p=positive(quote?.c?.[0]);
  if(p!==null)prices[symbol]=p;
  const volume=positive(quote?.v?.[1]), vwap=positive(quote?.p?.[1]);
  if(volume!==null&&vwap!==null&&Number.isFinite(volume*vwap))volumes[symbol]=volume*vwap;
 }
 if(!Object.keys(prices).length)throw Error('No quotes are available for these coins.');
 return {prices,volumes};
}
export function closes(input,symbol){
 if(!Array.isArray(input?.error)||input.error.length)throw Error('Chart data unavailable.');
 const result=input?.result;
 const series=coins[symbol].keys.map(k=>result?.[k]).find(Array.isArray);
 if(!series)throw Error('Chart data unavailable.');
 const clean=series.slice(-35).flatMap(row=>{
  const p=positive(row?.[4]);return Number.isSafeInteger(row?.[0])&&row[0]>0&&p!==null?[[row[0],p]]:[];
 });
 // Ignore the currently forming candle; every plotted point is a completed hour.
 return [...new Map(clean.map(([t,p])=>[t,p])).entries()].sort((a,b)=>a[0]-b[0]).slice(0,-1).slice(-25);
}
export function historicalChange(price,series){
 if(!positive(price)||series.length<2)return null;
 const last=series.at(-1)[0],reference=series.find(([t])=>t===last-24*3600);
 if(!reference)return null;
 const value=(price/reference[1]-1)*100;return Number.isFinite(value)?value:null;
}
export function sparkline(series){
 if(series.length<2)return '';
 const values=series.map(x=>x[1]),lo=Math.min(...values),hi=Math.max(...values),range=hi-lo;
 return values.map((y,i)=>[4+i*152/(values.length-1),range?40-(y-lo)/(range)*33:23].map(n=>n.toFixed(1)).join(',')).join(' ');
}
