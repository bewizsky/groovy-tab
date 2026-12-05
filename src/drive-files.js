export const DRIVE_MOVE='https://www.googleapis.com/auth/drive';
export const DRIVE_METADATA='https://www.googleapis.com/auth/drive.metadata.readonly';
export const DRIVE_FOLDER='application/vnd.google-apps.folder';
const googleTypes=new Map([
 ['application/vnd.google-apps.document','document'],['application/vnd.google-apps.spreadsheet','spreadsheets'],
 ['application/vnd.google-apps.presentation','presentation'],['application/vnd.google-apps.drawing','drawings'],
 ['application/vnd.google-apps.form','forms'],
]);
const driveID=x=>typeof x==='string'&&/^[-A-Za-z0-9_]{5,220}$/.test(x);
const resourceKey=x=>typeof x==='string'&&/^[-A-Za-z0-9_]{1,220}$/.test(x)?x:'';
export const localDrivePinKey='groovy.drive.pins.v1';

export function liveDriveEnabled(){
 const api=globalThis.chrome,oauth=api?.runtime?.getManifest?.()?.oauth2;
 return Boolean(!api?.extension?.inIncognitoContext&&oauth?.client_id&&Array.isArray(oauth.scopes)&&oauth.scopes.includes(DRIVE_METADATA)&&api?.identity?.getAuthToken);
}
export function liveDriveMovesEnabled(){
 const oauth=globalThis.chrome?.runtime?.getManifest?.()?.oauth2;
 return liveDriveEnabled()&&oauth.scopes.includes(DRIVE_MOVE);
}
export async function driveToken({interactive=false,move=false}={}){
 if(!liveDriveEnabled())throw Error('This build needs a Google OAuth client registered for its Chrome extension ID.');
 if(move&&!liveDriveMovesEnabled())throw Error('Enable file moves in Drive Settings and reload first.');
 const scope=move?DRIVE_MOVE:DRIVE_METADATA;
 const res=await chrome.identity.getAuthToken({interactive,scopes:[scope],enableGranularPermissions:true});
 const token=typeof res==='string'?res:res?.token;
 if(!token||(Array.isArray(res?.grantedScopes)&&!res.grantedScopes.includes(scope)))
  throw Error(move?'Google Drive file-move access wasn’t granted.':'Read-only Google Drive access wasn’t granted.');
 return token;
}
function withKey(url,key){const valid=resourceKey(key);if(valid)url.searchParams.set('resourcekey',valid);return url.href}
function linkFor(id,mime,key){
 const type=googleTypes.get(mime);
 return withKey(new URL(mime===DRIVE_FOLDER?'https://drive.google.com/drive/folders/'+id:type?'https://docs.google.com/'+type+'/d/'+id+'/edit':'https://drive.google.com/open?id='+id),key);
}
export function cleanDrivePin(raw){
 const error=()=>new Error('Paste a Google Drive file, folder, Docs, Sheets, Slides, Drawings, or Forms link.');
 if(typeof raw!=='string'||raw.length>2000)throw error();
 let u;try{u=new URL(raw.trim())}catch{throw error()}
 if(u.protocol!=='https:'||u.username||u.password||u.port)throw error();
 let match,id,mime='';
 if(u.hostname==='drive.google.com'){
  if((match=u.pathname.match(/^\/drive\/(?:u\/\d+\/)?folders\/([^/]+)\/?$/))){id=match[1];mime=DRIVE_FOLDER}
  else if((match=u.pathname.match(/^\/file\/(?:u\/\d+\/)?d\/([^/]+)(?:\/(?:view|preview|edit))?\/?$/)))id=match[1];
  else if(u.pathname==='/open')id=u.searchParams.get('id');
 }else if(u.hostname==='docs.google.com'){
  match=u.pathname.match(/^\/(document|spreadsheets|presentation|drawings|forms)\/(?:u\/\d+\/)?d\/(e\/)?([^/]+)(?:\/(?:edit|view|preview|viewform))?\/?$/);
  if(match){
   id=match[3];mime=[...googleTypes].find(([,type])=>type===match[1])?.[0]||'';
   if(match[2]){
    if(match[1]!=='forms'||!driveID(id))throw error();
    return {id,mime,folder:false,url:'https://docs.google.com/forms/d/e/'+id+'/viewform'};
   }
  }
 }
 if(!driveID(id))throw error();
 return {id,mime,folder:mime===DRIVE_FOLDER,url:linkFor(id,mime,u.searchParams.get('resourcekey'))};
}
export function readDrivePins(storage=globalThis.localStorage){
 try{
  const rows=JSON.parse(storage.getItem(localDrivePinKey)||'[]');
  if(!Array.isArray(rows))return [];
  return rows.slice(0,32).flatMap(row=>{
   if(typeof row?.title!=='string'||!row.title.trim())return [];
   try{return [{...cleanDrivePin(row.url),title:row.title.trim().slice(0,120)}]}catch{return []}
  });
 }catch{return []}
}
export async function driveFiles(token,{query='',pageToken='',view='recent',folderId='root',folderResourceKey='',signal}={}){
 const escaped=String(query).trim().slice(0,120).replaceAll('\\','\\\\').replaceAll("'","\\'");
 const parts=['trashed = false'];
 if(view==='starred')parts.push('starred = true');
 if(view==='drive'){
  if(folderId!=='root'&&!driveID(folderId))throw Error('Invalid Drive folder.');
  parts.push("'"+folderId+"' in parents");
 }
 if(escaped)parts.push("name contains '"+escaped+"'");
 const url=new URL('https://www.googleapis.com/drive/v3/files');
 url.search=new URLSearchParams({q:parts.join(' and '),orderBy:view==='drive'?'folder,name_natural':'recency desc',pageSize:'12',spaces:'drive',fields:'nextPageToken,files(id,name,mimeType,modifiedTime,resourceKey)'});
 if(typeof pageToken==='string'&&pageToken&&pageToken.length<=4096)url.searchParams.set('pageToken',pageToken);
 const timeout=AbortSignal.timeout(12000),headers={Authorization:'Bearer '+token};
 if(view==='drive'&&folderId!=='root'&&resourceKey(folderResourceKey))headers['X-Goog-Drive-Resource-Keys']=folderId+'/'+resourceKey(folderResourceKey);
 const rs=await fetch(url.href,{method:'GET',headers,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:signal&&AbortSignal.any?AbortSignal.any([signal,timeout]):timeout});
 if(rs.status===401){await globalThis.chrome?.identity?.removeCachedAuthToken?.({token});throw Error('Google Drive needs to reconnect.')}
 if(rs.status===403)throw Error('Google denied Drive access. Check the project’s Drive API and OAuth consent.');
 if(!rs.ok)throw Error('Google Drive returned HTTP '+rs.status+'.');
 const data=await rs.json();if(!Array.isArray(data.files))throw Error('Google Drive did not return a file list.');
 return {next:typeof data.nextPageToken==='string'?data.nextPageToken.slice(0,4096):'',files:data.files.slice(0,12).flatMap(f=>{
   if(!driveID(f?.id)||typeof f.name!=='string')return [];
   const mime=typeof f.mimeType==='string'?f.mimeType.slice(0,140):'';
   const updated=typeof f.modifiedTime==='string'&&Number.isFinite(Date.parse(f.modifiedTime))?f.modifiedTime:'';
   return [{id:f.id,name:f.name.trim().slice(0,320)||'Untitled file',url:linkFor(f.id,mime,f.resourceKey),resourceKey:resourceKey(f.resourceKey),folder:mime===DRIVE_FOLDER,mime,updated}];
 })};
}

