const origin='https://www.youtube.com', idPattern=/^UC[A-Za-z0-9_-]{22}$/, handlePattern=/^@[\p{L}\p{N}_.·-]{3,30}$/u;
function decodePath(p){try{return decodeURIComponent(p)}catch{return ''}}
export function youtubeLookup(raw){
  const value=String(raw||'').trim();
  if(idPattern.test(value))return {id:value};
  if(handlePattern.test(value))return {handle:value,url:new URL('/'+encodeURI(value),origin).href};
  let u;try{u=new URL(/^((?:www\.|m\.)?youtube\.com)\//i.test(value)?'https://'+value:value)}catch{}
  if(!u||u.protocol!=='https:'||u.username||u.password||u.port||!['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname))throw Error('Enter a YouTube channel URL, @handle, or channel ID.');
  const path=decodePath(u.pathname),tab='(?:videos|shorts|streams|featured|playlists|community|about)';
  const channel=new RegExp('^/channel/([^/]+)(?:/'+tab+')?/?$').exec(path)?.[1];
  if(idPattern.test(channel||''))return {id:channel};
  const rss=/^\/(?:xml\/)?feeds\/videos\.xml$/.test(path)?u.searchParams.get('channel_id'):'';
  if(idPattern.test(rss||''))return {id:rss};
  const handle=new RegExp('^/(@[^/]+)(?:/'+tab+')?/?$').exec(path)?.[1];
  if(handlePattern.test(handle||''))return youtubeLookup(handle);
  throw Error('Use a channel URL or @handle, not an individual video link.');
}
const entity=s=>s.replaceAll('&amp;','&');
function firstParty(raw){
  try{const u=new URL(entity(raw));return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)?u:null}catch{return null}
}
function channelMetadata(html,handle,body=false){
  // Treat public HTML as inert text. Do not parse or execute YouTube scripts.
  const inert=html.replace(/<!--[\s\S]*?-->|<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
  const found=new Set(), feedIDs=new Set();
  let matched=false, canonicalID='';
  for(const match of inert.matchAll(/<(meta|link)\b\s+((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)){
    const attr=Object.create(null);
    for(const m of match[2].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)){const k=m[1].toLowerCase();if(!Object.hasOwn(attr,k))attr[k]=m[2]??m[3]??m[4]}
    const canonical=attr.rel?.toLowerCase()==='canonical';
    if(attr.itemprop==='channelId'&&idPattern.test(attr.content||''))found.add(attr.content);
    if(!(canonical||attr.property==='og:url'||attr.itemprop==='url'||(body&&attr.rel?.toLowerCase()==='alternate')||attr.type==='application/rss+xml'||attr.type==='application/atom+xml'))continue;
    const u=firstParty(attr.href||attr.content||'');if(!u)continue;
    const path=decodePath(u.pathname).replace(/\/$/,'');
    if(path.toLowerCase()===('/'+handle).toLowerCase())matched=true;
    const channel=/^\/channel\/(UC[A-Za-z0-9_-]{22})$/.exec(path)?.[1];
    if(channel){found.add(channel);if(canonical)canonicalID=channel}
    if(['application/rss+xml','application/atom+xml'].includes(attr.type)&&/^\/(?:xml\/)?feeds\/videos\.xml$/.test(path)&&idPattern.test(u.searchParams.get('channel_id')||'')){const id=u.searchParams.get('channel_id');found.add(id);feedIDs.add(id)}
  }
  if(found.size!==1)return '';
  if(body)return matched&&feedIDs.has(canonicalID)?canonicalID:'';
  return matched||canonicalID?[...found][0]:'';
}
export function youtubeChannelFromHead(html,handle){
  const head=/<head(?:\s[^>]*)?>([\s\S]*?)<\/head\s*>/i.exec(html);
  const id=head&&(channelMetadata(head[1],handle)||channelMetadata(html.slice(head.index+head[0].length),handle,true));
  if(!id)throw Error('Could not verify the @handle from YouTube. Paste the full youtube.com/channel/UC… link instead.');
  return id;
}
export async function fetchYouTubeText(url,accept,channelPage=false){
  const limit=channelPage?4194304:524288;
  const response=await fetch(url,{method:'GET',headers:{Accept:accept},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error(response.status===404?'YouTube did not find this channel or public feed.':'YouTube returned HTTP '+response.status+'. Try again or use the channel ID.');
  if(!response.body)throw Error('YouTube did not return a feed.');
  const reader=response.body.getReader(),decoder=new TextDecoder();let size=0,text='';
  try{for(;;){
    const {done,value}=await reader.read();if(done)break;
    size+=value.byteLength;
    if(size>limit){await reader.cancel().catch(()=>{});throw Error(channelPage?'YouTube returned an unusually large channel page. Paste the full youtube.com/channel/UC… link instead.':'YouTube feed exceeded 512 KB.')}
    text+=decoder.decode(value,{stream:true});
  }}finally{reader.releaseLock()}
  return text+decoder.decode();
}
export async function resolveYouTubeChannel(target){
  return target.id||youtubeChannelFromHead(await fetchYouTubeText(target.url,'text/html',true),target.handle);
}