const fileDetails='id,name,mimeType,parents,ownedByMe,driveId,trashed,capabilities(canMoveItemWithinDrive,canAddChildren)';
async function fileChange(token,id,{signal,key='',method='GET',addParents='',removeParents=''}={}){
 if(id!=='root'&&!driveID(id))throw Error('That Drive item is not valid.');
 const url=new URL('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id));
 url.searchParams.set('fields',fileDetails);
 const headers={Authorization:'Bearer '+token};
 if(driveID(id)&&resourceKey(key))headers['X-Goog-Drive-Resource-Keys']=id+'/'+key;
 const params={method,headers,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'};
 if(method==='PATCH'){
  if(!driveID(addParents)||!driveID(removeParents)||addParents===removeParents||id==='root')throw Error('That move is not valid.');
  url.searchParams.set('addParents',addParents);url.searchParams.set('removeParents',removeParents);
  headers['Content-Type']='application/json';params.body='{}';
 }
 const timeout=AbortSignal.timeout(12000);params.signal=signal&&AbortSignal.any?AbortSignal.any([signal,timeout]):timeout;
 const response=await fetch(url.href,params);
 if(response.status===401){await globalThis.chrome?.identity?.removeCachedAuthToken?.({token});throw Error('Google Drive needs to reconnect.')}
 if(response.status===403)throw Error('Google did not allow this operation. Check the account and permissions in Drive.');
 if(response.status===404)throw Error('Google could not find that file or folder in this account.');
 if(!response.ok)throw Error('Google Drive returned HTTP '+response.status+'.');
 return response.json();
}
function moveTarget(raw){
 if(raw==='root')return {id:'root',key:''};
 const folder=cleanDrivePin(raw);
 if(!folder.folder)throw Error('Use a Google Drive folder link, not a file link.');
 return {id:folder.id,key:new URL(folder.url).searchParams.get('resourcekey')||''};
}
export async function previewDriveMove(token,file,target,{signal}={}){
 if(!driveID(file?.id)||file.folder)throw Error('This widget only moves files, not folders.');
 const dest=moveTarget(target);
 if(file.id===dest.id)throw Error('Choose a different folder.');
 const [source,folder]=await Promise.all([fileChange(token,file.id,{signal,key:file.resourceKey}),fileChange(token,dest.id,{signal,key:dest.key})]);
 if(source.id!==file.id||source.trashed||source.driveId||source.ownedByMe!==true||source.mimeType===DRIVE_FOLDER||source.capabilities?.canMoveItemWithinDrive!==true)
  throw Error('Only files you own in My Drive and can move are supported.');
 if(!driveID(folder.id)||(dest.id!=='root'&&dest.id!==folder.id)||folder.mimeType!==DRIVE_FOLDER||folder.trashed||folder.driveId||folder.ownedByMe!==true||folder.capabilities?.canAddChildren!==true)
  throw Error('Choose a folder you own in My Drive that can accept files.');
 if(!Array.isArray(source.parents)||source.parents.length!==1||!driveID(source.parents[0]))throw Error('Google did not confirm the current folder. No move attempted.');
 if(source.parents[0]===folder.id)throw Error('This file is already in that folder.');
 return {id:source.id,fileName:String(source.name||file.name||'Drive file').slice(0,320),from:source.parents[0],to:folder.id,toName:dest.id==='root'?'My Drive':String(folder.name||'Destination folder').slice(0,320)};
}
export async function performDriveMove(token,file,target,plan){
 const current=await previewDriveMove(token,file,target);
 if(current.id!==plan.id||current.from!==plan.from||current.to!==plan.to||current.fileName!==plan.fileName||current.toName!==plan.toName)throw Error('The file or folder changed. Review the move again.');
 const result=await fileChange(token,current.id,{method:'PATCH',key:file.resourceKey,addParents:current.to,removeParents:current.from});
 if(result.id!==current.id||!Array.isArray(result.parents)||!result.parents.includes(current.to))throw Error('Google returned an unclear result. Check the file in Drive before retrying.');
 return current;
}
